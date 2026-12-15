# Real word times for captions (owner 2026-12-04: the captions must match the voice, in BOTH languages).
#   python3 scripts/caption-times.py <film-id> <ur|en>
# Needs films/<id>/words-<lang>.json (scripts/word-times.py: Whisper words with start seconds per line) and the voice
# timing. Aligns the script's own words (the words shown as captions) to Whisper's words with a Needleman-Wunsch
# alignment on word similarity (Whisper spells Hindustani differently; only similarity is used, never exact text),
# interpolates words Whisper missed, and writes [word, start second] into public/voice/<id>[-en]/timing.json -> lines[key].words.
import difflib
import json
import re
import sys
import unicodedata

fid, lang = sys.argv[1], sys.argv[2]
film = json.load(open(f"films/{fid}/film.json"))
vdir = f"public/voice/{fid}{'-en' if lang == 'en' else ''}"
timing = json.load(open(f"{vdir}/timing.json"))
asr_all = json.load(open(f"films/{fid}/words-{lang}.json"))


def norm(s):
    s = unicodedata.normalize("NFD", s.lower())
    return "".join(c for c in s if unicodedata.category(c)[0] == "L")


def align(script, asr):
    n, m = len(script), len(asr)
    GAP = -0.45
    sc = [[0.0] * (m + 1) for _ in range(n + 1)]
    bt = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        sc[i][0] = i * GAP
        bt[i][0] = 1
    for j in range(1, m + 1):
        sc[0][j] = j * GAP
        bt[0][j] = 2
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            r = difflib.SequenceMatcher(None, script[i - 1], asr[j - 1][2]).ratio()
            diag = sc[i - 1][j - 1] + (r * 2 - 0.9)
            up, left = sc[i - 1][j] + GAP, sc[i][j - 1] + GAP
            best = max(diag, up, left)
            sc[i][j] = best
            bt[i][j] = 0 if best == diag else (1 if best == up else 2)
    i, j, pairs = n, m, {}
    while i > 0 and j > 0:
        if bt[i][j] == 0:
            if difflib.SequenceMatcher(None, script[i - 1], asr[j - 1][2]).ratio() >= 0.45:
                pairs[i - 1] = j - 1
            i, j = i - 1, j - 1
        elif bt[i][j] == 1:
            i -= 1
        else:
            j -= 1
    return pairs


changed = 0
ends = [{"id": f"outro-{p}", "lines": [film["endings"][p]]} for p in ("youtube", "instagram", "facebook")] if film.get("endings") else []
for sc in film["scenes"] + ends:
    for idx, line in enumerate(sc["lines"]):
        key = f"{sc['id']}#{idx}"
        if key not in timing["lines"] or key not in asr_all or line.get("tilawat"):
            continue
        shown = (line["text"] if lang == "ur" else line["en"]["text"]).split()
        basis = re.sub(r"\[[^\]]*\]", " ", line.get("voiceText", line["text"]) if lang == "ur" else line["en"].get("voiceText", line["en"]["text"])).split()  # [whispers] tags are never spoken
        asr = [(w, t, norm(w)) for w, t in asr_all[key]]
        asr = [a for a in asr if a[2]]
        sw = [norm(w) for w in basis]
        dur = timing["lines"][key]["seconds"]
        pairs = align(sw, asr)
        t = [None] * len(basis)
        for i, j in pairs.items():
            t[i] = asr[j][1]
        # interpolate gaps; leading unmatched start at the first ASR word (or 0), trailing continue at ~0.3 s a word
        known = [i for i, v in enumerate(t) if v is not None]
        if not known:
            t = [dur * i / max(1, len(t)) for i in range(len(t))]
        else:
            for i in range(known[0]):
                t[i] = max(0.0, t[known[0]] - 0.3 * (known[0] - i))
            for a, b in zip(known, known[1:] + [None]):
                if b is None:
                    for i in range(a + 1, len(t)):
                        t[i] = min(dur - 0.05, t[a] + 0.3 * (i - a))
                else:
                    for i in range(a + 1, b):
                        t[i] = t[a] + (t[b] - t[a]) * (i - a) / (b - a)
        for i in range(1, len(t)):  # strictly increasing
            if t[i] <= t[i - 1]:
                t[i] = t[i - 1] + 0.05
        # displayed words follow the basis words 1:1 (or by relative position if the counts differ)
        out = []
        for k, w in enumerate(shown):
            i = k if len(shown) == len(basis) else round(k * (len(basis) - 1) / max(1, len(shown) - 1))
            out.append([w, round(min(t[i], max(0.0, dur - 0.05)), 2)])
        timing["lines"][key]["words"] = out
        cov = len(pairs) / max(1, len(basis))
        if cov < 0.8:
            print(f"  low match {key}: {cov:.0%}")
        changed += 1
json.dump(timing, open(f"{vdir}/timing.json", "w"))
print(f"{fid} {lang}: caption words for {changed} lines -> {vdir}/timing.json")
