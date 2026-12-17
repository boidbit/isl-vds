// Woh Jo Khud Haar Gaya (nastik-jo-khud-haar-gaya): a famous story told of Imam Abu Hanifa (rah), not a Hadith (owner
// 2026-12-06: no reference on screen). Hybrid 3D style (owner: "hybrid, bina ink aur blender ke, screen zinda aur
// objects se bhari, darbar mein bahut activity, nadi wala scene bahut creative"). Two three.js worlds with our 2D
// puppets as cut-outs projected by the same camera:
//  - DARBAR: a royal hall in Baghdad at night (Darbar3D): columns, arches, chandeliers, curtains, incense, a fountain
//    under an open skylight; ~30 people: scholars on the side carpets, courtiers, guards, servants, the ruler far away.
//  - RIVER (the Imam's tale, told as a golden "imagined" picture): the camera dives INTO the fountain and comes up out
//    of the river at dawn; a glowing ring cuts the tree, it falls, its planks fly in golden arcs and snap into a boat,
//    the boat takes the Imam across and glides into the lens; a ripple brings us back to the court.
// Voice: narrator + the Imam in ONE Gemini call per language (voice.oneCall); the narrator acts "the arrogant man".
// Nominal frames = the Urdu voice (NastikHaarClock.ts) + Whisper word times; `beats` anchor every line for English.
// Shots 3-5 s, soft dips, the camera always moves; the answer cranes out of the skylight to the moon and stars.
// Islamic rules: Imam Abu Hanifa is neither a Prophet nor a Companion, so he is shown, calm and dignified (never comic).
// Nothing depicts Allah: His signs are shown only as creation (earth, sky, moon, stars).

import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx, type SceneVisual } from "../film/types";
import { blink, VH, VW } from "../kit";
import { DustMotes } from "../library/Courtyard";
import { BASE_POSE, LOOKS, Musafir, type Look, type MusafirPose } from "../Musafir";
import { MusafirFront, type FrontPose } from "../FrontFace";
import { Blob, CameraRig, World3D, moveShot, PostFX, project, shotCamera, type Shot, type V3 } from "../../three-d/library/World3D";
import { NightClouds, NightSky } from "../../three-d/library/NightTown";
import { DAIS_Z, DarbarHall, Spear3D } from "../../three-d/library/Darbar3D";
import { MagicBoat, MagicTree, RiverSet } from "../../three-d/library/River3D";
import { Palm3D } from "../../three-d/QabeelaTest3D";
import { L, R } from "./NastikHaarClock";
import { HighCtrThumb } from "../film/HighCtrThumb";

type Sid = keyof typeof R;
const SIDS = Object.keys(R) as Sid[];
const sidAt = (f: number): Sid => SIDS.find((k) => f >= R[k][0] && f < R[k][1]) ?? SIDS[SIDS.length - 1];
const A = (id: Sid) => R[id][0];
const B = (id: Sid) => R[id][1];
const LN = (id: Sid, i: number, d = 0) => (L[`${id}#${i}`] ?? A(id)) + d;
const ck = (f: number, a: number, b: number) => Math.max(0, Math.min(1, (f - a) / Math.max(1, b - a)));
const io = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const sn = (f: number, p: number, ph = 0) => Math.sin(f / p + ph);
const inR = (f: number, r: [number, number]) => f >= r[0] && f < r[1];

// ------------------------------------------------------------------ word frames (Urdu voice, Whisper)
const W = {
  garaj: 153,
  imamHook: 299,
  darr: 319,
  saabit: 516,
  imamName: 808,
  shamma: 990,
  log: 1042,
  dekh: 1100,
  tabhi: 1277,
  darwaza: 1308,
  shaant: 1420,
  itni: 1469,
  nadi: 1613,
  kashtiNahi: 1695,
  ped: 1747,
  kat: 1776,
  takhte: 1810,
  jud: 1868,
  kashtiAayi: 1913,
  laugh: 2012,
  ghamandi6: 2073,
  paagal: 2150,
  namumkin: 2302,
  ekChhoti: 2361,
  zameen: 2505,
  aasmaan: 2554,
  chaand: 2607,
  bina: 2662,
  sannata: 2784,
  zubaan: 2851,
  jaal: 2934,
};

// ------------------------------------------------------------------ people
/** Imam Abu Hanifa: a scholar in his prime, black beard touched with grey, white turban, olive robe, cream shawl. */
const IMAM: Partial<Look> = {
  silhouette: true,
  robe: "#3e5a3a", robeShade: "#2f472c", sash: "#c9a86a", shawl: "#efe6d2", headwear: "turban", turban: "#ffffff", turbanShade: "#dcd8cc",
  beard: "#2a1e16", beardGrey: true, beardLength: 1.35, skin: "#d9a074", skinShade: "#bd855c", face: "long", nose: "small", eyes: 0.95, eyeShape: "almond", lid: 0.18, browStyle: "soft", brows: 1.05, iris: "#3a2a1a", build: 1.0, height: 1.04, age: 0.45,
};
/** The arrogant man who denies God: rich purple robe, gold vest, black-and-red turban, sharp goatee, angry brows. */
const GHAMANDI: Partial<Look> = {
  robe: "#5a1e5e", robeShade: "#44164a", sash: "#e2b04a", vest: "#c9962e", headwear: "turban", turban: "#1e1a1e", turbanShade: "#b8322a",
  beard: "#1a1410", beardLength: 0.6, beardStyle: "goatee", skin: "#d29a6a", skinShade: "#b58052", face: "square", nose: "hook", eyes: 1.0, brows: 1.45, browStyle: "angry", eyeShape: "narrow", lid: 0.22, iris: "#2a1a10", eyeTilt: 8, build: 1.12, height: 1.06, age: 0.4,
};
const RULER: Partial<Look> = { ...LOOKS.badshah };
const SCHOLARS: Partial<Look>[] = [LOOKS.buzurg, LOOKS.aabid, LOOKS.raahib, LOOKS.sakhi, LOOKS.banda, LOOKS.jurayj, { ...LOOKS.uwais, silhouette: false }, LOOKS.machhera, LOOKS.wazir, LOOKS.andha, LOOKS.malik, LOOKS.pita, LOOKS.qarzdar, LOOKS.raahgir];
const COURTIERS: Partial<Look>[] = [LOOKS.ameer, LOOKS.wazir, LOOKS.sardar, LOOKS.ameer, LOOKS.malik, LOOKS.wazir];
const GUARD: Partial<Look> = { ...LOOKS.hammal, robe: "#7a2a22", robeShade: "#5e1f19", vest: "#3a3a40", turban: "#c9962e", turbanShade: "#a07a20", sash: "#1e1a1e" };
const SERVANTS: Partial<Look>[] = [LOOKS.mazdoor, LOOKS.bachcha];

// ------------------------------------------------------------------ sets (meters)
// DARBAR: hall along z, doors at z = 7, fountain at z = -9, dais at z = -27
const GH_AT: V3 = [1.4, 0, -4.2];
const IMAM_STOP: V3 = [-1.25, 0, -1.4];
const SCHOLAR_AT: { at: V3; side: 1 | -1 }[] = [];
for (const side of [-1, 1] as const) for (let i = 0; i < 7; i++) SCHOLAR_AT.push({ at: [side * (7.7 + (i % 2) * 0.35), 0, 2.4 - i * 3.0], side });
const COURTIER_AT: V3[] = [
  [4.4, 0, -0.8],
  [5.0, 0, -2.0],
  [-4.4, 0, -0.4],
  [-4.9, 0, -2.2],
  [4.2, 0, -12.8],
  [-4.3, 0, -13.4],
];
const GUARD_AT: V3[] = [
  [-2.6, 0, 5.6],
  [2.6, 0, 5.6],
  [-3.2, 0, DAIS_Z + 2.6],
  [3.2, 0, DAIS_Z + 2.6],
];
// RIVER (own world): bank at z = -2 (water z < -2)
const R_IMAM: V3 = [-1.4, 0.15, -0.4];
const TREE: V3 = [3.4, 0.15, 1.6];
const BOAT_AT: V3 = [0.5, 0.18, 0.2];
const BOAT_FROM: V3 = [5.6, 0.7, 1.6];
const BOAT_PATH: V3[] = [BOAT_AT, [0.5, -0.02, -4.2], [-1.6, -0.02, -9.5], [-2.8, -0.02, -13.5]];

type Place = "darbar" | "river";
// the tale: dive into the fountain at DIVE, come back with the ripple at BACK
const DIVE: [number, number] = [W.nadi + 22, W.nadi + 54];
const BACK = B("s5-nadi") - 6;
const placeOf = (f: number): Place => (f >= DIVE[1] && f < BACK ? "river" : "darbar");

// ------------------------------------------------------------------ camera
type Seg = [number, number, Shot, Shot];
const sh = (pos: V3, at: V3, fov = 42): Shot => ({ pos, at, fov });
// close-ups and inserts drawn in 2D over the (blurred) world
const GH_CU1: [number, number] = [LN("s1-hook", 1), LN("s1-hook", 1) + 82];
const CANDLE: [number, number] = [W.shamma - 4, W.log];
const IMAM_CU1: [number, number] = [A("s5-nadi"), DIVE[0]];
const GH_CU3: [number, number] = [W.paagal, W.namumkin + 30];
const IMAM_CU2: [number, number] = [A("s7-jawab"), LN("s7-jawab", 1)];
const GH_CU4: [number, number] = [W.zubaan - 8, B("s8-sannata")];
const IMAM_CU3: [number, number] = [A("s9-end"), B("s9-end") + 200];
const CUS = { GH_CU1, CANDLE, IMAM_CU1, GH_CU3, IMAM_CU2, GH_CU4, IMAM_CU3 };
const isCU = (f: number) => Object.values(CUS).some((r) => inR(f, r));

/** Imam walks in: door (z 6.2) -> his place, frames WALK. */
const WALK: [number, number] = [W.darwaza + 6, W.itni + 30];
const imamWalkAt = (f: number): V3 => {
  const k = io(ck(f, WALK[0], WALK[1]));
  return [0.0 + (IMAM_STOP[0] - 0.0) * k, 0, 6.2 + (IMAM_STOP[2] - 6.2) * k];
};

const SEGS: Seg[] = [
  // s1: crane down from the chandeliers into the packed hall / low tracking beside the strutting man / (CU) / pan over the scholars
  [0, 140, sh([0.6, 9.4, 5.2], [0.4, 0.4, -10], 52), sh([3.4, 3.0, 1.0], [1.4, 1.3, -4.6], 44)],
  [140, GH_CU1[0], sh([-3.0, 0.75, -0.4], [2.2, 1.5, -4.4], 42), sh([-0.9, 0.8, -1.0], [1.5, 1.6, -4.4], 40)],
  [GH_CU1[1], B("s1-hook"), sh([4.0, 1.5, -1.0], [8, 0.7, 2.0], 42), sh([4.4, 1.5, -2.4], [8.2, 0.7, -9.0], 42)],
  // s2: low angle on him / over his shoulder to the dais and the ruler / dolly past the scholars' faces / push on the closed doors
  [A("s2-lalkar"), W.saabit, sh([-0.6, 0.75, -0.2], [1.4, 1.35, -4.2], 44), sh([-0.1, 0.7, -0.7], [1.4, 1.4, -4.2], 42)],
  [W.saabit, LN("s2-lalkar", 2), sh([2.3, 1.95, -1.9], [-0.4, 1.4, -14], 42), sh([2.1, 1.9, -2.4], [-0.2, 1.5, -14], 40)],
  [LN("s2-lalkar", 2), W.imamName, sh([-4.3, 1.4, 1.8], [-8.2, 0.8, -0.6], 46), sh([-4.3, 1.4, -9.5], [-8.2, 0.8, -12.0], 46)],
  [W.imamName, B("s2-lalkar"), sh([0.2, 1.6, -2.5], [0, 2.6, 7], 42), sh([0.2, 1.8, 0.6], [0, 2.8, 7], 40)],
  // s3: wide from behind the fountain to the empty door / (candle) / two courtiers whisper / he laughs, turns his back to the door
  [A("s3-intezaar"), CANDLE[0], sh([-3.2, 3.4, -13.8], [0, 1.2, 4], 44), sh([-1.6, 3.1, -12.8], [0, 1.2, 4], 44)],
  [CANDLE[1], W.dekh, sh([2.3, 1.6, -1.2], [4.7, 1.5, -1.6], 40), sh([2.6, 1.6, -1.6], [4.8, 1.5, -1.6], 38)],
  [W.dekh, B("s3-intezaar"), sh([-0.8, 1.4, -1.0], [1.4, 1.5, -4.2], 40), sh([0.4, 1.35, -0.6], [1.4, 1.5, -4.2], 38)],
  // s4: from the floor toward the doors as they open / (tracking in front of the Imam: shotAt) / over the Imam's shoulder to the sneer
  [A("s4-aamad"), W.darwaza + 28, sh([0.3, 0.35, -1.4], [0, 2.6, 7], 46), sh([0.3, 0.4, -0.6], [0, 2.6, 7], 46)],
  [W.itni, B("s4-aamad"), sh([-2.0, 1.75, 0.4], [1.4, 1.6, -4.2], 40), sh([-1.9, 1.75, 0.0], [1.4, 1.6, -4.2], 37)],
  // s5: (Imam CU) / dive into the fountain / RIVER: up out of the water / low on the tree / orbit the building boat / the boat glides into the lens
  [DIVE[0], DIVE[1], sh([0, 3.8, -6.2], [0, 0.6, -9], 46), sh([0, 0.72, -8.7], [0, 0.1, -9.5], 50)],
  [DIVE[1], W.ped - 14, sh([0.6, -0.05, -9.5], [-0.8, 1.2, 0], 44), sh([0.9, 1.5, -7.4], [-0.6, 1.0, 0], 42)],
  [W.ped - 14, W.takhte - 4, sh([1.5, 0.45, -1.4], [3.6, 1.8, 1.6], 50), sh([1.9, 0.55, -1.9], [4.6, 1.2, 1.6], 50)],
  [W.takhte - 4, W.kashtiAayi, sh([-3.6, 1.7, -3.8], [0.0, 0.7, 0.1], 50), sh([2.8, 1.6, -4.4], [0.2, 0.7, 0.1], 50)],
  [W.kashtiAayi, BACK, sh([-3.6, 0.6, -13.6], [0.2, 0.8, -1.5], 42), sh([-3.3, 0.5, -14.4], [-2.4, 0.8, -10], 44)],
  // s6: low, shaking, on the man who laughs / wide: the crowd laughs / (CU) / over his shoulder: the calm Imam
  [BACK, A("s6-hansi") + 100, sh([-0.5, 0.75, -0.4], [1.4, 1.3, -4.2], 44), sh([-0.1, 0.7, -0.9], [1.4, 1.35, -4.2], 42)],
  [A("s6-hansi") + 100, GH_CU3[0], sh([-4.2, 2.5, 0.0], [4.6, 0.9, -7.5], 46), sh([-3.8, 2.3, -0.8], [4.6, 0.9, -7.5], 44)],
  [GH_CU3[1], B("s6-hansi"), sh([2.3, 1.8, -5.7], [-1.25, 1.55, -1.4], 40), sh([2.1, 1.8, -5.4], [-1.25, 1.55, -1.4], 36)],
  // s7: (Imam CU) / crane up from the Imam, past the chandeliers, out of the skylight to the moon and stars / low angle: the Imam stands tall
  [IMAM_CU2[1], W.aasmaan, sh([-1.6, 1.6, -4.0], [-1.25, 1.2, -1.4], 40), sh([-0.6, 6.0, -7.2], [0, 11, -10], 50)],
  [W.aasmaan, W.bina, sh([-0.6, 6.0, -7.2], [0, 11, -10], 50), sh([0, 13.5, -9.2], [-22, 62, -120], 54)],
  [W.bina, B("s7-jawab"), sh([0.4, 0.7, 2.6], [-1.25, 1.45, -1.4], 44), sh([0.1, 0.72, 2.1], [-1.25, 1.5, -1.4], 42)],
  // s8: wide, the whole hall frozen, slow push / (his CU)
  [A("s8-sannata"), GH_CU4[0], sh([4.8, 3.4, 4.6], [0, 1.0, -5.5], 44), sh([3.9, 3.0, 3.0], [0, 1.0, -5.5], 42)],
];
const TRACK: [number, number] = [W.darwaza + 28, W.itni];
const segAt = (f: number) => SEGS.find(([a, b]) => f >= a && f < b) ?? SEGS[SEGS.length - 1];
const shotAt = (f: number): Shot => {
  let m: Shot;
  if (inR(f, TRACK)) {
    // walking backward in front of the Imam as he comes down the carpet
    const p = imamWalkAt(f);
    m = { pos: [p[0] + 0.5, 1.55, p[2] - 3.4], at: [p[0], 1.45, p[2]], fov: 40 };
  } else {
    const s = segAt(f);
    m = moveShot(f, s[0], s[1], s[2], s[3]);
  }
  // shake when he laughs
  const shake = inR(f, [W.laugh, W.ghamandi6]) ? 0.05 : 0;
  return { ...m, pos: [m.pos[0] + sn(f, 29) * 0.014 + sn(f, 2.1) * shake, m.pos[1] + sn(f, 37) * 0.012 + sn(f, 1.7) * shake, m.pos[2] + sn(f, 43) * 0.01] };
};
const CUTS = [...SEGS.map((s) => s[0]), TRACK[0], ...Object.values(CUS).map((r) => r[0])].filter((a, i, all) => a > 0 && all.indexOf(a) === i && a !== DIVE[1] && a !== BACK);

const focusAt = (f: number): [V3, number] => {
  if (isCU(f)) return [[0, 0, -40], 2];
  const s = shotAt(f);
  if (placeOf(f) === "river") return [[0.5, 0.8, 0.2], 9];
  if (f < 140 || inR(f, [A("s8-sannata"), GH_CU4[0]]) || inR(f, [W.aasmaan, W.bina])) return [[0, 1, -5], 30];
  const d: V3 = [s.at[0] - s.pos[0], s.at[1] - s.pos[1], s.at[2] - s.pos[2]];
  const n = Math.hypot(...d);
  const k = Math.min(4.5, n) / n;
  return [[s.pos[0] + d[0] * k, s.pos[1] + d[1] * k, s.pos[2] + d[2] * k], 4];
};

// ------------------------------------------------------------------ actors
type Actor = { key: string; at: V3; h: number; face: V3; draw: (s: number, flip: boolean) => React.ReactNode };
const pose = (f: number, p: Partial<MusafirPose>, seed = 0): MusafirPose => ({ ...BASE_POSE, time: f / 30, eyeOpen: blink(f, seed), ...p });
const man = (look: Partial<Look>, p: MusafirPose, back = false) => (s: number, flip: boolean) => <Musafir x={0} y={0} scale={s / 370} flip={flip} look={look} pose={p} light="r" noShadow back={back} />;

/** The arrogant man's lines (the narrator acts him): his mouth moves only then. */
const GH_LINES: [Sid, number][] = [
  ["s1-hook", 1],
  ["s2-lalkar", 1],
  ["s3-intezaar", 1],
  ["s4-aamad", 1],
  ["s6-hansi", 1],
];
const ghSpeaks = (f: number) => GH_LINES.some(([id, i]) => f >= LN(id, i) && f < (L[`${id}#${i + 1}`] ?? B(id)));
const laughP = (f: number, i: number, k = 1): Partial<MusafirPose> => ({ mouth: "smile", brow: 0.6, headTilt: -12 * k + sn(f, 3.2, i) * 7 * k, lean: -8 * k + sn(f, 4, i) * 5 * k, talk: (0.4 + 0.35 * Math.abs(sn(f, 2.4, i))) * k, armF: [70 + sn(f, 5, i) * 20, 60], armB: [40, 70] });

type Mood = "worried" | "whisper" | "door" | "laugh" | "frown" | "awe";
const moodAt = (f: number): Mood => {
  if (f < W.log) return "worried";
  if (f < W.darwaza) return "whisper";
  if (f < B("s4-aamad")) return "door";
  if (f >= BACK && f < A("s6-hansi") + 160) return "laugh";
  if (f < A("s7-jawab")) return "frown";
  return "awe";
};

const crowd = (f: number, out: Actor[], door: V3) => {
  const mood = moodAt(f);
  SCHOLAR_AT.forEach(({ at, side }, i) => {
    const look = SCHOLARS[i % SCHOLARS.length];
    const toDoor: V3 = [door[0] - at[0], 0, door[2] - at[2]];
    const face: V3 = mood === "door" ? toDoor : mood === "whisper" ? [-side * 0.6, 0, i % 2 ? 1 : -1] : [-side, 0, 0.1];
    const p: Partial<MusafirPose> =
      mood === "worried"
        ? { kneel: 1, lean: 12, headTilt: 16 + sn(f, 40, i) * 4, brow: -0.5, mouth: "neutral", armF: [30, 60], armB: [20, 50], look: 0.4 }
        : mood === "whisper"
          ? { kneel: 1, lean: 18 + sn(f, 9, i) * 4, headTilt: 8, brow: -0.3, armF: [55 + sn(f, 7, i) * 15, 70], armB: [20, 50], talk: i % 2 ? 0.35 * Math.abs(sn(f, 2.2, i)) : 0 }
          : mood === "door"
            ? { kneel: 1, lean: -4, headTilt: -6, brow: 0.8, mouth: "open", armF: [40, 40], armB: [20, 40] }
            : mood === "laugh"
              ? i % 3 === 0
                ? { kneel: 1, ...laughP(f, i, 0.6) }
                : { kneel: 1, lean: 6, headTilt: 4, brow: -0.6, mouth: "sad", armF: [30, 60], armB: [20, 50] }
              : mood === "frown"
                ? { kneel: 1, lean: 8, headTilt: 6, brow: -0.4, mouth: "neutral", armF: [30, 60], armB: [20, 50], look: 0.2 }
                : { kneel: 1, lean: -2, headTilt: -4, brow: 0.7, mouth: "open", armF: [40, 50], armB: [20, 40], look: 0.1 };
    out.push({ key: `sc${i}`, at, h: 1.72, face, draw: man(look, pose(f, p, 50 + i)) });
  });
  COURTIER_AT.forEach((at, i) => {
    const look = COURTIERS[i];
    const toDoor: V3 = [door[0] - at[0], 0, door[2] - at[2]];
    const pair = i < 4 ? (i % 2 ? -1 : 1) : 0;
    const face: V3 = mood === "door" ? toDoor : mood === "whisper" && pair ? [0.2, 0, pair] : [-Math.sign(at[0]), 0, 0.3];
    const p: Partial<MusafirPose> =
      mood === "laugh"
        ? laughP(f, i, 1)
        : mood === "whisper"
          ? { lean: 10, headTilt: 10, brow: -0.2, armF: [60 + sn(f, 6, i) * 20, 80], armB: [20, 40], talk: 0.3 * Math.abs(sn(f, 2, i)) }
          : mood === "door"
            ? { lean: -6, headTilt: -8, brow: 0.9, mouth: "open", armF: [30, 30] }
            : mood === "awe"
              ? { lean: 2, headTilt: 2, brow: 0.6, mouth: "open", armF: [20, 30], armB: [10, 20] }
              : mood === "worried"
                ? { lean: 4, headTilt: 6, brow: 0.2, armF: [50 + sn(f, 30, i) * 10, 100], armB: [30, 60], grip: true }
                : { lean: 4, headTilt: 6, brow: -0.3, armF: [40, 90], armB: [30, 60] };
    out.push({ key: `ct${i}`, at, h: 1.76, face, draw: man(look, pose(f, p, 70 + i)) });
  });
  GUARD_AT.forEach((at, i) => {
    out.push({ key: `gd${i}`, at, h: 1.85, face: [-Math.sign(at[0]) * 0.4, 0, at[2] > 0 ? -1 : 1], draw: man(GUARD, pose(f, { armF: [60, 90], armB: [10, 20], grip: true, brow: -0.2, headTilt: mood === "door" && i < 2 ? -10 : 0 }, 90 + i)) });
  });
  // servants crossing the hall with water jugs (loops), the ruler and his fan bearers far on the dais
  SERVANTS.forEach((look, i) => {
    const k = ((f + i * 170) % 340) / 340;
    const dir = i ? 1 : -1;
    const x = dir * (-5.2 + 10.4 * k);
    out.push({ key: `sv${i}`, at: [x, 0, i ? 3.2 : -13.0], h: i ? 1.32 : 1.7, face: [dir, 0, 0], draw: man(look, pose(f, { walk: 1, step: f / 3.6 + i, armF: [100, 90], armB: [100, 90], grip: true, lean: 4 }, 100 + i)) });
  });
  out.push({ key: "ruler", at: [0, 1.75, DAIS_Z - 1.6], h: 1.8, face: [0.2, 0, 1], draw: man(RULER, pose(f, { kneel: 1, lean: mood === "laugh" ? -8 : 4, headTilt: mood === "awe" ? -6 : 4, brow: mood === "awe" ? 0.7 : 0, mouth: mood === "laugh" ? "smile" : "neutral", armF: [40, 70], armB: [30, 60] }, 110)) });
  [-1, 1].forEach((s, i) =>
    out.push({ key: `fan${i}`, at: [s * 1.6, 1.2, DAIS_Z - 1.2], h: 1.7, face: [-s, 0, 0.4], draw: man(SERVANTS[0], pose(f, { armF: [150 + sn(f, 12, i) * 25, 20], armB: [130 + sn(f, 12, i) * 25, 20], grip: true }, 120 + i)) }),
  );
};

const actorsAt = (f: number, ctx: SceneCtx): Actor[] => {
  const id = sidAt(f);
  const out: Actor[] = [];
  const nT = ctx.talk("narrator");
  const iT = ctx.talk("imam");
  const ghT = ghSpeaks(f) ? nT : 0;
  if (placeOf(f) === "river") {
    // the tale: the Imam waits on the bank, then rides the boat
    const boarded = f >= W.kashtiAayi + 10;
    if (!boarded) out.push({ key: "imamR", at: R_IMAM, h: 1.8, face: f < W.ped ? [0.2, 0, -1] : [1, 0, 0.3], draw: man(IMAM, pose(f, { brow: f > W.kat ? 0.6 : 0.1, armF: [25, 40], armB: [15, 30], headTilt: f > W.takhte ? -4 : 2, look: 0.5, mouth: "neutral" }, 7)) });
    else {
      const sail = io(ck(f, W.kashtiAayi + 10, BACK));
      const k = sail * (BOAT_PATH.length - 1);
      const i = Math.min(BOAT_PATH.length - 2, Math.floor(k));
      const fr = k - i;
      const a = BOAT_PATH[i];
      const b = BOAT_PATH[i + 1];
      const p: V3 = [a[0] + (b[0] - a[0]) * fr, a[1] + (b[1] - a[1]) * fr + Math.sin(f / 17) * 0.04, a[2] + (b[2] - a[2]) * fr];
      out.push({ key: "imamR", at: [p[0], p[1] + 0.1, p[2]], h: 1.8, face: [-0.3, 0, -1], draw: man(IMAM, pose(f, { kneel: 1, brow: 0.4, armF: [30, 40], armB: [20, 40], mouth: "smile", headTilt: -2, lean: 4 }, 7)) });
    }
    return out;
  }
  // DARBAR
  const imamIn = f >= WALK[0];
  const imamAt = imamWalkAt(f);
  crowd(f, out, imamIn ? imamAt : [0, 0, 7]);
  // the arrogant man
  let ghAt: V3 = GH_AT;
  let ghFace: V3 = [-0.4, 0, 1];
  let gp: Partial<MusafirPose> = { brow: -0.5, armF: [60, 40], armB: [40, 40], talk: ghT, mouth: "smile", headTilt: -6 };
  if (id === "s1-hook") {
    const k = io(ck(f, 0, GH_CU1[0]));
    ghAt = [3.4 - 2.0 * k, 0, -3.2 - 1.0 * k];
    ghFace = k < 1 ? [-1, 0, -0.3] : [-0.4, 0, 1];
    gp = { walk: k < 0.98 ? 1 : 0, step: f / 3.4, lean: -6, headTilt: -10, armF: [120 + sn(f, 8) * 25, 30], armB: [110 + sn(f, 9) * 20, 30], mouth: "smile", brow: -0.4, talk: f > W.garaj - 10 ? 0.25 * Math.abs(sn(f, 2.5)) : 0 };
    if (f >= GH_CU1[1]) gp = { ...laughP(f, 0), talk: ghT * 0.7 + 0.2 };
  } else if (id === "s2-lalkar") {
    const point = f < W.saabit ? sn(f, 18) : 0;
    ghFace = f < W.saabit ? [point > 0 ? 1 : -1, 0, 0.4] : [0, 0, -1];
    gp = { armF: f < W.saabit ? [150, 10] : [100 + 30 * Math.abs(sn(f, 6)), 20], armB: [60, 40], lean: f < W.saabit ? -8 : 6, headTilt: -10, brow: -0.7, mouth: "open", talk: ghT, grip: f >= W.saabit };
  } else if (id === "s3-intezaar") {
    // pacing, then laughing at the empty door
    const pace = f < W.dekh ? sn(f, 40) : 0;
    ghAt = [GH_AT[0] + pace * 1.2, 0, GH_AT[2]];
    ghFace = f < W.dekh ? [Math.cos(f / 40) > 0 ? 1 : -1, 0, 0] : f < W.dekh + 90 ? [0, 0, 1] : [0, 0, -1];
    gp = f < W.dekh ? { walk: Math.abs(Math.cos(f / 40)) > 0.3 ? 1 : 0, step: f / 4, armF: [10, 100], armB: [10, 100], grip: true, brow: -0.3, headTilt: 4, mouth: "smile" } : { ...laughP(f, 1), talk: ghT * 0.8 + 0.15 };
  } else if (id === "s4-aamad") {
    ghFace = [-0.6, 0, 1];
    gp = f < W.itni ? { brow: 0.4, mouth: "open", armF: [20, 30], armB: [10, 20], headTilt: -4, lean: -6 } : { brow: -0.6, mouth: "smile", armF: [100, 60], armB: [10, 120], grip: false, headTilt: -12, lean: -8, talk: ghT };
  } else if (id === "s5-nadi") {
    ghFace = [-1, 0, 0.6];
    gp = { brow: 0.2, mouth: "neutral", armF: [10, 110], armB: [10, 110], grip: true, headTilt: -8, lean: -4, look: -0.3 };
  } else if (id === "s6-hansi") {
    ghFace = [-1, 0, 0.6];
    const bend = f < W.paagal ? 1 : 0.3;
    gp = f < W.paagal ? { ...laughP(f, 2, 1.3), lean: 12 + sn(f, 3) * 8, armB: [60, 120] } : { brow: -0.8, mouth: "open", armF: [90 + 10 * bend, 0], armB: [30, 60], lean: -4, headTilt: -10, talk: ghT };
  } else if (id === "s7-jawab") {
    ghFace = [-1, 0, 0.6];
    const shrink = ck(f, W.zameen, W.bina);
    gp = { brow: 0.5 + 0.3 * shrink, mouth: "open", lean: -4 - 6 * shrink, headTilt: -4, armF: [20 - 10 * shrink, 20], armB: [10, 20], look: -0.4 };
  } else {
    ghFace = [-0.4, 0, 0.6];
    gp = { brow: 0.9, mouth: "open", lean: 14, headTilt: 22, armF: [10, 10], armB: [8, 10], sweat: 1, look: -0.6, eyeOpen: 0.8 };
  }
  out.push({ key: "gh", at: ghAt, h: 1.82, face: ghFace, draw: man(GHAMANDI, pose(f, gp, 3)) });
  // the Imam
  if (imamIn) {
    const walking = f < WALK[1] - 4;
    const ip: Partial<MusafirPose> = walking
      ? { walk: 1, step: f / 4.4, lean: 2, armF: [20, 30], armB: [15, 30], brow: 0.2, mouth: "neutral" }
      : id === "s7-jawab" && f >= W.zameen
        ? { armF: [60 + 70 * io(ck(f, W.zameen, W.aasmaan)), 20], armB: [15, 30], brow: 0.4, headTilt: -10 * io(ck(f, W.zameen, W.chaand)), talk: iT, mouth: "neutral" }
        : { armF: [30 + (iT > 0 ? 20 * Math.abs(sn(f, 9)) : 0), 40], armB: [15, 30], brow: 0.2, talk: iT, mouth: id === "s6-hansi" || id === "s9-end" ? "smile" : "neutral" };
    out.push({ key: "imam", at: imamAt, h: 1.8, face: walking ? [0, 0, -1] : [1, 0, -0.6], draw: man(IMAM, pose(f, ip, 7)) });
  }
  return out;
};

// ------------------------------------------------------------------ 3D worlds
const DarbarWorld: React.FC<{ f: number; t: number }> = ({ f, t }) => {
  const door = io(ck(f, W.darwaza, W.darwaza + 30));
  const glow = f < W.darwaza ? 0 : 0.4 + 0.6 * (1 - ck(f, W.darwaza + 60, WALK[1]));
  return (
    <>
      <hemisphereLight args={["#ffd8a8", "#3a2418", 0.55]} />
      <ambientLight intensity={0.22} color="#ffe0c0" />
      <DarbarHall t={t} door={door} doorGlow={glow} lamps={f >= A("s8-sannata") ? 0.85 : 1} />
      {GUARD_AT.map((p, i) => (
        <Spear3D key={i} at={[p[0] + (p[0] > 0 ? -0.32 : 0.32), 0, p[2] + 0.05]} />
      ))}
    </>
  );
};

const RiverWorld: React.FC<{ f: number; t: number }> = ({ f, t }) => {
  const cut = ck(f, W.ped - 4, W.kat + 4);
  const fall = ck(f, W.kat + 4, W.kat + 32);
  const split = ck(f, W.takhte - 6, W.jud + 20);
  const build = ck(f, W.takhte - 2, W.kashtiAayi - 6);
  const sail = ck(f, W.kashtiAayi + 10, BACK);
  return (
    <>
      <hemisphereLight args={["#ffd6b0", "#4a5a3a", 1.1]} />
      <directionalLight position={[-30, 18, -60]} color="#ffc890" intensity={2.4} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} />
      <ambientLight intensity={0.35} color="#ffe8d0" />
      <RiverSet t={t} glow={build > 0 ? 1 : 0.3} />
      <MagicTree at={TREE} t={t} cut={cut} fall={fall} split={split} />
      <MagicBoat at={BOAT_AT} from={BOAT_FROM} t={t} build={build} path={BOAT_PATH} sail={sail} />
      <Palm3D x={-6.5} z={4.5} s={1.1} lean={0.4} t={t} />
      <Palm3D x={-10} z={2.5} s={0.9} lean={-0.3} t={t + 1} />
      <Palm3D x={9} z={5} s={1.2} lean={-0.5} t={t + 2} />
      <Palm3D x={12.5} z={1.5} s={1.0} lean={0.3} t={t + 3} />
    </>
  );
};

const World: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  const t = f / 30;
  const shot = shotAt(f);
  const [focus, range] = focusAt(f);
  const actors = actorsAt(f, ctx);
  const river = placeOf(f) === "river";
  return (
    <>
      <fog attach="fog" args={[river ? "#e8b898" : "#2a1a14", river ? 30 : 26, river ? 220 : 90]} />
      <NightSky dawn={river ? 0.88 : 0} moon={river ? [60, 40, -300] : [-50, 90, -240]} />
      <CameraRig shot={shot} />
      <NightClouds t={t} />
      {river ? <RiverWorld f={f} t={t} /> : <DarbarWorld f={f} t={t} />}
      {actors.map((a) => (
        <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.26} opacity={a.at[1] > 0.3 ? 0 : 0.32} />
      ))}
      <PostFX focus={focus} range={range} bloom={river ? 0.5 : 0.7} saturation={river ? 0.24 : 0.2} contrast={0.12} brightness={river ? 0.03 : 0.05} />
    </>
  );
};

// ------------------------------------------------------------------ 2D layer
const CutOuts: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  if (isCU(f)) return null;
  const cam = shotCamera(shotAt(f), VW, VH);
  const tone = placeOf(f) === "river" ? "brightness(1.02) sepia(0.12)" : "brightness(0.9) sepia(0.1) saturate(1.05)";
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

/** Warm flicker of lamp light on the close-ups. */
const Flicker: React.FC<{ f: number; color: string; side?: "l" | "r"; o?: number }> = ({ f, color, side = "l", o = 0.35 }) => (
  <>
    <defs>
      <radialGradient id={`nh-fl-${side}`} cx={side === "l" ? "0.05" : "0.95"} cy="0.7" r="0.9">
        <stop offset="0" stopColor={color} stopOpacity={o * (0.85 + 0.15 * sn(f, 2.3) + 0.08 * sn(f, 1.1))} />
        <stop offset="1" stopColor={color} stopOpacity={0} />
      </radialGradient>
    </defs>
    <rect width={VW} height={VH} fill={`url(#nh-fl-${side})`} style={{ mixBlendMode: "screen" }} />
  </>
);

const FaceCU: React.FC<{ f: number; a: number; b: number; look: Partial<Look>; p: Partial<FrontPose>; light?: "l" | "r"; warm?: string; seed?: number; push?: number; shake?: number }> = ({
  f,
  a,
  b,
  look,
  p,
  light = "l",
  warm = "#ffa850",
  seed = 3,
  push = 0.2,
  shake = 0,
}) => {
  const k = ck(f, a, b);
  const s = 1.7 + push * io(k);
  return (
    <>
      <g transform={`translate(${VW / 2 + sn(f, 46) * 12 + sn(f, 1.9) * shake} ${1560 + sn(f, 53) * 6 + sn(f, 1.4) * shake})`}>
        <MusafirFront x={0} y={0} s={s} look={look} pose={{ t: f / 30, eyeOpen: blink(f, seed), ...p }} light={light} />
      </g>
      <Flicker f={f} color={warm} side={light} o={0.32} />
    </>
  );
};

/** Macro: a tall candle in a brass holder melting, wax runs, the flame bends (time passing). */
const CandleCU: React.FC<{ f: number; a: number; b: number }> = ({ f, a, b }) => {
  const k = ck(f, a, b);
  const top = 760 + 260 * k; // the candle gets shorter
  const fl = 1 + 0.12 * sn(f, 1.3) + 0.07 * sn(f, 0.7);
  return (
    <g>
      <rect width={VW} height={VH} fill="#1a0e08" />
      <defs>
        <radialGradient id="nh-cg" cx="0.5" cy="0.36" r="0.6">
          <stop offset="0" stopColor="#ffb860" stopOpacity={0.55 * fl} />
          <stop offset="1" stopColor="#1a0e08" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="nh-wax" x1="0" x2="1">
          <stop offset="0" stopColor="#d8c49a" />
          <stop offset="0.5" stopColor="#fff2d0" />
          <stop offset="1" stopColor="#c8b088" />
        </linearGradient>
      </defs>
      <rect width={VW} height={VH} fill="url(#nh-cg)" />
      {/* blurred second candle + chandelier glints behind */}
      <g opacity={0.45} style={{ filter: "blur(14px)" }}>
        <rect x={180} y={top + 120} width={90} height={1300} fill="#e8d8b0" />
        <circle cx={225} cy={top + 80} r={40} fill="#ffc870" />
        <circle cx={880} cy={420} r={60} fill="#ffd890" />
        <circle cx={760} cy={300} r={30} fill="#ffd890" />
      </g>
      <rect x={440} y={top} width={200} height={1500 - top} fill="url(#nh-wax)" />
      {/* wax drips */}
      {[0, 1, 2].map((i) => {
        const d = ck(f, a + i * 10, b);
        return <path key={i} d={`M ${460 + i * 70} ${top + 6} q 12 ${40 + 160 * d} 0 ${60 + 260 * d}`} stroke="#f6e6c0" strokeWidth={18} strokeLinecap="round" fill="none" />;
      })}
      <ellipse cx={540} cy={top} rx={100} ry={22} fill="#f4e2b8" />
      <path d={`M 540 ${top} l 0 -30`} stroke="#2a1a10" strokeWidth={6} />
      <g transform={`translate(540 ${top - 30}) scale(${fl} ${fl * (1 + 0.1 * sn(f, 0.9))}) rotate(${sn(f, 6) * 6})`}>
        <path d="M 0 -150 C 40 -80 50 -20 0 10 C -50 -20 -40 -80 0 -150 Z" fill="#ffb040" opacity={0.9} />
        <path d="M 0 -100 C 22 -60 26 -20 0 0 C -26 -20 -22 -60 0 -100 Z" fill="#fff4c0" />
      </g>
      {/* brass holder */}
      <path d="M 300 1500 Q 540 1440 780 1500 L 820 1620 Q 540 1700 260 1620 Z" fill="#b8862a" />
      <ellipse cx={540} cy={1500} rx={240} ry={40} fill="#d8a840" />
    </g>
  );
};

/** Expanding water rings + a soft flash: into the fountain, and back out of the tale. */
const Ripple: React.FC<{ f: number; at: number; out?: boolean }> = ({ f, at, out = false }) => {
  const k = ck(f, at - 14, at + 16);
  if (k <= 0 || k >= 1) return null;
  return (
    <g>
      {[0, 1, 2, 3].map((i) => {
        const r = (k * 1.4 - i * 0.18) * 1100;
        return r > 0 ? <ellipse key={i} cx={VW / 2} cy={VH * 0.55} rx={r} ry={r * 0.55} fill="none" stroke={out ? "#ffe6a8" : "#cfeaff"} strokeWidth={14 - i * 2} opacity={0.6 * (1 - k)} /> : null;
      })}
      <rect width={VW} height={VH} fill={out ? "#fff0c8" : "#e8f6ff"} opacity={0.85 * Math.sin(Math.PI * k)} />
    </g>
  );
};

/** The tale's golden "imagined" frame: warm vignette, drifting sparkles. */
const TaleFrame: React.FC<{ f: number }> = ({ f }) => (
  <g>
    <defs>
      <radialGradient id="nh-tale" cx="0.5" cy="0.5" r="0.75">
        <stop offset="0.62" stopColor="#ffd890" stopOpacity={0} />
        <stop offset="1" stopColor="#c87a2a" stopOpacity={0.55} />
      </radialGradient>
    </defs>
    <rect width={VW} height={VH} fill="url(#nh-tale)" />
    {Array.from({ length: 26 }, (_, i) => {
      const life = (f / (90 + (i % 5) * 14) + i * 0.137) % 1;
      const x = ((i * 397) % VW) + sn(f, 23, i) * 40;
      const y = VH * 0.9 - life * VH * 0.8;
      return <circle key={i} cx={x} cy={y} r={3 + (i % 3) * 2} fill="#fff0b0" opacity={0.75 * Math.sin(Math.PI * life)} />;
    })}
    {/* birds over the river */}
    {Array.from({ length: 5 }, (_, i) => {
      const k = ((f - DIVE[1]) / 260 + i * 0.13) % 1;
      const x = -100 + k * (VW + 200);
      const y = 380 + i * 46 + sn(f, 20, i) * 20;
      const w = sn(f, 2.2, i * 2) * 14;
      return <path key={`b${i}`} d={`M ${x - 22} ${y - w} Q ${x - 10} ${y - 6} ${x} ${y} Q ${x + 10} ${y - 6} ${x + 22} ${y - w}`} stroke="#3a2a2a" strokeWidth={4} fill="none" />;
    })}
  </g>
);

const nod = (f: number, at: number[]) => at.reduce((s, n) => s + Math.max(0, Math.sin(Math.PI * ck(f, n, n + 14))), 0);

const Picture: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  const id = sidAt(f);
  const t = f / 30;
  const iT = ctx.talk("imam");
  const nT = ctx.talk("narrator");
  const ghT = ghSpeaks(f) ? nT : 0;
  const river = placeOf(f) === "river";
  const low = !isCU(f) && !river && shotAt(f).pos[1] < 0.9;
  return (
    <>
      <defs>
        <filter id="nh-blur">
          <feGaussianBlur stdDeviation={18} />
        </filter>
      </defs>
      <CutOuts f={f} ctx={ctx} />
      {isCU(f) && !inR(f, CANDLE) && <rect width={VW} height={VH} fill="#120a08" opacity={0.4} />}
      {inR(f, CANDLE) && <CandleCU f={f} a={CANDLE[0]} b={CANDLE[1]} />}
      {inR(f, GH_CU1) && <FaceCU f={f} a={GH_CU1[0]} b={GH_CU1[1]} look={GHAMANDI} light="r" push={0.35} p={{ brow: -0.6 + 0.4 * Math.abs(sn(f, 9)), lookX: 0.15, lookY: -0.1, tilt: -6 + sn(f, 6) * 6, turn: 0.2, mouth: "smile", talk: ghT, wide: f > W.darr ? 0.3 : 0 }} />}
      {inR(f, IMAM_CU1) && <FaceCU f={f} a={IMAM_CU1[0]} b={IMAM_CU1[1]} look={IMAM} seed={7} light="l" warm="#ffc070" p={{ brow: 0.25, lookX: 0.35, lookY: 0.05, tilt: 3 + sn(f, 30) * 2, turn: 0.2, mouth: "smile", talk: iT }} />}
      {inR(f, GH_CU3) && <FaceCU f={f} a={GH_CU3[0]} b={GH_CU3[1]} look={GHAMANDI} light="r" push={0.3} shake={f > W.namumkin - 6 ? 6 : 0} p={{ brow: f < W.namumkin ? 0.6 : -0.9, wide: f < W.namumkin ? 0.5 : 0.2, lookX: -0.35, lookY: 0, tilt: -4 + sn(f, 5) * 5, turn: -0.2, mouth: "open", talk: ghT }} />}
      {inR(f, IMAM_CU2) && <FaceCU f={f} a={IMAM_CU2[0]} b={IMAM_CU2[1]} look={IMAM} seed={7} light="l" warm="#ffc070" push={0.3} p={{ brow: 0.3, lookX: 0.4, lookY: 0.0, tilt: 2 + 6 * nod(f, [W.ekChhoti + 40]), turn: 0.25, mouth: "neutral", talk: iT }} />}
      {inR(f, GH_CU4) && <FaceCU f={f} a={GH_CU4[0]} b={GH_CU4[1]} look={GHAMANDI} light="r" warm="#8aa0ff" push={0.4} p={{ brow: 0.9, wide: 0.7 - 0.5 * ck(f, W.jaal, W.jaal + 30), lookX: -0.4 + 0.5 * Math.round(sn(f, 9) * 0.6) * (f < W.jaal ? 1 : 0), lookY: f > W.jaal ? 0.6 : 0, tilt: f > W.jaal ? 10 : 0, turn: -0.2, mouth: "open", talk: 0 }} />}
      {inR(f, IMAM_CU3) && <FaceCU f={f} a={IMAM_CU3[0]} b={IMAM_CU3[1]} look={IMAM} seed={7} light="l" warm="#ffd090" push={0.15} p={{ brow: 0.35, lookX: 0.1, lookY: -0.05, tilt: 3 + sn(f, 40) * 2, turn: 0.05, mouth: "smile" }} />}
      {/* sweat drop on his CU */}
      {inR(f, GH_CU4) && <path d={`M 690 ${1150 + 160 * ck(f, GH_CU4[0] + 20, GH_CU4[1])} q 14 22 0 34 q -14 -12 0 -34 Z`} fill="#d8f0ff" opacity={0.85} />}
      {/* air: dust in the lamp light; moonbeam from the skylight */}
      {!isCU(f) && !river && (
        <g style={{ mixBlendMode: "screen" }}>
          <DustMotes t={t} x={0} y={200} w={VW} h={1500} n={26} o={0.38} />
          {id === "s7-jawab" && f >= W.bina && <path d={`M ${VW * 0.2} 0 L ${VW * 0.62} 0 L ${VW * 0.78} ${VH} L ${VW * 0.02} ${VH} Z`} fill="#b8ccff" opacity={0.16 + 0.04 * sn(f, 20)} />}
        </g>
      )}
      {river && <TaleFrame f={f} />}
      {/* a soft dark cushion / column base near the lens on low shots */}
      {low && (
        <g filter="url(#nh-blur)" opacity={0.6}>
          <path d={`M ${VW - 330 + sn(f, 40) * 10} ${VH} Q ${VW - 260} ${VH - 200} ${VW - 120} ${VH - 180} Q ${VW + 40} ${VH - 150} ${VW + 60} ${VH} Z`} fill="#5a1e24" />
          <path d={`M -60 ${VH} Q -20 ${VH - 130} 120 ${VH - 120} Q 220 ${VH - 90} 240 ${VH} Z`} fill="#3a2418" />
        </g>
      )}
      <Ripple f={f} at={DIVE[1]} />
      <Ripple f={f} at={BACK} out />
      {/* soft dark dip on every cut (0.5 s) */}
      {CUTS.map((c) => (f > c - 8 && f < c + 8 ? <rect key={c} width={VW} height={VH} fill="#0a0608" opacity={0.55 * (1 - Math.abs(f - c) / 8)} /> : null))}
    </>
  );
};

// ------------------------------------------------------------------ overlay
const textStyle = (size: number): React.CSSProperties => ({
  fontFamily: "Inter, 'DejaVu Sans', sans-serif",
  fontWeight: 900,
  fontSize: size,
  color: "#ffd25a",
  textAlign: "center",
  WebkitTextStroke: `${Math.round(size / 9)}px #1a1208`,
  paintOrder: "stroke fill",
  textShadow: "0 8px 18px rgba(0,0,0,0.45)",
});
const END = A("s9-end");
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const q0 = GH_CU1[0];
  const q1 = B("s1-hook");
  return (
    <AbsoluteFill>
      {f >= q0 && f < q1 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 250, opacity: interpolate(f, [q0, q0 + 8, q1 - 8, q1], [0, 1, 1, 0]) }}>
          <div style={textStyle(116)}>{tr(lang, { ur: "Imam darr gaya?", en: "Is the Imam scared?" })}</div>
        </AbsoluteFill>
      )}
      {f >= END && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 260, opacity: Math.min(1, (f - END) / 10) }}>
          <div style={{ ...textStyle(100), maxWidth: 940, lineHeight: 1.1 }}>{tr(lang, { ur: "Har cheez ka koi banane wala hai.", en: "Everything has a Maker." })}</div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (nominal frames, real CC0 recordings)
const s = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const SFX: FilmVisuals["sfx"] = [
  s("crowd-murmur.mp3", 0, 0.3, W.dekh),
  s("fire-crackle.mp3", 0, 0.12, DIVE[0]),
  s("boom.mp3", 0, 0.35),
  s("heartbeat.mp3", GH_CU1[0], 0.25, B("s1-hook")),
  s("crowd-gasps.mp3", W.saabit + 30, 0.25),
  s("heartbeat-slow.mp3", W.imamName, 0.3, B("s2-lalkar")),
  s("whisper.mp3", W.log - 10, 0.35, W.dekh + 20),
  s("crowd-laugh.mp3", W.dekh + 70, 0.22),
  s("rumble.mp3", W.tabhi - 6, 0.25),
  s("door.mp3", W.darwaza - 4, 0.6),
  s("boom.mp3", W.darwaza + 2, 0.3),
  s("crowd-gasps.mp3", W.darwaza + 24, 0.35),
  s("crowd-murmur.mp3", W.darwaza + 40, 0.18, B("s4-aamad")),
  s("splash.mp3", DIVE[1] - 10, 0.45),
  s("river.mp3", DIVE[1], 0.3, BACK),
  s("birds.mp3", DIVE[1] + 10, 0.22, BACK),
  s("magic-shimmer.mp3", W.ped - 6, 0.45),
  s("tree-fall.mp3", W.kat + 2, 0.55),
  s("magic-shimmer.mp3", W.takhte - 4, 0.45),
  s("wood-knock.mp3", W.takhte + 30, 0.4),
  s("wood-knock.mp3", W.jud - 10, 0.4),
  s("boat-creak.mp3", W.kashtiAayi + 10, 0.4, BACK),
  s("splash.mp3", BACK - 8, 0.4),
  s("crowd-laugh.mp3", W.laugh + 30, 0.4),
  s("crowd-murmur.mp3", W.paagal, 0.15, W.namumkin + 20),
  s("boom.mp3", W.namumkin, 0.25),
  s("heartbeat-slow.mp3", A("s7-jawab"), 0.25, W.zameen),
  s("wings.mp3", W.aasmaan - 20, 0.25),
  s("breeze.mp3", W.aasmaan, 0.25, W.bina + 30),
  s("boom.mp3", W.bina + 50, 0.3),
  s("heartbeat.mp3", A("s8-sannata"), 0.3, B("s8-sannata")),
  s("fire-crackle.mp3", A("s8-sannata"), 0.12, B("s9-end")),
];

// ------------------------------------------------------------------ scenes
const scene = (id: Sid): SceneVisual => ({
  nominal: [A(id), B(id)],
  beats: [0, 1, 2, 3].map((i) => L[`${id}#${i}`]).filter((x): x is number => x !== undefined),
  world: (f, ctx) => <World f={f} ctx={ctx} />,
  render: (f, ctx) => <Picture f={f} ctx={ctx} />,
});

// ------------------------------------------------------------------ cover (creative suspense cover, skill new-film 3c)
// "KASHTI KHUD BAN GAYI?": top (cold) = the man who laughs, bottom (warm gold) = the planks snapping into a boat.
// Both halves use the film's OWN world + people (same look). No Imam face anywhere (he is not shown at all).
const THUMB_F = { top: W.paagal + 70, bottom: W.jud + 10 };
const ThumbTop: React.FC = () => {
  const f = THUMB_F.top;
  const shot: Shot = { pos: [-0.5, 2.1, -1.2], at: [1.4, 1.6, -6.2], fov: 46 };
  return (
    <AbsoluteFill style={{ background: "#0a0a14" }}>
      <World3D w={VW} h={VH}>
        <fog attach="fog" args={["#2a1a14", 26, 90]} />
        <NightSky dawn={0} moon={[-50, 90, -240]} />
        <CameraRig shot={shot} />
        <DarbarWorld f={f} t={f / 30} />
        <PostFX focus={[0, 0, -40]} range={2} bloom={0.7} saturation={0.2} contrast={0.14} brightness={0.03} />
      </World3D>
      <svg width={VW} height={VH} viewBox={`0 0 ${VW} ${VH}`} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <radialGradient id="nt-blue" cx="0.5" cy="0.45" r="0.6">
            <stop offset="0" stopColor="#7a98ff" stopOpacity={0.5} />
            <stop offset="1" stopColor="#7a98ff" stopOpacity={0} />
          </radialGradient>
        </defs>
        <rect width={VW} height={VH} fill="#16286e" opacity={0.5} style={{ mixBlendMode: "multiply" }} />
        <rect width={VW} height={VH} fill="url(#nt-blue)" style={{ mixBlendMode: "screen" }} />
        <g transform="translate(540 1190)" style={{ filter: "brightness(1.22) saturate(1.18) contrast(1.05)" }}>
          <MusafirFront
            x={0}
            y={0}
            s={1.95}
            look={GHAMANDI}
            pose={{ t: f / 30, eyeOpen: 0.28, brow: 0.5, wide: 0, lookX: 0, lookY: 0, tilt: -10, turn: -0.1, mouth: "laugh", talk: 0 }}
            light="r"
          />
        </g>
      </svg>
    </AbsoluteFill>
  );
};
const ThumbBottom: React.FC = () => {
  const f = THUMB_F.bottom;
  const shot: Shot = { pos: [2.0, 1.4, -3.2], at: [0.5, 0.7, 0.2], fov: 50 };
  return (
    <AbsoluteFill style={{ background: "#c08850" }}>
      <World3D w={VW} h={VH}>
        <fog attach="fog" args={["#e8b898", 30, 220]} />
        <NightSky dawn={0.88} moon={[60, 40, -300]} />
        <CameraRig shot={shot} />
        <RiverWorld f={f} t={f / 30} />
        <PostFX focus={[0.5, 0.8, 0.2]} range={9} bloom={0.6} saturation={0.26} contrast={0.12} brightness={0.03} />
      </World3D>
      <svg width={VW} height={VH} viewBox={`0 0 ${VW} ${VH}`} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <radialGradient id="nt-gold" cx="0.5" cy="0.5" r="0.55">
            <stop offset="0" stopColor="#ffc050" stopOpacity={0.3} />
            <stop offset="1" stopColor="#ffd070" stopOpacity={0} />
          </radialGradient>
        </defs>
        <rect width={VW} height={VH} fill="#ff9a2a" opacity={0.3} style={{ mixBlendMode: "overlay" }} />
        <rect width={VW} height={VH} fill="url(#nt-gold)" style={{ mixBlendMode: "screen" }} />
        {/* golden light rays from the boat */}
        <g style={{ mixBlendMode: "screen" }} opacity={0.4}>
          {Array.from({ length: 9 }, (_, i) => {
            const a = ((i - 4) * 17 - 90) * (Math.PI / 180);
            const a2 = a + 0.07;
            return <path key={i} d={`M 420 1050 L ${420 + Math.cos(a) * 1700} ${1050 + Math.sin(a) * 1700} L ${420 + Math.cos(a2) * 1700} ${1050 + Math.sin(a2) * 1700} Z`} fill="#ffe08a" opacity={0.35} />;
          })}
        </g>
      </svg>
    </AbsoluteFill>
  );
};
type CoverText = { label: [string, string]; lines: [string[], string[]]; ribbon: [string, string] };
const mkCover = (t: CoverText): React.FC<{ lang: Lang }> => ({ lang }) => {
  const i = lang === "en" ? 1 : 0;
  return (
    <HighCtrThumb
      top={<ThumbTop />}
      bottom={<ThumbBottom />}
      topShift={0}
      bottomShift={-470}
      label={t.label[i]}
      lines={t.lines[i]}
      colors={["#ffd83a", "#ffffff"]}
      ribbon={t.ribbon[i]}
      charW={0.7}
    />
  );
};
const RIB: [string, string] = ["Mashhoor waqia", "Famous story"];
/** Three text options (owner, 2026-12-17: "text aisa ho ki CTR high ho"): stake + shock, quote + one word, the debate question. */
const COVERS = [
  mkCover({ label: ["IMAM DER SE AAYE\u2026", "THE IMAM WAS LATE\u2026"], lines: [["EK KASHTI\u2026", "NASTIK CHUP?!"], ["ONE BOAT\u2026", "ATHEIST SILENT?!"]], ribbon: RIB }),
  mkCover({ label: ["KASHTI KHUD BAN GAYI?", "THE BOAT BUILT ITSELF?"], lines: [["NASTIK BOLA:", "NAMUMKIN!"], ["THE ATHEIST:", "IMPOSSIBLE!"]], ribbon: RIB }),
  mkCover({ label: ["IMAM KA 1 SAWAAL", "THE IMAM'S 1 QUESTION"], lines: [["DUNIYA KHUD", "BAN GAYI?!"], ["THE WORLD BUILT", "ITSELF?!"]], ribbon: RIB }),
];

export const nastikHaarVisuals: FilmVisuals = {
  scenes: Object.fromEntries(SIDS.map((id) => [id, scene(id)])),
  sfx: SFX,
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
  // thumbnails[0] replaces the default frame cover (thumb-<id>)
  thumbnails: COVERS,
};
