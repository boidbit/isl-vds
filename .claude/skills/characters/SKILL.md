---
name: characters
description: Use whenever a film needs people or animals (every new film, film-assets step 0), when a character looks different from one side to another ("side me character badal gaya"), when faces look the same ("sabke face same"), or when the owner asks for turnarounds / different sides. Every person and animal is drawn in ALL views (front, 3/4, side, 3/4 back, back, top) in one painted style; every lead gets a new face from makeFace; each film's looks are logged and its turnaround sheet saved.
---

# Characters: same person from every side, a new face every film

Owner, 2026-12-08: "Side me character bilkul hi badal gaya hai… ye saare characters ke face same nahi chalenge,
hajaro face type hai… charcter ke look, details sb skill me yaad rakh… ghode kutte un sabke… alag alag side save kar".

## 1. One person = one Look, drawn the same from every side
- People: `MusafirAny` (src/two-d/MusafirViews.tsx). In hybrid 3D use `Puppets3D` / `placePuppets`
  (src/two-d/library/Puppet3D.tsx): the view is picked from the camera automatically (`viewFor`: front <55°,
  side 55-125°, back >125°, top when the camera looks down >50-64°), with a ±7° cross-fade, never a thin-card squash.
- All views share the same painted style: double-stroke outlines, clip shading on the shade side, hem trim, folds,
  sash knot, sandals with toes. Side = `SideBody` + `ProfileHead` (src/two-d/MusafirSide.tsx); front/back = `Upright`;
  top = `TopDown`. The side profile uses the SAME face knobs as the front (jaw → chin, nose type, beard style,
  moustache, brows, hairColor, mole/scar, age lines), so the hero never "changes" when he turns.
- Fallback: poses with `hold: "hoe"`, `khuff` or `pour` still use the old side `Musafir`. If a film needs one of them
  from the side, port it into `SideBody` first (do not ship the old cartoon side next to the painted front).
- Anything new you add to a Look (a hat, a bag, a scar) must be drawn in front, side, back AND top. Check it on the
  turnaround sheet (step 4) before using it in a scene.

## 2. Faces: thousands of types, never the same twice
- `makeFace(seed, { age, beard, woman })` (src/two-d/faces.ts) picks every knob: `jaw` (soft/wide/narrow/pointed/heavy),
  `faceWidth`, `nose` (small/big/hook/button/broad/long/flat/aquiline), eyes + `eyeGap`, brows, `lips`, `beardStyle`
  (full/long/boxed/short/chinstrap/goatee), `moustache` (none/thin/full/walrus/handlebar), `ears`, `cheeks`
  (high/hollow), `mole`, `scar`, `hairColor`, skin from 10 tones (`SKINS`).
- Every lead and every named side character: a NEW seed (e.g. film number × 100 + n). Spread it over clothes
  (robe/vest/sash/headwear colours) chosen for the story, then hand-tune 1-2 knobs that tell the character
  (a proud man: heavy jaw + boxed beard; a poor old friend: hollow cheeks + grey long beard).
- Write `faceKey(look)` of each lead into the film's row of `films/LOOKS-LOG.md`; a key that appears in the last
  3 films is not allowed (change the seed). Crowds: one seed per person, never copy-paste one face.
- Women: `woman: true` → no beard, scarf (hijab covers hair, ears, neck in every view). Islamic rules still win:
  never draw Prophets, Companions, angels; see CLAUDE.md.
- **Silhouette face for a few revered names (owner, 2026-12-10):** the four Imams, Hadith Imams, well-known auliya
  (Uwais Qarni, Ibrahim bin Adham, ...) are drawn ONLY FROM BEHIND (owner 2026-12-11): rich back view (`back` on Musafir), over-the-shoulder and hand inserts; never a front/side face, no faceless or veil look.
  Everyone else keeps a makeFace face. Never show the revered ones falling, pushed or beaten.

## 2b. Look pool: 10 archetypes drawn at random (owner, 2026-12-15)
makeFace gives millions of FACES, but with the same body, beard and pale robe + white turban every man looked like one
puppet (profile grid, 4 covers with one face type). The pool fixes the SILHOUETTE first, then makeFace fills the face.
- `src/two-d/library/LookPool.ts`: `POOL` = naujawan (clean-shaven, bare head), dukaandaar (stout, cap, boxed beard),
  mazdoor (lean, head-wrap, stubble), ameer (heavy, goatee, big turban), kisan (walrus moustache, no beard, cap),
  buzurg-ganja (bald old man, grey moustache, stoop), ladka (boy, scale 0.68), maa, nani (old woman, stoop), pardesi
  (tall, dark skin, short beard, white cap). Each has 3 palettes. `poolLook(id, seed, palette)`, `poolScale(id)`.
- Draw at random, never by hand: `npm run looks -- <film-id> --lead man --side 2 --need woman,boy` (lead: not the lead of
  the last 5 films; nobody used by the last 2 films; result logged in `films/look-pool-log.json`). Write the pool ids +
  seeds into the film's `films/LOOKS-LOG.md` row and into the camera plan; the owner can say "ye wala badlo".
- Still a NEW face seed per person (section 2) and the turnaround rows: add the film's people to `TURN_ROWS` as before.
- Not in the pool on purpose: the long-white-beard buzurg in a white turban (rested: it was on every cover). Revered
  Imams/auliya stay back-view only (CLAUDE.md); build them by hand when a story needs one.
- Sheets of all 10: `docs/turnarounds/look-pool-1..4.jpg`.

## 3. Animals: every species in every view
- `AnimalAny` / `Animals3D` (src/two-d/library/Animals.tsx): `SPECIES` horse, donkey, camel, cow, goat, sheep, dog,
  cat; views side / front / back / top picked with the same `viewFor`; diagonal walk gait, tail swish, graze.
- A new animal (lion, wolf, bird…) = a new `SPECIES` entry (or new parts) that works in ALL four views, then added
  to the animal turnaround pages. Colours per film via `coat` so two films' horses do not look the same.
- Animals do not speak (CLAUDE.md).

## 4. Turnaround sheet: save the sides
- Composition `turnaround` (src/two-d/Turnaround.tsx): rows = `TURN_ROWS` (people, 3 per page, columns
  saamne, 3/4 saamne, side, 3/4 peeche, peeche, upar se) + animal pages (`ANIMAL_TURNAROUND`).
- For every new film: add its leads (and animals) to `TURN_ROWS`, render the pages, look at them BEFORE the scenes,
  and save them as `docs/turnarounds/<film-id>-<n>.jpg` (library sheets: `log-*.jpg`, `janwar-*.jpg`):
  ```
  npx remotion still src/index.ts turnaround out.png --frame=<page> --browser-executable $REMOTION_BROWSER --gl angle
  ffmpeg -i out.png -q:v 3 docs/turnarounds/<name>.jpg
  ```
  Send the sheet to the owner with the camera plan so they can say "ye wala chehra badlo" before any render.

## 5. Checklist (each lead)
- [ ] New makeFace seed, faceKey not in the last 3 films of LOOKS-LOG.md
- [ ] Same face + clothes in all 6 columns of the turnaround (beard, headwear, colours, details)
- [ ] Right size ratio in the frame (child ~0.7 of a father; skill ink-style "Characters")
- [ ] Hijab/headwear closed in every view, no bald patch in profile
- [ ] Animals of the film on the animal pages, coat chosen for this film
- [ ] Sheet saved in docs/turnarounds/ and the looks row written in films/LOOKS-LOG.md

## 6. Natural arms (owner, 2026-12-08: "hand movements are creepy")
- In the front view a forearm pointing at the lens (shoulder+elbow angle 60-110°, or a shoulder angle > 60°) is drawn
  as a short stump with a fist on it: never use it for a person facing the camera. Use: rest (arms down, small sway,
  e.g. `[6 + sn*4, 10]`), hands slightly forward (`[10, 34]`), hand on chest / dua (`[16, 116-124]`, palms up, the
  hand follows the forearm). Pointing (`[90-100, 0]`) only in side or 3/4 views.
- Every standing or sitting person gets a slow arm sway (different seed each), never frozen arms.
- Before any render, look at every front close-up of a person in the 1 s contact sheets for arms/hands.
