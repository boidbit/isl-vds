---
name: lively-motion
description: Use when writing or fixing film scene visuals (src/two-d/films/*.tsx). The quality bar so a Short never looks flat or dead - every moment has camera, character, environment and sound motion. Also has the useful Remotion animation tips.
---

> **Transitions (owner, 2026-12-04, overrides every older pace rule):** "har second screen change ho rahi hai, alag
> alag effect: sir dard". A new picture every **3-5 s**, not every 1-2 s. Between shots a **smooth dissolve (~0.5 s)**
> or one continuous camera move (pan/push) inside the same world; scene edges dip softly. No whip-pans, flashes or
> mixed effects as the normal transition (at most ONE whip per film, for a shock), no whoosh on every change. Keep the
> life inside the shot instead (slow camera drift, characters acting, wind, light).

# Never a dead frame

The viewer must always see something change. Check every scene against the 4 layers below; a scene that misses
a layer is not done.

## The 4 layers (all at once, all the time)
1. **Camera always moves.** Never a locked frame. Minimum: slow push-in or drift (zoom +3-6% over the shot,
   x/y drift 20-60 px). Use `camPath` keyframes from `../kit`. Accents: punch-in (zoom +15% in 6-8 frames with
   `easeBack`) on a key word; `shake()` on impacts; slight `rot` (±1.5°) on tension.
2. **Character acts.** Every character on screen does something: talk (lip-flap from `ctx.talk`), gesture, head
   turn, lean, walk, blink (`blink(f, seed)`), breathe. Big actions get anticipation (small move the other way,
   4-6 frames), action, overshoot and settle (`easeBack`). Listeners react (nod, look, hands). No statues.
3. **World is alive.** At least 3 moving things in the background: birds (`Birds`), clouds drift, tree/grass sway
   (`VillageTree`), animals idle (goat chew, cow tail), smoke/dust motes, light rays (`LightRays`), rain/splashes,
   water ripples, cloth flutter, sparkles (`Sparkle`) on magic moments. Parallax: foreground layers move faster
   than background (depth in the `L` helper).
4. **Sound marks the motion.** Steps, cloth, animal sounds, impacts land on the frame they happen (skill
   `film-sounds`). Ambient bed under every scene. A sound stops with its shot: give tool/loop cues `until: <cut>`
   (a saw must not keep sawing over the next close-up).

## Pace for Shorts
- New shot/angle every 1.5-3 s (cut inside a scene by switching camera keys or framing). Never > 4 s same framing.
- Hook in the first 1-2 s: motion + text punch (scale pop), the most curious visual of the story.
- Vary shot size: close → medium → over-shoulder → reaction close-up → wide to breathe → close again.
- Transitions between scenes: whip-pan (fast camera x move, motion blur does the smear), match cut on shape or
  action, flash/dip on a dramatic beat, push into a dark area and out of the next. Hard cuts on the beat are fine.
- Emotional beats slow down (longer ease, smaller moves) but never stop.
- End: slow pull-out, warm light, end card text with the reference, gentle sparkle/birds.
- Loop: Shorts blend their last 14 frames into frame 0 (`loopEnding`, on by default), so the replay is seamless.
  Make the first frame strong (no black, no empty sky) and let the end card settle before the last 0.5 s.

## Cinematic camera language (pick on purpose, per beat)
Plan each scene as a mini shot list first: `beat → shot size + angle + move + transition in`.
- **Shot sizes:** extreme close-up (eyes, hands, coin) for tension ≤1 s; close-up for emotion and dialogue;
  medium for action; over-the-shoulder for two people talking; wide/establishing only to open a place or end.
- **Angles carry meaning:** low angle = power, awe, danger (boulder, storm, rich man); high angle / top-down =
  small, trapped, helpless (men in the cave, man in the well); eye level = honest, calm; dutch tilt (`rot` 4-8°)
  = fear, panic; POV (what the character sees, then cut to his face) = curiosity, discovery.
- **Moves:** slow push-in = realisation, emotion rising; pull-out = loneliness, ending, reveal of scale;
  track/truck alongside a walk = journey; crane up (y moves, zoom out) = hope, prayer answered; crane down =
  arrival into a place; orbit-feel = parallax of 3+ layers moving at different speeds while the subject stays;
  dolly-zoom feel (zoom in while far layers scale the other way) = shock, once per film max; handheld (tiny
  `shake` noise 2-4 px) = chaos, storm, chase.
- **Focus:** rack focus only between one subject and an object (hand → pot). Two characters = both sharp.
- **Grammar:** keep the 180° rule (a character who faces right keeps facing right across the cut); match
  eyelines in a conversation; cut on action (cut in the middle of a gesture, continue it in the next shot);
  reaction shot after every big line or reveal.
- **Transitions:** hard cut on the beat (default); whip-pan for time/place jumps; match cut (round pot → round
  sun, hand → hand); flash-white into a flashback, flash-cold back; push into darkness/out of it; L-cut/J-cut:
  next scene's sound starts 0.3-0.5 s before the picture cut (sfx at an earlier nominal frame).
- **Light & grade per mood:** warm gold = kindness, flashback, ending; cold blue-grey = danger, night, cave;
  god rays (`LightRays`) when a prayer is answered; flicker (diya, lightning) for tension.
- **Rhythm:** fast cuts (1-1.5 s) in the hook and tension; slower (3-4 s, still moving) at the emotional peak;
  last shot holds while the end card settles, then loops.

## Transitions and effects (library `src/two-d/library/Fx.tsx`, screen space, keyed with `k` 0..1)
At least 4 different transitions/effects per Short, each chosen for its beat (never all hard cuts):
- `RewindFx` (+ `rewind.wav`): hook -> flashback. `WhipFx` + camera x jump (+ `whoosh.wav`): time/place jump.
- `WaterWipe`: cut between two shores/places across water. `IrisFx`: close on a detail. `FlashFx`: shock/reveal.
- `LensFlare` on a glint of gold/sun, `LightLeak` warm and drifting for hope and the ending, `SplashFx` for impacts
  in water. `slowmo(l, a, b, 0.35)` remaps a shot's time for a slow-motion beat (+ `slowmo.wav`).
- Match cuts on shape/action, and an L-cut (next sound 0.3 s early) still count.

## Connected cuts: the rulebook (owner, 2026-11-30; Claude decides every cut with this)
Scenes should flow into each other through things on screen, but not every cut: a smooth transition on a twist
kills the shock. Plan the cuts while writing film.json and list them in a comment at the top of the film file
(`// Cuts: s1 inserts = pouch fixed, s2 close -> street = pouch match, s4 -> s5 = sky tilt, ...`).
1. **Transition object** (chosen in `story-craft`): one thing that travels through the story (potli, patti, log,
   lantern, coin). It carries most match cuts.
2. **Pick the cut by the moment:**
   | Moment | Cut |
   |---|---|
   | twist / reveal / shock word | hard cut on the word (a flash at most), never a smooth match |
   | the same or a similar object in both shots (pouch, coin, flame, round pot/sun) | object match: zoom into it (`matchOut`), the next shot starts zoomed on its twin at the same screen spot (`matchIn`) |
   | time jump night <-> day | sky match: push up into the sky, next shot starts on the moon/sun and cranes down; or moon -> sun shape match |
   | place jump at the same time | whip pan, or cut on action (the walk continues across the cut) |
   | into a memory / imagination | push on the face/eyes -> `MemoryFx`; chain memories through the transition object |
   | hook inserts | keep the object fixed at one screen spot and swap what is around it (hands, place, time) |
   | end -> loop | last shot echoes frame 0 (shape, colour, place) |
3. **Budget per Short:** 4-6 object/shape match cuts, at least 1 whip, hard cuts on every reveal; never two smooth
   transitions in a row; a match cut lasts 8-14 frames each side (fast, motion blur does the rest).
4. **Tools:** `zoomAt`, `matchOut`, `matchIn`, `toScreen` (world -> screen at any depth) and `pouchAt` (object in a
   puppet's fist via `handPos`) in `src/two-d/films/TeenGhalatHaath.tsx` (first film built with this rulebook):
   copy them. Check every match cut in the contact sheet with the last frame of shot A next to the first of B.

## Shot variety (not only front close-ups)
- Max ~5 front close-ups per Short; between them use over-the-shoulder (`OTS` pattern: the other man's back,
  big and blurred, in the foreground), top-down hand inserts (`TableTop` + `HandReach` + props), POV, low angle.
- The most emotional beat of the story gets the longest, slowest coverage: a hand insert, then the face, then a
  reaction of the other person.

## Close-ups must not look like a cut-out sticker
- `MusafirFront`: place it so the body runs out of the bottom of the frame (y ~1450-1560 at s ~1.8-2.0). Never
  show its bottom edge, a table or the floor under a bust.
- Draw the set's grade over the bust too (the film's `Close` helper does it), give it `light="l"|"r"` from the
  same side as the set's sun, a soft foreground element (log, table edge, blur3) helps depth.
- Mix straight-on and 3/4 (`turn` ±0.3..0.4); hands come up from out of frame (`handsUp`) for dua/letter/hold.

## Holding things (props must move WITH the hand)
- Side puppet: `holdF` / `holdB` draw a prop in the hand (forearm space) and close the fist (`grip: true`).
  Aim it with `aim(pose, screenDeg, flip, look)` from the film helpers (uses `foreAngle`), e.g. saw blade at the kerf.
- Two-hand carry: both arms forward, prop in `holdF` turned level with `rotate(-foreAngle(p))`.
- Never draw a prop separately "near" a hand; use `handPos(...)` only to aim or to hand it over to a free prop
  (e.g. the moment a thrown log leaves the hands).
- Inserts: `HandReach` (flat = touch/push, grip = take/carry, point) moves with the prop it touches.
- **Pick up / carry / eat (owner, 2026-12-16, aadha-seb: "uthate hue hath se attach, khate hue proper moonh tak jana"):** every
  pick-up and every bite is ONE continuous arc, never a prop that appears in the hand or a hand that stops short of the mouth.
  (1) Pick-up from the ground = the body goes down first (`kneel` ~0.85, `lean` ~48: the arm is only ~116 units long), the hand
  closes ON the prop (prop rests on the ground exactly where the fist arrives, from the same frame the 3D/2D prop is dropped),
  then stand + lift with the prop inside the fist. (2) Eating = the forearm lifts until the fist is AT the lips (`armF` ~[74,128],
  `mouth: "open"` for 4-6 frames), bitten prop from that frame on, then chew with the hand lowering. (3) A held prop is placed
  from the FOREARM direction, not in body space: side view `translate(17 sin t2, 17 cos t2 - 6)` with `t2 = armF[0]+armF[1]`
  (an unrotated `translate(0 34)` hangs the apple under the fist in profile shots: the owner caught it at 8 s / 9 s); front/back
  views keep the prop on top of the hanging fist. (4) Key-frame the whole sequence (crouch -> grab -> lift -> mouth -> chew) with
  an eased `kf()` helper and look at those frames every 3-4 frames at full size, in side AND front views, before showing the owner.
  (5) Hand-over: the receiver's `holdF` appears only when the giver's reach >= 0.9 and the giver's prop disappears the same frame.

## Cuts land on the words
`FilmVisuals.scenes[id].beats = [null, <nominal frame>]`: line 2 (index 1) of the scene starts exactly on that
nominal frame (the scene is stretched piecewise). Use it for every cut that must match narration ("Udhar...",
"Aari chali..."), else a cut can drift 1-2 s from its words.

## Not always from the side (front views)
Side view is only the default because the puppets were drawn that way. Mix angles on purpose:
- **Front close-up for every emotional peak:** sad/hopeful/shocked face looking into the camera (eye contact
  stops the scroll). Chest-up framing is enough; walking and actions can stay side view.
- **Head turn** side -> 3/4 -> front inside one shot when a character notices something or turns to the viewer.
- **Animal front face** (cat/dog looking into the lens through bars, at a bowl, at a person) for hooks and thumbnails.
- Also: over-the-shoulder, POV, top-down, low angle from the animal's height.
- If the needed front/3/4 view does not exist yet, build it as a reusable view of the puppet (skill `film-assets`),
  do not skip the shot. Aim: at least 2 front-facing close-ups per Short.

## Motion craft (Remotion)
- Everything is frame-driven: `interpolate`/`kf(frame, [[f, v], ...], easing)` with clamp. Never CSS animations
  or `Math.random()` (use seeds: `Math.sin(i * 12.9898)` style).
- Easing: `Easing.inOut(Easing.cubic)` for camera, `easeBack` (= `Easing.out(Easing.back(1.6))`) for pops and
  overshoot, `Easing.spring({ damping: 200 })` for a smooth push without bounce, `Easing.bezier(...)` for custom feel.
- Loops (sway, breath, flutter): `Math.sin(f / period + phase) * amount`, different phase per object so
  nothing moves in sync.
- Motion blur: `film.json` `motionBlur` 5 (player wraps the picture in `CameraMotionBlur`). Fast moves then
  look smooth; do not fake blur by hand.
- Text: pop in (scale 0.8 → 1 with `easeBack` over 4-6 frames), small rotate (-2°..-4°) for hooks, never over faces.
- Stagger, never all at once: hook words, end-card lines and list items come in one by one, ~2 frames apart.
  Bigger things move slower: title ~8 frames, sub-line ~6, small reference text ~5 (at 30 fps). Never text on text.
- Depth: blur only far background layers (`L blur={n}`), both characters sharp in a two-shot.

## Self-check before the contact sheet (no extra renders)
For each scene write in your head: camera move? each character's action? 3 background movers? sound cues?
cut every ≤3 s? text on text or on a face? last frame matches frame 0 (loop seam, nothing jumps)? Every value
comes from the frame number only (no clock, no unseeded random). If any answer is "no", fix the code first. In the contact sheet, frames of the same scene must
look clearly different (angle, size, pose).

## Remotion skills (checked)
Official skills: `remotion-dev/skills` (`npx remotion skills add`). We do not install them: ~2 MB, mostly
Studio/maps/SaaS/video-editing and Studio-editing advice that our code-built player does not use. Useful parts
are copied above. If a special effect is needed later, read just that file from GitHub:
`remotion-dev/skills/skills/remotion-markup/<topic>.md` (e.g. `light-leaks.md`, `transitions.md`, `effects.md`,
`arabic-text.md` for Urdu script captions).

## The hero is never a statue, and every question / beat is VISUALISED on him (owner, 2026-12-18, qiyamat-ke-paanch-sawaal)
Owner: "aadmi ko sidha khada kyo kar dete ho, aise hook hi nahi banegi; 99 register me unlimited register khulte hain, isme aisa kyo nahi?
sawal ko usi aadmi par visualize to kar sakte ho." Abstract visuals are NOT forbidden: the only bans are Allah / Prophets / angels /
named Companions on screen, and an object or effect alone in the first 3 s. After frame 0 use big imagination on the ordinary man:
- **One visual per question or beat, in the world around HIM** (99-register model: scrolls unroll from his feet to the horizon). Done in
  `QiyamatPaanch.tsx`: life = footprint trail whose light races to the horizon (glowing pillars), youth = golden sand running out of his hands,
  money = coins stream in to a mountain then fly out in arcs to the crowd, knowledge = tomes push out of the ground + pages whirl, search = he spins
  in the whirl. Reusable pieces there: `Swarm` (instanced bits animated from the frame), `GlowPrints`, `SandStream`, `CoinFlow`, `BookRows`, `Pages`, `Cracks`.
- **A stuck / waiting / listening man still ACTS** (feet can be fixed, everything else moves): heave every ~1 s (`pull`), lean 20-25 degrees, twist
  (`face` yaw changes the view: profile / 3/4 / back, never front for more than ~1 s), arms reach, hands cup, hand to face, head tracks the effect.
- **Check the view, not only the pose:** a front view hides lean and arm reach. Pick the yaw so the camera sees 3/4 or profile (`face` should differ from the
  camera's azimuth by 50-100 degrees). A walk is shown in PROFILE with a camera that keeps pace (`moveShot(..., k => k)` linear), never a man walking straight at us.
- First sheet check: any 3 s stretch where the hero looks like the same standing pose = fix before the owner sees it.

