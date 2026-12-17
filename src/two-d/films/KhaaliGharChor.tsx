// Khaali Ghar ka Chor (khaali-ghar-ka-chor, Short 9:16, hybrid 3D): a thief breaks into a poor house at midnight,
// finds nothing, and a voice from the dark corner offers him the Hereafter instead; he makes wudu, prays till dawn,
// and at Fajr the owner says "he came to rob us… we robbed him". The house was Malik bin Dinar's.
// (A well-known waqia: Ibn al-Jawzi, al-Mawa'iz wal-Majalis.)
// Look (new, LOOKS-LOG): KhaaliGhar3D: Ghar (mud-and-reed Basra compound, MILK-WHITE moon in a deep palm-green night,
// moon shaft through the smoke hole, turning lilac before dawn) and Masjid (mud-brick Basra mosque at PEARL Fajr).
// Islamic rules: Malik bin Dinar is a revered wali: shown ONLY FROM BEHIND (view "back"), dimmed in the dark until the
// masjid, and never drawn when the camera is in front of him. The thief is followed the whole film (normal face).
// Nominal frames = the Urdu voice (KhaaliGharChorClock.ts).

import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx, type SceneVisual } from "../film/types";
import { CameraRig, moveShot, PostFX, Blob, World3D, type Shot, type V3 } from "../../three-d/library/World3D";
import { Ghar, GHAR, Masjid, MASJID } from "../../three-d/library/KhaaliGhar3D";
import { Puppets3D, type Puppet3DActor } from "../library/Puppet3D";
import { PlateImage } from "../library/Plate";
import { worldFrame } from "../library/AnimWorld";
import type { MusafirPose } from "../Musafir";
import { poolLook, poolScale } from "../library/LookPool";
import { L, R } from "./KhaaliGharChorClock";

// ------------------------------------------------------------------ clock
const K0 = L["kooda#0"];
const T0 = L["talaash#0"];
const A0 = L["awaaz#0"], A1 = L["awaaz#1"], A2 = L["awaaz#2"];
const S0 = L["sawaal#0"], S1 = L["sawaal#1"], S2 = L["sawaal#2"];
const J0 = L["sajda#0"];
const F0 = L["fajr#0"], F1 = L["fajr#1"];
const N0 = L["naam#0"];
const DROP = K0 + 52; // he drops off the wall into the yard
const MAT0 = T0 + 2, MAT1 = T0 + 16; // the mat corner comes up
const GO0 = T0 + 22, GO1 = T0 + 46; // he creeps to the matka
const LID0 = T0 + 48, LID1 = T0 + 60; // the lid comes off
const EMPTY = T0 + 64; // nothing
const FREEZE = A1 - 14; // "awaaz aayi": he stops dead
const KAISE_END = Math.max(S1 + 22, S2 + 14); // the close-up holds into the start of Malik's next line
const END_TXT = N0 + 56;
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
type Place = "ghar" | "masjid";
const placeAt = (f: number): Place => (f < R.fajr[0] ? "ghar" : "masjid");

// ------------------------------------------------------------------ people (Look pool, films/look-pool-log.json)
const CHOR = { ...poolLook("naujawan", 8701, 1), tall: 1 }; // the thief: followed the whole film
const MALIK = { ...poolLook("mazdoor", 8704, 1), tall: 1 }; // Malik bin Dinar: ONLY from behind
const P1 = { ...poolLook("pardesi", 8702, 0), tall: 1 };
const P2 = { ...poolLook("kisan", 8703, 2), tall: 1 };
const P3 = { ...poolLook("dukaandaar", 8705, 2), tall: 1 };
const HC = 1.78 * poolScale("naujawan");
const HM = 1.74 * poolScale("mazdoor");
const base = (f: number): Partial<MusafirPose> => ({ time: f / 30, step: 0, walk: 0 });
type Act = Puppet3DActor;

// ------------------------------------------------------------------ the thief's path in the house
const WALL_TOP: V3 = [1.4, 2.4, 4.8];
const LAND: V3 = [1.35, 0, 4.05];
const DOOR_OUT: V3 = [0.12, 0, 0.5];
const IN: V3 = [0.2, 0, -0.45];
const MAT_SPOT: V3 = [0.32, 0, -0.42]; // he crouches at the near edge of the mat
const MATKA_SPOT: V3 = [GHAR.MATKA[0] - 0.5, 0, GHAR.MATKA[2] + 0.52];
const STOP: V3 = [0.75, 0, -0.95]; // where the voice stops him
const BASIN_SPOT: V3 = [-0.55, 0, -1.38];
const SAJDA_SPOT: V3 = [0.35, 0, -0.5];
const MALIK_AT = GHAR.MALIK;
const toMalik = norm(sub(MALIK_AT, STOP));
const toChor = norm(sub(STOP, MALIK_AT));

const chor = (f: number, at: V3, face: V3, p: Partial<MusafirPose>): Act => ({ key: "chor", at, face, h: HC, look: CHOR, hero: true, pose: { ...base(f), ...p } });
const walkPose = (f: number, k: number): Partial<MusafirPose> => ({ walk: k > 0.01 && k < 0.99 ? 1 : 0, step: f / 4.6, armF: [16, 18], armB: [-10, 14] });

const chorGhar = (f: number): Act => {
  // 1. crouched on the wall top against the moon, looking round, then dropping into the yard
  if (f < DROP) {
    const peek = Math.sin(f / 9) * 0.5;
    return chor(f, WALL_TOP, [peek * 0.4, 0, -1], { kneel: 1, lean: 22, headTilt: f < 30 ? -4 : 12, look: f < 30 ? 0.8 : 0.1, brow: -0.5, sweat: 0.5, eyeOpen: 1.1, armF: [14, 8], armB: [12, 10] }); // hands pressed on his knees, fingers spread (not fists glued to the chest)
  }
  if (f < DROP + 12) {
    const k = ik(f, DROP, DROP + 12);
    return chor(f, [lerp(WALL_TOP[0], LAND[0], k), lerp(WALL_TOP[1], 0, k * k), lerp(WALL_TOP[2], LAND[2], k)], [0, 0, -1], { kneel: 0.4, lean: 12, armF: [120, 30], armB: [110, 30], brow: -0.5 });
  }
  const W0 = DROP + 26;
  const W1 = R.kooda[1] - 30;
  if (f < W0) return chor(f, LAND, [0, 0, -1], { kneel: lerp(1, 0, ik(f, DROP + 12, W0)), lean: 18, look: 0.6, brow: -0.5, sweat: 0.5, armF: [40, 40], armB: [30, 40] });
  if (f < R.kooda[1]) {
    const k1 = ik(f, W0, W1);
    const k2 = ik(f, W1, R.kooda[1]);
    const at = k2 > 0 ? mix3(DOOR_OUT, IN, k2) : mix3(LAND, DOOR_OUT, k1);
    return chor(f, at, norm(k2 > 0 ? sub(IN, DOOR_OUT) : sub(DOOR_OUT, LAND)), { ...walkPose(f, k2 > 0 ? k2 : k1), lean: 10, brow: -0.4, headTilt: 4, armF: k2 > 0 ? [96, 30] : [16, 18] });
  }
  // 2. the search: the mat, then the matka (its lid comes off), nothing at all
  if (f < GO0) {
    const at = mix3(IN, MAT_SPOT, ik(f, R.talaash[0], R.talaash[0] + 8));
    const lift = ik(f, MAT0, MAT1);
    return chor(f, at, [0, 0, -1], { kneel: 1, lean: 24 + lift * 6, headTilt: 18, brow: -0.4, armF: [lerp(30, 70, lift), 30], armB: [lerp(26, 62, lift), 34], look: 0, eyeOpen: 1.05 });
  }
  if (f < GO1) {
    const k = ik(f, GO0 + 4, GO1);
    return chor(f, mix3(MAT_SPOT, MATKA_SPOT, k), norm(sub(MATKA_SPOT, MAT_SPOT)), { ...walkPose(f, k), kneel: lerp(1, 0, ik(f, GO0, GO0 + 8)), lean: 16, brow: -0.4 });
  }
  if (f < A0 + 8) {
    const open = ik(f, LID0, LID1);
    const empty = f > EMPTY;
    return chor(f, MATKA_SPOT, [0.6, 0, -0.62], {
      lean: 26 - (empty ? 18 : 0),
      headTilt: empty ? -4 : 20,
      armF: [lerp(40, 96, open), 24],
      armB: [lerp(30, 70, open), 30],
      brow: empty ? 0.5 : -0.4,
      mouth: empty ? "open" : "neutral",
      look: empty ? 0.9 : 0,
      eyeOpen: empty ? 1.15 : 1,
    });
  }
  // 3. he turns to go: a voice from the dark stops him; he spins towards the corner
  if (f < A1 + 4) {
    const k = ik(f, A0 + 8, Math.min(FREEZE, A0 + 64));
    return chor(f, mix3(MATKA_SPOT, STOP, k), norm(sub(STOP, MATKA_SPOT)), { ...walkPose(f, k), lean: 8, brow: f > FREEZE ? 0.7 : -0.3, eyeOpen: f > FREEZE ? 1.2 : 1, look: f > FREEZE ? 1 : 0, mouth: "neutral" });
  }
  if (f < S2 + 30) {
    const turn = ik(f, A1 + 4, A1 + 16);
    const face = norm(mix3(norm(sub(STOP, MATKA_SPOT)), toMalik, turn));
    const kaise = f >= S1 - 2 && f < S1 + 22;
    return chor(f, STOP, face, {
      brow: f > A2 - 4 ? -0.7 : 0.6,
      sweat: f > A2 - 4 ? 1 : 0.4,
      eyeOpen: 1.2,
      look: 0,
      headTilt: f > S0 + 90 ? 6 : 0,
      armF: [lerp(20, 34, turn), 22],
      armB: [lerp(-10, 20, turn), 20],
      talk: kaise ? 0.4 + 0.45 * Math.abs(Math.sin(f / 2.3)) : 0,
      mouth: kaise ? "open" : f > S0 + 90 ? "sad" : "neutral",
    });
  }
  // 4. a nod, to the basin: wudu with shaking hands
  if (f < J0 + 58) {
    const nod = f < S2 + 50 ? ik(f, S2 + 30, S2 + 40) - ik(f, S2 + 40, S2 + 50) : 0;
    const go = ik(f, R.sawaal[1] - 34, R.sawaal[1] - 2);
    if (go <= 0) return chor(f, STOP, toMalik, { headTilt: 6 + nod * 16, brow: 0.3, sweat: 0.6, mouth: "sad" });
    if (go < 1) return chor(f, mix3(STOP, BASIN_SPOT, go), norm(sub(BASIN_SPOT, STOP)), { ...walkPose(f, go), headTilt: 10 });
    const sh0 = Math.sin(f / 1.6) * 6; // the shaking hands
    const scoop = Math.sin(f / 7) * 0.5 + 0.5;
    return chor(f, BASIN_SPOT, [0, 0, -1], { kneel: 1, lean: 22, headTilt: 16, armF: [lerp(40, 110, scoop) + sh0, 34], armB: [lerp(36, 104, scoop) - sh0, 36], brow: 0.5, mouth: "sad", eyeOpen: 0.8 });
  }
  // 5. sajda on the same mat he searched, till dawn
  const down = ik(f, J0 + 64, J0 + 90);
  return chor(f, SAJDA_SPOT, [0, 0, -1], { kneel: 1, lean: 8 + down * 56, headTilt: 10 + down * 12, armF: [lerp(20, 70, down), 30], armB: [lerp(18, 66, down), 30], eyeOpen: 0, mouth: "sad" });
};

/** Malik bin Dinar in his dark corner: praying towards the qibla, then turned towards the thief while he speaks,
 * then back to the qibla. Always view "back"; the caller drops him whenever the camera is in front of him. */
const malikGhar = (f: number): Act => {
  const toward = ik(f, A0 + 20, A1 - 6) * (1 - ik(f, R.sawaal[1] - 10, J0 + 20));
  const face = norm(mix3([0, 0, -1], toChor, toward));
  const speaking = (f >= A1 && f < A2 - 4) || (f >= S0 && f < S1 - 2) || (f >= S2 && f < R.sawaal[1] - 4);
  const offer = ik(f, S0 + 60, S0 + 80) * (1 - ik(f, S1 - 6, S1 + 4)) + ik(f, S2 + 4, S2 + 20) * (1 - ik(f, R.sawaal[1] - 20, R.sawaal[1]));
  const prayer = 1 - toward;
  return {
    key: "malik",
    at: MALIK_AT,
    face,
    h: HM,
    look: MALIK,
    view: "back",
    pose: { ...base(f), kneel: 1, lean: 6 + prayer * 8, headTilt: 6 + prayer * 8, armF: [lerp(24, 92, offer), lerp(40, 20, offer)], armB: [22, 40], talk: speaking ? 0.3 : 0 },
  };
};

// ------------------------------------------------------------------ the masjid
// they walk in from the courtyard side by side; the people sitting near the qibla turn round and stare
const WALK_IN0: V3 = [0, 0, 4.2];
const WALK_IN1: V3 = [0, 0, -2.6];
const pairAt = (f: number) => mix3(WALK_IN0, WALK_IN1, ik(f, R.fajr[0], F1 - 10));
const SAFF_Z = -6.1;
const masjidActors = (f: number): Act[] => {
  const saff = f >= R.naam[0];
  if (saff) {
    // all in one row, standing for Fajr, seen from behind
    const row = (key: string, x: number, look: typeof CHOR, h: number, back = false): Act => ({ key, at: [x, 0, SAFF_Z], face: [0, 0, -1], h, look, ...(back ? { view: "back" as const } : {}), pose: { ...base(f), armF: [30, 50], armB: [28, 52], headTilt: 8 } });
    return [row("p1", -1.24, P1, 1.78 * poolScale("pardesi")), row("malik", -0.62, MALIK, HM, true), { ...row("chor", 0.0, CHOR, HC), hero: true }, row("p2", 0.62, P2, 1.76 * poolScale("kisan")), row("p3", 1.24, P3, 1.75 * poolScale("dukaandaar"))];
  }
  const c = pairAt(f);
  const k = ik(f, R.fajr[0], F1 - 10);
  const walking = k > 0.01 && k < 0.99;
  const turn = ik(f, F0 + 24, F0 + 44);
  const whisper = f >= F0 + 50 && f < F1 + 20;
  const gesture = ik(f, F1 + 30, F1 + 46);
  const sitter = (key: string, at: V3, look: typeof CHOR, h: number, side: number, p: Partial<MusafirPose> = {}): Act => ({
    key,
    at,
    face: norm(mix3([0, 0, -1], norm(sub(c, at)), turn)),
    h,
    look,
    pose: { ...base(f), kneel: 1, lean: 6, headTilt: 4, armF: [30, 50], armB: [28, 52], brow: turn > 0.5 ? 0.6 : 0, eyeOpen: turn > 0.5 ? 1.15 : 0.9, look: turn * side * 0.4, ...p },
  });
  return [
    { key: "malik", at: [c[0] - 0.36, 0, c[2] - 0.1], face: [0, 0, -1], h: HM, look: MALIK, view: "back", pose: { ...base(f), ...walkPose(f, k), armF: walking ? [16, 18] : [lerp(16, 64, gesture), lerp(18, 30, gesture)], armB: [-8, 14], headTilt: 2, talk: f >= F1 && f < R.fajr[1] - 4 ? 0.3 : 0 } },
    chor(f, [c[0] + 0.36, 0, c[2]], [0, 0, -1], { ...walkPose(f, k), headTilt: 14, lean: 4, armF: [10, 14], armB: [-6, 12] }),
    sitter("p1", [-1.7, 0, -5.5], P1, 1.78 * poolScale("pardesi"), 1, { talk: whisper && f % 40 < 20 ? 0.3 : 0, mouth: f > F1 + 60 ? "smile" : "neutral" }),
    sitter("p2", [0.55, 0, -5.8], P2, 1.76 * poolScale("kisan"), -1, { talk: whisper && f % 40 >= 20 ? 0.3 : 0, lean: whisper ? 14 : 6, mouth: f > F1 + 60 ? "smile" : "open" }),
    sitter("p3", [2.4, 0, -5.4], P3, 1.75 * poolScale("dukaandaar"), -1, { mouth: f > F1 + 60 ? "smile" : "neutral" }),
  ];
};

// ------------------------------------------------------------------ camera (one move per shot)
type Seg = { a: number; b: number; s0: Shot; s1: Shot; focus: V3; range: number; close?: boolean; track?: number };
// frame 0: low in the yard, looking up at the thief crouched on the wall top, his tense face against the milk-white moon
const W_A = sh([0.4, 0.6, 0.2], [1.4, 3.05, 4.8], 32);
const W_B = sh([0.45, 0.65, 0.55], [1.4, 3.0, 4.78], 33);
// he lands in the yard and creeps to the doorway
const Y_A = sh([-2.2, 1.3, 3.2], [1.3, 0.9, 3.95], 42);
const Y_B = sh([-2.0, 1.4, 2.6], [0.3, 1.05, 0.7], 44);
// the mat in the moon shaft (from the left side of the room)
const M_A = sh([-2.25, 1.25, -0.55], [0.3, 0.5, -0.55], 40);
const M_B = sh([-1.95, 1.0, -0.6], [0.4, 0.5, -0.7], 36);
// the matka
const P_A = sh([-0.6, 1.2, -3.3], [1.55, 0.75, -1.85], 42);
const P_B = sh([-0.35, 1.1, -3.35], [1.6, 0.8, -1.9], 37);
// the doorway: he walks back towards us and freezes
const D_A = sh([0.15, 1.4, 1.7], [1.1, 1.05, -1.6], 40);
const D_B = sh([0.1, 1.45, 1.55], [0.75, 1.15, -1.1], 40);
// over Malik's shoulder from his dark corner (he is between the camera and the thief, seen only from behind)
const O_A = sh([-2.55, 1.45, -4.05], [0.6, 1.05, -1.0], 50);
const O_B = sh([-2.45, 1.4, -3.95], [0.65, 1.1, -1.0], 46);
const O2_A = sh([-2.5, 1.3, -4.0], [0.7, 1.2, -0.95], 40);
const O2_B = sh([-2.4, 1.28, -3.9], [0.72, 1.25, -0.95], 34);
const O3_A = sh([-2.55, 2.25, -4.05], [0.5, 0.75, -1.0], 46);
const O3_B = sh([-2.35, 2.15, -3.9], [0.2, 0.65, -1.35], 44);
// the thief's face, long lens from Malik's side (Malik is behind this camera, so never in it)
const C_HEAD: V3 = [STOP[0], 1.48, STOP[2]];
const camFront = (d: number, y: number, side: number): V3 => [STOP[0] + toMalik[0] * d - toMalik[2] * side, y, STOP[2] + toMalik[2] * d + toMalik[0] * side];
const C_A = sh(camFront(2.7, 1.52, 0.25), C_HEAD, 19);
const C_B = sh(camFront(2.6, 1.5, 0.2), C_HEAD, 17);
// wudu at the basin, low from the side
const B_A = sh([2.3, 0.9, -1.6], [-0.55, 0.5, -1.62], 34);
const B_B = sh([2.15, 0.85, -1.65], [-0.55, 0.5, -1.62], 31);
// sajda: from the side, craning up above him while the shaft turns from moon-milk to lilac
const J_A = sh([2.45, 1.0, -0.55], [0.35, 0.35, -0.75], 40);
const J_B = sh([2.35, 2.25, -0.9], [0.4, 0.2, -0.8], 44);
// the masjid: behind the two walking in; the people turning; behind them while Malik speaks; the saff crane
const Q_A = sh([0.0, 1.55, 8.2], [0, 1.1, -3], 46);
const Q_B = sh([0.0, 1.55, 4.7], [0, 1.15, -5], 44);
const X_A = sh([4.2, 1.0, -3.4], [-0.95, 0.75, -6.0], 33);
const X_B = sh([4.0, 1.0, -3.6], [-0.95, 0.75, -6.0], 30);
const Z_A = sh([-0.6, 1.6, 2.6], [0.15, 1.15, -5.0], 38);
const Z_B = sh([-0.45, 1.55, 1.8], [0.25, 1.15, -5.0], 36);
const U_A = sh([0.0, 1.5, -0.2], [0, 1.2, -8], 48);
const U_B = sh([0.0, 3.25, 1.2], [0, 0.6, -7], 48);
const SEGS: Seg[] = [
  { a: 0, b: DROP + 8, s0: W_A, s1: W_B, focus: WALL_TOP, range: 5 },
  { a: DROP + 8, b: R.kooda[1], s0: Y_A, s1: Y_B, focus: [0.6, 1, 2], range: 5, track: 1.0 },
  { a: R.kooda[1], b: GO0, s0: M_A, s1: M_B, focus: [0.35, 0.5, -0.8], range: 3 },
  { a: GO0, b: R.talaash[1], s0: P_A, s1: P_B, focus: MATKA_SPOT, range: 3 },
  { a: R.talaash[1], b: A1 - 2, s0: D_A, s1: D_B, focus: STOP, range: 3 },
  { a: A1 - 2, b: A2 - 2, s0: O_A, s1: O_B, focus: STOP, range: 4 },
  { a: A2 - 2, b: S0 - 2, s0: C_A, s1: C_B, focus: C_HEAD, range: 1.5, close: true },
  { a: S0 - 2, b: S1 - 3, s0: O2_A, s1: O2_B, focus: STOP, range: 4 },
  { a: S1 - 3, b: KAISE_END, s0: C_B, s1: C_A, focus: C_HEAD, range: 1.5, close: true },
  { a: KAISE_END, b: R.sawaal[1], s0: O3_A, s1: O3_B, focus: STOP, range: 4 },
  { a: R.sawaal[1], b: J0 + 58, s0: B_A, s1: B_B, focus: BASIN_SPOT, range: 2.5 },
  { a: J0 + 58, b: R.sajda[1], s0: J_A, s1: J_B, focus: SAJDA_SPOT, range: 3 },
  { a: R.fajr[0], b: F0 + 50, s0: Q_A, s1: Q_B, focus: [0, 1, -1], range: 8 },
  { a: F0 + 50, b: F1 - 3, s0: X_A, s1: X_B, focus: [0.5, 0.8, -5.7], range: 3 },
  { a: F1 - 3, b: R.fajr[1], s0: Z_A, s1: Z_B, focus: WALK_IN1, range: 6 },
  { a: R.naam[0], b: R.naam[1] + 200, s0: U_A, s1: U_B, focus: [0, 1, SAFF_Z], range: 8 },
];
const segAt = (f: number): Seg => SEGS.find((s) => f < s.b) ?? SEGS[SEGS.length - 1];
const breathe = (s: Shot, f: number): Shot => ({ ...s, pos: [s.pos[0] + Math.sin(f / 41) * 0.012, s.pos[1] + Math.sin(f / 33) * 0.01, s.pos[2]] });
const shotAt = (f: number) => {
  const s = segAt(f);
  let shot = moveShot(f, s.a, s.b, s.s0, s.s1);
  // a hand-held follow: the camera keeps the thief centred while he moves
  if (s.track !== undefined) {
    const c = chorGhar(f).at;
    shot = { ...shot, at: [c[0], s.track, c[2]] };
  }
  return { shot: breathe(shot, f), focus: s.track !== undefined ? chorGhar(f).at : s.focus, range: s.range, close: !!s.close };
};

/** Never show Malik's face: drop him whenever the camera is on his front side. */
const behindHim = (shot: Shot, a: Act) => (shot.pos[0] - a.at[0]) * a.face[0] + (shot.pos[2] - a.at[2]) * a.face[2] < -0.05;
const actorsAt = (f: number, shot: Shot): Act[] => {
  // Malik is drawn only when the camera is inside his room (the cut-outs are not hidden by the 3D walls)
  const list = placeAt(f) === "ghar" ? (shot.pos[2] < GHAR.Z_FRONT ? [chorGhar(f), malikGhar(f)] : [chorGhar(f)]) : masjidActors(f);
  return list.filter((a) => a.key !== "malik" || behindHim(shot, a));
};

// ------------------------------------------------------------------ 3D world
const World: React.FC<{ f: number; so?: Shot; sharp?: boolean }> = ({ f, so, sharp }) => {
  const t = f / 30;
  const s = shotAt(f);
  const shot = so ?? s.shot;
  const p = placeAt(f);
  const actors = actorsAt(f, shot);
  return (
    <>
      <CameraRig shot={shot} />
      {p === "ghar" && (
        <Ghar
          t={t}
          mat={ik(f, MAT0, MAT1)}
          lid={ik(f, LID0, LID1)}
          ripple={f >= J0 && f < J0 + 62 ? 1 : 0}
          dawn={ik(f, J0 + 70, R.sajda[1] + 4)}
        />
      )}
      {p === "masjid" && <Masjid t={t} light={ck(f, R.fajr[0], R.naam[1] + 120)} />}
      {actors
        .filter((a) => a.at[1] < 0.05)
        .map((a) => (
          <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.24} opacity={p === "ghar" ? 0.4 : 0.28} />
        ))}
      <PostFX focus={s.focus} range={sharp ? 80 : s.range} bloom={p === "ghar" ? 0.7 : 0.55} saturation={p === "ghar" ? 0.04 : -0.04} contrast={0.12} brightness={p === "ghar" ? 0.04 : 0.02} />
    </>
  );
};

const Picture: React.FC<{ f: number; so?: Shot }> = ({ f, so }) => {
  const s = so ?? shotAt(f).shot;
  const p = placeAt(f);
  const moonlit = (m: { a: Act }) => {
    if (p === "masjid") return m.a.key === "malik" ? "brightness(0.9) saturate(0.85)" : "saturate(0.92) brightness(1.02)";
    // Malik sits in the dark corner: only his outline
    if (m.a.key === "malik") return "brightness(0.5) saturate(0.5) hue-rotate(40deg)";
    const dawn = ik(f, J0 + 70, R.sajda[1]);
    return `saturate(${(0.82 + dawn * 0.1).toFixed(2)}) brightness(${(0.9 + dawn * 0.06).toFixed(2)}) hue-rotate(${Math.round(18 - dawn * 30)}deg)`;
  };
  return <Puppets3D shot={s} actors={actorsAt(f, s)} filter={moonlit} />;
};

// ------------------------------------------------------------------ overlay
const textStyle = (size: number, color = "#f2fff4"): React.CSSProperties => ({
  fontFamily: "Inter, 'DejaVu Sans', sans-serif",
  fontWeight: 900,
  fontSize: size,
  color,
  textAlign: "center",
  WebkitTextStroke: `${Math.round(size / 9)}px #08100e`,
  paintOrder: "stroke fill",
  textShadow: "0 8px 18px rgba(0,0,0,0.55)",
});
const DIPS: { at: number; col: string; w: number }[] = [
  { at: R.kooda[1], col: "#030a08", w: 6 },
  { at: R.sawaal[1], col: "#030a08", w: 6 },
  { at: R.fajr[0], col: "#f4e6ee", w: 10 },
  { at: R.naam[0], col: "#f4e6ee", w: 6 },
];
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const dipD = DIPS.reduce((b, d) => (Math.abs(f - d.at) < Math.abs(f - b.at) ? d : b));
  const dip = Math.max(0, 1 - Math.abs(f - dipD.at) / dipD.w);
  const o = interpolate(f, [END_TXT, END_TXT + 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      {f >= END_TXT && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 200, opacity: o }}>
          <div style={{ ...textStyle(96, "#fff3c4"), maxWidth: 1000, lineHeight: 1.05 }}>{tr(lang, { ur: "Lootne aaya tha…", en: "He came to rob…" })}</div>
          <div style={{ ...textStyle(110, "#ffd84a"), maxWidth: 1000, lineHeight: 1.05, marginTop: 10 }}>{tr(lang, { ur: "lut gaya.", en: "and was robbed." })}</div>
          <div style={{ ...textStyle(28, "#f6f0ff"), WebkitTextStroke: "4px #08100e", marginTop: 20, maxWidth: 940 }}>Ibn al-Jawzi · al-Mawa'iz wal-Majalis</div>
        </AbsoluteFill>
      )}
      {dip > 0 && <AbsoluteFill style={{ background: dipD.col, opacity: io(dip) }} />}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (real CC0 recordings)
const sfx = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const SFX: FilmVisuals["sfx"] = [
  sfx("breeze.mp3", 0, 0.16, R.kooda[1]),
  sfx("night-dogs.mp3", 12, 0.07, DROP + 40),
  sfx("heartbeat-slow.mp3", 4, 0.16, DROP),
  sfx("cloth.mp3", DROP - 4, 0.16),
  sfx("sand-thud.mp3", DROP + 10, 0.22),
  sfx("steps-mud.mp3", DROP + 28, 0.12, R.kooda[1] - 6),
  sfx("cloth.mp3", R.kooda[1] - 24, 0.14),
  sfx("cloth.mp3", T0 + 8, 0.16),
  sfx("owl.mp3", T0 + 40, 0.07),
  sfx("steps-mud.mp3", T0 + 70, 0.1, T0 + 96),
  sfx("steps-mud.mp3", A0 + 6, 0.11, FREEZE),
  sfx("heartbeat-slow.mp3", FREEZE, 0.24, S0 + 40),
  sfx("breath-sigh.mp3", A2 + 6, 0.14),
  sfx("whisper.mp3", R.sawaal[1] - 30, 0.05, J0),
  sfx("breath-sigh.mp3", J0 + 40, 0.12),
  sfx("cloth.mp3", J0 + 80, 0.14),
  sfx("birds.mp3", J0 + 100, 0.1, R.sajda[1]),
  sfx("birds.mp3", R.fajr[0], 0.12, R.naam[1] + 200),
  sfx("steps-mud.mp3", R.fajr[0] + 6, 0.12, F1 - 10),
  sfx("whisper.mp3", F0 + 50, 0.12, F1),
  sfx("magic-shimmer.mp3", END_TXT, 0.12),
];

// ------------------------------------------------------------------ cover: the thief on the wall under the moon
const thumbText = (size: number, color: string, stroke = 18): React.CSSProperties => ({
  fontFamily: "'DejaVu Sans', Inter, sans-serif",
  fontWeight: 900,
  fontSize: size,
  lineHeight: 1.0,
  color,
  textAlign: "center",
  textTransform: "uppercase",
  WebkitTextStroke: `${stroke}px #06100c`,
  paintOrder: "stroke fill",
  textShadow: "0 12px 26px rgba(0,0,0,0.7)",
  letterSpacing: -1,
});
export const THUMB_AT = 24;
const THUMB_SHOT = sh([0.4, 0.6, 0.2], [1.4, 2.65, 4.8], 30);
const ThumbCard: React.FC<{ lang: Lang }> = ({ lang }) => (
  <AbsoluteFill style={{ background: "#030a08" }}>
    <World3D w={1080} h={1920}>
      <World f={THUMB_AT} so={THUMB_SHOT} sharp />
    </World3D>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
      <Picture f={THUMB_AT} so={THUMB_SHOT} />
    </svg>
    <div style={{ position: "absolute", top: 1240, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", transform: "rotate(-2deg)" }}>
      <div style={{ ...thumbText(lang === "en" ? 92 : 86, "#ffffff", 13), whiteSpace: "nowrap" }}>{lang === "en" ? "Who sat in" : "Khaali ghar mein"}</div>
      <div style={{ ...thumbText(lang === "en" ? 92 : 98, "#ffd83a", 16), marginTop: 12, whiteSpace: "nowrap" }}>{lang === "en" ? "the dark house?" : "kaun baitha tha?"}</div>
    </div>
  </AbsoluteFill>
);

// ------------------------------------------------------------------ scenes
type SceneId = "kooda" | "talaash" | "awaaz" | "sawaal" | "sajda" | "fajr" | "naam";
const scene = (id: SceneId, beats: number[]): SceneVisual => ({
  nominal: [R[id][0], R[id][1]],
  beats,
  world: (f) => <World f={f} />,
  render: (f) => <Picture f={f} />,
});

const ROOM_SOLIDS: [number, number, number, number, number, number][] = [
  [-3.1, 3.1, 0, 2.62, -4.6, -4.3],
  [-3.1, -2.8, 0, 2.62, -4.3, -0.3],
  [2.8, 3.1, 0, 2.62, -4.3, -0.3],
  [-3.1, -0.55, 0, 2.62, -0.3, 0.0],
  [0.55, 3.1, 0, 2.62, -0.3, 0.0],
  [-4.4, 4.4, 0, 2.4, 4.6, 5.0],
  [-4.6, -4.2, 0, 2.4, -0.3, 4.9],
  [4.2, 4.6, 0, 2.4, -0.3, 4.9],
];
const MASJID_SOLIDS: [number, number, number, number, number, number][] = [
  [-MASJID.X - 0.4, MASJID.X + 0.4, 0, MASJID.H, MASJID.QIBLA_Z - 0.4, MASJID.QIBLA_Z],
  [-MASJID.X - 0.4, -MASJID.X, 0, MASJID.H, -8.2, 0.2],
  [MASJID.X, MASJID.X + 0.4, 0, MASJID.H, -8.2, 0.2],
];

// ------------------------------------------------------------------ toon remake (owner 2026-12-17: "characters purane bs environment naya rahega")
// khaali-ghar-ka-chor-toon: the SAME camera, people and timing; the three.js world is replaced by Blender Cycles plates
// (blender/anim/khaali-ghar-ka-chor-toon.py) rendered from the exact per-frame camera exported by khaaliGharPlateState.
export const PLATE_FILM = "khaali-ghar-ka-chor-toon";
export const PLATE_FRAMES = 1490; // = FRAMES in the Blender script (nominal 0..1489)
const r4 = (v: number) => Math.round(v * 1e4) / 1e4;
const r4v = (v: V3): V3 => [r4(v[0]), r4(v[1]), r4(v[2])];
/** Everything the Blender plate of nominal frame f needs (camera, set state, puppet spots for shadow proxies). */
export const khaaliGharPlateState = (f: number, so?: Shot) => {
  const s = shotAt(f);
  const shot = so ?? s.shot;
  return {
    f,
    place: placeAt(f),
    t: r4(f / 30),
    mat: r4(ik(f, MAT0, MAT1)),
    lid: r4(ik(f, LID0, LID1)),
    ripple: f >= J0 && f < J0 + 62 ? 1 : 0,
    dawn: r4(ik(f, J0 + 70, R.sajda[1] + 4)),
    light: r4(ck(f, R.fajr[0], R.naam[1] + 120)),
    cam: { pos: r4v(shot.pos), at: r4v(shot.at), fov: r4(shot.fov ?? 40), roll: r4(shot.roll ?? 0) },
    focus: r4v(so ? shot.at : s.focus),
    range: so ? 80 : s.range,
    actors: actorsAt(f, shot).map((a) => ({ key: a.key, at: r4v(a.at), h: r4(a.pose.kneel ? a.h * (1 - 0.38 * (a.pose.kneel ?? 0)) : a.h) })),
  };
};
export const THUMB_PLATE_SHOT = THUMB_SHOT;
const plateSrc = (f: number) => `anim/${PLATE_FILM}/f${String(worldFrame(f, PLATE_FRAMES)).padStart(4, "0")}.jpg`;
const ThumbCardToon: React.FC<{ lang: Lang }> = ({ lang }) => (
  <AbsoluteFill style={{ background: "#030a08" }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
      <PlateImage src={`anim/${PLATE_FILM}/thumb.jpg`} w={1080} h={1920} />
      <Picture f={THUMB_AT} so={THUMB_SHOT} />
    </svg>
    <div style={{ position: "absolute", top: 1240, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", transform: "rotate(-2deg)" }}>
      <div style={{ ...thumbText(lang === "en" ? 92 : 86, "#ffffff", 13), whiteSpace: "nowrap" }}>{lang === "en" ? "Who sat in" : "Khaali ghar mein"}</div>
      <div style={{ ...thumbText(lang === "en" ? 92 : 98, "#ffd83a", 16), marginTop: 12, whiteSpace: "nowrap" }}>{lang === "en" ? "the dark house?" : "kaun baitha tha?"}</div>
    </div>
  </AbsoluteFill>
);
const sceneToon = (id: SceneId, beats: number[]): SceneVisual => ({
  nominal: [R[id][0], R[id][1]],
  beats,
  render: (f) => (
    <>
      <PlateImage src={plateSrc(f)} w={1080} h={1920} />
      <Picture f={f} />
    </>
  ),
});

export const khaaliGharChorVisuals: FilmVisuals = {
  scenes: {
    kooda: scene("kooda", [K0]),
    talaash: scene("talaash", [T0]),
    awaaz: scene("awaaz", [A0, A1, A2]),
    sawaal: scene("sawaal", [S0, S1, S2]),
    sajda: scene("sajda", [J0]),
    fajr: scene("fajr", [F0, F1]),
    naam: scene("naam", [N0]),
  },
  sfx: SFX,
  thumbnails: [ThumbCard],
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
  inspect: (f: number, _ctx: SceneCtx) => {
    const s = shotAt(f);
    const p = placeAt(f);
    const a = actorsAt(f, s.shot);
    return {
      closeUp: s.close,
      shot: s.shot,
      actors: a.map((x) => ({ key: x.key, at: x.at, h: x.pose.kneel ? x.h * (1 - 0.38 * (x.pose.kneel ?? 0)) : x.h, face: x.face })),
      solids: p === "ghar" ? ROOM_SOLIDS : MASJID_SOLIDS,
    };
  },
};

export const khaaliGharChorToonVisuals: FilmVisuals = {
  ...khaaliGharChorVisuals,
  scenes: {
    kooda: sceneToon("kooda", [K0]),
    talaash: sceneToon("talaash", [T0]),
    awaaz: sceneToon("awaaz", [A0, A1, A2]),
    sawaal: sceneToon("sawaal", [S0, S1, S2]),
    sajda: sceneToon("sajda", [J0]),
    fajr: sceneToon("fajr", [F0, F1]),
    naam: sceneToon("naam", [N0]),
  },
  thumbnails: [ThumbCardToon],
};
