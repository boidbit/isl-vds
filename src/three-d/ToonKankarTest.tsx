// Style test (owner, 2026-12-08: "banao bhai", after a viral 3D-explainer Short): the bird scene of haathi-jo-ruk-gaya
// (s8 lines 0, 1, 3, 5, the existing Urdu voice, 0 voice calls) as a 9:16 toon Short: golden toon 3D valley with painted
// clouds, round-head GolSir soldiers that act on every word, one-word captions, and the signature shot: the camera
// rides beside a bird, macro on the beak and claws, then FOLLOWS the falling pebble down to the army.
// Shots 2.6-8 s (6 shots), soft dips at cuts, the camera always moves. Islamic rules as in the film: birds are birds,
// soldiers vanish in dust, no wounds; no Prophet. Quran lines (2, 4) are skipped in this test (qari lines stay in the film).
import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { CameraRig, mixV, PostFX, project, shotCamera, World3D, type Shot, type V3 } from "./library/World3D";
import { Army3D, Atmosphere, ConeTents, Dust3D, Flock3D, groundH, MakkahValley, mixLight, Pebbles3D } from "./library/Feel3D";
import { birdToWorld, BEAK_PEBBLE, CLAW_PEBBLE, TOON_MORNING, TOON_STORM, ToonClouds } from "./library/Toon3D";
import { GOL_HEAD_Y, GOL_UNITS, GolSir, ToonBird, ToonDust, type GolLook, type GolPose } from "../two-d/library/GolSir";

const W = 1080;
const HH = 1920;
const FPS = 30;

// ------------------------------------------------------------------ voice + words (haathi-jo-ruk-gaya Urdu timing)
const LINES: { at: number; file: string; words: [string, number][] }[] = [
  { at: 9, file: "s8-parinde-0.wav", words: [["Tab", 0], ["ek", 0.24], ["sipahi", 0.44], ["ne", 0.92], ["upar", 1.02], ["dekha.", 1.36], ["Samundar", 2.4], ["ki", 3.02], ["taraf", 3.14], ["se", 3.48], ["aasmaan", 3.84], ["kaala", 4.72], ["ho", 5.14], ["raha", 5.3], ["tha.", 5.5]] },
  { at: 188, file: "s8-parinde-1.wav", words: [["Baadal", 0], ["nahi…", 0.64], ["parinde.", 1.52], ["Hazaaron,", 2.44], ["chhote", 3.82], ["chhote.", 4.28]] },
  { at: 371, file: "s8-parinde-3.wav", words: [["Har", 0], ["parinde", 0.12], ["ke", 0.26], ["paas", 0.38], ["teen", 1.08], ["kankar…", 1.62], ["ek", 2.6], ["chonch", 2.98], ["mein,", 3.36], ["do", 4.42], ["panjon", 4.62], ["mein.", 5.08]] },
  { at: 537, file: "s8-parinde-5.wav", words: [["Kankar", 0], ["baarish", 0.58], ["ki", 1.04], ["tarah", 1.18], ["gire.", 1.42], ["Jis", 1.86], ["par", 2.58], ["gira,", 2.72], ["wo", 3.14], ["phir", 3.36], ["na", 3.78], ["utha…", 3.94], ["aur", 4.6], ["duniya", 5.0], ["ki", 5.46], ["sabse", 5.74], ["taaqatwar", 6.34], ["fauj", 7.1], ["bhaag", 7.52], ["rahi", 7.94], ["thi.", 8.16]] },
];
const LINE_END = [182, 365, 531, 788];
export const TOON_TEST_FRAMES = 824;
const CUTS = [81, 234, 371, 612, 690];

// ------------------------------------------------------------------ helpers
const cl = (v: number) => Math.max(0, Math.min(1, v));
const ck = (f: number, a: number, b: number) => cl((f - a) / (b - a));
const sm = (k: number) => k * k * (3 - 2 * k);
const io = (k: number) => sm(cl(k));
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const mixShot = (a: Shot, b: Shot, k: number): Shot => ({ pos: mixV(a.pos, b.pos, k), at: mixV(a.at, b.at, k), fov: lerp(a.fov ?? 42, b.fov ?? 42, k), roll: lerp(a.roll ?? 0, b.roll ?? 0, k) });
const on = (x: number, z: number): V3 => [x, groundH(x, z), z];

// ------------------------------------------------------------------ people (GolSir looks)
const LOOK: Record<string, GolLook> = {
  a: { skin: "#d9b088", tunic: "#efe4cf", trim: "#b8442e", belt: "#6a3a1e", gear: "helmet", gearCol: "#c48c3e", flap: "#b8442e", beard: "#2a1a10", spear: true, shield: "#7a3a1e" },
  b: { skin: "#8a5a3a", tunic: "#b8442e", trim: "#e8d0a0", belt: "#3a2414", gear: "helmet", gearCol: "#b8843a", flap: "#efe4cf", spear: true, shield: "#a8783a" },
  c: { skin: "#f0dcc4", tunic: "#d8c8a8", trim: "#3a5a8a", belt: "#5a3a22", gear: "turban", gearCol: "#f6f1e6", beard: "#4a3020", shield: "#3a2a1a" },
  d: { skin: "#6e4630", tunic: "#8a5a3a", trim: "#e8c070", belt: "#2a1a10", gear: "helmet", gearCol: "#a87a3a", flap: "#d8c8a8", beard: "#1a120c", shield: "#b8442e" },
  e: { skin: "#c89870", tunic: "#efe4cf", trim: "#6a8a3a", belt: "#6a3a1e", gear: "cap", gearCol: "#7a2a1e", spear: true },
  f: { skin: "#a8744c", tunic: "#3a5a8a", trim: "#e8d0a0", belt: "#2a1a10", gear: "turban", gearCol: "#e8d8b8", beard: "#22160e", shield: "#a8783a" },
};
const HT = 1.75;

const PA = on(2, 170);
// the hero bird flies east over the army; it lets the near claw pebble go at REL
const BIRD_ROT = -Math.PI / 2;
const BS = 1.6;
const bird = (f: number): V3 => [-14 + ((f - 371) / FPS) * 4, 31 + Math.sin(((f - 371) / FPS) * 2.2) * 0.15, 168];
const REL = 540;
const HIT = 619;
const SIDE = -1; // the claw on the camera side (north)
const P0 = birdToWorld(bird(REL), BIRD_ROT, BS, CLAW_PEBBLE(SIDE));
const T_FALL = (HIT - REL) / FPS;
const X_LAND = P0[0] + 4 * T_FALL * 0.5;
const Y_LAND = groundH(X_LAND, P0[2]) + 0.03;
const G_EFF = (2 * (P0[1] - Y_LAND)) / (T_FALL * T_FALL);
const peb = (f: number): V3 => {
  const t = Math.max(0, Math.min(T_FALL, (f - REL) / FPS));
  return [P0[0] + 4 * t * (1 - t / (2 * T_FALL)), P0[1] - 0.5 * G_EFF * t * t, P0[2]];
};
const IMPACT = on(X_LAND, P0[2]);
const PB = on(IMPACT[0] + 0.5, IMPACT[2] + 0.45);

// ------------------------------------------------------------------ shots
const shotAt = (f: number): Shot => {
  if (f < 81) {
    const k = io(ck(f, 0, 81));
    return { pos: [PA[0] - 3.5 + 0.5 * k, PA[1] + 1.3, 170.35 - 0.1 * k], at: [PA[0], PA[1] + 1.12 + 0.12 * io(ck(f, 40, 70)), 170], fov: 34, roll: -1.5 + 1.5 * k };
  }
  if (f < 234) {
    const k = io(ck(f, 86, 230));
    return { pos: [PA[0] + 3.0 - 0.3 * k, PA[1] + 0.95 + 0.3 * k, 169.6], at: [PA[0] - 30, PA[1] + lerp(9, 27, k), lerp(169.75, 169.2, k)], fov: lerp(40, 34, k) };
  }
  if (f < 371) {
    const k = io(ck(f, 234, 371));
    return { pos: [-1.4 - 0.15 * k, PA[1] + 0.9 + 0.1 * k, 166.0], at: [12, PA[1] + 5.8 + 1.2 * k, 165.1 + 0.3 * k], fov: 50 - 2 * k, roll: 2.5 - 4 * k };
  }
  if (f < 612) {
    const b = bird(f);
    const K1: Shot = { pos: add(b, [-0.55, 0.14, -1.5]), at: add(b, [-0.02, 0.03, 0]), fov: 40 };
    const K2: Shot = { pos: add(b, [0.95, 0.12, -0.62]), at: add(birdToWorld(b, BIRD_ROT, BS, BEAK_PEBBLE), [-0.08, 0, 0]), fov: 34 };
    const K3: Shot = { pos: add(b, [0.2, -0.36, -0.55]), at: add(birdToWorld(b, BIRD_ROT, BS, CLAW_PEBBLE(SIDE)), [0, -0.02, 0]), fov: 30 };
    if (f < 541) {
      const k12 = io(ck(f, 425, 455)), k23 = io(ck(f, 498, 512));
      return mixShot(mixShot(K1, K2, k12), K3, k23);
    }
    const p = peb(f);
    const u = io(ck(f, 548, 612));
    const K4: Shot = { pos: add(p, mixV([-0.32, 0.36, -0.26], [-2.4, 4.4, -1.7], u)), at: mixV(add(p, [0.12, -0.3, 0.02]), add(PB, [0, 0.9, 0]), u * u), fov: lerp(50, 44, u) };
    return mixShot(K3, K4, io(ck(f, 541, 556)));
  }
  if (f < 690) {
    const k = io(ck(f, 612, 690));
    return { pos: [PB[0] - 4.4 + 0.4 * k, PB[1] + 1.25, PB[2] + 1.6 - 0.2 * k], at: [PB[0], PB[1] + 0.8, PB[2]], fov: 40 };
  }
  const k = io(ck(f, 700, 824));
  return { pos: [PB[0] + 0.5, PB[1] + 1.3 + 2.2 * k, 199 + 1.5 * k], at: [PB[0] - 0.5, PB[1] + 1.7 - 0.5 * k, 180 - 2 * k], fov: 46 };
};

// ------------------------------------------------------------------ light
const darkK = (f: number) => (f < 124 ? 0 : f < 234 ? 0.55 * ck(f, 124, 234) : f < 371 ? 0.55 + 0.15 * ck(f, 234, 371) : f < 690 ? 0.7 : 0.7 + 0.1 * ck(f, 690, 760));
const band = (f: number) => (f < 110 ? 0 : f < 234 ? 0.9 * io(ck(f, 110, 225)) : f < 371 ? 0.9 - 0.3 * ck(f, 234, 300) : 0.6);

// ------------------------------------------------------------------ 2D cast per shot
type Actor = { key: string; at: V3; look: GolLook; pose: GolPose; h?: number; opacity?: number };
const blinkAt = (f: number, a: number) => cl(1 - Math.abs(f - a) / 3);
const castAt = (f: number): Actor[] => {
  const t = f / FPS;
  if (f < 81) {
    const up = io(ck(f, 40, 62));
    return [
      { key: "a", at: PA, look: LOOK.a, pose: { view: "front", arms: "spear", lookX: 0.35 * (1 - up), lookY: -up, headUp: up, wide: 0.6 * io(ck(f, 52, 72)), brow: 0.15 + 0.55 * up, mouth: f > 58 ? "o" : "flat", open: 0.3 + 0.4 * io(ck(f, 58, 75)), blink: blinkAt(f, 24), tilt: -4 * up + Math.sin(t * 2) * 1.5 } },
      { key: "d", at: on(7.5, 172.6), look: LOOK.d, pose: { view: "3q", flip: true, arms: "down", lookX: -0.6, brow: -0.2, mouth: "flat", blink: blinkAt(f, 50) } },
      { key: "e", at: on(10.5 , 167.2 - t * 1.2), look: LOOK.e, pose: { view: "side", flip: true, arms: "pump", walk: t * 6.5, amp: 0.9, mouth: "flat" } },
      { key: "f", at: on(13, 175.5), look: LOOK.f, pose: { view: "front", arms: "down", lookX: -0.4, mouth: "flat", blink: blinkAt(f, 66) } },
    ];
  }
  if (f < 234) {
    const k = ck(f, 81, 234);
    return [{ key: "a", at: PA, look: LOOK.a, pose: { view: "back", arms: "spear", headUp: 0.6 + 0.3 * k, tilt: 2 } }];
  }
  if (f < 371) {
    const s = Math.sin(t * 3);
    return [
      { key: "d", at: on(3.6, 165.45), look: LOOK.d, pose: { view: "3q", flip: true, arms: "shield-up", headUp: 0.7, lookY: -1, lookX: -0.4, wide: 1, brow: 0.9, mouth: "grit", tilt: 3 * s } },
      { key: "e", at: on(2.2, 166.5), look: LOOK.e, pose: { view: "front", arms: "cover", headUp: 0.8, lookY: -1, lookX: 0.3, wide: 0.8, brow: 0.8, mouth: "o", open: 0.5 + 0.2 * s, blink: blinkAt(f, 300) } },
      { key: "c", at: on(1.0, 165.72), look: LOOK.c, pose: { view: "front", arms: "down", headUp: 1, lookY: -1, lookX: -0.2 + 0.4 * Math.sin(t * 1.3), wide: 0.4 + 0.6 * io(ck(f, 234, 262)), brow: 0.4 + 0.5 * io(ck(f, 234, 262)), mouth: "o", open: 0.4 + 0.5 * io(ck(f, 255, 275)), tilt: -3 + 2 * s } },
    ];
  }
  if (f >= 556 && f < 612) {
    const scared = io(ck(f, 578, 600));
    return [{ key: "b", at: PB, look: LOOK.b, pose: { view: "front", arms: scared > 0.5 ? "shield-up" : "spear", headUp: 0.6 + 0.4 * scared, lookY: -1, wide: scared, brow: 0.2 + 0.7 * scared, mouth: scared > 0.3 ? "o" : "flat", open: 0.4 + 0.6 * scared } }];
  }
  if (f >= 612 && f < 690) {
    if (f >= HIT + 2) return [];
    return [{ key: "b", at: PB, look: LOOK.b, pose: { view: "front", arms: "shield-up", headUp: 1, lookY: -1, lookX: -0.3, wide: 1, brow: 0.9, mouth: "o", open: 1, recoil: io(ck(f, 612, HIT)) * 0.5 } }];
  }
  if (f >= 690) {
    const runners: Actor[] = [];
    const R = [
      { look: LOOK.c, x: -0.5, z0: 188, v: 4.6, d: 0, arms: "shield-up" as const },
      { look: LOOK.e, x: 0.75, z0: 187, v: 5.0, d: 12, arms: "pump" as const },
      { look: LOOK.d, x: -0.15, z0: 186, v: 4.8, d: 26, arms: "shield-up" as const },
      { look: LOOK.a, x: 0.95, z0: 186.5, v: 5.2, d: 40, arms: "pump" as const },
      { look: LOOK.f, x: -0.95, z0: 185.5, v: 5.0, d: 54, arms: "cover" as const },
      { look: LOOK.b, x: 0.3, z0: 185, v: 5.4, d: 70, arms: "pump" as const },
    ];
    R.forEach((r, i) => {
      if (f < 690 + r.d) return;
      const tt = (f - 690 - r.d) / FPS;
      const z = r.z0 + r.v * tt;
      if (z > 197.3) return;
      runners.push({ key: `r${i}`, at: on(PB[0] + r.x, z), look: r.look, pose: { view: "front", arms: r.arms, walk: tt * 12 + i, amp: 1.7, wide: 1, brow: 0.9, mouth: i % 2 ? "o" : "grit", open: 0.8, lookX: i % 2 ? 0.5 : -0.5, lookY: -0.3, tilt: Math.sin(tt * 12 + i) * 4 } });
    });
    return runners;
  }
  return [];
};

// ------------------------------------------------------------------ 3D world
const World: React.FC<{ f: number; shot: Shot }> = ({ f, shot }) => {
  const t = f / FPS;
  const L = mixLight(TOON_MORNING, TOON_STORM, darkK(f));
  const flockArrive = f < 234 ? 0.12 * ck(f, 150, 234) : f < 371 ? 0.12 + 0.88 * io(ck(f, 234, 330)) : 1;
  const inS4 = f >= 371 && f < 612;
  const focus: V3 = f < 81 ? add(PA, [0, 1.36, 0]) : f < 234 ? shot.at : f < 371 ? add(on(1.2, 165.6), [0, 1.4, 0]) : f < 541 ? bird(f) : f < 612 ? peb(f) : f < 690 ? add(PB, [0, 1, 0]) : [PB[0], PB[1] + 1.4, 190];
  const range = f < 81 ? 1.2 : f < 234 ? 300 : f < 371 ? 3 : f < 541 ? 0.8 : f < 612 ? 1.6 + 3 * ck(f, 556, 612) : f < 690 ? 4 : 14;
  return (
    <>
      <Atmosphere L={L} dark={band(f)} at={[PA[0], 0, 170]} shadow={70} />
      <CameraRig shot={shot} />
      <MakkahValley smooth />
      <ToonClouds c={[0, 0, 170]} tint={darkK(f) * 0.75} west={band(f)} />
      <ConeTents c={[-34, 0, 228]} n={30} r={18} />
      <Army3D c={[0, 0, 158]} rows={14} cols={26} march={3} t={t} cam={shot.pos} near={f >= 690 ? 9 : f >= 612 ? 8.5 : 6} toon panic={f >= 690 ? io(ck(f, 690, 800)) : f >= 640 ? 0.12 * ck(f, 640, 690) : 0} />
      <Flock3D c={inS4 ? [0, 40, 172] : f < 234 ? [-8, 34, 166] : f < 371 ? [4, 18, 166] : [0, 30, 176]} t={t} n={1800} spread={inS4 ? 36 : f < 371 && f >= 234 ? 30 : 50} arrive={flockArrive} dive={f >= 690 ? 0.25 : 0} scale={f >= 234 && f < 371 ? 2.2 : 1.6} />
      {inS4 && <pointLight position={shot.pos} intensity={2.6} distance={6} decay={1} color="#fff0dc" />}
      {f >= 541 && f < 612 && <Pebbles3D c={[IMPACT[0] - 2, IMPACT[1], 170]} t0={546 / FPS} t={t} dur={3.2} n={380} spread={22} />}
      {f >= 612 && f < 690 && <Pebbles3D c={[PB[0] - 3, PB[1], PB[2] - 7]} t0={600 / FPS} t={t} dur={3.5} n={160} spread={14} />}
      {f >= 690 && <Pebbles3D c={[PB[0] - 4, PB[1], 178]} t0={680 / FPS} t={t} dur={5} n={520} spread={30} />}
      {f >= 690 && <Pebbles3D c={[PB[0], PB[1], 189]} t0={690 / FPS} t={t} dur={4.5} n={120} spread={7} />}
      {f >= 690 && <Dust3D c={[PB[0], PB[1] + 1, 184]} t={t} r={18} n={420} size={0.06} />}
      <PostFX focus={focus} range={range} bloom={0.4} saturation={0.32} contrast={0.12} />
    </>
  );
};

// ------------------------------------------------------------------ 2D layer: puppets, dust, streaks
const Overlay: React.FC<{ f: number; shot: Shot }> = ({ f, shot }) => {
  const cam = shotCamera(shot, W, HH);
  const actors = castAt(f)
    .map((a) => {
      const h = a.h ?? HT;
      const head = project(cam, add(a.at, [0, (h * GOL_HEAD_Y) / GOL_UNITS, 0]), W, HH);
      const s = (head.pxPerM * h) / GOL_UNITS;
      return { a, head, s };
    })
    .filter((p) => p.head.inFront && p.s > 1)
    .sort((p, q) => q.head.dist - p.head.dist);
  // impact + aftermath (S5)
  const imp = project(cam, IMPACT, W, HH);
  const dustK = (f - HIT) / 48;
  const helmet = f >= 646 && f < 690 ? project(cam, add(IMPACT, [0.4 * io(ck(f, 646, 686)), 0.12, 0.9 * io(ck(f, 646, 686))]), W, HH) : null;
  const spearA = project(cam, add(IMPACT, [-0.6, 0.03, -0.35]), W, HH), spearB = project(cam, add(IMPACT, [1.1, 0.03, 0.25]), W, HH);
  const pebNow = f >= REL && f <= HIT ? project(cam, peb(f), W, HH) : null;
  const pebPrev = f >= REL && f <= HIT ? project(cam, peb(Math.max(REL, f - 3)), W, HH) : null;
  const pebR = pebNow ? Math.max(8, Math.min(160, pebNow.pxPerM * 0.04)) : 0;
  const fall = f >= 556 && f < 612 ? io(ck(f, 556, 572)) : 0;
  const bc = f >= 371 && f < 612 ? project(cam, add(bird(f), [0, -0.02, 0]), W, HH) : null;
  const bAhead = bc ? project(cam, add(bird(f), [0.3, -0.02, 0]), W, HH) : null;
  return (
    <svg width={W} height={HH} viewBox={`0 0 ${W} ${HH}`} style={{ position: "absolute", inset: 0 }}>
      {f >= 650 && f < 690 && (
        <g opacity={io(ck(f, 650, 668))}>
          <line x1={spearA.x} y1={spearA.y} x2={spearB.x} y2={spearB.y} stroke="#1c1510" strokeWidth={Math.max(4, spearA.pxPerM * 0.06)} strokeLinecap="round" />
          <line x1={spearA.x} y1={spearA.y} x2={spearB.x} y2={spearB.y} stroke="#8a5a30" strokeWidth={Math.max(2, spearA.pxPerM * 0.03)} strokeLinecap="round" />
        </g>
      )}
      {bc && bAhead && bc.inFront && <ToonBird x={bc.x} y={bc.y} s={bc.pxPerM / 5.3} t={f / FPS} flip={bAhead.x < bc.x} released={f >= REL} />}
      {actors.map(({ a, head, s }) => (
        <GolSir key={a.key} x={head.x} y={head.y + GOL_HEAD_Y * s} s={s} look={a.look} pose={a.pose} opacity={a.opacity} />
      ))}
      <ToonDust x={imp.x} y={imp.y} r={imp.pxPerM * 1.5} k={dustK} seed={3} />
      {helmet && (
        <g transform={`translate(${helmet.x} ${helmet.y}) rotate(${(f - 646) * 9}) scale(${helmet.pxPerM * 0.2})`}>
          <path d="M-1 0.2 A 1 1 0 0 1 1 0.2 Z" fill="#b8843a" stroke="#1c1510" strokeWidth={0.12} />
          <rect x={-1.08} y={0.1} width={2.16} height={0.24} rx={0.1} fill="#7a4e20" stroke="#1c1510" strokeWidth={0.08} />
        </g>
      )}
      {pebNow && pebPrev && pebNow.inFront && (
        <g>
          {(() => {
            const dx = pebPrev.x - pebNow.x, dy = pebPrev.y - pebNow.y, d = Math.hypot(dx, dy) || 1;
            const len = Math.min(pebR * 9, d * 3 + (f < 612 ? pebR * 2 : 80)) * ck(f, REL + 2, REL + 12);
            const ux = dx / d, uy = f < 612 ? dy / d : -1, nx = -uy, ny = ux;
            const tx = pebNow.x + (f < 612 ? ux : 0) * len, ty = pebNow.y + uy * len;
            return <path d={`M${pebNow.x + nx * pebR * 0.9} ${pebNow.y + ny * pebR * 0.9} L${tx} ${ty} L${pebNow.x - nx * pebR * 0.9} ${pebNow.y - ny * pebR * 0.9} Z`} fill="#fff3dc" opacity={0.65} />;
          })()}
          <ellipse cx={pebNow.x} cy={pebNow.y} rx={pebR} ry={pebR * 0.85} fill="#8c5636" stroke="#1c1510" strokeWidth={Math.max(2.5, pebR * 0.09)} />
          <circle cx={pebNow.x - pebR * 0.3} cy={pebNow.y - pebR * 0.35} r={pebR * 0.25} fill="#c8946a" />
        </g>
      )}
      {f >= HIT && f < HIT + 5 && <circle cx={imp.x} cy={imp.y - 20} r={40 + (f - HIT) * 50} fill="#fff6dc" opacity={0.55 * (1 - (f - HIT) / 5)} />}
      {/* speed lines while the camera falls with the pebble */}
      {fall > 0 &&
        Array.from({ length: 16 }, (_, i) => {
          const x = ((i * 137.5 + 40) % W) + Math.sin(i * 3.1) * 30;
          const y0 = ((((f * 70 + i * 260) % (HH + 600)) + HH + 600) % (HH + 600)) - 300;
          return <line key={i} x1={x} y1={HH - y0} x2={x} y2={HH - y0 + 220 + (i % 3) * 80} stroke="#fff" strokeOpacity={0.22 * fall} strokeWidth={4 + (i % 3) * 2} strokeLinecap="round" />;
        })}
    </svg>
  );
};

// ------------------------------------------------------------------ captions: one word at a time
const WORDS = LINES.flatMap((l, li) => l.words.map(([w, s], i) => ({ w, a: l.at + Math.round(s * FPS), b: i + 1 < l.words.length ? l.at + Math.round(l.words[i + 1][1] * FPS) : LINE_END[li] + 4 })));
const Caption: React.FC<{ f: number }> = ({ f }) => {
  const w = WORDS.find((x) => f >= x.a && f < x.b);
  if (!w) return null;
  const pop = 1 + 0.18 * (1 - io(ck(f, w.a, w.a + 4)));
  return (
    <AbsoluteFill style={{ alignItems: "center", top: HH * 0.61, height: 200 }}>
      <div
        style={{
          transform: `scale(${pop})`,
          fontFamily: "'DejaVu Sans', Inter, sans-serif",
          fontWeight: 900,
          fontSize: 104,
          color: "#fff",
          WebkitTextStroke: "16px #111",
          paintOrder: "stroke fill",
          textShadow: "0 8px 0 rgba(0,0,0,0.35)",
          letterSpacing: 1,
          whiteSpace: "nowrap",
        }}
      >
        {w.w}
      </div>
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sound
const SFX: { file: string; from: number; to: number; vol: number; fade?: number }[] = [
  { file: "sfx/real/desert-bed.mp3", from: 0, to: 824, vol: 0.16, fade: 20 },
  { file: "sfx/real/crowd-murmur.mp3", from: 0, to: 240, vol: 0.14, fade: 30 },
  { file: "sfx/real/army-march.mp3", from: 0, to: 200, vol: 0.12, fade: 30 },
  { file: "sfx/real/flock.mp3", from: 150, to: 824, vol: 0.32, fade: 60 },
  { file: "sfx/real/crowd-gasps.mp3", from: 236, to: 330, vol: 0.28, fade: 12 },
  { file: "sfx/real/wings.mp3", from: 371, to: 545, vol: 0.5, fade: 12 },
  { file: "sfx/whoosh.wav", from: 538, to: 600, vol: 0.38, fade: 6 },
  { file: "sfx/real/pebbles.mp3", from: 556, to: 790, vol: 0.42, fade: 15 },
  { file: "sfx/real/rock-impact.mp3", from: HIT - 1, to: HIT + 60, vol: 0.6, fade: 4 },
  { file: "sfx/real/sand-thud.mp3", from: HIT, to: HIT + 40, vol: 0.45, fade: 4 },
  { file: "sfx/real/crowd-angry.mp3", from: 690, to: 824, vol: 0.4, fade: 18 },
  { file: "sfx/real/step-sand.mp3", from: 700, to: 800, vol: 0.3, fade: 12 },
];
const talking = (f: number) => LINES.some((l, i) => f >= l.at && f < LINE_END[i]);

export const ToonKankarTest: React.FC = () => {
  const f = useCurrentFrame();
  const shot = shotAt(f);
  const dip = CUTS.reduce((m, c) => Math.max(m, 1 - Math.abs(f - c) / 6), 0) * 0.5;
  const end = io(ck(f, 800, 824));
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <World3D w={W} h={HH}>
        <World f={f} shot={shot} />
      </World3D>
      <Overlay f={f} shot={shot} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(20,8,0,0.38) 100%)" }} />
      <Caption f={f} />
      <AbsoluteFill style={{ background: "#000", opacity: Math.max(dip, end) }} />
      {LINES.map((l) => (
        <Sequence key={l.file} from={l.at}>
          <Audio src={staticFile(`voice/haathi-jo-ruk-gaya/${l.file}`)} />
        </Sequence>
      ))}
      {SFX.map((s, i) => (
        <Sequence key={i} from={s.from} durationInFrames={s.to - s.from}>
          <Audio
            src={staticFile(s.file)}
            loop={s.to - s.from > 200}
            volume={(fr) => {
              const fd = s.fade ?? 8;
              const g = Math.min(1, fr / fd, (s.to - s.from - fr) / fd);
              return Math.max(0, g) * s.vol * (talking(s.from + fr) ? 0.6 : 1);
            }}
          />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ turnaround sheet of the GolSir soldiers
export const GolSirSheet: React.FC = () => {
  const views: GolPose[] = [
    { view: "front", arms: "spear" },
    { view: "3q", arms: "down" },
    { view: "side", arms: "down" },
    { view: "back", arms: "spear" },
    { view: "front", arms: "shield-up", headUp: 1, lookY: -1, wide: 1, brow: 0.9, mouth: "o", open: 1 },
    { view: "side", arms: "pump", walk: 1.2, amp: 1.7, wide: 1, brow: 0.9, mouth: "grit" },
  ];
  const f = useCurrentFrame();
  const keys = f === 0 ? ["a", "b", "c"] : ["d", "e", "f"];
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#f6e6c8, #e8c89a)" }}>
      <svg width={1920} height={1080}>
        {keys.map((k, r) => views.map((p, c) => <GolSir key={`${k}${c}`} x={190 + c * 308} y={330 + r * 345} s={56} look={LOOK[k]} pose={p} />))}
      </svg>
    </AbsoluteFill>
  );
};
