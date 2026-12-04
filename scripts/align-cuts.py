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


# Global alignment (v2): align the WHOLE script word list to the WHOLE Whisper word list, so two lines that begin with
# the same words ("The king asked, ...") cannot be mixed up (the old 3-word head match did exactly that).
script_words = []  # (normalised word, line index)
for li, tx in enumerate(texts):
    for w in tx.split():
        nw = norm(w)
        if nw:
            script_words.append((nw, li))
asr = [w[2] for w in words]
sm = difflib.SequenceMatcher(None, [w[0] for w in script_words], asr, autojunk=False)
m_asr = {}
for a, b, n in sm.get_matching_blocks():
    for k in range(n):
        m_asr[a + k] = b + k
first_idx = {}
for i, (_, li) in enumerate(script_words):
    first_idx.setdefault(li, i)
cuts = []
last_t = -1.0
for li in range(1, len(texts)):
    i = first_idx[li]
    j = None
    for k in range(i, min(i + 6, len(script_words))):  # first matched word of the line (within its first 6)
        if k in m_asr and script_words[k][1] == li:
            j = m_asr[k]
            break
    if j is None:
        print(f"line {li}: no matching words for '{texts[li][:30]}'")
        sys.exit(1)
    t = words[j][0]
    if t <= last_t:
        print(f"line {li}: cut {t:.2f}s is not after the previous cut {last_t:.2f}s")
        sys.exit(1)
    last_t = t
    cuts.append(round(snap(t), 3))
    print(f"line {li} at {t:.2f}s {texts[li][:28]}")
cov = sum(1 for i in range(len(script_words)) if i in m_asr) / max(1, len(script_words))
print(f"matched {cov:.0%} of the script words")
json.dump({"narrator": cuts}, open(out, "w"))
