// Kaanton Wali Daali (Short, 9:16, Gol-Sir Toon style): Sahih al-Bukhari 652. A thorny branch lies across a narrow
// road; people see it and step around; a tired traveller stops and moves it off the road with his own hand. The
// Messenger ﷺ told: "Allah appreciated it and forgave him." (the Hadith's own Arabic on the gold card).
// Look (new, LOOKS-LOG): a green toon hillside with a tan footpath between low dry-stone walls, silver-green olive
// trees, a white village far below, late-afternoon (asr) gold-pink light turning deeper gold at the end. New leads:
// the musafir (dark-green tunic, ochre turban, brown beard), a merchant (plum, white cap, basket on his head), an old
// man (blue, white turban + beard), a boy (mustard, red cap), a barefoot kid (sky blue).
// Structure: three tries (two people step around, a boy hops over) then the one who stops; flash-forward hook (his hand
// on the branch, cut before it moves). Transition object: the thorny branch (always a 2D toon drawing).
// Islamic rules: Allah and the Prophet ﷺ are never shown; the narrator quotes the Hadith, the card shows it.
// Shots 3-5 s, a short soft dip between shots, the camera always moves (owner 2026-12-04).

import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type FrameInfo, type SceneCtx, type SceneVisual } from "../film/types";
import { useAmiriQuran } from "../film/Tilawat";
import { VH, VW } from "../kit";
import { GOL_HEAD_Y, GOL_UNITS, GolSir, ToonDust, type GolLook, type GolPose } from "../library/GolSir";
import { CameraRig, mixV, PostFX, project, shotCamera, type Shot, type V3 } from "../../three-d/library/World3D";
import { Atmosphere, Dust3D, mixLight, Shafts3D } from "../../three-d/library/Feel3D";
import { ToonClouds } from "../../three-d/library/Toon3D";
import { Hillside3D, Meadow3D, Olives3D, onPath, on, PATH_X, StoneWalls3D, TOON_ASR, TOON_MAGHRIB_GOLD, VillageFar3D } from "../../three-d/library/Hillside3D";
import { HadithCard, type CardDef } from "./EkDubki";
import { L, R } from "./KaantonDaaliClock";

const W = VW;
const HH = VH;
const FPS = 30;
type Sid = keyof typeof R;
const SIDS = Object.keys(R) as Sid[];
const A = (id: Sid) => R[id][0];
const B = (id: Sid) => R[id][1];
const LN = (id: Sid, i: number, d = 0) => (L[`${id}#${i}`] ?? A(id)) + d;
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

// ------------------------------------------------------------------ people (new looks, faceKey n/a: GolSir faces)
const LK: Record<string, GolLook> = {
  musafir: { skin: "#c08a5e", tunic: "#2f6a4a", trim: "#e8c070", belt: "#6a3a1c", gear: "turban", gearCol: "#d8902c", flap: "#d8902c", beard: "#5a3a22" },
  saudagar: { skin: "#9a6a44", tunic: "#8a3a5a", trim: "#f0d090", belt: "#3a2a1a", gear: "cap", gearCol: "#f4ecd8", beard: "#1a1410" },
  buzurg: { skin: "#d0a07a", tunic: "#4a5e9a", trim: "#d8d0c0", belt: "#5a4630", gear: "turban", gearCol: "#f2f0e8", flap: "#f2f0e8", beard: "#e4e2da" },
  ladka: { skin: "#b88058", tunic: "#e0a030", trim: "#8a4a1a", belt: "#6a3a1a", gear: "cap", gearCol: "#c8402a" },
  bachcha: { skin: "#8a5a3a", tunic: "#4a8ac8", trim: "#f4f0e0", belt: "#2a4a7a", gear: "cap", gearCol: "#ffffff" },
};
const HGT: Record<string, number> = { musafir: 1.76, saudagar: 1.72, buzurg: 1.64, ladka: 1.25, bachcha: 1.08 };

type PPose = Omit<GolPose, "view" | "flip"> & { view?: GolPose["view"] };
type Act = { id: string; at: V3; yaw: number; pose: PPose; basket?: boolean; hop?: number };
const P = (id: string, at: V3, yaw: number, pose: PPose, more: Partial<Act> = {}): Act => ({ id, at, yaw, pose, ...more });
const HEAD = (at: V3, h: number): V3 => add(at, [0, (h * GOL_HEAD_Y) / GOL_UNITS, 0]);
/** the hand of a side-view "reach" pose, in the world (GolSir: hand at (1.19, -2.57) units, body rotated by `lean`
 * degrees round the hip at -1.27) */
const reachHand = (at: V3, yaw: number, h: number, lean = 0): V3 => {
  const a = (lean * PI) / 180;
  const hx = 1.19, hy = -2.57 + 1.27;
  const x = hx * Math.cos(a) - hy * Math.sin(a);
  const y = hx * Math.sin(a) + hy * Math.cos(a) - 1.27;
  const u = h / GOL_UNITS;
  return add(add(at, scl(fwd(yaw), x * u)), [0, -y * u, 0]);
};

// ------------------------------------------------------------------ the branch (hero prop, 2D toon drawing)
const BZ = 0;
const BR_A = add(onPath(BZ - 0.1, -0.78), [0, 0.06, 0]);
const BR_B = add(onPath(BZ + 0.15, 0.74), [0, 0.06, 0]);
const BR_MID = mixV(BR_A, BR_B, 0.5);
// he stands on the path just before it (coming from -z), faces +z
const MZ = BZ - 0.66;
const BEND = 55;
const MS = onPath(MZ, 0.05);
const MS_YAW = PI;
// where it lands: beyond the low wall, uphill (-x)
const REST_MID = add(on(PATH_X(BZ + 0.4) - 3.7, BZ + 0.4), [0, 0.06, 0]);
const REST_A = add(REST_MID, [0.1, 0, -0.75]);
const REST_B = add(REST_MID, [-0.1, 0, 0.75]);

// the lift (shot 7): grab → up → over the wall
const G0 = () => T("s3-musafir", 1, 0.5); // bends
const G1 = () => T("s3-musafir", 1, 0.6); // grabbed
const G2 = () => T("s3-musafir", 1, 0.78); // lifted, turned
const G3 = () => T("s3-musafir", 1, 0.9); // tossed, lands
const branchAt = (f: number): [V3, V3] => {
  if (f < B("s1-hook")) {
    const k = ik(f, T("s1-hook", 0, 0.6), T("s1-hook", 0, 0.88));
    const hand = reachHand(MS, MS_YAW, HGT.musafir, BEND);
    const d = scl([hand[0] - BR_MID[0], hand[1] - BR_MID[1], hand[2] - BR_MID[2]], k);
    return [add(BR_A, d), add(BR_B, d)];
  }
  if (f < G1()) return [BR_A, BR_B];
  const hand = reachHand(MS, MS_YAW, HGT.musafir, BEND);
  const up = ik(f, G1(), G2());
  const toss = ik(f, G2(), G3());
  const liftMid = add(mixV(BR_MID, hand, up), [0, 0.5 * up, 0]);
  const arc = 0.9 * Math.sin(PI * toss);
  const mid = add(mixV(liftMid, REST_MID, toss), [0, arc, 0]);
  const half = mixV(scl([BR_B[0] - BR_A[0], BR_B[1] - BR_A[1], BR_B[2] - BR_A[2]], 0.5), scl([REST_B[0] - REST_A[0], 0, REST_B[2] - REST_A[2]], 0.5), toss);
  return [add(mid, scl(half, -1)), add(mid, half)];
};

/** a crooked dry branch with thorns and a few leaves between two screen points; s = px per metre */
const ToonBranch: React.FC<{ a: { x: number; y: number }; b: { x: number; y: number }; s: number; glint?: number }> = ({ a, b, s, glint = 0 }) => {
  const dx = b.x - a.x, dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
  const P2 = (t: number, o: number) => [a.x + dx * t + nx * o, a.y + dy * t + ny * o] as const;
  const w = Math.max(4, s * 0.065);
  const bend = Math.min(len * 0.06, s * 0.08);
  const [m1x, m1y] = P2(0.33, bend);
  const [m2x, m2y] = P2(0.66, -bend * 0.6);
  const main = `M${a.x} ${a.y} C${m1x} ${m1y} ${m2x} ${m2y} ${b.x} ${b.y}`;
  const twigs = [
    { t: 0.18, o: 1, l: 0.16 },
    { t: 0.34, o: -1, l: 0.2 },
    { t: 0.5, o: 1, l: 0.14 },
    { t: 0.66, o: -1, l: 0.17 },
    { t: 0.82, o: 1, l: 0.13 },
  ];
  const thorns = Array.from({ length: 16 }, (_, i) => ({ t: 0.06 + i * 0.058, o: i % 2 ? 1 : -1 }));
  const INK = "#1c1510";
  return (
    <g>
      {twigs.map(({ t, o, l }, i) => {
        const [x0, y0] = P2(t, 0);
        const x1 = x0 + (ux * 0.5 + nx * o) * l * s, y1 = y0 + (uy * 0.5 + ny * o) * l * s;
        return (
          <g key={`t${i}`}>
            <path d={`M${x0} ${y0} L${x1} ${y1}`} stroke={INK} strokeWidth={w * 0.5 + 3} strokeLinecap="round" />
            <path d={`M${x0} ${y0} L${x1} ${y1}`} stroke="#7a5232" strokeWidth={w * 0.5} strokeLinecap="round" />
            {[0.45, 0.85].map((q) => {
              const lx = x0 + (x1 - x0) * q, ly = y0 + (y1 - y0) * q;
              return <path key={q} d={`M${lx} ${ly} l${(nx * o + ux) * s * 0.035} ${(ny * o + uy) * s * 0.035} M${lx} ${ly} l${(-nx * o * 0.3 + ux) * s * 0.03} ${(-ny * o * 0.3 + uy) * s * 0.03}`} stroke="#4a2e18" strokeWidth={Math.max(1.5, s * 0.008)} strokeLinecap="round" />;
            })}
            <ellipse cx={x1} cy={y1} rx={s * 0.032} ry={s * 0.014} transform={`rotate(${(Math.atan2(y1 - y0, x1 - x0) * 180) / PI} ${x1} ${y1})`} fill="#6a8a46" stroke={INK} strokeWidth={1.5} />
          </g>
        );
      })}
      <path d={main} stroke={INK} strokeWidth={w + 4} fill="none" strokeLinecap="round" />
      <path d={main} stroke="#6a4428" strokeWidth={w} fill="none" strokeLinecap="round" />
      <path d={main} stroke="#9a7048" strokeWidth={w * 0.3} fill="none" strokeLinecap="round" transform={`translate(${-nx * w * 0.2} ${-ny * w * 0.2})`} />
      {thorns.map(({ t, o }, i) => {
        const bt = t < 0.33 ? (t / 0.33) * bend : t < 0.66 ? lerp(bend, -bend * 0.6, (t - 0.33) / 0.33) : lerp(-bend * 0.6, 0, (t - 0.66) / 0.34);
        const [x0, y0] = P2(t, bt * 0.75);
        const tl = s * 0.07;
        const bx = ux * s * 0.018;
        const by = uy * s * 0.018;
        const tipx = x0 + (nx * o * 0.9 + ux * 0.4) * tl, tipy = y0 + (ny * o * 0.9 + uy * 0.4) * tl;
        return <path key={`h${i}`} d={`M${x0 - bx} ${y0 - by} L${tipx} ${tipy} L${x0 + bx} ${y0 + by} Z`} fill="#4a2e18" stroke={INK} strokeWidth={1.5} strokeLinejoin="round" />;
      })}
      {glint > 0 && <circle cx={P2(0.5, 0)[0]} cy={P2(0.5, 0)[1]} r={s * 0.12 * (0.6 + 0.4 * glint)} fill="#fff6c8" opacity={0.3 * glint} />}
    </g>
  );
};

// ------------------------------------------------------------------ walkers
/** walking along the path: z(f) passes zc at frame fc; dodge = sideways step around the branch */
const walkZ = (f: number, fc: number, speed: number, zc = BZ) => zc + ((f - fc) / FPS) * speed;
const dodgeS = (z: number, side: number) => side === 0.001 ? -0.65 : side * 1.0 * Math.exp(-Math.pow((z - BZ) / 1.25, 2)) + Math.abs(side) * 0.55 * Math.max(0, Math.min(1, (z - BZ - 0.6) / 1.8));
const walker = (id: string, f: number, fc: number, speed: number, side: number, pose: PPose, more: Partial<Act> = {}): Act => {
  const z = walkZ(f, fc, speed);
  const s = dodgeS(z, side);
  const at = onPath(z, s);
  const ahead = onPath(z + 0.4 * Math.sign(speed), dodgeS(z + 0.4 * Math.sign(speed), side));
  return P(id, at, yawTo(at, ahead), { walk: (f / FPS) * 5.2 * Math.abs(speed), amp: 1, ...pose }, more);
};
// the tired musafir comes down the path and stops before the branch at "ruka"
const STOP = () => T("s3-musafir", 1, 0.4);
const musafirAt = (f: number): V3 => {
  const d = Math.max(0, ((STOP() - f) / FPS) * 0.95);
  const ease = f > STOP() - 12 ? ik(f, STOP() - 12, STOP()) : 0;
  return onPath(MZ - d * (1 - 0.3 * ease), 0.05);
};
const musafirWalk = (f: number): PPose => (f < STOP() ? { walk: (f / FPS) * 4.4, amp: 0.85 * (1 - ik(f, STOP() - 10, STOP())), lean: 9 } : { lean: 6 });
// after the deed he walks on (+z), slowly, s4 onwards
const ON0 = () => LN("s4-koi-nahi", 0) - 10;
const musafirOn = (f: number): V3 => onPath(BZ + 0.4 + Math.max(0, ((f - ON0()) / FPS) * 0.9), 0.05);

// ------------------------------------------------------------------ shots
type Def = { a: number; cam: (f: number, k: number) => Shot; cast?: (f: number) => Act[]; branch?: boolean; dust?: boolean; gold?: boolean };
const mv =
  (p0: V3, t0: V3, p1: V3, t1: V3 = t0, fov0 = 42, fov1 = fov0) =>
  (_f: number, k: number): Shot => ({ pos: mixV(p0, p1, k), at: mixV(t0, t1, k), fov: lerp(fov0, fov1, k) });

const SHOTS: () => Def[] = () => [
  // 1. hook (flash-forward): macro at ground level, side-on; his feet stop, he bends, the hand closes on the branch
  {
    a: 0,
    cam: (_f, k) => ({ pos: add(BR_MID, mixV([5.2, 1.1, -0.1], [4.3, 0.9, -0.2], k)), at: add(BR_MID, mixV([-0.1, 0.6, -0.35], [-0.1, 0.5, -0.3], k)), fov: 40 }),
    cast: (f) => {
      const h = T("s1-hook", 0, 0.42);
      const bend = ik(f, h - 16, h + 6);
      return [P("musafir", onPath(MZ - Math.max(0, ((h - 20 - f) / FPS) * 0.9), 0.05), MS_YAW, { arms: bend > 0.3 ? "reach" : "down", lean: BEND * bend, walk: f < h - 20 ? (f / FPS) * 4.4 : 0, amp: f < h - 20 ? 0.85 : 0, brow: 0.6, mouth: "flat", blink: blinkAt(f, 70), lookY: 0.6 * bend })];
    },
    branch: true,
  },
  // 2. crane back + up from the branch: the narrow path between the walls, olives, the village far below; title
  {
    a: A("s2-raasta"),
    cam: (_f, k) => ({ pos: add(BR_MID, mixV([1.0, 0.7, 2.2], [7.5, 8.5, 15], io(k))), at: mixV(add(BR_MID, [0, 0.1, 0]), onPath(-10, 0), k * 0.7), fov: lerp(40, 46, k) }),
    branch: true,
  },
  // 3. THREE TRIES in one low shot at path level, the branch in the foreground: the merchant (basket on his head)
  //    steps round it, the old man glances and goes round, the boy hops over it; the camera slides slowly
  {
    a: LN("s2-raasta", 1),
    cam: (_f, k) => ({ pos: add(onPath(BZ + 5.0, 0.3), [lerp(-0.15, 0.2, k), 0.9, 0]), at: add(onPath(BZ - 5, -0.3), [0, 0.8, 0]), fov: 48 }),
    cast: (f) => {
      const near = (z: number) => Math.exp(-Math.pow((z - BZ) / 1.5, 2));
      const f1 = T("s2-raasta", 1, 0.12), f2 = T("s2-raasta", 1, 0.55), f3 = T("s2-raasta", 1, 0.92);
      const z1 = walkZ(f, f1, 1.3), z2 = walkZ(f, f2, 1.05), z3 = walkZ(f, f3, 1.7);
      const hop = Math.max(0, Math.sin(PI * cl((z3 - (BZ - 0.7)) / 1.4))) * 0.45;
      return [
        walker("saudagar", f, f1, 1.3, -1.05, { arms: "up", brow: -0.2 * near(z1), mouth: near(z1) > 0.4 ? "frown" : "flat", lookX: -0.5 * near(z1), lookY: 0.5 * near(z1), blink: blinkAt(f, 55), tilt: 4 * near(z1) }, { basket: true }),
        walker("buzurg", f, f2, 1.05, -1.05, { arms: "down", brow: 0.3 * near(z2), mouth: "flat", lookX: -0.4 * near(z2), lookY: 0.45 * near(z2), tilt: 7 * near(z2) * sn(f, 6), blink: blinkAt(f, 65, 9), lean: 6 }),
        walker("ladka", f, f3, 1.7, 0.15, { arms: hop > 0.05 ? "up" : "down", amp: 1.4, brow: 0.5, mouth: hop > 0.1 ? "smile" : "flat", blink: blinkAt(f, 50, 3) }, { hop }),
      ];
    },
    branch: true,
  },
  // 5. ONE CONTINUOUS MOVE: wide in front of the tired traveller coming down the path → the camera circles round him
  //    (downhill side) → over his shoulder, tilting down to the branch; he stops on "ruka"
  {
    a: LN("s3-musafir", 0),
    cam: (f, k) => {
      const m = musafirAt(f);
      const th = PI * io(k);
      const r = lerp(5.6, 3.4, io(k));
      return { pos: add(m, [r * Math.sin(th) * 0.9 + lerp(0.3, -0.5, k), lerp(1.5, 2.5, k), r * Math.cos(th)]), at: mixV(add(m, [0, 1.25, 0]), add(BR_MID, [0.1, 0.15, 0]), ik(f, LN("s3-musafir", 1), STOP())), fov: lerp(42, 42, k) };
    },
    cast: (f) => [P("musafir", musafirAt(f), MS_YAW, { ...musafirWalk(f), arms: "down", brow: f < LN("s3-musafir", 1) ? 0.85 : 0.5, mouth: f < LN("s3-musafir", 1) ? "frown" : "flat", blink: f < LN("s3-musafir", 1) ? 0.35 + 0.65 * blinkAt(f, 34) : 0, tilt: 3 * sn(f, 11), lookY: f < LN("s3-musafir", 1) ? 0 : 0.6, headUp: f < LN("s3-musafir", 1) ? -0.05 : -0.15 })],
    branch: true,
  },
  // 7. FOLLOW THE OBJECT: low beside the branch; he bends, grabs it, lifts and throws it over the wall (dust on "hata di")
  {
    a: T("s3-musafir", 1, 0.46),
    cam: (f) => {
      const [a, b] = branchAt(f);
      const m = mixV(a, b, 0.5);
      const ride = ik(f, G1(), G3() + 6);
      const base = mixV(MS, BR_MID, 0.5);
      return { pos: add(base, [lerp(4.9, 3.9, ride), lerp(1.2, 1.8, ride), lerp(0.2, 0.7, ride)]), at: add(mixV(base, m, ride * 0.85), [0, lerp(0.7, 0.3, ride), 0]), fov: 42 };
    },
    cast: (f) => {
      const bend = ik(f, G0(), G1()) * (1 - ik(f, G2(), G2() + 8));
      const turn = ik(f, G2() - 6, G2() + 4);
      return [P("musafir", MS, lerp(MS_YAW, PI / 2 + 0.3, turn), { arms: f > G0() + 4 && f < G3() ? "reach" : "down", lean: BEND * bend, brow: 0.4, mouth: f > G3() ? "smile" : "grit", lookY: 0.5 * bend, blink: blinkAt(f, 80) })];
    },
    branch: true,
    dust: true,
  },
  // 8. high behind: he walks on, small; a barefoot kid runs up the cleared path past him, safe; crane up to the sky
  {
    a: LN("s4-koi-nahi", 0),
    cam: (f, k) => {
      const up = ik(f, T("s4-koi-nahi", 0, 0.55), B("s4-koi-nahi"));
      return { pos: add(onPath(BZ - 5.5, -0.8), [0, lerp(3.2, 6.5, up), lerp(0, -2.5, up)]), at: add(onPath(BZ + 3 + 3 * k, 0), [0, lerp(0.6, 9, up), lerp(0, 12, up)]), fov: lerp(42, 48, up) };
    },
    cast: (f) => {
      const fk = T("s4-koi-nahi", 0, 0.32);
      return [
        P("musafir", musafirOn(f), 0 + PI, { walk: (f / FPS) * 4.2, amp: 0.85, arms: "down", mouth: "smile", blink: blinkAt(f, 70) }),
        walker("bachcha", f, fk, -2.6, 0.001, { walk: (f / FPS) * 11, amp: 1.7, arms: "down", mouth: "smile", brow: 0.4, blink: blinkAt(f, 40, 5) }),
      ];
    },
    branch: true,
  },
  // 9. (card over a slow gold sky) — the Hadith's own Arabic on the gold card
  { a: A("s5-hadith"), cam: (_f, k) => ({ pos: add(onPath(BZ + 6, 0), [0, 7, 10]), at: add(onPath(BZ + 30, 0), [0, 14 + 4 * k, 40]), fov: 48 }) },
  // 10. "Allah ne uski qadr ki…": he walks far down the path into the low gold sun, beams through the olives
  {
    a: LN("s5-hadith", 1),
    cam: (f, k) => {
      const m = musafirOn(f);
      return { pos: add(m, [lerp(-1.2, -0.9, k), lerp(1.7, 1.9, k), lerp(-6.5, -5.2, k)]), at: add(m, [0.3, 1.2, 4]), fov: 42 };
    },
    cast: (f) => [P("musafir", musafirOn(f), PI, { walk: (f / FPS) * 4.2, amp: 0.85, arms: "down", mouth: "smile" })],
    gold: true,
  },
  // 11. "Aur aap…": slow push on the branch lying beyond the wall in warm light (end line)
  {
    a: LN("s6-sawaal", 0),
    cam: (_f, k) => ({ pos: add(REST_MID, mixV([-0.4, 2.0, 3.0], [-0.3, 1.55, 2.2], k)), at: add(REST_MID, [0, 0.05, 0]), fov: lerp(42, 36, k) }),
    branch: true,
    gold: true,
  },
];

const shotList = SHOTS();
const CUTS = shotList.slice(1).map((s) => s.a);
const shotIdx = (f: number) => {
  let i = 0;
  while (i + 1 < shotList.length && f >= shotList[i + 1].a) i++;
  return i;
};
const END_F = B("s6-sawaal") + 420;
const shotAt = (f: number): { def: Def; shot: Shot } => {
  const i = shotIdx(f);
  const def = shotList[i];
  const b = i + 1 < shotList.length ? shotList[i + 1].a : END_F;
  const s = def.cam(f, io(ck(f, def.a, b)));
  return { def, shot: { ...s, pos: add(s.pos, [sn(f, 47) * 0.015, sn(f, 61) * 0.012, 0]) } };
};

// ------------------------------------------------------------------ Hadith card (owner, 2026-12-13: Arabic spoken + shown)
// Arabic from the hadith-api text of Sahih al-Bukhari 652 (harakat as in the source), split in 3 lines.
const CARDS = (): CardDef[] => [
  {
    from: A("s5-hadith") + 2,
    to: LN("s5-hadith", 1) + 4,
    arabic: ["وَجَدَ غُصْنَ شَوْكٍ عَلَى الطَّرِيقِ", "فَأَخَّرَهُ فَشَكَرَ اللَّهُ لَهُ", "فَغَفَرَ لَهُ"],
    translit: "Wajada ghusna shawkin 'ala-t-tareeqi fa-akhkharahu, fa-shakara-llahu lahu, fa-ghafara lahu.",
    tarjuma: { ur: "Usne raaste par kaanton wali daali payi aur use hata diya. Allah ne uski qadr ki aur use bakhsh diya.", en: "He found a thorny branch on the road and moved it. Allah appreciated it and forgave him." },
  },
];
const cardAt = (f: number) => CARDS().find((c) => f >= c.from && f < c.to);
const CardLayer: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  useAmiriQuran();
  const c = cardAt(f);
  if (!c) return null;
  const k = Math.min(interpolate(f, [c.from, c.from + 14], [0, 1], { extrapolateRight: "clamp" }), interpolate(f, [c.to - 12, c.to], [1, 0], { extrapolateLeft: "clamp" }));
  const sweep = interpolate(f, [c.from + 8, LN("s5-hadith", 1) - 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return <HadithCard c={c} lang={lang} k={k} t={f / 30} sweep={sweep} source="Sahih al-Bukhari 652" arSize={90} trSize={52} />;
};

// ------------------------------------------------------------------ light: asr, then deeper gold from the Hadith on
const goldK = (f: number) => ik(f, A("s5-hadith"), LN("s5-hadith", 1) + 20);

// ------------------------------------------------------------------ 3D world
const World: React.FC<{ f: number }> = ({ f }) => {
  const t = f / FPS;
  const { def, shot } = shotAt(f);
  const L0 = mixLight(TOON_ASR, TOON_MAGHRIB_GOLD, 0.65 * goldK(f));
  const c: V3 = [shot.at[0], 0, shot.at[2]];
  return (
    <>
      <Atmosphere L={L0} at={c} shadow={36} />
      <CameraRig shot={shot} />
      <Hillside3D />
      <StoneWalls3D />
      <Meadow3D t={t} />
      <Olives3D t={t} />
      <VillageFar3D />
      <ToonClouds c={c} n={9} />
      {false && def.gold && <Shafts3D beams={[0, 1, 2].map((i) => ({ from: add(on(-26, 40 + i * 6), [0, 14, 0]), to: add(musafirOn(f), [i * 1.5 - 1.5, 0, 2 + i]), r: 0.9 + i * 0.3 }))} color="#ffd8a0" opacity={0.07} />}
      <Dust3D c={[shot.at[0], 1, shot.at[2]]} t={t} r={8} n={70} size={0.025} color="#fff4d6" />
      <PostFX focus={shot.at} range={24} bloom={0.25} saturation={0.14} contrast={0.1} />
    </>
  );
};

// ------------------------------------------------------------------ 2D layer
const SHADOW = "#2a2410";
const INK = "#1c1510";
const Cut: React.FC<{ f: number }> = ({ f }) => {
  const { def, shot } = shotAt(f);
  const cam = shotCamera(shot, W, HH);
  const P2 = (v: V3) => project(cam, v, W, HH);
  const acts = (def.cast ? def.cast(f) : [])
    .map((a) => ({ a, p: P2(a.at) }))
    .filter(({ a, p }) => p.inFront && Math.hypot(a.at[0] - shot.pos[0], a.at[1] - shot.pos[1], a.at[2] - shot.pos[2]) > 0.6)
    .sort((x, y) => y.p.dist - x.p.dist);
  // the branch (drawn before people when it is behind them, after when in front)
  let branch: { el: React.ReactNode; dist: number } | null = null;
  if (def.branch) {
    const [a, b] = branchAt(f);
    const pa = P2(a), pb = P2(b), pm = P2(mixV(a, b, 0.5));
    if (pa.inFront && pb.inFront) {
      const glint = shotIdx(f) === 0 ? ik(f, T("s1-hook", 0, 0.55), T("s1-hook", 0, 0.8)) : 0;
      branch = { el: <ToonBranch key="br" a={pa} b={pb} s={pm.pxPerM} glint={glint} />, dist: pm.dist };
    }
  }
  const dk = def.dust ? ck(f, G3() - 2, G3() + 26) : 0;
  const dustP = def.dust ? P2(REST_MID) : null;
  const people = acts.map(({ a, p }) => {
    const h = HGT[a.id] ?? 1.7;
    const at = add(a.at, [0, a.hop ?? 0, 0]);
    const head = P2(HEAD(at, h));
    const s = (head.pxPerM * h) / GOL_UNITS;
    if (s < 1) return { dist: p.dist, el: null };
    const fx = -Math.sin(a.yaw), fz = -Math.cos(a.yaw);
    const cx = shot.pos[0] - a.at[0], cz = shot.pos[2] - a.at[2];
    const c = (fx * cx + fz * cz) / (Math.hypot(cx, cz) || 1);
    const ahead = P2(add(a.at, [fx, 0, fz]));
    const view = a.pose.view ?? (c > 0.8 ? "front" : c > 0.3 ? "3q" : c > -0.75 ? "side" : "back");
    const flip = ahead.x < p.x;
    const pose: GolPose = { ...a.pose, view, flip };
    const look = LK[a.id];
    const ground = P2(a.at);
    const basket = a.basket ? (
      <g>
        <ellipse cx={head.x} cy={head.y - 1.05 * s} rx={1.05 * s} ry={0.28 * s} fill="#c89a4a" stroke={INK} strokeWidth={0.07 * s} />
        <path d={`M${head.x - 0.95 * s} ${head.y - 1.1 * s} L${head.x - 0.8 * s} ${head.y - 1.75 * s} L${head.x + 0.8 * s} ${head.y - 1.75 * s} L${head.x + 0.95 * s} ${head.y - 1.1 * s} Z`} fill="#d8aa58" stroke={INK} strokeWidth={0.07 * s} strokeLinejoin="round" />
        {[-0.5, 0, 0.5].map((o) => (
          <path key={o} d={`M${head.x + o * s} ${head.y - 1.12 * s} L${head.x + o * 0.85 * s} ${head.y - 1.72 * s}`} stroke="#a07028" strokeWidth={0.05 * s} />
        ))}
        {[-0.45, 0.05, 0.5].map((o, i) => (
          <circle key={`f${i}`} cx={head.x + o * s} cy={head.y - 1.85 * s} r={0.28 * s} fill={i === 1 ? "#e8a030" : "#c8402a"} stroke={INK} strokeWidth={0.05 * s} />
        ))}
      </g>
    ) : null;
    return {
      dist: p.dist,
      el: (
        <g key={a.id}>
          <ellipse cx={ground.x} cy={ground.y} rx={s * 0.75} ry={s * 0.18} fill={SHADOW} opacity={0.22 * (1 - Math.min(1, (a.hop ?? 0) * 2))} />
          <GolSir x={head.x} y={head.y + GOL_HEAD_Y * s} s={s} look={look} pose={pose} />
          {basket}
        </g>
      ),
    };
  });
  const layers = [...people, ...(branch ? [branch] : [])].sort((x, y) => y.dist - x.dist);
  return (
    <svg width={W} height={HH} viewBox={`0 0 ${W} ${HH}`} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <radialGradient id="kd-vig" cx="0.5" cy="0.5" r="0.78">
          <stop offset="0.62" stopColor="#000" stopOpacity={0} />
          <stop offset="1" stopColor="#2a1a06" stopOpacity={0.22} />
        </radialGradient>
      </defs>
      {layers.map((l) => l.el)}
      {dustP && dustP.inFront && dk > 0 && <ToonDust x={dustP.x} y={dustP.y} r={dustP.pxPerM * 0.32} k={dk} seed={3} />}
      <rect width={W} height={HH} fill="url(#kd-vig)" />
    </svg>
  );
};

const Picture: React.FC<{ f: number }> = ({ f }) => {
  const near = CUTS.reduce((m, c) => Math.min(m, Math.abs(f - c)), 99);
  const dip = near < 6 ? (1 - near / 6) * 0.45 : 0;
  return (
    <>
      <Cut f={f} />
      {dip > 0 && <AbsoluteFill style={{ background: "#1a1006", opacity: dip }} />}
    </>
  );
};

// ------------------------------------------------------------------ overlay: title, card, end line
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
const END = () => T("s6-sawaal", 0, 0.8);
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const t0 = A("s2-raasta") + 8, t1 = t0 + 95;
  return (
    <AbsoluteFill>
      {f >= t0 && f < t1 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 220, opacity: interpolate(f, [t0, t0 + 10, t1 - 12, t1], [0, 1, 1, 0]) }}>
          <div style={{ ...textStyle(112), maxWidth: 980, lineHeight: 1.05 }}>{tr(lang, { ur: "Kaanton Wali Daali", en: "The Thorny Branch" })}</div>
          <div style={{ ...textStyle(44), color: "#fff2d0", marginTop: 16 }}>{tr(lang, { ur: "Sahih Bukhari ki ek Hadith", en: "A Hadith from Sahih al-Bukhari" })}</div>
        </AbsoluteFill>
      )}
      <CardLayer f={f} lang={lang} />
      {f >= END() && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 230, opacity: Math.min(1, (f - END()) / 12) }}>
          <div style={{ ...textStyle(100), maxWidth: 960, lineHeight: 1.1 }}>{tr(lang, { ur: "Chhoti neki, badi maafi.", en: "A small deed, a big forgiveness." })}</div>
          <div style={{ fontFamily: "Inter, 'DejaVu Sans', sans-serif", fontWeight: 700, fontSize: 32, color: "rgba(255,248,230,0.95)", marginTop: 18, textShadow: "0 2px 8px rgba(0,0,0,0.75)" }}>Sahih al-Bukhari 652</div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

/** Thumbnail (owner, 2026-12-13: "thumbnail card wala"): the card frame itself, as in the 340k video. */
const ThumbCard: React.FC<{ lang: Lang }> = ({ lang }) => {
  useAmiriQuran();
  return (
    <AbsoluteFill style={{ background: "#171230" }}>
      <HadithCard c={CARDS()[0]} lang={lang} k={1} t={2} sweep={0.6} source="Sahih al-Bukhari 652" arSize={90} trSize={52} />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (real CC0 recordings)
const sx = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const SFX: () => FilmVisuals["sfx"] = () => [
  sx("steps-mud.mp3", 0, 0.3, T("s1-hook", 0, 0.3)),
  sx("cloth.mp3", T("s1-hook", 0, 0.38), 0.3),
  sx("birds.mp3", A("s2-raasta"), 0.18, A("s4-koi-nahi")),
  sx("footsteps-stone.mp3", LN("s2-raasta", 1), 0.28, B("s2-raasta")),
  sx("steps-mud.mp3", LN("s3-musafir", 0), 0.3, STOP()),
  sx("cloth.mp3", G0(), 0.35),
  sx("wood-knock.mp3", G1(), 0.25),
  sx("sand-thud.mp3", G3(), 0.4),
  sx("children-play.mp3", T("s4-koi-nahi", 0, 0.3), 0.12, T("s4-koi-nahi", 0, 0.7)),
  sx("magic-shimmer.mp3", A("s5-hadith"), 0.15),
  sx("breeze.mp3", LN("s5-hadith", 1), 0.22),
];

// ------------------------------------------------------------------ frame check info
const inspect = (f: number): FrameInfo | null => {
  const { def, shot } = shotAt(f);
  if (cardAt(f)) return null;
  const acts = def.cast ? def.cast(f) : [];
  return {
    closeUp: (shot.fov ?? 42) < 39,
    shot: { pos: shot.pos, at: shot.at, fov: shot.fov },
    actors: acts.map((a) => ({ key: a.id, at: a.at, h: HGT[a.id] ?? 1.7, face: fwd(a.yaw) })),
  };
};

// ------------------------------------------------------------------ scenes
const scene = (id: Sid): SceneVisual => ({
  nominal: [A(id), B(id)],
  beats: [0, 1, 2, 3].map((i) => L[`${id}#${i}`]).filter((x): x is number => x !== undefined),
  world: (f) => <World f={f} />,
  render: (f) => <Picture f={f} />,
});

export const kaantonDaaliVisuals: FilmVisuals = {
  scenes: Object.fromEntries(SIDS.map((id) => [id, scene(id)])),
  ambience: { file: "sfx/real/meadow.mp3", volume: 0.16 },
  sfx: SFX(),
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
  inspect: (f) => inspect(f),
  thumbnails: [ThumbCard],
  noCaptions: (f) => !!cardAt(f),
};

// ------------------------------------------------------------------ turnaround sheet (docs/turnarounds/kaanton-wali-daali-1.jpg)
export const KaantonSheet: React.FC = () => {
  const views: GolPose[] = [
    { view: "front", arms: "down", mouth: "flat" },
    { view: "3q", arms: "down", mouth: "smile" },
    { view: "side", arms: "reach", lean: 30, mouth: "grit" },
    { view: "back", arms: "down" },
  ];
  const ids = ["musafir", "saudagar", "buzurg", "ladka", "bachcha"];
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#e8f4d8, #c8e0a8)" }}>
      <svg width={1920} height={1080}>
        {views.map((p, c) => <GolSir key={c} x={180 + c * 300} y={520} s={78} look={LK.musafir} pose={p} />)}
        {ids.slice(1).map((id, c) => (
          <GolSir key={id} x={330 + c * 360} y={1040} s={78 * (HGT[id] / 1.76)} look={LK[id]} pose={{ view: "3q", arms: id === "saudagar" ? "up" : "down", mouth: "smile" }} />
        ))}
        <ToonBranch a={{ x: 1380, y: 300 }} b={{ x: 1860, y: 380 }} s={420} />
      </svg>
    </AbsoluteFill>
  );
};
void on;
