// "Phir gunah, phir tauba" (Sahih Muslim 2758): 9:16 Short in the hybrid 3D style of aabid-ki-kasam
// (skill `hybrid-3d`): the three.js night town with our 2D puppet as a cut-out. One place: the man's doorstep.
// Transition object: footprints in the dust (out = the fall, back = the tauba), washed away by rain at the reveal.
// Allah is never depicted: His words are only narration, the camera rises to an empty night sky. The sin is never
// shown or named (an open door, a dark lane, his back).

import React from "react";
import * as THREE from "three";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx } from "../film/types";
import { blink, easeBack, kf, VH, VW } from "../kit";
import { DustMotes } from "../library/Courtyard";
import { FlashFx, LightLeak } from "../library/Fx";
import { Matka } from "../library/Village";
import { BASE_POSE, LOOKS, Musafir, type MusafirPose } from "../Musafir";
import { MusafirFront, type FrontPose } from "../FrontFace";
import { Cat2D, CAT_BASE } from "../Cat2D";
import { Blob, CameraRig, hash2, moveShot, PostFX, project, shotCamera, type Shot, type V3 } from "../../three-d/library/World3D";
import { Diya3D, HangingCloth, NightClouds, NightLights, NightSky, Porch, Street, STREET, TownRows, WallLamp } from "../../three-d/library/NightTown";

// ------------------------------------------------------------------ timeline (nominal frames, 30 fps; the voice stretches it)
const S1 = 0;
const S2 = 300;
const S3 = 540;
const S4 = 960;
const S5 = 1380;
const S6 = 1830;
const S7 = 2130;
const S8 = 2550;
const S9 = 2880;
const END = 3210;

// ------------------------------------------------------------------ set (meters)
const BANDA = LOOKS.banda;
const MAT: V3 = [-2.45, 0.3, 0.2]; // where he kneels on the doorstep
const LAMP: V3 = [-2.2, 0.31, 1.05];
const EDGE: [number, number] = [-1.7, 0.5]; // foot of the doorstep, where the prints start
const FAR: [number, number] = [0.6, -10]; // down the lane, where the prints vanish
const clampK = (f: number, a: number, b: number) => Math.max(0, Math.min(1, (f - a) / (b - a)));
const lin = (k: number) => k;
const walkAlong = (k: number, side: number): V3 => [EDGE[0] + (FAR[0] + side - EDGE[0]) * k, 0, EDGE[1] + (FAR[1] - EDGE[1]) * k];

// ------------------------------------------------------------------ footprints: 3 lines out, 3 back
type Line = { side: number; back: boolean; grow: [number, number] };
const LINES: Line[] = [
  { side: -0.25, back: false, grow: [S2 + 130, S3] },
  { side: 0.2, back: true, grow: [S3, S3 + 130] },
  { side: -0.55, back: false, grow: [S5 + 140, S5 + 230] },
  { side: 0.5, back: true, grow: [S5 + 230, S5 + 310] },
  { side: -0.85, back: false, grow: [S7 + 40, S7 + 120] },
  { side: 0.8, back: true, grow: [S7 + 250, S7 + 340] },
];
/** 0..1: how much of a line exists at frame f. The hook (flash-forward) shows all six. */
const lineK = (l: Line, f: number) => (f < S2 ? 1 : clampK(f, l.grow[0], l.grow[1]));
/** Rain washes the prints one by one (s8). */
const washAt = (i: number, n: number, f: number) => 1 - clampK(f, S8 + 30 + (i / n) * 120, S8 + 50 + (i / n) * 120);

const Footprints: React.FC<{ f: number }> = ({ f }) => {
  const prints: React.ReactNode[] = [];
  LINES.forEach((l, li) => {
    const k = lineK(l, f);
    if (k <= 0) return;
    const n = 26;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      // a walk away draws from the doorstep outwards, a walk back from the lane inwards
      const shown = l.back ? 1 - u <= k : u <= k;
      if (!shown) continue;
      const [x, , z] = walkAlong(u, l.side);
      const lr = i % 2 ? 1 : -1;
      const ang = Math.atan2(FAR[0] + l.side - EDGE[0], FAR[1] - EDGE[1]) + (l.back ? Math.PI : 0);
      const o = (0.55 - u * 0.2) * washAt(li * n + i, LINES.length * n, f) * (0.85 + hash2(i, li) * 0.3);
      if (o <= 0.01) continue;
      prints.push(
        <mesh key={`${li}-${i}`} position={[x + Math.cos(ang) * 0.09 * lr, 0.021 + li * 0.0005, z - Math.sin(ang) * 0.09 * lr]} rotation={[-Math.PI / 2, 0, ang]} scale={[0.055, 0.12, 1]}>
          <circleGeometry args={[1, 14]} />
          <meshBasicMaterial color="#120c1a" transparent opacity={o} depthWrite={false} />
        </mesh>,
      );
    }
  });
  return <>{prints}</>;
};

// ------------------------------------------------------------------ rain + time of day
const rainAt = (f: number) => (f >= S8 ? clampK(f, S8, S8 + 30) * (1 - clampK(f, S9 + 60, S9 + 200) * 0.85) : 0);
const dawnAt = (f: number) => (f >= S5 && f < S5 + 100 ? Math.sin(clampK(f, S5, S5 + 100) * Math.PI) * 0.9 : f >= S9 ? clampK(f, S9 + 40, S9 + 200) : 0);
const flameAt = (f: number) => {
  if (f >= S6 && f < S7) return 0.8 + Math.sin(f / 3) * 0.2; // wind bends it, it stays
  if (f >= S7 + 120 && f < S7 + 260) return 0.55; // the whisper: the flame shrinks
  return 1;
};

// ------------------------------------------------------------------ cameras (one per shot, 3D and cut-outs share it)
type Seg = [number, number, Shot, Shot];
const HOOK_A: Shot = { pos: [1.4, 0.35, -6.5], at: [-0.4, 0.05, -2.5], fov: 44 };
const HOOK_B: Shot = { pos: [0.7, 0.7, -2.6], at: [-2.0, 0.55, 0.4], fov: 46 };
const SKY_LOW: Shot = { pos: [-0.6, 1.2, 2.6], at: [-2.4, 0.9, 0.3], fov: 40 };
const SKY_UP: Shot = { pos: [-0.9, 1.6, 2.3], at: [-1.2, 30, -40], fov: 50 };
const SHOTS: Seg[] = [
  // s1 hook: low along the six lines of prints, then up to the bowed man and the lamp
  [S1, S1 + 160, HOOK_A, HOOK_B],
  [S1 + 160, S2, HOOK_B, { pos: [0.9, 1.3, -1.6], at: [-2.4, 0.8, 0.4], fov: 44 }],
  // s2: high wide of the sleeping lane, then behind him as he walks away
  [S2, S2 + 110, { pos: [1.0, 9, 9], at: [-1.6, 0.4, -2], fov: 46 }, { pos: [0.8, 2.6, 5.4], at: [-2.0, 0.9, 0.4], fov: 42 }],
  [S2 + 110, S3, { pos: [-1.0, 1.7, 2.6], at: [-0.6, 1.0, -3.0], fov: 42 }, { pos: [-0.4, 1.6, 0.4], at: [0.4, 1.0, -8.0], fov: 42 }],
  // s3: he walks back (front), the prints insert, kneels (in-depth medium), face close-up
  [S3, S3 + 130, { pos: [-1.2, 1.5, 2.8], at: [0.0, 1.0, -6.0], fov: 38 }, { pos: [-1.0, 1.4, 2.2], at: [-1.2, 0.9, -1.5], fov: 38 }],
  [S3 + 130, S3 + 190, { pos: [-0.9, 0.5, -1.0], at: [-0.3, 0.0, -3.4], fov: 40 }, { pos: [-1.1, 0.45, -0.6], at: [-0.6, 0.0, -3.0], fov: 40 }],
  [S3 + 190, S3 + 320, { pos: [0.6, 0.9, 3.0], at: [-2.4, 0.8, 0.3], fov: 40 }, { pos: [0.2, 0.85, 2.4], at: [-2.4, 0.8, 0.3], fov: 38 }],
  [S3 + 320, S4, { pos: [0.2, 0.85, 2.4], at: [-2.4, 0.8, 0.3], fov: 38 }, { pos: [0.0, 0.85, 2.1], at: [-2.4, 0.8, 0.3], fov: 36 }],
  // s4: from his bowed head the camera rises to the empty sky, then floats back down to the steady flame
  [S4, S4 + 200, SKY_LOW, SKY_UP],
  [S4 + 200, S5, { pos: [-1.0, 1.7, 2.2], at: [-1.4, 26, -40], fov: 50 }, { pos: [-0.2, 0.55, 2.6], at: [-2.3, 0.4, 0.9], fov: 38 }],
  // s5: dawn montage on the empty doorstep, top-down on his feet at the edge, he returns slower, face away
  [S5, S5 + 100, { pos: [1.6, 2.2, 4.4], at: [-2.2, 0.5, 0.2], fov: 42 }, { pos: [1.2, 2.0, 3.8], at: [-2.2, 0.5, 0.2], fov: 42 }],
  [S5 + 100, S5 + 230, { pos: [-1.6, 3.6, 0.9], at: [-1.6, 0, 0.3], fov: 44 }, { pos: [-1.4, 3.0, 0.6], at: [-1.2, 0, -0.4], fov: 44 }],
  [S5 + 230, S5 + 380, { pos: [1.4, 1.3, 3.4], at: [-0.6, 0.8, -4.0], fov: 40 }, { pos: [0.9, 1.0, 2.6], at: [-2.2, 0.7, 0.0], fov: 38 }],
  [S5 + 380, S6, { pos: [0.9, 1.0, 2.6], at: [-2.2, 0.7, 0.0], fov: 38 }, { pos: [0.7, 0.9, 2.2], at: [-2.2, 0.7, 0.0], fov: 36 }],
  // s6: low past the bending flame up to the sky, then top-down on two lines out, two back
  [S6, S6 + 180, { pos: [-1.5, 0.5, 2.0], at: [-2.2, 0.6, 0.9], fov: 40 }, { pos: [-1.6, 1.0, 2.2], at: [-2.0, 24, -30], fov: 48 }],
  [S6 + 180, S7, { pos: [-0.8, 7.5, 0.5], at: [-0.8, 0, -2.6], fov: 46 }, { pos: [-0.9, 6.4, 0.2], at: [-0.9, 0, -2.4], fov: 44 }],
  // s7: his shadow leaves through the door (the one shock), the whisper close-up, the hook replay, forehead on the step
  [S7, S7 + 120, { pos: [1.6, 1.0, 3.6], at: [-2.6, 1.0, -0.6], fov: 40 }, { pos: [1.2, 1.1, 3.0], at: [-1.0, 0.6, -3.0], fov: 40 }],
  [S7 + 120, S7 + 260, { pos: [0.2, 0.85, 2.4], at: [-2.4, 0.8, 0.3], fov: 36 }, { pos: [0.1, 0.85, 2.2], at: [-2.4, 0.8, 0.3], fov: 34 }],
  [S7 + 260, S7 + 340, HOOK_A, HOOK_B],
  [S7 + 340, S8, { pos: [-0.1, 0.6, 3.2], at: [-2.4, 0.6, 0.2], fov: 42 }, { pos: [-0.3, 0.55, 2.8], at: [-2.4, 0.6, 0.2], fov: 40 }],
  // s8: rain washes the prints (the hook shot, reversed), then his wet face looking up
  [S8, S8 + 190, HOOK_B, HOOK_A],
  [S8 + 190, S9, { pos: [0.2, 0.85, 2.4], at: [-2.4, 0.8, 0.3], fov: 36 }, { pos: [0.0, 0.85, 2.0], at: [-2.4, 0.8, 0.3], fov: 34 }],
  // s9: crane down from the clearing sky to the clean doorstep at dawn, held on him and the lamp
  [S9, S9 + 170, { pos: [-0.2, 5.0, 5.0], at: [-2.2, 1.4, -0.4], fov: 46 }, { pos: [0.6, 1.4, 3.6], at: [-2.2, 0.6, 0.4], fov: 42 }],
  [S9 + 170, END, { pos: [0.6, 1.4, 3.6], at: [-2.2, 0.6, 0.4], fov: 42 }, { pos: [0.0, 1.0, 2.6], at: [-2.3, 0.6, 0.5], fov: 38 }],
];
const segAt = (f: number) => SHOTS.find(([a, b]) => f >= a && f < b) ?? SHOTS[SHOTS.length - 1];
const shotAt = (f: number): Shot => {
  const s = segAt(f);
  const sh = moveShot(f, s[0], s[1], s[2], s[3]);
  const br = Math.sin(f / 29) * 0.01;
  return { ...sh, pos: [sh.pos[0] + br, sh.pos[1] + Math.sin(f / 37) * 0.008, sh.pos[2]] };
};
/** Shot cuts (for the soft dissolve dips): every segment start that is not a continuous move. */
const CUTS = SHOTS.map((s) => s[0]).filter((a, i) => i > 0 && SHOTS[i - 1][3].pos.join() !== SHOTS[i][2].pos.join());

const focusAt = (f: number): [V3, number] => {
  const s = segAt(f)[0];
  if (s === S1 || s === S7 + 260 || s === S8) return [[-0.6, 0, -2.4], 3];
  if (s === S3 + 130) return [[-0.5, 0, -3.0], 1.2];
  if (s === S4 || s === S6) return [[-2.2, 0.6, 0.9], 6];
  if (s === S6 + 180 || s === S2 || s === S9) return [[-1, 0, -2], 20];
  return [MAT, 2.2];
};

// ------------------------------------------------------------------ the man (one actor; where he is decides the story)
type Actor = { key: string; at: V3; h: number; face: V3; draw: (s: number, flip: boolean) => React.ReactNode };
const pose = (f: number, p: Partial<MusafirPose>, seed = 0): MusafirPose => ({ ...BASE_POSE, time: f / 30, eyeOpen: blink(f, seed), ...p });
const man = (p: MusafirPose) => (s: number, flip: boolean) => <Musafir x={0} y={0} scale={s / 370} flip={flip} look={BANDA} pose={p} light="r" noShadow />;
/** Kneeling on the doorstep: bowed, hands up in dua, or forehead to the step (sajda = 0..1). */
const kneelPose = (f: number, o: { dua?: number; bow?: number; sajda?: number; talk?: number; brow?: number }) => {
  const t = f / 30;
  const dua = o.dua ?? 0;
  const sajda = o.sajda ?? 0;
  const breath = Math.sin(t * 1.6) * 2;
  return pose(f, {
    kneel: 1,
    lean: 8 + (o.bow ?? 0.6) * 14 + sajda * 55 + breath,
    headTilt: 10 + (o.bow ?? 0.6) * 18 - dua * 16 + sajda * 10,
    armF: [30 + dua * 80 - sajda * 10, 50 - dua * 30],
    armB: [20 + dua * 70 - sajda * 10, 40 - dua * 20],
    look: 0.2,
    brow: o.brow ?? -0.7,
    eyeOpen: sajda > 0.5 ? 0.1 : blink(f, 5) * 0.75,
    talk: o.talk ?? 0,
  }, 5);
};

const actorsAt = (f: number, ctx: SceneCtx): Actor[] => {
  const tb = ctx.talk("banda");
  const A: Actor[] = [];
  const kneel = (p: MusafirPose) => A.push({ key: "banda", at: MAT, h: 1.74, face: [1, 0, 0.2], draw: man(p) });
  const walker = (k: number, side: number, away: boolean, p: Partial<MusafirPose>) => {
    const at = walkAlong(k, side);
    A.push({ key: "banda", at, h: 1.74, face: away ? [0.2, 0, -1] : [-0.2, 0, 1], draw: man(pose(f, { walk: 1, step: k * 60, ...p }, 5)) });
  };
  if (f < S2) kneel(kneelPose(f, { bow: 1 })); // hook: the end of the story, bowed on the step
  else if (f < S2 + 110) {
    // he steps out of the door, stops on the step, looks back at the lamp... and goes down
    const k = clampK(f, S2 + 40, S2 + 70);
    const back = f > S2 + 70 && f < S2 + 100;
    A.push({ key: "banda", at: [MAT[0] + k * 0.6, 0.3 * (1 - clampK(f, S2 + 100, S2 + 110)), MAT[2] + 0.2], h: 1.74, face: back ? [-1, 0, 0.4] : [1, 0, -0.2], draw: man(pose(f, { walk: k > 0 && k < 1 ? 1 : 0, step: f / 4, look: back ? -0.8 : 0.4, brow: -0.6, headTilt: back ? 4 : 10 }, 5)) });
  } else if (f < S3) walker(clampK(f, S2 + 110, S3) * 0.9, -0.25, true, { lean: 8, headTilt: 12, look: -0.3 });
  else if (f < S3 + 130) walker(0.9 - clampK(f, S3, S3 + 130) * 0.9, 0.2, false, { lean: 10, headTilt: 26, brow: -0.9, armF: [6, 10], walk: 0.6 });
  else if (f < S3 + 190) {
    /* insert: only the prints */
  } else if (f < S3 + 320) kneel(kneelPose(f, { bow: 1, dua: clampK(f, S3 + 270, S3 + 310) }));
  else if (f < S5) kneel(kneelPose(f, { dua: 1, bow: 0.4, talk: tb }));
  else if (f < S5 + 100) {
    /* dawn montage: the empty step */
  } else if (f < S5 + 230) {
    // his feet stop at the edge... then step down
    const k = clampK(f, S5 + 150, S5 + 230);
    if (k <= 0) A.push({ key: "banda", at: [EDGE[0] - 0.3, 0.3, EDGE[1]], h: 1.74, face: [1, 0, -0.4], draw: man(pose(f, { headTilt: 18, brow: -0.8, look: 0.6 }, 5)) });
    else walker(k * 0.7, -0.55, true, { lean: 6, headTilt: 14 });
  } else if (f < S5 + 310) walker(0.7 - clampK(f, S5 + 230, S5 + 310) * 0.7, 0.5, false, { lean: 14, headTilt: 30, brow: -1, walk: 0.5 });
  else if (f < S6) kneel(kneelPose(f, { bow: 1, dua: f >= S5 + 380 ? clampK(f, S5 + 380, S5 + 400) : 0, talk: tb, brow: -1 }));
  else if (f < S7) kneel(kneelPose(f, { dua: 0.8, bow: 0.8 }));
  else if (f < S7 + 120) {
    /* the door: only his shadow leaves */
  } else if (f < S7 + 260) kneel(kneelPose(f, { bow: 1, brow: -1 }));
  else if (f < S7 + 340) walker(0.9 - clampK(f, S7 + 260, S7 + 340) * 0.9, 0.8, false, { lean: 18, headTilt: 34, brow: -1, walk: 0.45 });
  else if (f < S8) kneel(kneelPose(f, { sajda: clampK(f, S7 + 350, S7 + 380), talk: tb, brow: -1 }));
  else if (f < S9) kneel(kneelPose(f, { sajda: 1 - clampK(f, S8 + 150, S8 + 185), bow: 0.2, brow: 0.2 }));
  else kneel(kneelPose(f, { bow: 0.1, brow: 0.5, dua: 0.4 }));
  return A;
};

// ------------------------------------------------------------------ the 3D world
const fogColor = (dawn: number, rain: number) => new THREE.Color("#1c1a32").lerp(new THREE.Color("#3a3c52"), rain * 0.6).lerp(new THREE.Color("#d8a088"), dawn);

const World: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  const t = f / 30;
  const shot = shotAt(f);
  const [focus, range] = focusAt(f);
  const dawn = dawnAt(f);
  const rain = rainAt(f);
  const door = f >= S2 + 20 && f < S2 + 70 ? Math.sin(clampK(f, S2 + 20, S2 + 70) * Math.PI) : f >= S7 && f < S7 + 70 ? 1 - clampK(f, S7 + 56, S7 + 64) : 0;
  const flash = f >= S7 + 58 && f < S7 + 72 ? 1 - clampK(f, S7 + 58, S7 + 72) : 0;
  return (
    <>
      <fog attach="fog" args={[fogColor(dawn, rain), 18 - rain * 6, 130]} />
      <CameraRig shot={shot} />
      <NightLights at={[shot.at[0], 0, Math.max(-30, Math.min(6, shot.at[2]))]} dawn={dawn} />
      {flash > 0 && <ambientLight intensity={flash * 2.0} color="#c8d0ff" />}
      <NightSky dawn={dawn} />
      <NightClouds t={t * (1 + rain * 2)} />
      <Street />
      <TownRows t={t} lights={{ L1: 0.9, R1: 0.25, R2: 0.5 }} doors={{ L1: door }} />
      <Porch z={MAT[2]} />
      <Diya3D pos={LAMP} flame={flameAt(f)} t={t} light={1.7} />
      {[-6, -14, -22].map((z, i) => (
        <WallLamp key={z} x={i % 2 ? STREET - 0.15 : -STREET + 0.15} z={z} t={t} i={i} />
      ))}
      <HangingCloth z={-5} color="#6a4a8a" t={t} />
      <Footprints f={f} />
      {/* wet street sheen in the rain and at dawn */}
      {(rain > 0 || f >= S9) && (
        <mesh position={[0, 0.019, -4]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[STREET * 2, 20]} />
          <meshStandardMaterial color="#8090b0" metalness={0.6} roughness={0.25} transparent opacity={0.18 * Math.max(rain, f >= S9 ? 0.7 : 0)} />
        </mesh>
      )}
      {actorsAt(f, ctx).map((a) => (
        <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.24} />
      ))}
      <PostFX focus={focus} range={range} bloom={0.55} saturation={0.08} contrast={0.06} brightness={0.03 + dawn * 0.04} />
    </>
  );
};

// ------------------------------------------------------------------ the 2D layer
const NIGHT = "brightness(0.9)";

/** Frames with a front close-up: the full-body cut-out is hidden under it. */
const CU: [number, number][] = [[S3 + 320, S4], [S5 + 310, S6], [S7 + 120, S7 + 260], [S8 + 190, S9]];
const inCU = (f: number) => CU.some(([a, b]) => f >= a && f < b);

const CutOuts: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  const sg = segAt(f)[0];
  if (inCU(f) || sg === S6 + 180 || ((sg === S4 || sg === S6) && f > sg + 70)) return null; // top-down / looking at the sky
  const cam = shotCamera(shotAt(f), VW, VH);
  return (
    <>
      {actorsAt(f, ctx).map((a) => {
        const p = project(cam, a.at, VW, VH);
        const q = project(cam, [a.at[0] + a.face[0], a.at[1] + a.face[1], a.at[2] + a.face[2]], VW, VH);
        if (!p.inFront || p.x < -900 || p.x > VW + 900) return null;
        return (
          <g key={a.key} transform={`translate(${p.x} ${p.y})`} style={{ filter: NIGHT }}>
            {a.draw(p.pxPerM * a.h, q.x < p.x)}
          </g>
        );
      })}
    </>
  );
};

/** His long shadow leaving through the open door (s7): the sin is never shown, only the shadow goes. */
const ShadowLeaves: React.FC<{ f: number }> = ({ f }) => {
  if (f < S7 || f >= S7 + 120) return null;
  const k = clampK(f, S7 + 6, S7 + 56);
  const o = (1 - clampK(f, S7 + 56, S7 + 66)) * 0.75;
  return (
    <g opacity={o * 1.2} transform={`translate(${300 + k * 520} 1560) skewX(-38) scale(${1.4 + k * 0.6} 1.3)`}>
      <ellipse cx={0} cy={-330} rx={56} ry={64} fill="#08040e" />
      <path d="M -90 -260 Q 0 -300 90 -260 L 120 260 L 30 260 L 0 60 L -30 260 L -120 260 Z" fill="#08040e" />
    </g>
  );
};

/** A front close-up over the soft 3D background (lamp on one cheek, moon on the other). */
const FaceCU: React.FC<{ f: number; a: number; b: number; p: Partial<FrontPose>; push?: [number, number]; dx?: number; warm?: "l" | "r"; dark?: number; wet?: number }> = ({
  f,
  a,
  b,
  p,
  push = [1.75, 1.92],
  dx = 0,
  warm = "l",
  dark = 0,
  wet = 0,
}) => {
  const k = kf(f, [[a, 0], [b, 1]], lin);
  const s = push[0] + (push[1] - push[0]) * k;
  const drift = Math.sin(f / 46) * 10;
  return (
    <>
      <g transform={`translate(${VW / 2 + drift + dx} 1540)`} style={{ filter: `brightness(${0.95 - dark * 0.3})` }}>
        <MusafirFront x={0} y={0} s={s} look={BANDA} pose={{ t: f / 30, eyeOpen: blink(f, 5), ...p }} light={warm} />
      </g>
      <rect width={VW} height={VH} fill={`url(#warm-${warm})`} style={{ mixBlendMode: "screen" }} opacity={0.3 * (1 - dark * 0.6)} />
      <rect width={VW} height={VH} fill="url(#moon-cool)" style={{ mixBlendMode: "multiply" }} opacity={0.22 + dark * 0.25} />
      {wet > 0 &&
        [0, 1, 2, 3, 4, 5, 6].map((i) => {
          const y = ((f * (4 + (i % 3)) + i * 230) % 900) + 500;
          return <ellipse key={i} cx={VW / 2 - 160 + ((i * 97) % 320)} cy={y} rx={5} ry={9} fill="#dfe8ff" opacity={0.5 * wet} />;
        })}
    </>
  );
};

const Defs: React.FC = () => (
  <defs>
    <radialGradient id="warm-l" cx="0.1" cy="0.62" r="0.7">
      <stop offset="0" stopColor="#ff9a40" stopOpacity={0.8} />
      <stop offset="1" stopColor="#ff9a40" stopOpacity={0} />
    </radialGradient>
    <radialGradient id="warm-r" cx="0.9" cy="0.62" r="0.7">
      <stop offset="0" stopColor="#ff9a40" stopOpacity={0.8} />
      <stop offset="1" stopColor="#ff9a40" stopOpacity={0} />
    </radialGradient>
    <linearGradient id="moon-cool" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#ffffff" />
      <stop offset="1" stopColor="#6a5ab8" />
    </linearGradient>
  </defs>
);

const Rain: React.FC<{ f: number }> = ({ f }) => {
  const r = rainAt(f);
  if (r <= 0) return null;
  const drops = Array.from({ length: 90 }, (_, i) => {
    const x = (hash2(i, 3) * VW * 1.2 + f * 6) % (VW * 1.2) - 80;
    const y = (hash2(i, 7) * VH + f * (55 + hash2(i, 9) * 25)) % (VH + 200) - 100;
    return <line key={i} x1={x} y1={y} x2={x - 10} y2={y + 70} stroke="#cfd8ff" strokeWidth={2.4} opacity={0.35 * r} strokeLinecap="round" />;
  });
  return <g>{drops}</g>;
};

const Cat: React.FC<{ f: number }> = ({ f }) => {
  // a grey cat crosses the lane in the wide shot and sits by the lamp at dawn
  const cam = shotCamera(shotAt(f), VW, VH);
  let at: V3 | null = null;
  let walk = 0;
  if (f >= S2 && f < S2 + 110) {
    at = [1.6 - clampK(f, S2, S2 + 110) * 2.6, 0, -1.4];
    walk = 1;
  } else if (f >= S9 + 60) at = [-1.95, 0.3, 1.25];
  if (!at) return null;
  const p = project(cam, at, VW, VH);
  if (!p.inFront) return null;
  const cp = { ...CAT_BASE, walk, step: f / 3, sit: walk ? 0 : 1, time: f / 30, tail: 0.6, look: -0.4, headUp: f >= S9 ? 0.4 : 0, eyeOpen: blink(f, 9) };
  return (
    <g transform={`translate(${p.x} ${p.y})`} style={{ filter: NIGHT }}>
      <Cat2D x={0} y={0} scale={(p.pxPerM * 0.32) / 150} flip pose={cp} coat="grey" noShadow />
    </g>
  );
};

const Picture: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  const t = f / 30;
  const tb = ctx.talk("banda");
  return (
    <>
      <Defs />
      <CutOuts f={f} ctx={ctx} />
      <Cat f={f} />
      <ShadowLeaves f={f} />
      {/* face close-ups: dua 1 (ashamed), "kis munh se" (turned away), dua 2 (broken), the whisper, the wet face */}
      {f >= S3 + 320 && f < S4 && <FaceCU f={f} a={S3 + 320} b={S4} p={{ brow: -0.8, eyeOpen: 0.55, lookY: 0.7, talk: tb, hands: "dua", handsUp: clampK(f, S3 + 320, S3 + 345), turn: 0.3, tilt: 6 }} warm="l" />}
      {f >= S5 + 310 && f < S5 + 380 && <FaceCU f={f} a={S5 + 310} b={S5 + 380} p={{ brow: -1, lookX: -0.8, lookY: 0.5, turn: -0.5, tilt: -8 }} warm="r" push={[1.8, 1.95]} />}
      {f >= S5 + 380 && f < S6 && <FaceCU f={f} a={S5 + 380} b={S6} p={{ brow: -1, eyeOpen: 0.5, lookY: 0.6, talk: tb, hands: "dua", handsUp: clampK(f, S5 + 380, S5 + 410), tear: clampK(f, S5 + 400, S6), turn: 0.25 }} warm="l" push={[1.85, 2.05]} />}
      {f >= S7 + 120 && f < S7 + 260 && <FaceCU f={f} a={S7 + 120} b={S7 + 260} p={{ brow: -1, eyeOpen: 0.6, lookX: f > S7 + 200 ? 0.7 : -0.7, turn: f > S7 + 200 ? 0.45 : -0.45, tilt: 10 }} warm="r" dark={0.8} push={[1.9, 2.1]} />}
      {f >= S8 + 190 && f < S9 && <FaceCU f={f} a={S8 + 190} b={S9} p={{ brow: 0.3, eyeOpen: 0.8, lookY: -0.8, wide: 0.3, tear: 1, mouth: "neutral", turn: 0.1, tilt: -6 }} warm="l" push={[1.7, 1.95]} wet={1} />}
      <Rain f={f} />
      <g style={{ mixBlendMode: "screen" }}>
        <DustMotes t={t} x={0} y={300} w={VW} h={1400} n={f >= S9 ? 34 : 20} o={rainAt(f) > 0.3 ? 0.15 : 0.5} />
      </g>
      {/* soft foreground near the lens on the doorstep shots */}
      {segAt(f)[3].pos[1] < 1.2 && (
        <g filter="url(#blur8)" style={{ filter: "brightness(0.5)" }}>
          <Matka x={VW - 80 + Math.sin(t / 2) * 6} y={VH + 50} s={2.4} />
        </g>
      )}
    </>
  );
};

// ------------------------------------------------------------------ overlay (screen space)
const fade = (f: number, a: number, b: number, c: number, d: number) => interpolate(f, [a, b, c, d], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const t = f / 30;
  const big = { fontFamily: "'DejaVu Sans', Inter, sans-serif", fontWeight: 900, WebkitTextStroke: "10px #1a0820", paintOrder: "stroke fill", textAlign: "center" as const };
  const pop = (a: number) => interpolate(f, [a, a + 8], [0.8, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeBack });
  const hook = fade(f, S1 + 200, S1 + 210, S2 - 20, S2 - 6);
  // soft dissolve dips on shot changes and scene edges (no whips, one flash only in s7)
  const dip = Math.max(0, ...CUTS.map((c) => 1 - Math.abs(f - c) / 8)) * 0.85;
  const lightning = f >= S7 + 58 && f < S7 + 70 ? (f - S7 - 58 < 3 ? 0.8 : 0.15) : 0;
  const end1 = interpolate(f, [S9 + 150, S9 + 160], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const end2 = interpolate(f, [S9 + 165, S9 + 172], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const labels: [number, string][] = [
    [S3 + 8, tr(lang, { ur: "Pehli baar…", en: "The first time…" })],
    [S5 + 140, tr(lang, { ur: "Doosri baar…", en: "The second time…" })],
    [S7 + 10, tr(lang, { ur: "Teesri baar…", en: "The third time…" })],
  ];
  return (
    <>
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 240 }}>
        <div style={{ ...big, fontSize: 104, color: "#ffe7a8", opacity: hook, transform: `scale(${pop(S1 + 200)}) rotate(-2deg)` }}>{tr(lang, { ur: "Teesri baar bhi?", en: "A third time?" })}</div>
      </AbsoluteFill>
      {labels.map(([at, label]) => {
        const o = fade(f, at, at + 8, at + 60, at + 70);
        return o > 0 ? (
          <AbsoluteFill key={label} style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 220, opacity: o }}>
            <div style={{ ...big, fontSize: 64, color: "#efe6ff", WebkitTextStroke: "8px #1a0820" }}>{label}</div>
          </AbsoluteFill>
        ) : null;
      })}
      {dip > 0 && <AbsoluteFill style={{ background: "#0a0612", opacity: dip }} />}
      {lightning > 0 && (
        <svg width={VW} height={VH} style={{ position: "absolute", inset: 0 }}>
          <FlashFx k={lightning} w={VW} h={VH} color="#dfe6ff" />
        </svg>
      )}
      {f >= S9 && (
        <svg width={VW} height={VH} style={{ position: "absolute", inset: 0 }}>
          <LightLeak k={clampK(f, S9 + 40, S9 + 140)} t={t} w={VW} h={VH} color="#ffb070" color2="#ffd8a0" />
        </svg>
      )}
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 250 }}>
        <div style={{ ...big, fontSize: 80, color: "#ffe2a8", WebkitTextStroke: "9px #2a1408", opacity: end1, lineHeight: 1.15, padding: "0 70px", transform: `scale(${0.85 + end1 * 0.15})` }}>
          {tr(lang, { ur: "Darwaaza band nahi hota.", en: "The door never closes." })}
        </div>
        <div style={{ fontFamily: "'DejaVu Sans', sans-serif", fontWeight: 700, fontSize: 36, color: "#fff6e0", opacity: end2, marginTop: 26, textShadow: "0 2px 8px #000" }}>Sahih Muslim 2758</div>
      </AbsoluteFill>
    </>
  );
};

// ------------------------------------------------------------------ sound (nominal frames)
const s = (file: string, at: number, volume = 0.6, until?: number) => ({ file: `sfx/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const SFX: FilmVisuals["sfx"] = [
  s("heartbeat-slow.wav", S1, 0.35, S1 + 160),
  s("desert-wind.mp3", S1 + 120, 0.25, S2),
  s("door.wav", S2 + 20, 0.5),
  ...[S2 + 120, S2 + 145, S2 + 170, S2 + 195].map((a) => s("step.wav", a, 0.3)),
  ...[S3 + 10, S3 + 45, S3 + 80, S3 + 115].map((a) => s("step.wav", a, 0.25)),
  s("heartbeat-slow.wav", S3 + 190, 0.3, S3 + 320),
  s("breeze.wav", S4, 0.3, S5),
  s("shimmer.wav", S4 + 160, 0.25),
  s("birds.wav", S5, 0.2, S5 + 100),
  ...[S5 + 160, S5 + 190].map((a) => s("step.wav", a, 0.25)),
  ...[S5 + 240, S5 + 275].map((a) => s("step.wav", a, 0.2)),
  s("desert-wind.mp3", S6, 0.35, S6 + 180),
  s("door.wav", S7 + 4, 0.5),
  s("thunder.wav", S7 + 58, 0.6),
  s("heartbeat-slow.wav", S7 + 120, 0.35, S7 + 260),
  s("rewind.wav", S7 + 256, 0.25),
  ...[S7 + 270, S7 + 300].map((a) => s("step.wav", a, 0.2)),
  s("rain.mp3", S8, 0.4, S9 + 200),
  s("drip.wav", S9 + 200, 0.3),
  s("birds.wav", S9 + 120, 0.25),
  s("chime.wav", S9 + 150, 0.45),
];

// ------------------------------------------------------------------ scenes (beats = where each line starts)
const scene = (a: number, b: number, beats?: (number | null)[]) => ({
  nominal: [a, b] as [number, number],
  world: (f: number, ctx: SceneCtx) => <World f={f} ctx={ctx} />,
  render: (f: number, ctx: SceneCtx) => <Picture f={f} ctx={ctx} />,
  ...(beats ? { beats } : {}),
});

export const phirGunahPhirTaubaVisuals: FilmVisuals = {
  scenes: {
    "s1-hook": scene(S1, S2, [S1, S1 + 200]),
    "s2-banda": scene(S2, S3, [S2, S2 + 120]),
    "s3-pehli-dua": scene(S3, S4, [S3, S3 + 190, S3 + 330]),
    "s4-pehla-jawab": scene(S4, S5, [S4, S4 + 140]),
    "s5-doosri-baar": scene(S5, S6, [S5, S5 + 240, S5 + 385]),
    "s6-doosra-jawab": scene(S6, S7),
    "s7-teesri-baar": scene(S7, S8, [S7, S7 + 262, S7 + 345]),
    "s8-baarish": scene(S8, S9, [S8, S8 + 195]),
    "s9-end": scene(S9, END, [S9, S9 + 200]),
  },
  ambience: { file: "sfx/crickets.wav", volume: 0.12 },
  sfx: SFX,
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
};
