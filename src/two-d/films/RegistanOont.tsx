// Registan ka Oont (Short, 9:16, Gol-Sir Toon style): Sahih Muslim 2747. A traveller loses his camel (food + water)
// in a waterless desert, lies down in the shade without hope, wakes to find it standing before him, grabs its
// nose-rope and in his joy says "O Allah, You are my servant and I am Your Lord". Allah is happier with His servant's
// repentance than him.
// Look (new for this film, LOOKS-LOG): a toon dune sea (Dunes3D) under a white-hot noon sky, one umbrella acacia whose
// shadow pool is the only shade, turning gold + pink at the end; the musafir (indigo robe, saffron turban + scarf,
// curly short beard); the ToonCamel reused with a dark rust coat, red blanket, saddle bags, water skin, brass bell
// and a red nose-rope (the transition object).
// Structure: flash-forward + replay: the hook is the rope grab cut before his words; the same shot plays again in s5.
// Islamic rules: no Prophet / angel on screen; the musafir is the parable's man (not a Companion) and speaks only
// his words from the Hadith; the narrator says right after that it was a slip of the tongue out of joy.
// Shots 3-5 s, a short soft dip between shots, the camera always moves (owner 2026-12-04).

import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type FrameInfo, type SceneCtx, type SceneVisual } from "../film/types";
import { VH, VW } from "../kit";
import { GOL_HEAD_Y, GOL_UNITS, GolSir, type GolLook, type GolPose } from "../library/GolSir";
import { camelNose, ToonCamel, type CamelPose } from "../library/ToonCamel";
import { CameraRig, mixV, PostFX, project, shotCamera, type Shot, type V3 } from "../../three-d/library/World3D";
import { Atmosphere, Dust3D, mixLight } from "../../three-d/library/Feel3D";
import { ToonClouds } from "../../three-d/library/Toon3D";
import { Acacia3D, DesertBits, Dunes3D, groundH, on, SandWind3D, TOON_GOLDEN, TOON_NOON } from "../../three-d/library/Dunes3D";
import { L, R } from "./RegistanOontClock";

const W = VW;
const HH = VH;
const FPS = 30;
type Sid = keyof typeof R;
const SIDS = Object.keys(R) as Sid[];
const A = (id: Sid) => R[id][0];
const B = (id: Sid) => R[id][1];
const LN = (id: Sid, i: number, d = 0) => (L[`${id}#${i}`] ?? A(id)) + d;
// a line's length = to the next line start (or the scene end)
const LEN = (id: Sid, i: number) => (L[`${id}#${i + 1}`] ?? B(id)) - LN(id, i);
/** frame at fraction k of line i */
const T = (id: Sid, i: number, k: number) => Math.round(LN(id, i) + k * LEN(id, i));

const cl = (v: number) => Math.max(0, Math.min(1, v));
const ck = (f: number, a: number, b: number) => cl((f - a) / Math.max(1, b - a));
const io = (k: number) => k * k * (3 - 2 * k);
const ik = (f: number, a: number, b: number) => io(ck(f, a, b));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sn = (f: number, p: number, ph = 0) => Math.sin(f / p + ph);
const blinkAt = (f: number, every: number, ph = 0) => cl(1 - Math.abs(((f + ph) % every) - 3) / 3);
const PI = Math.PI;
/** yaw that faces from a to b (0 = towards -z) */
const yawTo = (a: V3, b: V3) => Math.atan2(-(b[0] - a[0]), -(b[2] - a[2]));
const fwd = (yaw: number): V3 => [-Math.sin(yaw), 0, -Math.cos(yaw)];
const scl = (v: V3, k: number): V3 => [v[0] * k, v[1] * k, v[2] * k];

// ------------------------------------------------------------------ the musafir (new look) + camel
const LK: Record<string, GolLook> = {
  musafir: { skin: "#b07a50", tunic: "#3c4a8c", trim: "#f0b030", belt: "#7a3a1c", gear: "turban", gearCol: "#f0a838", flap: "#f0a838", beard: "#2a1a12" },
};
const HM = 1.76;
const CAMEL: Omit<CamelPose, "view" | "flip"> = { coat: "#b06a3e", blanket: "#c8302a", load: true, rope: "#d8342c" };

type PPose = Omit<GolPose, "view" | "flip"> & { view?: GolPose["view"] };
type Act =
  | { k: "p"; id: string; at: V3; yaw: number; pose: PPose; sit?: number; lie?: number; tears?: number; grab?: V3 }
  | { k: "c"; id: string; at: V3; yaw: number; pose: Omit<CamelPose, "view" | "flip">; ropeTo?: V3 };
const P = (at: V3, yaw: number, pose: PPose, more: Partial<Extract<Act, { k: "p" }>> = {}): Act => ({ k: "p", id: "m", at, yaw, pose, ...more });
const Cm = (at: V3, yaw: number, pose: Partial<CamelPose> = {}, ropeTo?: V3): Act => ({ k: "c", id: "camel", at, yaw, pose: { ...CAMEL, ...pose }, ropeTo });
const talkPose = (t: number): Pick<GolPose, "mouth" | "open"> => (t > 0.12 ? { mouth: "o", open: 0.25 + 0.6 * t } : { mouth: "flat" });
const camelWalk = (f: number, sp = 1): Partial<CamelPose> => ({ walk: (f / FPS) * 3.2 * sp, amp: sp, t: f / FPS, blink: blinkAt(f, 83) });
const camelStand = (f: number, graze = 0): Partial<CamelPose> => ({ t: f / FPS, blink: blinkAt(f, 83, 20), graze });
/** the hand of a side-view "reach" pose, in the world */
const reachHand = (at: V3, yaw: number): V3 => add(add(at, scl(fwd(yaw), (1.19 * HM) / GOL_UNITS)), [0, (2.57 * HM) / GOL_UNITS, 0]);
const noseOf = (at: V3, yaw: number, graze: number): V3 => {
  const [nx, ny] = camelNose({ graze });
  return add(add(at, scl(fwd(yaw), nx)), [0, -ny, 0]);
};

// ------------------------------------------------------------------ places
const TREE = on(0, 0);
const MS = on(0.4, 0.8); // the musafir stands by the tree (hook + s5)
const MS_YAW = -PI / 2; // faces +x
const CR = on(3.0, 0.8); // the camel came back, facing him
const CR_YAW = PI / 2;
const ML = on(-1.1, 1.2); // he lies here (head towards -x)
const HAND = reachHand(MS, MS_YAW);
const NOSE = noseOf(CR, CR_YAW, 1);
// the ride: a valley floor between the big dunes
const RZ = -60;
const RIDE = (f: number): V3 => on(-40 + ((f - A("s2-registan")) / FPS) * 1.25, RZ);
// s3: he got down to look out; the camel grazed behind him
const M3 = on(22, -58);
const C3 = on(20.0, -57.6);
const HORIZON: V3 = [60, 6, -150];
// s3b: he runs up the big dune
const RUN0 = on(42, 6);
const CREST = on(49, 19);
const RUN = (f: number): V3 => {
  const k = ck(f, T("s3-gaayab", 1, 0), T("s3-gaayab", 1, 0.55));
  return on(lerp(RUN0[0], CREST[0], k), lerp(RUN0[2], CREST[2], k));
};
// s4: he staggers to the tree
const WALK0 = on(-8, 7);
const STAG = (f: number): V3 => {
  const k = ck(f, LN("s4-ped", 0), T("s4-ped", 0, 0.62));
  return on(lerp(WALK0[0], ML[0] - 0.4, k), lerp(WALK0[2], ML[2] + 0.4, k));
};
// s6: they walk off together towards the low sun (-x, +z)
const OFF = (f: number): V3 => {
  const t = Math.max(0, (f - T("s6-tauba", 0, 0.45)) / FPS);
  return on(MS[0] - 1.0 - t * 0.9, MS[2] + 0.6 + t * 0.7);
};
const OFF_YAW = yawTo([0, 0, 0], [-0.9, 0, 0.7]);

// ------------------------------------------------------------------ shots
type Def = { a: number; cam: (f: number, k: number) => Shot; cast?: (f: number, ctx: SceneCtx) => Act[]; prints?: boolean };
const mv =
  (p0: V3, t0: V3, p1: V3, t1: V3 = t0, fov0 = 42, fov1 = fov0) =>
  (_f: number, k: number): Shot => ({ pos: mixV(p0, p1, k), at: mixV(t0, t1, k), fov: lerp(fov0, fov1, k) });
const follow =
  (base: (f: number) => V3, d0: V3, d1: V3, t0: V3, t1: V3 = t0, fov0 = 42, fov1 = fov0) =>
  (f: number, k: number): Shot => ({ pos: add(base(f), mixV(d0, d1, k)), at: add(base(f), mixV(t0, t1, k)), fov: lerp(fov0, fov1, k) });

const HEAD = (at: V3, h = HM): V3 => add(at, [0, (h * GOL_HEAD_Y) / GOL_UNITS, 0]);

/** the rope-grab shot (hook and its replay): g = frames since the shot started */
const grabCast = (f: number, g: number, ctx: SceneCtx, replay: boolean): Act[] => {
  const grabbed = g > 26;
  const joy = ik(g, 30, 52);
  return [
    Cm(CR, CR_YAW, { ...camelStand(f, 1), ropeDown: !grabbed }),
    P(MS, MS_YAW, {
      arms: g > 12 ? "reach" : "down",
      lean: lerp(4, 12, ik(g, 8, 26)),
      brow: lerp(0.4, 1, joy),
      wide: 0.5 * joy,
      ...(replay ? { mouth: g > 34 ? "smile" : "o", open: 0.5 } : g > 40 ? { mouth: "o", open: 0.4 + 0.5 * joy } : { mouth: "o", open: 0.25 }),
      headUp: 0.1 * joy,
      blink: grabbed ? 0 : blinkAt(f, 60),
      lookX: 0.4,
      tilt: 3 * sn(f, 9) * joy,
    }, { grab: grabbed ? NOSE : undefined }),
  ];
};
const GRAB_CAM = (g0: number) => (f: number): Shot => {
  const k = ik(f, g0, g0 + 110);
  return { pos: mixV([1.25, 1.2, 7.4], [0.95, 1.25, 5.4], k), at: mixV([1.25, 1.15, 0.8], [0.9, 1.2, 0.8], k), fov: lerp(40, 36, k) };
};

const S1 = 0;
const S5 = LN("s5-jumla", 0) - 4;
const SHOTS: Def[] = [
  // 1. hook: the hand reaches for the red rope, grabs it
  { a: S1, cam: (f) => GRAB_CAM(S1)(f), cast: (f, ctx) => grabCast(f, f - S1, ctx, false) },
  // 2. hook: his face, arms flying up, mouth opening... cut before the words
  {
    a: T("s1-hook", 0, 0.42),
    cam: mv([2.5, 1.15, 2.6], HEAD(MS, HM - 0.12), [1.85, 1.2, 2.05], HEAD(MS, HM - 0.05), 34, 30),
    cast: (f) => {
      const a = T("s1-hook", 0, 0.42);
      const u = ik(f, a + 10, a + 40);
      return [
        Cm(CR, CR_YAW, { ...camelStand(f, 0.6), ropeDown: false }),
        P(MS, yawTo(MS, [2.5, 0, 2.6]) * 0.35 + MS_YAW * 0.65, { arms: u > 0.4 ? "up" : "reach", brow: 1, wide: 0.6, mouth: "o", open: lerp(0.3, 0.95, u), headUp: 0.35 * u, blink: 0, lookY: -0.4 * u, lean: -6 * u }, { tears: u }),
      ];
    },
  },
  // 3. a burning desert: crane down to a tiny rider in the dune valley
  {
    a: A("s2-registan"),
    cam: (f, k) => {
      const r = RIDE(f);
      return { pos: add(r, mixV([-24, 16, 42], [-10, 4.5, 17], k)), at: add(r, mixV([4, 3, -10], [1, 1.8, 0], k)), fov: lerp(46, 40, k) };
    },
    cast: (f) => [Cm(RIDE(f), -PI / 2, camelWalk(f)), P(add(RIDE(f), [0.12, 1.8, 0]), -PI / 2, { arms: "down", brow: 0.5, mouth: "flat", blink: blinkAt(f, 70), lookY: 0.2 }, { sit: 1 })],
  },
  // 4. follow the load: water skin + bell swinging, then up to his squinting face
  {
    a: LN("s2-registan", 1),
    cam: follow(RIDE, [-1.2, 1.7, 6.2], [2.4, 2.8, 6.8], [-0.4, 1.6, 0], [0.2, 2.5, 0], 36, 36),
    cast: (f) => [Cm(RIDE(f), -PI / 2, camelWalk(f)), P(add(RIDE(f), [0.12, 1.8, 0]), -PI / 2, { arms: "down", brow: 0.6, mouth: "frown", blink: 0.45 + 0.2 * blinkAt(f, 50), tilt: 2 * sn(f, 13), lookY: -0.2 }, { sit: 1 })],
  },
  // 5. he looks out over the sand... the camera pans with his eyes... and back: the camel is gone
  {
    a: LN("s3-gaayab", 0),
    cam: (f) => {
      const a = LN("s3-gaayab", 0);
      const out = ik(f, a + 4, a + 34) * (1 - ik(f, a + 46, a + 66));
      const mid = mixV(M3, C3, 0.5);
      const base: V3 = add(mid, [-0.8, 1.7, 7.6]);
      return { pos: add(base, [0, 0, -0.8 * ik(f, a, a + 90)]), at: mixV(add(mid, [0, 1.2, 0]), HORIZON, out * 0.45), fov: 40 };
    },
    cast: (f) => {
      const a = LN("s3-gaayab", 0);
      const turned = f > a + 62;
      const acts: Act[] = [P(M3, turned ? yawTo(M3, add(M3, [-2.3, 0, 6.2])) : yawTo(M3, HORIZON), { arms: "down", brow: turned ? 1 : 0.4, wide: turned ? 1 : 0, mouth: turned ? "o" : "flat", open: 0.5, recoil: turned ? 0.3 * (1 - ik(f, a + 62, a + 80)) : 0, blink: turned ? 0 : blinkAt(f, 60), lookX: turned ? 0.3 * sn(f, 6) : 0 })];
      if (f < a + 48) acts.push(Cm(C3, -PI / 2 - 0.4, camelStand(f, 1)));
      return acts;
    },
    prints: true,
  },
  // 6. low angle: he runs up the big dune towards us
  {
    a: LN("s3-gaayab", 1),
    cam: (f, k) => ({ pos: add(CREST, [0.6, 0.55, 3.2]), at: add(RUN(f), [0, 1.0, 0]), fov: lerp(44, 40, k) }),
    cast: (f) => [P(RUN(f), yawTo(RUN0, CREST), { arms: "down", walk: (f / FPS) * 9, amp: 1.7, brow: 1, wide: 0.6, mouth: "o", open: 0.5, lean: 10 })],
  },
  // 7. top-down crane: alone on the crest in a sea of sand
  {
    a: T("s3-gaayab", 1, 0.55),
    cam: (_f, k) => ({ pos: add(CREST, mixV([1.2, 6, 4], [4, 15, 13], k)), at: add(CREST, mixV([0, 0.4, 0], [1, -2.5, 3], k)), fov: 44 }),
    cast: (f) => [P(CREST, sn(f, 14) * 2.2, { arms: "down", brow: 1, wide: 0.4, mouth: "frown", headUp: 0.5, blink: blinkAt(f, 50) })],
  },
  // 8. the lone tree: he staggers into its shadow
  {
    a: LN("s4-ped", 0),
    cam: (f, k) => ({ pos: mixV([-1.5, 1.0, 11], [-1.8, 1.25, 8.6], k), at: add(STAG(f), [0, 1.3, -1]), fov: 42 }),
    cast: (f) => [P(STAG(f), yawTo(WALK0, ML), { arms: "down", walk: (f / FPS) * 4, amp: 0.6, lean: 16, brow: 0.9, mouth: "frown", blink: 0.5 + 0.4 * blinkAt(f, 30), headUp: -0.1 })],
  },
  // 9. lying in the shade, eyes closing
  {
    a: T("s4-ped", 0, 0.62),
    cam: mv(add(ML, [-0.7, 3.6, 1.8]), add(ML, [-0.95, 0.1, 0]), add(ML, [-0.9, 3.1, 1.4]), add(ML, [-1.05, 0.1, 0]), 44, 40),
    cast: (f) => [P(ML, PI / 2, { view: "3q", arms: "down", brow: 0.8, mouth: "frown", blink: ik(f, T("s4-ped", 0, 0.75), T("s4-ped", 0, 0.95)) }, { lie: 1 })],
  },
  // 10. his eyes open
  {
    a: LN("s4-ped", 1),
    cam: mv(add(ML, [-1.2, 2.5, 1.0]), add(ML, [-1.3, 0.15, 0]), add(ML, [-1.25, 2.2, 0.85]), add(ML, [-1.35, 0.15, 0]), 38, 35),
    cast: (f) => {
      const a = LN("s4-ped", 1);
      return [P(ML, PI / 2, { view: "3q", arms: "down", brow: lerp(0.6, 1, ik(f, a + 20, a + 36)), wide: ik(f, a + 22, a + 36), mouth: f > a + 30 ? "o" : "frown", open: 0.4, blink: 1 - ik(f, a + 4, a + 16), lookX: 0.5 }, { lie: 1 })];
    },
  },
  // 11. his view: the camel stands over him in the shade, bell ringing
  {
    a: T("s4-ped", 1, 0.36),
    cam: (_f, k) => ({ pos: add(ML, mixV([0.5, 0.35, 0.6], [0.2, 0.3, 0.9], k)), at: add(CR, [-0.6, 1.8, 0]), fov: lerp(46, 42, k) }),
    cast: (f) => [Cm(CR, yawTo(CR, ML), { ...camelStand(f, 0.15), ropeDown: true })],
  },
  // 12. the hook shot again, now in full
  { a: S5, cam: (f) => GRAB_CAM(S5)(f), cast: (f, ctx) => grabCast(f, f - S5, ctx, true) },
  // 13. low angle: arms to the sky, he shouts his joy
  {
    a: LN("s5-jumla", 1),
    cam: (_f, k) => ({ pos: mixV([3.0, 0.5, 3.8], [2.6, 0.45, 3.2], k), at: add(MS, [0.3, 1.5, 0]), fov: 44 }),
    cast: (f, ctx) => {
      const tk = ctx.talk("musafir");
      return [
        Cm(CR, CR_YAW, { ...camelStand(f, 0.3), ropeDown: false }),
        P(MS, yawTo(MS, [3.0, 0, 3.8]) * 0.5 + MS_YAW * 0.5, { arms: "up", brow: 1, wide: 0.3, ...(tk > 0.12 ? { mouth: "o", open: 0.5 + 0.5 * tk } : { mouth: "smile" }), headUp: 0.55, tilt: 4 * sn(f, 7), blink: 0 }, { tears: 1 }),
      ];
    },
  },
  // 14. close: laughing and crying, the camel nuzzles his shoulder
  {
    a: LN("s5-jumla", 2),
    cam: mv([2.3, 1.25, 2.4], HEAD(MS, HM - 0.15), [1.9, 1.25, 2.0], HEAD(MS, HM - 0.1), 32, 29),
    cast: (f) => [
      Cm(on(2.4, 0.4), CR_YAW, { ...camelStand(f, 0.7), ropeDown: false }),
      P(MS, yawTo(MS, [2.3, 0, 2.4]) * 0.6 + MS_YAW * 0.4, { arms: "down", brow: 0.7, mouth: "smile", tilt: 6 * sn(f, 5), blink: blinkAt(f, 40), headUp: 0.1 * sn(f, 8) }, { tears: 1 }),
    ],
  },
  // 15. crane up over the tree; the noon turns gold
  {
    a: LN("s6-tauba", 0),
    cam: (_f, k) => ({ pos: mixV([4.5, 2.2, 7.5], [16, 30, 34], io(k)), at: mixV(add(MS, [0.8, 1.3, 0]), [0, 2, 0], k), fov: lerp(40, 46, k) }),
    cast: (f) => [Cm(CR, CR_YAW, { ...camelStand(f, 0.8), ropeDown: false }), P(MS, MS_YAW, { arms: "down", mouth: "smile", headUp: 0.3, blink: blinkAt(f, 60) })],
  },
  // 16. they walk together into the low gold sun, long shadows
  {
    a: T("s6-tauba", 0, 0.45),
    cam: (f, k) => {
      const m = OFF(f);
      return { pos: add(m, mixV([7.4, 1.3, 4.8], [8.2, 1.7, 3.4], k)), at: add(m, [0.4, 1.1, -1.2]), fov: 42 };
    },
    cast: (f) => {
      const m = OFF(f);
      const c = add(m, scl(fwd(OFF_YAW), -2.6));
      const h = reachHand(m, OFF_YAW);
      return [Cm(c, OFF_YAW, { ...camelWalk(f, 0.8) }, add(h, [0, -0.25, 0])), P(m, OFF_YAW, { arms: "down", walk: (f / FPS) * 3.6, amp: 0.8, mouth: "smile" })];
    },
  },
  // 17. his face in warm light, the red rope in his hand: "Aur aap…"
  {
    a: LN("s6-tauba", 1),
    cam: mv(add(MS, [1.4, -0.1, 3.4]), HEAD(MS, HM - 0.05), add(MS, [1.1, -0.05, 2.7]), HEAD(MS, HM - 0.02), 34, 30),
    cast: (f) => [Cm(CR, CR_YAW, { ...camelStand(f, 0.5), ropeDown: false }), P(MS, yawTo(MS, add(MS, [1.4, 0, 3.4])) * 0.7 + MS_YAW * 0.3, { arms: "down", brow: 0.3, mouth: "smile", blink: blinkAt(f, 70), tilt: 2 * sn(f, 20), lookX: -0.3 })],
  },
];

const CUTS = SHOTS.slice(1).map((s) => s.a);
const shotIdx = (f: number) => {
  let i = 0;
  while (i + 1 < SHOTS.length && f >= SHOTS[i + 1].a) i++;
  return i;
};
const END_F = B("s6-tauba") + 420;
const shotAt = (f: number): { def: Def; shot: Shot } => {
  const i = shotIdx(f);
  const def = SHOTS[i];
  const b = i + 1 < SHOTS.length ? SHOTS[i + 1].a : END_F;
  const s = def.cam(f, io(ck(f, def.a, b)));
  return { def, shot: { ...s, pos: add(s.pos, [sn(f, 47) * 0.02, sn(f, 61) * 0.015, 0]) } };
};

// ------------------------------------------------------------------ light: noon, then gold from the crane up
const goldK = (f: number) => ik(f, LN("s6-tauba", 0) + 20, T("s6-tauba", 0, 0.6));
const inShade = (f: number) => {
  const i = shotIdx(f);
  return i <= 1 || (i >= 8 && i <= 13) || i === 16;
};

// ------------------------------------------------------------------ 3D world
const World: React.FC<{ f: number }> = ({ f }) => {
  const t = f / FPS;
  const { shot } = shotAt(f);
  const L0 = mixLight(TOON_NOON, TOON_GOLDEN, goldK(f));
  return (
    <>
      <Atmosphere L={L0} at={[shot.at[0], 0, shot.at[2]]} shadow={40} />
      <CameraRig shot={shot} />
      <Dunes3D />
      <DesertBits />
      <Acacia3D x={TREE[0]} z={TREE[2]} t={t} />
      <ToonClouds c={[shot.at[0], 0, shot.at[2]]} n={8} />
      <SandWind3D c={[shot.at[0], 0, shot.at[2]]} t={t} r={16} strength={f >= LN("s3-gaayab", 0) && f < LN("s4-ped", 0) ? 1.2 : 0.5} />
      <Dust3D c={[shot.at[0], 1, shot.at[2]]} t={t} r={10} n={90} size={0.03} color="#fff0d0" />
      <PostFX focus={shot.at} range={30} bloom={0.25} saturation={0.12} contrast={0.12} />
    </>
  );
};

// ------------------------------------------------------------------ 2D layer
const SHADOW = "#3a1e08";
const INK = "#1c1510";
const Cut: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  const { def, shot } = shotAt(f);
  const cam = shotCamera(shot, W, HH);
  const P2 = (v: V3) => project(cam, v, W, HH);
  const acts = (def.cast ? def.cast(f, ctx) : [])
    .map((a) => ({ a, p: P2(a.at) }))
    .filter(({ a, p }) => p.inFront && Math.hypot(a.at[0] - shot.pos[0], a.at[1] - shot.pos[1], a.at[2] - shot.pos[2]) > 0.6)
    .sort((x, y) => y.p.dist - x.p.dist);
  // hoof prints the wind wipes away (s3)
  const a3 = LN("s3-gaayab", 0);
  const prints = def.prints && f > a3 + 46 ? Array.from({ length: 9 }, (_, i) => ({ v: on(C3[0] + 1.2 + i * 1.1, C3[2] - 0.5 - i * 1.6 + (i % 2) * 0.4), o: (1 - ik(f, a3 + 60 + i * 3, a3 + 100 + i * 3)) * 0.55 })) : [];
  const shade = inShade(f) ? 1 : 0;
  return (
    <svg width={W} height={HH} viewBox={`0 0 ${W} ${HH}`} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <radialGradient id="ro-vig" cx="0.5" cy="0.5" r="0.78">
          <stop offset="0.62" stopColor="#000" stopOpacity={0} />
          <stop offset="1" stopColor="#2a1200" stopOpacity={0.24} />
        </radialGradient>
      </defs>
      {prints.map(({ v, o }, i) => {
        const p = P2(v);
        if (!p.inFront || o <= 0) return null;
        return <ellipse key={`h${i}`} cx={p.x} cy={p.y} rx={p.pxPerM * 0.16} ry={p.pxPerM * 0.06} fill="#9a5a2c" opacity={o} />;
      })}
      {acts.map(({ a, p }) => {
        if (a.k === "c") {
          const fx = -Math.sin(a.yaw), fz = -Math.cos(a.yaw);
          const cx = shot.pos[0] - a.at[0], cz = shot.pos[2] - a.at[2];
          const c = (fx * cx + fz * cz) / (Math.hypot(cx, cz) || 1);
          const head = P2(add(a.at, [fx * 2, 0, fz * 2]));
          const view = c > 0.82 ? "front" : c > 0.35 ? "3q" : c < -0.82 ? "back" : "side";
          let rope: React.ReactNode = null;
          if (a.ropeTo) {
            const q0 = P2(add(a.at, [fx * 1.9, 1.75, fz * 1.9])), q1 = P2(a.ropeTo);
            const w = Math.max(2, q1.pxPerM * 0.03);
            const d = `M${q0.x} ${q0.y} Q${(q0.x + q1.x) / 2} ${(q0.y + q1.y) / 2 + Math.hypot(q1.x - q0.x, q1.y - q0.y) * 0.12} ${q1.x} ${q1.y}`;
            rope = (
              <g>
                <path d={d} stroke={INK} strokeWidth={w + 3} fill="none" strokeLinecap="round" />
                <path d={d} stroke={CAMEL.rope} strokeWidth={w} fill="none" strokeLinecap="round" />
              </g>
            );
          }
          return (
            <g key={a.id}>
              <ellipse cx={p.x} cy={p.y} rx={p.pxPerM * 1.3} ry={p.pxPerM * 0.18} fill={SHADOW} opacity={0.2} />
              <ToonCamel x={p.x} y={p.y} s={p.pxPerM} pose={{ ...a.pose, view, flip: head.x < p.x }} />
              {rope}
            </g>
          );
        }
        const h = HM;
        const sitK = a.sit ?? 0;
        if (a.lie) {
          // lying on his back in the sand: the standing puppet turned flat along the ground (head towards yaw)
          const headW = P2(add(a.at, scl(fwd(a.yaw), h * 0.78)));
          const ang = (Math.atan2(headW.y - p.y, headW.x - p.x) * 180) / PI + 90;
          const sm = (headW.pxPerM * h) / GOL_UNITS;
          const ux = (headW.x - p.x) / (Math.hypot(headW.x - p.x, headW.y - p.y) || 1), uy = (headW.y - p.y) / (Math.hypot(headW.x - p.x, headW.y - p.y) || 1);
          const fx0 = headW.x - ux * GOL_HEAD_Y * sm, fy0 = headW.y - uy * GOL_HEAD_Y * sm;
          return (
            <g key={a.id}>
              <ellipse cx={(fx0 + headW.x) / 2} cy={(fy0 + headW.y) / 2 + sm * 0.4} rx={GOL_HEAD_Y * sm * 0.62} ry={sm * 0.35} fill={SHADOW} opacity={0.2} />
              <g transform={`rotate(${ang} ${fx0} ${fy0})`}>
                <GolSir x={fx0} y={fy0} s={sm} look={LK.musafir} pose={{ ...a.pose, view: a.pose.view ?? "3q", flip: false }} />
              </g>
            </g>
          );
        }
        const drop = sitK * (h * (1.27 / GOL_UNITS) - 0.12);
        const head = P2(add(a.at, [0, (h * GOL_HEAD_Y) / GOL_UNITS - drop, 0]));
        const s = (head.pxPerM * h) / GOL_UNITS;
        if (s < 1) return null;
        const fx = -Math.sin(a.yaw), fz = -Math.cos(a.yaw);
        const cx = shot.pos[0] - a.at[0], cz = shot.pos[2] - a.at[2];
        const c = (fx * cx + fz * cz) / (Math.hypot(cx, cz) || 1);
        const ahead = P2(add(a.at, [fx, 0, fz]));
        const view = a.pose.view ?? (c > 0.8 ? "front" : c > 0.3 ? "3q" : c > -0.75 ? "side" : "back");
        const flip = ahead.x < p.x;
        const pose: GolPose = { ...a.pose, view, flip };
        const look = LK.musafir;
        const sitting = sitK > 0.5;
        const clipId = `ro-clip-${a.id}`;
        const hipY = head.y + GOL_HEAD_Y * s - 1.27 * s;
        const gy = 0.9;
        const d = flip ? -1 : 1;
        // the grabbed rope: from the camel's nose to his fist, then hanging below it
        let grab: React.ReactNode = null;
        if (a.grab) {
          const n = P2(a.grab);
          const hx = head.x + d * 1.19 * s * Math.cos(((a.pose.lean ?? 0) * PI) / 180);
          const hy = head.y + GOL_HEAD_Y * s - 2.57 * s;
          const w = Math.max(2.5, s * 0.1);
          const d1 = `M${n.x} ${n.y} Q${(n.x + hx) / 2} ${(n.y + hy) / 2 + 10} ${hx} ${hy} Q${hx + d * s * 0.2} ${hy + s * 0.9} ${hx - d * s * 0.1} ${hy + s * 1.8}`;
          grab = (
            <g>
              <path d={d1} stroke={INK} strokeWidth={w + 4} fill="none" strokeLinecap="round" />
              <path d={d1} stroke={CAMEL.rope} strokeWidth={w} fill="none" strokeLinecap="round" />
              <circle cx={hx} cy={hy} r={0.17 * s} fill={look.skin} stroke={INK} strokeWidth={0.06 * s} />
            </g>
          );
        }
        // tears of joy
        const tk = a.tears ?? 0;
        const tears =
          tk > 0 && view !== "back" && view !== "side"
            ? [-1, 1].map((sd) => {
                const ex = head.x + (view === "3q" ? (flip ? -0.15 : 0.15) * s : 0) + sd * 0.36 * s * (view === "3q" ? 0.8 : 1);
                const ey = head.y + 0.25 * s + ((f * 2.2 + sd * 17) % 30) / 30 * 0.45 * s;
                return <path key={sd} d={`M${ex} ${ey - 0.12 * s} Q${ex + 0.07 * s} ${ey} ${ex} ${ey + 0.06 * s} Q${ex - 0.07 * s} ${ey} ${ex} ${ey - 0.12 * s} Z`} fill="#bfe6ff" stroke="#3a6a9a" strokeWidth={0.03 * s} opacity={0.9 * tk} />;
              })
            : null;
        return (
          <g key={a.id}>
            {!sitting && <ellipse cx={p.x} cy={p.y} rx={s * 0.75} ry={s * 0.18} fill={SHADOW} opacity={0.22} />}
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
              <g transform={`translate(${head.x} ${hipY}) scale(${s} ${s})`}>
                <path d={`M${-0.5 * d} -0.3 C${0.4 * d} -0.45 ${1.2 * d} -0.3 ${1.3 * d} 0.2 L${1.25 * d} ${gy} L${0.95 * d} ${gy} L${0.9 * d} 0.25 L${-0.55 * d} 0.2 Z`} fill={look.tunic} stroke={INK} strokeWidth={0.09} strokeLinejoin="round" />
                <ellipse cx={1.12 * d} cy={gy + 0.05} rx={0.26} ry={0.12} fill="#6a3a1e" stroke={INK} strokeWidth={0.06} />
              </g>
            )}
            {grab}
            {tears}
          </g>
        );
      })}
      {/* hot noon: a soft heat shimmer band over the far sand; leaf-dappled shade under the tree */}
      {!shade && goldK(f) < 0.5 && <rect x={0} y={HH * 0.36} width={W} height={HH * 0.08} fill="#fff6e0" opacity={0.07 + 0.04 * sn(f, 5)} />}
      {shade > 0 &&
        Array.from({ length: 7 }, (_, i) => (
          <ellipse key={`sp${i}`} cx={((i * 263 + 90) % W) + 14 * sn(f, 23, i)} cy={HH * (0.18 + ((i * 0.137) % 0.7))} rx={60 + (i % 3) * 30} ry={40 + (i % 2) * 20} fill="#fff4d0" opacity={0.05} />
        ))}
      <rect width={W} height={HH} fill="url(#ro-vig)" />
    </svg>
  );
};

const Picture: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  const near = CUTS.reduce((m, c) => Math.min(m, Math.abs(f - c)), 99);
  const dip = near < 6 ? (1 - near / 6) * 0.5 : 0;
  return (
    <>
      <Cut f={f} ctx={ctx} />
      {dip > 0 && <AbsoluteFill style={{ background: "#1a0e04", opacity: dip }} />}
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
const END = T("s6-tauba", 1, 0.85);
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const t0 = A("s2-registan") + 6, t1 = t0 + 100;
  return (
    <AbsoluteFill>
      {f >= t0 && f < t1 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 220, opacity: interpolate(f, [t0, t0 + 10, t1 - 12, t1], [0, 1, 1, 0]) }}>
          <div style={{ ...textStyle(112), maxWidth: 980, lineHeight: 1.05 }}>{tr(lang, { ur: "Registan ka Oont", en: "The Desert Camel" })}</div>
          <div style={{ ...textStyle(44), color: "#fff2d0", marginTop: 16 }}>{tr(lang, { ur: "Ek Hadith ki misaal", en: "A parable from the Hadith" })}</div>
        </AbsoluteFill>
      )}
      {f >= END && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 230, opacity: Math.min(1, (f - END) / 12) }}>
          <div style={{ ...textStyle(96), maxWidth: 960, lineHeight: 1.1 }}>{tr(lang, { ur: "Tauba ka darwaza khula hai.", en: "The door of repentance is open." })}</div>
          <div style={{ fontFamily: "Inter, 'DejaVu Sans', sans-serif", fontWeight: 700, fontSize: 32, color: "rgba(255,248,230,0.95)", marginTop: 18, textShadow: "0 2px 8px rgba(0,0,0,0.75)" }}>Sahih Muslim 2747</div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (real CC0 recordings)
const sx = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const SFX: FilmVisuals["sfx"] = [
  sx("camel.mp3", 6, 0.18),
  sx("cloth.mp3", 22, 0.3),
  sx("camel-bell.mp3", 26, 0.25, 70),
  sx("breeze.mp3", A("s2-registan"), 0.3, LN("s3-gaayab", 0)),
  sx("hooves.mp3", A("s2-registan"), 0.12, LN("s3-gaayab", 0)),
  sx("camel-bell.mp3", LN("s2-registan", 1), 0.18, LN("s2-registan", 1) + 90),
  sx("camel.mp3", LN("s2-registan", 1) + 40, 0.15),
  sx("gasp.mp3", LN("s3-gaayab", 0) + 62, 0.4),
  sx("heartbeat.mp3", LN("s3-gaayab", 0) + 64, 0.25, LN("s3-gaayab", 1) + 40),
  sx("storm-wind.mp3", LN("s3-gaayab", 0) + 40, 0.18, LN("s4-ped", 0)),
  sx("step-sand.mp3", LN("s3-gaayab", 1), 0.4, T("s3-gaayab", 1, 0.55)),
  sx("step-sand.mp3", LN("s4-ped", 0), 0.25, T("s4-ped", 0, 0.62)),
  sx("sand-thud.mp3", T("s4-ped", 0, 0.66), 0.3),
  sx("heartbeat-slow.mp3", T("s4-ped", 0, 0.7), 0.2, LN("s4-ped", 1) + 20),
  sx("camel-bell.mp3", T("s4-ped", 1, 0.36), 0.3, T("s4-ped", 1, 0.36) + 80),
  sx("camel.mp3", T("s4-ped", 1, 0.4), 0.3),
  sx("cloth.mp3", S5 + 22, 0.3),
  sx("camel-bell.mp3", S5 + 26, 0.25, S5 + 70),
  sx("breeze.mp3", LN("s6-tauba", 0), 0.25),
  sx("step-sand.mp3", T("s6-tauba", 0, 0.45), 0.18, LN("s6-tauba", 1)),
];

// ------------------------------------------------------------------ frame check info
const inspect = (f: number, ctx: SceneCtx): FrameInfo | null => {
  const { def, shot } = shotAt(f);
  const acts = def.cast ? def.cast(f, ctx) : [];
  return {
    closeUp: (shot.fov ?? 42) < 39,
    shot: { pos: shot.pos, at: shot.at, fov: shot.fov },
    actors: acts
      .filter((a): a is Extract<Act, { k: "p" }> => a.k === "p" && !a.lie)
      .map((a) => ({ key: a.id, at: a.at, h: a.sit ? HM * 0.62 : HM, face: fwd(a.yaw) })),
  };
};

// ------------------------------------------------------------------ scenes
const scene = (id: Sid): SceneVisual => ({
  nominal: [A(id), B(id)],
  beats: [0, 1, 2, 3].map((i) => L[`${id}#${i}`]).filter((x): x is number => x !== undefined),
  world: (f) => <World f={f} />,
  render: (f, ctx) => <Picture f={f} ctx={ctx} />,
});

export const registanOontVisuals: FilmVisuals = {
  scenes: Object.fromEntries(SIDS.map((id) => [id, scene(id)])),
  ambience: { file: "sfx/real/desert-bed.mp3", volume: 0.18 },
  sfx: SFX,
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
  inspect,
};

void groundH;

// ------------------------------------------------------------------ turnaround sheet (docs/turnarounds/registan-ka-oont.jpg)
export const RegistanSheet: React.FC = () => {
  const views: GolPose[] = [
    { view: "front", arms: "down", mouth: "flat" },
    { view: "3q", arms: "down", mouth: "smile" },
    { view: "side", arms: "reach", mouth: "o", open: 0.4, brow: 0.8 },
    { view: "back", arms: "down" },
    { view: "front", arms: "up", headUp: 0.4, brow: 1, mouth: "o", open: 0.9 },
    { view: "side", arms: "down", walk: 1.2, amp: 1.7, brow: 1, wide: 0.6, mouth: "o", open: 0.5 },
  ];
  const cams: CamelPose["view"][] = ["side", "3q", "front", "back"];
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#fbe9c8, #eec48a)" }}>
      <svg width={1920} height={1080}>
        {views.map((p, c) => <GolSir key={c} x={170 + c * 310} y={470} s={66} look={LK.musafir} pose={p} />)}
        {cams.map((v, c) => <ToonCamel key={c} x={260 + c * 460} y={1010} s={175} pose={{ ...CAMEL, view: v, ropeDown: true, t: 0.3 }} />)}
      </svg>
    </AbsoluteFill>
  );
};
