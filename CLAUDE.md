# ISL-VDS: Islamic story videos (2D cartoon, YouTube Shorts, Urdu + English)

The owner writes in Hinglish (Roman Hindi/Urdu); reply in Hinglish, short and clear. They work from an office
laptop / phone browser only: never ask them to install tools or run commands locally.

## What to do in a new chat
- **Owner pastes a script (even with no other words), or gives only a topic → use skill `new-film`** and run the
  whole pipeline; its first step is skill `story-craft` (engaging telling, scored). The owner never needs to give a
  Hadith number: find it with `npm run hadith -- search "<english words>"`.
- **Owner says "idea #N par kaam karo" → read issue #N (title `idea: …`, saved from the page's 💡 Ideas
  section) with GitHub MCP `issue_read`, then run `new-film` from it** (check the source first). Close it when the film is pushed.
- **Owner says "suggest karo" / "agli kahani do" → skill `story-craft` step 0:** 3 picks (not made yet, varied),
  then build the chosen one. **"Not made yet" = `npm run films:check -- <n1> <n2> …` exits 0** (ONE call for all numbers
  of all picks, ~2 s). **It reads MAIN only (owner, 2026-12-19: "sari branch nahi, bas main dekhni hai", every commit goes
  into main):** main's `films/` + main's `FILMS-INDEX.md` list. Never scan every branch (`--all`, minutes) unless the owner asks.
- **Share test on every pick and script (owner, 2026-12-14, from real Instagram numbers: share rate decides reach):**
  skill `story-craft` 0b. Claude fills the 4 answers itself (dard + kisko bhejenge, chaabi, aam aadmi hero, raaz →
  twist at the end); the owner only confirms. Insights screenshots the owner sends go into `films/REELS-LOG.md`.
  **It is a rough hint, NOT a gate (owner, 2026-12-14: "kewal 2 viral story hain, uske base par viral ka paimana set
  nahi karna, alag alag sochna"):** 2 hits are too few to be a rule. Every set of 3 picks must differ in feeling
  (awe / mystery / warmth / suspense / hope), structure and format; at least ONE pick is a deliberate experiment outside
  the 2 hits' pattern (pain → key → ordinary man). A low share score alone never kills a pick; say it and let the owner decide.
- Skills (in `.claude/skills/`): **`video-styles` (owner, 2026-12-18: catalogue of all styles; every story offers the options and asks the owner)**, `new-film` (script → film.json → visuals → contact sheet), `story-craft` (hook,
  structure, heart, reveal, ending from the source; story ideas list), `film-assets`
  (reuse/build/register assets), `lively-motion` (no flat/dead frames: quality bar for every scene),
  `fast-and-alive` (pace in real seconds: a new picture every 3-5 s with smooth dissolves (owner, 2026-12-04), faster voice, quick puppets, living front
  faces; Blender only on request), `film-sounds` (real CC0 sounds), `render-and-check` (GitHub render in ur/en/both + checks), `hybrid-3d`
  (three.js 3D world + 2D cut-outs; people from every side with `Puppets3D`: front/back/top walking views), **`ink-style` (ink + 3 colours, all SVG: kit, shot mix, quality
  checklist)**, **`blender-world` (animated Blender world + 2D characters, voice first, word clock, GitHub workflows)**, **`motion-bar` (owner's numbers: motion in
  every frame, camera always moving, no hard cuts, ~3.67 words/s, action on the narrator's word, neutral faces)**,
  **`golsir-toon` (Gol-Sir Toon style, owner 2026-12-08: toon 3D world + round-head 2D people, one-word captions, follow-the-object shot)**.
  **`characters` (owner, 2026-12-08): every person + animal in all views (front/3-4/side/back/top) in one painted
  style, a new `makeFace` seed per lead (faceKey logged), animals via `Animals.tsx`, turnaround sheet saved in `docs/turnarounds/`.**
- Anything else: answer directly, read only the files you need.

## Project map
- `films/<id>/script.md` (owner's script) + `film.json` (scenes, spoken `lines` with `text` Roman caption,
  `voiceText` Devanagari, `en.text` English; `languages: ["ur","en"]`; `voice.speakers`; `assets`).
- `src/two-d/films/<Name>.tsx` scene visuals (registered in `index.ts`); `src/two-d/library/` reusable assets +
  `registry.ts`; `src/two-d/Musafir.tsx` human puppet, `Dog2D.tsx`; `src/two-d/film/` player, schema, timeline.
- Two videos per film: `film-<id>` (Urdu/Hindi channel) and `film-<id>-en` (English channel).
- **6 accounts, 2 videos (owner, 2026-12-17, replaces the 2026-12-07 per-platform endings):** YouTube / Instagram / Facebook × ur / en
  keep their ticks and their own caption + 5 hashtags (`publish.instagram|facebook.{ur,en}`), but each film renders only `film-<id>` and
  `film-<id>-en`, the same mp4 on every account. `film.json` `endings` = ONE story-specific SHARE line (`endings.youtube`, ~2-2.5 s, ONE
  ask, never "follow karein" in the voice; the follow line lives in the caption). Older films keep their `-ig` / `-fb` mp4s. Details: skill `new-film` 3b2.
- **Captions (owner, 2026-12-04, replaces the 2026-11-29 "no Urdu subtitles" rule):** both videos may carry the bold
  2-3 word captions with the spoken word highlighted (colour pop + underline sweep), as long as the timing is REAL:
  `python3 scripts/word-times.py <id> <lang>` then `python3 scripts/caption-times.py <id> <lang>` write
  `words` into `public/voice/<id>[-en]/timing.json`; `captionChunks()` uses them. `film.json` `captions: {ur: true, en: true}`
  turns them on (schema default is still ur off, en on, so old films do not change). Hook text and end card stay.
- **ONE voice call per language, always (owner, 2026-12-01 + 2026-12-08):** the `narrator` tells the story; what
  a character says is quoted by him ("Ladke ne kaha: …", tone set by his style + per-line `style`). Free tier ~10 calls a day.
  **Dialogue when the story needs it (owner, 2026-12-08: "jarurat hai aur script ki demand hai to dialog bhi dalo,
  lekin voice 1 hi generate karo"):** decide yourself, no question needed. When the source quotes a person whose own
  words are the heart (plea, argument, reply), give that ONE character his own voice and set `voice.oneCall: true`:
  narrator + him in one multi-speaker call (Gemini max 2 speakers, endings in the same call). Everyone else stays
  quoted by the narrator. Words only from the source; Allah, Prophets, angels, Companions never get a voice; animals
  never speak. No need → narrator only. Details: skill `new-film` step 3. Cost if billing is on (gemini-3.8-flash-tts,
  $9 per 1M audio tokens, 25 tokens/s): ~₹3.5 per 2.5-min language, double from 2027-01-01. Slow takes: `voice.maxPause` + `scripts/align-cuts.py` re-cut with `VOICE_RAW=1` (0 calls).
- `scripts/voice.ts` Gemini TTS (`--lang ur|en`; en uses secret `GEMINI_API_KEY_EN` if set). No Urdu TTS in
  Gemini, so the Urdu track speaks Devanagari text with Urdu words.
- `.github/workflows/render-film.yml`: inputs film id + lang (ur/en/both); publishes to release `film-<id>`.
- Videos page (GitHub Pages, `site/index.html` + `pages.yml`): https://boidbit.github.io/isl-vds/ shows every
  rendered film in Urdu/English with title, description, hashtags (`film.json` → `publish`). **Page (owner, 2026-12-16):** each card shows the
  video with side buttons YT / IG / FB × Urdu / English (a tap loads that account's video + text); filters: search, Baaki / Post ho gayi,
  one account, sort; ⚙ Tools hides the new-video panel, ideas and the prompt. **Ticks = a real shared database (owner, 2026-12-16: "cache nahi chalega, db chahiye"):**
  the body of GitHub issue #30 (`<!--isl-ticks:v1 {films:{id:{account:date}}} -->`, public, any device reads it with no login); writing needs a
  fine-grained token (Issues: read+write, this repo only) saved once per device in Tools → ☁ Ticks database (or the `#sync=` link); every write is
  read-modify-write; ticks without a token / offline wait in `localStorage` (`ticks:pending`) and are sent later; old `posted:*` browser-cache keys are queued into `ticks:pending` (date `-`, never overwriting a real date) and removed only after the database has them (Tools → 📥 Purane ticks bhejo shows/sends them); **every tick and untick asks a confirmation box first (owner, 2026-12-16: no wrong taps)**, as do token removal and backup restore. Never close or hand-edit #30.
  **Hashtags + TRENDING on every film, English AND Urdu/Hindi (owner, 2026-12-16: "jab video banate ho trending topic bhi dalna hai;
  na mile to apni samajh se; Friday jaise 1-din wale nahi"):** skill `new-film` 3b trend step: search both audiences, write the picks
  (source `search` or `judgement`) into `site/trends.json`, then `npm run hashtags -- <id> --write` composes the English sets (theme +
  source + global storytelling + `#Islam`, `#Shorts` last) and bakes the trend tags into all 6 sets; the page adds newer ones at copy time. Issues titled
  `render: <id> <lang>` render a film (`issue-command.yml`); `film: <id>` issues hold a script for Claude.
- The old 3D engine (`src/engine`, `src/library` except `src/two-d`, `stories/`) is abandoned; do not extend it.

- **Share ask wording + badge (owner, 2026-12-19, allah-ka-parda: "Jo dost sharminda hai use bhej do, aesa kyo likhte hai"; "subscribe ka card kyo, saari video common rahegi"):** a spoken ending and every caption is a WARM ask ("Is kahani ko bhej do, jise ye sunkar dil naram ho", "Allah ki rehmat ki ye baat apno tak pahunchao"), never aimed at someone's fault, sin or shame (it labels the friend, and in a hidden-sins story it exposes him). **No "jo … hai" label of the receiver at all, not even a problem** (owner, 2026-12-19, on "Ye kahani us apne ko bhejo, jo bimaari ki wajah se ghar baitha hai": "Pagal hai kya… aese wording allowed hai?"): no bimaar / gareeb / tangi / mayoos tag, only the warm general forms. Skills `new-film` 3b2 and `story-craft` §5 now say so. The common mp4 shows ONE neutral "Share" pill at the end (player `PlatformCta`, `common`), never "Subscribe" / "Follow"; only old films with their own instagram / facebook endings keep platform pills.

- **Ending = text only, no voice (owner, 2026-12-19, allah-ka-parda: "voice chod do, aage ke liye yaad rakho"):** new films do NOT voice the share ending. `endings.youtube` gets `"noVoice": true`: only the warm share line as caption + neutral "Share" pill for ~2.5 s, silent (`voice.ts` skips it, the player ignores any old clip). Saves a spoken ask and Gemini audio; the story ends on its own last line. Warm wording rules above still apply. allah-ka-parda: "Allah ki rehmat ki ye baat apno tak pahunchao." / "Pass this mercy of Allah on to your own." Its committed voice still holds the old ending clip, so render it with `voice=false` (a `voice.ts` run would re-call Gemini because the take changed).

## TODO: caption fix for ALL films, Instagram + Facebook together (owner, 2026-12-17: "baaki sare caption bhi fix karna, insta aur fb ke ek sath dekhenge")
NOT started; only noted. When the owner says go, review `publish.instagram|facebook.{ur,en}` of every film in one pass and show him a before/after list first. Findings from `ek-alhamdulillah-ki-maafi`:
- A waqia / athar (Sari Saqati etc.) must NOT carry a Hadith reference (the caption said "Hadith nahi · Bukhari 13": confusing, viewers will correct it in comments). Name the real source (e.g. Tarikh Baghdad, Sifat al-Safwa); check `source.references` + the on-screen reference of such films too.
- Facebook caption: hook line, then a QUESTION to the viewer ("Aap hote to kya karte? Comment mein batayein"), not "share karo / follow karein" in the text (the follow ask is unproven; Meta limits "engagement bait" such as forced likes/shares/tags; a plain ask is not proven to be penalised). Short, ~2-4 lines, source line at the end, 5 hashtags.
- Keep the trend hashtags from `site/trends.json`; skip tags nobody searches (`#SariSaqati`-type).
- **Share asks never point at someone's fault (owner, 2026-12-17):** not "us dost ko bhej do jo apni bhalai pehle sochta hai" (that labels a person a sinner; in this story Sari blamed HIMSELF). Write it as warmth: "apne kisi ek ko bhej do jise ye sunkar dil naram ho". Applies to every caption AND every spoken ending (update 2026-12-19: no "jo dost … hai" label at all, not even a problem).
- Instagram (Google's review + our view): drop "Bukhari 13" and the fire emoji (use 💔 for emotional stories); ONE ask only on IG = share (DM a friend), no extra question and no follow line in the caption body (follow stays in bio); hook in the first line (only 1-2 lines show before "more"); trend hashtags. Draft for the Sari film: "Dukaan bach gayi, unhone kaha Alhamdulillah… phir 30 saal tak maafi kyun maangi? 💔 / Ye kahani apne kisi ek ko bhej do, jise ye sunkar dil naram ho. / 📖 Sari Saqati ka mashhoor waqia (Tarikh Baghdad, Sifat al-Safwa). Ye Hadith nahi hai. / #Alhamdulillah #IslamicStory #Islam #Bhaichara #Rajab".
- Pending owner OK: new text for `ek-alhamdulillah-ki-maafi` (hook "Bazaar jal raha tha, sirf unki dukaan bachi… phir unhone 30 saal tak maafi kyun maangi? 💔" + question + "Sari Saqati ka mashhoor waqia (Tarikh Baghdad, Sifat al-Safwa). Ye Hadith nahi hai." + `#Alhamdulillah #IslamicStory #Sunnah #Family #Rajab`).

## Script format: always the same (owner, 2026-12-15: "isi format me script diya karoge jb bhi kaam aage badega")
Every time a script is shown to the owner (3 picks, first draft, after his edit, after a story-craft rewrite, final
before the voice, the heard transcript after the voice) it uses ONE format, so he can compare picks and spot changes at
a glance. Template and rules: skill `story-craft` 0c. Short version:
- Header: **title** (collection + number) · Urdu / English word count · ~seconds (ur / en) against the length limit.
- `*Frame 0: who, doing what, which problem*` (the first-3-s rule) + share test x/8 + the feeling.
- Numbered lines, `N:` narrator, `M:` the one character with his own voice (only if `voice.oneCall`); the Prophet ﷺ and
  Companions are only quoted by `N`. The numbers are the `lines` of film.json, so "line 4 badlo" is unambiguous.
- Then: IG ending (YT + FB endings are added when film.json is built) and **Drift** (what we added, softened or
  dropped against the source, one line each; the source link goes with it).
- After an owner edit show the WHOLE script again in the same format, changed lines marked **(naya)**; never only the diff.

## Length is a hard limit (owner, 2026-12-11: "strict instructions tha ki 50 second ho")
When the owner gives a length (e.g. "50 sec max"), it is a hard limit for BOTH videos (ur and en), story + platform
ending. Count it BEFORE the voice: ~2.3 Urdu words/s and ~2.4 English words/s incl. pauses, plus ~0.9 s per scene
(lead + tail); a 50 s Short = story ≤ 46 s ≈ 90 Urdu / 85 English words. Show the owner the estimate with the script;
after voice.yml check both timing.json totals and fix the text (never a faster voice) before building scenes.

## Voice check + owner sees it first (owner, 2026-12-13)
After every voice: word-times.yml runs `scripts/voice-check.py` (every clip word for word against the script: no
split or doubled salawat, no stray word). Then show the owner the heard transcript and the 1 s frame sheet, and render
only after the OK. Every new film also asks: Arabic card (kalima/Hadith/ayat, gold card like the 340k video) and its
frame as thumbnail? Details: skill `new-film` 3c2 + 7b.

## Main branch (owner, 2026-12-04: "jo commit hoga, main mein daal")
The default branch `claude/jolly-ramanujan-rxofi6` is **main**. Every commit a session pushes goes into main too, in
the same turn: push the session branch, then fast-forward main (`git push origin HEAD:claude/jolly-ramanujan-rxofi6`;
if main moved, merge it first). At the start of a session: `git fetch`, check for branches ahead of main
(`git rev-list --count HEAD..origin/<branch>`) and merge recent owner work before building (2026-12-04 the Urdu-captions
work sat unmerged on another branch and a film was built without it).

## Transitions (owner, 2026-12-04)
**Transitions (owner, 2026-12-04, overrides every older pace rule):** "har second screen change ho rahi hai, alag
alag effect: sir dard". A new picture every **3-5 s**, not every 1-2 s. Between shots a **smooth dissolve (~0.5 s)**
or one continuous camera move (pan/push) inside the same world; scene edges dip softly. No whip-pans, flashes or
mixed effects as the normal transition (at most ONE whip per film, for a shock), no whoosh on every change. Keep the
life inside the shot instead (slow camera drift, characters acting, wind, light).

## First 3 seconds: a person + a problem (owner, 2026-12-15, from 18 reels in `films/REELS-LOG.md`)
Frame 0 and the first 3 s show a PERSON (face or body, doing something) and the first sentence names his problem or
puzzle. Never an object, place or effect alone as the opener, not even as a "mystery": water drop, glass, bokeh, sky,
stars, a map, fire or red glow, black, a title or text card. Numbers: 16 reels had skip 21-37%; the two that opened on a red Jahannam glow (jannat-ka-aakhri-aadmi 48.6%) and a glass drop
(samundar-aur-sui ~55%) were the only ones above 40%. Skip rate is the GATE (do not fall off the cliff), shares are the
ENGINE (skip 21% got 11.6K views, skip 36% got 402K). Awe shots (space, water, a whole world) come after the hook (4 s+)
or with the person in them; a mystery-and-replay film may replay a place, but a person is in it from frame 0.
The camera plan names frame 0 (who, doing what, which problem) and the owner sees it before the build; step 8 of
`new-film` checks 0-5 s every 0.25 s: a person in EVERY frame, else fix before the render. Line 1 of the script is
that person's problem, never a cosmic or general line ("Aasmaan aur zameen bane…": the owner had to cut it at upload).
**Hook target (owner, 2026-12-15): skip <= ~37%** (the range of our 16 person-first reels). Once there, do NOT polish
the hook further: those 16 reels had shares from 0% to 5.7% and views from 1.5K to 402K, and 11 of them had a lower skip
than the 402K reel yet stayed at 1.5-11.6K. Spend the effort on the story's share design instead.

## Cover = creative suspense, never basic (owner, 2026-12-17: "idea 1 jaise creative aur suspenseful thumbnail har story ke liye")
Every film gets the split cover (cold doubt face on top, warm impossible thing below, a 2-4 word question in the owner's
yellow outlined caps, red label = the reel's hook words, honest ribbon: "Mashhoor waqia" for a non-Hadith story, the exact
reference for a Hadith), built from the film's own frames, ur + en. Recipe, checks and the first example
(`nastik-jo-khud-haar-gaya`, `docs/thumb-examples/nastik-cover-*.jpg`; two lines, yellow + white, ending `?!`): skill `new-film` 3c3. **Claude picks the text itself and builds the cover for every film without asking (owner, 2026-12-17)**; the owner sees the final ur + en cover with one line why. Never reveal the ending on it.

**Cover pipeline (owner, 2026-12-17: "sari stories ke thumbnail, 300 KB tak, page ke thumbnail button par"):** `film.json` `cover` block
(top/bottom frame + zoom/focus, label, 2 lines, ribbon, ur + en) → `Thumbnail.tsx` → `scripts/covers.ts` → **JPEG <= 300 KB**
`<id>[-en]-thumb.jpg` in release `film-<id>` (workflow `covers.yml` films=all, or `render-film.yml`); the page's Thumbnail button serves it
(`build-site.mjs` prefers jpg over the old 3 MB png). Every NEW film gets its `cover` block (51 films done 2026-12-17; `ameer-se-aage-kaun` still to do). Skill `new-film` 3c3.

## Competitor reels (owner, 2026-12-17: "itni mehnat kar rahe hain, ye bhi yaad rakho")
`films/COMPETITOR-REELS.md`: deeni_toon.s dua reels (233K likes / 169K shares / 124K saves on the exam-interview dua). Pattern = utility dua, not a story:
pain or coming day → one short dua with its source → save + send to someone. Learn the pattern, never copy script or look, keep our honesty rules
(real source + grade, no claims about Allah's intent, no "aameen" bait). A "dua reel" is allowed as an experiment pick in story-craft step 0.

## Reading a reel (owner, 2026-12-15)
Judge every reel by **skip % and share % (shares / views)**, read at ~3 h and again at 24 h from the owner's insights
screenshots, never by raw views (a typical reel is ~2K; 2 of 18 reels held 91% of the views). Each row in
`films/REELS-LOG.md` also says what was posted: first line kept or cut, spoken CTA yes / no / text-only, length in
seconds. The owner edits at upload, so ask when it is not clear; never assume it from `film.json`.

## Styles (owner, 2026-12-04; 2026-12-18: "har story me option diye jayenge aur mujhse pucha jayega")
**Full catalogue + how to ask: skill `video-styles` (9 styles incl. #3 **Asli Duniya 3D** = the old "Hybrid 3D Real" with CC0 photo textures, and the Blender toon studio look). Before EVERY video: ask, or, if the owner already named it, say the style's name (owner, 2026-12-19). EVERY new story:
show the options, recommend one with a reason, and ASK the owner; never choose a style silently.** The older notes below stay as detail.
Before building a new film ALWAYS ask which style, and recommend the best one for THIS story with one reason
(owner, 2026-12-04: "jo bhi style hai, puchna hai konsa le aur konsa best rahega"). Options: Ink (3 rang, haath ki
drawing jaisa), Blender (3D duniya + 2D log), Ink + Blender (Blender world in ink colours + outlines, ink SVG people;
first film `jahaz-ka-suraakh` v3), Blender plates (still 3D backgrounds, `ek-khajoor-do-betiyan`), **Gol-Sir Toon**
(owner, 2026-12-08: bright cartoon 3D duniya + gol-sir 2D log, ek-ek shabd caption, "cheez ke saath udta camera";
skill `golsir-toon`, test `test-toon-kankar`), **Asli Duniya 3D** (= "Hybrid 3D Real", owner 2026-12-17, named 2026-12-19, saved as an option, NOT the old plain Hybrid 3D: three.js world with real CC0 photo textures DOWNLOADED per film (`python3 scripts/fetch-env.py <polyhaven-id>` → `public/env/`, kit `RealWorld.tsx` / `RealOrchard.tsx` / `RealPlaces.tsx` / `RealMadinah.tsx`) + 2D look-pool cut-outs, first film `aadha-seb-real`; skill `hybrid-3d` 9b; recipe `RealOrchard.tsx` + `RealPlaces.tsx`; chosen for `jannati-kisan`). Skip the question
only if the owner already named the style for this film. Then explain the camera plan (how the camera moves through
the world, scene by scene) and wait for the owner's confirmation before building. Both keep the quality bar `motion-bar`.
- **Ink limbs (owner, 2026-12-16, raste-ka-kaagaz: "hand alag se chipka hua, baccha bhi sharma jaye"):** arms and hands are ONE jointed drawing from the shoulder (elbow, cuff over the wrist, thumb inside the palm, fingers over what they hold), contact points computed, sleepers have a body; check every such shot at full size, never only on the contact sheet. Skill `ink-style` "Limbs".
- **Hands on every sheet (owner, 2026-12-16, khaali-ghar-ka-chor cover: "ye hath kaise dikh rahe hai kitni baar bolu"):** every hand in every 1 s sheet, first-3 s sheet and cover shows a wrist, fingers and a thumb (or a fist with knuckles), never a disc or stub glued to the chest; one shared `src/two-d/Hand.tsx` for all puppet views. Skill `new-film` step 8.5 "Hands gate".
- **Characters (owner, 2026-12-05):** right size ratio on screen (a boy ~0.7 of his father in the same frame), child
  proportions, detailed acting puppets, never basic: skill `ink-style` "Characters: right sizes, rich drawing".
- **Ink** (skill `ink-style`, kit `src/two-d/library/Ink.tsx`, first film `sau-qatl-ki-tauba`): everything SVG, voice
  first (`voice.yml`) → scenes → `render-film.yml`. Follow its checklist: body shots > face shots, camera pans (not
  cuts) from one face to the next, every place/prop/fall as detailed as the faces, violence on screen when the story needs it (owner, 2026-12-07: no blood/gore, killing blow as shadow).
- **Every style (owner, 2026-12-04): a camera in a 3D world, never a presentation.** Not one angle for the whole video:
  places in perspective with depth, foreground/background layers, 6+ kinds of angle per film (wide, in-depth medium,
  face close-up, over-the-shoulder, macro insert, low angle, top-down, reaction pan), never the same angle twice in a
  row, light beams/shadows/blur for depth. Details: skill `ink-style` "Camera in a 3D world".
- **Blender** (skill `blender-world`): `voice.yml` → `blender-anim.yml` (frames on 20 machines, release `anim-<id>`)
  → `render-film.yml`.
The older plate/SVG puppet style only when the owner asks for it.

## Fresh look every film (owner, 2026-12-07)
No repetitive content: each film gets new lead characters (new `LOOKS`, face + clothes) and a new or clearly
transformed main set, light and opening shot, different from the last 3 films in `films/LOOKS-LOG.md` (library =
parts, never a finished look to repeat). Tell the owner in the camera plan what is new; add the film's row to the log.
Details: skill `film-assets` step 0.
**Look pool (owner, 2026-12-15: "puppet ka look sabme same jata hai, 8-10 looks rakh, randomly laga"):** the people of every
film are drawn AT RANDOM from 10 archetypes (naujawan, dukaandaar, mazdoor, ameer, kisan, buzurg-ganja, ladka, maa, nani,
pardesi: different build, age, beard or none, headwear or bare head, skin range, palette; 3 palettes each) in
`src/two-d/library/LookPool.ts`. Run `npm run looks -- <film-id> --lead man|woman|boy|young|mid|old|any --side N --need woman,boy`
(not the lead of the last 5 films, nothing used by the last 2; logged in `films/look-pool-log.json`), then
`poolLook(id, seed, palette)` + `poolScale(id)` with a NEW face seed per person. Sheets: `docs/turnarounds/look-pool-1..4.jpg`.
**Ink style:** `inkPoolLook(id, seed, palette)` in `src/two-d/library/InkPool.ts` turns a pick into an Ink `ManLook` + body scale (colours, headwear, beard, skin, build, height; the Ink puppet has no moustache or nose variety).
The long-white-beard buzurg in a white turban is NOT in the pool (it was on every cover); only if the story needs him and the owner says so.

## Hero acting + the 99-register man (owner, 2026-12-18, qiyamat-ke-paanch-sawaal)
- "Aadmi sidha khada ho jata hai, hook nahi banti": the hero is never a standing statue; every question / beat gets a big visual around HIM
  (the 99-register model: scrolls unroll from his feet to the horizon); abstract imagery is allowed (only Allah / Prophets / angels / named Companions and
  an object-only opener are banned). Details: skill `lively-motion` last section.
- The lead of `register-aur-parchi` (`makeFace(6201, { age: 0.42 })`, cap + white turban, off-white robe) is the owner's favourite: he asked for him instead of a
  pool face ("character me maja nahi aa raha"). Offer him as the lead option when a story's hero is an ordinary man; the pool still serves the crowd.

## Channel identity: two narrator voices (owner, 2026-12-19)
Voices and styles had drifted (61 films: 7 narrator voices, 6 looks). New films: narrator = `Algenib` (grave: Allah's greatness, azab, Qiyamat, jannat-jahannam, awe) or
`Algieba` (soft: rehmat, inaam, maafi, dua, family), one per film by its mood; the recommended default style is Asli Duniya 3D (Hybrid 3D Real), but the owner is still asked before every film (skill `video-styles`); the cover,
hook-text and end-card templates stay fixed. Characters CHANGE with every story (same art style, different faces): the earlier idea of one hero in every
film was dropped. Table in skill `new-film` step 3. Old films are not re-voiced.

## Islamic content rules (non-negotiable)
- Never depict Allah, Prophets, angels or named Companions in any form: not from behind, not as a silhouette, no
  shadow, hand or voice acting. A figure who might be a Prophet is not shown at all; tell it through narration,
  the place, or other people's reactions.
- **Imams, ulama, auliya (owner, 2026-12-10, refined same day):** only a FEW, the famous revered names (the four Imams Abu Hanifa, Malik, Shafi'i, Ahmad; the Hadith Imams like Bukhari, Muslim; well-known auliya like Uwais Qarni, Ibrahim bin Adham, Hasan Basri, Junaid, Rabia Basri, Abdul Qadir Jilani) get shown ONLY FROM BEHIND (owner 2026-12-11, replaces faceless/litham: "chehra darawna lag raha hai"): back view with full detail (turban, shawl, robe folds, walk, hands acting), over-the-shoulder shots where the camera looks past them at other people's reactions, and inserts of their hands, staff, feet or what they hold. Never a front or side face, not even faceless or veiled (the `silhouette` / `veil` Look flags exist but are not used; use `back` on `Musafir`, and no `MusafirFront` close-up of them). No beadbi: no mockery, no comic acting. Everyone else keeps a normal face (unnamed buzurg, kings, ordinary people, villains). Never show these revered people falling, pushed or beaten: tell that through narration, sound and other people's faces.
- Dialogue only from the source; animals do not speak. Point out where a script drifts from the Hadith.
- Show the reference on screen; `source.verified` stays false until the owner checks it (the sunnah.com link).
- Source text from `npm run hadith -- <collection> <number>` (Bukhari/Muslim, or Sahih/Hasan graded only).
- **Quran ayat on screen: NO qari recording (owner, 2026-12-16, replaces the 2026-12-08 tilawat rule):** a qari's recording is
  the reciter's copyright and YouTube Content ID claims it (the owner got claims on the fish video). New films do NOT use
  `tilawat` lines / `scripts/tilawat.ts`. If a story needs an ayat: show the Arabic on the illuminated gold page
  (`TilawatCard` in `src/two-d/film/Tilawat.tsx`, drawn by the film's visuals, no audio needed) with OUR OWN tarjuma as text, and the
  narrator (our own voice) says the tarjuma, never the Arabic (no TTS for Quran). Arabic only from the Quran text source, never from
  memory; reference on screen (surah:ayah). Old films that already carry a tilawat line stay as they are
  unless the owner asks to re-render them without it. Details: skill `new-film` 3a2.
- **Held things (owner, 2026-12-16, aadha-seb: "uthate hue hath se attach, khate hue proper moonh tak jana"):** whatever a character picks up, carries or eats
  stays attached to the fist in EVERY view (side view: placed from the forearm direction, not body space), a pick-up from the ground shows
  the crouch + the hand closing on it, and a bite brings the fist all the way to the lips. Check those frames at full size (side AND
  front) before showing the owner. Skills `lively-motion` "Holding things" + `new-film` step 8.

## Sounds
Real recordings only via the `fetch-sfx.yml` workflow / `npm run fetch:sfx` (CC0 Freesound, secret FREESOUND_API_KEY; licences that allow monetised YouTube). Never BBC
Sound Effects. Generated sounds only for abstract effects. Details: skill `film-sounds`.

## Testing
`npm run typecheck`, `npm test`, `npm run validate:films` (`npm ci` first if `tsx` is missing). Local renders need
`REMOTION_BROWSER=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell`.

## Usage limits
The owner is on a limited plan: no re-reading large files (use grep / offset), batch fixes, short replies. Frame check
per film (owner, 2026-12-07): `scripts/frame-check.ts` (code, every 0.25 s) + `scripts/frame-sheets.ts` (eyes, every 1 s,
end at 0.5 s) before the render: skill `new-film` step 8. Voice speed follows the mood, never max tempo just for length (owner, 2026-12-07: "voice fast mat karo, story ki aatma mat khona": a longer film beats a rushed one).
