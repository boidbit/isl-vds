---
name: golsir-toon
description: Use when a film or scene is made in the "Gol-Sir Toon" style (owner approved 2026-12-08 from a viral 3D-explainer Short; test `test-toon-kankar`) - a warm, bright toon 3D world (three.js) with round-head 2D GolSir people and 2D toon animals, faces that act on every word, one-word captions, and a "follow the object" signature shot. Covers the kit, look, shots, 9:16 framing, Islamic tone rules and the checklist before showing the owner.
---

# Gol-Sir Toon style (owner, 2026-12-08: "style to sahi lagi … skill me dal ke ek name se")

Reference: a viral 66 s 3D-explainer Short (toon 3D world + round-head 2D people, one word on screen at a time).
Approved test: composition `test-toon-kankar` (`src/three-d/ToonKankarTest.tsx`, 27 s, haathi-jo-ruk-gaya s8 voice).
It is one of the styles asked before every new film (CLAUDE.md "Styles"); keep `motion-bar` + the owner's pace rule
(a new picture every 3-5 s, soft dips, the camera always moves).

## 1. Kit
- People: `src/two-d/library/GolSir.tsx` `GolSir` (feet at x,y; `s` = px per unit; `GOL_UNITS` 4.9 tall, head centre
  `GOL_HEAD_Y` 3.8). Views `front | 3q | side | back` (+`flip`), `walk`/`amp` (1 walk, 1.7 run), arms
  `down | spear | shield-up | cover | pump`, face `lookX/lookY, brow, wide, mouth (flat|o|frown|smile|grit), open,
  blink, headUp, tilt`, `recoil`. Look = `GolLook` (skin, tunic, trim, belt, gear helmet|turban|cap, flap, beard,
  spear, shield). `faceless` drops eyes/brows/mouth/beard (see 5).
- Animals / hero props are 2D toon drawings too (`ToonBird`: swallow with beak + claw pebbles, `released`), never
  code-primitive 3D in a close-up (lesson: the 3D bird looked like green leaves up close). `ToonDust` = impact burst.
- 3D: `src/three-d/library/Toon3D.tsx` (`TOON_MORNING`, `TOON_STORM` lights, `ToonClouds` painted sprites,
  `birdToWorld`, `HeroBird`, `HeroPebble`), `World3D.tsx` (`World3D`, `CameraRig`, `PostFX`, `shotCamera`, `project`),
  worlds from `Feel3D.tsx` etc. (`MakkahValley smooth`, `Army3D toon` = big round heads that match GolSir far away).
- Placing a person: project the HEAD point (`feet + h*GOL_HEAD_Y/GOL_UNITS`), `s = pxPerM*h/GOL_UNITS`, draw feet at
  `head.y + GOL_HEAD_Y*s`; sort by distance (far first); skip `!inFront`.
- Turnaround sheet: a 2-frame sheet composition (see `GolSirSheet`) → `docs/turnarounds/<id>-1.jpg`. Each lead gets a
  NEW look (skin/tunic/gear/beard colours), logged in `films/LOOKS-LOG.md` (fresh look every film).

## 2. Look
- Bright and warm like the reference: high sun (`sun` y ≥ 0.7, behind/side of most cameras), blue sky, cream
  painted clouds placed HIGH (190-390 m) so valley hills never hide them, smooth clean ground (no grain up close).
- Drama = sky colour + darker western band + more birds/dust, never a murky frame: storms use `TOON_STORM` (still
  readable), max mix ~0.8. Check every frame for "dark brown wall" (big basalt hill filling the frame) and re-aim.
- Faces act on every word: eyes go up on "upar", wide + brows up + "o" mouth on fear, blink every few seconds, small
  head tilt; bodies act (shield over the head, hands on the head, recoil, run toward the camera).

## 3. Shots (6+ kinds per film, never the same twice in a row)
- Medium close-up of the lead (head ~60% of the width), push-in.
- Over-the-shoulder (back view, lower-left) that tilts up to what he sees.
- Low angle among 2-3 reacting people, the sky full of the threat above them.
- **Follow the object (signature):** ride beside the hero object/animal (side → macro on the detail named by the
  narrator, e.g. "chonch" → beak, "panjon" → claws), then follow it as it falls/flies to its target in one
  continuous move with speed lines; the target looks up just before. Time the hit to the word (`HIT` frame).
- Impact: `ToonDust` + flash; the person vanishes in the dust; aftermath props (spear, rolling helmet).
- Wide: crowd running toward the camera (front view `amp` 1.7), crane up slightly.

## 4. 9:16 framing (the frame is narrow)
- Horizontal half-FOV is only ~12-15° (fov 40-50): keep every actor within ~±8° of the view axis, stack people in
  DEPTH (2.4 / 3.6 / 5 m), not side by side. Runners: run toward the camera, not across.
- Medium close-up: camera ~3-3.5 m from a 1.75 m person, fov ~34, aim ~0.2 m below the head centre.
- Low angle: pitch ~20°, camera ~0.9 m high, people 2-5 m away so the heads sit in the lower third.
- Captions sit at 61% height: avoid putting the key face exactly there when possible.

## 5. Islamic rules (non-negotiable, as CLAUDE.md) + this style
- Never Allah, Prophets, angels or named Companions, in any form. Animals never speak. Dialogue only from the source.
- Tone: round heads are friendly, but serious moments stay serious: no slapstick, gags or funny sounds around death,
  punishment, worship, du'a or the Quran; nobody is mocked; no wounds or blood (dust, shadow, dropped props).
- Drawn faces: scholars differ on drawing faces of living beings (Sahih al-Bukhari 5950, 3225). The owner decides;
  `faceless` is ready for a faceless version (body acting + sounds carry the emotion). Ask once per film only if the
  owner has asked for faceless before; otherwise faces stay.
- Quran ayat on screen = gold text card + our own tarjuma by the narrator, NO qari recording (new-film 3a2, owner 2026-12-16).

## 6. Captions
- One word at a time, white, ~104 px heavy font, 16 px black stroke, pop-in over 4 frames, from the real word times
  (`public/voice/<id>/timing.json` `words`). The test draws them itself (`Caption` in ToonKankarTest). **First film in
  this style:** add a one-word caption mode to `FilmPlayer` (film.json flag, default off so old films do not change)
  by moving that `Caption` there.

## 7. Order of work and checks
1. new-film steps (story-craft, source, Islamic check, film.json, voice.yml: ONE voice call per language).
2. Camera plan per scene → owner OK. 3. Looks + turnaround sheet. 4. Scenes. 5. `npx tsx scripts/frame-sheets.ts x
   --comp <composition> --frames …` (or the film id) at the key words; look for: murky/dark frames, actors outside
   the narrow frame, unreadable hero object, wrong word timing, the same angle twice. Fix, re-check, then render
   (`render-and-check`; local test renders: `--gl=angle`, ~10 min for 27 s on 4 CPUs).
