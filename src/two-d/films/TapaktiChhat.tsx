// Tapakti Chhat (tapakti-chhat, Short 9:16, hybrid 3D): for twenty years his neighbour's dirty water dripped through
// the ceiling into a clay matka; every dawn he quietly emptied it and never complained, "it is a neighbour's right";
// when he fell ill the neighbour came, saw the full pot and the stained ceiling, broke down and became a Muslim that day.
// The man was Hasan Basri. Source: a famous waqia told of Hasan Basri (rahimahullah), not a Hadith (Hilyat al-Awliya
// attribution unverified); Bukhari 6014 / Muslim 2625 (Jibreel kept urging about the neighbour) is the Hadith it rests on
// (films/tapakti-chhat/script.md).
// Look (new, LOOKS-LOG): Chhat3D: Basra, 8th century. A mud-brick room at NIGHT (moon blue + one oil lamp, a leak stain
// on a reed ceiling, a clay matka under the hole), the lane at DAWN GOLD (a neighbour's closet jutting over his low roof
// with a clay spout, a well, palms), then the same room in PALE MORNING (the sickbed) and a final GOLD shaft through the
// hole. Signature moment: the drop that falls into the matka (sound + ripple), replayed gold at the end.
// Faces: the revered man (Hasan Basri) is ONLY ever seen from behind (view forced to "back"), never a side or front face,
// and never falling or beaten; his sick self is a quilt, a cap, an ear and one hand (Sleeper3D has no face at all).
// Nominal frames = the Urdu voice (TapaktiChhatClock.ts).

import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx, type SceneVisual } from "../film/types";
import { CameraRig, moveShot, PostFX, Blob, World3D, type Shot, type V3 } from "../../three-d/library/World3D";
import { Gali, GALI, KAMRA, Kamra, Stream3D } from "../../three-d/library/Chhat3D";
import { Puppets3D, type Puppet3DActor } from "../library/Puppet3D";
import { foreAngle, type MusafirPose } from "../Musafir";
import { poolLook, poolScale } from "../library/LookPool";
import { VH, VW } from "../kit";
import { useAmiriQuran } from "../film/Tilawat";
import { HadithCard, type CardDef } from "./EkDubki";
import { L, R } from "./TapaktiChhatClock";

// ------------------------------------------------------------------ clock
const A0 = L["raat#0"],
  A1 = L["raat#1"];
const S0 = L["saal#0"];
const P0 = L["padosi#0"],
  P1 = L["padosi#1"],
  P2 = L["padosi#2"],
  P3 = L["padosi#3"],
  P4 = L["padosi#4"];
const T0 = L["toot#0"],
  T1 = L["toot#1"],
  T2 = L["toot#2"];
const N0 = L["naam#0"],
  N1 = L["naam#1"];
const HAD_END = R.raat[1] - 10; // the Hadith line ends about here
const hq = (k: number) => Math.round(A1 + (HAD_END - A1) * k);
// the gold Arabic card (owner, 2026-12-16): up on "Jibreel…" (3.0 s into the Hadith line), down when the line ends
const CARD_FROM = A1 + 85;
const CARD_TO = R.raat[1] - 4;
const SAAL_MID = Math.round((R.saal[0] + R.saal[1]) / 2);
const T_MID = Math.round(T1 + (T2 - T1) * 0.55);
const END_TXT = N1 + 28;
const NAME_AT = N0 + 8;

const cl = (v: number) => Math.max(0, Math.min(1, v));
const ck = (f: number, a: number, b: number) => cl((f - a) / Math.max(1, b - a));
const io = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const ik = (f: number, a: number, b: number) => io(ck(f, a, b));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const mix3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const sh = (pos: V3, at: V3, fov = 40, roll = 0): Shot => ({ pos, at, fov, roll });
const talkAt = (f: number, a: number, b: number) => (f >= a && f < b ? 0.12 + 0.14 * Math.abs(Math.sin(f / 2.5)) : 0);

type Place = "kamra" | "gali";
const BRIDGE0 = P2 - 3,
  BRIDGE1 = P3 - 3;
const placeAt = (f: number): Place => {
  if (f >= R.saal[0] && f < R.saal[1]) return "gali";
  if (f >= BRIDGE0 && f < BRIDGE1) return "gali";
  return "kamra";
};

// light and age of the leak at each moment
const yearsAt = (f: number) => (f < R.saal[0] ? 1 : f < R.saal[1] ? lerp(0.3, 1, ik(f, R.saal[0], R.saal[1] - 10)) : 1);
const nightAt = (f: number) => (f < R.saal[0] ? 1 : 0);
const dawnAt = (f: number) => {
  if (f < R.padosi[0]) return 0;
  if (f < T2 - 4) return 0.3;
  return lerp(0.3, 1, ik(f, T2 - 4, T2 + 50));
};
const glowAt = (f: number) => ik(f, T2 - 2, T2 + 40) * 0.8;
const galiDawn = (f: number) => lerp(1, 0.25, ik(f, R.saal[0], R.saal[1]));
const leakAt = (f: number) => f < N1 - 4; // the neighbour has fixed the spout when the story is told

// ------------------------------------------------------------------ people (Look pool, films/look-pool-log.json)
// the revered man: thin, bent old man, grey moustache, a white wool cap and a shawl; ONLY seen from behind
const AADMI = {
  ...poolLook("buzurg-ganja", 8701, 2),
  // a charcoal turban with its tail down his back: from behind it reads at once as a man's back (a bare cap on a bald
  // head looked like a blank face, grey strands like a barred mask); not the white turban of the old covers
  headwear: "turban" as const,
  hair: 0.6,
  hairColor: "#7d7a72",
  turban: "#3e3c44",
  turbanShade: "#2a2830",
};
// the wife: an elderly woman with a pale headscarf
const BIWI = poolLook("nani", 8702, 0);
// the son, who grows through the years
const BETA = poolLook("ladka", 8703, 2);
// the neighbour: a stout shopkeeper, bare-headed (no embroidered Muslim cap: he is not one yet)
const PADOSI = {
  ...poolLook("dukaandaar", 8704, 1),
  headwear: "none" as const,
  hair: 0.75,
  hairColor: "#2a1c14",
};
const H_AADMI = 1.7 * poolScale("buzurg-ganja");
const H_BIWI = 1.58 * poolScale("nani");
const H_BETA = 1.7 * poolScale("ladka");
const H_PADOSI = 1.72 * poolScale("dukaandaar");

type Act = Puppet3DActor;
const base = (f: number): Partial<MusafirPose> => ({ time: f / 30, step: 0, walk: 0 });
const act = (key: string, f: number, at: V3, face: V3, h: number, look: Act["look"], p: Partial<MusafirPose>, holdF?: React.ReactNode, extra?: Partial<Act>): Act => ({
  key,
  at,
  face,
  h,
  look,
  pose: { ...base(f), ...p } as MusafirPose,
  holdF,
  ...extra,
});

/** a clay matka in his front hand (upright whatever the arm angle); `tilt` pours */
const potInHand = (p: Partial<MusafirPose>, look: Act["look"], tilt = 0, dirty = true) => (
  <g transform={`rotate(${-foreAngle({ ...(p as MusafirPose), armF: p.armF ?? [8, 10] }, "F", look as never)})`}>
    <g transform={`translate(0 28) rotate(${tilt})`}>
      <path d="M-24 -26 C-36 -4 -32 26 -12 34 L12 34 C32 26 36 -4 24 -26 Q0 -34 -24 -26Z" fill="#b8643a" stroke="#4a2410" strokeWidth={4} />
      <ellipse cx={0} cy={-27} rx={22} ry={6} fill={dirty ? "#4a4630" : "#3a2412"} stroke="#4a2410" strokeWidth={3} />
      <path d="M-30 -2 Q0 6 30 -2" fill="none" stroke="#7a3a1c" strokeWidth={3} />
      <path d="M-26 8 Q0 16 26 8" fill="none" stroke="#7a3a1c" strokeWidth={2} />
      <path d="M-18 18 Q-10 30 -2 30" fill="none" stroke="rgba(255,220,180,0.45)" strokeWidth={3} />
    </g>
  </g>
);
/** a covered bowl in the neighbour's hand */
const bowlInHand = (p: Partial<MusafirPose>, look: Act["look"]) => (
  <g transform={`rotate(${-foreAngle({ ...(p as MusafirPose), armF: p.armF ?? [8, 10] }, "F", look as never)})`}>
    <g transform="translate(0 20)">
      <path d="M-28 -6 Q-26 22 0 24 Q26 22 28 -6Z" fill="#c8a070" stroke="#4a2c14" strokeWidth={4} />
      <path d="M-32 -8 Q0 -30 32 -8 Q16 -2 0 -2 Q-16 -2 -32 -8Z" fill="#f0e8d6" stroke="#8a7a60" strokeWidth={3} />
      <path d="M-14 -14 Q0 -20 14 -14" fill="none" stroke="#cfc4a8" strokeWidth={2} />
    </g>
  </g>
);

// ------------------------------------------------------------------ the revered man (back view only)
const AADMI_KNEEL: V3 = KAMRA.KNEEL;
const DOOR_OUT: V3 = [201.15, 0, -3.0];
const TURN_AT: V3 = [200.55, 0, -3.5];
const POUR_AT: V3 = [200.5, 0, -6.2];
const DRAIN_SPOT: V3 = [200.95, 0.1, -6.35];
const aadmiAt = (f: number): Act | null => {
  const back = { view: "back" as const, hero: true };
  if (f < R.saal[0]) {
    // night: kneeling at the matka, back to us; he looks at the pot, then up at the hole while he speaks the Hadith
    const up = ik(f, A1 + 6, A1 + 60) * (1 - ik(f, hq(0.86), hq(0.96)));
    const nod = talkAt(f, A1, HAD_END) > 0 ? Math.sin(f / 9) * 1.6 : 0;
    const p: Partial<MusafirPose> = {
      kneel: 1,
      lean: lerp(10, 3, up) + Math.sin(f / 31) * 1.2,
      headTilt: lerp(14, -14, up) + nod + (f > A0 && f < A0 + 20 ? ik(f, A0, A0 + 12) * 6 : 0),
      armF: [38 + Math.sin(f / 17) * 3, 64],
      armB: [28 + Math.sin(f / 21) * 3, 56],
      grip: false,
    };
    return act("aadmi", f, AADMI_KNEEL, [0, 0, -1], H_AADMI, AADMI, p, undefined, back);
  }
  if (f < R.saal[1]) {
    // dawn: he carries the pot out of the door, down the lane, and pours it into the drain
    const t0 = R.saal[0] + 2;
    const k1 = ck(f, t0, t0 + 18); // door -> turn
    const k2 = ck(f, t0 + 18, SAAL_MID + 6); // walk down the lane to the drain
    const pour = ik(f, SAAL_MID + 4, SAAL_MID + 22) * (1 - ik(f, SAAL_MID + 34, SAAL_MID + 46));
    const at = k2 > 0 ? mix3(TURN_AT, POUR_AT, io(k2)) : mix3(DOOR_OUT, TURN_AT, io(k1));
    const walking = f < SAAL_MID + 6;
    const p: Partial<MusafirPose> = {
      walk: walking ? 0.7 : 0,
      step: f / 6.3,
      lean: 4 + pour * 14,
      headTilt: 6 + pour * 10,
      armF: [lerp(50, 74, pour), lerp(70, 30, pour)],
      armB: [30, 54],
      grip: true,
    };
    const fc: V3 = k2 > 0 && k2 < 1 ? [-0.1, 0, -1] : k2 >= 1 ? [0.7, 0, -0.7] : [-1, 0, -0.1];
    return act("aadmi", f, at, fc, H_AADMI, AADMI, p, potInHand(p, AADMI, pour * 62), back);
  }
  if (f >= R.naam[0] && f < N1 - 4) {
    // morning: he stands at the doorway of his room, looking out into the gold lane
    const rise = ik(f, R.naam[0], R.naam[0] + 24);
    const p: Partial<MusafirPose> = {
      lean: lerp(8, 1, rise),
      headTilt: lerp(10, -4, rise),
      armF: [8 + Math.sin(f / 23) * 2, 16],
      armB: [lerp(10, 70, ik(f, N0 + 12, N0 + 40)), lerp(12, 20, ik(f, N0 + 12, N0 + 40))],
    };
    return act("aadmi", f, [-0.5, 0, -1.1], [0, 0, -1], H_AADMI, AADMI, p, undefined, back);
  }
  return null;
};

// ------------------------------------------------------------------ the wife
const biwiAt = (f: number): Act | null => {
  const inRoom = f < R.saal[0];
  const watching = f >= R.toot[0] && f < R.toot[1];
  if (!inRoom && !watching) return null;
  if (inRoom) {
    // in the doorway with a lamp: sharp, then softer while he tells her the Hadith
    const soft = ik(f, A1 + 10, hq(0.5));
    const step = ik(f, A0 + 14, A1 - 6);
    const p: Partial<MusafirPose> = {
      armF: [16 + Math.sin(f / 19) * 2, 70],
      armB: [-6, 12],
      lean: 3,
      headTilt: lerp(-3, 8, soft),
      brow: lerp(-0.55, 0.15, soft),
      eyeOpen: lerp(1.1, 0.9, soft),
      mouth: f < A1 ? "open" : "sad",
      look: 0.2,
      talk: talkAt(f, A0, A1 - 14),
    };
    const at: V3 = [KAMRA.WIFE[0], 0, lerp(KAMRA.WIFE[2], KAMRA.WIFE[2] + 0.25, step)];
    return act("biwi", f, at, [0.05, 0, 1], H_BIWI, BIWI, p);
  }
  // later: she watches from the doorway, a hand over her mouth, as the neighbour weeps
  const p: Partial<MusafirPose> = {
    armF: [lerp(14, 118, ik(f, R.toot[0] + 12, R.toot[0] + 40)), lerp(60, 124, ik(f, R.toot[0] + 12, R.toot[0] + 40))],
    armB: [-4, 12],
    lean: 2,
    headTilt: 6,
    brow: -0.6,
    eyeOpen: 1.1,
    mouth: "sad",
    look: -0.1,
  };
  return act("biwi", f, [KAMRA.WIFE[0] + 0.05, 0, KAMRA.WIFE[2]], [0, 0, 1], H_BIWI, BIWI, p);
};
/** the son (older now), half hidden behind his mother in the doorway when the neighbour weeps */
const betaAt = (f: number): Act | null => {
  // the boy has followed his mother to the doorway by the time the camera pulls back to the two of them
  if (f < T_MID + 28 || f >= R.toot[1]) return null;
  const p: Partial<MusafirPose> = { armF: [10, 20], armB: [-4, 14], headTilt: 6, brow: -0.7, eyeOpen: 1.15, mouth: "neutral", look: 0.2 };
  return act("beta", f, [KAMRA.WIFE[0] - 0.62, 0, KAMRA.WIFE[2] + 0.28], [0.35, 0, 1], H_BETA * 1.2, BETA, p);
};

// ------------------------------------------------------------------ the neighbour
const PAD_DOOR: V3 = [-0.5, 0, -1.75];
const PAD_STOP: V3 = [-0.1, 0, -0.55];
const PAD_KNEEL: V3 = [0.2, 0, 0.5];
const padosiAt = (f: number): Act | null => {
  if (f < P0 + 6 || f >= R.toot[1]) return null;
  if (f < P1 - 2) {
    // walks in from the doorway with a covered bowl, toward the camera
    const k = ck(f, P0 + 8, P1 - 8);
    const p: Partial<MusafirPose> = {
      walk: k < 0.99 ? 0.65 : 0,
      step: f / 6.5,
      armF: [30, 62],
      armB: [-4, 12],
      grip: true,
      headTilt: 4,
      brow: 0.1,
      mouth: "neutral",
      look: 0.2,
    };
    return act("padosi", f, mix3(PAD_DOOR, PAD_STOP, io(k)), [0.05, 0, 1], H_PADOSI, PADOSI, p, bowlInHand(p, PADOSI), { hero: true });
  }
  if (f < P4 + 60) {
    // he sees the full pot, looks up at the stained ceiling, hears "Bees saal", cannot believe it
    const pot = ik(f, P1, P1 + 10) * (1 - ik(f, P1 + 18, P1 + 28));
    const up = ik(f, P1 + 18, P1 + 30) * (1 - ik(f, P3 - 4, P3 + 6));
    const shock = ik(f, P2 + 4, P2 + 16);
    const p: Partial<MusafirPose> = {
      armF: [lerp(30, 14, ik(f, P1 - 2, P1 + 6)), lerp(62, 40, ik(f, P1 - 2, P1 + 6))],
      armB: [-4, 12],
      lean: 2 - up * 2 + shock * 3,
      headTilt: lerp(4, 22, pot) - up * 30 + shock * 8,
      brow: lerp(0.1, -0.7, pot) + up * 0.9 + shock * 0.7,
      eyeOpen: 1 + up * 0.15 + shock * 0.25,
      mouth: f >= P3 && f < P4 - 4 ? "open" : shock > 0.4 ? "open" : "neutral",
      look: pot > 0.5 ? 0.8 : 0.1,
      talk: talkAt(f, P1, P2 - 4) || talkAt(f, P3, P4 - 6),
    };
    return act("padosi", f, [PAD_STOP[0], 0, PAD_STOP[2]], [0.18, 0, 1], H_PADOSI, PADOSI, p, undefined, { hero: true });
  }
  // he drops to his knees by the sick man's side, weeping, then his hand goes down to the man's hand
  const down = ik(f, T0 - 4, T0 + 22);
  const hands = ik(f, T_MID - 30, T_MID + 6);
  const sob = Math.sin(f / 3.4) * 2.4 * down;
  const p: Partial<MusafirPose> = {
    kneel: down,
    lean: 6 + down * 14 + sob,
    headTilt: 12 + down * 22 + sob * 0.6,
    armF: [lerp(14, 52, hands), lerp(30, 40, hands)],
    armB: [lerp(20, 36, down), 50],
    brow: -0.9,
    eyeOpen: lerp(1, 0.55, down),
    mouth: "sad",
    look: -0.4,
    grip: false,
  };
  const at = mix3(PAD_STOP, PAD_KNEEL, io(ck(f, T0 - 6, T0 + 20)));
  const face = mix3([0.18, 0, 1], [-0.55, 0, 0.85], io(ck(f, T0 - 6, T0 + 20)));
  return act("padosi", f, at, face, H_PADOSI, PADOSI, p, undefined, { hero: true });
};

const actorsAt = (f: number): Act[] => {
  if (cardOn(f) && f < CARD_TO - 12) return []; // the gold card covers the whole frame
  if (placeAt(f) === "gali" && !(f >= R.saal[0] && f < R.saal[1])) return [];
  const a = [aadmiAt(f), biwiAt(f), betaAt(f), padosiAt(f)].filter((x): x is Act => x !== null);
  const sg = segAt(f);
  if (sg.range >= 1) return a;
  // close-ups: the 2D layer cannot sit behind a 3D prop, so only people at the focus point are drawn
  return a.filter((x) => Math.hypot(x.at[0] - sg.focus[0], x.at[2] - sg.focus[2]) < 0.9 + sg.range);
};
// the wife's lamp: a light that follows her hand
const carryAt = (f: number): V3 | null => {
  if (f >= R.saal[0]) return null;
  const a = biwiAt(f);
  return a ? [a.at[0] + 0.2, 1.0, a.at[2] + 0.18] : null;
};
const sleeperAt = (f: number) => {
  if (f < R.padosi[0] || f >= N1 - 4) return null;
  const hand = f < P4 - 2 ? 0 : f < T0 ? ik(f, P4 - 2, P4 + 14) * 0.45 : lerp(0.45, 1, ik(f, T_MID - 34, T_MID + 4));
  const cough = f >= P0 && f < P0 + 14 ? 1 : 0;
  return { hand, cough };
};

// ------------------------------------------------------------------ camera (one continuous move per shot, soft dips between)
type Seg = { a: number; b: number; s0: Shot; s1: Shot; focus: V3; range: number };
export const DEBUG_SEGS = () => SEGS;
const SEGS: Seg[] = [
  // frame 0: his back at the matka, the hole and the drop above it, his wife's lit face in the doorway (the first-3-s gate)
  { a: 0, b: Math.round(A0 + (A1 - A0) * 0.55), s0: sh([1.05, 1.45, 1.85], [0.05, 1.3, -1.3], 52), s1: sh([0.9, 1.38, 1.55], [0.05, 1.25, -1.3], 50), focus: [-0.1, 1.2, -1.4], range: 6 },
  // macro from above: the dirty drop swells, falls and rings the water
  { a: Math.round(A0 + (A1 - A0) * 0.55), b: A1 - 4, s0: sh([0.95, 1.5, 0.15], [0.4, 0.95, -0.7], 40), s1: sh([0.72, 1.2, -0.2], [0.5, 0.5, -0.9], 30), focus: [0.5, 0.55, -0.9], range: 0.7 },
  // the Hadith begins: low past his back to his wife in the doorway, listening
  { a: A1 - 4, b: CARD_FROM, s0: sh([-0.1, 0.85, 1.0], [-0.5, 1.0, -1.75], 44), s1: sh([-0.1, 1.08, -0.15], [-0.5, 1.0, -1.55], 31), focus: [-0.5, 1.0, -1.6], range: 1.2 },
  // behind the gold card: up at the hole and the stain, then pulling back and up to the whole room (seen as the card fades)
  { a: CARD_FROM, b: R.raat[1], s0: sh([0.55, 0.8, 0.9], [0.5, 2.3, -0.9], 56), s1: sh([1.45, 2.0, 1.8], [-0.1, 0.9, -1.0], 60), focus: [0.2, 0.9, -0.5], range: 8 },
  // dawn: behind him, out of the door and down the lane with the pot
  { a: R.saal[0], b: SAAL_MID, s0: sh([199.7, 1.4, 0.9], [201.0, 1.1, -6.5], 58), s1: sh([199.8, 1.5, -1.8], [200.5, 1.0, -7.5], 54), focus: [200.5, 1.0, -5.0], range: 8 },
  // the neighbour's spout over his roof: years of dirty water on one black patch
  { a: SAAL_MID, b: R.saal[1], s0: sh([199.4, 3.5, 3.2], [202.0, 3.1, -3.0], 44), s1: sh([199.8, 3.3, 1.8], [202.0, 3.1, -3.0], 40), focus: [202.0, 3.0, -3.0], range: 6 },
  // the sickroom: the sleeper's cap and quilt breathing, pulling back to the door where the neighbour comes in
  { a: R.padosi[0], b: P1 - 3, s0: sh([-0.05, 0.95, 1.85], [-0.35, 0.65, 0.2], 50), s1: sh([-0.35, 1.25, 1.88], [-0.4, 0.8, -1.0], 60), focus: [-0.3, 0.9, -0.5], range: 6 },
  // the neighbour sees the full matka, looks up at the stained ceiling
  { a: P1 - 3, b: P2 - 3, s0: sh([0.3, 1.25, 0.9], [-0.1, 1.1, -0.55], 34), s1: sh([0.25, 1.25, 0.6], [-0.1, 1.15, -0.55], 30), focus: [-0.1, 1.15, -0.55], range: 1.5 },
  // "Bees saal": the roof of his own house: the spout, the black patch, the dirty stream
  { a: BRIDGE0, b: BRIDGE1, s0: sh([199.6, 3.4, 0.6], [202.0, 2.8, -3.0], 42), s1: sh([200.2, 3.4, -0.6], [202.0, 3.2, -3.0], 34), focus: [202.0, 3.0, -3.0], range: 3 },
  // "Aur aapne ek baar bhi nahi kaha?": his face, from his left
  { a: BRIDGE1, b: P4 - 3, s0: sh([-0.8, 1.25, 0.95], [-0.1, 1.2, -0.55], 40), s1: sh([-0.62, 1.25, 0.7], [-0.1, 1.2, -0.55], 36), focus: [-0.1, 1.15, -0.55], range: 1.2 },
  // "Padosi ka haq hai": only his hand moves under the quilt
  { a: P4 - 3, b: R.padosi[1], s0: sh([0.95, 0.95, 1.7], [-0.15, 0.3, 0.45], 36), s1: sh([0.75, 0.8, 1.45], [-0.15, 0.3, 0.45], 32), focus: [-0.15, 0.3, 0.45], range: 0.8 },
  // the neighbour on his knees by the bed, weeping; wife and son in the doorway behind
  { a: R.toot[0], b: T1 - 4, s0: sh([-0.45, 1.15, 1.88], [-0.15, 0.75, 0.0], 58), s1: sh([0.0, 1.05, 1.75], [0.0, 0.7, 0.1], 58), focus: [-0.1, 0.8, 0.0], range: 4 },
  // his hand goes down to the sick man's hand: from the right, the neighbour in profile
  { a: T1 - 4, b: T_MID + 30, s0: sh([1.55, 0.95, 1.95], [-0.05, 0.6, 0.68], 50), s1: sh([1.3, 0.9, 1.8], [-0.12, 0.55, 0.7], 46), focus: [0.1, 0.5, 0.5], range: 0.9 },
  // a long pull back to the doorway: wife and son watching
  { a: T_MID + 30, b: T2 - 4, s0: sh([0.75, 1.3, 1.88], [-0.3, 0.9, -0.8], 60), s1: sh([0.35, 1.25, 1.7], [-0.3, 0.95, -0.9], 52), focus: [-0.3, 1.0, -0.6], range: 6 },
  // "usi din Musalman ho gaya": the drop turns gold, the shaft widens; up to the hole
  { a: T2 - 4, b: R.toot[1], s0: sh([1.15, 1.0, 0.3], [0.5, 0.6, -0.9], 36), s1: sh([0.8, 0.8, 0.2], [0.5, 2.3, -0.9], 56), focus: [0.5, 1.2, -0.9], range: 0.3 },
  // "Woh aadmi the…": he stands in the doorway of his room, from behind, in the morning light
  { a: R.naam[0], b: N1 - 4, s0: sh([-0.1, 1.35, 1.8], [-0.5, 1.3, -2.3], 56), s1: sh([-0.3, 1.4, 1.2], [-0.5, 1.3, -2.3], 52), focus: [-0.5, 1.2, -1.2], range: 5 },
  // the pot in gold light, nothing dripping now
  { a: N1 - 4, b: R.naam[1] + 400, s0: sh([-0.35, 1.0, 0.75], [0.5, 0.7, -0.9], 44), s1: sh([-0.1, 0.9, 0.45], [0.5, 0.72, -0.9], 40), focus: [0.5, 0.6, -0.9], range: 1.5 },
];
const segAt = (f: number): Seg => SEGS.find((s) => f < s.b) ?? SEGS[SEGS.length - 1];
const breathe = (s: Shot, f: number, k = 1): Shot => ({
  ...s,
  pos: [s.pos[0] + Math.sin(f / 41) * 0.012 * k, s.pos[1] + Math.sin(f / 33) * 0.01 * k, s.pos[2]],
});
const shotAt = (f: number) => {
  const s = segAt(f);
  const tiny = s.range < 0.8 ? 0.2 : 1;
  return { shot: breathe(moveShot(f, s.a, s.b, s.s0, s.s1), f, tiny), focus: s.focus, range: s.range };
};

// ------------------------------------------------------------------ 3D world
const World: React.FC<{ f: number; so?: Shot; sharp?: boolean }> = ({ f, so, sharp }) => {
  const t = f / 30;
  const s = shotAt(f);
  const shot = so ?? s.shot;
  const p = placeAt(f);
  const actors = actorsAt(f);
  // the matka under the hole: it was emptied at dawn, so it starts low in the night scene after the years montage and is full when he is ill
  const fill = f < R.saal[0] ? 0.72 : 0.92;
  const pourK = ik(f, SAAL_MID + 6, SAAL_MID + 22) * (1 - ik(f, SAAL_MID + 36, SAAL_MID + 48));
  return (
    <>
      <CameraRig shot={shot} />
      {p === "kamra" && (
        <Kamra
          t={t}
          night={nightAt(f)}
          dawn={dawnAt(f)}
          lamp={f < R.saal[0] ? 1 : 0.4}
          years={yearsAt(f)}
          fill={fill}
          leak={leakAt(f)}
          shutter={f < R.saal[0] ? 0.35 : 1}
          curtain={1}
          sleeper={sleeperAt(f)}
          carry={carryAt(f)}
          glow={f >= N1 - 4 ? 0.3 : glowAt(f)}
        />
      )}
      {p === "gali" && (
        <>
          <Gali t={t} dawn={galiDawn(f)} years={yearsAt(f)} roofLeak={leakAt(f)} bucket={0.3} />
          <Stream3D a={[POUR_AT[0] + 0.25, 0.85, POUR_AT[2] - 0.05]} b={DRAIN_SPOT} t={t} k={pourK} r={0.016} n={22} />
        </>
      )}
      {actors
        .filter((a) => a.at[1] < 0.05)
        .map((a) => (
          <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.24} opacity={f < R.saal[0] ? 0.4 : 0.3} />
        ))}
      <PostFX
        focus={s.focus}
        range={sharp ? 80 : s.range}
        bloom={f < R.saal[0] ? 0.6 : 0.45}
        saturation={p === "gali" ? 0.1 : 0.08}
        contrast={0.12}
        brightness={f < R.saal[0] ? 0.02 : 0.03}
      />
    </>
  );
};

const Picture: React.FC<{ f: number; so?: Shot }> = ({ f, so }) => {
  const s = so ?? shotAt(f).shot;
  const night = f < R.saal[0];
  const filter = (m: { a: { key: string } }) => {
    if (night) return m.a.key === "biwi" ? "brightness(1.02) saturate(1.0)" : "brightness(0.82) saturate(0.92)";
    return undefined;
  };
  return <Puppets3D shot={s} actors={actorsAt(f)} filter={filter} />;
};

// ------------------------------------------------------------------ overlay
const textStyle = (size: number, color = "#ffe27a"): React.CSSProperties => ({
  fontFamily: "Inter, 'DejaVu Sans', sans-serif",
  fontWeight: 900,
  fontSize: size,
  color,
  textAlign: "center",
  WebkitTextStroke: `${Math.round(size / 9)}px #0e0a10`,
  paintOrder: "stroke fill",
  textShadow: "0 8px 18px rgba(0,0,0,0.55)",
});
// soft dips between shots (a dissolve feel)
const DIPS: { at: number; col: string; w: number }[] = [
  ...SEGS.slice(1).map((s) => ({ at: s.a, col: "#1a1420", w: 4 })),
  { at: R.saal[0], col: "#ffe2b8", w: 8 },
  { at: R.padosi[0], col: "#f4ead6", w: 8 },
  { at: BRIDGE0, col: "#f4ead6", w: 5 },
  { at: BRIDGE1, col: "#f4ead6", w: 5 },
  { at: T2 - 4, col: "#fff0c8", w: 7 },
  { at: N1 - 4, col: "#fff0c8", w: 6 },
];
// ------------------------------------------------------------------ the gold Arabic card (Sahih al-Bukhari 6014)
// Arabic exactly as in the source text (films/tapakti-chhat/source.md, harakat as there); a Hadith, so no qari recording.
const CARD: CardDef = {
  from: CARD_FROM,
  to: CARD_TO,
  arabic: ["مَا زَالَ يُوصِينِي جِبْرِيلُ بِالْجَارِ", "حَتَّى ظَنَنْتُ أَنَّهُ سَيُوَرِّثُهُ"],
  translit: "Maa zaala yoosinee Jibreelu bil-jaar, hattaa zanantu annahu sayuwarrithuhu.",
  tarjuma: {
    ur: "Jibreel mujhe padosi ki itni taakeed karte rahe, ke mujhe laga wo use waris bana denge.",
    en: "Jibreel kept urging me about the neighbour so much, I thought he would make him an heir.",
  },
};
const cardOn = (f: number) => f >= CARD_FROM && f < CARD_TO;
const CardLayer: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  useAmiriQuran();
  if (!cardOn(f)) return null;
  const k = Math.min(interpolate(f, [CARD_FROM, CARD_FROM + 12], [0, 1], { extrapolateRight: "clamp" }), interpolate(f, [CARD_TO - 12, CARD_TO], [1, 0], { extrapolateLeft: "clamp" }));
  const sweep = interpolate(f, [CARD_FROM + 8, CARD_TO - 18], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return <HadithCard c={CARD} lang={lang} k={k} t={f / 30} sweep={sweep} source="Sahih al-Bukhari 6014" arSize={96} trSize={50} />;
};
/** Second cover (owner's 340k-video style): the card frame itself, no extra text. */
const CardThumb: React.FC<{ lang: Lang }> = ({ lang }) => {
  useAmiriQuran();
  return (
    <AbsoluteFill style={{ background: "#171230" }}>
      <HadithCard c={CARD} lang={lang} k={1} t={2} sweep={0.55} source="Sahih al-Bukhari 6014" arSize={96} trSize={50} />
    </AbsoluteFill>
  );
};

const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const dipD = DIPS.reduce((b, d) => (Math.abs(f - d.at) < Math.abs(f - b.at) ? d : b));
  const dip = Math.max(0, 1 - Math.abs(f - dipD.at) / dipD.w);
  const rib = interpolate(f, [A1 + 6, A1 + 22, CARD_FROM - 14, CARD_FROM - 2], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const nm = interpolate(f, [NAME_AT, NAME_AT + 18], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const nmOut = 1 - interpolate(f, [N1 - 10, N1 + 4], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const o = interpolate(f, [END_TXT, END_TXT + 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      {rib > 0.01 && (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-start", paddingTop: 210, opacity: rib }}>
          <div style={{ ...textStyle(40, "#fff2d0"), WebkitTextStroke: "5px #0e0a10", background: "rgba(10,6,16,0.35)", borderRadius: 14, padding: "6px 22px" }}>
            Sahih Bukhari 6014
          </div>
        </AbsoluteFill>
      )}
      {nm * nmOut > 0.01 && (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-start", paddingTop: 300, opacity: nm * nmOut, transform: `translateY(${(1 - nm) * 24}px)` }}>
          <div style={{ ...textStyle(104, "#ffd25a"), letterSpacing: 2 }}>Hasan Basri</div>
          <div style={{ ...textStyle(40, "#fff2d0"), WebkitTextStroke: "5px #0e0a10", marginTop: 10 }}>(rahimahullah)</div>
        </AbsoluteFill>
      )}
      {f >= END_TXT && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 220, opacity: o }}>
          <div style={{ ...textStyle(88), maxWidth: 1000, lineHeight: 1.05 }}>
            {tr(lang, { ur: "Sabr ne padosi ka dil jeet liya.", en: "Patience won his neighbour's heart." })}
          </div>
          <div style={{ ...textStyle(32, "#fff2d0"), WebkitTextStroke: "4px #0e0a10", marginTop: 20 }}>Sahih Bukhari 6014</div>
        </AbsoluteFill>
      )}
      <CardLayer f={f} lang={lang} />
      {dip > 0 && <AbsoluteFill style={{ background: dipD.col, opacity: io(dip) * 0.8 }} />}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (real CC0 recordings; names from public/sfx/real)
const sfx = (file: string, at: number, volume: number, until?: number) => ({
  file: `sfx/real/${file}`,
  at,
  volume,
  ...(until !== undefined ? { until } : {}),
});
// a drop lands every 36 frames (1.2 s) in the room: DRIP_T * 30
const DRIPS: FilmVisuals["sfx"] = [];
for (let n = 1; n * 36 < R.raat[1]; n++) if (n * 36 > 30 && n % 1 === 0) DRIPS.push(sfx("cave-drips.mp3", n * 36 - 1, 0.22, n * 36 + 14));
const SFX: FilmVisuals["sfx"] = [
  sfx("crickets.mp3", 0, 0.1, R.raat[1]),
  ...DRIPS.filter((_, i) => i < 5),
  sfx("breeze.mp3", R.raat[1] - 20, 0.12, R.saal[1]),
  sfx("birds.mp3", R.saal[0], 0.1, R.saal[1]),
  sfx("rooster-dawn.mp3", R.saal[0] + 4, 0.14),
  sfx("steps-mud.mp3", R.saal[0] + 4, 0.2, SAAL_MID + 6),
  sfx("water-pour.mp3", SAAL_MID + 6, 0.24, SAAL_MID + 6 + 80),
  sfx("splash.mp3", SAAL_MID + 8, 0.14, SAAL_MID + 40),
  sfx("door.mp3", R.padosi[0] - 4, 0.14),
  sfx("old-cough.mp3", P0 + 2, 0.2),
  sfx("steps-mud.mp3", P0 + 8, 0.14, P1 - 8),
  sfx("drip-pot.mp3", P1 - 2, 0.2, P2 - 2),
  sfx("drip-pot.mp3", P2 + 2, 0.2, P3 - 2),
  sfx("cloth.mp3", T0 - 2, 0.16),
  sfx("drip-pot.mp3", T1, 0.14, T1 + 40),
  sfx("magic-shimmer.mp3", T2 - 2, 0.12),
  sfx("birds.mp3", N0 - 4, 0.12, R.naam[1]),
  sfx("magic-shimmer.mp3", END_TXT, 0.1),
];

// ------------------------------------------------------------------ cover: the drop falling into the pot, 20 years of stain above
const thumbText = (size: number, color: string, stroke = 18): React.CSSProperties => ({
  fontFamily: "'DejaVu Sans', Inter, sans-serif",
  fontWeight: 900,
  fontSize: size,
  lineHeight: 1.0,
  color,
  textAlign: "center",
  textTransform: "uppercase",
  WebkitTextStroke: `${stroke}px #0a0610`,
  paintOrder: "stroke fill",
  textShadow: "0 12px 26px rgba(0,0,0,0.7)",
  letterSpacing: -1,
});
export const THUMB_AT = A0 + 26;
const THUMB_SHOT = sh([0.98, 0.95, 0.9], [0.5, 0.9, -0.3], 38);
const ThumbCard: React.FC<{ lang: Lang }> = ({ lang }) => (
  <AbsoluteFill style={{ background: "#10162c" }}>
    <World3D w={VW} h={VH}>
      <World f={THUMB_AT} so={THUMB_SHOT} sharp />
    </World3D>
    <AbsoluteFill>
      <Picture f={THUMB_AT} so={THUMB_SHOT} />
    </AbsoluteFill>
    <div style={{ position: "absolute", top: 150, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", transform: "rotate(-2deg)" }}>
      <div style={{ ...thumbText(lang === "en" ? 150 : 150, "#ffd83a", 18), whiteSpace: "nowrap" }}>{lang === "en" ? "20 years" : "Bees saal"}</div>
      <div style={{ ...thumbText(lang === "en" ? 96 : 100, "#ffffff", 14), marginTop: 14, whiteSpace: "nowrap" }}>
        {lang === "en" ? "no complaint" : "shikayat nahi"}
      </div>
    </div>
  </AbsoluteFill>
);

// ------------------------------------------------------------------ scenes
const scene = (id: "raat" | "saal" | "padosi" | "toot" | "naam", beats: (number | null)[]): SceneVisual => ({
  nominal: [R[id][0], R[id][1]],
  beats,
  world: (f) => <World f={f} />,
  render: (f) => <Picture f={f} />,
});

export const tapaktiChhatVisuals: FilmVisuals = {
  scenes: {
    raat: scene("raat", [A0, A1]),
    saal: scene("saal", [S0]),
    padosi: scene("padosi", [P0, P1, P2, P3, P4]),
    toot: scene("toot", [T0, T1, T2]),
    naam: scene("naam", [N0, N1]),
  },
  sfx: SFX,
  thumbnails: [ThumbCard, CardThumb],
  noCaptions: cardOn,
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
  inspect: (f: number, _ctx: SceneCtx) => {
    const s = shotAt(f);
    const a = actorsAt(f);
    return {
      closeUp: s.range <= 1,
      shot: s.shot,
      actors: a.map((x) => ({
        key: x.key,
        at: x.at,
        h: x.pose.kneel ? x.h * (1 - 0.38 * (x.pose.kneel ?? 0)) : x.h,
        face: x.face,
      })),
      solids: [],
    };
  },
};
