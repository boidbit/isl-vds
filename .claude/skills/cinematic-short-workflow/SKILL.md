---
name: cinematic-short-workflow
description: Use for new or revised animated Shorts when planning framing, 2.5D depth, lighting, character micro-motion, subtitles, atmospheric effects, or checking a rendered video for subtitle drift. Follow alongside blender-world, lively-motion, fast-and-alive, and render-and-check.
---

# Cinematic Short visual + subtitle workflow

Use this guide with the existing skills, not instead of them. The repo's default is a 3D Blender world with 2D puppets (`blender-world`). Keep Islamic depiction limits from `new-film` and `story-craft` first. Use effects only when they serve the story; do not make every technique mandatory in every shot.

## 1. Frame and camera
- Compose for a vertical 9:16 screen. Keep the subject in the useful middle area; avoid large accidental empty headroom. Do not crop feet in a grounded full-body shot or cut off meaningful props.
- Pick the shot for the beat: wide/establishing to orient, medium for action, close-up for emotion, OTS/reaction/insert for relationships and details. Avoid holding one size for the whole scene.
- Keep captions, faces, hands, and story-critical props clear of the platform UI. Use the actual Shorts preview/safe-area overlay when available; a fixed percentage is only a starting point, not a guarantee across devices.
- Smooth camera moves with eased keyframes (`Easing.inOut(Easing.cubic)` or an appropriate curve). Use a sharp snap only when the story calls for impact.

## 2. Depth and parallax
- Plan three readable depth planes where the set supports them: background, mid-ground/characters, and foreground. Separate them in Blender or the 2D `L` depth helper as appropriate.
- Move near layers slightly faster than far layers to create parallax. Keep the subject legible and avoid motion that competes with the narration.
- Blur is selective: a soft foreground occluder or distant background may be defocused; faces, hands, and two-shot characters stay sharp. Do not blur every foreground object by default.

## 3. Grounding and lighting
- Ground standing characters at the scene's floor/anchor. Add a soft contact shadow under feet (or under a seated/kneeling contact point) so they do not float. Match the shadow to the light direction and softness; avoid a hard generic drop-shadow sticker look.
- Give night/interior scenes a readable motivated source (moonlight, diya/lamp, window, or fire as appropriate). A restrained warm pool/glow and subtle rim light can separate the subject from the background; preserve dark detail and natural skin/cloth colors.
- Check that shadow, rim light, and glow agree with the source position. Never depict Allah, Prophets, angels, or named Companions; existing Islamic limits take precedence.

## 4. Character life
- Match eye-lines to the scene: characters in conversation look toward each other; a reveal redirects the gaze to the clue; a private thought can look away. Vary brow and mouth expressions with the beat rather than using one default face.
- Use subtle frame-driven breathing, blink, weight shifts, listener reactions, and cloth movement. Keep motions small and out of phase; avoid synchronized looping or movement that reads as nervous/comedically exaggerated unless intended.
- Follow `fast-and-alive` for implementation details and timing.

## 5. Subtitles: synchronize to the rendered voice, in BOTH languages when enabled
**A subtitle that is readable but late/early is a failed render.** Apply these checks separately to Urdu and English; do not assume one language's timings fit the other.

1. Respect `film.captions[lang]`. Urdu captions may intentionally be off in the current channel format; do not turn them on or change the language policy silently. If captions are enabled, the text must match that language's actual spoken line.
2. Generate/confirm the final voice first. Use that language's `public/voice/<id>[-en]/timing.json`, not nominal scene frames or a guessed common Urdu/English duration. Re-run timing after voice text, TTS, tempo, line cuts, or audio edits change.
3. For word-level boundaries, run `python3 scripts/word-times.py <id> ur` and `python3 scripts/word-times.py <id> en` (with the voice timing for both tracks present). Review the printed transcript/timestamps against the script; correct misrecognized or missing words rather than blindly trusting ASR. `scripts/film-clock.ts <id> <lang>` maps word times to the film timeline for matching visual actions to narration.
4. **Important implementation limitation:** the current Remotion renderer's `captionChunks()` in `src/two-d/film/timeline.ts` estimates chunk boundaries from the line's loudness envelope and text length; it does not read `films/<id>/words-<lang>.json`. `scripts/word-times.py` therefore does not, by itself, make displayed captions word-accurate. If fixing actual subtitle drift or adding word-by-word highlights, inspect `FilmPlayer.tsx` and `timeline.ts` and wire reviewed word timestamps into caption boundaries (with a safe fallback for missing timestamps). Do not claim word-perfect timing until this is implemented and previewed.
5. Never time a caption by splitting a line evenly by characters if word timings are available. Keep each caption chunk short (normally 2-4 words), switch at a word boundary or a real pause, and keep it visible long enough to read. Do not reveal the next phrase early or leave a stale phrase after the spoken phrase ends.
6. Keep captions inside the platform-safe area, clear of important action, faces, and location tags. Preview the actual vertical render, not just a contact sheet. Word-by-word color emphasis is optional; use the highlight only for the currently spoken word and keep sufficient contrast.
7. Check both rendered files with sound on: listen while watching at normal speed and inspect any suspected drift frame-by-frame. Sample the opening, every scene/line boundary, rapid phrases, long pauses, and ending. Verify caption onset/clear against the audio; also verify the image/action lands on the spoken beat. Fix timing at its source, then render and review again.

### Diagnose drift before changing offsets
- **Same fixed offset throughout a line/track:** compare the caption start with the actual audio start in `timing.json` and the line's `from` frame in the plan.
- **Drift grows through a line:** inspect duration/tempo and word timestamps; a fixed global offset will not repair accumulated timing error.
- **Only after a scene/line boundary:** check scene `beats`, actual voice line durations, and voice splitting/cuts. Regenerate timing after changing the voice; if the saved take was cut incorrectly, use the existing `scripts/align-cuts.py` / `VOICE_RAW=1` workflow from `blender-world` rather than shifting all captions.
- **Urdu and English differ:** diagnose each track independently. Their narration duration and word boundaries need not match.
- Do not adjust the whole video or captions by eye until identifying which timing source is wrong. Keep a short record of language, timestamp, observed offset, and fix.

## 6. Atmosphere and motion
- Add a small number of motivated elements—dust, wind, smoke, rain, water, or light rays—only when they support place and mood. Keep overlays subtle enough that they do not reduce subtitle contrast or obscure faces/action.
- Every value is deterministic and frame-driven; follow `lively-motion` for parallax, easing, and motion craft.

## 7. Final visual and subtitle QA
Before approval, inspect the contact sheet for composition and depth, then inspect a moving preview for timing (a still cannot prove subtitle synchronization). For every language that has captions, check captions against its actual voice and action. Re-render after any correction and confirm the corrected section in the final output.

## 8. Rules fixed after review (owner, 2026-12-04)
- **Captions:** Urdu/Hindi video has NO captions (CLAUDE.md); the 2-3 word bold captions with the spoken word
  highlighted (`wordHighlight`, in `FilmPlayer.tsx`) run on the English video only. They sit at 64% height (above the
  Shorts like/share icons and the description). The highlight is estimated by letters inside a chunk until
  `words-<lang>.json` is wired in (see §5.4): do not call it word-perfect.
- **Location tag:** `scene.place` in film.json (top-centre box, first 2 s of each new place).
- **Scene changes:** `film.transitions` + `film.handheld` (see skill `motion-bar`). The whoosh is a generated abstract
  effect (allowed by `film-sounds`); real sounds stay real.
- **Helpers (Fx.tsx):** `ContactShadow` (feet), `WarmGlow` (moon / lamp / fire, flickers), `DustMotes`, `LightRays`.
  Put the glow BEHIND the puppet and the rim light as a thin edge only; do not tint faces (motion-bar rule 5).
- **Eyes:** vary `look`, `brow`, `eyeOpen`, `eyes` per character and per beat (listeners look at the speaker).
- Not yet done: automatic parallax layers with foreground blur; real word timestamps in captions.
- **Real caption timing (2026-12-04):** after the voice is final run `word-times.py` then `caption-times.py` for BOTH languages
  (writes `words` into timing.json; no words = old letter-based estimate, which drifts). The player highlights the word
  whose start frame has passed; chunks end at a pause. Urdu captions are on for new films (`captions.ur: true`).
- **Close-ups never rest (Jack D style):** `Close` in LadkaJaadugarBadshah.tsx = swing in from the side + push + 2-4 deg roll +
  hand-held sway + parallax background + dust + blink/eye-dart/brow flicker + `ots` (blurred shoulder of the other speaker).
  Copy it for a new film; dialogue = alternate two close-ups with `ots` of each other, swing direction alternating.
- **Faces differ:** Look fields `eyeShape` (round/almond/heavy/wide/narrow), `iris`, `pupilSize`, `lid`, `eyeTilt`, `browStyle`
  (FrontFace.tsx). Give every new character its own combination; the old round eyes only for background people.

