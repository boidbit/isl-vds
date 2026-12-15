---
name: ink-style
description: Use when a film is made in the Ink style (owner approved 2026-12-04, first film sau-qatl-ki-tauba) - ink lines + 3 colours (cobalt blue, salmon pink, mustard), all SVG with the kit src/two-d/library/Ink.tsx. Covers the kit, the shot mix (full bodies, faces only when the script needs one), camera pans between people, detail level, violence as shadow, and the checklist to run BEFORE showing the owner anything.
---

# Ink style (ink + 3 colours)

Ask "Ink ya Blender?" once per new film (CLAUDE.md "Styles"). Order for Ink: story-craft → film.json → `voice.yml`
(voice first) → nominal frames = the Urdu voice (each scene: lead 9 + line frames + 6 per gap + 14 tail; `beats`
anchor line 2) → scene file with the kit → ONE contact sheet → `render-film.yml` both → send preview + release link.

## Kit (`src/two-d/library/Ink.tsx`)
- `InkShots` (scene = row of shots, smooth dissolve between them by default, soft dip at scene edges; `cut: "whip"`
  only once per film for a shock), `cam()` (push + shake + roll),
  `InkGrain` in the overlay. Captions colour `captionColor` in film.json.
- People: `ManFull` (front, full body, readable small face, `mood`, arm poses `ARMS.*`, `walk`, `sway`, `holdR`
  knife/sword, kinds qaatil/raahib/aalim/folk), `ManSide` (walk, `fall` 0-0.4 knees buckle then tips forward,
  `reach`, `hold`), `ManBack`, `Folk` (small crowds). Looks: `QAATIL`, `RAAHIB`, `AALIM`, `FOLK[]`.
- **Look pool in Ink (owner, 2026-12-15):** people come from the random pool: `npm run looks -- <film-id> …`, then
  `const { look, sx, sy } = inkPoolLook(id, seed, palette)` (`library/InkPool.ts`) and draw the puppet with `look` inside
  `<g transform="scale(sx sy)">` about the feet (y=1000). Not the old fixed `QAATIL / AALIM / FOLK` set for leads.
- `InkFace` = extreme close-up head. Use ONLY when the script needs a face (a line about a look, tears, a smile the
  story depends on). Not for the hook or the ending by default (owner, 2026-12-04).
- Sea/ship (`library/InkSea.tsx`, jahaz-ka-suraakh): `Sea`, `ShipSide`, `ShipCutaway` (map/reveal shots only),
  `HoldView` + `holdAt` (inside in perspective, hatch beam, lantern, crack, flood), `Barrel`, `Pot`; `Axe`/`Bucket`
  holds (`holdR="axe"`); `InkFace kind="folk" look={…}` for any ordinary man's close-up.
- Places/props: `Town` (good: layered 3D houses, domes, palms, lanterns, washing line, people; bad: broken leaning
  towers, red windows, dead trees, crows, smoke, spikes), `Hut`, `Lamp` (tips over), `HandTop`, `Bricks`, `Moon`,
  `Stars`, `Sky`, `Glow`, `Dust`, `Ground`, `InkShadow` (anything inside becomes a soft wall shadow).

## Camera in a 3D world, never a presentation (owner, 2026-12-04, after jahaz-ka-suraakh v1)
"Saari video 1 hi angle se nahi hogi, 3D environment mein hogi, presentation jaisi nahi." v1 showed every shot as the
same flat side view of a cut-away ship; it looked like MS Paint slides. Every Ink film is now staged as a camera
moving INSIDE a world with depth:
- **Depth in every place:** draw places in perspective (vanishing point, floor/ceiling/walls converging, objects
  smaller with distance), e.g. `HoldView` + `holdAt(X, z)` in `library/InkSea.tsx`. People stand at different
  depths; near things are big, far things small. A flat side view (`ShipCutaway`, a wall behind people) only for at
  most 1-2 "map" shots per film (the lots tilt, the pull-out reveal), never as the default set.
- **Layers + parallax:** foreground (blurred shoulder/turban, barrel, rope), subject, background (blurred room/sky).
  When the camera moves, near layers move more than far ones.
- **Angle mix per film (at least 6 kinds, never the same kind twice in a row):** wide establishing; inside-in-depth
  medium; face close-up (`InkFace` kind `folk` with `look`); over-the-shoulder (blurred `ManBack` in front);
  macro insert of the noun (axe on planks, crack, coin, hand on wrist); low angle (looking up: through a hatch, at a
  raised axe); high/top-down (hands over a pot, looking down a ladder); a pan across 2-3 reaction faces.
- **Light and air make the 3D:** a light source with a beam (hatch, window, lamp), dust in the beam, warm/cool
  sides, soft shadows under feet and objects, background blur behind faces.
- **The camera travels:** push into the depth, pan from face to face, tilt from feet to the ceiling, pull out for a
  reveal; inside a shot, not cut-cut-cut.
- Check on the 40 stills before the contact sheet: if 3 stills in a row look like the same camera position, or a
  still looks like a flat diagram, redo those shots.

## Characters: right sizes, rich drawing (owner, 2026-12-05, ek-daana-zyada: "dono ke size ka ratio acha nahi, characters bahut basic")
- **Size ratio on screen, not only in metres.** Real heights: man 1.72, old man 1.65, woman 1.60, boy of 8 about 1.25,
  small child 1.0. Two people in one frame must read true: a boy next to his father looks about 0.7 of him. A person
  closer to the camera grows, so a boy on a stool in front of a man behind a counter can look as tall as the man (the
  mistake in ek-daana-zyada s2): put people who talk to each other at the same depth, or move the camera so the
  depth gap is small, then measure the head-top and feet y of both in the still and fix before the contact sheet.
- **Child = child proportions:** bigger head for the body (`ManFull kid`), shorter legs and arms, rounder face, no
  beard; never an adult scaled down.
- **No basic puppets.** Each main character gets a design pass before any scene: own face shape and nose, eyebrows,
  wrinkles/age marks for the old, hair or cap with stitching, clothes with folds, a pattern (embroidery, checks,
  stripes), one accessory (waistcoat, shawl, spectacles, prayer cap, a pen behind the ear),
  shading on one side matching the scene light and a rim light on the other. Extras get at least colour + one detail.
- **Act, do not stand:** every shot has a pose that tells the line (lean over the counter, bend to the jar, hand on
  the child's head, point, hold the prop in a real hand with fingers). Use side and 3/4 views, not only front.
- **Hands and props at macro size:** a hand in a macro must be a drawn hand (knuckles, nails, sleeve cuff) at the
  right scale for the camera, or leave it out; a pink blob is worse than no hand.
- **Check:** in the contact sheet, crop each main character once at full size and look: face readable, ratio right,
  detailed, acting. Fix before sending.

## Checklist (do all of it the first time; the owner should never have to repeat these)
0. **3D world, many angles** (section above): perspective places, foreground/background layers, 6+ angle kinds,
   no two neighbouring shots from the same kind of angle, at most 1-2 flat side-view shots.
1. **Full characters**: every person is shown head to feet (`ManFull`/`ManSide`/`ManBack`). No waist-up crops.
   Face close-ups only where the script needs one (count them; usually 0-1 per film).
2. **Camera moves between people, never a hard cut**: two people talking = one wide world, both full body, the
   camera pans from one to the other (`panX` + `PanBlur` in SauQatlKiTauba.tsx). A reaction = pan back.
3. **Detail like the faces**: places have depth (side faces, roofs), texture (bricks, cracks), life (lanterns,
   cloth, smoke, birds, people walking); actions are staged in steps (fall = stagger → knees → forward → dust → arm
   reaches), with camera shake and dust on impacts.
4. **Violence when the story needs it** (owner, 2026-12-07, replaces "only as shadow"): if the source has a beating,
   a blow, a whip, a crowd dragging someone, show it on screen (hand raised and falling, the body flinching, the
   crowd pushing, dust, camera shake, the victim's face). Limits: no blood, no wounds or gore close-ups, no killing
   blow in detail (that one still as shadow, `shadowStrikeShot`), never sexual. Don't add violence the source lacks. Never a Prophet, angel or Companion in any form (angels = narration only).
5. **Calm, smooth transitions** (owner, 2026-12-04: whips every second gave a headache): a new picture every 3-5 s,
   smooth dissolves or one continuous camera pan, no whoosh on every change; life comes from inside the shot (slow
   drift, acting, wind, light). Sounds on actions only.
6. Frame 0 is a strong full picture, thumbnail frame is sharp (not mid-dissolve, not a blink).
7. Check ~40 small stills across the whole film yourself (bundle once: `npx remotion bundle`, then `remotion still
   <bundle> …`) before the one contact sheet; fix framing (nobody cut off at the edge), transitions, timing.
