---
name: blender-world
description: Default visual style for new films (owner, 2026-12-02) - an animated 3D Blender world (camera flies, real light, living background) with our 2D puppets as the only 2D things, glued to the 3D ground by per-frame anchors. Covers the order of work (voice first, word clock, Blender script with kit.py, puppets on anchors, preview, GitHub render), the workflows voice.yml / blender-anim.yml / render-film.yml, and costs. Use with motion-bar.
---

# Blender world + 2D characters (default style)

Proven on the style sample (`blender/anim/hook_sample.py` + `src/two-d/samples/SampleHook2D.tsx`, composition
`sample-hook-2d`). Use it for every new film unless the owner asks for the old plate/SVG style. Quality bar: skill
`motion-bar`. Story and Islamic checks stay first (skills `story-craft`, `new-film`).

## Order of work (each film)
1. **film.json** (skill new-film): narration only (`narrator` quotes every character), short clauses that can be
   acted, `voice.tempo` `{ur: 1.2, en: 1.12}`, no "…" inside lines.
2. **Voice first:** push, run workflow **voice.yml** (`film`, `lang: both`) = ONE Gemini call per language; it
   commits `public/voice/<id>[-en]/` (lines, raw take, timing.json). Pull. Check words/s per line
   (2.5-4.5 is fine). A wrong split → re-cut without Gemini:
   `python3 scripts/align-cuts.py public/voice/<id>/raw/narrator.wav films/<id>/film.json ur /tmp/c.json medium`
   then (VOICE_RAW=1 now ignores the cache; align-cuts v2 aligns the whole script to the whole take) `VOICE_RAW=1 VOICE_CUTS=/tmp/c.json GEMINI_API_KEY=x npx tsx scripts/voice.ts <id> --lang ur`, commit
   (`git add -f public/voice/<id>`). faster-whisper: `python3 -m venv <scratch>/v && <scratch>/v/bin/pip install faster-whisper`.
2b. **Voice check BEFORE Blender/visuals (owner, 2026-12-04):** after voice.yml, always run align-cuts + word-times and read the words of every line: each line must start and end with its own first/last words (no words of the next line, no repeats); words/s 2.5-4.5. The pause-based cut mixes up lines that begin alike ("The king asked…"). Fix with VOICE_CUTS, never regenerate.
3. **Word clock:** `python3 scripts/word-times.py <id> ur` (→ `films/<id>/words-ur.json`) and
   `npx tsx scripts/film-clock.ts <id> ur` → frame of every scene, line and word. Set each scene's
   `nominal` to these frames (nominal = actual, so the Blender frames and the voice agree; the English video
   stretches ~5%, fine). Write the shot list: every clause → action on its word + camera move (motion-bar).
4. **Blender world:** `blender/anim/<id>.py` using `blender/anim/kit.py` (see its header). Top-level
   `FRAMES = <total nominal frames>`. Build the places once in one world, far apart if needed; light with
   `sky(mood)`; alive with `birds`, `smoke`, Ocean modifier, keyed props, far `crowd_batch` extras. One camera per
   sequence with `keycam` keys (ease), cuts only hidden in match moves. NO 3D people near the camera, no 3D hands:
   characters are 2D. `points(fr)` returns every puppet spot (feet on the ground, or a hand/face point) for
   `finish(CUTS, points, expo)`. Never build Allah, Prophets, angels or named Companions in any form.
5. **Puppets:** `src/two-d/films/<Name>.tsx`: every scene renders `<WorldFrame film f total>` + an SVG with
   puppets from `worldPts(anchors, f, total)` (`src/two-d/library/AnimWorld.tsx`: `WorldPerson`, `byDepth`,
   `asAnchor`; front close-ups with `MusafirFront` scaled from the spot's px/m). Import
   `public/anim/<id>/anchors.json` (make it locally: Blender `--anchors`). Lips: `ctx.talk("narrator")` on the
   quoted character. No colour grade over faces.
6. **Preview (one contact sheet):** local Blender (download blender-4.2.23-linux-x64 to the scratchpad) renders
   ~8 frames at `--w 270 --samples 8 --frames N-N` into `public/anim/<id>/` as `fNNNN.jpg` (gitignored), then
   `npx remotion still` those frames, tile, look, fix, send.
7. **After the owner's OK:** push, run **blender-anim.yml** (`film`; 20 machines, 720 px, 20 samples; ~45-60 min
   for 85 s): frames go to the release `anim-<id>` (frames.tar), anchors are committed. Pull. Then
   **render-film.yml** `lang: both` (voice is cached: 0 Gemini calls; it downloads the frames automatically).
   Then skill render-and-check (QA has the motion-bar rows).

## Ink + Blender (owner, 2026-12-04; first film `jahaz-ka-suraakh` v3)
The Blender world in the ink palette, people as ink SVG puppets (`library/Ink.tsx`).
- World: `flat()` matte palette materials (hard plank stripes with a wave texture), `ink_lines()` (kit.py: Freestyle
  outlines) and `finish(..., view="Standard")` so the palette colours stay true. Sky = flat gradient world keyed per
  mood; sea = ocean modifier with a hard 4-step ramp, masked out of the hull footprint (no water inside the ship).
- Things that read badly in 3D: transparent "god-ray" boxes (grey slabs + outlines) - draw light beams in Remotion
  from projected corner anchors instead (`HatchRays`); too much white foam (keep the white step above 0.97).
- One camera per scene that flies through the place (ladder, hatch, round the hull, up the mast); a camera parented
  to the moving ship for inside shots, a free one for outside shots; scene edges = soft dips.
- Puppets: `Man` in the film file scales the 1000-unit ink frame by `pxPerM * metres / 960`, a contact shadow,
  `faceTo()` for side views, `byDepth` for order. Frames as `PlateImage` keyed per frame (the render waits).
- Characters (owner, 2026-12-05): follow ink-style "Characters: right sizes, rich drawing" (screen-size ratio of
  people in one frame, child proportions, detailed acting puppets); people behind a counter/table are clipped by its
  projected box (ek-daana-zyada `CounterClip`).
- Preview: render ~12 key frames at `--w 540 --samples 12`, copy as jpg into `public/anim/<id>/`, Remotion stills
  of those frames -> ONE contact sheet for the owner before `blender-anim.yml`.

## Costs / limits
- Cycles CPU ≈ 13 s per 540 px frame on 4 cores: always split over machines (blender-anim.yml), never one job.
- GitHub free plan runs ~20 jobs at once; artifacts last 3 days, the release keeps the frames.
- Gemini free tier: 10 TTS calls a day per key; voice.yml uses 1 per language; renders reuse the committed voice.
