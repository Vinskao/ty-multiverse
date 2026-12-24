"""Makes the introduction video (docs/INTRO_VIDEO.md): python scripts/intro-video/build.py <work folder> [folder with the founder's own recordings]
A recording is <scene id>-<line number>.m4a/.mp3/.wav; a line without one gets the stand-in voice."""
import asyncio, json, pathlib, subprocess, sys
import edge_tts
HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent.parent
work = pathlib.Path(sys.argv[1]); work.mkdir(parents=True, exist_ok=True)
own = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else None
VOICE, GAP, SCENE_GAP = "zh-CN-XiaoyiNeural", 0.22, 0.55
# The founder's own words, unchanged picture and sound: "Today I want to share the product I made."
CLIP = ROOT / "public/assets/media/founder-message.mp4"; CLIP_FROM, CLIP_LONG, CLIP_TEXT = 6.3, 3.15, "今天想跟大家分享我做的產品。"
CLIP_EN = "Today I want to share the product I made."
MEDIA = ROOT / "public/assets/media"   # what the home page plays (src/components/ProductIntro.astro)
SPOKEN = {"tymultiverse.cc": "T Y multiverse 點 C C", "TY Multiverse": "T Y Multiverse", "MCP": "M C P"}

def run(*a): subprocess.run([str(x) for x in a], check=True)
def seconds(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)]))
def recording(name): return next((p for e in ("m4a", "mp3", "wav") if own and (p := own / f"{name}.{e}").exists()), None)

async def voice():
    scenes = json.loads((HERE / "script.json").read_text("utf8")); jobs = []
    gate = asyncio.Semaphore(2)
    async def speak(text, to):
        for a, b in SPOKEN.items(): text = text.replace(a, b)
        note = to.with_suffix(".txt")   # a line that did not change is not asked for again
        if to.exists() and to.stat().st_size and note.exists() and note.read_text("utf8") == VOICE + text: return
        async with gate:
            for turn in range(4):
                try:
                    await edge_tts.Communicate(text, VOICE, rate="+4%").save(str(to)); note.write_text(VOICE + text, "utf8"); return
                except edge_tts.exceptions.EdgeTTSException:
                    if turn == 3: raise
                    await asyncio.sleep(3 * (turn + 1))
    for s in scenes:
        for i, line in enumerate(s["lines"]):
            if not recording(f"{s['id']}-{i + 1}"): jobs.append(speak(line, work / f"{s['id']}-{i + 1}.mp3"))
    await asyncio.gather(*jobs)
    return scenes, len(jobs)

scenes, standins = asyncio.run(voice())
t, timeline, parts = 0.3, [], []
trim = "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000"
for s in scenes:
    scene = {"id": s["id"], "start": t - 0.3 if timeline else 0, "lines": []}
    for i, text in enumerate(s["lines"]):
        name = f"{s['id']}-{i + 1}"; wav = work / f"{name}.wav"
        run("ffmpeg", "-v", "error", "-y", "-i", recording(name) or work / f"{name}.mp3", "-af", trim, "-ac", "1", wav)
        d = seconds(wav); scene["lines"].append({"start": round(t, 3), "end": round(t + d, 3), "text": text}); parts.append((wav, t)); t += d + GAP
    t += SCENE_GAP; scene["end"] = round(t - 0.3, 3); timeline.append(scene)
timeline[-1]["end"] = round(t + 1.2, 3)
(work / "timeline.json").write_text(json.dumps(timeline, ensure_ascii=False), "utf8")
inputs = [x for p, _ in parts for x in ("-i", p)]
mix = ";".join(f"[{i}]adelay={int(at * 1000)}:all=1[a{i}]" for i, (_, at) in enumerate(parts)) + ";" + "".join(f"[a{i}]" for i in range(len(parts))) + f"amix={len(parts)}:normalize=0,apad=whole_dur={timeline[-1]['end']}[o]"
run("ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", mix, "-map", "[o]", "-ac", "2", work / "voice.wav")
run("node", HERE / "render.mjs", work)
(work / "cap.txt").write_text(CLIP_TEXT, "utf8")
font = "C\\:/Windows/Fonts/msjhbd.ttc"
draw = f"fps=24,scale=1080:1920,drawtext=fontfile='{font}':text='{CLIP_TEXT}':fontsize=52:fontcolor=white:box=1:boxcolor=black@0.6:boxborderw=22:x=(w-tw)/2:y=h-300,setsar=1,format=yuv420p"
run("ffmpeg", "-v", "error", "-y", "-ss", CLIP_FROM, "-t", CLIP_LONG, "-i", CLIP, "-i", work / "slides.mp4", "-i", work / "voice.wav", "-filter_complex",
    f"[0:v]{draw}[v0];[0:a]loudnorm=I=-16:TP=-1.5,aresample=48000,aformat=channel_layouts=stereo[a0];[1:v]setsar=1,format=yuv420p[v1];[2:a]aformat=channel_layouts=stereo[a1];[v0][a0][v1][a1]concat=n=2:v=1:a=1[v][a]",
    "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-crf", "20", "-preset", "veryfast", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", work / "intro.mp4")
stamp = lambda s: f"{int(s // 3600):02}:{int(s // 60 % 60):02}:{s % 60:06.3f}"
cues = [(0.2, CLIP_LONG, CLIP_EN)] + [(CLIP_LONG + line["start"], CLIP_LONG + line["end"], text)
                                      for scene, s in zip(timeline, scenes) for line, text in zip(scene["lines"], s["en"])]
(MEDIA / "product-intro.en.vtt").write_text("WEBVTT\n\n" + "\n".join(f"{stamp(a)} --> {stamp(b)}\n{text}\n" for a, b, text in cues), "utf8", newline="\n")
run("ffmpeg", "-v", "error", "-y", "-i", work / "intro.mp4", "-vf", "scale=720:1280", "-c:v", "libx264", "-preset", "slow", "-crf", "25", "-c:a", "aac", "-b:a", "96k",
    "-movflags", "+faststart", MEDIA / "product-intro.mp4")
run("ffmpeg", "-v", "error", "-y", "-ss", CLIP_FROM + 1, "-i", CLIP, "-frames:v", "1", "-vf", "scale=360:640:force_original_aspect_ratio=increase,crop=360:640", MEDIA / "product-intro.webp")
print(f"{work / 'intro.mp4'}: {seconds(work / 'intro.mp4'):.1f} s, {standins} line(s) in the stand-in voice")
