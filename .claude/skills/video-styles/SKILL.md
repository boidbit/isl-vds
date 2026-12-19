---
name: video-styles
description: Use at the start of EVERY new film / story (new-film step 0-1) and whenever the owner asks "kitne style hain", "style list do", "kaun sa style". The full catalogue of our video styles (what each is, kit, skill, first film, cost) and the rule that the owner is OFFERED the options and ASKED for every story. Never pick a style silently.
---

# Video styles: catalogue + the "always ask" rule

**Rule (owner, 2026-12-18, on top of 2026-12-04): for EVERY story the owner gets the style options and is asked which one.**
Not once per project, not "same as last time": every new film. Skip the question only if the owner already named the
style for THIS film. Ask together with length (Short / lambi) and the Arabic card questions (`new-film` 3c2).
**Always say the style's NAME (owner, 2026-12-19, das-ghulam-ek-kalima: "ye video ki style konsi hai… har video me generation
se pahle puchi, agar already name hai to batao konsi hai"):** before generating ANY video, either ask (list below) or, when the
owner already named it, SAY which one it is ("Style: #3 Asli Duniya 3D") before building. Use the names of this table, never
only a kit or skill name, and repeat the style name in the camera plan, the sheet message and the render report.

## How to ask (Hinglish, short)
1. Show the list below as 1 line per style (name + what it looks like + cost), mark the best one for THIS story
   "(recommended)" with ONE reason (story-based: night room, desert, crowd, close face drama, quick/cheap...).
2. `AskUserQuestion` takes max 4 options: put the recommended style first, then the 2-3 next-best fits; everything
   else is reachable through "Other" (the owner types the number or name). Never hide a style because the tool has 4 slots:
   the text list above the question already shows all of them.
3. Then explain the camera plan (scene by scene) and wait for the owner's OK before building (CLAUDE.md "Styles").
4. After the choice, load that style's skill and always `motion-bar`. Log the style in `films/LOOKS-LOG.md`.

## The catalogue (status 2026-12-18)
| # | Style | What it is | Skill / kit | First film | Cost / speed |
|---|---|---|---|---|---|
| 1 | **Ink** | Everything SVG, ink lines + 3 colours (cobalt, salmon, mustard), hand-drawn feel | `ink-style`, `src/two-d/library/Ink.tsx` | `sau-qatl-ki-tauba` | Cheapest, fastest, Remotion only |
| 2 | **Hybrid 3D** | three.js real 3D world, our 2D puppets as cut-outs, colourful, camera always moving. The most used style (~25 films) | `hybrid-3d`, `src/three-d/library/*3D.tsx` | `test-3d-qabeela` | Medium; stills ~2.5 min each |
| 3 | **Asli Duniya 3D** (old names: Hybrid 3D Real, Hybrid 3D CC0; named 2026-12-19) | For the owner: "asli photo jaisi zameen, mitti, deewar, lakdi wali 3D duniya, din se shaam tak asli dhoop, usme hamare cartoon log + bade chehre ke close-up". Hybrid 3D, but the world uses REAL CC0 photo textures (Polyhaven) downloaded per film: `python3 scripts/fetch-env.py <polyhaven-id>` -> `public/env/`; kit `RealWorld / RealOrchard / RealPlaces / RealMadinah / RealMandi / RealModern.tsx`, look-pool cut-outs. NOT the old plain Hybrid 3D | `hybrid-3d` 9 + 9b | `aadha-seb-real` (also `jannati-kisan`, `ameer-se-aage-kaun`, `das-ghulam-ek-kalima`) | Medium; best "real place" feel; check licence CC0 per texture |
| 4 | **Gol-Sir Toon** | Bright warm toon 3D world + round-head 2D GolSir people, one-word captions, "follow the object" shot | `golsir-toon`, `GolSir.tsx`, `Toon3D.tsx` | `haathi-jo-ruk-gaya-short`, `registan-ka-oont`, `kaanton-wali-daali` | Medium; good for animals/journeys |
| 5 | **Ink + Hybrid 3D / Ink + Blender** | 3D world in ink colours + outlines, ink SVG people | `ink-style` + `hybrid-3d` or `blender-world` | `jahaz-ka-suraakh` v3 (Blender), `chori-ki-chadar` (three.js) | Medium-heavy |
| 6 | **Blender world + 2D people** | Fully animated Blender (Cycles) world, camera flies, real light/haze; 2D people glued to per-frame anchors. Frames render on 20 GitHub machines | `blender-world`, `blender/anim/kit.py` | `jahaz-ka-suraakh`, `ek-daana-zyada`, `godi-ka-bachcha-bola` | Heaviest; most cinematic |
| 7 | **Blender plates** | Still 3D Blender backgrounds (no world animation), 2D puppets on top | `blender-world` (plates), `blender/plates/` | `ek-khajoor-do-betiyan` | Cheaper than 6 |
| 8 | **Blender toon studio look** | Cycles toon set with hand-made numpy materials, real light, haze, AgX grade (Mughal hall sample: jaali, chandeliers, carpet, brocade) | `samples/toon-mahal/{common,patterns,toon,looks,toon-mahal}.py`, `blender-sample.yml`; reused in `blender/anim/khaali-ghar-ka-chor-toon.py` | sample `toon-mahal`, film test `khaali-ghar-ka-chor-toon` | New hall ~45-60 min (same hall re-made ~20-30 min, zero-kit ~1.5-2 h: estimates, not measured). Still an EXPERIMENT: say so when offering |
| 9 | **Old plate / SVG puppet** | Flat 2D plate + `Musafir` puppet | `src/two-d/Musafir.tsx` | early films | Only when the owner asks |

Abandoned (never offer): the old 3D engine `src/engine`, `src/library` (except `src/two-d`), `stories/`.

## Fit hints (a starting point for "recommended", not a rule)
- Real places, orchards, houses, markets, sky/ground feel -> **3 Asli Duniya 3D**.
- Animals, desert, journeys, kid-friendly warmth, one-word captions -> **4 Gol-Sir Toon**.
- Rich interiors, night, light shafts, palace/court drama, cinematic mood -> **8 Blender toon** (if the owner is happy to test) or **6 Blender world**.
- Quick, cheap, abstract or reflective story -> **1 Ink**.
- Variety: do not recommend the same style as the last 2 films in `films/LOOKS-LOG.md` unless the story clearly needs it.

## Keeping this list true
When a new style is added or a style changes (first film, new kit, cost), update THIS table and the one-line list in
CLAUDE.md "Styles" in the same commit, and tell the owner.
