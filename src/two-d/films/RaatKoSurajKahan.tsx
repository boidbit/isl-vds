// Raat Ko Suraj Kahan (raat-ko-suraj-kahan, Short 9:16, hybrid 3D): Sahih al-Bukhari 3199 (the sun goes under the
// Throne every night, bows, asks permission and rises; one day it is told "go back" and rises from the west) + Sahih
// Muslim 158 (when it does, belief no longer helps whoever had none: today the door is still open).
// Structure: mystery + replay. The hook shot (the sun setting behind the western ridge over a shepherd boy) comes back
// in the reveal as the sun RISING in the same place. Transition object: the sun disc / its gold ray.
// Look (new, LOOKS-LOG): Suraj3D sets: a golden dry highland (flat foreground, stone fold, acacia, far ridge in the
// west) at golden hour -> dusk -> night; the Cosmos (a starry indigo void with a mirror floor, a gold horizon far away,
// the sun's bow and the ray of permission); the same hill at dawn in the WEST, then the east at sunrise and morning.
// Hero: a shepherd boy (a misaal, not in the Hadith; makeFace 7601). Flock: near cut-out sheep (Animals3D) + a far
// instanced flock. Islamic rules: the Prophet ﷺ and Abu Dharr are only named by the narrator, never shown; Allah and
// the Throne are NEVER shown or voiced, only the dark and a far light; "Hukm hoga" is the narrator; the boy's sajda is
// shown from the side with the sun behind him (never towards the sun) once the sun is well up (not at sunrise).
// Nominal frames = the Urdu voice (RaatKoSurajKahanClock.ts, scripts/voice-clock.py).

import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx, type SceneVisual } from "../film/types";
import { CameraRig, moveShot, PostFX, Blob, World3D, type Shot, type V3 } from "../../three-d/library/World3D";
import { Atmosphere, mixLight, type Light } from "../../three-d/library/Feel3D";
import { Beam, Cosmos, FloorGlow, FloorStreak, SheepFar, Steppe, SunOrb } from "../../three-d/library/Suraj3D";
import { Puppets3D, type Puppet3DActor } from "../library/Puppet3D";
import { Animals3D, type Animal3D } from "../library/Animals";
import type { Look, MusafirPose } from "../Musafir";
import { makeFace } from "../faces";
import { HighCtrThumb } from "../film/HighCtrThumb";
import { VH, VW } from "../kit";
import { L, R } from "./RaatKoSurajKahanClock";

type SId = keyof typeof R;
const SIDS = Object.keys(R) as SId[];
const A = (id: SId) => R[id][0];
const B = (id: SId) => R[id][1];
const LN = (id: SId, i: number, d = 0) => (L[`${id}#${i}`] ?? A(id)) + d;
const LEN = (id: SId, i: number) => (L[`${id}#${i + 1}`] ?? B(id)) - LN(id, i);
/** frame at fraction k of line i */
const T = (id: SId, i: number, k: number) => Math.round(LN(id, i) + k * LEN(id, i));
const cl = (v: number) => Math.max(0, Math.min(1, v));
const ck = (f: number, a: number, b: number) => cl((f - a) / Math.max(1, b - a));
const io = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const ik = (f: number, a: number, b: number) => io(ck(f, a, b));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const sh = (pos: V3, at: V3, fov = 40, roll = 0): Shot => ({ pos, at, fov, roll });
const mix3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const norm2 = (x: number, z: number): V3 => {
  const l = Math.hypot(x, z) || 1;
  return [x / l, 0, z / l];
};

// ------------------------------------------------------------------ the boy (new look, LOOKS-LOG)
const BOY: Partial<Look> = {
  ...makeFace(7601, { age: 0.04 }),
  robe: "#ece0c4",
  robeShade: "#cfc0a0",
  sash: "#b8553a",
  vest: "#2f4284",
  headwear: "cap",
  turban: "#b04a2c",
  turbanShade: "#8c3a22",
  beardLength: 0,
  build: 0.92,
  height: 0.8,
};
const base = (f: number): Partial<MusafirPose> => ({ time: f / 30, step: 0, walk: 0 });

// ------------------------------------------------------------------ key frames (Urdu clock)
type Place = "hill" | "void";
const VOID1 = () => LN("s1-shaam", 2) - 6; // the hill -> the dark
const VOID1_END = () => B("s1-shaam");
const BOWV = () => [T("s2-din", 0, 0.06), T("s2-din", 0, 0.24)] as const; // the second bow, no ray
const NO_WAVE = () => T("s2-din", 0, 0.27);
const TURNV = () => T("s2-din", 0, 0.4); // "jahan se aaya, wahin laut ja": the sun turns back
const REPLAY = () => T("s2-din", 0, 0.62); // the hook shot again, the sun comes UP in the west
const EAST0 = () => A("s3-subah");
const END0 = () => LN("s3-subah", 1) + 6;
const placeAt = (f: number): Place => ((f >= VOID1() && f < VOID1_END() + 4) || (f >= A("s2-din") - 2 && f < REPLAY()) ? "void" : "hill");

// ------------------------------------------------------------------ the sun + the light on the hill
const WEST = 0;
const EAST = 1;
/** sun elevation (degrees) on the hill; the hook sets in the west, the reveal rises in the west, s3 rises in the east */
const elAt = (f: number): number => {
  if (f < A("s2-din")) return lerp(13, -2.4, ik(f, 6, 172)); // sets behind the western ridge
  if (f < EAST0() - 6) return lerp(-3, 9.5, ik(f, REPLAY() + 14, B("s2-din") - 2)); // rises in the west
  return lerp(4.6, 30, ik(f, EAST0(), END0() + 70));
};
const sideAt = (f: number) => (f < EAST0() - 6 ? WEST : EAST);
const sunDir = (f: number): V3 => {
  const e = (elAt(f) * Math.PI) / 180;
  return sideAt(f) === WEST ? [0.02, Math.sin(e), -Math.cos(e)] : [0.11, Math.sin(e), Math.cos(e)];
};
const GOLD: Light = { top: "#5a82c4", mid: "#f2b878", low: "#ffdca2", sun: [0, 0.2, -1], sunCol: "#ffc47a", sunI: 2.8, amb: "#e8d0b0", ambI: 1.15, fog: "#f0cfa4", near: 80, far: 900, stars: 0 };
const SUNSET: Light = { top: "#4a5a9c", mid: "#eca078", low: "#ffcc90", sun: [0, 0.08, -1], sunCol: "#ffb066", sunI: 2.3, amb: "#b8a0b8", ambI: 1.0, fog: "#e6b494", near: 70, far: 800, stars: 0.05 };
const DUSK: Light = { top: "#141c4c", mid: "#4a4480", low: "#e89a82", sun: [0, 0.03, -1], sunCol: "#a898d0", sunI: 0.55, amb: "#9088c0", ambI: 1.15, fog: "#8a7298", near: 50, far: 750, stars: 0.6 };
const NIGHT: Light = { top: "#050a20", mid: "#141e4c", low: "#34345e", sun: [0, 0.03, -1], sunCol: "#8896d8", sunI: 0.3, amb: "#6070b0", ambI: 0.85, fog: "#161e44", near: 40, far: 650, stars: 1 };
const WDAWN: Light = { top: "#34346e", mid: "#b8688c", low: "#ffc088", sun: [0, 0.08, -1], sunCol: "#ffbc7c", sunI: 2.0, amb: "#b08aa0", ambI: 0.85, fog: "#d8a498", near: 60, far: 800, stars: 0.25 };
const EDAWN: Light = { top: "#5a78c0", mid: "#f4be90", low: "#ffe8b4", sun: [0.1, 0.1, 1], sunCol: "#ffd498", sunI: 2.6, amb: "#dcc0aa", ambI: 1.0, fog: "#f2d4b0", near: 70, far: 900, stars: 0 };
const MORNING: Light = { top: "#4a84d0", mid: "#a8c8ec", low: "#fff0cc", sun: [0.1, 0.4, 1], sunCol: "#ffe6b0", sunI: 3.0, amb: "#e0dcd4", ambI: 1.05, fog: "#f0e0c4", near: 80, far: 1000, stars: 0 };
const lightAt = (f: number): Light => {
  const sunV = sunDir(f);
  let l: Light;
  if (f < A("s2-din")) {
    l = GOLD;
    l = mixLight(l, SUNSET, ik(f, 30, 130));
    l = mixLight(l, DUSK, ik(f, 130, 215));
    l = mixLight(l, NIGHT, ik(f, 300, 430));
  } else if (f < EAST0() - 6) {
    l = mixLight(NIGHT, WDAWN, ik(f, REPLAY() + 4, B("s2-din")));
  } else {
    l = mixLight(EDAWN, MORNING, ik(f, EAST0() + 10, END0() + 60));
  }
  return { ...l, sun: [sunV[0], Math.max(0.03, sunV[2] ? sunV[1] : 0.03), sunV[2]] };
};

// ------------------------------------------------------------------ the boy + the flock
const SPOT0: V3 = [0, 0, -3]; // where he stands in the hook and the replay
const FOLD_GATE: V3 = [7.3, 0, -5.6];
const WALK = () => [A("s1-shaam") + 183 - 9, LN("s1-shaam", 1, 148)] as const; // dusk walk to the fold
const boyAt = (f: number): V3 => {
  if (f >= WALK()[0] && f < A("s2-din") - 6) {
    const k = ik(f, WALK()[0], WALK()[1]);
    return [lerp(SPOT0[0], FOLD_GATE[0], k), 0, lerp(SPOT0[2], FOLD_GATE[2], k) + Math.sin(k * 3.1) * 0.4];
  }
  return SPOT0;
};
const SAJDA = () => [LN("s3-subah", 1, 10), LN("s3-subah", 1, 34), LN("s3-subah", 1, 58)] as const; // down, hold, up
const boyState = (f: number): { at: V3; face: V3; pose: Partial<MusafirPose> } => {
  const at = boyAt(f);
  const [w0, w1] = WALK();
  const walking = f >= w0 && f < w1;
  if (f < A("s2-din")) {
    if (f < w0) {
      // the hook: standing, face to the setting sun, looking up
      const up = ik(f, 8, 80);
      return { at, face: [0, 0, -1], pose: { ...base(f), headTilt: lerp(-2, -9, up), armF: [8, 12], armB: [-4, 10], brow: 0.3, mouth: "neutral", eyeOpen: 0.95, look: 0 } };
    }
    if (walking) {
      return { at, face: norm2(0.9, -0.3), pose: { ...base(f), walk: 1, step: f / 5.2, lean: 4, headTilt: -4, armF: [14, 20], armB: [-10, 16], brow: 0.15, mouth: "neutral", look: -0.5 } };
    }
    // he stops and turns to the west (afterglow on his face); at "behtar jaante hain" he lowers his head, a hand on his chest
    const turn = ik(f, w1 - 6, w1 + 22);
    const bow = ik(f, T("s1-shaam", 1, 0.72), T("s1-shaam", 1, 0.86)) * (1 - ik(f, T("s1-shaam", 1, 0.97), VOID1() + 4));
    return {
      at,
      face: norm2(lerp(0.9, 0, turn), lerp(-0.3, -1, turn)),
      pose: { ...base(f), headTilt: lerp(-6, 22, bow), lean: bow * 6, armF: [lerp(10, 36, bow), lerp(14, 118, bow)], armB: [-4, 10], brow: lerp(0.2, -0.25, bow), mouth: "neutral", eyeOpen: lerp(0.95, 0.5, bow), look: 0 },
    };
  }
  if (f < EAST0() - 6) {
    // the reveal (the hook again): the same pose, but his head goes up and his mouth opens as the sun rises in the west
    const aw = ik(f, REPLAY() + 18, REPLAY() + 60);
    return { at, face: [0, 0, -1], pose: { ...base(f), headTilt: lerp(-4, -12, aw), armF: [lerp(8, 30, aw), lerp(12, 60, aw)], armB: [-4, 10], brow: lerp(0.2, 0.7, aw), mouth: aw > 0.5 ? "open" : "neutral", eyeOpen: lerp(0.9, 1, aw), look: 0 } };
  }
  // s3: he turned to the east; "abhi der nahi hui": a calm smile; then the sajda (side view, the sun behind him), then he looks at us
  const [dn, hd, up] = SAJDA();
  const down = ik(f, dn, dn + 20) * (1 - ik(f, hd + 10, up));
  const faceE = ik(f, EAST0() - 40, EAST0() - 14);
  const faceW = ik(f, dn - 14, dn + 4);
  const ang = lerp(lerp(-1, 1, faceE), -1, faceW);
  const sit = ik(f, up - 6, up + 10);
  const kn = f < dn ? 0 : Math.max(ik(f, dn, dn + 12), 0) * (1 - ik(f, up + 8, up + 24)) + 0;
  void sit;
  return {
    at,
    face: norm2(0.0, ang),
    pose: {
      ...base(f),
      kneel: kn,
      lean: 6 + down * 62,
      headTilt: lerp(-3, 16, down),
      armF: down > 0.1 ? [lerp(36, 62, down), 24] : [10, 14],
      armB: down > 0.1 ? [lerp(30, 56, down), 24] : [-4, 10],
      brow: lerp(0.35, 0.1, down),
      mouth: f > up + 12 ? "smile" : "neutral",
      eyeOpen: down > 0.4 ? 0.2 : 0.95,
      look: 0,
    } as Partial<MusafirPose>,
  };
};

const FLOCK_OFF: [number, number][] = [
  [-2.3, -0.8],
  [1.9, -0.4],
  [-1.2, -2.7],
  [2.7, -2.1],
  [-3.4, -3.6],
  [0.9, -3.9],
  [3.8, -4.4],
];
const animalsAt = (f: number): Animal3D[] => {
  const b = boyAt(f);
  const [w0, w1] = WALK();
  const walking = f >= w0 && f < w1;
  const moving = ik(f, w0, w0 + 24) * (1 - ik(f, w1 - 10, w1 + 18));
  const awake = f >= A("s2-din") - 2 && f < EAST0() - 6; // the reveal: they freeze, heads up
  return FLOCK_OFF.map(([ox, oz], i) => {
    const lag = walking || f > w1 ? 0.9 : 1;
    const east = f >= EAST0() - 6; // s3: the flock stays west of the boy (x < 0), out of the side-on camera
    const x = east ? -2.2 - Math.abs(ox) * 0.9 - (i % 3) * 0.6 : b[0] + ox * lag + (walking ? -1.1 : 0) * (i % 2 ? 1 : 0.6);
    const z = east ? b[2] + oz * 1.3 - 0.8 : b[2] + oz * lag;
    const graze = awake || (f > w0 && f < LN("s2-din", 0)) ? 0 : 0.5 + 0.5 * Math.sin(f / 33 + i * 1.7);
    return {
      key: `sheep${i}`,
      species: "sheep",
      at: [x, 0, z] as V3,
      face: walking || (f > w0 && f < w1 + 4) ? norm2(0.9, -0.3) : norm2((i % 2 ? 1 : -1) * 0.9, -0.25 + Math.sin(i * 2.1) * 0.3),
      walk: moving * 0.9,
      step: f / 4.6 + i,
      graze: graze * (1 - moving),
      seed: i,
    } as Animal3D;
  });
};

const actorsAt = (f: number): Puppet3DActor[] => {
  if (placeAt(f) === "void") return [];
  const s = boyState(f);
  return [{ key: "boy", at: s.at, face: s.face, h: 1.32, look: BOY, pose: s.pose, hero: true, light: "r" }];
};

// ------------------------------------------------------------------ the sun's path in the dark
const SUN_FAR: V3 = [70, 72, -250]; // the far light the ray comes from (never a figure)
const CENTER: V3 = [0, 17, -104];
const voidSun = (f: number): { p: V3; squash: number; bright: number; floor: number; beam: number; beamOp: number; farK: number } => {
  if (f < A("s2-din")) {
    const [d0, d1] = [LN("s1-shaam", 2, 56), LN("s1-shaam", 2, 112)]; // down
    const arrive = ik(f, VOID1() + 4, LN("s1-shaam", 2, 52));
    const bow = ik(f, d0, d1);
    const rise = ik(f, LN("s1-shaam", 2, 150), VOID1_END() + 2);
    const p0 = mix3([-110, 24, -118], CENTER, arrive);
    const y = lerp(p0[1], 2.0, bow) + rise * 46;
    const beam = ik(f, LN("s1-shaam", 2, 118), LN("s1-shaam", 2, 146));
    return { p: [p0[0], y, p0[2]], squash: lerp(1, 0.7, bow) * (1 - 0.3 * rise), bright: 1 + rise * 0.8, floor: bow * (1 - rise), beam, beamOp: ck(f, LN("s1-shaam", 2, 118), LN("s1-shaam", 2, 130)) * (1 - ck(f, LN("s1-shaam", 2, 160), VOID1_END())), farK: 1 };
  }
  // the second time: it bows, no ray comes, the horizon light fades, then it turns back to the west
  const [b0, b1] = BOWV();
  const bow = ik(f, b0, b1);
  const turn = ik(f, TURNV(), REPLAY());
  const p = mix3([CENTER[0], 17, CENTER[2]], [-70, 14, -96], turn);
  const y = lerp(17, 2.0, bow) * (1 - turn) + lerp(2.0, 11, turn) * turn;
  return { p: [p[0], y, p[2]], squash: lerp(1, 0.7, bow), bright: lerp(1, 0.55, ik(f, NO_WAVE(), NO_WAVE() + 30)), floor: bow * (1 - turn), beam: 0, beamOp: 0, farK: lerp(1, 0.1, ik(f, b0 + 8, NO_WAVE() + 20)) };
};

// ------------------------------------------------------------------ camera
type ShotOut = { place: Place; shot: Shot; focus: V3; range: number };
const W0 = sh([0.7, 0.95, 3.6], [0.0, 3.1, -40], 46);
const W1 = sh([0.25, 0.86, 1.4], [-0.05, 2.8, -40], 42);
const shotAt = (f: number): ShotOut => {
  const b = boyAt(f);
  const eye: V3 = [b[0], 1.12, b[2]];
  if (placeAt(f) === "void") {
    const v = voidSun(f);
    const sunL: V3 = [v.p[0], Math.max(2, v.p[1]), v.p[2]];
    let s: Shot;
    if (f < A("s2-din")) {
      const c0 = sh([-5, 3.2, 24], [-40, 20, -110], 50);
      const c1 = sh([-1, 1.6, 20], [0, 13, -100], 44);
      const c2 = sh([0.5, 0.55, -6], [0, 3.6, -100], 34); // the bow: low over the floor
      const c3 = sh([0, 1.4, 2], [0, 16, -100], 50);
      const t1 = LN("s1-shaam", 2, 50);
      const t2 = LN("s1-shaam", 2, 112);
      const t3 = LN("s1-shaam", 2, 150);
      if (f < t1) s = moveShot(f, VOID1(), t1, c0, c1);
      else if (f < t2) s = moveShot(f, t1, t2, c1, c2);
      else if (f < t3) s = c2;
      else s = moveShot(f, t3, VOID1_END() + 8, c2, c3);
    } else {
      const c2 = sh([0.5, 0.55, -6], [0, 3.6, -100], 34);
      const c4 = sh([-3, 1.8, 14], [-58, 12, -98], 46);
      if (f < TURNV()) s = moveShot(f, A("s2-din") - 2, BOWV()[1] + 18, sh([0.9, 0.7, -3], [0, 4.2, -100], 36), c2);
      else s = moveShot(f, TURNV(), REPLAY(), c2, c4);
    }
    return { place: "void", shot: s, focus: sunL, range: 70 };
  }
  // the hill
  if (f < A("s2-din")) {
    const [w0, w1] = WALK();
    const hookA = 66;
    const hookB = 124;
    if (f < hookA) return { place: "hill", shot: moveShot(f, 0, hookA, W0, W1), focus: [0, 1.4, -8], range: 60 };
    if (f < hookB) {
      // reverse: his face in the golden light, the camera drifts round
      const a = sh([1.5, 1.04, -6.1], [0.1, 1.2, -3], 33);
      const c = sh([-1.1, 1.0, -5.5], [0, 1.22, -3], 29);
      return { place: "hill", shot: moveShot(f, hookA, hookB, a, c), focus: eye, range: 3 };
    }
    if (f < w0) {
      // the last rim of the sun behind the ridge: low across the grass, the flock in silhouette
      const a = sh([3.3, 0.5, -1.4], [-3, 1.5, -30], 52);
      const c = sh([2.8, 0.55, -1.8], [-3.5, 1.7, -30], 50);
      return { place: "hill", shot: moveShot(f, hookB, w0 + 4, a, c), focus: [-1, 1.2, -14], range: 30 };
    }
    if (f < LN("s1-shaam", 1, 62)) {
      // dusk: a crane up over the flock and the walk to the fold
      return { place: "hill", shot: moveShot(f, w0, LN("s1-shaam", 1, 62), sh([-3.8, 1.0, 3.4], [1.5, 1.1, -6], 44), sh([-2.6, 4.8, 5.4], [3, 0.7, -6.5], 48)), focus: [b[0], 1, b[2]], range: 14 };
    }
    if (f < T("s1-shaam", 1, 0.62)) {
      // beside him as he walks, a little ahead (3/4 front)
      return { place: "hill", shot: sh([b[0] + 0.9, 1.3, b[2] + 3.4], [b[0] + 0.2, 0.95, b[2]], 38), focus: eye, range: 5 };
    }
    // "Allah aur uska Rasool behtar jaante hain": close on his face, humble; he lifts his eyes at the end
    const k = ik(f, T("s1-shaam", 1, 0.58), VOID1() + 4);
    const tilt = ik(f, T("s1-shaam", 1, 0.98), VOID1() + 5);
    const s = moveShot(f, T("s1-shaam", 1, 0.58), VOID1() + 4, sh([b[0] + 0.5, 1.12, b[2] - 2.9], [b[0], 1.1, b[2]], 31), sh([b[0] + 0.2, 1.1, b[2] - 2.1], [b[0], 1.16, b[2]], 27));
    return { place: "hill", shot: { ...s, at: [s.at[0], s.at[1] + tilt * 1.2, s.at[2]] as V3 }, focus: eye, range: k < 2 ? 3 : 3 };
  }
  if (f < EAST0() - 6) {
    // the hook shot again (same camera): the push-in as in the hook
    const k = f - REPLAY();
    return { place: "hill", shot: moveShot(f, REPLAY() - 6, B("s2-din"), W0, W1), focus: [0, 1.4, -8], range: 60 + k * 0 };
  }
  // the east: the sun rises ahead; "abhi der nahi hui": round to his face; the sajda from the side; then his face again
  const [dn, , up] = SAJDA();
  const e0 = sh([-0.3, 0.95, -8.2], [0.1, 3.0, 40], 46);
  const e1 = sh([-0.15, 1.0, -6.0], [0.1, 2.5, 40], 40);
  const f0 = sh([0.7, 1.08, 0.9], [0, 1.2, -3], 31); // front of him (east side), his face lit by the rising sun
  const s0 = sh([4.6, 0.7, -3], [0, 0.55, -3], 40); // the side (+x), the sun behind him (+z, left of the frame)
  const s1 = sh([4.1, 0.75, -3], [0, 0.6, -3], 38);
  const e2 = sh([-0.6, 1.1, -5.6], [0, 1.2, -3], 26); // his face, held for the end card
  const cutE = T("s3-subah", 0, 0.58);
  if (f < cutE) return { place: "hill", shot: moveShot(f, EAST0() - 6, cutE, e0, e1), focus: [0, 1.5, 0], range: 40 };
  if (f < dn - 18) return { place: "hill", shot: moveShot(f, cutE, dn - 18, f0, sh([0.5, 1.08, 1.2], [0, 1.22, -3], 29)), focus: eye, range: 3 };
  if (f < up + 6) return { place: "hill", shot: moveShot(f, dn - 18, up + 6, s0, s1), focus: [0, 0.6, -3], range: 5 };
  // after the sajda a soft light dip hides the cut to his face (an orbit would cross-fade the side and front puppets)
  return { place: "hill", shot: moveShot(f, up + 8, B("s3-subah") + 40, sh([-0.9, 1.1, -5.9], [0, 1.18, -3], 29), e2), focus: eye, range: 3 };
};

// ------------------------------------------------------------------ 3D world
const World: React.FC<{ f: number; so?: Shot; sharp?: boolean; sunO?: V3; sunC?: string }> = ({ f, so, sharp, sunO, sunC }) => {
  const t = f / 30;
  const { place, shot: shot0, focus, range } = shotAt(f);
  const shot = so ?? shot0;
  const actors = actorsAt(f);
  const animals = placeAt(f) === "hill" ? animalsAt(f) : [];
  if (place === "void") {
    const v = voidSun(f);
    const p = v.p;
    return (
      <>
        <CameraRig shot={shot} />
        <Cosmos t={t} farK={v.farK} motes={!sharp} />
        <SunOrb p={p} r={3.4} col="#ffe2a0" glow={lerp(1, 0.75, v.floor)} bright={v.bright * 1.5} squash={v.squash} />
        <SunOrb p={[p[0], -p[1], p[2]]} r={3.4} glow={0.5} bright={v.bright * 1.0} squash={v.squash} opacity={0.25} />
        <FloorStreak x={p[0]} z={p[2]} len={Math.max(10, 100 + p[2] + 140)} w={lerp(3.2, 7, v.floor)} op={0.4 * (1 - v.floor * 0.6)} />
        <FloorGlow x={p[0]} z={p[2]} w={lerp(16, 90, v.floor)} d={lerp(10, 22, v.floor)} op={v.floor * 0.5} />
        <Beam a={SUN_FAR} b={p} k={v.beam} w={lerp(10, 5, v.beam)} op={v.beamOp} />
        <PostFX focus={focus} range={sharp ? 90 : range} bloom={0.55} saturation={0.12} contrast={0.1} brightness={0.0} />
      </>
    );
  }
  const sd = sunO ?? sunDir(f);
  const sunP: V3 = [sd[0] * 900, sd[1] * 900, sd[2] * 900 - 4];
  const dusk = ik(f, 130, 230) * (f < A("s2-din") ? 1 : 0);
  return (
    <>
      <CameraRig shot={shot} />
      <Atmosphere L={sunO ? { ...lightAt(f), sun: sunO } : lightAt(f)} at={[0, 0, -4]} shadow={34} />
      <Steppe cam={shot.pos} t={t} wind={1 + 0.4 * (f > A("s2-din") ? 1 : 0)} tint={dusk} lum={lightAt(f).sunI / 3 * 0.6 + lightAt(f).ambI * 0.4} />
      <SheepFar c={[-9, 0, -17]} t={t} n={28} spread={8} heading={Math.PI / 2} walk={ik(f, WALK()[0], WALK()[0] + 30) * (f < A("s2-din") ? 1 : 0) * 0.5} />
      <SunOrb p={sunP} r={30} col={sunC ?? (ik(f, 40, 150) > 0.5 && f < A("s2-din") ? "#ffb070" : f < EAST0() ? "#ffd08a" : "#ffe0a0")} glow={1} bright={sunC ? 1.5 : f >= A("s2-din") && f < EAST0() ? 1.7 : 1.3} />
      {actors.map((a) => (
        <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.26} opacity={0.3} />
      ))}
      {animals.map((a) => (
        <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={0.55} opacity={0.28} />
      ))}
      <PostFX focus={focus} range={sharp ? 90 : range} bloom={0.6} saturation={0.05} contrast={0.1} brightness={0.0} />
    </>
  );
};

/** The 2D layer: the boy and the near sheep (the player draws `render` inside its SVG). */
const Picture: React.FC<{ f: number; so?: Shot }> = ({ f, so }) => {
  const shot = so ?? shotAt(f).shot;
  const cool = f > 130 && f < A("s2-din") ? `brightness(${lerp(1, 0.74, ik(f, 130, 330))}) saturate(${lerp(1, 0.8, ik(f, 130, 330))}) sepia(${lerp(0, 0.1, ik(f, 130, 330))})` : undefined;
  return (
    <>
      {placeAt(f) === "hill" && <Animals3D shot={shot} animals={animalsAt(f)} t={f / 30} />}
      <Puppets3D shot={shot} actors={actorsAt(f)} filter={cool ? () => cool : undefined} />
    </>
  );
};

// ------------------------------------------------------------------ overlay
const textStyle = (size: number, color = "#ffe27a"): React.CSSProperties => ({
  fontFamily: "Inter, 'DejaVu Sans', sans-serif",
  fontWeight: 900,
  fontSize: size,
  color,
  textAlign: "center",
  WebkitTextStroke: `${Math.round(size / 9)}px #1a1008`,
  paintOrder: "stroke fill",
  textShadow: "0 8px 18px rgba(0,0,0,0.5)",
});
const DIPS = (): { at: number; col: string; w: number }[] => [
  { at: VOID1() + 2, col: "#0a1030", w: 10 },
  { at: VOID1_END() + 4, col: "#ffe9b8", w: 6 },
  { at: A("s2-din") - 2, col: "#0a1030", w: 8 },
  { at: REPLAY() - 4, col: "#0a0c24", w: 10 },
  { at: EAST0() - 3, col: "#fff2d0", w: 8 },
  { at: SAJDA()[2] + 6, col: "#fff2d0", w: 6 },
];
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const dip = Math.max(0, ...DIPS().map((d) => 1 - Math.abs(f - d.at) / d.w));
  const dipCol = DIPS().reduce((b, d) => (Math.abs(f - d.at) < Math.abs(f - b.at) ? d : b)).col;
  // the dark wave of "no": a ring of darkness that sweeps out from the middle when the sun's sajda is refused
  const wk = ck(f, NO_WAVE() - 4, NO_WAVE() + 36);
  return (
    <AbsoluteFill>
      {f < 110 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 96, opacity: interpolate(f, [6, 16, 98, 110], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
          <div style={{ ...textStyle(40, "#ffffff"), background: "#d8352a", WebkitTextStroke: "0px", paintOrder: "normal", textShadow: "none", padding: "10px 26px", borderRadius: 10, maxWidth: 960, lineHeight: 1.1, letterSpacing: 1 }}>
            {tr(lang, { ur: "Sawaal poochne wale dost ko bhejna", en: "Send to the friend who keeps asking why" })}
          </div>
        </AbsoluteFill>
      )}
      {wk > 0 && wk < 1 && <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 46%, rgba(0,0,0,0) ${Math.round(wk * 70)}%, rgba(2,3,14,${0.78 * Math.sin(wk * Math.PI)}) ${Math.round(wk * 70 + 22)}%, rgba(0,0,0,0) ${Math.round(wk * 70 + 60)}%)` }} />}
      {f >= END0() && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 170, opacity: Math.min(1, (f - END0()) / 12) }}>
          <div style={{ ...textStyle(92), maxWidth: 1000, lineHeight: 1.08 }}>{tr(lang, { ur: "Suraj bhi sajda karta hai.", en: "Even the sun prostrates." })}</div>
          <div style={{ ...textStyle(34, "#fff2d0"), WebkitTextStroke: "4px #1a1008", marginTop: 18, maxWidth: 900 }}>{tr(lang, { ur: "Sahih Bukhari 3199 · Muslim 158", en: "Sahih Bukhari 3199 · Muslim 158" })}</div>
        </AbsoluteFill>
      )}
      {dip > 0 && <AbsoluteFill style={{ background: dipCol, opacity: io(dip) }} />}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (real CC0 recordings in public/sfx/real)
const sfx = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const sfxList = (): FilmVisuals["sfx"] => [
  sfx("breeze.mp3", 0, 0.16, VOID1()),
  sfx("meadow.mp3", 0, 0.12, WALK()[0] + 60),
  sfx("flock.mp3", 10, 0.18, 160),
  sfx("goat.mp3", 96, 0.14),
  sfx("crickets.mp3", 150, 0.16, VOID1()),
  sfx("flock.mp3", WALK()[0], 0.16, WALK()[1] + 20),
  sfx("owl.mp3", T("s1-shaam", 1, 0.4), 0.12),
  { file: "sfx/riser.wav", at: VOID1() - 4, volume: 0.22 },
  sfx("rumble.mp3", VOID1(), 0.2, VOID1_END()),
  sfx("magic-shimmer.mp3", LN("s1-shaam", 2, 112), 0.3),
  sfx("whisper.mp3", LN("s1-shaam", 2, 146), 0.12),
  sfx("heartbeat-slow.mp3", A("s2-din"), 0.18, REPLAY()),
  sfx("thunder.mp3", NO_WAVE() - 2, 0.2),
  { file: "sfx/rewind.wav", at: TURNV(), volume: 0.16 },
  sfx("wings.mp3", REPLAY() + 18, 0.14),
  sfx("birds.mp3", EAST0(), 0.2, END0() + 60),
  sfx("breeze.mp3", EAST0(), 0.14, END0() + 90),
  sfx("meadow.mp3", EAST0() + 10, 0.1, END0() + 90),
  { file: "sfx/chime.wav", at: END0(), volume: 0.3 },
];

// ------------------------------------------------------------------ cover (owner's high-CTR model, new-film 3c)
const ThumbPanel: React.FC<{ f: number; so: Shot; tint: string; sunO?: V3; sunC?: string }> = ({ f, so, tint, sunO, sunC }) => (
  <AbsoluteFill style={{ background: "#0a0c12" }}>
    <World3D w={VW} h={VH}>
      <World f={f} so={so} sharp sunO={sunO} sunC={sunC} />
    </World3D>
    <svg width={VW} height={VH} viewBox={`0 0 ${VW} ${VH}`} style={{ position: "absolute", inset: 0 }}>
      <Picture f={f} so={so} />
    </svg>
    <AbsoluteFill style={{ background: tint, mixBlendMode: "multiply" }} />
  </AbsoluteFill>
);
const ThumbSplit: React.FC<{ lang: Lang }> = ({ lang }) => (
  <HighCtrThumb
    top={<ThumbPanel f={96} so={sh([1.0, 1.0, -6.4], [0.0, 1.12, -3], 45)} sunO={[-0.2, 0.105, 1]} sunC="#ff9648" tint="#f6ead8" />}
    bottom={<ThumbPanel f={LN("s1-shaam", 2, 146)} so={sh([0.3, 0.8, -58], [0, -3, -104], 38)} tint="#ffffff" />}
    topShift={-470}
    bottomShift={-250}
    label={lang === "en" ? "AFTER SUNSET…" : "SHAAM KE BAAD…"}
    lines={lang === "en" ? ["WHERE DOES", "THE SUN GO?"] : ["SURAJ RAAT KO", "KAHAN JAATA HAI?"]}
    ribbon="Sahih Bukhari 3199 · Muslim 158"
    charW={lang === "en" ? 0.76 : 0.64}
  />
);

const beatsOf = (id: SId) => Object.keys(L).filter((k) => k.startsWith(id + "#")).sort().map((k) => L[k]);
const scene = (id: SId): SceneVisual => ({
  nominal: [A(id), B(id)],
  beats: beatsOf(id),
  world: (f) => <World f={f} />,
  render: (f) => <Picture f={f} />,
});

export const raatKoSurajKahanVisuals: FilmVisuals = {
  scenes: Object.fromEntries(SIDS.map((id) => [id, scene(id)])),
  sfx: sfxList(),
  thumbnails: [ThumbSplit],
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
  inspect: (f: number, _ctx: SceneCtx) => {
    const a = actorsAt(f);
    return {
      closeUp: false,
      shot: shotAt(f).shot,
      actors: a.map((x) => ({ key: x.key, at: x.at, h: x.pose.kneel ? x.h * 0.62 : x.h, face: x.face })),
      solids: [],
    };
  },
};
