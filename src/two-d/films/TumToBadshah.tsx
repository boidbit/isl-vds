// tum-to-badshah-ho (Sahih Muslim 2979): "Main to gareeb hoon…" A poor man at his door in a colourful old lane is asked
// three questions (wife, home, servant) and learns he is "among the rich", then "among the kings". Style #3 Asli Duniya 3D
// with more colour (owner, 2026-12-19): the new RealGali lane (Poly Haven photo textures, painted walls, bougainvillea,
// lanterns) + look-pool cut-outs + front close-ups. The Companion who asks is NEVER shown: the camera stands where he
// would stand, the man answers into the lens; the narrator quotes the questions.
// One continuous camera path through the lane; the close-ups dissolve in and out over the same camera (no dips, no cuts).
// Blessings become gems that gather above his head (red = wife, green = home, blue = servant) and close into a crown of
// light on "badshahon"; the mat becomes a carpet on "ameeron", a canopy unfurls, doves rise.
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx, type SceneVisual } from "../film/types";
import { blink, VH, VW } from "../kit";
import { CameraRig, moveShot, PostFX, Blob, shotCamera, project, type Shot, type V3 } from "../../three-d/library/World3D";
import { SebSky } from "../../three-d/library/Orchard3D";
import { RealSebLights } from "../../three-d/library/RealOrchard";
import { Dust3D } from "../../three-d/library/Feel3D";
import { GALI, RealGali } from "../../three-d/library/RealGali";
import { Puppets3D, type Puppet3DActor } from "../library/Puppet3D";
import type { Look, MusafirPose } from "../Musafir";
import { MusafirFront, type FrontPose } from "../FrontFace";
import { poolLook, poolScale } from "../library/LookPool";
import { L, R } from "./TumToBadshahClock";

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

// ------------------------------------------------------------------ key frames (Urdu voice clock + words-ur.json)
const at = (line: string, sec = 0) => L[line] + Math.round(sec * 30);
const K = {
  GAREEB: at("s1-gareeb#0", 0.75),
  PULL: at("s1-gareeb#1", -0.2), // the narrator starts: the close-up dissolves into the lane
  POOCHA: at("s1-gareeb#1", 2.1), // "…se poocha": he looks up into the lens (where the asker stands)
  PLEAD: at("s1-gareeb#2"), // "Kya hum gareeb muhajireen…": palms open
  Q1: at("s2-biwi#0"), // "Unhone poocha: Kya tumhari biwi hai…"
  BIWI: at("s2-biwi#0", 1.38), // "biwi": the door swings open on the lit room
  HAAN1: at("s2-biwi#1"), // "Haan, hai": his close-up, the red gem
  Q2: at("s3-ghar#0"), // "Phir poocha: … ghar…": the crane up the house
  GHAR: at("s3-ghar#0", 1.33),
  HAAN2: at("s3-ghar#1"), // "Haan, wo bhi hai": his window glows, the green gem
  AMEER: at("s3-ghar#2"), // "Unhone kaha: To tum ameeron mein se ho"
  AMEERON: at("s3-ghar#2", 1.1), // gold wave, mat -> carpet
  KHADIM: at("s4-khadim#0"), // "Mere paas to ek khadim bhi hai"
  KHADIM_W: at("s4-khadim#0", 0.93),
  BADSHAH: at("s4-khadim#1"), // "Unhone kaha: Phir to tum badshahon mein se ho!"
  BADSHAH_W: at("s4-khadim#1", 1.37), // crown, canopy, doves
  ASK: at("s5-shukr#0"), // "Aur aap? …" the last close-up
  ALHAMD: at("s5-shukr#0", 3.2), // "Alhamdulillah": hands rise
  END: B("s5-shukr"),
};
const CU_IN = 9; // close-up dissolve length (frames)
const C_IN = K.HAAN1 - 8; // his close-up on "Haan, hai"
const C_OUT = K.Q2 + 22; // …and out into the crane
const F_IN = K.ASK - 12; // the last close-up
const WIFE_OUT0 = K.KHADIM - 6; // she steps out of the doorway to his side (makes room for the servant)
const WIFE_OUT1 = K.KHADIM + 18;
const SERVANT_IN = K.KHADIM_W - 18; // deep in the lit room, coming out with the tray
const SERVANT_DOOR = K.KHADIM_W; // on the threshold on the word "khadim"
const SERVANT_AT = K.KHADIM_W + 26; // he reaches the mat
const TRAY_DOWN = SERVANT_AT + 12; // the tray is on the carpet
const SERVANT_BACK0 = TRAY_DOWN + 8; // he rises and steps back behind his master
const SERVANT_BACK1 = TRAY_DOWN + 34;
const W_IN: V3 = [0.05, 0, -1.98];
const W_OUT: V3 = [-0.6, 0, -1.35];
const S_ROOM: V3 = [0.2, 0, -2.45];
const S_DOOR: V3 = [0.2, 0, -1.72];
const S_MAT: V3 = [0.7, 0, -0.62];
const S_BACK: V3 = [0.62, 0, -1.4];
const lerp3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const END_CARD = K.END - 26;

// ------------------------------------------------------------------ people (look pool, logged in films/look-pool-log.json)
/** the poor man: the pool's "pardesi" (a muhajir = emigrant) in worn, faded, patched clothes (owner: "fatehaal") */
const MAN: Partial<Look> = {
  ...poolLook("pardesi", 9501, 2),
  robe: "#a3916f",
  robeShade: "#806f53",
  sash: "#5e4c36",
  shoulderCloth: "#8c7a5c",
  turban: "#d2c8b0",
  turbanShade: "#b3a88e",
  build: 0.88,
  cheeks: "hollow",
  lid: 0.2,
  mend: 1,
};
const WIFE: Partial<Look> = poolLook("maa", 9502, 1);
const SERVANT: Partial<Look> = poolLook("naujawan", 9503, 2);
const BOY: Partial<Look> = poolLook("ladka", 9504, 1);
const H_MAN = 1.84 * poolScale("pardesi");
const H_WIFE = 1.72 * poolScale("maa");
const H_SERV = 1.78 * poolScale("naujawan");
const H_BOY = 1.74 * poolScale("ladka");
const KNEEL_TOP = 0.866; // where the kneeling puppet's cap top really is (fraction of h)
const base = (f: number, seed: number): Partial<MusafirPose> => ({ time: f / 30, step: 0, walk: 0, eyeOpen: blink(f, seed) });

// ------------------------------------------------------------------ light: warm late afternoon -> sunset gold -> pink dusk with lanterns
const uAt = (f: number) => lerp(0.085, 0.16, ik(f, K.Q1, K.BADSHAH));
const lampsAt = (f: number) => ik(f, K.Q2 + 10, K.HAAN2 + 20);
const richAt = (f: number) => ik(f, K.AMEERON - 4, K.AMEERON + 22);
const canopyAt = (f: number) => ik(f, K.BADSHAH_W - 6, K.BADSHAH_W + 26);
const goldAt = (f: number) => (f < K.AMEERON - 6 ? 0 : f < K.BADSHAH_W ? 0.55 * ik(f, K.AMEERON - 6, K.AMEERON + 14) : lerp(0.55, 1, ik(f, K.BADSHAH_W - 4, K.BADSHAH_W + 12)));
const toneAt = (f: number) => {
  const g = goldAt(f);
  return `brightness(${(1.04 + 0.06 * g).toFixed(3)}) saturate(${(1.22 + 0.12 * g).toFixed(3)}) sepia(${(0.04 + 0.16 * g).toFixed(3)})`;
};

// ------------------------------------------------------------------ things in the fist (drawn behind the fist; down = screen down)
/** the wife's clay lamp, a live flame on its spout */
const lampHeld = (f: number): React.ReactNode => {
  const fl = 1 + 0.12 * Math.sin(f / 2.3) + 0.08 * Math.sin(f / 1.1);
  return (
    <g transform="translate(0 -6) scale(1.5)">
      <ellipse cx={0} cy={-34} rx={46} ry={46} fill="#ffcf6a" opacity={0.22} />
      <path d={`M 14 -14 Q 20 ${-44 * fl} 10 ${-58 * fl} Q 4 ${-40 * fl} 8 -14 Z`} fill="#ffd34a" />
      <path d={`M 12 -16 Q 15 ${-34 * fl} 10 ${-44 * fl} Q 8 -30 10 -16 Z`} fill="#fff6c8" />
      <path d="M -26 -10 Q 0 6 26 -12 L 18 -2 Q 0 12 -20 0 Z" fill="#b4602e" stroke="#4a2410" strokeWidth={2.4} />
      <ellipse cx={0} cy={-10} rx={26} ry={7} fill="#7a3a1a" stroke="#4a2410" strokeWidth={2} />
    </g>
  );
};
/** the servant's brass tray (seen from the side, level): dates in a heap, a small water jug */
const trayHeld = (): React.ReactNode => (
  <g transform="translate(34 -8)">
    <ellipse cx={0} cy={0} rx={62} ry={12} fill="#e2b03e" stroke="#6a4a12" strokeWidth={2.6} />
    <ellipse cx={0} cy={-2} rx={52} ry={8} fill="#f6d26a" opacity={0.7} />
    {[-30, -18, -6, 6, -24, -12].map((x, i) => (
      <ellipse key={i} cx={x} cy={i < 4 ? -10 : -20} rx={9} ry={6} fill="#5a2412" stroke="#2a0e06" strokeWidth={1.6} />
    ))}
    <path d="M 22 -6 Q 16 -30 26 -44 L 24 -54 L 40 -54 L 38 -44 Q 48 -30 42 -6 Z" fill="#c8922a" stroke="#5a3a0a" strokeWidth={2.4} />
    <path d="M 42 -38 Q 56 -36 50 -22" fill="none" stroke="#5a3a0a" strokeWidth={3} />
  </g>
);
/** the same tray up on one palm, centred over the fist (front view: a waiter's carry, elbow down, forearm up) */
const trayOnPalm = (): React.ReactNode => <g transform="translate(-34 -16)">{trayHeld()}</g>;
/** the boy's paper pinwheel on a stick, spinning */
const pinwheelHeld = (f: number): React.ReactNode => (
  <g>
    <rect x={-2.5} y={-70} width={5} height={74} rx={2} fill="#8a6a3a" />
    <g transform={`translate(0 -74) rotate(${f * 19})`}>
      {["#ff3a5a", "#ffd24a", "#2fb6e0", "#7ad04a"].map((c, i) => (
        <path key={i} d="M 0 0 L 0 -26 Q 16 -22 0 0 Z" fill={c} stroke="#2a1a10" strokeWidth={1.6} transform={`rotate(${i * 90})`} />
      ))}
      <circle r={3.5} fill="#2a1a10" />
    </g>
  </g>
);

// ------------------------------------------------------------------ actors
type Plan = {
  kind: "face" | "world";
  shot: Shot;
  focus: V3;
  range: number;
  actors: Puppet3DActor[];
  /** close-up of the man over this world shot; fade 0..1 = how much of the close-up shows */
  face?: FaceSpec;
  fade?: number;
  door?: number;
};
type FaceSpec = { pose: Partial<FrontPose>; s?: number; x?: number; y?: number; light?: "l" | "r" };
const P = (key: string, look: Partial<Look>, h: number, pos: V3, face: V3, pose: Partial<MusafirPose>, extra: Partial<Puppet3DActor> = {}): Puppet3DActor => ({ key, at: pos, face, h, look, pose, light: "r", ...extra });

/** the man on his mat; `look` = where his face points (x, z) */
const man = (f: number, talk: number, pose: Partial<MusafirPose>, face: V3 = [0, 0, 1]): Puppet3DActor =>
  P("man", MAN, H_MAN, GALI.SEAT, face, { ...base(f, 5), kneel: 1, lean: 4, headTilt: 6, armF: [12, 34], armB: [8, 30], brow: -0.4, mouth: "sad", talk, look: 0, ...pose }, { hero: true });
/** the wife: steps from the lit room into the doorway with the lamp, the other hand shading the flame */
const wife = (f: number): Puppet3DActor | null => {
  const k = ik(f, K.BIWI + 8, K.BIWI + 30);
  if (k <= 0) return null;
  const out = ik(f, WIFE_OUT0, WIFE_OUT1); // out of the doorway to his left side
  const pos = out > 0 ? lerp3(W_IN, W_OUT, out) : ([W_IN[0], 0, lerp(-2.55, W_IN[2], k)] as V3);
  const face: V3 = out <= 0 ? [0, 0, 1] : out < 1 ? [-0.7, 0, 0.7] : [0.45, 0, 0.9];
  return P(
    "wife",
    WIFE,
    H_WIFE,
    pos,
    face,
    { ...base(f, 12), walk: (k > 0 && k < 1) || (out > 0 && out < 1) ? 0.6 : 0, step: f / 6, lean: 2, headTilt: 5 + 2 * sn(f, 23), armF: [30, 62], armB: [18, 46], brow: 0.2, mouth: "smile", look: -0.1, grip: true },
    { holdF: lampHeld(f) },
  );
};
const servant = (f: number): Puppet3DActor | null => {
  if (f < SERVANT_IN) return null;
  const a = ck(f, SERVANT_IN, SERVANT_DOOR); // linear in the room (he is already walking)
  const b = ik(f, SERVANT_DOOR, SERVANT_AT);
  const back = ik(f, SERVANT_BACK0, SERVANT_BACK1);
  const kneel = ck(f, SERVANT_AT, SERVANT_AT + 10) * (1 - ck(f, TRAY_DOWN + 2, SERVANT_BACK0 + 4));
  const held = f < TRAY_DOWN;
  const carryFront = f < SERVANT_AT - 4; // walking out of the door towards the camera: the tray up on one palm
  const armF: [number, number] = held ? (carryFront ? [8, 165] : [24, 76]) : back >= 1 ? [26, 78] : [10, 16];
  const armB: [number, number] = held ? (carryFront ? [12, 26] : [20, 72]) : back >= 1 ? [24, 80] : [10, 16];
  const pos: V3 = back > 0 ? lerp3(S_MAT, S_BACK, back) : f < SERVANT_DOOR ? lerp3(S_ROOM, S_DOOR, a) : lerp3(S_DOOR, S_MAT, b);
  const moving = (f < SERVANT_AT) || (back > 0 && back < 1);
  const face: V3 = f < SERVANT_DOOR ? [0.2, 0, 1] : f < SERVANT_AT ? [0.6, 0, 1] : back > 0 ? [-0.45, 0, 1] : [-0.9, 0, -0.42]; // steps back facing his master, never his back to him
  return P(
    "servant",
    SERVANT,
    H_SERV,
    pos,
    face,
    { ...base(f, 17), walk: moving && kneel < 0.05 ? 1 : 0, step: f / 5, kneel: kneel * 0.7, lean: 6 + 10 * kneel, headTilt: 4, armF, armB, brow: 0.3, mouth: "smile", look: 0.1, grip: held },
    { holdF: held ? (carryFront ? trayOnPalm() : trayHeld()) : undefined },
  );
};
const boy = (f: number): Puppet3DActor => {
  const run = ik(f, 0, K.Q1);
  return P("boy", BOY, H_BOY, [lerp(-9.2, -3.9, run), 0, lerp(0.5, 0.75, run)], run < 1 ? [1, 0, 0.15] : [0.7, 0, -0.6], { ...base(f, 23), walk: run < 1 ? 1 : 0, step: f / 3.6, lean: 6, headTilt: -2, armF: [84, 40], armB: [-20, 20], brow: 0.4, mouth: "smile", look: 0.2, grip: true }, { holdF: pinwheelHeld(f) });
};
const cast = (f: number, m: Puppet3DActor | null): Puppet3DActor[] => [boy(f), ...(m ? [m] : []), wife(f), servant(f)].filter(Boolean) as Puppet3DActor[];

// ------------------------------------------------------------------ the camera path (one continuous move)
const S = {
  A0: sh([0.12, 1.0, 1.25], [0, 1.85, -1.7], 44), // close-up background: his door, the blossom arch, lantern
  A1: sh([0.3, 1.08, 1.12], [0, 1.0, -1.2], 46),
  A2: sh([4.6, 1.75, 1.0], [-1.0, 1.3, -0.8], 56), // along the lane: him on the mat, the painted houses receding, lines, the boy
  B1: sh([0.9, 1.0, 1.3], [0, 0.9, -1.0], 46), // in to a medium: the plea
  B2: sh([-0.45, 1.95, 1.4], [0.1, 0.95, -2.0], 50), // over his shoulder (from above) into the lit doorway: the wife
  D1: sh([2.2, 4.6, 1.4], [0, 2.2, -1.9], 50), // crane: the whole house, the lane, lanterns coming on
  D2: sh([1.9, 4.2, 1.35], [0.3, 1.9, -1.8], 50),
  D3: sh([1.5, 0.7, 1.6], [0.2, 0.72, -1.2], 52), // down to the ground as the gold spreads
  E1: sh([0.55, 1.6, 1.4], [0.15, 0.85, -1.0], 66), // up and wide (still inside the lane): wife at his side, the servant comes out of the door
  E2: sh([0.25, 0.45, 1.55], [0, 1.25, -1.2], 64), // low hero angle under the canopy
};
const FACE_Y = 1960;
const FACE_S = 1.45;

const planAt = (f: number): Plan => {
  const talk = 0; // lips come from ctx in Picture
  // A: frame 0 = his face before his door; the narrator's line pulls the camera back into the lane
  if (f < K.PLEAD) {
    const fade = 1 - ck(f, K.PULL - 2, K.PULL + CU_IN);
    const s = f < K.PULL + CU_IN ? moveShot(f, 0, K.PULL + CU_IN, S.A0, S.A1) : moveShot(f, K.PULL + CU_IN, K.PLEAD, S.A1, S.A2);
    const up = ik(f, K.POOCHA - 8, K.POOCHA + 6);
    return {
      kind: "face",
      shot: drift(f, s, 0.012),
      focus: GALI.SEAT,
      range: 3,
      actors: cast(f, man(f, talk, { headTilt: lerp(16, -6, up), brow: lerp(-0.7, -0.35, up), armF: [10, 26], armB: [6, 24], look: lerp(-0.2, 0.25, up) })),
      face: { s: FACE_S, x: VW * 0.5, y: FACE_Y, light: "r", pose: { brow: -0.7, lookY: 0.55, lookX: -0.15, mouth: "sad", tilt: 6, turn: 0.12 } },
      fade,
    };
  }
  // B: the plea (push in low), then past him to the door as it opens on "biwi"; he turns to look at her
  if (f < C_IN + CU_IN) {
    const s = f < K.PLEAD + 34 ? moveShot(f, K.PLEAD - 6, K.PLEAD + 34, S.A2, S.B1) : f < K.Q1 + 6 ? S.B1 : moveShot(f, K.Q1 + 6, K.BIWI + 30, S.B1, S.B2);
    const plead = ik(f, K.PLEAD, K.PLEAD + 10) * (1 - ik(f, K.Q1 + 10, K.Q1 + 24));
    const turn = ik(f, K.BIWI + 4, K.BIWI + 18) * (1 - ik(f, K.HAAN1 - 10, K.HAAN1));
    const fade = ck(f, C_IN, C_IN + CU_IN);
    return {
      kind: fade > 0 ? "face" : "world",
      shot: drift(f, s, 0.012),
      focus: f < K.BIWI ? GALI.SEAT : [0.05, 1.3, -2.0],
      range: 2.5,
      actors: cast(
        f,
        man(
          f,
          talk,
          { headTilt: lerp(-6, 4, turn), brow: lerp(-0.6, 0.1, turn), mouth: plead > 0.3 ? "sad" : "neutral", armF: [lerp(12, 30, plead), lerp(34, 50, plead)], armB: [lerp(8, 26, plead), lerp(30, 46, plead)], look: 0.1 },
          [lerp(0, -0.45, turn), 0, lerp(1, -1, turn)],
        ),
      ),
      door: ik(f, K.BIWI - 2, K.BIWI + 20),
      face: { s: FACE_S, x: VW * 0.56, y: FACE_Y, light: "l", pose: { brow: 0.35, lookX: 0, lookY: 0, mouth: "smile", tilt: -3, turn: -0.15 } },
      fade,
    };
  }
  // C: his close-up ("Haan, hai"), the wife behind him in the light; out into the crane on "Phir poocha"
  if (f < C_OUT + CU_IN) {
    const fade = 1 - ck(f, C_OUT, C_OUT + CU_IN);
    const s = f < C_OUT ? S.B2 : moveShot(f, C_OUT, K.AMEER - 6, S.B2, S.D1);
    return {
      kind: "face",
      shot: drift(f, s, 0.01),
      focus: [0.05, 1.3, -2.0],
      range: 2.5,
      actors: cast(f, man(f, talk, { headTilt: -8, brow: 0.2, mouth: "smile", armF: [12, 30], armB: [8, 28], look: 0.2 })),
      door: 1,
      face: { s: FACE_S, x: VW * 0.56, y: FACE_Y, light: "l", pose: { brow: 0.35, lookX: 0, lookY: 0, mouth: "smile", tilt: -3, turn: -0.15 } },
      fade,
    };
  }
  // D: the crane up the house (lanterns come on), the window glows; then down to the ground as the gold spreads
  if (f < K.KHADIM - 4) {
    const s =
      f < K.HAAN2 + 12
        ? moveShot(f, C_OUT, K.HAAN2 + 12, S.B2, S.D1)
        : f < K.AMEER - 6
          ? moveShot(f, K.HAAN2 + 12, K.AMEER - 6, S.D1, S.D2)
          : moveShot(f, K.AMEER - 6, K.AMEERON + 8, S.D2, S.D3); // down to him BEFORE "ameeron", so the gold spreads around a big figure
    const wonder = ik(f, K.AMEERON, K.AMEERON + 14);
    return {
      kind: "world",
      shot: drift(f, s, 0.012),
      focus: GALI.SEAT,
      range: 4,
      actors: cast(f, man(f, talk, { headTilt: lerp(-10, -14, wonder), brow: lerp(0.2, 0.7, wonder), mouth: wonder > 0.4 ? "open" : "smile", armF: [lerp(14, 70, wonder), lerp(30, 30, wonder)], armB: [lerp(8, 60, wonder), 30], look: 0.25 }, [0.1, 0, 1])),
      door: 1,
    };
  }
  // E: the servant brings the tray (he laughs, points), then low under the canopy: the crown
  if (f < F_IN + CU_IN) {
    const s = f < K.KHADIM + 30 ? moveShot(f, K.KHADIM - 4, K.KHADIM + 30, S.D3, S.E1) : f < K.BADSHAH + 8 ? S.E1 : moveShot(f, K.BADSHAH + 8, K.BADSHAH_W + 26, S.E1, S.E2);
    const point = ik(f, K.KHADIM_W - 8, K.KHADIM_W + 4) * (1 - ik(f, K.BADSHAH_W - 16, K.BADSHAH_W - 4));
    const king = ik(f, K.BADSHAH_W - 6, K.BADSHAH_W + 14);
    const fade = ck(f, F_IN, F_IN + CU_IN);
    return {
      kind: fade > 0 ? "face" : "world",
      shot: drift(f, s, 0.012),
      focus: GALI.SEAT,
      range: 3,
      actors: cast(
        f,
        man(
          f,
          talk,
          {
            headTilt: lerp(-4, -12, king),
            lean: lerp(4, -7, king),
            brow: lerp(0.5, 0.6, king),
            mouth: king > 0.3 ? "smile" : point > 0.3 ? "open" : "smile",
            // the king sits tall: chest out, chin up, both hands resting on his knees (the front view has no wide-open arms)
            armF: [lerp(lerp(14, 72, point), 14, king), lerp(lerp(30, 8, point), 22, king)],
            armB: [lerp(8, 14, king), lerp(30, 22, king)],
            look: 0.25,
          },
          [lerp(0.55 * point, 0, king), 0, lerp(1 - 0.2 * point, 1, king)],
        ),
      ),
      door: 1,
      face: { s: FACE_S, x: VW * 0.5, y: FACE_Y, light: "r", pose: { brow: 0.45, lookX: 0, lookY: 0, mouth: "smile", tilt: 2, turn: 0.05 } },
      fade,
    };
  }
  // F: the last close-up into the lens: "Aur aap?" … hands rise on "Alhamdulillah"
  const up = ik(f, K.ALHAMD - 6, K.ALHAMD + 10);
  return {
    kind: "face",
    shot: drift(f, moveShot(f, F_IN, K.END + 60, S.E2, sh([0.2, 0.6, 1.5], [0, 1.4, -1.3], 62)), 0.01),
    focus: GALI.SEAT,
    range: 3,
    actors: cast(f, null),
    door: 1,
    face: { s: FACE_S, x: VW * 0.5, y: FACE_Y, light: "r", pose: { brow: lerp(0.45, 0.6, up), lookX: 0, lookY: lerp(0, -0.35, up * (1 - ck(f, K.ALHAMD + 30, K.ALHAMD + 46))), mouth: "smile", tilt: 2, turn: 0.05, hands: up > 0.02 ? "dua" : "none", handsUp: up } },
    fade: 1,
  };
};

// ------------------------------------------------------------------ 3D world
const World: React.FC<{ f: number; plan?: Plan }> = ({ f, plan }) => {
  const t = f / 30;
  const p = plan ?? planAt(f);
  const u = uAt(f);
  return (
    <>
      <CameraRig shot={p.shot} />
      <SebSky u={u} />
      <RealSebLights u={u} at={[0.5, 0, -0.5]} shadow={14} ambBoost={1.3 + 0.25 * goldAt(f)} boost={1.05 + 0.2 * goldAt(f)} />
      <RealGali t={t} rich={richAt(f)} door={p.door ?? 0} home={ik(f, K.BIWI, K.BIWI + 20)} lamps={lampsAt(f)} canopy={canopyAt(f)} tray={f >= TRAY_DOWN ? 1 : 0} />
      <Dust3D c={[0.5, 1.4, -0.4]} t={t} r={4} n={110} color={goldAt(f) > 0.1 ? "#ffe08a" : "#f2d6a0"} />
      {p.actors
        .filter((a) => a.at[1] < 0.1)
        .map((a) => (
          <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.24} opacity={0.28} />
        ))}
      <PostFX focus={p.focus} range={p.range} bloom={0.45 + 0.45 * goldAt(f)} saturation={0.28} contrast={0.12} brightness={0.02} />
    </>
  );
};

// ------------------------------------------------------------------ 2D layer: close-ups, gems, crown, gold, doves, petals
const FaceCU: React.FC<{ f: number; spec: FaceSpec; talk: number; tone: string; fade: number }> = ({ f, spec, talk, tone, fade }) => {
  const x = (spec.x ?? VW / 2) + sn(f, 46) * 8;
  const y = (spec.y ?? FACE_Y) + sn(f, 53) * 5;
  return (
    <g opacity={fade}>
      <rect width={VW} height={VH} fill="#1a120a" opacity={0.08} />
      <g transform={`translate(${x} ${y})`} style={{ filter: tone }}>
        <MusafirFront x={0} y={0} s={spec.s ?? FACE_S} look={MAN} pose={{ t: f / 30, eyeOpen: blink(f, 5), talk, ...spec.pose }} light={spec.light} />
      </g>
    </g>
  );
};

/** the man's head on screen for this frame: from the close-up when it shows, else from the 3D shot */
const headAt = (f: number, p: Plan) => {
  if (p.face && (p.fade ?? 0) > 0.5) {
    const s = p.face.s ?? FACE_S;
    return { x: p.face.x ?? VW / 2, y: (p.face.y ?? FACE_Y) - 560 * s, size: s };
  }
  // the billboard rule of Puppets3D (height = px/m at the feet x h); a kneeling puppet's cap top is 0.866 h over the
  // feet (measured on frame 690: cap top 960 px over the feet at 602 px/m), not the 0.62 of a cross-legged sitter
  const cam = shotCamera(p.shot, VW, VH);
  const ft = project(cam, GALI.SEAT, VW, VH);
  return { x: ft.x, y: ft.y - KNEEL_TOP * ft.pxPerM * H_MAN, size: ft.pxPerM / 520 };
};
/** where each blessing comes from on screen (the lamp, the window, the tray) */
const srcAt = (p: Plan, which: 0 | 1 | 2) => {
  const cam = shotCamera(p.shot, VW, VH);
  const pt: V3 = which === 0 ? [0.25, 1.25, -1.98] : which === 1 ? GALI.WINDOW : [GALI.TRAY[0], 0.4, GALI.TRAY[2]];
  const q = project(cam, pt, VW, VH);
  return { x: q.x, y: q.y };
};
const GEMS = [
  { col: "#ff3a4e", hi: "#ffc2c8", born: () => K.HAAN1 + 2 },
  { col: "#2fe07a", hi: "#c8ffd8", born: () => K.HAAN2 + 4 },
  { col: "#3a8cff", hi: "#c8e0ff", born: () => TRAY_DOWN + 2 },
];
const Gem: React.FC<{ x: number; y: number; r: number; col: string; hi: string; glow: number }> = ({ x, y, r, col, hi, glow }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r={r * 2.6} fill={col} opacity={0.22 * glow} style={{ filter: "blur(6px)" }} />
    <path d={`M 0 ${-r} L ${r * 0.86} ${-r * 0.2} L ${r * 0.5} ${r} L ${-r * 0.5} ${r} L ${-r * 0.86} ${-r * 0.2} Z`} fill={col} stroke="#3a1a08" strokeWidth={Math.max(1.5, r * 0.09)} />
    <path d={`M 0 ${-r} L ${r * 0.3} ${-r * 0.2} L 0 ${r} L ${-r * 0.3} ${-r * 0.2} Z`} fill={hi} opacity={0.55} />
    <circle cx={-r * 0.3} cy={-r * 0.45} r={r * 0.16} fill="#ffffff" opacity={0.9} />
  </g>
);
const Blessings: React.FC<{ f: number; p: Plan }> = ({ f, p }) => {
  const h = headAt(f, p);
  const crown = ik(f, K.BADSHAH_W - 2, K.BADSHAH_W + 16);
  const r = Math.max(14, 26 * h.size);
  const gap = 46 * Math.max(0.55, h.size);
  const cy = h.y - r * 1.6 - 10 * crown;
  return (
    <g>
      {crown > 0 && (
        <g opacity={crown} transform={`translate(${h.x} ${cy + r * 0.9}) scale(${lerp(0.6, 1, crown) * Math.max(0.6, h.size)})`}>
          <circle r={130} fill="#ffd25a" opacity={0.2 + 0.08 * Math.sin(f / 4)} style={{ filter: "blur(14px)" }} />
          <path d="M -96 28 L -110 -40 L -58 -6 L -30 -62 L 0 -14 L 30 -62 L 58 -6 L 110 -40 L 96 28 Z" fill="#ffd24a" stroke="#7a4a08" strokeWidth={5} strokeLinejoin="round" />
          <path d="M -96 28 L 96 28 L 92 46 L -92 46 Z" fill="#f2b62e" stroke="#7a4a08" strokeWidth={5} />
          {[-110, -30, 30, 110].map((x, i) => (
            <circle key={i} cx={x} cy={i === 1 || i === 2 ? -62 : -40} r={8} fill="#fff4c4" stroke="#7a4a08" strokeWidth={3} />
          ))}
          <path d="M -80 34 L 80 34" stroke="#fff4c4" strokeWidth={4} opacity={0.6} />
        </g>
      )}
      {GEMS.map((g, i) => {
        const t0 = g.born();
        if (f < t0) return null;
        const fly = ik(f, t0, t0 + 18);
        const src = srcAt(p, i as 0 | 1 | 2);
        const tx = h.x + (i - 1) * gap * (crown > 0 ? lerp(1, 0.95, crown) : 1);
        const ty = cy + (i === 1 ? -6 : 4) * crown + 3 * Math.sin(f / 9 + i);
        const x = lerp(src.x, tx, fly) + Math.sin(Math.PI * fly) * 90 * (i === 1 ? -1 : 1);
        const y = lerp(src.y, ty, fly) - Math.sin(Math.PI * fly) * 140;
        return (
          <g key={i}>
            {fly < 1 &&
              Array.from({ length: 7 }, (_, k) => {
                const q = Math.max(0, fly - k * 0.05);
                const xx = lerp(src.x, tx, q) + Math.sin(Math.PI * q) * 90 * (i === 1 ? -1 : 1);
                const yy = lerp(src.y, ty, q) - Math.sin(Math.PI * q) * 140;
                return <circle key={k} cx={xx} cy={yy} r={r * (0.5 - k * 0.06)} fill={g.hi} opacity={0.5 - k * 0.07} />;
              })}
            <Gem x={x} y={y} r={r * lerp(0.7, 1, fly)} col={g.col} hi={g.hi} glow={1 + 0.4 * Math.sin(f / 5 + i)} />
          </g>
        );
      })}
    </g>
  );
};

/** "ameeron": a warm golden wave rolls out from him, sparkles rise */
const goldK = (f: number) => ck(f, K.AMEERON - 4, K.AMEERON + 26);
const GoldRing: React.FC<{ f: number; p: Plan }> = ({ f, p }) => {
  const k = goldK(f);
  if (k <= 0 || k >= 1) return null;
  const cam = shotCamera(p.shot, VW, VH);
  const R = lerp(0.7, 6.5, io(k)); // metres on the ground
  let d = "";
  let pen = false;
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const q = project(cam, [GALI.SEAT[0] + Math.cos(a) * R, 0.03, GALI.SEAT[2] + Math.sin(a) * R], VW, VH);
    if (!q.inFront) {
      pen = false;
      continue;
    }
    d += `${pen ? "L" : "M"} ${q.x.toFixed(1)} ${q.y.toFixed(1)} `;
    pen = true;
  }
  return <path d={d} fill="none" stroke="#ffd25a" strokeWidth={lerp(34, 8, k)} strokeLinejoin="round" opacity={0.65 * (1 - k)} style={{ filter: "blur(5px)" }} />;
};
const GoldWave: React.FC<{ f: number; p: Plan }> = ({ f, p }) => {
  const k = goldK(f);
  if (k <= 0 || k >= 1) return null;
  const cam = shotCamera(p.shot, VW, VH);
  const R = lerp(0.7, 6.5, io(k));
  return (
    <g>
      {Array.from({ length: 40 }, (_, i) => {
        const a = hs(i, 1) * Math.PI * 2;
        const rr = R * (0.55 + 0.45 * hs(i, 2));
        const q = project(cam, [GALI.SEAT[0] + Math.cos(a) * rr, 0.05 + k * (0.6 + 1.6 * hs(i, 3)), GALI.SEAT[2] + Math.sin(a) * rr], VW, VH);
        if (!q.inFront) return null;
        return <circle key={i} cx={q.x} cy={q.y} r={Math.min(12, 3 + q.pxPerM * 0.012) * (0.6 + hs(i, 4))} fill="#fff4c4" opacity={(1 - k) * 0.9} />;
      })}
    </g>
  );
};
/** "badshahon": white doves rise from the roofs and fly out of the frame */
const Doves: React.FC<{ f: number }> = ({ f }) => {
  const t0 = K.BADSHAH_W - 2;
  if (f < t0 || f > t0 + 80) return null;
  return (
    <g>
      {Array.from({ length: 9 }, (_, i) => {
        const k = (f - t0 - i * 2.5) / 70;
        if (k <= 0 || k >= 1) return null;
        const x = 140 + hs(i, 1) * 800 + (hs(i, 2) - 0.5) * 900 * k;
        const y = 760 - k * 1050 - 60 * Math.sin(k * 6 + i);
        const s = 0.8 + hs(i, 3) * 0.7;
        const flap = Math.sin(f / 1.8 + i * 1.3);
        const dir = hs(i, 2) > 0.5 ? 1 : -1;
        return (
          <g key={i} transform={`translate(${x} ${y}) scale(${s * dir} ${s})`}>
            <ellipse cx={0} cy={0} rx={22} ry={10} fill="#fbfbf6" stroke="#5a5a66" strokeWidth={2} />
            <circle cx={20} cy={-6} r={7} fill="#fbfbf6" stroke="#5a5a66" strokeWidth={2} />
            <path d="M 26 -6 L 32 -4 L 26 -2 Z" fill="#e8a040" />
            <path d={`M -4 -4 Q -14 ${-36 * flap} -34 ${-30 * flap} Q -20 ${-10 * flap} -8 2 Z`} fill="#ffffff" stroke="#5a5a66" strokeWidth={2} />
            <path d="M -20 0 L -34 -6 L -32 6 Z" fill="#eeeef0" stroke="#5a5a66" strokeWidth={1.6} />
          </g>
        );
      })}
    </g>
  );
};
/** pink bougainvillea petals drifting down (the king's welcome) */
const Petals: React.FC<{ f: number }> = ({ f }) => {
  const k0 = ik(f, K.BADSHAH_W - 4, K.BADSHAH_W + 20);
  if (k0 <= 0) return null;
  return (
    <g opacity={k0}>
      {Array.from({ length: 34 }, (_, i) => {
        const sp = 3.2 + hs(i, 1) * 3;
        const y = ((f - K.BADSHAH_W) * sp + hs(i, 2) * 1900) % 2100 - 120;
        const x = hs(i, 3) * 1080 + Math.sin(f / 13 + i) * 40;
        const rot = f * (2 + hs(i, 4) * 4) + i * 40;
        return <ellipse key={i} cx={x} cy={y} rx={9} ry={5} fill={["#f25cb0", "#e8338a", "#ff9ad0", "#c81e78"][i % 4]} transform={`rotate(${rot} ${x} ${y})`} opacity={0.9} />;
      })}
    </g>
  );
};

const Picture: React.FC<{ f: number; ctx?: SceneCtx }> = ({ f, ctx }) => {
  const p = planAt(f);
  const tone = toneAt(f);
  const talk = ctx ? ctx.talk("aadmi") : 0;
  const fade = p.face ? p.fade ?? 0 : 0;
  // his 3D figure gives way to the close-up (and comes back) as one dissolve
  const filter = (m: { a: Puppet3DActor }) => (m.a.key === "man" && fade > 0 ? `${tone} opacity(${(1 - fade).toFixed(3)})` : tone);
  const actors = p.actors.map((a) => (a.key === "man" ? { ...a, pose: { ...a.pose, talk } } : a));
  const doorClip = (() => {
    const cam = shotCamera(p.shot, VW, VH);
    const q = [[-0.55, 0], [0.55, 0], [0.55, 2.25], [-0.55, 2.25]].map(([x, y]) => project(cam, [x, y, GALI.NZ], VW, VH));
    return q.map((v) => `${v.x.toFixed(1)},${v.y.toFixed(1)}`).join(" ");
  })();
  const isIn = (a: Puppet3DActor) => a.at[2] < GALI.NZ - 0.02; // still inside the house: seen only through the door
  const inside = actors.filter(isIn);
  const rest = actors.filter((a) => !isIn(a));
  return (
    <>
      <defs>
        <clipPath id="tb-door">
          <polygon points={doorClip} />
        </clipPath>
      </defs>
      {inside.length > 0 && (
        <g clipPath="url(#tb-door)">
          <Puppets3D shot={p.shot} actors={inside} heroMinPx={0} filter={() => (fade > 0.5 ? `${tone} blur(2px)` : tone)} />
        </g>
      )}
      <GoldRing f={f} p={p} />
      <Puppets3D shot={p.shot} actors={rest} heroMinPx={0} filter={filter} />
      <GoldWave f={f} p={p} />
      {p.face && fade > 0 && <FaceCU f={f} spec={p.face} talk={talk} tone={tone} fade={fade} />}
      <Blessings f={f} p={p} />
      <Doves f={f} />
      <Petals f={f} />
    </>
  );
};

// ------------------------------------------------------------------ overlay: hook, the blessings tally, end line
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
const TALLY = [
  { at: () => K.HAAN1 + 2, col: "#ff3a4e", ur: "Biwi", en: "Wife" },
  { at: () => K.HAAN2 + 4, col: "#2fe07a", ur: "Ghar", en: "Home" },
  { at: () => K.KHADIM_W + 4, col: "#3a8cff", ur: "Khadim", en: "Servant" },
];
const VERDICT = [
  { at: () => K.AMEERON, until: () => K.KHADIM - 2, ur: "AMEER!", en: "RICH!", col: "#ffd25a" },
  { at: () => K.BADSHAH_W, until: () => END_CARD - 4, ur: "BADSHAH!", en: "A KING!", col: "#ffe27a" },
];

const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const tallyOn = f >= K.HAAN1 && f < END_CARD - 2;
  return (
    <AbsoluteFill>
      {f < 66 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 380, opacity: interpolate(f, [0, 3, 52, 66], [0.9, 1, 1, 0], { extrapolateRight: "clamp" }) }}>
          <div style={{ ...textStyle(110, "#ffe28a"), maxWidth: 1000, lineHeight: 1.04 }}>{tr(lang, { ur: "Gareeb…", en: "Poor…" })}</div>
          <div style={{ ...textStyle(104, "#ffffff"), maxWidth: 1000, lineHeight: 1.04, marginTop: 4 }}>{tr(lang, { ur: "ya badshah?", en: "or a king?" })}</div>
        </AbsoluteFill>
      )}
      {tallyOn && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 210, opacity: 1 - ck(f, END_CARD - 14, END_CARD - 2) }}>
          <div style={{ display: "flex", gap: 22 }}>
            {TALLY.map((t, i) => {
              const on = ik(f, t.at(), t.at() + 10);
              if (on <= 0) return null;
              return (
                <div key={i} style={{ ...textStyle(54, "#fff6e0"), padding: "6px 22px", borderRadius: 24, background: "rgba(20,14,8,0.5)", border: `4px solid ${t.col}`, opacity: on, transform: `scale(${lerp(0.6, 1, on) + 0.08 * Math.sin(Math.PI * ck(f, t.at(), t.at() + 12))})` }}>
                  {"✓ "}
                  {tr(lang, { ur: t.ur, en: t.en })}
                </div>
              );
            })}
          </div>
          {VERDICT.map((v, i) => {
            const on = ik(f, v.at(), v.at() + 8) * (1 - ck(f, v.until(), v.until() + 8));
            if (on <= 0) return null;
            return (
              <div key={i} style={{ ...textStyle(i ? 132 : 112, v.col), marginTop: 10, opacity: on, transform: `scale(${lerp(0.5, 1, on) + 0.1 * Math.sin(Math.PI * ck(f, v.at(), v.at() + 14))})`, position: "absolute", top: 300 }}>
                {tr(lang, { ur: v.ur, en: v.en })}
              </div>
            );
          })}
        </AbsoluteFill>
      )}
      {f >= END_CARD && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 200, opacity: Math.min(1, (f - END_CARD) / 12) }}>
          <div style={{ ...textStyle(96), maxWidth: 960, lineHeight: 1.1 }}>{tr(lang, { ur: "Gin ke dekho… tum badshah ho!", en: "Count them… you are a king!" })}</div>
          <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 34, color: "#fff6e6", marginTop: 18, textShadow: "0 2px 6px #14100a" }}>Sahih Muslim 2979</div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (real CC0 recordings)
const sfx = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const sfxList = (): FilmVisuals["sfx"] => [
  { file: "sfx/village-ambience.mp3", at: 0, volume: 0.12, until: K.END + 70 },
  sfx("breath-sigh.mp3", 2, 0.3),
  sfx("children-play.mp3", 0, 0.07, K.Q1 + 30),
  sfx("birds.mp3", 0, 0.1, K.Q2),
  sfx("latch.mp3", K.BIWI - 4, 0.3),
  sfx("door.mp3", K.BIWI, 0.26),
  sfx("cloth.mp3", K.BIWI + 10, 0.16),
  sfx("fire-crackle.mp3", K.BIWI + 14, 0.1, K.HAAN1 + 30),
  { file: "sfx/shimmer.wav", at: K.HAAN1 + 2, volume: 0.22 },
  sfx("crickets.mp3", K.Q2 + 20, 0.08, K.END + 70),
  { file: "sfx/shimmer.wav", at: K.HAAN2 + 4, volume: 0.22 },
  sfx("magic-shimmer.mp3", K.AMEERON - 4, 0.32),
  sfx("cloth.mp3", K.AMEERON + 4, 0.18),
  sfx("footsteps-stone.mp3", SERVANT_DOOR - 4, 0.2, SERVANT_AT + 4),
  sfx("dishes.mp3", TRAY_DOWN - 2, 0.22),
  { file: "sfx/shimmer.wav", at: K.KHADIM_W + 4, volume: 0.22 },
  sfx("magic-shimmer.mp3", K.BADSHAH_W - 4, 0.36),
  sfx("crown-clink.mp3", K.BADSHAH_W + 6, 0.3),
  sfx("wings.mp3", K.BADSHAH_W, 0.3),
  sfx("pigeon.mp3", K.BADSHAH_W + 10, 0.14, K.END),
  { file: "sfx/chime.wav", at: END_CARD, volume: 0.3 },
];

const scene = (id: SId): SceneVisual => ({
  nominal: [A(id), B(id)],
  world: (f) => <World f={f} />,
  render: (f, ctx) => <Picture f={f} ctx={ctx} />,
});

export const tumToBadshahVisuals: FilmVisuals = {
  scenes: Object.fromEntries(SIDS.map((id) => [id, scene(id)])),
  sfx: sfxList(),
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
  inspect: (f: number) => {
    const p = planAt(f);
    const fade = p.face ? p.fade ?? 0 : 0;
    return {
      closeUp: fade > 0.5,
      shot: p.shot,
      actors: p.actors.map((x) => ({ key: x.key, at: x.at, h: x.pose.kneel ? x.h * (1 - (1 - KNEEL_TOP) * (x.pose.kneel ?? 0)) : x.h, face: x.face })),
      solids: [
        [-40, 40, 0, 8, GALI.SZ, GALI.SZ + 8], // the south row of houses
        [-40, 40, 0, 8, GALI.NZ - 8, GALI.NZ], // the north row (his house)
      ],
    };
  },
};
