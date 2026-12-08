// Hafte Ki Machhliyan (hafte-ki-machhliyan): the town by the sea and the Sabbath, Quran, Surah Al-A'raf 7:163-166.
// Hybrid 3D: a whitewashed fishing town on a beach (Sahil3D: open sea with real waves, the sea floor for the underwater
// shots, silver fish schools, pits by the waterline, boats, drying nets, a market square, a land-side wall + gate, the
// warners' camp outside). Structure: countdown (Sanichar → Jumma ki shaam → Itwaar ki subah, day tags on screen) +
// replay: the underwater hook (fish on the one forbidden day) is replayed at the end, rising to an empty beach where
// the nets are full and nobody lifts them. Transition object: the net (folded, laid, full, abandoned).
// Islamic rules: no Prophet is shown or named (none is in the ayat); Allah's command is only the tilawat (7:166) and
// the narration. The change from people to apes is never shown happening: a foggy morning, a closed gate, then apes.
// Tasawwur (said in the description): the two brothers, the pits + nets trick and the "never touched" excuse (tafsir),
// the warners leaving, the closed gate, the climb, the ape's tears at the brother's door (tafsir, Ibn Kathir).
// Nominal frames = the Urdu voice (HafteKiMachhliyanClock.ts); word moments from films/<id>/words-ur.json.

import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx, type SceneVisual } from "../film/types";
import { blink, VH, VW } from "../kit";
import { DustMotes } from "../library/Courtyard";
import { BASE_POSE, foreAngle, type Look, type MusafirPose } from "../Musafir";
import { MusafirFront, type FrontPose } from "../FrontFace";
import { makeFace } from "../faces";
import { Puppets3D, type Puppet3DActor } from "../library/Puppet3D";
import { Apes3D, ApeFaceCU, FURS, type Ape3D } from "../library/Bandar";
import { Blob, CameraRig, moveShot, PostFX, project, shotCamera, type Shot, type V3 } from "../../three-d/library/World3D";
import { Birds, GardenClouds, GardenSky, type SkyCols } from "../../three-d/library/Baagh3D";
import {
  BOATS,
  CAMP_AT,
  ELDER_DOOR,
  FishSchool,
  HOUSES,
  Moon,
  Pit,
  PITS,
  SahilSet,
  SeaFloor,
  SeaWater,
  WALL_H,
  WALL_X,
  WALL_Z,
  GATE_W,
  groundY,
  poolPts,
  schoolPts,
  surfacePts,
  type FishPt,
  type SahilState,
} from "../../three-d/library/Sahil3D";
import WORDS from "../../../films/hafte-ki-machhliyan/words-ur.json";
import { L, R } from "./HafteKiMachhliyanClock";
import { ELDER, SILENT, TRICKSTERS, WARNERS, YOUNGER } from "./HafteKiMachhliyanLooks";

type Sid = keyof typeof R;
const SIDS = Object.keys(R) as Sid[];
const sidAt = (f: number): Sid => SIDS.find((k) => f >= R[k][0] && f < R[k][1]) ?? SIDS[SIDS.length - 1];
const A = (id: Sid) => R[id][0];
const B = (id: Sid) => R[id][1];
const LN = (id: Sid, i: number) => L[`${id}#${i}`] ?? A(id);
const W = WORDS as unknown as Record<string, [string, number, number][]>;
/** Frame of word i of a line (Whisper word times on the Urdu voice). */
const wf = (key: string, i: number) => (L[key] ?? 0) + Math.round((W[key]?.[i]?.[1] ?? 0) * 30);
const ck = (f: number, a: number, b: number) => Math.max(0, Math.min(1, (f - a) / Math.max(1, b - a)));
const io = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const sn = (f: number, p: number, ph = 0) => Math.sin(f / p + ph);
const inR = (f: number, r: readonly [number, number]) => f >= r[0] && f < r[1];
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mixV = (a: V3, b: V3, k: number): V3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];

// ------------------------------------------------------------------ key moments (frames on the Urdu voice)
const M = {
  town: A("s2-basti") + 90,
  ibadat: wf("s2-basti#0", 13),
  fishUp: wf("s3-machhliyan#0", 4),
  macro: wf("s3-machhliyan#0", 10),
  react: wf("s3-machhliyan#0", 10) + 30,
  days: wf("s3-machhliyan#0", 14),
  stare: wf("s4-bhai#0", 13),
  stareCU: [wf("s4-bhai#0", 17), B("s4-bhai")] as [number, number],
  jumma: wf("s5-chalaki#0", 6),
  netLay: wf("s5-chalaki#0", 14) - 20,
  sabbath: LN("s5-chalaki", 1),
  itwaar: wf("s5-chalaki#1", 6),
  carry: wf("s5-chalaki#1", 13),
  grinCU: [wf("s5-chalaki#1", 22), B("s5-chalaki")] as [number, number],
  bazaar: wf("s6-bazaar#0", 8),
  g1: LN("s7-teen", 1),
  g2: wf("s7-teen#1", 5),
  chhota: wf("s7-teen#1", 10),
  g3: wf("s7-teen#1", 14),
  sawaal2: wf("s8-sawaal#0", 8),
  jawabCU: [LN("s8-sawaal", 1), wf("s8-sawaal#1", 11)] as [number, number],
  alag: wf("s9-darwaza#0", 5),
  raat: LN("s9-darwaza", 1),
  knock: [wf("s9-darwaza#1", 10), wf("s9-darwaza#1", 12)] as [number, number],
  sadCU: [wf("s9-darwaza#1", 12), B("s9-darwaza")] as [number, number],
  lampOut: wf("s9-darwaza#1", 13),
  sunna: wf("s10-subah#0", 7),
  climb: wf("s10-subah#0", 13),
  andar: LN("s10-subah", 1),
  pan: wf("s10-subah#1", 4) - 12,
  reveal: wf("s10-subah#1", 4),
  shockCU: [wf("s10-subah#1", 4) + 22, A("s11-tilawat") + 40] as [number, number],
  til2: Math.round(mix(A("s11-tilawat") + 40, B("s11-tilawat"), 0.5)),
  apeLook: wf("s12-aansu#0", 9),
  apeCU: [wf("s12-aansu#0", 14), B("s12-aansu")] as [number, number],
  rise: wf("s13-replay#0", 5),
  end: A("s14-end"),
  q: LN("s14-end", 1),
};
const isTown = (f: number) => f >= A("s10-subah") && f < A("s13-replay"); // after the change (apes)
const isNight = (f: number) => f >= M.raat && f < A("s10-subah");

// ------------------------------------------------------------------ people (new faces, makeFace seeds 42xx)
const EXTRA: Partial<Look>[] = [0, 1, 2, 3, 4, 5].map((i) => ({
  ...makeFace(4240 + i, { woman: i === 2 || i === 5 }),
  robe: ["#c8a070", "#5a6a8a", "#8a3a4a", "#d8c8a0", "#6a8a5a", "#3a5a7a"][i],
  robeShade: ["#ac8458", "#46546e", "#6e2e3a", "#bcac84", "#546e46", "#2e4862"][i],
  sash: ["#7a2a2a", "#e8d0a0", "#e8c890", "#4a3a2a", "#e8dcc0", "#d8c8a8"][i],
  turban: ["#f0e6d0", "#e8e0cc", "#c8a8a0", "#8a5a3a", "#ffffff", "#e8d8c8"][i],
  turbanShade: ["#d6cab2", "#cfc4aa", "#ac8c84", "#6e4428", "#e2ddd2", "#ccbcac"][i],
  headwear: (["turban", "cap", "scarf", "turban", "cap", "scarf"] as const)[i],
}));

// places
const SQ_G1: V3[] = [[-2.6, 0, 21.1], [0.2, 0, 20.9], [2.9, 0, 21.3], [-1.2, 0, 22.0]]; // by the fish stalls
const SQ_ELDER: V3 = [1.4, 0, 22.2];
const SQ_G2: V3[] = [[-6.8, 0, 23.4], [-5.6, 0, 24.4], [-7.6, 0, 24.8]]; // warners
const SQ_YOUNGER: V3 = [-5.4, 0, 23.0];
const SQ_G3: V3[] = [[6.4, 0, 23.8], [7.4, 0, 23.6], [7.1, 0, 24.8]]; // silent ones (sitting on the right)
const SQ_YOUNGER8: V3 = [5.0, 0, 22.6]; // s8: he has walked over to the silent ones
const YOUNGER_SUN: V3 = [3.2, 0, 4.4]; // s5: watching his brother carry the net
const SHORE: V3[] = [[7.0, 0, 1.6], [8.0, 0, 2.4], [9.0, 0, 1.5], [7.6, 0, 3.4], [8.7, 0, 3.6], [9.3, 0, 2.9], [6.9, 0, 3.4]];
const EXTRA_PITS: [number, number][] = [[-17.2, 1.9], [-14.8, 2.4], [-6.4, 1.8], [-2.2, 2.3], [1.0, 1.7], [3.6, 2.2]];
const LADDER_X = 3.2;
const DOOR_APE: V3 = [ELDER_DOOR[0], 0, ELDER_DOOR[2] - 0.55];

// ------------------------------------------------------------------ camera
type Seg = { a: number; b: number; s0: Shot; s1: Shot; pan?: boolean; track?: (f: number) => V3 };
const sh = (pos: V3, look: V3, fov = 42): Shot => ({ pos, at: look, fov });
const ots = (back: V3, front: V3, side = 1, dist = 2.0, fov = 36, lookY = 1.4): Shot => {
  const dx = front[0] - back[0];
  const dz = front[2] - back[2];
  const n = Math.hypot(dx, dz) || 1;
  const [ux, uz] = [dx / n, dz / n];
  return sh([back[0] - ux * dist + uz * 0.5 * side, 1.7 + back[1], back[2] - uz * dist - ux * 0.5 * side], [front[0], lookY + front[1], front[2]], fov);
};
const U0 = sh([3.8, -2.6, -17.4], [1.0, -0.9, -9.5], 50);
const U1 = sh([3.0, -2.2, -14.8], [0.6, -0.6, -8.0], 48);
const SCHOOL_C: V3 = [1.2, -1.5, -10.5];
const elderWalk4 = (f: number): V3 => mixV([-7.6, 0, 3.6], [-5.6, 0, 9.0], io(ck(f, A("s4-bhai") + 50, M.stare - 6)));
const elderCarry = (f: number): V3 => mixV([8.0, 0, 3.4], [3.8, 0, 6.4], ck(f, M.carry, M.grinCU[0] + 40));
const elderSunset = (f: number): V3 => mixV([3.4, 0, 6.8], [PITS[1][0], 0, PITS[1][1] + 0.95], ck(f, A("s5-chalaki") + 4, M.jumma + 2));
const youngerNight = (f: number): V3 => mixV([-0.6, 0, 9.4], [-4.3, 0, 10.4], io(ck(f, M.raat + 6, M.knock[0] - 8)));
const youngerLadderY = (f: number) => mix(0.25, 2.9, io(ck(f, M.climb, M.andar - 4)));
const youngerDoor = (f: number): V3 => mixV([-2.6, 0, 7.4], [-4.0, 0, 9.6], io(ck(f, A("s12-aansu"), M.apeLook + 10)));

const SEGS: Seg[] = [
  // s1 hook: under the water, the school swirling in the sun rays
  { a: 0, b: A("s2-basti"), s0: U0, s1: U1 },
  // s2: rise through the surface towards the town / wide drift over the bay / walkers going up to worship
  { a: A("s2-basti"), b: M.town + 10, s0: U1, s1: sh([2.2, 0.9, -11.5], [0, 1.8, 14], 46), pan: true },
  { a: M.town + 10, b: M.ibadat, s0: sh([-9, 6.5, -13], [0, 1.8, 18], 44), s1: sh([7, 6.0, -12], [0, 1.8, 18], 44) },
  { a: M.ibadat, b: B("s2-basti"), s0: sh([-1.3, 1.5, -2.2], [-1.6, 1.3, 10], 44), s1: sh([-1.1, 4.2, 0.8], [-1.6, 1.0, 12], 44) },
  // s3: the people on the shore watching the sea / (fish macro) / their faces from the sea / the empty days
  { a: A("s3-machhliyan"), b: M.macro, s0: sh([8.2, 2.8, 8.6], [8.0, 0, -4], 46), s1: sh([8.3, 2.6, 7.6], [8.0, 0, -4], 44) },
  { a: M.macro, b: M.react, s0: sh([4.0, 0.34, -0.5], [9.0, -0.05, -3.2], 40), s1: sh([4.4, 0.3, -0.7], [9.2, -0.05, -3.4], 38) },
  { a: M.react, b: M.days, s0: sh([8.1, 1.0, -2.8], [8.1, 1.4, 2.4], 44), s1: sh([8.1, 1.05, -2.2], [8.1, 1.4, 2.4], 42) },
  { a: M.days, b: B("s3-machhliyan"), s0: sh([-1.4, 1.9, 9.0], [-3.4, 0.6, -6], 44), s1: sh([-1.6, 1.85, 8.4], [-3.4, 0.6, -6], 44) },
  // s4: tracking the elder walking up from the boats with an empty net / over his shoulder at the shining fish
  { a: A("s4-bhai"), b: M.stare, s0: sh([2.8, 1.4, 2.4], [-0.1, 1.2, 0.5], 44), s1: sh([3.2, 1.4, 1.2], [-0.1, 1.2, 0.4], 42), track: (f) => elderWalk4(f) },
  { a: M.stare, b: M.stareCU[0], s0: ots([-1.0, 0, 0.9], [-1.6, 0, -4.0], 1, 1.8, 40, 0.2), s1: ots([-1.0, 0, 0.9], [-1.6, 0, -4.0], 1, 1.5, 38, 0.2) },
  // s5: (sly face) / Friday sunset, digging the pit / top-down as the nets go down / Sabbath: fish swim in while the
  //     younger brother looks / Sunday: lifting the full net / over the younger brother's shoulder as he carries it off
  { a: A("s5-chalaki"), b: M.jumma, s0: sh([2.2, 1.5, 3.6], [0.6, 1.0, -0.8], 44), s1: sh([2.0, 1.5, 3.2], [0.6, 0.9, -0.9], 42), track: (f) => elderSunset(f) },
  { a: M.jumma, b: M.netLay, s0: sh([12.4, 1.3, 5.8], [8.5, 0.5, 2.9], 42), s1: sh([11.8, 1.2, 5.2], [8.5, 0.5, 2.9], 42) },
  { a: M.netLay, b: M.sabbath, s0: sh([9.6, 9.5, 7.0], [9.5, 0, 2.0], 46), s1: sh([9.5, 8.8, 6.2], [9.5, 0, 2.0], 46) },
  { a: M.sabbath, b: M.itwaar, s0: sh([8.4, 2.0, 4.6], [9.3, 0.8, 1.4], 46), s1: sh([8.6, 1.95, 4.3], [9.3, 0.8, 1.4], 44) },
  { a: M.itwaar, b: M.carry, s0: sh([6.8, 1.3, -0.8], [8.5, 1.3, 3.0], 42), s1: sh([7.1, 1.35, -0.4], [8.5, 1.35, 3.0], 40) },
  { a: M.carry, b: M.grinCU[0], s0: ots(YOUNGER_SUN, [8.0, 0, 3.4], -1, 2.0, 38), s1: ots(YOUNGER_SUN, [5.2, 0, 5.4], -1, 1.8, 38) },
  // s6: the whole beach digging / crane through the street into the market full of fish
  { a: A("s6-bazaar"), b: M.bazaar, s0: sh([-15, 2.6, -2.0], [2, 0.6, 3.0], 44), s1: sh([-10.5, 2.8, -2.4], [6, 0.6, 3.0], 44) },
  { a: M.bazaar, b: B("s6-bazaar"), s0: sh([-1.6, 4.8, 10.5], [0, 1.0, 21], 44), s1: sh([-1.4, 2.2, 17.4], [0, 1.0, 21], 44) },
  // s7: high over the square, three groups / one slow pan at eye level: group 1 → group 2 (push to the younger
  //     brother) → group 3
  { a: A("s7-teen"), b: M.g1, s0: sh([-12, 18, 22.5], [0, 0, 22.5], 46), s1: sh([-11, 17, 22.0], [0.5, 0, 22.5], 46) },
  { a: M.g1, b: M.g2, s0: sh([0.4, 1.7, 30.0], [0, 1.3, 21.0], 46), s1: sh([0.3, 1.7, 29.4], [-0.6, 1.3, 21.2], 44) },
  { a: M.g2, b: M.g2 + 40, s0: sh([0.3, 1.7, 29.4], [-0.6, 1.3, 21.2], 44), s1: sh([0.2, 1.7, 29.2], [-6.0, 1.4, 23.6], 40), pan: true },
  { a: M.g2 + 40, b: M.g3, s0: sh([0.2, 1.7, 29.2], [-6.0, 1.4, 23.6], 40), s1: sh([-0.6, 1.65, 28.0], [-5.6, 1.45, 23.2], 32), pan: true },
  { a: M.g3, b: M.g3 + 36, s0: sh([-0.6, 1.65, 28.0], [-5.6, 1.45, 23.2], 32), s1: sh([0.2, 1.6, 28.6], [7.4, 1.0, 24.4], 38), pan: true },
  { a: M.g3 + 36, b: B("s7-teen"), s0: sh([0.2, 1.6, 28.6], [7.4, 1.0, 24.4], 38), s1: sh([0.8, 1.55, 28.0], [7.4, 1.0, 24.4], 35), pan: true },
  // s8: over the younger brother's shoulder at the silent man / the silent ones from the side / (younger brother's
  //     face) / over his shoulder at the trick-players laughing
  { a: A("s8-sawaal"), b: M.sawaal2, s0: ots(SQ_YOUNGER8, SQ_G3[0], 1, 2.0, 36, 0.9), s1: ots(SQ_YOUNGER8, SQ_G3[0], 1, 1.6, 33, 0.9) },
  { a: M.sawaal2, b: M.jawabCU[0], s0: sh([9.4, 1.15, 21.0], [7.0, 0.7, 23.9], 42), s1: sh([9.2, 1.1, 21.3], [7.0, 0.7, 23.9], 40) },
  { a: M.jawabCU[1], b: B("s8-sawaal"), s0: ots(SQ_YOUNGER8, [0, 0, 21.0], -1, 2.0, 36), s1: ots(SQ_YOUNGER8, [0, 0, 21.0], -1, 1.7, 34) },
  // s9: the trick-players turn their backs / dusk: the warners carry their bundles to the gate / night: the younger
  //     brother with a lamp along the houses to his brother's door
  { a: A("s9-darwaza"), b: M.alag, s0: sh([-0.8, 1.7, 29.0], [0.2, 1.2, 21.3], 46), s1: sh([-0.4, 1.7, 28.0], [0.2, 1.2, 21.3], 44) },
  { a: M.alag, b: M.raat, s0: sh([0.8, 1.6, 25.5], [0, 1.8, 34.5], 42), s1: sh([0.5, 1.6, 27.0], [0, 1.8, 34.5], 42) },
  { a: M.raat, b: M.knock[0], s0: sh([-2.6, 1.45, -1.0], [0, 1.2, 0], 42), s1: sh([-2.2, 1.45, -1.4], [0, 1.2, 0.2], 40), track: (f) => youngerNight(f) },
  // s10: grey dawn outside the closed gate / low at the gate as he listens / he climbs the ladder / over his shoulder
  //      from the wall: an empty square… then the roofs
  { a: A("s10-subah"), b: M.sunna, s0: sh([0.6, 1.7, 46], [0, 1.8, 34], 46), s1: sh([0.4, 1.7, 43], [0, 1.9, 34], 44) },
  { a: M.sunna, b: M.climb, s0: sh([-3.6, 1.1, 37.6], [-0.6, 1.4, 34.6], 44), s1: sh([-3.3, 1.1, 37.2], [-0.6, 1.4, 34.6], 42) },
  { a: M.climb, b: M.andar, s0: sh([5.4, 0.9, 38.2], [LADDER_X, 3.0, 34.6], 44), s1: sh([5.0, 1.1, 37.6], [LADDER_X, 3.6, 34.6], 44) },
  { a: M.andar, b: M.pan, s0: sh([3.9, WALL_H + 1.95, 35.4], [-1.5, 0.3, 22.5], 46), s1: sh([3.8, WALL_H + 1.9, 35.1], [-1.0, 0.3, 22.0], 44) },
  { a: M.pan, b: M.shockCU[0], s0: sh([3.8, WALL_H + 1.9, 35.1], [-1.0, 0.3, 22.0], 44), s1: sh([3.7, WALL_H + 1.85, 34.9], [8.0, 2.6, 23.0], 44), pan: true },
  // s11 (tilawat): a slow crane over the town of apes / over the beach where the nets lie
  { a: M.shockCU[1], b: M.til2, s0: sh([-6, 7, 32.5], [0, 1.0, 22], 46), s1: sh([4, 9, 30], [0, 0.5, 20], 46) },
  { a: M.til2, b: B("s11-tilawat"), s0: sh([-14, 8.5, 8.5], [0, 0.5, 3], 44), s1: sh([-8, 7.5, 6.5], [6, 0.4, 2.5], 44) },
  // s12: over the younger brother's shoulder at the ape sitting at the door / low on the ape looking up
  { a: A("s12-aansu"), b: M.apeLook, s0: sh([-1.2, 1.5, 8.6], [-5.0, 0.6, 10.8], 40), s1: sh([-1.6, 1.45, 8.8], [-5.0, 0.6, 10.8], 36) },
  { a: M.apeLook, b: M.apeCU[0], s0: sh([-3.2, 0.55, 9.9], [-5.0, 0.5, 10.8], 40), s1: sh([-3.4, 0.55, 10.0], [-5.0, 0.5, 10.8], 37) },
  // s13: the hook again under the water / rising to the empty beach
  { a: A("s13-replay"), b: M.rise, s0: U0, s1: U1 },
  { a: M.rise, b: B("s13-replay"), s0: U1, s1: sh([1.5, 1.4, -9.5], [-2, 1.0, 6], 44), pan: true },
];
// s14 + the platform ending: the warners' camp at sunrise, a slow push
const END_SEG: Seg = { a: M.end, b: M.end + 560, s0: sh([0.2, 1.6, 56.5], [0.1, 1.35, 49], 46), s1: sh([0.1, 1.6, 53.6], [0.1, 1.35, 49], 42) };

const CUS = { stare: M.stareCU, grin: M.grinCU, jawab: M.jawabCU, sad: M.sadCU, shock: M.shockCU, ape: M.apeCU, endQ: [M.q, M.end + 600] as [number, number] };
const isCU = (f: number) => Object.values(CUS).some((r) => inR(f, r));
const isInsert = (f: number) => inR(f, M.knock);
const segAt = (f: number) => (f >= END_SEG.a ? END_SEG : SEGS.find((s) => f >= s.a && f < s.b) ?? null);
const lastSegBefore = (f: number) => [...SEGS].reverse().find((s) => s.a <= f) ?? SEGS[0];
const shotAt = (f: number): Shot => {
  const s = segAt(f) ?? lastSegBefore(f);
  const fc = Math.min(Math.max(f, s.a), s.b);
  let m = moveShot(fc, s.a, s.b, s.s0, s.s1);
  if (s.track) {
    // a tracking shot: s0/s1 are offsets from the walking person
    const p = s.track(fc);
    m = { ...m, pos: [m.pos[0] + p[0], m.pos[1] + p[1], m.pos[2] + p[2]], at: [m.at[0] + p[0], m.at[1] + p[1], m.at[2] + p[2]] };
  }
  const k = m.pos[1] < 0 ? 0.03 : 0.012; // a slow sway under the water
  return { ...m, pos: [m.pos[0] + sn(f, 29) * k, m.pos[1] + sn(f, 37) * k, m.pos[2] + sn(f, 43) * k * 0.8] };
};
const underwater = (f: number) => shotAt(f).pos[1] < 0.02;
/** Frames where the camera breaks the surface (s2 rise, s13 rise). */
const SURFACE = [A("s2-basti"), M.rise].map((a) => {
  for (let f = a; f < a + 200; f++) if (!underwater(f)) return f;
  return a;
});
/** Shot changes that get a soft dissolve-like dip (~0.5 s); pans inside one move get none. */
const CUTS = [...SEGS.filter((s) => !s.pan).map((s) => s.a), END_SEG.a, ...Object.values(CUS).flatMap((r) => [r[0], r[1]]), M.knock[0], M.knock[1]].filter((a, i, all) => a > 0 && all.indexOf(a) === i);

const focusAt = (f: number): [V3, number] => {
  const s = shotAt(f);
  if (s.pos[1] > 6) return [[0, 0, 12], 60];
  if (s.pos[1] < 0) return [SCHOOL_C, 8];
  const d: V3 = [s.at[0] - s.pos[0], s.at[1] - s.pos[1], s.at[2] - s.pos[2]];
  const n = Math.hypot(...d);
  const kk = Math.min(6, n) / n;
  return [[s.pos[0] + d[0] * kk, s.pos[1] + d[1] * kk, s.pos[2] + d[2] * kk], 5];
};

// ------------------------------------------------------------------ hand props
/** A net bag full of silver fish (flapping), hanging from the hand. */
const NetBag: React.FC<{ f: number; full?: number }> = ({ f, full = 1 }) => (
  <g>
    <path d="M -6 0 Q -44 40 -36 92 Q -10 118 22 108 Q 48 80 14 0 Z" fill="#cfd8dc" opacity={0.25 + full * 0.5} stroke="#5a4632" strokeWidth={3} />
    {Array.from({ length: 9 }, (_, i) => (
      <ellipse key={i} cx={-22 + (i % 3) * 18 + Math.sin(f / 3 + i) * 2} cy={44 + Math.floor(i / 3) * 18} rx={13} ry={4.5} transform={`rotate(${Math.sin(f / 2.5 + i * 2) * 25} ${-22 + (i % 3) * 18} ${44 + Math.floor(i / 3) * 18})`} fill="#e4ecf0" stroke="#4a5a62" strokeWidth={1.4} opacity={full} />
    ))}
    {Array.from({ length: 7 }, (_, i) => (
      <path key={`n${i}`} d={`M ${-34 + i * 9} ${10 + i * 2} Q ${-20 + i * 6} 70 ${-28 + i * 9} 104`} stroke="#5a4632" strokeWidth={1.2} fill="none" opacity={0.8} />
    ))}
  </g>
);
/** A folded empty net over the forearm. */
const NetFolded: React.FC = () => <path d="M -20 -4 Q -32 30 -10 46 Q 14 50 22 30 Q 26 8 14 -4 Z" fill="#7a6246" stroke="#3a2a1e" strokeWidth={2.5} />;
/** A clay lamp with a small flame. */
const Lamp: React.FC<{ f: number }> = ({ f }) => (
  <g>
    <circle cx={0} cy={-26} r={40} fill="#ffb050" opacity={0.18 + 0.04 * Math.sin(f / 3)} />
    <path d="M -16 0 Q 0 12 18 0 L 14 -6 Q 0 0 -14 -6 Z" fill="#a8643a" stroke="#3a2416" strokeWidth={2} />
    <path d={`M 12 -8 Q ${16 + Math.sin(f / 2) * 2} -24 14 -30 Q 8 -20 12 -8 Z`} fill="#ffd060" />
  </g>
);
/** A bundle carried on the back (warners leaving). */
const Bundle: React.FC = () => <ellipse cx={0} cy={18} rx={26} ry={20} fill="#c8b088" stroke="#4a3a2a" strokeWidth={2.5} />;
const level = (p: Partial<MusafirPose>, look: Partial<Look>) => `rotate(${-foreAngle({ ...BASE_POSE, ...p } as MusafirPose, "F", look)})`;

// ------------------------------------------------------------------ actors
type Actor = Puppet3DActor & { to?: string; sit?: boolean };
const pose = (f: number, p: Partial<MusafirPose>, seed = 0): Partial<MusafirPose> => {
  const sw = p.walk ? 0 : Math.sin(f / 22 + seed * 1.7) * 3;
  const arm = (a?: [number, number]): [number, number] | undefined => (a ? [a[0] + sw, a[1] + sw * 0.6] : a);
  return { ...BASE_POSE, time: f / 30, eyeOpen: blink(f, seed), ...p, armF: arm(p.armF as [number, number] | undefined) ?? ([6 + sw, 10] as [number, number]), armB: arm(p.armB as [number, number] | undefined) ?? ([5 - sw, 10] as [number, number]) };
};
/** Arms that read well from the front (never the forearm-at-the-lens stump). */
const REST = (f: number, seed: number): [number, number] => [6 + Math.sin(f / 19 + seed) * 4, 10];
const FWD: [number, number] = [10, 34];
const CHEST: [number, number] = [16, 120];
const faceTo = (from: V3, to: V3): V3 => {
  const d: V3 = [to[0] - from[0], 0, to[2] - from[2]];
  const n = Math.hypot(d[0], d[2]) || 1;
  return [d[0] / n, 0, d[2] / n];
};
const walkTo = (f: number, a: V3, b: V3, f0: number, f1: number) => {
  const k = ck(f, f0, f1);
  return { at: mixV(a, b, k), face: faceTo(a, b), walking: k > 0 && k < 1 };
};
const DIG = (f: number, seed: number): Partial<MusafirPose> => ({ kneel: 1, lean: 34 + sn(f, 4, seed) * 6, headTilt: 22, armF: [50 + Math.sin(f / 4 + seed) * 45, 30], armB: [40 + Math.sin(f / 4 + seed + 1.6) * 40, 30], grip: true, brow: -0.2 });
const H = { elder: 1.82, younger: 1.74, man: 1.74, woman: 1.62 };

const actorsAt = (f: number, ctx: SceneCtx): Actor[] => {
  const out: Actor[] = [];
  const nT = ctx.talk("narrator");
  const id = sidAt(f);
  if (underwater(f) || isCU(f) || isInsert(f)) return out;
  // s2: going up to worship on the Sabbath (back views), boats tied, nets folded
  if (id === "s2-basti" && f < M.ibadat) {
    // morning on the beach: boats tied, nets folded, people going about
    out.push({ key: "b0", at: [-12.0, 0, 6.0], face: [0, 0, -1], h: H.man, look: EXTRA[0], sit: true, light: "l", pose: pose(f, { kneel: 1, lean: 20, armF: [60 + sn(f, 7) * 20, 30], armB: [50, 30] }, 50) });
    out.push({ key: "b1", at: [-8.0, 0, 4.4], face: [1, 0, 0.2], h: H.man, look: EXTRA[3], light: "l", pose: pose(f, { lean: 26, armF: [90, 10], armB: [80, 12], grip: true }, 51) });
    const w2 = walkTo(f, [-3.6, 0, 4.0], [-1.2, 0, 9.0], A("s2-basti"), M.ibadat);
    out.push({ key: "b2", at: w2.at, face: w2.face, h: H.woman, look: EXTRA[2], light: "l", pose: pose(f, { walk: 0.7, step: f / 5.4, armF: [150, 120] }, 52) });
    const w3 = walkTo(f, [6.0, 0, 6.2], [3.0, 0, 4.0], A("s2-basti"), M.ibadat);
    out.push({ key: "b3", at: w3.at, face: w3.face, h: H.man, look: EXTRA[1], light: "l", pose: pose(f, { walk: 0.7, step: f / 5.1, armF: FWD }, 53) });
    out.push({ key: "b4", at: [9.2, 0, 6.8], face: [-0.4, 0, -1], h: H.man, look: EXTRA[5], light: "l", pose: pose(f, { armF: REST(f, 9) }, 54) });
    return out;
  }
  if (id === "s2-basti" && f >= M.ibadat) {
    const ppl = [ELDER, YOUNGER, TRICKSTERS[0], WARNERS[0], SILENT[1], EXTRA[2], TRICKSTERS[2]];
    ppl.forEach((lk, i) => {
      const a0: V3 = [-2.1 + (i % 2) * 1.0 + (Math.floor(i / 2) % 2) * 0.25, 0, 5.5 - Math.floor(i / 2) * 1.5];
      const b0: V3 = [a0[0], 0, a0[2] + 6.5];
      const w = walkTo(f, a0, b0, M.ibadat - 20, B("s2-basti") + 60);
      out.push({ key: `w${i}`, at: w.at, face: w.face, h: lk === WARNERS[0] || lk === EXTRA[2] || lk === SILENT[1] ? H.woman + (lk === WARNERS[0] ? 0.1 : 0) : H.man, look: lk, hero: i === 1, light: "l", pose: pose(f, { walk: w.walking ? 0.75 : 0, step: f / 5.2 + i, look: 0 }, 60 + i) });
    });
    return out;
  }
  // s3: on the shore, watching the fish (back views), then the reaction from the sea (faces, pointing)
  if (id === "s3-machhliyan" && f < M.days) {
    const ppl = [YOUNGER, TRICKSTERS[1], EXTRA[0], ELDER, EXTRA[5], WARNERS[1], TRICKSTERS[3]];
    ppl.forEach((lk, i) => {
      const p = SHORE[i];
      const pointing = f >= M.react && (i === 1 || i === 3);
      out.push({ key: `sh${i}`, at: p, face: faceTo(p, [p[0] + (i - 3) * 0.3, 0, -6]), h: lk === EXTRA[5] ? H.woman : lk === ELDER ? H.elder : H.man, look: lk, hero: lk === ELDER, light: "r", pose: pose(f, { armF: pointing ? CHEST : REST(f, i), brow: 0.4, mouth: f >= M.react && i % 2 ? "open" : "neutral", look: 0 }, 70 + i) });
    });
    return out;
  }
  if (id === "s3-machhliyan") {
    // the empty days: the elder sitting on the sand by his boat, staring at an empty sea
    out.push({ key: "elder", at: [-3.0, 0, 4.4], face: [0, 0, -1], h: H.elder, look: ELDER, hero: true, sit: true, light: "r", pose: pose(f, { kneel: 1, lean: 10, headTilt: 8, armF: [30, 60], armB: [20, 50], brow: -0.4, mouth: "sad" }, 81) });
    return out;
  }
  if (id === "s4-bhai" && f < M.stare) {
    const p = elderWalk4(f);
    const walking = f > A("s4-bhai") + 50 && f < M.stare - 6;
    const ep = pose(f, { walk: walking ? 0.7 : 0, step: f / 5.6, armF: FWD, brow: -0.4, mouth: "sad", lean: 6 }, 82);
    out.push({ key: "elder", at: p, face: walking ? faceTo([-7.6, 0, 3.6], [-5.6, 0, 9.0]) : [0.4, 0, -1], h: H.elder, look: ELDER, hero: true, light: "l", to: walking ? undefined : "younger", pose: ep, holdF: <g transform={level(ep, ELDER)}><NetFolded /></g> });
    out.push({ key: "younger", at: [-8.8, 0, 5.4], face: faceTo([-8.8, 0, 5.4], p), h: H.younger, look: YOUNGER, light: "l", to: "elder", pose: pose(f, { brow: 0.1, armF: [16, 20], look: 0.2 }, 83) });
    return out;
  }
  if (id === "s4-bhai") {
    out.push({ key: "elder", at: [-1.0, 0, 0.9], face: [-0.1, 0, -1], h: H.elder, look: ELDER, hero: true, light: "r", pose: pose(f, { armF: [10, 30], armB: [8, 20], brow: -0.3, lean: 4 }, 84) });
    return out;
  }
  if (id === "s5-chalaki") {
    if (f < M.jumma) {
      // Friday sunset: he walks down to the waterline with his folded net, looking around
      const w = { at: elderSunset(f), face: faceTo([3.4, 0, 6.8], [PITS[1][0], 0, PITS[1][1] + 0.95]), walking: f > A("s5-chalaki") + 4 && f < M.jumma + 2 };
      const ep = pose(f, { walk: w.walking ? 0.7 : 0, step: f / 5.6, armF: FWD, brow: -0.1, look: sn(f, 18) * 0.4, mouth: "smile" }, 85);
      out.push({ key: "elder", at: w.at, face: w.face, h: H.elder, look: ELDER, hero: true, light: "l", pose: ep, holdF: <g transform={level(ep, ELDER)}><NetFolded /></g> });
      return out;
    }
    if (f < M.netLay) {
      // kneeling at the second pit, digging with his hands
      out.push({ key: "elder", at: [PITS[1][0], 0, PITS[1][1] + 0.95], face: [0.6, 0, -0.8], h: H.elder, look: ELDER, hero: true, sit: true, light: "l", pose: pose(f, DIG(f, 1), 85) });
      return out;
    }
    if (f < M.sabbath) {
      // laying the net over the last pit
      const ep = pose(f, { armF: [80 + sn(f, 8) * 10, 10], armB: [70 + sn(f, 8, 1) * 10, 12], lean: 22, grip: true }, 86);
      out.push({ key: "elder", at: [PITS[3][0] - 0.2, 0, PITS[3][1] + 1.0], face: [0, 0, -1], h: H.elder, look: ELDER, hero: true, light: "l", pose: ep });
      return out;
    }
    if (f < M.itwaar) {
      // Sabbath: the younger brother looks down at the nets, frowning
      out.push({ key: "younger", at: [9.6, 0, 0.6], face: [0, 0, 1], h: H.younger, look: YOUNGER, hero: true, light: "r", pose: pose(f, { brow: -0.7, mouth: "sad", headTilt: 14, armF: CHEST, armB: REST(f, 3) }, 87) });
      return out;
    }
    if (f < M.carry) {
      // Sunday: lifting the full net high
      const up = io(ck(f, M.itwaar + 6, M.itwaar + 40));
      const ep = pose(f, { armF: [40 + up * 110, 20 - up * 10], armB: [36 + up * 100, 24], lean: 8 - up * 12, brow: 0.6, mouth: up > 0.6 ? "smile" : "open", grip: true }, 88);
      out.push({ key: "elder", at: [PITS[1][0], 0, PITS[1][1] + 0.85], face: [0.8, 0, -0.6], h: H.elder, look: ELDER, hero: true, light: "l", pose: ep, holdF: <g transform={level(ep, ELDER)}><NetBag f={f} /></g> });
      return out;
    }
    // carrying it off over his shoulder; the younger brother watches
    const p = elderCarry(f);
    const ep = pose(f, { walk: 0.7, step: f / 5.4, armF: [150, 130], brow: 0.5, mouth: "smile", lean: 6 }, 89);
    out.push({ key: "elder", at: p, face: faceTo([8.0, 0, 3.4], [3.8, 0, 6.4]), h: H.elder, look: ELDER, hero: true, light: "l", pose: ep, holdF: <g transform={level(ep, ELDER)}><NetBag f={f} /></g> });
    out.push({ key: "younger", at: YOUNGER_SUN, face: faceTo(YOUNGER_SUN, p), h: H.younger, look: YOUNGER, light: "l", to: "elder", pose: pose(f, { brow: -0.8, mouth: "sad", armF: FWD, armB: REST(f, 4) }, 90) });
    return out;
  }
  if (id === "s6-bazaar" && f < M.bazaar) {
    // the whole town digging and lifting along the beach
    const diggers = [TRICKSTERS[0], TRICKSTERS[1], EXTRA[0], TRICKSTERS[3], EXTRA[3], EXTRA[4]];
    EXTRA_PITS.forEach((pt, i) => {
      const lk = diggers[i];
      const lifting = i % 3 === 1;
      const ep = lifting ? pose(f, { armF: [130 + sn(f, 7, i) * 10, 20], armB: [120, 24], grip: true, brow: 0.5, mouth: "smile" }, 100 + i) : pose(f, DIG(f, i), 100 + i);
      out.push({ key: `d${i}`, at: [pt[0], 0, pt[1] + 0.95], face: [0, 0, -1], h: H.man, look: lk, sit: !lifting, light: "r", pose: ep, holdF: lifting ? <g transform={level(ep, lk)}><NetBag f={f + i * 7} /></g> : undefined });
    });
    // basket carriers walking up to the town
    [EXTRA[1], TRICKSTERS[2]].forEach((lk, i) => {
      const w = walkTo(f, [-9 + i * 9, 0, 3.2], [-6 + i * 7, 0, 9.5], A("s6-bazaar") - 20, M.bazaar + 30);
      out.push({ key: `c${i}`, at: w.at, face: w.face, h: H.man, look: lk, light: "r", pose: pose(f, { walk: 0.7, step: f / 5 + i, armF: [150, 120] }, 110 + i) });
    });
    return out;
  }
  // the square (s6 market, s7, s8, s9 start)
  if ((id === "s6-bazaar" && f >= M.bazaar) || id === "s7-teen" || id === "s8-sawaal" || (id === "s9-darwaza" && f < M.alag)) {
    const turned = id === "s9-darwaza";
    const laugh = id === "s8-sawaal" && f >= M.jawabCU[1];
    TRICKSTERS.forEach((lk, i) => {
      const p = SQ_G1[i];
      out.push({ key: `t${i}`, at: p, face: turned ? [0.2, 0, -1] : faceTo(p, [p[0] * 0.5, 0, 26]), h: H.man, look: lk, light: "r", pose: pose(f, { armF: laugh ? [14, 104 + sn(f, 4, i) * 8] : i % 2 ? FWD : REST(f, i), brow: laugh ? 0.6 : 0.3, mouth: laugh ? "open" : i % 2 ? "smile" : "neutral", lean: laugh ? -6 : 0, headTilt: laugh ? -8 : 0 }, 120 + i) });
    });
    out.push({ key: "elder", at: SQ_ELDER, face: turned ? [0, 0, -1] : faceTo(SQ_ELDER, SQ_YOUNGER), h: H.elder, look: ELDER, light: "r", pose: pose(f, { armF: FWD, armB: REST(f, 5), brow: laugh ? 0.4 : -0.1, mouth: laugh ? "smile" : "neutral" }, 125) });
    if (id !== "s6-bazaar") {
      const yTalk = id === "s8-sawaal" && f >= M.jawabCU[0];
      const yAt = id === "s8-sawaal" ? SQ_YOUNGER8 : SQ_YOUNGER;
      out.push({ key: "younger", at: yAt, face: id === "s8-sawaal" && f < M.jawabCU[0] ? faceTo(yAt, SQ_G3[0]) : faceTo(yAt, SQ_G1[1]), h: H.younger, look: YOUNGER, hero: f >= M.chhota - 10 && id === "s7-teen", light: "l", to: id === "s8-sawaal" && f < M.jawabCU[0] ? "s0" : "t1", pose: pose(f, { armF: yTalk || (id === "s7-teen" && f >= M.g2) ? CHEST : REST(f, 6), brow: 0.1, mouth: yTalk && nT > 0.05 ? "open" : "neutral", talk: yTalk ? nT : 0 }, 126) });
      WARNERS.forEach((lk, i) => {
        const p = SQ_G2[i];
        out.push({ key: `w${i}`, at: p, face: faceTo(p, id === "s8-sawaal" && f < M.jawabCU[0] ? SQ_G3[0] : SQ_G1[0]), h: i === 2 ? H.woman : H.man, look: lk, light: "l", pose: pose(f, { armF: i === 0 ? FWD : REST(f, 7 + i), brow: 0.0, mouth: "neutral" }, 127 + i) });
      });
      SILENT.forEach((lk, i) => {
        const p = SQ_G3[i];
        const asks = id === "s8-sawaal" && i === 0 && f < M.jawabCU[0];
        out.push({ key: `s${i}`, at: p, face: asks ? faceTo(p, SQ_YOUNGER8) : faceTo(p, [12, 0, 22]), h: i === 1 ? H.woman : H.man, look: lk, sit: true, light: "r", to: asks ? "younger" : undefined, pose: pose(f, { kneel: 1, lean: 12, headTilt: asks ? 0 : 18, armF: asks ? [12 + sn(f, 6) * 4, 36] : [10, 40], brow: asks ? -0.2 : -0.4, mouth: asks && nT > 0.05 ? "open" : "neutral", talk: asks ? nT : 0 }, 130 + i) });
      });
    } else {
      // market crowd buying
      [EXTRA[2], EXTRA[5], EXTRA[1], SILENT[1]].forEach((lk, i) => {
        const p: V3 = ([[-3.6, 0, 22.9], [-1.4, 0, 23.4], [0.2, 0, 23.0], [3.4, 0, 23.3]] as V3[])[i];
        out.push({ key: `b${i}`, at: p, face: [0, 0, -1], h: i === 2 ? H.man : H.woman, look: lk, light: "r", pose: pose(f, { armF: i % 2 ? FWD : REST(f, i) }, 140 + i) });
      });
    }
    return out;
  }
  if (id === "s9-darwaza" && f < M.raat) {
    // dusk: the warners carry their bundles out through the gate
    [YOUNGER, ...WARNERS].forEach((lk, i) => {
      const w = walkTo(f, [-1.6 + i * 1.0, 0, 26.6 + (i % 2) * 0.6], [-0.8 + i * 0.5, 0, 35.5 + i * 0.4], M.alag - 10 - i * 4, M.raat + 50);
      out.push({ key: i === 0 ? "younger" : `w${i}`, at: w.at, face: w.face, h: i === 3 ? H.woman : i === 0 ? H.younger : H.man, look: lk, hero: i === 0, light: "l", pose: pose(f, { walk: 0.7, step: f / 5.4 + i, armF: [140, 120] }, 150 + i), holdF: <Bundle /> });
    });
    return out;
  }
  if (id === "s9-darwaza") {
    // night: the younger brother with a lamp, a bundle on his back, to the elder's door
    const p = youngerNight(f);
    const walking = f < M.knock[0] - 8;
    const yp = pose(f, { walk: walking ? 0.65 : 0, step: f / 5.8, armF: walking ? FWD : [100, 30], armB: [12, 22], brow: -0.5, mouth: "sad" }, 160);
    out.push({ key: "younger", at: p, face: walking ? faceTo([-0.6, 0, 9.4], [-4.3, 0, 10.4]) : faceTo(p, ELDER_DOOR), h: H.younger, look: YOUNGER, hero: true, light: "l", pose: yp, holdF: <g transform={level(yp, YOUNGER)}><Lamp f={f} /></g>, holdB: <Bundle /> });
    return out;
  }
  if (id === "s10-subah") {
    if (f < M.sunna) {
      [YOUNGER, ...WARNERS, EXTRA[3]].forEach((lk, i) => {
        const p: V3 = [-1.6 + i * 0.8, 0, 38.0 + (i % 2) * 0.9];
        out.push({ key: i === 0 ? "younger" : `w${i}`, at: p, face: [0, 0, -1], h: i === 3 ? H.woman : i === 0 ? H.younger : H.man, look: lk, hero: i === 0, light: "r", pose: pose(f, { brow: -0.4, armF: [16, 30], headTilt: -4 }, 170 + i) });
      });
      return out;
    }
    if (f < M.climb) {
      out.push({ key: "younger", at: [-0.6, 0, 34.55], face: [0, 0, -1], h: H.younger, look: YOUNGER, hero: true, light: "r", pose: pose(f, { lean: 14, headTilt: -10, armF: [100, 40], armB: [90, 30], brow: -0.6, eyeOpen: 0.6 }, 171) });
      return out;
    }
    if (f < M.andar) {
      const y = youngerLadderY(f);
      const c = Math.sin(f / 5);
      out.push({ key: "younger", at: [LADDER_X, y, 34.75], face: [0, 0, -1], h: H.younger, look: YOUNGER, hero: true, light: "r", pose: pose(f, { armF: [150 + c * 15, 20], armB: [150 - c * 15, 20], kneel: 0.15 + Math.max(0, c) * 0.2, brow: -0.4 }, 173) });
      return out;
    }
    // on the wall, looking down into the town
    out.push({ key: "younger", at: [LADDER_X, WALL_H, 34.15], face: [0, 0, -1], h: H.younger, look: YOUNGER, hero: true, light: "r", pose: pose(f, { lean: 10, headTilt: 12, armF: f >= M.reveal ? [110, 120] : [30, 40], brow: f >= M.reveal ? 0.8 : -0.3, mouth: f >= M.reveal ? "open" : "neutral" }, 174) });
    return out;
  }
  if (id === "s11-tilawat" && f < M.til2) {
    out.push({ key: "younger", at: [LADDER_X, WALL_H, 34.15], face: [0, 0, -1], h: H.younger, look: YOUNGER, light: "r", pose: pose(f, { lean: 6, headTilt: 10, armF: [20, 60], brow: -0.8, mouth: "sad" }, 175) });
    return out;
  }
  if (id === "s12-aansu") {
    const p = youngerDoor(f);
    const walking = f < M.apeLook + 10;
    out.push({ key: "younger", at: p, face: walking ? faceTo([-2.6, 0, 7.4], [-4.0, 0, 9.6]) : faceTo(p, DOOR_APE), h: H.younger, look: YOUNGER, hero: true, light: "l", pose: pose(f, { walk: walking ? 0.55 : 0, step: f / 6.2, brow: -0.8, mouth: "sad", armF: [24, 50] }, 176) });
    return out;
  }
  if (id === "s14-end" || f >= M.end) {
    // the camp at sunrise: the younger brother in front looking back at the town, the others alive around him
    const yp = pose(f, { brow: -0.2, armF: [16, 30], armB: [12, 24], headTilt: -3, mouth: "neutral" }, 180);
    out.push({ key: "younger", at: [0.1, 0, 49.6], face: [0, 0, 1], h: H.younger, look: YOUNGER, hero: true, light: "r", pose: yp });
    out.push({ key: "c0", at: [-0.9, 0, 49.1], face: faceTo([-0.9, 0, 49.1], [0.1, 0, 49.6]), h: H.man, look: WARNERS[0], light: "r", pose: pose(f, { armF: CHEST, brow: 0.1, headTilt: 4 }, 181) });
    out.push({ key: "c1", at: [1.3, 0, 48.7], face: [-0.3, 0, 1], h: H.woman, look: WARNERS[2], sit: true, light: "r", pose: pose(f, { kneel: 1, lean: 8, armF: [40, 80], armB: [30, 70], brow: 0.1, headTilt: 6 }, 182) });
    out.push({ key: "c2", at: [0.9, 0, 44.6], face: [-0.2, 0, 1], h: H.man, look: WARNERS[1], sit: true, light: "r", pose: pose(f, { kneel: 1, lean: 24, armF: [12, 40], brow: 0.0 }, 183) });
    out.push({ key: "c3", at: [-1.5, 0, 47.2], face: [0.1, 0, -1], h: H.man, look: EXTRA[4], light: "r", pose: pose(f, { armF: [20, 40], headTilt: -6 }, 184) });
    return out;
  }
  return out;
};

// ------------------------------------------------------------------ apes (after the change)
const APE_SPOTS: { at: V3; face: V3; walk?: [V3, V3]; groom?: boolean }[] = [
  { at: [-2.5, 0, 21.6], face: [0.3, 0, 1] },
  { at: [1.0, 0, 23.5], face: [1, 0, 0], walk: [[-1.5, 0, 23.8], [3.0, 0, 23.0]] },
  { at: [3.6, 0.82, 20.6], face: [0, 0, 1], groom: true },
  { at: [-6.4, 0, 23.8], face: [0.6, 0, -0.4] },
  { at: [7.0, 0, 24.6], face: [-1, 0, 0], groom: true },
  { at: [0.2, 0, 26.0], face: [0, 0, -1], walk: [[0.6, 0, 27.5], [-0.8, 0, 24.5]] },
  { at: [-12.0, 4.16, 21.4], face: [1, 0, 0] },
  { at: [12.2, 3.76, 21.4], face: [-1, 0, 0] },
  { at: [12.6, 3.76, 23.2], face: [-0.6, 0, -0.6], groom: true },
  { at: [-6.2, 3.56, 27.6], face: [0, 0, -1] },
  { at: [7.2, 3.36, 27.4], face: [0.2, 0, -1], groom: true },
  { at: [1.4, 3.96, 13.0], face: [0, 0, -1] },
  { at: [7.9, 3.46, 13.6], face: [-0.4, 0, -1] },
  { at: [-11.2, 3.36, 12.8], face: [0.3, 0, -1] },
  { at: [-1.6, 0, 16.0], face: [0, 0, 1], walk: [[-1.6, 0, 13.0], [-1.4, 0, 18.0]] },
  { at: [5.2, 0, 17.2], face: [-1, 0, 0] },
];
const BEACH_APES: { at: V3; face: V3; groom?: boolean }[] = [
  { at: [BOATS[0].x, 0.78, BOATS[0].z], face: [0.4, 0, -1] },
  { at: [BOATS[1].x + 0.6, 0.78, BOATS[1].z], face: [-0.3, 0, -1], groom: true },
  { at: [-5.2, 0, 2.6], face: [0, 0, -1] },
  { at: [4.0, 0, 3.6], face: [1, 0, -0.2] },
  { at: [PITS[1][0] + 0.9, 0, PITS[1][1] + 0.9], face: [-0.6, 0, -0.8], groom: true },
  { at: [PITS[3][0], 0, PITS[3][1] + 1.0], face: [0, 0, -1] },
  { at: [1.8, 0, 7.0], face: [-1, 0, 0] },
];
const apesAt = (f: number): Ape3D[] => {
  const out: Ape3D[] = [];
  const id = sidAt(f);
  if (isCU(f) || isInsert(f) || underwater(f)) return out;
  const town = (isTown(f) && f >= M.pan) || (id === "s13-replay" && f >= M.rise);
  if (!town) return out;
  const t = f / 30;
  APE_SPOTS.forEach((s, i) => {
    let at = s.at;
    let face = s.face;
    let walk = 0;
    if (s.walk) {
      const k = 0.5 - 0.5 * Math.cos(t * 0.5 + i);
      at = mixV(s.walk[0], s.walk[1], k);
      const dir = Math.sin(t * 0.5 + i);
      face = faceTo(s.walk[0], s.walk[1]).map((v) => v * (dir >= 0 ? 1 : -1)) as V3;
      walk = Math.abs(dir) > 0.15 ? 1 : 0;
    }
    out.push({ key: `a${i}`, at, face, fur: FURS[i % FURS.length], pose: { walk, step: t * 9 + i, head: Math.sin(t * 0.7 + i * 1.3) * 0.8, groom: s.groom ? 0.5 + 0.5 * Math.sin(t * 1.5 + i) : 0, seed: i } });
  });
  BEACH_APES.forEach((s, i) => out.push({ key: `ba${i}`, at: s.at, face: s.face, fur: FURS[(i + 2) % FURS.length], pose: { head: Math.sin(t * 0.6 + i) * 0.7, groom: s.groom ? 0.5 + 0.5 * Math.sin(t * 1.3 + i) : 0, seed: 20 + i } }));
  // the one at the elder brother's door
  const looking = f >= M.apeLook && id === "s12-aansu";
  out.push({ key: "doorApe", at: DOOR_APE, face: [0, 0, -1], fur: FURS[0], h: 1.05, pose: { head: looking ? 0.4 : Math.sin(t * 0.5) * 0.3, lookUp: looking ? 0.7 : 0, sad: looking ? 0.9 : 0.3, tear: looking ? ck(f, M.apeLook + 20, M.apeCU[0]) * 0.6 : 0, seed: 99 } });
  return out;
};

// ------------------------------------------------------------------ fish
const fishAt = (f: number): FishPt[] => {
  const t = f / 30;
  const id = sidAt(f);
  if (underwater(f)) return schoolPts(t, SCHOOL_C, 150, 2.8, id === "s13-replay" ? 3 : 0);
  // the Sabbath surface fish (s3, s4 stare, s5 sabbath, s13 replay)
  const sabbath = (id === "s3-machhliyan" && f < M.days) || (id === "s4-bhai" && f >= M.stare) || (id === "s5-chalaki" && f >= M.sabbath && f < M.itwaar) || id === "s13-replay";
  const out: FishPt[] = [];
  if (sabbath) out.push(...surfacePts(t, -6, 14, -7, -0.3, 170, 0, 0.07));
  // fish caught in the pits (Sabbath / Sunday morning, and the abandoned nets of s13)
  if ((id === "s5-chalaki" && f >= M.sabbath && f < M.carry) || id === "s13-replay" || (id === "s11-tilawat" && f >= M.til2)) PITS.forEach((p, i) => out.push(...poolPts(t, p, 14, i * 5)));
  return out;
};

// ------------------------------------------------------------------ sky + light per moment
type Mood = { sky: SkyCols; sun: V3; sunPower: number; light: string; li: number; hemi: [string, string, number]; fog: [string, number, number]; water: [string, string]; sat: number; bloom: number };
const MOODS: Record<string, Mood> = {
  morn: { sky: { top: "#2f78c8", mid: "#9fd6ee", low: "#fff1dc" }, sun: [0.35, 0.5, -0.78], sunPower: 1, light: "#fff2dc", li: 2.4, hemi: ["#cfe8ff", "#b89a6a", 0.95], fog: ["#e8f2f2", 50, 260], water: ["#1d7f8c", "#bfe6ee"], sat: 0.24, bloom: 0.5 },
  sunset: { sky: { top: "#33366e", mid: "#e07a5a", low: "#ffc890" }, sun: [0.15, 0.08, -1], sunPower: 1.4, light: "#ffb878", li: 2.0, hemi: ["#ffb8a0", "#5a4030", 0.75], fog: ["#e8a888", 40, 220], water: ["#2a4a6a", "#f0a080"], sat: 0.18, bloom: 0.75 },
  gold: { sky: { top: "#3a72c0", mid: "#f0c890", low: "#fff0d0" }, sun: [-0.5, 0.25, -0.8], sunPower: 1.2, light: "#ffe0b0", li: 2.4, hemi: ["#ffe8c8", "#9a7a50", 0.9], fog: ["#f4e4c8", 50, 240], water: ["#1f7a88", "#f4dcb0"], sat: 0.22, bloom: 0.6 },
  noon: { sky: { top: "#2a6ad0", mid: "#8ccaf0", low: "#fff8e8" }, sun: [0.2, 0.9, -0.3], sunPower: 0.9, light: "#fff8ec", li: 2.6, hemi: ["#d8ecff", "#b09060", 1.0], fog: ["#eef4f4", 50, 260], water: ["#1b86a0", "#c8eef4"], sat: 0.26, bloom: 0.45 },
  grey: { sky: { top: "#5a7088", mid: "#a8b8c4", low: "#e8e4dc" }, sun: [0, 0.8, 0.2], sunPower: 0.15, light: "#e8ecf0", li: 1.5, hemi: ["#c8d4dc", "#7a7060", 1.0], fog: ["#d8dcdc", 40, 200], water: ["#3a6a74", "#c0ccd0"], sat: 0.08, bloom: 0.35 },
  dusk: { sky: { top: "#2a3466", mid: "#b0708a", low: "#f0b088" }, sun: [-0.3, 0.04, -1], sunPower: 0.7, light: "#ffb890", li: 1.3, hemi: ["#b090b0", "#4a3a3a", 0.7], fog: ["#a88090", 30, 200], water: ["#24405a", "#d090a0"], sat: 0.12, bloom: 0.7 },
  night: { sky: { top: "#050816", mid: "#0e1a40", low: "#26365a" }, sun: [-0.4, 0.6, -0.7], sunPower: 0.05, light: "#9ab4e8", li: 0.55, hemi: ["#3a4a7a", "#1a1a24", 0.45], fog: ["#141e38", 20, 140], water: ["#0a1830", "#2a3a5a"], sat: 0.05, bloom: 0.9 },
  fog: { sky: { top: "#8a9aa6", mid: "#c4ccd0", low: "#e6e6e0" }, sun: [0.4, 0.3, -0.8], sunPower: 0.25, light: "#e0e4e4", li: 1.3, hemi: ["#d0d8dc", "#7a7468", 1.0], fog: ["#d6dad8", 6, 70], water: ["#4a6e74", "#c8d0d0"], sat: -0.05, bloom: 0.4 },
  fogLight: { sky: { top: "#8a9aa6", mid: "#c4ccd0", low: "#e6e6e0" }, sun: [0.4, 0.3, -0.8], sunPower: 0.3, light: "#e4e8e8", li: 1.5, hemi: ["#d0d8dc", "#7a7468", 1.0], fog: ["#d6dad8", 14, 120], water: ["#4a6e74", "#c8d0d0"], sat: 0.0, bloom: 0.4 },
  sunrise: { sky: { top: "#4a6ab0", mid: "#f0a070", low: "#ffe0b0" }, sun: [0.4, 0.12, 1], sunPower: 1.3, light: "#ffd0a0", li: 2.3, hemi: ["#ffd8b8", "#8a6a48", 0.9], fog: ["#f4d8b8", 40, 220], water: ["#2a6a80", "#f4c8a0"], sat: 0.2, bloom: 0.65 },
};
const moodAt = (f: number): Mood => {
  const id = sidAt(f);
  if (id === "s3-machhliyan" && f >= M.days) return ck(f, M.days, B("s3-machhliyan")) < 0.5 ? MOODS.noon : MOODS.dusk;
  if (id === "s5-chalaki") return f < M.sabbath ? MOODS.sunset : f < M.itwaar ? MOODS.morn : MOODS.gold;
  if (id === "s6-bazaar") return MOODS.noon;
  if (id === "s7-teen" || id === "s8-sawaal") return MOODS.grey;
  if (id === "s9-darwaza") return f < M.raat ? MOODS.dusk : MOODS.night;
  if (id === "s10-subah" || (id === "s11-tilawat" && f < M.til2)) return MOODS.fog;
  if (id === "s11-tilawat" || id === "s12-aansu") return MOODS.fogLight;
  if (id === "s14-end" || f >= M.end) return MOODS.sunrise;
  return MOODS.morn;
};
const setAt = (f: number): SahilState => {
  const id = sidAt(f);
  const dug = id === "s5-chalaki" ? (f < M.netLay ? 0.25 + 0.25 * ck(f, M.jumma, M.netLay) : 1) : f >= A("s6-bazaar") ? 1 : 0;
  const nets = id === "s5-chalaki" ? (f < M.netLay ? 0 : f < M.sabbath ? ck(f, M.netLay, M.sabbath - 10) : f < M.carry ? (f < M.itwaar + 30 ? 1 : 0.75) : 0.75) : f >= A("s6-bazaar") ? 1 : 0;
  return {
    pits: dug,
    nets,
    gateOpen: f < M.raat ? 1 : 0,
    marketFish: f >= A("s6-bazaar") ? (isTown(f) || f >= A("s13-replay") ? 0.5 : 1) : 0.15,
    lamps: isNight(f) ? 1 : 0,
    elderLamp: isNight(f) ? (f < M.lampOut ? 1 : 0) : 0,
    fire: f >= M.end ? 0.7 : 0,
  };
};

// ------------------------------------------------------------------ world (3D)
const Ladder: React.FC = () => (
  <group position={[LADDER_X, 0, WALL_Z + 0.75]} rotation={[-0.2, 0, 0]}>
    {[-0.28, 0.28].map((x) => (
      <mesh key={x} position={[x, 2.0, 0]}>
        <boxGeometry args={[0.07, 4.1, 0.07]} />
        <meshStandardMaterial color="#7a5a3a" roughness={1} />
      </mesh>
    ))}
    {Array.from({ length: 11 }, (_, i) => (
      <mesh key={i} position={[0, 0.3 + i * 0.36, 0]}>
        <boxGeometry args={[0.56, 0.05, 0.05]} />
        <meshStandardMaterial color="#8a6a46" roughness={1} />
      </mesh>
    ))}
  </group>
);

const World: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  const t = f / 30;
  const shot = shotAt(f);
  const [focus, range] = focusAt(f);
  const id = sidAt(f);
  const mood = moodAt(f);
  const st = setAt(f);
  const fish = fishAt(f);
  if (underwater(f)) {
    return (
      <>
        <color attach="background" args={["#0f5866"]} />
        <fog attach="fog" args={["#16707c", 1, 26]} />
        <GardenSky cols={MOODS.morn.sky} sun={MOODS.morn.sun} sunPower={1} />
        <CameraRig shot={shot} />
        <directionalLight position={[10, 40, -20]} intensity={1.8} color="#e8fff8" />
        <hemisphereLight args={["#9ee8f0", "#2a4a40", 0.9]} />
        <SeaWater t={t} deep="#3aa8b4" sky="#e8fff8" opacity={0.7} />
        <SeaFloor t={t} />
        <FishSchool fish={fish} glow={0.25} />
        <PostFX focus={focus} range={range} bloom={0.9} saturation={0.3} contrast={0.12} brightness={0.04} />
      </>
    );
  }
  const actors = actorsAt(f, ctx);
  const sunPos: V3 = [mood.sun[0] * 60, Math.max(4, mood.sun[1] * 60), mood.sun[2] * 60];
  const night = isNight(f);
  const lamp = id === "s9-darwaza" && f >= M.raat ? youngerNight(f) : null;
  return (
    <>
      <fog attach="fog" args={mood.fog} />
      <GardenSky cols={mood.sky} sun={mood.sun} sunPower={mood.sunPower} />
      <CameraRig shot={shot} />
      <directionalLight position={sunPos} intensity={mood.li} color={mood.light} />
      <hemisphereLight args={mood.hemi} />
      <ambientLight intensity={night ? 0.08 : 0.16} color="#c8d0e0" />
      {night && <Moon />}
      {!night && shot.pos[1] < 6 && <GardenClouds t={t} storm={mood === MOODS.grey || mood === MOODS.fog || mood === MOODS.fogLight ? 0.5 : 0} />}
      <SeaWater t={t} deep={mood.water[0]} sky={mood.water[1]} amp={mood === MOODS.grey ? 1.3 : 1} />
      <SahilSet t={t} s={st} />
      {f >= A("s6-bazaar") && EXTRA_PITS.map((p, i) => <Pit key={`xp${i}`} at={p} dug={1} net={1} t={t} i={10 + i} />)}
      {f >= M.climb - 30 && f < A("s14-end") && <Ladder />}
      <FishSchool fish={fish} glow={0.15} />
      {lamp && <pointLight position={[lamp[0] + 0.3, 1.3, lamp[2] - 0.2]} intensity={6} distance={7} color="#ffb060" />}
      {!night && mood !== MOODS.fog && <Birds t={t} from={[-50, 18, -20]} dir={[1, 0.01, 0.15]} n={7} speed={4} color="#f4f4f0" />}
      {actors.map((a) => (
        <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.26} opacity={night ? 0.18 : 0.3} />
      ))}
      <PostFX focus={focus} range={range} bloom={mood.bloom} saturation={mood.sat} contrast={0.13} brightness={night ? 0.0 : 0.03} />
    </>
  );
};

// ------------------------------------------------------------------ 2D parts
const SideLight: React.FC<{ f: number; color: string; side?: "l" | "r"; o?: number; id: string }> = ({ f, color, side = "l", o = 0.35, id }) => (
  <>
    <defs>
      <radialGradient id={`hm-${id}`} cx={side === "l" ? "0.05" : "0.95"} cy="0.5" r="0.9">
        <stop offset="0" stopColor={color} stopOpacity={o * (0.85 + 0.15 * sn(f, 2.3))} />
        <stop offset="1" stopColor={color} stopOpacity={0} />
      </radialGradient>
    </defs>
    <rect width={VW} height={VH} fill={`url(#hm-${id})`} style={{ mixBlendMode: "screen" }} />
  </>
);

/** Full-frame front face over a soft backdrop of the place. */
const FaceCU: React.FC<{ f: number; a: number; b: number; look: Partial<Look>; p: Partial<FrontPose>; bg: [string, string]; light?: "l" | "r"; warm?: string; seed?: number; push?: number; id: string; y?: number; glint?: boolean }> = ({ f, a, b, look, p, bg, light = "l", warm = "#ffd890", seed = 5, push = 0.2, id, y = 1560, glint }) => {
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
      <rect width={VW} height={VH} fill={`url(#bg-${id})`} opacity={0.62} />
      {glint &&
        Array.from({ length: 14 }, (_, i) => (
          <ellipse key={i} cx={((i * 197 + f * (2 + (i % 3))) % (VW + 200)) - 100} cy={300 + ((i * 131) % 700)} rx={30 + (i % 4) * 12} ry={4} fill="#ffffff" opacity={0.25 + 0.2 * Math.sin(f / 4 + i)} />
        ))}
      <g transform={`translate(${VW / 2 + sn(f, 46) * 12} ${y + sn(f, 53) * 6})`}>
        <MusafirFront x={0} y={0} s={s} look={look} pose={{ t: f / 30, eyeOpen: blink(f, seed), ...p }} light={light} />
      </g>
      <SideLight f={f} color={warm} side={light} o={0.34} id={id} />
    </>
  );
};

/** The knock: a fist on the elder brother's plank door, lamp light on the wood. */
const KnockInsert: React.FC<{ f: number }> = ({ f }) => {
  const k = f - M.knock[0];
  const hit = Math.max(0, Math.sin(k / 3.2)) ** 3;
  const skin = YOUNGER.skin ?? "#c88a5a";
  return (
    <>
      <rect width={VW} height={VH} fill="#2a1a10" />
      {Array.from({ length: 7 }, (_, i) => (
        <g key={i}>
          <rect x={i * 160 - 20} y={0} width={156} height={VH} fill={i % 2 ? "#5e4430" : "#6a4e36"} />
          <rect x={i * 160 + 134} y={0} width={6} height={VH} fill="#1a100a" opacity={0.7} />
          {[260, 980, 1640].map((y) => (
            <circle key={y} cx={i * 160 + 60} cy={y} r={7} fill="#2a2420" />
          ))}
        </g>
      ))}
      <rect x={0} y={760} width={VW} height={70} fill="#4a3424" />
      <radialGradient id="hm-lamp" cx="0.25" cy="0.75" r="0.8">
        <stop offset="0" stopColor="#ffb860" stopOpacity={0.55 + 0.05 * Math.sin(f / 3)} />
        <stop offset="1" stopColor="#ffb860" stopOpacity={0} />
      </radialGradient>
      <rect width={VW} height={VH} fill="url(#hm-lamp)" style={{ mixBlendMode: "screen" }} />
      <g transform={`translate(${VW * 0.56 - hit * 40} ${VH * 0.52}) rotate(-12)`}>
        <path d="M 120 60 L 700 160 L 700 420 L 120 300 Z" fill={YOUNGER.robe ?? "#dcc8a0"} stroke="#2a1c14" strokeWidth={8} />
        <path d="M -80 0 Q -110 120 0 190 Q 120 220 170 140 Q 200 40 120 -20 Q 20 -60 -80 0 Z" fill={skin} stroke="#2a1c14" strokeWidth={8} />
        {[0, 1, 2, 3].map((i) => (
          <path key={i} d={`M ${-70 + i * 10} ${10 + i * 44} Q ${-100 + i * 6} ${30 + i * 44} ${-60 + i * 10} ${50 + i * 44}`} stroke="#2a1c14" strokeWidth={6} fill="none" />
        ))}
      </g>
      {hit > 0.7 && <circle cx={VW * 0.5} cy={VH * 0.5} r={90 + hit * 40} fill="none" stroke="#ffe0b0" strokeWidth={6} opacity={0.35} />}
    </>
  );
};

/** Sand flying out of the pit while he digs (2D, projected from the pit). */
const SandSpray: React.FC<{ f: number; shot: Shot; at: V3 }> = ({ f, shot, at: p0 }) => {
  const cam = shotCamera(shot, VW, VH);
  const p = project(cam, p0, VW, VH);
  if (!p.inFront) return null;
  return (
    <g>
      {Array.from({ length: 12 }, (_, i) => {
        const ph = ((f + i * 5) % 20) / 20;
        const x = p.x + (i % 2 ? 1 : -1) * ph * p.pxPerM * (0.4 + (i % 4) * 0.15);
        const y = p.y - Math.sin(ph * Math.PI) * p.pxPerM * 0.5;
        return <circle key={i} cx={x} cy={y} r={Math.max(1.5, p.pxPerM * 0.025)} fill="#e0c894" opacity={0.8 * (1 - ph)} />;
      })}
    </g>
  );
};

/** Under-water light: caustic ripples + bubbles over the picture. */
const UnderwaterFx: React.FC<{ f: number }> = ({ f }) => (
  <g style={{ mixBlendMode: "screen" }}>
    {Array.from({ length: 16 }, (_, i) => (
      <ellipse key={i} cx={(i * 211 + Math.sin(f / 40 + i) * 80) % VW} cy={120 + ((i * 97) % 500) + Math.sin(f / 30 + i) * 30} rx={120 + (i % 5) * 30} ry={10} fill="#d8fff4" opacity={0.06 + 0.04 * Math.sin(f / 9 + i)} />
    ))}
    {Array.from({ length: 22 }, (_, i) => {
      const y = VH - (((f * (3 + (i % 4))) + i * 160) % (VH + 200));
      return <circle key={`b${i}`} cx={(i * 149) % VW + Math.sin(f / 10 + i) * 14} cy={y} r={4 + (i % 4) * 3} fill="none" stroke="#e8fffa" strokeWidth={2} opacity={0.45} />;
    })}
  </g>
);

const toneAt = (f: number) => {
  const id = sidAt(f);
  if (isNight(f)) return "brightness(0.62) saturate(0.7) hue-rotate(10deg)";
  if (id === "s9-darwaza") return "brightness(0.85) sepia(0.2) saturate(0.95)";
  if (id === "s5-chalaki" && f < M.sabbath) return "brightness(0.92) sepia(0.25) saturate(1.1) hue-rotate(-10deg)";
  if (id === "s7-teen" || id === "s8-sawaal") return "brightness(0.95) saturate(0.85)";
  if (id === "s10-subah" || id === "s11-tilawat" || id === "s12-aansu") return "brightness(1.0) saturate(0.7) contrast(0.92)";
  if (id === "s14-end" || f >= M.end) return "brightness(1.03) sepia(0.12) saturate(1.05)";
  return "brightness(1.02)";
};

// ------------------------------------------------------------------ picture
const Picture: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  const t = f / 30;
  const id = sidAt(f);
  const nT = ctx.talk("narrator");
  const shot = shotAt(f);
  const cu = isCU(f);
  const ins = isInsert(f);
  const uw = underwater(f);
  const tone = toneAt(f);
  const low = !cu && !ins && !uw && shot.pos[1] < 0.8;
  const fogged = id === "s10-subah" || id === "s11-tilawat" || id === "s12-aansu";
  return (
    <>
      <defs>
        <filter id="hm-blur">
          <feGaussianBlur stdDeviation={18} />
        </filter>
      </defs>
      {!cu && !ins && !uw && (
        <g style={{ filter: tone }}>
          <Apes3D shot={shot} apes={apesAt(f)} t={t} />
          <Puppets3D shot={shot} actors={actorsAt(f, ctx)} />
        </g>
      )}
      {!cu && !ins && id === "s5-chalaki" && f >= M.jumma && f < M.netLay && <SandSpray f={f} shot={shot} at={[PITS[1][0], 0.1, PITS[1][1]]} />}
      {uw && <UnderwaterFx f={f} />}
      {/* the knock */}
      {ins && <KnockInsert f={f} />}
      {/* close-ups */}
      {cu && <rect width={VW} height={VH} fill="#0a0810" opacity={0.25} />}
      {inR(f, M.stareCU) && <FaceCU id="st" f={f} a={M.stareCU[0]} b={M.stareCU[1]} look={ELDER} bg={["#bfe6ee", "#1d7f8c"]} light="r" warm="#fff0d0" push={0.25} seed={84} glint p={{ brow: -0.45, lookY: 0.25, lookX: -0.1, mouth: "neutral", tilt: -2, turn: 0.1 }} />}
      {inR(f, M.grinCU) && <FaceCU id="gr" f={f} a={M.grinCU[0]} b={M.grinCU[1]} look={ELDER} bg={["#f0d8a8", "#8a6a44"]} light="l" warm="#ffe0a0" push={0.2} seed={89} p={{ brow: 0.5, lookX: -0.25, mouth: "smile", tilt: -3, turn: 0.15, hands: "hold", holdW: 0.4 }} />}
      {inR(f, M.jawabCU) && <FaceCU id="jw" f={f} a={M.jawabCU[0]} b={M.jawabCU[1]} look={YOUNGER} bg={["#c8d0d4", "#6a7478"]} light="l" warm="#f0f4f8" push={0.18} seed={126} p={{ brow: 0.15, lookX: 0.3, mouth: nT > 0.05 ? "open" : "neutral", talk: nT, tilt: 2, turn: -0.15 }} />}
      {inR(f, M.sadCU) && <FaceCU id="sd" f={f} a={M.sadCU[0]} b={M.sadCU[1]} look={YOUNGER} bg={["#1a2238", "#06080e"]} light="l" warm="#ffb060" push={0.15} seed={160} p={{ brow: -0.85, lookY: 0.2, lookX: -0.2, mouth: "sad", tilt: -5, turn: 0.2, tear: ck(f, M.sadCU[0] + 20, M.sadCU[1]) * 0.6 }} />}
      {inR(f, M.shockCU) && <FaceCU id="sk" f={f} a={M.shockCU[0]} b={M.shockCU[1]} look={YOUNGER} bg={["#d0d6d6", "#7a8484"]} light="r" warm="#f0f0ec" push={0.12} seed={174} p={{ wide: 1, brow: 0.9, lookY: 0.35, mouth: "open", tilt: 3, hands: "chin", handsUp: 0.6 }} />}
      {inR(f, M.apeCU) && (
        <>
          <rect width={VW} height={VH} fill="#b8c0c0" />
          <rect width={VW} height={VH} fill="#6a5a48" opacity={0.35} />
          <g transform={`translate(${VW / 2 + sn(f, 50) * 10} ${980 + sn(f, 60) * 6}) scale(${1.15 + 0.08 * io(ck(f, M.apeCU[0], M.apeCU[1]))})`}>
            <ApeFaceCU fur={FURS[0]} t={t} tear={0.3 + 0.7 * ck(f, M.apeCU[0] + 10, M.apeCU[1] - 20)} sad={1} look={[0.15, -0.25]} blinkOpen={blink(f, 3)} />
          </g>
          <SideLight f={f} color="#f4f0e8" side="r" o={0.3} id="ape" />
        </>
      )}
      {inR(f, CUS.endQ) && <FaceCU id="eq" f={f} a={CUS.endQ[0]} b={CUS.endQ[0] + 200} look={YOUNGER} bg={["#ffe0b0", "#c87a50"]} light="r" warm="#ffd090" push={0.12} seed={181} y={1700} p={{ brow: 0.25, lookX: 0, lookY: -0.05, mouth: "neutral", tilt: 1, tear: 0.25 }} />}
      {/* air */}
      {!cu && !ins && !uw && !fogged && !isNight(f) && (
        <g style={{ mixBlendMode: "screen" }}>
          <DustMotes t={t} x={0} y={200} w={VW} h={1500} n={16} o={0.22} />
        </g>
      )}
      {!cu && !ins && fogged && (
        <>
          <rect width={VW} height={VH} fill="#e4e6e2" opacity={id === "s11-tilawat" ? 0.18 - 0.1 * ck(f, A("s11-tilawat"), B("s11-tilawat")) : 0.2} />
          {Array.from({ length: 5 }, (_, i) => (
            <ellipse key={i} cx={((i * 380 + f * (0.6 + i * 0.2)) % (VW + 800)) - 400} cy={900 + i * 180} rx={520} ry={110} fill="#f0f2ee" opacity={0.18} filter="url(#hm-blur)" />
          ))}
        </>
      )}
      {!cu && !ins && id === "s5-chalaki" && f < M.sabbath && <SideLight f={f} color="#ff8a50" side="l" o={0.3} id="sunset" />}
      {!cu && !ins && (id === "s14-end" || f >= M.end) && <SideLight f={f} color="#ffc070" side="r" o={0.26} id="sunrise" />}
      {!cu && !ins && isNight(f) && <SideLight f={f} color="#ffb060" side="l" o={0.18} id="lamp" />}
      {/* blurred foreground near the lens on low shots */}
      {low && (
        <g filter="url(#hm-blur)" opacity={0.5}>
          <path d={`M ${VW - 300 + sn(f, 40) * 10} ${VH} Q ${VW - 240} ${VH - 180} ${VW - 110} ${VH - 160} Q ${VW + 40} ${VH - 140} ${VW + 60} ${VH} Z`} fill="#8a7050" />
          <path d="M -60 1920 Q -20 1800 110 1790 Q 210 1770 230 1920 Z" fill="#7a6044" />
        </g>
      )}
      {/* soft dissolve dip on every cut (~0.5 s) */}
      {CUTS.map((c) => (f > c - 7 && f < c + 7 ? <rect key={c} width={VW} height={VH} fill="#06050a" opacity={0.42 * (1 - Math.abs(f - c) / 7)} /> : null))}
      {/* the camera breaking the surface: a bright wash */}
      {SURFACE.map((sf) => (f > sf - 8 && f < sf + 10 ? <rect key={sf} width={VW} height={VH} fill="#e8fff8" opacity={0.5 * (1 - Math.abs(f - sf) / 10)} /> : null))}
    </>
  );
};

// ------------------------------------------------------------------ overlay (hook, day tags, end line)
const textStyle = (size: number, color = "#ffe27a"): React.CSSProperties => ({
  fontFamily: "Inter, 'DejaVu Sans', sans-serif",
  fontWeight: 900,
  fontSize: size,
  color,
  textAlign: "center",
  WebkitTextStroke: `${Math.round(size / 9)}px #0e1a1c`,
  paintOrder: "stroke fill",
  textShadow: "0 8px 18px rgba(0,0,0,0.45)",
});
const DAYS_UR = ["Itwaar", "Peer", "Mangal", "Budh", "Jumeraat", "Jumma"];
const DAYS_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const Tag: React.FC<{ f: number; a: number; b: number; text: string; top?: number; size?: number; color?: string }> = ({ f, a, b, text, top = 230, size = 78, color = "#ffffff" }) =>
  f >= a && f < b ? (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: top, opacity: interpolate(f, [a, a + Math.min(8, (b - a) / 3), b - Math.min(8, (b - a) / 3), b], [0, 1, 1, 0]) }}>
      <div style={{ ...textStyle(size, color), transform: `scale(${1 + 0.04 * ck(f, a, b)})` }}>{text}</div>
    </AbsoluteFill>
  ) : null;
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const E = M.end + 40;
  const dn = (B("s3-machhliyan") - M.days) / 6;
  return (
    <AbsoluteFill>
      <Tag f={f} a={20} b={190} text={tr(lang, { ur: "Sirf Sanichar ko…?", en: "Only on the Sabbath…?" })} top={170} size={100} color="#ffe27a" />
      <Tag f={f} a={M.fishUp} b={M.fishUp + 70} text={tr(lang, { ur: "Sanichar", en: "Saturday" })} />
      {/* the six empty days tick by, one word at a time, all staying */}
      {f >= M.days && f < B("s3-machhliyan") && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 220, opacity: interpolate(f, [B("s3-machhliyan") - 8, B("s3-machhliyan")], [1, 0], { extrapolateLeft: "clamp" }) }}>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "6px 26px", maxWidth: 900 }}>
            {(lang === "en" ? DAYS_EN : DAYS_UR).map((d, i) => (
              <div key={d} style={{ ...textStyle(58, "#d8e4e8"), opacity: ck(f, M.days + i * dn, M.days + i * dn + 6), transform: `translateY(${(1 - ck(f, M.days + i * dn, M.days + i * dn + 6)) * 16}px)` }}>
                {d}
              </div>
            ))}
          </div>
        </AbsoluteFill>
      )}
      <Tag f={f} a={M.jumma} b={M.jumma + 70} text={tr(lang, { ur: "Jumma · shaam", en: "Friday · evening" })} color="#ffd0a0" />
      <Tag f={f} a={M.sabbath} b={M.sabbath + 60} text={tr(lang, { ur: "Sanichar", en: "Saturday" })} />
      <Tag f={f} a={M.itwaar} b={M.itwaar + 60} text={tr(lang, { ur: "Itwaar · subah", en: "Sunday · morning" })} color="#fff0c0" />
      <Tag f={f} a={A("s13-replay") + 10} b={A("s13-replay") + 80} text={tr(lang, { ur: "Agla Sanichar", en: "The next Sabbath" })} />
      {f >= E && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 170, opacity: Math.min(1, (f - E) / 12) }}>
          <div style={{ ...textStyle(80), maxWidth: 980, lineHeight: 1.1 }}>
            {tr(lang, { ur: "Chalaki se\nhukm nahi badalta.", en: "A trick doesn't\nchange a command." })
              .split("\n")
              .map((l, i) => (
                <div key={i}>{l}</div>
              ))}
          </div>
          <div style={{ ...textStyle(34, "#fff2d0"), WebkitTextStroke: "4px #0e1a1c", marginTop: 18 }}>Quran, Surah Al-A'raf 7:163-166</div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds
const sfx = (file: string, a: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at: a, volume, ...(until !== undefined ? { until } : {}) });
const SFX: FilmVisuals["sfx"] = [
  // s1-s2: under the water, the surface, the bay
  sfx("underwater.mp3", 0, 0.32, SURFACE[0]),
  sfx("splash.mp3", SURFACE[0] - 4, 0.32),
  sfx("sea-waves.mp3", SURFACE[0], 0.26, B("s4-bhai")),
  sfx("seagulls.mp3", SURFACE[0] + 20, 0.2, M.ibadat + 40),
  sfx("step-sand.mp3", M.ibadat, 0.26, B("s2-basti")),
  // s3: the fish at the surface, the gasp, the empty days
  sfx("splash.mp3", M.macro + 6, 0.22),
  sfx("splash.mp3", M.macro + 26, 0.18),
  sfx("crowd-gasps.mp3", M.react + 4, 0.24),
  sfx("breeze.mp3", M.days, 0.22, B("s3-machhliyan")),
  // s4: the elder, the empty net, the longing
  sfx("boat-creak.mp3", A("s4-bhai") + 6, 0.24),
  sfx("step-sand.mp3", A("s4-bhai") + 50, 0.26, M.stare),
  sfx("heartbeat-slow.mp3", M.stareCU[0], 0.2, M.stareCU[1]),
  // s5: the trick
  sfx("sea-waves.mp3", M.jumma, 0.16, B("s5-chalaki")),
  sfx("dig-sand.mp3", M.jumma + 12, 0.34),
  sfx("dig-sand.mp3", M.jumma + 70, 0.3),
  sfx("cloth.mp3", M.netLay + 10, 0.3),
  sfx("fish-flop.mp3", M.sabbath + 14, 0.3),
  sfx("splash.mp3", M.sabbath + 30, 0.16),
  sfx("fish-flop.mp3", M.itwaar + 20, 0.36),
  sfx("fish-flop.mp3", M.itwaar + 46, 0.3),
  sfx("step-sand.mp3", M.carry, 0.24, M.grinCU[0]),
  // s6: the whole town, the market
  sfx("dig-sand.mp3", A("s6-bazaar") + 6, 0.26),
  sfx("crowd-murmur.mp3", A("s6-bazaar"), 0.2, B("s8-sawaal")),
  sfx("seagulls.mp3", A("s6-bazaar"), 0.16, M.bazaar),
  sfx("fish-flop.mp3", M.bazaar + 10, 0.22),
  sfx("coins.mp3", M.bazaar + 30, 0.26),
  // s8: the laugh
  sfx("crowd-laugh.mp3", M.jawabCU[1] + 6, 0.22),
  // s9: dusk, the gate, night, the knock
  sfx("breeze.mp3", A("s9-darwaza"), 0.2, M.raat),
  sfx("step-sand.mp3", M.alag, 0.24, M.raat),
  sfx("crickets.mp3", M.raat, 0.2, B("s9-darwaza")),
  sfx("sea-waves.mp3", M.raat, 0.1, B("s9-darwaza")),
  sfx("wood-knock.mp3", M.knock[0] + 4, 0.42),
  sfx("heartbeat-slow.mp3", M.sadCU[0], 0.2, B("s9-darwaza")),
  // s10: the silent morning, the climb, the reveal
  sfx("breeze.mp3", A("s10-subah"), 0.18, A("s11-tilawat")),
  sfx("latch.mp3", M.sunna + 30, 0.2),
  sfx("cloth.mp3", M.climb + 6, 0.26),
  sfx("monkeys.mp3", M.reveal, 0.3, A("s11-tilawat")),
  sfx("heartbeat.mp3", M.shockCU[0], 0.22, A("s11-tilawat")),
  // s12: the ape at the door (almost silent)
  sfx("breeze.mp3", A("s12-aansu"), 0.14, B("s12-aansu")),
  sfx("heartbeat-slow.mp3", M.apeCU[0], 0.2, M.apeCU[1]),
  // s13: the replay
  sfx("underwater.mp3", A("s13-replay"), 0.3, SURFACE[1]),
  sfx("splash.mp3", SURFACE[1] - 4, 0.26),
  sfx("sea-waves.mp3", SURFACE[1], 0.22, B("s13-replay")),
  // s14: the warm morning + end
  sfx("birds.mp3", M.end, 0.2, M.end + 520),
  sfx("breeze.mp3", M.end, 0.16, M.end + 520),
  { file: "sfx/chime.wav", at: M.q - 6, volume: 0.3 },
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
  ...HOUSES.map((h): [number, number, number, number, number, number] => {
    const side = Math.abs(Math.sin(h.rot)) > 0.7;
    const hw = (side ? h.d : h.w) / 2;
    const hd = (side ? h.w : h.d) / 2;
    return [h.x - hw, h.x + hw, 0, h.h + 0.4, h.z - hd, h.z + hd];
  }),
  [-WALL_X, -GATE_W / 2 - 1.2, 0, WALL_H + 0.5, WALL_Z - 0.4, WALL_Z + 0.4],
  [GATE_W / 2 + 1.2, WALL_X, 0, WALL_H + 0.5, WALL_Z - 0.4, WALL_Z + 0.4],
  [-WALL_X - 0.4, -WALL_X + 0.4, 0, WALL_H + 0.5, 11, WALL_Z],
  [WALL_X - 0.4, WALL_X + 0.4, 0, WALL_H + 0.5, 11, WALL_Z],
];

export const hafteKiMachhliyanVisuals: FilmVisuals = {
  inspect: (f, ctx) => ({
    closeUp: isCU(f) || isInsert(f) || underwater(f),
    shot: shotAt(f),
    actors: actorsAt(f, ctx).map(({ key, at: p, h, face, to, sit }) => ({ key, at: p, h: sit ? h * 0.62 : h, face, to })),
    solids: SOLIDS,
  }),
  scenes: Object.fromEntries(SIDS.map((id) => [id, scene(id)])),
  sfx: SFX,
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
};

// unused-import guard for the camp marker (kept for later shots)
void CAMP_AT;
void groundY;
