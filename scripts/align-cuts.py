# Find where each line starts in one TTS take with Whisper word timestamps, so voice.ts can cut the take exactly
# (VOICE_CUTS=<json>). Used when the pause-based cut is wrong (Gemini often leaves only short pauses between lines).
#   python3 scripts/align-cuts.py <take.wav> <film.json> <ur|en> <out.json> [model]
# Needs faster-whisper (pip). Output: {"narrator": [cut seconds in the raw take, one per line boundary]}.
import difflib
import json
import os
import re
import subprocess
import sys
import unicodedata

import numpy as np
from faster_whisper import WhisperModel

wav, film_path, lang, out = sys.argv[1:5]
model = sys.argv[5] if len(sys.argv) > 5 else "small"
film = json.load(open(film_path))
# platform endings (film.json "endings") are spoken at the end of the same take unless voice.endingsCall = "separate"
# (then pass a take of the endings only with ENDINGS_ONLY=1)
# a text-only ending ("noVoice": true, owner 2026-12-19) is not in the take: never look for its words
ENDS = [film["endings"][p] for p in ("youtube", "instagram", "facebook") if p in film.get("endings", {}) and not film["endings"][p].get("noVoice")] if film.get("endings") else []
SEPARATE = film.get("voice", {}).get("endingsCall") == "separate"
if os.environ.get("ENDINGS_ONLY") == "1":
    all_lines = ENDS
else:
    all_lines = [l for sc in film["scenes"] for l in sc["lines"] if not l.get("tilawat")] + ([] if SEPARATE else ENDS)  # tilawat = qari recording, not in the take
texts = [(l.get("voiceText", l["text"]) if lang == "ur" else l["en"].get("voiceText", l["en"]["text"])) for l in all_lines]


def norm(s):
    s = unicodedata.normalize("NFD", s.lower())
    s = "".join(c for c in s if unicodedata.category(c)[0] == "L")  # letters only: drops matras, nuqta, punctuation
    return s


raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", wav, "-ar", "16000", "-ac", "1", "-f", "s16le", "-"], capture_output=True).stdout
audio = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
import os
cache = out + ".words.json"  # Whisper is slow: keep its words next to the output and reuse them
if os.path.exists(cache):
    words = [tuple(x) for x in json.load(open(cache))]
else:
    m = WhisperModel(model, device="cpu", compute_type="int8")
    segs, _ = m.transcribe(audio, language="hi" if lang == "ur" else "en", word_timestamps=True, condition_on_previous_text=False, beam_size=5)
    words = [(w.start, w.end, norm(w.word)) for s in segs for w in s.words]
    json.dump(words, open(cache, "w"), ensure_ascii=False)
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
    # Whisper's start of the next line's first word is accurate to ~0.1 s: cut in the pause that ends just before it
    # (window [t-0.35, t+0.05]); with no pause detected there, cut 0.1 s before the word. (A wider window picked the pause
    # of a neighbouring sentence and moved words into the wrong line.)
    near = [(a, b) for a, b in sil if t - 0.35 <= b <= t + 0.05]
    if not near:
        return t - 0.1
    a, b = max(near, key=lambda ab: ab[1])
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
prev_j = 0
for li in range(1, len(texts)):
    i = first_idx[li]
    j = None
    for k in range(i, min(i + 6, len(script_words))):  # first matched word of the line (within its first 6)
        if k in m_asr and script_words[k][1] == li:
            j = m_asr[k]
            break
    if j is None:
        # Whisper spells Hindustani words differently from the script: fuzzy match the first 3 words near where the line
        # should start (previous start + the word count of the previous line, +-5 words)
        e = prev_j + len(texts[li - 1].split())
        sw = [norm(w) for w in texts[li].split()[:3]]
        best, j = -1.0, None
        for c in range(max(prev_j + 1, e - 5), min(len(words) - 1, e + 6)):
            per = sum(difflib.SequenceMatcher(None, a, asr[c + k] if c + k < len(asr) else "").ratio() for k, a in enumerate(sw)) / len(sw)
            whole = "".join(sw)
            cat = difflib.SequenceMatcher(None, whole, "".join(asr[c : c + 4])[: len(whole) + 3]).ratio()  # merged / split words
            sc = max(per, cat)
            sc -= 0.01 * abs(c - e)
            if sc > best:
                best, j = sc, c
        if j is None or best < 0.35:
            # Whisper sometimes drops a short line completely: cut in the first real pause (>= 0.5 s) after the
            # previous line's last heard word instead, and keep going
            prev_words = [m_asr[k] for k in range(len(script_words)) if k in m_asr and script_words[k][1] == li - 1]
            after = words[max(prev_words)][1] if prev_words else last_t + 0.8
            gaps = [(a, b) for a, b in sil if a >= after - 0.05 and b - a >= 0.5]
            if not gaps:
                print(f"line {li}: no matching words for '{texts[li][:30]}' (best {best:.2f})")
                sys.exit(1)
            a, b = gaps[0]
            last_t = (a + b) / 2
            cuts.append(round(last_t, 3))
            print(f"line {li}: not heard by Whisper, cut in the pause at {last_t:.2f}s after the previous line")
            continue
        print(f"line {li}: fuzzy match ({best:.2f})")
    prev_j = j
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
