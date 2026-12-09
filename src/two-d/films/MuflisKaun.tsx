// Muflis Kaun? (muflis-kaun): Sahih Muslim 2581, "Do you know who is bankrupt?". Hybrid 3D, no ink, max 50 s.
// Two three.js worlds, our 2D puppets as cut-outs projected by the same camera:
//  - SOUK (Souk3D): a sunny afternoon spice market, striped canopies, cloth strips over the street, a small masjid.
//  - QIYAMAT (Qiyamat3D, tasawwur): an endless plain of white-gold light; far away a gate of light with a glowing
//    garden behind it (the hope of Jannah). His good deeds are gold lanterns that float with him.
// Story: (hook) his lanterns fly away on the plain -> the question (souk) -> he walks out of the masjid, lanterns at his
// shoulder -> one continuous walk down the street: curse, slander, takes a widow's coins, strikes a man down, beats a
// porter (each wrong dims his lanterns) -> the plain: the lanterns fly one by one to the people he hurt -> the porter is
// still waiting: dark stones (their sins) drift onto him, he sinks, the gate of light closes, red cracks open (the Fire
// is never shown) -> back in the souk: the servant boy's eyes; the question to the viewer.
// Islamic rules: Rasoolullah ﷺ and the Sahaba are never shown or voiced (the narrator quotes them over the market).
// Nothing depicts Allah or angels; the plain, the lanterns and the gate are imagination (said in the description).
// "Shed blood" is shown as a blow and a fall, no blood. Nominal frames = the Urdu voice (MuflisKaunClock.ts) + Whisper
// word times (films/muflis-kaun/words-ur.json).

import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx, type SceneVisual } from "../film/types";
import { blink, VH, VW } from "../kit";
import { DustMotes } from "../library/Courtyard";
import { BASE_POSE, Musafir, type Look, type MusafirPose } from "../Musafir";
import { MusafirFront, type FrontPose } from "../FrontFace";
import { makeFace } from "../faces";
import { Blob, CameraRig, mixV, moveShot, PostFX, project, shotCamera, type Shot, type V3 } from "../../three-d/library/World3D";
import { SOUK_MASJID, SOUK_W, SoukSet } from "../../three-d/library/Souk3D";
import { DeedLantern, FireCracks, JannatGate, QiyamatPlain, SinStone } from "../../three-d/library/Qiyamat3D";
import { L, R } from "./MuflisKaunClock";
import WORDS from "../../../films/muflis-kaun/words-ur.json";

type Sid = keyof typeof R;
const SIDS = Object.keys(R) as Sid[];
const sidAt = (f: number): Sid => SIDS.find((k) => f >= R[k][0] && f < R[k][1]) ?? SIDS[SIDS.length - 1];
const A = (id: Sid) => R[id][0];
const B = (id: Sid) => R[id][1];
const LN = (id: Sid, i: number, d = 0) => (L[`${id}#${i}`] ?? A(id)) + d;
const ck = (f: number, a: number, b: number) => Math.max(0, Math.min(1, (f - a) / Math.max(1, b - a)));
const io = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const sn = (f: number, p: number, ph = 0) => Math.sin(f / p + ph);
const inR = (f: number, r: readonly [number, number]) => f >= r[0] && f < r[1];

// ------------------------------------------------------------------ word frames (Urdu voice, Whisper)
const WD = WORDS as unknown as Record<string, [string, number][]>;
const wd = (id: Sid, i: number, k: number) => {
  const ws = WD[`${id}#${i}`];
  if (!ws || !ws.length) return LN(id, i);
  return LN(id, i) + Math.round(ws[Math.min(k, ws.length - 1)][1] * 30);
};
const W = {
  namaz1: wd("s1-hook", 0, 2),
  kangaal: wd("s1-hook", 0, 10),
  kaise: wd("s1-hook", 0, 12),
  poocha: wd("s2-sawaal", 0, 5),
  muflis2: wd("s2-sawaal", 0, 8),
  sahaba: wd("s2-sawaal", 0, 11),
  dirham: wd("s2-sawaal", 0, 17),
  farmaya: LN("s3-farmaya", 0),
  qiyamat3: wd("s3-farmaya", 0, 8),
  namaz3: wd("s3-farmaya", 0, 11),
  roze3: wd("s3-farmaya", 0, 12),
  zakat3: wd("s3-farmaya", 0, 14),
  lekin: LN("s4-gunah", 0),
  gaali: wd("s4-gunah", 0, 4),
  ilzaam: wd("s4-gunah", 0, 9),
  maal: wd("s4-gunah", 0, 13),
  khoon: wd("s4-gunah", 0, 17),
  maara: wd("s4-gunah", 0, 21),
  nekiyan5: wd("s5-nekiyan", 0, 2),
  ek5: wd("s5-nekiyan", 0, 3),
  de5: wd("s5-nekiyan", 0, 7),
  khatam: wd("s6-aag", 0, 2),
  gunah6: wd("s6-aag", 0, 6),
  daal: wd("s6-aag", 0, 9),
  aag: wd("s6-aag", 0, 11),
  aurAap: LN("s7-end", 0),
};

// ------------------------------------------------------------------ people (faceKeys logged in films/LOOKS-LOG.md)
/** The rich merchant (the muflis): plum-maroon silk robe, gold sash + vest, cream-gold turban, proud lids. */
const MERCHANT: Partial<Look> = {
  ...makeFace(5101, { age: 0.5 }),
  robe: "#6e1f3a", robeShade: "#521628", vest: "#c99a2e", sash: "#e0b040", headwear: "turban", turban: "#efe0b8", turbanShade: "#d4c294",
  beardStyle: "boxed", lid: 0.32, browStyle: "angry", build: 1.12, height: 1.03,
};
const BOY: Partial<Look> = { ...makeFace(5102, { age: 0 }), robe: "#c8b48a", robeShade: "#a8946a", sash: "#7a5a3a", headwear: "cap", turban: "#f4f0e4", turbanShade: "#d8d2c0", height: 0.72, build: 0.85 };
const NEIGHBOUR: Partial<Look> = { ...makeFace(5103, { age: 0.4 }), robe: "#2f6e6a", robeShade: "#22524f", sash: "#d8c8a0", headwear: "turban", turban: "#e8e0cc", turbanShade: "#c8bea6" };
const WIDOW: Partial<Look> = { ...makeFace(5104, { woman: true, age: 0.62 }), robe: "#2a2f55", robeShade: "#1e2240", sash: "#4a4f75", headwear: "scarf", turban: "#5a5f80", turbanShade: "#44486a", height: 0.93 };
const STRUCK: Partial<Look> = { ...makeFace(5105, { age: 0.35 }), robe: "#b8862e", robeShade: "#966a20", sash: "#5a3a22", headwear: "cap", turban: "#7a2a22", turbanShade: "#5e1f19" };
const PORTER: Partial<Look> = { ...makeFace(5106, { age: 0.55 }), robe: "#6a4a30", robeShade: "#4e3622", shoulderCloth: "#d8c8a0", headwear: "turban", turban: "#c8b890", turbanShade: "#a89870", build: 0.92 };
const POOR: Partial<Look> = { ...makeFace(5107, { age: 0.75 }), robe: "#8a8478", robeShade: "#6a6458", shawl: "#a89a80", headwear: "turban", turban: "#d8d0c0", turbanShade: "#b8b0a0", build: 0.88 };
const CROWD: Partial<Look>[] = [5110, 5111, 5112, 5113, 5114, 5115].map((s, i) => ({
  ...makeFace(s, { woman: i === 2 || i === 5 }),
  robe: ["#3a5a8a", "#8a6a2a", "#7a3a5a", "#4a6a3a", "#9a5a2a", "#5a4a6a"][i],
  headwear: i === 2 || i === 5 ? "scarf" : i % 2 ? "cap" : "turban",
  turban: ["#e8e0cc", "#f4f0e4", "#a8425a", "#efe2c4", "#f0e8d8", "#6a8a9a"][i],
}));
/** The people he wronged, in order (the porter is last: there is no lantern left for him). */
const VICTIMS = [BOY, NEIGHBOUR, WIDOW, STRUCK, PORTER];

type Place = "souk" | "qiyamat";
type Seg = { a: number; b: number; place: Place; s0: Shot; s1: Shot };
const sh = (pos: V3, at: V3, fov = 42): Shot => ({ pos, at, fov });

// ------------------------------------------------------------------ souk staging (meters; street along z)
const MASJID_OUT: V3 = [SOUK_MASJID[0] + 0.9, 0, SOUK_MASJID[2]];
/** s3: he walks out of the masjid arch and down the street toward the camera. */
const walk3At = (f: number): V3 => {
  const k = io(ck(f, A("s3-farmaya") + 6, B("s3-farmaya") + 20));
  return [MASJID_OUT[0] + 1.2 * Math.min(1, k * 3), 0, MASJID_OUT[2] + 4.5 * k];
};
/** s4 victims along the street, and where he stops at each one (one continuous walk). */
const V_SOUK: V3[] = [
  [1.25, 0, 1.2], // boy with a sack
  [-1.7, 0, -1.8], // neighbour
  [1.75, 0, -5.2], // widow at the brass stall
  [-1.3, 0, -8.2], // the man he strikes down
  [1.4, 0, -11.2], // the porter
];
const STOP: V3[] = [
  [0.2, 0, 2.0],
  [-0.4, 0, -1.2],
  [0.75, 0, -4.6],
  [-0.4, 0, -7.6],
  [0.45, 0, -10.6],
];
const WRONG = [W.gaali, W.ilzaam, W.maal, W.khoon, W.maara];
const walk4At = (f: number): { at: V3; moving: boolean } => {
  for (let i = 0; i < 5; i++) {
    const arrive = WRONG[i] - 8;
    const leave = i === 0 ? A("s4-gunah") - 30 : WRONG[i - 1] + 14;
    if (f < arrive) {
      if (i === 0) return { at: [0.2, 0, 4.2 + 2.2 * (1 - ck(f, leave, arrive))].map((v, j) => (j === 2 ? 4.2 - 2.2 * ck(f, leave, arrive) : STOP[0][j])) as V3, moving: true };
      const k = ck(f, leave, arrive);
      if (k <= 0) return { at: STOP[i - 1], moving: false };
      return { at: mixV(STOP[i - 1], STOP[i], io(k)), moving: k < 1 };
    }
    if (i === 4 || f < WRONG[i] + 14) return { at: STOP[i], moving: false };
  }
  return { at: STOP[4], moving: false };
};
/** Which wrong he is doing at frame f (-1 = none). */
const wrongAt = (f: number) => {
  for (let i = 4; i >= 0; i--) if (f >= WRONG[i] - 8) return f < WRONG[i] + 22 || i === 4 ? i : -1;
  return -1;
};

// ------------------------------------------------------------------ qiyamat staging (the gate is far down -z)
const Q_HOOK: V3 = [0, 0, 0];
/** s5: he walks toward the gate, then stops before the people he wronged. */
const walk5At = (f: number): V3 => [0, 0, 5 - 4.2 * io(ck(f, A("s5-nekiyan") - 10, GIVE))];
const Q_STOP: V3 = [0, 0, 0.8];
const V_Q: V3[] = [
  [-3.0, 0, -2.6],
  [-1.5, 0, -3.4],
  [1.5, 0, -3.4],
  [3.0, 0, -2.6],
  [-0.9, 0, -1.7], // porter, right in his way
];
/** The four lanterns leave one by one from "ek" on. */
/** The wow shot runs to "kar ke"; then the four lanterns leave one by one. */
const GIVE = wd("s5-nekiyan", 0, 5) - 4;
const FLY = [0, 1, 2, 3].map((i) => GIVE + 6 + i * 11);
const FLY_LEN = 20;

// ------------------------------------------------------------------ shots
const HOOK_CU: [number, number] = [W.kangaal + 6, B("s1-hook")];
const END_CU: [number, number] = [A("s7-end"), B("s7-end") + 400];
const CUS = { HOOK_CU, END_CU };
const isCU = (f: number) => Object.values(CUS).some((r) => inR(f, r));
const cuPlace = (f: number): Place => (inR(f, HOOK_CU) ? "qiyamat" : "souk");

const SEGS: Seg[] = [
  // s1 hook: low and close in front of him on the plain, the gate glowing far behind; push in while the lanterns orbit
  { a: 0, b: HOOK_CU[0], place: "qiyamat", s0: sh([0.5, 1.0, 5.2], [0, 1.25, -6], 40), s1: sh([0.2, 1.2, 4.0], [0, 1.35, -6], 38) },
  // s2: crane down from above the roofs into the sunny souk / low on the poor old man by the masjid steps
  { a: A("s2-sawaal"), b: W.sahaba - 6, place: "souk", s0: sh([2, 16, 14], [0, 0, -14], 50), s1: sh([1.6, 3.2, 8], [0, 1.4, -6], 46) },
  { a: W.sahaba - 6, b: B("s2-sawaal"), place: "souk", s0: sh([0.9, 1.0, 5.6], [-2.4, 0.85, 1.2], 42), s1: sh([0.4, 0.95, 4.9], [-2.4, 0.85, 1.2], 40) },
  // s3: he steps out of the masjid arch, lanterns at his shoulder; the camera backs away in front of him / low angle
  { a: A("s3-farmaya"), b: W.qiyamat3 - 4, place: "souk", s0: sh([0.9, 1.6, 4.4], [-2.2, 1.6, -2.4], 44), s1: sh([0.8, 1.5, 5.6], [-1.6, 1.5, -0.6], 42) },
  { a: W.qiyamat3 - 4, b: B("s3-farmaya"), place: "souk", s0: sh([1.4, 0.55, 5.6], [-0.9, 1.7, 1.2], 40), s1: sh([1.1, 0.5, 5.2], [-1.0, 1.75, 2.0], 38) },
  // s4: one continuous walk down the street, the camera tracking at his side (two moves, 4 s each)
  { a: A("s4-gunah"), b: W.maal - 18, place: "souk", s0: sh([0, 1.5, 6], [0, 1.2, 0]), s1: sh([0, 1.5, 6], [0, 1.2, 0]) },
  { a: W.maal - 18, b: B("s4-gunah"), place: "souk", s0: sh([0, 1.5, 6], [0, 1.2, 0]), s1: sh([0, 1.5, 6], [0, 1.2, 0]) },
  // s5: white dissolve: crane up behind him, the plain opens to the gate of light (the WOW) / follow the lanterns
  { a: A("s5-nekiyan"), b: GIVE, place: "qiyamat", s0: sh([0.5, 1.5, 9.0], [0, 1.5, -10], 44), s1: sh([0, 3.6, -22], [0, 7, -70], 46) },
  { a: GIVE, b: B("s5-nekiyan"), place: "qiyamat", s0: sh([0.4, 2.1, 5.2], [0, 1.3, -2.6], 46), s1: sh([-0.3, 2.0, 4.6], [0, 1.3, -2.6], 44) },
  // s6: low in front, the porter in the foreground, stones drifting / behind him: the gate closing, cracks opening
  { a: A("s6-aag"), b: W.aag - 8, place: "qiyamat", s0: sh([2.4, 3.0, -8.2], [-0.3, 0.95, 0.2], 42), s1: sh([2.0, 2.7, -7.5], [-0.3, 0.9, 0.3], 40) },
  { a: W.aag - 8, b: B("s6-aag"), place: "qiyamat", s0: sh([0.7, 2.2, 5.8], [0, 4, -60], 46), s1: sh([0.3, 1.9, 6.2], [0, 6, -60], 48) },
];
/** s4: the camera walks with him on the street, framing him and the person he wrongs (side swaps on "maal"). */
const followCam = (f: number): Shot => {
  const sample = (g: number): [V3, V3] => {
    const me = walk4At(g).at;
    const w = Math.max(0, WRONG.findIndex((x) => g < x + 14));
    const v = V_SOUK[w];
    return [me, v];
  };
  // smooth the framing target over ~0.6 s so the camera glides between people
  let ax = 0;
  let az = 0;
  let mx = 0;
  let mz = 0;
  for (let d = -9; d <= 9; d += 3) {
    const [me, v] = sample(f + d);
    ax += (me[0] + v[0]) / 2;
    az += (me[2] + v[2]) / 2;
    mx += me[0];
    mz += me[2];
  }
  ax /= 7;
  az /= 7;
  mx /= 7;
  mz /= 7;
  const side = f < W.maal - 18 ? 1 : -1;
  const k = ck(f, A("s4-gunah"), B("s4-gunah"));
  return { pos: [ax + side * (1.7 - 0.3 * k), 1.5 + 0.15 * Math.sin(k * 3), az + 5.6], at: [ax * 0.6 + mx * 0.4, 1.15, az * 0.8 + mz * 0.2 - 1], fov: 50 };
};
const segAt = (f: number) => SEGS.find((s) => f >= s.a && f < s.b) ?? null;
const placeOf = (f: number): Place => {
  if (isCU(f)) return cuPlace(f);
  return segAt(f)?.place ?? "souk";
};
const shotAt = (f: number): Shot => {
  let m: Shot;
  if (sidAt(f) === "s4-gunah" && !isCU(f)) {
    m = followCam(f);
  } else if (isCU(f)) {
    m = cuPlace(f) === "qiyamat" ? sh([0, 1.6, 4], [0, 4, -60], 40) : sh([2.6, 1.6, 4], [0, 1.6, -12], 40);
  } else {
    const s = segAt(f) ?? SEGS[SEGS.length - 1];
    m = moveShot(f, s.a, s.b, s.s0, s.s1);
  }
  // breathing handheld drift; a jolt on the blow and on the stones
  const jolt = inR(f, [W.khoon, W.khoon + 12]) ? 0.04 * (1 - ck(f, W.khoon, W.khoon + 12)) : inR(f, [W.daal, W.daal + 14]) ? 0.05 * (1 - ck(f, W.daal, W.daal + 14)) : 0;
  return { ...m, pos: [m.pos[0] + sn(f, 29) * 0.014 + sn(f, 1.6) * jolt, m.pos[1] + sn(f, 37) * 0.012 + sn(f, 1.3) * jolt, m.pos[2] + sn(f, 43) * 0.01] };
};
const CUTS = [...SEGS.map((s) => s.a), ...Object.values(CUS).map((r) => r[0]), HOOK_CU[1]].filter((a, i, all) => a > 0 && all.indexOf(a) === i);
/** Cuts into or out of the plain dip to white, the rest to a soft dark. */
const whiteCut = (c: number) => c === A("s5-nekiyan") || c === A("s2-sawaal");

const focusAt = (f: number): [V3, number] => {
  if (isCU(f)) return [[0, 0, -60], 2];
  const p = placeOf(f);
  if (inR(f, [A("s5-nekiyan") + 10, GIVE]) || f >= W.aag - 8) return [[0, 2, -40], 80];
  const s = shotAt(f);
  const d: V3 = [s.at[0] - s.pos[0], s.at[1] - s.pos[1], s.at[2] - s.pos[2]];
  const n = Math.hypot(...d);
  const k = Math.min(4.5, n) / n;
  return [[s.pos[0] + d[0] * k, s.pos[1] + d[1] * k, s.pos[2] + d[2] * k], p === "qiyamat" ? 8 : 5];
};

// ------------------------------------------------------------------ lanterns (his good deeds, 3D)
type Lamp = { at: V3; glow: number; s: number };
const orbit = (c: V3, f: number, i: number, r = 0.62): V3 => {
  const a = f / 22 + (i * Math.PI) / 2;
  return [c[0] + Math.cos(a) * r, 1.55 + 0.12 * sn(f, 9, i) + (i % 2) * 0.18, c[2] + Math.sin(a) * r * 0.7];
};
const lampsAt = (f: number): Lamp[] => {
  const place = placeOf(f);
  const id = sidAt(f);
  if (isCU(f)) return [];
  if (place === "qiyamat" && id === "s1-hook") {
    // they orbit him, then on "kangaal" fly up and away toward the gate
    return [0, 1, 2, 3].map((i) => {
      const o = orbit(Q_HOOK, f, i);
      const k = ck(f, W.kangaal - 6 + i * 3, W.kangaal + 22 + i * 3);
      return { at: mixV(o, [o[0] * 4 + (i - 1.5) * 3, 9 + i * 1.5, -26], io(k)), glow: 1, s: 1.3 - 0.6 * k };
    });
  }
  if (place === "souk" && (id === "s3-farmaya" || id === "s4-gunah")) {
    const c = id === "s3-farmaya" ? walk3At(f) : walk4At(f).at;
    // pulse on namaz / roze / zakat; each wrong makes them flicker and dim a step
    const pulse = [W.namaz3, W.roze3, W.zakat3].reduce((m, w) => Math.max(m, f >= w && f < w + 14 ? 1 - (f - w) / 14 : 0), 0);
    const hurt = WRONG.filter((w) => f >= w).length;
    const flick = WRONG.reduce((m, w) => Math.max(m, f >= w && f < w + 16 ? Math.abs(Math.sin((f - w) * 1.3)) * (1 - (f - w) / 16) : 0), 0);
    return [0, 1, 2, 3].map((i) => ({ at: orbit(c, f, i, 0.5), glow: (1 - 0.12 * hurt) * (1 - 0.6 * flick) + 0.5 * pulse, s: 0.95 }));
  }
  if (place === "qiyamat" && id === "s5-nekiyan") {
    const me = walk5At(f);
    return [0, 1, 2, 3].map((i) => {
      const o = orbit(me, f, i, 0.6);
      const k = ck(f, FLY[i], FLY[i] + FLY_LEN);
      const v = V_Q[i];
      const dest: V3 = [v[0] + 0.05, 1.25 + 0.05 * sn(f, 11, i), v[2] + 0.35];
      const p = mixV(o, dest, io(k));
      return { at: [p[0], p[1] + Math.sin(k * Math.PI) * 0.9, p[2]], glow: 1 + 0.6 * Math.sin(k * Math.PI), s: 1.1 };
    });
  }
  if (place === "qiyamat" && id === "s6-aag") {
    // the four lanterns now glow in the others' hands; his hands are empty
    return [0, 1, 2, 3].map((i) => ({ at: [V_Q[i][0] + 0.05, 1.25 + 0.05 * sn(f, 11, i), V_Q[i][2] + 0.35], glow: 1, s: 1.1 }));
  }
  return [];
};
/** s6: the porter's sins drift from him onto the merchant. */
const stonesAt = (f: number): V3[] => {
  if (sidAt(f) !== "s6-aag" || isCU(f)) return [];
  const p = V_Q[4];
  return Array.from({ length: 6 }, (_, i) => {
    const k = ck(f, W.gunah6 - 10 + i * 5, W.daal + i * 4);
    const from: V3 = [p[0] + (i - 2.5) * 0.12, 1.3 + (i % 3) * 0.15, p[2] + 0.2];
    const to: V3 = [Q_STOP[0] + (i - 2.5) * 0.1, (f > W.daal ? 1.0 : 1.5) + (i % 2) * 0.12, Q_STOP[2] - 0.05];
    const m = mixV(from, to, io(k));
    return [m[0], m[1] + Math.sin(k * Math.PI) * 0.5, m[2]] as V3;
  });
};

// ------------------------------------------------------------------ actors
type Actor = { key: string; at: V3; h: number; face: V3; to?: string; sit?: boolean; draw: (s: number, flip: boolean) => React.ReactNode };
const pose = (f: number, p: Partial<MusafirPose>, seed = 0): MusafirPose => ({ ...BASE_POSE, time: f / 30, eyeOpen: blink(f, seed), ...p });
const man = (look: Partial<Look>, p: MusafirPose, back = false) => (s: number, flip: boolean) => <Musafir x={0} y={0} scale={s / 370} flip={flip} look={look} pose={p} light="r" noShadow back={back} />;
const dirTo = (a: V3, b: V3): V3 => {
  const x = b[0] - a[0];
  const z = b[2] - a[2];
  const n = Math.hypot(x, z) || 1;
  return [x / n, 0, z / n];
};

const actorsAt = (f: number, ctx: SceneCtx): Actor[] => {
  const out: Actor[] = [];
  const place = placeOf(f);
  const id = sidAt(f);
  const nT = ctx.talk("narrator");
  if (place === "qiyamat") {
    if (id === "s1-hook") {
      // he stands proud with his lanterns, then reaches after them as they fly away
      const k = ck(f, W.kangaal - 4, W.kangaal + 14);
      out.push({ key: "m", at: Q_HOOK, h: 1.8, face: [0, 0, 1], draw: man(MERCHANT, pose(f, { headTilt: -6 - 18 * k, brow: -0.3 + 1.2 * k, mouth: k > 0.3 ? "open" : "smile", lean: -4 - 6 * k, armF: [40 + 110 * k + sn(f, 6) * 4, 40 - 20 * k], armB: [20 + 90 * k, 30], look: -0.4 * k }, 5)) });
      return out;
    }
    const me = id === "s5-nekiyan" ? walk5At(f) : Q_STOP;
    const walking = id === "s5-nekiyan" && f < GIVE;
    const fall = id === "s6-aag" ? ck(f, W.daal - 4, W.daal + 18) : 0;
    const given = (i: number) => (id === "s6-aag" ? 1 : ck(f, FLY[i] + FLY_LEN - 4, FLY[i] + FLY_LEN + 6));
    out.push({
      key: "m",
      at: me,
      h: 1.8,
      face: [0, 0, -1],
      to: walking ? undefined : "v4",
      draw: man(
        MERCHANT,
        pose(
          f,
          walking
            ? { walk: 1, step: f / 4.4, lean: 4, armF: [25, 30], armB: [20, 30], brow: 0.2, mouth: "smile" }
            : { kneel: 0.65 * fall, lean: 4 + 8 * fall, headTilt: 4 + 20 * fall, brow: 0.9, mouth: fall > 0.3 ? "sad" : "open", armF: [60 + 50 * (1 - fall) * Math.abs(sn(f, 5)), 30], armB: [40, 40], look: 0.2 },
          5,
        ),
        id === "s5-nekiyan" || f >= W.aag - 8,
      ),
    });
    VICTIMS.forEach((look, i) => {
      const at = V_Q[i];
      const g = i < 4 ? given(i) : 0;
      const porter = i === 4;
      out.push({
        key: `v${i}`,
        at,
        h: look === BOY ? 1.3 : look === WIDOW ? 1.66 : 1.78,
        face: dirTo(at, me),
        to: "m",
        draw: man(
          look,
          pose(
            f,
            porter
              ? { brow: 0.6, mouth: "sad", armF: [30 + 40 * ck(f, W.gunah6 - 10, W.gunah6 + 10), 50], armB: [20, 40], headTilt: 6, lean: 2 }
              : { brow: 0.3 + 0.4 * g, mouth: g > 0.5 ? "smile" : "neutral", armF: [30 + 60 * g, 70 - 30 * g], armB: [20 + 50 * g, 60], grip: false, headTilt: -4 * g },
            20 + i,
          ),
        ),
      });
    });
    return out;
  }
  // ---- souk
  if (id === "s2-sawaal") {
    // the crowd passing in the sun; the poor old man by the masjid steps with open empty hands
    const k2 = ck(f, W.dirham - 10, W.dirham + 10);
    out.push({ key: "poor", at: [-2.4, 0, 1.2], h: 1.74, sit: true, face: [1, 0, 0.3], draw: man(POOR, pose(f, { kneel: 1, lean: 8, headTilt: -4, brow: 0.5, mouth: "sad", armF: [60 + 20 * k2, 20 + 60 * k2], armB: [40 + 20 * k2, 30 + 50 * k2], look: 0.3 }, 40)) });
    CROWD.forEach((look, i) => {
      const loop = ((f - A("s2-sawaal") + i * 47) % 240) / 240;
      const dir = i % 2 ? 1 : -1;
      const at: V3 = [(i % 3) - 1 + 0.3 * dir, 0, dir > 0 ? -16 + 18 * loop : 4 - 18 * loop];
      out.push({ key: `c${i}`, at, h: i === 2 || i === 5 ? 1.64 : 1.76, face: [0, 0, dir], draw: man(look, pose(f, { walk: 1, step: f / (4 + (i % 3) * 0.5), lean: 3, armF: [25, 30], armB: [20, 30], mouth: i % 3 ? "neutral" : "smile" }, 50 + i), dir < 0) });
    });
    return out;
  }
  if (id === "s3-farmaya") {
    const p = walk3At(f);
    out.push({ key: "m", at: p, h: 1.8, face: dirTo(p, [p[0] + 0.6, 0, p[2] + 2]), draw: man(MERCHANT, pose(f, { walk: f > A("s3-farmaya") + 6 ? 1 : 0, step: f / 4.6, lean: -2, headTilt: -8, brow: -0.2, mouth: "smile", armF: [30, 40], armB: [25, 30] }, 5)) });
    // two worshippers leaving after him, a stall keeper, a boy
    out.push({ key: "w1", at: [MASJID_OUT[0] - 0.3, 0, MASJID_OUT[2] - 1.2 + 2.0 * ck(f, A("s3-farmaya") + 50, B("s3-farmaya"))], h: 1.74, face: [0.2, 0, 1], draw: man(CROWD[1], pose(f, { walk: 1, step: f / 4.4, armF: [25, 30], armB: [20, 30] }, 61)) });
    out.push({ key: "w2", at: [2.0, 0, 0.6], h: 1.72, face: [-1, 0, 0.2], draw: man(CROWD[3], pose(f, { armF: [50 + sn(f, 6) * 15, 70], armB: [20, 40], talk: 0.3 * Math.abs(sn(f, 2.3)) }, 62)) });
    return out;
  }
  // s4: the walk of wrongs (also the background of the end close-up)
  const { at: me, moving } = walk4At(f);
  const w = wrongAt(f);
  const k = w >= 0 ? ck(f, WRONG[w] - 8, WRONG[w] + 6) : 0;
  const target = w >= 0 ? V_SOUK[w] : [me[0], 0, me[2] - 2];
  const mp: Partial<MusafirPose> = moving
    ? { walk: 1, step: f / 4.2, lean: 3, armF: [25, 30], armB: [20, 30], brow: -0.4, mouth: "neutral", headTilt: -6 }
    : w === 0
      ? { brow: -0.9, mouth: "open", talk: 0.4 + 0.6 * Math.abs(nT), armF: [90 + 10 * k, 10], armB: [30, 40], lean: 8, headTilt: -4 } // cursing, finger out
      : w === 1
        ? { brow: -0.8, mouth: "open", talk: 0.5 * Math.abs(nT), armF: [95, 0], armB: [40, 50], lean: 4, headTilt: -8 } // pointing: "he did it!"
        : w === 2
          ? { brow: -0.5, mouth: "smile", armF: [70 - 40 * k, 60 + 40 * k], armB: [20, 40], grip: k > 0.6, lean: 14 * (1 - k), headTilt: 10 } // scoops her coins
          : w === 3
            ? { brow: -1, mouth: "open", armF: [150 - 110 * k, 30], armB: [40, 40], grip: true, lean: -6 + 18 * k } // the blow
            : { brow: -1, mouth: "open", armF: [140 - 70 * Math.abs(sn(f, 3)) * k, 20], armB: [30, 40], grip: true, lean: 6 }; // beating the porter
  out.push({ key: "m", at: me, h: 1.8, face: dirTo(me, target as V3), to: w >= 0 && !moving ? `v${w}` : undefined, draw: man(MERCHANT, pose(f, mp, 5)) });
  VICTIMS.forEach((look, i) => {
    const at = V_SOUK[i];
    const hit = f >= WRONG[i] - 2;
    const kk = ck(f, WRONG[i] - 2, WRONG[i] + 12);
    let p: Partial<MusafirPose>;
    if (i === 0) p = hit ? { brow: 0.9, mouth: "sad", lean: -8 * kk, headTilt: 12, armF: [140, 60], armB: [140, 60], grip: true } : { walk: 0, armF: [140, 60], armB: [140, 60], grip: true, lean: 6 };
    else if (i === 1) p = hit ? { brow: 1, mouth: "open", armF: [60 + 40 * kk, 70], armB: [60 + 30 * kk, 70], lean: -6, headTilt: -6 } : { armF: [30, 50], armB: [20, 40], talk: 0.3 * Math.abs(sn(f, 2.1)) };
    else if (i === 2) p = hit ? { brow: 1, mouth: "sad", armF: [80, 40], armB: [60, 60], lean: -4, headTilt: 8 } : { armF: [70, 80], armB: [40, 60], lean: 6, headTilt: 8 };
    else if (i === 3) p = hit ? { kneel: kk, lean: 30 * kk, headTilt: 20 * kk, brow: 1, mouth: "open", armF: [40 + 60 * kk, 40], armB: [60, 40] } : { armF: [40, 50], armB: [20, 40], mouth: "neutral" };
    else p = hit ? { kneel: 0.6 * kk, lean: 20 * kk, headTilt: -10, brow: 1, mouth: "open", armF: [150, 70], armB: [130, 70] } : { lean: 18, armF: [150, 60], armB: [140, 60], grip: true, headTilt: 8 };
    out.push({ key: `v${i}`, at, h: look === BOY ? 1.3 : look === WIDOW ? 1.66 : 1.78, face: dirTo(at, hit ? me : [at[0], 0, at[2] + 2]), to: hit ? "m" : undefined, draw: man(look, pose(f, p, 20 + i)) });
  });
  // onlookers turning their heads at the slander
  [CROWD[0], CROWD[4]].forEach((look, i) => {
    const at: V3 = [i ? 2.4 : -2.1, 0, i ? -2.6 : -3.4];
    const turned = f >= W.ilzaam;
    out.push({ key: `o${i}`, at, h: 1.76, face: turned ? dirTo(at, V_SOUK[1]) : [0, 0, 1], draw: man(look, pose(f, { brow: turned ? 0.6 : 0, mouth: turned ? "open" : "neutral", armF: [30, 50], armB: [20, 40] }, 70 + i)) });
  });
  return out;
};

// ------------------------------------------------------------------ 3D worlds
const QiyamatWorld: React.FC<{ f: number; t: number }> = ({ f, t }) => {
  const id = sidAt(f);
  const close = id === "s6-aag" ? io(ck(f, W.aag - 8, B("s6-aag") - 4)) : 0;
  const dim = id === "s6-aag" ? 0.25 + 0.5 * close : 0;
  const cracks = id === "s6-aag" ? ck(f, W.aag - 2, B("s6-aag")) : 0;
  return (
    <>
      <fog attach="fog" args={[dim > 0.3 ? "#e8d8c0" : "#fff6e4", 30, 220]} />
      <QiyamatPlain t={t} dim={dim} />
      <JannatGate t={t} close={close} glow={1 - 0.3 * close} />
      <FireCracks at={[Q_STOP[0], 0, Q_STOP[2]]} t={t} k={cracks} />
    </>
  );
};

const World: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  const t = f / 30;
  const shot = shotAt(f);
  const [focus, range] = focusAt(f);
  const actors = actorsAt(f, ctx);
  const place = placeOf(f);
  return (
    <>
      <CameraRig shot={shot} />
      {place === "souk" && (
        <>
          <fog attach="fog" args={["#f4dcb4", 30, 140]} />
          <SoukSet t={t} />
        </>
      )}
      {place === "qiyamat" && <QiyamatWorld f={f} t={t} />}
      {lampsAt(f).map((l, i) => (
        <DeedLantern key={i} at={l.at} t={t} glow={l.glow} s={l.s} seed={i} />
      ))}
      {stonesAt(f).map((p, i) => (
        <SinStone key={i} at={p} t={t} seed={i} s={1.1} />
      ))}
      {actors.map((a) => (
        <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.26} opacity={place === "souk" ? 0.3 : 0.18} />
      ))}
      <PostFX focus={focus} range={range} bloom={place === "qiyamat" ? 0.9 : 0.5} saturation={place === "qiyamat" ? 0.12 : 0.22} contrast={0.12} brightness={place === "qiyamat" ? 0.05 : 0.03} />
    </>
  );
};

// ------------------------------------------------------------------ 2D layer
const CutOuts: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  if (isCU(f)) return null;
  const cam = shotCamera(shotAt(f), VW, VH);
  const place = placeOf(f);
  const dimK = sidAt(f) === "s6-aag" ? ck(f, W.aag - 8, B("s6-aag")) : 0;
  const tone = place === "souk" ? "brightness(1.03) saturate(1.05)" : `brightness(${1.06 - 0.3 * dimK}) sepia(${0.08 + 0.1 * dimK})`;
  const list = actorsAt(f, ctx)
    .map((a) => ({ a, p: project(cam, a.at, VW, VH), q: project(cam, [a.at[0] + a.face[0], a.at[1] + a.face[1], a.at[2] + a.face[2]], VW, VH) }))
    .filter(({ p }) => p.inFront && p.dist > 0.6 && p.x > -900 && p.x < VW + 900)
    .sort((x, y) => y.p.dist - x.p.dist);
  return (
    <>
      {list.map(({ a, p, q }) => (
        <g key={a.key} transform={`translate(${p.x} ${p.y})`} style={{ filter: tone }}>
          {a.draw(p.pxPerM * a.h, q.x < p.x)}
        </g>
      ))}
    </>
  );
};

/** Coloured light falling on a close-up from one side. */
const SideLight: React.FC<{ f: number; color: string; side?: "l" | "r"; o?: number; id: string }> = ({ f, color, side = "l", o = 0.35, id }) => (
  <>
    <defs>
      <radialGradient id={`mk-${id}`} cx={side === "l" ? "0.05" : "0.95"} cy="0.6" r="0.9">
        <stop offset="0" stopColor={color} stopOpacity={o * (0.88 + 0.12 * sn(f, 2.3))} />
        <stop offset="1" stopColor={color} stopOpacity={0} />
      </radialGradient>
    </defs>
    <rect width={VW} height={VH} fill={`url(#mk-${id})`} style={{ mixBlendMode: "screen" }} />
  </>
);

const FaceCU: React.FC<{ f: number; a: number; b: number; look: Partial<Look>; p: Partial<FrontPose>; light?: "l" | "r"; warm?: string; seed?: number; push?: number; s0?: number; id: string }> = ({
  f,
  a,
  b,
  look,
  p,
  light = "l",
  warm = "#ffa850",
  seed = 5,
  push = 0.2,
  s0 = 1.7,
  id,
}) => {
  const k = ck(f, a, b);
  const s = s0 + push * io(k);
  return (
    <>
      <g transform={`translate(${VW / 2 + sn(f, 46) * 12} ${1560 + sn(f, 53) * 6})`}>
        <MusafirFront x={0} y={0} s={s} look={look} pose={{ t: f / 30, eyeOpen: blink(f, seed), ...p }} light={light} />
      </g>
      <SideLight f={f} color={warm} side={light} o={0.34} id={id} />
    </>
  );
};

/** Gold lantern glints flying past the hook close-up (the deeds leaving him). */
const LeavingGlints: React.FC<{ f: number }> = ({ f }) => {
  const k = ck(f, HOOK_CU[0] - 6, HOOK_CU[0] + 30);
  if (k <= 0 || k >= 1) return null;
  return (
    <g style={{ mixBlendMode: "screen" }}>
      {[0, 1, 2, 3].map((i) => {
        const x = VW * (0.2 + i * 0.22) + k * 160 * (i % 2 ? 1 : -1);
        const y = 900 - k * 1100 - i * 60;
        return <circle key={i} cx={x} cy={y} r={40 - 20 * k} fill="#ffd870" opacity={0.75 * (1 - k)} />;
      })}
    </g>
  );
};

const Picture: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  const t = f / 30;
  const place = placeOf(f);
  return (
    <>
      <CutOuts f={f} ctx={ctx} />
      {isCU(f) && <rect width={VW} height={VH} fill={cuPlace(f) === "qiyamat" ? "#f8eed8" : "#1a1008"} opacity={cuPlace(f) === "qiyamat" ? 0.25 : 0.38} />}
      {inR(f, HOOK_CU) && (
        <FaceCU id="hk" f={f} a={HOOK_CU[0]} b={HOOK_CU[1]} look={MERCHANT} light="r" warm="#ffe0a0" push={0.35} p={{ brow: 0.9, wide: 0.9, lookX: 0.1, lookY: -0.5, mouth: "open", tilt: -3, turn: 0.1 }} />
      )}
      <LeavingGlints f={f} />
      {inR(f, END_CU) && (
        <FaceCU
          id="en"
          f={f}
          a={END_CU[0]}
          b={END_CU[1]}
          look={BOY}
          s0={1.9}
          light="l"
          warm="#ffc070"
          push={0.12}
          p={{ brow: 0.7 - 0.5 * ck(f, END_CU[0] + 30, END_CU[0] + 80), wide: 0.4, lookX: 0.05, lookY: -0.35, mouth: "sad", tilt: 3 + sn(f, 40) * 2, turn: -0.1, tear: 0.6 }}
        />
      )}
      {/* air: sun dust in the souk, gold motes on the plain */}
      {!isCU(f) && (
        <g style={{ mixBlendMode: "screen" }}>
          <DustMotes t={t} x={0} y={200} w={VW} h={1500} n={place === "qiyamat" ? 36 : 22} o={place === "qiyamat" ? 0.5 : 0.3} />
        </g>
      )}
      {/* sun shafts through the souk cloths */}
      {place === "souk" && !isCU(f) && <path d={`M ${VW * 0.55} 0 L ${VW * 0.85} 0 L ${VW * 0.55} ${VH} L ${VW * 0.1} ${VH} Z`} fill="#fff0c8" opacity={0.08 + 0.03 * sn(f, 25)} style={{ mixBlendMode: "screen" }} />}
      {/* red glow rising from below at the Fire line */}
      {sidAt(f) === "s6-aag" && !isCU(f) && f > W.aag - 8 && <rect y={VH * 0.55} width={VW} height={VH * 0.45} fill="#ff3a10" opacity={0.18 * ck(f, W.aag - 2, B("s6-aag"))} style={{ mixBlendMode: "screen" }} />}
      {/* soft dip on every cut (0.5 s); white into the plain */}
      {CUTS.map((c) => (f > c - 8 && f < c + 8 ? <rect key={c} width={VW} height={VH} fill={whiteCut(c) ? "#fffaf0" : "#06050a"} opacity={(whiteCut(c) ? 0.85 : 0.6) * (1 - Math.abs(f - c) / 8)} /> : null))}
    </>
  );
};

// ------------------------------------------------------------------ overlay
const textStyle = (size: number, color = "#ffd25a"): React.CSSProperties => ({
  fontFamily: "Inter, 'DejaVu Sans', sans-serif",
  fontWeight: 900,
  fontSize: size,
  color,
  textAlign: "center",
  WebkitTextStroke: `${Math.round(size / 9)}px #1a1208`,
  paintOrder: "stroke fill",
  textShadow: "0 8px 18px rgba(0,0,0,0.45)",
});
const END = A("s7-end") + 10;
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const q0 = W.kangaal - 4;
  const q1 = B("s1-hook");
  return (
    <AbsoluteFill>
      {f >= q0 && f < q1 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 250, opacity: interpolate(f, [q0, q0 + 8, q1 - 8, q1], [0, 1, 1, 0]) }}>
          <div style={textStyle(112)}>{tr(lang, { ur: "Phir bhi kangaal?", en: "Still bankrupt?" })}</div>
        </AbsoluteFill>
      )}
      {f >= W.poocha && f < B("s2-sawaal") && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 300, opacity: interpolate(f, [W.poocha, W.poocha + 10, B("s2-sawaal") - 10, B("s2-sawaal")], [0, 1, 1, 0]) }}>
          <div style={{ ...textStyle(46, "#fff2d0"), WebkitTextStroke: "5px #1a1208" }}>Sahih Muslim 2581</div>
        </AbsoluteFill>
      )}
      {f >= END && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 230, opacity: Math.min(1, (f - END) / 10) }}>
          <div style={{ ...textStyle(100), maxWidth: 960, lineHeight: 1.08 }}>{tr(lang, { ur: "Nekiyan kamana aasaan… bachaana mushkil.", en: "Easy to earn… hard to keep." })}</div>
          <div style={{ ...textStyle(34, "#fff2d0"), WebkitTextStroke: "4px #1a1208", marginTop: 24, maxWidth: 900 }}>Sahih Muslim 2581</div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (nominal frames, real CC0 recordings)
const s = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const SFX: FilmVisuals["sfx"] = [
  s("breeze.mp3", 0, 0.25, B("s1-hook")),
  s("magic-shimmer.mp3", 0, 0.3),
  s("heartbeat-slow.mp3", W.namaz1, 0.25, B("s1-hook")),
  s("wings.mp3", W.kangaal - 4, 0.3),
  s("boom.mp3", W.kaise, 0.25),
  s("city-street.mp3", A("s2-sawaal"), 0.2, B("s4-gunah")),
  s("crowd-murmur.mp3", A("s2-sawaal"), 0.12, B("s3-farmaya")),
  s("pigeon.mp3", A("s2-sawaal") + 10, 0.25),
  s("magic-shimmer.mp3", W.namaz3, 0.18),
  s("crowd-gasps.mp3", W.ilzaam + 4, 0.25),
  s("coins.mp3", W.maal, 0.4),
  s("rock-impact.mp3", W.khoon + 2, 0.3),
  s("stick-tap.mp3", W.maara, 0.35),
  s("boom.mp3", A("s5-nekiyan"), 0.3),
  s("magic-shimmer.mp3", A("s5-nekiyan"), 0.35),
  ...FLY.map((fr) => s("magic-shimmer.mp3", fr, 0.22)),
  s("breeze.mp3", A("s5-nekiyan"), 0.2, B("s6-aag")),
  s("heartbeat-slow.mp3", W.khatam, 0.35, B("s6-aag")),
  s("rumble.mp3", W.gunah6, 0.35),
  s("gasp.mp3", W.daal, 0.35),
  s("boom.mp3", W.aag, 0.3),
  s("fire-crackle.mp3", W.aag, 0.25, B("s6-aag") + 8),
  s("storm-wind.mp3", W.aag - 8, 0.18, B("s6-aag")),
  s("breeze.mp3", A("s7-end"), 0.2, B("s7-end") + 120),
];

// ------------------------------------------------------------------ scenes
const scene = (id: Sid): SceneVisual => ({
  nominal: [A(id), B(id)],
  beats: [0, 1, 2, 3].map((i) => L[`${id}#${i}`]).filter((x): x is number => x !== undefined),
  world: (f, ctx) => <World f={f} ctx={ctx} />,
  render: (f, ctx) => <Picture f={f} ctx={ctx} />,
});

/** Solid parts of the souk the camera must stay out of: [x0, x1, y0, y1, z0, z1] (frame check). */
const SOLIDS: [number, number, number, number, number, number][] = [
  [-40, -SOUK_W, 0, 6.2, -40, 20],
  [SOUK_W, 40, 0, 6.2, -40, 20],
];

export const muflisKaunVisuals: FilmVisuals = {
  inspect: (f, ctx) => ({
    closeUp: isCU(f),
    shot: shotAt(f),
    actors: actorsAt(f, ctx).map(({ key, at, h, face, to, sit }) => ({ key, at, h: sit ? h * 0.62 : h, face, to })),
    solids: placeOf(f) === "souk" ? SOLIDS : [],
  }),
  scenes: Object.fromEntries(SIDS.map((id) => [id, scene(id)])),
  sfx: SFX,
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
};
