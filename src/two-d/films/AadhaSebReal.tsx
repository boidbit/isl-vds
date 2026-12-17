// Aadha Seb, Poori Zindagi, REAL-WORLD environment (aadha-seb-real = aadha-seb with the new world: owner 2026-12-17 "Is par aadha seb banao").
// Same cameras, puppets, 2D layers and voice as AadhaSeb.tsx; only World() is new (RealOrchard.tsx: real photo textures, trees, wall).
// Aadha Seb, Poori Zindagi (aadha-seb, Short 9:16, hybrid 3D): a famous story told of Thabit (father of Imam Abu Hanifa),
// NOT a Hadith (no chain). The Prophet's ﷺ saying that Thabit remembers is Jami at-Tirmidhi 614 (only narrated).
// Hook: Thabit, starving, gaunt face, eyes up at the apples over a stone wall → a ripe apple falls at his feet → he
// bites it → the hand freezes (macro) → the Prophet's ﷺ words → "ek din, ek raat" he runs to find the owner → the
// owner's yard at dusk: "marry my daughter, blind, deaf, mute, lame" → "Manzoor hai" → the wedding night: salam, an
// answer! the curtain parts → the bride's own voice, four answers, each with its own picture → dawn over the house
// (nothing of the Imam is shown) → Thabit's face with the half apple, "Aur aap… kahin kisi ka haq aapke paas to nahi?".
// Look (new, LOOKS-LOG): seb ka baagh behind a dry-stone wall at golden hour (Orchard3D), the long road with a sky
// time-lapse, the owner's mud house + verandah + lantern at dusk, the lamp-lit hujra at night, dawn over the yard.
// People: Thabit = naujawan (makeFace 8401), the owner = buzurg-ganja (8403, an unnamed ordinary man, normal face),
// the bride = maa-type (8402, rose scarf). Only unnamed ordinary people are drawn. Imam Abu Hanifa is never shown.
// Islamic rules: the Prophet ﷺ is only narrated; nothing private is shown (the room has only a lamp, a carpet and a
// curtain); the orchard, the road and the house are tasawwur.
// Nominal frames = the Urdu voice (AadhaSebClock.ts, scripts/voice-clock.py).

import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx, type SceneVisual } from "../film/types";
import { blink, VH, VW } from "../kit";
import { CameraRig, moveShot, PostFX, Blob, World3D, type Shot, type V3 } from "../../three-d/library/World3D";
import { Birds } from "../../three-d/library/Baagh3D";
import { Apple3D, FarHills, Leaves, SEB, SebSky } from "../../three-d/library/Orchard3D";
import { RealHouse, RealHujra, RealRoadside } from "../../three-d/library/RealPlaces";
import { RealOrchard, RealSebGround, RealSebLights, RealStoneWall } from "../../three-d/library/RealOrchard";
import { Puppets3D, type Puppet3DActor } from "../library/Puppet3D";
import { MusafirAny, SIDE_VIEW } from "../MusafirViews";
import type { Look, MusafirPose } from "../Musafir";
import { MusafirFront, type FrontPose } from "../FrontFace";
import { poolLook } from "../library/LookPool";
import { R } from "./AadhaSebClock";

type SId = keyof typeof R;
const SIDS = Object.keys(R) as SId[];
const A = (id: SId) => R[id][0];
const B = (id: SId) => R[id][1];
const cl = (v: number) => Math.max(0, Math.min(1, v));
const ck = (f: number, a: number, b: number) => cl((f - a) / Math.max(1, b - a));
const io = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const ik = (f: number, a: number, b: number) => io(ck(f, a, b));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** key-framed value: eased between [frame, value] points */
const kf = (f: number, pts: [number, number][]): number => {
  if (f <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (f <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], io(ck(f, pts[i - 1][0], pts[i][0])));
  return pts[pts.length - 1][1];
};
const sn = (f: number, p: number, ph = 0) => Math.sin(f / p + ph);
const sh = (pos: V3, at: V3, fov = 40, roll = 0): Shot => ({ pos, at, fov, roll });
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mixV = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const drift = (f: number, s: Shot, a = 0.03): Shot => ({ ...s, pos: [s.pos[0] + sn(f, 37) * a, s.pos[1] + sn(f, 29) * a * 0.7, s.pos[2] + sn(f, 43) * a * 0.5] });

// ------------------------------------------------------------------ people (random look pool, new face seeds)
const THABIT: Partial<Look> = { ...poolLook("naujawan", 8401, 0), build: 0.78, cheeks: "hollow", age: 0 };
const OWNER: Partial<Look> = poolLook("buzurg-ganja", 8403, 0);
const DULHAN: Partial<Look> = { ...poolLook("maa", 8402, 1), age: 0 };
const H_T = 1.76;
const H_O = 1.62;
const H_D = 1.58;
const base = (f: number, seed: number): Partial<MusafirPose> => ({ time: f / 30, step: 0, walk: 0, eyeOpen: blink(f, seed) });

// ------------------------------------------------------------------ key frames (the Urdu voice)
const K = {
  FALL: 72, // the apple leaves the limb
  LAND: 93,
  BITE_CU: 110,
  GRAB: 122, // his hand closes on the apple that lies at his feet
  MACRO: 160,
  FREEZE: 188,
  SHOCK: 207,
  REACT: 229,
  BROWN: 317,
  RUN: 382,
  RUN2: 405,
  RUN3: 427,
  ARRIVE: 447,
  OWNER_CU: 485,
  DOOR: 568,
  THINK: 639,
  YES: 674,
  TAKE: 741,
  EXT: 763,
  SALAM: 798,
  WIDE: 849,
  CURT: 869,
  OTS: 891,
  HER_CU: 1001,
  EYES: 1051,
  EAR: 1105,
  LIPS: 1147,
  FEET: 1208,
  DAWN: 1289,
  DAWN2: 1356,
  END_FACE: 1435,
  END_CARD: 1498,
};

type Kind = "face" | "world" | "macro";
type FaceSpec = { who: "thabit" | "owner" | "dulhan"; pose: Partial<FrontPose>; s0?: number; push?: number; y?: number; held?: "whole" | "bite"; light?: "l" | "r"; extra?: "glint" | "whisper" | "motes"; a: number; b: number };
type MacroSpec = { mode: "bite" | "brown"; a: number; b: number };
type Plan = {
  kind: Kind;
  u: number;
  shot: Shot;
  focus: V3;
  range: number;
  actors: Puppet3DActor[];
  lit?: number;
  part?: number;
  bloom?: number;
  face?: FaceSpec;
  macro?: MacroSpec;
  tone?: string;
  fgBlur?: boolean;
  /** a big 2D side-view close-up (3D cut-outs drift at 1.5 m: place the card by hand) */
  /** foreground cut-outs placed by hand (over-the-shoulder), drawn dark + soft */
  fg?: { actor: Puppet3DActor; s: number; x: number; y: number; view: "back" | "side"; flip?: boolean }[];
  profile?: { actor: Puppet3DActor; s: number; x: number; y: number; flip: boolean };
  fx?: { kind: "glint" | "whisper" | "motes"; a: number };
  apple?: { at: V3; rot: number } | null;
  birds?: boolean;
};

// the lighting each time of day puts on the 2D cut-outs and close-ups
const TONE = {
  gold: "brightness(1.0) saturate(1.05) sepia(0.12)",
  dusk: "brightness(0.82) saturate(0.95) sepia(0.2) hue-rotate(-8deg)",
  night: "brightness(0.58) saturate(0.8) hue-rotate(8deg)",
  lamp: "brightness(0.9) saturate(1.0) sepia(0.2)",
  dawn: "brightness(0.96) saturate(1.0) sepia(0.14)",
};

// ------------------------------------------------------------------ the falling apple
const REST: V3 = [0.98, 0.09, -1.62];
const appleDrop = (f: number): { at: V3; rot: number } | null => {
  if (f < K.FALL || f >= K.GRAB) return null;
  const e = (f - K.FALL) / 30;
  if (f < K.LAND) {
    const g = 0.5 * 9.8 * e * e;
    return { at: [lerp(-0.05, 0.6, ck(f, K.FALL, K.LAND)), Math.max(0.09, 2.5 - g), lerp(-1.95, -1.55, ck(f, K.FALL, K.LAND))], rot: e * 4 };
  }
  const b = (f - K.LAND) / 30;
  const roll = 1 - Math.exp(-b * 7);
  return { at: [lerp(0.6, REST[0], roll), 0.09 + 0.2 * Math.abs(Math.sin(b * 11)) * Math.exp(-b * 6), lerp(-1.55, REST[2], roll)], rot: 3 + 10 * roll };
};

// ------------------------------------------------------------------ the apple in his hand (forearm space) + faces
/** The apple in his fist. Side view: the held node is drawn in body space at the wrist, so the apple sits along the
 * forearm (`arm` = armF) in the fist; front/back view (no `arm`): on top of the hanging fist. */
const holdApple = (bite: boolean, arm?: [number, number]): React.ReactNode => {
  const t2 = arm ? ((arm[0] + arm[1]) * Math.PI) / 180 : 0;
  const tx = arm ? 17 * Math.sin(t2) : 0;
  const ty = arm ? 17 * Math.cos(t2) - 6 : 0;
  return (
    <g transform={`translate(${tx} ${ty})`}>
      <AppleSvg r={19} bite={bite ? 1 : 0} id={bite ? "hb" : "hw"} />
    </g>
  );
};

const appleRed = (id: string) => (
  <defs>
    <radialGradient id={`ap-${id}`} cx="0.36" cy="0.3" r="0.85">
      <stop offset="0" stopColor="#f0644a" />
      <stop offset="0.45" stopColor="#c8261c" />
      <stop offset="1" stopColor="#8a1210" />
    </radialGradient>
  </defs>
);
/** An apple (local units, radius r), whole or with a bite out of the top right (flesh rim, tooth marks). */
const AppleSvg: React.FC<{ r: number; bite?: number; id: string; browning?: number }> = ({ r, bite = 0, id, browning = 0 }) => {
  const holes = [
    { x: 0.62, y: -0.6, r: 0.4 },
    { x: 0.86, y: -0.2, r: 0.3 },
    { x: 0.3, y: -0.88, r: 0.3 },
  ];
  const flesh = browning > 0 ? `rgb(${Math.round(240 - 70 * browning)}, ${Math.round(226 - 90 * browning)}, ${Math.round(168 - 90 * browning)})` : "#f0e2a8";
  return (
    <g>
      {appleRed(id)}
      <defs>
        <mask id={`am-${id}`} maskUnits="userSpaceOnUse" x={-r * 1.4} y={-r * 1.4} width={r * 2.8} height={r * 2.8}>
          <ellipse cx={0} cy={0} rx={r} ry={r * 0.93} fill="#fff" />
          {bite > 0 && holes.map((h, i) => <circle key={i} cx={h.x * r} cy={h.y * r} r={h.r * r * bite} fill="#000" />)}
        </mask>
        <mask id={`ar-${id}`} maskUnits="userSpaceOnUse" x={-r * 1.4} y={-r * 1.4} width={r * 2.8} height={r * 2.8}>
          <ellipse cx={0} cy={0} rx={r} ry={r * 0.93} fill="#fff" />
          {bite > 0 && holes.map((h, i) => <circle key={i} cx={h.x * r} cy={h.y * r} r={(h.r + 0.1) * r * bite} fill="#000" />)}
        </mask>
      </defs>
      {bite > 0 && <ellipse cx={0} cy={0} rx={r} ry={r * 0.93} fill={flesh} stroke="#3a1a10" strokeWidth={r * 0.04} mask={`url(#am-${id})`} />}
      <ellipse cx={0} cy={0} rx={r} ry={r * 0.93} fill={`url(#ap-${id})`} mask={bite > 0 ? `url(#ar-${id})` : undefined} stroke="#5a0e0c" strokeWidth={r * 0.035} />
      <ellipse cx={-r * 0.34} cy={-r * 0.38} rx={r * 0.2} ry={r * 0.11} fill="#fff" opacity={0.35} transform={`rotate(-30 ${-r * 0.34} ${-r * 0.38})`} />
      <path d={`M 0 ${-r * 0.88} Q ${r * 0.06} ${-r * 1.18} ${r * 0.2} ${-r * 1.28}`} fill="none" stroke="#4a3220" strokeWidth={r * 0.07} strokeLinecap="round" />
      <path d={`M ${r * 0.1} ${-r * 1.1} Q ${r * 0.5} ${-r * 1.35} ${r * 0.62} ${-r * 1.05} Q ${r * 0.32} ${-r * 0.95} ${r * 0.1} ${-r * 1.1} Z`} fill="#5a8a36" stroke="#2c5018" strokeWidth={r * 0.03} />
    </g>
  );
};

// ------------------------------------------------------------------ macro: one hand, one apple (one jointed drawing)
const SKIN = (look: Partial<Look>) => ({ s: look.skin ?? "#c98a58", d: look.skinShade ?? "#a86c40" });
/** The right hand from the palm side holding the apple: forearm in a sleeve with a cuff, a palm, four fingers that curl
 * round the apple's right side, the thumb across its front-left; all in one skin colour with one outline. Local units:
 * apple radius 200, centre (0, 0); the forearm runs out to the bottom-left. */
const HandApple: React.FC<{ look: Partial<Look>; bite: number; browning?: number; id: string }> = ({ look, bite, browning = 0, id }) => {
  const { s, d } = SKIN(look);
  const ol = "#3a2216";
  const robe = look.robe ?? "#2f7a6a";
  const finger = (p: [number, number][], w: number) => {
    const path = `M ${p[0][0]} ${p[0][1]} ` + p.slice(1).map((q) => `L ${q[0]} ${q[1]}`).join(" ");
    return (
      <g>
        <path d={path} fill="none" stroke={ol} strokeWidth={w + 12} strokeLinecap="round" strokeLinejoin="round" />
        <path d={path} fill="none" stroke={s} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
        <path d={path} fill="none" stroke={d} strokeWidth={w * 0.28} strokeLinecap="round" strokeLinejoin="round" opacity={0.32} transform="translate(8 10)" />
      </g>
    );
  };
  return (
    <g>
      {/* the forearm + sleeve (behind), coming from the bottom-left */}
      <path d="M -150 330 Q -250 520 -430 760 L -150 830 Q 20 640 120 380 Z" fill={s} stroke={ol} strokeWidth={9} strokeLinejoin="round" />
      <path d="M -330 640 Q -430 740 -520 900 L -230 1000 Q -140 810 -40 690 Z" fill={robe} stroke={ol} strokeWidth={9} strokeLinejoin="round" />
      <path d="M -300 640 Q -160 700 -20 640" fill="none" stroke="#e8d9b0" strokeWidth={26} strokeLinecap="round" opacity={0.85} />
      {/* the palm under the apple */}
      <path d="M -190 230 Q -230 340 -120 420 Q 40 470 190 330 Q 240 220 170 130 Q 0 250 -190 230 Z" fill={s} stroke={ol} strokeWidth={9} strokeLinejoin="round" />
      {/* the apple */}
      <AppleSvg r={200} bite={bite} id={id} browning={browning} />
      {/* four fingers curling round its right and lower side, fingertips over the front */}
      {finger([[170, 330], [236, 250], [240, 130], [190, 56]], 54)}
      {finger([[110, 380], [196, 322], [206, 190], [152, 110]], 54)}
      {finger([[30, 400], [120, 366], [150, 256], [100, 176]], 50)}
      {finger([[-60, 400], [20, 380], [52, 300], [14, 236]], 44)}
      {/* the thumb across the front-left of the apple */}
      {finger([[-170, 280], [-150, 170], [-96, 70], [-36, 30]], 60)}
      {/* nails */}
      {[[190, 56], [152, 110], [100, 176], [14, 236], [-36, 30]].map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx={17} ry={11} fill="#f2d8c0" opacity={0.7} transform={`rotate(${i === 4 ? -30 : -55} ${x} ${y})`} />
      ))}
    </g>
  );
};

// ------------------------------------------------------------------ plans: every shot of the film
const empty: Puppet3DActor[] = [];

/** Thabit at the wall, hungry, looking up; the apple falls; he looks down at it. */
const thabitWall = (f: number): Puppet3DActor => ({
  key: "thabit",
  at: SEB.SPOT,
  face: [0.9, 0, 0.45],
  h: H_T,
  look: THABIT,
  pose: { ...base(f, 5), lean: 2 + 3 * ck(f, 94, 108), headTilt: lerp(-14, 12, ck(f, 86, 100)), armF: [8, 10], armB: [-6, 8], brow: -0.5, mouth: "neutral", look: 0.3, sweat: 0.3 } as Partial<MusafirPose>,
  hero: true,
  light: "l",
});

const runner = (f: number, x: number, z: number, dir: V3, side = false): Puppet3DActor => {
  const arm: [number, number] = [26, 70];
  return {
    key: "thabit",
    at: [x, 0, z],
    face: dir,
    h: H_T,
    look: THABIT,
    pose: { ...base(f, 5), walk: 1, step: f / 4.2, lean: 9, headTilt: 3, armF: arm, armB: [-20, 60], brow: -0.4, mouth: "neutral", look: 0.1, sweat: 0.7 } as Partial<MusafirPose>,
    hero: true,
    light: "l",
    holdF: holdApple(true, side ? arm : undefined),
  };
};

/** s1 C: profile; he crouches, his hand closes on the apple at his feet, he stands, lifts it to his mouth and bites. */
const thabitBite = (f: number): Puppet3DActor => {
  const arm: [number, number] = [
    kf(f, [[110, 10], [114, 18], [121, 62], [124, 62], [131, 36], [137, 74], [142, 72], [156, 40], [160, 36]]),
    kf(f, [[110, 10], [114, 12], [121, 14], [124, 14], [131, 60], [137, 128], [142, 126], [156, 76], [160, 70]]),
  ];
  const chew = f > 142 ? 0.25 + 0.4 * Math.abs(Math.sin(f / 2.2)) : 0;
  return {
    key: "thabit",
    at: SEB.SPOT,
    face: [1, 0, 0.1],
    h: H_T,
    look: THABIT,
    pose: {
      ...base(f, 5),
      lean: kf(f, [[110, 6], [114, 8], [121, 48], [124, 48], [131, 10], [160, 4]]),
      kneel: kf(f, [[110, 0], [114, 0.1], [121, 0.85], [124, 0.85], [131, 0], [160, 0]]),
      headTilt: kf(f, [[110, 16], [121, 22], [124, 22], [131, 2], [137, -4], [141, 6], [160, 4]]),
      armF: arm,
      armB: [kf(f, [[110, -6], [121, 24], [124, 24], [131, -6]]), 12],
      brow: -0.25,
      mouth: f >= 135 && f < 141 ? "open" : "neutral",
      talk: chew,
      look: 0.1,
    } as Partial<MusafirPose>,
    hero: true,
    light: "l",
    view: "side",
    holdF: f >= K.GRAB ? holdApple(f >= 140, arm) : undefined,
  };
};
/** s1 E: low 3/4 shock, the apple stopped half-way. */
const thabitShock = (f: number): Puppet3DActor => ({
  key: "thabit",
  at: SEB.SPOT,
  face: [0.35, 0, 1],
  h: H_T,
  look: THABIT,
  pose: { ...base(f, 5), lean: -2, headTilt: -4, armF: [46, 84], armB: [-6, 12], brow: 0.8, mouth: "open", eyeOpen: 1, look: 0 } as Partial<MusafirPose>,
  hero: true,
  light: "l",
  view: "front",
  holdF: holdApple(true),
});
/** s2 A: he stands with the bitten apple, head down; the camera orbits round him. */
const thabitMourn = (f: number): Puppet3DActor => ({
  key: "thabit",
  at: SEB.SPOT,
  face: [0, 0, 1],
  h: H_T,
  look: THABIT,
  pose: { ...base(f, 5), lean: 5 + 1.5 * sn(f, 9), headTilt: 12, armF: [28, 50], armB: [-6, 10], brow: -0.9, mouth: "sad", look: 0.4, sweat: 0.4 } as Partial<MusafirPose>,
  hero: true,
  light: "l",
  holdF: holdApple(true),
});

const orchardBack = (f: number, u: number, extra: Partial<Plan> = {}): Plan => ({
  kind: "face",
  u,
  shot: drift(f, sh([1.6, 1.25, 2.6], [0.2, 2.1, -3.2], 40), 0.02),
  focus: [1.6, 1.25, 0.2],
  range: 0.3,
  actors: empty,
  ...extra,
});

const planAt = (f: number, tk = 0, tkD = 0): Plan => {
  // ---------------------------------------------------------------- s1: the apple
  if (f < K.FALL - 9) {
    const k = ik(f, 0, 63);
    const s = moveShot(f, 0, 63, sh([3.2, 1.2, 2.2], [0.3, 2.1, -3.2], 40), sh([1.4, 1.3, 2.7], [0.2, 2.1, -3.2], 40));
    return orchardBack(f, 0.01, { shot: drift(f, s, 0.02), face: { who: "thabit", a: 0, b: 63, s0: 1.7, push: 0.3, y: 1650, light: "r", pose: { brow: -0.55, lookX: lerp(-0.5, -0.05, k), lookY: -0.85, mouth: "neutral", talk: f > 36 && f < 46 ? 0.25 : 0, tilt: lerp(-7, -2, k), turn: lerp(-0.6, -0.05, k), eyeOpen: 0.82 } }, tone: TONE.gold });
  }
  if (f < K.BITE_CU) {
    const s = moveShot(f, 63, K.BITE_CU, sh([3.6, 0.55, 1.6], [0.5, 2.3, -2.4], 46), sh([2.6, 0.9, 0.5], [0.5, 1.2, -2.3], 42));
    return { kind: "world", u: 0.012, shot: drift(f, s, 0.02), focus: [0.5, 1.4, -2.2], range: 3.4, actors: [thabitWall(f)], apple: appleDrop(f), tone: TONE.gold };
  }
  if (f < K.MACRO) {
    const s = moveShot(f, K.BITE_CU, 128, sh([1.0, 1.1, 2.7], [0.7, 1.05, -1.7], 40), sh([0.9, 1.3, 2.1], [0.55, 1.35, -1.7], 38));
    const s2 = moveShot(f, 128, K.MACRO, s.pos ? { pos: [0.9, 1.3, 2.1], at: [0.55, 1.35, -1.7], fov: 38, roll: 0 } : s, sh([0.62, 1.5, 1.0], [0.45, 1.66, -1.7], 34));
    return { kind: "world", u: 0.02, shot: drift(f, f < 128 ? s : s2, 0.01), focus: [0.6, 1.3, -1.7], range: 2.2, actors: [thabitBite(f)], apple: appleDrop(f), tone: TONE.gold, bloom: 0.5 };
  }
  if (f < K.SHOCK) return orchardBack(f, 0.03, { kind: "macro", macro: { mode: "bite", a: K.MACRO, b: K.SHOCK }, tone: TONE.gold });
  if (f < K.REACT) {
    const s = moveShot(f, K.SHOCK, K.REACT, sh([2.1, 0.55, 0.4], [0.4, 1.45, -1.7], 40), sh([1.5, 0.7, 0.0], [0.4, 1.55, -1.7], 36));
    return { kind: "world", u: 0.04, shot: drift(f, s, 0.012), focus: [0.4, 1.5, -1.7], range: 1.6, actors: [thabitShock(f)], tone: TONE.gold, bloom: 0.5 };
  }
  // ---------------------------------------------------------------- s2: the saying, the run
  if (f < K.BROWN) {
    const k = ck(f, K.REACT, K.BROWN);
    const e = io(k);
    const a = lerp(1.85, 0.3, e);
    const r = lerp(2.7, 1.9, e);
    const c: V3 = [0.4, 1.3, -1.7];
    const s = sh([c[0] + r * Math.sin(a), lerp(1.15, 1.5, e), c[2] + r * Math.cos(a)], [c[0], lerp(1.3, 1.45, e), c[2]], lerp(42, 34, e));
    return { kind: "world", u: lerp(0.04, 0.1, k), shot: drift(f, s, 0.01), focus: c, range: 2.2, actors: [thabitMourn(f)], tone: k > 0.5 ? TONE.dusk : TONE.gold, bloom: 0.5 };
  }
  if (f < K.RUN) return orchardBack(f, lerp(0.1, 0.18, ck(f, K.BROWN, K.RUN)), { kind: "macro", macro: { mode: "brown", a: K.BROWN, b: K.RUN }, tone: TONE.dusk });
  if (f < K.RUN2) {
    const k = ck(f, K.RUN, K.RUN2);
    const x = lerp(2, 15, k);
    return { kind: "world", u: lerp(0.02, 0.16, k), shot: drift(f, sh([x + 0.05, 1.15, 5.0], [x + 0.55, 1.15, -0.8], 42), 0.02), focus: [x, 1.2, -0.8], range: 5, actors: [runner(f, x, -0.8, [1, 0, 0.05], true)], tone: TONE.dusk, birds: false };
  }
  if (f < K.RUN3) {
    const k = ck(f, K.RUN2, K.RUN3);
    const x = lerp(46, 58, k);
    return { kind: "world", u: lerp(0.3, 0.48, k), shot: drift(f, sh([x - 5.5, 1.1 + k * 0.3, 1.9], [x + 2.5, 1.2, 0.4], 44), 0.02), focus: [x, 1.1, 0.4], range: 6, actors: [runner(f, x, 0.4, [1, 0, 0])], tone: TONE.night, bloom: 0.6 };
  }
  if (f < K.ARRIVE) {
    const k = ck(f, K.RUN3, K.ARRIVE);
    const x = lerp(60, 67, k);
    return { kind: "world", u: lerp(0.64, 0.86, k), shot: drift(f, sh([72.5, 1.15, 1.8], [x - 3, 1.3, 0.4], 44), 0.02), focus: [x, 1.2, 0.4], range: 5, actors: [runner(f, x, 0.4, [1, 0, 0.12])], tone: TONE.dawn };
  }
  // ---------------------------------------------------------------- s3: the owner's yard at dusk
  const HZ = SEB.HOUSE[2];
  const owner = (f2: number, stand = 0, tk2 = 0): Puppet3DActor => ({
    key: "owner",
    at: stand > 0 ? [lerp(SEB.OWNER_SEAT[0], 73.6, stand), lerp(0.84, 0.42, stand), lerp(SEB.OWNER_SEAT[2], HZ + 3.3, stand)] : SEB.OWNER_SEAT,
    face: [0.25, 0, 1],
    h: H_O,
    look: OWNER,
    pose: { ...base(f2, 9), kneel: 0.92 * (1 - stand), lean: 3 * (1 - stand), headTilt: 4, armF: [24, 40], armB: [16, 34], brow: 0.0, mouth: "neutral", talk: tk2, look: 0.2 } as Partial<MusafirPose>,
    light: "r",
  });
  if (f < K.OWNER_CU) {
    const k = ck(f, K.ARRIVE, K.OWNER_CU);
    const s = moveShot(f, K.ARRIVE, K.OWNER_CU, sh([77.5, 1.4, 10], [74.5, 1.4, -3], 44), sh([76.2, 1.45, 5.5], [74.6, 1.3, -4.5], 40));
    const z = lerp(3.0, -3.4, io(k));
    const th: Puppet3DActor = { key: "thabit", at: [lerp(75.6, 74.7, k), 0, z], face: [-0.15, 0, -1], h: H_T, look: THABIT, pose: { ...base(f, 5), walk: k < 0.96 ? 1 : 0, step: f / 6, lean: 3, headTilt: 5, armF: [58, 14], armB: [-8, 14], brow: -0.4, mouth: "neutral", look: 0.1, sweat: 0.3 } as Partial<MusafirPose>, hero: true, light: "l", holdF: holdApple(true) };
    return { kind: "world", u: 1.0, shot: drift(f, s, 0.02), focus: [75, 1.3, -2], range: 6, actors: [th, owner(f)], lit: 1, tone: TONE.dusk };
  }
  if (f < K.DOOR) {
    const s = moveShot(f, K.OWNER_CU, K.DOOR, sh([76.6, 1.15, -4.3], [73.4, 1.58, -6.4], 36), sh([75.3, 1.2, -3.8], [73.3, 1.6, -6.4], 34));
    return { kind: "world", u: 1.0, shot: drift(f, s, 0.015), focus: [73.2, 1.15, -6.5], range: 1.6, actors: [owner(f, 0, tk)], lit: 1, tone: TONE.dusk, bloom: 0.5 };
  }
  if (f < K.THINK) {
    const s = moveShot(f, K.DOOR, K.THINK, sh([76.4, 2.7, -3.0], [73.6, 2.3, -6.9], 40), sh([75.2, 1.3, -3.8], [73.2, 1.4, -6.5], 36));
    return { kind: "world", u: 1.0, shot: drift(f, s, 0.012), focus: [73.2, 1.2, -6.5], range: 3.2, actors: [owner(f, 0, tk)], lit: 1, tone: TONE.dusk, bloom: 0.6 };
  }
  if (f < K.YES) {
    const s = moveShot(f, K.THINK, K.YES, sh([75.2, 1.45, -1.0], [74.9, 1.45, -3.6], 38), sh([75.0, 1.5, -1.6], [74.8, 1.45, -3.6], 35));
    const th: Puppet3DActor = { key: "thabit", at: [75.0, 0, -3.6], face: [-1, 0, 0.06], h: H_T, look: THABIT, pose: { ...base(f, 5), lean: 3, headTilt: 16, armF: [66, 70], armB: [-6, 10], brow: -0.45, mouth: "neutral", look: 0.4 } as Partial<MusafirPose>, hero: true, light: "r", view: "side", holdF: holdApple(true, [66, 70]) };
    return { kind: "world", u: 1.0, shot: drift(f, s, 0.01), focus: [75, 1.4, -3.6], range: 1.6, actors: [th], lit: 1, tone: TONE.dusk, bloom: 0.5 };
  }
  if (f < K.TAKE) {
    const k = ck(f, K.YES, K.TAKE);
    const s = moveShot(f, K.YES, K.TAKE, sh([76.2, 1.45, -2.4], [74.2, 1.4, -5.8], 40), sh([75.0, 1.4, -2.8], [74.4, 1.4, -5.8], 38));
    return { kind: "face", u: 1.0, shot: drift(f, s, 0.01), focus: [75.2, 1.4, -2.6], range: 0.3, actors: empty, lit: 1, face: { who: "thabit", a: K.YES, b: K.TAKE, s0: 1.75, push: 0.25, y: 1640, held: "bite", light: "r", pose: { hands: "hold", handsUp: 0.35, holdW: 74, brow: lerp(-0.1, 0.35, k), lookX: 0, lookY: 0.05, mouth: "neutral", tilt: 2 + 2.5 * Math.sin((f - K.YES) / 5) * (1 - k), turn: lerp(-0.5, -0.05, ik(f, K.YES, K.TAKE)), eyeOpen: 0.95 } }, tone: TONE.dusk };
  }
  if (f < K.EXT) {
    const k = ck(f, K.TAKE, K.EXT);
    const s = moveShot(f, K.TAKE, K.EXT, sh([79.6, 1.5, -0.2], [74.0, 1.2, -5.4], 44), sh([77.7, 1.4, -1.0], [74.0, 1.2, -5.4], 42));
    const reach = ik(f, K.TAKE + 10, K.TAKE + 30);
    const th: Puppet3DActor = { key: "thabit", at: [74.3, 0, -4.5], face: [0, 0, -1], h: H_T, look: THABIT, pose: { ...base(f, 5), lean: 3, headTilt: 3, armF: [lerp(58, 80, reach), 14], armB: [-6, 10], brow: 0.2, mouth: "neutral" } as Partial<MusafirPose>, hero: true, light: "l", holdF: reach < 0.9 ? holdApple(true) : undefined };
    const ow: Puppet3DActor = { ...owner(f), at: [73.6, 0.84, -6.3], face: [0.1, 0, 1], pose: { ...owner(f).pose, armF: [lerp(24, 84, reach), 20], brow: 0.15 } };
    return { kind: "world", u: 1.0, shot: drift(f, s, 0.015), focus: [74, 1.2, -5.4], range: 5, actors: [th, ow], lit: 1, tone: TONE.dusk };
  }
  // ---------------------------------------------------------------- s4: the wedding night
  const [hx, , hz] = SEB.HUJRA;
  if (f < K.SALAM) {
    const s = moveShot(f, K.EXT, K.SALAM, sh([76, 1.2, 6.5], [73.5, 1.8, -7], 44), sh([75.3, 1.4, 3.8], [72.6, 1.9, -6.9], 40));
    return { kind: "world", u: 0.4, shot: drift(f, s, 0.012), focus: [73, 1.8, -6.9], range: 12, actors: empty, lit: 1, tone: TONE.night, bloom: 0.65 };
  }
  const thSit = (f2: number, kn = 0.92): Puppet3DActor => ({ key: "thabit", at: [hx - 0.5, 0, hz + 0.6], face: [0.1, 0, -1], h: H_T, look: THABIT, pose: { ...base(f2, 5), kneel: kn, lean: 3, headTilt: 3, armF: [14, 60], armB: [8, 56], brow: -0.15, mouth: "neutral", talk: f2 > K.SALAM + 18 && f2 < K.SALAM + 44 ? 0.3 + 0.3 * Math.abs(Math.sin(f2 / 2.2)) : 0 } as Partial<MusafirPose>, hero: true, light: "r", view: "side" });
  if (f < K.WIDE) {
    const s = moveShot(f, K.SALAM, K.WIDE, sh([142.4, 1.45, 1.0], [139.5, 0.9, 0.5], 44), sh([141.2, 1.12, 1.5], [139.5, 1.0, 0.6], 40));
    return { kind: "world", u: 0.4, shot: drift(f, s, 0.012), focus: [hx - 0.5, 0.9, hz + 0.6], range: 3.2, actors: [thSit(f)], tone: TONE.lamp, bloom: 0.5 };
  }
  if (f < K.CURT) {
    return { kind: "face", u: 0.4, shot: drift(f, sh([hx, 1.35, 1.4], [hx, 1.3, hz - 1.7], 40), 0.01), focus: [hx, 1.35, hz + 1.4], range: 0.3, actors: empty, face: { who: "thabit", a: K.WIDE, b: K.CURT, s0: 1.8, push: 0.3, y: 1650, light: "l", pose: { brow: 0.85, wide: 0.9, lookX: 0.1, lookY: -0.05, mouth: "open", talk: 0.12, tilt: 0, eyeOpen: 1 } }, tone: TONE.lamp, bloom: 0.5 };
  }
  const part = ik(f, K.CURT + 3, K.OTS + 8) * 0.95;
  const bride = (f2: number, step = 0, talk = 0, over: Partial<MusafirPose> = {}): Puppet3DActor => ({ key: "dulhan", at: [hx + 0.05, 0, hz - 1.55 + step], face: [0, 0, 1], h: H_D, look: DULHAN, pose: { ...base(f2, 13), lean: 0, headTilt: 1, armF: [6, 12], armB: [-4, 10], brow: 0.15, mouth: talk > 0.05 ? "open" : "neutral", talk, look: 0, ...over } as Partial<MusafirPose>, light: "l" });
  if (f < K.OTS) {
    const s = moveShot(f, K.CURT, K.OTS, sh([hx + 0.05, 1.3, 1.0], [hx, 1.35, hz - 1.7], 38), sh([hx + 0.05, 1.3, 0.2], [hx, 1.35, hz - 1.7], 34));
    return { kind: "world", u: 0.4, shot: drift(f, s, 0.008), focus: [hx, 1.3, hz - 1.7], range: 3, actors: f > K.OTS - 8 ? [bride(f)] : empty, part, tone: TONE.lamp, bloom: 0.6 };
  }
  // ---------------------------------------------------------------- s5: the bride's own words
  const thSeat = (f2: number, up = 0): Puppet3DActor => ({ key: "thabit", at: [hx - 0.4, 0, hz + 0.25], face: [0.1, 0, -1], h: H_T, look: THABIT, pose: { ...base(f2, 5), kneel: 0.92 * (1 - up), lean: 2, headTilt: 2, armF: [lerp(14, 36, up), lerp(60, 120, up)], armB: [8, lerp(56, 20, up)], brow: 0.25, mouth: "neutral" } as Partial<MusafirPose>, hero: true, light: "r" });
  const back = { u: 0.4, part: 0.95, tone: TONE.lamp, bloom: 0.55 };
  if (f < K.HER_CU) {
    // over Thabit's shoulder (he is big and dark in front), her in the doorway, slow push
    const s = moveShot(f, K.OTS, K.HER_CU, sh([hx - 0.2, 1.36, hz + 1.62], [hx + 0.1, 1.4, hz - 1.55], 36), sh([hx - 0.1, 1.38, hz + 1.4], [hx + 0.08, 1.42, hz - 1.55], 32));
    const grow = ik(f, K.OTS, K.HER_CU);
    return { kind: "world", ...back, shot: drift(f, s, 0.008), focus: [hx, 1.3, hz - 1.5], range: 2.4, actors: [bride(f, 0, tkD)], fg: [{ actor: thSeat(f), s: lerp(2250, 2420, grow), x: lerp(250, 215, grow) + 8 * sn(f, 40), y: lerp(2780, 2830, grow), view: "back" }] };
  }
  if (f < K.EYES) {
    // 3/4 medium from her right, she says "langdi hoon"
    const s = moveShot(f, K.HER_CU, K.EYES, sh([hx + 1.9, 1.4, hz + 0.3], [hx, 1.4, hz - 1.55], 34), sh([hx + 1.25, 1.4, hz - 0.1], [hx, 1.4, hz - 1.55], 30));
    return { kind: "world", ...back, shot: drift(f, s, 0.008), focus: [hx, 1.4, hz - 1.55], range: 1.8, actors: [bride(f, 0, tkD)] };
  }
  if (f < K.EAR) {
    // profile close-up: she lowers her gaze, a gold glint where she looks ("haram se andhi")
    const lowk = ik(f, K.EYES + 14, K.EYES + 38);
    const s = moveShot(f, K.EYES, K.EAR, sh([hx + 1.55, 1.45, hz - 0.75], [hx, 1.42, hz - 1.55], 30), sh([hx + 1.3, 1.46, hz - 0.95], [hx, 1.42, hz - 1.55], 26));
    const over: Partial<MusafirPose> = { headTilt: lerp(1, 16, lowk), eyeOpen: Math.min(blink(f, 13), lerp(1, 0.38, lowk)), brow: 0.05 };
    const sway = 22 * sn(f, 31);
    return { kind: "world", ...back, shot: drift(f, s, 0.006), focus: [hx, 1.42, hz - 1.55], range: 1.0, actors: empty, profile: { actor: bride(f, 0, tkD, over), s: lerp(3100, 3500, ik(f, K.EYES, K.EAR)), x: VW / 2 + 280 + sway, y: lerp(3780, 3980, ik(f, K.EYES, K.EAR)), flip: true }, fx: { kind: "glint", a: K.EYES } };
  }
  if (f < K.LIPS) {
    // her ear: the room's whisper never reaches it (3/4 turned away, arcs fade before the ear)
    const s = moveShot(f, K.EAR, K.LIPS, sh([hx + 1.6, 1.35, hz + 0.4], [hx - 1.5, 1.1, hz - 1.2], 40), sh([hx + 1.1, 1.35, hz + 0.9], [hx - 1.5, 1.1, hz - 1.2], 40));
    return { kind: "face", ...back, shot: drift(f, s, 0.01), focus: [hx - 0.4, 1.3, 0.8], range: 0.3, actors: empty, face: { who: "dulhan", a: K.EAR, b: K.LIPS, s0: 2.1, push: 0.25, y: 1900, light: "l", extra: "whisper", pose: { brow: 0.05, lookX: -0.1, lookY: 0.05, mouth: "neutral", tilt: 2, turn: lerp(0.3, 0.78, ik(f, K.EAR + 6, K.EAR + 30)), eyeOpen: 0.9 } } };
  }
  if (f < K.FEET) {
    return { kind: "face", ...back, shot: drift(f, sh([hx - 0.4, 1.3, 0.8], [hx - 2.4, 1.0, hz - 1.2], 40), 0.01), focus: [hx - 0.4, 1.3, 0.8], range: 0.3, actors: empty, face: { who: "dulhan", a: K.LIPS, b: K.FEET, s0: 3.0, push: 0.25, y: 2250, light: "l", extra: "motes", pose: { brow: 0.1, lookX: 0, lookY: 0.05, mouth: "smile", tilt: 0, eyeOpen: 0.9 } } };
  }
  if (f < K.DAWN) {
    // low at her feet on the doorway line, then she turns and walks out through the curtain: we see her back
    const ang = Math.PI * ik(f, K.FEET + 24, K.FEET + 42);
    const go = ik(f, K.FEET + 50, K.DAWN - 4);
    const b0 = bride(f, -0.75 * go, 0);
    const br: Puppet3DActor = { ...b0, face: [Math.sin(ang), 0, Math.cos(ang)], pose: { ...b0.pose, walk: go > 0.02 && go < 0.98 ? 1 : 0, step: f / 6 } };
    const s = moveShot(f, K.FEET + 26, K.DAWN - 6, sh([hx + 0.15, 0.22, 0.5], [hx, 0.25, hz - 1.5], 38), sh([hx + 0.5, 1.3, hz + 0.9], [hx, 1.15, hz - 1.9], 42));
    return { kind: "world", ...back, shot: drift(f, s, 0.006), focus: [hx, 0.6, hz - 1.4], range: 3.5, actors: [br] };
  }
  // ---------------------------------------------------------------- s6: dawn over the house
  if (f < K.DAWN2) {
    const k = ck(f, K.DAWN, K.DAWN2);
    const s = moveShot(f, K.DAWN, K.DAWN2, sh([72.6, 0.6, 0.5], [72.3, 2.0, -6.9], 46), sh([73.2, 2.4, 0.8], [72.8, 2.8, -6.9], 44));
    return { kind: "world", u: lerp(0.66, 0.74, k), shot: drift(f, s, 0.01), focus: [72.5, 2, -6.9], range: 8, actors: empty, lit: lerp(0.9, 0.55, k), tone: TONE.dawn, bloom: 0.5, birds: true };
  }
  if (f < K.END_FACE) {
    const k = ck(f, K.DAWN2, K.END_FACE);
    const s = moveShot(f, K.DAWN2, K.END_FACE, sh([73.2, 2.4, 0.8], [72.8, 2.8, -6.9], 44), sh([84, 7.2, 9], [75, 2.4, -8], 48));
    return { kind: "world", u: lerp(0.74, 0.84, k), shot: drift(f, s, 0.01), focus: [75, 2.4, -8], range: 40, actors: empty, lit: lerp(0.55, 0.25, k), tone: TONE.dawn, bloom: 0.5, birds: true };
  }
  // ---------------------------------------------------------------- s7: the question
  const s7 = moveShot(f, K.END_FACE, B("s7-sawal"), sh([78.4, 1.55, 3.4], [75, 1.7, -7], 36), sh([75.4, 1.5, 3.6], [75, 1.7, -7], 34));
  return { kind: "face", u: 0.84, shot: drift(f, s7, 0.01), focus: [75.2, 1.5, 3.6], range: 0.3, actors: empty, lit: 0.2, face: { who: "thabit", a: K.END_FACE, b: B("s7-sawal"), s0: 1.7, push: 0.2, y: 1650, held: "bite", light: "r", pose: { hands: "hold", handsUp: 1, holdW: 74, brow: 0.3, lookX: 0, lookY: 0, mouth: "smile", tilt: 0, turn: lerp(-0.45, 0, ik(f, K.END_FACE, K.END_FACE + 45)), eyeOpen: 0.95 } }, tone: TONE.dawn };
};

// ------------------------------------------------------------------ 3D world
const World: React.FC<{ f: number; plan?: Plan }> = ({ f, plan }) => {
  const t = f / 30;
  const p = plan ?? planAt(f);
  const ap = p.apple;
  const at: V3 = [p.focus[0], 0, p.focus[2]];
  const fx = p.focus[0];
  // outdoors the old night / dawn tables are too black for photo textures: lift the sky light (the hujra is lamp-lit, left alone)
  const amb = fx > 100 ? 1 : p.u > 0.24 && p.u < 0.6 ? 2.1 : p.u >= 0.6 && p.u < 0.8 ? 1.45 : p.u > 0.9 ? 1.3 : 1;
  return (
    <>
      <CameraRig shot={p.shot} />
      <SebSky u={p.u} />
      <RealSebLights u={p.u} at={at} shadow={24} ambBoost={amb} />
      <RealSebGround t={t} />
      <FarHills />
      {/* each place is only drawn while the camera is near it (invisible groups cost nothing) */}
      <group visible={fx < 70}>
        <RealStoneWall x0={-48} x1={42} z={SEB.WALL_Z} />
        <RealOrchard t={t} />
      </group>
      <group visible={fx > 30 && fx < 150}>
        <RealRoadside t={t} />
      </group>
      <group visible={fx > 30 && fx < 125}>
        <RealHouse t={t} lit={p.lit ?? 0} em={p.u > 0.24 && p.u < 0.6 ? 0.07 : 0.2} />
      </group>
      <group visible={fx > 100}>
        <RealHujra t={t} part={p.part ?? 0} />
      </group>
      {ap && <Apple3D at={ap.at} rot={ap.rot} s={1.15} />}
      {f < K.BITE_CU && <Leaves t={t} at={[0.5, 0, -1]} n={10} spread={7} color="#5f7f2a" />}
      {p.birds && <Birds t={t} from={[70, 5, 0]} dir={[0.3, 0.05, -1]} n={7} speed={4} color="#2a2a30" />}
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
const LOOKOF = { thabit: THABIT, owner: OWNER, dulhan: DULHAN } as const;

const Sparkle: React.FC<{ x: number; y: number; r: number; o: number }> = ({ x, y, r, o }) => (
  <g transform={`translate(${x} ${y})`} opacity={o}>
    <circle r={r * 1.6} fill="#ffd86a" opacity={0.25} />
    <path d={`M 0 ${-r} L ${r * 0.18} ${-r * 0.18} L ${r} 0 L ${r * 0.18} ${r * 0.18} L 0 ${r} L ${-r * 0.18} ${r * 0.18} L ${-r} 0 L ${-r * 0.18} ${-r * 0.18} Z`} fill="#fff2b0" stroke="#d8a020" strokeWidth={3} />
  </g>
);

const FaceCU: React.FC<{ f: number; spec: FaceSpec; tone?: string; ctx?: SceneCtx }> = ({ f, spec, tone, ctx }) => {
  const k = ck(f, spec.a, spec.b);
  const s = (spec.s0 ?? 1.7) + (spec.push ?? 0.2) * io(k);
  const x = VW / 2 + sn(f, 46) * 10 + (1 - io(k)) * 14;
  const y = (spec.y ?? 1650) + sn(f, 53) * 5;
  const talkId = spec.who === "dulhan" ? "dulhan" : "narrator";
  const speaking = spec.who === "thabit" ? f >= K.YES && f < K.EXT : spec.who === "owner" ? f >= K.ARRIVE && f < K.THINK : true;
  const talk = ctx && speaking && spec.pose.talk === undefined ? ctx.talk(talkId) : spec.pose.talk ?? 0;
  const held = spec.held ? <g transform="translate(0 0)"><AppleSvg r={66} bite={spec.held === "bite" ? 1 : 0} id={`h${spec.held}`} /></g> : undefined;
  const look = LOOKOF[spec.who];
  return (
    <>
      <rect width={VW} height={VH} fill="#1a120a" opacity={0.22} />
      <g transform={`translate(${x} ${y})`} style={tone ? { filter: tone } : undefined}>
        <MusafirFront x={0} y={0} s={s} look={look} pose={{ t: f / 30, eyeOpen: blink(f, 5), ...spec.pose, talk }} held={held} light={spec.light} />
      </g>
      {spec.extra === "glint" && <GlintLayer f={f} a={spec.a} />}
      {spec.extra === "whisper" && <WhisperLayer f={f} a={spec.a} />}
      {spec.extra === "motes" && <MotesLayer f={f} a={spec.a} />}
    </>
  );
};

/** "haram se andhi": a gold glint at the lower side that pulls the eye, she lowers her lashes. */
const GlintLayer: React.FC<{ f: number; a: number }> = ({ f, a }) => {
  const k = ik(f, a + 4, a + 18);
  return <Sparkle x={VW * 0.22} y={VH * 0.78} r={90 + 20 * sn(f, 3)} o={k * (1 - ik(f, a + 36, a + 50))} />;
};
/** "buri baat se behri": faint white arcs move in from the side and fade before they reach her. */
const WhisperLayer: React.FC<{ f: number; a: number }> = ({ f, a }) => (
  <g fill="none" stroke="#fff" strokeLinecap="round">
    {[0, 1, 2, 3].map((i) => {
      const k = ck(f, a + i * 7, a + i * 7 + 26);
      const x = lerp(60, VW * 0.3, k);
      return <path key={i} d={`M ${x} ${1000 - 40 - i * 36} q 40 ${40 + i * 10} 0 ${80 + i * 20}`} strokeWidth={9} opacity={0.5 * Math.sin(Math.PI * k)} />;
    })}
  </g>
);
/** "zubaan sirf Allah ko yaad karti hai": gold motes rise from the lips. */
const MotesLayer: React.FC<{ f: number; a: number }> = ({ f, a }) => (
  <g>
    {Array.from({ length: 26 }, (_, i) => {
      const t0 = a + (i % 13) * 4;
      const k = ck(f, t0, t0 + 54);
      const x = VW / 2 + (((i * 97) % 220) - 110) + Math.sin(f / 9 + i) * 24;
      const y = 1480 - k * 520;
      return <circle key={i} cx={x} cy={y} r={7 + (i % 4) * 3} fill="#ffe08a" opacity={0.85 * Math.sin(Math.PI * k) * (f >= t0 ? 1 : 0)} />;
    })}
  </g>
);

const Macro: React.FC<{ f: number; spec: MacroSpec }> = ({ f, spec }) => {
  const k = ck(f, spec.a, spec.b);
  const bite = spec.mode === "bite";
  // bite: the hand lifts the apple towards the mouth, then freezes with a tremble; brown: it hangs low and darkens
  const lift = bite ? ik(f, spec.a + 4, K.FREEZE) : 0;
  const tremble = bite ? (f >= K.FREEZE ? 5 * Math.sin(f * 2.1) : 1.5 * Math.sin(f)) : 5 + 3 * Math.sin(f * 1.7);
  const y = bite ? lerp(1560, 1180, lift) : 1480 + 20 * Math.sin(f / 20);
  const sc = bite ? lerp(1.9, 2.3, lift) : 2.2;
  const brown = bite ? 0 : ik(f, spec.a + 20, spec.b - 4);
  return (
    <>
      <rect width={VW} height={VH} fill="#120c06" opacity={0.4 + 0.3 * brown} />
      <g transform={`translate(${VW / 2 + 40 + tremble} ${y}) scale(${sc}) rotate(${bite ? lerp(-8, 6, lift) : -4})`}>
        <HandApple look={THABIT} bite={1} browning={brown} id="mac" />
      </g>
      <defs>
        <radialGradient id="mac-v" cx="0.5" cy="0.5" r="0.75">
          <stop offset="0.5" stopColor="#000" stopOpacity={0} />
          <stop offset="1" stopColor="#000" stopOpacity={0.75 + 0.2 * brown} />
        </radialGradient>
      </defs>
      <rect width={VW} height={VH} fill="url(#mac-v)" />
    </>
  );
};

const Picture: React.FC<{ f: number; ctx?: SceneCtx }> = ({ f, ctx }) => {
  const tk = ctx ? ctx.talk("narrator") : 0;
  const tkD = ctx ? ctx.talk("dulhan") : 0;
  const p = planAt(f, tk, tkD);
  const filt = p.tone;
  if (p.kind === "macro" && p.macro) return <Macro f={f} spec={p.macro} />;
  if (p.kind === "face" && p.face) return <FaceCU f={f} spec={p.face} tone={filt} ctx={ctx} />;
  if (p.profile) {
    const a = p.profile.actor;
    return (
      <>
        <g transform={`translate(${p.profile.x} ${p.profile.y})`} style={filt ? { filter: filt } : undefined}>
          <MusafirAny s={p.profile.s} v={{ ...SIDE_VIEW, flip: p.profile.flip }} look={a.look} pose={a.pose} light={a.light} noShadow />
        </g>
        {p.fx && (
          <svg width={VW} height={VH} style={{ position: "absolute", left: 0, top: 0 }}>
            {p.fx.kind === "glint" && <GlintLayer f={f} a={p.fx.a} />}
          </svg>
        )}
      </>
    );
  }
  if (!p.actors.length) return null;
  return (
    <>
      <Puppets3D shot={p.shot} actors={p.actors} heroMinPx={0} filter={() => filt} />
      {p.fg?.map((c) => (
        <g key={c.actor.key} transform={`translate(${c.x} ${c.y})`} style={{ filter: `${filt ?? ""} blur(3px) brightness(0.55)` }}>
          <MusafirAny s={c.s} v={{ ...SIDE_VIEW, view: c.view, next: c.view, flip: c.flip ?? false }} look={c.actor.look} pose={c.actor.pose} light={c.actor.light} noShadow />
        </g>
      ))}
      {p.fx && (
        <svg width={VW} height={VH} style={{ position: "absolute", left: 0, top: 0 }}>
          {p.fx.kind === "glint" && <GlintLayer f={f} a={p.fx.a} />}
          {p.fx.kind === "whisper" && <WhisperLayer f={f} a={p.fx.a} />}
          {p.fx.kind === "motes" && <MotesLayer f={f} a={p.fx.a} />}
        </svg>
      )}
    </>
  );
};

// ------------------------------------------------------------------ overlay: hook, cuts, end card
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

const DIPS = (): { at: number; col: string; w: number }[] => [
  { at: 63, col: "#f4e6c8", w: 4 },
  { at: K.BITE_CU, col: "#f4e6c8", w: 4 },
  { at: K.MACRO, col: "#2c2014", w: 5 },
  { at: K.SHOCK, col: "#2c2014", w: 5 },
  { at: K.REACT, col: "#2c2014", w: 7 },
  { at: K.BROWN, col: "#241812", w: 6 },
  { at: K.RUN, col: "#241812", w: 7 },
  { at: K.RUN2, col: "#0a1022", w: 5 },
  { at: K.RUN3, col: "#f0d8b0", w: 5 },
  { at: K.ARRIVE, col: "#f0b890", w: 8 },
  { at: K.OWNER_CU, col: "#30201a", w: 5 },
  { at: K.DOOR, col: "#30201a", w: 5 },
  { at: K.THINK, col: "#30201a", w: 5 },
  { at: K.TAKE, col: "#30201a", w: 5 },
  { at: K.EXT, col: "#0a1022", w: 8 },
  { at: K.SALAM, col: "#1a0e0c", w: 7 },
  { at: K.WIDE, col: "#1a0e0c", w: 4 },
  { at: K.CURT, col: "#1a0e0c", w: 4 },
  { at: K.OTS, col: "#2a1610", w: 6 },
  { at: K.HER_CU, col: "#2a1610", w: 5 },
  { at: K.EYES, col: "#2a1610", w: 5 },
  { at: K.EAR, col: "#2a1610", w: 5 },
  { at: K.LIPS, col: "#2a1610", w: 5 },
  { at: K.FEET, col: "#2a1610", w: 5 },
  { at: K.DAWN, col: "#ffe0b0", w: 9 },
  { at: K.DAWN2, col: "#ffe0b0", w: 5 },
  { at: K.END_FACE, col: "#ffe8c0", w: 8 },
];

const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const dip = Math.max(0, ...DIPS().map((d) => 1 - Math.abs(f - d.at) / d.w));
  const dipCol = DIPS().reduce((b, d) => (Math.abs(f - d.at) < Math.abs(f - b.at) ? d : b)).col;
  return (
    <AbsoluteFill>
      {f < 66 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 330, opacity: interpolate(f, [0, 3, 54, 66], [0.9, 1, 1, 0], { extrapolateRight: "clamp" }) }}>
          <div style={{ ...textStyle(108, "#ffe28a"), maxWidth: 1000, lineHeight: 1.04 }}>{tr(lang, { ur: "Aadhe seb ki", en: "The price of" })}</div>
          <div style={{ ...textStyle(120, "#ffffff"), maxWidth: 1000, lineHeight: 1.04, marginTop: 4 }}>{tr(lang, { ur: "keemat?", en: "half an apple?" })}</div>
        </AbsoluteFill>
      )}
      {f >= K.END_CARD && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 170, opacity: Math.min(1, (f - K.END_CARD) / 12) }}>
          <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 32, color: "#f4ecd8", marginBottom: 18, textShadow: "0 2px 6px #14100a", maxWidth: 940, textAlign: "center", lineHeight: 1.25 }}>
            {tr(lang, { ur: "Mashhoor waqia (Hadith nahi) · Jami at-Tirmidhi 614", en: "A well-known story (not a Hadith) · Jami at-Tirmidhi 614" })}
          </div>
          <div style={{ ...textStyle(96), maxWidth: 940, lineHeight: 1.1 }}>{tr(lang, { ur: "Halal ki barkat.", en: "The blessing of halal." })}</div>
        </AbsoluteFill>
      )}
      {dip > 0 && <AbsoluteFill style={{ background: dipCol, opacity: io(dip) * 0.78 }} />}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ cover
const FilmCover: React.FC<{ lang: Lang }> = ({ lang }) => {
  const f = 125;
  const p = planAt(f);
  return (
    <AbsoluteFill style={{ background: "#1a140c" }}>
      <World3D w={VW} h={VH}>
        <World f={f} plan={{ ...p, shot: sh([1.6, 1.25, 2.6], [0.2, 2.1, -3.2], 40) }} />
      </World3D>
      <AbsoluteFill>
        <svg width={VW} height={VH}>
          <rect width={VW} height={VH} fill="#1a120a" opacity={0.22} />
          <g transform={`translate(${VW / 2} 1560)`} style={{ filter: TONE.gold }}>
            <MusafirFront x={0} y={0} s={2.0} look={THABIT} pose={{ t: 0, eyeOpen: 1, hands: "hold", handsUp: 1, holdW: 74, brow: -0.9, wide: 0.5, lookY: 0.6, mouth: "neutral" }} held={<AppleSvg r={66} bite={1} id="cov" />} light="r" />
          </g>
          <circle cx={VW / 2 - 22} cy={1468} r={195} fill="none" stroke="#e5231a" strokeWidth={16} />
        </svg>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(rgba(16,10,4,0.75) 0%, rgba(16,10,4,0) 30%, rgba(16,10,4,0) 78%, rgba(16,10,4,0.5) 100%)" }} />
      <AbsoluteFill style={{ alignItems: "center", paddingTop: 100 }}>
        <div style={{ ...textStyle(110, "#ffe28a"), maxWidth: 1000, lineHeight: 1.04 }}>{tr(lang, { ur: "Aadhe seb ki", en: "The price of" })}</div>
        <div style={{ ...textStyle(128, "#ffffff"), maxWidth: 1000, lineHeight: 1.04 }}>{tr(lang, { ur: "keemat?", en: "half an apple?" })}</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (real CC0 recordings in public/sfx/real)
const sfx = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const sfxList = (): FilmVisuals["sfx"] => [
  sfx("vineyard.mp3", 0, 0.22, K.BITE_CU),
  sfx("birds.mp3", 0, 0.14, K.MACRO),
  sfx("breeze.mp3", 0, 0.14, K.REACT),
  sfx("pebbles.mp3", K.LAND, 0.22),
  sfx("cloth.mp3", 98, 0.2),
  sfx("heartbeat-slow.mp3", K.MACRO, 0.4, K.RUN),
  sfx("whisper.mp3", K.REACT + 8, 0.16, K.BROWN),
  sfx("step-sand.mp3", K.RUN, 0.34, K.RUN2),
  sfx("breeze.mp3", K.RUN, 0.2, K.ARRIVE),
  sfx("crickets.mp3", K.RUN2, 0.22, K.RUN3 + 8),
  sfx("night-dogs.mp3", K.RUN2 + 2, 0.12, K.RUN3),
  sfx("birds.mp3", K.RUN3 + 4, 0.2, K.ARRIVE),
  sfx("steps-mud.mp3", K.ARRIVE, 0.3, K.OWNER_CU),
  { file: "sfx/village-ambience.mp3", at: K.ARRIVE, volume: 0.14, until: K.EXT },
  sfx("crickets.mp3", K.ARRIVE, 0.12, K.EXT),
  sfx("latch.mp3", K.DOOR + 14, 0.2),
  sfx("heartbeat-slow.mp3", K.THINK, 0.3, K.YES),
  sfx("crickets.mp3", K.EXT, 0.3, K.OTS),
  sfx("night-dogs.mp3", K.EXT, 0.12, K.SALAM),
  sfx("cloth.mp3", K.SALAM + 4, 0.18),
  sfx("fire-crackle.mp3", K.SALAM, 0.12, K.DAWN),
  sfx("magic-shimmer.mp3", K.WIDE + 4, 0.34),
  sfx("cloth.mp3", K.CURT + 8, 0.3),
  sfx("whisper.mp3", K.EAR + 2, 0.22, K.LIPS),
  sfx("magic-shimmer.mp3", K.LIPS + 4, 0.28),
  sfx("footsteps-stone.mp3", K.FEET + 14, 0.2, K.FEET + 40),
  sfx("birds.mp3", K.DAWN, 0.4, B("s7-sawal")),
  sfx("breeze.mp3", K.DAWN, 0.2, B("s7-sawal")),
  { file: "sfx/chime.wav", at: K.END_CARD, volume: 0.3 },
];

const scene = (id: SId): SceneVisual => ({
  nominal: [A(id), B(id)],
  world: (f) => <World f={f} />,
  render: (f, ctx) => <Picture f={f} ctx={ctx} />,
});

export const aadhaSebRealVisuals: FilmVisuals = {
  scenes: Object.fromEntries(SIDS.map((id) => [id, scene(id)])),
  sfx: sfxList(),
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
  thumbnails: [FilmCover],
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

void lerp;
void add;
void mixV;
