// Ek Dubki (ek-dubki): Sahih Muslim 2807. Hybrid 3D, three places, tasawwur (imagination):
//  - the feast hall (FeastHall): the rich man's life, golden afternoon, gold cups, servants fanning;
//  - the rain hut (RainHut): the poor man's life, a leaking roof, an empty bowl;
//  - the plain of Qiyamat (SaltPlain + DubkiSky + NearSun): white cracked salt under a black-indigo sky and a huge pale
//    sun brought near, far rows of waiting people; a red rift glows at the left (x < 0), a gold-white rift at the right.
// The Fire and Jannat are never shown: only their light, and one column of light (DipColumn) that closes over each
// man for one second. After it the rich man kneels in ash-grey clothes (all his luxury forgotten); the poor man stands
// straight in white (all his pain forgotten). Every line has its own picture: the luxury / hardship "memory panes"
// float around him on "Poocha jayega", his face says the answer, the panes crack to ash / turn to petals.
// Islamic rules: no Prophet, angel or Companion is shown in any form ("Rasoolullah ﷺ ne bataya" = a Hadith badge);
// nothing graphic: light and ash only; dialogue only from the Hadith (spoken by the narrator).
// Nominal frames = the Urdu voice (EkDubkiClock.ts); `P(id, line, frac)` = a point inside a spoken line.

import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx, type SceneVisual } from "../film/types";
import { useAmiriQuran } from "../film/Tilawat";
import { blink, VH, VW } from "../kit";
import { DustMotes } from "../library/Courtyard";
import { BASE_POSE, Musafir, type Look, type MusafirPose } from "../Musafir";
import { MusafirFront, type FrontPose } from "../FrontFace";
import { makeFace } from "../faces";
import { Blob, CameraRig, moveShot, PostFX, project, shotCamera, World3D, type Shot, type V3 } from "../../three-d/library/World3D";
import {
  DipColumn,
  DubkiSky,
  FeastHall,
  FIRE_X,
  HOST_AT,
  HUT_MAN,
  JANNAT_X,
  NearSun,
  RainHut,
  Rift,
  SaltPlain,
  WaitingRows,
} from "../../three-d/library/Dubki3D";
import { L, R } from "./EkDubkiClock";
import TIMING from "../../../public/voice/ek-dubki/timing.json";

type Sid = keyof typeof R;
const SIDS = Object.keys(R) as Sid[];
const sidAt = (f: number): Sid => SIDS.find((k) => f >= R[k][0] && f < R[k][1]) ?? SIDS[SIDS.length - 1];
const A = (id: Sid) => R[id][0];
const B = (id: Sid) => R[id][1];
const LN = (id: Sid, i: number) => L[`${id}#${i}`] ?? A(id);
const LEN = (id: Sid, i: number) =>
  Math.round(((TIMING.lines as Record<string, { seconds: number }>)[`${id}#${i}`]?.seconds ?? 2) * 30);
const P = (id: Sid, i: number, k: number) => LN(id, i) + Math.round(LEN(id, i) * k);
const ck = (f: number, a: number, b: number) => Math.max(0, Math.min(1, (f - a) / Math.max(1, b - a)));
const io = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const oc = (k: number) => 1 - Math.pow(1 - k, 3);
const sn = (f: number, p: number, ph = 0) => Math.sin(f / p + ph);
const inR = (f: number, a: number, b: number) => f >= a && f < b;
const sh = (pos: V3, at: V3, fov = 42): Shot => ({ pos, at, fov });
const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

// ------------------------------------------------------------------ the beats (on the narrator's words, Urdu word times)
const T = {
  dipScene: LN("s2-ameer", 1) - 5, // the dip shots start just before "Use aag mein…"
  dipSceneB: LN("s4-gareeb", 1) - 5, // and "Use jannat mein…"
  flash: P("s1-hook", 0, 0.45), // "…aur ek second mein" (the film's one flash)
  hookCu: P("s1-hook", 0, 0.7), // "sab bhool gaya. Kaise?"
  aishWala: P("s2-ameer", 0, 0.45), // "duniya ka sabse aish wala jahannami laaya jayega"
  dipA0: P("s2-ameer", 1, 0.3), // "ek dubki" (the light rises)
  dipA1: P("s2-ameer", 1, 0.62),
  dipA2: P("s2-ameer", 1, 1.0) + 4,
  poochA: LN("s2-ameer", 2), // "Poocha jayega: kabhi aaram dekha?"
  qasamA: LN("s2-ameer", 3), // "Kahega: Nahi, Allah ki qasam… kabhi nahi!"
  bhulaA: LN("s2-ameer", 4), // "Saari aish… ek dubki ne bhula di."
  crackA: P("s2-ameer", 4, 0.45),
  plain4: P("s4-gareeb", 0, 0.5), // "…sabse dukhi jannati laaya jayega"
  dipB0: P("s4-gareeb", 1, 0.3),
  dipB1: P("s4-gareeb", 1, 0.62),
  dipB2: P("s4-gareeb", 1, 1.0) + 4,
  poochB: LN("s4-gareeb", 2),
  qasamB: LN("s4-gareeb", 3),
  mitaB: LN("s4-gareeb", 4),
  petalB: P("s4-gareeb", 4, 0.45),
  sawal: LN("s6-sawal", 0),
};
const END = LN("s6-sawal", 0) + LEN("s6-sawal", 0) + 2;

// ------------------------------------------------------------------ the two men (faceKeys in films/LOOKS-LOG.md)
const RICH_FACE: Partial<Look> = {
  ...makeFace(7001, { age: 0.5 }),
  jaw: "heavy",
  beardStyle: "boxed",
  lid: 0.35,
  browStyle: "straight",
  faceWidth: 1.1,
  cheeks: "flat",
};
const RICH: Partial<Look> = {
  ...RICH_FACE,
  robe: "#1d3a8a",
  robeShade: "#142a66",
  vest: "#d8a838",
  sash: "#a81a2a",
  headwear: "turban",
  turban: "#f0e0b8",
  turbanShade: "#d0b47a",
  build: 1.16,
  height: 1.02,
};
const RICH_ASH: Partial<Look> = {
  ...RICH,
  robe: "#7a7470",
  robeShade: "#55504c",
  vest: "#5e5854",
  sash: "#4a4440",
  turban: "#8a8480",
  turbanShade: "#68625e",
  skin: "#a88a74",
  skinShade: "#7a6454",
  // terror: the proud heavy lids open wide
  lid: 0,
  eyes: 1.22,
  pupilSize: 0.7,
};
const POOR_FACE: Partial<Look> = {
  ...makeFace(7002, { age: 0.42 }),
  jaw: "narrow",
  cheeks: "hollow",
  beardStyle: "short",
  faceWidth: 0.9,
  eyeShape: "heavy",
};
const POOR: Partial<Look> = {
  ...POOR_FACE,
  robe: "#6e5a44",
  robeShade: "#54442f",
  sash: "#3e3226",
  shoulderCloth: "#8a7458",
  headwear: "cap",
  turban: "#8a7a64",
  turbanShade: "#6a5c48",
  build: 0.85,
  height: 0.98,
  stoop: 6,
};
const POOR_WHITE: Partial<Look> = {
  ...POOR,
  robe: "#f8f4ea",
  robeShade: "#d8d2c2",
  sash: "#2f8a4a",
  vest: "#d8b860",
  shoulderCloth: undefined,
  turban: "#fbf8f0",
  turbanShade: "#ddd6c8",
  stoop: 0,
};
const SERVANT = (seed: number, robe: string): Partial<Look> => ({
  ...makeFace(seed, { age: 0.3 }),
  robe,
  robeShade: "#c8bca4",
  sash: "#a81a2a",
  headwear: "cap",
  turban: "#a81a2a",
  turbanShade: "#7a1420",
  build: 0.95,
});
const SERV1 = SERVANT(7003, "#efe6d2");
const SERV2 = SERVANT(7004, "#e6dcc4");

// ------------------------------------------------------------------ staging (metres; on the plain the red rift is at x = FIRE_X)
type Place = "hall" | "hut" | "plain";
const RICH_DIP: V3 = [FIRE_X + 2.4, 0, -2];
const POOR_DIP: V3 = [JANNAT_X - 2.4, 0, -2];
const SERV_AT: V3[] = [
  [-0.85, 0, -9.7],
  [0.9, 0, -9.65],
];
const flashFwd = (f: number) => inR(f, T.flash, A("s2-ameer")); // the hook's flash-forward on the plain
const richAt = (f: number): V3 => {
  if (flashFwd(f)) return RICH_DIP;
  if (f < A("s2-ameer")) return HOST_AT;
  if (f < T.aishWala) return [3, 0, -0.5];
  if (f < T.dipScene) return lerp3([3, 0, -0.5], RICH_DIP, io(ck(f, T.aishWala, T.dipScene + 6)));
  return RICH_DIP;
};
const poorAt = (f: number): V3 => {
  if (f < T.plain4) return HUT_MAN;
  if (f < T.dipSceneB + 8) return lerp3([1.2, 0, -0.6], POOR_DIP, oc(ck(f, T.plain4, T.dipSceneB + 8)));
  return POOR_DIP;
};
const richAsh = (f: number) => flashFwd(f) || f >= T.dipA1;
const poorWhite = (f: number) => f >= T.dipB1;
const colA = (f: number) =>
  f < T.dipA0 || f > T.dipA2 + 10 ? 0 : f < T.dipA1 ? oc(ck(f, T.dipA0, T.dipA1)) : 1 - io(ck(f, T.dipA1 + 2, T.dipA2 + 10));
const colB = (f: number) =>
  f < T.dipB0 || f > T.dipB2 + 10 ? 0 : f < T.dipB1 ? oc(ck(f, T.dipB0, T.dipB1)) : 1 - io(ck(f, T.dipB1 + 2, T.dipB2 + 10));

// ------------------------------------------------------------------ shots
type Kind = "w" | "cu";
type Seg = {
  a: number;
  b: number;
  kind: Kind;
  place: Place;
  s0: Shot;
  s1: Shot;
  hero?: number;
  follow?: "rich" | "poor"; // s0/s1 = offsets from that man
  who?: "rich" | "poor"; // whose face (close-ups)
};
const CU_RICH = sh([RICH_DIP[0] + 2.6, 1.6, 1.2], [FIRE_X - 2, 2.2, -5], 40);
const CU_POOR = sh([POOR_DIP[0] - 2.6, 1.6, 1.2], [JANNAT_X + 2, 2.6, -5], 40);
const SEGS: Seg[] = [
  // s1: down the long feast table to him on his cushions, lifting his gold cup, servants fanning
  { a: 0, b: T.flash, kind: "w", place: "hall", s0: sh([1.3, 1.55, 0.6], [0, 1.2, -8.6], 38), s1: sh([0.8, 1.35, -3.6], [0, 1.2, -8.8], 40), hero: 330 },
  // ... FLASH: the same man on a white salt plain, in ash-grey, the red glow behind him (flash-forward)
  { a: T.flash, b: T.hookCu, kind: "w", place: "plain", s0: sh([RICH_DIP[0] + 2.2, 0.9, 1.8], [RICH_DIP[0], 1.0, -2], 44), s1: sh([RICH_DIP[0] + 1.7, 0.95, 0.9], [RICH_DIP[0], 1.05, -2], 40), hero: 340 },
  // ... his face: "sab bhool gaya. Kaise?"
  { a: T.hookCu, b: B("s1-hook"), kind: "cu", place: "plain", who: "rich", s0: CU_RICH, s1: CU_RICH },
  // s2: crane down from the huge pale sun onto the plain of Qiyamat; the Hadith badge
  { a: A("s2-ameer"), b: T.aishWala, kind: "w", place: "plain", s0: sh([0, 46, 34], [0, 40, -300], 62), s1: sh([2.4, 2.6, 8.5], [0, 1.3, -6], 50), hero: 170 },
  // ... low, beside him: the proud man in blue silk and gold dragged towards the red glow
  { a: T.aishWala, b: T.dipScene, kind: "w", place: "plain", follow: "rich", s0: sh([1.6, 0.8, 3.4], [-0.9, 1.15, -1.2], 48), s1: sh([1.3, 0.85, 3.0], [-1.0, 1.2, -1.3], 46), hero: 300 },
  // s3: the column of red light closes over him for one second; he falls out of it kneeling, ash-grey
  { a: T.dipScene, b: T.poochA, kind: "w", place: "plain", s0: sh([RICH_DIP[0] + 4, 1.4, 4.2], [RICH_DIP[0] - 0.5, 2.6, -2.5], 46), s1: sh([RICH_DIP[0] + 3.4, 1.3, 3.4], [RICH_DIP[0] - 0.3, 2.0, -2.2], 44), hero: 300 },
  // ... "kabhi aaram dekha?": the gold memory panes of his life float around him
  { a: T.poochA, b: T.qasamA, kind: "w", place: "plain", s0: sh([RICH_DIP[0] + 2.3, 1.0, 1.5], [RICH_DIP[0], 1.15, -2], 42), s1: sh([RICH_DIP[0] + 1.9, 1.0, 0.9], [RICH_DIP[0], 1.15, -2], 38), hero: 360 },
  // ... his face: "Nahi, Allah ki qasam… kabhi nahi!"
  { a: T.qasamA, b: T.bhulaA, kind: "cu", place: "plain", who: "rich", s0: CU_RICH, s1: CU_RICH },
  // ... the panes crack and fall as ash; pull back and up: one small grey man by the red glow
  { a: T.bhulaA, b: B("s2-ameer"), kind: "w", place: "plain", s0: sh([RICH_DIP[0] + 1.9, 1.0, 0.9], [RICH_DIP[0], 1.2, -2], 40), s1: sh([RICH_DIP[0] + 4.6, 4.6, 6.4], [RICH_DIP[0], 0.8, -2], 48), hero: 240 },
  // s4: a leaking mud hut on a grey morning; the poor man on his mat by an empty bowl
  { a: A("s4-gareeb"), b: T.plain4, kind: "w", place: "hut", s0: sh([2.2, 1.35, 2.2], [0.0, 0.75, -1.4], 46), s1: sh([1.8, 1.2, 1.5], [0.1, 0.7, -1.3], 42), hero: 120 },
  // ... the same man limping over the salt towards the gold glow
  { a: T.plain4, b: T.dipSceneB, kind: "w", place: "plain", follow: "poor", s0: sh([-1.6, 0.8, 3.4], [0.9, 1.15, -1.2], 48), s1: sh([-1.3, 0.85, 3.0], [1.0, 1.2, -1.3], 46), hero: 300 },
  // s5: the column of gold light closes over him; he comes out standing straight, in white
  { a: T.dipSceneB, b: T.poochB, kind: "w", place: "plain", s0: sh([POOR_DIP[0] - 4, 1.4, 4.2], [POOR_DIP[0] + 0.5, 2.6, -2.5], 46), s1: sh([POOR_DIP[0] - 3.4, 1.3, 3.4], [POOR_DIP[0] + 0.3, 2.0, -2.2], 44), hero: 300 },
  // ... "kabhi takleef dekhi?": the grey panes of his hardship
  { a: T.poochB, b: T.qasamB, kind: "w", place: "plain", s0: sh([POOR_DIP[0] - 2.3, 1.15, 1.5], [POOR_DIP[0], 1.3, -2], 42), s1: sh([POOR_DIP[0] - 1.9, 1.15, 0.9], [POOR_DIP[0], 1.3, -2], 38), hero: 360 },
  // ... his face: amazed, smiling, a tear
  { a: T.qasamB, b: T.mitaB, kind: "cu", place: "plain", who: "poor", s0: CU_POOR, s1: CU_POOR },
  // ... the panes turn to gold petals; pull back and up
  { a: T.mitaB, b: B("s4-gareeb"), kind: "w", place: "plain", s0: sh([POOR_DIP[0] - 1.9, 1.15, 0.9], [POOR_DIP[0], 1.3, -2], 40), s1: sh([POOR_DIP[0] - 4.6, 4.6, 6.4], [POOR_DIP[0], 0.9, -2], 48), hero: 240 },
  // s6: high over both of them, red glow left, gold glow right; slow push down to the line between them
  { a: A("s6-sawal"), b: B("s6-sawal") + 420, kind: "w", place: "plain", s0: sh([0, 17, 27], [0, 0.4, -2], 56), s1: sh([0, 6.5, 19], [0, 1.0, -2], 58), hero: 230 },
];
const segAt = (f: number) => SEGS.find((s) => f >= s.a && f < s.b) ?? SEGS[SEGS.length - 1];
const kindAt = (f: number): Kind => segAt(f).kind;
const placeAt = (f: number): Place => segAt(f).place;
const shake = (f: number) => 0.05 * (colA(f) + colB(f) * 0.5);

const shotAt = (f: number): Shot => {
  const s = segAt(f);
  let m = moveShot(f, s.a, s.b, s.s0, s.s1);
  if (s.follow) {
    const me = s.follow === "rich" ? richAt(f) : poorAt(f);
    m = { ...m, pos: [me[0] + m.pos[0], m.pos[1], me[2] + m.pos[2]], at: [me[0] + m.at[0], m.at[1], me[2] + m.at[2]] };
  }
  const k = shake(f);
  return {
    ...m,
    pos: [m.pos[0] + sn(f, 29) * 0.016 + sn(f, 1.3) * k, m.pos[1] + sn(f, 37) * 0.012 + sn(f, 1.7, 1) * k, m.pos[2] + sn(f, 43) * 0.012],
  };
};
const CUTS = SEGS.map((s) => s.a).filter((a) => a > 0);

const focusAt = (f: number): [V3, number] => {
  const s = segAt(f);
  if (s.place === "hall") return [HOST_AT, 4];
  if (s.place === "hut") return [HUT_MAN, 3];
  if (inR(f, A("s2-ameer"), T.aishWala) || f >= A("s6-sawal")) return [shotAt(f).at, 60];
  const m = f >= A("s4-gareeb") ? poorAt(f) : richAt(f);
  return [[m[0], 1.1, m[2]], 5];
};

// ------------------------------------------------------------------ poses
const pose = (f: number, p: Partial<MusafirPose>, seed = 0): MusafirPose => ({ ...BASE_POSE, time: f / 30, eyeOpen: blink(f, seed), ...p });
const richPose = (f: number): Partial<MusafirPose> => {
  if (f < T.flash)
    // reclining on his cushions, lifting the gold cup, pleased with himself
    return { kneel: 0.85, lean: -12, headTilt: -6 + 2 * sn(f, 23), armF: [92 + 10 * sn(f, 31), 78], armB: [24, 30], brow: 0.3, mouth: "smile", look: 0 };
  if (richAsh(f)) {
    // kneeling in ash, shaking; on the question his hands go up
    const up = ck(f, T.poochA, T.poochA + 16);
    return {
      kneel: 0.92,
      lean: 16 - 8 * up + 2 * sn(f, 2.1),
      headTilt: -6 - 10 * up,
      armF: [40 + 60 * up, 40],
      armB: [30 + 40 * up, 30],
      brow: -1,
      mouth: "open",
      sweat: 0.6,
      look: 0,
    };
  }
  if (f < T.aishWala) return { walk: 0.5, step: f / 9, lean: -4, headTilt: 4, armF: [18, 20], armB: [14, 18], brow: -0.6, mouth: "neutral", look: 0 };
  if (f < T.dipScene)
    // dragged towards the red glow by an unseen pull: leaning back, feet sliding
    return { walk: 1, step: f / 6.5, lean: -14 + 3 * sn(f, 5), headTilt: 8, armF: [52 + 10 * sn(f, 6), 14], armB: [40, 14], brow: -0.9, mouth: "open", sweat: 0.4, look: 0 };
  // at the edge before the light: shielding his face
  return { lean: -16, headTilt: -18, armF: [140, 30], armB: [120, 30], brow: -1, mouth: "open", look: 0 };
};
const poorPose = (f: number): Partial<MusafirPose> => {
  if (f < T.plain4)
    // sitting on his mat, looking at the empty bowl
    return { kneel: 0.9, lean: 14, headTilt: 16 + 2 * sn(f, 27), armF: [30, 50], armB: [20, 40], brow: -0.7, mouth: "sad", look: 0 };
  if (poorWhite(f)) {
    // standing straight in white, face lifted, hands open
    const open = ck(f, T.poochB, T.poochB + 16);
    return { lean: -6, headTilt: -14 - 6 * open, armF: [40 + 70 * open, 20], armB: [30 + 60 * open, 20], brow: 0.8, mouth: "smile", look: 0 };
  }
  if (f < T.dipSceneB) return { walk: 1, step: f / 7.5, lean: 10, headTilt: 10, armF: [14, 30], armB: [10, 24], brow: -0.6, mouth: "sad", look: 0 };
  return { lean: 4, headTilt: -10, armF: [60, 30], armB: [40, 30], brow: 0.2, mouth: "open", look: 0 };
};
const servPose = (f: number, i: number): Partial<MusafirPose> => ({
  armF: [62 + 14 * Math.sin(f / 5 + i * 2), 70], // serving, a slow fan at the side
  armB: [20, 20],
  headTilt: 8,
  lean: 3,
  brow: 0,
  mouth: "neutral",
  look: 0,
});

// ------------------------------------------------------------------ actors
type Actor = {
  key: string;
  at: V3;
  h: number;
  face: V3;
  hero?: boolean;
  o?: number;
  sit?: boolean;
  draw: (s: number, flip: boolean, back: boolean) => React.ReactNode;
};
const toward = (a: V3, b: V3): V3 => {
  const d = [b[0] - a[0], b[2] - a[2]];
  const n = Math.hypot(d[0], d[1]) || 1;
  return [d[0] / n, 0, d[1] / n];
};
const puppet = (f: number, look: Partial<Look>, p: Partial<MusafirPose>, seed: number, light: "l" | "r" = "r") => (s: number, flip: boolean, back: boolean) => (
  <Musafir x={0} y={0} scale={s / 370} flip={flip} look={look} pose={pose(f, p, seed)} light={light} noShadow back={back} />
);
const actorsAt = (f: number): Actor[] => {
  const place = placeAt(f);
  if (place === "hall")
    return [
      { key: "rich", at: HOST_AT, h: 1.8, face: [0, 0, 1], hero: true, sit: true, draw: puppet(f, RICH, richPose(f), 7) },
      ...SERV_AT.map((at, i) => ({ key: `serv${i}`, at, h: 1.72, face: [i ? -0.4 : 0.4, 0, 1] as V3, draw: puppet(f, i ? SERV2 : SERV1, servPose(f, i), 11 + i) })),
    ];
  if (place === "hut") return [{ key: "poor", at: HUT_MAN, h: 1.72, face: toward(HUT_MAN, [1.8, 0, 1.6]), hero: true, sit: true, draw: puppet(f, POOR, poorPose(f), 9, "l") }];
  const out: Actor[] = [];
  const ra = richAt(f);
  const s2walk = inR(f, T.aishWala, T.dipScene);
  const rFace: V3 = s2walk ? [-1, 0, -0.15] : f < T.dipA1 && !flashFwd(f) ? (f < T.aishWala ? [-0.6, 0, 0.8] : [-1, 0, 0]) : [0.55, 0, 0.84];
  out.push({
    key: "rich",
    at: ra,
    h: 1.8,
    face: rFace,
    hero: f < A("s4-gareeb") || f >= A("s6-sawal"),
    sit: richAsh(f),
    o: 1 - Math.min(1, colA(f) * 1.6),
    draw: puppet(f, richAsh(f) ? RICH_ASH : RICH, richPose(f), 7),
  });
  if (f >= T.plain4) {
    const pa = poorAt(f);
    out.push({
      key: "poor",
      at: pa,
      h: 1.72,
      face: f < T.dipSceneB ? [1, 0, -0.2] : poorWhite(f) ? [-0.55, 0, 0.84] : [1, 0, 0],
      hero: true,
      o: 1 - Math.min(1, colB(f) * 1.6),
      draw: puppet(f, poorWhite(f) ? POOR_WHITE : POOR, poorPose(f), 9, "l"),
    });
  }
  return out;
};

// ------------------------------------------------------------------ 3D world
const World: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const shot = shotAt(f);
  const [focus, range] = focusAt(f);
  const place = placeAt(f);
  if (place === "hall")
    return (
      <>
        <CameraRig shot={shot} />
        <fog attach="fog" args={["#3a1a10", 14, 60]} />
        <FeastHall t={t} />
        <Blob x={HOST_AT[0]} z={HOST_AT[2]} r={0.8} opacity={0.3} />
        <PostFX focus={focus} range={range} bloom={0.5} saturation={0.28} contrast={0.18} brightness={-0.02} />
      </>
    );
  if (place === "hut")
    return (
      <>
        <CameraRig shot={shot} />
        <fog attach="fog" args={["#4a525c", 4, 18]} />
        <RainHut t={t} />
        <Blob x={HUT_MAN[0]} z={HUT_MAN[2]} r={0.6} opacity={0.35} />
        <PostFX focus={focus} range={range} bloom={0.35} saturation={-0.2} contrast={0.12} brightness={-0.02} />
      </>
    );
  const ra = richAt(f);
  const pa = poorAt(f);
  return (
    <>
      <CameraRig shot={shot} />
      <fog attach="fog" args={["#1a1a2e", 40, 420]} />
      <DubkiSky warm={f >= A("s4-gareeb") ? 0.4 : 0} />
      <NearSun t={t} />
      <SaltPlain />
      <WaitingRows t={t} />
      <Rift x={FIRE_X} kind="fire" t={t} k={1 + 0.8 * colA(f)} />
      <Rift x={JANNAT_X} kind="jannat" t={t} k={f >= A("s4-gareeb") ? 1 + 0.8 * colB(f) : 0.55} />
      <DipColumn at={RICH_DIP} kind="fire" k={colA(f)} t={t} />
      <DipColumn at={POOR_DIP} kind="jannat" k={colB(f)} t={t} />
      <Blob x={ra[0]} z={ra[2]} r={0.55} opacity={0.3} />
      {f >= T.plain4 && <Blob x={pa[0]} z={pa[2]} r={0.5} opacity={0.3} />}
      <PostFX focus={focus} range={range} bloom={0.45} saturation={0.12} contrast={0.24} brightness={-0.03} />
    </>
  );
};

// ------------------------------------------------------------------ 2D layer
type Proj = { x: number; y: number; s: number };
const projAll = (f: number) => {
  const shot = shotAt(f);
  const cam = shotCamera(shot, VW, VH);
  const heroMin = segAt(f).hero ?? 230;
  const out: Record<string, Proj> = {};
  for (const a of actorsAt(f)) {
    const p = project(cam, a.at, VW, VH);
    if (!p.inFront || p.dist < 0.6) continue;
    let s = p.pxPerM * a.h;
    if (a.hero) s = Math.max(s, heroMin);
    out[a.key] = { x: p.x, y: p.y, s };
  }
  return out;
};
const CutOuts: React.FC<{ f: number }> = ({ f }) => {
  if (kindAt(f) !== "w") return null;
  const shot = shotAt(f);
  const cam = shotCamera(shot, VW, VH);
  const pr = projAll(f);
  const place = placeAt(f);
  const tone =
    place === "hall"
      ? "brightness(1.02) sepia(0.18) saturate(1.15)"
      : place === "hut"
        ? "brightness(0.82) saturate(0.7) hue-rotate(8deg)"
        : "brightness(0.95) saturate(0.95)";
  return (
    <>
      {actorsAt(f).map((a) => {
        const p = pr[a.key];
        if (!p || (a.o ?? 1) <= 0.01) return null;
        const q = project(cam, [a.at[0] + a.face[0], 0, a.at[2] + a.face[2]], VW, VH);
        const toCam = [shot.pos[0] - a.at[0], shot.pos[2] - a.at[2]];
        const back = toCam[0] * a.face[0] + toCam[1] * a.face[2] < 0;
        return (
          <g key={a.key} transform={`translate(${p.x} ${p.y})`} style={{ filter: tone }} opacity={a.o ?? 1}>
            {a.draw(p.s, q.x < p.x, back)}
          </g>
        );
      })}
    </>
  );
};

/** The column of light drawn over the man in 2D too (it must hide him for the one second of the dip). */
const Column2D: React.FC<{ f: number; who: "rich" | "poor"; k: number }> = ({ f, who, k }) => {
  if (k <= 0.01 || kindAt(f) !== "w") return null;
  const p = projAll(f)[who];
  if (!p) return null;
  const fire = who === "rich";
  const w = p.s * 0.75 * (0.6 + 0.5 * k);
  const id = `col-${who}`;
  return (
    <g style={{ mixBlendMode: "screen" }} opacity={Math.min(0.4, k * 0.6)}>
      <defs>
        <linearGradient id={id} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={fire ? "#ffb060" : "#ffe6a0"} />
          <stop offset="0.35" stopColor={fire ? "#ff9a30" : "#ffe8a8"} />
          <stop offset="1" stopColor={fire ? "#c02008" : "#ffd890"} stopOpacity={0} />
        </linearGradient>
        <radialGradient id={`${id}g`}>
          <stop offset="0" stopColor={fire ? "#ff7a20" : "#fff0b8"} stopOpacity={0.8} />
          <stop offset="1" stopColor={fire ? "#ff3a10" : "#ffd890"} stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={p.x} cy={p.y - p.s * 0.5} rx={w * 1.6} ry={p.s * 1.1} fill={`url(#${id}g)`} />
      <rect x={p.x - w / 2} y={p.y - p.s * 2.6 * Math.min(1, k * 1.3)} width={w} height={p.s * 2.6 * Math.min(1, k * 1.3) + 20} rx={w / 2} fill={`url(#${id})`} />
      {Array.from({ length: 14 }, (_, i) => {
        const life = (f / 20 + i / 14) % 1;
        return (
          <circle
            key={i}
            cx={p.x + (((i * 97) % 100) / 100 - 0.5) * w * 1.6}
            cy={p.y - life * p.s * 2.2}
            r={fire ? 5 : 7}
            fill={fire ? (i % 3 ? "#ff8a2a" : "#ffd060") : i % 3 ? "#fff6d0" : "#ffd0e0"}
            opacity={(1 - life) * k}
          />
        );
      })}
    </g>
  );
};

/** Ash smoke rising from the rich man after the dip; gold sparkles around the poor man after his. */
const Aura2D: React.FC<{ f: number }> = ({ f }) => {
  if (kindAt(f) !== "w" || placeAt(f) !== "plain") return null;
  const pr = projAll(f);
  const out: React.ReactNode[] = [];
  const r = pr.rich;
  if (r && richAsh(f) && colA(f) < 0.5) {
    const k = flashFwd(f) ? 1 : 1 - 0.6 * ck(f, T.dipA2, B("s2-ameer"));
    out.push(
      <g key="ash" opacity={k}>
        {Array.from({ length: 12 }, (_, i) => {
          const life = (f / 70 + i / 12) % 1;
          return (
            <circle
              key={i}
              cx={r.x + (((i * 61) % 100) / 100 - 0.5) * r.s * 0.5 + Math.sin(f / 13 + i) * 20 * life}
              cy={r.y - r.s * (0.45 + life * 0.9)}
              r={r.s * (0.02 + life * 0.06)}
              fill="#5a5660"
              opacity={0.35 * (1 - life)}
            />
          );
        })}
      </g>,
    );
  }
  const p = pr.poor;
  if (p && poorWhite(f) && colB(f) < 0.5)
    out.push(
      <g key="spark" style={{ mixBlendMode: "screen" }}>
        <ellipse cx={p.x} cy={p.y - p.s * 0.5} rx={p.s * 0.45} ry={p.s * 0.7} fill="#ffe8a0" opacity={0.18 + 0.05 * sn(f, 5)} />
        {Array.from({ length: 16 }, (_, i) => {
          const life = (f / 50 + i / 16) % 1;
          return (
            <circle
              key={i}
              cx={p.x + Math.cos(i * 2.4 + f / 30) * p.s * (0.25 + 0.2 * life)}
              cy={p.y - p.s * (0.1 + life * 1.1)}
              r={3 + (i % 3) * 2}
              fill={i % 4 ? "#fff2c0" : "#c8f0b0"}
              opacity={1 - life}
            />
          );
        })}
      </g>,
    );
  return <>{out}</>;
};

// ------------------------------------------------------------------ memory panes ("kabhi aaram dekha?" / "kabhi takleef dekhi?")
const PANES: { x: number; y: number; r: number }[] = [
  { x: 250, y: 560, r: -7 },
  { x: 835, y: 470, r: 6 },
  { x: 560, y: 300, r: -2 },
];
const PaneIcon: React.FC<{ i: number; rich: boolean }> = ({ i, rich }) => {
  if (rich) {
    if (i === 0)
      // a gold goblet and grapes
      return (
        <g>
          <path d="M -60 -70 L 60 -70 Q 55 0 0 10 Q -55 0 -60 -70 Z" fill="#e8b840" stroke="#8a5a10" strokeWidth={5} />
          <rect x={-8} y={10} width={16} height={50} fill="#d8a030" />
          <ellipse cx={0} cy={66} rx={45} ry={12} fill="#d8a030" />
          <ellipse cx={0} cy={-66} rx={56} ry={10} fill="#8a1a2a" />
          {[[-70, 40], [-90, 60], [-60, 66], [-80, 86], [-50, 90]].map(([x, y], k) => (
            <circle key={k} cx={x} cy={y} r={16} fill="#6a2a7a" stroke="#3a1040" strokeWidth={3} />
          ))}
        </g>
      );
    if (i === 1)
      // a palace dome with towers
      return (
        <g>
          <rect x={-90} y={0} width={180} height={80} fill="#f4e6c4" stroke="#8a6a30" strokeWidth={4} />
          <path d="M -60 0 Q -60 -90 0 -110 Q 60 -90 60 0 Z" fill="#e8b840" stroke="#8a5a10" strokeWidth={5} />
          <rect x={-110} y={-60} width={22} height={140} fill="#f4e6c4" stroke="#8a6a30" strokeWidth={3} />
          <rect x={88} y={-60} width={22} height={140} fill="#f4e6c4" stroke="#8a6a30" strokeWidth={3} />
          <path d="M -20 80 L -20 30 Q 0 10 20 30 L 20 80 Z" fill="#6a3a1a" />
        </g>
      );
    return (
      // gold coins
      <g>
        {Array.from({ length: 7 }, (_, k) => (
          <ellipse key={k} cx={-40 + (k % 2) * 8} cy={70 - k * 18} rx={52} ry={16} fill="#f0c040" stroke="#8a5a10" strokeWidth={4} />
        ))}
        {Array.from({ length: 5 }, (_, k) => (
          <ellipse key={`b${k}`} cx={50} cy={70 - k * 18} rx={44} ry={14} fill="#e8b030" stroke="#8a5a10" strokeWidth={4} />
        ))}
      </g>
    );
  }
  if (i === 0)
    // a leaking roof with drops
    return (
      <g>
        <path d="M -100 -20 L 0 -90 L 100 -20 Z" fill="#6a5a48" stroke="#3a2e22" strokeWidth={5} />
        <path d="M -10 -50 L 10 -30 L -5 -20" stroke="#2a2018" strokeWidth={6} fill="none" />
        {[[-5, 20], [10, 55], [-12, 90]].map(([x, y], k) => (
          <path key={k} d={`M ${x} ${y - 16} Q ${x + 10} ${y} ${x} ${y + 8} Q ${x - 10} ${y} ${x} ${y - 16} Z`} fill="#9ab4d0" />
        ))}
      </g>
    );
  if (i === 1)
    // an empty bowl
    return (
      <g>
        <path d="M -90 0 Q -80 80 0 85 Q 80 80 90 0 Z" fill="#9a5a34" stroke="#4a2a14" strokeWidth={5} />
        <ellipse cx={0} cy={0} rx={90} ry={22} fill="#5a3418" stroke="#4a2a14" strokeWidth={5} />
      </g>
    );
  // a crutch
  return (
    <g transform="rotate(-18)">
      <rect x={-8} y={-90} width={16} height={190} rx={6} fill="#8a6a44" stroke="#4a3420" strokeWidth={4} />
      <rect x={-50} y={-100} width={100} height={18} rx={9} fill="#8a6a44" stroke="#4a3420" strokeWidth={4} />
      <rect x={-30} y={-10} width={60} height={14} rx={6} fill="#8a6a44" stroke="#4a3420" strokeWidth={4} />
    </g>
  );
};
const Panes: React.FC<{ f: number; rich: boolean }> = ({ f, rich }) => {
  const a = rich ? T.poochA : T.poochB;
  const gone = rich ? T.crackA : T.petalB;
  const end = gone + 28;
  if (f < a || f > end) return null;
  return (
    <g>
      {PANES.map((p, i) => {
        const pop = oc(ck(f, a + i * 5, a + i * 5 + 10));
        const crack = ck(f, gone - 14, gone);
        const fall = ck(f, gone, end);
        const bob = 10 * sn(f, 13, i);
        const s = (0.55 + 0.45 * pop) * (rich ? 1 : 1 - 0.4 * fall);
        const dy = rich ? 700 * fall * fall : -120 * fall;
        const rot = p.r + (rich ? 40 * fall * (i % 2 ? 1 : -1) : 0);
        const o = pop * (1 - fall);
        const frame = rich ? "#e8b840" : "#9a9088";
        return (
          <g key={i} transform={`translate(${p.x} ${p.y + bob + dy}) rotate(${rot}) scale(${s})`} opacity={o} style={{ filter: rich && crack > 0 ? `grayscale(${crack}) brightness(${1 - 0.4 * crack})` : undefined }}>
            <rect x={-150} y={-150} width={300} height={300} rx={26} fill={rich ? "#3a2010" : "#3a3836"} opacity={0.78} />
            <rect x={-150} y={-150} width={300} height={300} rx={26} fill="none" stroke={frame} strokeWidth={10} style={{ filter: `drop-shadow(0 0 14px ${rich ? "rgba(255,200,90,0.9)" : "rgba(200,200,210,0.6)"})` }} />
            <PaneIcon i={i} rich={rich} />
            {rich && crack > 0 && (
              <path
                d={`M ${-120 + i * 30} -140 L ${-20 + i * 10} -40 L ${-60} 20 L ${40 - i * 20} 90 L ${10} 150 M -20 -40 L 90 -80 M -60 20 L -140 60`}
                stroke="#f4ece0"
                strokeWidth={6}
                fill="none"
                opacity={crack}
              />
            )}
          </g>
        );
      })}
      {/* ash flakes (rich) / petals (poor) where the panes went */}
      {f >= gone &&
        Array.from({ length: 44 }, (_, i) => {
          const p = PANES[i % 3];
          const k = ck(f, gone + (i % 6), end + 20);
          const x = p.x + Math.sin(i * 1.7) * 160 * k + Math.sin(f / 9 + i) * 20;
          const y = p.y + (rich ? 520 * k + ((i * 37) % 120) - 60 : -380 * k + ((i * 37) % 120) - 60);
          return rich ? (
            <rect key={i} x={x} y={y} width={10 + (i % 4) * 4} height={6 + (i % 3) * 3} fill={i % 3 ? "#6a6660" : "#9a948c"} opacity={1 - k} transform={`rotate(${f * 4 + i * 30} ${x} ${y})`} />
          ) : (
            <ellipse key={i} cx={x} cy={y} rx={12 + (i % 3) * 4} ry={7} fill={i % 3 ? "#ffd870" : i % 2 ? "#ffd0e0" : "#c8f0b0"} opacity={1 - k * 0.8} transform={`rotate(${f * 3 + i * 40} ${x} ${y})`} />
          );
        })}
    </g>
  );
};

// ------------------------------------------------------------------ close-ups
const SideLight: React.FC<{ f: number; color: string; side?: "l" | "r"; o?: number; id: string }> = ({ f, color, side = "l", o = 0.35, id }) => (
  <>
    <defs>
      <radialGradient id={`ed-${id}`} cx={side === "l" ? "0.08" : "0.92"} cy="0.45" r="0.9">
        <stop offset="0" stopColor={color} stopOpacity={o * (0.88 + 0.12 * sn(f, 2.3))} />
        <stop offset="1" stopColor={color} stopOpacity={0} />
      </radialGradient>
    </defs>
    <rect width={VW} height={VH} fill={`url(#ed-${id})`} style={{ mixBlendMode: "screen" }} />
  </>
);
const FaceCU: React.FC<{ f: number; a: number; b: number; p: Partial<FrontPose>; look: Partial<Look>; warm: string; cool: string; dim: number; id: string; seed: number }> = ({
  f,
  a,
  b,
  p,
  look,
  warm,
  cool,
  dim,
  id,
  seed,
}) => {
  const s = 1.75 + 0.22 * io(ck(f, a, b));
  return (
    <>
      <rect width={VW} height={VH} fill="#14101a" opacity={dim} />
      <g transform={`translate(${VW / 2 + sn(f, 46) * 12} ${1560 + sn(f, 53) * 6})`}>
        <MusafirFront x={0} y={0} s={s} look={look} pose={{ t: f / 30, eyeOpen: blink(f, seed), ...p }} light="r" />
      </g>
      <SideLight f={f} color={warm} side="l" o={0.42} id={id} />
      <SideLight f={f} color={cool} side="r" o={0.16} id={`${id}c`} />
    </>
  );
};
const RichCU: React.FC<{ f: number; a: number; b: number; talk: number; hands: boolean }> = ({ f, a, b, talk, hands }) => (
  <FaceCU
    id={`r${a}`}
    seed={7}
    f={f}
    a={a}
    b={b}
    look={RICH_ASH}
    warm="#ff5a20"
    cool="#ffd8b0"
    dim={0.35}
    p={{
      brow: -1,
      wide: 1,
      lookY: -0.15,
      lookX: 0.05,
      mouth: "open",
      talk,
      tilt: 3 * sn(f, 5),
      turn: hands ? 0.3 * Math.sin(f / 3.4) : 0.08 * sn(f, 9),
      hands: hands ? "dua" : "none",
      handsUp: hands ? 0.55 + 0.25 * ck(f, a, a + 20) : 0,
    }}
  />
);

/** Small embers drifting across the plain shots near the red glow. */
const Embers: React.FC<{ f: number; o: number; gold?: boolean }> = ({ f, o, gold }) => (
  <g style={{ mixBlendMode: "screen" }} opacity={o}>
    {Array.from({ length: 28 }, (_, i) => {
      const sp = 2.5 + ((i * 37) % 11) * 0.45;
      const y = VH - ((f * sp + i * 173) % (VH + 200));
      const x = ((i * 271) % VW) + 30 * Math.sin(f / 17 + i);
      return <circle key={i} cx={x} cy={y} r={3 + (i % 4) * 1.5} fill={gold ? (i % 3 ? "#fff0c0" : "#ffd0e0") : i % 3 ? "#ff8a2a" : "#ffd060"} opacity={0.4 + 0.4 * Math.sin(f / 3 + i)} />;
    })}
  </g>
);
const Rain: React.FC<{ f: number }> = ({ f }) => (
  <g opacity={0.35}>
    {Array.from({ length: 60 }, (_, i) => {
      const x = (i * 197 + f * 6) % (VW + 200) - 100;
      const y = ((i * 311 + f * 48) % (VH + 300)) - 150;
      return <line key={i} x1={x} y1={y} x2={x - 14} y2={y + 70} stroke="#c8d4e4" strokeWidth={2} />;
    })}
  </g>
);

const Picture: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  useAmiriQuran();
  const t = f / 30;
  const kind = kindAt(f);
  const place = placeAt(f);
  const talk = Math.abs(ctx.talk("narrator"));
  const seg = segAt(f);
  return (
    <>
      <CutOuts f={f} />
      <Column2D f={f} who="rich" k={colA(f)} />
      <Column2D f={f} who="poor" k={colB(f)} />
      <Aura2D f={f} />
      {kind === "w" && <Panes f={f} rich />}
      {kind === "w" && <Panes f={f} rich={false} />}
      {kind === "cu" && seg.who === "rich" && (
        <RichCU f={f} a={seg.a} b={seg.b} talk={f >= T.qasamA ? talk : 0} hands={f >= T.qasamA} />
      )}
      {kind === "cu" && seg.who === "poor" && (
        <FaceCU
          id="p9"
          seed={9}
          f={f}
          a={seg.a}
          b={seg.b}
          look={POOR_WHITE}
          warm="#ffe6a0"
          cool="#bfe8ff"
          dim={0.18}
          p={{
            brow: 0.7 + 0.2 * sn(f, 6),
            wide: 0.7,
            lookY: -0.3,
            lookX: 0,
            mouth: "smile",
            talk,
            tilt: 3 * sn(f, 9),
            turn: 0.22 * Math.sin(f / 3.6),
            tear: ck(f, seg.a, seg.b),
          }}
        />
      )}
      {place === "hall" && (
        <g style={{ mixBlendMode: "screen" }}>
          <DustMotes t={t} x={0} y={200} w={VW} h={1500} n={36} o={0.6} />
        </g>
      )}
      {place === "hut" && <Rain f={f} />}
      {place === "plain" && kind === "w" && f < A("s4-gareeb") && <Embers f={f} o={0.7} />}
      {place === "plain" && kind === "w" && f >= T.dipSceneB && f < A("s6-sawal") && <Embers f={f} o={0.6} gold />}
      {/* warm hall light; cold hut; on the plain red from the left, gold from the right once he is there */}
      {place === "hall" && <rect width={VW} height={VH} fill="#ffb050" opacity={0.08} style={{ mixBlendMode: "screen" }} />}
      {place === "plain" && kind === "w" && (
        <>
          <SideLight f={f} color="#ff4a18" side="l" o={0.1 + 0.15 * colA(f)} id="pl" />
          {f >= A("s4-gareeb") && <SideLight f={f} color="#ffe0a0" side="r" o={0.08 + 0.15 * colB(f)} id="pr" />}
        </>
      )}
      {/* soft dissolve on every cut (0.5 s); the hook's flash-forward is the film's one flash */}
      {CUTS.map((c) =>
        f > c - 8 && f < c + 8 ? (
          c === T.flash ? (
            <rect key={c} width={VW} height={VH} fill="#fff4e8" opacity={f >= c ? 0.95 * (1 - (f - c) / 8) : 0} />
          ) : (
            <rect key={c} width={VW} height={VH} fill={c >= T.dipSceneB ? "#fff6e0" : "#120a10"} opacity={0.5 * (1 - Math.abs(f - c) / 8)} />
          )
        ) : null,
      )}
    </>
  );
};

// ------------------------------------------------------------------ Hadith card (owner, 2026-12-13: "card ke saath render")
// Like the owner's 340k-view kalima video: a cream card with a gold frame and corner diamonds on a purple background
// with soft light rays, the Arabic from the source (Sahih Muslim 2807, harakat as in the hadith-api text) and the
// transliteration as the big yellow caption under it, a small translation under that. Shown on the two
// "Kahega: Nahi, Allah ki qasam…" lines; the normal word captions hide while it is up (noCaptions).
export type CardDef = { from: number; to: number; arabic: string[]; translit: string; tarjuma: { ur: string; en: string } };
const CARDS = (): CardDef[] => [
  {
    from: LN("s2-ameer", 3) - 6,
    to: LN("s2-ameer", 4) - 2,
    arabic: ["لاَ وَاللَّهِ يَا رَبِّ"],
    translit: "Laa wallaahi yaa Rabb!",
    tarjuma: { ur: "Nahi, Allah ki qasam, ae Rabb!", en: "No, by Allah, my Lord!" },
  },
  {
    from: LN("s4-gareeb", 3) - 6,
    to: LN("s4-gareeb", 4) - 2,
    arabic: ["لاَ وَاللَّهِ يَا رَبِّ", "مَا مَرَّ بِي بُؤُسٌ قَطُّ"],
    translit: "Laa wallaahi yaa Rabb, maa marra bii bu'sun qatt!",
    tarjuma: { ur: "Nahi, Allah ki qasam, ae Rabb, mujh par kabhi koi takleef nahi guzri!", en: "No, by Allah, my Lord, no hardship ever touched me!" },
  },
];
const cardAt = (f: number) => CARDS().find((c) => f >= c.from && f < c.to);

const Diamond: React.FC<{ x: string; y: string }> = ({ x, y }) => (
  <div style={{ position: "absolute", left: x, top: y, width: 34, height: 34, marginLeft: -17, marginTop: -17, transform: "rotate(45deg)", background: "#c9952e", border: "3px solid #fff4da", boxShadow: "0 0 0 3px #c9952e" }}>
    <div style={{ position: "absolute", left: 9, top: 9, width: 10, height: 10, borderRadius: 10, background: "#fff4da" }} />
  </div>
);

/** One full-screen card; k = 0..1 reveal, t = seconds (rays turn slowly), sweep = 0..1 how far the caption is lit. */
export const HadithCard: React.FC<{ c: CardDef; lang: Lang; k: number; t: number; sweep: number; source?: string; arSize?: number; trSize?: number; srcGap?: number }> = ({ c, lang, k, t, sweep, source = "Sahih Muslim 2807", arSize = 118, trSize = 84, srcGap = 0 }) => {
  const words = c.translit.split(" ");
  const lit = Math.ceil(words.length * sweep);
  const top = 600 - (c.arabic.length - 1) * 80 * (arSize / 118);
  const hgt = 300 + c.arabic.length * 140 * (arSize / 118);
  return (
    <AbsoluteFill style={{ opacity: Math.min(1, k * 1.4) }}>
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 46%, #6a4a5e 0%, #3a2a52 38%, #221a3c 72%, #171230 100%)" }} />
      {/* soft light rays turning slowly behind the card */}
      <AbsoluteFill style={{ transform: `rotate(${t * 3}deg) scale(1.6)`, opacity: 0.55 }}>
        {Array.from({ length: 12 }, (_, i) => (
          <div key={i} style={{ position: "absolute", left: "50%", top: "46%", width: 90, height: 1400, marginLeft: -45, transformOrigin: "50% 0", transform: `rotate(${i * 30}deg)`, background: "linear-gradient(180deg, rgba(255,214,150,0.32), rgba(255,214,150,0))" }} />
        ))}
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 46%, rgba(255,200,140,0.35) 0%, rgba(255,200,140,0) 40%)" }} />
      {Array.from({ length: 22 }, (_, i) => {
        const y = (((i * 137) % 100) / 100 + t * 0.02 * (1 + (i % 3))) % 1;
        return <div key={`m${i}`} style={{ position: "absolute", left: `${((i * 61) % 100)}%`, top: `${(1 - y) * 100}%`, width: 6, height: 6, borderRadius: 6, background: "#f4e6ff", opacity: 0.45 }} />;
      })}
      {/* the card */}
      <div
        style={{
          position: "absolute", left: 44, right: 44, top, height: hgt,
          transform: `scale(${0.9 + 0.1 * Math.min(1, k)}) translateY(${(1 - Math.min(1, k)) * 40}px)`,
          borderRadius: 34, background: "#d8a032", padding: 16, boxShadow: "0 30px 60px rgba(0,0,0,0.45), 0 0 80px rgba(255,200,120,0.35)",
        }}
      >
        <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: 22, background: "radial-gradient(circle at 50% 50%, #fffaf0 0%, #fbefd4 70%, #f3dfb6 100%)" }}>
          <div style={{ position: "absolute", inset: 26, borderRadius: 14, border: "4px solid #d8a032" }} />
          <Diamond x="58px" y="58px" />
          <Diamond x="calc(100% - 58px)" y="58px" />
          <Diamond x="58px" y="calc(100% - 58px)" />
          <Diamond x="calc(100% - 58px)" y="calc(100% - 58px)" />
          <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 30 }}>
            {c.arabic.map((a, i) => (
              <div key={i} style={{ fontFamily: "AmiriQuran, serif", fontSize: arSize, lineHeight: 1.4, direction: "rtl", color: "#8a5206", textShadow: "0 2px 0 #fff6dc, 0 0 18px rgba(255,190,90,0.5)", opacity: Math.min(1, Math.max(0, k * 2 - i * 0.5)) }}>
                {a}
              </div>
            ))}
            <div style={{ fontFamily: "Inter, 'DejaVu Sans', sans-serif", fontWeight: 800, fontSize: 28, color: "#a87420", letterSpacing: 1, marginTop: srcGap }}>{source}</div>
          </div>
        </div>
      </div>
      {/* transliteration: the big yellow caption, words light up in turn */}
      <div style={{ position: "absolute", left: 50, right: 50, top: top + hgt + 50, textAlign: "center", lineHeight: 1.12 }}>
        {words.map((w, i) => (
          <span key={i} style={{ ...textStyle(trSize, i < lit ? "#ffd23a" : "#fff3d6"), display: "inline-block", margin: "0 12px", transform: `scale(${i === lit - 1 ? 1.06 : 1})` }}>
            {w}
          </span>
        ))}
        <div style={{ ...textStyle(40, "#ffffff"), WebkitTextStroke: "5px #140e14", marginTop: 22, fontWeight: 800 }}>{tr(lang, c.tarjuma)}</div>
      </div>
    </AbsoluteFill>
  );
};

const CardLayer: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const c = cardAt(f);
  if (!c) return null;
  const k = Math.min(interpolate(f, [c.from, c.from + 12], [0, 1], { extrapolateRight: "clamp" }), interpolate(f, [c.to - 10, c.to], [1, 0], { extrapolateLeft: "clamp" }));
  const sweep = interpolate(f, [c.from + 10, c.to - 18], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return <HadithCard c={c} lang={lang} k={k} t={f / 30} sweep={sweep} />;
};

/** Thumbnail 1 (owner, 2026-12-13): the card frame itself, as in the 340k video (no extra text). */
const ThumbCard: React.FC<{ lang: Lang }> = ({ lang }) => {
  useAmiriQuran();
  return (
    <AbsoluteFill style={{ background: "#171230" }}>
      <HadithCard c={CARDS()[1]} lang={lang} k={1} t={2} sweep={0.55} />
    </AbsoluteFill>
  );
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
  <span style={{ fontFamily: "AmiriQuran, serif", fontWeight: 400, WebkitTextStroke: 0, color: "#ffe9a8", fontSize: "1.2em", textShadow: "0 0 6px #140e14, 0 0 6px #140e14" }}>
    {"ﷺ"}
  </span>
);
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const h0 = T.flash;
  const h1 = B("s1-hook");
  const b0 = A("s2-ameer");
  const b1 = T.aishWala;
  return (
    <AbsoluteFill>
      <CardLayer f={f} lang={lang} />
      {f >= h0 && f < h1 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 230, opacity: interpolate(f, [h0, h0 + 6, h1 - 8, h1], [0, 1, 1, 0]) }}>
          <div style={{ ...textStyle(104), maxWidth: 980, lineHeight: 1.06 }}>
            {tr(lang, { ur: "Sirf 1 dubki… aur sab bhool gaya?", en: "Just 1 dip… and he forgot it all?" })}
          </div>
        </AbsoluteFill>
      )}
      {f >= b0 && f < b1 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 260, opacity: interpolate(f, [b0, b0 + 8, b1 - 8, b1], [0, 1, 1, 0]) }}>
          <div style={{ ...textStyle(54, "#fff2e8"), WebkitTextStroke: "6px #140e14", maxWidth: 960 }}>
            {lang === "en" ? "Hadith of the Prophet " : "Rasoolullah "}
            <Pbuh />
            {lang === "en" ? " · Sahih Muslim 2807" : " ki Hadith · Sahih Muslim 2807"}
          </div>
        </AbsoluteFill>
      )}
      {f >= END && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 230, opacity: Math.min(1, (f - END) / 10) }}>
          <div style={{ ...textStyle(98), maxWidth: 980, lineHeight: 1.06 }}>
            {tr(lang, { ur: "Ek dubki… sab bhula degi.", en: "One dip… makes you forget it all." })}
          </div>
          <div style={{ ...textStyle(36, "#fff2e8"), WebkitTextStroke: "4px #140e14", marginTop: 24 }}>Sahih Muslim 2807</div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (nominal frames, real CC0 recordings)
const s = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const TAIL = B("s6-sawal") + 420;
const SFX: FilmVisuals["sfx"] = [
  // the feast
  s("dishes.mp3", 0, 0.22, T.flash),
  s("coins.mp3", 6, 0.2),
  s("cloth.mp3", 20, 0.18),
  // the flash-forward: everything gone
  s("boom.mp3", T.flash, 0.4),
  s("storm-wind.mp3", T.flash, 0.22, A("s4-gareeb")),
  s("heartbeat-slow.mp3", T.flash + 4, 0.35, B("s1-hook")),
  s("gasp.mp3", T.hookCu, 0.3),
  // the plain of Qiyamat
  s("rumble.mp3", A("s2-ameer"), 0.3, A("s4-gareeb")),
  s("crowd-murmur.mp3", A("s2-ameer"), 0.08, T.aishWala + 30),
  s("fire-crackle.mp3", T.aishWala, 0.18, B("s2-ameer")),
  s("step-sand.mp3", T.aishWala, 0.3, T.dipScene),
  s("strain.mp3", T.aishWala + 6, 0.25),
  s("quake.mp3", T.dipA0, 0.4),
  s("boom.mp3", T.dipA1, 0.35),
  s("heartbeat.mp3", T.poochA, 0.3, T.bhulaA),
  s("rock-impact.mp3", T.crackA - 6, 0.3),
  s("sand-thud.mp3", T.crackA + 10, 0.25),
  // the poor man's hut
  s("rain.mp3", A("s4-gareeb"), 0.3, T.plain4),
  s("cave-drips.mp3", A("s4-gareeb"), 0.2, T.plain4),
  s("step-sand.mp3", T.plain4, 0.25, T.dipSceneB),
  s("breeze.mp3", T.plain4, 0.15, TAIL),
  // his dip
  s("magic-shimmer.mp3", T.dipB0, 0.4),
  s("magic-shimmer.mp3", T.dipB1, 0.3),
  s("birds.mp3", T.dipB1, 0.14, B("s4-gareeb")),
  s("magic-shimmer.mp3", T.petalB - 4, 0.3),
  // the question to us
  s("heartbeat-slow.mp3", T.sawal, 0.28, TAIL),
  s("rumble.mp3", T.sawal, 0.14, TAIL),
];


// ------------------------------------------------------------------ thumbnails (owner 2026-12-13: "thumbnail bahut basic hai… curiosity bade")
// One emotional face per side, high contrast, at most 4 big words, a question left open (what is the "1 dip"?).
const ThumbPlain: React.FC<{ shot: Shot; fireK?: number; goldK?: number }> = ({ shot, fireK = 1.6, goldK = 1.6 }) => (
  <>
    <CameraRig shot={shot} />
    <fog attach="fog" args={["#1a1a2e", 40, 420]} />
    <DubkiSky warm={0.2} />
    <NearSun t={0} />
    <SaltPlain />
    <WaitingRows t={0} />
    <Rift x={FIRE_X} kind="fire" t={1.3} k={fireK} />
    <Rift x={JANNAT_X} kind="jannat" t={1.3} k={goldK} />
    <PostFX focus={shot.at} range={4} bloom={1.1} saturation={0.25} contrast={0.24} brightness={0.0} />
  </>
);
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
const Pill: React.FC<{ x: number; y: number; text: string; bg: string; fg: string }> = ({ x, y, text, bg, fg }) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      transform: "translate(-50%, 0) rotate(-2deg)",
      background: bg,
      color: fg,
      padding: "10px 30px",
      borderRadius: 20,
      border: "6px solid #0c0608",
      fontFamily: "'DejaVu Sans', Inter, sans-serif",
      fontWeight: 900,
      fontSize: 62,
      boxShadow: "0 10px 24px rgba(0,0,0,0.6)",
    }}
  >
    {text}
  </div>
);
const CRACK = "M 560 600 L 510 760 L 590 880 L 500 1030 L 600 1170 L 520 1330 L 590 1480 L 530 1640 L 570 1920";
/** A: split face. Left the richest man, terrified in ash and red light; right the poorest, smiling through tears in gold. */
const ThumbSplit: React.FC<{ lang: Lang }> = ({ lang }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <World3D w={VW} h={VH}>
      <ThumbPlain shot={sh([0, 1.1, 10], [0, 1.9, -30], 64)} />
    </World3D>
    <svg width={VW} height={VH} viewBox={`0 0 ${VW} ${VH}`} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <clipPath id="tl">
          <path d={`${CRACK} L 0 1920 L 0 600 Z`} />
        </clipPath>
        <clipPath id="tr">
          <path d={`${CRACK} L 1080 1920 L 1080 600 Z`} />
        </clipPath>
        <filter id="tblur" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={14} />
        </filter>
        <radialGradient id="tred" cx="0.1" cy="0.7" r="0.8">
          <stop offset="0" stopColor="#ff3a10" stopOpacity={0.75} />
          <stop offset="1" stopColor="#ff3a10" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="tgold" cx="0.9" cy="0.7" r="0.8">
          <stop offset="0" stopColor="#ffd88a" stopOpacity={0.7} />
          <stop offset="1" stopColor="#ffd88a" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="ttop" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity={0.75} />
          <stop offset="0.32" stopColor="#000" stopOpacity={0} />
        </linearGradient>
      </defs>
      <g clipPath="url(#tl)">
        <rect width={VW} height={VH} fill="#2a0806" opacity={0.55} />
        <rect width={VW} height={VH} fill="url(#tred)" style={{ mixBlendMode: "screen" }} />
        <g transform="translate(285 1620)">
          <MusafirFront x={0} y={0} s={1.5} look={RICH_ASH} pose={{ t: 0, eyeOpen: 1, brow: -1, wide: 1, lookX: 0.35, lookY: -0.1, mouth: "open", talk: 0.8, tilt: -4, turn: 0.22, hands: "none" }} light="l" />
        </g>
        {Array.from({ length: 30 }, (_, i) => (
          <circle key={i} cx={(i * 131) % 540} cy={620 + ((i * 263) % 1300)} r={4 + (i % 4) * 3} fill={i % 3 ? "#ff8a2a" : "#ffd060"} opacity={0.85} />
        ))}
      </g>
      <g clipPath="url(#tr)">
        <rect width={VW} height={VH} fill="#fff4d8" opacity={0.22} />
        <rect width={VW} height={VH} fill="url(#tgold)" style={{ mixBlendMode: "screen" }} />
        <g transform="translate(800 1620)">
          <MusafirFront x={0} y={0} s={1.5} look={POOR_WHITE} pose={{ t: 0, eyeOpen: 0.9, brow: 0.8, wide: 0.6, lookX: -0.35, lookY: -0.25, mouth: "smile", talk: 0, tilt: 4, turn: -0.22, tear: 1 }} light="r" />
        </g>
        {Array.from({ length: 26 }, (_, i) => (
          <ellipse key={i} cx={560 + ((i * 149) % 520)} cy={620 + ((i * 271) % 1300)} rx={12} ry={7} fill={i % 3 ? "#ffe08a" : "#ffd0e0"} opacity={0.85} transform={`rotate(${i * 37} ${560 + ((i * 149) % 520)} ${620 + ((i * 271) % 1300)})`} />
        ))}
      </g>
      {/* the glowing crack between the two lives */}
      <path d={CRACK} stroke="#ffcf6a" strokeWidth={60} fill="none" filter="url(#tblur)" opacity={0.9} />
      <path d={CRACK} stroke="#fffaf0" strokeWidth={14} fill="none" strokeLinejoin="round" />
      <rect width={VW} height={VH} fill="url(#ttop)" />
    </svg>
    <div style={{ position: "absolute", top: 120, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", transform: "rotate(-3deg)" }}>
      <div style={{ ...thumbText(lang === "en" ? 250 : 196, "#ffd83a", 22), whiteSpace: "nowrap" }}>{lang === "en" ? "1 DIP" : "1 DUBKI"}</div>
      <div style={{ ...thumbText(104, "#ffffff", 14), marginTop: 6 }}>{lang === "en" ? "…forgot it all?" : "…sab bhool gaya?"}</div>
    </div>
    <Pill x={270} y={1700} text={lang === "en" ? "RICHEST" : "AMEER"} bg="#e8241a" fg="#fff" />
    <Pill x={810} y={1700} text={lang === "en" ? "POOREST" : "GAREEB"} bg="#ffd23a" fg="#1a1006" />
  </AbsoluteFill>
);
/** B: the rich man's terrified face in red light, his gold cup falling, ash in the air, a stopwatch at 1 second. */
const ThumbCup: React.FC<{ lang: Lang }> = ({ lang }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <World3D w={VW} h={VH}>
      <ThumbPlain shot={sh([RICH_DIP[0] + 3.2, 1.3, 2.2], [FIRE_X - 2, 2.0, -6], 50)} fireK={2.2} goldK={0.4} />
    </World3D>
    <svg width={VW} height={VH} viewBox={`0 0 ${VW} ${VH}`} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <radialGradient id="cred" cx="0.0" cy="0.55" r="0.9">
          <stop offset="0" stopColor="#ff3a10" stopOpacity={0.8} />
          <stop offset="1" stopColor="#ff3a10" stopOpacity={0} />
        </radialGradient>
        <linearGradient id="ctop" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity={0.8} />
          <stop offset="0.34" stopColor="#000" stopOpacity={0} />
        </linearGradient>
        <filter id="cblur" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={10} />
        </filter>
      </defs>
      <rect width={VW} height={VH} fill="#1a0604" opacity={0.35} />
      <g transform="translate(560 1700)">
        <MusafirFront x={0} y={0} s={2.0} look={RICH_ASH} pose={{ t: 0, eyeOpen: 1, brow: -1, wide: 1, lookX: -0.3, lookY: -0.05, mouth: "open", talk: 0.9, tilt: 6, turn: -0.1, hands: "none" }} light="l" />
      </g>
      <rect width={VW} height={VH} fill="url(#cred)" style={{ mixBlendMode: "screen" }} />
      {/* the gold cup falling from his life, red drink flying */}
      <g transform="translate(250 1380) rotate(-48)">
        {[0, 1, 2].map((k) => (
          <path key={k} d={`M ${-120 - k * 40} ${-30 + k * 30} L ${-260 - k * 50} ${-40 + k * 30}`} stroke="#fff2d0" strokeWidth={8} opacity={0.5} strokeLinecap="round" />
        ))}
        <path d="M -70 -90 L 70 -90 Q 64 0 0 14 Q -64 0 -70 -90 Z" fill="#f0c040" stroke="#7a4a08" strokeWidth={7} />
        <rect x={-10} y={14} width={20} height={60} fill="#e0a830" stroke="#7a4a08" strokeWidth={5} />
        <ellipse cx={0} cy={80} rx={52} ry={14} fill="#e0a830" stroke="#7a4a08" strokeWidth={5} />
        <ellipse cx={0} cy={-88} rx={66} ry={12} fill="#a01828" />
        {Array.from({ length: 9 }, (_, i) => (
          <circle key={i} cx={-20 + i * 22} cy={-120 - (i % 3) * 30 - i * 8} r={10 + (i % 3) * 5} fill="#b01828" />
        ))}
      </g>
      {/* ash flakes */}
      {Array.from({ length: 50 }, (_, i) => (
        <rect key={i} x={(i * 211) % VW} y={500 + ((i * 337) % 1400)} width={8 + (i % 4) * 5} height={5 + (i % 3) * 3} fill={i % 3 ? "#7a7470" : "#b0aaa2"} opacity={0.8} transform={`rotate(${i * 41} ${(i * 211) % VW} ${500 + ((i * 337) % 1400)})`} />
      ))}
      {/* stopwatch at one second */}
      <g transform="translate(880 760) rotate(8)">
        <circle r={150} fill="#ff2b2b" opacity={0.5} filter="url(#cblur)" />
        <rect x={-26} y={-178} width={52} height={36} rx={8} fill="#e8e0d0" stroke="#0c0608" strokeWidth={8} />
        <circle r={140} fill="#fbf6ea" stroke="#0c0608" strokeWidth={14} />
        <circle r={116} fill="none" stroke="#ff2b2b" strokeWidth={22} strokeDasharray={`${(2 * Math.PI * 116) / 60} ${2 * Math.PI * 116}`} transform="rotate(-90)" />
        <line x1={0} y1={0} x2={0} y2={-104} stroke="#ff2b2b" strokeWidth={12} strokeLinecap="round" transform="rotate(6)" />
        <circle r={14} fill="#0c0608" />
        <text y={70} textAnchor="middle" fontFamily="'DejaVu Sans', sans-serif" fontWeight={900} fontSize={56} fill="#0c0608">
          1 SEC
        </text>
      </g>
      <rect width={VW} height={VH} fill="url(#ctop)" />
    </svg>
    <div style={{ position: "absolute", top: 130, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", transform: "rotate(-3deg)" }}>
      <div style={thumbText(96, "#ffffff", 14)}>{lang === "en" ? "A lifetime of luxury…" : "Poori zindagi ki aish…"}</div>
      <div style={{ ...thumbText(176, "#ffd83a", 20), marginTop: 10 }}>{lang === "en" ? "gone in 1 sec?" : "1 second mein?"}</div>
    </div>
  </AbsoluteFill>
);

// ------------------------------------------------------------------ scenes
const scene = (id: Sid): SceneVisual => ({
  nominal: [A(id), B(id)],
  beats: [0, 1, 2, 3].map((i) => L[`${id}#${i}`]).filter((x): x is number => x !== undefined),
  world: (f) => <World f={f} />,
  render: (f, ctx) => <Picture f={f} ctx={ctx} />,
});

export const ekDubkiVisuals: FilmVisuals = {
  inspect: (f) => ({
    closeUp: kindAt(f) !== "w",
    shot: shotAt(f),
    actors: actorsAt(f)
      .filter((a) => (a.o ?? 1) > 0.2)
      .map(({ key, at, h, face, sit }) => ({ key, at, h: sit ? h * 0.62 : h, face })),
    solids: [],
  }),
  scenes: Object.fromEntries(SIDS.map((id) => [id, scene(id)])),
  sfx: SFX,
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
  thumbnails: [ThumbCard, ThumbSplit, ThumbCup],
  noCaptions: (f) => !!cardAt(f),
};
