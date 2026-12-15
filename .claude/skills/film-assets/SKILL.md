---
name: film-assets
description: Use when a film needs characters, places, props, animals or close-ups. Every film must look fresh (owner 2026-12-07, no repetitive content): new lead characters and a new or transformed main set each film, checked against films/LOOKS-LOG.md; the library is a box of parts, never a finished look to repeat. Builds and registers new assets.
---

# Fresh look every film, library = parts (owner 2026-12-07)

The owner: "har baar purana asset use karna zaroori nahi… naye character, naye set banao, taaki channel repetitive
content ke liye flag na ho, ya aise use karo ki har video identical na lage." Many similar-looking videos are what
YouTube / Instagram treat as reused or mass-produced. Our stories, narration and drawings are original; the risk is
the SAME frames coming back. So:

## 0. Freshness check (before the camera plan, every film)
1. Read `films/LOOKS-LOG.md` (last films: main set, lead looks, light/palette, opening shot, signature moment).
2. The new film must differ from EACH of the last 3 films in all of these:
   - **Main set**: a new place (desert camp, river bank, mountain pass, market by day, caravanserai, ship deck, cave,
     garden, school, well…). A library set may only come back if it is transformed: other time of day or weather,
     another layout, new colours, new props, the camera on its other side. Never the same street/room as the hero set
     of a recent film (e.g. the NightTown street was in aabid-ki-kasam, mahal and naanbai: rest it).
   - **Lead characters**: DRAWN AT RANDOM from the look pool: `npm run looks -- <film-id> --lead man|woman|boy|young|mid|old --side N --need woman,boy`
     (skill `characters` 2b), then a new face seed each. Hand-made `LOOKS` only for what the pool cannot give (a king, a revered
     Imam from behind). Before the pool: brand-new `LOOKS` entries (face shape, nose, eyes, beard, build, age, clothes AND colours).
     Never the same lead face in two films in a row; the `LOOKS` of a past lead is only for a far background extra.
   - **Light + palette**: night blue/amber, dawn gold, noon desert white, rainy grey-green, sunset red, lamp-lit
     interior… not the same mood as the film before.
   - **Opening shot** (crane down, macro, tracking run, top-down, silhouette, POV…) and **one signature moment** that
     only this film has (rain of light, a sandstorm, a boat in a storm, a wall of lamps…).
3. Also rotate the frame around the story: hook text style/position, end-card layout, caption colour, ambient bed.
   The narrator voice and the channel's drawing style may stay: that is the brand, not repetition.
4. Say in the camera plan to the owner what is NEW in this film (set, faces, light, signature moment).

Characters and animals: follow skill `characters` (new makeFace seed per lead, all views, turnaround sheet).

## 0b. After the film: add its row to `films/LOOKS-LOG.md` and register the new parts.

# Build once, register forever (parts, not finished looks)

## 1. Find what exists (cheap)
- `src/two-d/library/registry.ts`: every asset name + description + tags. Grep it, do not read all library files:
  `grep -n "goat\|tree\|rain" src/two-d/library/registry.ts`
- Exports per file: `grep -n "^export const" src/two-d/library/*.tsx src/two-d/Scenery.tsx`
- Puppets: `src/two-d/Musafir.tsx` (human: `LOOKS`, `MusafirPose`, walk/kneel/talk/back view, `holdF`/`holdB`
  props in the fist, `grip`, `light` cel shading, `handPos`/`foreAngle`), `src/two-d/FrontFace.tsx` (`MusafirFront`:
  same looks from the front, chest up, hands dua/letter/hold/chin), `src/two-d/Dog2D.tsx`, `Cat2D.tsx`.
- **New people = a new entry in `LOOKS` with its own face and body, never only new colours.** Set at least 3 of:
  `face` (round/long/square), `nose` (small/big/hook), `eyes` (0.85-1.15), `brows` (0.8-1.5), `build` (0.85-1.22),
  `height` (0.9-1.1), `age` (0-1 wrinkles), `beardStyle` (full/goatee), `beardLength`, `beardGrey`, `stoop`,
  `headwear`, `vest`/`shawl`/`shoulderCloth`. Two main characters must differ in face shape AND build.
- Effects/transitions: `src/two-d/library/Fx.tsx`. Hand inserts: `TableTop`, `HandReach` in `Closeups.tsx`.
- Read only the props type + signature of a component you will use (Grep with -A 15).

## 2. Can an existing asset do it with a prop?
For small props and building blocks (a lamp, a wall, a pot) prefer adding a prop (mood, colour, variant, pose) to an existing asset over a new file. The hero set and the leads are built new per film (step 0). E.g. sky moods,
`VillageTree kind="kikar"`, a new `LOOKS` entry.

## 3. Building a new asset
- File by world: `Village.tsx`, `Farm.tsx`, `Mountain.tsx`, `Interior.tsx`, `Well.tsx`, `Closeups.tsx`; new world
  = new file (e.g. `Market.tsx`, `Masjid.tsx` exterior only, `Sea.tsx`).
- SVG React component, props `{ x, y, s?, f? ... }` where `f` = frame so it can move by itself.
- Style: outline `OUT`/`LINE` from `../kit`, warm storybook palette (docs/ART_DIRECTION.md), rounded shapes,
  2-3 tones per surface (base, shade, highlight) + small details (cracks, stitches, leaves, stones).
- Built-in life: anything natural moves on its own via `f`: leaves sway, cloth flutters, animals blink/chew/ear flick/
  tail, water ripples, fire flickers, smoke rises. A static asset is not finished.
- Animals and people: blink, breathe (1-2% scale on chest), idle weight shift.

## Views to build (wanted, not there yet)
Done: `MusafirFront` (front chest-up, `turn` ±1 for 3/4). Still wanted, add as a prop instead of a new puppet:
1. `Cat2D` / `Dog2D` `view="front"`: face to camera, big eyes, ears, sitting front body (cheap, big impact).
2. Done 2026-12-08: all views via `MusafirAny` / `Puppets3D` / `AnimalAny` (skill `characters`).
3. Real vehicles at the right scale: use `Ship` (markab, 2 masts, cabin, oars, gangplank) for any sea journey;
   `Boat` only for a small rowing/fishing boat.
Keep the look switchable by props (colour, outline weight, texture): see docs/ART_DIRECTION.md "2D look".

## 4. Register
Add to `LIBRARY` in `registry.ts`: `"name": { description: "what + what it can do (moves, variants)", tags: [...], builtFor: "<film-id>" }`.
List it in the film's `assets`. `npm run validate:films -- <id>` must pass.
Optionally add it to a gallery (`VillageGallery.tsx` / `MountainGallery.tsx`) so it can be seen in one still.

## 5. Tell the owner
One line per new asset: "Naya asset: `market-stall` (dukaan, kapde hilte hain) — aage bhi kaam aayega."

## Blender background plates (owner-approved test, first film: ek-khajoor-do-betiyan)
Backgrounds can be stills rendered in Blender, with our 2D puppets standing in them:
- A set = one script `blender/plates/<set>.py` (primitives + procedural materials, Nishita sky, Freestyle outline,
  `--shot <name>` cameras). Each shot writes `<shot>.png` + `<shot>.json` (anchors in plate px + `pxPerM`). Reuse a
  set by adding cameras/anchors; build big repeated geometry with the `Batch` helper (bmesh), not bpy.ops per piece.
- List the shots in `blender/plates/plates.json`; pushing the branch runs `blender-plates.yml` (one machine per shot,
  1350x2400, ~10-15 min) which commits JPEGs to `public/plates/<film>/`. Local preview: Debian Blender, `--w 270
  --samples 24 --denoise 0` (no OpenImageDenoise there).
- Film code: `PlateImage` + one camera over plate and puppets (`Shot` helper in EkKhajoorDoBetiyan.tsx), puppets on
  anchors with `puppetScale(anchor, metres)` + `ContactShadow`, a soft dusk grade over them, front close-ups on a
  DOF plate (the `reverse` shot). Keep the camera inside the plate (`pcam` clamps).

