// Sabse Pehle Teen (sabse-pehle-teen): Sahih Muslim 1905, the first three judged on the Day of Resurrection (a
// martyr, a scholar and reciter, a generous rich man), each done "so that it would be said", each dragged to the Fire.
// Owner 2026-12-15: no hook, straight from the Hadith; a clean cut after s4 for Part 1 / Part 2. Hybrid 3D (Hashr3D)
// + 2D puppets, in a NEW look: a silver-white plain under a pearl sky, every nation kneeling in rings round an empty
// centre (no sun, no fire, no red). Each man's deed is shown warm, then replayed drained of colour from behind his
// head so we see whose eyes he was looking at. The drag is a fall onto the face and a slide into a rising dark.
//  s1 the lone soldier in the dust, then the plain; he is brought to the centre.  s2 his blessings (gold flashback),
//  the charge, his fall.  s3 "Jhooth!" (gold card, Muslim 1905) and the grey replay: his eyes on the hill crowd.
//  s4 the drag; "Doosra…": a man rises from the first ring, seen from behind (end of Part 1).
//  s5 Madinah at night: an empty courtyard, a lamp, a trembling cup (Tirmidhi 2382; Abu Hurairah is never shown).
//  s6 the scholar's halqa in a masjid; the closed Quran on its rehal (never in a Fire shot); card; grey replay.
//  s7 his drag from a new angle.  s8 the rich man at his gate, gold, a herald; card; grey replay; the drag from above.
//  s9 three things left on the empty centre; "niyyat"; the gold card of Bukhari 1; two hands giving in secret.
// Islamic rules: Allah is never shown in any form (no hand, no light from above, no figure); the narrator tells His
// words. No Prophet, no angel, no named Companion is shown. All three men are unnamed, faceless (silhouette), and
// say nothing. Nominal frames = the Urdu voice (SabsePehleTeenClock.ts) + Whisper word times (words-ur.json).

import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx, type SceneVisual } from "../film/types";
import { useAmiriQuran } from "../film/Tilawat";
import { blink, VH, VW } from "../kit";
import { BASE_POSE, Musafir, type Look, type MusafirPose } from "../Musafir";
import { makeFace } from "../faces";
import { Blob, CameraRig, moveShot, PostFX, project, shotCamera, World3D, type Shot, type V3 } from "../../three-d/library/World3D";
import { Atmosphere, Dust3D, mixLight, Shafts3D, type Light } from "../../three-d/library/Feel3D";
import {
  BATTLE_DUST,
  BATTLE_GOLD,
  BattleField,
  FIELD,
  HASHR,
  HASHR_LIGHT,
  HashrPlain,
  Haveli,
  HAVELI,
  HAVELI_LIGHT,
  MadinahYard,
  MASJID,
  MASJID_LIGHT,
  MasjidHall,
  Relics,
  YARD,
  YARD_NIGHT,
} from "../../three-d/library/Hashr3D";
import { HadithCard, type CardDef } from "./EkDubki";
import { L, R } from "./SabsePehleTeenClock";
import TIMING from "../../../public/voice/sabse-pehle-teen/timing.json";
import WORDS from "../../../films/sabse-pehle-teen/words-ur.json";

type Sid = keyof typeof R;
const SIDS = Object.keys(R) as Sid[];
const A = (id: Sid) => R[id][0];
const B = (id: Sid) => R[id][1];
const LN = (id: Sid, i: number) => L[`${id}#${i}`] ?? A(id);
const LEN = (id: Sid, i: number) => Math.round(((TIMING.lines as Record<string, { seconds: number }>)[`${id}#${i}`]?.seconds ?? 2) * 30);
const WD = WORDS as unknown as Record<string, [string, number][]>;
/** Frame of word k of line i of scene id (Urdu). */
const wd = (id: Sid, i: number, k: number) => {
  const ws = WD[`${id}#${i}`];
  if (!ws || !ws.length) return LN(id, i);
  return LN(id, i) + Math.round(ws[Math.min(k, ws.length - 1)][1] * 30);
};
const ck = (f: number, a: number, b: number) => Math.max(0, Math.min(1, (f - a) / Math.max(1, b - a)));
const io = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const sn = (f: number, p: number, ph = 0) => Math.sin(f / p + ph);
const inR = (f: number, a: number, b: number) => f >= a && f < b;
const sh = (pos: V3, at: V3, fov = 42): Shot => ({ pos, at, fov });
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerpV = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

// ------------------------------------------------------------------ the beats (Urdu word times)
const T = {
  badge: LN("s1-shaheed", 0) + 6,
  shaheed: wd("s1-shaheed", 0, 16), // "…ek SHAHEED hoga"
  plain: LN("s1-shaheed", 1), // "Us din har ummat ghutnon ke bal hogi"
  laaya: wd("s1-shaheed", 1, 8), // "Aur use laaya jaayega"
  nemat: LN("s2-nematein", 0),
  maan: wd("s2-nematein", 0, 8), // "aur woh sab maan lega"
  pooch: LN("s2-nematein", 1),
  kahega1: wd("s2-nematein", 1, 6), // "Woh kahega: Tere liye lada…"
  shaheed2: wd("s2-nematein", 1, 14), // "…shaheed ho gaya"
  jhooth1: wd("s3-jhooth-1", 0, 2), // "Jhooth!"
  bahadur: wd("s3-jhooth-1", 0, 9), // "kitna bahadur hai"
  kaha1: wd("s3-jhooth-1", 0, 12), // "Aur kaha gaya"
  hukm: LN("s4-ghaseet-1", 0),
  gira1: wd("s4-ghaseet-1", 0, 2), // "aur use…"
  ghaseet1: wd("s4-ghaseet-1", 0, 6), // "ghaseet kar aag mein"
  pehla: LN("s4-ghaseet-1", 1), // "Ye pehla tha."
  doosra: wd("s4-ghaseet-1", 1, 3), // "Doosra…"
  jisne: wd("s4-ghaseet-1", 1, 5), // "woh jisne Quran padha tha"
  yard: A("s5-abu-hurairah"),
  sob: wd("s5-abu-hurairah", 0, 9), // "teen baar phoot phoot kar roye"
  abDoosra: wd("s5-abu-hurairah", 0, 21), // "ab doosre ki baari"
  masjid: A("s6-aalim"),
  quran: wd("s6-aalim", 0, 6), // "aur Quran padha"
  kahega2: wd("s6-aalim", 0, 8), // "Woh kahega…"
  jhooth2: wd("s6-aalim", 0, 16), // "Jhooth!"
  aalim: wd("s6-aalim", 1, 7), // "…aalim hai"
  qari: wd("s6-aalim", 1, 14), // "qari hai"
  kaha2: wd("s6-aalim", 1, 16), // "Aur kaha gaya"
  drag2: A("s7-ghaseet-2"),
  aag2: wd("s7-ghaseet-2", 0, 4), // "aag ki taraf"
  sakhi: A("s8-sakhi"),
  kahega3: wd("s8-sakhi", 0, 9), // "Woh kahega"
  jhooth3: wd("s8-sakhi", 0, 20), // "Jhooth!"
  badaSakhi: wd("s8-sakhi", 1, 6), // "bada sakhi hai"
  kaha3: wd("s8-sakhi", 1, 10), // "Aur kaha gaya"
  woBhi: wd("s8-sakhi", 1, 12), // "Aur woh bhi… aag mein"
  niyyatS: A("s9-niyyat"),
  niyyat: wd("s9-niyyat", 0, 11), // "…niyyat"
  innamal: LN("s9-niyyat", 1),
  aap: LN("s9-niyyat", 2), // "Aur aap… aaj ki neki kiske liye thi?"
  end: B("s9-niyyat"),
};

// ------------------------------------------------------------------ the three men (faceless) and the people round them
const SHAHEED: Partial<Look> = {
  ...makeFace(7801, { age: 0.32 }),
  silhouette: true,
  beardStyle: "full",
  robe: "#3e4858",
  robeShade: "#2a323e",
  vest: "#6a4a2a",
  sash: "#7a1a14",
  headwear: "turban",
  turban: "#5a1a14",
  turbanShade: "#3a100c",
  build: 1.16,
  height: 1.05,
};
const AALIM: Partial<Look> = {
  ...makeFace(7802, { age: 0.5 }),
  silhouette: true,
  beardStyle: "long",
  robe: "#ece4d2",
  robeShade: "#c8bea8",
  shawl: "#3a5a4a",
  sash: "#3a5a4a",
  headwear: "turban",
  turban: "#ffffff",
  turbanShade: "#ddd6c8",
  build: 1.0,
  height: 1.02,
};
const SAKHI: Partial<Look> = {
  ...makeFace(7803, { age: 0.45 }),
  silhouette: true,
  beardStyle: "boxed",
  robe: "#5a1a4a",
  robeShade: "#3e1034",
  vest: "#d8a840",
  sash: "#1a3a6a",
  headwear: "turban",
  turban: "#e8d8b0",
  turbanShade: "#c8b88e",
  build: 1.22,
  height: 1.0,
};
const ROBES = ["#5a4a3a", "#3a4a5a", "#6a3a2a", "#4a5a3a", "#7a6a4a", "#e8e0d0", "#8a2a2a", "#2a3a6a", "#c8a060"];
const extra = (i: number, o: Partial<Look> = {}): Partial<Look> => ({
  ...makeFace(7810 + i, { age: 0.25 + ((i * 37) % 55) / 100 }),
  silhouette: true,
  robe: ROBES[i % ROBES.length],
  robeShade: "#2a2018",
  headwear: i % 4 === 3 ? "cap" : "turban",
  turban: ["#e8e0d0", "#c8a060", "#8a2a2a", "#2a3a6a", "#ffffff"][i % 5],
  turbanShade: "#6a5a4a",
  build: 0.9 + ((i * 13) % 30) / 100,
  height: 0.94 + ((i * 7) % 12) / 100,
  ...o,
});

// ------------------------------------------------------------------ 2D props in the hand
const Sword: React.FC = () => (
  <g>
    <rect x={-5} y={-34} width={10} height={40} rx={4} fill="#3a2414" stroke="#140e0a" strokeWidth={3} />
    <rect x={-22} y={4} width={44} height={9} rx={4} fill="#c8a040" stroke="#140e0a" strokeWidth={3} />
    <path d="M -7 13 L 7 13 L 6 190 L 0 206 L -6 190 Z" fill="#c8ccd2" stroke="#140e0a" strokeWidth={3} />
    <path d="M 0 16 L 0 196" stroke="#ffffff" strokeWidth={2} opacity={0.6} />
  </g>
);
const Pouch: React.FC = () => (
  <g>
    <ellipse cx={0} cy={18} rx={18} ry={16} fill="#6a2a1a" stroke="#140e0a" strokeWidth={3} />
    <path d="M -8 4 L 8 4 L 4 -6 L -4 -6 Z" fill="#6a2a1a" stroke="#140e0a" strokeWidth={3} />
  </g>
);

// ------------------------------------------------------------------ places, shots
type Place = "field" | "plain" | "yard" | "masjid" | "haveli";
type Seg = { a: number; b: number; place: Place; s0: Shot; s1: Shot; light?: Light; grey?: number; focus?: V3; range?: number; slow?: number; track?: (f: number) => Shot };
/** The charge: where he is (s2 warm, s3 grey slow replay). */
const chargeZ = (f: number) => (f >= T.bahadur - 6 && f < T.hukm ? lerp(4.0, -1.0, ck(f, T.bahadur - 6, B("s3-jhooth-1"))) : lerp(6, -5.6, ck(f, T.kahega1, T.shaheed2 - 12)));
const P0: V3 = [0, 0, 0];
const SEGS: Seg[] = [
  // s1: the lone soldier in the dust of battle, sword lowered; slow push from behind his shoulder
  { a: 0, b: T.plain, place: "field", light: BATTLE_DUST, s0: sh([1.6, 1.5, 5.2], [-0.6, 1.4, -6], 40), s1: sh([1.25, 1.7, 3.8], [-0.3, 1.35, -6], 38), focus: [0, 1.4, 0], range: 3 },
  // ... "Us din har ummat ghutnon ke bal hogi": crane up from him over every nation kneeling in rings
  { a: T.plain, b: T.laaya, place: "plain", s0: sh([0.5, 1.3, 9.0], [0, 1.4, 2], 42), s1: sh([0, 30, 44], [0, 0, 0], 44), focus: [0, 0, 4], range: 40 },
  // ... "Aur use laaya jaayega": low behind him as he walks between the kneeling rows to the empty centre
  { a: T.laaya, b: B("s1-shaheed"), place: "plain", s0: sh([1.4, 1.2, 15], [0, 1.2, 2], 40), s1: sh([1.0, 1.4, 11], [0, 1.0, -1], 40), focus: [0, 1, 5], range: 6 },
  // s2: flashback, warm gold: the young soldier, strong, sword raised with his men (his blessings)
  { a: T.nemat, b: T.maan, place: "field", light: BATTLE_GOLD, s0: sh([3.4, 0.7, 4.0], [0, 1.6, 0], 40), s1: sh([2.2, 0.5, 3.0], [0, 1.9, 0], 44), focus: [0, 1.5, 0], range: 3 },
  // ... "aur woh sab maan lega": back on the plain, his head bows (side, low)
  { a: T.maan, b: T.pooch, place: "plain", s0: sh([4.0, 1.2, 4.2], [0, 1.2, 0], 38), s1: sh([3.6, 1.1, 3.7], [0, 1.2, 0], 36), focus: [0, 1.4, 0], range: 2.5 },
  // ... "Poochha jaayega": wide from high behind him, alone in the centre
  { a: T.pooch, b: T.kahega1, place: "plain", s0: sh([0, 9, 18], [0, 0.8, 0], 40), s1: sh([0, 7, 14], [0, 0.8, 0], 40), focus: [0, 1, 0], range: 10 },
  // ... "Tere liye lada…": the charge, warm, tracking beside him
  { a: T.kahega1, b: T.shaheed2 - 12, place: "field", light: mixLight(BATTLE_GOLD, BATTLE_DUST, 0.6), s0: sh([3.6, 1.2, 7], [0, 1.4, 2], 44), s1: sh([3.6, 1.2, -1.5], [0, 1.4, -6], 44), focus: [0, 1.4, 0], range: 4, track: (f) => sh([3.6, 1.3, chargeZ(f) + 0.9], [0, 1.25, chargeZ(f) - 0.5], 44) },
  // ... "shaheed ho gaya": low, slow motion, he falls
  { a: T.shaheed2 - 12, b: B("s2-nematein"), place: "field", light: BATTLE_DUST, s0: sh([3.6, 0.7, -2.2], [0, 0.8, -5.6], 42), s1: sh([3.3, 0.6, -2.8], [0, 0.5, -5.8], 40), focus: [0, 0.8, -5.6], range: 2, slow: 0.35 },
  // s3: "Allah farmayega": the plain, slow push towards him from behind (the gold card covers "Jhooth!")
  { a: A("s3-jhooth-1"), b: T.bahadur - 6, place: "plain", grey: 0.4, s0: sh([0, 2.0, 9], [0, 1.4, 0], 40), s1: sh([0, 1.7, 5], [0, 1.4, 0], 40), focus: [0, 1.4, 0], range: 4 },
  // ... "kitna bahadur hai… aur kaha gaya": the charge again, drained, from just behind his head: his eyes on the hill
  { a: T.bahadur - 6, b: B("s3-jhooth-1"), place: "field", light: BATTLE_DUST, grey: 1, s0: sh([0.65, 2.1, 5.6], [-14, 3.6, -24], 46), s1: sh([0.65, 2.1, 0.6], [-16, 3.6, -26], 42), focus: [-16, 3.4, -26], range: 6, slow: 0.4, track: (f) => sh([1.5, 2.0, chargeZ(f) + 3.8], [-13, 2.3, -25], 44) },
  // s4: "Hukm hoga…": low wide on the plain; he falls onto his face and slides into the rising dark
  { a: T.hukm, b: T.pehla, place: "plain", grey: 0.3, s0: sh([5.5, 1.1, 5.5], [0, 0.6, 0], 40), s1: sh([4.2, 1.0, 3.6], [1.2, 0.5, -8], 44), focus: [0, 0.6, -2], range: 8 },
  // ... "Ye pehla tha. Doosra…": the empty centre, then a man rises from the first ring, seen from behind
  { a: T.pehla, b: T.doosra, place: "plain", s0: sh([0, 3.2, 16], [0, 0.6, 0], 40), s1: sh([0, 2.8, 15], [0, 0.6, 0], 40), focus: [0, 0.6, 0], range: 12 },
  { a: T.doosra, b: B("s4-ghaseet-1"), place: "plain", s0: sh([2.4, 1.0, 13.2], [1.2, 1.4, 6.0], 40), s1: sh([2.1, 1.6, 12.4], [0.8, 1.5, 4.0], 38), focus: add(HASHR.RISE, [0, 1.4, 0]), range: 2.4 },
  // s5: Madinah at night: the empty courtyard, the lamp, the cup (push in to the cup on the sobs)
  { a: T.yard, b: T.sob, place: "yard", light: YARD_NIGHT, s0: sh([1.4, 1.6, 3.4], [-0.4, 0.6, -2.4], 42), s1: sh([1.0, 1.1, 1.4], [-0.2, 0.4, -1.8], 40), focus: [-0.2, 0.4, -1.6], range: 2 },
  { a: T.sob, b: T.abDoosra, place: "yard", light: YARD_NIGHT, s0: sh([1.1, 0.6, -0.1], add(YARD.CUP, [-0.3, 0.12, -0.3]), 36), s1: sh([0.85, 0.48, -0.4], add(YARD.CUP, [-0.2, 0.1, -0.2]), 32), focus: YARD.CUP, range: 0.4 },
  // ... "ab doosre ki baari": the plain, behind the second man walking to the centre
  { a: T.abDoosra, b: B("s5-abu-hurairah"), place: "plain", s0: sh([1.6, 1.4, 13], [0, 1.2, 2], 40), s1: sh([1.2, 1.5, 9], [0, 1.2, -1], 40), focus: [0, 1.2, 4], range: 5 },
  // s6: the halqa in the masjid: behind the students towards him; then the closed Quran on its rehal
  { a: T.masjid, b: T.quran, place: "masjid", light: MASJID_LIGHT, s0: sh([0, 2.5, -3.4], [0, 0.6, -9.0], 46), s1: sh([0, 2.2, -4.4], [0, 0.6, -9.0], 46), focus: add(MASJID.TEACHER, [0, 1, 0]), range: 3 },
  { a: T.quran, b: T.kahega2, place: "masjid", light: MASJID_LIGHT, s0: sh([0.7, 0.75, -7.1], add(MASJID.REHAL, [0, 0.36, 0]), 34), s1: sh([0.5, 0.7, -7.4], add(MASJID.REHAL, [0, 0.36, 0]), 30), focus: add(MASJID.REHAL, [0, 0.36, 0]), range: 0.6 },
  // ... "Woh kahega: Tere liye seekha…": the plain, the second man in the centre (side)
  { a: T.kahega2, b: T.aalim - 30, place: "plain", grey: 0.4, s0: sh([-3.2, 1.3, 3.0], [0, 1.4, 0], 38), s1: sh([-2.8, 1.25, 2.6], [0, 1.4, 0], 34), focus: [0, 1.4, 0], range: 2.5 },
  // ... "…aalim hai… qari hai… aur kaha gaya": the halqa again, drained, from behind his head: his eyes on the door
  { a: T.aalim - 30, b: B("s6-aalim"), place: "masjid", light: MASJID_LIGHT, grey: 1, s0: sh([-0.5, 1.25, -11.4], [3.2, 1.3, 1.2], 44), s1: sh([-0.45, 1.22, -11.2], [3.4, 1.35, 1.6], 42), focus: add(MASJID.DOOR, [0, 1.4, 0]), range: 3 },
  // s7: his drag, a new angle: low from the side, the dark rising on the left
  { a: T.drag2, b: B("s7-ghaseet-2"), place: "plain", grey: 0.4, s0: sh([7.5, 0.55, 0.5], [0, 0.4, -0.4], 40), s1: sh([7.0, 0.5, -1.2], [-3, 0.4, -3], 44), focus: [0, 0.4, -1], range: 8 },
  // s8: the rich man at his gate: gold, a herald, a line of the poor
  { a: T.sakhi, b: T.kahega3, place: "haveli", light: HAVELI_LIGHT, s0: sh([-2.6, 1.7, 8.8], add(HAVELI.TOP, [0.7, 1.2, 0]), 40), s1: sh([-2.2, 1.6, 7.6], add(HAVELI.TOP, [0.6, 1.3, 0]), 40), focus: add(HAVELI.TOP, [0, 1.2, 0]), range: 3 },
  // ... "Woh kahega…": the plain, the third man in the centre (behind, low)
  { a: T.kahega3, b: T.jhooth3, place: "plain", grey: 0.3, s0: sh([-1.4, 1.0, 5.2], [0, 1.5, 0], 38), s1: sh([-1.1, 0.9, 4.0], [0, 1.6, 0], 36), focus: [0, 1.5, 0], range: 3 },
  // ... "bada sakhi hai… aur kaha gaya": the gate again, drained, from behind his head: his eyes on the street crowd
  { a: T.badaSakhi - 18, b: T.woBhi, place: "haveli", light: HAVELI_LIGHT, grey: 1, s0: sh([-0.45, 2.85, -8.4], [0.4, 1.3, 4.5], 44), s1: sh([-0.45, 2.8, -8.2], [0.1, 1.3, 5], 42), focus: [0, 1.4, 4.5], range: 3 },
  // ... "Aur woh bhi… aag mein": from straight above, the dark closing from the right
  { a: T.woBhi, b: B("s8-sakhi"), place: "plain", grey: 0.4, s0: sh([0.01, 12, 1.5], [0, 0, 0], 40), s1: sh([0.01, 16, 2.0], [0, 0, 0], 40), focus: [0, 0, 0], range: 20 },
  // s9: the empty centre: three things left on the ground; crane down to them
  { a: T.niyyatS, b: T.innamal, place: "plain", s0: sh([0, 9, 9], [0, 0.2, 0], 40), s1: sh([0, 0.9, 1.9], [0, 0.1, 0], 36), focus: [0, 0.1, 0], range: 2 },
  // ... the gold card (Bukhari 1) over the relics, then the last shot: night, two hands (2D) over the blurred courtyard
  { a: T.innamal, b: T.aap, place: "plain", s0: sh([0, 0.9, 1.9], [0, 0.1, 0], 36), s1: sh([0, 0.85, 1.7], [0, 0.1, 0], 34), focus: [0, 0.1, 0], range: 2 },
  { a: T.aap, b: T.end + 400, place: "yard", light: YARD_NIGHT, s0: sh([-0.6, 1.0, 0.9], [2.6, 1.6, -3.2], 40), s1: sh([-0.5, 1.0, 0.7], [2.6, 1.6, -3.2], 38), focus: [5, 1, 5], range: 0.1 },
];
/** The segment playing at f; a gap between two segments keeps the earlier one. */
const segAt = (f: number) => SEGS.reduce((cur, s) => (s.a <= f && s.a >= cur.a ? s : cur), SEGS[0]);
const placeAt = (f: number): Place => segAt(f).place;
const greyAt = (f: number) => segAt(f).grey ?? 0;
const shotAt = (f: number): Shot => {
  const s = segAt(f);
  const m = s.track ? s.track(f) : moveShot(f, s.a, s.b, s.s0, s.s1);
  const hh = s.place === "yard" && s.a === T.sob ? 0.004 : 0.016;
  return { ...m, pos: [m.pos[0] + sn(f, 29) * hh, m.pos[1] + sn(f, 37) * hh * 0.8, m.pos[2] + sn(f, 43) * hh * 0.8] };
};
const CUTS = SEGS.map((s) => s.a).filter((a) => a > 0);
const handsOn = (f: number) => f >= T.aap;

// ------------------------------------------------------------------ the men on the plain: where, how
const CENTRE: V3 = [0, 0, 0];
/** s1: walks in from the first ring to the centre. */
const walk1 = (f: number) => io(ck(f, T.laaya + 4, B("s1-shaheed") - 10));
const fall = (f: number, f0: number) => io(ck(f, f0, f0 + 26)); // onto his face
/** The drag: away along `dir`, slow then fast; returns the offset. */
const drag = (f: number, f0: number, f1: number, dir: V3, dist = 14): V3 => {
  const k = Math.pow(ck(f, f0, f1), 1.8);
  const l = Math.hypot(dir[0], dir[2]) || 1;
  return [(dir[0] / l) * dist * k, 0, (dir[2] / l) * dist * k];
};
const DIR1: V3 = HASHR.DARK_DIR;
const DIR2: V3 = [-1, 0, -0.35];
const DIR3: V3 = [1, 0, 0.3];
/** How far the dark has risen (0..1) at frame f. */
const darkAt = (f: number) => {
  if (inR(f, T.hukm, T.pehla)) return io(ck(f, T.hukm + 4, T.ghaseet1 + 30)) * (1 - ck(f, T.pehla - 20, T.pehla));
  if (inR(f, T.drag2, B("s7-ghaseet-2"))) return io(ck(f, T.drag2, T.aag2 + 20)) * (1 - ck(f, B("s7-ghaseet-2") - 14, B("s7-ghaseet-2")));
  if (inR(f, T.woBhi, B("s8-sakhi"))) return io(ck(f, T.woBhi, T.woBhi + 50));
  return 0;
};
const darkDirAt = (f: number): V3 => (f >= T.woBhi ? DIR3 : f >= T.drag2 ? DIR2 : DIR1);
/** The second man rises from the first ring (s4) and walks to the centre (s5 end). */
const rise2 = (f: number) => io(ck(f, T.doosra + 4, T.doosra + 40));
const walk2 = (f: number) => io(ck(f, T.abDoosra + 4, B("s5-abu-hurairah") - 6));

// ------------------------------------------------------------------ poses
const pose = (f: number, p: Partial<MusafirPose>, seed = 0): MusafirPose => ({ ...BASE_POSE, time: f / 30, eyeOpen: blink(f, seed), ...p });
const standStill = (f: number, bow = 0): Partial<MusafirPose> => ({ lean: 4 + 14 * bow, headTilt: 6 + 26 * bow, armF: [6, 10 + 2 * sn(f, 40)], armB: [-6, 8], look: 0 });
const walkPose = (f: number, speed = 9, amp = 1): Partial<MusafirPose> => ({ walk: amp, step: f / speed, lean: 4, armF: [14 * Math.sin(f / speed) * amp, 12], armB: [-14 * Math.sin(f / speed) * amp, 12], look: 0 });
const runPose = (f: number, speed = 5): Partial<MusafirPose> => ({ walk: 1, step: f / speed, lean: 16, headTilt: -4, armF: [120, 30], armB: [-30, 40], look: 0 });
const fallPose = (k: number): Partial<MusafirPose> => ({ kneel: k, lean: 10 + 70 * k, headTilt: 10 + 30 * k, armF: [30 + 60 * k, 20], armB: [20 + 40 * k, 20], look: 0 });
const kneelPose = (f: number, k = 1): Partial<MusafirPose> => ({ kneel: k, lean: 18 * k, headTilt: 22 * k + 2 * sn(f, 30), armF: [10, 40], armB: [10, 40], look: 0 });

// ------------------------------------------------------------------ actors
type Actor = { key: string; at: V3; h: number; face: V3; hero?: boolean; o?: number; dark?: number; rot?: number; draw: (s: number, flip: boolean, back: boolean) => React.ReactNode };
const puppet = (f: number, look: Partial<Look>, p: Partial<MusafirPose>, seed: number, light: "l" | "r" = "r", holdF?: React.ReactNode) => (s: number, flip: boolean, back: boolean) => (
  <Musafir x={0} y={0} scale={s / 370} flip={flip} look={look} pose={pose(f, p, seed)} light={light} noShadow back={back} holdF={holdF} />
);

/** The man in the centre of the plain for frame f (who, where, pose, fallen/dragged). */
const plainMan = (f: number): Actor | null => {
  // s1: walks in to the centre (and during the crane, stands where he was brought from)
  if (inR(f, T.plain, B("s1-shaheed"))) {
    const at: V3 = f < T.laaya ? [0, 0, 6] : lerpV([0, 0, 8.6], CENTRE, walk1(f));
    const p = f < T.laaya ? standStill(f) : walk1(f) < 0.98 ? walkPose(f) : standStill(f);
    return { key: "m1", at, h: 1.85, face: [0, 0, -1], hero: f >= T.laaya, dark: 0.15, draw: puppet(f, SHAHEED, p, 11) };
  }
  if (inR(f, T.maan, T.kahega1)) return { key: "m1", at: CENTRE, h: 1.85, face: [0, 0, -1], hero: true, dark: 0.15, draw: puppet(f, SHAHEED, standStill(f, f < T.pooch ? io(ck(f, T.maan + 6, T.maan + 30)) : 0.3), 11) };
  if (inR(f, A("s3-jhooth-1"), T.bahadur - 6)) return { key: "m1", at: CENTRE, h: 1.85, face: [0, 0, -1], hero: true, dark: 0.2, draw: puppet(f, SHAHEED, standStill(f, 0.15), 11) };
  if (inR(f, T.hukm, T.pehla)) {
    const k = fall(f, T.gira1);
    const off = drag(f, T.ghaseet1 - 6, T.pehla - 26, DIR1, 16);
    return { key: "m1", at: add(CENTRE, off), h: 1.85, face: [0, 0, -1], hero: true, dark: 0.25 + 0.6 * ck(f, T.ghaseet1, T.pehla - 30), rot: k > 0.85 ? -70 * ck(k, 0.85, 1) : 0, o: 1 - ck(f, T.pehla - 40, T.pehla - 22), draw: puppet(f, SHAHEED, fallPose(k), 11) };
  }
  // s4 end: the second man rises from the first ring (seen from behind), then walks to the centre (s5 end)
  if (inR(f, T.doosra, B("s4-ghaseet-1"))) {
    const k = rise2(f);
    return { key: "m2", at: HASHR.RISE, h: 1.8, face: [-0.15, 0, -1], hero: true, dark: 0.2, draw: puppet(f, AALIM, k < 1 ? kneelPose(f, 1 - k) : standStill(f, 0.1), 21) };
  }
  if (inR(f, T.abDoosra, B("s5-abu-hurairah"))) {
    const k = walk2(f);
    return { key: "m2", at: lerpV(HASHR.RISE, CENTRE, k), h: 1.8, face: [-0.17, 0, -1], hero: true, dark: 0.15, draw: puppet(f, AALIM, k < 0.98 ? walkPose(f, 10) : standStill(f), 21) };
  }
  if (inR(f, T.kahega2, T.aalim - 30)) return { key: "m2", at: CENTRE, h: 1.8, face: [0, 0, -1], hero: true, dark: 0.15, draw: puppet(f, AALIM, standStill(f, 0.12), 21, "l") };
  if (inR(f, T.drag2, B("s7-ghaseet-2"))) {
    const k = fall(f, T.drag2 + 6);
    const off = drag(f, T.drag2 + 30, B("s7-ghaseet-2") - 18, DIR2, 14);
    return { key: "m2", at: add(CENTRE, off), h: 1.8, face: [0, 0, -1], hero: true, dark: 0.25 + 0.6 * ck(f, T.aag2, B("s7-ghaseet-2")), rot: k > 0.85 ? 70 * ck(k, 0.85, 1) : 0, o: 1 - ck(f, B("s7-ghaseet-2") - 30, B("s7-ghaseet-2") - 12), draw: puppet(f, AALIM, fallPose(k), 21) };
  }
  if (inR(f, T.kahega3, T.jhooth3)) return { key: "m3", at: CENTRE, h: 1.8, face: [0, 0, -1], hero: true, dark: 0.15, draw: puppet(f, SAKHI, standStill(f, 0.1), 31) };
  return null;
};

/** The two-man top-down drag (s8 end) is drawn as a lying 2D figure (seen from above it is only the robe and turban). */
const TopDownMan: React.FC<{ f: number }> = ({ f }) => {
  if (!inR(f, T.woBhi, B("s8-sakhi"))) return null;
  const off = drag(f, T.woBhi + 16, B("s8-sakhi") - 4, DIR3, 9);
  const cam = shotCamera(shotAt(f), VW, VH);
  const p = project(cam, add(CENTRE, off), VW, VH);
  const s = p.pxPerM;
  const fallK = io(ck(f, T.woBhi, T.woBhi + 16));
  const o = 1 - ck(f, B("s8-sakhi") - 28, B("s8-sakhi") - 6);
  // lying on his face, head towards the dark (+x): robe, vest, turban from above
  const len = 1.8 * s * (0.4 + 0.6 * fallK);
  return (
    <g transform={`translate(${p.x} ${p.y}) rotate(${-14})`} opacity={o} style={{ filter: `grayscale(0.6) brightness(${0.7 - 0.3 * ck(f, T.woBhi + 40, B("s8-sakhi"))})` }}>
      <ellipse cx={0} cy={0} rx={len * 0.55} ry={s * 0.3} fill="#000" opacity={0.35} />
      <path d={`M ${-len / 2} ${-s * 0.2} Q 0 ${-s * 0.28} ${len * 0.32} ${-s * 0.22} L ${len * 0.32} ${s * 0.22} Q 0 ${s * 0.28} ${-len / 2} ${s * 0.2} Z`} fill={SAKHI.robe} stroke="#140e14" strokeWidth={4} />
      <rect x={-len * 0.1} y={-s * 0.2} width={len * 0.3} height={s * 0.4} fill={SAKHI.vest} opacity={0.9} />
      <circle cx={len * 0.42} cy={0} r={s * 0.14} fill={SAKHI.turban} stroke="#140e14" strokeWidth={4} />
      <path d={`M ${len * 0.3} ${-s * 0.24} L ${len * 0.62} ${-s * 0.34} M ${len * 0.3} ${s * 0.24} L ${len * 0.62} ${s * 0.34}`} stroke={SAKHI.robe} strokeWidth={s * 0.09} strokeLinecap="round" />
    </g>
  );
};

/** Battlefield people. */
const fieldActors = (f: number): Actor[] => {
  const seg = segAt(f);
  // s1: alone in the dust, sword lowered
  if (seg.a === 0) return [{ key: "w", at: FIELD.HERO, h: 1.85, face: [0, 0, -1], hero: true, dark: 0.35, draw: puppet(f, SHAHEED, { lean: 6, headTilt: 10, armF: [-10, 6], armB: [-6, 10], look: 0 }, 11, "l", <Sword />) }];
  // s2: the gold flashback: sword raised, his men beside him
  if (seg.a === T.nemat) {
    const up = io(ck(f, T.nemat + 10, T.nemat + 40));
    return [
      { key: "w", at: FIELD.HERO, h: 1.85, face: [0.2, 0, -1], hero: true, dark: 0.1, draw: puppet(f, SHAHEED, { lean: -4, headTilt: -14 * up, armF: [40 + 120 * up, 20], armB: [-10, 30], look: 0 }, 11, "l", <Sword />) },
      { key: "c1", at: [-1.6, 0, -1.2], h: 1.8, face: [0.1, 0, -1], dark: 0.2, draw: puppet(f, extra(0), { lean: -2, headTilt: -8 * up, armF: [30 + 90 * up, 30], armB: [-10, 20], look: 0 }, 41, "l", <Sword />) },
      { key: "c2", at: [1.9, 0, -1.6], h: 1.78, face: [-0.1, 0, -1], dark: 0.2, draw: puppet(f, extra(1), { lean: -2, headTilt: -6 * up, armF: [20 + 80 * up, 30], armB: [-10, 20], look: 0 }, 42, "r", <Sword />) },
    ];
  }
  // the charge (s2) and its grey slow replay (s3)
  const replay = seg.grey === 1;
  const rate = replay ? 0.4 : 1;
  const z = chargeZ(f);
  const fallen = !replay && f >= T.shaheed2 ? io(ck(f, T.shaheed2, T.shaheed2 + 34)) : 0;
  const p = fallen > 0 ? fallPose(fallen) : runPose(f * rate);
  return [{ key: "w", at: [0, 0, z], h: 1.85, face: [0, 0, -1], hero: true, dark: replay ? 0.05 : 0.25, rot: fallen > 0.9 ? -40 * ck(fallen, 0.9, 1) : 0, draw: puppet(f, SHAHEED, p, 11, "l", fallen < 0.5 ? <Sword /> : undefined) }];
};

/** The halqa in the masjid: the scholar, his students in a ring, admirers at the door. */
const masjidActors = (f: number): Actor[] => {
  if (segAt(f).a === T.quran) return []; // the closed Quran alone on its rehal
  const replay = greyAt(f) === 1;
  const nod = (f0: number) => 10 * Math.max(0, Math.sin(Math.PI * ck(f, f0, f0 + 30)));
  const out: Actor[] = [
    { key: "aalim", at: MASJID.TEACHER, h: 1.15, face: [0, 0, 1], hero: !replay, dark: 0.3, draw: puppet(f, AALIM, { kneel: 1, lean: 4, headTilt: replay ? -6 : 4 + 4 * sn(f, 20), armF: [replay ? 30 : 50 + 12 * Math.max(0, sn(f, 9)), 60], armB: [10, 40], look: 0 }, 21) },
  ];
  // the students sit in an arc before him (gone in the replay: there it is only him and the praise at the door)
  for (let i = 0; i < (replay ? 0 : 2); i++) {
    const a = [-0.55, 0.55][i]; // to his sides, so the camera sees him between them
    const at: V3 = [Math.sin(a) * 1.5, 0, MASJID.TEACHER[2] + Math.cos(a) * 1.5];
    out.push({ key: `s${i}`, at, h: 1.15, face: [-Math.sin(a), 0, -Math.cos(a)], dark: 0.35, draw: puppet(f, extra(2 + i), kneelPose(f, 1), 50 + i, at[0] < 0 ? "l" : "r") });
  }
  for (let i = 0; i < 3; i++) {
    const at: V3 = add(MASJID.DOOR, [i * 0.8 - 0.8, 0, i * 0.3]);
    out.push({ key: `d${i}`, at, h: 1.75, face: [-0.4, 0, -1], dark: 0.3, draw: puppet(f, extra(10 + i), { lean: 6, headTilt: 8 + nod(T.qari + i * 4) + nod(T.kaha2 + i * 5), armF: [i === 1 && f > T.kaha2 ? 70 : 8, 40], armB: [-6, 10], look: 0 }, 60 + i, "r") });
  }
  return out;
};

/** The rich man at his gate: he gives, a herald calls, the poor come, the street watches. */
const haveliActors = (f: number): Actor[] => {
  const replay = greyAt(f) === 1;
  const give = 0.5 + 0.5 * Math.sin(f / 11);
  const out: Actor[] = [
    { key: "sakhi", at: HAVELI.TOP, h: 1.8, face: [0, 0, 1], hero: !replay, dark: 0.15, draw: puppet(f, SAKHI, { lean: replay ? -4 : 10, headTilt: replay ? -4 : 12, armF: [replay ? 20 : 50 + 30 * give, 20], armB: [-10, 30], look: 0 }, 31, "l", <Pouch />) },
    { key: "herald", at: [-2.8, 0, -3.0], h: 1.8, face: [0.6, 0, 1], dark: 0.2, draw: puppet(f, extra(20, { robe: "#e8b030", turban: "#c8322a" }), { lean: -6, headTilt: -10, armF: [150 + 10 * sn(f, 6), 20], armB: [-10, 20], look: 0 }, 70, "l") },
  ];
  // the line of the poor at the foot of the steps, the first one's hands up
  for (let i = 0; i < (replay ? 0 : 3); i++) {
    const at: V3 = [0.7 + 0.45 * i, 0, -3.5 + 1.0 * i];
    out.push({ key: `p${i}`, at, h: 1.7, face: [-0.1, 0, -1], dark: 0.3, draw: puppet(f, extra(21 + i, { robe: ["#7a6a5a", "#5a5048", "#8a7a62", "#6a5a4a"][i], vest: undefined }), { lean: 14, headTilt: 10, armF: [i === 0 ? 80 : 10, i === 0 ? 30 : 40], armB: [i === 0 ? 70 : -6, 30], look: 0 }, 80 + i, "r") });
  }
  // the street watching, both sides
  for (let i = 0; i < 6; i++) {
    const side = i % 2 ? 1 : -1;
    if (!replay && side < 0) continue; // the opening camera stands on the left: no heads in front of it
    const at: V3 = [side * (1.8 + (i >> 1) * 1.1), 0, 3.0 + (i >> 1) * 1.2];
    const cheer = replay && f > T.kaha3 ? Math.max(0, Math.sin((f - T.kaha3) / 5 + i)) : 0;
    out.push({ key: `w${i}`, at, h: 1.75, face: [-side * 0.6, 0, -1], dark: 0.25, draw: puppet(f, extra(30 + i), { lean: 2, headTilt: -6, armF: [cheer > 0 ? 140 * cheer + 20 : 10, 30], armB: [-6, 10], look: 0 }, 90 + i, side < 0 ? "l" : "r") });
  }
  return out;
};

const actorsAt = (f: number): Actor[] => {
  const place = placeAt(f);
  if (place === "field") return fieldActors(f);
  if (place === "masjid") return masjidActors(f);
  if (place === "haveli") return haveliActors(f);
  if (place === "plain") {
    const m = plainMan(f);
    return m ? [m] : [];
  }
  return [];
};

// ------------------------------------------------------------------ 3D world
const World: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const seg = segAt(f);
  const shot = shotAt(f);
  const place = seg.place;
  const grey = seg.grey ?? 0;
  const focus = seg.focus ?? shot.at;
  const fx = <PostFX focus={focus} range={seg.range ?? 4} bloom={place === "yard" ? 0.7 : 0.45} saturation={0.12 - 1.1 * grey} contrast={0.16 + 0.12 * grey} brightness={place === "plain" ? 0.02 - 0.08 * darkAt(f) : -0.01} />;
  const blobs = actorsAt(f)
    .filter((a) => (a.o ?? 1) > 0.3 && !a.rot)
    .map((a) => <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.24} opacity={place === "plain" ? 0.22 : 0.3} />);
  if (place === "field") {
    const slowT = seg.slow ? seg.a / 30 + (t - seg.a / 30) * seg.slow : t;
    const cheer = grey === 1 ? ck(f, T.kaha1 - 10, T.kaha1 + 10) : seg.a === 0 ? 0 : 0.3;
    return (
      <>
        <CameraRig shot={shot} />
        <Atmosphere L={seg.light ?? BATTLE_DUST} at={focus} shadow={40} />
        <BattleField t={slowT} cam={shot.pos} crowdCheer={cheer} />
        <Dust3D c={[0, 1.5, -4]} t={slowT} r={16} n={420} color="#f2d6a0" size={0.05} />
        {blobs}
        {fx}
      </>
    );
  }
  if (place === "yard") {
    const sobs = [T.sob + 4, T.sob + 40, T.sob + 70].map((s) => Math.max(0, Math.sin(Math.PI * ck(f, s, s + 22))));
    const flicker = Math.max(...sobs);
    const tremble = inR(f, T.sob, T.abDoosra) ? 0.35 + 0.65 * flicker : 0.1;
    return (
      <>
        <CameraRig shot={shot} />
        <Atmosphere L={YARD_NIGHT} at={[0, 0, -1.5]} shadow={12} />
        <MadinahYard t={t} tremble={tremble} flicker={flicker} />
        {fx}
      </>
    );
  }
  if (place === "masjid") {
    return (
      <>
        <CameraRig shot={shot} />
        <Atmosphere L={MASJID_LIGHT} at={[0, 0, -6]} shadow={20} />
        <MasjidHall t={t} />
        <Shafts3D beams={[-9, -5.5, -2].map((z) => ({ from: [-7.2, 3.6, z] as V3, to: [-1.5 + (z + 9) * 0.1, 0, z + 1.2] as V3, r: 0.5 }))} opacity={0.06} />
        <Dust3D c={[0, 2, -6]} t={t * 0.3} r={6} n={160} color="#ffe2b0" size={0.02} />
        {blobs}
        {fx}
      </>
    );
  }
  if (place === "haveli") {
    return (
      <>
        <CameraRig shot={shot} />
        <Atmosphere L={HAVELI_LIGHT} at={[0, 0, -3]} shadow={24} />
        <Haveli t={t} />
        <Dust3D c={[0, 1.5, -2]} t={t} r={8} n={200} color="#ffe0a8" size={0.03} />
        {blobs}
        {fx}
      </>
    );
  }
  // the plain
  const relicK = f >= T.niyyatS ? io(ck(f, T.niyyatS, T.niyyatS + 40)) : 0;
  return (
    <>
      <CameraRig shot={shot} />
      <Atmosphere L={HASHR_LIGHT} dark={darkAt(f) * 0.5} at={[0, 0, 0]} shadow={30} />
      <HashrPlain t={t} dark={darkAt(f)} darkDir={darkDirAt(f)} />
      <Relics k={relicK} glow={f >= T.niyyat ? ck(f, T.niyyat, T.niyyat + 20) : 0} />
      {blobs}
      {fx}
    </>
  );
};

// ------------------------------------------------------------------ 2D layer
const CutOuts: React.FC<{ f: number }> = ({ f }) => {
  const shot = shotAt(f);
  const cam = shotCamera(shot, VW, VH);
  const grey = greyAt(f);
  const place = placeAt(f);
  const warm = place === "plain" ? "saturate(0.8)" : place === "yard" ? "brightness(0.6)" : "sepia(0.25) saturate(0.9)";
  const list = actorsAt(f)
    .map((a) => ({ a, p: project(cam, a.at, VW, VH) }))
    .sort((x, y) => y.p.dist - x.p.dist);
  return (
    <>
      {list.map(({ a, p }) => {
        if (!p.inFront || p.dist < 0.5 || (a.o ?? 1) <= 0.01) return null;
        const s = a.hero ? Math.max(p.pxPerM * a.h, Math.min(240, p.pxPerM * a.h * 1.5)) : p.pxPerM * a.h;
        const q = project(cam, [a.at[0] + a.face[0], a.at[1], a.at[2] + a.face[2]], VW, VH);
        const toCam = [shot.pos[0] - a.at[0], shot.pos[2] - a.at[2]];
        const back = toCam[0] * a.face[0] + toCam[1] * a.face[2] < 0;
        const dark = a.dark ?? 0;
        return (
          <g key={a.key} transform={`translate(${p.x} ${p.y}) rotate(${a.rot ?? 0})`} style={{ filter: `brightness(${1 - dark}) contrast(${1 + dark * 0.3}) ${warm} grayscale(${grey})` }} opacity={a.o ?? 1}>
            {a.draw(s, q.x < p.x, back)}
          </g>
        );
      })}
    </>
  );
};

/** The last shot: night, two hands; one slips a coin into the other under a shawl and is gone (2D, over the blurred yard). */
const SecretHands: React.FC<{ f: number }> = ({ f }) => {
  if (!handsOn(f)) return null;
  const d = f - T.aap;
  const inK = io(ck(d, 0, 44)); // the giver's hand comes in
  const drop = ck(d, 54, 74); // the coin falls
  const outK = io(ck(d, 110, 160)); // the giver's hand is gone
  const close = io(ck(d, 84, 120)); // the open palm closes a little
  const skin = "#8a5a3c";
  const rim = "#ffb468";
  const gx = lerp(-260, 380, inK) - 640 * outK;
  const gy = 860 - 30 * inK;
  return (
    <g>
      <rect width={VW} height={VH} fill="#04040a" opacity={0.35} />
      <g transform={`translate(${VW / 2} ${VH * 0.58}) scale(1.4) translate(${-VW / 2} ${-VH * 0.58})`}>
      {/* the open palm from the right, up (the one who receives; we never see who) */}
      <g transform={`translate(${720} ${1260}) rotate(${-8})`}>
        <path d="M 420 140 L 120 60 Q 40 40 -10 60 L -30 120 Q 40 150 150 170 Z" fill="#3a3448" />
        <ellipse cx={20} cy={40} rx={150} ry={74} fill={skin} />
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={-260 + 26 * close + i * 8} y={-26 + i * 34} width={150 - 30 * close} height={34} rx={17} fill={skin} transform={`rotate(${-6 + i * 4 + close * 18} ${-120} ${-10 + i * 34})`} />
        ))}
        <rect x={-60} y={-90} width={60} height={110} rx={28} fill={skin} transform={`rotate(${-40 + 25 * close} ${-30} 0)`} />
        <path d="M -150 -10 Q 20 -60 170 20" stroke={rim} strokeWidth={6} fill="none" opacity={0.7} />
        {/* the coin, resting in the palm after it falls */}
        {drop >= 1 && <ellipse cx={-30} cy={12} rx={30} ry={11} fill="#e0b040" stroke="#7a5410" strokeWidth={4} opacity={1 - 0.6 * close} />}
      </g>
      {/* the giver's hand from the left, palm down, under a dark shawl */}
      <g transform={`translate(${gx} ${gy})`}>
        <path d="M -600 -40 L 60 -70 Q 110 -60 120 0 L 100 90 L -600 120 Z" fill="#2a1e2e" />
        <path d="M 60 -70 Q 110 -60 120 0" stroke={rim} strokeWidth={6} fill="none" opacity={0.6} />
        <ellipse cx={210} cy={40} rx={120} ry={62} fill={skin} />
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={290} y={0 + i * 26} width={110 - 60 * ck(d, 28, 34)} height={28} rx={14} fill={skin} transform={`rotate(${40 - i * 6} 290 ${i * 26})`} />
        ))}
        <path d="M 120 0 Q 210 -40 320 10" stroke={rim} strokeWidth={5} fill="none" opacity={0.8} />
      </g>
      {/* the falling coin */}
      {drop > 0 && drop < 1 && <ellipse cx={lerp(gx + 360, 690, drop)} cy={lerp(gy + 90, 1272, drop * drop)} rx={30} ry={12 + 10 * Math.sin(drop * 9)} fill="#e8bc48" stroke="#7a5410" strokeWidth={4} />}
      </g>
    </g>
  );
};

const Motes: React.FC<{ f: number; color: string; o?: number }> = ({ f, color, o = 0.45 }) => (
  <g style={{ mixBlendMode: "screen" }} opacity={o}>
    {Array.from({ length: 24 }, (_, i) => {
      const y = ((i * 173 + f * (0.25 + (i % 5) * 0.08)) % (VH + 100)) - 50;
      const x = ((i * 271) % VW) + 24 * Math.sin(f / 40 + i);
      return <circle key={i} cx={x} cy={VH - y} r={2 + (i % 3)} fill={color} />;
    })}
  </g>
);

const Picture: React.FC<{ f: number; ctx: SceneCtx }> = ({ f }) => {
  useAmiriQuran();
  const place = placeAt(f);
  return (
    <>
      <CutOuts f={f} />
      <TopDownMan f={f} />
      {place === "plain" && <Motes f={f} color="#ffffff" o={0.35} />}
      {place === "field" && <Motes f={f} color="#ffd8a0" o={0.35} />}
      <SecretHands f={f} />
      {/* the fall in s2: one soft white flash */}
      {f >= T.shaheed2 && f < T.shaheed2 + 8 ? <rect width={VW} height={VH} fill="#fff4e0" opacity={0.35 * (1 - (f - T.shaheed2) / 8)} /> : null}
      {/* soft dissolve on every cut */}
      {CUTS.map((c) => (f > c - 8 && f < c + 8 ? <rect key={c} width={VW} height={VH} fill="#06040a" opacity={0.55 * (1 - Math.abs(f - c) / 8)} /> : null))}
    </>
  );
};

// ------------------------------------------------------------------ the gold cards (Arabic from films/sabse-pehle-teen/source.md)
const CARDS: (CardDef & { source: string })[] = [
  {
    from: T.jhooth1 - 4,
    to: T.bahadur - 6,
    arabic: ["كَذَبْتَ", "وَلَكِنَّكَ قَاتَلْتَ لأَنْ يُقَالَ جَرِيءٌ"],
    translit: "Kadhabta… walaakinnaka qaatalta li-an yuqaala jaree'",
    tarjuma: { ur: "Jhooth! Tu isliye lada ki kaha jaaye: bahadur hai.", en: "You lie! You fought so that it would be said: he is brave." },
    source: "Sahih Muslim 1905",
  },
  {
    from: T.jhooth2 - 4,
    to: T.aalim - 30,
    arabic: ["كَذَبْتَ", "وَلَكِنَّكَ تَعَلَّمْتَ الْعِلْمَ لِيُقَالَ عَالِمٌ"],
    translit: "Kadhabta… walaakinnaka ta'allamtal-'ilma li-yuqaala 'aalim",
    tarjuma: { ur: "Jhooth! Tune ilm isliye seekha ki kaha jaaye: aalim hai.", en: "You lie! You learned so that it would be said: a scholar." },
    source: "Sahih Muslim 1905",
  },
  {
    from: T.jhooth3 - 4,
    to: T.badaSakhi - 18,
    arabic: ["كَذَبْتَ", "وَلَكِنَّكَ فَعَلْتَ لِيُقَالَ هُوَ جَوَادٌ"],
    translit: "Kadhabta… walaakinnaka fa'alta li-yuqaala huwa jawaad",
    tarjuma: { ur: "Jhooth! Tune isliye diya ki kaha jaaye: bada sakhi hai.", en: "You lie! You gave so that it would be said: he is generous." },
    source: "Sahih Muslim 1905",
  },
  {
    from: T.innamal - 4,
    to: T.aap - 2,
    arabic: ["إِنَّمَا الأَعْمَالُ بِالنِّيَّاتِ"],
    translit: "Innamal a'maalu bin-niyyaat",
    tarjuma: { ur: "Amalon ka daromadar niyyat par hai.", en: "Deeds are judged by intentions." },
    source: "Sahih al-Bukhari 1",
  },
];
const cardAt = (f: number) => CARDS.find((c) => f >= c.from && f < c.to);
const cardOn = (f: number) => !!cardAt(f);
const CardLayer: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const c = cardAt(f);
  if (!c) return null;
  const k = Math.min(interpolate(f, [c.from, c.from + 12], [0, 1], { extrapolateRight: "clamp" }), interpolate(f, [c.to - 10, c.to], [1, 0], { extrapolateLeft: "clamp" }));
  const sweep = interpolate(f, [c.from + 8, c.to - 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return <HadithCard c={c} lang={lang} k={k} t={f / 30} sweep={sweep} source={c.source} arSize={c.arabic.length > 1 ? 72 : 104} trSize={c.arabic.length > 1 ? 56 : 76} />;
};

// ------------------------------------------------------------------ overlay
const textStyle = (size: number, color = "#ffd25a"): React.CSSProperties => ({
  fontFamily: "Inter, 'DejaVu Sans', sans-serif",
  fontWeight: 900,
  fontSize: size,
  color,
  textAlign: "center",
  WebkitTextStroke: `${Math.round(size / 9)}px #140e14`,
  paintOrder: "stroke fill",
  textShadow: "0 8px 18px rgba(0,0,0,0.5)",
});
const Pbuh: React.FC = () => (
  <span style={{ fontFamily: "AmiriQuran, serif", fontWeight: 400, WebkitTextStroke: 0, color: "#ffe9a8", fontSize: "1.2em", textShadow: "0 0 6px #140e14, 0 0 6px #140e14" }}>{"ﷺ"}</span>
);
/** A key word, big, over a blurred picture (owner: dhikr / key words big with a blurred background). */
const BigWord: React.FC<{ f: number; a: number; b: number; children: React.ReactNode; top?: number; blur?: boolean; size?: number }> = ({ f, a, b, children, top = 700, blur = true, size = 150 }) => {
  if (f < a || f >= b) return null;
  const k = interpolate(f, [a, a + 8, b - 8, b], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      {blur && <AbsoluteFill style={{ backdropFilter: `blur(${14 * k}px)`, WebkitBackdropFilter: `blur(${14 * k}px)`, background: `rgba(10,8,14,${0.25 * k})` }} />}
      <AbsoluteFill style={{ alignItems: "center", paddingTop: top, opacity: k }}>
        <div style={{ ...textStyle(size), maxWidth: 1000, lineHeight: 1.05, transform: `scale(${1.12 - 0.12 * ck(f, a, a + 12)})` }}>{children}</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const b1 = T.plain - 40;
  return (
    <AbsoluteFill>
      <CardLayer f={f} lang={lang} />
      {f >= T.badge && f < b1 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 250, opacity: interpolate(f, [T.badge, T.badge + 10, b1 - 10, b1], [0, 1, 1, 0]) }}>
          <div style={{ ...textStyle(54, "#fff2e8"), WebkitTextStroke: "6px #140e14", maxWidth: 960 }}>
            {lang === "en" ? "Hadith of the Prophet " : "Rasoolullah "}
            <Pbuh />
            {lang === "en" ? " · Sahih Muslim 1905" : " ki Hadith · Sahih Muslim 1905"}
          </div>
        </AbsoluteFill>
      )}
      <BigWord f={f} a={T.shaheed} b={T.plain - 4} top={760}>
        {tr(lang, { ur: "SHAHEED", en: "A MARTYR" })}
      </BigWord>
      <BigWord f={f} a={T.doosra} b={B("s4-ghaseet-1") - 6} top={300} blur={false} size={128}>
        {tr(lang, { ur: "Doosra… kaun?", en: "The second… who?" })}
      </BigWord>
      {f >= T.sob - 60 && f < T.abDoosra && (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-end", paddingBottom: 520, opacity: interpolate(f, [T.sob - 60, T.sob - 48, T.abDoosra - 10, T.abDoosra], [0, 1, 1, 0]) }}>
          <div style={{ ...textStyle(40, "#fff2e8"), WebkitTextStroke: "5px #140e14" }}>Jami' at-Tirmidhi 2382</div>
        </AbsoluteFill>
      )}
      <BigWord f={f} a={T.niyyat} b={T.innamal - 4} top={720} size={170}>
        {tr(lang, { ur: "NIYYAT", en: "INTENTION" })}
      </BigWord>
      {f >= T.aap + 10 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 260, opacity: Math.min(1, (f - T.aap - 10) / 10) }}>
          <div style={{ ...textStyle(96), maxWidth: 980, lineHeight: 1.08 }}>{tr(lang, { ur: "Aaj ki neki… kiske liye thi?", en: "Today's good deed… who was it for?" })}</div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (nominal frames, real CC0 recordings)
const s = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const g = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const SFX: FilmVisuals["sfx"] = [
  // s1: the battle far off, wind; then the silence of the plain
  s("storm-wind.mp3", 0, 0.22, T.plain),
  s("war-drums.mp3", 0, 0.12, T.plain),
  s("crowd-murmur.mp3", 0, 0.08, T.plain),
  s("rumble.mp3", T.plain, 0.24, B("s2-nematein")),
  s("breeze.mp3", T.plain, 0.14, T.nemat),
  // s2: the gold flashback; the charge, the fall
  s("army-march.mp3", T.nemat, 0.2, T.maan),
  s("hooves.mp3", T.kahega1, 0.28, T.shaheed2),
  s("war-drums.mp3", T.kahega1, 0.22, T.shaheed2),
  g("slowmo.wav", T.shaheed2 - 10, 0.45),
  s("sand-thud.mp3", T.shaheed2 + 22, 0.6),
  s("heartbeat-slow.mp3", T.shaheed2, 0.3, B("s2-nematein")),
  // s3: the card in silence, then the replay with the crowd's cheer, slowed
  g("whoosh.wav", T.jhooth1 - 6, 0.4),
  g("slowmo.wav", T.bahadur - 8, 0.4),
  s("crowd-cheer.mp3", T.kaha1 - 10, 0.32, B("s3-jhooth-1")),
  // s4: the fall, the drag, the dark; "Doosra…"
  s("sand-thud.mp3", T.gira1 + 20, 0.55),
  s("dig-sand.mp3", T.ghaseet1, 0.32, T.pehla - 10),
  s("storm-wind.mp3", T.hukm, 0.24, T.pehla),
  s("rumble.mp3", T.pehla, 0.22, B("s4-ghaseet-1")),
  s("cloth.mp3", T.doosra + 6, 0.4),
  s("heartbeat.mp3", T.jisne, 0.3, B("s4-ghaseet-1")),
  // s5: night in Madinah
  s("crickets.mp3", T.yard, 0.18, T.abDoosra),
  s("night-dogs.mp3", T.yard + 30, 0.05, T.sob),
  s("breeze.mp3", T.yard, 0.12, T.abDoosra),
  s("rumble.mp3", T.abDoosra, 0.2, B("s5-abu-hurairah")),
  // s6: the masjid, the card, the replay
  s("crowd-murmur.mp3", T.masjid, 0.08, T.kahega2),
  s("paper.mp3", T.quran + 6, 0.3),
  g("whoosh.wav", T.jhooth2 - 6, 0.4),
  g("slowmo.wav", T.aalim - 32, 0.4),
  s("whisper.mp3", T.qari - 6, 0.3, B("s6-aalim")),
  // s7: the drag
  s("sand-thud.mp3", T.drag2 + 26, 0.55),
  s("dig-sand.mp3", T.drag2 + 30, 0.32, B("s7-ghaseet-2") - 10),
  s("storm-wind.mp3", T.drag2, 0.24, B("s7-ghaseet-2")),
  // s8: the gate, gold, the herald; the card; the replay; the drag
  s("city-street.mp3", T.sakhi, 0.12, T.kahega3),
  s("coins.mp3", T.sakhi + 20, 0.45),
  s("coins.mp3", T.sakhi + 70, 0.35),
  s("crowd-murmur.mp3", T.sakhi, 0.12, T.kahega3),
  g("whoosh.wav", T.jhooth3 - 6, 0.4),
  g("slowmo.wav", T.badaSakhi - 20, 0.4),
  s("crowd-cheer.mp3", T.kaha3 - 8, 0.3, T.woBhi),
  s("dig-sand.mp3", T.woBhi + 16, 0.32, B("s8-sakhi")),
  s("storm-wind.mp3", T.woBhi, 0.24, B("s8-sakhi")),
  // s9: silence, a shimmer on the card, then the night and one coin
  s("breeze.mp3", T.niyyatS, 0.12, T.aap),
  g("shimmer.wav", T.innamal, 0.3),
  s("crickets.mp3", T.aap, 0.16, T.end + 400),
  s("coins.mp3", T.aap + 70, 0.22),
];

// ------------------------------------------------------------------ thumbnails
const thumbText = (size: number, color: string, stroke = 18): React.CSSProperties => ({
  fontFamily: "'DejaVu Sans', Inter, sans-serif",
  fontWeight: 900,
  fontSize: size,
  lineHeight: 1.0,
  color,
  textAlign: "center",
  textTransform: "uppercase",
  WebkitTextStroke: `${stroke}px #0c0608`,
  paintOrder: "stroke fill",
  textShadow: "0 12px 26px rgba(0,0,0,0.7)",
  letterSpacing: -1,
});
/** A gold Arabic card, small, for the cover. */
const GoldArabic: React.FC<{ text: string; source: string; top: number }> = ({ text, source, top }) => (
  <div style={{ position: "absolute", left: 140, right: 140, top, borderRadius: 30, background: "#d8a032", padding: 12, boxShadow: "0 24px 50px rgba(0,0,0,0.5), 0 0 70px rgba(255,200,120,0.4)" }}>
    <div style={{ borderRadius: 20, background: "radial-gradient(circle at 50% 50%, #fffaf0 0%, #fbefd4 70%, #f3dfb6 100%)", border: "4px solid #d8a032", padding: "18px 10px 14px", textAlign: "center" }}>
      <div style={{ fontFamily: "AmiriQuran, serif", fontSize: 110, lineHeight: 1.6, marginBottom: 10, direction: "rtl", color: "#8a5206", textShadow: "0 2px 0 #fff6dc, 0 0 18px rgba(255,190,90,0.5)" }}>{text}</div>
      <div style={{ fontFamily: "Inter, 'DejaVu Sans', sans-serif", fontWeight: 800, fontSize: 30, color: "#a87420", letterSpacing: 1 }}>{source}</div>
    </div>
  </div>
);
/** 1: a real frame: the martyr alone in the centre of the kneeling plain, the gold "كَذَبْتَ", the question. */
const ThumbPlain: React.FC<{ lang: Lang }> = ({ lang }) => {
  useAmiriQuran();
  const f = T.pooch + 40;
  const shot = sh([0, 5.2, 13], [0, 1.0, 0], 40);
  const cam = shotCamera(shot, VW, VH);
  const p = project(cam, CENTRE, VW, VH);
  const sc = Math.max(260, p.pxPerM * 1.85);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <World3D w={VW} h={VH}>
        <CameraRig shot={shot} />
        <Atmosphere L={HASHR_LIGHT} at={[0, 0, 0]} shadow={30} />
        <HashrPlain t={f / 30} dark={0.25} />
        <Blob x={0} z={0} r={0.45} opacity={0.3} />
        <PostFX focus={[0, 1, 0]} range={8} bloom={0.45} saturation={-0.2} contrast={0.22} brightness={0} />
      </World3D>
      <svg width={VW} height={VH} style={{ position: "absolute", inset: 0 }}>
        <g transform={`translate(${p.x} ${p.y})`} style={{ filter: "brightness(0.85) contrast(1.05)" }}>
          <Musafir x={0} y={0} scale={sc / 370} look={SHAHEED} pose={pose(f, { lean: 6, headTilt: 10, armF: [-10, 6], armB: [-6, 10], look: 0 }, 11)} light="l" noShadow back holdF={<Sword />} />
        </g>
      </svg>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 55%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.5) 100%)" }} />
      <GoldArabic text="كَذَبْتَ" source="Sahih Muslim 1905" top={150} />
      <div style={{ position: "absolute", top: 1360, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", transform: "rotate(-2deg)" }}>
        <div style={{ ...thumbText(lang === "en" ? 112 : 118, "#ffffff", 16), whiteSpace: "nowrap" }}>{lang === "en" ? "A martyr…" : "Shaheed…"}</div>
        <div style={{ ...thumbText(lang === "en" ? 112 : 116, "#ffd83a", 20), marginTop: 12, whiteSpace: "nowrap" }}>{lang === "en" ? "yet the Fire?" : "phir bhi aag?"}</div>
      </div>
    </AbsoluteFill>
  );
};
/** 2: the card of Bukhari 1 (the lesson). */
const ThumbCard: React.FC<{ lang: Lang }> = ({ lang }) => {
  useAmiriQuran();
  return (
    <AbsoluteFill style={{ background: "#171230" }}>
      <HadithCard c={CARDS[3]} lang={lang} k={1} t={2} sweep={1} source={CARDS[3].source} arSize={104} trSize={76} />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ scenes
const scene = (id: Sid): SceneVisual => ({
  nominal: [A(id), B(id)],
  beats: [0, 1, 2, 3].map((i) => L[`${id}#${i}`]).filter((x): x is number => x !== undefined),
  world: (f) => <World f={f} />,
  render: (f, ctx) => <Picture f={f} ctx={ctx} />,
});

export const sabsePehleTeenVisuals: FilmVisuals = {
  inspect: (f) => ({
    closeUp: handsOn(f) || segAt(f).a === T.sob || segAt(f).a === T.quran,
    shot: shotAt(f),
    actors: actorsAt(f)
      .filter((a) => (a.o ?? 1) > 0.2 && !a.rot)
      .map(({ key, at, h, face }) => ({ key, at, h, face })),
    solids: [],
  }),
  scenes: Object.fromEntries(SIDS.map((id) => [id, scene(id)])),
  sfx: SFX,
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
  thumbnails: [ThumbPlain, ThumbCard],
  noCaptions: (f) => cardOn(f),
};
