"""Makes the introduction video (docs/INTRO_VIDEO.md): python scripts/intro-video/build.py <work folder> <picture of the presenter>
One narration, two shapes: wide for computers and tall for phones."""
import datetime, json, pathlib, subprocess, sys, textwrap
from concurrent.futures import ThreadPoolExecutor
import voice
HERE = pathlib.Path(__file__).resolve().parent
MEDIA = HERE.parent.parent / "public/assets/media"   # what the home page plays (src/components/ProductIntro.astro)
GAP, SCENE_GAP = 0.2, 0.45
FACE = "crop=in_w*0.30:in_w*0.30:in_w*0.35:in_h*0.175"   # head and shoulders of the reporter picture
SIZE = {"wide": "1600:900", "tall": "720:1280"}
FACTS = HERE.parent.parent / "src/storages/introFilm.json"   # version, length and scenes, for the pages that show or share the film
# What Threads and Instagram accept (docs/INTRO_VIDEO.md): TV colours, 4:2:0, no edit list (so no B-frames), the index in front.
CODEC = ("-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-c:v", "libx264", "-preset", "slow", "-crf", "29", "-bf", "0",
         "-c:a", "aac", "-b:a", "128k", "-shortest", "-use_editlist", "0", "-movflags", "+faststart")

def run(*a): subprocess.run([str(x) for x in a], check=True)
def seconds(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)]))

def build(work, portrait):
    work.mkdir(parents=True, exist_ok=True); sound = work / "voice"; sound.mkdir(exist_ok=True)
    scenes = json.loads((HERE / "script.json").read_text("utf8"))
    print(voice.speak({f"{s['id']}-{i + 1}": text for s in scenes for i, text in enumerate(s["lines"])}, sound), "new line(s) read")
    if not (work / "host.jpg").exists(): run("ffmpeg", "-v", "error", "-y", "-i", portrait, "-vf", f"{FACE},scale=640:640:flags=lanczos", "-q:v", "2", work / "host.jpg")
    t, timeline, parts = 0.3, [], []
    trim = "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000"
    names = [f"{s['id']}-{i + 1}" for s in scenes for i in range(len(s["lines"]))]
    with ThreadPoolExecutor(4) as pool: list(pool.map(lambda n: run("ffmpeg", "-v", "error", "-y", "-i", sound / f"{n}.mp3", "-af", trim, "-ac", "1", sound / f"{n}.wav"), names))
    for s in scenes:
        scene = {"id": s["id"], "start": round(t - 0.3, 3) if timeline else 0, "lines": []}
        for i, text in enumerate(s["lines"]):
            wav = sound / f"{s['id']}-{i + 1}.wav"; d = seconds(wav)
            scene["lines"].append({"start": round(t, 3), "end": round(t + d, 3), "text": text}); parts.append((wav, t)); t += d + GAP
        t += SCENE_GAP; scene["end"] = round(t - 0.3, 3); timeline.append(scene)
    timeline[-1]["end"] = round(t + 1.2, 3)
    (work / "timeline.json").write_text(json.dumps(timeline, ensure_ascii=False), "utf8")
    inputs = [x for p, _ in parts for x in ("-i", p)]
    mix = ";".join(f"[{i}]adelay={int(at * 1000)}:all=1[a{i}]" for i, (_, at) in enumerate(parts)) + ";" + "".join(f"[a{i}]" for i in range(len(parts))) + f"amix={len(parts)}:normalize=0,apad=whole_dur={timeline[-1]['end']}[o]"
    run("ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", mix, "-map", "[o]", "-ac", "2", work / "voice.wav")
    run("node", HERE / "shots.mjs", work)
    def film(shape):
        run("node", HERE / "render.mjs", work, shape)
        run("ffmpeg", "-v", "error", "-y", "-i", work / f"slides-{shape}.mp4", "-i", work / "voice.wav", "-vf", f"scale={SIZE[shape]}:flags=lanczos:out_range=tv:out_color_matrix=bt709,format=yuv420p", *CODEC, MEDIA / f"product-intro-{shape}.mp4")
        run("ffmpeg", "-v", "error", "-y", "-i", work / f"frames-{shape}/00002.jpg", "-vf", f"scale={SIZE[shape]}:flags=lanczos", "-quality", "82", MEDIA / f"product-intro-{shape}.webp")   # before the first caption
    with ThreadPoolExecutor(2) as pool: list(pool.map(film, SIZE))
    # The English line stands above the Chinese one in the picture. Broken here: Chrome cuts a placed line off at the edge of a phone.
    stamp = lambda s: f"{int(s // 3600):02}:{int(s // 60 % 60):02}:{s % 60:06.3f}"
    cues = [(line["start"], line["end"], text) for scene, s in zip(timeline, scenes) for line, text in zip(scene["lines"], s["en"])]
    (MEDIA / "product-intro.en.vtt").write_text("WEBVTT\n\n" + "\n".join(f"{stamp(a)} --> {stamp(b)} line:70%\n{textwrap.fill(text, 44)}\n" for a, b, text in cues), "utf8", newline="\n")
    run("ffmpeg", "-v", "error", "-y", "-i", work / "host.jpg", "-vf", "scale=360:360:flags=lanczos,pad=360:440:0:80:white,pad=360:600:0:0:0x16181d", "-frames:v", "1", MEDIA / "product-intro.webp")
    length = seconds(MEDIA / "product-intro-wide.mp4")
    facts = {"version": json.loads(FACTS.read_text("utf8"))["version"] + 1 if FACTS.exists() else 3, "made": datetime.date.today().isoformat(), "seconds": int(length),
             "chapters": [{"id": s["id"], "start": scene["lines"][0]["start"], "zh": "".join(s["lines"]), "en": " ".join(s["en"])} for scene, s in zip(timeline, scenes)]}
    FACTS.write_text(json.dumps(facts, ensure_ascii=False, indent=2) + "\n", "utf8", newline="\n")
    print(f"{length:.1f} s, version {facts['version']}")

if __name__ == "__main__": build(pathlib.Path(sys.argv[1]).resolve(), pathlib.Path(sys.argv[2]))
