---
name: story-craft
description: Use for every new film BEFORE film.json, when the owner asks for a story suggestion ("suggest karo", "agli kahani do", "next Short kya banayein"), gives only a topic / rough idea / Hadith number, a GPT-written script, or says the story feels flat ("jaan nahi hai", "engaging banao"). Turns a source into an engaging Short story (hook with an open question, structure, the heart character, reveal, ending on the source's own words) and scores it before any code. Also has a list of good story Hadith.
---

# Story craft: tell it, don't report it

A Short lives or dies in its telling. A summary of a Hadith turned into scenes ("ek aadmi tha, usne yeh kiya,
phir yeh hua") is a report, not a story. Do this pass on every script (also the owner's own), then show the
owner the improved script + drift list before building. Reply in short Hinglish.

## 0. The owner asks "suggest karo" (no number, maybe no topic)
The owner does not give Hadith numbers. You choose:
1. `ls films/` = stories already made; skip them and anything with the same lesson as the last 2 films.
2. Offer **3 picks** from the ideas list below (or a new one you found with `npm run hadith -- search "<english
   words>"`), each different in feeling (e.g. mystery / mercy / courage) and in place/look from the last films:
   `**Title**` (Roman Urdu) - hook line for the first 3 s - one-line story - reference - place + look.
   Mark your favourite with "(meri pasand)". Ask one question: "Kaunsi banayein? 1, 2 ya 3".
3. If the owner says "tum hi chuno" / "koi bhi", take your favourite and start `new-film` at once.
4. Owner gives only a topic ("cheel wali kahani", "qarz wali"): find the reference with
   `npm run hadith -- search "<english words>"` (Bukhari + Muslim), confirm the text is that story, go on.
After a film is made, delete its row from the ideas list (and add 1-2 new good ones you found on the way).

## 1. Read the whole source, not a summary
Get the full text first: `npm run hadith -- <bukhari|muslim|abudawud|tirmidhi|nasai|ibnmajah> <number> --film <id>`
(English + Arabic + grades, saved as `films/<id>/source.md`, with the sunnah.com link). sunnah.com itself blocks
automated clients; this open API has the same collections/translations. Rules:
- Only Bukhari/Muslim, or another book when the grade is Sahih/Hasan with no Da'if grade. "DISPUTED" or "NOT
  USABLE" = pick another Hadith (tell the owner why).
- If the owner gave only a topic, find the reference, fetch it and check that the text really is that story.
- The text is a translation: keep the meaning, write the Urdu/English narration in our own simple words, keep
  quoted sentences faithful. Put the sunnah.com link in both descriptions (`📖 Reference: <ref> <link>`).
- `source.verified` stays false: the owner's check is now one click (the link) to confirm the number and meaning.
The best material hides in details that summaries (and GPT) drop. Answer these five every time:
1. **Who tells it, and to whom?** (A frame: "she told Aisha (RA) this story years later" is a ready-made structure.)
2. **Which sentence is repeated or quoted?** (A line someone kept saying = the hook AND the ending.)
3. **What happens after the "end"?** (Islam accepted, a habit for life, a dua answered later.)
4. **Who suffers most / who is weakest?** (A freed slave, a thirsty animal, a debtor: tell it from their side.)
5. **What is the strangest detail?** (A kite takes leather for meat, money in a log, a dog drinking from a shoe.)
Every answer that the script ignores is a drift to point out and usually the fix.

## 1b. Our format: the Hadith story, told AND explained (owner's choice, 2026-11-29)
A Hadith is often one or two sentences: told word for word it feels thin. We keep the Hadith story itself (not a
made-up modern story) but tell it in three layers, and the viewer must always be able to tell them apart:
1. **Asal (exact):** the events and every quoted sentence of the Hadith, introduced with "Rasoolullah ﷺ ne
   bataya…". Nothing is ever added to what is attributed to him ﷺ (Bukhari 110: lying about him is among the gravest
   sins). Same for Companions and other people of the Hadith: their words only from the source.
2. **Samjhana (explanation):** the narrator explains in his own voice: the meaning of a key word ("hulla = a costly
   matching suit"), why it matters, what is allowed and what is not. Strongest: another authentic Hadith or an ayah
   that explains it, quoted exactly with its reference (fetch it with `npm run hadith`), e.g. Muslim 91 ("Allah is
   beautiful and loves beauty; pride is rejecting the truth and looking down on people") to explain a Hadith about
   pride. "Ulama kehte hain…" only with a real sharh source, never invented.
3. **Rang (tasawwur):** small human details that make it a scene: clothes, the street, a reflection in water, the
   weather, people passing, a facial expression, "as if" thoughts ("jaise woh soch raha ho…"). Never a new major
   event, sin, punishment, miracle or ruling; never a claim about the unseen; never contradicting the Hadith.
   Mark these in the drift list and say "kuch hisse tasawwur par mabni hain" in the description.
Format B (an original story inspired by a Hadith, with the exact Hadith at the end) only when the owner asks for it.

## 2. Hook: an open question in the first 3 seconds
The viewer must want an answer the video gives only near the end. Three kinds that work:
- **A strange sentence**: "Patti wala din mere Rab ka ajooba tha." (What day? What patti?)
- **An upside-down result**: "Lakdi mein hazaar dinar?" / "Ek billi… aur jahannam?"
- **A hidden thing**: a shadow passes, cut, the thing is gone.
Never open with the moral, the setting ("Bahut pehle ki baat hai…") or the reference.

## 3. Pick a structure (vary it from the last films)
- **Flash-forward**: show the most curious moment, then "Kahani shuru hoti hai…" (samundar-mein-1000-dinar).
- **Frame story**: someone tells it years later; we go back; we return to them at the end (laal patti).
- **Three tries**: three attempts/three people, each raising the stakes (gufa-ke-teen).
- **Mystery and replay**: the first shot is shown incomplete, at the reveal the same shot plays again in full
  (camera goes up: the kite). The replay is the strongest twist we have.
- **Countdown/clock**: a deadline the viewer can feel (the loan date, the thirst).
Write which one in the script header.

## 4. Narration that sounds told
- Short sentences, spoken words; one new surprising detail per scene; one colour or sound word
  (laal chamda, aari ki khar-khar) so the ear sees it.
- End each scene on an unfinished thought that the cut answers ("…aur patti gaayab thi.").
- Talk to the viewer at most once or twice ("Socho…", "Pata hai kya hua?"), never every scene.
- Banned: empty bridges ("Waqt guzarta gaya."), lecture lines in the middle, the moral before the end.
- Feelings through actions and faces, not adjectives ("uski aankhen bhar aayin" > "woh bahut dukhi thi").
- Keep every spoken sentence from the source as the source says it (dialogue only from the source; the
  narrator may quote a person who is not shown).

## 5. Ending: the source's own words
The strongest last line is usually inside the Hadith (a quoted sentence, the Prophet's ﷺ conclusion as narration,
the repeated line). Narrator (or the character) says it, then the 3-6 word end line on screen (+ small reference,
not spoken), then the signature question.

**Signature question = our channel's identity (every film, Urdu and English):**
- Always starts "Aur aap…" / "And you…", 6-8 words, spoken in max 2-3 s, soft and slow, the narrator's last line.
- Comes from the story's lesson, asked to the viewer personally, answerable in one comment line.
  E.g. "Aur aap… kya kabhi bina saboot kisi par shaq kiya?" / "And you… ever blamed someone without proof?"
- Never "like/subscribe", never shaming or a fatwa tone; heart-touching, not preachy.
- Same look every film: end-card chime, last shot held on the main face or the clue in warm light, the question
  in the normal captions. The same question is the 💬 line in the description.

## 6. Score before building (0-2 each, total 10)
| | 0 | 1 | 2 |
|---|---|---|---|
| Hook | setting/moral first | interesting | open question in 3 s |
| Open loop | none | answered early | answered near the end |
| Heart | nobody to feel for | feelings told | we live it with one person |
| Twist / reveal | none | told | shown (replay, cut, close-up) |
| Ending | invented moral | source paraphrased | source's own words + end line |
Below 8: rewrite before film.json. Tell the owner the score in one line.

## 7. Example: before / after (Sahih al-Bukhari 439)
- **Before (GPT):** "Ek qabeele ki ladki ki laal patti gum ho gayi. Logon ne ek aurat par ilzaam lagaya. Phir patti
  upar se giri. Woh beqasoor thi. Ilzaam se pehle saboot dekho." (Score 4: no frame, no heart, no ending.)
- **After:** Hook: a red patti on the sand, a shadow, cut, gone. Frame: in the Masjid of Madinah a woman keeps
  saying "Patti wala din mere Rab ka ajooba tha"; Aisha (RA) asks why (not shown). Heart: she was a freed
  slave who stayed with the tribe, so suspicion fell on her; a humiliating search (no details shown). Reveal: while
  she stands among them the kite drops the patti; replay of the first shot, camera rises to the kite. Her words:
  "Yahi hai jiska tumne mujh par ilzaam lagaya tha… main beqasoor thi." Ending: she came to Rasoolullah ﷺ and
  accepted Islam; her line "usi ne mujhe kufr ki basti se nijaat di"; end line "Ilzaam se pehle saboot dekho".
  (Score 10.)

## 8. Islamic limits stay first
Never show Allah, Prophets, angels or named Companions (not even voice). Angels in a story (e.g. the leper, bald
and blind man) are told by narration and the men's reactions only. Violence and private details are never shown.
Say clearly which parts are tasawwur.

## Story ideas with a built-in twist (numbers checked with `npm run hadith`; the owner still confirms; done films not listed)
| Idea | Reference | Hook / twist | Care |
|---|---|---|---|
| "Allah use maaf nahi karega" | Muslim 2621 | a pious man swears a sinner will never be forgiven… and his own deeds are wiped out | Allah's words only as narration ("Rasoolullah ﷺ ne bataya…"); no voice, light or figure for Allah |
| Sau qatl, phir tauba | Bukhari 3470, Muslim 2766 | the murderer who was forgiven, land measured | angels only by narration |
| Kodhi, ganja aur andha | Bukhari 3464, Muslim 2964 | the same test, three answers | the angel never shown, as "a stranger" only by narration |
| Teen ghalat haathon mein sadqa | Bukhari 1421, Muslim 1022 | charity to a thief, a sinner, a rich man… and all accepted | no sinful scenes |
| Juraij aur bolne wala bachcha | Bukhari 3436, Muslim 2550 | a baby in the cradle speaks the truth | Juraij is not a Prophet; the Hadith also names Isa (AS): narration only, never shown; keep the accusation discreet |
| Raakh bana do mujhe | Bukhari 3481 | a man who feared Allah so much he asked to be burnt | Allah not depicted; gathering told by narration |
| Qarz maaf karne wala tajir | Bukhari 2078 | "forgive him" - and he was forgiven | simple, warm |
| Ek khajoor, do betiyan | Muslim 2630 | a mother splits her last date | very short, emotional |
| Raaste ki kaantedar daali | Bukhari 652 | a small act that forgave a man | short |
| Ladka, jaadugar aur badshah | Muslim 3005 | the boy tells the king how to defeat him | violence not shown, for older audience |
