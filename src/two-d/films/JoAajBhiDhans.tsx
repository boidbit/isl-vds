// "Jo Aaj Bhi Dhans Raha Hai" (Sahih al-Bukhari 5789; explained with Sahih Muslim 91a; end line Al-Isra 17:37).
// First hybrid 3D film (skill hybrid-3d): a three.js mud-brick town street, our 2D puppets standing in it as cut-outs
// (projected with the same camera), Lottie dust / birds / ripples timed with <Freeze> in the HTML layer.
// Hadith: a man walking in a two-piece suit (hulla), pleased with himself, hair combed: suddenly Allah made him sink
// into the earth, and he goes on sinking in it until the Day of Resurrection. Nobody is shown watching (the Hadith does
// not say so), no face of fear held, nothing of Allah (no light, shape or voice); the Prophet ﷺ only by narration.
// Structure: mystery + replay ("aaina"): the hook shows a cracked patch of an empty street; he admires himself in the
// water of a stone trough; after he sinks the same water shot comes back empty; the cracked patch of the hook returns.
// Look "clay-slate": terracotta walls, slate shadows; the light goes cold after the sinking, warm again for the
// explanation.

import React from "react";
import { AbsoluteFill, Easing, interpolate } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { LottieAnimationData } from "@remotion/lottie";
import { BlurDefs } from "../film/BlurDefs";
import { tr, type FilmVisuals, type SfxCue } from "../film/types";
import type { Lang } from "../film/schema";
import { blink, clamp01, easeBack, kf, mix, OUT, VH, VW } from "../kit";
import { BASE_POSE, foreAngle, LOOKS, Musafir, type MusafirPose } from "../Musafir";
import { MusafirFront, type FrontPose } from "../FrontFace";
import { Birds, Goat, Matka } from "../library/Village";
import { Camel } from "../library/Farm";
import { DustMotes } from "../library/Courtyard";
import { DryShrub } from "../library/Desert";
import { FlashFx, WaterWipe, WhipFx } from "../library/Fx";
import { LottieFx } from "../library/LottieFx";
import { Banner, Blob, ClothLine3D, Clouds, FOV, Palm3D, PostFX, Pot3D, Sky, Smoke, SUN } from "../../three-d/QabeelaTest3D";
import { Crack, House3D, makeCam, mixV, project, Rig, TownGround, Trough3D, type CamKey, type V3 } from "../../three-d/kit3d";
import dustPuffJson from "../../../public/lottie/dust-puff.json";
import dustPlumeJson from "../../../public/lottie/dust-plume.json";
import birdsJson from "../../../public/lottie/birds-flock.json";
import sparklesJson from "../../../public/lottie/sparkles.json";
import rippleJson from "../../../public/lottie/ripple.json";

const DUST_PUFF = dustPuffJson as unknown as LottieAnimationData;
const DUST_PLUME = dustPlumeJson as unknown as LottieAnimationData;
const BIRDS = birdsJson as unknown as LottieAnimationData;
const SPARKLES = sparklesJson as unknown as LottieAnimationData;
const RIPPLE = rippleJson as unknown as LottieAnimationData;

// ------------------------------------------------------------------ timeline (nominal frames, 30 fps)
const S1 = 0;
const S2 = 140;
const S3 = 420;
const S4 = 620;
const S5 = 780;
const S6 = 950;
const S7 = 1350;
const END = 1520;
const REFL_A = 470; // his face in the water
const REFL_B_END = 870; // the empty water (S5..REFL_B_END)
const SINK_T = 664; // the ground gives way (line "Allah ne use…" starts here)

const E = Easing.inOut(Easing.cubic);
const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const seg = (f: number, a: number, b: number, e: (x: number) => number = E) => e(clamp01((f - a) / (b - a)));
const shot = (f: number, a: number, b: number, A: CamKey, B: CamKey, e: (x: number) => number = E): CamKey => {
  const k = seg(f, a, b, e);
  return { pos: mixV(A.pos, B.pos, k), at: mixV(A.at, B.at, k), fov: mix(A.fov ?? FOV, B.fov ?? FOV, k) };
};

// ------------------------------------------------------------------ places
const TROUGH: V3 = [-1.2, 0, -1.9];
const SINK: V3 = [-0.9, 0, 0.2];
const BUZURG: V3 = [-9.6, 0, -2.9];
const townH = (x: number, z: number) => {
  const r = Math.hypot(x * 0.7, z + 4);
  const rise = THREE.MathUtils.smoothstep(r, 34, 110);
  const dunes = Math.sin(x * 0.045 + 1.3) * Math.cos(z * 0.038) * 6 + Math.sin((x + z) * 0.07) * 3 + 5;
  return dunes * rise * 1.7 + Math.sin(x * 2.1 + z * 0.7) * 0.02;
};

// back row faces the street (front at z = -3.5); far row fills the skyline; front row (rot π) behind the camera side
const BACK: [number, number, number, number, string?][] = [
  [-28, 5, 4.2, 0],
  [-22.5, 5.4, 3.6, 1, "#c8402e"],
  [-16.8, 5, 4.8, 2],
  [-11.4, 4.6, 3.4, 3, "#2f7f8f"],
  [-6.6, 4.8, 4.4, 1],
  [-1.4, 5.0, 3.8, 0, "#e0a030"],
  [3.9, 5.2, 5.0, 2],
  [9.3, 5.2, 3.6, 3, "#7a3a8a"],
  [14.6, 5, 4.4, 0],
];
const FAR: [number, number, number, number][] = Array.from({ length: 9 }, (_, i) => [-30 + i * 6.6, 6, 6 + ((i * 7) % 3) * 1.1, (i + 2) % 4]);
const FRONT: [number, number, number, number][] = [
  [-24, 5, 3.6, 2],
  [-17, 5, 4.2, 0],
  [-10, 5, 3.4, 3],
  [-3, 5, 4.4, 1],
  [4, 5, 3.8, 2],
  [11, 5, 4.0, 0],
];

// ------------------------------------------------------------------ the proud man
const WALK = 0.045; // metres per nominal frame (~1.35 m/s)
const manPos = (f: number): V3 => {
  if (f < S3) return [-17 + Math.max(0, f - S2) * WALK, 0, 0.3];
  if (f < 448) {
    const k = E((f - S3) / 28);
    return [mix(-4.4, -3.0, (f - S3) / 28), 0, mix(0.3, -1.35, k)];
  }
  if (f < 606) return [-3.0, 0, -1.35];
  if (f < 628) {
    const k = E((f - 606) / 22);
    return [mix(-3.0, -2.6, k), 0, mix(-1.35, 0.2, k)];
  }
  if (f < SINK_T) return [-2.6 + (f - 628) * (1.7 / 36), 0, 0.2];
  return SINK;
};
const sinkD = (f: number) => (f < SINK_T ? 0 : 2.7 * Easing.in(Easing.quad)(clamp01((f - SINK_T) / 26)));
const MAGHROOR = LOOKS.maghroor;

const manPose = (f: number): MusafirPose => {
  const base: MusafirPose = { ...BASE_POSE, time: f / 30, eyeOpen: blink(f, 3) };
  if (f >= SINK_T) {
    const k = clamp01((f - SINK_T) / 6);
    return { ...base, armF: [mix(24, 150, k), 20], armB: [mix(-8, 128, k), 24], lean: -6, headTilt: -12 * k, mouth: "open", brow: -0.4, eyeOpen: 1 };
  }
  const walking = (f >= S2 && f < 448) || (f >= 606 && f < SINK_T);
  const step = f * 0.19;
  if (walking) return { ...base, walk: 1, step, lean: -5, headTilt: -9, armF: [18 + Math.sin(step) * 24, 16], armB: [-8 - Math.sin(step) * 24, 14], mouth: "smile", brow: 0.35, look: 0.55 };
  const down = kf(f, [[440, 0], [458, 1], [596, 1], [612, 0]]);
  return { ...base, lean: mix(-4, 24, down), headTilt: mix(-8, 30, down), armF: [mix(20, 54, down), mix(14, 40, down)], armB: [-12, mix(10, 72, down)], mouth: "smile", brow: 0.45, look: 0.6 };
};

// ------------------------------------------------------------------ eras and light
/** Crack in the street: cracks k, hole size. None before the sinking; a scar in the "today" shots (hook, replay, end). */
const crackAt = (f: number) => {
  if (f < S2) return { k: 0.75, hole: 0.38 };
  if (f < 652) return { k: 0, hole: 0 };
  if (f < REFL_B_END) return { k: interpolate(f, [652, 664, 672], [0, 0.55, 1], cl), hole: interpolate(f, [660, 670], [0, 1], cl) };
  if (f < S6) return { k: interpolate(f, [REFL_B_END, S6], [1, 0.75], cl), hole: interpolate(f, [REFL_B_END + 6, S6 - 10], [1, 0.38], cl) };
  return { k: 0.75, hole: 0.38 };
};
const people = (f: number) => (f >= S2 && f < 730) || f >= S6;
const coldK = (f: number) => (f < S2 ? 0.45 : interpolate(f, [SINK_T, 700, 930, 965], [0, 1, 1, 0], cl));
const waterShake = (f: number) => (f < SINK_T ? 0.05 : interpolate(f, [SINK_T, 676, 760], [0.05, 1, 0.12], cl));
const quake = (f: number) => interpolate(f, [650, SINK_T, 680, 730], [0.015, 0.09, 0.05, 0], cl);

// ------------------------------------------------------------------ camera
const camAt = (f: number): CamKey => {
  const m = manPos(f);
  let c: CamKey;
  if (f < 76) c = shot(f, 0, 76, { pos: [-6.8, 0.45, 2.7], at: [0, 0.55, -0.3] }, { pos: [-3.4, 0.4, 1.8], at: [-0.9, 0.15, 0.2] });
  else if (f < S2) c = shot(f, 76, S2, { pos: [-0.9, 7.5, 3.4], at: SINK }, { pos: [-0.9, 1.5, 0.75], at: SINK }, Easing.in(Easing.quad));
  else if (f < 235) c = shot(f, S2, 235, { pos: [-31, 21, 17], at: [-15, 0, -2] }, { pos: [-14.6, 1.6, 6.0], at: [-13.5, 1.1, 0.2] }, Easing.out(Easing.cubic));
  else if (f < 320) {
    const k = seg(f, 235, 320, (x) => x);
    c = { pos: [m[0] + 2.3 - k * 0.5, 0.32, 2.5 - k * 0.3], at: [m[0] - 0.2, 1.45, 0.3] };
  } else if (f < S3) c = { pos: [m[0] + 0.15, 1.45, 5.6], at: [m[0] + 0.35, 1.0, 0] };
  else if (f < S4) c = shot(f, S3, REFL_A, { pos: [-4.5, 1.3, 3.1], at: [-2.6, 0.85, -1.4] }, { pos: [-3.9, 1.15, 2.5], at: [-2.4, 0.8, -1.5] });
  else if (f < 652) c = { pos: [m[0] + 0.5, 1.35, 4.4], at: [m[0] + 0.8, 1.0, 0.1] };
  else if (f < S5) c = shot(f, 652, S5, { pos: [-0.3, 1.75, 5.4], at: [-0.9, 1.05, 0.2] }, { pos: [-0.55, 2.0, 3.3], at: [-0.9, 0.12, 0.2] }, Easing.out(Easing.cubic));
  else if (f < S6) c = shot(f, REFL_B_END, S6, { pos: [-0.9, 1.6, 0.85], at: SINK }, { pos: [-0.9, 7.5, 3.4], at: SINK });
  else if (f < 1060) c = shot(f, S6, 1060, { pos: [-11.8, 1.25, 2.7], at: [-10.8, 1.0, -2.2] }, { pos: [-9.6, 1.35, 2.5], at: [-10.4, 0.95, -2.4] });
  else if (f < 1210) c = shot(f, 1060, 1210, { pos: [-5.0, 0.9, 1.6], at: [-5.1, 1.8, -3.0] }, { pos: [-4.5, 11, 10], at: [-5, 5.5, -10] });
  else c = shot(f, 1210, S7, { pos: [-0.1, 0.8, 5.6], at: [-0.9, 0.55, 0.0] }, { pos: [-0.45, 0.62, 4.8], at: [-0.9, 0.5, 0.0] }, (x) => x);
  const q = quake(f);
  if (q > 0) {
    const n = (a: number) => Math.sin(f * a) * Math.cos(f * a * 0.7 + 1);
    c = { ...c, pos: [c.pos[0] + n(2.3) * q, c.pos[1] + n(3.1) * q, c.pos[2]], at: [c.at[0] + n(2.9) * q * 0.6, c.at[1] + n(3.7) * q * 0.6, c.at[2]] };
  }
  return c;
};
const focusAt = (f: number): { p: V3; range: number } => {
  const m = manPos(f);
  if (f < S2) return { p: SINK, range: 6 };
  if (f < 235) return { p: [m[0], 1, m[2]], range: 30 };
  if (f < SINK_T) return { p: [m[0], 1.1, m[2]], range: 4 };
  if (f < S6) return { p: SINK, range: 6 };
  if (f < 1060) return { p: [-10, 1, -2.3], range: 4 };
  if (f < 1210) return { p: [-5, 3, -4], range: 30 };
  return { p: [-0.9, 0.6, 0], range: 5 };
};

// ------------------------------------------------------------------ cast (2D cut-outs with a 3D foot point)
type Cut = { key: string; at: V3; h: number; r: number; draw: (s: number) => React.ReactNode; clip?: V3; sharp?: boolean };
const P = (f: number, p: Partial<MusafirPose>, seed = 0): MusafirPose => ({ ...BASE_POSE, time: f / 30, eyeOpen: blink(f, seed), ...p });
const walkP = (f: number, seed: number, extra: Partial<MusafirPose> = {}) => {
  const step = f * 0.19 + seed;
  return P(f, { walk: 1, step, armF: [14 + Math.sin(step) * 20, 14], armB: [-6 - Math.sin(step) * 20, 12], ...extra }, seed);
};
const man = (look: Partial<typeof MAGHROOR>, pose: MusafirPose, flip = false, extra: Partial<React.ComponentProps<typeof Musafir>> = {}) => (s: number) => (
  <Musafir x={0} y={0} scale={s / 370} flip={flip} look={look} pose={pose} light="l" noShadow {...extra} />
);
const porterAt = (f: number): V3 => {
  if (f >= 1210) return [2.5 - (f - 1210) * 0.043, 0, -0.5];
  const x = -1 - (f - 300) * 0.035;
  return [x, 0, interpolate(f, [350, 380], [0.3, -1.0], cl)];
};
const nekAt = (f: number): V3 => {
  if (f >= 1210) return [-4.2 + (f - 1210) * 0.04, 0, 1.0];
  return [interpolate(f, [S6, 990], [-14.4, -11.2], cl), 0, -1.75];
};

const cast = (f: number): Cut[] => {
  const t = f / 30;
  const out: Cut[] = [];
  // animals (also in the "today" shots)
  if (f < S2) out.push({ key: "goat-far", at: [6.5, 0, -1.4], h: 0.75, r: 0.4, draw: (s) => <Goat x={0} y={0} t={t} s={s * 0.0042} flip coat="black" graze={0.8} /> });
  if (!people(f)) return out;
  const m = manPos(f);
  if (f < 730) {
    const d = sinkD(f);
    out.push({ key: "maghroor", at: [m[0], -d, m[2]], h: 1.86, r: 0.42, sharp: true, clip: f >= SINK_T ? [m[0], 0, m[2] + 0.32] : undefined, draw: man(MAGHROOR, manPose(f)) });
  }
  // the old man at his door: watches the street; in scene 6 a well-dressed man helps him up
  const rise = kf(f, [[1015, 0], [1050, 0.85]]);
  out.push({
    key: "buzurg",
    at: BUZURG,
    h: 1.7,
    r: 0.5,
    draw: man(LOOKS.buzurg, P(f, { kneel: 1 - rise, lean: 8 - rise * 4, armF: f >= 1000 ? [mix(30, 70, seg(f, 1000, 1015)), 24] : [34, 40], armB: [18, 30], headTilt: 4, look: -0.4, mouth: f >= 1000 ? "smile" : "neutral" }, 9), true),
  });
  // a woman carrying a water pot
  const kx = f < S6 ? -6 - (f - S2) * 0.03 : -20 + (f - S6) * 0.02;
  const kp = walkP(f, 5, { armF: [32, 84], armB: [26 + Math.sin(f * 0.19) * 10, 84], lean: 4, grip: true });
  out.push({
    key: "khatoon",
    at: [kx, 0, -2.6],
    h: 1.66,
    r: 0.38,
    draw: (s) => (
      <Musafir x={0} y={0} scale={s / 370} flip={f < S6} look={LOOKS.khatoon} pose={kp} light="l" noShadow holdF={<g transform={`rotate(${-foreAngle(kp, "F", LOOKS.khatoon)})`}><Matka x={30} y={74} s={0.42} /></g>} />
    ),
  });
  // a child playing with a goat
  const bx = f < S3 ? -12.8 + Math.sin(f / 22) * 1.3 : -6 + Math.sin(f / 24) * 1.6;
  const bdir = Math.cos(f < S3 ? f / 22 : f / 24) < 0;
  out.push({ key: "bachcha", at: [bx, 0, f < S3 ? 2.0 : 1.3], h: 1.05, r: 0.28, draw: man(LOOKS.bachcha, walkP(f * 1.6, 21, { armF: [70, 20], armB: [40, 20], mouth: "smile", brow: 0.5 }), bdir) });
  out.push({ key: "goat", at: f < S3 ? [-11.8, 0, 2.7] : [-4.6, 0, 1.9], h: 0.78, r: 0.4, draw: (s) => <Goat x={0} y={0} t={t} s={s * 0.0042} coat="white" graze={0.6} /> });
  out.push({ key: "camel", at: [-20.5, 0, -2.2], h: 2.2, r: 1.0, draw: (s) => <Camel x={0} y={0} t={t} s={s * 0.0036} saddle /> });
  if (f < S3) out.push({ key: "raahgir", at: [12 - (f - S2) * 0.032, 0, -1.4], h: 1.72, r: 0.38, draw: man(LOOKS.raahgir, walkP(f, 13), true) });
  // a porter with a bundle steps aside for the proud man (scene 2) and walks past the scar (scene 6)
  if ((f >= 300 && f < S3 + 60) || f >= 1210) {
    const pf = porterAt(f);
    const pp = walkP(f, 31, { lean: 12, armF: [64, 110], armB: [-14, 30], grip: true, headTilt: f < S3 ? 10 : 4, mouth: f > 1280 && f < 1320 ? "smile" : "neutral" });
    out.push({
      key: "hammal",
      at: pf,
      h: 1.74,
      r: 0.45,
      draw: (s) => (
        <g>
          <g transform={`scale(${s / 370})`}>
            <ellipse cx={44} cy={-238} rx={64} ry={76} fill="#b8925e" stroke={OUT} strokeWidth={4} />
            <path d="M 0 -300 Q 44 -250 96 -282 M 6 -200 Q 50 -180 100 -206" fill="none" stroke="#7a5a34" strokeWidth={6} />
          </g>
          <Musafir x={0} y={0} scale={s / 370} flip look={LOOKS.hammal} pose={pp} light="l" noShadow />
        </g>
      ),
    });
  }
  // fine clothes, humble heart (scene 6)
  if (f >= S6) {
    const nf = nekAt(f);
    const walking = (f < 990) || f >= 1210;
    const bow = f >= 990 && f < 1060 ? kf(f, [[990, 0], [1004, 1], [1040, 0.6]]) : 0;
    const salaam = seg(f, 1278, 1290) * (1 - seg(f, 1306, 1318));
    const np = walking
      ? walkP(f, 41, { mouth: "smile", brow: 0.3, armF: salaam > 0 ? [mix(20, 50, salaam), mix(14, 118, salaam)] : [14 + Math.sin(f * 0.19 + 41) * 20, 14] })
      : P(f, { lean: bow * 18, headTilt: bow * 12, armF: [mix(20, 66, bow), 28], armB: [-6, 10], mouth: "smile", brow: 0.4 }, 41);
    out.push({ key: "nek", at: nf, h: 1.78, r: 0.42, draw: man(LOOKS["khush-libaas"], np) });
  }
  return out;
};

// ------------------------------------------------------------------ 3D world
const fogCol = new THREE.Color();
const sunCol = new THREE.Color();
const World: React.FC<{ f: number; cam: CamKey; cuts: Cut[] }> = ({ f, cam, cuts }) => {
  const t = f / 30;
  const gl = useThree((s) => s.gl);
  gl.toneMappingExposure = 1.2;
  gl.shadowMap.type = THREE.VSMShadowMap;
  const cold = coldK(f);
  fogCol.set("#f2d4ae").lerp(new THREE.Color("#b8bcc2"), cold);
  sunCol.set("#ffe2b4").lerp(new THREE.Color("#dfe6f0"), cold);
  const sunPos = SUN.clone().multiplyScalar(60);
  const cr = crackAt(f);
  const fo = focusAt(f);
  return (
    <>
      <fog attach="fog" args={[fogCol.getHex(), 55, 420]} />
      <Rig k={cam} />
      <hemisphereLight args={["#9cc8ff", "#d89a6a", 1.0 - cold * 0.3]} />
      <directionalLight
        position={[sunPos.x + cam.at[0], sunPos.y, sunPos.z + cam.at[2]]}
        target-position={[cam.at[0], 0, cam.at[2]]}
        color={sunCol.getHex()}
        intensity={3.3 - cold * 1.5}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={22}
        shadow-camera-bottom={-22}
        shadow-camera-near={1}
        shadow-camera-far={160}
        shadow-bias={-0.0004}
        shadow-radius={6}
      />
      <ambientLight intensity={0.14 + cold * 0.05} />
      <Sky />
      <Clouds t={t} />
      <TownGround h={townH} />
      {BACK.map(([x, w, h, tone, aw], i) => (
        <House3D key={`b${i}`} x={x} z={-5.5 + ((i * 3) % 3) * 0.2} w={w} h={h} tone={tone} awning={aw} t={t} />
      ))}
      {FAR.map(([x, w, h, tone], i) => (
        <House3D key={`f${i}`} x={x} z={-14 - (i % 2) * 2} w={w} h={h} tone={tone} t={t} />
      ))}
      {FRONT.map(([x, w, h, tone], i) => (
        <House3D key={`n${i}`} x={x} z={10} w={w} h={h} tone={tone} rot={Math.PI} t={t} />
      ))}
      {[
        [-25, -9.5, 1.1, 0.3],
        [-13.6, -9, 1.2, -0.4],
        [-4, -9.3, 1.0, 0.5],
        [6.6, -9.6, 1.25, -0.3],
        [16, -9, 1.0, 0.4],
        [-18.5, 4.6, 0.9, 0.6],
        [2.8, 4.8, 1.0, -0.5],
      ].map(([x, z, s, l], i) => (
        <Palm3D key={`p${i}`} x={x} z={z} s={s} lean={l} t={t + i} />
      ))}
      <Trough3D x={TROUGH[0]} z={TROUGH[2]} t={t} shake={waterShake(f)} />
      <Crack x={SINK[0]} z={SINK[2]} k={cr.k} hole={cr.hole} />
      {[
        [-8.4, -3.1, 1.0],
        [-7.9, -3.25, 0.7],
        [-14.6, -3.1, 0.9],
        [3.4, -3.1, 1.0],
        [5.6, 3.4, 0.9],
        [-12.6, 3.5, 1.1],
        [-6.9, -3.2, 0.8],
        [-3.3, -3.15, 0.8],
      ].map(([x, z, s], i) => (
        <Pot3D key={`pot${i}`} x={x} z={z} s={s} />
      ))}
      <ClothLine3D a={[-6.3, -2.9]} b={[-3.9, -3.0]} t={t} />
      <ClothLine3D a={[6.2, -3.2]} b={[8.8, -3.3]} t={t + 1.3} />
      {[
        [-10.8, 3.2, 2.6, "#c8402e"],
        [-2.0, 3.4, 2.5, "#2f8f9f"],
        [4.4, 3.3, 2.6, "#e0a030"],
      ].map(([x, z, h, c], i) => (
        <Banner key={`bn${i}`} x={x as number} z={z as number} h={h as number} color={c as string} t={t + i} />
      ))}
      <group position={[-16.8, 4.9, -5.6]}>
        <Smoke x={0} z={0} t={t} />
      </group>
      <group position={[9.3, 5.1, -5.5]}>
        <Smoke x={0} z={0} t={t + 2} />
      </group>
      {cuts.map((c) => (c.clip ? null : <Blob key={c.key} x={c.at[0]} z={c.at[2]} r={c.r} />))}
      <PostFX focus={fo.p} range={fo.range} />
    </>
  );
};

// ------------------------------------------------------------------ 2D layers over the 3D world
const CutOuts: React.FC<{ f: number; cam: THREE.PerspectiveCamera; cuts: Cut[] }> = ({ f, cam, cuts }) => {
  const fd = project(cam, focusAt(f).p).dist;
  const items = cuts
    .map((c) => ({ c, p: project(cam, c.at) }))
    .filter(({ p }) => p.inFront && p.x > -700 && p.x < VW + 700)
    .sort((a, b) => b.p.dist - a.p.dist);
  return (
    <svg width={VW} height={VH} viewBox={`0 0 ${VW} ${VH}`} style={{ position: "absolute", inset: 0 }}>
      <BlurDefs />
      {items.map(({ c, p }) => {
        const s = p.pxPerM * c.h;
        const fogK = clamp01((p.dist - 14) / 60);
        const blur = c.sharp ? 0 : Math.min(4, Math.round(Math.abs(p.dist - fd) / 5));
        const g = (
          <g transform={`translate(${p.x} ${p.y})`} style={{ filter: `saturate(${1 - fogK * 0.5}) brightness(${1 + fogK * 0.25})` }} filter={blur ? `url(#blur${blur})` : undefined}>
            {c.draw(s)}
          </g>
        );
        if (!c.clip) return <React.Fragment key={c.key}>{g}</React.Fragment>;
        const gy = project(cam, c.clip).y;
        return (
          <g key={c.key}>
            <defs>
              <clipPath id={`clip-${c.key}`} clipPathUnits="userSpaceOnUse">
                <rect x={-VW} y={-VH} width={VW * 3} height={gy + VH} />
              </clipPath>
            </defs>
            <g clipPath={`url(#clip-${c.key})`}>{g}</g>
          </g>
        );
      })}
    </svg>
  );
};

/** Lottie effects placed on 3D points: the dust devil of the hook, the dust burst, the birds that fly off, gold glints. */
const LottieLayer: React.FC<{ f: number; cam: THREE.PerspectiveCamera }> = ({ f, cam }) => {
  const at = (p: V3) => project(cam, p);
  const out: React.ReactNode[] = [];
  if (f < 76) {
    const d = at([1.5 - f * 0.05, 0.9, -0.2]);
    if (d.inFront) out.push(<LottieFx key="devil" data={DUST_PLUME} frame={f} loop x={d.x} y={d.y} w={d.pxPerM * 1.8} opacity={0.38} />);
  }
  if (f >= 96 && f < S2) {
    const d = at([SINK[0], 0.2, SINK[2]]);
    out.push(<LottieFx key="trickle" data={DUST_PUFF} frame={f - 96} x={d.x} y={d.y} w={d.pxPerM * 1.4} opacity={0.7} />);
  }
  if (f >= 262 && f < 330) {
    const m = manPos(f);
    const d = at([m[0] + 0.05, 0.8, m[2] + 0.3]);
    out.push(<LottieFx key="glint1" data={SPARKLES} frame={f - 262} speed={2} x={d.x} y={d.y} w={d.pxPerM * 0.5} />);
    out.push(<LottieFx key="glint2" data={SPARKLES} frame={f - 286} speed={2} x={d.x + d.pxPerM * 0.18} y={d.y - d.pxPerM * 0.55} w={d.pxPerM * 0.35} />);
  }
  if (f >= SINK_T && f < S5) {
    const d = at([SINK[0], 0.5, SINK[2]]);
    out.push(<LottieFx key="burst" data={DUST_PUFF} frame={f - SINK_T} x={d.x} y={d.y - d.pxPerM * 0.4} w={d.pxPerM * 4.6} opacity={0.95} />);
    out.push(<LottieFx key="plume" data={DUST_PLUME} frame={f - SINK_T - 4} x={d.x + d.pxPerM * 0.3} y={d.y - d.pxPerM * 0.9} w={d.pxPerM * 3.2} opacity={0.8} />);
    out.push(<LottieFx key="birds" data={BIRDS} frame={f - SINK_T - 2} speed={2} x={VW * 0.55} y={VH * 0.2} w={VW * 1.2} opacity={0.9} />);
  }
  if (f >= REFL_B_END && f < S6) {
    const d = at([SINK[0], 0.2, SINK[2]]);
    out.push(<LottieFx key="settle" data={DUST_PUFF} frame={f - REFL_B_END + 40} x={d.x} y={d.y} w={d.pxPerM * 2.4} opacity={0.6} />);
  }
  if (f >= 1080 && f < 1210) out.push(<LottieFx key="birds2" data={BIRDS} frame={f - 1080} speed={1.4} x={VW * 0.5} y={VH * 0.3} w={VW * 1.3} opacity={0.85} />);
  return <AbsoluteFill style={{ pointerEvents: "none" }}>{out}</AbsoluteFill>;
};

/** Air and the lens: golden dust, birds, soft things passing close to the camera, transitions. */
const AirLife: React.FC<{ f: number; cam: THREE.PerspectiveCamera }> = ({ f, cam }) => {
  const t = f / 30;
  const fg: React.ReactNode[] = [];
  // tracking shot: posts and pots of the front strip pass close to the lens
  if (f >= 320 && f < S3) {
    for (let x = -20; x <= 2; x += 3.4) {
      const p = project(cam, [x, 0, 3.7]);
      if (!p.inFront || p.x < -300 || p.x > VW + 300) continue;
      const s = p.pxPerM;
      fg.push(
        <g key={`post${x}`} filter="url(#blur8)">
          <rect x={p.x - s * 0.09} y={p.y - s * 2.6} width={s * 0.18} height={s * 2.6} fill="#6e4426" />
          <ellipse cx={p.x + s * 0.5} cy={p.y - s * 0.32} rx={s * 0.34} ry={s * 0.36} fill="#b8643a" />
        </g>,
      );
    }
  }
  // low ground shots: dry grass and pebbles at the lens
  const low = f < 76 || (f >= 235 && f < 320) || f >= 1210;
  return (
    <svg width={VW} height={VH} viewBox={`0 0 ${VW} ${VH}`} style={{ position: "absolute", inset: 0 }}>
      <BlurDefs />
      {(f < 76 || (f >= S2 && f < 320) || (f >= 1060 && f < 1210)) && (
        <g transform="scale(1.6)">
          <Birds t={t} x={f < S2 ? 120 : 300} y={f < S2 ? 260 : 170} n={5} />
        </g>
      )}
      <g style={{ mixBlendMode: "screen" }}>
        <DustMotes t={t} x={0} y={300} w={VW} h={1300} n={30} o={coldK(f) > 0.6 ? 0.35 : 0.7} />
      </g>
      {fg}
      {low && (
        <g filter="url(#blur8)">
          <DryShrub x={70} y={VH + 40} s={3.4} t={t} />
          <DryShrub x={VW - 50} y={VH + 70} s={3.0} t={t + 1} />
          {[0, 1, 2, 3].map((i) => (
            <ellipse key={i} cx={160 + i * 250} cy={VH - 30 + (i % 2) * 24} rx={46 + (i % 3) * 14} ry={22} fill="#8a6a4a" />
          ))}
        </g>
      )}
      <WhipFx k={interpolate(f, [128, S2, 152], [0, 1, 0], cl)} t={t} w={VW} h={VH} />
      <WhipFx k={interpolate(f, [940, S6, 960], [0, 1, 0], cl)} t={t} w={VW} h={VH} dir={-1} />
      <WaterWipe k={f >= S4 && f < 634 ? interpolate(f, [S4, 634], [1, 0], cl) : 0} t={t} w={VW} h={VH} color="#3f7f8f" />
      <FlashFx k={interpolate(f, [SINK_T, SINK_T + 2, SINK_T + 10], [0, 0.5, 0], cl)} w={VW} h={VH} color="#fff4e0" />
      {/* the camera falls into the dark of the hole at the end of the hook */}
      <rect width={VW} height={VH} fill="#0a0604" opacity={f < S2 ? interpolate(f, [120, S2 - 2], [0, 1], cl) : 0} />
    </svg>
  );
};

const Town: React.FC<{ f: number }> = ({ f }) => {
  const key = camAt(f);
  const cam = makeCam(key);
  const cuts = cast(f);
  return (
    <AbsoluteFill style={{ background: "#f2d4ae" }}>
      <AbsoluteFill>
        <ThreeCanvas width={VW} height={VH} shadows gl={{ antialias: false, preserveDrawingBuffer: true }} camera={{ fov: FOV, near: 0.05, far: 1500, position: [0, 2, 8] }}>
          <World f={f} cam={key} cuts={cuts} />
        </ThreeCanvas>
      </AbsoluteFill>
      <CutOuts f={f} cam={cam} cuts={cuts} />
      <LottieLayer f={f} cam={cam} />
      <AirLife f={f} cam={cam} />
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ the water of the trough ("aaina")
const StoneRim: React.FC<{ y: number; h: number; top: boolean }> = ({ y, h, top }) => (
  <g>
    <rect x={-20} y={y} width={VW + 40} height={h} fill="#a99a80" />
    {Array.from({ length: 6 }).map((_, i) => (
      <path key={i} d={`M ${i * 200 + (top ? 60 : 140)} ${y} l ${top ? 8 : -8} ${h}`} stroke="#7c6e58" strokeWidth={6} />
    ))}
    <rect x={-20} y={top ? y + h - 26 : y} width={VW + 40} height={26} fill={top ? "#5e7468" : "#5e7468"} opacity={0.55} />
    <path d={top ? `M -20 ${y + 30} L ${VW + 20} ${y + 22}` : `M -20 ${y + h - 30} L ${VW + 20} ${y + h - 24}`} stroke="#e8dcc4" strokeWidth={8} opacity={0.6} />
    {Array.from({ length: 14 }).map((_, i) => (
      <circle key={`d${i}`} cx={(i * 83 + 30) % VW} cy={y + 20 + ((i * 47) % Math.max(20, h - 50))} r={3 + (i % 3) * 2} fill="#8c7f68" opacity={0.7} />
    ))}
  </g>
);

const Reflection: React.FC<{ f: number; mode: "face" | "empty" | "calm"; from: number }> = ({ f, mode, from }) => {
  const t = f / 30;
  const l = f - from;
  const drop = (at: number) => Math.max(0, 1 - Math.abs(l - at - 8) / 16) * (l >= at ? 1 : 0);
  const shakeK = mode === "empty" ? interpolate(l, [0, 40, 85], [1, 0.4, 0.06], cl) : mode === "face" ? 0.05 + 0.4 * drop(124) : 0.04 + 0.25 * drop(26);
  const disp = 10 + shakeK * 150;
  const bx = 0.004 + 0.001 * Math.sin(t * 0.9);
  const by = 0.016 + shakeK * 0.02 + 0.003 * Math.sin(t * 1.3);
  const push = 1 + l * (mode === "calm" ? 0.0005 : 0.0008);
  const wob = Math.sin(t * 2.2) * (6 + shakeK * 40);
  // the proud face: admires himself, turns to see both sides, strokes his chin, lifts his chin at "jaise duniya mein…"
  const fp: Partial<FrontPose> = {
    eyeOpen: blink(f, 7),
    t,
    turn: Math.sin(l / 22) * 0.45,
    tilt: Math.sin(l / 30) * 4 - seg(l, 66, 82) * 6,
    mouth: "smile",
    brow: 0.3 + seg(l, 66, 82) * 0.3,
    wide: 0.1,
    lookX: Math.sin(l / 22) * -0.3,
    hands: l > 40 && l < 112 ? "chin" : "none",
    handsUp: seg(l, 40, 52) * (1 - seg(l, 100, 112)),
  };
  const rings = mode === "empty" ? [6, 15, 24, 33, 47, 58] : [];
  return (
    <AbsoluteFill style={{ background: "#2f5a66" }}>
      <svg width={VW} height={VH} viewBox={`0 0 ${VW} ${VH}`}>
        <BlurDefs />
        <defs>
          <filter id="wave" x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence type="fractalNoise" baseFrequency={`${bx} ${by}`} numOctaves={2} seed={3} result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale={disp} xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <linearGradient id="reflSky" x1={0} y1={0} x2={0} y2={1}>
            <stop offset={0} stopColor="#4f86ad" />
            <stop offset={0.45} stopColor="#93c0dc" />
            <stop offset={0.62} stopColor="#d6e6ea" />
            <stop offset={1} stopColor="#5d93ad" />
          </linearGradient>
          <radialGradient id="reflEdge" cx="50%" cy="50%" r="70%">
            <stop offset={0.55} stopColor="#000" stopOpacity={0} />
            <stop offset={1} stopColor="#0c2a30" stopOpacity={0.75} />
          </radialGradient>
        </defs>
        <g filter="url(#wave)" transform={`translate(${VW / 2} ${VH / 2}) scale(${push}) translate(${-VW / 2} ${-VH / 2 + wob})`}>
          <rect x={-100} y={-100} width={VW + 200} height={VH + 200} fill="url(#reflSky)" />
          {[0, 1, 2].map((i) => (
            <g key={i} transform={`translate(${((i * 420 + t * 14) % (VW + 500)) - 250} ${360 + i * 330})`} opacity={0.75}>
              <ellipse cx={0} cy={0} rx={190} ry={54} fill="#ffffff" />
              <ellipse cx={-110} cy={18} rx={110} ry={40} fill="#f4f8fa" />
              <ellipse cx={120} cy={14} rx={120} ry={42} fill="#f4f8fa" />
            </g>
          ))}
          {/* a palm frond at the edge, reflected */}
          <path d="M 1080 240 Q 900 300 760 470 M 1080 300 Q 930 380 820 560 M 1080 200 Q 960 200 860 290" stroke="#2e4a30" strokeWidth={22} fill="none" opacity={0.6} strokeLinecap="round" />
          {mode === "face" && (
            <g transform={`translate(${VW / 2} 1540)`}>
              <MusafirFront x={0} y={0} s={1.9} look={MAGHROOR} pose={fp} light="l" />
            </g>
          )}
          {mode === "empty" && l > 30 && l < 80 && <Birds t={t} x={interpolate(l, [30, 80], [-100, 900])} y={620} n={3} />}
        </g>
        {/* water colour and depth */}
        <rect width={VW} height={VH} fill="#1f5a62" opacity={0.28} style={{ mixBlendMode: "multiply" }} />
        <rect width={VW} height={VH} fill="url(#reflEdge)" />
        {/* glints */}
        {Array.from({ length: 9 }).map((_, i) => (
          <ellipse key={i} cx={(i * 137 + Math.sin(t + i) * 40) % VW} cy={260 + ((i * 211) % 1400)} rx={26 + (i % 3) * 14} ry={4} fill="#ffffff" opacity={0.25 + 0.2 * Math.sin(t * 3 + i)} />
        ))}
        {/* dust falling into the water after the sinking */}
        {rings.map((at, i) => {
          const x = 180 + ((i * 271) % 720);
          const y = 520 + ((i * 397) % 900);
          const fall = l - (at - 10);
          const age = l - at;
          return (
            <g key={i}>
              {fall > 0 && age < 0 && <circle cx={x} cy={mix(160, y, fall / 10)} r={6} fill="#8a6a4a" />}
              {age >= 0 && age < 40 && <ellipse cx={x} cy={y} rx={10 + age * 5} ry={(10 + age * 5) * 0.5} fill="none" stroke="#ffffff" strokeWidth={4} opacity={0.6 * (1 - age / 40)} />}
            </g>
          );
        })}
        {/* a drop from the spout */}
        {mode !== "empty" && (() => {
          const at = mode === "face" ? 124 : 26;
          const fall = l - (at - 12);
          return fall > 0 && fall < 12 ? <ellipse cx={560} cy={mix(150, 860, fall / 12)} rx={7} ry={12} fill="#e8f6fa" opacity={0.9} /> : null;
        })()}
        <StoneRim y={-10} h={180} top />
        <StoneRim y={VH - 170} h={180} top={false} />
      </svg>
      <AbsoluteFill style={{ mixBlendMode: "screen", pointerEvents: "none" }}>
        {mode === "empty" && <LottieFx data={RIPPLE} frame={l} speed={2} x={VW / 2} y={VH * 0.47} w={1200} opacity={0.55} />}
        {mode === "face" && <LottieFx data={RIPPLE} frame={l - 124} speed={2} x={560} y={870} w={800} opacity={0.5} />}
        {mode === "calm" && <LottieFx data={RIPPLE} frame={l - 26} speed={1.6} x={560} y={870} w={900} opacity={0.4} />}
        {mode === "face" && l > 60 && l < 120 && (
          <>
            <LottieFx data={SPARKLES} frame={l - 60} speed={2} x={420} y={1500} w={150} />
            <LottieFx data={SPARKLES} frame={l - 78} speed={2} x={700} y={1620} w={120} />
          </>
        )}
      </AbsoluteFill>
      <svg width={VW} height={VH} viewBox={`0 0 ${VW} ${VH}`} style={{ position: "absolute", inset: 0 }}>
        <WaterWipe k={mode === "face" ? interpolate(f, [606, S4], [0, 1], cl) : 0} t={t} w={VW} h={VH} color="#3f7f8f" />
        <FlashFx k={mode === "empty" ? interpolate(l, [0, 6], [0.35, 0], cl) : 0} w={VW} h={VH} />
      </svg>
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds
const s = (file: string, at: number, volume = 0.8, until?: number): SfxCue => ({ file: `sfx/${file}`, at, volume, until });
const steps = (a: number, b: number, every = 18, v = 0.2) => Array.from({ length: Math.max(0, Math.floor((b - a) / every)) }, (_, i) => s("steps-mud.wav", a + i * every, v, a + i * every + 8));
const SFX: SfxCue[] = [
  // 1 hook: wind over an empty street, dust, a low rumble under the earth
  s("desert-bed.wav", S1, 0.4, S2),
  s("whoosh.wav", 40, 0.25),
  s("debris-fall.wav", 92, 0.4, S2),
  s("rumble.wav", 100, 0.3, S2),
  s("heartbeat-slow.wav", 104, 0.35, S2),
  s("whoosh.wav", 130, 0.4),
  // 2 the town and the proud walk
  s("pigeon.wav", S2 + 8, 0.35),
  s("wings.wav", S2 + 30, 0.35),
  s("children-play.wav", S2 + 40, 0.14, 235),
  s("camel.wav", 205, 0.22),
  ...steps(236, S3, 18, 0.24),
  s("cloth.wav", 250, 0.4),
  s("shimmer.wav", 262, 0.25),
  s("goat.wav", 330, 0.22),
  // 3 the water mirror
  ...steps(S3, 448, 14, 0.22),
  s("water-slosh.wav", 452, 0.25, REFL_A),
  s("pad.wav", REFL_A, 0.2, S4),
  s("shimmer.wav", REFL_A + 62, 0.28),
  s("water-drop.wav", REFL_A + 124, 0.45),
  s("whoosh.wav", 606, 0.3),
  // 4 suddenly
  ...steps(628, 652, 12, 0.24),
  s("riser.wav", 630, 0.3, SINK_T),
  s("rumble.wav", 648, 0.55, 740),
  s("earth-crack.wav", 656, 0.7, 760),
  s("debris-fall.wav", SINK_T, 0.55, 760),
  s("wings.wav", SINK_T + 2, 0.5),
  s("pigeon.wav", SINK_T + 6, 0.35),
  s("desert-bed.wav", 700, 0.3, S5),
  // 5 the empty water, the scar
  s("water-slosh.wav", S5, 0.45, REFL_B_END),
  s("water-drop.wav", S5 + 16, 0.35),
  s("water-drop.wav", S5 + 34, 0.3),
  s("heartbeat-slow.wav", S5 + 10, 0.3, REFL_B_END),
  s("desert-bed.wav", REFL_B_END, 0.35, S6),
  s("debris-fall.wav", REFL_B_END + 10, 0.25, S6),
  s("whoosh.wav", 942, 0.35),
  // 6 fine clothes, humble heart
  s("children-play.wav", S6 + 10, 0.12, 1060),
  ...steps(S6, 990, 18, 0.2),
  s("cloth.wav", 1000, 0.3),
  s("birds.wav", 1060, 0.3, 1210),
  s("wings.wav", 1085, 0.3),
  s("pad.wav", 1060, 0.18, 1210),
  s("breeze.wav", 1210, 0.25, S7),
  ...steps(1214, 1340, 18, 0.18),
  // 7 the question, the end card
  s("water-drop.wav", S7 + 26, 0.35),
  s("pad.wav", S7, 0.22),
  s("chime.wav", 1430, 0.4),
];

// ------------------------------------------------------------------ overlays: hook, references, end card
const fade = (f: number, a: number, b: number, c: number, d: number) => interpolate(f, [a, b, c, d], [0, 1, 1, 0], cl);
const up = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], cl);

const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const big = { fontFamily: "'DejaVu Sans', Inter, sans-serif", fontWeight: 900, WebkitTextStroke: "10px #14223a", paintOrder: "stroke fill", textAlign: "center" as const };
  const small = { fontFamily: "'DejaVu Sans', sans-serif", fontWeight: 700, fontSize: 36, color: "#fff2e0", textShadow: "0 2px 8px #000", background: "rgba(20,34,58,0.55)", padding: "8px 18px", borderRadius: 14 };
  const hook = fade(f, S1 + 2, S1 + 8, S1 + 66, S1 + 74);
  const pop = interpolate(f, [S1 + 2, S1 + 10], [0.6, 1], { ...cl, easing: easeBack });
  const ref1 = fade(f, S2 + 12, S2 + 20, 228, 236);
  const ref2 = fade(f, 1066, 1074, 1200, 1208);
  const end1 = up(f, 1432, 1446);
  const end2 = up(f, 1456, 1468);
  return (
    <>
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 230, opacity: hook }}>
        <div style={{ ...big, fontSize: 94, color: "#fff2e0", transform: `scale(${pop}) rotate(-2deg)`, lineHeight: 1.08, padding: "0 40px" }}>
          {tr(lang, { ur: "AAJ TAK DHANS RAHA HAI?", en: "STILL SINKING… TO THIS DAY?" })}
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 170 }}>
        <div style={{ ...small, opacity: ref1 }}>📖 Sahih al-Bukhari 5789</div>
      </AbsoluteFill>
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 170 }}>
        <div style={{ ...small, opacity: ref2 }}>📖 Sahih Muslim 91</div>
      </AbsoluteFill>
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 300 }}>
        <div style={{ ...big, fontSize: 86, color: "#fff2e0", opacity: end1, lineHeight: 1.12, padding: "0 60px", transform: `scale(${0.9 + 0.1 * end1})` }}>
          {tr(lang, { ur: "Zameen Par Akad Kar Mat Chalo", en: "Walk Not on the Earth in Pride" })}
        </div>
        <div style={{ ...small, fontSize: 32, background: "none", opacity: end2, marginTop: 26 }}>Sahih al-Bukhari 5789 · Sahih Muslim 91 · Al-Isra 17:37</div>
      </AbsoluteFill>
    </>
  );
};

export const joAajBhiDhansVisuals: FilmVisuals = {
  html: true,
  scenes: {
    "s1-hook": { nominal: [S1, S2], render: (f) => <Town f={f} /> },
    "s2-akad": { nominal: [S2, S3], render: (f) => <Town f={f} />, beats: [null, 235] },
    "s3-aaina": { nominal: [S3, S4], render: (f) => (f < REFL_A ? <Town f={f} /> : <Reflection f={f} mode="face" from={REFL_A} />), beats: [null, REFL_A + 66] },
    "s4-achanak": { nominal: [S4, S5], render: (f) => <Town f={f} />, beats: [null, SINK_T] },
    "s5-khaali": { nominal: [S5, S6], render: (f) => (f < REFL_B_END ? <Reflection f={f} mode="empty" from={S5} /> : <Town f={f} />) },
    "s6-samjhana": { nominal: [S6, S7], render: (f) => <Town f={f} />, beats: [null, 1060, 1210] },
    "s7-ant": { nominal: [S7, END], render: (f) => <Reflection f={f} mode="calm" from={S7} /> },
  },
  ambience: { file: "sfx/village-ambience.mp3", volume: 0.1 },
  sfx: SFX,
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
};
