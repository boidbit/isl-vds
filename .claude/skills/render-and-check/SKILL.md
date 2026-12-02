---
name: render-and-check
description: Use after a film is pushed, or when the owner asks to render, check or fix a rendered video. Triggers the GitHub "Render film" workflow (Urdu, English or both), downloads the artifact and checks timing and sound levels.
---

# Render on GitHub and check

## 0. How rendering is wired
- `lang: both` renders Urdu and English in two parallel jobs (one machine each, ~1-1.5 h for a ~90 s Short);
  a `publish` job then uploads whatever rendered.
- `render-film.yml` renders, then uploads full MP4 + 720p preview + poster + `meta.json` to the release
  `film-<id>` and starts `pages.yml`, which rebuilds the videos page (https://boidbit.github.io/isl-vds/) from all
  `film-*` releases. The owner can also render from the page: it opens an issue `render: <id> <lang>` which
  `issue-command.yml` runs (owner only), comments the result and closes the issue.

## 0b. Blender-world films (skill blender-world)
Run `blender-anim.yml` (input `film`) before the render; render-film downloads the frames from the release
`anim-<id>` itself. The voice is committed by voice.yml, so the render makes 0 Gemini calls. QA also prints the
motion-bar rows (dead frames, hard cuts, narration words/s): report them.

## 1. Trigger
GitHub MCP `actions_run_trigger` on `boidbit/isl-vds`, workflow `render-film.yml`, ref = the pushed branch,
inputs `{ film: "<id>", lang: "both", voice: "true" }` (lang: `ur`, `en` or `both`).
Voice: `ur` uses secret `GEMINI_API_KEY`; `en` uses `GEMINI_API_KEY_EN` if set (own quota), else `GEMINI_API_KEY`.
Do not poll in a tight loop: check the run status every few minutes (a render takes ~10-30 min).

## 2. If it fails
Read only the failing step log (`get_job_logs` with failed-only / tail). Gemini free tier = 10 TTS calls a day per key: one call for the whole narration + one per 2 characters, so ~3 per language; a take that cannot be cut at pauses is cut by text length (no extra calls; `VOICE_LINE_BY_LINE=1` brings back one call per line). Common: "Missing assets" (build it, skill
`film-assets`), Gemini 429 (quota: wait or use the other key), schema error in film.json.

## 2b. Automatic master + QA (in the workflow, per language)
- `scripts/master-audio.sh`: two-pass loudnorm to -14 LUFS, true peak <= -1.5 dBTP (video copied untouched).
- The player already ducks sound effects and ambience under the narration (-4.4 dB).
- `scripts/qa-video.ts` writes `out/<name>-qa.md` (size, length, LUFS, true peak, black/white flashes, frozen
  stretches >= 1.5 s) and `out/<name>-sheet.jpg` (a frame every 2 s); the table is also in the run summary.
  Read the qa.md first; look at the sheet for dead or wrong shots instead of extracting frames by hand.

## 3. Download + check (artifacts `<id>-video-ur` / `<id>-video-en`: `out/<id>.mp4`, `out/<id>-en.mp4`, voice folders)
- Length: `ffprobe -show_entries format=duration` (Short ≤ 60 s; tell the owner if longer).
- Lines: `public/voice/<id>[-en]/timing.json`: every line present, none under 0.5 s or cut off.
- Levels: `ffmpeg -i x.mp4 -af volumedetect -f null -` → max_volume below -1 dB, mean around -16..-20 dB.
  Per-second peaks: `ffmpeg -i x.mp4 -af astats=metadata=1:reset=30,ametadata=print:key=lavfi.astats.Overall.Peak_level -f null -`
  A sound louder than the narration → lower its volume in the film visuals.
- One frame from the middle of each language: the Urdu video has no subtitles, the English one has English captions.

## 4. Report (short Hinglish)
Run link, both MP4 lengths, any issue fixed, reminder: reference check karke `source.verified: true` karo, phir
Urdu video Urdu channel par, English video English channel par.
