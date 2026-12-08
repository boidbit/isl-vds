// Gufa Wale Naujawan (gufa-wale-naujawan): the Companions of the Cave, Quran, Surah Al-Kahf 18:9-26.
// Hybrid 3D: a sunlit marble city (Kahf3D MarbleCity: idol plaza, temple, the coin shop) that is seen again three
// centuries later (era 1: idol gone, a tree on the empty plinth, new colours), and a mountain cave (CaveSet) whose sun
// patch sweeps from the right wall at sunrise to the left wall at sunset without touching the sleepers (18:17).
// Structure: flash-forward + replay. The hook (a silver coin, a shopkeeper's shaking hands) is replayed in full at
// the reveal (309 years, 18:25). Transition object: the silver coin.
// Islamic rules: no Prophet, angel or Companion of the Prophet in this story; Allah is never depicted (His care is
// told by narration, the light and the sleep). Their number is never counted (18:22): three faces in the light, the
// rest of the cave in shadow. Tasawwur: the shop + trembling hands, the dog walking with them, the changed city.
// The dua 18:10 is a real recitation (tilawat line); the player shows the Arabic + translation card over it.
// Nominal frames = the Urdu voice (GufaWaleNaujawanClock.ts).

import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx, type SceneVisual } from "../film/types";
import { blink, VH, VW } from "../kit";
import { DustMotes } from "../library/Courtyard";
import { BASE_POSE, type Look, type MusafirPose } from "../Musafir";
import { MusafirFront, type FrontPose } from "../FrontFace";
import { MusafirAny, SIDE_VIEW } from "../MusafirViews";
import { makeFace } from "../faces";
import { Puppets3D, type Puppet3DActor } from "../library/Puppet3D";
import { Animals3D, type Animal3D, type Coat } from "../library/Animals";
import { Blob, CameraRig, moveShot, PostFX, project, shotCamera, type Shot, type V3 } from "../../three-d/library/World3D";
import { Birds, GardenClouds, GardenSky, type SkyCols } from "../../three-d/library/Baagh3D";
import { BUYER_AT, CAVE_X, CaveSet, CoinShop, DOG_AT, IDOL_AT, KEEPER_AT, MarbleCity, PLAZA_Z, SLEEP_Z, SHOP_Z, TEMPLE_Z, pathAt } from "../../three-d/library/Kahf3D";
import { L, R } from "./GufaWaleNaujawanClock";
import { GUARD, HERO, KEEPER, Y2, Y3 } from "./GufaWaleNaujawanLooks";

type Sid = keyof typeof R;
const SIDS = Object.keys(R) as Sid[];
const sidAt = (f: number): Sid => SIDS.find((k) => f >= R[k][0] && f < R[k][1]) ?? SIDS[SIDS.length - 1];
const A = (id: Sid) => R[id][0];
const B = (id: Sid) => R[id][1];
const LN = (id: Sid, i: number) => L[`${id}#${i}`] ?? A(id);
/** A point k (0..1) through line i of a scene (line end = the next line start or the scene end). */
const at = (id: Sid, i: number, k: number) => {
  const a = LN(id, i);
  const nx = L[`${id}#${i + 1}`] ?? B(id);
  return Math.round(a + (nx - a) * k);
};
const ck = (f: number, a: number, b: number) => Math.max(0, Math.min(1, (f - a) / Math.max(1, b - a)));
const io = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const sn = (f: number, p: number, ph = 0) => Math.sin(f / p + ph);
const inR = (f: number, r: readonly [number, number]) => f >= r[0] && f < r[1];
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mixV = (a: V3, b: V3, k: number): V3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];

// ------------------------------------------------------------------ key moments (frames on the Urdu voice)
const M = {
  hookCU: [175, 232] as [number, number], // the shopkeeper's face
  coinSpin: [232, A("s2-buton-ka-sheher") + 26] as [number, number], // the coin spins into the past
  sazaa: at("s2-buton-ka-sheher", 0, 0.55),
  heroCU: [at("s3-naujawan", 0, 0.42), LN("s3-naujawan", 1)] as [number, number],
  khade: LN("s3-naujawan", 1),
  path: at("s4-hijrat", 1, 0.0),
  dog: at("s4-hijrat", 1, 0.55),
  enter: A("s5-gufa"),
  duaIn: at("s5-gufa", 0, 0.32),
  duaCU: [at("s5-gufa", 0, 0.6), at("s5-gufa", 0, 0.8)] as [number, number],
  neend: LN("s5-gufa", 1),
  sun: A("s6-suraj"),
  dogCU: LN("s6-suraj", 1),
  zamana: A("s7-zamana"),
  wake: [A("s8-jaag"), at("s8-jaag", 0, 0.42)] as [number, number],
  coinHand: [at("s8-jaag", 1, 0.0), at("s8-jaag", 1, 0.45)] as [number, number],
  goOut: at("s8-jaag", 1, 0.45),
  city: A("s9-wapsi"),
  replay: LN("s9-wapsi", 1),
  replayCU: [LN("s9-wapsi", 1) + 70, LN("s9-wapsi", 1) + 120] as [number, number],
  crane: LN("s9-wapsi", 1) + 120,
  raaz: A("s10-raaz"),
  pilgrims: at("s10-raaz", 0, 0.5),
  kitne: LN("s10-raaz", 1),
  end: A("s11-end"),
};
const isCity = (f: number) => f < M.coinSpin[1] || (f >= A("s2-buton-ka-sheher") && f < M.path) || (f >= M.city && f < M.pilgrims);
const eraAt = (f: number) => (f >= M.city ? 1 : f < A("s2-buton-ka-sheher") ? 1 : 0); // the hook happens in the new city
const inCaveInside = (f: number) => (f >= M.duaIn && f < A("s7-zamana")) || (f >= A("s8-jaag") && f < M.goOut + 40) || (f >= M.kitne - 4 && f < M.end);

// ------------------------------------------------------------------ people (new faces, makeFace seeds 4101+)
const OLD_FOLK: Partial<Look>[] = [0, 1, 2, 3, 4, 5].map((i) => ({
  ...makeFace(4120 + i, { woman: i === 2 || i === 5 }),
  robe: ["#b8a07a", "#8a5a3a", "#9a3a3a", "#c8b088", "#5a4a6a", "#7a2a4a"][i],
  robeShade: ["#9a8462", "#6e4630", "#7a2e2e", "#a89470", "#463a56", "#5e203a"][i],
  sash: ["#7a2a2a", "#c8a050", "#e8d8b8", "#4a3a2a", "#c87a3a", "#d8c8a8"][i],
  turban: ["#e8dcc4", "#a8322a", "#8a3a4a", "#f0e8d8", "#d8a050", "#6a4a6a"][i],
  turbanShade: ["#cfc2a8", "#86281f", "#6e2e3a", "#d8cdb8", "#b88840", "#523a52"][i],
  headwear: i === 2 || i === 5 ? "scarf" : i === 3 ? "cap" : "turban",
}));
const NEW_FOLK: Partial<Look>[] = [0, 1, 2, 3, 4].map((i) => ({
  ...makeFace(4130 + i, { woman: i === 1 || i === 4 }),
  robe: ["#3a7a6a", "#d8b8d0", "#e8c870", "#4a6aa0", "#2a5a4a"][i],
  robeShade: ["#2e6256", "#bc9ab4", "#c8aa58", "#3a5684", "#1f463a"][i],
  sash: ["#e8dcc0", "#6a3a6a", "#7a3a2a", "#e8c050", "#f0e0c0"][i],
  turban: ["#f6f0e2", "#5a7a9a", "#ffffff", "#e8e0d0", "#d8b8a0"][i],
  turbanShade: ["#ddd6c6", "#466282", "#e0dcd4", "#cfc6b4", "#bc9c86"][i],
  headwear: i === 1 || i === 4 ? "scarf" : "turban",
}));
const DOG_COAT: Partial<Coat> = { base: "#d9b27a", shade: "#b08850", light: "#f2dcaa", mane: "#a07a4a", nose: "#2a1e16" };

// ------------------------------------------------------------------ places
const CAVE = (x: number, z: number, y = 0): V3 => [CAVE_X + x, y, z];
const SLEEPERS: { look: Partial<Look>; at: V3; flip: boolean }[] = [
  { look: HERO, at: CAVE(-1.2, SLEEP_Z), flip: false },
  { look: Y2, at: CAVE(0.4, SLEEP_Z - 0.5), flip: true },
  { look: Y3, at: CAVE(1.7, SLEEP_Z + 0.2), flip: false },
];
/** Shapes further back in the dark: never countable (18:22 "Allah knows best their number"). */
const SHADOWED: Partial<Look>[] = [0, 1, 2].map((i) => ({ ...makeFace(4140 + i), robe: "#3a3430", robeShade: "#2a2420", sash: "#2a2420", turban: "#4a4038", headwear: i === 1 ? "none" : "turban" }));
const SHADOW_AT: V3[] = [CAVE(-2.3, SLEEP_Z - 1.4), CAVE(-0.6, SLEEP_Z - 1.8), CAVE(1.2, SLEEP_Z - 1.6)];
const DUA: V3[] = [CAVE(-1.0, -4.6), CAVE(0.1, -5.1), CAVE(1.2, -4.5)];
const PLAZA_STEP: V3[] = [[-1.4, 0, TEMPLE_Z + 4.6], [0, 0, TEMPLE_Z + 4.3], [1.4, 0, TEMPLE_Z + 4.6]];
const ALLEY: V3[] = [[-3.1, 0, 8.4], [-2.2, 0, 9.3], [-2.9, 0, 10.2]];

// ------------------------------------------------------------------ camera
type Seg = { a: number; b: number; s0: Shot; s1: Shot };
const sh = (pos: V3, look: V3, fov = 42): Shot => ({ pos, at: look, fov });
const ots = (back: V3, front: V3, side = 1, dist = 2.0, fov = 36, lookY = 1.45): Shot => {
  const dx = front[0] - back[0];
  const dz = front[2] - back[2];
  const n = Math.hypot(dx, dz) || 1;
  const [ux, uz] = [dx / n, dz / n];
  return sh([back[0] - ux * dist + uz * 0.9 * side, 1.7, back[2] - uz * dist - ux * 0.9 * side], [front[0], lookY, front[2]], fov);
};
const BUY = BUYER_AT;
const KEEP = KEEPER_AT;
const HOOK_OTS0 = ots(BUY, KEEP, 1, 1.9, 34, 1.5);
const HOOK_OTS1 = ots(BUY, KEEP, 1, 1.35, 30, 1.5);
const walkPath = (f: number, f0: number, f1: number, k0 = 0, k1 = 1) => pathAt(mix(k0, k1, ck(f, f0, f1)));

const SEGS: Seg[] = [
  // s1 hook: (coin palm insert 0-60) / over the young man's shoulder to the shopkeeper's face, pushing in
  { a: 0, b: 60, s0: sh([BUY[0] + 0.9, 1.25, SHOP_Z + 0.9], [KEEP[0], 1.1, SHOP_Z], 40), s1: sh([BUY[0] + 1.0, 1.22, SHOP_Z + 0.7], [KEEP[0], 1.1, SHOP_Z], 38) },
  { a: 60, b: M.hookCU[0], s0: HOOK_OTS0, s1: HOOK_OTS1 },
  // s2: low angle around the idol with the crowd bowing / the guard dragging a man across the plaza
  { a: A("s2-buton-ka-sheher"), b: M.sazaa, s0: sh([-5.5, 0.5, PLAZA_Z + 7.5], [0, 3.6, PLAZA_Z], 46), s1: sh([4.8, 0.6, PLAZA_Z + 7.8], [0, 3.8, PLAZA_Z], 46) },
  { a: M.sazaa, b: B("s2-buton-ka-sheher"), s0: sh([6.2, 1.7, PLAZA_Z + 9.5], [1.0, 1.2, PLAZA_Z + 4.5], 44), s1: sh([5.4, 1.6, PLAZA_Z + 8.4], [0.0, 1.1, PLAZA_Z + 4.0], 42) },
  // s3: through the bowing crowd to the three who stay standing / (hero face) / low angle as they stand on the
  //     temple steps and speak / over the guard's shoulder at them
  { a: A("s3-naujawan"), b: M.heroCU[0], s0: sh([-3.0, 1.35, PLAZA_Z - 1.5], [0, 1.5, TEMPLE_Z + 4.5], 40), s1: sh([-1.8, 1.45, PLAZA_Z - 2.6], [0, 1.4, PLAZA_Z - 6.5], 40) },
  { a: M.khade, b: at("s3-naujawan", 1, 0.5), s0: sh([0.6, 0.45, TEMPLE_Z + 10.5], [0, 2.0, TEMPLE_Z + 4.4], 46), s1: sh([-0.5, 0.42, TEMPLE_Z + 9.6], [0, 2.1, TEMPLE_Z + 4.4], 44) },
  { a: at("s3-naujawan", 1, 0.5), b: B("s3-naujawan"), s0: ots([1.2, 0, TEMPLE_Z + 8.4], PLAZA_STEP[1], 1, 2.0, 36, 1.7), s1: ots([1.2, 0, TEMPLE_Z + 8.4], PLAZA_STEP[1], 1, 1.6, 33, 1.7) },
  // s4: the three in a side alley at dusk, whispering / walking up the mountain path at sunset / the dog joins them
  { a: A("s4-hijrat"), b: M.path, s0: sh([-0.6, 1.5, 13.2], [ALLEY[1][0], 1.35, ALLEY[1][2]], 40), s1: sh([-1.0, 1.45, 12.2], [ALLEY[1][0], 1.35, ALLEY[1][2]], 37) },
  { a: M.path, b: M.dog, s0: sh(CAVE(-3.5, 15.5, 1.5), CAVE(6, 26, 1.3), 44), s1: sh(CAVE(-4.6, 13.0, 1.5), CAVE(2, 19, 1.3), 44) },
  { a: M.dog, b: B("s4-hijrat"), s0: sh(CAVE(-8.5, 14, 0.7), CAVE(-2.5, 9.5, 0.8), 44), s1: sh(CAVE(-6.5, 11.5, 0.8), CAVE(-1, 3, 1.4), 46) },
  // s5: low at the mouth as they step in (back view) / from the back of the cave towards the glowing mouth, the three
  //     in dua / slow push on them / lying down to sleep (top-ish)
  { a: A("s5-gufa"), b: M.duaIn, s0: sh(CAVE(1.6, 7.5, 0.5), CAVE(0, 0, 2.0), 46), s1: sh(CAVE(1.0, 5.2, 0.6), CAVE(0, -1, 1.9), 46) },
  { a: M.duaIn, b: M.duaCU[0], s0: sh(CAVE(0.1, -0.9, 2.4), CAVE(0, -5.2, 0.2), 54), s1: sh(CAVE(0.0, -1.4, 2.3), CAVE(0, -5.2, 0.25), 52) },
  { a: M.duaCU[0], b: M.neend, s0: sh(CAVE(0.9, -1.2, 1.35), CAVE(0, -5.2, 0.55), 42), s1: sh(CAVE(0.6, -2.1, 1.25), CAVE(0, -5.2, 0.6), 40) },
  { a: M.neend, b: B("s5-gufa"), s0: sh(CAVE(0.2, -1.2, 2.6), CAVE(0.1, -6.6, 0.2), 46) , s1: sh(CAVE(0.1, -1.8, 3.6), CAVE(0.1, -6.7, 0.1), 48) },
  // s6: high in the corner: the sun patch sweeps the floor, never touching them / low at the dog by the mouth
  { a: A("s6-suraj"), b: M.dogCU, s0: sh(CAVE(2.2, -1.6, 3.7), CAVE(-0.5, 0, -4.8), 60), s1: sh(CAVE(2.0, -1.9, 3.6), CAVE(-0.5, 0, -5.0), 58) },
  { a: M.dogCU, b: B("s6-suraj"), s0: sh(CAVE(2.2, 4.0, 0.7), CAVE(0.4, -0.8, 0.5), 40), s1: sh(CAVE(1.8, 3.4, 0.65), CAVE(0.4, -0.8, 0.5), 38) },
  // s7: from deep inside, out through the mouth: the seasons pass, ivy grows
  { a: A("s7-zamana"), b: B("s7-zamana"), s0: sh(CAVE(0, -6.0, 1.3), CAVE(0, 0, 1.5), 50), s1: sh(CAVE(0, -4.6, 1.2), CAVE(0, 0, 1.5), 48) },
  // s8: (waking face) / the three sitting up, looking at each other / (coin into the palm) / he walks out into the light
  { a: M.wake[1], b: M.coinHand[0], s0: sh(CAVE(-2.6, -2.8, 1.1), CAVE(0.2, -5.8, 0.7), 44), s1: sh(CAVE(-2.0, -3.3, 1.05), CAVE(0.2, -5.8, 0.7), 41) },
  { a: M.goOut, b: B("s8-jaag"), s0: sh(CAVE(0.3, -7.6, 1.5), CAVE(0, 0, 1.3), 46), s1: sh(CAVE(0.2, -6.8, 1.5), CAVE(0, 0.5, 1.3), 46) },
  // s9: tracking beside him down the changed street / the hook shot again / crane up over the changed city
  { a: M.city, b: M.replay, s0: sh([-3.0, 1.0, 12.5], [0.4, 1.4, 5.0], 44), s1: sh([-2.4, 0.9, 6.5], [0.8, 1.5, 0.5], 44) },
  { a: M.replay, b: M.replayCU[0], s0: HOOK_OTS0, s1: HOOK_OTS1 },
  { a: M.crane, b: B("s9-wapsi"), s0: sh([1.0, 2.4, SHOP_Z + 4], [2.5, 1.5, SHOP_Z]), s1: sh([0.5, 15, 12], [0, 0, PLAZA_Z], 50) },
  // s10: the crowd gathers round him in the plaza / people climbing the path to the cave / outside the dark mouth
  { a: A("s10-raaz"), b: M.pilgrims, s0: sh([5.6, 1.6, PLAZA_Z + 9], [0, 1.4, PLAZA_Z + 3.5], 42), s1: sh([3.6, 1.8, PLAZA_Z + 10], [0, 1.4, PLAZA_Z + 3.5], 44) },
  { a: M.pilgrims, b: M.kitne, s0: sh(CAVE(-4, 30, 3.0), CAVE(1, 14, 1.2), 46), s1: sh(CAVE(-3, 24, 2.6), CAVE(0, 6, 1.6), 46) },
  { a: M.kitne, b: B("s10-raaz"), s0: sh(CAVE(0.4, 4.4, 1.6), CAVE(0, -3, 1.0), 44), s1: sh(CAVE(0.1, 2.0, 1.6), CAVE(0, -6, 1.0), 42) },
];
// s11 + the platform ending: the cave mouth in warm light, the dog, ivy; a slow drift back
const END_SEG: Seg = { a: M.end, b: M.end + 420, s0: sh(CAVE(1.0, 5.0, 1.4), CAVE(0.3, -0.6, 0.6), 42), s1: sh(CAVE(1.6, 7.6, 1.7), CAVE(0.2, 0.0, 1.0), 44) };

const CUS = { hook: M.hookCU, hero: M.heroCU, dua: M.duaCU, wake: M.wake, replay: M.replayCU };
const isCU = (f: number) => Object.values(CUS).some((r) => inR(f, r));
const isCoinInsert = (f: number) => f < 60 || inR(f, M.coinSpin) || inR(f, M.coinHand) || inR(f, [M.replayCU[0] - 70, M.replayCU[0]]);
const segAt = (f: number) => (f >= END_SEG.a ? END_SEG : SEGS.find((s) => f >= s.a && f < s.b) ?? null);
const lastSegBefore = (f: number) => [...SEGS].reverse().find((s) => s.a <= f) ?? SEGS[0];
const shotAt = (f: number): Shot => {
  const s = segAt(f) ?? lastSegBefore(f);
  const m = moveShot(Math.min(Math.max(f, s.a), s.b), s.a, s.b, s.s0, s.s1);
  const k = 0.012;
  return { ...m, pos: [m.pos[0] + sn(f, 29) * k, m.pos[1] + sn(f, 37) * k, m.pos[2] + sn(f, 43) * k * 0.8] };
};
/** Shot changes that get a soft dissolve-like dip (~0.5 s). */
const CUTS = [...SEGS.map((s) => s.a), END_SEG.a, ...Object.values(CUS).flatMap((r) => [r[0], r[1]]), M.coinSpin[0], M.coinHand[0], M.coinHand[1]].filter((a, i, all) => a > 0 && all.indexOf(a) === i);

const focusAt = (f: number): [V3, number] => {
  const s = shotAt(f);
  if (f < 60) return [[BUY[0] + 0.3, 1.1, SHOP_Z], 0.6];
  if (s.pos[1] > 6) return [[0, 0, -10], 60];
  const d: V3 = [s.at[0] - s.pos[0], s.at[1] - s.pos[1], s.at[2] - s.pos[2]];
  const n = Math.hypot(...d);
  const kk = Math.min(5, n) / n;
  return [[s.pos[0] + d[0] * kk, s.pos[1] + d[1] * kk, s.pos[2] + d[2] * kk], 4];
};

// ------------------------------------------------------------------ actors
type Actor = Puppet3DActor & { to?: string; sit?: boolean };
const pose = (f: number, p: Partial<MusafirPose>, seed = 0): Partial<MusafirPose> => ({ ...BASE_POSE, time: f / 30, eyeOpen: blink(f, seed), ...p });
const faceTo = (from: V3, to: V3): V3 => {
  const d: V3 = [to[0] - from[0], 0, to[2] - from[2]];
  const n = Math.hypot(d[0], d[2]) || 1;
  return [d[0] / n, 0, d[2] / n];
};
// natural arms (front view safe: never a forearm pointing at the lens, which reads as a stump)
const REST = (f: number, seed: number): Partial<MusafirPose> => ({ armF: [6 + sn(f, 37, seed) * 4, 10 + sn(f, 29, seed) * 4], armB: [-4 + sn(f, 41, seed + 1) * 3, 8 + sn(f, 31, seed) * 3] });
const CHEST = (f: number, seed: number, amt = 1): Partial<MusafirPose> => ({ armF: [16 + sn(f, 23, seed) * 4 * amt, 116 + sn(f, 17, seed) * 10 * amt], armB: [-4 + sn(f, 41, seed) * 3, 8] });
const ASTONISHED = (f: number, seed: number, shake = 0): Partial<MusafirPose> => ({ armF: [18 + shake, 112 + sn(f, 19, seed) * 6], armB: [16 - shake, 108 + sn(f, 21, seed) * 6] });
const DUA_ARMS = (f: number, seed: number): Partial<MusafirPose> => ({ armF: [14 + sn(f, 40, seed) * 2, 124 + sn(f, 33, seed) * 3], armB: [14 + sn(f, 44, seed) * 2, 124 + sn(f, 35, seed) * 3] });
const BOW = (f: number, seed: number): Partial<MusafirPose> => ({ kneel: 1, lean: 26 + sn(f, 22, seed) * 10, headTilt: 26 + sn(f, 22, seed) * 8, armF: [70, 40], armB: [64, 44] });

const actorsAt = (f: number, ctx: SceneCtx): Actor[] => {
  const out: Actor[] = [];
  const nT = ctx.talk("narrator");
  const id = sidAt(f);
  // the shop (hook + replay): the young man at the counter, the shopkeeper behind it; new-city passers-by
  if (f < A("s2-buton-ka-sheher") || inR(f, [M.replay - 10, M.crane + 40])) {
    const shake = Math.sin(f * 2.1) * 3;
    out.push({ key: "keeper", at: KEEP, face: faceTo(KEEP, BUY), h: 1.72, look: KEEPER, light: "l", to: "hero", pose: pose(f, { armF: [10 + shake, 34 + sn(f, 13) * 6], armB: [8 - shake, 30 + sn(f, 15) * 6], brow: -0.6, mouth: "open", lean: 6, look: -0.2 }, 3) });
    out.push({ key: "hero", at: BUY, face: faceTo(BUY, KEEP), h: 1.76, look: HERO, hero: true, light: "r", to: "keeper", pose: pose(f, { ...REST(f, 7), brow: -0.2, look: 0.3 }, 7) });
    NEW_FOLK.slice(0, 3).forEach((lk, i) => {
      const k = ((f / 30) * 0.9 + i * 4) % 14;
      out.push({ key: `nf${i}`, at: [-1.6 + i * 1.3, 0, 8 - k * (i % 2 ? 1 : -1) - (i % 2 ? 0 : 14)], face: [0, 0, i % 2 ? -1 : 1], h: 1.66 + i * 0.04, look: lk, light: "r", pose: pose(f, { walk: 0.8, step: f / 5.4 + i, look: -0.4 }, 11 + i) });
    });
    return out;
  }
  if (id === "s2-buton-ka-sheher" || id === "s3-naujawan") {
    // worshippers bowing round the idol
    OLD_FOLK.forEach((lk, i) => {
      const a = -1.1 + (i / 5) * 2.2;
      const p: V3 = [Math.sin(a) * 3.6, 0, PLAZA_Z + Math.cos(a) * 3.6];
      out.push({ key: `of${i}`, at: p, face: faceTo(p, IDOL_AT), h: 1.68, look: lk, light: "r", sit: true, pose: pose(f, BOW(f, i), 20 + i) });
    });
    if (id === "s2-buton-ka-sheher" && f >= M.sazaa - 10) {
      // the guard drags a man who spoke Allah's name across the plaza and shoves him down
      const k = ck(f, M.sazaa, B("s2-buton-ka-sheher") - 20);
      const g: V3 = [mix(4.8, 2.6, k), 0, mix(PLAZA_Z + 6.8, PLAZA_Z + 5.6, k)];
      const v: V3 = [g[0] - 1.05, 0, g[2] - 0.35];
      const down = ck(f, B("s2-buton-ka-sheher") - 36, B("s2-buton-ka-sheher") - 20);
      out.push({ key: "guard", at: g, face: [-1, 0, -0.3], h: 1.84, look: GUARD, light: "r", to: "victim", pose: pose(f, { walk: k < 1 ? 0.7 : 0, step: f / 5, armF: [70 + down * 20, 10], brow: -0.9, mouth: "open", lean: 10 }, 31) });
      out.push({ key: "victim", at: v, face: [1, 0, 0.3], h: 1.7, look: OLD_FOLK[3], light: "r", to: "guard", sit: down > 0.5, pose: pose(f, { walk: k < 1 ? 0.6 : 0, step: f / 5 + 2, kneel: down, lean: -10 + down * 30, armF: [90, 30], armB: [40, 20], brow: -1, mouth: "sad" }, 32) });
    }
    if (id === "s3-naujawan") {
      const up = ck(f, M.khade - 30, M.khade + 10);
      const spots = [PLAZA_STEP[1], PLAZA_STEP[0], PLAZA_STEP[2]].map((p) => mixV([p[0] * 1.6, 0, PLAZA_Z - 6.5], p, up));
      [HERO, Y2, Y3].forEach((lk, i) => {
        const speaking = f >= M.khade && nT > 0.05;
        out.push({ key: ["hero", "y2", "y3"][i], at: spots[i], face: up > 0.5 ? [0, 0, 1] : faceTo(spots[i], IDOL_AT), h: [1.76, 1.8, 1.72][i], look: lk, hero: i === 0, light: "r", pose: pose(f, { walk: up > 0 && up < 1 ? 0.7 : 0, step: f / 5 + i, brow: 0.1, mouth: speaking && i === 0 ? "open" : "neutral", talk: i === 0 ? nT : 0, ...(i === 0 && speaking ? CHEST(f, 40) : REST(f, 40 + i)), look: 0 }, 40 + i) });
      });
      if (f >= M.khade) out.push({ key: "guard", at: [1.6, 0, TEMPLE_Z + 8.6], face: faceTo([1.6, 0, TEMPLE_Z + 8.6], PLAZA_STEP[1]), h: 1.84, look: GUARD, light: "r", to: "hero", pose: pose(f, { brow: -1, ...REST(f, 31) }, 31) });
    }
    return out;
  }
  if (id === "s4-hijrat" && f < M.path) {
    ALLEY.forEach((p, i) => out.push({ key: ["hero", "y2", "y3"][i], at: p, face: faceTo(p, ALLEY[(i + 1) % 3]), h: [1.76, 1.8, 1.72][i], look: [HERO, Y2, Y3][i], hero: i === 0, light: "l", pose: pose(f, { lean: 12, headTilt: 10, brow: -0.3, mouth: i === 0 && nT > 0.05 ? "open" : "neutral", talk: i === 0 ? nT : 0, ...(i === 1 && f > at("s4-hijrat", 0, 0.6) ? { armF: [100, 0] as [number, number] } : REST(f, 50 + i)) }, 50 + i) }));
    return out;
  }
  if ((id === "s4-hijrat" && f >= M.path) || (id === "s5-gufa" && f < M.duaIn)) {
    // walking up the path at sunset, into the mouth
    const k0 = id === "s4-hijrat" ? ck(f, M.path, B("s4-hijrat")) * 0.82 : 0.82 + ck(f, A("s5-gufa"), M.duaIn) * 0.3;
    [HERO, Y2, Y3].forEach((lk, i) => {
      const ki = k0 - i * 0.07;
      const p = pathAt(Math.min(1, ki));
      const inside = ki > 1;
      const atp: V3 = inside ? [p.at[0], 0, p.at[2] - (ki - 1) * 20] : p.at;
      out.push({ key: ["hero", "y2", "y3"][i], at: [atp[0] + (i - 1) * 0.7, 0, atp[2]], face: p.face, h: [1.76, 1.8, 1.72][i], look: lk, hero: i === 0, light: "r", pose: pose(f, { walk: 0.85, step: f / 5.2 + i * 1.7, lean: 6, brow: 0, look: 0.2 }, 60 + i) });
    });
    return out;
  }
  if (id === "s5-gufa" && f < M.neend) {
    DUA.forEach((p, i) => out.push({ key: ["hero", "y2", "y3"][i], at: p, face: [0, 0, 1], h: [1.76, 1.8, 1.72][i], look: [HERO, Y2, Y3][i], hero: i === 0, light: "r", sit: true, pose: pose(f, { kneel: 1, ...DUA_ARMS(f, i), headTilt: -8, eyeOpen: 0.15, brow: -0.2 }, 70 + i) }));
    return out;
  }
  if (inR(f, [A("s8-jaag"), M.goOut + 60])) {
    // awake, sitting up; the hero stands and walks out
    const leave = ck(f, M.goOut, M.goOut + 120);
    SLEEPERS.forEach((s, i) => {
      const p: V3 = i === 0 && leave > 0 ? mixV([s.at[0], 0, s.at[2] + 0.6], CAVE(0, 0.5), leave) : [s.at[0], 0, s.at[2] + 0.6];
      const face: V3 = i === 0 && leave > 0 ? [0, 0, 1] : faceTo(p, SLEEPERS[(i + 1) % 3].at);
      out.push({ key: ["hero", "y2", "y3"][i], at: p, face, h: [1.76, 1.8, 1.72][i], look: s.look, hero: i === 0, light: "r", sit: !(i === 0 && leave > 0), to: i === 0 && leave > 0 ? undefined : ["y2", "y3", "hero"][i], pose: pose(f, i === 0 && leave > 0 ? { walk: 0.8, step: f / 5.2 } : { kneel: 1, brow: 0.2, headTilt: 4, mouth: nT > 0.05 && i === 1 ? "open" : "neutral", talk: i === 1 ? nT : 0, ...(i === 1 && nT > 0.05 ? CHEST(f, 81) : REST(f, 80 + i)) }, 80 + i) });
    });
    return out;
  }
  if (id === "s9-wapsi" && f < M.replay) {
    const k = ck(f, M.city, M.replay);
    const p: V3 = [mix(0.2, 1.4, k), 0, mix(7.5, 1.6, k)];
    out.push({ key: "hero", at: p, face: [0.15, 0, -1], h: 1.76, look: HERO, hero: true, light: "r", pose: pose(f, { walk: 0.7, step: f / 5.6, look: sn(f, 18), brow: -0.5, headTilt: -4 }, 90) });
    NEW_FOLK.forEach((lk, i) => {
      const q: V3 = [i % 2 ? -2.6 : 2.9, 0, 6.5 - i * 1.7];
      out.push({ key: `nf${i}`, at: q, face: faceTo(q, p), h: 1.62 + (i % 3) * 0.06, look: lk, light: "r", to: "hero", pose: pose(f, { brow: 0.4, look: 0.5, ...REST(f, 91 + i) }, 91 + i) });
    });
    return out;
  }
  if (id === "s10-raaz" && f < M.pilgrims) {
    const c: V3 = [0, 0, PLAZA_Z + 4];
    out.push({ key: "hero", at: c, face: [0.4, 0, 1], h: 1.76, look: HERO, hero: true, light: "r", pose: pose(f, { ...CHEST(f, 95, 0.5), brow: 0.2, mouth: "neutral" }, 95) });
    [...NEW_FOLK, KEEPER].forEach((lk, i) => {
      const a = 0.4 + i * 0.85;
      const q: V3 = [Math.sin(a) * 2.2, 0, c[2] + Math.cos(a) * 2.2];
      out.push({ key: `nf${i}`, at: q, face: faceTo(q, c), h: 1.64 + (i % 3) * 0.06, look: lk, light: "r", to: "hero", pose: pose(f, { brow: 0.6, mouth: i % 2 ? "open" : "smile", ...(i % 3 === 0 ? ASTONISHED(f, 96 + i) : REST(f, 96 + i)) }, 96 + i) });
    });
    return out;
  }
  if (id === "s10-raaz" && f < M.kitne) {
    [KEEPER, ...NEW_FOLK].forEach((lk, i) => {
      const p = walkPath(f, M.pilgrims, M.kitne, 0.05 + i * 0.03, 0.55 + i * 0.03);
      out.push({ key: `pg${i}`, at: [p.at[0] + ((i % 3) - 1) * 0.6, 0, p.at[2]], face: p.face, h: 1.66, look: lk, light: "r", pose: pose(f, { walk: 0.8, step: f / 5.3 + i }, 100 + i) });
    });
  }
  return out;
};

const animalsAt = (f: number): Animal3D[] => {
  const id = sidAt(f);
  if (id === "s4-hijrat" && f >= M.dog - 20) {
    // the dog trots in from the rocks and falls in beside them
    const k = ck(f, M.dog - 20, M.dog + 40);
    const p = pathAt(ck(f, M.path, B("s4-hijrat")) * 0.82 - 0.06);
    const from: V3 = CAVE(0.5, 13.5);
    return [{ key: "dog", species: "dog", at: mixV(from, [p.at[0] - 0.9, 0, p.at[2] + 0.4], io(k)), face: k < 1 ? faceTo(from, p.at) : p.face, walk: 1, step: f / 3.6, coat: DOG_COAT }];
  }
  if (id === "s5-gufa" && f < M.duaIn) {
    const p = pathAt(Math.min(1, 0.82 + ck(f, A("s5-gufa"), M.duaIn) * 0.3 - 0.12));
    return [{ key: "dog", species: "dog", at: [p.at[0] - 0.8, 0, p.at[2] + 0.3], face: p.face, walk: 1, step: f / 3.6, coat: DOG_COAT }];
  }
  if (inR(f, [A("s8-jaag"), M.goOut + 60])) return [{ key: "dog", species: "dog", at: DOG_AT, face: [0, 0, -1], walk: 0, coat: DOG_COAT }];
  return [];
};

// ------------------------------------------------------------------ 3D world
const SKY_CITY: SkyCols = { top: "#2a64c8", mid: "#86c0ee", low: "#fff2dc" };
const SKY_NEW: SkyCols = { top: "#3a7ad8", mid: "#a0d0f2", low: "#fff8e8" };
const SKY_DUSK: SkyCols = { top: "#3a4c8e", mid: "#cfa0a0", low: "#ffe2b8" };
const SKY_GOLD: SkyCols = { top: "#3a5aa8", mid: "#e8a070", low: "#ffe0a0" };

/** Season of the montage (s7): 0..1 → rain, snow, spring. */
const seasonAt = (f: number) => ck(f, A("s7-zamana"), B("s7-zamana"));
const caveState = (f: number) => {
  const id = sidAt(f);
  const s = seasonAt(f);
  return {
    day: id === "s6-suraj" && f < M.dogCU ? ck(f, A("s6-suraj") + 10, M.dogCU - 10) : 0.25,
    vines: f >= A("s7-zamana") ? Math.min(1, s * 1.2 + (f >= B("s7-zamana") ? 1 : 0)) : 0,
    snow: id === "s7-zamana" ? Math.max(0, 1 - Math.abs(s - 0.5) * 4) : 0,
    green: id === "s7-zamana" ? ck(s, 0.7, 1) : f >= B("s7-zamana") ? 0.4 : 0,
  };
};

const World: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  const t = f / 30;
  const shot = shotAt(f);
  const [focus, range] = focusAt(f);
  const actors = actorsAt(f, ctx);
  const id = sidAt(f);
  if (isCity(f)) {
    const era = eraAt(f);
    return (
      <>
        <fog attach="fog" args={[era ? "#e8f0f4" : "#f0e4d0", 40, 180]} />
        <GardenSky cols={era ? SKY_NEW : SKY_CITY} sun={[0.4, 0.45, 0.8]} sunPower={1} />
        <CameraRig shot={shot} />
        <directionalLight position={[20, 30, 40]} intensity={2.5} color="#fff0d6" />
        <hemisphereLight args={["#cfe4ff", "#8a6a40", 0.95]} />
        <ambientLight intensity={0.18} color="#c8d0e0" />
        <GardenClouds t={t} storm={0} />
        <MarbleCity t={t} era={era} />
        <CoinShop t={t} era={era} />
        <Birds t={t} from={[-40, 26, -40]} dir={[1, -0.02, 0.1]} n={9} speed={5} color="#3a3640" />
        {actors.map((a) => (
          <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.26} opacity={0.3} />
        ))}
        <PostFX focus={focus} range={range} bloom={0.55} saturation={0.24} contrast={0.12} brightness={0.03} />
      </>
    );
  }
  // the mountain + the cave
  const st = caveState(f);
  const inside = inCaveInside(f) || shot.pos[2] < -0.3;
  const dusk = id === "s4-hijrat" || id === "s5-gufa";
  const gold = id === "s10-raaz" || id === "s11-end" || f >= M.end;
  const night = id === "s7-zamana" ? 0.5 + 0.5 * Math.cos(seasonAt(f) * Math.PI * 10) : 0;
  const sky = dusk ? SKY_DUSK : gold ? SKY_GOLD : SKY_CITY;
  return (
    <>
      <fog attach="fog" args={[dusk ? "#c8c0c4" : st.snow > 0.4 ? "#e4e8ee" : "#e8dcc8", 30, 220]} />
      <GardenSky cols={sky} sun={dusk ? [-0.4, 0.1, 0.9] : [0.5, 0.4, 0.75]} sunPower={dusk ? 1.3 : 1} />
      <CameraRig shot={shot} />
      <directionalLight position={dusk ? [-30, 12, 60] : [40, 34, 50]} intensity={(inside ? 0.6 : dusk ? 1.6 : 2.3) * (1 - night * 0.7)} color={dusk ? "#ffe2c0" : gold ? "#ffd8a0" : "#fff0d8"} />
      <hemisphereLight args={[dusk ? "#ffc8b0" : "#cfe0ff", "#5a4630", inside ? 0.32 : 0.85]} />
      <ambientLight intensity={inside ? 0.12 : 0.2} color="#a8c0c8" />
      {!inside && <GardenClouds t={t} storm={id === "s7-zamana" ? 0.4 : 0} />}
      <CaveSet t={t} day={st.day} vines={st.vines} snow={st.snow} green={st.green} inside={inside ? 1 : 0} />
      {!inside && !dusk && <Birds t={t} from={[CAVE_X - 40, 20, 40]} dir={[1, 0.02, -0.2]} n={7} speed={5} color="#2a2228" />}
      {actors.map((a) => (
        <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.26} opacity={inside ? 0.4 : 0.3} />
      ))}
      <PostFX focus={focus} range={range} bloom={inside ? 0.85 : 0.6} saturation={dusk ? 0.1 : 0.2} contrast={0.13} brightness={inside ? 0.05 : 0.03} />
    </>
  );
};

// ------------------------------------------------------------------ 2D parts
const SideLight: React.FC<{ f: number; color: string; side?: "l" | "r"; o?: number; id: string }> = ({ f, color, side = "l", o = 0.35, id }) => (
  <>
    <defs>
      <radialGradient id={`gw-${id}`} cx={side === "l" ? "0.05" : "0.95"} cy="0.5" r="0.9">
        <stop offset="0" stopColor={color} stopOpacity={o * (0.85 + 0.15 * sn(f, 2.3))} />
        <stop offset="1" stopColor={color} stopOpacity={0} />
      </radialGradient>
    </defs>
    <rect width={VW} height={VH} fill={`url(#gw-${id})`} style={{ mixBlendMode: "screen" }} />
  </>
);

/** Full-frame front face over a soft backdrop of the place. */
const FaceCU: React.FC<{ f: number; a: number; b: number; look: Partial<Look>; p: Partial<FrontPose>; bg: [string, string]; light?: "l" | "r"; warm?: string; seed?: number; push?: number; id: string; y?: number }> = ({ f, a, b, look, p, bg, light = "l", warm = "#ffd890", seed = 5, push = 0.2, id, y = 1560 }) => {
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
      <rect width={VW} height={VH} fill={`url(#bg-${id})`} opacity={0.6} />
      <g transform={`translate(${VW / 2 + sn(f, 46) * 12} ${y + sn(f, 53) * 6})`}>
        <MusafirFront x={0} y={0} s={s} look={look} pose={{ t: f / 30, eyeOpen: blink(f, seed), ...p }} light={light} />
      </g>
      <SideLight f={f} color={warm} side={light} o={0.34} id={id} />
    </>
  );
};

/** The silver coin, drawn big (engraved star + laurel ring, worn edge). */
const Coin2D: React.FC<{ r: number; spin?: number; shine?: number }> = ({ r, spin = 0, shine = 0.5 }) => {
  const sx = Math.max(0.06, Math.abs(Math.cos(spin)));
  return (
    <g transform={`scale(${sx} 1)`}>
      <defs>
        <radialGradient id="gw-coin" cx="0.35" cy="0.3" r="0.9">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.45" stopColor="#d4d8dc" />
          <stop offset="1" stopColor="#8a9096" />
        </radialGradient>
      </defs>
      <circle r={r} fill="#6a7076" />
      <circle r={r * 0.95} fill="url(#gw-coin)" />
      <circle r={r * 0.8} fill="none" stroke="#7a8086" strokeWidth={r * 0.04} strokeDasharray={`${r * 0.08} ${r * 0.05}`} />
      <path d={Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; const b = a + Math.PI / 8; return `${i ? "L" : "M"} ${Math.cos(a) * r * 0.5} ${Math.sin(a) * r * 0.5} L ${Math.cos(b) * r * 0.22} ${Math.sin(b) * r * 0.22}`; }).join(" ") + " Z"} fill="#9aa0a6" stroke="#6a7076" strokeWidth={r * 0.02} />
      <circle r={r * 0.12} fill="#b8bcc2" />
      <ellipse cx={-r * 0.35} cy={-r * 0.4} rx={r * 0.3} ry={r * 0.12} fill="#ffffff" opacity={shine * 0.6} transform={`rotate(-30 ${-r * 0.35} ${-r * 0.4})`} />
    </g>
  );
};

/** A palm holding the coin (hook, replay: the shopkeeper's trembling hand; s8: a friend gives it to the hero). */
const CoinPalm: React.FC<{ f: number; skin: string; shade: string; shake: number; give?: number; sleeve: string }> = ({ f, skin, shade, shake, give = 0, sleeve }) => {
  const dx = Math.sin(f * 2.3) * shake * 6;
  const dy = Math.cos(f * 2.9) * shake * 4;
  return (
    <g transform={`translate(${VW / 2 + dx} ${1180 + dy - give * 120})`}>
      <path d="M -520 760 Q -360 300 -150 210 L 190 230 Q 420 330 520 760 Z" fill={sleeve} />
      <path d="M -270 250 Q -300 70 -160 0 Q 0 -40 160 0 Q 300 60 280 240 Q 180 330 0 330 Q -180 330 -270 250 Z" fill={skin} stroke={shade} strokeWidth={6} />
      {/* thumb */}
      <path d="M -230 120 Q -330 40 -320 -60 Q -310 -110 -270 -96 Q -236 -40 -170 30" fill={skin} stroke={shade} strokeWidth={6} />
      <ellipse cx={-296} cy={-76} rx={16} ry={12} fill="#f0c8b0" opacity={0.7} />
      {/* four fingers, slightly curled */}
      {[-130, -45, 40, 125].map((x, i) => {
        const lift = i === 1 || i === 2 ? 34 : i === 3 ? -10 : 0;
        const tip = -170 - lift;
        return (
          <g key={i}>
            <path d={`M ${x - 38} 10 Q ${x - 44} ${tip + 30} ${x - 22} ${tip} Q ${x} ${tip - 16} ${x + 22} ${tip} Q ${x + 44} ${tip + 30} ${x + 38} 10 Z`} fill={skin} stroke={shade} strokeWidth={6} />
            <path d={`M ${x - 30} ${tip + 70} Q ${x} ${tip + 80} ${x + 30} ${tip + 70}`} stroke={shade} strokeWidth={4} fill="none" opacity={0.6} />
            <ellipse cx={x} cy={tip + 14} rx={14} ry={11} fill="#f2d0bc" opacity={0.75} />
          </g>
        );
      })}
      <path d="M -200 120 Q 0 200 210 110" fill="none" stroke={shade} strokeWidth={8} opacity={0.6} />
      <g transform="translate(10 60)">
        <ellipse cx={14} cy={30} rx={150} ry={40} fill="#000" opacity={0.25} />
        <Coin2D r={140} shine={0.6 + 0.3 * Math.sin(f / 6)} />
      </g>
    </g>
  );
};

/** Sleepers on the cave floor: a cloak over the body, the head on the arm (karwat: turns now and then, 18:18). */
const Sleepers: React.FC<{ f: number; shot: Shot; dim: number; darkOnly?: boolean }> = ({ f, shot, dim, darkOnly }) => {
  const cam = shotCamera(shot, VW, VH);
  const all = [...SLEEPERS.map((s) => ({ ...s, dark: false })), ...SHADOWED.map((look, i) => ({ look, at: SHADOW_AT[i], flip: i % 2 === 0, dark: true }))];
  const list = all.filter((s) => !darkOnly || s.dark).map((s, i) => ({ s, i, p: project(cam, s.at, VW, VH), q: project(cam, [s.at[0] + 1.7, 0, s.at[2]], VW, VH) }))
    .filter(({ p }) => p.inFront)
    .sort((a, b) => b.p.dist - a.p.dist);
  const elev = Math.max(0.25, Math.min(1, (shot.pos[1] - 0.2) / 3.2));
  return (
    <g style={{ filter: `brightness(${0.85 - dim * 0.3}) saturate(0.9)` }}>
      {list.map(({ s, i, p, q }) => {
        const len = Math.hypot(q.x - p.x, q.y - p.y);
        const ang = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI;
        const k = len / 340; // drawing is 340 units long (head at x = 0, feet at x = 340)
        const turn = Math.floor((f + i * 900) / 1200) % 2 === 1;
        const lk = s.look;
        const breathe = 1 + Math.sin(f / 26 + i * 2) * 0.03;
        const hair = lk.headwear === "turban" || lk.headwear === "cap" ? lk.turban ?? "#eee" : lk.hairColor ?? "#2a1e16";
        return (
          <g key={i} transform={`translate(${p.x} ${p.y}) rotate(${ang}) scale(${k} ${k * (0.55 + 0.45 * elev)})`} opacity={s.dark ? 0.55 : 1} style={s.dark ? { filter: "brightness(0.35) blur(2px)" } : undefined}>
            <ellipse cx={170} cy={14} rx={190} ry={22} fill="#000" opacity={0.3} />
            {/* cloak over the body */}
            <path d={`M 40 0 Q 50 ${-62 * breathe} 140 ${-58 * breathe} Q 240 ${-54 * breathe} 300 -30 Q 345 -14 340 6 L 40 8 Z`} fill={lk.robe} stroke={lk.robeShade} strokeWidth={5} />
            <path d={`M 90 ${-48 * breathe} Q 170 ${-30 * breathe} 250 ${-40 * breathe} M 120 -10 Q 200 -24 290 -12`} stroke={lk.robeShade} strokeWidth={5} fill="none" opacity={0.8} />
            <path d={`M 60 ${-40 * breathe} Q 80 -4 70 6`} stroke={lk.sash} strokeWidth={9} fill="none" />
            {/* head on the arm */}
            <g transform={`translate(18 -30) scale(${turn ? -1 : 1} 1)`}>
              <ellipse cx={0} cy={4} rx={36} ry={22} fill={lk.robeShade} />
              <circle cx={0} cy={-14} r={30} fill={lk.skin} stroke={lk.skinShade} strokeWidth={4} />
              <path d="M -30 -18 Q -28 -50 0 -48 Q 28 -50 30 -18 Q 10 -30 -30 -18 Z" fill={hair} />
              {(lk.beardLength ?? 0) > 0 && <path d="M -22 -2 Q 0 26 22 -2 Q 0 8 -22 -2 Z" fill={lk.beard ?? "#2a1e16"} />}
              <path d="M -14 -14 Q -8 -10 -2 -14 M 6 -14 Q 12 -10 18 -14" stroke="#2a1e16" strokeWidth={3} fill="none" strokeLinecap="round" />
            </g>
          </g>
        );
      })}
    </g>
  );
};

/** The dog lying across the threshold, forelegs stretched out (18:18), breathing. */
const DogLying: React.FC<{ x: number; y: number; s: number; f: number }> = ({ x, y, s, f }) => {
  const c = DOG_COAT as Coat;
  const b = 1 + Math.sin(f / 22) * 0.02;
  return (
    <g transform={`translate(${x} ${y}) scale(${s / 300})`}>
      <ellipse cx={0} cy={6} rx={200} ry={22} fill="#000" opacity={0.3} />
      <path d="M 150 -10 Q 230 -30 250 -80 Q 240 -40 200 -6 Z" fill={c.mane} />
      <path d={`M -120 0 Q -130 ${-70 * b} -40 ${-86 * b} Q 80 ${-96 * b} 150 ${-60 * b} Q 190 -30 170 0 Z`} fill={c.base} stroke={c.shade} strokeWidth={5} />
      <path d={`M -20 ${-80 * b} Q 60 ${-90 * b} 140 ${-58 * b}`} fill="none" stroke={c.light} strokeWidth={10} opacity={0.6} />
      <path d="M 120 -6 Q 150 -24 190 -8 L 186 0 L 118 0 Z" fill={c.shade} />
      {/* forelegs stretched forward */}
      <path d="M -100 -14 L -260 -10 Q -280 -4 -262 4 L -96 4 Z" fill={c.base} stroke={c.shade} strokeWidth={5} />
      <path d="M -80 -4 L -250 2 Q -268 10 -248 14 L -76 12 Z" fill={c.shade} />
      {/* head resting on the paws */}
      <g transform="translate(-150 -38)">
        <path d="M 40 30 Q 60 -40 0 -46 Q -70 -48 -96 -10 Q -110 12 -80 22 Q -20 34 40 30 Z" fill={c.base} stroke={c.shade} strokeWidth={5} />
        <path d="M -10 -40 Q 6 -96 30 -86 Q 40 -60 22 -34 Z" fill={c.mane} stroke={c.shade} strokeWidth={4} />
        <ellipse cx={-98} cy={2} rx={12} ry={9} fill={c.nose} />
        <path d="M -48 -14 Q -38 -10 -28 -14" stroke="#2a1e16" strokeWidth={5} fill="none" strokeLinecap="round" />
      </g>
    </g>
  );
};

/** Rain / snow / blossoms through the mouth in the montage. */
const Weather: React.FC<{ f: number; kind: "rain" | "snow" | "petal"; o: number }> = ({ f, kind, o }) =>
  o <= 0 ? null : (
    <g opacity={o}>
      {Array.from({ length: kind === "rain" ? 120 : 70 }, (_, i) => {
        const sp = kind === "rain" ? 90 : kind === "snow" ? 9 : 6;
        const x = ((i * 97.3 + f * (kind === "rain" ? 18 : 3) + Math.sin(f / 20 + i) * (kind === "rain" ? 0 : 40)) % (VW + 200)) - 100;
        const y = ((i * 211.7 + f * sp) % (VH + 200)) - 100;
        if (kind === "rain") return <line key={i} x1={x} y1={y} x2={x - 18} y2={y + 60} stroke="#c8d4e8" strokeWidth={3} opacity={0.5} />;
        return <circle key={i} cx={x} cy={y} r={kind === "snow" ? 5 + (i % 4) : 6} fill={kind === "snow" ? "#ffffff" : i % 2 ? "#ffc0d0" : "#fff0f4"} opacity={0.85} />;
      })}
    </g>
  );

const toneAt = (f: number) => {
  const id = sidAt(f);
  if (id === "s4-hijrat" || id === "s5-gufa") return "brightness(0.95) sepia(0.15) saturate(1.05) hue-rotate(-8deg)";
  if (inCaveInside(f)) return "brightness(0.82) saturate(0.9)";
  return "brightness(1.02)";
};

// ------------------------------------------------------------------ picture
const Picture: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  const t = f / 30;
  const id = sidAt(f);
  const nT = ctx.talk("narrator");
  const shot = shotAt(f);
  const cu = isCU(f);
  const ins = isCoinInsert(f);
  const tone = toneAt(f);
  const st = caveState(f);
  const cam = shotCamera(shot, VW, VH);
  const showSleepers = !cu && !ins && ((id === "s5-gufa" && f >= M.neend) || (id === "s6-suraj" && f < M.dogCU) || id === "s7-zamana" || (id === "s10-raaz" && f >= M.kitne));
  const dogLying = !cu && !ins && ((id === "s5-gufa" && f >= M.neend) || id === "s6-suraj" || id === "s7-zamana" || f >= M.end || (id === "s10-raaz" && f >= M.kitne));
  const dp = project(cam, DOG_AT, VW, VH);
  const low = !cu && !ins && shot.pos[1] < 0.8;
  return (
    <>
      <defs>
        <filter id="gw-blur">
          <feGaussianBlur stdDeviation={18} />
        </filter>
      </defs>
      {!cu && !ins && showSleepers && <Sleepers f={f} shot={shot} dim={id === "s7-zamana" ? 0.5 : 0} />}
      {!cu && !ins && inR(f, [M.wake[1], M.goOut + 60]) && <Sleepers f={f} shot={shot} dim={0} darkOnly />}
      {!cu && !ins && (
        <g style={{ filter: tone }}>
          <Animals3D shot={shot} animals={animalsAt(f)} t={t} />
          <Puppets3D shot={shot} actors={actorsAt(f, ctx)} />
        </g>
      )}
      {dogLying && dp.inFront && <DogLying x={dp.x} y={dp.y} s={dp.pxPerM * 1.0} f={f} />}
      {/* the coin inserts */}
      {f < 60 && (
        <>
          <rect width={VW} height={VH} fill="#1a1410" opacity={0.25} />
          <CoinPalm f={f} skin={KEEPER.skin ?? "#c88a5a"} shade={KEEPER.skinShade ?? "#a86e44"} shake={1} sleeve={KEEPER.robe ?? "#d8c8a0"} />
        </>
      )}
      {inR(f, [M.replayCU[0] - 70, M.replayCU[0]]) && (
        <>
          <rect width={VW} height={VH} fill="#1a1410" opacity={0.25} />
          <CoinPalm f={f} skin={KEEPER.skin ?? "#c88a5a"} shade={KEEPER.skinShade ?? "#a86e44"} shake={1} sleeve={KEEPER.robe ?? "#d8c8a0"} />
        </>
      )}
      {inR(f, M.coinHand) && (
        <>
          <rect width={VW} height={VH} fill="#0e1214" opacity={0.75} />
          <SideLight f={f} color="#9ec8c4" side="l" o={0.4} id="ch" />
          <CoinPalm f={f} skin={HERO.skin ?? "#c88a5a"} shade={HERO.skinShade ?? "#a86e44"} shake={0.15} give={io(ck(f, M.coinHand[0], M.coinHand[0] + 20))} sleeve={HERO.robe ?? "#2f6f7a"} />
        </>
      )}
      {inR(f, M.coinSpin) && (
        <>
          <rect width={VW} height={VH} fill="#120e0a" opacity={0.5 + 0.4 * ck(f, M.coinSpin[0], M.coinSpin[1])} />
          <g transform={`translate(${VW / 2} ${VH * 0.42 - io(ck(f, M.coinSpin[0], M.coinSpin[1])) * 120}) scale(${1 + ck(f, M.coinSpin[0], M.coinSpin[1]) * 1.8})`}>
            <Coin2D r={170} spin={(f - M.coinSpin[0]) / 3.5} shine={0.8} />
          </g>
        </>
      )}
      {/* close-ups */}
      {cu && <rect width={VW} height={VH} fill="#0a0810" opacity={0.25} />}
      {inR(f, M.hookCU) && <FaceCU id="k1" f={f} a={M.hookCU[0]} b={M.hookCU[1]} look={KEEPER} bg={["#e8d8b8", "#8a6a4a"]} light="l" warm="#ffe0a0" push={0.3} seed={3} p={{ wide: 0.9, brow: 0.6, lookY: 0.4, lookX: 0.1, mouth: "open", tilt: -3 + sn(f, 3) * 1.5 }} />}
      {inR(f, M.replayCU) && <FaceCU id="k2" f={f} a={M.replayCU[0]} b={M.replayCU[1]} look={KEEPER} bg={["#e8d8b8", "#8a6a4a"]} light="l" warm="#ffe0a0" push={0.3} seed={3} p={{ wide: 0.9, brow: 0.6, lookY: 0.4, lookX: 0.1, mouth: "open", tilt: -3 + sn(f, 3) * 1.5 }} />}
      {inR(f, M.heroCU) && <FaceCU id="h1" f={f} a={M.heroCU[0]} b={M.heroCU[1]} look={HERO} bg={["#f0e2c8", "#9a7a5a"]} light="r" warm="#fff0c0" push={0.22} seed={7} p={{ brow: 0.15, lookX: -0.3, lookY: -0.2, mouth: "neutral", tilt: 2, turn: -0.15 }} />}
      {inR(f, M.duaCU) && <FaceCU id="d1" f={f} a={M.duaCU[0]} b={M.duaCU[1]} look={HERO} bg={["#1a2a2c", "#0a1214"]} light="r" warm="#ffd890" push={0.18} seed={7} y={1240} p={{ eyeOpen: 0.08, brow: -0.25, lookY: -0.3, mouth: "neutral", tilt: -4, hands: "dua", handsUp: 1, tear: ck(f, M.duaCU[0] + 40, M.duaCU[1]) }} />}
      {inR(f, M.wake) && <FaceCU id="w1" f={f} a={M.wake[0]} b={M.wake[1]} look={HERO} bg={["#2a3a3a", "#101818"]} light="r" warm="#ffe0a0" push={0.15} seed={7} p={{ eyeOpen: ck(f, M.wake[0] + 10, M.wake[0] + 40) * blink(f, 7), wide: ck(f, M.wake[0] + 40, M.wake[1]) * 0.4, brow: 0.2, lookX: -0.2, mouth: nT > 0.05 ? "open" : "neutral", talk: nT, tilt: 6 - ck(f, M.wake[0], M.wake[1]) * 6 }} />}
      {/* air */}
      {!cu && !ins && !inCaveInside(f) && (
        <g style={{ mixBlendMode: "screen" }}>
          <DustMotes t={t} x={0} y={200} w={VW} h={1500} n={18} o={0.28} />
        </g>
      )}
      {!cu && !ins && inCaveInside(f) && (
        <g style={{ mixBlendMode: "screen" }}>
          <DustMotes t={t * 0.5} x={0} y={300} w={VW} h={1300} n={26} o={0.4} />
        </g>
      )}
      {id === "s7-zamana" && (
        <>
          <Weather f={f} kind="rain" o={1 - ck(seasonAt(f), 0.3, 0.4)} />
          <Weather f={f} kind="snow" o={ck(seasonAt(f), 0.35, 0.45) * (1 - ck(seasonAt(f), 0.65, 0.75))} />
          <Weather f={f} kind="petal" o={ck(seasonAt(f), 0.72, 0.85)} />
          {/* day/night flicker of time passing */}
          <rect width={VW} height={VH} fill="#0a1020" opacity={0.35 * (0.5 + 0.5 * Math.cos(seasonAt(f) * Math.PI * 10)) * 0.8} />
        </>
      )}
      {(id === "s4-hijrat" && f >= M.path) || (id === "s5-gufa" && f < M.duaIn) ? <SideLight f={f} color="#ff9a5a" side="l" o={0.3} id="dusk" /> : null}
      {isCity(f) && !cu && !ins && <SideLight f={f} color="#fff0c0" side="r" o={0.16} id="sun" />}
      {(id === "s10-raaz" || id === "s11-end" || f >= M.end) && !cu && <SideLight f={f} color="#ffc070" side="r" o={0.26} id="gold" />}
      {/* blurred foreground near the lens on low shots */}
      {low && (
        <g filter="url(#gw-blur)" opacity={0.5}>
          <path d={`M ${VW - 300 + sn(f, 40) * 10} ${VH} Q ${VW - 240} ${VH - 180} ${VW - 110} ${VH - 160} Q ${VW + 40} ${VH - 140} ${VW + 60} ${VH} Z`} fill="#3a2a1e" />
          <path d="M -60 1920 Q -20 1800 110 1790 Q 210 1770 230 1920 Z" fill="#2e2218" />
        </g>
      )}
      {/* soft dissolve dip on every cut (~0.5 s) */}
      {CUTS.map((c) => (f > c - 7 && f < c + 7 ? <rect key={c} width={VW} height={VH} fill="#06050a" opacity={0.42 * (1 - Math.abs(f - c) / 7)} /> : null))}
    </>
  );
};

// ------------------------------------------------------------------ overlay (hook text, 309, end line)
const textStyle = (size: number, color = "#ffe27a"): React.CSSProperties => ({
  fontFamily: "Inter, 'DejaVu Sans', sans-serif",
  fontWeight: 900,
  fontSize: size,
  color,
  textAlign: "center",
  WebkitTextStroke: `${Math.round(size / 9)}px #1a1208`,
  paintOrder: "stroke fill",
  textShadow: "0 8px 18px rgba(0,0,0,0.45)",
});
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const q0 = 20;
  const q1 = 170;
  const n0 = at("s9-wapsi", 1, 0.55);
  const n1 = B("s9-wapsi") + 10;
  const E = M.end;
  return (
    <AbsoluteFill>
      {f >= q0 && f < q1 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 170, opacity: interpolate(f, [q0, q0 + 10, q1 - 10, q1], [0, 1, 1, 0]) }}>
          <div style={{ ...textStyle(100), maxWidth: 980, lineHeight: 1.05 }}>{tr(lang, { ur: "Ye sikka… kiska?", en: "Whose coin is this?" })}</div>
        </AbsoluteFill>
      )}
      {f >= n0 && f < n1 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 230, opacity: interpolate(f, [n0, n0 + 8, n1 - 10, n1], [0, 1, 1, 0]) }}>
          <div style={{ ...textStyle(230, "#fff2c8"), transform: `scale(${1 + 0.06 * ck(f, n0, n1)})` }}>309</div>
          <div style={{ ...textStyle(64, "#ffe27a") }}>{tr(lang, { ur: "saal", en: "years" })}</div>
        </AbsoluteFill>
      )}
      {f >= E && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 170, opacity: Math.min(1, (f - E) / 12) }}>
          <div style={{ ...textStyle(76), maxWidth: 980, lineHeight: 1.1 }}>{tr(lang, { ur: "Allah ke liye chhoda…\nAllah ne sambhala.", en: "Left it for Allah…\nAllah took care of them." })
            .split("\n")
            .map((l, i) => (
              <div key={i}>{l}</div>
            ))}</div>
          <div style={{ ...textStyle(34, "#fff2d0"), WebkitTextStroke: "4px #1a1208", marginTop: 18 }}>Quran, Surah Al-Kahf 18:9-26</div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (filled by film-sounds)
const sfx = (file: string, a: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at: a, volume, ...(until !== undefined ? { until } : {}) });
const SFX: FilmVisuals["sfx"] = [
  // s1: the shop in the bazaar
  sfx("city-street.mp3", 0, 0.2, B("s1-hook")),
  sfx("coins.mp3", 4, 0.35),
  sfx("heartbeat-slow.mp3", 60, 0.22, M.hookCU[1]),
  sfx("magic-shimmer.mp3", M.coinSpin[0], 0.25),
  // s2-s3: the idol plaza
  sfx("fire-crackle.mp3", A("s2-buton-ka-sheher"), 0.22, B("s3-naujawan")),
  sfx("crowd-murmur.mp3", A("s2-buton-ka-sheher"), 0.2, B("s3-naujawan")),
  sfx("crowd-angry.mp3", M.sazaa, 0.24, B("s2-buton-ka-sheher")),
  sfx("sand-thud.mp3", B("s2-buton-ka-sheher") - 30, 0.4),
  sfx("crowd-gasps.mp3", M.khade + 20, 0.25),
  // s4: the alley, the path at evening, the dog
  sfx("breeze.mp3", A("s4-hijrat"), 0.25, B("s4-hijrat")),
  sfx("crickets.mp3", M.path, 0.18, A("s5-gufa") + 60),
  sfx("step-sand.mp3", M.path, 0.3, B("s4-hijrat")),
  sfx("pebbles.mp3", M.dog, 0.3),
  // s5-s6: the cave (silence under the tilawat is done by the player)
  sfx("footsteps-stone.mp3", A("s5-gufa"), 0.3, LN("s5-gufa", 0)),
  sfx("cave-drips.mp3", M.neend, 0.22, B("s6-suraj")),
  sfx("breeze.mp3", M.sun, 0.16, B("s6-suraj")),
  // s7: the seasons
  sfx("rain.mp3", A("s7-zamana"), 0.3, A("s7-zamana") + 70),
  sfx("storm-wind.mp3", A("s7-zamana") + 60, 0.2, A("s7-zamana") + 140),
  sfx("birds.mp3", A("s7-zamana") + 140, 0.22, B("s7-zamana")),
  // s8: waking, the coin
  sfx("cave-drips.mp3", A("s8-jaag"), 0.18, B("s8-jaag")),
  sfx("cloth.mp3", M.wake[0] + 20, 0.3),
  sfx("coins.mp3", M.coinHand[0] + 14, 0.3),
  sfx("footsteps-stone.mp3", M.goOut, 0.28, B("s8-jaag")),
  // s9-s10: the changed city, the reveal, the crowd
  sfx("city-street.mp3", M.city, 0.24, M.replay),
  sfx("coins.mp3", M.replay + 4, 0.35),
  sfx("heartbeat-slow.mp3", M.replay + 30, 0.24, M.crane),
  sfx("magic-shimmer.mp3", M.crane, 0.28),
  sfx("crowd-murmur.mp3", A("s10-raaz"), 0.24, M.pilgrims),
  sfx("step-sand.mp3", M.pilgrims, 0.26, M.kitne),
  sfx("birds.mp3", M.pilgrims, 0.18, M.kitne),
  // s11: end
  sfx("breeze.mp3", M.end, 0.2, M.end + 300),
  { file: "sfx/chime.wav", at: M.end + 6, volume: 0.3 },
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
  [CAVE_X - 24.4, CAVE_X - 3.9, 0, 26, -9.3, 0], // mountain left of the chamber
  [CAVE_X + 3.9, CAVE_X + 24.4, 0, 26, -9.3, 0], // right of the chamber
  [CAVE_X - 3.9, CAVE_X - 2.4, 0, 26, -1.2, 0], // mouth jambs
  [CAVE_X + 2.4, CAVE_X + 3.9, 0, 26, -1.2, 0],
  [CAVE_X - 2.4, CAVE_X + 2.4, 3.4, 26, -1.2, 0], // lintel
  [CAVE_X - 3.9, CAVE_X + 3.9, 4.4, 26, -9.3, -1.2], // rock over the chamber
  [CAVE_X - 24, CAVE_X + 24, 0, 26, -40, -9.3], // behind
  [4.2, 8.2, 0, 4.2, SHOP_Z - 2.8, SHOP_Z + 2.8], // shop room
];

export const gufaWaleNaujawanVisuals: FilmVisuals = {
  inspect: (f, ctx) => ({ closeUp: isCU(f) || isCoinInsert(f), shot: shotAt(f), actors: actorsAt(f, ctx).map(({ key, at: p, h, face, to, sit }) => ({ key, at: p, h: sit ? h * 0.62 : h, face, to })), solids: SOLIDS }),
  scenes: Object.fromEntries(SIDS.map((id) => [id, scene(id)])),
  sfx: SFX,
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
};
