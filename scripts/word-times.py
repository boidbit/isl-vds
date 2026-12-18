# Word start times inside every voiced line (skill blender-world), so actions land on the narrator's word:
#   python3 scripts/word-times.py <film-id> <ur|en> [model]   -> films/<id>/words-<lang>.json {"<scene>#<i>": [[word, sec], ...]}
# Needs faster-whisper (pip, in a venv in the scratchpad). Words are Whisper's spelling (Devanagari for ur); match
# them to the script by position/sound. Read with scripts/film-clock.ts.
import json
import os
import subprocess
import sys

import numpy as np
from faster_whisper import WhisperModel

fid, lang = sys.argv[1], sys.argv[2]
model = sys.argv[3] if len(sys.argv) > 3 else "medium"
vdir = f"public/voice/{fid}{'-en' if lang == 'en' else ''}"
timing = json.load(open(f"{vdir}/timing.json"))["lines"]
_film = json.load(open(f"films/{fid}/film.json")) if os.path.exists(f"films/{fid}/film.json") else {"scenes": []}
TILAWAT = {f"{sc['id']}#{i}" for sc in _film["scenes"] for i, l in enumerate(sc.get("lines", [])) if l.get("tilawat")}
# clips spoken in ARABIC (a dua whose voiceText is Arabic script): Whisper must listen in Arabic, not hi / en
_ar = lambda t: any("\u0600" <= c <= "\u06ff" for c in t)
ARABIC = {
    f"{sc['id']}#{i}"
    for sc in _film["scenes"]
    for i, l in enumerate(sc.get("lines", []))
    if _ar((l.get("voiceText", l["text"]) if lang == "ur" else l["en"].get("voiceText", l["en"]["text"])))
}
m = WhisperModel(model, device="cpu", compute_type="int8")
out = {}
for key, v in timing.items():
    if key in TILAWAT:
        continue  # qari recitation: no caption word times
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", "public/" + v["file"], "-ar", "16000", "-ac", "1", "-f", "s16le", "-"], capture_output=True).stdout
    audio = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    segs, _ = m.transcribe(audio, language="ar" if key in ARABIC else ("hi" if lang == "ur" else "en"), word_timestamps=True, condition_on_previous_text=False)
    out[key] = [[w.word.strip(), round(w.start, 2)] for s in segs for w in s.words]
    print(key, " ".join(f"{w}@{t}" for w, t in out[key]))
json.dump(out, open(f"films/{fid}/words-{lang}.json", "w"), ensure_ascii=False, indent=0)
