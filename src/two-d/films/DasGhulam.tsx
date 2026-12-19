// "Das Ghulam, Ek Kalima" (Sahih al-Bukhari 6403; owner 2026-12-19, style Hybrid 3D Real, Short ~40 s, gold card yes).
// A rich man pays gold and ten chained men walk free; a labourer with an empty pocket watches. By evening his reward is
// the same: he said one dhikr a hundred times. World: the MDN bazaar's east end turned into a market square (RealMandi:
// plank platform under a faded red awning, the chain on the deck, the trader's table) + the masjid's west wall with a
// palm where he sits; the light runs from late morning to golden hour to violet dusk with clay lamps (SebSky u).
// People: Look-pool picks logged in films/look-pool-log.json (mazdoor 9401 p2 lead, buzurg-ganja 9402, kisan 9403 as
// the trader, ameer 9404, pardesi 9405); the ten freed men are mixed archetypes + skins (seeds 9410..9419) in plain
// undyed cloth. The Prophet ﷺ is only quoted by the narrator; nobody holy is drawn; Shaitan has no figure (smoke only).
// One picture every ~2-4 s on the narrator's word (word times from films/das-ghulam-ek-kalima/words-ur.json), soft dips.
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx, type SceneVisual } from "../film/types";
import { blink, VH, VW } from "../kit";
import { CameraRig, moveShot, PostFX, Blob, shotCamera, project, type Shot, type V3 } from "../../three-d/library/World3D";
import { SebSky } from "../../three-d/library/Orchard3D";
import { RealSebLights } from "../../three-d/library/RealOrchard";
import { FarHills } from "../../three-d/library/RealWorld";
import { Dust3D } from "../../three-d/library/Feel3D";
import { RealMadinah } from "../../three-d/library/RealMadinah";
import { GM, RealMandi } from "../../three-d/library/RealMandi";
import { Puppets3D, type Puppet3DActor } from "../library/Puppet3D";
import type { Look, MusafirPose } from "../Musafir";
import { MusafirFront, type FrontPose } from "../FrontFace";
import { poolLook, poolScale } from "../library/LookPool";
import { HandPalm } from "../library/HandPalm";
import { TilawatCard, useAmiriQuran } from "../film/Tilawat";
import { R } from "./DasGhulamClock";

type SId = keyof typeof R;
const SIDS = Object.keys(R) as SId[];
const A = (id: SId) => R[id][0];
const B = (id: SId) => R[id][1];
const cl = (v: number) => Math.max(0, Math.min(1, v));
const ck = (f: number, a: number, b: number) => cl((f - a) / Math.max(1, b - a));
const io = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const ik = (f: number, a: number, b: number) => io(ck(f, a, b));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const sn = (f: number, p: number, ph = 0) => Math.sin(f / p + ph);
const hs = (i: number, j: number) => {
  const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const sh = (pos: V3, at: V3, fov = 40, roll = 0): Shot => ({ pos, at, fov, roll });
const drift = (f: number, s: Shot, a = 0.03): Shot => ({ ...s, pos: [s.pos[0] + sn(f, 37) * a, s.pos[1] + sn(f, 29) * a * 0.7, s.pos[2] + sn(f, 43) * a * 0.5] });

// ------------------------------------------------------------------ people (Look pool, logged)
const MAZDOOR: Partial<Look> = poolLook("mazdoor", 9401, 2);
const BUZURG: Partial<Look> = poolLook("buzurg-ganja", 9402, 0);
const TRADER: Partial<Look> = poolLook("kisan", 9403, 1);
const AMEER: Partial<Look> = poolLook("ameer", 9404, 2);
const PARDESI: Partial<Look> = poolLook("pardesi", 9405, 0);
const H_M = 1.74 * poolScale("mazdoor");
const H_B = 1.62 * poolScale("buzurg-ganja");
const H_T = 1.72 * poolScale("kisan");
const H_A = 1.73 * poolScale("ameer");
const H_P = 1.84 * poolScale("pardesi");
/** the ten men: mixed archetypes so faces, builds and skins differ along the row; plain undyed cloth */
const RAGS: [string, string][] = [
  ["#cbb894", "#a99870"],
  ["#8e6e4e", "#6e5238"],
  ["#d6c8a8", "#b4a684"],
  ["#6e7a86", "#56606a"],
  ["#a8673e", "#874f2e"],
  ["#9a8a6a", "#7c6e52"],
];
const SLAVE_IDS = ["naujawan", "pardesi", "dukaandaar", "mazdoor", "kisan", "naujawan", "mazdoor", "dukaandaar", "pardesi", "kisan"];
const SLAVES = SLAVE_IDS.map((id, i) => {
  const l = poolLook(id, 9410 + i, i % 3);
  const bare = i % 3 !== 1;
  const look: Partial<Look> = {
    ...l,
    robe: RAGS[(i * 5) % 6][0],
    robeShade: RAGS[(i * 5) % 6][1],
    sash: "#6a5a44",
    vest: undefined,
    shawl: undefined,
    crown: undefined,
    shoulderCloth: undefined,
    headwear: bare ? "none" : "turban",
    hair: 1,
    turban: "#d8cdb4",
    turbanShade: "#b8ac90",
  };
  return { look, h: 1.7 * poolScale(id) * (0.95 + 0.09 * hs(i, 4)) };
});
const base = (f: number, seed: number): Partial<MusafirPose> => ({ time: f / 30, step: 0, walk: 0, eyeOpen: blink(f, seed) });

// ------------------------------------------------------------------ key frames (Urdu voice; words-ur.json)
const K = {
  BAG: 41, // "…sona diya": the gold bag lands on the table
  KEYS: 47, // the trader lifts the key ring
  ROW: 57, // "das ghulam azad hue": along the platform
  FREE0: 61, // the first cuffs open, then one man every FREE_STEP frames
  POCKET: 100, // "aur is mazdoor ki jeb…": his palm
  EMPTY: 121, // "khaali": he shakes the empty pouch
  WALK: 160, // "Phir bhi… shaam tak": the walk, the sun runs
  SIT: 268, // "Kaise?": he reaches the wall and sits
  COUNT: 352, // "Usne bas ek kalima padha… sau baar": the fingers
  CRANE: 438, // "Nabi ﷺ ne farmaya: jo sau baar kahe…"
  CARD: 556, // the kalima on the gold card
  CARD_CU: 662,
  REPLAY: 790, // "use das ghulam azad karne ka sawaab": the platform again, in gold
  NEKI: 853, // "sau nekiyan": a hundred lights
  MAAF: 893, // "sau gunah maaf": the dust blows off him
  HOME: 925, // "Aur shaam tak Shaitan se hifazat": the walk home at dusk
  SHAITAN: 963,
  ASK: 1020, // "Aur aap… aaj ye sau baar kahenge?"
  END_CARD: 1078,
};
const FREE_STEP = 3;
const REPLAY_FREE0 = 800;
const COUNT_FROM = 372; // the thumb starts on "Usne"
const COUNT_N0 = 386; // the counter runs 1..100 from "ek kalima" to "sau baar"
const COUNT_N1 = 432;
const CARD_LINE = 559; // s3-kalima#2 starts
const CARD_FRAMES = 205;
const CARD_OUT = CARD_LINE + CARD_FRAMES - 12; // the camera starts tilting down to him as the card fades
const CHIPS = [
  { at: 814, ur: "10 ghulam azad", en: "10 slaves freed", col: "#ffd25a" },
  { at: 864, ur: "+100 nekiyan", en: "+100 good deeds", col: "#b8f07a" },
  { at: 898, ur: "100 gunah maaf", en: "100 sins erased", col: "#ffffff" },
];

// ------------------------------------------------------------------ light: late morning -> golden -> violet dusk -> lamps
const uAt = (f: number) => {
  if (f < K.WALK) return 0.03;
  if (f < K.SIT) return lerp(0.03, 0.115, ik(f, K.WALK + 20, K.SIT));
  if (f < K.CARD) return lerp(0.115, 0.16, ck(f, K.SIT, K.CARD));
  if (f < K.REPLAY) return lerp(0.16, 0.205, ck(f, K.CARD, K.REPLAY));
  if (f < K.NEKI) return 0.05; // the replay: the morning again, in gold
  if (f < K.HOME) return lerp(0.21, 0.225, ck(f, K.NEKI, K.HOME));
  if (f < K.ASK) return lerp(0.24, 0.29, ck(f, K.HOME, K.ASK));
  return 0.3;
};
const lampsAt = (f: number) => (f < K.CARD ? 0 : f < K.REPLAY ? ik(f, K.CARD + 40, K.CARD + 170) : f < K.NEKI ? 0 : 1);
const TONE = {
  sun: "brightness(1.03) saturate(1.06) sepia(0.08)",
  gold: "brightness(1.0) saturate(1.1) sepia(0.24)",
  dusk: "brightness(0.86) saturate(0.98) sepia(0.16) hue-rotate(-8deg)",
  lamp: "brightness(0.95) saturate(1.08) sepia(0.26)",
  vision: "brightness(1.1) saturate(1.2) sepia(0.42)",
};
const toneAt = (f: number) => {
  if (f < K.WALK) return TONE.sun;
  if (f < K.CRANE) return f < K.SIT ? TONE.sun : TONE.gold;
  if (f < K.REPLAY) return f < K.CARD ? TONE.gold : TONE.dusk;
  if (f < K.NEKI) return TONE.vision;
  if (f < K.ASK) return f < K.MAAF ? TONE.dusk : `brightness(${lerp(0.86, 0.98, ik(f, K.MAAF, K.MAAF + 30))}) saturate(1.0) sepia(0.18) hue-rotate(-6deg)`;
  return TONE.lamp;
};

// ------------------------------------------------------------------ things in the fist (drawn behind the fist; down = screen down)
/** an iron cuff round the wrist + its chain hanging to the deck; `drop` 0..1 = it splits open and falls away */
const cuffHeld = (f: number, seed: number, drop: number): React.ReactNode | undefined => {
  if (drop >= 1) return undefined;
  const fall = drop * drop * 170;
  const open = cl(drop * 3);
  const sw = Math.sin(f / 9 + seed) * 3 * (1 - drop);
  const iron = "#3c3c44";
  const links: React.ReactNode[] = [];
  for (let k = 0; k < 13; k++) {
    const y = -10 + k * 12.5;
    const x = sw * (k / 13) + (drop > 0 ? drop * 18 * Math.sin(k * 0.9 + seed) : 0);
    links.push(k % 2 ? <rect key={k} x={x - 2.2} y={y - 6} width={4.4} height={12.5} rx={2.2} fill={iron} /> : <ellipse key={k} cx={x} cy={y} rx={5.6} ry={8} fill="none" stroke={iron} strokeWidth={3.4} />);
  }
  return (
    <g transform={`translate(0 ${fall})`} opacity={1 - drop * 0.85}>
      <g opacity={1 - open * 0.6}>{links}</g>
      <g transform={`rotate(${-open * 38} -18 -24)`}>
        <rect x={-19} y={-31} width={19} height={14} rx={3} fill="#4a4a54" stroke="#1c1c22" strokeWidth={2.4} />
        <rect x={-17} y={-29} width={15} height={3} rx={1.5} fill="#9a9aa6" opacity={0.7} />
        <circle cx={-12} cy={-21} r={1.8} fill="#1c1c22" />
      </g>
      <g transform={`rotate(${open * 38} 18 -24)`}>
        <rect x={0} y={-31} width={19} height={14} rx={3} fill="#4a4a54" stroke="#1c1c22" strokeWidth={2.4} />
        <rect x={2} y={-29} width={15} height={3} rx={1.5} fill="#9a9aa6" opacity={0.7} />
        <circle cx={12} cy={-21} r={1.8} fill="#1c1c22" />
      </g>
    </g>
  );
};
/** the rich man's heavy jute bag of gold, held by its tied neck */
const goldBag = (): React.ReactNode => (
  <g transform="translate(0 2)">
    <path d="M -9 2 Q -32 20 -27 46 Q -17 66 0 66 Q 17 66 27 46 Q 32 20 9 2 Z" fill="#b08a52" stroke="#4a3418" strokeWidth={2.6} />
    <path d="M -18 30 Q 0 40 20 28" fill="none" stroke="#8a6a3a" strokeWidth={2.4} />
    {[[-10, 44], [6, 50], [14, 36]].map(([x, y], i) => (
      <ellipse key={i} cx={x} cy={y} rx={6} ry={4.5} fill="#e8b84a" opacity={0.55} />
    ))}
    <path d="M -9 2 Q 0 -6 9 2" fill="none" stroke="#6a4a1a" strokeWidth={5} strokeLinecap="round" />
  </g>
);
/** the trader's iron key ring */
const keysHeld = (f: number): React.ReactNode => (
  <g transform={`rotate(${7 * Math.sin(f / 4)})`}>
    <circle cx={0} cy={12} r={12} fill="none" stroke="#55555e" strokeWidth={4} />
    {[-8, 2, 10].map((x, i) => (
      <g key={i} transform={`translate(${x} 22) rotate(${(i - 1) * 14})`}>
        <circle cx={0} cy={2} r={4.5} fill="none" stroke="#55555e" strokeWidth={3} />
        <rect x={-2} y={6} width={4} height={24} fill="#55555e" />
        <rect x={-2} y={24} width={9} height={4} fill="#55555e" />
      </g>
    ))}
  </g>
);
/** the labourer's cloth bundle */
const bundleHeld = (): React.ReactNode => (
  <g transform="translate(0 2)">
    <path d="M -6 -6 L -11 8 M 6 -6 L 11 8" stroke="#8a7650" strokeWidth={5} strokeLinecap="round" />
    <path d="M -11 4 Q -40 22 -33 52 Q -21 72 0 72 Q 21 72 33 52 Q 40 22 11 4 Z" fill="#c9b48a" stroke="#5a4628" strokeWidth={2.6} />
    <path d="M -22 32 Q 0 42 24 30" fill="none" stroke="#a8946a" strokeWidth={3} />
  </g>
);

// ------------------------------------------------------------------ actors
type Plan = {
  kind: "face" | "world" | "macro";
  shot: Shot;
  focus: V3;
  range: number;
  actors: Puppet3DActor[];
  face?: FaceSpec;
  macro?: "count";
  fx?: "replay" | "neki" | "smoke";
  hero?: V3;
  bloom?: number;
  dust?: boolean;
  bag?: number;
  freed?: number;
  bundle?: number;
};
type FaceSpec = { pose: Partial<FrontPose>; s0?: number; push?: number; x?: number; y?: number; light?: "l" | "r"; a: number; b: number; pouch?: boolean };
const empty: Puppet3DActor[] = [];
const P = (key: string, look: Partial<Look>, h: number, at: V3, face: V3, pose: Partial<MusafirPose>, extra: Partial<Puppet3DActor> = {}): Puppet3DActor => ({ key, at, face, h, look, pose, light: "r", ...extra });

/** the ten men on the deck; t0 = frame the first cuffs open (null = still chained) */
const slaveRow = (f: number, t0: number | null): Puppet3DActor[] =>
  SLAVES.map((s, i) => {
    const ft = t0 === null ? 1e9 : t0 + (9 - i) * FREE_STEP; // near (right end) to far
    const drop = ck(f, ft, ft + 10);
    const joy = ik(f, ft + 3, ft + 16);
    const up = i % 2 === 0; // every other man lifts both hands, the others rub their wrists
    const armF: [number, number] = up ? [lerp(12, 150, joy), lerp(16, 22, joy)] : [lerp(12, 46, joy), lerp(16, 86, joy)];
    const armB: [number, number] = up ? [lerp(8, 138, joy), lerp(14, 28, joy)] : [lerp(8, 40, joy), lerp(14, 80, joy)];
    return P(
      `s${i}`,
      s.look,
      s.h,
      GM.man(i),
      [0.18 * Math.sin(i * 2.3), 0, 1],
      { ...base(f, 20 + i), lean: lerp(5, -2, joy), headTilt: lerp(17 + 3 * sn(f, 31, i), -9, joy), armF, armB, brow: lerp(-0.6, 0.6, joy), mouth: joy > 0.5 ? "smile" : "sad", look: lerp(0, 0.3 * Math.sin(i), joy), grip: drop < 1 },
      { holdF: cuffHeld(f, i, drop), holdB: cuffHeld(f, i + 0.5, drop) },
    );
  });

const ameerAtTable = (f: number): Puppet3DActor => {
  const give = ik(f, 12, K.BAG);
  const after = ik(f, K.BAG, K.BAG + 14);
  return P("ameer", AMEER, H_A, GM.AMEER, [0.8, 0, -0.55], { ...base(f, 3), lean: lerp(2, 10, give) - 5 * after, headTilt: 6 + 4 * give, armF: [lerp(24, 72, give) - 40 * after, lerp(34, 8, give) + 20 * after], armB: [-4, 16], brow: 0.15, mouth: "neutral", look: 0.3 }, { holdF: f < K.BAG ? goldBag() : undefined, light: "l" });
};
const trader = (f: number): Puppet3DActor => {
  const lift = ik(f, K.KEYS, K.KEYS + 10);
  return P("trader", TRADER, H_T, GM.SELLER, [-0.55, 0, 0.85], { ...base(f, 9), lean: 4, headTilt: lerp(10, -4, lift), armF: [lerp(20, 128, lift), lerp(40, 18, lift)], armB: [10, 40], brow: lerp(-0.1, 0.2, lift), mouth: "neutral", look: -0.2 }, { holdF: keysHeld(f) });
};
const crowd = (f: number, gasp = 0): Puppet3DActor[] => [
  P("buzurg", BUZURG, H_B, [19.2, 0, 1.0], [0.5, 0, -1], { ...base(f, 7), lean: 12, headTilt: lerp(6, -6, gasp), armF: [lerp(40, 70, gasp), 30], armB: [40, 34], brow: lerp(0.1, 0.7, gasp), mouth: gasp > 0.5 ? "open" : "neutral", look: 0.2 }),
  P("pardesi", PARDESI, H_P, [24.9, 0, 0.6], [-0.35, 0, -1], { ...base(f, 11), lean: 4, headTilt: lerp(4, -4, gasp), armF: [lerp(20, 60, gasp), lerp(30, 90, gasp)], armB: [-4, 14], brow: lerp(0, 0.6, gasp), mouth: gasp > 0.5 ? "smile" : "neutral", look: 0.1 }),
];

/** the labourer walking (x, z), the bundle in his front hand */
const walker = (f: number, at: V3, face: V3, pose: Partial<MusafirPose> = {}, bundle = true): Puppet3DActor =>
  P("mazdoor", MAZDOOR, H_M, at, face, { ...base(f, 5), walk: 1, step: f / 5.2, lean: 5, headTilt: 4, armF: [10, 16], armB: [-8, 14], brow: -0.25, mouth: "neutral", look: 0.2, grip: true, ...pose }, { hero: true, holdF: bundle ? bundleHeld() : undefined, light: "l" });
/** sitting against the wall: counting on the raised right hand, lips moving with the dhikr */
const sitter = (f: number, k = 1, count = 1, pose: Partial<MusafirPose> = {}): Puppet3DActor =>
  P(
    "mazdoor",
    MAZDOOR,
    H_M,
    GM.SEAT,
    [-1, 0, 0.3],
    {
      ...base(f, 5),
      kneel: k,
      lean: 4,
      headTilt: 8 + 2 * sn(f, 11),
      armF: [lerp(10, 36, count), lerp(30, 78 + 5 * Math.sin(f / 4), count)],
      armB: [8, 30],
      brow: 0.25,
      mouth: "smile",
      talk: count * (0.16 + 0.18 * Math.abs(Math.sin(f / 3))),
      look: 0.1,
      ...pose,
    },
    { hero: true, light: "l" },
  );

// ------------------------------------------------------------------ the shot plan (every frame of the film)
const faceBg = (f: number, pos: V3, at: V3, extra: Partial<Plan>): Plan => ({ kind: "face", shot: drift(f, sh(pos, at, 40), 0.015), focus: pos, range: 0.3, actors: empty, ...extra });
const ROW_SHOT_A = sh([31.2, 1.7, 1.8], [24.4, 1.4, -3.2], 50);
const ROW_SHOT_B = sh([31.05, 1.72, 1.65], [24.6, 1.38, -3.2], 49);
const WALK0: V3 = [25.0, 0, 2.3];
const WALK1: V3 = [29.6, 0, 2.95];
const HOME0: V3 = [24.2, 0, 1.15];
const HOME1: V3 = [18.9, 0, 0.55];

const planAt = (f: number): Plan => {
  // ---------------------------------------------------------------- s1: the market square
  if (f < K.ROW) {
    // frame 0: his face, lower left, looks up at the platform; behind him the rich man sets the gold bag on the table
    const k = ck(f, 0, K.ROW);
    const s = moveShot(f, 0, K.ROW, sh([19.8, 0.8, 4.8], [21.1, 1.75, -1.8], 44), sh([19.95, 0.84, 4.5], [21.15, 1.72, -1.8], 43));
    return {
      kind: "face",
      shot: drift(f, s, 0.015),
      focus: [21.6, 1.2, -1.0],
      range: 3,
      actors: [ameerAtTable(f), trader(f), ...slaveRow(f, null), ...crowd(f)],
      face: { a: 0, b: K.ROW, s0: 1.15, push: 0.1, x: VW * 0.27, y: 1650, light: "r", pose: { brow: -0.65, lookX: 0.6, lookY: lerp(-0.35, -0.05, ik(f, 20, K.BAG)), mouth: "neutral", tilt: 3, turn: lerp(0.3, 0.42, k) } },
      bag: f >= K.BAG ? 1 : 0,
      dust: true,
    };
  }
  if (f < K.POCKET) {
    // low along the row: the cuffs open one after another, near to far
    const s = moveShot(f, K.ROW, K.POCKET, ROW_SHOT_A, ROW_SHOT_B);
    return { kind: "world", shot: drift(f, s, 0.012), focus: GM.man(7), range: 4, actors: [...slaveRow(f, K.FREE0), ...crowd(f, ik(f, K.FREE0 + 20, K.FREE0 + 40))], bag: 1, dust: true };
  }
  if (f < K.WALK) {
    // his face over his hands: he turns the pouch upside down and shakes it; only dust
    const k = ck(f, K.POCKET, K.WALK);
    return faceBg(f, [21.0, 1.45, 3.9], [24.0, 1.4, -1.5], {
      face: { a: K.POCKET, b: K.WALK, s0: 1.28, push: 0.12, y: 1500, light: "r", pouch: true, pose: { hands: "hold", handsUp: lerp(0.86, 1, ik(f, K.POCKET, K.POCKET + 12)) + (f >= K.EMPTY ? 0.022 * Math.sin((f - K.EMPTY) * 1.8) * (1 - ck(f, K.EMPTY, K.EMPTY + 26)) : 0), holdW: 96, brow: lerp(-0.55, -0.8, ik(f, K.EMPTY, K.EMPTY + 10)), lookX: 0, lookY: lerp(0.55, 0.2, ik(f, K.EMPTY + 22, K.EMPTY + 36)), mouth: "sad", tilt: lerp(4, -2, k), turn: lerp(-0.12, 0.05, k) } },
      bag: 1,
      freed: 1,
    });
  }
  // ---------------------------------------------------------------- s2: the day runs out
  if (f < K.SIT) {
    // he walks off past the empty platform (the chain and the open cuffs lie on the deck); the sun runs to evening
    const k = ck(f, K.WALK, K.SIT + 12);
    const at: V3 = [lerp(WALK0[0], WALK1[0], k), 0, lerp(WALK0[2], WALK1[2], k)];
    const q = ik(f, K.WALK, K.SIT);
    const s = sh([at[0] - lerp(1.0, 1.6, q), lerp(1.5, 1.35, q), at[2] + lerp(3.6, 3.0, q)], [at[0] + lerp(0.2, 0.7, q), 1.1, at[2] - lerp(1.2, 0.5, q)], 42);
    return { kind: "world", shot: drift(f, s, 0.02), focus: at, range: 2.6, actors: [walker(f, at, [1, 0, 0.12])], hero: at, bag: 1, freed: 1, dust: true };
  }
  if (f < K.COUNT) {
    // he reaches the masjid's wall, turns and sits under the palm; the bundle goes down beside him
    const k = ck(f, K.SIT, K.SIT + 30);
    const sit = ik(f, K.SIT + 30, K.SIT + 50);
    const at: V3 = [lerp(WALK1[0], GM.SEAT[0], io(k)), 0, lerp(WALK1[2], GM.SEAT[2], io(k))];
    const s0 = moveShot(f, K.SIT, K.COUNT, sh([28.0, 0.98, 5.0], [31.0, 0.85, 3.4], 40), sh([29.25, 0.92, 4.3], [31.0, 0.75, 3.4], 38));
    const s: Shot = { ...s0, at: [lerp(at[0], s0.at[0], io(k)), s0.at[1], lerp(at[2], s0.at[2], io(k))] };
    const a =
      k < 1
        ? walker(f, at, [1, 0, 0.3])
        : P("mazdoor", MAZDOOR, H_M, GM.SEAT, [-1, 0, 0.3], { ...base(f, 5), kneel: sit, lean: lerp(8, 4, sit), headTilt: lerp(10, 4, sit), armF: [lerp(10, 26, sit), lerp(16, 50, sit)], armB: [lerp(-8, 18, sit), lerp(14, 48, sit)], brow: lerp(-0.2, 0.1, sit), mouth: "neutral", look: 0.1, grip: f < K.SIT + 44 }, { hero: true, holdF: f < K.SIT + 44 ? bundleHeld() : undefined, light: "l" });
    return { kind: "world", shot: drift(f, s, 0.012), focus: GM.SEAT, range: 2, actors: [a], hero: GM.SEAT, bag: 1, freed: 1, bundle: f >= K.SIT + 44 ? 1 : 0 };
  }
  // ---------------------------------------------------------------- s3: one kalima, a hundred times
  if (f < K.CRANE) return { kind: "macro", macro: "count", shot: sh([29.6, 0.95, 4.2], [31.0, 0.8, 3.4], 40), focus: GM.SEAT, range: 0.3, actors: empty, bag: 1, freed: 1, bundle: 1 };
  if (f < K.CARD) {
    // crane up: he sits small by the masjid's wall, counting; over the wall the palm-roofed hall in the low sun
    const k = ck(f, K.CRANE, K.CARD);
    const s = moveShot(f, K.CRANE, K.CARD, sh([29.2, 1.05, 4.7], [31.0, 0.85, 3.4], 40), sh([27.4, 3.4, 6.0], [31.5, 2.0, 2.8], 46));
    return { kind: "world", shot: drift(f, s, 0.02), focus: GM.SEAT, range: lerp(2, 4, k), actors: [sitter(f)], hero: GM.SEAT, bag: 1, freed: 1, bundle: 1, bloom: 0.5, dust: true };
  }
  if (f < K.REPLAY) {
    // one continuous move under the card: he sits low in the frame below it, then the camera tilts down to him as it fades
    const A = sh([26.9, 1.7, 6.6], [31.0, 2.05, 3.4], 40);
    const B2 = sh([27.6, 1.6, 7.0], [31.0, 2.0, 3.4], 38);
    const C = sh([28.3, 1.45, 6.2], [31.0, 1.85, 3.4], 38);
    const D = sh([28.7, 1.25, 5.6], [31.0, 0.95, 3.4], 40);
    const s = f < K.CARD_CU ? moveShot(f, K.CARD, K.CARD_CU, A, B2) : f < CARD_OUT ? moveShot(f, K.CARD_CU, CARD_OUT, B2, C) : moveShot(f, CARD_OUT, K.REPLAY, C, D);
    return { kind: "world", shot: drift(f, s, 0.012), focus: GM.SEAT, range: 2.4, actors: [sitter(f)], hero: GM.SEAT, bag: 1, freed: 1, bundle: 1, bloom: 0.62 };
  }
  // ---------------------------------------------------------------- s4: the reward
  if (f < K.NEKI) {
    // the picture of the reward: the platform again, in gold, the cuffs fall once more
    const s = moveShot(f, K.REPLAY, K.NEKI, sh([31.2, 1.62, 1.7], [24.5, 1.45, -3.2], 50), sh([31.05, 1.65, 1.55], [24.65, 1.42, -3.2], 49));
    return { kind: "world", shot: drift(f, s, 0.012), focus: GM.man(7), range: 4, actors: slaveRow(f, REPLAY_FREE0), fx: "replay", bag: 0, bloom: 0.8 };
  }
  if (f < K.HOME) {
    const s = moveShot(f, K.NEKI, K.HOME, sh([28.4, 1.35, 6.4], [31.0, 1.25, 3.4], 42), sh([28.9, 1.25, 5.9], [31.0, 1.15, 3.4], 40));
    return { kind: "world", shot: drift(f, s, 0.012), focus: GM.SEAT, range: 2, actors: [sitter(f)], fx: "neki", hero: GM.SEAT, bag: 1, freed: 1, bundle: 1, bloom: 0.7 };
  }
  if (f < K.ASK) {
    // home at dusk along the lamp-lit street; smoke creeps out of the shadows and turns away from him
    const k = ck(f, K.HOME, K.ASK + 8);
    const at: V3 = [lerp(HOME0[0], HOME1[0], k), 0, lerp(HOME0[2], HOME1[2], k)];
    const q = ck(f, K.HOME, K.ASK);
    const s = sh([at[0] - lerp(3.2, 2.7, q), lerp(1.5, 1.42, q), at[2] + lerp(1.9, 1.5, q)], [at[0] + 0.25, 1.12, at[2] - 0.15], 42);
    return { kind: "world", shot: drift(f, s, 0.015), focus: at, range: 2.4, actors: [walker(f, at, [-1, 0, -0.08], { brow: 0.3, mouth: "smile", look: -0.2 })], fx: "smoke", hero: at, bag: 1, freed: 1, bloom: 0.75 };
  }
  // ---------------------------------------------------------------- s5: the question
  const k = ck(f, K.ASK, B("s5-sawal"));
  return faceBg(f, [17.0, 1.55, 2.4], [21.0, 1.4, -1.5], {
    face: {
      a: K.ASK,
      b: B("s5-sawal"),
      s0: 1.55,
      push: 0.22,
      y: 1460 + 260 * ik(f, K.END_CARD - 12, K.END_CARD + 10),
      light: "l",
      pose: { brow: lerp(0.2, 0.45, k), lookX: lerp(-0.4, 0, ik(f, K.ASK + 6, K.ASK + 16)), lookY: 0, mouth: "smile", tilt: lerp(-3, 2, k), turn: lerp(-0.25, 0, ik(f, K.ASK, K.ASK + 20)) },
    },
    bag: 1,
    freed: 1,
    bloom: 0.75,
  });
};

// ------------------------------------------------------------------ 3D world
const World: React.FC<{ f: number; plan?: Plan }> = ({ f, plan }) => {
  const t = f / 30;
  const p = plan ?? planAt(f);
  const u = uAt(f);
  const at: V3 = [p.focus[0], 0, p.focus[2]];
  return (
    <>
      <CameraRig shot={p.shot} />
      <SebSky u={u} />
      <RealSebLights u={u} at={at} shadow={20} ambBoost={u > 0.18 ? 1.35 : 1.12} />
      <FarHills />
      <RealMadinah t={t} near={p.shot.pos[0]} />
      <RealMandi t={t} bag={p.bag ?? 0} lamps={lampsAt(f)} freed={p.freed ?? 0} bundle={p.bundle ?? 0} />
      {p.dust && <Dust3D c={[p.focus[0], 1.2, p.focus[2]]} t={t} r={6} n={150} />}
      {p.actors
        .filter((a) => a.at[1] < 0.1)
        .map((a) => (
          <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.24} opacity={0.3} />
        ))}
      <PostFX focus={p.focus} range={p.range} bloom={p.bloom ?? 0.4} saturation={0.12} contrast={0.12} brightness={0.0} />
    </>
  );
};

// ------------------------------------------------------------------ 2D layer
const FaceCU: React.FC<{ f: number; spec: FaceSpec; tone?: string }> = ({ f, spec, tone }) => {
  const k = ck(f, spec.a, spec.b);
  const s = (spec.s0 ?? 1.7) + (spec.push ?? 0.2) * io(k);
  const x = (spec.x ?? VW / 2) + sn(f, 46) * 10 + (1 - io(k)) * 14;
  const y = (spec.y ?? 1650) + sn(f, 53) * 5;
  return (
    <>
      <rect width={VW} height={VH} fill="#1a120a" opacity={0.18} />
      <g transform={`translate(${x} ${y})`} style={tone ? { filter: tone } : undefined}>
        <MusafirFront x={0} y={0} s={s} look={MAZDOOR} pose={{ t: f / 30, eyeOpen: blink(f, 5), talk: 0, ...spec.pose }} light={spec.light} held={spec.pouch ? <PouchHeld f={f} /> : undefined} />
      </g>
    </>
  );
};

/** where the hero stands on screen: feet, middle of the body, pixels per metre */
const heroOnScreen = (shot: Shot, at: V3, h: number) => {
  const cam = shotCamera(shot, VW, VH);
  const feet = project(cam, at, VW, VH);
  const mid = project(cam, [at[0], at[1] + h * 0.55, at[2]], VW, VH);
  return { x: mid.x, y: mid.y, fy: feet.y, ppm: mid.pxPerM };
};

/** the empty jute pouch held upside down between his fists (front close-up); he shakes it on "khaali": only dust */
const PouchHeld: React.FC<{ f: number }> = ({ f }) => {
  // an upside-down money pouch: the fists grip its two bottom corners, the body hangs limp, the tied neck and the
  // open, ruffled mouth point down with the red cord dangling; on "khaali" it swings and only a little dust falls
  const shake = f >= K.EMPTY ? Math.sin((f - K.EMPTY) * 1.8) * (1 - ck(f, K.EMPTY, K.EMPTY + 26)) : 0;
  const sway = Math.sin(f / 9) * 4 + shake * 10;
  return (
    <g transform={`translate(0 -6) rotate(${shake * 3})`}>
      {/* the dark open mouth behind the ruffle */}
      <ellipse cx={0} cy={214} rx={50} ry={11} fill="#1e1208" />
      {/* the limp body, folds converging on the tied neck */}
      <path d="M -106 -16 Q -54 -32 0 -27 Q 54 -32 106 -16 Q 130 60 92 128 Q 62 172 30 184 L -30 184 Q -62 172 -92 128 Q -130 60 -106 -16 Z" fill="#8a5a30" stroke="#3a2410" strokeWidth={5} strokeLinejoin="round" />
      <path d="M -94 -8 Q -104 60 -66 126 Q -84 56 -72 -10 Z" fill="#a8743e" opacity={0.75} />
      <path d="M -62 0 Q -50 96 -20 178 M -18 -20 Q -12 80 -6 180 M 34 -18 Q 32 90 14 178 M 84 8 Q 84 110 30 176" fill="none" stroke="#5a3818" strokeWidth={4} opacity={0.6} strokeLinecap="round" />
      <path d="M -104 -10 Q -54 -26 0 -21 Q 54 -26 104 -10" fill="none" stroke="#5a3818" strokeWidth={3} strokeDasharray="7 6" opacity={0.8} />
      {/* a patch stitched on: a poor man's pouch */}
      <rect x={30} y={40} width={40} height={32} rx={4} fill="#b08a56" stroke="#4a3418" strokeWidth={3} transform="rotate(-10 50 56)" />
      <rect x={34} y={44} width={32} height={24} rx={2} fill="none" stroke="#4a3418" strokeWidth={2} strokeDasharray="4 4" transform="rotate(-10 50 56)" />
      {/* the tied neck: a red cord wound twice */}
      <path d="M -33 178 Q 0 188 33 178 L 33 194 Q 0 204 -33 194 Z" fill="#9a2e22" stroke="#3a1208" strokeWidth={4} strokeLinejoin="round" />
      <path d="M -31 186 Q 0 195 31 186" fill="none" stroke="#d8644e" strokeWidth={3} opacity={0.8} />
      {/* the ruffled mouth, open, facing down */}
      <path d="M -32 194 Q -50 204 -60 216 Q -46 210 -36 220 Q -24 210 -12 221 Q 0 211 12 221 Q 24 210 36 220 Q 46 210 60 216 Q 50 204 32 194 Z" fill="#9a683a" stroke="#3a2410" strokeWidth={4} strokeLinejoin="round" />
      {/* the cord ends dangle and swing */}
      <path d={`M 10 196 Q ${22 + sway} 224 ${14 + sway * 1.6} 252`} fill="none" stroke="#9a2e22" strokeWidth={6} strokeLinecap="round" />
      <path d={`M 20 194 Q ${40 + sway} 216 ${42 + sway * 1.4} 240`} fill="none" stroke="#9a2e22" strokeWidth={6} strokeLinecap="round" />
      <circle cx={14 + sway * 1.6} cy={256} r={7} fill="#7a1e16" stroke="#3a1208" strokeWidth={2.5} />
      <circle cx={42 + sway * 1.4} cy={244} r={7} fill="#7a1e16" stroke="#3a1208" strokeWidth={2.5} />
      {/* only dust falls out */}
      {Array.from({ length: 18 }, (_, i) => {
        const t0 = K.EMPTY + 2 + (i % 9) * 2;
        const k = ck(f, t0, t0 + 24);
        if (f < t0 || k >= 1) return null;
        return <circle key={i} cx={(hs(i, 1) - 0.5) * 70 + k * (hs(i, 2) - 0.5) * 50} cy={224 + k * 300} r={2.5 + hs(i, 3) * 3.5} fill="#d8c090" opacity={0.85 * (1 - k)} />;
      })}
    </g>
  );
};

const Macro: React.FC<{ f: number }> = ({ f }) => {
  const counting = f >= COUNT_FROM;
  const step = counting ? Math.floor((f - COUNT_FROM) / 4) : 0;
  const press = counting ? Math.abs(Math.sin(((f - COUNT_FROM) / 4) * Math.PI)) : 0;
  const rise = ik(f, K.COUNT, K.COUNT + 14);
  return (
    <>
      <rect width={VW} height={VH} fill="#1c140c" opacity={0.55} />
      <g transform={`translate(${VW / 2 + 10 * sn(f, 17)} ${lerp(1640, 1240, rise) + 6 * sn(f, 23)}) scale(${lerp(1.4, 1.58, ck(f, K.COUNT, K.CRANE))}) rotate(-6)`} style={{ filter: TONE.gold }}>
        <HandPalm look={MAZDOOR} mode="count" step={step} press={press} />
      </g>
      <Vignette />
    </>
  );
};
const Vignette: React.FC = () => (
  <>
    <defs>
      <radialGradient id="dg-v" cx="0.5" cy="0.45" r="0.75">
        <stop offset="0.45" stopColor="#000" stopOpacity={0} />
        <stop offset="1" stopColor="#000" stopOpacity={0.7} />
      </radialGradient>
    </defs>
    <rect width={VW} height={VH} fill="url(#dg-v)" />
  </>
);

/** the reward replay: gold sparkles + a warm vignette */
const ReplayFx: React.FC<{ f: number }> = ({ f }) => (
  <g>
    <defs>
      <radialGradient id="dg-gold" cx="0.5" cy="0.5" r="0.72">
        <stop offset="0.55" stopColor="#ffd27a" stopOpacity={0} />
        <stop offset="1" stopColor="#c88a2a" stopOpacity={0.55} />
      </radialGradient>
    </defs>
    <rect width={VW} height={VH} fill="url(#dg-gold)" />
    {Array.from({ length: 46 }, (_, i) => {
      const ph = (f / (9 + (i % 5)) + i * 1.7) % (Math.PI * 2);
      const o = Math.max(0, Math.sin(ph));
      const x = hs(i, 3) * VW;
      const y = 260 + hs(i, 5) * 1300 - ((f - K.REPLAY) * (0.6 + hs(i, 7))) % 200;
      const r = 3 + hs(i, 9) * 5;
      return (
        <g key={i} opacity={o * 0.9}>
          <circle cx={x} cy={y} r={r * 2.6} fill="#ffe08a" opacity={0.25} />
          <path d={`M ${x - r * 2} ${y} L ${x + r * 2} ${y} M ${x} ${y - r * 2} L ${x} ${y + r * 2}`} stroke="#fff4d0" strokeWidth={2} />
        </g>
      );
    })}
  </g>
);

/** "sau nekiyan": a hundred small lights rise around him; "sau gunah maaf": dark dust lifts off him and blows away */
const NekiFx: React.FC<{ f: number; hx: number; hy: number; fy: number; ppm: number }> = ({ f, hx, hy, fy, ppm }) => (
  <g>
    {Array.from({ length: 100 }, (_, i) => {
      const t0 = K.NEKI + (i % 50) * 0.55 + Math.floor(i / 50) * 7;
      const k = ck(f, t0, t0 + 58);
      if (f < t0 || k >= 1) return null;
      const x = hx + (hs(i, 1) - 0.5) * 1.9 * ppm + Math.sin(f / 11 + i) * 14;
      const y = fy + (hs(i, 2) - 0.7) * 0.5 * ppm - k * (360 + hs(i, 3) * 620);
      const r = 6 + hs(i, 4) * 7;
      const o = Math.sin(Math.PI * k);
      return (
        <g key={i} opacity={o}>
          <circle cx={x} cy={y} r={r * 3} fill="#ffd27a" opacity={0.3} />
          <circle cx={x} cy={y} r={r} fill="#fff4c4" />
        </g>
      );
    })}
    {Array.from({ length: 90 }, (_, i) => {
      const t0 = K.MAAF + (i % 30) * 0.7;
      const k = ck(f, t0, t0 + 36);
      if (f < t0 || k >= 1) return null;
      const x = hx + (hs(i, 5) - 0.5) * 0.6 * ppm + io(k) * (300 + hs(i, 6) * 420);
      const y = hy + (hs(i, 7) - 0.5) * 0.9 * ppm - io(k) * (140 + hs(i, 8) * 260) + Math.sin(k * 9 + i) * 12;
      const r = 4 + hs(i, 9) * 7;
      return <path key={`d${i}`} d={`M ${x - r} ${y} Q ${x} ${y - r * 1.3} ${x + r} ${y} Q ${x} ${y + r} ${x - r} ${y} Z`} fill="#241a22" opacity={0.85 * (1 - k * k)} />;
    })}
  </g>
);

/** "Shaitan se hifazat": dark smoke creeps out of the shadows towards him and turns back at a soft warm light (no figure) */
const SmokeFx: React.FC<{ f: number; hx: number; hy: number; ppm: number }> = ({ f, hx, hy, ppm }) => {
  const s0 = K.SHAITAN - 26;
  const glow = ik(f, K.SHAITAN - 10, K.SHAITAN + 8) * (1 - 0.15 * Math.sin(f / 5));
  const R1 = 0.62 * ppm;
  return (
    <g>
      <defs>
        <radialGradient id="dg-glow">
          <stop offset="0" stopColor="#ffe2a0" stopOpacity={0.36} />
          <stop offset="0.7" stopColor="#ffc870" stopOpacity={0.14} />
          <stop offset="1" stopColor="#ffc870" stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle cx={hx} cy={hy} r={R1 * 1.25} fill="url(#dg-glow)" opacity={glow} />
      <g style={{ filter: "blur(9px)" }}>
        {Array.from({ length: 6 }, (_, i) => {
          const ang = Math.PI * (0.62 + i * 0.36) + (i % 2 ? 0.2 : -0.1);
          const come = ik(f, s0 + i * 3, K.SHAITAN + 2);
          const back = ik(f, K.SHAITAN + 4 + i * 2, K.SHAITAN + 34 + i * 2);
          const fade = 1 - ck(f, K.SHAITAN + 20, K.SHAITAN + 44);
          if (f < s0 + i * 3 || fade <= 0) return null;
          const r0 = 1.75 * ppm;
          const rh = lerp(r0, R1 * 1.05, come) + back * (r0 - R1) * 0.7;
          // a tendril of soft dark puffs: thick far away, thin at the creeping tip, curling as it moves
          return (
            <g key={i} opacity={0.88 * fade}>
              {Array.from({ length: 22 }, (_, j) => {
                const q = j / 21;
                const r = lerp(r0 * 1.15, rh, q);
                const wob = Math.sin(q * 7 + f / 6 + i) * (24 + 30 * back) * (1 - q * 0.4);
                const a = ang + back * 0.5 * (i % 2 ? 1 : -1) * q * q + wob / Math.max(60, r);
                const pr = lerp(0.3, 0.09, q) * ppm * (1 + 0.18 * Math.sin(f / 7 + j * 1.3 + i));
                return <circle key={j} cx={hx + Math.cos(a) * r} cy={hy + Math.sin(a) * r * 0.75} r={pr} fill={j % 3 ? "#120c1a" : "#2a2036"} opacity={0.5 + 0.2 * (j % 2)} />;
              })}
            </g>
          );
        })}
      </g>
    </g>
  );
};

const Picture: React.FC<{ f: number; ctx?: SceneCtx }> = ({ f }) => {
  const p = planAt(f);
  const tone = toneAt(f);
  if (p.kind === "macro") return <Macro f={f} />;
  if (p.kind === "face" && p.face)
    return (
      <>
        {p.actors.length > 0 && <Puppets3D shot={p.shot} actors={p.actors} heroMinPx={0} filter={() => `${tone} blur(1.5px)`} />}
        <FaceCU f={f} spec={p.face} tone={tone} />
      </>
    );
  const hero = p.hero ? heroOnScreen(p.shot, p.hero, H_M * (p.hero === GM.SEAT ? 0.62 : 1)) : null;
  return (
    <>
      {p.fx === "smoke" && hero && <SmokeFx f={f} hx={hero.x} hy={hero.y} ppm={hero.ppm} />}
      {p.actors.length > 0 && <Puppets3D shot={p.shot} actors={p.actors} heroMinPx={0} filter={() => tone} />}
      {p.fx === "replay" && <ReplayFx f={f} />}
      {p.fx === "neki" && hero && <NekiFx f={f} hx={hero.x} hy={hero.y} fy={hero.fy} ppm={hero.ppm} />}
    </>
  );
};

// ------------------------------------------------------------------ overlay: hook, the 100 counter, the card, the tally, end line
const textStyle = (size: number, color = "#ffd25a"): React.CSSProperties => ({
  fontFamily: "Inter, 'DejaVu Sans', sans-serif",
  fontWeight: 900,
  fontSize: size,
  color,
  textAlign: "center",
  WebkitTextStroke: `${Math.round(size / 9)}px #14100a`,
  paintOrder: "stroke fill",
  textShadow: "0 8px 18px rgba(0,0,0,0.45)",
});

const DIPS: { at: number; col: string; w: number }[] = [
  { at: K.ROW, col: "#2a1c10", w: 5 },
  { at: K.POCKET, col: "#1c140c", w: 5 },
  { at: K.WALK, col: "#2a1c10", w: 6 },
  { at: K.SIT, col: "#2a1c10", w: 5 },
  { at: K.COUNT, col: "#1c140c", w: 6 },
  { at: K.CRANE, col: "#2a1c10", w: 6 },
  { at: K.CARD, col: "#1e1626", w: 7 },
  { at: K.REPLAY, col: "#3a2a10", w: 7 },
  { at: K.NEKI, col: "#1e1626", w: 7 },
  { at: K.HOME, col: "#141020", w: 7 },
  { at: K.ASK, col: "#141020", w: 6 },
];

const ARABIC = "لاَ إِلَهَ إِلاَّ اللَّهُ، وَحْدَهُ لاَ شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهْوَ عَلَى كُلِّ شَىْءٍ قَدِيرٌ";

const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  useAmiriQuran();
  const dip = Math.max(0, ...DIPS.map((d) => 1 - Math.abs(f - d.at) / d.w));
  const dipCol = DIPS.reduce((b, d) => (Math.abs(f - d.at) < Math.abs(f - b.at) ? d : b)).col;
  const showCount = f >= COUNT_N0 - 6 && f < K.CRANE + 14;
  const n = f < COUNT_N0 ? 1 : Math.max(1, Math.min(100, Math.round(100 * io(ck(f, COUNT_N0, COUNT_N1)))));
  const chipsOn = f >= CHIPS[0].at - 4 && f < K.HOME + 10;
  return (
    <AbsoluteFill>
      {f < 60 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 380, opacity: interpolate(f, [0, 3, 48, 60], [0.9, 1, 1, 0], { extrapolateRight: "clamp" }) }}>
          <div style={{ ...textStyle(104, "#ffe28a"), maxWidth: 1000, lineHeight: 1.04 }}>{tr(lang, { ur: "Jeb khaali…", en: "Empty pocket…" })}</div>
          <div style={{ ...textStyle(100, "#ffffff"), maxWidth: 1000, lineHeight: 1.04, marginTop: 4 }}>{tr(lang, { ur: "phir bhi 10 ghulam azad?", en: "yet 10 slaves freed?" })}</div>
        </AbsoluteFill>
      )}
      {showCount && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 250, opacity: interpolate(f, [COUNT_N0 - 6, COUNT_N0 + 2, K.CRANE, K.CRANE + 14], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
          <div style={{ ...textStyle(160, "#ffd25a"), lineHeight: 1 }}>{n}</div>
          <div style={{ ...textStyle(64, "#fff4d8"), marginTop: 6 }}>{tr(lang, { ur: "baar", en: "times" })}</div>
        </AbsoluteFill>
      )}
      {f >= CARD_LINE - 4 && f < CARD_LINE + CARD_FRAMES + 14 && (
        <TilawatCard
          arabic={ARABIC}
          tarjuma={tr(lang, {
            ur: "Allah ke siwa koi mabood nahi, wo akela hai, uska koi shareek nahi. Usi ki badshahi, usi ki tareef, aur wo har cheez par qadir hai.",
            en: "None is worthy of worship but Allah, alone, without partner. His is the dominion, His is the praise, and He has power over all things.",
          })}
          refText="Sahih al-Bukhari 6403"
          local={f - CARD_LINE}
          frames={CARD_FRAMES}
          top="14%"
          maxWidth={900}
        />
      )}
      {chipsOn && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 230, opacity: 1 - ck(f, K.HOME - 4, K.HOME + 10) }}>
          {CHIPS.map((c, i) => {
            const on = ik(f, c.at - 4, c.at + 6);
            return (
              <div
                key={i}
                style={{
                  ...textStyle(76, c.col),
                  marginTop: i ? 8 : 0,
                  padding: "6px 30px",
                  borderRadius: 26,
                  background: "rgba(20,14,8,0.45)",
                  opacity: on,
                  transform: `scale(${lerp(0.7, 1, on) + 0.06 * Math.sin(Math.PI * ck(f, c.at, c.at + 10))})`,
                }}
              >
                {tr(lang, { ur: c.ur, en: c.en })}
              </div>
            );
          })}
        </AbsoluteFill>
      )}
      {f >= K.END_CARD && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 190, opacity: Math.min(1, (f - K.END_CARD) / 12) }}>
          <div style={{ ...textStyle(98), maxWidth: 940, lineHeight: 1.1 }}>{tr(lang, { ur: "Khaali jeb, bhaari sawaab.", en: "Empty pocket, heavy reward." })}</div>
          <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 34, color: "#f4ecd8", marginTop: 18, textShadow: "0 2px 6px #14100a" }}>Sahih al-Bukhari 6403</div>
        </AbsoluteFill>
      )}
      {dip > 0 && <AbsoluteFill style={{ background: dipCol, opacity: io(dip) * 0.6 }} />}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (real CC0 recordings)
const sfx = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const sfxList = (): FilmVisuals["sfx"] => [
  sfx("crowd-murmur.mp3", 0, 0.16, K.WALK),
  sfx("chain-jingle.mp3", 0, 0.1, K.ROW),
  sfx("coins.mp3", K.BAG - 2, 0.32),
  sfx("keys.mp3", K.KEYS, 0.24),
  sfx("padlock.mp3", K.FREE0 - 2, 0.3),
  sfx("chain-jingle.mp3", K.FREE0, 0.32, K.POCKET),
  sfx("wood-knock.mp3", K.FREE0 + 8, 0.2),
  sfx("wood-knock.mp3", K.FREE0 + 20, 0.16),
  sfx("crowd-gasps.mp3", K.FREE0 + 22, 0.18),
  sfx("cloth.mp3", K.EMPTY, 0.24),
  sfx("breeze.mp3", K.POCKET, 0.14, K.HOME),
  sfx("step-sand.mp3", K.WALK + 4, 0.22, K.SIT + 32),
  sfx("birds.mp3", K.WALK, 0.12, K.CARD),
  sfx("cloth.mp3", K.SIT + 40, 0.2),
  sfx("magic-shimmer.mp3", K.COUNT + 30, 0.2),
  sfx("pigeon.mp3", K.CRANE + 10, 0.12, K.CARD),
  sfx("magic-shimmer.mp3", K.CARD + 2, 0.22),
  sfx("crickets.mp3", K.CARD + 60, 0.12, K.REPLAY),
  sfx("chain-jingle.mp3", REPLAY_FREE0, 0.24, K.NEKI),
  sfx("magic-shimmer.mp3", K.REPLAY + 4, 0.3),
  { file: "sfx/chime.wav", at: K.NEKI + 10, volume: 0.22 },
  sfx("crickets.mp3", K.NEKI, 0.14, B("s5-sawal") + 120),
  sfx("breeze.mp3", K.MAAF, 0.26, K.MAAF + 50),
  sfx("step-sand.mp3", K.HOME + 4, 0.2, K.ASK),
  sfx("heartbeat-slow.mp3", K.SHAITAN - 24, 0.2, K.SHAITAN + 20),
  { file: "sfx/chime.wav", at: K.END_CARD, volume: 0.3 },
];

const scene = (id: SId): SceneVisual => ({
  nominal: [A(id), B(id)],
  world: (f) => <World f={f} />,
  render: (f, ctx) => <Picture f={f} ctx={ctx} />,
});

export const dasGhulamVisuals: FilmVisuals = {
  scenes: Object.fromEntries(SIDS.map((id) => [id, scene(id)])),
  sfx: sfxList(),
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
  inspect: (f: number) => {
    const p = planAt(f);
    return {
      closeUp: p.kind !== "world",
      shot: p.shot,
      actors: p.actors.map((x) => ({ key: x.key, at: x.at, h: x.pose.kneel ? x.h * 0.62 : x.h, face: x.face })),
      solids: [],
    };
  },
};
