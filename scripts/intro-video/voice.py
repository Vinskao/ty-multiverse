"""Reads the narration in the presenter's own voice (Azure Speech, the voice of the daily reading).
The key exists only on the server, so the lines go to the running maya-sawa over ssh and come back as MP3; nothing is stored there.
speak({name: text}, folder) needs the tunnel (skill oke-deploy-check). A line that did not change is not asked for again."""
import base64, json, os, pathlib, subprocess
HOST = os.environ.get("INTRO_VOICE_HOST", "oke-node-tunnel")
PRESENTER = "chin"
SPOKEN = {"tymultiverse.cc": "T Y multiverse 點 C C", "TY Multiverse": "T Y Multiverse", "MCP": "M C P", "FRED": "Fred"}
REMOTE = r'''
import base64, json, os, sys
from maya_sawa.services.azure_speech_rest import AzureSpeechRestProvider
from maya_sawa.services.market_presenters import PRESENTERS
job = json.load(sys.stdin); voice = PRESENTERS[job["presenter"]]["voice"]; provider = AzureSpeechRestProvider()
from maya_sawa.databases.market_dashboard_db import market_dashboard_db
from maya_sawa.databases.market_audio_db import MarketAudioDatabase
MarketAudioDatabase(market_dashboard_db.engine).reserve_monthly_characters(sum(provider.billable_characters(t) for t in job["lines"].values()), int(os.environ["MARKET_AUDIO_MONTHLY_CHARACTER_LIMIT"]))
for name, text in job["lines"].items():
    print("AUDIO " + json.dumps({"name": name, "voice": voice, "mp3": base64.b64encode(provider.synthesize(text, voice=voice)[0]).decode()}), flush=True)
'''

def spoken(text):
    for a, b in SPOKEN.items(): text = text.replace(a, b)
    return text

def speak(lines, folder: pathlib.Path):
    want = {n: spoken(t) for n, t in lines.items()}
    note = lambda n: folder / f"{n}.{PRESENTER}.txt"
    new = {n: t for n, t in want.items() if not ((folder / f"{n}.mp3").exists() and note(n).exists() and note(n).read_text("utf8") == t)}
    if not new: return 0
    code = base64.b64encode(REMOTE.encode()).decode()
    remote = f"kubectl exec -i deploy/maya-sawa -- python -c \"import base64;exec(base64.b64decode('{code}'))\""
    out = subprocess.run(["ssh", HOST, remote], input=json.dumps({"presenter": PRESENTER, "lines": new}).encode(), capture_output=True)
    for row in out.stdout.decode("utf8", "replace").splitlines():
        if not row.startswith("AUDIO "): continue
        got = json.loads(row[6:]); (folder / f"{got['name']}.mp3").write_bytes(base64.b64decode(got["mp3"])); note(got["name"]).write_text(new.pop(got["name"]), "utf8")
    if new: raise SystemExit(f"no voice for {sorted(new)}: {out.stderr.decode('utf8', 'replace')[-600:]}")
    return len(want)
