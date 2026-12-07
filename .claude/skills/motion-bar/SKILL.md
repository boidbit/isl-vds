---
name: motion-bar
description: Use for every new film (with blender-world) and whenever a video feels flat, slow, or "dead". The measurable quality bar the owner set on 2026-12-02 from top narrated 3D-explainer Shorts - motion in every frame, camera always moving, no hard cuts, a new picture every ~2 s, something new every ~1 s, narration ~3.67 words/s, every clause acted on its word, living faces, neutral face colours, 3+ characters, living 3D backgrounds, a visual for every noun. Also how to measure it.
---

> **Transitions (owner, 2026-12-04, overrides every older pace rule):** "har second screen change ho rahi hai, alag
> alag effect: sir dard". A new picture every **3-5 s**, not every 1-2 s. Between shots a **smooth dissolve (~0.5 s)**
> or one continuous camera move (pan/push) inside the same world; scene edges dip softly. No whip-pans, flashes or
> mixed effects as the normal transition (at most ONE whip per film, for a shock), no whoosh on every change. Keep the
> life inside the shot instead (slow camera drift, characters acting, wind, light).

# Motion bar (owner, 2026-12-02)

The owner's numbers (median of top narrated 3D-explainer Shorts). They are targets for EVERY film; check them
before the contact sheet and in the render QA (`scripts/qa-video.ts` prints dead frames, hard cuts, words/s).

| Target | Value |
|---|---|
| Frames with something moving | ≥ 96% (dead frames ≤ 3.4%) |
| Frames where the camera moves | ≥ 83% |
| Hard cuts | 0 in the median film (allow 1-2 on purpose, e.g. a twist) |
| Picture changes | about every 2.1 s (by camera moves / reveals, not cuts) |
| Something new starts | about every 1 s (action, gesture, prop, effect, sound) |
| Narration speed | by the story's mood (owner, 2026-12-07: naanbai at tempo 1.4 was too fast): suspense/action ~1.2, emotional/reflective 1.1-1.2, never 1.4 just to hit a length; the narrator style says "unhurried" for emotional stories |

## How to hit it
1. **Every clause = one story action + one camera move.** Write the shot list per clause, not per scene. A
   sentence that cannot be acted out is rewritten until it can ("Waqt guzarta gaya" → "Ek saal baad usi raaste
   par…").
2. **The character does exactly what the narrator says, on that word.** Get word times (voice.yml →
   `scripts/word-times.py` → `scripts/film-clock.ts`) and put each gesture's start frame on its word ("patthar" →
   the hand closes on the stone on that frame). Gestures 6-12 frames (skill fast-and-alive).
3. **No hard cuts: the camera carries us.** Shots flow by a continuous camera move in the one 3D world (fly from
   the throne hall out of the window to the road), a match move (the arrow fills the frame, pull out in the next
   place), a whip pan that lands on the next place, or a push into something dark/bright that opens elsewhere. In
   Blender: one camera per sequence with keys, cuts only where a match move hides them.
4. **Faces live:** expression changes every 0.3-0.8 s (brow, mouth, eye dart, blink, tilt); mouths move on quoted
   lines (`ctx.talk("narrator")` while the narrator quotes that character); listeners react within 6 frames.
5. **Faces stay neutral:** the light of the scene never turns a character orange/blue/grey. Grade the 3D world in
   Blender (sky, sun, fill); do NOT lay colour grades over the puppets (no `Grade` over characters; at most a
   soft rim).
6. **3+ characters in ≥ 25% of frames** so someone always reacts (people around, a crowd row, a companion, an
   animal). Only the people of the story; never a forbidden figure (Islamic rules always first).
7. **The background is always alive:** water moves, smoke/dust rises, birds cross, leaves, crowds, fire, cloth
   (kit.py `birds`, `smoke`, Ocean modifier, keyed props).
8. **Only the characters are 2D; everything else is real 3D** (skill blender-world): buildings, ground, props,
   animals that do not act, sky, water, far crowds.
9. **Every noun gets a visual** (the stone, the gifts, the quiver, the mountain) - shown when it is said. Exception:
   Allah, Prophets, angels, named Companions are NEVER shown in any form: tell them with the place, light on the
   setting, or people's reactions only (CLAUDE.md Islamic rules).

## Check before the contact sheet
For each scene: list clauses → action + camera move + word frame; any shot > 2.5 s without a new picture? any
frame with no motion? a hard cut that is not on purpose? faces graded? fewer than 3 people for long stretches?
After the render read the QA rows "Dead frames", "Hard cuts", "Narration speed" and fix the worst one first.

## Additions (owner, 2026-12-04, after studying a viral 90 s Short: ~30 shots, a new shot every ~3 s)
- **Shot variety:** establishing → portrait → reaction close-up → insert → group wide; the LISTENER's face after each
  event; a time-passing montage on one set (light white → orange → deep blue) instead of a spoken "time passed".
- **Transitions (0.3 s, ease-in-out, directional blur, whoosh):** film.json `transitions: "zoom"|"whip"` does it for
  every scene change (`FilmPlayer.tsx`: push-in on the old shot, zoom-out on the new one, whoosh 5 frames early,
  ducked under the voice). Better still, a hidden cut on the main object (coin, lamp, door) that fills the frame
  (match move); whip pans land on the next person / place. Extra 2D transitions: `WhipFx`, `IrisFx`, `LightLeak`,
  `FlashFx`, `WaterWipe` (`src/two-d/library/Fx.tsx`).
- **Always moving:** slow push-in + parallax + `handheld: 0.3` (small shake, edges hidden by a 2% scale).
- **Micro-beat every 2 s:** a highlight, a glow, a blink/eye dart, a hand move. If a 2 s stretch has none, add one.
- **Eyes and faces differ per character:** `look` (pupil direction, default 0.3 makes everybody look up-right: set it
  per character and per beat; speakers look at the listener), `brow`, `eyeOpen`, `eyes` size; no two characters
  with the same eyes.
- **Faces stay sharp:** the transition blur is only the scene-change frames; never blur a face in a held shot.
