# Find where each line starts in one TTS take with Whisper word timestamps, so voice.ts can cut the take exactly
# (VOICE_CUTS=<json>). Used when the pause-based cut is wrong (Gemini often leaves only short pauses between lines).
#   python3 scripts/align-cuts.py <take.wav> <film.json> <ur|en> <out.json> [model]
# Needs faster-whisper (pip). Output: {"narrator": [cut seconds in the raw take, one per line boundary]}.
import difflib
import json
import re
import subprocess
import sys
import unicodedata

import numpy as np
from faster_whisper import WhisperModel

wav, film_path, lang, out = sys.argv[1:5]
model = sys.argv[5] if len(sys.argv) > 5 else "small"
film = json.load(open(film_path))
texts = [(l["voiceText"] if lang == "ur" else l["en"].get("voiceText", l["en"]["text"])) for sc in film["scenes"] for l in sc["lines"]]


def norm(s):
    s = unicodedata.normalize("NFD", s.lower())
    s = "".join(c for c in s if unicodedata.category(c)[0] == "L")  # letters only: drops matras, nuqta, punctuation
    return s


raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", wav, "-ar", "16000", "-ac", "1", "-f", "s16le", "-"], capture_output=True).stdout
audio = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
m = WhisperModel(model, device="cpu", compute_type="int8")
segs, _ = m.transcribe(audio, language="hi" if lang == "ur" else "en", word_timestamps=True, condition_on_previous_text=False, beam_size=5)
words = [(w.start, w.end, norm(w.word)) for s in segs for w in s.words]
words = [w for w in words if w[2]]

# silences of the take: a cut is snapped into the pause just before the next line's first word
sil = []
det = subprocess.run(["ffmpeg", "-i", wav, "-af", "silencedetect=n=-36dB:d=0.1", "-f", "null", "-"], capture_output=True, text=True).stderr
st = None
for mm in re.finditer(r"silence_(start|end): ([0-9.]+)", det):
    if mm.group(1) == "start":
        st = float(mm.group(2))
    elif st is not None:
        sil.append((st, float(mm.group(2))))
        st = None


def snap(t):
    # the pause that ends closest to where Whisper heard the next line's first word (it hears words a bit late)
    near = [(a, b) for a, b in sil if t - 0.6 <= b <= t + 1.0]
    if not near:
        return t
    a, b = min(near, key=lambda ab: abs(ab[1] - t))
    return (a + b) / 2


cuts = []
pos = 0
for i in range(1, len(texts)):
    head = norm("".join(texts[i].split()[:3]))
    best, best_j = 0.0, None
    for j in range(pos + 1, len(words)):
        cand = "".join(w[2] for w in words[j : j + 4])[: len(head) + 4]
        r = difflib.SequenceMatcher(None, head, cand[: len(head)]).ratio()
        if r > best + 0.02:
            best, best_j = r, j
        if words[j][0] - (words[pos][0] if pos < len(words) else 0) > 25:
            break
    if best_j is None or best < 0.45:
        print(f"line {i}: no match for '{texts[i][:30]}' (best {best:.2f})")
        sys.exit(1)
    cuts.append(round(snap(words[best_j][0]), 3))
    pos = best_j
    print(f"line {i} at {words[best_j][0]:.2f}s ({best:.2f}) {texts[i][:28]}")
json.dump({"narrator": cuts}, open(out, "w"))
