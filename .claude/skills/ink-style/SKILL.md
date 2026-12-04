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
- `InkFace` = extreme close-up head. Use ONLY when the script needs a face (a line about a look, tears, a smile the
  story depends on). Not for the hook or the ending by default (owner, 2026-12-04).
- Places/props: `Town` (good: layered 3D houses, domes, palms, lanterns, washing line, people; bad: broken leaning
  towers, red windows, dead trees, crows, smoke, spikes), `Hut`, `Lamp` (tips over), `HandTop`, `Bricks`, `Moon`,
  `Stars`, `Sky`, `Glow`, `Dust`, `Ground`, `InkShadow` (anything inside becomes a soft wall shadow).

## Checklist (do all of it the first time; the owner should never have to repeat these)
1. **Full characters**: every person is shown head to feet (`ManFull`/`ManSide`/`ManBack`). No waist-up crops.
   Face close-ups only where the script needs one (count them; usually 0-1 per film).
2. **Camera moves between people, never a hard cut**: two people talking = one wide world, both full body, the
   camera pans from one to the other (`panX` + `PanBlur` in SauQatlKiTauba.tsx). A reaction = pan back.
3. **Detail like the faces**: places have depth (side faces, roofs), texture (bricks, cracks), life (lanterns,
   cloth, smoke, birds, people walking); actions are staged in steps (fall = stagger → knees → forward → dust → arm
   reaches), with camera shake and dust on impacts.
4. **Violence only as shadow** on a lamp-lit wall (`shadowStrikeShot`): blade rises, falls, the other shadow drops;
   no blood, no body detail. Never a Prophet, angel or Companion in any form (angels = narration only).
5. **Calm, smooth transitions** (owner, 2026-12-04: whips every second gave a headache): a new picture every 3-5 s,
   smooth dissolves or one continuous camera pan, no whoosh on every change; life comes from inside the shot (slow
   drift, acting, wind, light). Sounds on actions only.
6. Frame 0 is a strong full picture, thumbnail frame is sharp (not mid-dissolve, not a blink).
7. Check ~40 small stills across the whole film yourself (bundle once: `npx remotion bundle`, then `remotion still
   <bundle> …`) before the one contact sheet; fix framing (nobody cut off at the edge), transitions, timing.
