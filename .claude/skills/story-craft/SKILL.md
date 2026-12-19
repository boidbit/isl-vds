---
name: story-craft
description: Use for every new film BEFORE film.json, when the owner asks for a story suggestion ("suggest karo", "agli kahani do", "next Short kya banayein"), gives only a topic / rough idea / Hadith number, a GPT-written script, or says the story feels flat ("jaan nahi hai", "engaging banao"). Turns a source into an engaging Short story (hook with an open question, structure, the heart character, reveal, ending on the source's own words) and scores it before any code, plus the share test (0b: owner 2026-12-14, from real Instagram numbers; Claude fills it, the owner only confirms). Also has a list of good story Hadith.
---

# Story craft: tell it, don't report it

A Short lives or dies in its telling. A summary of a Hadith turned into scenes ("ek aadmi tha, usne yeh kiya,
phir yeh hua") is a report, not a story. Do this pass on every script (also the owner's own), then show the
owner the improved script + drift list before building. Reply in short Hinglish.

## 0. The owner asks "suggest karo" (no number, maybe no topic)
The owner does not give Hadith numbers. You choose:
1. **Already made? Check MAIN only, in ONE call (owner, 2026-12-19: "sari branch nahi, bas main dekhni hai": every
   commit goes into main; a 20-call all-branch scan took 10 minutes).** Run `npm run films:check -- <n1> <n2> …` with
   every Hadith/ayat number of all picks at once (and a keyword like `qarz`), ~2 s; exit 1 = made, drop the pick. It reads
   main's `films/` + main's `FILMS-INDEX.md`. Without a shell, search `FILMS-INDEX.md` on main for the bare number (`2984`, not
   `2984a`). `--all` (every branch + release, minutes) only when the owner asks. The same Hadith under another title counts as made. Also skip anything with the same lesson as the last
   2 films.
   **"Khaali haath phir bhi aage jaisi" (owner, 2026-12-19) = kam amal, zyada sawaab:** a small deed anyone can do today that
   earns a huge reward (ameer-se-aage-kaun: 33-33-33 catches up with the rich). Not "the poor are worth more" or a gratitude reframe.
2. Offer **3 picks** from the ideas list below (or a new one you found with `npm run hadith -- search "<english
   words>"`), each different in feeling (e.g. mystery / mercy / courage) and in place/look from the last films:
   `**Title**` (Roman Urdu) - hook line for the first 3 s - one-line story - reference - place + look - **the 4
   share-test answers, filled in by you, + score /8** (section 0b; the owner only confirms, never fills them).
   **Timing (owner, 2026-12-16, trending topics):** when a season is near (Ramadan countdown, Eid, Hajj, Rajab) say which pick
   fits it; one of the 3 may lean on it, never all, and a low season fit never kills a pick.
   Mark your favourite with "(meri pasand)": the best share score, a tie goes to the stronger first frame. Ask one
   question: "Kaunsi banayein? 1, 2 ya 3".
3. If the owner says "tum hi chuno" / "koi bhi", take your favourite and start `new-film` at once.
4. Owner gives only a topic ("cheel wali kahani", "qarz wali"): find the reference with
   `npm run hadith -- search "<english words>"` (Bukhari + Muslim), confirm the text is that story, go on.
After a film is made, delete its row from the ideas list (and add 1-2 new good ones you found on the way).

## 0b. Share test (owner, 2026-12-14): shares decide reach
Instagram weighs reach by skip rate first, then share rate (likes, saves, comments after). Our first 4 reels
(`films/REELS-LOG.md`): the two that went far had share rates of **4.3% and 6.7%**, the two that stayed small
**0.6-0.8%**; likes and skips did not separate them (ek-dubki was skipped less than register-aur-parchi and still
stayed small). People share a reel to send someone good news they can act on. Answer these 4 yourself for every pick
and every script (owner, 2026-12-14: "khud bharo, main bas confirmation dunga"), 0-2 each:
1. **Dard + kisko bhejenge:** a common pain of the viewer (gunahon se mayoosi, dua qubool nahi hoti, rizq ki tangi,
   koi apna bimaar) and the one person the viewer will send it to: "us dost ko jo …". 0 = "apno ko" / "sabko" / no pain.
2. **Chaabi:** one thing the viewer can do today in ~5 s (kalima, Astaghfirullah, one call to a sick relative, ₹10
   sadqa) that the story ties to the reward. Information (a number, a scene of the Akhirah) is not a key.
3. **Aam aadmi hero:** one ordinary lead the viewer can stand in for (a sinner, a naanbai, a mother, a farmer).
   0 = two mirrored leads, or a lead nobody wants to be (a jahannami, a villain).
4. **Raaz → twist at the end, umeed at the end:** the hook question is answered only in the last ~10-15 s, with a
   twist; frame 0 shows a person + his problem (never an object, glow, place or title card alone, section 2); the story ends on
   good news (bishaarat), not a warning.
**Hint, not a gate (owner, 2026-12-14: "kewal 2 viral story hain, uske base par viral ka paimana set nahi karna, alag
alag sochna"):** two hits are not a rule. A low score is stated honestly but never kills a pick by itself; the 4 sawaal
are only one lens. **Diversity rule for step 0:** the 3 picks differ in feeling (awe, mystery, warmth, suspense, hope,
not three "pain → key"), in structure (§3) and in format (a character story, a world/awe story, an object story); at
least ONE is an experiment that breaks the 2 hits' pattern, marked "experiment". Log every result in
`films/REELS-LOG.md`; only change the test after 5-6 reels, never from one or two. Show them to the owner as a block of its own, "Share test (4 sawaal)":
each question written in full, its answer and its score, for each pick (step 0) and with the script; never folded
into another list (owner, 2026-12-14: "4 sawal ka kya hua, vo kaha hai").
What the numbers showed (in-sample: confirm with every new reel in `films/REELS-LOG.md`, fix this test if one breaks it):
- register-aur-parchi 378K, share 6.7% (8/8): mayoosi → kalima → an ordinary sinner → "bhaari kya nikla?" answered last.
- istighfar-wala-naanbai 85K, share 4.3% (8/8): dua qubool nahi → Astaghfirullah → a baker → "asal mein kaun tha?" last.
- jannat-ka-aakhri-aadmi 5.2K, share 0.8% (2/8): opened on the red Jahannam glow (skip 48.5%, our worst), the lead comes
  out of Jahannam, the payoff is information (10×), "apno ko bhejiye".
- ek-dubki 3.4K, share 0.6% (2/8): two mirrored leads, the loop closes at the half, no key; a Jahannam dip "dukhi dost ko".
Checked and NOT the reason: the gold Arabic card cover (ek-dubki had one too; 82-87% of views come from the Reels tab,
which plays from frame 0, the cover is seen only on the profile/Explore; a card helps when the words are known by
heart, like the kalima), and the "dost ko bhejiye" caption (all 4 had it). Comments were ~0% on all 4.

## 0c. Script format: always this one (owner, 2026-12-15)
Used for the 3 picks, the first draft, every revision, the final text before the voice and the heard transcript after it.
Roman Hinglish (as captioned), one block per script:

```
**<Title>** (<Collection> <number>) · <U> Urdu words / <E> English words · ~<s> s ur / ~<s> s en
*Frame 0: <person, doing what, which problem>.*
*Share test <x>/8 · feeling: <awe|mystery|warmth|suspense|hope>*

1. N: ...
2. N: ... M: ...
...
- IG ending: *<one ask>*   (YT + FB endings: added when film.json is built)
- **Drift:** (a) ... (b) ... (c) ...     Source: <sunnah.com link>
```
- `N` = narrator, `M` = the one character with his own voice (`voice.oneCall`, max 2 speakers). The Prophet ﷺ, angels and
  Companions are quoted by `N`, never voiced. Animals never speak.
- Line numbers = the `lines` of film.json (same order), so the owner can say "line 4 badlo". If lines are added or cut,
  renumber and say so.
- Counts follow CLAUDE.md "Length is a hard limit": ~2.3 Urdu / ~2.4 English words per s + ~0.9 s per scene, ending
  included. Say when it is the tightest of the set.
- Drift lists every place where our telling is not the source: our opening, our moral line, dropped parts, softened words.
- After an owner edit: the WHOLE script again, changed lines marked **(naya)**.
- Several picks: same block each, then 2-3 lines of opinion and the question.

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

## 2. Hook: an open question in the first 3 seconds
The viewer must want an answer the video gives only near the end. Three kinds that work:
- **A strange sentence**: "Patti wala din mere Rab ka ajooba tha." (What day? What patti?)
- **An upside-down result**: "Lakdi mein hazaar dinar?" / "Ek billi… aur jahannam?"
- **A hidden thing**: a shadow passes, cut, the thing is gone.
Never open with the moral, the setting ("Bahut pehle ki baat hai…") or the reference.
**First frame** (the Reels tab plays from frame 0; rule in CLAUDE.md "First 3 seconds"): a PERSON doing something +
his problem in the first sentence. Never an object, place or effect alone, and a "mystery" must be a person's mystery,
not a thing's: no water drop, glass, bokeh, sky, map, fire / Jahannam glow / red sky, black or title card
(jannat-ka-aakhri-aadmi, red glow: 48.6% skipped; samundar-aur-sui, glass drop on black: ~55%; the other 16
reels: 21-37%). Write the frame-0 line in the pick block and the script: "frame 0: <who> <doing what> <problem>". Line 1 is that
person's problem, never a cosmic / general sentence ("Aasmaan aur zameen bane…" was cut by the owner at upload).
**Hook target: skip <= ~37%, then stop polishing** (owner, 2026-12-15): below that the skip rate did not separate hits
from flops (11 reels had less skip than the 402K reel and stayed at 1.5-11.6K); put the effort into the share design (0b).

## 3. Pick a structure (vary it from the last films)
- **Flash-forward**: show the most curious moment, then "Kahani shuru hoti hai…" (samundar-mein-1000-dinar).
- **Frame story**: someone tells it years later; we go back; we return to them at the end (laal patti).
- **Three tries**: three attempts/three people, each raising the stakes (gufa-ke-teen).
- **Mystery and replay**: the first shot is shown incomplete, at the reveal the same shot plays again in full
  (camera goes up: the kite). The replay is the strongest twist we have.
- **Countdown/clock**: a deadline the viewer can feel (the loan date, the thirst).
Write which one in the script header.
Also pick the **transition object**: one thing that travels through the story (potli, patti, log, lantern) and
carries the match cuts between scenes (rulebook in skill `lively-motion`, "Connected cuts"). Write it in the header too.

## 4. Narration that sounds told
- Short sentences, spoken words; one new surprising detail per scene; one colour or sound word
  (laal chamda, aari ki khar-khar) so the ear sees it.
- End each scene on an unfinished thought that the cut answers ("…aur patti gaayab thi.").
- Talk to the viewer at most once or twice ("Socho…", "Pata hai kya hua?"), never every scene.
- Banned: empty bridges ("Waqt guzarta gaya."), lecture lines in the middle, the moral before the end.
- Feelings through actions and faces, not adjectives ("uski aankhen bhar aayin" > "woh bahut dukhi thi").
- Keep every spoken sentence from the source as the source says it (dialogue only from the source; the
  narrator may quote a person who is not shown).
- Dialogue (owner, 2026-12-08): when the heart is a sentence a person says in the source, let that ONE person say it
  in his own voice (narrator + him in one voice call, `voice.oneCall`; rules in skill `new-film` step 3). Never a
  Prophet, angel or Companion; never invented lines.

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
- Data (0b): comments stay ~0% on every reel, so the question is identity, not reach; reach comes from the send
  reason in the platform ending, aimed at the person named in share-test question 1.

Then the platform ending (~2-2.5 s, ONE ask, `film.json` → `endings`, skill `new-film` 3b2): tie the call to action to the
story's problem (only warm general asks: "Is kahani ko bhej do, jise ye sunkar dil naram ho", "Ye khushkhabri apno tak pahunchao"; owner 2026-12-19: never a label of the receiver, not "jo dost ... sharminda / gunahgaar hai" and not even a problem like "jo bimaari ki wajah se ghar baitha hai"; the ending is text only, no voice), one per YouTube / Instagram / Facebook.
No "follow karein" in the voice (owner, 2026-12-15); the follow line goes in the caption.

## 5b. Gap check: no missing information (owner, 2026-12-04, from ladka-jaadugar-badshah)
A line-per-scene script loses facts. Before scoring, walk the lines one by one and answer for each:
1. **Cause → effect:** is this line the result of the previous one? If the viewer asks "how did we get here?", a bridge
   line is missing (boy kills the beast → *the news spread* → the king's minister comes).
2. **Every character is introduced once, with the reason he matters:** who he is, what he wants, what changes him.
   A person who "gives his life for his faith" must have been shown choosing that faith (the monk's imaan, the
   minister's new Lord) BEFORE the king asks about it.
3. **Every question a character asks has its trigger in the story** ("Do you have another Lord?" only after the
   king has heard the minister name one).
4. **Delete test:** remove the line in your head: does the next line stop making sense? Then it stays. If nothing
   breaks, it is filler.
A story with a gap fails the score (max 7) until the bridge line is written. Add at most 1-2 short bridge lines per
gap, from the source's meaning; do not invent dialogue that is not in the source (Islamic rules).

## 6. Score before building (0-2 each, total 10)
| | 0 | 1 | 2 |
|---|---|---|---|
| Hook | setting/moral first | interesting | open question in 3 s |
| Open loop | none | answered early | answered near the end |
| Heart | nobody to feel for | feelings told | we live it with one person |
| Twist / reveal | none | told | shown (replay, cut, close-up) |
| Ending | invented moral | source paraphrased | source's own words + end line |
Below 8: rewrite before film.json. Plus the share test (0b): below 6/8 or any 0 = rewrite. Tell the owner both
scores in one line ("Story 9/10 · Share 8/8").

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
and blind man) are told by narration and the men's reactions only. Private details are never shown. Violence (owner, 2026-12-07, replaces the
2026-12-04 "only as shadow"): when the source has it and the story needs it, show it (a beating, a slap, a whip,
a crowd dragging someone) so the viewer feels the injustice; no blood, wounds or gore close-ups, a killing blow
still as shadow/silhouette, never sexual, never added where the source has none, never a Prophet, angel or Companion.
**Keep the soul (owner, 2026-12-07):** never cut the heart lines or speed up the voice to make a film shorter: if the
story needs 80 s, make it 80 s (the longer format) and keep the voice at its mood's natural pace.
Say clearly which parts are tasawwur.

## Story ideas with a built-in twist (numbers checked with `npm run hadith`; the owner still confirms)
Before offering any idea, run `npm run films:check -- <numbers>` (main only, one call, see step 0.1). Remove a row once its film exists.
A number may carry a letter (`Muslim 2984a`): grep the bare number. Made already (skip): raaste-ka-musafir (Muslim
2567), registan-ka-oont (Muslim 2747). Old-style renders from November, only on old branches (releases exist):
baadal-aur-baagh-ka-raaz (Muslim 2984a), qarz-maaf-karne-wala-tajir (Bukhari 2078), do-khazane,
jo-aaj-bhi-dhans-raha-hai: remake only if the owner says it never went on Instagram.
| Idea | Reference | Hook / twist | Share test (0b, by Claude) | Care |
|---|---|---|---|---|
| Ped jo marne ke baad bhi phal deta hai | Bukhari 2320 + Muslim 1631 | An old gardener presses a sapling into dry earth; seasons pass; birds, a traveller, a goat eat from it; only his empty staff is left; the tree still gives. Card: "jo marne ke baad bhi chalta rahe". (Oct-style experiment: calm, no villain.) | 6/8: "mere paas dene ko kuch nahi" dost · bowl of water for a bird today · an old gardener · soft twist | The gardener is tasawwur (say so); no grave drawn, only the staff; Prophet's words as a card, never shown |
| Baagh wale (Ashab al-Jannah) | Quran 68:17-33 | Owners whisper at night "no poor man enters today", go at dawn, the garden is burnt: "we lost our way... no, we are deprived"; end on tauba "perhaps our Lord gives better". | 3/8: group, no single hero · ₹10 sadqa · ending tauba | No Prophet. Paraphrase cards only: an Arabic ayat on screen = gold text card + our own tarjuma, NO qari recording (rule 3a2, owner 2026-12-16) |
| Ameer se aage kaun? (owner kept it, 2026-12-16: "1 aur 2 bhi rakho") | Muslim 595 + Bukhari 843 | A poor porter sees a rich merchant free a slave and give charity; poor men tell the Prophet "they pray and fast like us, yet get higher ranks"; he teaches 33-33-33 after every prayer; twist: the rich heard it and did the same: "this is Allah's grace, He gives whom He wills". Unnamed Muhajirun shown as ordinary men, Prophet never shown. Muslim 595 itself notes 33/33/33 vs 33/33/34 (Bukhari variant): say both in the description. | 8/8: "mere paas dene ko kuch nahi" dost · 33-33-33 after today's prayer (best SAVE card) · a porter · "the rich copied them" | Bazaar/merchant scene is tasawwur (say so) |
| Jo Hajj Gaya Hi Nahi (owner saw it in the 3 picks, 2026-12-16) | Ali bin Muwaffaq waqia (Tazkirat al-Awliya, not a Hadith, sanad not proven; amounts/numbers differ by version) | A cobbler counts 30 years of savings, gives it all to a starving neighbour ("this is my Hajj"); a buzurg (back view only) dreams angels count 6 lakh pilgrims, one accepted: the man who never came. | 8/8: Hajj-longing dost · a plate of food for a hungry neighbour · a cobbler · who was accepted? | Not an invitation to skip a fard Hajj (say it in the description); the buzurg only from behind |
