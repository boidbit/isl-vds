# Word-for-word check of the voice against the script (owner, 2026-12-13: "sallallahu alaihi wasallam do baar mein
# bola, last mein 'dukhi' kyon bola, kya check nahi kar raha"). Run after word-times.py (Whisper words of every clip):
#   python3 scripts/voice-check.py <film-id> <ur|en>   -> films/<id>/voice-check-<lang>.txt, exit 1 on a problem
# Per clip it compares what Whisper heard with the line's script text (letters only, so Whisper's Devanagari
# spelling still matches) and flags: words of the NEXT/previous line bleeding in (extra at the start or end), words
# cut off (missing at the start or end), a line that does not match at all, sound after the last word (a stray
# half word that Whisper drops), and the salawat (ﷺ / sallallahu alaihi wasallam) split over two clips or said a
# different number of times than the script.
import difflib
import json
import os
import sys
import unicodedata
import wave

import numpy as np

fid, lang = sys.argv[1], sys.argv[2]
film = json.load(open(f"films/{fid}/film.json"))
vdir = f"public/voice/{fid}{'-en' if lang == 'en' else ''}"
timing = json.load(open(f"{vdir}/timing.json"))["lines"]
heard = json.load(open(f"films/{fid}/words-{lang}.json"))

SALAWAT = {"ur": "सल्लल्लाहु अलैहि वसल्लम", "en": "sallallahu alaihi wasallam"}[lang]


def norm(s):
    s = s.replace("ﷺ", SALAWAT)
    s = unicodedata.normalize("NFD", s.lower())
    return "".join(c for c in s if unicodedata.category(c)[0] == "L" and c not in "aeiouy")  # consonant skeleton


def script_text(l):
    if lang == "ur":
        return l.get("voiceText", l["text"])
    return l["en"].get("voiceText", l["en"]["text"])


lines = [(f"{sc['id']}#{i}", script_text(l)) for sc in film["scenes"] for i, l in enumerate(sc["lines"]) if not l.get("tilawat")]
lines += [(f"outro-{p}#0", script_text(film["endings"][p])) for p in ("youtube", "instagram", "facebook") if film.get("endings", {}).get(p)]


def tail_sound(file, last_word_at):
    """Seconds of speech-loud sound that start well after the last word Whisper heard (a stray half word)."""
    w = wave.open(file)
    x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float)
    sr = w.getframerate()
    hop = int(0.05 * sr)
    db = [20 * np.log10(np.sqrt((x[i : i + hop] ** 2).mean()) + 1) for i in range(0, len(x) - hop, hop)]
    loud = [i * 0.05 for i, d in enumerate(db) if d > 55]
    # the last word itself lasts up to ~1 s; loud sound after a >0.35 s quiet gap beyond that is something else
    late = [t for t in loud if t > last_word_at + 0.4]
    if not late:
        return 0.0
    gaps = [b - a for a, b in zip([last_word_at] + late, late)]
    return round(late[-1] - late[0] + 0.05, 2) if max(gaps) > 0.35 else 0.0


problems, report = [], []
sal_script = sal_heard = 0
for key, text in lines:
    want = norm(text)
    words = heard.get(key, [])
    got = norm(" ".join(w for w, _ in words))
    sal_script += text.count("ﷺ") + text.lower().count("wasallam") + text.count("वसल्लम")
    sal_heard += sum(1 for w, _ in words if norm(w).endswith(norm("wasallam" if lang == "en" else "वसल्लम")) or "ﷺ" in w)
    sm = difflib.SequenceMatcher(None, want, got, autojunk=False)
    ratio = sm.ratio()
    blocks = [b for b in sm.get_matching_blocks() if b.size >= 2]
    issues = []
    if blocks:
        first, last = blocks[0], blocks[-1]
        if first.b > 3:
            issues.append(f"extra at start: '{got[: first.b]}'")
        if first.a > 3:
            issues.append(f"missing at start: '{want[: first.a]}'")
        if len(got) - (last.b + last.size) > 3:
            issues.append(f"extra at end: '{got[last.b + last.size :]}'")
        if len(want) - (last.a + last.size) > 3:
            issues.append(f"missing at end: '{want[last.a + last.size :]}'")
    if ratio < (0.55 if lang == "ur" else 0.75):
        issues.append(f"does not match the script ({ratio:.0%})")
    if words and key in timing:
        extra = tail_sound(f"public/{timing[key]['file']}", words[-1][1])
        if extra > 0.1:
            issues.append(f"{extra}s of sound after the last word (stray half word?)")
    report.append(f"{'OK ' if not issues else 'BAD'} {key:20s} {ratio:4.0%}  script: {text}\n{'':25s}heard:  {' '.join(w for w, _ in words)}")
    for i in issues:
        report.append(f"{'':25s}!! {i}")
        problems.append(f"{key}: {i}")
if sal_heard != sal_script:
    problems.append(f"salawat said {sal_heard}x in the clips, script has it {sal_script}x (split over two clips or repeated?)")
report.append(f"\nsalawat: script {sal_script}x, heard {sal_heard}x")
report.append("RESULT: " + ("OK, every clip says exactly its line" if not problems else f"{len(problems)} problem(s):\n  " + "\n  ".join(problems)))
out = f"films/{fid}/voice-check-{lang}.txt"
open(out, "w").write("\n".join(report) + "\n")
print("\n".join(report))
sys.exit(1 if problems else 0)
