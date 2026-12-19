#!/usr/bin/env python3
"""Index of every film ever made, on ALL branches + releases, and a "was this Hadith used?" check.

Why (owner, 2026-12-15): stories made on unmerged session branches were suggested again as "new"
(Muslim 2984 baadal-aur-baagh, Bukhari 2078 qarz-maaf tajir) because only main's films/ was checked.

  python3 scripts/films-index.py              # fetch all branches + releases, write FILMS-INDEX.md + docs/films-index.json
  python3 scripts/films-index.py --no-fetch   # same, from the refs already fetched
  python3 scripts/films-index.py check 2984            # any collection, number 2984 (letters like 2984a ignored)
  python3 scripts/films-index.py check "bukhari 2078"  # one collection + number
  python3 scripts/films-index.py check qarz            # keyword in slug / title / first script line
  npm run films:index / npm run films:check -- <query>

`check` reads MAIN only (owner, 2026-12-19: "sari branch nahi, bas main dekhni hai": every commit goes into main):
main's films/ + archive/films/ live (fetch of main alone) plus main's committed docs/films-index.json. Seconds, not minutes.
Give all numbers in ONE call: `npm run films:check -- 4423 6447 2979`. `--all` = the old full scan (every branch +
releases, minutes; only when the owner asks); --offline reads the local docs/films-index.json only. Exit code 0 = nothing found (free to use), 1 = already used (do not suggest).
Stdlib only.
"""
from __future__ import annotations

import json
import os
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MAIN = "claude/jolly-ramanujan-rxofi6"
REPO = "boidbit/isl-vds"
JSON_OUT = ROOT / "docs" / "films-index.json"
MD_OUT = ROOT / "FILMS-INDEX.md"
ARCHIVE = "archive/films"  # old films copied to main from unmerged branches (not built by the current engine)

COLL = {
    "bukhari": "Bukhari", "muslim": "Muslim", "tirmidhi": "Tirmidhi", "abu dawud": "Abu Dawud",
    "abudawud": "Abu Dawud", "abi dawud": "Abu Dawud", "ibn majah": "Ibn Majah", "ibnmajah": "Ibn Majah", "nasai": "Nasai",
    "nasa'i": "Nasai", "riyad": "Riyad as-Salihin", "tazkirat": "Tazkirat al-Awliya",
}
COLL_RE = re.compile(
    r"(bukhari|muslim|tirmidhi|ab[iu]\s*dawud|ibn\s*majah|nasa'?i|riyad[\w\s-]*?|tazkirat[\w\s-]*?)"
    r"\s*[:#]?\s*(\d+[a-z]?(?:\s*(?:/|,|\+|&|and)\s*\d+[a-z]?)*)",
    re.I,
)
QURAN_RE = re.compile(r"(?:quran|qur'an|al-[a-z]+|surah?\s+[a-z-]+)\s*(\d{1,3}):(\d{1,3})", re.I)


def git(*args: str, check: bool = True) -> str:
    r = subprocess.run(["git", "-C", str(ROOT), *args], capture_output=True, text=True)
    if check and r.returncode != 0:
        raise RuntimeError(r.stderr.strip())
    return r.stdout


def norm_coll(name: str) -> str:
    k = re.sub(r"\s+", " ", name.lower()).strip()
    for key, val in COLL.items():
        if k.startswith(key):
            return val
    return name.title()


def parse_refs(text: str) -> list[str]:
    out: list[str] = []
    for m in COLL_RE.finditer(text):
        coll = norm_coll(m.group(1))
        for num in re.split(r"\s*(?:/|,|\+|&|and)\s*", m.group(2)):
            if num:
                out.append(f"{coll} {num.lower()}")
    for m in QURAN_RE.finditer(text):
        out.append(f"Quran {int(m.group(1))}:{int(m.group(2))}")
    seen: list[str] = []
    for r in out:
        if r not in seen:
            seen.append(r)
    return seen


def bare(ref: str) -> str:
    """'Muslim 2984a' -> 'muslim 2984'."""
    return re.sub(r"(\d+)[a-z]$", r"\1", ref.lower())


def show(branch: str, path: str) -> str | None:
    r = subprocess.run(["git", "-C", str(ROOT), "show", f"{branch}:{path}"], capture_output=True, text=True)
    return r.stdout if r.returncode == 0 else None


def head_lines(text: str) -> str:
    """Lines of a script that name its source (not every Hadith it mentions in passing)."""
    lines = text.splitlines()
    keep = lines[:6] + [l for l in lines if re.search(r"source|reference|hawala|hadith:", l, re.I)]
    return "\n".join(keep)


def read_film(branch: str, folder: str) -> dict | None:
    names = git("ls-tree", "--name-only", f"{branch}:{folder}", check=False).split()
    if not names:
        return None
    title, refs, first = "", [], ""
    if "film.json" in names:
        try:
            d = json.loads(show(branch, f"{folder}/film.json") or "{}")
            title = d.get("title") or ""
            for r in (d.get("source") or {}).get("references") or []:
                refs += parse_refs(r) or [r.split(" http")[0].strip()]
        except json.JSONDecodeError:
            pass
    if "script.md" in names:
        s = show(branch, f"{folder}/script.md") or ""
        first = next((l.lstrip("# ").strip() for l in s.splitlines() if l.strip()), "")
        if not refs:
            refs = parse_refs(head_lines(s))
    if "source.md" in names and not refs:
        refs = parse_refs(head_lines(show(branch, f"{folder}/source.md") or ""))
    uniq: list[str] = []
    for r in refs:
        if r not in uniq:
            uniq.append(r)
    return {"title": title or first, "first_line": first[:140], "refs": uniq, "files": names}


def releases() -> dict[str, dict]:
    """tag film-<slug> -> {date, assets}. Uses gh if present, else GITHUB_TOKEN + urllib; {} on failure."""
    data: list = []
    try:
        page = 1
        while True:
            r = subprocess.run(["gh", "api", f"repos/{REPO}/releases?per_page=100&page={page}"],
                               capture_output=True, text=True)
            if r.returncode != 0:
                raise RuntimeError(r.stderr)
            chunk = json.loads(r.stdout)
            data += chunk
            if len(chunk) < 100:
                break
            page += 1
    except Exception:
        try:
            import urllib.request
            req = urllib.request.Request(f"https://api.github.com/repos/{REPO}/releases?per_page=100")
            tok = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN")
            if tok:
                req.add_header("Authorization", f"Bearer {tok}")
            data = json.loads(urllib.request.urlopen(req, timeout=30).read())
        except Exception as e:  # noqa: BLE001
            print(f"warning: releases not read ({e}); release column left as before", file=sys.stderr)
            return {}
    out = {}
    for rel in data:
        tag = rel.get("tag_name", "")
        if tag.startswith("film-"):
            out[tag[5:]] = {"date": (rel.get("published_at") or "")[:10], "assets": len(rel.get("assets") or [])}
    return out


def build(fetch: bool, only_main: bool = False) -> dict:
    if fetch:
        spec = f"+refs/heads/{MAIN}:refs/remotes/origin/{MAIN}" if only_main else "+refs/heads/*:refs/remotes/origin/*"
        depth = [] if only_main else ["--depth", "1"]  # a depth-1 fetch of main cuts its history: merges with main then fail
        r = subprocess.run(["git", "-C", str(ROOT), "fetch", "--quiet", *depth, "origin", spec],
                           capture_output=True, text=True)
        if r.returncode != 0:
            print(f"warning: fetch failed: {r.stderr.strip()}", file=sys.stderr)
    branches = [b.strip() for b in git("branch", "-r", "--format=%(refname:short)").splitlines()
                if b.strip() and not b.strip().endswith("/HEAD") and b.strip() != "origin"]
    if only_main:
        branches = [b for b in branches if b == f"origin/{MAIN}"] or ["HEAD"]
    main_ref = f"origin/{MAIN}" if f"origin/{MAIN}" in branches else "HEAD"
    films: dict[str, dict] = {}

    def add(branch: str, folder: str, slug: str, archived: bool = False) -> None:
        info = read_film(branch, folder)
        if info is None:
            return
        f = films.setdefault(slug, {"slug": slug, "title": "", "first_line": "", "refs": [],
                                    "on_main": False, "archived_on_main": False, "branches": []})
        on_main = branch == main_ref
        if on_main and not archived:
            f["on_main"] = True
        if on_main and archived:
            f["archived_on_main"] = True
        if not on_main and branch.removeprefix("origin/") not in f["branches"]:
            f["branches"].append(branch.removeprefix("origin/"))
        # main's copy wins for title/refs; otherwise the first branch that has them
        if on_main or not f["title"]:
            f["title"] = info["title"] or f["title"]
            f["first_line"] = info["first_line"] or f["first_line"]
        for r in info["refs"]:
            if r not in f["refs"]:
                f["refs"].append(r)

    for b in sorted(branches, key=lambda x: (x != main_ref, x)):
        for kind, base in (("films", "films"), ("archive", ARCHIVE)):
            for name in git("ls-tree", "--name-only", f"{b}:{base}", check=False).split():
                if not name.endswith(".md") and not name.startswith("test-"):  # test-* folders are voice/look tests, not stories
                    add(b, f"{base}/{name}", name, archived=kind == "archive")
    rel = {} if only_main else releases()
    old = {}
    if JSON_OUT.exists() and not rel:
        old = {f["slug"]: f.get("release") for f in json.loads(JSON_OUT.read_text()).get("films", [])}
    for slug, f in films.items():
        f["release"] = rel.get(slug) if rel else old.get(slug)
        f["branches"].sort()
    for slug, r in rel.items():  # a release whose folder is on no branch any more
        if slug not in films:
            films[slug] = {"slug": slug, "title": "(folder on no branch; only the release exists)", "first_line": "",
                           "refs": [], "on_main": False, "archived_on_main": False, "branches": [], "release": r}
    return {"generated_from": f"{len(branches)} branches + releases", "films": sorted(films.values(), key=lambda x: x["slug"])}


def main_index() -> dict:
    """Main only (owner, 2026-12-19): main's films/ live + main's committed index (which already lists every film)."""
    idx = build(fetch=True, only_main=True)
    committed = git("show", f"origin/{MAIN}:docs/films-index.json", check=False)
    try:
        extra = json.loads(committed or JSON_OUT.read_text())["films"]
    except Exception:  # noqa: BLE001
        extra = []
    have = {f["slug"] for f in idx["films"]}
    idx["films"] += [f for f in extra if f["slug"] not in have]
    idx["generated_from"] = "main"
    return idx


def write(index: dict) -> None:
    JSON_OUT.write_text(json.dumps(index, ensure_ascii=False, indent=1) + "\n")
    rows = index["films"]
    missing = [f for f in rows if not f["on_main"]]
    lines = [
        "# Films index: every film ever made (all branches + releases)",
        "",
        "Generated by `npm run films:index` (scripts/films-index.py); do not edit by hand.",
        "**Before suggesting or starting any story:** `npm run films:check -- <hadith number or keyword>`",
        "(or search this page for the bare number, e.g. `2984` for Muslim 2984a). Exit 1 = already made, do not",
        "suggest it as new. A story told from the same Hadith counts as made, whatever its title.",
        "",
        f"{len(rows)} films; {len(rows) - len(missing)} on main, {len(missing)} only on other branches"
        " (copied to `archive/films/` when marked so).",
        "",
        "| Film (slug) | Title | Hadith / ayat | Where | Release |",
        "|---|---|---|---|---|",
    ]
    for f in rows:
        if f["on_main"]:
            where = "main"
        elif f["archived_on_main"]:
            where = "main archive/films; " + ", ".join(f["branches"][:2])
        else:
            where = ", ".join(f["branches"][:3]) + (" …" if len(f["branches"]) > 3 else "") or "-"
        rel = f["release"]
        rel_s = f"film-{f['slug']} ({rel['date']})" if rel else "-"
        refs = "; ".join(f["refs"]) or "?"
        title = (f["title"] or "").replace("|", "/")
        lines.append(f"| {f['slug']} | {title} | {refs} | {where} | {rel_s} |")
    lines.append("")
    MD_OUT.write_text("\n".join(lines))
    print(f"wrote {MD_OUT.relative_to(ROOT)} + {JSON_OUT.relative_to(ROOT)}: {len(rows)} films, "
          f"{len(missing)} not on main: {', '.join(f['slug'] for f in missing) or 'none'}")


def check(query: str, index: dict) -> int:
    q = query.strip().lower()
    m = re.fullmatch(r"([a-z' -]+?)\s*[:#]?\s*(\d+)[a-z]?", q)
    num_only = re.fullmatch(r"(\d+)[a-z]?", q)
    ayah = re.fullmatch(r"(?:quran\s*)?(\d{1,3}):(\d{1,3})", q)
    hits = []
    for f in index["films"]:
        refs = [bare(r) for r in f["refs"]]
        if num_only:
            ok = any(re.search(rf"(?<![\d:]){num_only.group(1)}(?![\d:])", r) for r in refs)
        elif ayah:
            ok = f"quran {int(ayah.group(1))}:{int(ayah.group(2))}" in refs
        elif m and not q.replace(" ", "").isalpha():
            coll = norm_coll(m.group(1))
            if coll in COLL.values():
                ok = f"{coll.lower()} {m.group(2)}" in refs
            else:  # unknown collection word ("sunan 4901"): match the number alone
                ok = any(re.search(rf"(?<![\d:]){m.group(2)}(?![\d:])", r) for r in refs)
        else:
            hay = " ".join([f["slug"], f["title"], f["first_line"]]).lower()
            ok = all(w in hay for w in q.split())
        if ok:
            hits.append(f)
    if not hits:
        print(f"'{query}': not used in any film (checked: {index.get('generated_from', 'index')}). Free to suggest.")
        return 0
    print(f"'{query}': ALREADY MADE, do not suggest as new:")
    for f in hits:
        where = "main" if f["on_main"] else ("main archive/films" if f["archived_on_main"] else ", ".join(f["branches"]))
        rel = f"release film-{f['slug']} ({f['release']['date']})" if f["release"] else "no release"
        print(f"  - {f['slug']} | {f['title']} | {'; '.join(f['refs'])} | {where} | {rel}")
    return 1


def main() -> int:
    args = sys.argv[1:]
    if args and args[0] == "check":
        rest = [a for a in args[1:] if not a.startswith("--")]
        if not rest:
            print("usage: films-index.py check <hadith number | 'bukhari 2078' | keyword> [--offline]")
            return 2
        if "--offline" in args or not (ROOT / ".git").exists():
            index = json.loads(JSON_OUT.read_text())
        else:
            try:
                index = build(fetch=True) if "--all" in args else main_index()
            except Exception as e:  # noqa: BLE001
                print(f"warning: live index failed ({e}); using committed docs/films-index.json", file=sys.stderr)
                index = json.loads(JSON_OUT.read_text())
        code = 0
        for q in rest:
            code = max(code, check(q, index))
        return code
    write(build(fetch="--no-fetch" not in args))
    return 0


if __name__ == "__main__":
    sys.exit(main())
