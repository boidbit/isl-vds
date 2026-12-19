---
name: hybrid-3d
description: Use when a film or scene is made in the owner-approved hybrid 3D style (test-3d-qabeela): a real 3D world (three.js) with our 2D puppets standing in it as cut-outs, colourful, full frames, a camera that always moves, same captions. Covers look, the 5 layers of a full frame, camera moves, transitions, building parts and render notes.
---

# Hybrid 3D style (approved test: composition `test-3d-qabeela`, `src/three-d/QabeelaTest3D.tsx`)

## 1. Look
- 3D world with `@remotion/three`; our 2D puppets (Musafir, Cheel, Goat, Camel…) stand in it as flat cut-outs:
  projected from a 3D foot point with the same camera, scaled by distance, a soft 3D contact shadow under the feet,
  more haze (less saturation, more brightness) the farther away they are.
- Colourful: sun from the front (behind the camera) so faces and sand are lit; deep blue sky; warm golden ground;
  saturation +0.28, contrast +0.14 after ACES tone mapping. No washed-out film grade on top.
- Every film still gets its own palette (docs/ART_DIRECTION.md look table): change sky, ground colour, time of day
  and sun angle.
- Captions: same FilmPlayer style (2-4 word chunks at 75% height) on the English video only; the Urdu/Hindi video has
  no subtitles (owner, 2026-11-29). Hook text and end card stay in both.

## 2. Never an empty frame (5 layers in every shot)
1. Foreground near the lens: a soft blurred bush, pot or tree trunk.
2. Action: the character doing something (walking, carrying, twirling).
3. Life around them: animals, a child, fire, people working.
4. The set: tents, palms, walls, with fabric, flags and cloths moving.
5. Sky/air: a flock of birds, the kite, clouds, golden dust, smoke.
- At least 3 moving things besides the main character.
- A sky shot lasts at most 1 s and always shows something (bird, kite) plus an edge of the set.

## 3. Camera work (real 3D, never still)
- Aerial dive: high up behind a bird, then down into the place (opens a location).
- Tracking: beside the walking character, 5-7 m away; the foreground passes faster (parallax); aim slightly ahead
  of the walking direction.
- Low orbit: circle 30-45° around the character at knee height (hero or discovery moment).
- Push-in: slow push toward a face or a prop (emotion, a clue).
- Tilt / crane up: from the character up to the sky to end on a clue (the kite).
- Rules: a new shot every 2-3 s; every move eases in and out; horizon in the top third; the character fills
  40-70% of the frame height; depth of field focuses on whoever speaks or acts.

## 4. Transitions
- Cut on motion: a shot ends while the camera moves, the next starts moving the same way.
- Foreground wipe: something close to the lens (tree trunk, tent pole) crosses the frame and hides the cut.
- Time or place jump: whip or dissolve. Reveal: a quick flash (2D Fx library works on top).

## 5. Building it
- Code in `src/three-d/`. Parts of the test to move into `src/three-d/library/` before the first 3D film: Ground
  (dunes), Sky (gradient + sun glow), Clouds, Tent3D (woven colour bands), Palm3D, Rocks/shrubs, Fire + Smoke, Pot3D,
  ClothLine3D, Banner, Blob shadow, PostFX (depth of field, bloom, ACES, saturation, contrast).
- Only code-made models or CC0 models.
- Cut-outs are drawn far → near. Anything that must be in front of a character is drawn as a 2D foreground layer.
- R3F's own frame loop does not run in Remotion: drive the camera in render and run the post stack in `useFrame`
  (see `PostFX` in the test).

## 5b. People from every side (owner, 2026-12-08: "puppet tirche kyon chalte hain… aasman se sab ek jaise")
Draw cut-out people with `Puppets3D` / `placePuppets` (`src/two-d/library/Puppet3D.tsx`), not a hand-made side-only
loop: give each actor `at` (feet), `face` (the way he faces/walks), `h`, `look`, `pose`. Every frame it picks the view
from the camera (`MusafirViews.tsx`): **front** walking at the lens (3/4 by `turn`), **side** when he crosses,
**back** walking away (turban tail, vest from behind), **top** when the camera is high (turban, shoulders in his
colours). Arms swing with the stride by themselves. Mark the lead `hero: true` (never smaller than 230 px). So: let
people walk TOWARDS and AWAY from the camera, and circle the camera round them; the old side-only puppet is not the
default any more. Test: composition `test-walk-views`
(`npx tsx scripts/frame-sheets.ts x --comp test-walk-views`).

## 5c. Close range + held things (owner, 2026-12-16, aadha-seb)
- `Puppets3D` scales by `pxPerM` at the FEET distance: a puppet closer than ~2.5 m (or with a big vertical angle) lands with its
  head far from the aim point. For close/low/high shots hand-place a 2D card (`profile` / `fg` in the film's `Plan`) with
  `MusafirAny s v look pose light noShadow`, `v={{...SIDE_VIEW, view, next: view, flip}}`, instead of fighting the 3D placement.
- Pick-up, carry and eating follow `lively-motion` "Holding things": prop attached to the fist (forearm-aware offset in side
  view), crouch to the ground prop, fist all the way to the lips on a bite. Force `view: "side"` / `"front"` on the actor for
  such a shot so the arm geometry the prop was tuned for is the one drawn.
- No qari recordings (Content ID claims, owner 2026-12-16): an ayat is a text card + our own tarjuma (new-film 3a2).

## 6. Voice, sound, captions, ending
Same pipeline as the 2D films (Gemini voice, CC0 sfx cues with `until`, ducking + audio master + QA in the render,
English captions only). The film ends with the signature
question "Aur aap…?" (skill `story-craft` §5).

## 7. Render
- GitHub render uses `--gl=swangle` (software WebGL; plain `angle` fails there with "Error creating WebGL context"). Locally `angle` works, ~8.5 min per 10 s at 1080x1920 (4 cores), so ~50-60 min per 60 s per language. No motion
  blur in 3D (too slow).
- Before the first 3D film (one-time): the film player gets a 3D layer under the SVG picture, and the GitHub render
  workflow must use gl=angle.

## 8. Islamic rules
Exactly as CLAUDE.md: never show Allah, Prophets, angels or named Companions, not even as a 3D shape, shadow or light.

## 9. Real-world kit (TEST only, owner 2026-12-17: "environment lena hai, puppet hamare hi"; not yet the default)
The reference Shorts' worlds beat our boxes + 64-256 px canvas textures. `src/three-d/library/RealWorld.tsx` adds real CC0 photo
textures (`python3 scripts/fetch-env.py <polyhaven-id>` -> `public/env/<id>/diff|nor|rough.jpg`, credits in `public/env/CREDITS.md`;
polyhaven.com + ambientcg.com are reachable from the container), instanced wheat rows with wind, real palms, stones, plank fence,
soft BLUE cast shadows (multiply blend) under cut-outs, warm low sun + cool ambient + haze (`GOLDEN_FARM`). Test: composition
`test-env-real` (`src/three-d/EnvRealTest.tsx`), stills in `docs/env-test/`. Gotchas learned: in Remotion R3F only draws on `advance()`
once per frame, so anything loaded async (textures) needs an `advance()` after it mounts (`usePBR` does it) or it is invisible;
a texture-photo ground needs a colour multiplier above 1 (`new THREE.Color(1.6, 1.5, 1.3)`), photos of wood are dark; cut-outs are
an SVG layer ABOVE the canvas, so keep 3D foreground (fence, trunk) off the cut-outs on screen. Render cost at 0.5 scale ~8-10 s/frame
(4 cores), so test at 0.5 and render finals on GitHub.

### 9b. Real places for a story = style #3 **Asli Duniya 3D** (first film `aadha-seb-real`, owner 2026-12-17: "is par aadha seb banao"; name 2026-12-19)
`RealOrchard.tsx` (orchard rows of bark-tube trees + 300 leaf-cluster cards per tree in ONE InstancedMesh, rubble wall with a photo stone texture,
grass/lane ground) and `RealPlaces.tsx` (road with palms/fields/trees, mud house + yard + woven charpai + lantern, lamp-lit hujra with a lathe
clay diya, jacquard curtain, carpet, a real doorway opening). Recipe that worked: same SEB positions as the old set so cameras and puppets
stay; box helper `bx()` scales uv PER FACE (1 texture tile = N metres) and groups parts by material (one draw call each); `M` material has
`em` (self-light in the albedo colour, 0.2) so shaded faces never go black; leaves must be SMALL ovals on twigs (a radial star of big leaves
reads as a palm); outdoor night/dawn needs `ambBoost` (~2.1 / 1.45), the lamp-lit room a warm ambient + a ceiling fill; low dawn sun throws
tree shadows 30 m, so shaded walls need `em`; wrap each place in `<group visible={zone}>` by camera focus x (invisible groups cost nothing).
Stills for a check take ~2.5 min each at `--scale=0.5` (bundling ~40 s); run batches with `setsid nohup`, never poll faster than 2 min.
