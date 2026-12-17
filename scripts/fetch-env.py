#!/usr/bin/env python3
"""Fetch real CC0 textures (Poly Haven, https://polyhaven.com, licence CC0) for the hybrid-3D worlds.

Usage:  python3 scripts/fetch-env.py sand_01 mud_cracked_dry_03 palm_tree_bark old_planks_02
Writes: public/env/<id>/diff.jpg (colour), nor.jpg (normal, OpenGL), rough.jpg (roughness), all 1k,
        and appends the author line to public/env/CREDITS.md. CC0 = monetised YouTube is fine (no credit needed;
        the credits file is just for our own record). Same idea as scripts/fetch-sfx for sounds.
"""
import json
import os
import sys
import urllib.request

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "env")
RES = "1k"
MAPS = {"Diffuse": "diff.jpg", "nor_gl": "nor.jpg", "Rough": "rough.jpg"}


def get(url: str) -> bytes:
    with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "film-assets/1.0"}), timeout=60) as r:
        return r.read()


def main(ids: list[str]) -> None:
    os.makedirs(ROOT, exist_ok=True)
    credits = os.path.join(ROOT, "CREDITS.md")
    have = open(credits).read() if os.path.exists(credits) else "# Real textures (Poly Haven, CC0)\n\nCC0 = no credit needed, no restriction; this list is for our own record.\n\n"
    for i in ids:
        files = json.loads(get(f"https://api.polyhaven.com/files/{i}"))
        info = json.loads(get(f"https://api.polyhaven.com/info/{i}"))
        out = os.path.join(ROOT, i)
        os.makedirs(out, exist_ok=True)
        for key, name in MAPS.items():
            try:
                url = files[key][RES]["jpg"]["url"]
            except KeyError:
                print(f"  {i}: no {key} at {RES}/jpg, skipped")
                continue
            with open(os.path.join(out, name), "wb") as f:
                f.write(get(url))
            print(f"  {i}/{name}")
        line = f"- `{i}` by {', '.join(info.get('authors', {}).keys()) or '?'}: https://polyhaven.com/a/{i}\n"
        if line not in have:
            have += line
    with open(credits, "w") as f:
        f.write(have)


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    main(sys.argv[1:])
