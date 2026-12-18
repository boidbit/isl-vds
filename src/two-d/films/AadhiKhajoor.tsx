// Aadhi Khajoor (aadhi-khajoor, Short 9:16, hybrid 3D): a poor old labourer stands alone on the Day; years ago, on a
// frozen night, a hungry boy knocked and he broke his only date in two. Now he looks right: only his deeds; left: the
// same; ahead: the Fire… and between him and the Fire, half a date. (Sahih Bukhari 7512 / 6539, Sahih Muslim 1016.)
// The labourer and the boy are imagined to show the Hadith; line 9 is only a hint (no claim that the half date saved
// him). Look (new, LOOKS-LOG): Khajoor3D: Kothri (mud hut on a FROSTY STEEL-GREY night, one diya) and Maidan (ASH-GREY
// plain under a charcoal-plum sky, a wall of fire on the horizon). Islamic rules: nothing shows Allah, angels or the
// Prophet ﷺ; no light from above, no figure on the Day but him.
// Nominal frames = the Urdu voice (AadhiKhajoorClock.ts).

import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx, type SceneVisual } from "../film/types";
import { CameraRig, moveShot, PostFX, Blob, World3D, type Shot, type V3 } from "../../three-d/library/World3D";
import { Kothri, KOTHRI, Maidan, MAIDAN } from "../../three-d/library/Khajoor3D";
import { Puppets3D, type Puppet3DActor } from "../library/Puppet3D";
import type { MusafirPose } from "../Musafir";
import { Hand } from "../Hand";
import { LINE, OUT } from "../kit";
import { poolLook, poolScale } from "../library/LookPool";
import { L, R } from "./AadhiKhajoorClock";

// ------------------------------------------------------------------ clock
const N1 = L["akela#0"];
const N2 = L["raat#0"];
const N3 = L["dastak#0"], C3 = L["dastak#1"];
const N4 = L["aadha#0"], M4 = L["aadha#1"];
const N5 = L["saal#0"];
const M6 = L["daayein#0"], N6 = L["daayein#1"];
const N7 = L["baayein#0"];
const N8 = L["aag#0"], N9 = L["aag#1"];
const N10 = L["hadith#0"];
const cl = (v: number) => Math.max(0, Math.min(1, v));
const ck = (f: number, a: number, b: number) => cl((f - a) / Math.max(1, b - a));
const io = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const ik = (f: number, a: number, b: number) => io(ck(f, a, b));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const mix3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const norm = (v: V3): V3 => {
  const n = Math.hypot(v[0], v[2]) || 1;
  return [v[0] / n, 0, v[2] / n];
};
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const sh = (pos: V3, at: V3, fov = 40, roll = 0): Shot => ({ pos, at, fov, roll });
/** a point inside a line: a + k of the way to the next line's start */
const inLine = (a: number, b: number, k: number) => Math.round(a + (b - a) * k);

// beats inside the lines (fractions of the spoken line)
const RA_IN = inLine(N2, R.raat[1], 0.4); // he reaches his door
const RA_SIT = inLine(N2, R.raat[1], 0.6);
const PALM0 = inLine(N2, R.raat[1], 0.62); // "uske haath mein bas ek khajoor thi"
const KNOCK = N3 + 10;
const RISE0 = N3 + 40, AT_DOOR = C3 - 6;
const OPEN0 = C3 - 10, OPEN1 = C3 + 8;
const HANDS0 = inLine(N4, M4, 0.6); // "phir khajoor tod di": the hands macro runs to the end of the scene
const BREAK = HANDS0 + 14;
const SHUT0 = N5 + 26, SHUT1 = N5 + 52;
const PAN_R = inLine(N6, R.daayein[1], 0.3);
const FIRE0 = N8 + 6, FIRE1 = N9 - 4;
const DATE0 = inLine(N9, R.aag[1], 0.45), DATE1 = inLine(N9, R.aag[1], 0.7);
const END_TXT = inLine(N10, R.hadith[1], 0.35);

type Place = "maidan" | "kothri";
const placeAt = (f: number): Place => (f >= R.raat[0] && f < R.saal[1] ? "kothri" : "maidan");

// ------------------------------------------------------------------ people (Look pool, films/look-pool-log.json)
const MAN = { ...poolLook("mazdoor", 9111, 1), tall: 1 }; // the labourer (owner 2026-12-18: the bald buzurg looked basic; head-wrap + stubble reads from every side)
const BOY = { ...poolLook("ladka", 9102, 0), tall: 1, robe: "#5f7d92", robeShade: "#4a6274" }; // the hungry boy (worn, faded kurta)
const HM = 1.7 * poolScale("mazdoor");
const HB = 1.72 * poolScale("ladka");
const base = (f: number): Partial<MusafirPose> => ({ time: f / 30, step: 0, walk: 0 });
type Act = Puppet3DActor;

/** a date in the hand (puppet scale, local units): whole or a half with its pale cut face */
const DateSmall: React.FC<{ half?: boolean; r?: number }> = ({ half, r = 6 }) => (
  <g>
    <ellipse cx={0} cy={0} rx={r} ry={r * 0.6} fill="#5a2210" stroke={OUT} strokeWidth={1.4} />
    {half ? <ellipse cx={0} cy={-r * 0.12} rx={r * 0.9} ry={r * 0.28} fill="#c8884a" /> : <path d={`M ${-r * 0.6} ${-r * 0.2} Q 0 ${-r * 0.42} ${r * 0.6} ${-r * 0.2}`} stroke="#a85a30" strokeWidth={1.2} fill="none" />}
  </g>
);
const heldDate = (half: boolean) => (
  <g transform="translate(0 30)">
    <DateSmall half={half} />
  </g>
);

// ------------------------------------------------------------------ places in the hut
const LANE0: V3 = [-4.6, 0, 1.75];
const DOOR_OUT: V3 = [0.0, 0, 1.0];
const IN: V3 = [0.0, 0, -0.6];
const SIT: V3 = [KOTHRI.CHARPAI[0] + 0.15, 0, KOTHRI.CHARPAI[2] + 0.38];
const AT_IN: V3 = [-0.3, 0, -0.38]; // just inside, at the hinge side, holding the door
const BOY_AT: V3 = [0.06, 0, 0.78];
const BOY_GO: V3 = [1.7, 0, 2.4];
const shiver = (f: number, a = 1) => a * (Math.sin(f * 2.1) * 0.6 + Math.sin(f * 3.7) * 0.4);
const walkPose = (f: number, on: boolean): Partial<MusafirPose> => ({ walk: on ? 1 : 0, step: f / 5.4 });

const man = (f: number, at: V3, face: V3, p: Partial<MusafirPose>, holdF?: React.ReactNode): Act => ({ key: "man", at, face, h: HM, look: MAN, hero: true, light: "l", pose: { ...base(f), ...p }, holdF });

/** The labourer in the hut (raat, dastak, aadha). */
const manK = (f: number, talkM: number): Act | null => {
  const cold = { lean: 10, brow: -0.6, mouth: "sad" as const, eyeOpen: 0.85 };
  if (f < RA_IN) {
    const k = ik(f, R.raat[0] + 4, RA_IN);
    return man(f, mix3(LANE0, DOOR_OUT, k), norm(sub(DOOR_OUT, LANE0)), { ...walkPose(f, k < 0.98), ...cold, armF: [26, 44], armB: [-6, 14], headTilt: 8 }, heldDate(false));
  }
  if (f < RA_SIT) {
    const k = ik(f, RA_IN, RA_SIT - 4);
    const at = k < 0.45 ? mix3(DOOR_OUT, IN, k / 0.45) : mix3(IN, SIT, (k - 0.45) / 0.55);
    const to = k < 0.45 ? sub(IN, DOOR_OUT) : sub(SIT, IN);
    return man(f, at, norm(to), { ...walkPose(f, k < 0.98), ...cold, armF: [26, 44], armB: [-6, 14] }, heldDate(false));
  }
  if (f < RISE0) {
    // sitting on the edge of the charpai, the date in his fist; the knock snaps his head to the door
    const heard = ck(f, KNOCK, KNOCK + 6);
    return man(f, SIT, norm(mix3([0.2, 0, 1], [0.5, 0, 1], heard)), { ...cold, kneel: 0.55, lean: 16 - heard * 10, headTilt: lerp(18, -4, heard), armF: [44, 84], armB: [24, 30], look: heard * 0.6, eyeOpen: 0.85 + heard * 0.3, brow: lerp(-0.6, 0.3, heard) }, heldDate(false));
  }
  if (f < AT_DOOR) {
    const k = ik(f, RISE0, AT_DOOR);
    return man(f, mix3(SIT, AT_IN, k), norm(sub(AT_IN, SIT)), { ...walkPose(f, k > 0.05 && k < 0.98), ...cold, kneel: lerp(0.55, 0, ck(f, RISE0, RISE0 + 8)), armF: [40, 80], armB: [10, 14] }, heldDate(false));
  }
  // at the door: he opens it (back arm on the door), sees the boy; breaks the date; holds out half and speaks
  const toBoy = norm(sub(BOY_AT, AT_IN));
  const open = ik(f, OPEN0, OPEN1);
  const speaking = f >= M4 - 2;
  if (f < M4 - 4) return man(f, AT_IN, toBoy, { ...cold, armF: [16, 26], armB: [lerp(10, 34, open), 16], headTilt: f > N4 ? 14 : 4, brow: f > N4 ? -0.9 : 0.4, eyeOpen: f > N4 ? 0.75 : 1.1, look: f > N4 + 30 ? 0.4 : 0 }, heldDate(false));
  return man(f, AT_IN, toBoy, { ...cold, lean: 6, brow: -0.3, mouth: speaking && talkM > 0.05 ? "open" : "neutral", talk: talkM, armF: [82, 14], armB: [40, 70], headTilt: 6 }, heldDate(true));
};

const boy = (f: number, at: V3, face: V3, p: Partial<MusafirPose>, holdF?: React.ReactNode): Act => ({ key: "boy", at, face, h: HB, look: BOY, light: "l", pose: { ...base(f), ...p }, holdF });
/** The hungry boy at the door (only once the door opens), then walking away with the half in his fist. */
const boyK = (f: number, talkN: number): Act | null => {
  if (f < OPEN0 + 6) return null;
  const hug = { armF: [38, 62] as [number, number], armB: [34, 64] as [number, number] };
  if (f < R.aadha[1]) {
    const child = f >= C3 && f < N4 - 4;
    return boy(f, [BOY_AT[0] + shiver(f, 0.008), 0, BOY_AT[2]], [0, 0, -1], { ...hug, lean: 8, brow: -0.9, mouth: child && talkN > 0.05 ? "open" : "sad", talk: child ? talkN : 0, eyeOpen: 1.05, look: f > N4 ? 0.2 : 0 });
  }
  // saal: he walks off down the frozen lane, the half held to his chest
  const k = ik(f, N5 + 4, R.saal[1] - 10);
  return boy(f, mix3(BOY_AT, BOY_GO, k), norm(sub(BOY_GO, BOY_AT)), { ...walkPose(f, k > 0.01 && k < 0.99), armF: [40, 58], armB: [-8, 14], lean: 6, brow: 0.2, mouth: "neutral" }, heldDate(true));
};

/** The labourer on the Day: standing alone, afraid; turns right, left, then towards the Fire. */
const manM = (f: number, talkM: number): Act => {
  const afraid = { brow: -0.85, sweat: 0.6, mouth: "sad" as const, eyeOpen: 1.08, lean: 6 };
  if (f < R.akela[1]) return man(f, MAIDAN.MAN, [Math.sin(f / 37) * 0.08, 0, -1], { ...afraid, armF: [34 + Math.sin(f / 17) * 6, 58 + Math.sin(f / 13) * 5], armB: [28 + Math.sin(f / 19) * 5, 52], look: Math.sin(f / 23) * 0.8, headTilt: Math.sin(f / 31) * 4 });
  if (f < R.daayein[0]) return man(f, MAIDAN.MAN, [0, 0, -1], afraid);
  if (f < PAN_R) {
    // "Ya Allah… mere paas toh kuch bhi nahi": empty hands opened a little in front of him
    const say = f < N6 - 2;
    return man(f, MAIDAN.MAN, [0, 0, -1], { ...afraid, armF: [44, 30], armB: [40, 32], headTilt: 6, eyeOpen: 0.95, talk: say ? talkM : 0, mouth: say && talkM > 0.05 ? "open" : "sad" });
  }
  if (f < R.baayein[0]) {
    const k = ik(f, PAN_R - 6, PAN_R + 20);
    return man(f, MAIDAN.MAN, norm(mix3([0, 0, -1], [0.75, 0, -0.66], k)), { ...afraid, mouth: "neutral", look: 0.9 * k, headTilt: 10 * k, armF: [lerp(20, 36, k) + Math.sin(f / 15) * 4, 26], armB: [lerp(10, 30, k), 24] });
  }
  if (f < R.aag[0]) {
    const k = ik(f, R.baayein[0], R.baayein[0] + 26);
    return man(f, MAIDAN.MAN, norm(mix3([0.75, 0, -0.66], [-0.75, 0, -0.66], k)), { ...afraid, mouth: "neutral", look: lerp(0.9, -0.9, k), headTilt: 10 + Math.sin(f / 21) * 3, armF: [36 + Math.sin(f / 15) * 4, 26], armB: [30, 24] });
  }
  // the Fire ahead; then the half date between them; a warm light comes up on his face
  const warm = ik(f, DATE0, DATE1);
  return man(f, MAIDAN.MAN, [0, 0, -1], { ...afraid, brow: lerp(-0.9, -0.2, warm), sweat: lerp(0.8, 0.2, warm), eyeOpen: lerp(1.15, 1.0, warm), mouth: warm > 0.5 ? "neutral" : "sad", headTilt: lerp(-2, 12, warm), lean: lerp(6, -4, ik(f, R.aag[0], R.aag[0] + 40)) + warm * 8, armF: [lerp(lerp(18, 58, ik(f, R.aag[0], R.aag[0] + 40)), 26, warm), lerp(30, 40, warm)], armB: [lerp(lerp(8, 46, ik(f, R.aag[0], R.aag[0] + 40)), 20, warm), 30] });
};

// ------------------------------------------------------------------ camera (pan/push inside each shot, soft dips between)
type Seg = { a: number; b: number; s0: Shot; s1: Shot; focus: V3; range: number; close?: boolean; out?: number; insert?: "palm" | "hands"; track?: number; noMan?: boolean };
const M_HEAD: V3 = [0, 1.42, 0];
const K_HEAD: V3 = [AT_IN[0], 1.3, AT_IN[2]];
/** aim for face closes: a little below the head, the camera far back with a long lens (cut-outs are scaled by the
 * distance to their feet, so a near camera at head height shrinks and drops the head) */
const C_HEAD: V3 = [0, 1.3, 0];
const C_MID: V3 = [0, 1.16, 0]; // owner 2026-12-18: chest-up medium shots, not a face filling the screen
const K_MID: V3 = [AT_IN[0], 1.14, AT_IN[2]];
const SEGS: Seg[] = [
  // akela: frame 0 = his afraid face lit orange by the fire (person + problem), push in; then crane back: alone on the ash plain
  { a: 0, b: inLine(N1, R.akela[1], 0.55), s0: sh([0.3, 1.45, -3.6], C_MID, 25), s1: sh([0.22, 1.42, -3.3], C_MID, 22), focus: M_HEAD, range: 1.4, close: true },
  { a: inLine(N1, R.akela[1], 0.55), b: R.akela[1], s0: sh([0.5, 1.7, -3.0], [0, 1.2, 0], 36), s1: sh([1.1, 2.6, -6.2], [0, 0.9, 0.4], 42), focus: [0, 1, 0], range: 6 },
  // raat: the frozen lane, he walks home (tracked); inside he sits; his palm with one date
  { a: R.raat[0], b: RA_IN, s0: sh([3.3, 1.55, 3.7], [-1.6, 1.0, 1.5], 34), s1: sh([2.5, 1.5, 3.4], [0, 1.0, 1.0], 34), focus: [-1, 1, 1.4], range: 5, out: 1, track: 1.0 },
  { a: RA_IN, b: PALM0, s0: sh([1.9, 1.4, -2.9], [-0.5, 0.85, -1.0], 44), s1: sh([1.7, 1.32, -2.75], [-0.7, 0.8, -1.4], 42), focus: SIT, range: 3, track: 0.85 },
  { a: PALM0, b: R.raat[1], s0: sh([0.4, 1.0, -0.9], [-1.0, 0.55, -1.9], 34), s1: sh([0.3, 0.95, -1.0], [-1.0, 0.5, -1.95], 32), focus: SIT, range: 0.6, insert: "palm" },
  // dastak: the knock (he sits, the door shakes), he goes and opens it; the boy in the doorway over his shoulder
  { a: R.dastak[0], b: C3 + 10, s0: sh([1.85, 1.35, -2.95], [-0.4, 0.95, -0.7], 44), s1: sh([1.6, 1.3, -2.8], [-0.25, 1.0, -0.4], 42), focus: [-0.4, 1, -0.9], range: 3, track: 0.95 },
  { a: C3 + 10, b: R.dastak[1], s0: sh([0.32, 1.12, -2.75], [0.06, 0.8, 0.78], 25), s1: sh([0.26, 1.1, -2.45], [0.06, 0.8, 0.78], 23), focus: [0.06, 0.9, 0.78], range: 1.2, close: true, out: 1 },
  // aadha: his face from the boy's side (the pause), then the hands macro: break, half held out, the boy takes it
  { a: R.aadha[0], b: HANDS0, s0: sh([0.28, 1.4, 3.25], K_MID, 22), s1: sh([0.22, 1.38, 2.95], K_MID, 20), focus: K_HEAD, range: 1.2, close: true, out: 0.6 },
  { a: HANDS0, b: R.aadha[1], s0: sh([0.25, 1.15, 0.9], [-0.6, 0.8, -2.6], 40), s1: sh([0.2, 1.12, 0.75], [-0.6, 0.8, -2.6], 38), focus: [0, 1, 0.6], range: 0.3, insert: "hands", out: 0.5 },
  // saal: outside, the door closes, the boy walks away; the camera cranes up over the frozen roofs
  { a: R.saal[0], b: R.saal[1], s0: sh([1.3, 1.3, 3.7], [0.1, 1.0, 0.6], 40), s1: sh([2.2, 3.3, 4.15], [1.0, 0.5, 1.6], 48), focus: [0.5, 1, 1.2], range: 7, out: 1 },
  // daayein: "Ya Allah…" close; then a slow swing to his right: his own deeds
  { a: R.daayein[0], b: PAN_R, s0: sh([0.3, 1.45, -3.5], C_MID, 22), s1: sh([0.24, 1.43, -3.2], C_MID, 20), focus: M_HEAD, range: 1.2, close: true },
  { a: PAN_R, b: R.daayein[1], s0: sh([-1.2, 1.55, -1.7], [0.05, 1.2, 0], 34), s1: sh([-4.4, 1.7, 0.2], [2.6, 0.4, 0.7], 34), focus: [2.4, 0.3, 0.6], range: 5 },
  // baayein: the same swing on, across him, to his left: the same deeds
  { a: R.baayein[0], b: R.baayein[1], s0: sh([4.0, 1.65, 0.0], [-2.0, 0.6, 0.5], 36), s1: sh([4.5, 1.75, 0.3], [-2.6, 0.4, 0.7], 34), focus: [-2.4, 0.3, 0.6], range: 5 },
  // aag: over his shoulder at the Fire, which rises; then a low glide past him to the glowing half date
  { a: R.aag[0], b: N9, s0: sh([1.0, 1.55, 4.9], [0.2, 0.95, -6], 34), s1: sh([0.85, 1.5, 4.3], [0.15, 1.0, -6], 33), focus: [0, 1, -30], range: 40 },
  { a: N9, b: R.aag[1], s0: sh([0.9, 0.62, 0.2], [0, 0.32, -2.2], 40), s1: sh([0.22, 0.85, -0.05], [0, 0.34, -2.2], 32), focus: MAIDAN.DATE, range: 2.5, noMan: true },
  // hadith: his face, warm now in the glow; then a crane high above: one small man, a small light, the Fire
  { a: R.hadith[0], b: inLine(N10, R.hadith[1], 0.3), s0: sh([0.25, 1.4, -3.5], C_MID, 23), s1: sh([0.2, 1.4, -3.2], C_MID, 21), focus: M_HEAD, range: 1.2, close: true },
  { a: inLine(N10, R.hadith[1], 0.3), b: R.hadith[1] + 420, s0: sh([0.6, 2.2, 2.4], [0, 0.6, -2], 44), s1: sh([0.2, 8.5, 6.5], [0, 0, -6], 48), focus: [0, 0.5, -2], range: 14 },
];
const segAt = (f: number): Seg => SEGS.find((s) => f < s.b) ?? SEGS[SEGS.length - 1];
const breathe = (s: Shot, f: number): Shot => ({ ...s, pos: [s.pos[0] + Math.sin(f / 41) * 0.012, s.pos[1] + Math.sin(f / 33) * 0.01, s.pos[2]] });
const shotAt = (f: number) => {
  const s = segAt(f);
  let shot = moveShot(f, s.a, s.b, s.s0, s.s1);
  if (s.track !== undefined) {
    const c = manK(f, 0)?.at ?? s.focus;
    shot = { ...shot, at: [lerp(shot.at[0], c[0], 0.8), s.track, lerp(shot.at[2], c[2], 0.8)] };
  }
  return { seg: s, shot: breathe(shot, f), focus: s.focus, range: s.range, close: !!s.close };
};

const actorsAt = (f: number, shot: Shot, talkN = 0, talkM = 0): Act[] => {
  if (placeAt(f) === "maidan") return segAt(f).noMan ? [] : [manM(f, talkM)];
  const list: (Act | null)[] = [];
  // he is inside the hut: not drawn once the door shuts (saal), or from the lane before he gets home (walls hide nothing for cut-outs)
  if (f < R.saal[0]) list.push(manK(f, talkM));
  list.push(boyK(f, talkN));
  // from inside, the boy is drawn only when he is inside the doorway's frame
  return list.filter((a): a is Act => !!a).filter((a) => a.key !== "boy" || shot.pos[2] > 0.3 || f >= R.aadha[0] || Math.abs(shot.pos[0] - 0.06) < 1.0);
};

// ------------------------------------------------------------------ 3D world
const World: React.FC<{ f: number; so?: Shot; sharp?: boolean }> = ({ f, so, sharp }) => {
  const t = f / 30;
  const s = shotAt(f);
  const shot = so ?? s.shot;
  const p = placeAt(f);
  const actors = actorsAt(f, shot);
  const knock = f >= KNOCK && f < KNOCK + 26 ? Math.abs(Math.sin(((f - KNOCK) / 26) * Math.PI * 3)) : 0;
  const door = ik(f, OPEN0, OPEN1) * (1 - ik(f, SHUT0, SHUT1));
  const fire = f < R.aag[0] ? 0.4 : lerp(0.4, 1, ik(f, FIRE0, FIRE1));
  const date = ik(f, DATE0, DATE1);
  const mk = p === "kothri" ? actors.find((a) => a.key === "man") : undefined;
  const bk = actors.find((a) => a.key === "boy");
  return (
    <>
      <CameraRig shot={shot} />
      {p === "kothri" && <Kothri t={t} door={door} shake={knock} outside={s.seg.out ?? 0} />}
      {p === "maidan" && <Maidan t={t} fire={fire} date={date} />}
      {actors
        .filter((a) => a.at[1] < 0.05)
        .map((a) => (
          <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.24} opacity={0.38} />
        ))}
      <PostFX focus={s.focus} range={sharp ? 80 : s.range} bloom={p === "maidan" ? 0.8 : 0.65} saturation={p === "maidan" ? 0.02 : -0.06} contrast={0.14} brightness={p === "maidan" ? 0.02 : 0.03} />
    </>
  );
};

// ------------------------------------------------------------------ hands macro (2D, drawn over the blurred room)
const HAND_K = 1.22;
type P2 = [number, number];
/** A forearm from `from` (off frame) to the wrist, its sleeve ending short of the wrist, and the shared Hand on it.
 * `before` is drawn behind the hand (a date pinched in the fist), `after` on top (a date lying in the palm). */
const Arm: React.FC<{ from: P2; wrist: P2; k: number; sleeve: string; sleeveShade: string; skin: string; shade: string; mode: "open" | "fist"; thumb: number; curl?: number; before?: React.ReactNode; after?: React.ReactNode }> = ({ from, wrist, k, sleeve, sleeveShade, skin, shade, mode, thumb, curl, before, after }) => {
  const dx = wrist[0] - from[0], dy = wrist[1] - from[1];
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len;
  const nx = -uy, ny = ux;
  const s = k * HAND_K;
  const cuff: P2 = [wrist[0] - ux * 16 * s, wrist[1] - uy * 16 * s];
  const fw = 8.6 * s; // half width of the forearm at the wrist
  const sw = 15 * s; // half width of the sleeve
  const ang = (Math.atan2(uy, ux) * 180) / Math.PI - 90;
  const q = (p: P2, w: number) => `${p[0] + nx * w} ${p[1] + ny * w}`;
  const qm = (p: P2, w: number) => `${p[0] - nx * w} ${p[1] - ny * w}`;
  const lw = LINE * 0.75 * s;
  return (
    <g>
      <path d={`M ${q(cuff, fw * 1.1)} L ${q(wrist, fw)} L ${qm(wrist, fw)} L ${qm(cuff, fw * 1.1)} Z`} fill={skin} stroke={OUT} strokeWidth={lw} strokeLinejoin="round" />
      <path d={`M ${q(from, sw * 1.2)} L ${q(cuff, sw)} Q ${cuff[0] + ux * 3 * s} ${cuff[1] + uy * 3 * s} ${qm(cuff, sw)} L ${qm(from, sw * 1.2)} Z`} fill={sleeve} stroke={OUT} strokeWidth={lw} strokeLinejoin="round" />
      <path d={`M ${q(from, sw * 0.4)} L ${q(cuff, sw * 0.35)}`} stroke={sleeveShade} strokeWidth={6 * s} opacity={0.55} fill="none" strokeLinecap="round" />
      <path d={`M ${q(cuff, sw * 0.98)} L ${qm(cuff, sw * 0.98)}`} stroke={sleeveShade} strokeWidth={3 * s} opacity={0.9} />
      <g transform={`translate(${wrist[0]} ${wrist[1]}) rotate(${ang})`}>
        {before && <g transform={`scale(${s})`}>{before}</g>}
        <Hand mode={mode} skin={skin} shade={shade} thumb={thumb} k={k} curl={curl} />
        {after && <g transform={`scale(${s})`}>{after}</g>}
      </g>
    </g>
  );
};
/** A date at macro size (local units ~ hand units): whole (wrinkled skin, shine) or a half (amber flesh, the stone's groove). */
const DateBig: React.FC<{ half?: boolean; r?: number; rot?: number; glow?: number }> = ({ half, r = 6.2, rot = 0, glow = 0 }) => (
  <g transform={`rotate(${rot})`}>
    {glow > 0 && <ellipse cx={0} cy={0} rx={r * 2.4} ry={r * 1.8} fill="#ffcc70" opacity={0.25 * glow} />}
    <ellipse cx={0} cy={0} rx={r} ry={r * 0.42} fill={half ? "#6e3416" : "#7a3a18"} stroke={OUT} strokeWidth={0.7} />
    <path d={`M ${-r * 0.98} 0 Q ${-r * 1.08} ${-r * 0.06} ${-r * 0.9} ${-r * 0.14}`} stroke="#3a1a08" strokeWidth={0.6} fill="none" />
    {half ? (
      <>
        <ellipse cx={0} cy={-r * 0.04} rx={r * 0.88} ry={r * 0.3} fill="#d09a5a" stroke={OUT} strokeWidth={0.4} />
        <path d={`M ${-r * 0.62} ${-r * 0.04} L ${r * 0.62} ${-r * 0.04}`} stroke="#8a5428" strokeWidth={1.1} strokeLinecap="round" fill="none" />
        <ellipse cx={-r * 0.3} cy={-r * 0.16} rx={r * 0.25} ry={r * 0.05} fill="#f0c890" opacity={0.6} />
      </>
    ) : (
      <>
        <path d={`M ${-r * 0.7} ${-r * 0.08} Q ${-r * 0.2} ${-r * 0.28} ${r * 0.5} ${-r * 0.18}`} stroke="#a85a2c" strokeWidth={0.5} fill="none" />
        <path d={`M ${-r * 0.5} ${r * 0.16} Q 0 ${r * 0.04} ${r * 0.6} ${r * 0.14}`} stroke="#3e1606" strokeWidth={0.5} fill="none" />
        <ellipse cx={-r * 0.3} cy={-r * 0.2} rx={r * 0.32} ry={r * 0.06} fill="#e8a070" opacity={0.7} />
      </>
    )}
  </g>
);
const manArm = { sleeve: MAN.robe ?? "#8a96a8", sleeveShade: MAN.robeShade ?? "#6f7a8a", skin: MAN.skin ?? "#d39462", shade: MAN.skinShade ?? "#b47a4c" };
const boyArm = { sleeve: BOY.robe, sleeveShade: BOY.robeShade, skin: BOY.skin ?? "#a8704a", shade: BOY.skinShade ?? "#8a5838" };

/** raat: his open palm in the diya light, one date in it; a cold tremble, the fingers close a little on "bas ek". */
const PalmInsert: React.FC<{ f: number }> = ({ f }) => {
  const q = ck(f, PALM0, R.raat[1]);
  const tr0 = Math.sin(f * 1.9) * 3 + Math.sin(f * 3.1) * 2;
  const wrist: P2 = [540 + tr0, 1330 - q * 40];
  return (
    <g>
      <Arm from={[660, 2150]} wrist={wrist} k={10} {...manArm} mode="open" thumb={-1} curl={lerp(0.12, 0.45, ik(f, PALM0 + 40, R.raat[1]))} after={<g transform="translate(0 15)"><DateBig r={8} rot={8} /></g>} />
    </g>
  );
};

/** aadha: macro of his two open palms, the one date lying across them; he breaks it (the hands part, a half on each
 * palm); the right palm carries its half towards the boy, whose small open hand comes in; the half moves onto the
 * boy's palm in the same frame the hands meet, his fingers close on it and his hand goes back. */
const HandsInsert: React.FC<{ f: number }> = ({ f }) => {
  const T = R.aadha[1] - HANDS0;
  const at = (k: number) => HANDS0 + T * k;
  const tremble = Math.sin(f * 1.7) * 2.5;
  const brk = ik(f, BREAK - 4, BREAK + 8); // the hands part
  const give = ik(f, at(0.42), at(0.6)); // right palm moves towards the boy
  const reach = ik(f, at(0.48), at(0.68)); // the boy's hand comes in
  const taken = f >= at(0.7);
  const close = ik(f, at(0.7), at(0.76));
  const away = ik(f, at(0.78), at(0.98));
  const lower = ik(f, at(0.5), at(0.9));
  const K = 8.4;
  const s = K * HAND_K;
  // the hands sit above the captions (which run at ~y 1260)
  const lFrom: P2 = [-220, 1700];
  const rFrom: P2 = [1060, 1960];
  const lw: P2 = [lerp(300, 220, brk), lerp(1060, 1090, brk) + lower * 110 + tremble];
  const rw: P2 = [lerp(640, 720, brk) + give * 10, lerp(1110, 1130, brk) - give * 50 - tremble];
  // centre of a palm: 15 hand units up the arm from the wrist
  const palm = (from: P2, w: P2, d = 15): P2 => {
    const dx = w[0] - from[0], dy = w[1] - from[1];
    const l = Math.hypot(dx, dy) || 1;
    return [w[0] + (dx / l) * d * s, w[1] + (dy / l) * d * s];
  };
  const whole = brk < 0.45;
  const pl = palm(lFrom, lw), pr = palm(rFrom, rw);
  const halfL = whole ? undefined : <g transform="translate(0 15)"><DateBig half r={9} rot={180 + 12} /></g>;
  const halfR = whole || taken ? undefined : <g transform="translate(0 15)"><DateBig half r={9} rot={180 - 12} /></g>;
  // the boy's hand comes in level from the right edge, palm open, and meets the man's palm
  const boyFrom: P2 = [1460, 800];
  const bw: P2 = taken ? [lerp(980, 1300, away), lerp(770, 760, away)] : [lerp(1300, 980, reach), lerp(760, 770, reach)];
  const bk = 6.4;
  return (
    <g>
      <Arm from={lFrom} wrist={lw} k={K} {...manArm} mode="open" thumb={1} curl={0.36} after={halfL} />
      <Arm from={rFrom} wrist={rw} k={K} {...manArm} mode="open" thumb={-1} curl={taken ? 0.42 : 0.34} after={halfR} />
      {whole && (
        <g transform={`translate(${(pl[0] + pr[0]) / 2} ${(pl[1] + pr[1]) / 2 - 6}) scale(${s})`}>
          <DateBig r={10} rot={-20 + brk * 8} />
        </g>
      )}
      {(reach > 0 || taken) && (
        <Arm from={boyFrom} wrist={bw} k={bk} {...boyArm} mode="open" thumb={1} curl={taken ? lerp(0.25, 0.62, close) : lerp(0.1, 0.2, reach)} after={taken ? <g transform="translate(0 14)"><DateBig half r={9 * (K / bk)} rot={200} /></g> : undefined} />
      )}
    </g>
  );
};

const insertFade = (f: number, s: Seg) => Math.min(ck(f, s.a, s.a + 9), 1 - ck(f, s.b - 6, s.b));
const Picture: React.FC<{ f: number; so?: Shot; ctx?: SceneCtx }> = ({ f, so, ctx }) => {
  const s = shotAt(f);
  const shot = so ?? s.shot;
  const p = placeAt(f);
  const tn = ctx ? ctx.talk("narrator") : 0;
  const tm = ctx ? ctx.talk("mazdoor") : 0;
  const glow = ik(f, DATE0, DATE1);
  const light = (m: { a: Act }) => {
    if (p === "maidan") return `sepia(${(0.06 + glow * 0.06).toFixed(2)}) saturate(${(1.04 + glow * 0.06).toFixed(2)}) brightness(${(0.98 + glow * 0.06).toFixed(2)})`;
    const outside = m.a.at[2] > 0.3 || (s.seg.out ?? 0) > 0.5;
    return outside ? "saturate(0.88) brightness(0.96) hue-rotate(6deg)" : "sepia(0.07) saturate(1.02) brightness(0.99)";
  };
  const ins = !so && s.seg.insert ? insertFade(f, s.seg) : 0;
  return (
    <g>
      <g opacity={!so && s.seg.insert ? 0 : 1 - ins}>
        <Puppets3D shot={shot} actors={actorsAt(f, shot, tn, tm)} filter={light} />
      </g>
      {ins > 0 && (
        <g opacity={ins}>
          <rect x={0} y={0} width={1080} height={1920} fill="#07060a" opacity={0.42} />
          {s.seg.insert === "palm" ? <PalmInsert f={f} /> : <HandsInsert f={f} />}
        </g>
      )}
    </g>
  );
};

// ------------------------------------------------------------------ overlay: soft dips between shots, the Hadith card
const textStyle = (size: number, color = "#fff6e8"): React.CSSProperties => ({
  fontFamily: "Inter, 'DejaVu Sans', sans-serif",
  fontWeight: 900,
  fontSize: size,
  color,
  textAlign: "center",
  WebkitTextStroke: `${Math.round(size / 9)}px #0c0806`,
  paintOrder: "stroke fill",
  textShadow: "0 8px 18px rgba(0,0,0,0.6)",
});
const CUTS = SEGS.slice(1).map((s) => s.a).filter((a) => !SEGS.some((x) => x.insert && (x.a === a || x.b === a)));
const DIPS: { at: number; col: string; w: number }[] = CUTS.map((at) => ({ at, col: at === R.raat[0] || at === R.daayein[0] ? "#0a0808" : "#05060a", w: at === R.raat[0] || at === R.daayein[0] ? 9 : 6 }));
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const dipD = DIPS.reduce((b, d) => (Math.abs(f - d.at) < Math.abs(f - b.at) ? d : b));
  const dip = Math.max(0, 1 - Math.abs(f - dipD.at) / dipD.w);
  const o = interpolate(f, [END_TXT, END_TXT + 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      {f >= END_TXT && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 230, opacity: o }}>
          <div style={{ ...textStyle(lang === "en" ? 84 : 88, "#fff3d0"), maxWidth: 980, lineHeight: 1.05 }}>{tr(lang, { ur: "Aag se bacho,", en: "Save yourself from the Fire," })}</div>
          <div style={{ ...textStyle(lang === "en" ? 88 : 96, "#ffcf4a"), maxWidth: 1000, lineHeight: 1.05, marginTop: 12 }}>{tr(lang, { ur: "chahe aadhi khajoor de kar.", en: "even with half a date." })}</div>
          <div style={{ ...textStyle(30, "#fff2e8"), WebkitTextStroke: "4px #0c0806", marginTop: 22 }}>Sahih Bukhari 7512 · Sahih Muslim 1016</div>
        </AbsoluteFill>
      )}
      {dip > 0 && <AbsoluteFill style={{ background: dipD.col, opacity: io(dip) * 0.9 }} />}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (real CC0 recordings)
const sfx = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const SFX: FilmVisuals["sfx"] = [
  sfx("storm-wind.mp3", 0, 0.1, R.akela[1]),
  sfx("fire-crackle.mp3", 0, 0.08, R.akela[1]),
  sfx("heartbeat-slow.mp3", 6, 0.16, R.akela[1] - 10),
  sfx("breeze.mp3", R.raat[0], 0.2, R.saal[1]),
  sfx("night-dogs.mp3", R.raat[0] + 20, 0.06, RA_IN),
  sfx("steps-mud.mp3", R.raat[0] + 8, 0.12, RA_IN),
  sfx("latch.mp3", RA_IN, 0.12),
  sfx("cloth.mp3", RA_SIT - 6, 0.14),
  sfx("wood-knock.mp3", KNOCK, 0.32),
  sfx("cloth.mp3", RISE0, 0.12),
  sfx("door.mp3", OPEN0, 0.22),
  sfx("breath-sigh.mp3", N4 + 10, 0.12),
  sfx("paper.mp3", BREAK, 0.12),
  sfx("door.mp3", SHUT0, 0.16),
  sfx("steps-mud.mp3", N5 + 6, 0.08, R.saal[1] - 10),
  sfx("rumble.mp3", R.daayein[0], 0.12, R.hadith[1]),
  sfx("fire-crackle.mp3", R.daayein[0], 0.1, R.aag[0]),
  sfx("whisper.mp3", M6 + 4, 0.05, N6),
  sfx("heartbeat-slow.mp3", PAN_R, 0.18, R.aag[0] + 20),
  sfx("fire-crackle.mp3", FIRE0, 0.24, R.hadith[1] + 200),
  sfx("magic-shimmer.mp3", DATE0, 0.14),
];

// ------------------------------------------------------------------ cover frames (the film.json cover block uses these)
export const COVER_TOP = 40; // his afraid face on the Day
export const COVER_BOTTOM = DATE1 + 4; // the half date glowing before the Fire
const thumbText = (size: number, color: string, stroke = 18): React.CSSProperties => ({
  fontFamily: "'DejaVu Sans', Inter, sans-serif",
  fontWeight: 900,
  fontSize: size,
  lineHeight: 1.0,
  color,
  textAlign: "center",
  textTransform: "uppercase",
  WebkitTextStroke: `${stroke}px #0c0806`,
  paintOrder: "stroke fill",
  textShadow: "0 12px 26px rgba(0,0,0,0.7)",
  letterSpacing: -1,
});
const ThumbCard: React.FC<{ lang: Lang }> = ({ lang }) => (
  <AbsoluteFill style={{ background: "#0a0808" }}>
    <World3D w={1080} h={1920}>
      <World f={COVER_BOTTOM} sharp />
    </World3D>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
      <Picture f={COVER_BOTTOM} />
    </svg>
    <div style={{ position: "absolute", top: 1240, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", transform: "rotate(-2deg)" }}>
      <div style={{ ...thumbText(92, "#ffffff", 13), whiteSpace: "nowrap" }}>{lang === "en" ? "Only half" : "Sirf aadhi"}</div>
      <div style={{ ...thumbText(104, "#ffd83a", 16), marginTop: 12, whiteSpace: "nowrap" }}>{lang === "en" ? "a date?!" : "khajoor?!"}</div>
    </div>
  </AbsoluteFill>
);

// ------------------------------------------------------------------ scenes
type SceneId = "akela" | "raat" | "dastak" | "aadha" | "saal" | "daayein" | "baayein" | "aag" | "hadith";
const scene = (id: SceneId, beats: number[]): SceneVisual => ({
  nominal: [R[id][0], R[id][1]],
  beats,
  world: (f) => <World f={f} />,
  render: (f, ctx) => <Picture f={f} ctx={ctx} />,
});

const HUT_SOLIDS: [number, number, number, number, number, number][] = [
  [-2.55, 2.55, 0, 2.5, -3.55, -3.3],
  [-2.55, -2.3, 0, 2.5, -3.3, 0.25],
  [2.3, 2.55, 0, 2.5, -3.3, 0.25],
  [-2.55, -0.45, 0, 2.5, 0, 0.25],
  [0.45, 2.55, 0, 2.5, 0, 0.25],
  [-11, 11, 0, 2.6, 4.4, 4.8],
];

export const aadhiKhajoorVisuals: FilmVisuals = {
  scenes: {
    akela: scene("akela", [N1]),
    raat: scene("raat", [N2]),
    dastak: scene("dastak", [N3, C3]),
    aadha: scene("aadha", [N4, M4]),
    saal: scene("saal", [N5]),
    daayein: scene("daayein", [M6, N6]),
    baayein: scene("baayein", [N7]),
    aag: scene("aag", [N8, N9]),
    hadith: scene("hadith", [N10]),
  },
  sfx: SFX,
  thumbnails: [ThumbCard],
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
  inspect: (f: number, _ctx: SceneCtx) => {
    const s = shotAt(f);
    const a = s.seg.insert ? [] : actorsAt(f, s.shot);
    return {
      closeUp: s.close || !!s.seg.insert,
      shot: s.shot,
      actors: a.map((x) => ({ key: x.key, at: x.at, h: x.pose.kneel ? x.h * (1 - 0.38 * (x.pose.kneel ?? 0)) : x.h, face: x.face })),
      solids: placeAt(f) === "kothri" ? HUT_SOLIDS : [],
    };
  },
};
/** for scripts/debugging: the cut-outs and the shot at a nominal frame */
export const aadhiKhajoorDebug = (f: number) => {
  const s = shotAt(f);
  return { shot: s.shot, actors: actorsAt(f, s.shot) };
};
