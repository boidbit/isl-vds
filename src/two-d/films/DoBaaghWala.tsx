// Do Baagh Wala (do-baagh-wala): the parable of the man with two gardens, Quran, Surah Al-Kahf 18:32-44, with a
// present-day mirror at the end (a young man about to post his new bike as "Self made" types "MashaAllah" instead).
// Hybrid 3D (no ink, no Blender): one three.js garden (Baagh3D: two vineyards, palms, crops, the river between them,
// the gate) that goes from a green noon to a storm night to a grey dawn of ruin, and a modern street at sunset
// (Aaj3D). Our 2D puppets stand in both as cut-outs. Nothing depicts Allah: His power is only told by the narrator
// and shown by the garden and the sky. All dialogue is the Quran's own (18:34-42); the storm and the faces are imagined.
// Nominal frames = the Urdu voice (DoBaaghWalaClock.ts) + Whisper word times (films/do-baagh-wala/words-ur.json).

import React, { useState } from "react";
import { AbsoluteFill, continueRender, delayRender, interpolate, staticFile } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx, type SceneVisual } from "../film/types";
import { blink, VH, VW } from "../kit";
import { DustMotes } from "../library/Courtyard";
import { BASE_POSE, LOOKS, Musafir, type Look, type MusafirPose } from "../Musafir";
import { MusafirFront, type FrontPose } from "../FrontFace";
import { Blob, CameraRig, moveShot, PostFX, project, shotCamera, type Shot, type V3 } from "../../three-d/library/World3D";
import { BaaghSet, Basket3D, Birds, GardenClouds, StormFront, GardenLights, GardenSky, HeroBunch, SKY_SUNSET, skyMix } from "../../three-d/library/Baagh3D";
import { AajStreet, Bike3D } from "../../three-d/library/Aaj3D";
import { L, R } from "./DoBaaghWalaClock";
import WORDS from "../../../films/do-baagh-wala/words-ur.json";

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
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

// ------------------------------------------------------------------ word frames (Urdu voice, Whisper)
const WD = WORDS as unknown as Record<string, [string, number][]>;
const wd = (id: Sid, i: number, k: number) => {
  const ws = WD[`${id}#${i}`];
  if (!ws || !ws.length) return LN(id, i);
  return LN(id, i) + Math.round(ws[Math.min(k, ws.length - 1)][1] * 30);
};
const W = {
  aadmi: wd("s1-hook", 0, 7),
  mal: wd("s1-hook", 0, 10),
  sirf: wd("s1-hook", 0, 13),
  jumle: wd("s1-hook", 0, 15),
  quran: LN("s2-baagh", 0),
  baagh: LN("s2-baagh", 1),
  khajoor: wd("s2-baagh", 1, 8),
  khet: wd("s2-baagh", 1, 13),
  nehar: wd("s2-baagh", 1, 16),
  phal: LN("s2-baagh", 2),
  kami: wd("s2-baagh", 2, 6),
  ekDin: LN("s3-akad", 0),
  gareeb: wd("s3-akad", 0, 4),
  main: wd("s3-akad", 0, 7),
  log: wd("s3-akad", 0, 13),
  akad: LN("s3-akad", 1),
  mujhe: wd("s3-akad", 1, 7),
  qayamat: wd("s3-akad", 1, 14),
  dost: LN("s4-dost", 0),
  mitti: wd("s4-dost", 0, 12),
  jab: LN("s4-dost", 1),
  masha: wd("s4-dost", 1, 12),
  ho: LN("s4-dost", 2),
  aasmaan: wd("s4-dost", 2, 10),
  phir5: LN("s5-tabahi", 0),
  tabahi: wd("s5-tabahi", 0, 4),
  belen: LN("s6-subah", 0),
  haath: wd("s6-subah", 0, 10),
  aurBola: LN("s6-subah", 1),
  kaash: wd("s6-subah", 1, 2),
  naKoi: LN("s6-subah", 2),
  aaj: LN("s7-aaj", 0),
  bike: wd("s7-aaj", 0, 5),
  phone: wd("s7-aaj", 0, 8),
  sawaal: LN("s7-aaj", 1),
  aurAap: LN("s8-end", 0),
};

// ------------------------------------------------------------------ people (all new looks for this film)
/** The garden owner: young, trimmed black beard, saffron silk robe, emerald waistcoat, maroon sash, proud lids. */
const RICH: Partial<Look> = {
  robe: "#e8a030", robeShade: "#c4821c", vest: "#1f6a4a", sash: "#8a1f3a", turban: "#f6ecd2", turbanShade: "#dccaa0",
  beard: "#1a120c", beardLength: 0.6, skin: "#d39a6a", skinShade: "#b47e50", face: "square", nose: "hook", eyes: 0.95, eyeShape: "almond", lid: 0.32,
  browStyle: "straight", brows: 1.15, build: 1.12, height: 1.04, age: 0.22, iris: "#3a2414",
};
/** The poor friend: thin, patched brown wool, plain sand turban, greying beard, soft round eyes. */
const DOST: Partial<Look> = {
  robe: "#8a7458", robeShade: "#6e5a42", sash: "#4a3a2a", shoulderCloth: "#a89478", turban: "#c4b494", turbanShade: "#a89878",
  beard: "#5a4632", beardLength: 1.1, beardGrey: true, skin: "#b8805a", skinShade: "#9a6644", face: "long", nose: "big", eyes: 1.06, eyeShape: "round",
  browStyle: "soft", build: 0.86, height: 0.97, age: 0.55,
};
const WORKER1: Partial<Look> = { ...LOOKS.mazdoor, turban: "#d8d0b8", turbanShade: "#bcb498", face: "round", nose: "small", build: 1.0 };
const WORKER2: Partial<Look> = { ...LOOKS.kisan, face: "square", eyeShape: "narrow", beardLength: 0.4, height: 0.95 };
const WORKER3: Partial<Look> = { ...LOOKS.hammal, robe: "#c8b898", robeShade: "#a89878", turban: "#8a5a3a", turbanShade: "#6a4228", face: "long", beardLength: 0.8 };
/** Today's young man: bare head with hair, light beard, navy kurta (no sash). */
const BOY: Partial<Look> = {
  headwear: "none", hair: 1, beard: "#1a120c", beardLength: 0, robe: "#2a3a5a", robeShade: "#1e2a44", sash: "#2a3a5a", turban: "#2a3a5a", turbanShade: "#1e2a44",
  skin: "#c98d60", skinShade: "#a87048", face: "long", nose: "small", eyes: 1.05, eyeShape: "almond", browStyle: "arched", build: 0.95, height: 1.0, age: 0.05, sandal: "#2a2a2e",
};

// ------------------------------------------------------------------ places + timeline
const isAaj = (f: number) => f >= A("s7-aaj");
const RUIN_SCENES: Sid[] = ["s1-hook", "s6-subah"];
/** Garden state per frame: ruin (0 green .. 1 collapsed), storm, dawn grey, wind. */
const garden = (f: number) => {
  const id = sidAt(f);
  if (RUIN_SCENES.includes(id)) return { ruin: 1, storm: 0.1, dawn: 1, wind: 0.35 };
  if (id === "s5-tabahi") return { ruin: 0.65 * ck(f, W.tabahi - 6, B("s5-tabahi")), storm: 1, dawn: 0, wind: 3.2 };
  const storm = id === "s4-dost" ? 0.6 * ck(f, W.aasmaan, B("s4-dost")) : 0;
  return { ruin: 0, storm, dawn: 0, wind: 1 + storm * 3 };
};

const GATE_PATH: V3 = [-12.2, 0, 4.9]; // outside the gate, where they talk
const RICH_TALK: V3 = [-12.0, 0, 5.0];
const DOST_TALK: V3 = [-13.6, 0, 5.6];
const RICH_IN: V3 = [-12.3, 0, -4.0]; // inside, arms wide under the vines
const RICH_S4: V3 = [-12.0, 0, -5.0];
const DOST_S4: V3 = [-12.95, 0, -3.65];
const KNEEL: V3 = [-12.4, 0, -6.2]; // kneeling in the ruin
const HOOK_BUNCH: V3 = [-11.2, 0.98, -4.3];
const RIPE_BUNCH: V3 = [-6.65, 1.55, -5.05];
const BOY_AT: V3 = [4.9, 0.16, -6.0];
const BIKE_AT: V3 = [3.25, 0, -6.25];
const WALK: [number, number] = [W.akad + 4, W.mujhe - 4];
const richWalk = (f: number): V3 => {
  const k = io(ck(f, WALK[0], WALK[1]));
  return [lerp(GATE_PATH[0], RICH_IN[0], k), 0, lerp(GATE_PATH[2], RICH_IN[2], k)];
};
const dostWalk = (f: number): V3 => {
  const k = io(ck(f, WALK[0] + 24, WALK[1] + 16));
  return [lerp(DOST_TALK[0], DOST_S4[0], k), 0, lerp(DOST_TALK[2], -1.6, k)];
};

// close-ups (2D front faces) + the phone insert
const RICH_CU1: [number, number] = [W.main - 4, W.log];
const DOST_CU: [number, number] = [W.jab - 4, W.masha];
const RICH_CU2: [number, number] = [W.aurBola - 4, W.naKoi - 4];
const PHONE: [number, number] = [W.phone - 4, B("s7-aaj")];
const BOY_CU: [number, number] = [A("s8-end"), B("s8-end") + 70];
const CUS = { RICH_CU1, DOST_CU, RICH_CU2, BOY_CU };
const isCU = (f: number) => Object.values(CUS).some((r) => inR(f, r));
const isPhone = (f: number) => inR(f, PHONE);

// ------------------------------------------------------------------ camera
type Seg = { a: number; b: number; s0: Shot; s1: Shot };
const sh = (pos: V3, at: V3, fov = 42): Shot => ({ pos, at, fov });
const orbit = (c: V3, r: number, h: number, a: number, lookY = 1.3, fov = 42): Shot => sh([c[0] + r * Math.sin(a), h, c[2] - r * Math.cos(a)], [c[0], lookY, c[2]], fov);
/** Over-the-shoulder for a tall portrait frame: behind `back`, a little to `side`, looking at `front`'s face. */
const ots = (back: V3, front: V3, side = 1, dist = 2.0, fov = 38): Shot => {
  const dx = front[0] - back[0];
  const dz = front[2] - back[2];
  const n = Math.hypot(dx, dz) || 1;
  const [ux, uz] = [dx / n, dz / n];
  return sh([back[0] - ux * dist + uz * 1.0 * side, 1.72, back[2] - uz * dist - ux * 1.0 * side], [front[0], 1.42, front[2]], fov);
};
/** Two people in one portrait frame: from the side of their line, far enough back, one a little nearer than the other. */
const two = (a: V3, b: V3, side = 1, d = 6, along = -1.2, h = 1.6, fov = 40): Shot => {
  const dx = b[0] - a[0];
  const dz = b[2] - a[2];
  const n = Math.hypot(dx, dz) || 1;
  const [ux, uz] = [dx / n, dz / n];
  const m: V3 = [(a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2];
  return sh([m[0] + uz * d * side + ux * along, h, m[2] - ux * d * side + uz * along], [m[0], 1.15, m[2]], fov);
};
// the hook bunch, seen from the side (the kneeling man is out of this frame: a cut-out can't stand behind 3D fruit)
const HOOK_A = sh([-10.25, 1.02, -4.45], [-11.2, 0.92, -4.3], 34);
const HOOK_B = sh([-10.45, 1.0, -4.42], [-11.2, 0.92, -4.3], 28);
const HOOK_END = 46; // the dried bunch alone for ~1.5 s, then his face
const SEGS: Seg[] = [
  // s1: macro on a dried bunch hanging off a fallen beam, focus racks to the kneeling man behind / low wide through
  //     the collapsed vines
  { a: 0, b: HOOK_END, s0: HOOK_A, s1: HOOK_B },
  { a: HOOK_END, b: W.sirf - 6, s0: sh([-10.3, 1.5, -0.6], [-12.4, 0.7, -6.2], 40), s1: sh([-10.6, 1.4, -1.5], [-12.4, 0.7, -6.2], 38) },
  { a: W.sirf - 6, b: B("s1-hook"), s0: sh([-8.9, 0.55, -1.0], [-12.4, 0.75, -6.2], 44), s1: sh([-9.5, 0.55, -2.0], [-12.4, 0.8, -6.2], 42) },
  // s2: aerial dive with the birds into the green garden / along the palms / skimming the crops / low on the river /
  //     under the canopy with the pickers / push in on a ripe bunch in the sun
  { a: A("s2-baagh"), b: W.khajoor, s0: sh([2, 34, 32], [-6, 0, -20], 52), s1: sh([-2, 13, 11], [-7, 1, -18], 48) },
  { a: W.khajoor, b: W.khet, s0: sh([-17.5, 3.0, 4], [-21, 4, -8], 46), s1: sh([-16.6, 2.6, -4], [-21.5, 4.6, -16], 46) },
  { a: W.khet, b: W.nehar, s0: sh([3.3, 1.75, 7.0], [1.6, 0.4, -12], 46), s1: sh([3.0, 1.6, 1.0], [1.2, 0.4, -14], 46) },
  { a: W.nehar, b: W.phal, s0: sh([0.08, 0.62, 3.2], [0, 0.0, -22], 44), s1: sh([-0.05, 0.5, -2.8], [0.1, 0.05, -24], 44) },
  { a: W.phal, b: W.kami, s0: sh([-7.5, 1.4, -2.6], [-7.35, 1.15, -14], 42), s1: sh([-7.5, 1.38, -5.0], [-7.3, 1.15, -16], 42) },
  { a: W.kami, b: B("s2-baagh"), s0: sh([-6.98, 1.62, -4.32], [-6.65, 1.45, -5.05], 34), s1: sh([-6.86, 1.58, -4.6], [-6.65, 1.45, -5.05], 30) },
  // s3: low angle up at the proud owner on the path / over his shoulder to the poor friend / (his face) / wide: his
  //     men with full baskets behind him / from inside the garden as he struts in through the gate / low orbit as he
  //     spreads his arms under the vines
  { a: A("s3-akad"), b: W.gareeb, s0: sh([-11.75, 0.45, 9.2], [-12.0, 1.55, 5.0], 46), s1: sh([-11.8, 0.42, 8.7], [-12.0, 1.6, 5.0], 44) },
  { a: W.gareeb, b: RICH_CU1[0], s0: ots(RICH_TALK, DOST_TALK, 1, 2.1), s1: ots(RICH_TALK, DOST_TALK, 1, 1.85, 35) },
  { a: RICH_CU1[1], b: W.akad, s0: sh([-11.4, 2.2, 13.8], [-12.2, 1.1, 3.6], 46), s1: sh([-11.6, 2.3, 13.0], [-12.2, 1.15, 3.6], 46) },
  { a: W.akad, b: W.mujhe, s0: sh([-12.9, 1.5, -3.2], [-12.3, 1.35, 3.5], 44), s1: sh([-12.85, 1.5, -6.4], [-12.3, 1.35, -1.0], 44) },
  { a: W.mujhe, b: B("s3-akad"), s0: orbit(RICH_IN, 4.4, 0.6, -0.55, 1.45, 44), s1: orbit(RICH_IN, 4.2, 0.65, 0.4, 1.45, 42) },
  // s4: slow arc around the two men / over the owner's shoulder as the friend takes a handful of earth / (friend's
  //     face) / crane up over the whole garden on MashaAllah / over the friend's shoulder: the owner turns away /
  //     tilt up to the first dark cloud
  { a: A("s4-dost"), b: W.mitti, s0: two(RICH_S4, DOST_S4, 1, 7.8, -1.2), s1: two(RICH_S4, DOST_S4, 1, 7.2, -0.3) },
  { a: W.mitti, b: DOST_CU[0], s0: { ...ots(RICH_S4, DOST_S4, -1, 2.1), at: [DOST_S4[0], 1.05, DOST_S4[2]] }, s1: { ...ots(RICH_S4, DOST_S4, -1, 1.85, 35), at: [DOST_S4[0], 1.0, DOST_S4[2]] } },
  { a: DOST_CU[1], b: W.ho, s0: sh([-11.5, 2.0, -0.8], [-12, 1.5, -6]), s1: sh([-5, 17, 9], [-6, 0, -22], 52) },
  { a: W.ho, b: W.aasmaan, s0: ots(DOST_S4, RICH_S4, 1, 2.1), s1: ots(DOST_S4, RICH_S4, 1, 1.85, 35) },
  { a: W.aasmaan, b: B("s4-dost"), s0: sh([-12.6, 1.5, -1.4], [-12, 2.2, -8], 44), s1: sh([-12.6, 1.3, -1.2], [-10, 9, -40], 52) },
  // s5: the storm night over the whole garden (the one jolt of the film: lightning + thunder)
  { a: A("s5-tabahi"), b: B("s5-tabahi"), s0: sh([-4, 3.3, 6.5], [-10, 1.4, -10], 46), s1: sh([-5.2, 2.8, 4.4], [-11, 1.2, -10], 44) },
  // s6: the hook shot again, then the camera rises and pulls back over the ruin / medium on the kneeling man / (his
  //     face) / straight down from above as it climbs: one man alone in the ruin
  { a: A("s6-subah"), b: A("s6-subah") + HOOK_END, s0: HOOK_A, s1: HOOK_B },
  { a: A("s6-subah") + HOOK_END, b: W.haath, s0: sh([-9.6, 2.4, -0.6], [-12.4, 0.5, -6.6], 44), s1: sh([-8.4, 7.2, 3.0], [-12.4, 0.4, -7], 48) },
  { a: W.haath, b: RICH_CU2[0], s0: sh([-10.4, 1.2, -2.0], [-12.4, 0.7, -6.2], 40), s1: sh([-10.8, 1.1, -2.9], [-12.4, 0.7, -6.2], 37) },
  { a: RICH_CU2[1], b: B("s6-subah"), s0: sh([-9.4, 3.6, -1.4], [-12.4, 0.6, -6.2], 46), s1: sh([-7.2, 8.5, 2.6], [-12.4, 0.4, -6.4], 50) },
  // s7: today: down the sunset street to the young man and his new bike / low on the shining bike / (phone insert)
  { a: A("s7-aaj"), b: W.bike, s0: sh([0.5, 2.5, 8.5], [3.6, 1.2, -6], 46), s1: sh([1.3, 1.8, 0.8], [3.9, 1.0, -6.2], 44) },
  { a: W.bike, b: PHONE[0], s0: sh([2.35, 0.45, -4.5], [3.3, 0.75, -6.3], 40), s1: sh([2.55, 0.4, -4.95], [3.3, 0.75, -6.3], 38) },
];
// s8 + the platform ending (after his face): the camera drifts back down the street, lamps coming on
const END_SEG: Seg = { a: BOY_CU[1], b: BOY_CU[1] + 300, s0: sh([1.2, 1.6, 0.2], [4.0, 1.05, -6.1], 42), s1: sh([0.2, 2.6, 6.5], [3.8, 1.2, -6.4], 46) };
const segAt = (f: number) => (f >= END_SEG.a ? END_SEG : SEGS.find((s) => f >= s.a && f < s.b) ?? null);
const shotAt = (f: number): Shot => {
  let m: Shot;
  if (isCU(f) || isPhone(f)) {
    m = isAaj(f) ? sh([1.6, 1.7, -1.2], [4.1, 1.1, -6.4], 42) : sh([-10.6, 1.6, -1.5], [-12.4, 1.2, -6], 42);
  } else {
    const s = segAt(f) ?? SEGS[SEGS.length - 1];
    m = moveShot(Math.min(f, s.b), s.a, s.b, s.s0, s.s1);
  }
  // breathing drift; a shake in the storm and on the lightning
  const storm = sidAt(f) === "s5-tabahi" ? 1 : 0;
  const jolt = inR(f, [W.tabahi, W.tabahi + 14]) ? 0.06 * (1 - ck(f, W.tabahi, W.tabahi + 14)) : 0;
  const k = 0.012 + storm * 0.02;
  return { ...m, pos: [m.pos[0] + sn(f, 29) * k + sn(f, 1.6) * jolt, m.pos[1] + sn(f, 37) * k + sn(f, 1.3) * jolt, m.pos[2] + sn(f, 43) * k * 0.8] };
};
/** Shot changes that get a soft dip (scene edges and jumps between spots). */
const CUTS = [...SEGS.map((s) => s.a), END_SEG.a, PHONE[0], PHONE[1], ...Object.values(CUS).flatMap((r) => [r[0], r[1]])].filter((a, i, all) => a > 0 && all.indexOf(a) === i);

const focusAt = (f: number): [V3, number] => {
  if (isCU(f) || isPhone(f)) return [[0, 0, -60], 2];
  const s = shotAt(f);
  const id = sidAt(f);
  if (id === "s1-hook" && f < HOOK_END) return [HOOK_BUNCH, 0.45];
  if (id === "s6-subah" && f < A("s6-subah") + HOOK_END) return [HOOK_BUNCH, 0.45];
  if (inR(f, [W.kami, B("s2-baagh")])) return [RIPE_BUNCH, 0.5];
  if (s.pos[1] > 6) return [[0, 0, -10], 60];
  const d: V3 = [s.at[0] - s.pos[0], s.at[1] - s.pos[1], s.at[2] - s.pos[2]];
  const n = Math.hypot(...d);
  const kk = Math.min(4.2, n) / n;
  return [[s.pos[0] + d[0] * kk, s.pos[1] + d[1] * kk, s.pos[2] + d[2] * kk], 4];
};

// ------------------------------------------------------------------ actors
type Actor = { key: string; at: V3; h: number; face: V3; to?: string; sit?: boolean; draw: (s: number, flip: boolean, back: boolean) => React.ReactNode };
const pose = (f: number, p: Partial<MusafirPose>, seed = 0): MusafirPose => ({ ...BASE_POSE, time: f / 30, eyeOpen: blink(f, seed), ...p });
const man = (look: Partial<Look>, p: MusafirPose) => (s: number, flip: boolean, back: boolean) => <Musafir x={0} y={0} scale={s / 370} flip={flip} look={look} pose={p} light="r" noShadow back={back} />;
/** Wringing hands: the two forearms rub over each other. */
const wring = (f: number): Partial<MusafirPose> => ({ armF: [62 + sn(f, 4) * 14, 88 + sn(f, 4, 1) * 10], armB: [58 - sn(f, 4) * 14, 92 - sn(f, 4, 1) * 10], grip: true });

const actorsAt = (f: number, ctx: SceneCtx): Actor[] => {
  const out: Actor[] = [];
  const nT = ctx.talk("narrator");
  const id = sidAt(f);
  if (isAaj(f)) {
    // the young man next to his bike: admires it, then lifts his phone
    const lift = ck(f, W.bike + 10, W.phone);
    out.push({ key: "boy", at: BOY_AT, h: 1.76, face: [-0.85, 0, 0.5], draw: man(BOY, pose(f, { lean: 2, headTilt: 10 + 8 * lift, brow: 0.3, mouth: "smile", armF: [20 + 70 * lift, 20 + 90 * lift], armB: [10 + 60 * lift, 30 + 80 * lift], grip: lift > 0.5, look: 0.4 }, 17)) });
    return out;
  }
  if (RUIN_SCENES.includes(id)) {
    out.push({ key: "rich", at: KNEEL, h: 1.8, sit: true, face: [0.75, 0, 0.65], draw: man(RICH, pose(f, { kneel: 1, lean: 22 + sn(f, 40) * 3, headTilt: 16, brow: -0.9, mouth: "sad", look: -0.5, ...wring(f) }, 3)) });
  } else if (id === "s2-baagh") {
    // the pickers under the canopy
    const pick = (ph: number): Partial<MusafirPose> => ({ armF: [150 + sn(f, 7, ph) * 12, 30 + sn(f, 5, ph) * 20], armB: [120 + sn(f, 9, ph) * 10, 40], headTilt: -18, lean: -4, grip: true });
    out.push({ key: "w1", at: [-7.05, 0, -10.8], h: 1.74, face: [1, 0, 0.1], draw: man(WORKER1, pose(f, { ...pick(0), mouth: "smile" }, 5)) });
    out.push({ key: "w2", at: [-7.85, 0, -13.6], h: 1.7, face: [-1, 0, 0.1], draw: man(WORKER2, pose(f, { ...pick(2), mouth: "neutral" }, 9)) });
  } else if (id === "s3-akad") {
    const talk1 = f < W.akad;
    const at = talk1 ? RICH_TALK : richWalk(f);
    const walking = inR(f, WALK);
    const wide = f >= W.mujhe;
    const show = ck(f, W.log - 4, W.log + 10) * (f < W.akad ? 1 : 0); // sweeps his arm over his men and gardens
    out.push({
      key: "rich",
      at,
      h: 1.86,
      face: talk1 ? [0, 0, 1] : walking ? [0, 0, -1] : [0.15, 0, -1],
      to: talk1 ? "dost" : undefined,
      draw: man(RICH, pose(f, walking ? { walk: 0.9, step: f / 5.4, lean: -6, headTilt: -10, brow: 0.2, mouth: "smile", armF: [24, 20], armB: [18, 20], look: 0.2 } : wide ? { lean: -10, headTilt: -16 + sn(f, 6) * 3, brow: 0.6, mouth: nT > 0.1 ? "open" : "smile", talk: nT, armF: [150 + sn(f, 9) * 6, 5], armB: [146 + sn(f, 9, 1) * 6, 5], look: 0 } : { lean: -7, headTilt: -10, brow: 0.4, mouth: nT > 0.1 ? "open" : "smile", talk: f >= W.main ? nT : 0, armF: show > 0 ? [60 + 70 * show, 10] : [40 + sn(f, 11) * 8, 70], armB: [30, 60], look: 0.2 }, 3)),
    });
    out.push({ key: "dost", at: talk1 ? DOST_TALK : dostWalk(f), h: 1.74, face: talk1 ? [0, 0, -1] : [0.2, 0, -1], to: talk1 ? "rich" : undefined, draw: man(DOST, pose(f, inR(f, [WALK[0] + 24, WALK[1] + 16]) ? { walk: 0.7, step: f / 6, lean: 6, headTilt: 6, brow: -0.2, mouth: "neutral", armF: [20, 30], armB: [14, 30] } : { lean: 6, headTilt: 8, brow: -0.3, mouth: "neutral", armF: [28, 70], armB: [20, 60], look: -0.3 }, 13)) });
    if (f >= W.log && f < W.akad + 20) {
      // his men lined up by the gate with full baskets
      out.push({ key: "w1", at: [-10.2, 0, 3.5], h: 1.74, face: [-0.2, 0, 1], draw: man(WORKER1, pose(f, { lean: 4, headTilt: 6, mouth: "neutral", armF: [40, 80], armB: [40, 80], grip: true }, 5)) });
      out.push({ key: "w2", at: [-14.9, 0, 3.5], h: 1.7, face: [0.2, 0, 1], draw: man(WORKER2, pose(f, { lean: 4, headTilt: 4, mouth: "neutral", armF: [36, 80], armB: [36, 80], grip: true }, 9)) });
      out.push({ key: "w3", at: [-9.0, 0, 4.2], h: 1.78, face: [-0.4, 0, 1], draw: man(WORKER3, pose(f, { lean: 2, headTilt: 2, mouth: "neutral", armF: [30, 60], armB: [20, 40] }, 15)) });
    }
  } else if (id === "s4-dost") {
    const away = f >= W.ho; // the owner turns his back on the warning
    const soil = ck(f, W.mitti - 16, W.mitti) * (1 - ck(f, W.mitti + 30, W.mitti + 50)); // the friend scoops earth
    out.push({ key: "rich", at: RICH_S4, h: 1.86, face: away ? [0.82, 0, 0.58] : [-0.5, 0, 0.85], to: away ? undefined : "dost", draw: man(RICH, pose(f, away ? { lean: -6, headTilt: -14, brow: 0.5, mouth: "smile", armF: [70 + sn(f, 5) * 20, 20], armB: [20, 30], look: 0.5 } : { lean: -6, headTilt: -8, brow: 0.3 + 0.3 * ck(f, W.jab, W.masha), mouth: "neutral", armF: [34, 80], armB: [30, 80], grip: true, look: 0 }, 3)) });
    out.push({ key: "dost", at: DOST_S4, h: 1.74, face: [0.5, 0, -0.85], to: "rich", draw: man(DOST, pose(f, { kneel: soil * 0.55, lean: 6 + 26 * soil, headTilt: 6, brow: 0.2, mouth: nT > 0.1 ? "open" : "neutral", talk: nT, armF: soil > 0.05 ? [20 + 50 * soil, 10] : [50 + sn(f, 5) * 12, 60], armB: [24, 50], grip: soil > 0.3, look: 0 }, 13)) });
  }
  // people who talk to someone face them
  for (const a of out) {
    const t = a.to && out.find((b) => b.key === a.to);
    if (t) {
      const d: V3 = [t.at[0] - a.at[0], 0, t.at[2] - a.at[2]];
      const n = Math.hypot(d[0], d[2]) || 1;
      a.face = [d[0] / n, 0, d[2] / n];
    }
  }
  return out;
};

// ------------------------------------------------------------------ 3D world
const World: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  const t = f / 30;
  const shot = shotAt(f);
  const [focus, range] = focusAt(f);
  const actors = actorsAt(f, ctx);
  if (isAaj(f)) {
    const lamps = ck(f, W.sawaal, B("s8-end") + 120);
    return (
      <>
        <fog attach="fog" args={["#d88a6a", 20, 120]} />
        <GardenSky cols={SKY_SUNSET} sun={[0.15, 0.08, -1]} sunPower={1.4} />
        <CameraRig shot={shot} />
        <directionalLight position={[8, 6, -40]} intensity={2.2} color="#ffb070" />
        <hemisphereLight args={["#ffc8a0", "#3a2a3a", 0.85]} />
        <AajStreet t={t} lamps={lamps} />
        <Bike3D at={BIKE_AT} shine={0.5 + 0.5 * Math.sin(t * 1.4)} />
        <Birds t={t} from={[-30, 22, -60]} dir={[1, 0.02, 0.15]} n={7} speed={4} color="#2a1a20" />
        {actors.map((a) => (
          <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.26} opacity={0.34} />
        ))}
        <PostFX focus={focus} range={range} bloom={0.8} saturation={0.24} contrast={0.12} brightness={0.03} />
      </>
    );
  }
  const g = garden(f);
  const id = sidAt(f);
  const flash = id === "s5-tabahi" ? Math.max(0, 1 - Math.abs(f - W.tabahi) / 5) + Math.max(0, 1 - Math.abs(f - (W.tabahi + 12)) / 3) * 0.6 : 0;
  const fogCol = g.storm > 0.5 ? "#2c3444" : g.dawn > 0.5 ? "#9aa2b0" : "#cfe0ee";
  return (
    <>
      <fog attach="fog" args={[fogCol, g.storm > 0.5 ? 10 : 40, g.storm > 0.5 ? 70 : 260]} />
      <GardenSky cols={skyMix(g.storm, g.dawn)} sunPower={1 - g.storm} />
      <CameraRig shot={shot} />
      <GardenLights storm={g.storm} dawn={g.dawn} flash={flash} />
      <GardenClouds t={t} storm={g.storm} />
      <StormFront t={t} storm={g.storm} />
      <BaaghSet t={t} ruin={g.ruin} wind={g.wind} storm={g.storm} picked={id === "s2-baagh" ? 0.3 : 0} />
      {(id === "s1-hook" || id === "s6-subah") && <HeroBunch at={HOOK_BUNCH} ruin={1} t={t * 0.3} s={1.1} rot={0.4} />}
      {id === "s2-baagh" && <HeroBunch at={RIPE_BUNCH} ruin={0} t={t} s={1.15} />}
      {id === "s2-baagh" && (
        <>
          <Basket3D at={[-6.95, 0, -11.5]} full={1} />
          <Basket3D at={[-7.95, 0, -12.9]} full={0.6} />
        </>
      )}
      {id === "s3-akad" && (
        <>
          <Basket3D at={[-10.45, 0, 3.15]} full={1} />
          <Basket3D at={[-14.6, 0, 3.15]} full={1} />
          <Basket3D at={[-8.7, 0, 3.8]} full={1} s={0.9} />
        </>
      )}
      {g.storm < 0.5 && g.dawn < 0.5 && <Birds t={t} from={[-40, 24, -10]} dir={[1, -0.05, -0.2]} n={11} speed={5} />}
      {id === "s6-subah" && f >= W.naKoi - 10 && <Birds t={t - W.naKoi / 30} from={[-30, 8, -20]} dir={[1, 0.08, 0.1]} n={6} speed={6} color="#101014" />}
      {actors.map((a) => (
        <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.26} opacity={g.storm > 0.5 ? 0.2 : 0.32} />
      ))}
      <PostFX focus={focus} range={range} bloom={g.storm > 0.5 ? 0.9 : 0.55} saturation={g.dawn > 0.5 ? 0.04 : 0.26} contrast={0.13} brightness={g.storm > 0.5 ? 0.04 : 0.03} />
    </>
  );
};

// ------------------------------------------------------------------ 2D layer
const toneAt = (f: number) => {
  if (isAaj(f)) return "brightness(1.0) sepia(0.18) saturate(1.05) hue-rotate(-6deg)";
  const g = garden(f);
  if (g.storm > 0.5) return "brightness(0.72) saturate(0.7) hue-rotate(8deg)";
  if (g.dawn > 0.5) return "brightness(0.86) saturate(0.7)";
  return "brightness(1.03) saturate(1.02)";
};
const CutOuts: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  if (isCU(f) || isPhone(f)) return null;
  const shot = shotAt(f);
  const cam = shotCamera(shot, VW, VH);
  const tone = toneAt(f);
  /** True when the person faces away from the camera (an over-the-shoulder from behind): draw the back view. */
  const away = (a: Actor) => {
    const vx = a.at[0] - shot.pos[0];
    const vz = a.at[2] - shot.pos[2];
    return (a.face[0] * vx + a.face[2] * vz) / (Math.hypot(vx, vz) || 1) > 0.5;
  };
  const list = actorsAt(f, ctx)
    .map((a) => ({ a, p: project(cam, a.at, VW, VH), q: project(cam, [a.at[0] + a.face[0], a.at[1] + a.face[1], a.at[2] + a.face[2]], VW, VH) }))
    .filter(({ p }) => p.inFront && p.dist > 0.6 && p.x > -900 && p.x < VW + 900)
    .sort((x, y) => y.p.dist - x.p.dist);
  const soft = 0;
  return (
    <>
      {list.map(({ a, p, q }) => (
        <g key={a.key} transform={`translate(${p.x} ${p.y})`} style={{ filter: `${tone}${soft > 0.3 ? ` blur(${soft.toFixed(1)}px)` : ""}` }}>
          {a.draw(p.pxPerM * a.h, q.x < p.x, away(a))}
        </g>
      ))}
    </>
  );
};

const SideLight: React.FC<{ f: number; color: string; side?: "l" | "r"; o?: number; id: string }> = ({ f, color, side = "l", o = 0.35, id }) => (
  <>
    <defs>
      <radialGradient id={`db-${id}`} cx={side === "l" ? "0.05" : "0.95"} cy="0.55" r="0.9">
        <stop offset="0" stopColor={color} stopOpacity={o * (0.85 + 0.15 * sn(f, 2.3))} />
        <stop offset="1" stopColor={color} stopOpacity={0} />
      </radialGradient>
    </defs>
    <rect width={VW} height={VH} fill={`url(#db-${id})`} style={{ mixBlendMode: "screen" }} />
  </>
);

/** Full-frame front face over a soft, blurred backdrop of the place. */
const FaceCU: React.FC<{ f: number; a: number; b: number; look: Partial<Look>; p: Partial<FrontPose>; bg: [string, string]; light?: "l" | "r"; warm?: string; seed?: number; push?: number; id: string }> = ({ f, a, b, look, p, bg, light = "l", warm = "#ffd890", seed = 5, push = 0.2, id }) => {
  const k = ck(f, a, b);
  const s = 1.7 + push * io(k);
  return (
    <>
      <defs>
        <linearGradient id={`bg-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={bg[0]} />
          <stop offset="1" stopColor={bg[1]} />
        </linearGradient>
      </defs>
      <rect width={VW} height={VH} fill={`url(#bg-${id})`} opacity={0.55} />
      <g transform={`translate(${VW / 2 + sn(f, 46) * 12} ${1560 + sn(f, 53) * 6})`}>
        <MusafirFront x={0} y={0} s={s} look={look} pose={{ t: f / 30, eyeOpen: blink(f, seed), ...p }} light={light} />
      </g>
      <SideLight f={f} color={warm} side={light} o={0.34} id={id} />
    </>
  );
};

/** Driving rain + lightning wash (s5). */
const Rain: React.FC<{ f: number; o: number }> = ({ f, o }) => {
  if (o <= 0) return null;
  return (
    <g opacity={o} stroke="#b8c8e0" strokeWidth={3} strokeLinecap="round">
      {Array.from({ length: 140 }, (_, i) => {
        const x = ((i * 97.3 + f * 22) % (VW + 300)) - 150;
        const y = ((i * 211.7 + f * 95) % (VH + 200)) - 100;
        return <line key={i} x1={x} y1={y} x2={x - 26} y2={y + 70} opacity={0.35 + ((i * 7) % 10) / 20} />;
      })}
    </g>
  );
};

/** Leaves torn off in the wind (s5) / a few dry ones drifting at dawn (s6). */
const Leaves: React.FC<{ f: number; n: number; speed: number; color: string; o: number }> = ({ f, n, speed, color, o }) => (
  <g opacity={o}>
    {Array.from({ length: n }, (_, i) => {
      const x = ((i * 173.1 + f * speed * (1 + (i % 3) * 0.4)) % (VW + 200)) - 100;
      const y = ((i * 311.3 + f * speed * 0.35 + Math.sin(f / 9 + i) * 40) % (VH + 100)) - 50;
      return <ellipse key={i} cx={x} cy={y} rx={14} ry={7} fill={color} transform={`rotate(${(f * 9 + i * 40) % 360} ${x} ${y})`} />;
    })}
  </g>
);

/** Earth running through the friend's fingers ("…jisne tumhein mitti se banaya"). */
const Soil: React.FC<{ f: number; x: number; y: number; k: number }> = ({ f, x, y, k }) => (
  <g opacity={k}>
    {Array.from({ length: 26 }, (_, i) => {
      const t = ((f + i * 3) % 26) / 26;
      return <circle key={i} cx={x + Math.sin(i * 2.1) * 10} cy={y + t * 160} r={3 + (i % 3)} fill="#6a5034" opacity={1 - t} />;
    })}
  </g>
);

// ------------------------------------------------------------------ the phone insert (s7)
const CAP1 = "Self made.";
const CAP2 = "MashaAllah";
const phoneText = (f: number) => {
  const del0 = W.sawaal + 40;
  if (f < del0) return CAP1.slice(0, Math.ceil(CAP1.length * ck(f, PHONE[0] + 10, PHONE[0] + 34)));
  const del = Math.floor((f - del0) / 2.5);
  if (del < CAP1.length) return CAP1.slice(0, CAP1.length - del);
  const typed = Math.floor((f - del0 - CAP1.length * 2.5) / 3.2);
  return CAP2.slice(0, Math.max(0, Math.min(CAP2.length, typed)));
};
const PhoneInsert: React.FC<{ f: number; lang: Lang }> = ({ f }) => {
  const k = ck(f, PHONE[0], PHONE[0] + 14);
  const txt = phoneText(f);
  const caret = Math.floor(f / 8) % 2 === 0;
  const thumbDown = f > W.sawaal + 36 && f < B("s7-aaj") - 6;
  const ox = VW / 2 - 300 + sn(f, 40) * 6;
  const oy = 110 + (1 - io(k)) * 140 + sn(f, 47) * 5;
  return (
    <g>
      <rect width={VW} height={VH} fill="#2a1a24" />
      <rect width={VW} height={VH} fill="url(#db-ph)" />
      <defs>
        <radialGradient id="db-ph" cx="0.7" cy="0.2" r="0.9">
          <stop offset="0" stopColor="#ffb070" stopOpacity={0.7} />
          <stop offset="1" stopColor="#ffb070" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="db-photo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f08a5a" />
          <stop offset="1" stopColor="#6a3a5a" />
        </linearGradient>
      </defs>
      {/* hand behind the phone */}
      <path d={`M ${ox - 40} ${oy + 900} Q ${ox - 120} ${oy + 1100} ${ox - 60} ${VH} L ${ox + 660} ${VH} Q ${ox + 700} ${oy + 1100} ${ox + 640} ${oy + 900} Z`} fill="#b87a50" />
      {/* phone */}
      <rect x={ox} y={oy} width={600} height={1220} rx={70} fill="#141418" />
      <rect x={ox + 22} y={oy + 60} width={556} height={1100} rx={30} fill="#f6f4f0" />
      <circle cx={ox + 300} cy={oy + 32} r={8} fill="#2a2a30" />
      {/* "new post" screen: the bike photo */}
      <text x={ox + 60} y={oy + 120} fontFamily="Inter, 'DejaVu Sans', sans-serif" fontWeight={800} fontSize={34} fill="#141418">New post</text>
      <rect x={ox + 50} y={oy + 160} width={500} height={500} rx={18} fill="url(#db-photo)" />
      <circle cx={ox + 400} cy={oy + 280} r={60} fill="#ffd8a0" opacity={0.85} />
      <g transform={`translate(${ox + 300} ${oy + 560})`}>
        <circle cx={-120} cy={0} r={62} fill="none" stroke="#141418" strokeWidth={18} />
        <circle cx={120} cy={0} r={62} fill="none" stroke="#141418" strokeWidth={18} />
        <path d="M -120 0 L -30 -90 L 60 -90 L 120 0 M -30 -90 L 0 0 L 60 -90" stroke="#9aa0a8" strokeWidth={10} fill="none" />
        <ellipse cx={20} cy={-110} rx={70} ry={30} fill="#d02a2a" />
        <rect x={-60} y={-120} width={60} height={18} rx={8} fill="#1a1a1c" />
        <line x1={60} y1={-130} x2={100} y2={-150} stroke="#c8ccd4" strokeWidth={8} />
      </g>
      {/* caption field */}
      <rect x={ox + 50} y={oy + 700} width={500} height={150} rx={16} fill="#ffffff" stroke="#d8d4cc" strokeWidth={3} />
      <text x={ox + 76} y={oy + 790} fontFamily="Inter, 'DejaVu Sans', sans-serif" fontWeight={700} fontSize={50} fill={txt.startsWith("Masha") ? "#1f7a4a" : "#141418"}>
        {txt}
        {caret ? "|" : ""}
      </text>
      <rect x={ox + 50} y={oy + 900} width={500} height={110} rx={55} fill={txt === CAP2 ? "#1f7a4a" : "#3a6ad8"} />
      <text x={ox + 300} y={oy + 972} textAnchor="middle" fontFamily="Inter, 'DejaVu Sans', sans-serif" fontWeight={800} fontSize={44} fill="#fff">Post</text>
      {/* thumb */}
      <g transform={`translate(${ox + 470 - (thumbDown ? 30 : 0)} ${oy + 830 + (thumbDown ? 0 : 60)})`}>
        <path d="M 0 0 Q 60 -20 110 40 L 170 420 L 40 420 Z" fill="#c4865a" />
        <ellipse cx={40} cy={22} rx={44} ry={30} fill="#d8a07a" />
      </g>
    </g>
  );
};

// ------------------------------------------------------------------ picture
const Picture: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  const t = f / 30;
  const id = sidAt(f);
  const nT = ctx.talk("narrator");
  const s = shotAt(f);
  const low = !isCU(f) && !isPhone(f) && s.pos[1] < 0.8;
  const g = isAaj(f) ? { ruin: 0, storm: 0, dawn: 0, wind: 1 } : garden(f);
  const rain = id === "s5-tabahi" ? ck(f, A("s5-tabahi"), A("s5-tabahi") + 12) : 0;
  const flash = id === "s5-tabahi" ? Math.max(0, 1 - Math.abs(f - W.tabahi) / 4) : 0;
  return (
    <>
      <defs>
        <filter id="db-blur">
          <feGaussianBlur stdDeviation={18} />
        </filter>
      </defs>
      <CutOuts f={f} ctx={ctx} />
      {isCU(f) && <rect width={VW} height={VH} fill="#0a0810" opacity={0.25} />}
      {/* the owner, proud: chin up, half-closed lids, a slow smile */}
      {inR(f, RICH_CU1) && <FaceCU id="r1" f={f} a={RICH_CU1[0]} b={RICH_CU1[1]} look={RICH} bg={["#7ab8e8", "#5a8a3a"]} light="r" warm="#ffe0a0" push={0.25} seed={3} p={{ brow: 0.4, eyeOpen: Math.min(blink(f, 3), 0.7), lookX: -0.35, lookY: -0.1, mouth: nT > 0.1 ? "open" : "smile", talk: nT, tilt: -6, turn: -0.2 }} />}
      {/* the friend, gentle and sure */}
      {inR(f, DOST_CU) && <FaceCU id="d1" f={f} a={DOST_CU[0]} b={DOST_CU[1]} look={DOST} bg={["#86bce8", "#5e8a40"]} light="l" warm="#ffe8b0" push={0.22} seed={13} p={{ brow: 0.15, lookX: 0.35, lookY: -0.05, mouth: nT > 0.1 ? "open" : "neutral", talk: nT, tilt: 4 + sn(f, 30) * 2, turn: 0.2 }} />}
      {/* the owner at dawn: "Kaash…", eyes fill */}
      {inR(f, RICH_CU2) && <FaceCU id="r2" f={f} a={RICH_CU2[0]} b={RICH_CU2[1]} look={RICH} bg={["#9aa2b2", "#4a4238"]} light="l" warm="#c8d0e0" push={0.4} seed={3} p={{ brow: -0.9, wide: 0.15, lookX: -0.2, lookY: 0.35, mouth: nT > 0.1 ? "open" : "sad", talk: nT, tilt: 6, turn: -0.12, tear: ck(f, W.kaash, RICH_CU2[1]) }} />}
      {/* today: his face in the sunset, calm, a small smile ("Aur aap…?") */}
      {inR(f, BOY_CU) && <FaceCU id="b1" f={f} a={BOY_CU[0]} b={BOY_CU[1]} look={BOY} bg={["#e88a5a", "#4a2a4a"]} light="r" warm="#ffb070" push={0.18} seed={17} p={{ brow: 0.2, lookX: f < BOY_CU[0] + 40 ? 0.1 : -0.25, lookY: f < BOY_CU[0] + 40 ? 0.5 : 0, mouth: "smile", tilt: 3, turn: 0.15 }} />}
      {isPhone(f) && <PhoneInsert f={f} lang="ur" />}
      {/* air: golden dust in the day, grey motes at dawn */}
      {!isCU(f) && !isPhone(f) && g.storm < 0.5 && (
        <g style={{ mixBlendMode: "screen" }}>
          <DustMotes t={t} x={0} y={200} w={VW} h={1500} n={g.dawn > 0.5 ? 14 : 22} o={g.dawn > 0.5 ? 0.18 : 0.32} />
        </g>
      )}
      {!isCU(f) && !isAaj(f) && g.storm < 0.5 && g.dawn < 0.5 && <SideLight f={f} color="#fff0b0" side="r" o={0.16} id="sun" />}
      {isAaj(f) && !isCU(f) && !isPhone(f) && <SideLight f={f} color="#ff9a50" side="r" o={0.28} id="sunset" />}
      {id === "s4-dost" && inR(f, [W.mitti - 6, W.mitti + 50]) && !isCU(f) && <Soil f={f} x={VW * 0.38} y={VH * 0.6} k={ck(f, W.mitti - 6, W.mitti + 4) * (1 - ck(f, W.mitti + 36, W.mitti + 50))} />}
      {id === "s5-tabahi" && <Leaves f={f} n={40} speed={38} color="#3a5a2a" o={0.85} />}
      {id === "s6-subah" && !isCU(f) && <Leaves f={f} n={8} speed={4} color="#6a5232" o={0.6} />}
      <Rain f={f} o={rain} />
      {flash > 0 && <rect width={VW} height={VH} fill="#e8f0ff" opacity={0.55 * flash} />}
      {/* blurred foreground near the lens on low shots */}
      {low && (
        <g filter="url(#db-blur)" opacity={0.5}>
          <path d={`M ${VW - 300 + sn(f, 40) * 10} ${VH} Q ${VW - 240} ${VH - 180} ${VW - 110} ${VH - 160} Q ${VW + 40} ${VH - 140} ${VW + 60} ${VH} Z`} fill={isAaj(f) ? "#2a2028" : "#2a3a1a"} />
          <path d="M -60 1920 Q -20 1800 110 1790 Q 210 1770 230 1920 Z" fill={isAaj(f) ? "#201820" : "#24301a"} />
        </g>
      )}
      {/* soft dip on every cut (~0.5 s) */}
      {CUTS.map((c) => (f > c - 7 && f < c + 7 ? <rect key={c} width={VW} height={VH} fill="#06050a" opacity={0.45 * (1 - Math.abs(f - c) / 7)} /> : null))}
    </>
  );
};

// ------------------------------------------------------------------ overlay (hook, ayat, end line)
const AYAT = "مَا شَاءَ ٱللَّهُ لَا قُوَّةَ إِلَّا بِٱللَّهِ";
/** Loads the Amiri Quran font (OFL, public/fonts) before frames that show the ayat are rendered. */
const useAmiri = () => {
  const [handle] = useState(() => delayRender("Amiri Quran font"));
  useState(() => {
    const face = new FontFace("AmiriQuran", `url(${staticFile("fonts/AmiriQuran.ttf")})`);
    face
      .load()
      .then((ff) => {
        (document.fonts as unknown as { add: (x: FontFace) => void }).add(ff);
        continueRender(handle);
      })
      .catch(() => continueRender(handle));
    return 0;
  });
};
const textStyle = (size: number, color = "#ffe27a"): React.CSSProperties => ({
  fontFamily: "Inter, 'DejaVu Sans', sans-serif",
  fontWeight: 900,
  fontSize: size,
  color,
  textAlign: "center",
  WebkitTextStroke: `${Math.round(size / 9)}px #14200a`,
  paintOrder: "stroke fill",
  textShadow: "0 8px 18px rgba(0,0,0,0.45)",
});
const ayatStyle = (size: number): React.CSSProperties => ({
  fontFamily: "AmiriQuran, 'DejaVu Sans', serif",
  fontSize: size,
  color: "#ffe6a0",
  direction: "rtl",
  textAlign: "center",
  lineHeight: 1.6,
  textShadow: "0 0 24px rgba(255,200,90,0.75), 0 6px 14px rgba(0,0,0,0.6)",
});
const END = A("s8-end");
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  useAmiri();
  const q0 = W.jumle;
  const q1 = B("s1-hook");
  const a0 = W.masha;
  const a1 = W.ho;
  return (
    <AbsoluteFill>
      {f >= q0 && f < q1 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 150, opacity: interpolate(f, [q0, q0 + 8, q1 - 8, q1], [0, 1, 1, 0]) }}>
          <div style={{ ...textStyle(104), maxWidth: 980, lineHeight: 1.05 }}>{tr(lang, { ur: "Kaunsa jumla?", en: "Which sentence?" })}</div>
        </AbsoluteFill>
      )}
      {f >= a0 && f < a1 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 210, opacity: interpolate(f, [a0, a0 + 12, a1 - 10, a1], [0, 1, 1, 0]) }}>
          <div style={{ ...ayatStyle(96), maxWidth: 1000, transform: `scale(${1 + 0.04 * ck(f, a0, a1)})` }}>{AYAT}</div>
          <div style={{ ...textStyle(40, "#fff2d0"), WebkitTextStroke: "5px #14200a", marginTop: 10 }}>{tr(lang, { ur: "Quran, Surah Al-Kahf 18:39", en: "Quran, Surah Al-Kahf 18:39" })}</div>
        </AbsoluteFill>
      )}
      {f >= END && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 150, opacity: Math.min(1, (f - END) / 12) }}>
          <div style={{ ...ayatStyle(88), maxWidth: 1000 }}>{AYAT}</div>
          <div style={{ ...textStyle(64), maxWidth: 1000, lineHeight: 1.08, marginTop: 6 }}>{tr(lang, { ur: "MashaAllah, la quwwata illa billah", en: "MashaAllah, la quwwata illa billah" })}</div>
          <div style={{ ...textStyle(32, "#fff2d0"), WebkitTextStroke: "4px #14200a", marginTop: 18, maxWidth: 900 }}>{tr(lang, { ur: "Quran, Surah Al-Kahf 18:32-44", en: "Quran, Surah Al-Kahf 18:32-44" })}</div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (nominal frames, real CC0 recordings)
const sfx = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const SFX: FilmVisuals["sfx"] = [
  // s1: grey dawn in the ruin
  sfx("breeze.mp3", 0, 0.28, B("s1-hook")),
  sfx("crows.mp3", 20, 0.22),
  sfx("heartbeat-slow.mp3", W.sirf, 0.2, B("s1-hook")),
  // s2-s4: the green garden at noon
  sfx("vineyard.mp3", A("s2-baagh"), 0.24, B("s4-dost")),
  sfx("birds.mp3", A("s2-baagh") + 10, 0.2, B("s3-akad")),
  sfx("wings.mp3", A("s2-baagh") + 4, 0.25),
  sfx("river.mp3", W.nehar - 6, 0.3, W.phal + 20),
  sfx("cloth.mp3", W.phal + 10, 0.25, W.kami),
  sfx("step-sand.mp3", WALK[0], 0.35, WALK[1]),
  sfx("magic-shimmer.mp3", W.masha, 0.22),
  sfx("storm-wind.mp3", W.aasmaan, 0.14, B("s4-dost")),
  // s5: the storm
  sfx("storm-wind.mp3", A("s5-tabahi"), 0.45, B("s5-tabahi") + 10),
  sfx("rain.mp3", A("s5-tabahi"), 0.4, B("s5-tabahi") + 10),
  sfx("thunder.mp3", W.tabahi - 2, 0.6),
  sfx("tree-fall.mp3", W.tabahi + 14, 0.3),
  // s6: dawn after
  sfx("breeze.mp3", A("s6-subah"), 0.25, B("s6-subah")),
  sfx("crows.mp3", W.naKoi, 0.25),
  sfx("heartbeat-slow.mp3", W.kaash - 10, 0.22, W.naKoi),
  // s7-s8: today
  sfx("city-street.mp3", A("s7-aaj"), 0.26, B("s8-end") + 260),
  sfx("motorbike-idle.mp3", W.bike - 6, 0.2, PHONE[0] + 30),
  sfx("phone-typing.mp3", W.sawaal + 38, 0.35),
  { file: "sfx/chime.wav", at: A("s8-end") + 6, volume: 0.3 },
];

// ------------------------------------------------------------------ scenes
const scene = (id: Sid): SceneVisual => ({
  nominal: [A(id), B(id)],
  beats: [0, 1, 2, 3].map((i) => L[`${id}#${i}`]).filter((x): x is number => x !== undefined),
  world: (f, ctx) => <World f={f} ctx={ctx} />,
  render: (f, ctx) => <Picture f={f} ctx={ctx} />,
});

/** Solid parts the camera must stay out of: [x0, x1, y0, y1, z0, z1] (frame check). */
const SOLIDS: [number, number, number, number, number, number][] = [
  [-14.3, -13.6, 0, 3.6, 1.2, 2.0], // gate pillars
  [-11.4, -10.7, 0, 3.6, 1.2, 2.0],
  [-21.5, -14.3, 0, 1.2, 1.35, 1.85], // garden wall
  [-10.7, -3.6, 0, 1.2, 1.35, 1.85],
];

export const doBaaghWalaVisuals: FilmVisuals = {
  inspect: (f, ctx) => ({ closeUp: isCU(f) || isPhone(f), shot: shotAt(f), actors: actorsAt(f, ctx).map(({ key, at, h, face, to, sit }) => ({ key, at, h: sit ? h * 0.62 : h, face, to })), solids: SOLIDS }),
  scenes: Object.fromEntries(SIDS.map((id) => [id, scene(id)])),
  sfx: SFX,
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
};
