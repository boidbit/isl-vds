// darwaze-par-kaun (Sunan Abi Dawud 5095, Sahih (Al-Albani) + Jami` at-Tirmidhi 3426). Every morning a young labourer
// stops on his dehleez before he rides to work and says "Bismillahi, tawakkaltu 'alallah, la hawla wa la quwwata illa
// billah". At night his mother looks from the window for his bike; she never sees what sits by the door: a SHADOW on the
// wall (no face, no eyes, no horns, nobody casting it). The Prophet ﷺ (only named by the narrator) said: whoever says it
// on leaving his house is told "you are guided, sufficed and protected", and the devils turn away from him. Mystery and
// replay: frame 0 is the watcher's view from the gate corner; at the promise the same shot plays again in the sun and the
// shadow shrinks into the wall. Style #3 Asli Duniya 3D: RealDarwaza (one place: house, door, yard, gate, lane; Poly
// Haven photo textures) + look-pool cut-outs + front close-ups + a gold card for the dua (spoken in Arabic, then its
// tarjuma by the narrator). The son, his mother and the milkman are ordinary unnamed people (tasawwur).
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx, type SceneVisual } from "../film/types";
import { blink, VH, VW } from "../kit";
import { CameraRig, moveShot, PostFX, Blob, shotCamera, project, type Shot, type V3 } from "../../three-d/library/World3D";
import { skyAt } from "../../three-d/library/Orchard3D";
import { GardenSky } from "../../three-d/library/Baagh3D";
import { RealSebLights } from "../../three-d/library/RealOrchard";
import { Dust3D } from "../../three-d/library/Feel3D";
import { DZ, DarwazaSet } from "../../three-d/library/RealDarwaza";
import { Puppets3D, type Puppet3DActor } from "../library/Puppet3D";
import type { Look, MusafirPose } from "../Musafir";
import { MusafirFront, type FrontPose } from "../FrontFace";
import { makeFace } from "../faces";
import { poolLook, poolScale } from "../library/LookPool";
import { TilawatCard, useAmiriQuran } from "../film/Tilawat";
import { L, R } from "./DarwazeParKaunClock";

type SId = keyof typeof R;
const SIDS = Object.keys(R) as SId[];
const A = (id: SId) => R[id][0];
const B = (id: SId) => R[id][1];
const cl = (v: number) => Math.max(0, Math.min(1, v));
const ck = (f: number, a: number, b: number) => cl((f - a) / Math.max(1, b - a));
const io = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const ik = (f: number, a: number, b: number) => io(ck(f, a, b));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lv = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const sn = (f: number, p: number, ph = 0) => Math.sin(f / p + ph);
const sh = (pos: V3, at: V3, fov = 40): Shot => ({ pos, at, fov });
const drift = (f: number, s: Shot, a = 0.03): Shot => ({ ...s, pos: [s.pos[0] + sn(f, 37) * a, s.pos[1] + sn(f, 29) * a * 0.7, s.pos[2] + sn(f, 43) * a * 0.5] });

// ------------------------------------------------------------------ key frames (Urdu voice clock + words in timing.json)
const at = (line: string, df = 0) => L[line] + df;
const K = {
  PATA: at("s1-ghaat#0", 94), // "aur use pata hi nahi tha"
  S2: A("s2-khidki"),
  KHIDKI: at("s2-khidki#0", 73), // "raat bhar khidki se"
  BIKE: at("s2-khidki#0", 92), // "uski bike dhoondhti"
  PAR: at("s2-khidki#1"), // "Par darwaze par bhi koi baitha tha"
  DIKHA: at("s2-khidki#1", 57), // "jo maa ko kabhi nahi dikha"
  S3: A("s3-dehleez"),
  KHULA: at("s3-dehleez#0", 47), // "Darwaza khula"
  PAIR: at("s3-dehleez#0", 78), // "pair dehleez par…"
  RUK: at("s3-dehleez#1", 12), // "ruk gaya"
  ROZ: at("s3-dehleez#1", 38), // "jaise roz rukta tha"
  DUA: at("s3-dehleez#2"), // the Arabic
  TARJ: at("s3-dehleez#3"), // the tarjuma
  S4: A("s4-wada"),
  NIKALTE: at("s4-wada#0", 74), // "ghar se nikalte waqt jo ye kahe"
  RAAH: at("s4-wada#0", 196), // "tujhe raah mili"
  KIFAYAT: at("s4-wada#0", 243), // "kifayat hui"
  BACHA: at("s4-wada#0", 269), // "aur tu bacha liya gaya"
  SHAITAN: at("s4-wada#1"), // "Darwaze par baithe shaitan…"
  HAT: at("s4-wada#1", 43), // "peeche hat gaye"
  DOOSRE: at("s4-wada#1", 65), // "aur ek doosre se bola"
  BIGAAD: at("s4-wada#1", 110), // "aise aadmi ka tu kya bigaadega?"
  S5: A("s5-sawaal"),
  KAL: at("s5-sawaal#0", 22), // "kal subah darwaze par kya kahenge?"
  END: B("s5-sawaal"),
};
const DUA_F = 150; // the Arabic line (4.99 s)
const TARJ_F = 184; // the tarjuma line (6.14 s)
const TAIL = K.END + 110; // the silent share ending keeps the last shot
const CU = 9; // close-up dissolve (frames)
const CU_SON0 = 108; // frame 0's son: unaware
const CU_MAA_IN = 246; // the mother at the window
const CU_MAA_OUT = 300;
const CU_DUA_IN = 641; // the son on the dehleez, eyes closed, the dua on his lips
const CU_DUA_OUT = 852;
const CU_MAA2_IN = 1546; // the mother at the door, smiling (dua hands)
const CARD_A = 641;
const CARD_FRAMES = K.TARJ + TARJ_F - CARD_A - 6; // the card rolls up before the dip into s4
const END_CARD = K.END - 7;
const REPLAY = 1326; // the dip into the replay of frame 0

// soft dips: a new time or the replay (one world; everything else is a continuous camera)
const DIPS: { a: number; m: number; b: number; col: string; peak: number }[] = [
  { a: 156, m: 171, b: 186, col: "#060a16", peak: 1 }, // dawn → every night
  { a: 426, m: 441, b: 456, col: "#05060c", peak: 1 }, // the night → that morning, inside
  { a: 519, m: 528, b: 537, col: "#0a0e18", peak: 0.72 }, // inside → the dehleez (macro)
  { a: CU_DUA_OUT - 6, m: CU_DUA_OUT, b: CU_DUA_OUT + 10, col: "#fff2d8", peak: 0.45 }, // the first sun breaks through: his face → him in the doorway
  { a: 988, m: K.S4, b: 1012, col: "#fff2d8", peak: 0.5 }, // the sun climbs: s3 → s4
  { a: K.RAAH - 10, m: K.RAAH - 2, b: K.RAAH + 6, col: "#1a120a", peak: 0.55 }, // in front of him → behind him at the gate
  { a: 1314, m: REPLAY, b: 1338, col: "#fff4dc", peak: 0.8 }, // the replay of frame 0, in the sun
];
const dipAt = (f: number) => {
  for (const d of DIPS) {
    if (f < d.a || f > d.b) continue;
    const k = f < d.m ? io(ck(f, d.a, d.m)) : 1 - io(ck(f, d.m, d.b));
    return { o: k * d.peak, col: d.col };
  }
  return { o: 0, col: "#000" };
};
type Time = "dawn" | "night" | "morning";
const timeAt = (f: number): Time => (f < 171 ? "dawn" : f < 441 ? "night" : "morning");
const sunAt = (f: number) => (f < 441 ? 0 : ik(f, 852, 996)); // the first sun through the fog (line 7)
const replay = (f: number) => f >= REPLAY && f < K.S5;

// ------------------------------------------------------------------ people (look pool, logged in films/look-pool-log.json)
const SON: Partial<Look> = poolLook("mazdoor", 9701, 2);
const MAA_POOL = poolLook("maa", 9702, 0);
/** the look pool's "maa" is ~32; his mother is ~55: the same seed's face at an older age (fields the pool fixed stay) */
const MAA: Partial<Look> = (() => {
  const young = makeFace(9702, { age: 0.35, beard: false, woman: true }) as Record<string, unknown>;
  const old = makeFace(9702, { age: 0.62, beard: false, woman: true }) as Record<string, unknown>;
  const out: Record<string, unknown> = { ...MAA_POOL };
  for (const k of Object.keys(old)) if ((MAA_POOL as Record<string, unknown>)[k] === young[k]) out[k] = old[k];
  out.skin = MAA_POOL.skin;
  out.skinShade = MAA_POOL.skinShade;
  return out as Partial<Look>;
})();
const MILK: Partial<Look> = poolLook("kisan", 9703, 1);
/** this film's people for the turnaround sheet (docs/turnarounds/darwaze-par-kaun-*.jpg) */
export const DARWAZA_LOOKS = { SON, MAA, MILK };
const H_SON = 1.76 * poolScale("mazdoor");
const H_MAA = 1.66 * poolScale("maa");
const H_MILK = 1.74 * poolScale("kisan");
const KNEEL_TOP = 0.866;
const base = (f: number, seed: number): Partial<MusafirPose> => ({ time: f / 30, step: 0, walk: 0, eyeOpen: blink(f, seed) });
const P = (key: string, look: Partial<Look>, h: number, pos: V3, face: V3, pose: Partial<MusafirPose>, extra: Partial<Puppet3DActor> = {}): Puppet3DActor => ({ key, at: pos, face, h, look, pose, light: "r", ...extra });

// ------------------------------------------------------------------ things in the fist (drawn at the fist; down = screen down)
/** his helmet, hanging from the fist by its strap */
const helmetHeld = (f: number): React.ReactNode => {
  const sw = Math.sin(f / 13) * 4;
  return (
    <g transform={`rotate(${sw})`}>
      <path d="M -4 -2 Q -9 10 -6 20 M 4 -2 Q 9 10 6 20" fill="none" stroke="#1a1a1a" strokeWidth={3} strokeLinecap="round" />
      <path d="M -30 46 Q -32 14 0 12 Q 32 14 30 46 L 30 54 Q 0 62 -30 54 Z" fill="#203c86" stroke="#0c1530" strokeWidth={2.6} />
      <path d="M -22 24 Q 0 16 22 24" fill="none" stroke="#5a7ad0" strokeWidth={3} strokeLinecap="round" opacity={0.8} />
      <path d="M -28 40 Q 0 32 28 40 L 27 47 Q 0 41 -27 47 Z" fill="#141a22" stroke="#0a0c10" strokeWidth={1.6} />
      <path d="M -24 41 Q -6 37 6 38" fill="none" stroke="#8aa4c8" strokeWidth={1.6} opacity={0.6} />
    </g>
  );
};
/** the milkman's steel can, its handle in his fist */
const canHeld = (f: number): React.ReactNode => {
  const sw = Math.sin(f / 9) * 3;
  return (
    <g transform={`rotate(${sw})`}>
      <path d="M -12 -2 Q 0 -12 12 -2" fill="none" stroke="#6a6e74" strokeWidth={3.2} />
      <path d="M -13 4 L -16 16 L -26 26 L -26 78 Q 0 86 26 78 L 26 26 L 16 16 L 13 4 Z" fill="#c4c8cc" stroke="#4a4e54" strokeWidth={2.4} />
      <path d="M -26 34 L 26 34 M -26 66 L 26 66" stroke="#8a8e94" strokeWidth={2} />
      <path d="M -18 30 L -18 74" stroke="#f4f6f8" strokeWidth={4} opacity={0.6} strokeLinecap="round" />
      <ellipse cx={0} cy={5} rx={13} ry={3.4} fill="#9a9ea4" stroke="#4a4e54" strokeWidth={1.6} />
    </g>
  );
};

// ------------------------------------------------------------------ the bike's path (parked → wheeled toward the gate)
type BikeAt = { at: V3; yaw: number; stand: number };
const PARKED: BikeAt = { at: DZ.BIKE, yaw: -Math.PI / 2 - 0.08, stand: 1 };
const bikeAt = (f: number): BikeAt | undefined => {
  if (f >= K.S5) return undefined; // he has gone
  if (replay(f) || f < 1150) return PARKED;
  const k = ik(f, 1162, 1204);
  return { at: [lerp(DZ.BIKE[0], -1.22, k), 0, lerp(DZ.BIKE[2], 4.55, k)], yaw: lerp(PARKED.yaw, -Math.PI / 2 + 0.22, k), stand: 1 - ck(f, 1150, 1158) };
};

// ------------------------------------------------------------------ actors
/** frame 0: just inside the open door, crouched over his shoe, the helmet in the other hand; then he straightens and
 * looks out at the lane, past the watcher he cannot see */
const sonDawn = (f: number): Puppet3DActor => {
  const up = ik(f, K.PATA - 8, K.PATA + 22);
  const look = ik(f, K.PATA + 14, K.PATA + 40);
  const tug = Math.max(0, Math.sin(f / 4.2)) * (1 - up);
  return P(
    "son",
    SON,
    H_SON,
    [0.08, 0, -0.66],
    [lerp(-1, -0.2, look), 0, lerp(0.22, 1, look)],
    { ...base(f, 7), kneel: 0.55 * (1 - up), lean: lerp(38, 3, up), headTilt: lerp(30, 0, up), armF: [lerp(36, 10, up), lerp(16 + 18 * tug, 14, up)], armB: [lerp(6, 14, up), lerp(26, 34, up)], brow: lerp(-0.1, -0.3, look), mouth: "neutral", look: 0, grip: true },
    { hero: true, holdB: helmetHeld(f) },
  );
};
/** that morning, inside: crouched at the closed door over his shoe (late), up, the chain latch, the door swings in, a step */
const sonHall = (f: number): Puppet3DActor => {
  const up = ik(f, 478, 494);
  const latch = ik(f, 488, 498) * (1 - ik(f, 506, 516));
  const back = ik(f, 498, 512);
  const fwd = ik(f, 514, 528);
  const tug = Math.max(0, Math.sin(f / 3.6)) * (1 - up);
  const z = lerp(lerp(-0.86, -1.0, back), -0.6, fwd);
  return P(
    "son",
    SON,
    H_SON,
    [0.1, 0, z],
    [0.02, 0, 1],
    { ...base(f, 7), walk: fwd > 0.02 && fwd < 0.98 ? 1 : 0, step: f / 5, kneel: 0.5 * (1 - up), lean: lerp(36, 4, up), headTilt: lerp(26, -4 * latch, up), armF: [lerp(lerp(34, 12, up), 128, latch), lerp(lerp(18 + 16 * tug, 14, up), 20, latch)], armB: [lerp(6, 14, up), lerp(26, 34, up)], brow: -0.3, mouth: "neutral", look: 0, grip: true },
    { hero: true, holdB: helmetHeld(f) },
  );
};
/** "pair dehleez par…": slow steps to the dehleez, one foot up onto the stone, the other after it; "ruk gaya": he stops */
const sonStep = (f: number): Puppet3DActor => {
  const k = ik(f, K.PAIR - 4, K.RUK - 2);
  const up = ck(f, K.RUK - 22, K.RUK - 4);
  const z = lerp(-0.62, DZ.SON_DOOR[2], k);
  return P(
    "son",
    SON,
    H_SON,
    [DZ.SON_DOOR[0], DZ.SILL * up, z],
    [0.02, 0, 1],
    { ...base(f, 7), walk: f < K.RUK - 2 ? 1 : 0, step: f / 8.5, lean: 3, headTilt: 6, armF: [12, 18], armB: [14, 34], brow: -0.2, mouth: "neutral", look: 0, grip: true },
    { hero: true, holdB: helmetHeld(f) },
  );
};
/** on the dehleez (both feet), facing the yard: eyes close for the dua; after it, calm, he looks up into the first sun */
const sonSill = (f: number, eyesFrom = K.ROZ, upFrom = 900): Puppet3DActor => {
  const shut = ik(f, eyesFrom, eyesFrom + 16) * (1 - ik(f, CU_DUA_OUT - 8, CU_DUA_OUT + 6));
  const lift = ik(f, upFrom, upFrom + 30);
  return P(
    "son",
    SON,
    H_SON,
    [DZ.SON_DOOR[0], DZ.SON_DOOR[1], DZ.SON_DOOR[2]],
    [0.04, 0, 1],
    { ...base(f, 7), eyeOpen: lerp(blink(f, 7), 0.05, shut), lean: 2, headTilt: lerp(lerp(4, 10, shut), -8, lift), armF: [12, 18], armB: [14, 34], brow: lerp(-0.2, 0.25, lift), mouth: lift > 0.5 ? "smile" : "neutral", look: 0, grip: true },
    { hero: true, holdB: helmetHeld(f) },
  );
};
/** steps down into the sun, walks to the bike, a hand on it, kicks the stand, wheels it toward the gate, waits; raises a
 * hand to the milkman */
const sonOut = (f: number): Puppet3DActor => {
  const down = ck(f, 1004, 1034);
  const walk = ik(f, 1032, 1094);
  const bk = bikeAt(f) ?? PARKED;
  const P0: V3 = [DZ.SON_DOOR[0], DZ.SON_DOOR[1] * (1 - down), lerp(DZ.SON_DOOR[2], 0.55, down)];
  const P1: V3 = [-0.9, 0, 3.55];
  // beside the bike (on its right, a little behind the handlebar), moving with it
  const side: V3 = [bk.at[0] + 0.5, 0, bk.at[2] + 0.12];
  const atNow = f < 1034 ? P0 : f < 1100 ? lv(P0, P1, walk) : lv(P1, side, ik(f, 1100, 1120));
  const moving = (f > 1004 && f < 1094) || (f > 1162 && f < 1204);
  const wave = ik(f, K.KIFAYAT + 6, K.KIFAYAT + 16) * (1 - ik(f, K.BACHA + 4, K.BACHA + 18));
  const hold = ik(f, 1100, 1116);
  const dir: V3 = f < 1094 ? [P1[0] - P0[0], 0, P1[2] - P0[2]] : [0.05, 0, 1];
  return P(
    "son",
    SON,
    H_SON,
    atNow,
    dir,
    { ...base(f, 7), walk: moving ? 1 : 0, step: f / 4.6, lean: 3, headTilt: lerp(2, -6, ik(f, K.RAAH, K.RAAH + 20)), armF: [lerp(10, 52, hold), lerp(16, 24, hold)], armB: [lerp(14, 104, wave), lerp(34, 52, wave)], brow: lerp(0.1, 0.35, ik(f, K.RAAH, K.RAAH + 20)), mouth: f > K.RAAH ? "smile" : "neutral", look: 0, grip: wave < 0.1 },
    { hero: true, holdB: wave > 0.1 ? undefined : helmetHeld(f) },
  );
};
/** the replay: the same moment on the dehleez, now in the sun: eyes closed (the dua); then he opens them and steps out */
const sonReplay = (f: number): Puppet3DActor | null => {
  const open = ik(f, K.BIGAAD, K.BIGAAD + 12);
  const go = ck(f, K.BIGAAD + 14, K.S5 - 4);
  if (go >= 1) return null;
  const p0: V3 = [DZ.SON_DOOR[0], DZ.SON_DOOR[1], DZ.SON_DOOR[2]];
  const p1: V3 = [-1.25, 0, 2.6];
  const pos: V3 = go <= 0 ? p0 : lv([p0[0], 0, 0.5], p1, go);
  return P(
    "son",
    SON,
    H_SON,
    go <= 0 ? p0 : [pos[0], go < 0.12 ? DZ.SILL * (1 - go / 0.12) : 0, pos[2]],
    go <= 0 ? [0.04, 0, 1] : [p1[0] - p0[0], 0, p1[2] - 0.5],
    { ...base(f, 7), eyeOpen: lerp(0.05, blink(f, 7), open), walk: go > 0 ? 1 : 0, step: f / 4.6, lean: 2, headTilt: lerp(9, 0, open), armF: [12, 18], armB: [14, 34], brow: lerp(0.15, 0.3, open), mouth: open > 0.5 ? "smile" : "neutral", talk: open < 0.5 ? 0.08 + 0.1 * Math.abs(Math.sin(f * 0.7)) : 0, look: 0, grip: true },
    { hero: true, holdB: helmetHeld(f) },
  );
};
/** the mother at her window at night: hands near the grill, looking down the lane, searching; a bike light passes */
const maaWin = (f: number): Puppet3DActor => {
  const hope = ik(f, K.BIKE - 4, K.BIKE + 8) * (1 - ik(f, K.BIKE + 26, K.BIKE + 40));
  return P(
    "maa",
    MAA,
    H_MAA,
    DZ.MAA_WIN,
    [0.06, 0, 1],
    { ...base(f, 13), lean: 6 + 4 * hope, headTilt: lerp(16, 8, hope), armF: [64, 76], armB: [60, 78], brow: lerp(-0.75, -0.2, hope), mouth: "sad", look: Math.sin(f / 22) * 0.6, grip: false },
  );
};
/** behind him in the passage (hands together, her lips moving with his words); in s4 she comes to the dehleez */
const maaHall = (f: number): Puppet3DActor => {
  const toDoor = f >= K.S4 && !replay(f) ? ik(f, 1040, 1080) : 0;
  const pos = lv(DZ.MAA_HALL, [DZ.SON_DOOR[0] - 0.02, DZ.SILL, DZ.SON_DOOR[2] - 0.02], toDoor);
  const whisper = f > K.DUA && f < K.TARJ + 60 ? 0.06 + 0.08 * Math.abs(Math.sin(f * 0.6)) : 0;
  return P(
    "maa",
    MAA,
    H_MAA,
    pos,
    [lerp(0.02, -0.35, toDoor), 0, 1],
    { ...base(f, 13), walk: toDoor > 0.02 && toDoor < 0.98 ? 1 : 0, step: f / 5, lean: 3, headTilt: 6, armF: [36, 74], armB: [32, 76], brow: f > 900 ? 0.15 : -0.3, mouth: f > 900 ? "smile" : "neutral", talk: whisper, look: 0, grip: true },
  );
};
/** after he has gone: she stands on the dehleez in the sun, smiling toward the gate */
const maaSill = (f: number): Puppet3DActor => {
  // she comes up the passage as he leaves and stands where he stood
  const k = ik(f, K.S5 - 34, K.S5 + 10);
  const sill: V3 = [DZ.SON_DOOR[0] - 0.02, DZ.SILL, DZ.SON_DOOR[2] - 0.02];
  const pos: V3 = k >= 1 ? sill : [lerp(DZ.MAA_HALL[0], sill[0], k), k > 0.85 ? DZ.SILL * ck(k, 0.85, 1) : 0, lerp(DZ.MAA_HALL[2], sill[2], k)];
  return P("maa", MAA, H_MAA, pos, [-0.12, 0, 1], { ...base(f, 13), walk: k > 0.02 && k < 0.98 ? 1 : 0, step: f / 5, lean: 2, headTilt: 2, armF: [36, 74], armB: [32, 76], brow: 0.35, mouth: "smile", look: 0, grip: k < 1 });
};
/** the milkman walks along the lane with his can, stops at the open gate, raises a hand ("salaam"), walks on */
const milkman = (f: number): Puppet3DActor | null => {
  if (f < 1170 || f > 1330 || replay(f)) return null;
  const stop0 = K.KIFAYAT - 2;
  const stop1 = K.BACHA + 6;
  const fw = f < stop0 ? f : f < stop1 ? stop0 : f - (stop1 - stop0);
  const x = 0.35 - (fw - stop0) * 0.05;
  const still = f >= stop0 && f < stop1;
  const turn = ik(f, stop0, stop0 + 8) * (1 - ik(f, stop1 - 8, stop1));
  const hand = ik(f, stop0 + 4, stop0 + 12) * (1 - ik(f, stop1 - 10, stop1 - 2));
  return P(
    "milk",
    MILK,
    H_MILK,
    [x, 0, 8.35],
    [lerp(-1, -0.15, turn), 0, lerp(0, -1, turn)],
    { ...base(f, 17), walk: still ? 0 : 1, step: fw / 4.8, lean: 4, headTilt: 4, armF: [8, 12], armB: [lerp(-4, 102, hand), lerp(10, 56, hand)], brow: 0.3, mouth: "smile", look: 0, grip: false },
    { holdF: canHeld(f) },
  );
};

// ------------------------------------------------------------------ cameras
const S = {
  // frame 0 (and its replay): the watcher's view from behind the gate's left pillar, across the yard to the open door
  P0: sh([-0.9, 1.05, 8.6], [-0.35, 0.95, -0.4], 32),
  P1: sh([-0.84, 1.08, 8.0], [-0.33, 0.97, -0.4], 31),
  // the night: low in the yard → up the wet facade to her window → down to the door → back over the wall to the lane
  NA: sh([1.25, 0.8, 4.6], [1.6, 3.0, 0], 46),
  NB: sh([1.95, 4.45, 2.4], [1.85, 4.5, -0.6], 40),
  NB2: sh([1.92, 4.5, 2.15], [1.85, 4.55, -0.6], 38),
  ND: sh([0.35, 1.45, 4.3], [-0.85, 0.88, 0], 44),
  ND2: sh([-0.05, 1.25, 3.55], [-0.98, 0.8, 0], 40),
  NE: sh([-0.7, 2.9, 10.0], [0.4, 2.5, 0], 48),
  // that morning, inside: the wall clock → over his shoulder to the door
  I0: sh([-0.42, 1.95, -2.3], [-1.27, 2.06, -1.6], 34),
  I1: sh([0.62, 1.6, -2.75], [-0.1, 1.1, -0.2], 42),
  I1b: sh([0.55, 1.55, -2.5], [-0.1, 1.05, -0.1], 41),
  // low in the yard at the dehleez's height: he comes to it (slow), one foot up onto the stone, stops; then back + up
  L0: sh([0.3, 0.3, 1.9], [0.05, 0.4, -0.3], 40),
  L1: sh([0.27, 0.32, 1.62], [0.05, 0.44, -0.2], 39),
  F0: sh([0.35, 0.7, 3.6], [0.02, 1.35, 0], 40),
  F1: sh([0.3, 0.75, 3.3], [0.02, 1.4, 0], 39),
  // after the dua the card is still up: his head stays just under it (looking up at the doorway)
  F2: sh([0.3, 1.55, 3.9], [0.02, 2.05, 0], 44),
  I4: sh([0.95, 1.7, 5.0], [0.0, 2.0, 0.0], 44),
  // he goes out: the camera follows him to the bike, swings round behind him to the gate, rises high over the yard
  T1: sh([2.0, 1.55, 4.9], [-0.9, 0.95, 3.3], 48),
  T1b: sh([2.0, 1.55, 4.95], [-1.0, 0.9, 4.4], 46),
  // behind him at the open gate: the sunny lane ahead ("raah"), the milkman stops in the gateway and greets
  OTS: sh([0.4, 1.75, 1.2], [-0.6, 0.95, 8.4], 46),
  OTS2: sh([0.32, 1.7, 1.7], [-0.55, 0.98, 8.6], 44),
  HIGH: sh([0.4, 4.7, 0.9], [-0.6, 0.5, 6.2], 50),
  // the replay, then the watcher backs away across the lane; then the push to the doorstep
  BACK: sh([-0.2, 1.4, 9.6], [-0.3, 1.0, 1.5], 40),
  DOOR: sh([-0.15, 1.3, 3.2], [0.0, 1.2, -0.3], 40),
  DOOR2: sh([-0.1, 1.32, 2.9], [0.0, 1.22, -0.3], 39),
};

// ------------------------------------------------------------------ the plan of every frame
type Who = "son" | "maa";
type FaceSpec = { who: Who; pose: Partial<FrontPose>; s?: number; x?: number; y?: number; light?: "l" | "r"; talk?: "dua" | "none"; bars?: boolean };
type Plan = { shot: Shot; focus: V3; range: number; actors: Puppet3DActor[]; face?: FaceSpec; fade?: number; win?: boolean; watcher?: number };
const FACE_Y = 2030;
const FACE_S = 1.45;
const DOORF: V3 = [0.05, 1.0, -0.5];

const planAt = (f: number): Plan => {
  // 1. frame 0: the watcher's view from the gate corner: the open lit door, the son crouched over his shoe, the shadow on
  // the wall beside the door ("ghaat lagaye baitha"); "aur use pata hi nahi tha": his calm, unaware face
  if (f < 171) {
    return {
      shot: drift(f, moveShot(f, 0, 171, S.P0, S.P1), 0.006),
      focus: DOORF,
      range: 3.2,
      actors: [sonDawn(f)],
      face: { who: "son", s: 1.38, x: VW * 0.55, y: FACE_Y, light: "r", pose: { brow: -0.1, lookY: 0.2, lookX: -0.2, mouth: "neutral", tilt: 4, turn: -0.08, eyeOpen: blink(f, 7) } },
      fade: ck(f, CU_SON0, CU_SON0 + CU),
      watcher: 1,
    };
  }
  // 2-3. every night, rain: up the wet facade to her window; her face behind the grill, a bike light passes, not his;
  // down to the door where the shadow sits; back over the wall: she at the window above, it at the door below
  if (f < 441) {
    const shot = f < CU_MAA_IN ? moveShot(f, 171, CU_MAA_IN, S.NA, S.NB) : f < 305 ? moveShot(f, CU_MAA_IN, 305, S.NB, S.NB2) : f < 340 ? moveShot(f, 305, 340, S.NB2, S.ND) : f < K.DIKHA ? moveShot(f, 340, K.DIKHA, S.ND, S.ND2) : moveShot(f, K.DIKHA, 448, S.ND2, S.NE);
    const hope = ik(f, K.BIKE - 4, K.BIKE + 8) * (1 - ik(f, K.BIKE + 26, K.BIKE + 40));
    return {
      shot: drift(f, shot, 0.008),
      focus: f < 330 ? DZ.MAA_WIN : f < 380 ? [-1.1, 0.8, 0.1] : [0.6, 2.4, 0],
      range: f < 380 ? 2.5 : 7,
      actors: [maaWin(f)],
      win: true,
      face: { who: "maa", s: 1.4, x: VW * 0.5, y: FACE_Y, light: "l", bars: true, pose: { brow: lerp(-0.8, -0.25, hope), wide: 0.3 * hope, lookY: 0.42, lookX: lerp(Math.sin(f / 26) * 0.45, 0.5, hope), mouth: "sad", tilt: -3 + sn(f, 30) * 1.5, turn: 0.06, eyeOpen: blink(f, 13) * 0.9 } },
      fade: ck(f, CU_MAA_IN, CU_MAA_IN + CU) * (1 - ck(f, CU_MAA_OUT, CU_MAA_OUT + CU)),
    };
  }
  // 4. that morning, late: the wall clock, then over his shoulder: the shoe, up, the chain latch, the door swings open
  if (f < 528) {
    return {
      shot: drift(f, f < 492 ? moveShot(f, 441, 492, S.I0, S.I1) : moveShot(f, 492, 530, S.I1, S.I1b), 0.006),
      focus: f < 470 ? DZ.CLOCK : [0.1, 1.0, -0.9],
      range: 2.4,
      actors: [sonHall(f)],
    };
  }
  // 4-5. low in the yard at the dehleez's height: he comes to it in slow steps, one foot up onto the stone ("pair dehleez
  // par…"), and stops ("ruk gaya"); the camera rises and backs off: both feet on the dehleez, eyes closing
  if (f < 640) {
    const back = f >= 604;
    return {
      shot: drift(f, back ? moveShot(f, 604, 640, S.L1, S.F0) : moveShot(f, 528, 604, S.L0, S.L1), 0.004),
      focus: [0.06, 0.8, -0.3],
      range: 2,
      actors: back ? [sonSill(f), maaHall(f)] : [sonStep(f), maaHall(f)],
    };
  }
  // 6-7. the dua: his face, eyes closed, the words on his lips under the gold card; the tarjuma; the camera pulls back:
  // the first sun cuts through the fog onto the dehleez, he looks up into it
  if (f < K.S4) {
    return {
      shot: drift(f, f < CU_DUA_OUT ? moveShot(f, 640, CU_DUA_OUT, S.F0, S.F1) : moveShot(f, CU_DUA_OUT, K.S4, S.F2, S.I4), 0.006),
      focus: [0.06, 1.3, -0.1],
      range: 2.4,
      actors: [sonSill(f), maaHall(f)],
      face: { who: "son", s: FACE_S, x: VW * 0.5, y: FACE_Y, light: "l", talk: "dua", pose: { eyeOpen: 0.04, brow: 0.15, lookY: 0.1, mouth: "neutral", tilt: 2 + sn(f, 34) * 1.4, turn: 0.04 } },
      fade: ck(f, CU_DUA_IN, CU_DUA_IN + CU) * (1 - ck(f, CU_DUA_OUT, CU_DUA_OUT + CU)),
    };
  }
  // 8. "Rasoolullah ﷺ ne farmaya…": he steps down into the sun and walks to his bike; the camera swings round behind him
  // to the open gate ("tujhe raah mili": the lane floods with light; "kifayat hui": the milkman's salaam); "aur tu bacha
  // liya gaya": high over the yard
  if (f < REPLAY) {
    // hold on the doorway while he steps down, then turn with him to the bike (the camera never leads his walk)
    const shot = f < 1030 ? S.I4 : f < 1100 ? moveShot(f, 1030, 1100, S.I4, S.T1) : f < K.RAAH - 2 ? moveShot(f, 1100, K.RAAH - 2, S.T1, S.T1b) : f < K.BACHA ? moveShot(f, K.RAAH - 2, K.BACHA, S.OTS, S.OTS2) : moveShot(f, K.BACHA, REPLAY + 4, S.OTS2, S.HIGH);
    const milk = milkman(f);
    return {
      shot: drift(f, shot, 0.008),
      focus: f < K.RAAH ? [-0.9, 1.0, 3.2] : f < K.BACHA ? [-0.3, 1.0, 7.0] : [-0.8, 0.8, 4.4],
      range: f < K.BACHA ? 3 : 8,
      actors: [sonOut(f), maaHall(f), ...(milk ? [milk] : [])],
    };
  }
  // 9. the replay of frame 0, in the sun: on the dehleez he says it; the shadow shrinks into the wall ("peeche hat
  // gaye"); the watcher turns away and backs off across the lane ("ek doosre se bola…"); he opens his eyes, steps out
  if (f < K.S5) {
    const son = sonReplay(f);
    return {
      shot: drift(f, f < K.DOOSRE ? moveShot(f, REPLAY, K.DOOSRE, S.P0, S.P1) : moveShot(f, K.DOOSRE, K.S5 + 6, S.P1, S.BACK), 0.006),
      focus: DOORF,
      range: 3.4,
      actors: [...(son ? [son] : []), ...(f >= K.S5 - 34 ? [maaSill(f)] : [])],
      watcher: 1 - ik(f, K.DOOSRE, K.DOOSRE + 36),
    };
  }
  // 10. "Aur aap… kal subah darwaze par kya kahenge?": through the open gate to the doorstep in the sun; she stands where
  // he stood, smiling; her face (open palms, a dua for him); the share line holds the doorstep; the loop to frame 0
  return {
    shot: drift(f, f < K.END ? moveShot(f, K.S5, K.END, S.BACK, S.DOOR) : moveShot(f, K.END, TAIL, S.DOOR, S.DOOR2), 0.006),
    focus: [0.04, 1.2, -0.1],
    range: 3,
    actors: [maaSill(f)],
    face: { who: "maa", s: 1.4, x: VW * 0.5, y: FACE_Y, light: "l", pose: { brow: 0.4, lookY: -0.05, lookX: -0.25, mouth: "smile", tilt: 3 + sn(f, 30), turn: -0.05, eyeOpen: blink(f, 13) * 0.85, hands: "dua", handsUp: ik(f, CU_MAA2_IN + 8, CU_MAA2_IN + 24) } },
    fade: ck(f, CU_MAA2_IN, CU_MAA2_IN + CU) * (1 - ck(f, K.END - 10, K.END)),
  };
};

// ------------------------------------------------------------------ light, time of day, the shadow
const uAt = (f: number) => {
  const t = timeAt(f);
  if (t === "dawn") return 0.585;
  if (t === "night") return 0.42;
  // the first sun on the dehleez is low (a strip through the gate); after the soft dip into s4 the sun is up and the
  // yard is bright (a low sun would leave the whole yard in the gate wall's shadow)
  return f < K.S4 ? lerp(0.59, 0.684, sunAt(f)) : lerp(0.79, 0.81, ck(f, K.S4, TAIL));
};
const fogAt = (f: number): [string, number, number] => {
  const t = timeAt(f);
  if (t === "night") return ["#0e1420", 5, 40];
  const s = f >= K.S4 ? 1 : sunAt(f);
  const col = new THREE.Color("#6e7c92").lerp(new THREE.Color("#f0d6b2"), s);
  return [`#${col.getHexString()}`, lerp(5, 18, s), lerp(34, 120, s)];
};
const lampAt = (f: number) => (timeAt(f) === "night" ? 0.85 : timeAt(f) === "dawn" ? 0.25 : 0.25 * (1 - ik(f, 880, 950)));
/** the bulb over the door: she leaves it on for him at night; off once the sun is up */
const porchAt = (f: number) => (timeAt(f) === "night" ? 0.8 : f >= K.S4 && !replay(f) ? 0 : replay(f) ? 1 : 1 - ik(f, 880, 950));
const winAt = (f: number) => (timeAt(f) === "night" ? 1 : timeAt(f) === "dawn" ? 0.35 : 0.35 * (1 - ik(f, 880, 950)));
const hallAt = (f: number) => (timeAt(f) === "night" ? 0 : f >= K.S4 && !replay(f) ? 0.4 : 1 - 0.5 * sunAt(f));
const shadeAt = (f: number) => {
  const t = timeAt(f);
  if (t === "dawn") return { o: 0.95, lean: 0.15 + 0.05 * sn(f, 20), shrink: 0 };
  if (t === "night") return { o: 1, lean: 0.1 + 0.04 * sn(f, 24), shrink: 0 };
  if (replay(f)) return { o: 1, lean: 0.6, shrink: ik(f, K.HAT - 2, K.HAT + 30) };
  if (f >= K.S5) return { o: 0, lean: 0, shrink: 1 };
  // that morning: it leans toward the door as his foot rises; when the sun comes it freezes and pales
  const lean = lerp(0.15, 0.85, ik(f, K.PAIR, K.RUK - 4)) - 0.35 * sunAt(f);
  return { o: lerp(0.92, 0.5, sunAt(f)), lean, shrink: 0.12 * sunAt(f) };
};
const toneAt = (f: number) => {
  const t = timeAt(f);
  if (t === "dawn") return "brightness(0.86) saturate(0.82) hue-rotate(-6deg)";
  if (t === "night") return "brightness(0.7) saturate(0.74)";
  const s = f >= K.S4 ? 1 : sunAt(f);
  return `brightness(${lerp(0.88, 1.04, s).toFixed(3)}) saturate(${lerp(0.84, 1.1, s).toFixed(3)}) sepia(${lerp(0.02, 0.14, s).toFixed(3)})`;
};

// ------------------------------------------------------------------ 3D world
const World: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const p = planAt(f);
  const u = uAt(f);
  const s = skyAt(u);
  const tm = timeAt(f);
  const [fc, fn, ff] = fogAt(f);
  const sd = shadeAt(f);
  const sun = f >= K.S4 ? 1 : sunAt(f);
  const wet = tm === "night" ? 1 : lerp(0.6, 0.4, sun);
  const passX = f >= K.BIKE - 12 && f < K.BIKE + 42 ? lerp(-10, 10, ck(f, K.BIKE - 12, K.BIKE + 42)) : null;
  // after the dip into s4 the sun is up: a higher light than the sky clock's low sun, so the yard is not in the gate
  // wall's long shadow
  const hi: V3 | undefined = f >= K.S4 ? [-0.45, 0.85, 0.75] : undefined;
  return (
    <>
      <CameraRig shot={p.shot} />
      <GardenSky cols={{ top: s.top, mid: s.mid, low: s.low }} sun={hi ?? s.sun} sunPower={tm === "morning" ? 0.4 + 0.6 * sun : 0.1} />
      <fog attach="fog" args={[fc, fn, ff]} />
      <RealSebLights u={u} at={[0, 0, 3]} shadow={13} boost={tm === "night" ? 0.7 : lerp(0.9, 1.15, sun)} ambBoost={tm === "night" ? 0.85 : lerp(1.3, 1.1, sun)} sunDir={hi} />
      <DarwazaSet
        t={t}
        door={tm === "night" ? 0 : tm === "dawn" || f >= 528 ? 1 : ik(f, K.KHULA + 2, K.KHULA + 26)}
        gate={tm === "night" ? 0 : 1}
        lamp={lampAt(f)}
        porch={porchAt(f)}
        win={winAt(f)}
        hall={hallAt(f)}
        wet={wet}
        shade={sd.o}
        lean={sd.lean}
        shrink={sd.shrink}
        bike={bikeAt(f)}
        passX={passX}
        clockMin={tm === "morning" ? 52 + f / 1800 : 21 + f / 1800}
        cloth={tm === "night" ? 1 : 0.4}
      />
      {tm !== "night" && <Dust3D c={[0, 1.4, 3]} t={t} r={5.5} n={160} color={sun > 0.5 ? "#ffe6b8" : "#c8d4e8"} size={0.03} />}
      {p.actors
        .filter((a) => a.at[1] < 0.2 && a.at[2] > -0.5)
        .map((a) => (
          <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.22} opacity={tm === "night" ? 0.18 : 0.28} />
        ))}
      <PostFX focus={p.focus} range={p.range} bloom={0.5} saturation={0.1} contrast={0.12} brightness={0.0} />
    </>
  );
};

// ------------------------------------------------------------------ 2D: close-ups, the window, the foot, rain, the watcher
const LOOK_OF: Record<Who, Partial<Look>> = { son: SON, maa: MAA };
const FaceCU: React.FC<{ f: number; spec: FaceSpec; talk: number; tone: string; fade: number; night: boolean }> = ({ f, spec, talk, tone, fade, night }) => {
  const x = (spec.x ?? VW / 2) + sn(f, 46) * 8;
  const y = (spec.y ?? FACE_Y) + sn(f, 53) * 5;
  const seed = spec.who === "son" ? 7 : 13;
  return (
    <g opacity={fade}>
      <rect width={VW} height={VH} fill="#0a0806" opacity={0.12} />
      <g transform={`translate(${x} ${y})`} style={{ filter: tone }}>
        <MusafirFront x={0} y={0} s={spec.s ?? FACE_S} look={LOOK_OF[spec.who]} pose={{ t: f / 30, eyeOpen: blink(f, seed), talk, ...spec.pose }} light={spec.light} />
      </g>
      {spec.bars && (
        <g opacity={0.85}>
          {[VW * 0.12, VW * 0.88].map((bx, i) => (
            <rect key={i} x={bx - 16} y={0} width={32} height={VH} fill="#16181c" style={{ filter: "blur(6px)" }} />
          ))}
        </g>
      )}
      {night && <rect width={VW} height={VH} fill="#1a2a5a" opacity={0.14} />}
    </g>
  );
};
/** the passing bike's light sweeping across her face (hope… then it goes on) */
const LightSweep: React.FC<{ f: number }> = ({ f }) => {
  const k = ck(f, K.BIKE - 6, K.BIKE + 30);
  if (k <= 0 || k >= 1) return null;
  const x = lerp(-300, VW + 300, k);
  return (
    <g style={{ mixBlendMode: "screen" }} opacity={Math.sin(k * Math.PI) * 0.75}>
      <defs>
        <linearGradient id="dz-sweep" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#fff2d0" stopOpacity={0} />
          <stop offset="0.5" stopColor="#fff2d0" stopOpacity={0.55} />
          <stop offset="1" stopColor="#fff2d0" stopOpacity={0} />
        </linearGradient>
      </defs>
      <rect x={x - 260} y={0} width={520} height={VH} fill="url(#dz-sweep)" transform={`skewX(-14)`} />
    </g>
  );
};
/** the window's outline (projected) clips the mother; the grill bars are drawn over her */
const winPoly = (shot: Shot) => {
  const cam = shotCamera(shot, VW, VH);
  const W0 = DZ.WIN[0] - DZ.WIN_W / 2;
  const W1 = DZ.WIN[0] + DZ.WIN_W / 2;
  const y0 = DZ.WIN[1];
  const y1 = DZ.WIN[1] + DZ.WIN_H;
  const z = -0.08;
  const c = [project(cam, [W0, y0, z], VW, VH), project(cam, [W1, y0, z], VW, VH), project(cam, [W1, y1, z], VW, VH), project(cam, [W0, y1, z], VW, VH)];
  const bars = Array.from({ length: 7 }, (_, i) => {
    const x = 1.42 + i * 0.143;
    const a = project(cam, [x, y0, -0.1], VW, VH);
    const b = project(cam, [x, y1, -0.1], VW, VH);
    return { a, b, w: Math.max(1.5, 0.022 * a.pxPerM) };
  });
  return { pts: c.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(" "), bars };
};
/** night rain: long slanted streaks, a few bright ones in the lamp light, splashes on the ground */
const Rain: React.FC<{ f: number }> = ({ f }) => (
  <g opacity={0.55}>
    {Array.from({ length: 110 }, (_, i) => {
      const sx = ((i * 197) % 1000) / 1000;
      const sp = 0.7 + ((i * 53) % 10) / 20;
      const y = ((((f * 52 * sp + i * 337) % (VH + 400)) + (VH + 400)) % (VH + 400)) - 200;
      const x = sx * (VW + 200) - 100 - (y / VH) * 90;
      const len = 60 + (i % 5) * 22;
      const bright = i % 9 === 0;
      return <line key={i} x1={x} y1={y} x2={x - len * 0.18} y2={y + len} stroke={bright ? "#ffd8a0" : "#b8c8e0"} strokeWidth={bright ? 3 : 2} opacity={bright ? 0.7 : 0.45} strokeLinecap="round" />;
    })}
  </g>
);
/** the watcher: something dark and breathing just in front of the lens (no shape, no face); it turns away and goes */
const Watcher: React.FC<{ f: number; o: number }> = ({ f, o }) => {
  if (o <= 0.01) return null;
  const br = 1 + 0.035 * Math.sin(f / 16);
  const away = 1 - o;
  return (
    <g opacity={Math.min(1, o * 1.15)}>
      <defs>
        <radialGradient id="dz-watch" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#020206" stopOpacity={0.96} />
          <stop offset="0.55" stopColor="#04040a" stopOpacity={0.7} />
          <stop offset="1" stopColor="#04040a" stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={-60 - away * 420} cy={VH * 0.86 + away * 120} rx={470 * br} ry={560 * br} fill="url(#dz-watch)" />
      <ellipse cx={120 - away * 520} cy={VH * 1.02} rx={380} ry={300} fill="url(#dz-watch)" opacity={0.8} />
    </g>
  );
};

const Picture: React.FC<{ f: number; ctx?: SceneCtx }> = ({ f, ctx }) => {
  const p = planAt(f);
  const tone = toneAt(f);
  const tm = timeAt(f);
  const fade = p.face ? p.fade ?? 0 : 0;
  const hero = p.face ? p.face.who : "";
  const filter = (m: { a: Puppet3DActor }) => (m.a.key === hero && fade > 0 ? `${tone} opacity(${(1 - fade).toFixed(3)})` : tone);
  const winTone = `brightness(0.95) sepia(0.3) saturate(0.9)${hero === "maa" && fade > 0 ? ` opacity(${(1 - fade).toFixed(3)})` : ""}`;
  const voice = ctx ? ctx.talk("narrator") : 0;
  const talk = p.face?.talk === "dua" && f >= K.DUA - 2 && f < K.DUA + DUA_F + 4 ? Math.max(0.12, voice) : 0;
  const d = dipAt(f);
  const inWin = p.win ? p.actors.filter((a) => a.key === "maa") : [];
  const rest = p.win ? p.actors.filter((a) => a.key !== "maa") : p.actors;
  const wp = p.win ? winPoly(p.shot) : null;
  return (
    <>
      {wp && (
        <>
          <defs>
            <clipPath id="dz-win">
              <polygon points={wp.pts} />
            </clipPath>
          </defs>
          <g clipPath="url(#dz-win)">
            <Puppets3D shot={p.shot} actors={inWin} heroMinPx={0} filter={() => winTone} />
            {wp.bars.map((b, i) => (
              <line key={i} x1={b.a.x} y1={b.a.y} x2={b.b.x} y2={b.b.y} stroke="#15171a" strokeWidth={b.w} />
            ))}
          </g>
        </>
      )}
      <Puppets3D shot={p.shot} actors={rest} heroMinPx={0} filter={filter} />
      {tm === "night" && <Rain f={f} />}
      {p.watcher !== undefined && <Watcher f={f} o={p.watcher} />}
      {p.face && fade > 0 && <FaceCU f={f} spec={p.face} talk={talk} tone={p.face.who === "maa" && tm === "night" ? "brightness(0.9) sepia(0.28)" : tone} fade={fade} night={tm === "night"} />}
      {tm === "night" && fade > 0.3 && <LightSweep f={f} />}
      <defs>
        <radialGradient id="dz-vig" cx="50%" cy="50%" r="72%">
          <stop offset="0.55" stopColor="#000" stopOpacity={0} />
          <stop offset="1" stopColor="#000" stopOpacity={1} />
        </radialGradient>
      </defs>
      <rect width={VW} height={VH} fill="url(#dz-vig)" opacity={tm === "night" ? 0.55 : tm === "dawn" ? 0.45 : lerp(0.4, 0.26, f >= K.S4 ? 1 : sunAt(f))} />
      {d.o > 0.001 && <rect width={VW} height={VH} fill={d.col} opacity={d.o} />}
    </>
  );
};

// ------------------------------------------------------------------ overlay: hook, the gold card, end line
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
// Sunan Abi Dawud 5095 (the words as the Hadith gives them)
const ARABIC = "بِسْمِ اللَّهِ، تَوَكَّلْتُ عَلَى اللَّهِ، لاَ حَوْلَ وَلاَ قُوَّةَ إِلاَّ بِاللَّهِ";

const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  useAmiriQuran();
  return (
    <AbsoluteFill>
      {f < 66 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 300, opacity: interpolate(f, [0, 3, 52, 66], [0.9, 1, 1, 0], { extrapolateRight: "clamp" }) }}>
          <div style={{ ...textStyle(112, "#ffe28a"), maxWidth: 1000, lineHeight: 1.04 }}>{tr(lang, { ur: "Darwaze par…", en: "Who was waiting" })}</div>
          <div style={{ ...textStyle(112, "#ffffff"), maxWidth: 1000, lineHeight: 1.04, marginTop: 4 }}>{tr(lang, { ur: "kaun baitha tha?", en: "at his door?" })}</div>
        </AbsoluteFill>
      )}
      {f >= CARD_A - 4 && f < CARD_A + CARD_FRAMES + 14 && (
        <TilawatCard
          arabic={ARABIC}
          tarjuma={tr(lang, { ur: "Allah ke naam se, maine Allah par bharosa kiya, uske siwa na koi taaqat hai, na quwwat.", en: "In the name of Allah, I put my trust in Allah, there is no power and no strength except with Allah." })}
          refText="Sunan Abi Dawud 5095"
          local={f - CARD_A}
          frames={CARD_FRAMES}
          ka={ck(f, K.DUA + 2, K.DUA + DUA_F - 8)}
          kt={ck(f, K.TARJ, K.TARJ + TARJ_F - 10)}
          top="11%"
          maxWidth={960}
        />
      )}
      {f >= END_CARD && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 200, opacity: Math.min(1, (f - END_CARD) / 12) }}>
          <div style={{ ...textStyle(92), maxWidth: 960, lineHeight: 1.1 }}>{tr(lang, { ur: "Har subah, darwaze par: Bismillah.", en: "Every morning, at the door: Bismillah." })}</div>
          <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 32, color: "#fff6e6", marginTop: 18, textShadow: "0 2px 6px #14100a" }}>Sunan Abi Dawud 5095 · Jami` at-Tirmidhi 3426</div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (real CC0 recordings)
const sfx = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
/** a long bed as overlapping cues (the player plays one cue for at most 6 s) */
const bed = (file: string, from: number, to: number, volume: number) => {
  const out: ReturnType<typeof sfx>[] = [];
  for (let a = from; a < to - 10; a += 150) out.push(sfx(file, a, volume, Math.min(to, a + 166)));
  return out;
};
const sfxList = (): FilmVisuals["sfx"] => [
  ...bed("breeze.mp3", 0, 171, 0.12),
  sfx("heartbeat-slow.mp3", 30, 0.12, 165),
  { file: "sfx/rumble.wav", at: 56, volume: 0.07 },
  sfx("night-dogs.mp3", 8, 0.05, 160),
  ...bed("rain.mp3", 171, 441, 0.24),
  sfx("motorbike-pass.mp3", K.BIKE - 24, 0.34),
  sfx("night-dogs.mp3", 330, 0.05, 436),
  sfx("wall-clock.mp3", 441, 0.3, 532),
  sfx("latch.mp3", 490, 0.34),
  sfx("door-creak.mp3", K.KHULA + 2, 0.36),
  ...bed("breeze.mp3", 500, 1000, 0.1),
  sfx("heartbeat-slow.mp3", K.PAIR - 2, 0.24, K.DUA - 6),
  { file: "sfx/slowmo.wav", at: K.PAIR, volume: 0.12 },
  { file: "sfx/shimmer.wav", at: CARD_A + 2, volume: 0.14 },
  sfx("magic-shimmer.mp3", 862, 0.18),
  sfx("rooster-dawn.mp3", 878, 0.12),
  ...bed("birds.mp3", 900, K.S5, 0.12),
  sfx("footsteps-stone.mp3", 1006, 0.16),
  sfx("bicycle-bell.mp3", 1188, 0.14),
  { file: "sfx/shimmer.wav", at: K.RAAH, volume: 0.12 },
  ...bed("city-street.mp3", 1180, REPLAY - 4, 0.06),
  { file: "sfx/rewind.wav", at: 1310, volume: 0.16 },
  { file: "sfx/rumble.wav", at: K.HAT - 12, volume: 0.12 },
  { file: "sfx/whoosh.wav", at: K.DOOSRE + 6, volume: 0.06 },
  sfx("motorbike-start.mp3", K.S5 - 6, 0.22),
  sfx("motorbike-pass.mp3", K.KAL + 10, 0.16),
  ...bed("birds.mp3", K.S5, TAIL, 0.11),
  { file: "sfx/chime.wav", at: END_CARD, volume: 0.28 },
];

const scene = (id: SId): SceneVisual => ({
  nominal: [A(id), B(id)],
  world: (f) => <World f={f} />,
  render: (f, ctx) => <Picture f={f} ctx={ctx} />,
});

export const darwazeParKaunVisuals: FilmVisuals = {
  scenes: Object.fromEntries(SIDS.map((id) => [id, scene(id)])),
  sfx: sfxList(),
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
  // the tarjuma is on the gold card while the narrator says it (the Arabic line keeps its Roman word captions)
  noCaptions: (f) => f >= K.TARJ - 2 && f < K.TARJ + TARJ_F + 8,
  inspect: (f: number) => {
    const p = planAt(f);
    const fade = p.face ? p.fade ?? 0 : 0;
    const walls: [number, number, number, number, number, number][] = [
      [-4.8, -0.62, 0, 6.9, -0.42, 0],
      [0.62, 4.8, 0, 6.9, -0.42, 0],
      [-0.62, 0.62, 2.25, 6.9, -0.42, 0],
      [-5.1, -4.8, 0, 2.1, 0, 6.5],
      [4.8, 5.1, 0, 2.1, 0, 6.5],
      [-4.85, -1.04, 0, 2.0, 6.2, 6.5],
      [1.04, 4.85, 0, 2.0, 6.2, 6.5],
      [-1.37, -1.27, 0, 3.1, -4.6, -0.4],
      [1.27, 1.37, 0, 3.1, -4.6, -0.4],
      [-14, 14, 0, 5, 10.6, 11.0],
    ];
    return {
      closeUp: fade > 0.5,
      shot: p.shot,
      actors: p.actors.map((x) => ({ key: x.key, at: x.at, h: x.pose.kneel ? x.h * (1 - (1 - KNEEL_TOP) * (x.pose.kneel ?? 0)) : x.h, face: x.face })),
      solids: walls,
    };
  },
};
