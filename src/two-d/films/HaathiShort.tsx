// Haathi Jo Ruk Gaya (Short, 9:16, ~2.5 min): remake after the owner's review of the long film (2026-12-08: crude
// elephant, slanted camels, dark/red world, floating people, ayat mid-sentence, no bird animation, pebble not shown).
// Style = the approved toon test (ToonKankarTest): bright golden toon valley under a blue sky with painted clouds,
// round-head GolSir people, 2D ToonElephant (eyes, ears, trunk, kneels front knees first), 2D ToonCamel (straight
// legs), ToonBird macro with three pebbles, follow-the-pebble camera. Every person stands on groundH (the rendered
// mesh), so nobody floats. Quran 105:3-5 is one qari block at the birds (no narration, no sound effects under it).
// Islamic rules: no Prophet / angel on screen; birds are birds; soldiers vanish in dust, no wounds; Abdul Muttalib
// (not a Companion) is shown and speaks only his words from the seerah. Nominal frames = Urdu voice (HaathiShortClock).
// Shots 2.3-5 s, a soft short dip between shots, the camera always moves (owner 2026-12-04).

import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type FrameInfo, type SceneCtx, type SceneVisual } from "../film/types";
import { VH, VW } from "../kit";
import { GOL_HEAD_Y, GOL_UNITS, GolSir, ToonBird, ToonDust, type GolLook, type GolPose } from "../library/GolSir";
import { elephantView, ToonElephant, type ElephantPose } from "../library/ToonElephant";
import { ToonCamel, type CamelPose } from "../library/ToonCamel";
import { CameraRig, mixV, PostFX, project, shotCamera, type Shot, type V3 } from "../../three-d/library/World3D";
import { Army3D, Atmosphere, Chaff3D, ConeTents, Dust3D, Flock3D, GoldHall, groundH, Kaaba3D, MakkahTown, MakkahValley, mixLight, Pebbles3D, SanaaTowers, Throne3D, WarTent } from "../../three-d/library/Feel3D";
import { BEAK_PEBBLE, birdToWorld, CLAW_PEBBLE, TOON_MORNING, TOON_STORM, ToonClouds } from "../../three-d/library/Toon3D";
import { L, R } from "./HaathiShortClock";

const W = VW;
const HH = VH;
const FPS = 30;
type Sid = keyof typeof R;
const SIDS = Object.keys(R) as Sid[];
const A = (id: Sid) => R[id][0];
const B = (id: Sid) => R[id][1];
const LN = (id: Sid, i: number, d = 0) => (L[`${id}#${i}`] ?? A(id)) + d;

const cl = (v: number) => Math.max(0, Math.min(1, v));
const ck = (f: number, a: number, b: number) => cl((f - a) / Math.max(1, b - a));
const io = (k: number) => k * k * (3 - 2 * k);
const ik = (f: number, a: number, b: number) => io(ck(f, a, b));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sn = (f: number, p: number, ph = 0) => Math.sin(f / p + ph);
const on = (x: number, z: number): V3 => [x, groundH(x, z), z];
const flat = (x: number, z: number): V3 => [x, 0, z];
const blinkAt = (f: number, every: number, ph = 0) => cl(1 - Math.abs(((f + ph) % every) - 3) / 3);
const mixShot = (a: Shot, b: Shot, k: number): Shot => ({ pos: mixV(a.pos, b.pos, k), at: mixV(a.at, b.at, k), fov: lerp(a.fov ?? 42, b.fov ?? 42, k), roll: lerp(a.roll ?? 0, b.roll ?? 0, k) });
const PI = Math.PI;
/** yaw that faces from a to b (0 = towards -z, the Makkah side) */
const yawTo = (a: V3, b: V3) => Math.atan2(-(b[0] - a[0]), -(b[2] - a[2]));

// ------------------------------------------------------------------ people (new toon looks for this film)
const LK: Record<string, GolLook> = {
  abraha: { skin: "#6a4430", tunic: "#4a3c8c", trim: "#f0c048", belt: "#f0c048", gear: "turban", gearCol: "#f0c048", flap: "#4a3c8c", beard: "#151010" },
  am: { skin: "#d8a878", tunic: "#f6f0e2", trim: "#2a7a8a", belt: "#8a5a2e", gear: "turban", gearCol: "#ffffff", beard: "#5a4a44" },
  s1: { skin: "#7a5236", tunic: "#efe4cf", trim: "#2f6a9a", belt: "#6a3a1e", gear: "helmet", gearCol: "#c48c3e", flap: "#2f6a9a", beard: "#2a1a10", spear: true, shield: "#2f6a9a" },
  s2: { skin: "#5a3a28", tunic: "#3f8a6a", trim: "#efe0b8", belt: "#3a2414", gear: "helmet", gearCol: "#b8843a", flap: "#efe4cf", spear: true, shield: "#a8783a" },
  s3: { skin: "#8a5a3a", tunic: "#e8c070", trim: "#3a5a8a", belt: "#5a3a22", gear: "helmet", gearCol: "#a87a3a", flap: "#3a5a8a", beard: "#1a120c", spear: true },
  s4: { skin: "#6e4630", tunic: "#d8c8a8", trim: "#7a4ea8", belt: "#2a1a10", gear: "cap", gearCol: "#7a4ea8", spear: true, shield: "#d8a040" },
  m1: { skin: "#c89870", tunic: "#e8d8b0", trim: "#8a3a2a", belt: "#6a3a1e", gear: "turban", gearCol: "#f0e6d0", beard: "#3a2a1a" },
  m2: { skin: "#a8744c", tunic: "#6a9ac8", trim: "#efe4cf", belt: "#2a1a10", gear: "turban", gearCol: "#e8d8b8", beard: "#22160e" },
  m3: { skin: "#d9b088", tunic: "#c87a4a", trim: "#f6e8c8", belt: "#5a3a22", gear: "turban", gearCol: "#3a6a5a", beard: "#6a5a50" },
  kid: { skin: "#d0a070", tunic: "#f0d070", trim: "#3a7a5a", belt: "#6a3a1e", gear: "cap", gearCol: "#3a7a5a" },
  t1: { skin: "#b8845a", tunic: "#d8b888", trim: "#5a7a3a", belt: "#4a2e18", gear: "turban", gearCol: "#f2ead8", beard: "#2a1a10" },
  t2: { skin: "#94643e", tunic: "#8aa0b8", trim: "#f2ead8", belt: "#3a2414", gear: "turban", gearCol: "#c86a3a" },
};
const HT: Record<string, number> = { abraha: 1.82, am: 1.88, kid: 1.15 };

type PPose = Omit<GolPose, "view" | "flip"> & { view?: GolPose["view"] };
type Act =
  | { k: "p"; id: string; at: V3; yaw: number; look: string; pose: PPose; sit?: number }
  | { k: "e"; id: string; at: V3; yaw: number; pose: Omit<ElephantPose, "view" | "flip"> }
  | { k: "c"; id: string; at: V3; yaw: number; pose: Omit<CamelPose, "view" | "flip"> }
  | { k: "b"; id: string; at: V3; dir: V3; released?: boolean }
  | { k: "r"; id: string; at: V3; p0: V3; p1: V3 };

const P = (id: string, at: V3, yaw: number, look: string, pose: PPose, sit?: number): Act => ({ k: "p", id, at, yaw, look, pose, sit });
const talkPose = (t: number): Pick<GolPose, "mouth" | "open"> => (t > 0.12 ? { mouth: "o", open: 0.25 + 0.6 * t } : { mouth: "flat" });

// ------------------------------------------------------------------ places
type Place = "valley" | "sanaa";
const ELE = on(0, 150);
const P_PAST: [number, number] = [30, 95];
const CAMP: V3 = [-24, 0, 236];
const DAIS = { x: -24, z: 221.2, h: 0.35 };
const AB_SEAT = on(-24.15, 218.1);
const AM_SEAT = on(-23.9, 215.8);
const HAM = (f: number): V3 => on(0.4, 36 - ((f - 4505) / FPS) * 0.8);
const KAABA: V3 = [0, 0, 0];
const SANAA_AB = flat(0, -61);

// ------------------------------------------------------------------ the bird + pebble (toon test math, in test frames g)
const BIRD_ROT = -PI / 2;
const BS = 1.6;
const tBird = (g: number): V3 => [-14 + ((g - 371) / FPS) * 4, 31 + Math.sin(((g - 371) / FPS) * 2.2) * 0.15, 168];
const G_MACRO = 2674; // 5c: f = g + G_MACRO
const G_FALL = 2906; // 5e: f = g + G_FALL
const REL = 540;
const HIT = 619;
const SIDE = -1;
const P0 = birdToWorld(tBird(REL), BIRD_ROT, BS, CLAW_PEBBLE(SIDE));
const T_FALL = (HIT - REL) / FPS;
const X_LAND = P0[0] + 4 * T_FALL * 0.5;
const Y_LAND = groundH(X_LAND, P0[2]) + 0.03;
const G_EFF = (2 * (P0[1] - Y_LAND)) / (T_FALL * T_FALL);
const peb = (g: number): V3 => {
  const t = Math.max(0, Math.min(T_FALL, (g - REL) / FPS));
  return [P0[0] + 4 * t * (1 - t / (2 * T_FALL)), P0[1] - 0.5 * G_EFF * t * t, P0[2]];
};
const IMPACT = on(X_LAND, P0[2]);
const PB = on(IMPACT[0] + 0.5, IMPACT[2] + 0.45);
const PA = on(2, 170);
const macroShot = (f: number): Shot => {
  const b = tBird(f - G_MACRO);
  const K1: Shot = { pos: add(b, [-0.55, 0.14, -1.5]), at: add(b, [-0.02, 0.03, 0]), fov: 40 };
  const K2: Shot = { pos: add(b, [0.95, 0.12, -0.62]), at: add(birdToWorld(b, BIRD_ROT, BS, BEAK_PEBBLE), [-0.08, 0, 0]), fov: 34 };
  const K3: Shot = { pos: add(b, [0.2, -0.36, -0.55]), at: add(birdToWorld(b, BIRD_ROT, BS, CLAW_PEBBLE(SIDE)), [0, -0.02, 0]), fov: 30 };
  return mixShot(mixShot(K1, K2, ik(f, 3108, 3126)), K3, ik(f, 3148, 3164));
};
const fallShot = (f: number): Shot => {
  const g = f - G_FALL;
  const b = tBird(g);
  const K3: Shot = { pos: add(b, [0.2, -0.36, -0.55]), at: add(birdToWorld(b, BIRD_ROT, BS, CLAW_PEBBLE(SIDE)), [0, -0.02, 0]), fov: 30 };
  if (g < REL + 1) return K3;
  const p = peb(g);
  const u = io(ck(g, 548, 612));
  const K4: Shot = { pos: add(p, mixV([-0.32, 0.36, -0.26], [-2.4, 4.4, -1.7], u)), at: mixV(add(p, [0.12, -0.3, 0.02]), add(PB, [0, 0.9, 0]), u * u), fov: lerp(50, 44, u) };
  return mixShot(K3, K4, io(ck(g, 541, 556)));
};

// ------------------------------------------------------------------ shots
type Def = { a: number; place?: Place; cam: (f: number, k: number) => Shot; cast?: (f: number, ctx: SceneCtx) => Act[] };
const mv =
  (p0: V3, t0: V3, p1: V3, t1: V3 = t0, fov0 = 42, fov1 = fov0) =>
  (_f: number, k: number): Shot => ({ pos: mixV(p0, p1, k), at: mixV(t0, t1, k), fov: lerp(fov0, fov1, k) });
const follow =
  (base: (f: number) => V3, d0: V3, d1: V3, t: V3, fov0 = 42, fov1 = fov0) =>
  (f: number, k: number): Shot => ({ pos: add(base(f), mixV(d0, d1, k)), at: add(base(f), t), fov: lerp(fov0, fov1, k) });

// elephant helpers
const eStand = (f: number, extra: Partial<ElephantPose> = {}): Omit<ElephantPose, "view" | "flip"> => ({ t: f / FPS, blink: blinkAt(f, 97), nod: sn(f, 40) * 0.05, ...extra });
const eWalk = (f: number, extra: Partial<ElephantPose> = {}) => eStand(f, { walk: (f / FPS) * 3.4, amp: 1, ...extra });
// 1a: Mahmood walks to his mark; the soldiers walk beside him
const E1 = (f: number): V3 => on(0, 150 + Math.max(0, 80 - f) / FPS * 1.1);
const E2g = (f: number): V3 => on(0, 153 - ((f - 975) / FPS) * 0.9);
const E4b = (f: number): V3 => on(0, 155.6 - (Math.min(f, 2622) - 2500) / FPS * 1.0);
const AMW = (f: number): V3 => on(-23.2, 196 + ((f - 1271) / FPS) * 1.05);
const HERD = (f: number): V3 => on(28, 99 + ((f - 1150) / FPS) * 2.4);
const MAKK = (f: number): V3 => on(57 + ((f - 2391) / FPS) * 1.1, -12);
const ABRUN = (f: number): V3 => on(9, 186 + ((f - 4125) / FPS) * 4.2);

const SHOTS: Def[] = [
  // ---------------- s1 hook: Makkah ahead ... and the elephant kneels
  {
    a: 0,
    cam: (f, k) => ({ pos: add(E1(f), mixV([1.8, 4.4, 10.5], [1.3, 4.0, 9.0], k)), at: [0, 0.6, 70], fov: 38 }),
    cast: (f) => [
      { k: "e", id: "ele", at: E1(f), yaw: 0, pose: eWalk(f, { amp: 1 - ik(f, 66, 80) }) },
      P("h", add(E1(f), [1.9, 0, -3.2]), 0, "s3", { arms: "spear", walk: (f / FPS) * 6, amp: 1 - ik(f, 66, 80) }),
      P("s1", add(E1(f), [2.8, 0, 0.6]), 0, "s1", { arms: "spear", walk: (f / FPS) * 6 + 1, amp: 1 - ik(f, 66, 80) }),
      P("s2", add(E1(f), [-2.9, 0, -0.4]), 0, "s2", { arms: "spear", walk: (f / FPS) * 6 + 2, amp: 1 - ik(f, 66, 80) }),
    ],
  },
  {
    a: 72,
    cam: follow(() => ELE, [13, 1.5, -1.8], [11.5, 1.4, -1.4], [0, 1.8, -0.6]),
    cast: (f) => [
      { k: "e", id: "ele", at: ELE, yaw: 0, pose: eStand(f, { walk: (Math.min(f, 82) / FPS) * 3.4, amp: 1 - ik(f, 72, 84), freeze: ik(f, 82, 92) * (1 - ik(f, 104, 112)), kneel: ik(f, 106, 140), brow: -0.4 * ik(f, 110, 130) }) },
      P("s1", add(ELE, [2.8, 0, 0.6]), 0, "s1", { arms: "spear", walk: (Math.min(f, 84) / FPS) * 6, amp: 1 - ik(f, 72, 84), lookX: -0.5 * ik(f, 112, 124), wide: ik(f, 116, 130), brow: 0.7 * ik(f, 116, 130), mouth: f > 120 ? "o" : "flat", open: 0.4, blink: blinkAt(f, 70) }),
      P("h", add(ELE, [1.9, 0, -3.2]), yawTo(add(ELE, [1.9, 0, -3.2]), ELE) * ik(f, 112, 128), "s3", { arms: "spear", wide: ik(f, 116, 130), brow: 0.6, mouth: f > 122 ? "o" : "flat", open: 0.5 }),
    ],
  },
  {
    a: 141,
    cam: follow(() => ELE, [7.6, 3.0, 8.4], [6.2, 2.6, 9.4], [0, 1.6, 0], 44, 42),
    cast: (f) => {
      const up = ik(f, 205, 240);
      const z = Math.max(0, f - 240) / FPS * 0.9;
      const e = add(ELE, [0, 0, z]);
      return [
        { k: "e", id: "ele", at: e, yaw: PI, pose: eStand(f, { kneel: 1 - up, walk: (f / FPS) * 3.4, amp: ik(f, 238, 250), trunkUp: 0.4 * ik(f, 228, 240) * (1 - ik(f, 250, 262)) }) },
        P("p1", add(e, [0.9, 0, 3.4]), PI, "s1", { arms: "pump", lean: 12 * (1 - up), walk: (f / FPS) * 4, amp: 0.4 + 0.6 * up, mouth: up > 0.5 ? "smile" : "grit" }),
        P("p2", add(e, [-1.3, 0, 3.9]), PI, "s2", { arms: "pump", lean: 12 * (1 - up), walk: (f / FPS) * 4 + 2, amp: 0.4 + 0.6 * up, mouth: up > 0.5 ? "smile" : "grit" }),
        P("s4", add(ELE, [-3.4, 0, 0.6]), PI / 2, "s4", { arms: "spear", lookX: 0.4, brow: 0.5 * up, mouth: up > 0.5 ? "smile" : "flat", blink: blinkAt(f, 80) }),
      ];
    },
  },
  {
    a: 262,
    cam: follow(() => ELE, [-9.6, 1.3, -9.2], [-8.2, 1.3, -8.0], [0, 1.9, 0], 44),
    cast: (f) => {
      const z = Math.max(0, 300 - f) / FPS * 0.9;
      const e = add(ELE, [0, 0, z]);
      const kn = ik(f, 318, 350);
      return [
        { k: "e", id: "ele", at: e, yaw: 0, pose: eStand(f, { walk: (Math.min(f, 302) / FPS) * 3.4, amp: 1 - ik(f, 292, 304), freeze: ik(f, 302, 310) * (1 - ik(f, 316, 322)), kneel: kn, brow: -0.6 * kn, look: 0.3 }) },
        P("h", add(e, [1.9, 0, -2.8]), kn > 0.3 ? PI : 0, "s3", { arms: "spear", walk: (f / FPS) * 6, amp: 1 - ik(f, 296, 306), wide: kn, brow: 0.8 * kn, mouth: kn > 0.4 ? "o" : "flat", open: 0.6 }),
        P("s2", add(ELE, [-2.7, 0, 1.2]), 0, "s2", { arms: "spear", lookX: 0.4 * kn, wide: kn, brow: 0.7 * kn, mouth: kn > 0.5 ? "o" : "flat", open: 0.4, blink: blinkAt(f, 66) }),
      ];
    },
  },
  // ---------------- s2 Abraha, San'a, the oath, the army
  {
    a: 365,
    cam: follow(() => on(-3.2, 146.5), [1.7, 1.25, -5.9], [0.9, 1.3, -4.3], [0.7, 1.45, 0], 40),
    cast: (f) => [
      { k: "e", id: "ele", at: ELE, yaw: 0, pose: eStand(f) },
      P("ab", on(-3.2, 146.5), 0, "abraha", { arms: "down", lookX: 0.25 * sn(f, 30), brow: -0.3, mouth: "flat", blink: blinkAt(f, 74), tilt: 2 * sn(f, 25) }),
      P("s1", on(3.3, 147.8), 0, "s1", { arms: "spear", blink: blinkAt(f, 60, 20) }),
      P("s3", on(2.2, 151.8), 0, "s3", { arms: "spear", blink: blinkAt(f, 66, 9) }),
    ],
  },
  { a: 500, place: "sanaa", cam: mv([34, 20, 16], [0, 10, -90], [18, 9, -4], [0, 8, -90], 46, 44) },
  {
    a: 600,
    place: "sanaa",
    cam: mv([2.0, 1.6, -52.5], [0.3, 1.25, -60], [1.2, 1.55, -53.5], [0.3, 1.25, -60], 42),
    cast: (f) => {
      const x = 2.6 - ((f - 600) / FPS) * 1.2;
      return [
        P("ab", SANAA_AB, PI, "abraha", { arms: "pump", brow: -0.2, mouth: talkPose(0.4 + 0.3 * sn(f, 4)).mouth, open: 0.4, lookX: 0.3 * sn(f, 25), blink: blinkAt(f, 72) }),
        P("t1", flat(x, -58.4), PI / 2, "t1", { arms: "down", walk: (f / FPS) * 6, amp: 1, lookX: -0.3 }),
        { k: "c", id: "c1", at: flat(x + 2.4, -58.6), yaw: PI / 2, pose: { walk: (f / FPS) * 4, amp: 1, t: f / FPS, blink: blinkAt(f, 90), blanket: "#b8442e" } },
        P("t2", flat(x + 4.8, -58.4), PI / 2, "t2", { arms: "down", walk: (f / FPS) * 6 + 1.5, amp: 1 }),
      ];
    },
  },
  {
    a: 700,
    place: "sanaa",
    cam: mv([7, 3.2, -38], [0, 2.4, -62], [8.6, 4, -33], [0, 2.6, -62], 44),
    cast: (f) => [
      P("ab", SANAA_AB, PI, "abraha", { arms: "down", lookX: 0.6 * sn(f, 18), brow: -0.5, mouth: "frown", blink: blinkAt(f, 70), tilt: 3 * sn(f, 22) }),
      P("t1", flat(-12 - ((f - 700) / FPS) * 1.2, -44), PI / 2, "t1", { arms: "down", walk: (f / FPS) * 6, amp: 1 }),
      { k: "c", id: "c1", at: flat(-9.6 - ((f - 700) / FPS) * 1.2, -44.3), yaw: PI / 2, pose: { walk: (f / FPS) * 4, amp: 1, t: f / FPS, blanket: "#b8442e" } },
    ],
  },
  {
    a: 800,
    place: "sanaa",
    cam: mv([0.55, 1.5, -58.5], [0, 1.38, -61], [0.25, 1.45, -59.3], [0, 1.4, -61], 40, 38),
    cast: (f, ctx) => [P("ab", SANAA_AB, PI, "abraha", { arms: f > 838 ? "pump" : "down", brow: -1, wide: 0, ...(f > 836 ? talkPose(ctx.talk("narrator")) : { mouth: "grit" }), tilt: -3 + 2 * sn(f, 9), lean: 6 * ik(f, 836, 860), blink: blinkAt(f, 80) })],
  },
  {
    a: 891,
    cam: mv([-30, 8, 130], [0, 1.5, 160], [-36, 22, 120], [0, 0, 166], 46),
    cast: (f) => [{ k: "e", id: "ele", at: on(0, 154 - ((f - 891) / FPS) * 1.0), yaw: 0, pose: eWalk(f) }],
  },
  {
    a: 975,
    cam: (f, k) => ({ pos: add(E2g(f), mixV([-3.2, 0.55, -10], [-2.6, 0.5, -8.2], k)), at: add(E2g(f), [0, 2.8, 0]), fov: 46 }),
    cast: (f) => [
      { k: "e", id: "ele", at: E2g(f), yaw: 0, pose: eWalk(f, { trunkUp: ik(f, 1012, 1030) * (1 - ik(f, 1056, 1068)) }) },
      P("ab", add(E2g(f), [-2.4, 0, -1.6]), 0, "abraha", { arms: "down", walk: (f / FPS) * 6, amp: 1, brow: -0.4, mouth: "flat" }),
      P("s1", add(E2g(f), [3.1, 0, 1.4]), 0, "s1", { arms: "spear", walk: (f / FPS) * 6 + 1, amp: 1 }),
    ],
  },
  // ---------------- s3 the camels, the tent, the two men
  {
    a: 1068,
    cam: mv(on(P_PAST[0] - 1.5, P_PAST[1] - 10), add(on(P_PAST[0] - 1, P_PAST[1] + 2), [0, 1.1, 0]), on(P_PAST[0] + 2.5, P_PAST[1] - 10), add(on(P_PAST[0] + 1.5, P_PAST[1] + 2), [0, 1.1, 0]), 42),
    cast: (f) => {
      const [x, z] = P_PAST;
      const run = Math.max(0, f - 1108) / FPS;
      const camels: Act[] = [
        [-2.5, 0, -PI / 2, 0.9],
        [2.2, 2.6, PI / 2, 0.7],
        [4.8, -0.8, -PI / 2, 0],
        [-8, 8, PI / 2, 0.8],
        [7, 10, -PI / 2, 0.6],
        [0, 14, PI / 2, 0],
        [-12, 15, -PI / 2, 0.9],
      ].map(([dx, dz, yaw, g], i) => ({ k: "c" as const, id: `c${i}`, at: on(x + dx, z + dz), yaw, pose: { t: f / FPS + i, graze: g * (0.6 + 0.4 * sn(f, 20, i)), blink: blinkAt(f, 80 + i * 7, i * 13) } }));
      return [
        ...camels,
        ...(run > 0 ? [P("s2", on(x + 11 - run * 4.5, z + 1.5), PI / 2, "s2", { arms: "spear", walk: run * 11, amp: 1.7, mouth: "grit", brow: -0.6 }), P("s4", on(x + 13 - run * 4.5, z + 3.5), PI / 2, "s4", { arms: "spear", walk: run * 11 + 2, amp: 1.7, mouth: "grit", brow: -0.6 })] : []),
      ];
    },
  },
  {
    a: 1150,
    cam: (f, k) => ({ pos: add(HERD(f), mixV([15, 3.2, -4], [14, 2.8, 1], k)), at: add(HERD(f), [0, 1.0, 1.5]), fov: 46 }),
    cast: (f) => {
      const h = HERD(f);
      const offs: [number, number][] = [[0, 0], [-3.6, 2.8], [3.2, 3.6], [-1.2, 7.0], [2.4, -3.2], [-4.6, -2.0], [4.8, 8.4], [-3.0, 11], [0.8, 14]];
      return [
        ...offs.map(([dx, dz], i): Act => ({ k: "c", id: `h${i}`, at: on(h[0] + dx, h[2] + dz), yaw: PI, pose: { walk: (f / FPS) * 5 + i * 1.3, amp: 1.2, t: f / FPS + i, blink: blinkAt(f, 70 + i * 5, i * 9) } })),
        P("s2", on(h[0] - 1.2, h[2] - 4.6), PI, "s2", { arms: "spear", walk: (f / FPS) * 11, amp: 1.7, mouth: "grit", brow: -0.5 }),
        P("s4", on(h[0] + 2.4, h[2] - 5.8), PI, "s4", { arms: "spear", walk: (f / FPS) * 11 + 2, amp: 1.7, mouth: "smile", brow: -0.3 }),
      ];
    },
  },
  {
    a: 1271,
    cam: (f, k) => ({ pos: add(AMW(f), mixV([1.6, 1.6, -4.8], [2.3, 1.5, -3.9], k)), at: add(AMW(f), [0.2, 1.2, 2.2]), fov: 44 }),
    cast: (f) => [
      P("am", AMW(f), PI, "am", { arms: "down", walk: (f / FPS) * 5, amp: 0.9, brow: 0.1, mouth: "flat", blink: blinkAt(f, 90) }),
      P("g1", on(-27.2, 214.2), 0, "s1", { arms: "spear", blink: blinkAt(f, 70) }),
      P("g2", on(-20.8, 214.2), 0, "s3", { arms: "spear", blink: blinkAt(f, 64, 20) }),
    ],
  },
  {
    a: 1430,
    cam: mv([-16.4, 2.6, 210.6], [-24, 1.2, 217.6], [-17.8, 1.9, 212.6], [-24, 0.9, 217.0], 44, 42),
    cast: (f) => {
      const down = ik(f, 1445, 1482);
      const z = lerp(220.6, AB_SEAT[2], down);
      const y = groundH(-24.1, z) + (z > 219.7 ? DAIS.h : DAIS.h * ck(z, 218.9, 219.7));
      const sitB = ik(f, 1492, 1520), sitA = ik(f, 1496, 1524);
      return [
        P("ab", [lerp(-24, AB_SEAT[0], down), y, z], 0, "abraha", { arms: "down", walk: down * 6, amp: down > 0 && down < 1 ? 0.8 : 0, brow: 0.2, mouth: "flat", lookX: 0.1, blink: blinkAt(f, 76) }, sitB),
        P("am", AM_SEAT, PI, "am", { arms: "down", brow: 0.1, mouth: "flat", blink: blinkAt(f, 88) }, sitA),
        P("g1", on(-26.9, 221.6), 0, "s1", { arms: "spear", blink: blinkAt(f, 70) }),
        P("g2", on(-21.1, 221.6), 0, "s3", { arms: "spear", lookX: -0.4, blink: blinkAt(f, 64, 20) }),
      ];
    },
  },
  {
    a: 1537,
    cam: mv([-19.4, 2.3, 213.6], [-24, 0.55, 217.0], [-20.0, 2.1, 214.0], [-24, 0.55, 217.0], 42),
    cast: (f, ctx) => [
      P("ab", AB_SEAT, 0, "abraha", { arms: "down", brow: 0.3, ...(f < 1612 ? talkPose(ctx.talk("narrator")) : { mouth: "flat" }), tilt: 3, lean: 4, blink: blinkAt(f, 76) }, 1),
      P("am", AM_SEAT, PI, "am", { arms: "down", brow: 0.1, mouth: "flat", blink: blinkAt(f, 88), tilt: -2 }, 1),
    ],
  },
  {
    a: 1656,
    cam: mv([-23.45, 0.98, 217.55], [-23.9, 0.93, 215.8], [-23.6, 0.96, 217.3], [-23.9, 0.93, 215.8], 38),
    cast: (f, ctx) => [P("am", AM_SEAT, PI, "am", { arms: "down", brow: 0.15, ...talkPose(ctx.talk("am")), blink: blinkAt(f, 84), tilt: 2 * sn(f, 30) }, 1)],
  },
  {
    a: 1790,
    cam: mv([-24.55, 0.98, 216.55], [-24.15, 0.92, 218.1], [-24.42, 0.97, 216.8], [-24.15, 0.92, 218.1], 38),
    cast: (f) => [P("ab", AB_SEAT, 0, "abraha", { arms: "down", wide: ik(f, 1795, 1810), brow: 0.8 * ik(f, 1795, 1810), mouth: "o", open: 0.35, lookX: 0.1, tilt: -4 * ik(f, 1800, 1830) }, 1)],
  },
  {
    a: 1849,
    cam: mv([-21.9, 1.05, 216.5], [-24.15, 0.85, 218.1], [-22.4, 1.1, 216.0], [-24.15, 0.85, 218.1], 42),
    cast: (f, ctx) => [
      P("ab", AB_SEAT, yawTo(AB_SEAT, AM_SEAT), "abraha", { arms: f > 1905 ? "pump" : "down", brow: lerp(0.6, -0.5, ik(f, 1880, 1920)), ...talkPose(ctx.talk("narrator")), lean: 8 * ik(f, 1900, 1930), tilt: 4 * sn(f, 14) }, 1),
      P("am", AM_SEAT, PI, "am", { arms: "down", brow: 0.1, mouth: "flat", blink: blinkAt(f, 84) }, 1),
    ],
  },
  {
    a: 1980,
    cam: mv([-21.9, 1.6, 213.0], [-24.15, 0.7, 218.1], [-22.1, 1.55, 213.3], [-24.15, 0.7, 218.1], 42),
    cast: (f, ctx) => [
      P("am", AM_SEAT, PI, "am", { arms: "down", tilt: -1 }, 1),
      P("ab", AB_SEAT, 0, "abraha", { arms: "pump", brow: -0.6, ...(ctx.talk("narrator") > 0.12 ? talkPose(ctx.talk("narrator")) : { mouth: "smile" }), lean: 10, tilt: 6 * sn(f, 11), lookX: -0.1 }, 1),
    ],
  },
  {
    a: 2098,
    cam: mv([-22.35, 0.55, 216.95], [-23.9, 1.0, 215.8], [-22.55, 0.6, 216.85], [-23.9, 1.0, 215.8], 40, 38),
    cast: (f, ctx) => [P("am", AM_SEAT, PI, "am", { arms: "down", brow: 0.2, ...talkPose(ctx.talk("am")), headUp: 0.18 * ik(f, 2150, 2175), blink: blinkAt(f, 92), tilt: 1.5 * sn(f, 34) }, 1)],
  },
  { a: 2232, cam: mv([6, 19, 64], [0, 3, 0], [4, 15, 50], [0, 3, 0], 40) },
  // ---------------- s4 the hills, the morning, the kneeling
  {
    a: 2391,
    cam: (f, k) => ({ pos: add(MAKK(f), mixV([-0.6, 2.0, -15], [-1.4, 2.1, -14], k)), at: add(MAKK(f), [-1.4, 1.2, 0]), fov: 48 }),
    cast: (f) => {
      const m = MAKK(f);
      const g = (dx: number, dz: number): V3 => on(m[0] + dx, m[2] + dz);
      const w = (f / FPS) * 5.5;
      return [
        P("am", g(0.6, 0.4), -PI / 2, "am", { arms: "down", walk: w, amp: 0.9 }),
        P("m1", g(-1.3, 1.4), -PI / 2, "m1", { arms: "down", walk: w + 1, amp: 0.9, lookX: -0.4 }),
        P("kid", g(-2.0, -0.6), -PI / 2, "kid", { arms: "down", walk: w * 1.3 + 2, amp: 1.1, lookX: -0.5 }),
        P("m2", g(-3.4, 0.9), -PI / 2, "m2", { arms: "down", walk: w + 3, amp: 0.9 }),
        P("m3", g(-4.2, -0.3), -PI / 2, "m3", { arms: "down", walk: w + 4, amp: 0.8, lean: 6 }),
      ];
    },
  },
  {
    a: 2500,
    cam: mv([-7, 1.3, 138], [0, 2.6, 152], [-6.4, 1.4, 140.5], [0, 2.6, 152], 44),
    cast: (f) => [
      { k: "e", id: "ele", at: E4b(f), yaw: 0, pose: eWalk(f) },
      P("ab", add(E4b(f), [-2.9, 0, -1.2]), 0, "abraha", { arms: "pump", walk: (f / FPS) * 6, amp: 1, brow: -0.5, mouth: "grit" }),
      P("h", add(E4b(f), [1.9, 0, -2.4]), 0, "s3", { arms: "spear", walk: (f / FPS) * 6 + 1, amp: 1 }),
    ],
  },
  {
    a: 2608,
    cam: follow(() => on(0, 151.4), [-12, 2.6, -2.6], [-10.6, 2.3, -2.1], [0, 1.6, -1.2]),
    cast: (f) => {
      const e = E4b(f);
      const kn = ik(f, 2632, 2668);
      return [
        { k: "e", id: "ele", at: e, yaw: 0, pose: eStand(f, { walk: (Math.min(f, 2622) / FPS) * 3.4, amp: 1 - ik(f, 2612, 2622), freeze: ik(f, 2622, 2628) * (1 - ik(f, 2630, 2636)), kneel: kn, brow: -0.7 * kn }) },
        P("ab", add(e, [-2.9, 0, -1.2]), kn > 0.5 ? PI / 2 : 0, "abraha", { arms: kn > 0.6 ? "pump" : "down", wide: kn, brow: lerp(-0.4, 0.8, kn), mouth: kn > 0.5 ? "o" : "grit", open: 0.6 }),
        P("s1", add(e, [-2.2, 0, 2.4]), 0, "s1", { arms: "spear", wide: kn, brow: 0.7 * kn, mouth: kn > 0.5 ? "o" : "flat", open: 0.4, lookX: 0.4 * kn }),
      ];
    },
  },
  {
    a: 2700,
    cam: follow(() => on(0, 151.4), [0.7, 1.8, -12.6], [0.4, 1.65, -11], [0, 1.5, -2], 50),
    cast: (f) => {
      const e = on(0, 151.4);
      const tug = sn(f, 5) * 0.5 + 0.5;
      const p1 = on(-0.8, 151.4 - 4.6), p2 = on(0.9, 151.4 - 5.6);
      const neck = add(e, [0, 2.0, -1.3]);
      return [
        { k: "e", id: "ele", at: e, yaw: 0, pose: eStand(f, { kneel: 1, brow: -0.9, blink: f > 2770 ? 0.6 + 0.4 * blinkAt(f, 30) : blinkAt(f, 50), look: -0.4, nod: -0.06 * tug }) },
        { k: "r", id: "rope1", at: mixV(neck, p1, 0.5), p0: neck, p1: add(p1, [0, 0.95, 0.2]) },
        { k: "r", id: "rope2", at: mixV(neck, p2, 0.5), p0: neck, p1: add(p2, [0, 0.95, 0.2]) },
        P("p1", p1, 0.45, "s2", { arms: "pump", lean: 12 + 5 * tug, walk: 0.4 * tug, amp: 0.3, mouth: "grit", brow: -0.8 }),
        P("p2", p2, -0.45, "s4", { arms: "pump", lean: 12 + 5 * (1 - tug), mouth: "grit", brow: -0.8 }),
        P("bt", on(2.3, 151.4 - 0.4), PI / 2, "s1", { arms: "spear", recoil: 0.4 * Math.max(0, sn(f, 3.2)), brow: -0.9, mouth: "grit" }),
        P("ab", on(-2.2, 151.4 + 0.8), -PI / 2 + 0.5, "abraha", { arms: "pump", brow: -1, ...talkPose(0.3 + 0.4 * tug), tilt: 4 * sn(f, 7) }),
      ];
    },
  },
  // ---------------- s5 the birds (2807..3198 narrated; 3198..3965 the qari block, no narration, no sound effects)
  {
    a: 2807,
    cam: (f) => {
      const k = ik(f, 2807, 2975);
      return { pos: [PA[0] - 3.5 + 0.5 * k, PA[1] + 1.3, 170.35 - 0.1 * k], at: [PA[0], PA[1] + 1.12 + 0.12 * ik(f, 2880, 2915), 170], fov: 34, roll: -1.5 + 1.5 * k };
    },
    cast: (f) => {
      const up = ik(f, 2880, 2912);
      return [
        P("a", PA, PI / 2, "s1", { view: "front", arms: "spear", lookX: 0.35 * (1 - up), lookY: -up, headUp: up, wide: 0.6 * ik(f, 2900, 2930), brow: 0.15 + 0.55 * up, mouth: f > 2905 ? "o" : "flat", open: 0.3 + 0.4 * ik(f, 2905, 2925), blink: blinkAt(f, 60) }),
        P("d", on(7.5, 172.6), PI / 2, "s2", { view: "3q", arms: "down", lookX: -0.6, brow: -0.2, mouth: "flat", blink: blinkAt(f, 50) }),
        P("e", on(10.5, 167.2 - ((f - 2807) / FPS) * 1.2), 0, "s4", { arms: "pump", walk: (f / FPS) * 6.5, amp: 0.9 }),
        P("f", on(13, 175.5), PI / 2, "s3", { view: "front", arms: "down", lookX: -0.4, lookY: -0.6 * up, headUp: 0.6 * up, blink: blinkAt(f, 66) }),
      ];
    },
  },
  {
    a: 2975,
    cam: (f) => {
      const k = ik(f, 2975, 3045);
      return { pos: [PA[0] + 3.0 - 0.3 * k, PA[1] + 0.95 + 0.3 * k, 169.6], at: [PA[0] - 30, PA[1] + lerp(9, 22, k), lerp(169.75, 169.2, k)], fov: lerp(40, 36, k) };
    },
    cast: (f) => [P("a", PA, PI / 2, "s1", { view: "back", arms: "spear", headUp: 0.6 + 0.3 * ck(f, 2975, 3045), tilt: 2 })],
  },
  { a: 3045, cam: (f) => macroShot(f), cast: (f) => [{ k: "b", id: "bird", at: add(tBird(f - G_MACRO), [0, -0.02, 0]), dir: [1, 0, 0] }] },
  {
    a: 3198,
    cam: (f) => {
      const k = ik(f, 3198, 3300);
      return { pos: [-1.4 - 0.15 * k, PA[1] + 0.9 + 0.1 * k, 166.0], at: [12, PA[1] + 5.8 + 1.2 * k, 165.1 + 0.3 * k], fov: 50 - 2 * k, roll: 2.5 - 4 * k };
    },
    cast: (f) => {
      const s = Math.sin((f / FPS) * 3);
      return [
        P("d", on(3.6, 165.45), -PI / 2 + 0.6, "s2", { view: "3q", arms: "shield-up", headUp: 0.7, lookY: -1, lookX: -0.4, wide: 1, brow: 0.9, mouth: "grit", tilt: 3 * s }),
        P("e", on(2.2, 166.5), -PI / 2, "s4", { view: "front", arms: "cover", headUp: 0.8, lookY: -1, lookX: 0.3, wide: 0.8, brow: 0.8, mouth: "o", open: 0.5 + 0.2 * s }),
        P("c", on(1.0, 165.72), -PI / 2, "s3", { view: "front", arms: "down", headUp: 1, lookY: -1, lookX: -0.2 + 0.4 * Math.sin((f / FPS) * 1.3), wide: 0.4 + 0.6 * ik(f, 3198, 3226), brow: 0.4 + 0.5 * ik(f, 3198, 3226), mouth: "o", open: 0.4 + 0.5 * ik(f, 3210, 3230), tilt: -3 + 2 * s }),
      ];
    },
  },
  { a: 3300, cam: mv([-44, 20, 212], [0, 17, 168], [-38, 24, 204], [0, 15, 166], 52), cast: (f) => [{ k: "e", id: "ele", at: ELE, yaw: 0, pose: eStand(f, { kneel: 1, brow: -0.3 }) }] },
  {
    a: 3405,
    cam: (f) => fallShot(f),
    cast: (f) => {
      const g = f - G_FALL;
      const scared = io(ck(g, 578, 600));
      return [
        { k: "b", id: "bird", at: add(tBird(g), [0, -0.02, 0]), dir: [1, 0, 0], released: g >= REL },
        ...(g >= 556 ? [P("b", PB, 0, "s2", { view: "front", arms: scared > 0.5 ? "shield-up" : "spear", headUp: 0.6 + 0.4 * scared, lookY: -1, wide: scared, brow: 0.2 + 0.7 * scared, mouth: scared > 0.3 ? "o" : "flat", open: 0.4 + 0.6 * scared })] : []),
      ];
    },
  },
  {
    a: 3518,
    cam: (f) => {
      const k = io(ck(f - G_FALL, 612, 690));
      return { pos: [PB[0] - 4.4 + 0.4 * k, PB[1] + 1.25, PB[2] + 1.6 - 0.2 * k], at: [PB[0], PB[1] + 0.8, PB[2]], fov: 40 };
    },
    cast: (f) => {
      const g = f - G_FALL;
      return g >= HIT + 2 ? [] : [P("b", PB, PI / 2, "s2", { view: "front", arms: "shield-up", headUp: 1, lookY: -1, lookX: -0.3, wide: 1, brow: 0.9, mouth: "o", open: 1, recoil: io(ck(g, 612, HIT)) * 0.5 })];
    },
  },
  {
    a: 3596,
    cam: (f) => {
      const k = io(ck(f - G_FALL, 690, 789));
      return { pos: [PB[0] + 0.5, PB[1] + 1.3 + 2.2 * k, 199 + 1.5 * k], at: [PB[0] - 0.5, PB[1] + 1.7 - 0.5 * k, 180 - 2 * k], fov: 46 };
    },
    cast: (f) => {
      const g = f - G_FALL;
      const RUN = [
        { look: "s3", x: -0.5, z0: 188, v: 4.6, d: 0, arms: "shield-up" as const },
        { look: "s4", x: 0.75, z0: 187, v: 5.0, d: 12, arms: "pump" as const },
        { look: "s2", x: -0.15, z0: 186, v: 4.8, d: 26, arms: "shield-up" as const },
        { look: "s1", x: 0.95, z0: 186.5, v: 5.2, d: 40, arms: "pump" as const },
        { look: "s3", x: -0.95, z0: 185.5, v: 5.0, d: 54, arms: "cover" as const },
      ];
      const out: Act[] = [];
      RUN.forEach((r, i) => {
        if (g < 690 + r.d) return;
        const tt = (g - 690 - r.d) / FPS;
        const z = r.z0 + r.v * tt;
        if (z > 197.3) return;
        out.push(P(`r${i}`, on(PB[0] + r.x, z), PI, r.look, { view: "front", arms: r.arms, walk: tt * 12 + i, amp: 1.7, wide: 1, brow: 0.9, mouth: i % 2 ? "o" : "grit", open: 0.8, lookX: i % 2 ? 0.5 : -0.5, lookY: -0.3, tilt: Math.sin(tt * 12 + i) * 4 }));
      });
      return out;
    },
  },
  { a: 3695, cam: mv([24, 5, 150], [0, 1, 176], [30, 16, 140], [0, 0, 178], 48), cast: (f) => [{ k: "e", id: "ele", at: ELE, yaw: 0, pose: eStand(f, { kneel: 1, brow: 0.3 }) }] },
  { a: 3830, cam: mv([-4, 0.7, 185], [3, 0.4, 170], [-2.5, 0.8, 181], [3, 0.4, 170], 44) },
  // ---------------- s6 the end
  { a: 3979, cam: mv([10, 3, 192], [0, 0.8, 165], [8, 2.6, 186], [0, 0.8, 165], 44), cast: (f) => [{ k: "e", id: "ele", at: ELE, yaw: 0, pose: eStand(f, { kneel: 1, brow: 0.5 }) }] },
  {
    a: 4125,
    cam: (f, k) => ({ pos: add(ABRUN(f), mixV([8, 1.5, -1.0], [7.4, 1.5, 0.4], k)), at: add(ABRUN(f), [0, 1.0, 0.2]), fov: 44 }),
    cast: (f) => [
      P("ab", ABRUN(f), PI, "abraha", { arms: "pump", walk: (f / FPS) * 11, amp: 1.7, wide: 1, brow: 0.9, mouth: "o", open: 0.8, tilt: 4 * sn(f, 3) }),
      P("r1", add(ABRUN(f), [-1.8, 0, -3.2]), PI, "s1", { arms: "cover", walk: (f / FPS) * 11 + 2, amp: 1.7, wide: 1, brow: 0.9, mouth: "grit" }),
      P("r2", add(ABRUN(f), [1.2, 0, -5.4]), PI, "s4", { arms: "pump", walk: (f / FPS) * 11 + 4, amp: 1.7, wide: 1, brow: 0.9, mouth: "o", open: 0.6 }),
    ],
  },
  { a: 4236, cam: follow(() => ELE, [-5.2, 1.4, -8.6], [-4.3, 1.3, -7.4], [0, 2.0, 0], 44), cast: (f) => [{ k: "e", id: "ele", at: ELE, yaw: 0, pose: eStand(f, { kneel: 1, brow: 0, blink: blinkAt(f, 60), look: 0.2 }) }] },
  { a: 4370, cam: mv([-8, 26, 74], [0, 3, 0], [-3, 11, 50], [0, 3.5, 0], 44) },
  {
    a: 4505,
    cam: (_f, k) => ({ pos: mixV([2, 10.5, 47], [3, 15, 56], k), at: mixV([0, 3.5, 4], [0, 4, 0], k), fov: 44 }),
    cast: (f) => {
      const h = HAM(f);
      const yaw = yawTo(h, KAABA);
      const w = (f / FPS) * 5;
      return [
        P("am", add(h, [-1.0, 0, 0.3]), yaw, "am", { arms: "down", walk: w, amp: 0.8 }),
        P("m1", add(h, [1.0, 0, 0.6]), yaw, "m1", { arms: "down", walk: w + 1, amp: 0.8 }),
        P("kid", add(h, [0, 0, -0.4]), yaw, "kid", { arms: "down", walk: w * 1.3, amp: 1 }),
        P("m2", add(h, [1.4, 0, 2.0]), yaw, "m2", { arms: "down", walk: w + 2, amp: 0.8 }),
        P("m3", add(h, [-1.6, 0, 2.6]), yaw, "m3", { arms: "down", walk: w + 3, amp: 0.8 }),
      ].map((a) => (a.k === "p" ? { ...a, at: on(a.at[0], a.at[2]) } : a));
    },
  },
];
const CUTS = SHOTS.slice(1).map((s) => s.a);
const shotIdx = (f: number) => {
  let i = 0;
  while (i + 1 < SHOTS.length && f >= SHOTS[i + 1].a) i++;
  return i;
};
const END_F = 4925;
const shotAt = (f: number): { def: Def; shot: Shot } => {
  const i = shotIdx(f);
  const def = SHOTS[i];
  const b = i + 1 < SHOTS.length ? SHOTS[i + 1].a : END_F;
  const s = def.cam(f, io(ck(f, def.a, b)));
  // a slow breathing drift so the camera never stands still
  return { def, shot: { ...s, pos: add(s.pos, [sn(f, 47) * 0.02, sn(f, 61) * 0.015, 0]) } };
};

// ------------------------------------------------------------------ light + weather
const stormK = (f: number) => (f < 2880 ? 0 : f < 3979 ? 0.45 * ik(f, 2880, 2990) : 0.45 * (1 - ik(f, 3979, 4090)));
const band = (f: number) => (f < 2880 ? 0 : f < 3979 ? 0.8 * ik(f, 2880, 3000) : 0.8 * (1 - ik(f, 3979, 4090)));

// ------------------------------------------------------------------ 3D world
const ARMY_ON = (f: number) => f < 365 || (f >= 365 && f < 500) || (f >= 891 && f < 1068) || (f >= 2500 && f < 3830);
const World: React.FC<{ f: number }> = ({ f }) => {
  const t = f / FPS;
  const { def, shot } = shotAt(f);
  const place = def.place ?? "valley";
  const L0 = mixLight(TOON_MORNING, TOON_STORM, stormK(f));
  const focus: V3 = shot.at;
  if (place === "sanaa") {
    return (
      <>
        <Atmosphere L={TOON_MORNING} at={[0, 0, -40]} shadow={50} />
        <CameraRig shot={shot} />
        <SanaaTowers night={0} />
        <GoldHall />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -40]} receiveShadow>
          <planeGeometry args={[400, 400]} />
          <meshStandardMaterial color="#e6c896" roughness={1} />
        </mesh>
        <ToonClouds c={[0, 0, -60]} />
        <Dust3D c={[shot.at[0], 1, shot.at[2]]} t={t} r={14} />
        <PostFX focus={focus} range={40} bloom={0.35} saturation={0.3} contrast={0.1} />
      </>
    );
  }
  // army: front rank at z 160 (s1, s2), marching in s2 / s4, the toon test block in s5
  let army: React.ReactNode = null;
  if (ARMY_ON(f)) {
    const s5 = f >= 2807;
    const march = f >= 891 && f < 1068 ? ((f - 891) / FPS) * 1.0 : f >= 2500 && f < 2622 ? ((f - 2500) / FPS) * 1.0 : f < 80 ? 0.001 : 0;
    const z0 = s5 ? 158 : f >= 2500 ? 165 : f >= 891 && f < 1068 ? 163 : 162 + Math.max(0, 80 - f) / FPS * 1.1;
    const g = f - G_FALL;
    const panic = s5 ? (g >= 690 ? io(ck(g, 690, 800)) : g >= 640 ? 0.12 * ck(g, 640, 690) : 0) : 0;
    const near = f >= 3518 && f < 3596 ? 8.5 : f >= 3596 ? 9 : f >= 2807 ? 6 : 9;
    army = <Army3D c={[0, 0, z0]} rows={s5 ? 14 : 16} cols={s5 ? 26 : 28} march={s5 ? 3 : march} t={t} cam={shot.pos} near={near} toon panic={panic} />;
  }
  const inBird = f >= 3045 && f < 3518;
  const flockArrive = f < 2930 ? 0 : f < 3045 ? io(ck(f, 2930, 3045)) : f < 3979 ? 1 : 1 - ik(f, 4236, 4400);
  const flockOn = f >= 2930 && f < 4400;
  const camp = f >= 1271 && f < 2232;
  return (
    <>
      <Atmosphere L={L0} dark={band(f)} at={[shot.at[0], 0, shot.at[2]]} shadow={70} />
      <CameraRig shot={shot} />
      <MakkahValley smooth />
      <Kaaba3D />
      <MakkahTown />
      <ToonClouds c={[shot.at[0], 0, shot.at[2]]} tint={stormK(f) * 0.75} west={band(f)} />
      {camp && (
        <>
          <WarTent x={CAMP[0]} z={CAMP[2]} t={t} />
          <ConeTents c={[CAMP[0] + 6, 0, CAMP[2] + 16]} n={40} r={30} />
          <mesh position={[DAIS.x, groundH(DAIS.x, DAIS.z) + DAIS.h / 2 - 0.05, DAIS.z]} castShadow receiveShadow>
            <boxGeometry args={[3.4, DAIS.h + 0.1, 2.8]} />
            <meshStandardMaterial color="#b8862e" roughness={0.7} />
          </mesh>
          <Throne3D x={DAIS.x} y={groundH(DAIS.x, DAIS.z) + DAIS.h} z={DAIS.z + 0.6} rot={Math.PI} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-24.02, Math.max(groundH(-25.4, 215), groundH(-22.6, 215), groundH(-25.4, 219), groundH(-22.6, 219), groundH(-24, 217)) + 0.03, 217]} receiveShadow>
            <planeGeometry args={[3.0, 4.2]} />
            <meshStandardMaterial color="#9a2a24" roughness={0.95} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-24.02, Math.max(groundH(-25.4, 215), groundH(-22.6, 215), groundH(-25.4, 219), groundH(-22.6, 219), groundH(-24, 217)) + 0.035, 217]}>
            <planeGeometry args={[2.5, 3.7]} />
            <meshStandardMaterial color="#e8b84a" roughness={0.9} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-24.02, Math.max(groundH(-25.4, 215), groundH(-22.6, 215), groundH(-25.4, 219), groundH(-22.6, 219), groundH(-24, 217)) + 0.04, 217]}>
            <planeGeometry args={[2.3, 3.5]} />
            <meshStandardMaterial color="#b8342a" roughness={0.95} />
          </mesh>
        </>
      )}
      {army}
      {flockOn && <Flock3D c={inBird ? [0, 40, 172] : f < 3045 ? [-8, 34, 166] : f >= 3979 ? [-30, 40, 120] : [0, 30, 176]} t={t} n={1800} spread={inBird ? 36 : 46} arrive={flockArrive} dive={f >= 3596 && f < 3979 ? 0.25 : 0} scale={f >= 3198 && f < 3300 ? 2.2 : 1.6} />}
      {inBird && <pointLight position={shot.pos} intensity={2.6} distance={6} decay={1} color="#fff0dc" />}
      {f >= 3446 && f < 3518 && <Pebbles3D c={[IMPACT[0] - 2, IMPACT[1], 170]} t0={(546 + G_FALL) / FPS} t={t} dur={3.2} n={380} spread={22} />}
      {f >= 3518 && f < 3596 && <Pebbles3D c={[PB[0] - 3, PB[1], PB[2] - 7]} t0={(600 + G_FALL) / FPS} t={t} dur={3.5} n={160} spread={14} />}
      {f >= 3596 && f < 3830 && <Pebbles3D c={[PB[0] - 4, PB[1], 178]} t0={(680 + G_FALL) / FPS} t={t} dur={5} n={520} spread={30} />}
      {f >= 3596 && f < 3830 && <Dust3D c={[PB[0], PB[1] + 1, 184]} t={t} r={18} n={420} size={0.06} />}
      {f >= 3695 && f < 4125 && <Chaff3D c={[0, 0, 176]} t={t} spread={26} wind={1.2} />}
      {f >= 3695 && f < 4125 && <Dust3D c={[2, 0.8, 176]} t={t} r={22} n={300} size={0.05} />}
      {f >= 4125 && f < 4236 && <Dust3D c={add(ABRUN(f), [0, 0.6, -4])} t={t} r={8} n={220} size={0.05} />}
      {(f < 1068 || (f >= 1150 && f < 1271)) && <Dust3D c={[shot.at[0], 0.8, shot.at[2]]} t={t} r={10} n={120} size={0.035} />}
      <PostFX focus={focus} range={f >= 3045 && f < 3446 ? 0.8 : 30} bloom={0.4} saturation={0.32} contrast={0.12} />
    </>
  );
};

// ------------------------------------------------------------------ 2D layer
const SHADOW = "#2a1a0a";
const Cut: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  const { def, shot } = shotAt(f);
  const cam = shotCamera(shot, W, HH);
  const place = def.place ?? "valley";
  const acts = (def.cast ? def.cast(f, ctx) : [])
    .map((a) => ({ a, p: project(cam, a.at, W, HH) }))
    .filter(({ a, p }) => p.inFront && Math.hypot(a.at[0] - shot.pos[0], a.at[1] - shot.pos[1], a.at[2] - shot.pos[2]) > (a.k === "b" ? 0.25 : 0.7))
    .sort((x, y) => y.p.dist - x.p.dist);
  const g = f - G_FALL;
  const inFall = f >= 3405 && f < 3596;
  const imp = project(cam, IMPACT, W, HH);
  const pebNow = inFall && g >= REL && g <= HIT ? project(cam, peb(g), W, HH) : null;
  const pebPrev = inFall && g >= REL && g <= HIT ? project(cam, peb(Math.max(REL, g - 3)), W, HH) : null;
  const pebR = pebNow ? Math.max(8, Math.min(160, pebNow.pxPerM * 0.04)) : 0;
  const fall = f >= 3462 && f < 3518 ? io(ck(f, 3462, 3478)) : 0;
  // debris left on the plain after the storm (helmets, spears)
  const debris = f >= 3830 && f < 4125 ? [[-1.5, 176, 0.3], [1.8, 178.5, 1.6], [4.2, 174.5, 2.4], [-3.4, 179.5, 0.9], [2.6, 172.5, 2.1], [0.2, 181, 1.2]] : [];
  return (
    <svg width={W} height={HH} viewBox={`0 0 ${W} ${HH}`} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <radialGradient id="hs-vig" cx="0.5" cy="0.5" r="0.78">
          <stop offset="0.62" stopColor="#000" stopOpacity={0} />
          <stop offset="1" stopColor="#1a0c00" stopOpacity={0.26} />
        </radialGradient>
      </defs>
      {debris.map(([x, z, r], i) => {
        const p = project(cam, on(x, z), W, HH);
        if (!p.inFront) return null;
        const s = p.pxPerM;
        return (
          <g key={`d${i}`} transform={`translate(${p.x} ${p.y}) rotate(${r * 40})`}>
            <line x1={-0.9 * s} y1={0} x2={0.9 * s} y2={-0.05 * s} stroke="#1c1510" strokeWidth={Math.max(2, s * 0.06)} strokeLinecap="round" />
            <line x1={-0.9 * s} y1={0} x2={0.9 * s} y2={-0.05 * s} stroke="#8a5a30" strokeWidth={Math.max(1, s * 0.03)} strokeLinecap="round" />
            <path d={`M${-0.22 * s} ${-0.02 * s} A ${0.22 * s} ${0.2 * s} 0 0 1 ${0.22 * s} ${-0.02 * s} Z`} transform={`translate(${0.5 * s} 0)`} fill="#b8843a" stroke="#1c1510" strokeWidth={Math.max(1.5, s * 0.03)} />
          </g>
        );
      })}
      {acts.map(({ a, p }) => {
        if (a.k === "e") {
          const nose = project(cam, add(a.at, [-Math.sin(a.yaw) * 2, 0, -Math.cos(a.yaw) * 2]), W, HH);
          const v = elephantView(shot.pos, a.at, a.yaw, nose.x - p.x);
          return <ToonElephant key={a.id} x={p.x} y={p.y} s={p.pxPerM} pose={{ ...a.pose, view: v.view, flip: v.flip }} />;
        }
        if (a.k === "c") {
          const fx = -Math.sin(a.yaw), fz = -Math.cos(a.yaw);
          const cx = shot.pos[0] - a.at[0], cz = shot.pos[2] - a.at[2];
          const c = (fx * cx + fz * cz) / (Math.hypot(cx, cz) || 1);
          const head = project(cam, add(a.at, [fx * 2, 0, fz * 2]), W, HH);
          const view = c > 0.35 ? "3q" : c < -0.82 ? "back" : "side";
          return (
            <g key={a.id}>
              <ellipse cx={p.x} cy={p.y} rx={p.pxPerM * 1.3} ry={p.pxPerM * 0.18} fill={SHADOW} opacity={0.18} />
              <ToonCamel x={p.x} y={p.y} s={p.pxPerM} pose={{ ...a.pose, view, flip: head.x < p.x }} />
            </g>
          );
        }
        if (a.k === "b") {
          const ahead = project(cam, add(a.at, [0.3, 0, 0]), W, HH);
          return <ToonBird key={a.id} x={p.x} y={p.y} s={p.pxPerM / 5.3} t={f / FPS} flip={ahead.x < p.x} released={a.released} />;
        }
        if (a.k === "r") {
          const q0 = project(cam, a.p0, W, HH), q1 = project(cam, a.p1, W, HH);
          const w = Math.max(2, q0.pxPerM * 0.035);
          const sag = Math.hypot(q1.x - q0.x, q1.y - q0.y) * 0.06;
          const d = `M${q0.x} ${q0.y} Q${(q0.x + q1.x) / 2} ${(q0.y + q1.y) / 2 + sag} ${q1.x} ${q1.y}`;
          return (
            <g key={a.id}>
              <path d={d} stroke="#1c1510" strokeWidth={w + 3} fill="none" strokeLinecap="round" />
              <path d={d} stroke="#c8a060" strokeWidth={w} fill="none" strokeLinecap="round" />
            </g>
          );
        }
        const h = HT[a.look] ?? 1.75;
        const sitK = a.sit ?? 0;
        const drop = sitK * (h * (1.27 / GOL_UNITS) - 0.12);
        const head = project(cam, add(a.at, [0, (h * GOL_HEAD_Y) / GOL_UNITS - drop, 0]), W, HH);
        const s = (head.pxPerM * h) / GOL_UNITS;
        if (s < 1) return null;
        const fx = -Math.sin(a.yaw), fz = -Math.cos(a.yaw);
        const cx = shot.pos[0] - a.at[0], cz = shot.pos[2] - a.at[2];
        const c = (fx * cx + fz * cz) / (Math.hypot(cx, cz) || 1);
        const ahead = project(cam, add(a.at, [fx, 0, fz]), W, HH);
        const view = a.pose.view ?? (c > 0.8 ? "front" : c > 0.3 ? "3q" : c > -0.75 ? "side" : "back");
        const flip = ahead.x < p.x;
        const pose: GolPose = { ...a.pose, view, flip };
        const look = LK[a.look];
        const sitting = sitK > 0.5;
        const clipId = `hs-clip-${a.id}`;
        const hipY = head.y + GOL_HEAD_Y * s - 1.27 * s;
        const gy = Math.max(0.28, (p.y - hipY) / s);
        const d = flip ? -1 : 1;
        const lap =
          view === "side"
            ? `M${-0.5 * d} -0.3 C${0.4 * d} -0.45 ${1.3 * d} -0.3 ${1.5 * d} ${gy * 0.5} C${1.55 * d} ${gy} ${1.2 * d} ${gy} ${1.0 * d} ${gy} L${-0.65 * d} ${gy} C${-0.8 * d} ${gy * 0.5} ${-0.72 * d} -0.05 ${-0.5 * d} -0.3 Z`
            : `M-0.62 -0.3 C-1.25 -0.25 -1.55 ${gy * 0.4} -1.4 ${gy} L1.4 ${gy} C1.55 ${gy * 0.4} 1.25 -0.25 0.62 -0.3 Z`;
        const lapX = view === "3q" ? 0.85 : 1;
        const lapDx = view === "3q" ? 0.2 * d : 0;
        return (
          <g key={a.id}>
            <ellipse cx={p.x} cy={p.y} rx={s * (sitting ? 1.5 : 0.75)} ry={s * (sitting ? 0.3 : 0.18)} fill={SHADOW} opacity={0.22} />
            {sitting && (
              <defs>
                <clipPath id={clipId}>
                  <rect x={0} y={0} width={W} height={hipY + 0.12 * s} />
                </clipPath>
              </defs>
            )}
            <g clipPath={sitting ? `url(#${clipId})` : undefined}>
              <GolSir x={head.x} y={head.y + GOL_HEAD_Y * s} s={s} look={look} pose={pose} />
            </g>
            {sitting && (
              <g transform={`translate(${head.x + lapDx * s} ${hipY}) scale(${s * lapX} ${s})`}>
                <path d={lap} fill={look.tunic} stroke="#1c1510" strokeWidth={0.09} strokeLinejoin="round" />
                <path d={view === "side" ? `M${-0.55 * d} ${gy - 0.12} L${1.1 * d} ${gy - 0.12}` : `M-1.25 ${gy - 0.12} L1.25 ${gy - 0.12}`} stroke={look.trim} strokeWidth={0.1} fill="none" />
                {view !== "back" &&
                  (view === "side" ? [1.15 * d] : [-0.38, 0.38]).map((x, i) => <ellipse key={i} cx={x} cy={gy - 0.06} rx={0.28} ry={0.13} fill="#6a3a1e" stroke="#1c1510" strokeWidth={0.06} />)}
              </g>
            )}
          </g>
        );
      })}
      {/* the hero pebble: impact dust, helmet, spear */}
      {f >= 3518 && f < 3596 && <ToonDust x={imp.x} y={imp.y} r={imp.pxPerM * 1.5} k={(g - HIT) / 48} seed={3} />}
      {f >= 3518 + 34 && f < 3596 && (() => {
        const hk = io(ck(g, 646, 686));
        const hp = project(cam, add(IMPACT, [0.4 * hk, 0.12, 0.9 * hk]), W, HH);
        const sa = project(cam, add(IMPACT, [-0.6, 0.03, -0.35]), W, HH), sb = project(cam, add(IMPACT, [1.1, 0.03, 0.25]), W, HH);
        return (
          <g>
            <g opacity={io(ck(g, 650, 668))}>
              <line x1={sa.x} y1={sa.y} x2={sb.x} y2={sb.y} stroke="#1c1510" strokeWidth={Math.max(4, sa.pxPerM * 0.06)} strokeLinecap="round" />
              <line x1={sa.x} y1={sa.y} x2={sb.x} y2={sb.y} stroke="#8a5a30" strokeWidth={Math.max(2, sa.pxPerM * 0.03)} strokeLinecap="round" />
            </g>
            <g transform={`translate(${hp.x} ${hp.y}) rotate(${(g - 646) * 9}) scale(${hp.pxPerM * 0.2})`}>
              <path d="M-1 0.2 A 1 1 0 0 1 1 0.2 Z" fill="#b8843a" stroke="#1c1510" strokeWidth={0.12} />
              <rect x={-1.08} y={0.1} width={2.16} height={0.24} rx={0.1} fill="#7a4e20" stroke="#1c1510" strokeWidth={0.08} />
            </g>
          </g>
        );
      })()}
      {pebNow && pebPrev && pebNow.inFront && (
        <g>
          {(() => {
            const dx = pebPrev.x - pebNow.x, dy = pebPrev.y - pebNow.y, d = Math.hypot(dx, dy) || 1;
            const len = Math.min(pebR * 9, d * 3 + (f < 3518 ? pebR * 2 : 80)) * ck(g, REL + 2, REL + 12);
            const ux = dx / d, uy = f < 3518 ? dy / d : -1, nx = -uy, ny = ux;
            const tx = pebNow.x + (f < 3518 ? ux : 0) * len, ty = pebNow.y + uy * len;
            return <path d={`M${pebNow.x + nx * pebR * 0.9} ${pebNow.y + ny * pebR * 0.9} L${tx} ${ty} L${pebNow.x - nx * pebR * 0.9} ${pebNow.y - ny * pebR * 0.9} Z`} fill="#fff3dc" opacity={0.65} />;
          })()}
          <ellipse cx={pebNow.x} cy={pebNow.y} rx={pebR} ry={pebR * 0.85} fill="#8c5636" stroke="#1c1510" strokeWidth={Math.max(2.5, pebR * 0.09)} />
          <circle cx={pebNow.x - pebR * 0.3} cy={pebNow.y - pebR * 0.35} r={pebR * 0.25} fill="#c8946a" />
        </g>
      )}
      {g >= HIT && g < HIT + 5 && <circle cx={imp.x} cy={imp.y - 20} r={40 + (g - HIT) * 50} fill="#fff6dc" opacity={0.55 * (1 - (g - HIT) / 5)} />}
      {fall > 0 &&
        Array.from({ length: 16 }, (_, i) => {
          const x = ((i * 137.5 + 40) % W) + Math.sin(i * 3.1) * 30;
          const y0 = ((((f * 70 + i * 260) % (HH + 600)) + HH + 600) % (HH + 600)) - 300;
          return <line key={`sl${i}`} x1={x} y1={HH - y0} x2={x} y2={HH - y0 + 220 + (i % 3) * 80} stroke="#fff" strokeOpacity={0.22 * fall} strokeWidth={4 + (i % 3) * 2} strokeLinecap="round" />;
        })}
      <rect width={W} height={HH} fill="url(#hs-vig)" />
    </svg>
  );
};

const Picture: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  const near = CUTS.reduce((m, c) => Math.min(m, Math.abs(f - c)), 99);
  const dip = near < 5 ? (1 - near / 5) * 0.45 : 0;
  return (
    <>
      <Cut f={f} ctx={ctx} />
      {dip > 0 && <AbsoluteFill style={{ background: "#120a04", opacity: dip }} />}
    </>
  );
};

// ------------------------------------------------------------------ overlay: title, end line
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
const END = LN("s6-anjaam", 2, 128);
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const t0 = A("s2-abraha"), t1 = t0 + 105;
  return (
    <AbsoluteFill>
      {f >= t0 && f < t1 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 210, opacity: interpolate(f, [t0, t0 + 10, t1 - 12, t1], [0, 1, 1, 0]) }}>
          <div style={{ ...textStyle(110), maxWidth: 980, lineHeight: 1.05 }}>{tr(lang, { ur: "Haathi Jo Ruk Gaya", en: "The Elephant That Stopped" })}</div>
          <div style={{ ...textStyle(44), color: "#fff2d0", marginTop: 16 }}>{tr(lang, { ur: "Surah Al-Feel ki kahani", en: "The story of Surah Al-Fil" })}</div>
        </AbsoluteFill>
      )}
      {f >= END && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 230, opacity: Math.min(1, (f - END) / 12) }}>
          <div style={{ ...textStyle(92), maxWidth: 960, lineHeight: 1.1 }}>{tr(lang, { ur: "Is Ghar ka bhi ek Maalik hai.", en: "This House has its own Lord." })}</div>
          <div style={{ fontFamily: "Inter, 'DejaVu Sans', sans-serif", fontWeight: 700, fontSize: 32, color: "rgba(255,248,230,0.95)", marginTop: 18, textShadow: "0 2px 8px rgba(0,0,0,0.75)" }}>Quran 105 · Sahih Muslim 1355</div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (real CC0 recordings; none under the qari block)
const sx = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const Q0 = LN("s5-parinde", 1) - 8; // the qari block starts: every sound has stopped
const SFX: FilmVisuals["sfx"] = [
  sx("chain-jingle.mp3", 0, 0.4, 100),
  sx("army-march.mp3", 0, 0.3, 90),
  sx("war-drums.mp3", 0, 0.2, 84),
  sx("sand-thud.mp3", 128, 0.5),
  sx("crowd-murmur.mp3", 141, 0.2, 262),
  sx("elephant-trumpet.mp3", 232, 0.3),
  sx("chain-jingle.mp3", 262, 0.3, 310),
  sx("sand-thud.mp3", 342, 0.5),
  sx("crowd-gasps.mp3", 346, 0.25),
  sx("breeze.mp3", 500, 0.25, 700),
  sx("camel.mp3", 640, 0.22),
  sx("step-sand.mp3", 600, 0.22, 700),
  sx("storm-wind.mp3", 700, 0.1, 800),
  sx("heartbeat-slow.mp3", 800, 0.22, 891),
  sx("army-march.mp3", 891, 0.4, 1068),
  sx("war-drums.mp3", 891, 0.25, 1068),
  sx("elephant-trumpet.mp3", 1014, 0.45),
  sx("camel.mp3", 1075, 0.3),
  sx("goat.mp3", 1100, 0.12),
  sx("hooves.mp3", 1150, 0.35, 1271),
  sx("camel.mp3", 1200, 0.3),
  sx("step-sand.mp3", 1271, 0.28, 1430),
  sx("tent-flap.mp3", 1440, 0.35),
  sx("cloth.mp3", 1494, 0.3),
  sx("breeze.mp3", 1537, 0.15, 1790),
  sx("heartbeat-slow.mp3", 1790, 0.2, 1849),
  sx("breeze.mp3", 1980, 0.15, 2232),
  sx("crowd-murmur.mp3", 2232, 0.12, 2391),
  sx("step-sand.mp3", 2391, 0.3, 2500),
  sx("army-march.mp3", 2500, 0.4, 2620),
  sx("war-drums.mp3", 2500, 0.25, 2620),
  sx("chain-jingle.mp3", 2500, 0.3, 2630),
  sx("sand-thud.mp3", 2662, 0.5),
  sx("crowd-gasps.mp3", 2666, 0.25),
  sx("stick-tap.mp3", 2706, 0.35, 2800),
  sx("crowd-angry.mp3", 2700, 0.22, 2807),
  sx("storm-wind.mp3", 2860, 0.18, Q0),
  sx("crowd-gasps.mp3", 2905, 0.3),
  sx("flock.mp3", 2960, 0.38, Q0),
  sx("wings.mp3", 3045, 0.45, Q0),
  sx("breeze.mp3", 3979, 0.3, 4125),
  sx("step-sand.mp3", 4125, 0.35, 4236),
  sx("crowd-angry.mp3", 4125, 0.12, 4236),
  sx("birds.mp3", 4236, 0.25, 4505),
  sx("crowd-murmur.mp3", 4370, 0.12, 4505),
  sx("breeze.mp3", 4505, 0.25),
];

// ------------------------------------------------------------------ frame check info
const inspect = (f: number, ctx: SceneCtx): FrameInfo | null => {
  const { def, shot } = shotAt(f);
  const acts = def.cast ? def.cast(f, ctx) : [];
  return {
    closeUp: (shot.fov ?? 42) < 39,
    shot: { pos: shot.pos, at: shot.at, fov: shot.fov },
    actors: acts.filter((a) => a.k === "p").map((a) => ({ key: a.id, at: a.at, h: HT[(a as { look: string }).look] ?? 1.75, face: [-Math.sin(a.k === "p" ? a.yaw : 0), 0, -Math.cos(a.k === "p" ? a.yaw : 0)] as [number, number, number] })),
  };
};

// ------------------------------------------------------------------ scenes
const scene = (id: Sid): SceneVisual => ({
  nominal: [A(id), B(id)],
  beats: [0, 1, 2, 3, 4, 5, 6].map((i) => L[`${id}#${i}`]).filter((x): x is number => x !== undefined),
  world: (f) => <World f={f} />,
  render: (f, ctx) => <Picture f={f} ctx={ctx} />,
});

export const haathiShortVisuals: FilmVisuals = {
  scenes: Object.fromEntries(SIDS.map((id) => [id, scene(id)])),
  ambience: { file: "sfx/real/desert-bed.mp3", volume: 0.16 },
  sfx: SFX,
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
  inspect,
};
