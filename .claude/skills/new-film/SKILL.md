---
name: new-film
description: Use whenever the owner pastes a story script, gives only a topic or Hadith number for a new Short, asks you to suggest the next story (story-craft step 0 first), or says "issue #N wali script banao" (script is in that GitHub issue) (scenes, narration, camera, sound, Hadith/Quran reference) or asks for a new video/Short, even if they only paste the script with no other words. Runs the whole Tareeka 1 pipeline from script to preview contact sheet, in Urdu and English.
---

# New film from a pasted script (Tareeka 1)

The owner usually pastes only the script. Do not ask "kya karna hai": start this pipeline. Reply in short Hinglish.
Ask only if something truly blocks you (e.g. the reference is missing). Budget is tight: read only what you need.

**Length (owner, 2026-12-07): ask "Short (~50 s) ya thodi lambi (1.5-3 min)?" together with the style question** (one
AskUserQuestion, recommend one for this story with a reason). Short = story ~44-46 s so story + platform ending ≤ 50 s.
Longer = more scenes and the same rules; the ending part still ~4 s. Never squeeze a story into 50 s by a faster voice
or cut heart lines (owner, 2026-12-07): recommend the longer format when the story needs it.

**Style (owner, 2026-12-18: EVERY story gets the options and the owner is asked; full list + how to ask in skill `video-styles`, load it now).** Older note: (owner, 2026-12-04, + Gol-Sir Toon 2026-12-08, + Hybrid 3D Real 2026-12-17): ask "Ink, Blender, Gol-Sir Toon ya Hybrid 3D Real?" once per new film** (Hybrid 3D Real = #3 **Asli Duniya 3D**, named 2026-12-19 = skill `hybrid-3d` 9 + 9b, NOT the old plain Hybrid 3D: three.js world with real CC0 photo textures downloaded per film (`scripts/fetch-env.py`) + look-pool cut-outs, first film `aadha-seb-real`; always list it as an option) (CLAUDE.md
"Styles"). Gol-Sir Toon = skill `golsir-toon` (toon 3D world + round-head 2D people). Ink = skill `ink-style`
(voice.yml → scenes with the ink kit → its checklist → one contact sheet → render-film). Blender = skill
`blender-world` + `motion-bar`. Blender order: steps 0-3c here (story, Islamic check, film.json, publish, thumbnail) → voice.yml (voice
first, one Gemini call per language) → word clock → Blender world + puppets (blender-world steps 3-6) → one contact
sheet → after OK blender-anim.yml then render-film. The older plate/SVG path below (steps 4-6) only when the owner
asks for it.

## 0. Film id and setup
- Script in an issue: read it with GitHub MCP `issue_read` (boidbit/isl-vds, #N); title `film: <id>` gives the id.
- Film id: the one the owner gave, else kebab-case of the title (e.g. `sone-ka-matka`). Say which id you used.
- Branch: the session's development branch. Read nothing big up front.

## 1. Save the script
`films/<id>/script.md` = the script exactly as pasted (add a 1-line title header only). If the owner gave only a
Hadith number / topic, write the script yourself with skill `story-craft` and save that.
Show it to the owner in the fixed script format (skill `story-craft` 0c, CLAUDE.md "Script format"), every time it changes.
Before writing it, run `npm run films:check -- <number>` (main only, ~2 s; owner 2026-12-19). If it says ALREADY MADE, tell
the owner which film (slug, branch, release) and ask whether to remake it; never present it as a new story.

## 1b. Story craft (always, before any code) → skill `story-craft`
Fetch the source text (`npm run hadith -- <collection> <number> --film <id>`), read the full source, score the script (hook, open loop, heart, twist, ending from the source). Below 8/10, or the
owner says it feels flat: rewrite the telling (keep the owner's scenes/ideas where they work) and show the owner
the improved script + score in the first reply. Build from the improved version.

## 2. Islamic check (before any code)
- Never depict Allah, Prophets, angels, named Companions in any form (no back view, silhouette, shadow or hand).
  A possible Prophet is not shown at all: narration, place or other people's reactions only. Flag it in the drift list.
- **Imams, ulama, auliya (owner, 2026-12-10, refined same day):** only a FEW, the famous revered names (the four Imams Abu Hanifa, Malik, Shafi'i, Ahmad; the Hadith Imams like Bukhari, Muslim; well-known auliya like Uwais Qarni, Ibrahim bin Adham, Hasan Basri, Junaid, Rabia Basri, Abdul Qadir Jilani) get shown ONLY FROM BEHIND (owner 2026-12-11, replaces faceless/litham: "chehra darawna lag raha hai"): back view with full detail (turban, shawl, robe folds, walk, hands acting), over-the-shoulder shots where the camera looks past them at other people's reactions, and inserts of their hands, staff, feet or what they hold. Never a front or side face, not even faceless or veiled (the `silhouette` / `veil` Look flags exist but are not used; use `back` on `Musafir`, and no `MusafirFront` close-up of them). No beadbi: no mockery, no comic acting. Everyone else keeps a normal face (unnamed buzurg, kings, ordinary people, villains). Never show these revered people falling, pushed or beaten: tell that through narration, sound and other people's faces. Flag it in the drift list.
- Dialogue only from the source; animals never speak. List every place the script drifts from the Hadith/ayat
  and propose the fix in one short list. Keep `source.verified: false`.
- The reference is shown on screen: small, under the end line. **No long Hadith text card** in the video: the
  story ends, the narrator says the Hadith point in one line ("Rasoolullah ﷺ ne bataya…"), then the end card.
  The Hadith meaning (translation) goes in the description instead.

## 3. film.json (both languages)
Copy the shape of `films/gufa-ke-teen/film.json` (read it, it is the newest Short). Rules:
- `"format": "short"`, `"motionBlur": 5`, `"languages": ["ur", "en"]`.
- Each scene uses `lines`: `{ "speaker", "text", "voiceText", "en": { "text" } }`
  - `text` = Roman Urdu line (kept for the record and the script; the Urdu video shows **no subtitles**, see
    `captions` in film.json, default `{ur: false, en: true}`). Put on-screen words the Urdu viewer must read
    (hook, labels, end line) in the overlay instead.
  - `voiceText` = same line in Devanagari, Urdu vocabulary (Gemini has no Urdu TTS; Hindustani speech sounds the same).
    Use Urdu words: "ज़िंदगी, मुश्किल, इंसान, शुक्रिया, अल्लाह", nuqta letters (ज़ फ़ ख़ ग़ क़).
  - `en.text` = natural, simple spoken English of the same line (it is both caption and voice text). Faithful to the
    Hadith meaning; keep names (Allah, Bukhari); no slang. Add `en.voiceText` only if pronunciation needs help.
  - Voice = ONE Gemini request per language, always (owner, 2026-12-01 + 2026-12-08). The `narrator` tells the story;
    a character's words from the source are quoted by him: "Ladke ne kaha: …" / "The boy said: …"; his style says how
    he shifts tone when quoting (boy calm, king harsh, crowd loud), a per-line `style` fine-tunes one line.
  - **Dialogue when the story needs it (owner, 2026-12-08: "jarurat hai aur script ki demand hai to dialog bhi dalo,
    lekin voice 1 hi generate karo").** Decide yourself, do not ask. Use it when the source quotes a person whose own
    words are the heart (a plea, an argument, a reply, the repeated line) and hearing him say it lands harder than
    "Usne kaha: …". Then ONE character gets his own voice: lines with `speaker: "<id>"`, `voice.speakers.<id>` with a
    voice + style unlike the narrator's (age, mood), and `voice.oneCall: true` (narrator + him share one multi-speaker
    call, Gemini max 2 speakers; endings stay in the same call, so still 1 request). Everyone else is quoted by the
    narrator. Pattern: `films/istighfar-wala-naanbai/film.json`. Rules: his words only from the source (translated
    faithfully); Allah, Prophets, angels and Companions never get a voice (the narrator reports their words); animals
    never speak; no source dialogue → narrator only. On screen the speaker moves his lips with `ctx.talk("<id>")`,
    a quoted person with `ctx.talk("narrator")`; cut or pan to the speaker's face on his line.
- Hook line first (question / shock within 2 s). Total 45-60 s for a Short.
- **Narration that sounds told, not read** (rewrite the script's lines if they are choppy):
  - ~110-130 spoken words for 45-60 s (Urdu and English alike); 1-2 lines per scene, mix one long and one short.
  - Talk to the viewer like a storyteller: "Socho…", "Aur phir…", "Lekin usne…", "Pata hai kya hua?". Connect
    scenes ("Din guzre…", "Usi raat…"); no bare report sentences like "Waqt guzarta gaya." on their own.
  - Use "…" for a breath before a reveal; at most one inner full stop per line (they become long pauses).
  - The whole narration of a language is one Gemini call (`scripts/voice.ts`), cut at the pauses: keep every
    line a complete thought so the cut points are clean. Do not split one sentence across two scenes.
  - `voice.speakers.narrator.style` follows the mood of this film (e.g. "suspense at the start, soft and sad in
    the middle, warm at the end"); never just "fast and energetic" for a sad story.
- **End line every film:** the last scene ends with a 3-6 word memorable line on screen (like "Bejubaan hain,
  bejaan nahi."), the reference small under it. If the script has none, write one and tell the owner. The end
  line is shown, not spoken.
- **Two narrator voices only, chosen by the story's mood (owner, 2026-12-19, channel identity):** `voice.speakers.narrator.voice` is
  - **`Algenib`, grave dastango (the 99-register voice)** when the film is about Allah's greatness / azab / Qiyamat / hisaab / jannat-jahannam scenes / awe;
  - **`Algieba`, soft and warm** when it is about Allah's rehmat, inaam, maafi, dua, family and heart stories.
  A film keeps ONE narrator voice start to end; a mixed story (azab + rehmat, like 99 register) takes the mood of most of its length, and the
  `style` text carries the other mood in its beats. Never Fenrir / Charon / Gacrux / Sulafat for new films. The ONE character with his own voice
  (`voice.oneCall`) may change with the scenario (age, mood), but never sounds like the narrator. Old films keep their voices.
- **Signature question (channel identity, every film):** the narrator's last line is always "Aur aap… <question>?"
  / "And you… <question>?": 6-8 words, max 2-3 s, soft and slow, with the end-card chime, on the last shot held on
  the main character's face or the story's clue in warm light. Rules in skill `story-craft` §5. The same question
  is the 💬 line of both descriptions.
- `assets`: every library name the film uses (characters, places, props, `sfx-*`).

## 3a2. Quran ayat on screen: NO qari recording, our own tarjuma (owner, 2026-12-16, replaces the 2026-12-08 tilawat rule)
A qari's recording is the reciter's copyright; YouTube Content ID claimed it on the fish video. So new films never use a
`tilawat` line, `scripts/tilawat.ts` or any recorded recitation. When the story needs an ayat: the Arabic (exact text from the
Quran source, harakat included, never from memory) appears on the illuminated gold page (`TilawatCard`, `src/two-d/film/Tilawat.tsx`:
`arabic`, `tarjuma`, `refText` e.g. "Surah Al-Kahf 18:39", `local`, `frames`; the film's visuals render it over the shot during the
narrator's line, as RabiaDoRotiyan / DaakuDeewar do for their tilawat lines, minus the audio); the narrator (our own voice, one call)
says OUR tarjuma of it, written by us in plain Urdu/Hindi + English, and that tarjuma is also the caption. The narrator never reads
the Arabic (no TTS for Quran). Sound effects and ambience may stay under it (nothing recorded to protect), but keep it quiet. Show
the owner the tarjuma in the script ("tarjuma khud ka hai, kisi tafseer ka copy nahi"). Old films with a tilawat line stay unless
the owner asks to re-render them without the recitation.

## 3b. Publish text (shown on the videos page with copy buttons)
`film.json` → `publish.ur` and `publish.en`, each `{ title, alts, description, hashtags }`. **Never reveal the
ending** (no outcome, no moral answer) in title or description: open a loop the video closes.
- `title` ≤ 70 chars: setup + twist + open question/ellipsis + 1 emoji. Formula: "<shocking situation>… <why/what
  next?>". E.g. "Zameen khodi to sone ka matka nikla… lekin dono ne lene se inkaar kyun kiya? 🤯". True to the story,
  no fake claims. `alts`: 2 more hooks (stakes / "aakhir tak dekhna" / relatable question).
- `description`: line 1-2 = cinematic setup + cliffhanger (first ~100 chars show in the feed), then a comment
  question ("Aap hote to kya karte?"), then `📖 Reference: <refs>` + one-line Hadith meaning (the video has no
  Hadith text card), then `🔔` subscribe line (IG/FB captions: the follow / share line instead: the follow ask lives here, not in the voice).
- `hashtags` **(owner, 2026-12-16: "bahut generic hashtag, global audience + trending chahiye")**: Urdu channel 8-12 as before.
  **English (YouTube 7, Instagram 5, Facebook 5) is never the Islamic-only generic set** (`#IslamicStories #IslamicShorts
  #IslamicCartoon #MuslimStories` were on all 51 films): run `npm run hashtags -- <film-id>` (`--write` to save; pool +
  rules in `scripts/hashtag-pool.json`). Recipe: 1 THEME word (`#Charity`) + the SOURCE tag (`#SahihMuslim`) + 1 GLOBAL
  storytelling tag (`#StoryTime #AnimatedStory #LifeLessons`: reaches viewers who never search "Islamic") + `#Islam` + 1 name /
  story word + 1 rotating reminder tag, `#Shorts` LAST (the first 3 tags show above a YouTube title, so a prop like `#Cat`
  must not lead). Instagram's cap is 5 in total (a first comment counts too). Every film gets a different set.
  **TREND STEP, every film, BOTH channels (owner, 2026-12-16: "jab video banate ho trending topic bhi dalna hai, english aur
  urdu/hindi dono; trending na mile to apni samajh se; Friday jaise 1 din wale nahi"):**
  1. WebSearch (standard), 2 queries: English/global ("<theme> islamic shorts trending hashtags <month year>") and
     Urdu/Hindi ("urdu islamic reels trending hashtags <month year>" for Pakistan / India), plus what the next ~4 weeks
     bring (Rajab, Ramadan countdown, Eid, Hajj...). Tag tools only list volume, not momentum: never quote invented counts.
  2. Pick 1-2 tags PER LANGUAGE that fit THIS story and last weeks (Urdu spells it `#Ramzan`, `#EidUlAdha`, `#BakraEid`).
     Put them into `site/trends.json` → `hot` with `lang`, `label`, `why`, `source` (`search` + the URL, or `judgement` when
     the search shows no real trend: then YOUR judgement decides, fine), `added`, `expires` (≤ 6 weeks). Drop expired ones.
  3. `npm run hashtags -- <film-id> --write` composes the English sets and bakes today's trend tags into ALL 6 sets (YT / IG /
     FB × en / ur): YouTube after the first 3 tags, Instagram / Facebook replace the last tag (IG stays 5). Idempotent. The
     videos page adds anything newer at copy time (it skips tags the film already has).
  4. No one-day tags (Friday...). An event tag for ONE event (Isra Mi'raj, Ashura, Mawlid) only if the story is about it;
     never a tag that does not fit the video (YouTube counts it as misleading).
  5. If a trend topic truly fits the story, say its plain words once in the title or first description line ("Ramadan se
     pehle…"); never force it, never reveal the ending.
  6. Tell the owner in the report: which trend tags, `search` or `judgement`. Season dates end 2027-05: add the next
     windows to `trends.json` by April 2027.
- English title/description: plain English a non-Muslim can follow (say "charity", not only "sadaqah"), the searchable noun
  ("Hadith", "Islamic story") in the first line, no ending revealed.
- Urdu = Roman Urdu; English = natural English, same no-spoiler rules.
- Never call the series "sachchi kahani": some films will add fictional parts. If a film adds fiction to a Hadith
  story, say so in the description ("kahani mein kuch hisse tasawwur par mabni hain") and keep the Hadith part exact.

## 3b2. ONE ending, 2 videos, 6 accounts (owner, 2026-12-17, replaces the 3 platform endings of 2026-12-07)
The owner still posts on 6 accounts (YouTube, Instagram, Facebook × Urdu, English) and the page keeps the 6 ticks, but a film now
renders only TWO videos: `film-<id>` (ur) and `film-<id>-en`. Same mp4 on every account; only caption + hashtags differ per account
(`publish.ur|en` = YouTube, `publish.instagram|facebook.ur|en`, 5 hashtags each, still written for every film). Reason: no proof
that 3 different endings help (follows 0.07% -> 0.13%, tiny + confounded) and 6 mp4 = 6 downloads/uploads for the owner.
- `film.json` -> `endings: { youtube: {...} }` only: the ONE ending for every account, ~2-2.5 s, ONE ask, a SHARE ask written for
  THIS story, WARM and never pointing at a person's fault or sin (owner, 2026-12-19: "Jo dost sharminda hai use bhej do" labels the friend and, in a story about Allah hiding sins, exposes him): "Is kahani ko bhej do, jise ye sunkar dil naram ho", "Allah ki rehmat ki ye baat apno tak pahunchao". No "jo … hai" label of the receiver at all, not even a problem (owner, 2026-12-19 rejected "jo bimaari ki wajah se ghar baitha hai"): only warm general asks. The video carries ONE neutral "Share" pill, never "Subscribe" or "Follow" (same mp4 on all 6 accounts). No "follow/subscribe" in the voice; the follow ask goes into the caption / bio.
  `instagram` / `facebook` endings stay optional and only exist on older films (they keep their `-ig|-fb` mp4s, no re-voice).
- Render makes no `-ig|-fb` files when those endings are absent; `scripts/film-meta.ts` points the IG/FB buttons of the page at the
  main mp4 with the account's own caption, so the ticks and captions work as before.
- **NO voice for the ending (owner, 2026-12-19): `"noVoice": true` on `endings.youtube`.** Caption + neutral "Share" pill for ~2.5 s, silent; `voice.ts` leaves it out of the Gemini call. (Older line, only for films that already have it voiced:)
- Voice in the SAME Gemini call (`voice.endingsCall: "same"`, default), so a language still costs one request.
  "separate" only when adding endings to an already voiced film.
- The last story scene ends on the story's own end line; the endings come after it (scene `outro`, player adds the
  CTA badge). No Follow/Subscribe button inside the scenes.
- `publish.instagram.{ur,en}` and `publish.facebook.{ur,en}`: `{ title, description, hashtags }` with **exactly 5
  hashtags each, different per platform** (IG: reel/discovery tags, FB: family/share tags). Validate warns on a missing
  set or ≠ 5. English sets: see 3b `hashtags` (`npm run hashtags`).
- The videos page has one tab per account with a "post ho gaya" tick.

## 3c. Thumbnail (`film.json` → `thumbnail`, rendered as `thumb-<id>` / `thumb-<id>-en`)
Suspense, never the ending. `at` = nominal frame with a big emotional face (fear, shock, wonder) AND the mystery
in view (pot, closed cave, dog). `text` = 2-4 BIG words that open a question ("Khazana mila… phir?" /
"Gold found… then?"). `zoom` 1.2-1.6 on the face (`focus` 0..1), red `circle` or `arrow` on the mystery
(output coordinates 0..1). Text sits on the top (default) away from faces. Check it in the contact sheet.
**High-CTR cover (owner, 2026-12-14: "aese high CTR banao", the owner's examples in `docs/thumb-examples/`):** two moments
split top/bottom (the problem in cold/dark colours, the answer in warm gold), one big emotional face in each, a 3-7
word question in huge gold-yellow letters with a thick dark outline + glow in the MIDDLE band, a small red label box
on top ("QAYAMAT KA SAWAAL"), a gold ribbon with the reference. Our rules on top of the owner's model:
- Made from the film's own frames: the viewer must find the same faces in the video (a different art style = swipe).
- Key text inside the middle 3:4 band: the Instagram grid crops 9:16 covers to 3:4 (top label/bottom line get cut).
- Words only from the source's meaning (the owner's "SIRF 1 SECOND" for a Hadith that says "one dip": use "1 DUBKI").
- Never a line that sounds disrespectful ("Allah bimaar?"), never a first-person line of Allah next to a person's
  face (it reads as that person speaking), never a pious-looking man (pagdi, topi, beard) as the one in the fire:
  make the contrast the story's (aish vs dukh), not the clothes'.
- The cover is seen only on the profile, Explore and search (~10-15% of Instagram views); the Reels tab plays from
  frame 0, so frame 0 needs the same hook (story-craft 0b, "First frame").
The kit (`Thumbnail.tsx`) today: one frame + zoom + text top/bottom + circle/arrow; the split, middle text, label and
ribbon are `src/two-d/film/HighCtrThumb.tsx` (first used by main-bimaar-tha, then nastik-jo-khud-haar-gaya).

### 3c3. Creative suspense cover for EVERY film (owner, 2026-12-17: "idea 1 jaise creative aur suspenseful thumbnail har story ke liye")
Owner: "tum bahut basic thumbnail banate ho". A single zoomed frame + 3 words is the BASIC cover; it is not enough any more.
Every film gets the split cover (`HighCtrThumb`, as `visuals.thumbnails[0]`, so it IS `thumb-<id>` / `thumb-<id>-en`; the old frame
cover can stay as a later variant). Recipe, in this order (write the 6 answers in the camera plan before building):
1. **The impossible claim = the question.** From the story pick the ONE thing a viewer cannot believe (a boat that builds
   itself, a drop that outweighs a mountain, a dog that saves a sinner) and write it as 2-4 words + "?" in the viewer's
   voice ("KASHTI KHUD BAN GAYI?", "SIRF 1 BOOND?"). Curiosity gap: it names the puzzle, NEVER the answer or the ending.
   **Text feel (owner, 2026-12-17: "maja nahi aaya, text aisa ho ki CTR high ho"; the plain question alone was too flat):** copy the owner's own
   covers ("SIRF 1 SECOND... SAB KHATAM?!"): TWO lines, line 1 gold-yellow = the small setup / cost / quote, line 2 white with a red glow
   (`colors` of `HighCtrThumb`) = the one-word shock, ending in "?!" or "!"; short punchy words so the letters get huge ("NAMUMKIN!" fills the width);
   the puzzle goes into the red label when the big text is a quote. **Claude CHOOSES the text itself (owner, 2026-12-17: "apni pasand se aage har story ka creative aur suspense wala thumbnail banana,
skill me daal do"): no question, no waiting.** Write 3 candidates (stake+shock "EK KASHTI… / NASTIK CHUP?!", quote+one word
"NASTIK BOLA: / NAMUMKIN!", debate question "DUNIYA KHUD / BAN GAYI?!"), pick the one that matches the picture and has the
biggest short word, make it `thumbnails[0]` (= `thumb-<id>`), keep the other two as `-v2` / `-v3` (free alternatives, rendered only
if the owner asks). Show the owner the FINAL cover (ur + en) with ONE line on why this text; he may change it, you never ask first. Words stay inside the source's meaning (a quote must be in the story).
2. **Two moments, two temperatures.** Top, cold blue/dark: the doubt, problem or the sneering side (a face, laughing,
   afraid, shocked: eyes + mouth readable at thumb size, `mouth: "laugh"` exists in `FrontFace.tsx` for a real laugh, talk 0).
   Bottom, warm gold: the impossible thing itself (planks flying into a boat, the light, the door), no person needed.
3. **One face, big.** The face is the hook (cover seen at ~200 px): chin about y 780, text lines below it, face
   `filter: brightness(1.2) saturate(1.15)`, background darkened + a cold glow behind it (gradient BEHIND the face, never over it).
4. **Small red label = the reel's hook words** ("IMAM DER SE AAYE…"), so cover and first line say the same thing.
5. **Honest gold ribbon:** the exact reference for a Hadith ("Sahih Muslim 2569"); a famous story that is not a Hadith says
   "Mashhoor waqia" / "Famous story", never the word Hadith. No false claim on the cover.
6. **Rules that never bend:** built from the film's own world + people (same look); key text inside the middle 3:4 band
   (label y 262+, lines centred on y 960, ribbon y 1548); Islamic rules (a revered Imam / Prophet / Companion has NO face on
   the cover: use the other side of the story: his opponent, the crowd, the miracle); hands shown only with wrist, fingers,
   thumb (hands gate); no line that mocks the religion; ur AND en text (`lang` prop, wider caps `charW` 0.7 for W/M/D).
**ONE sentence, big label (owner, 2026-12-19: "2 text se maja nahi, 1 hi sentence rakho"; "upper label chota dikhta hai"):** the cover text is ONE sentence in ONE colour, broken over two lines of the same size (`cover.colors: ["#ffd83a", "#ffd83a"]`; equal colours = one sentence in `HighCtrThumb`), a curiosity question ending `?!`, not a setup + shock pair. The red label auto-sizes 64-104 px (was 50) and the ribbon is 54 px. First one: `allah-ka-parda` ("SAB GUNAAH CHHUP GAYE?!").
**Automatic cover from `film.json` (owner, 2026-12-17: "sari stories ke thumbnail isi tarike se, size 300 KB tak, page ke thumbnail button par upload"):**
no hand-built `ThumbTop`/`ThumbBottom` any more for ordinary films. Add ONE `cover` block to `film.json` (schema `CoverSchema`):
`{top:{at,zoom,focus[x,y]}, bottom:{...}, label:{ur,en}, lines:{ur:[l1,l2],en:[..]}, ribbon:{ur,en}}`. `at` = a frame number of the
film (find it with `npx tsx scripts/covers.ts probe <id>`: one PNG per scene; on GitHub the matrix `cover-probe.yml`, artifact `probe-<id>`),
`focus` = the point of that frame that lands at the middle of its half (face centre, y ~0.4-0.5), `zoom` 1.0-1.5 (never so tight that the
head is cut or the face sits under the text; the picture may slide down to the half's bottom edge). Top = the doubting face / problem
(no revered Imam / Prophet / Companion face; use a back view or the other people), bottom = the impossible thing. `Thumbnail.tsx` then
draws `HighCtrThumb` from it (`FilmFrame` cold / warm tint); a film with its own `visuals.thumbnails` and no `cover` keeps the old design.
**Size: every cover is a JPEG <= 300 KB** (`covers.ts render` / `scripts/jpeg300.sh`, loop over ffmpeg q 2..28; ~200-290 KB at 1080x1920), named
`<id>[-en]-thumb.jpg` in release `film-<id>`; `build-site.mjs` prefers it, so the page's 🖼 Thumbnail button serves the small file.
Render a whole set: workflow `covers.yml` (input `films` = ids or `all`; uploads + dispatches `pages.yml`); `render-film.yml` does it for one film.
Local test: `npx tsx scripts/covers.ts render <id> --lang ur --out <dir>` (~12 s a cover). Look at every result in a montage before pushing.
Old hand-built route: `ThumbTop` / `ThumbBottom` = `World3D` + the film's own world component at ONE chosen frame with a hand-set `Shot`
(a low, close camera; try 3-4 `Shot`s as temporary `thumbnails[]` probes at `--scale=0.5`, ~20 s each, then delete the probes) +
`MusafirFront` for the face; `topShift` / `bottomShift` slide the picture inside its half. Render with
`REMOTION_BROWSER=... npx remotion still src/index.ts thumb-<id>[-en] out.png --gl=swangle`. LOOK at it at full size
before showing the owner: face readable? text not on the face? no Imam face? no stub hands? Save the result as
`docs/thumb-examples/<id>-ur.jpg` / `-en.jpg`; first examples: `nastik-cover-1..3-ur.jpg` (nastik-jo-khud-haar-gaya: `thumbnails` = 3 text options via `mkCover`).
Honest expectation: the cover is seen on profile / Explore /
search only (~10-15% of Instagram views), so it is a hope for clicks and for a grid that looks like one channel, not a proven
lever; the first 3 s of the video and the share design stay the main work.

## 3c2. Arabic card + frame thumbnail: ASK every new film (owner, 2026-12-13)
The owner's best video (340k views) had a gold-framed cream card on a purple, rayed background with the Arabic
text (the kalima) in big naskh, the transliteration as the bold yellow word caption under it, and a frame cut from
that moment as the thumbnail (no extra text). So with the style question ALWAYS ask, in one short line each:
1. "Video mein Arabic card daalun?" Offer what fits THIS film: the Hadith's key Arabic words, a kalima / dua /
   tasbeeh the story mentions, or an ayat (an ayat = rules 3a2: Arabic text card + our own tarjuma, NO qari recording, never TTS). Arabic only from the
   source text (`npm run hadith`, the Quran text), never typed from memory; harakat as in the source.
2. "Thumbnail usi card ka frame rakhun, ya design wala?" If the card: `thumbnail.at` = a frame where the whole card
   and its caption are on screen, no extra text, keep the design thumbnail as `-v2`.
Wait for the answer; do not add either on your own.

## 3d. Shot list + camera settings (owner, 2026-12-04: "har second kuch ho raha ho")
- After the voice exists, write the shot list **per clause**, not per scene: ~1.5 shots per line, a new picture every
  ~2-2.5 s. Give each shot a type: establishing (wide) / action (medium) / reaction (close-up of the LISTENER) /
  insert (the noun: coin, lamp, door) / OTS. Never two shots of the same type in a row; every strong event is
  followed by a reaction face. Mark where time passes with a montage (same set, light changes) instead of a line.
- film.json for new Shorts: `"transitions": "zoom"` (or `"whip"` on place jumps), `"handheld": 0.3`, and a
  `place: {ur, en}` on every scene that changes location (top-centre tag, first 2 s). These are the player's
  switches (`FilmPlayer.tsx`); old films keep `none`/0 and look as before.
- Run skill `story-craft` §5b (gap check) on the final line list BEFORE the voice is generated: a changed line
  later means a new voice and stale Blender frames.

## 3e. Samajh check: a stranger must understand it with the sound OFF (owner, 2026-12-12: "agar koi aadmi dekhega to kya use samajh aa jayegi")
`jannat-ka-aakhri-aadmi` v1 failed this: the key beats were pretty but unreadable (the gate "looks full" showed
haze, "das guna duniya" showed only a garden, "Rasoolullah ﷺ muskuraye" showed an empty river). Before building, write a
table in the camera plan, one row per spoken line: **line → what the viewer SEES → what he understands from the picture
alone**. Rules:
- Every story beat (the twist, the number, the reply, the turn) gets its own clear picture of THAT idea: a size or
  number is shown as a comparison (the earth, then x10), "full" is shown full, "went back and came again" shows the
  going and the coming. A pretty wide shot is not a picture of an idea.
- Scenes connect: the viewer sees how he got from one place to the next (walk, pan, same object carried over); no
  jump to an unrelated place without a bridge shot.
- A line about someone who may not be shown (Allah, a Prophet ﷺ, a Companion) still needs a picture that says who
  is meant: the Hadith book/page with the reference, the place, the listeners' reaction; never an empty landscape.
- The subject stays readable: the hero big enough to see his face/action, no haze, bokeh or white wash over a beat.
`chori-ki-chadar` (2026-12-13) failed the same way: "kahan se chadar aayi, kyon aag lagi, kyon tasme rakhe": the theft
was told, never SHOWN; camera rode objects (arrow, straps) instead of people. Show the cause before the effect, with a person.
At step 8, check the sheet against this table, row by row, and fix every row that fails before showing the owner.

## 4. Assets: reuse first, build the rest → skill `film-assets`
People: run `npm run looks -- <film-id> …` FIRST (random look pool, skill `characters` 2b) and put the picks (pool ids, palette, seed) in the camera plan.
## 5. Sounds: real recordings → skill `film-sounds`

## 5b. Pace and life → skills `motion-bar` (the owner's numbers) and `fast-and-alive` (quick gestures, living faces).

## 6. Visuals: `src/two-d/films/<PascalName>.tsx`, register in `src/two-d/films/index.ts`
- Follow skill `lively-motion` (no flat or dead frames). It is the quality bar.
- **A look of its own (so the channel's thumbnails never look the same):** read the "Look table" in
  docs/ART_DIRECTION.md, then pick for this film a `look` preset (`src/two-d/film/looks.tsx`, or add a new one),
  a main location, time of day and palette that differ from the last 2 films; set `"look"` in film.json and add a
  row to the table. The look also colours the thumbnail (text, stroke, frame).
- Plan the shots with the lively-motion rules: 2-5 front close-ups (body out of the frame, 3/4 mix), OTS and hand
  inserts between them, 4+ transitions/effects, props held in the fist, `beats` on cuts that match words,
  `until` on long sounds, every man with his own face/build (`LOOKS` variety fields).
- Pattern to copy: top of `src/two-d/films/GufaKeTeen.tsx` (imports, `L` layer helper, `pose`, scene constants) and
  one of its scenes. Read with offset/limit, not the whole file.
- On-screen text (hook, labels, end card) goes through `tr(lang, { ur: "...", en: "..." })` from `../film/types`,
  and `overlay: (f, lang) => <Overlay f={f} lang={lang} />`, so the English video has English text.
- Shot rules: every shot shows a character; object-only inserts ≤ 1 s then a face; both characters sharp when two
  share the frame; camera close, wide only to open/close; characters in the upper 2/3, captions sit at 75% height.

## 7. Check
```
npm run typecheck && npm test && npm run validate:films -- <id>
```
(`npm ci` first if `tsx` is missing.)

## 7b. Voice check: every clip says EXACTLY its line (owner, 2026-12-13, before frames or render)
`ek-dubki` went out with "sallallahu alaihi" at the end of the hook and "wasallam" at the start of the next line
(the salawat in two pieces) and half of the Instagram line ("dukhi") after "subscribe kijiye": the take was cut at
the wrong places and nobody listened. So after every voice.yml / re-cut:
1. Run word-times.yml (it runs `scripts/voice-check.py <id> <lang>` for ur + en and FAILS on a problem): Whisper
   hears every clip, the check compares it with the line's script text and flags words of the next/previous line at
   the start or end, cut-off words, a line that does not match, a stray half word after the last word, and a salawat
   split over two clips or said a different number of times. Report: `films/<id>/voice-check-<lang>.txt`.
2. Fix a bad cut WITHOUT a new voice call: find the real pauses in the raw take (energy, 50 ms windows) and write
   `films/<id>/cuts-<lang>.json` by hand (`[end, start]` drops a stray word between lines), then
   `VOICE_RAW=1 VOICE_CUTS=films/<id>/cuts-<lang>.json npm run voice -- <id> --lang <lang>` (0 calls),
   `scripts/voice-clock.py`, commit, run word-times.yml (no recut, it would overwrite the hand cuts) again.
3. Show the owner the heard transcript (from the report) next to the script for both languages, then the frame
   sheet. Render only after the owner's OK.

## 8. Frame check: code every 0.25 s + eyes every 1 s (owner, 2026-12-07, replaces "one contact sheet")
Random stills miss what happens between them (a person talking with his back to the other, two people inside each
other, a head cut off, a badge over a text line). Two stages, BEFORE the GitHub render:
1. **Code check (free):** 3D films export `inspect` in their FilmVisuals (camera shot, actors with feet point,
   visible height (sitting ~0.62), facing vector, `to` = who they talk to, set `solids`; see IstighfarNaanbai.tsx).
   `npx tsx scripts/frame-check.ts <id>` checks every 0.25 s: ulta (faces away from the person spoken to), paas
   (< 0.55 m or drawn inside each other), kata (cut by the frame / head cut), bada (> 2.2x screen), diwar (camera in a
   wall). Fix every real one; a flag that is deliberate (a pan leaving a person, a foreground shoulder in an OTS) may
   stay, say why. People who talk to someone get `to` and face them automatically.
2. **Eyes (1 s):** `npx tsx scripts/frame-sheets.ts <id> --every 1` (sheets of 20 in `out/sheets/`, time on each
   frame; `REMOTION_BROWSER` as above). Look at every sheet: wrong or floating objects, odd poses, empty frames,
   text on faces, OTS where both people line up on screen. Then the end + platform badge at 0.5 s for the longest
   ending (`--lang en --platform instagram --every 0.5 --from <story end s>`) and any spot you changed
   (`--frames 120,480,…`).
3. **First 3 s gate (owner, 2026-12-15):** `npx tsx scripts/frame-sheets.ts <id> --every 0.25 --to 5` (one sheet, 0-5 s). A
   person (face or body, acting) must be in EVERY frame, with his problem on screen or in the first sentence. A glass
   drop, water, bokeh, sky, map, glow, black or text-only frame in 0-3 s = fix before the render (CLAUDE.md "First 3
   seconds"; the two reels that broke it had skip 48.6% and ~55%). Say "gate passed" or what you fixed when you show the sheets.
4. **Held things gate (owner, 2026-12-16, aadha-seb: apple hanging under the fist in profile, never lifted, never reaching the mouth):** for every
   shot where someone picks up, carries, gives or eats something, list its frames and look at them every 3-4 frames at full size
   (`--frames a,b,c,… --scale 0.5` in side AND front/3-4 view): the prop is inside the fist in every frame, a ground pick-up shows
   the crouch and the hand closing on it, a bite brings the fist to the lips (mouth open on those frames) and the bite mark shows
   after it, a hand-over hands the prop on the same frame. Fix before the render (`lively-motion` "Holding things").
5. **Hands gate (owner, 2026-12-16, khaali-ghar-ka-chor cover: "ye hath kaise dikh rahe hai kitni baar bolu"):** on EVERY frame of
   the 1 s sheets, the first-3 s sheet AND every cover, look at each visible hand: wrist out of the cuff, palm, four
   fingers and a thumb (or a fist with its knuckles), aimed along the forearm. A round disc, a stub, a hand stuck flat on
   the chest or face, or a forearm pointing straight at the camera in a cover = fix before showing the owner. Hands are
   one component (`src/two-d/Hand.tsx`, used by every puppet view); a film never draws its own. Covers: arms down,
   on the knees, or holding something, never fists to the camera. When the rig changes, check the hands sheet
   (`thumb-khaali-ghar-ka-chor-hands`, rendered by preview.yml with that film's covers).
Always show the owner the 1 s sheet (one picture) and the voice-check transcript BEFORE the render (owner, 2026-12-13: "pehle contact sheet kyon nahi dikhai"), and render only after the OK.
Note: the last 14 frames of a Short blend into frame 0 on purpose (seamless loop), not a bug.

## 9. After the owner says OK
Commit + push the branch. Blender-world films: run blender-anim.yml first (skill blender-world step 7). Then skill
`render-and-check` (lang `both`; the voice is already committed, so 0 Gemini calls).
**Before the render, re-run `scripts/voice.ts` locally for both languages and confirm "(0 Gemini calls)"** (owner,
2026-12-12): editing film.json lines, `maxPause` or `tempo` after the voice changes the hash, and the render then makes a
NEW take with its own (unchecked) cuts. `jannat-ka-aakhri-aadmi` lost its "subscribe karein" this way. After the
render, listen to the last 5 s of every mp4 (whisper) and confirm the full ending line is there.

## Reply to the owner (short)
The script in the fixed format (story-craft 0c; after the voice also the heard transcript with the same line numbers). Film id, story score (+ what you changed in the telling), dialogue yes/no (whose voice, which source line), Hadith drift points (if any), new assets built, new
sounds fetched, what the frame check found and fixed (incl. "first 3 s gate passed"), "push karun?".
After the owner posts: ask for the insights at ~3 h and 24 h and for what he changed at upload (first line, CTA, length);
log them in `films/REELS-LOG.md` (CLAUDE.md "Reading a reel").
