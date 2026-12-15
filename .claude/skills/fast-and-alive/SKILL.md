---
name: fast-and-alive
description: Use for every new film and whenever the owner says a video feels slow ("slow hai", "screen jaldi change nahi hoti"), puppets move too slowly, or front faces look dead ("zinda nahi lagte"). Pacing in real (voice) time, fast puppet motion, lively front close-ups, and when Blender may be used (only when the owner asks).
---

> **Transitions (owner, 2026-12-04, overrides every older pace rule):** "har second screen change ho rahi hai, alag
> alag effect: sir dard". A new picture every **3-5 s**, not every 1-2 s. Between shots a **smooth dissolve (~0.5 s)**
> or one continuous camera move (pan/push) inside the same world; scene edges dip softly. No whip-pans, flashes or
> mixed effects as the normal transition (at most ONE whip per film, for a shock), no whoosh on every change. Keep the
> life inside the shot instead (slow camera drift, characters acting, wind, light).

# Fast and alive (owner, 2026-11-30)

The owner's verdict on teen-ghalat-haath and ek-khajoor-do-betiyan: too slow, screens do not change fast enough,
puppets sometimes move slowly, front faces do not feel alive. Measured (ffmpeg scdet on the Urdu renders): one
shot every **4.7-5.1 s** on average, 10-11 shots longer than 3 s, some 12-13 s. Target: **one new picture every
1.5-2.5 s**, never more than 3 s. Apply this skill together with `lively-motion` (this one wins on pace).

## 0. Style and cuts (owner, 2026-12-02)
New films use the animated Blender world + 2D characters (skill `blender-world`) with the numbers of skill
`motion-bar`: the picture still changes every ~2 s, but by camera moves / reveals in the 3D world, NOT by hard
cuts (0-2 planned cuts per film). Read "cut" below as "new picture". The plate/SVG style only when the owner asks.

## 1. Pace in real seconds (the voice decides, not the nominal plan)
Why it was slow: shots are planned on the nominal timeline (~55 s) but the Urdu voice runs 70-80 s, so the player
stretches every shot by 1.3-1.5x; one long line = one long shot; "…" makes Gemini pause.
- **Owner, 2026-12-07: "chota banane ke chakkar mein voice fast mat karo, story ki aatma mat khona".** Tempo follows
  the mood (motion-bar table), never a length target; if the story needs more time, choose the longer format.
- **Owner, 2026-12-15 (natural voice, skill `new-film` 3a1): no speed-up for new films (tempo 1.0, max 1.05); the speed-up is
  one of the things that made the voice sound like AI. Fit the length with fewer words.**
- **Voice speed (older rule, capped by the line above):** Urdu (and English) narration is sped up 12-15% without changing pitch (ffmpeg `atempo`) when
  the timing is made, so the plan and the voice agree. Target film length 50-60 s. (Implement in `scripts/voice.ts`
  / `audio-split.ts` as a film.json `voice.tempo`, default 1.12 for ur, 1.06 for en, then check the timing.)
- **Script:** 95-110 spoken words for a 60 s Short; at most ONE "…" per line; no line longer than ~5 s spoken
  (split it into two lines instead).
- **Shot length cap in real time:** plan with `beats` and check with the real timing (map nominal -> actual, see
  `planFilm`/`nominalToActual`): every shot 1.2-2.5 s, emotional close-up max 3 s. A line longer than 3 s gets
  2-3 shots (cutaway, reaction, hand insert, other angle).
- **Cheap new picture** when a shot must stay: a punch-in of 12-18% in 4-6 frames (`easeBack`), a side switch
  (OTS from the other side), a rack from face to hand, a jump cut forward in the same set. Each counts as a cut.
- **Hook:** 4-6 pictures in the first 3 s.
- **QA:** add to `scripts/qa-video.ts` a cut count (`scdet`) with "average shot length" and "shots > 3 s"; fail if
  the average is > 2.5 s or any shot > 4 s (except the end card hold).

## 2. Puppets move fast and with weight
- Gestures (give, point, lift, turn) take **6-12 frames**, not 25-40. Anticipation 3-4 frames, action, overshoot,
  settle (`easeBack`).
- Walks: step phase speed so feet do not slide; a walk in a shot is 1-2 s, then cut (do not watch a whole walk).
- Something moves every frame: weight shift (lean ±2-3°), head tilt changes on each line, arms never frozen at one
  angle for > 1 s, listeners nod/react within 6 frames of a line or event.
- Two people: the one who speaks/acts moves big, the other reacts small but always.

## 3. Front faces that feel alive (`MusafirFront`)
A front close-up is never one held pose. In every close-up (also when silent):
- **Eyes:** blink every 2-4 s (seeded) plus a double blink on emotion; eye darts (`lookX/lookY` jump 0.2-0.4 in
  2-3 frames, 2-3 times per close-up); look away and back on thinking beats.
- **Brows:** change on every beat (worry -> relief -> joy), with a 3-frame overshoot.
- **Head:** micro motion always (`tilt` ±2-4° slow sine + a quick nod 3-5° on stressed words), `turn` ±0.1-0.3
  shifts between beats (3/4 <-> front).
- **Mouth:** `talk` from the voice when the character speaks; otherwise expression shifts (neutral -> small smile
  -> open on surprise) timed to the narration's words, a swallow / lip press on tension.
- **Breath:** visible chest/shoulder rise (scale 1.5-2%) faster when tense; tears, sweat, `wide` on shock.
- **Hands:** come up into frame on emotion (`hands`, `handsUp`), not only at the start of a shot.
- Build these as an `alive(f, seed, mood)` helper that returns the micro-motion part of a `FrontPose` (blinks, darts,
  tilt, breath, brow overshoot) so every film gets it by default; films only add the story beats on top. Same idea
  for the side puppet (`aliveSide`): weight shift, head, blink, small arm drift.

## 4. Check before the contact sheet
For each scene write the shot list in real seconds (after the tempo): every entry <= 2.5 s? A face close-up has at
least one dart, one brow change and one head nod? Every gesture <= 12 frames? If not, fix the code first.
