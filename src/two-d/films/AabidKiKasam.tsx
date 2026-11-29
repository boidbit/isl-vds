// "Aabid ki kasam" (Sahih Muslim 2621; full telling Sunan Abi Dawud 4901, Sahih): 9:16 Short, hybrid 3D style
// (skill `hybrid-3d`): a three.js night town (src/three-d/library/NightTown.tsx) with our 2D puppets as cut-outs
// projected by the same camera. Structure: mystery + replay (the lamp of the hook goes out again at the reveal).
// Allah is never depicted: His words are only narration; the judgement is told over the two graves (tasawwur).
// The sin is never shown (a door, a look back, a dark lane).

import React from "react";
import * as THREE from "three";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx } from "../film/types";
import { blink, easeBack, kf, VH, VW } from "../kit";
import { Laalten, DustMotes } from "../library/Courtyard";
import { FlashFx, WhipFx, LightLeak } from "../library/Fx";
import { Matka, Sparkle } from "../library/Village";
import { BASE_POSE, foreAngle, LOOKS, Musafir, type MusafirPose } from "../Musafir";
import { MusafirFront, type FrontPose } from "../FrontFace";
import { Cat2D, CAT_BASE } from "../Cat2D";
import { Blob, CameraRig, moveShot, PostFX, project, shotCamera, type Shot, type V3 } from "../../three-d/library/World3D";
import { DeadTree3D, Diya3D, Grave3D, HangingCloth, LowWall, NightClouds, NightLights, NightSky, Porch, Street, STREET, TownRows, WallLamp } from "../../three-d/library/NightTown";

// ------------------------------------------------------------------ timeline (nominal frames, 30 fps)
const S1 = 0;
const S2 = 120;
const S3 = 340;
const S4 = 500;
const S5 = 750;
const S6 = 910;
const S7 = 1100;
const S8 = 1470;
const S9 = 1740;
const END = 1900;

// ------------------------------------------------------------------ set
const AABID = LOOKS.aabid;
const BHAI = LOOKS.bhai;
const BOY = LOOKS.bachcha;
const ELDER = LOOKS.buzurg;
const MAT: V3 = [-2.55, 0.3, 0.1]; // where the worshipper kneels
const LAMP: V3 = [-2.25, 0.31, 1.05];
const BHAI_DOOR: V3 = [STREET - 0.2, 0, 1.2];
const GRAVE_Z = -34;
const GRAVE_A: [number, number] = [-0.9, GRAVE_Z]; // the worshipper
const GRAVE_B: [number, number] = [0.9, GRAVE_Z]; // the sinner
const clampK = (f: number, a: number, b: number) => Math.max(0, Math.min(1, (f - a) / (b - a)));
const lin = (k: number) => k;

/** The lamp flame: alive, out at the hook (64-74) and again at the replay (S8 + 50). */
const flameAt = (f: number) => {
  if (f < S2) return 1 - clampK(f, 62, 72);
  if (f >= S8 && f < S9) return 1 - clampK(f, S8 + 48, S8 + 58);
  if (f >= S9) return 0;
  if (f >= S6) return 0; // after the deaths: the lamp stays cold
  return 1;
};
const worshipperOnMat = (f: number) => f < S2 || (f >= S2 + 270 && f < S3); // hook + scene 2c

// ------------------------------------------------------------------ cameras (one per shot, shared by 3D + cut-outs)
type Seg = [number, number, Shot, Shot];
const SHOTS: Seg[] = [
  // s1 hook: close on the lamp and the praying man, then the flame dies and we pull back into the dark
  [S1, S1 + 62, { pos: [-0.1, 0.95, 3.5], at: [-2.4, 0.75, 0.5], fov: 40 }, { pos: [-0.55, 0.9, 2.95], at: [-2.4, 0.72, 0.5], fov: 38 }],
  [S1 + 62, S2, { pos: [-0.55, 0.9, 2.95], at: [-2.4, 0.72, 0.5], fov: 38 }, { pos: [1.8, 3.0, 7.2], at: [-2.2, 0.8, 0.2], fov: 42 }],
  // s2: aerial dive into the street; tracking the brother out of his door; low angle on the worshipper
  [S2, S2 + 80, { pos: [0.4, 17, 22], at: [0, 0, -6], fov: 44 }, { pos: [0.6, 2.5, 7.6], at: [0, 1.2, 0], fov: 42 }],
  [S2 + 80, S2 + 150, { pos: [-0.6, 1.6, 3.4], at: [2.7, 1.1, 0.8], fov: 40 }, { pos: [-0.2, 1.6, -0.2], at: [2.0, 1.1, -3.6], fov: 40 }],
  [S2 + 150, S3, { pos: [0.7, 0.6, -2.2], at: [-2.5, 0.8, 0.2], fov: 40 }, { pos: [0.9, 0.7, 2.4], at: [-2.5, 0.8, 0.2], fov: 40 }],
  // s3: three nights, three "ruk jao"
  [S3, S3 + 55, { pos: [-1.8, 1.7, 2.4], at: [1.0, 1.1, -2.6], fov: 40 }, { pos: [-1.6, 1.65, 1.9], at: [1.0, 1.1, -2.6], fov: 38 }],
  [S3 + 55, S3 + 108, { pos: [-1.2, 1.4, -3.2], at: [0.9, 1.1, -9.1], fov: 44 }, { pos: [-0.9, 1.35, -3.9], at: [0.9, 1.1, -9.1], fov: 42 }],
  [S3 + 108, S4, { pos: [-0.6, 1.5, 3.0], at: [3.2, 1.5, 0.6], fov: 34 }, { pos: [-0.4, 1.5, 2.7], at: [3.2, 1.5, 0.6], fov: 32 }],
  // s4: caught again; face to face
  [S4, S4 + 70, { pos: [0.4, 1.5, 6.6], at: [0.3, 1.1, 0.6], fov: 46 }, { pos: [0.2, 1.45, 5.4], at: [0.15, 1.1, 0.6], fov: 46 }],
  [S4 + 70, S4 + 120, { pos: [2.5, 1.55, 3.0], at: [-3, 1.6, 0], fov: 32 }, { pos: [2.3, 1.5, 2.6], at: [-3, 1.6, 0], fov: 30 }],
  [S4 + 120, S4 + 220, { pos: [-2.2, 1.55, 3.0], at: [3.5, 1.6, 0.8], fov: 32 }, { pos: [-1.8, 1.5, 2.6], at: [3.5, 1.6, 0.8], fov: 29 }],
  [S4 + 220, S5, { pos: [2.3, 1.7, 2.4], at: [-0.6, 1.3, 0.5], fov: 40 }, { pos: [2.1, 1.65, 2.0], at: [-0.6, 1.3, 0.5], fov: 38 }],
  // s5: the oath (low angle punch-in), then the brother's face
  [S5, S5 + 80, { pos: [0.9, 0.4, 4.1], at: [-0.6, 1.3, 0.6], fov: 46 }, { pos: [0.4, 0.5, 3.2], at: [-0.6, 1.35, 0.6], fov: 42 }],
  [S5 + 80, S6, { pos: [-2.2, 1.55, 3.0], at: [3.5, 1.6, 0.8], fov: 30 }, { pos: [-2.0, 1.5, 2.8], at: [3.5, 1.6, 0.8], fov: 28 }],
  // s6: the two houses go dark; the graveyard, crane up to the moon
  [S6, S6 + 90, { pos: [0, 2.2, 8.4], at: [0, 1.6, -4], fov: 44 }, { pos: [0, 2.0, 6.6], at: [0, 1.5, -4], fov: 44 }],
  [S6 + 90, S7, { pos: [0.3, 1.0, -28.8], at: [0, 0.5, -34], fov: 42 }, { pos: [0.4, 2.4, -28.2], at: [-1.5, 5, -60], fov: 46 }],
  // s7: the judgement told over the two graves
  [S7, S7 + 130, { pos: [0.1, 1.4, -27.4], at: [0, 0.4, -34], fov: 40 }, { pos: [0.05, 1.05, -30.0], at: [0, 0.35, -34], fov: 38 }],
  [S7 + 130, S7 + 250, { pos: [-0.2, 0.55, -31.6], at: [-0.9, 0.25, -33.8], fov: 38 }, { pos: [-0.4, 0.45, -32.1], at: [-0.9, 0.25, -33.8], fov: 36 }],
  [S7 + 250, S7 + 320, { pos: [0.3, 0.55, -31.7], at: [0.9, 0.25, -33.8], fov: 36 }, { pos: [0.55, 0.45, -32.3], at: [0.9, 0.25, -33.8], fov: 34 }],
  [S7 + 320, S8, { pos: [1.4, 0.9, -31.0], at: [-0.4, 0.7, -33.0], fov: 34 }, { pos: [1.2, 0.85, -31.3], at: [-0.4, 0.7, -33.0], fov: 32 }],
  // s8: replay of the hook (empty mat), then the street from above
  [S8, S8 + 62, { pos: [-0.1, 0.95, 3.5], at: [-2.4, 0.75, 0.5], fov: 40 }, { pos: [-0.55, 0.9, 2.95], at: [-2.4, 0.72, 0.5], fov: 38 }],
  [S8 + 62, S8 + 110, { pos: [-0.55, 0.9, 2.95], at: [-2.4, 0.72, 0.5], fov: 38 }, { pos: [1.8, 3.0, 7.2], at: [-2.2, 0.8, 0.2], fov: 42 }],
  [S8 + 110, S9, { pos: [-1.2, 7.5, 11], at: [0, 0.4, -10], fov: 44 }, { pos: [0.6, 3.6, 5.6], at: [0, 0.8, -12], fov: 44 }],
  // s9: dawn on the empty mat and the cold lamp
  [S9, END, { pos: [-0.5, 1.0, 3.0], at: [-2.4, 0.45, 0.6], fov: 40 }, { pos: [-0.95, 0.85, 2.4], at: [-2.4, 0.45, 0.6], fov: 38 }],
];
const shotAt = (f: number): Shot => {
  const s = SHOTS.find(([a, b]) => f >= a && f < b) ?? SHOTS[SHOTS.length - 1];
  const sh = moveShot(f, s[0], s[1], s[2], s[3]);
  // handheld breath so the frame is never locked
  const br = Math.sin(f / 23) * 0.012;
  return { ...sh, pos: [sh.pos[0] + br, sh.pos[1] + Math.sin(f / 31) * 0.01, sh.pos[2]] };
};
/** Depth of field: who or what is in focus, per shot. */
const focusAt = (f: number): [V3, number] => {
  if (f < S2 || (f >= S8 && f < S8 + 110) || f >= S9) return [[-2.35, 0.5, 0.8], 1.4];
  if (f < S2 + 80) return [[0, 1, 0], 30];
  if (f < S2 + 150) return [[bhaiWalk(f)[0], 1, bhaiWalk(f)[2]], 3];
  if (f < S3) return [MAT, 2];
  if (f < S3 + 108) return [[0.5, 1, -5], 6];
  if (f >= S6 + 90 && f < S8) return [[0, 0.3, GRAVE_Z], 2.5];
  if (f >= S8 + 110) return [[0, 1, -8], 20];
  // close-ups: the background stays soft
  const cu = (f >= S3 + 108 && f < S4) || (f >= S4 + 70 && f < S4 + 220) || (f >= S5 + 80 && f < S6);
  return cu ? [[0, 1.2, -30], 0.5] : [[0, 1.2, 0.7], 4];
};

// ------------------------------------------------------------------ actors (meters)
const bhaiWalk = (f: number): V3 => {
  const k = clampK(f, S2 + 92, S2 + 150);
  return [BHAI_DOOR[0] - 0.4 - k * 0.9, 0, BHAI_DOOR[2] - k * 4.6];
};
type Actor = { key: string; at: V3; h: number; face: V3; draw: (s: number, flip: boolean) => React.ReactNode; sharp?: boolean; light?: V3 };
const pose = (f: number, p: Partial<MusafirPose>, seed = 0): MusafirPose => ({ ...BASE_POSE, time: f / 30, eyeOpen: blink(f, seed), ...p });
const man = (look: Partial<typeof AABID>, p: MusafirPose, extra?: { holdF?: React.ReactNode }) => (s: number, flip: boolean) => (
  <Musafir x={0} y={0} scale={s / 370} flip={flip} look={look} pose={p} light="r" noShadow holdF={extra?.holdF} />
);
const lantern = (f: number, p: MusafirPose, look: Partial<typeof AABID>) => (
  <g transform={`rotate(${-foreAngle(p, "F", look)})`}>
    <Laalten x={0} y={78} t={f / 30} s={0.55} lit={1} rope={20} />
  </g>
);

const actorsAt = (f: number, ctx: SceneCtx): Actor[] => {
  const t = f / 30;
  const A: Actor[] = [];
  const ta = ctx.talk("aabid");
  const tb = ctx.talk("bhai");
  // the worshipper on his mat (hook, scene 2)
  if (worshipperOnMat(f) || (f >= S2 && f < S2 + 150)) {
    const sajda = f >= S2 + 270 ? 0 : (Math.sin(t * 0.8) * 0.5 + 0.5) * 0.3;
    const dua = f >= S2 + 290 ? clampK(f, S2 + 290, S2 + 310) : 0;
    const p = pose(f, { kneel: 1, lean: 10 + sajda * 30, headTilt: 12 - dua * 14, armF: [40 + dua * 70, 60 - dua * 40], armB: [30 + dua * 60, 50 - dua * 30], look: f >= S2 + 300 ? 0.9 : 0.2, mouth: "neutral", talk: Math.abs(Math.sin(t * 5)) * 0.15 }, 3);
    A.push({ key: "aabid", at: MAT, h: 1.78, face: [0, 0, -1], draw: man(AABID, p), sharp: true });
  }
  // scene 2b: the brother slips out of his door and down the dark lane, glancing back
  if (f >= S2 + 80 && f < S2 + 150) {
    const at = bhaiWalk(f);
    const walking = f > S2 + 92;
    const p = pose(f, { walk: walking ? 1 : 0, step: at[2] * -4.4, lean: 6, look: f > S2 + 120 && f < S2 + 135 ? -1 : 0.5, armF: [20, 20], armB: [-10, 20], brow: -0.3 }, 7);
    A.push({ key: "bhai", at, h: 1.72, face: f > S2 + 120 && f < S2 + 135 ? [0, 0, 1] : [0, 0, -1], draw: man(BHAI, p), sharp: true });
  }
  // scene 3: three nights
  if (f >= S3 && f < S3 + 55) {
    const raise = clampK(f, S3 + 20, S3 + 30);
    A.push({ key: "aabid", at: [-0.9, 0, 0.4], h: 1.78, face: [1, 0, -0.6], draw: man(AABID, pose(f, { armF: [20 + raise * 80, 10], armB: [-6, 10], brow: -0.5, look: 0.6 }, 3)), sharp: true });
    const bz = -2.0 - clampK(f, S3, S3 + 55) * 1.6;
    A.push({ key: "bhai", at: [1.5, 0, bz], h: 1.72, face: [0, 0, -1], draw: man(BHAI, pose(f, { walk: 1, step: bz * -4.4, look: -0.6, brow: -0.4 }, 7)), sharp: true });
  }
  if (f >= S3 + 55 && f < S3 + 108) {
    const raise = clampK(f, S3 + 70, S3 + 80);
    A.push({ key: "aabid", at: [1.7, 0, -8.6], h: 1.78, face: [-1, 0, -0.3], draw: man(AABID, pose(f, { armF: [20 + raise * 80, 10], brow: -0.6, look: 0.6, lean: 4 }, 3)), sharp: true });
    A.push({ key: "bhai", at: [0.1, 0, -9.6], h: 1.72, face: [1, 0, 0.4], draw: man(BHAI, pose(f, { headTilt: 10, look: -0.4, brow: -0.6, armF: [10, 30], armB: [-10, 30] }, 7)), sharp: true });
  }
  // scene 4 + 5 (wide and OTS shots): face to face in front of the brother's door
  const twoShot = (f >= S4 && f < S4 + 70) || (f >= S4 + 220 && f < S5) || (f >= S5 && f < S5 + 80);
  if (twoShot) {
    const step = f < S4 + 70 ? clampK(f, S4 + 25, S4 + 55) : 1;
    const ax = -1.2 + step * 0.6;
    const oath = f >= S5;
    const up = oath ? clampK(f, S5 + 10, S5 + 22) : 0;
    const pa = pose(f, oath ? { armF: [20 + up * 95, 6], armB: [-20, 20], brow: -1, mouth: "open", talk: ta, lean: -4 + up * 8, look: 0.8 } : { walk: step > 0 && step < 1 ? 1 : 0, step: ax * 5, armF: [20 + step * 50, 20], brow: -0.6, talk: ta, look: 0.7 }, 3);
    A.push({ key: "aabid", at: [ax, 0, 0.6], h: 1.78, face: [1, 0, 0], draw: man(AABID, pa), sharp: true });
    const bx = f < S4 + 30 ? BHAI_DOOR[0] - 0.4 - clampK(f, S4 + 4, S4 + 30) * 1.9 : 0.9;
    const pb = pose(f, { walk: f > S4 + 4 && f < S4 + 30 ? 1 : 0, step: bx * 5, armF: [16, 30], armB: [-10, 30], brow: oath ? 0.4 : -0.5, look: -0.6, talk: tb, mouth: oath ? "open" : "neutral" }, 7);
    A.push({ key: "bhai", at: [bx, 0, 0.8], h: 1.72, face: [-1, 0, 0], draw: man(BHAI, pb), sharp: f < S4 + 220 });
  }
  // scene 6a: two neighbours carry a lantern down the street (a funeral is only implied)
  if (f >= S6 && f < S6 + 90) {
    const z = 2 - clampK(f, S6, S6 + 90) * 5;
    const pe = pose(f, { walk: 1, step: z * -4.4, lean: 8, headTilt: 14, armF: [60, 30] }, 11);
    const pk = pose(f, { walk: 1, step: z * -4.4 + 1, headTilt: 10, armF: [60, 30] }, 21);
    A.push({ key: "elder", at: [-0.6, 0, z], h: 1.74, face: [0, 0, -1], draw: man(ELDER, pe, { holdF: lantern(f, pe, ELDER) }) });
    A.push({ key: "boy", at: [0.5, 0, z + 0.6], h: 1.08, face: [0, 0, -1], draw: man(BOY, pk) });
  }
  // scene 6b: the elder at the graves, head bowed
  if (f >= S6 + 90 && f < S7) {
    A.push({ key: "elder", at: [2.0, 0, GRAVE_Z + 1.2], h: 1.74, face: [-1, 0, -0.4], draw: man(ELDER, pose(f, { headTilt: 24, lean: 6, armF: [40, 80], armB: [30, 80], eyeOpen: 0.2 }, 11)), sharp: true });
  }
  // scene 7: the boy with his lantern visits the two graves
  if (f >= S7 && f < S7 + 320) {
    const z = Math.min(GRAVE_Z + 2.0, -29.5 - clampK(f, S7, S7 + 70) * 3.0);
    const kneel = clampK(f, S7 + 80, S7 + 100);
    const pk = pose(f, { walk: f < S7 + 70 ? 1 : 0, step: z * -5, kneel, lean: kneel * 10, armF: [60, 30], look: f > S7 + 250 ? 0.9 : 0.2, brow: f > S7 + 280 ? 0.8 : 0 }, 21);
    A.push({ key: "boy", at: [0.1, 0, z], h: 1.08, face: f < S7 + 70 ? [0, 0, -1] : [-1, 0, -0.3], draw: man(BOY, pk, { holdF: lantern(f, pk, BOY) }), sharp: true });
  }
  // scene 8b: the boy walks home down the empty street
  if (f >= S8 + 110 && f < S9) {
    const z = -18 + clampK(f, S8 + 110, S9) * 9;
    const pk = pose(f, { walk: 1, step: z * 5, armF: [60, 30] }, 21);
    A.push({ key: "boy", at: [0.3, 0, z], h: 1.08, face: [0, 0, 1], draw: man(BOY, pk, { holdF: lantern(f, pk, BOY) }), sharp: true });
  }
  return A;
};

/** Lantern lights that follow whoever carries one (3D glow on the street). */
const lanternLights = (f: number, ctx: SceneCtx): V3[] =>
  actorsAt(f, ctx)
    .filter((a) => (a.key === "elder" && f < S6 + 90) || (a.key === "boy" && f >= S7))
    .map((a) => [a.at[0] + 0.3, 0.9, a.at[2] + 0.2]);

// ------------------------------------------------------------------ the 3D world
const World: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  const t = f / 30;
  const shot = shotAt(f);
  const [focus, range] = focusAt(f);
  const dawn = f >= S9 ? clampK(f, S9, S9 + 90) : 0;
  const dark1 = f >= S6 ? 1 - clampK(f, S6 + 20, S6 + 32) : 1; // worshipper's window
  const dark2 = f >= S6 ? 1 - clampK(f, S6 + 50, S6 + 62) : 1; // brother's window
  const door = f >= S2 + 80 && f < S2 + 110 ? Math.sin(clampK(f, S2 + 80, S2 + 110) * Math.PI) : f >= S4 && f < S4 + 40 ? Math.sin(clampK(f, S4, S4 + 40) * Math.PI) * 0.8 : 0;
  const flash = f >= S5 + 36 && f < S5 + 50 ? 1 - clampK(f, S5 + 36, S5 + 50) : 0;
  const actors = actorsAt(f, ctx);
  return (
    <>
      <fog attach="fog" args={[fogColor(dawn), 22, 140]} />
      <CameraRig shot={shot} />
      <NightLights at={[shot.at[0], 0, Math.max(-40, Math.min(6, shot.at[2]))]} dawn={dawn} />
      {flash > 0 && <ambientLight intensity={flash * 2.2} color="#c8d0ff" />}
      <NightSky dawn={dawn} />
      <NightClouds t={t} />
      <Street />
      <TownRows t={t} lights={{ L1: 0.9 * dark1, R1: 0.9 * dark2 }} doors={{ R1: door }} />
      <Porch z={0.2} />
      <Diya3D pos={LAMP} flame={flameAt(f)} t={t} light={1.6} />
      {[-6, -14, -22].map((z, i) => (
        <WallLamp key={z} x={i % 2 ? STREET - 0.15 : -STREET + 0.15} z={z} t={t} i={i} />
      ))}
      <HangingCloth z={-4.5} color="#c8402e" t={t} />
      <HangingCloth z={-12} color="#e0a030" t={t + 1} />
      {/* graveyard at the street end */}
      <LowWall a={[-3.2, -30.5]} b={[3.2, -30.5]} />
      <LowWall a={[-3.2, -30.5]} b={[-3.2, -37]} />
      <LowWall a={[3.2, -30.5]} b={[3.2, -37]} />
      <Grave3D x={GRAVE_A[0]} z={GRAVE_A[1]} dry t={t} />
      <Grave3D x={GRAVE_B[0]} z={GRAVE_B[1]} bloom={f >= S7 + 260 ? clampK(f, S7 + 262, S7 + 330) : 0} t={t} />
      <DeadTree3D x={2.4} z={GRAVE_Z - 1.6} t={t} s={1.1} />
      {lanternLights(f, ctx).map((p, i) => (
        <pointLight key={i} position={p} color="#ffa040" intensity={2.6 + Math.sin(t * 13) * 0.2} distance={6} decay={2} />
      ))}
      {actors.map((a) => (
        <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.24} />
      ))}
      <PostFX focus={focus} range={range} bloom={0.75} saturation={0.3} contrast={0.12} brightness={0.03} />
    </>
  );
};
// fog colour: night indigo -> warm dawn haze
const fogColor = (dawn: number) => new THREE.Color("#1e2456").lerp(new THREE.Color("#d8a088"), dawn);

// ------------------------------------------------------------------ the 2D layer: cut-outs, close-ups, air life
const NIGHT = "brightness(0.8) saturate(0.95) contrast(1.04)";

const CutOuts: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  const shot = shotAt(f);
  const cam = shotCamera(shot, VW, VH);
  const items = actorsAt(f, ctx)
    .map((a) => {
      const p = project(cam, a.at, VW, VH);
      const q = project(cam, [a.at[0] + a.face[0], a.at[1] + a.face[1], a.at[2] + a.face[2]], VW, VH);
      return { a, p, flip: q.x < p.x };
    })
    .filter(({ p }) => p.inFront && p.x > -900 && p.x < VW + 900)
    .sort((x, y) => y.p.dist - x.p.dist);
  return (
    <>
      {items.map(({ a, p, flip }) => {
        const s = p.pxPerM * a.h;
        const blur = a.sharp ? 0 : Math.min(4, Math.round(Math.abs(p.dist - 4) / 5));
        return (
          <g key={a.key} transform={`translate(${p.x} ${p.y})`} style={{ filter: NIGHT }} filter={blur ? `url(#blur${blur})` : undefined}>
            {a.draw(s, flip)}
          </g>
        );
      })}
    </>
  );
};

/** A front close-up over the soft 3D background (lamp light from one side). */
const FaceCU: React.FC<{ f: number; a: number; b: number; look: Partial<typeof AABID>; p: Partial<FrontPose>; push?: [number, number]; dx?: number; warm?: "l" | "r"; shakeAt?: number }> = ({
  f,
  a,
  b,
  look,
  p,
  push = [1.75, 1.92],
  dx = 0,
  warm = "l",
  shakeAt,
}) => {
  const k = kf(f, [[a, 0], [b, 1]], lin);
  const s = push[0] + (push[1] - push[0]) * k;
  const drift = Math.sin(f / 40) * 10;
  const sh = shakeAt !== undefined && f >= shakeAt && f < shakeAt + 10 ? Math.sin((f - shakeAt) * 2.4) * (10 - (f - shakeAt)) * 2 : 0;
  return (
    <>
      <g transform={`translate(${VW / 2 + drift + dx + sh} 1540)`} style={{ filter: "brightness(0.86) saturate(0.96)" }}>
        <MusafirFront x={0} y={0} s={s} look={look} pose={{ t: f / 30, eyeOpen: blink(f, 3), ...p }} light={warm} />
      </g>
      {/* warm lamp light on one cheek, cool moon on the other */}
      <rect width={VW} height={VH} fill={`url(#warm-${warm})`} style={{ mixBlendMode: "screen" }} opacity={0.45} />
      <rect width={VW} height={VH} fill="url(#moon-cool)" style={{ mixBlendMode: "multiply" }} opacity={0.5} />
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
      <stop offset="1" stopColor="#5a64b8" />
    </linearGradient>
  </defs>
);

/** Foreground near the lens (soft): a pot on the porch / a wall corner. */
const Foreground: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const porch = f < S2 || (f >= S8 && f < S8 + 110) || f >= S9 || (f >= S2 + 150 && f < S3);
  const street = f >= S6 && f < S6 + 90;
  return (
    <g filter="url(#blur8)" style={{ filter: "brightness(0.55)" }}>
      {porch && <Matka x={VW - 90 + Math.sin(t / 2) * 6} y={VH + 40} s={2.6} />}
      {street && <rect x={-60} y={0} width={150} height={VH} fill="#2a2030" />}
    </g>
  );
};

const Cat: React.FC<{ f: number }> = ({ f }) => {
  // a cat walks along the porch edge in the establishing shot and sits by the cold lamp at dawn
  const cam = shotCamera(shotAt(f), VW, VH);
  const t = f / 30;
  let at: V3 | null = null;
  let walk = 0;
  if (f >= S2 && f < S2 + 80) {
    at = [-2.0, 0.3, 1.8 - clampK(f, S2, S2 + 80) * 2.4];
    walk = 1;
  } else if (f >= S9) at = [-2.1, 0.3, -0.7];
  if (!at) return null;
  const p = project(cam, at, VW, VH);
  if (!p.inFront) return null;
  const pose = { ...CAT_BASE, walk, step: f / 3, sit: walk ? 0 : 1, time: t, tail: 0.6, look: -0.4, headUp: f >= S9 ? 0.4 : 0, eyeOpen: blink(f, 9) };
  return (
    <g transform={`translate(${p.x} ${p.y})`} style={{ filter: NIGHT }}>
      <Cat2D x={0} y={0} scale={(p.pxPerM * 0.32) / 150} flip pose={pose} coat="grey" noShadow />
    </g>
  );
};

const Picture: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  const t = f / 30;
  const ta = ctx.talk("aabid");
  const tb = ctx.talk("bhai");
  return (
    <>
      <Defs />
      <CutOuts f={f} ctx={ctx} />
      <Cat f={f} />
      {/* close-ups */}
      {f >= S3 + 108 && f < S4 && <FaceCU f={f} a={S3 + 108} b={S4} look={AABID} p={{ brow: -0.6, talk: ta, mouth: "neutral", lookX: 0.5, turn: 0.35 }} warm="l" />}
      {f >= S4 + 70 && f < S4 + 120 && <FaceCU f={f} a={S4 + 70} b={S4 + 120} look={AABID} p={{ brow: -1, talk: ta, wide: 0.2, lookX: 0.6, turn: 0.4 }} push={[1.85, 2.15]} warm="l" shakeAt={S4 + 80} />}
      {f >= S4 + 120 && f < S4 + 220 && (
        <FaceCU f={f} a={S4 + 120} b={S4 + 220} look={BHAI} p={{ brow: f < S4 + 160 ? -0.8 : -0.4, talk: tb, lookX: -0.55, turn: -0.4, tilt: Math.sin(t * 1.4) * 2 }} push={[1.75, 2.0]} warm="r" />
      )}
      {f >= S5 + 80 && f < S6 && <FaceCU f={f} a={S5 + 80} b={S6} look={BHAI} p={{ brow: -1, wide: 1, mouth: "open", lookX: -0.6, turn: -0.4 }} push={[1.8, 2.05]} warm="r" />}
      {f >= S7 + 320 && f < S8 && (
        <FaceCU f={f} a={S7 + 320} b={S8} look={BOY} p={{ brow: 0.8, wide: 0.9, mouth: "smile", lookX: -0.5, lookY: 0.4, turn: -0.3 }} push={[1.25, 1.36]} warm="r" />
      )}
      {/* magic on the flowering grave (soft sparkles, not a light from the sky) */}
      {f >= S7 + 270 && f < S8 &&
        [0, 1, 2, 3, 4, 5].map((i) => {
          const a = ((f - S7 - 270) / 40 + i / 6) % 1;
          return (
            <g key={i} opacity={Math.sin(a * Math.PI) * 0.9}>
              <Sparkle x={540 + Math.sin(i * 2.3) * 300} y={1250 - a * 320 + (i % 3) * 40} s={1.0 + (i % 3) * 0.4} a={f * 3 + i * 40} />
            </g>
          );
        })}
      {/* air life: moths/dust in the lamp light, everywhere */}
      <g style={{ mixBlendMode: "screen" }}>
        <DustMotes t={t} x={0} y={300} w={VW} h={1400} n={f >= S9 ? 34 : 22} o={f >= S9 ? 0.8 : 0.5} />
      </g>
      <Foreground f={f} />
    </>
  );
};

// ------------------------------------------------------------------ overlay (screen space)
const fade = (f: number, a: number, b: number, c: number, d: number) => interpolate(f, [a, b, c, d], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const t = f / 30;
  const big = { fontFamily: "'DejaVu Sans', Inter, sans-serif", fontWeight: 900, WebkitTextStroke: "10px #0a0a2a", paintOrder: "stroke fill", textAlign: "center" as const };
  const pop = (a: number) => interpolate(f, [a, a + 7], [0.75, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeBack });
  const hook1 = fade(f, S1 + 2, S1 + 8, S1 + 100, S1 + 112);
  const hook2 = fade(f, S1 + 76, S1 + 82, S1 + 100, S1 + 112);
  const whip = [S3 + 55, S3 + 108, S6 + 90].map((at) => Math.max(0, 1 - Math.abs(f - at) / 5));
  const lightning = f >= S5 + 36 && f < S5 + 52 ? (f - S5 - 36 < 3 || (f - S5 - 36 > 6 && f - S5 - 36 < 9) ? 0.85 : 0.15) : 0;
  const rewind = Math.max(0, 1 - Math.abs(f - S8) / 7);
  const end1 = interpolate(f, [S9 + 50, S9 + 58], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const end2 = interpolate(f, [S9 + 60, S9 + 66], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const nights: [number, string][] = [
    [S3 + 2, tr(lang, { ur: "Ek raat…", en: "One night…" })],
    [S3 + 57, tr(lang, { ur: "Phir ek raat…", en: "Another night…" })],
  ];
  return (
    <>
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 230 }}>
        <div style={{ ...big, fontSize: 96, color: "#ffd27a", opacity: hook1, transform: `scale(${pop(S1 + 2)}) rotate(-2deg)` }}>{tr(lang, { ur: "Ek jumla…", en: "One sentence…" })}</div>
        <div style={{ ...big, fontSize: 104, color: "#ffffff", opacity: hook2, transform: `scale(${pop(S1 + 76)}) rotate(-3deg)`, marginTop: 10 }}>{tr(lang, { ur: "sab khatam?", en: "all gone?" })}</div>
      </AbsoluteFill>
      {nights.map(([at, label]) => {
        const o = fade(f, at, at + 6, at + 40, at + 48);
        return o > 0 ? (
          <AbsoluteFill key={label} style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 210, opacity: o }}>
            <div style={{ ...big, fontSize: 66, color: "#e6ecff", WebkitTextStroke: "8px #0a0a2a", transform: `translateY(${(1 - o) * -16}px)` }}>{label}</div>
          </AbsoluteFill>
        ) : null;
      })}
      {whip.map((k, i) => (k > 0 ? <svg key={i} width={VW} height={VH} style={{ position: "absolute", inset: 0 }}><WhipFx k={k} t={t} w={VW} h={VH} dir={i % 2 ? -1 : 1} /></svg> : null))}
      {lightning > 0 && (
        <svg width={VW} height={VH} style={{ position: "absolute", inset: 0 }}>
          <FlashFx k={lightning} w={VW} h={VH} color="#dfe6ff" />
        </svg>
      )}
      {rewind > 0 && <AbsoluteFill style={{ background: "#ffe2b0", opacity: rewind * 0.7 }} />}
      {f >= S9 && (
        <svg width={VW} height={VH} style={{ position: "absolute", inset: 0 }}>
          <LightLeak k={clampK(f, S9, S9 + 60)} t={t} w={VW} h={VH} color="#ffb070" color2="#ffd8a0" />
        </svg>
      )}
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 250 }}>
        <div style={{ ...big, fontSize: 76, color: "#ffe2a8", WebkitTextStroke: "9px #2a1408", opacity: end1, lineHeight: 1.15, padding: "0 70px", transform: `scale(${0.85 + end1 * 0.15})` }}>
          {tr(lang, { ur: "Faisla Rab ka hai, hamara nahi.", en: "The judgement is His, not ours." })}
        </div>
        <div style={{ fontFamily: "'DejaVu Sans', sans-serif", fontWeight: 700, fontSize: 36, color: "#fff6e0", opacity: end2, marginTop: 26, textShadow: "0 2px 8px #000" }}>
          Sahih Muslim 2621 · Sunan Abi Dawud 4901
        </div>
      </AbsoluteFill>
    </>
  );
};

// ------------------------------------------------------------------ sound (nominal frames)
const s = (file: string, at: number, volume = 0.6, until?: number) => ({ file: `sfx/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const SFX: FilmVisuals["sfx"] = [
  s("heartbeat-slow.wav", S1, 0.45, S1 + 60),
  s("desert-wind.mp3", S1 + 54, 0.4, S2),
  s("whoosh.wav", S1 + 62, 0.35),
  s("breeze.wav", S2, 0.35, S2 + 80),
  s("door.wav", S2 + 80, 0.6),
  ...[S2 + 96, S2 + 110, S2 + 124, S2 + 138].map((a) => s("step.wav", a, 0.35)),
  s("cloth.wav", S2 + 290, 0.35),
  ...[S3 + 4, S3 + 20].map((a) => s("step.wav", a, 0.3)),
  s("whoosh.wav", S3 + 52, 0.45),
  s("whoosh.wav", S3 + 105, 0.4),
  s("door.wav", S4, 0.55),
  s("latch.wav", S4 + 32, 0.5),
  ...[S4 + 28, S4 + 40].map((a) => s("step.wav", a, 0.4)),
  s("heartbeat-slow.wav", S4 + 120, 0.4, S4 + 220),
  s("riser.wav", S5, 0.4, S5 + 36),
  s("thunder.wav", S5 + 36, 0.85),
  s("rumble.wav", S5 + 44, 0.5),
  s("gasp.wav", S5 + 84, 0.45),
  s("desert-wind.mp3", S5 + 84, 0.45, S6 + 90),
  ...[S6 + 6, S6 + 22, S6 + 38, S6 + 54, S6 + 70].map((a) => s("step.wav", a, 0.25)),
  s("breeze.wav", S6 + 90, 0.35, S7),
  s("breeze.wav", S7, 0.3, S7 + 130),
  s("desert-wind.mp3", S7 + 130, 0.3, S7 + 250),
  s("shimmer.wav", S7 + 262, 0.45),
  s("chime.wav", S7 + 320, 0.3),
  s("rewind.wav", S8 - 4, 0.35),
  s("whoosh.wav", S8 + 48, 0.35),
  s("heartbeat-slow.wav", S8 + 110, 0.35, S9 - 20),
  s("birds.wav", S9 + 20, 0.25),
  s("chime.wav", S9 + 50, 0.5),
];

// ------------------------------------------------------------------ scenes
const scene = (a: number, b: number, beats?: (number | null)[]) => ({
  nominal: [a, b] as [number, number],
  world: (f: number, ctx: SceneCtx) => <World f={f} ctx={ctx} />,
  render: (f: number, ctx: SceneCtx) => <Picture f={f} ctx={ctx} />,
  ...(beats ? { beats } : {}),
});

export const aabidKiKasamVisuals: FilmVisuals = {
  scenes: {
    "s1-hook": scene(S1, S2),
    "s2-do-bhai": scene(S2, S3),
    "s3-ruk-jao": scene(S3, S4, [S3, S3 + 110]),
    "s4-jawab": scene(S4, S5, [S4, S4 + 72, S4 + 122]),
    "s5-kasam": scene(S5, S6),
    "s6-rooh": scene(S6, S7),
    "s7-faisla": scene(S7, S8, [S7, S7 + 252]),
    "s8-reveal": scene(S8, S9, [S8, S8 + 112]),
    "s9-end": scene(S9, END),
  },
  ambience: { file: "sfx/crickets.wav", volume: 0.14 },
  sfx: SFX,
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
};
