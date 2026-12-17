// Jannati Kisan (jannati-kisan, Short 9:16, Hybrid 3D Real: real CC0 photo textures + our 2D look-pool puppets).
// Source: Sahih al-Bukhari 7519 (a man of Paradise asks Allah's leave to farm, the crop grows, ripens and is harvested in the
// blink of an eye and piled like mountains, "take it, son of Adam, nothing satisfies you"; the bedouin: "this must be a man of
// Quraysh or the Ansar, they are farmers"; the Prophet ﷺ smiled).
// Owner brief (2026-12-17): NOTHING abstract on screen (skip rate): a person doing a concrete thing in every frame: no glow, no empty
// sky, no light-only shot. The Paradise farm is a real-looking green farm (grass, tilled plot, wheat rows, a water channel, fruit
// trees, palms, a plastered hut); the "mountains" are heaps of grain next to a 1.7 m man.
// Frame 0: the farmer's face (right) beside his bare plot, the whole green garden behind him (left): he has everything, he wants the soil.
// Allah is never shown or voiced (narration + the farmer looking up); the Prophet ﷺ is never shown (the listeners' faces only, the camera
// never takes his place). The farm is tasawwur.
// People (random look pool): the farmer = kisan (8901, pal 1); the bedouin = pardesi (8905, pal 0); listeners = ameer (8906, pal 0),
// mazdoor (8907, pal 2), ladka (8903, pal 0). All unnamed ordinary people.
// Nominal frames = the Urdu voice (JannatiKisanClock.ts, scripts/voice-clock.py).

import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx, type SceneVisual } from "../film/types";
import { blink, VH, VW } from "../kit";
import { CameraRig, moveShot, PostFX, Blob, World3D, hash2, type Shot, type V3 } from "../../three-d/library/World3D";
import { SebSky } from "../../three-d/library/Orchard3D";
import { RealSebLights } from "../../three-d/library/RealOrchard";
import { RealTreeSet } from "../../three-d/library/RealPlaces";
import { Blades, FarHills, Palm3D, RealGround, Stones, scatterPoints, usePBR, wheatPoints } from "../../three-d/library/RealWorld";
import { Dust3D, Shafts3D } from "../../three-d/library/Feel3D";
import { MDN, RealMasjid } from "../../three-d/library/RealMadinah";
import { Puppets3D, type Puppet3DActor } from "../library/Puppet3D";
import type { Look, MusafirPose } from "../Musafir";
import { MusafirFront, type FrontPose } from "../FrontFace";
import { poolLook, poolScale } from "../library/LookPool";
import { R, L } from "./JannatiKisanClock";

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
const sh = (pos: V3, at: V3, fov = 40, roll = 0): Shot => ({ pos, at, fov, roll });
const drift = (f: number, s: Shot, a = 0.03): Shot => ({ ...s, pos: [s.pos[0] + sn(f, 37) * a, s.pos[1] + sn(f, 29) * a * 0.7, s.pos[2] + sn(f, 43) * a * 0.5] });

// ------------------------------------------------------------------ people (random look pool, new face seeds)
const KISAN: Partial<Look> = poolLook("kisan", 8901, 1);
const DEHAATI: Partial<Look> = poolLook("pardesi", 8905, 0);
const AMEER: Partial<Look> = poolLook("ameer", 8906, 0);
const MAZDOOR: Partial<Look> = poolLook("mazdoor", 8907, 2);
const LADKA: Partial<Look> = poolLook("ladka", 8903, 0);
const H_K = 1.74 * poolScale("kisan");
const H_D = 1.82 * poolScale("pardesi");
const H_A = 1.72 * poolScale("ameer");
const H_M = 1.7 * poolScale("mazdoor");
const H_L = 1.5 * poolScale("ladka");
const base = (f: number, seed: number): Partial<MusafirPose> => ({ time: f / 30, step: 0, walk: 0, eyeOpen: blink(f, seed) });

// ------------------------------------------------------------------ key frames (the Urdu voice: L = line starts)
const L1 = L["s1-chahat#0"];
const L2 = L["s1-chahat#1"];
const L3 = L["s1-chahat#2"];
const L4 = L["s2-kheti#0"];
const L5 = L["s2-kheti#1"];
const L6 = L["s2-kheti#2"];
const L7 = L["s2-kheti#3"];
const L8 = L["s3-dehaati#0"];
const L9 = L["s3-dehaati#1"];
const L10 = L["s3-dehaati#2"];
const L11 = L["s4-sawal#0"];
const K = {
  GLANCE: Math.round(L1 + (L2 - L1) * 0.55), // "phir bhi ek cheez maang raha tha": the camera comes to the bare plot
  UP: L2 - 8,
  RUN: L4 + 6,
  DIG: L4 + Math.round((L5 - L4) * 0.35),
  SOW: L4 + Math.round((L5 - L4) * 0.7),
  GROW: L5 + 6, // "palak jhapakte hi": the green shoots
  RIPE: L5 + 18,
  CUT: L5 + Math.round((L6 - L5) * 0.55), // "kat bhi gaye"
  HEAP: L6 - 6, // the heaps rise
  CRANE: L6,
  MOSQUE: L8,
  SMILE: L10,
  END_CARD: L11 + 64,
};

// ------------------------------------------------------------------ the farm (x = FX) and the masjid of the real Madinah kit (x = 40)
const FX = -90;
const PLOT: [number, number, number, number] = [FX - 3.6, FX + 3.6, -9.5, -1.5];
const WHEAT = wheatPoints(PLOT, 0.5, 0.12, 1.05);
const MX = MDN.MASJID[0];
/** the listeners sit in the sunlit courtyard in front of the hall (open sightlines: the pillar rows stand behind them) */
const SZ = -1.8;
const KISAN_AT: V3 = [FX - 0.6, 0, 0.7];
const HEAPS: { x: number; z: number; r: number; h: number; seed: number }[] = [
  { x: FX - 7.5, z: -14, r: 5.2, h: 4.6, seed: 1 },
  { x: FX + 0.5, z: -18.5, r: 6.4, h: 6.6, seed: 2 },
  { x: FX + 8.5, z: -13.5, r: 4.6, h: 4.0, seed: 3 },
];
const TREES = [
  { x: FX - 10, z: -3, s: 1.25, r: 0.4, g: 0 },
  { x: FX - 14.5, z: -9, s: 1.4, r: 2.1, g: 1 },
  { x: FX + 11, z: -2.5, s: 1.3, r: 1.0, g: 2 },
  { x: FX + 15.5, z: -9.5, s: 1.45, r: 3.0, g: 0 },
  { x: FX - 4, z: -23, s: 1.5, r: 0.7, g: 1 },
  { x: FX + 6, z: -25, s: 1.35, r: 2.5, g: 2 },
  { x: FX - 20, z: -16, s: 1.5, r: 1.6, g: 0 },
  { x: FX + 21, z: -17, s: 1.4, r: 4.0, g: 1 },
  { x: FX - 7.5, z: -6, s: 1.1, r: 5.0, g: 2 },
  { x: FX + 8, z: -5, s: 1.15, r: 2.2, g: 1 },
  { x: FX - 26, z: -4, s: 1.5, r: 0.9, g: 2 },
  { x: FX + 27, z: -6, s: 1.5, r: 3.3, g: 0 },
  ...Array.from({ length: 12 }, (_, i) => ({ x: FX - 44 + i * 8 + (i % 3) * 2, z: -30 - (i % 4) * 4, s: 1.7 + (i % 3) * 0.2, r: i * 1.3, g: i % 3 })),
];
const GRASS_TUFTS = scatterPoints(7000, [FX - 22, FX + 22, -24, 8], (x, z) => (x > PLOT[0] - 0.4 && x < PLOT[1] + 0.4 && z > PLOT[2] - 0.4 && z < PLOT[3] + 0.4) || Math.abs(z - 3.2) < 1.1, 17);

/** crop and heaps over time */
const cropAt = (f: number): { grow: number; ripe: number; heap: number } => {
  if (f < K.GROW) return { grow: 0, ripe: 0, heap: 0 };
  if (f < K.CUT) return { grow: ik(f, K.GROW, K.RIPE + 14), ripe: ik(f, K.RIPE, K.CUT - 2), heap: 0 };
  const cut = ik(f, K.CUT, K.CUT + 26);
  return { grow: lerp(1, 0.1, cut), ripe: 1, heap: ik(f, K.CUT + 4, K.HEAP + 46) };
};

// ------------------------------------------------------------------ 3D parts of the farm
const Ground: React.FC = () => {
  const grass = usePBR("leafy_grass", [70, 40]);
  const soil = usePBR("raked_dirt", [2.4, 2.2]);
  if (!grass || !soil) return null;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[FX, 0.02, -20]} receiveShadow>
        <planeGeometry args={[210, 120]} />
        <meshStandardMaterial map={grass.map} normalMap={grass.normalMap} normalScale={new THREE.Vector2(1.2, 1.2)} roughnessMap={grass.roughnessMap} color={new THREE.Color(1.05, 1.32, 0.78)} roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(PLOT[0] + PLOT[1]) / 2, 0.035, (PLOT[2] + PLOT[3]) / 2]} receiveShadow>
        <planeGeometry args={[PLOT[1] - PLOT[0] + 0.8, PLOT[3] - PLOT[2] + 0.8]} />
        <meshStandardMaterial map={soil.map} normalMap={soil.normalMap} normalScale={new THREE.Vector2(1.8, 1.8)} roughnessMap={soil.roughnessMap} color={new THREE.Color(0.8, 0.62, 0.45)} roughness={1} />
      </mesh>
    </group>
  );
};

/** a clear water channel along x in front of the plot, with a stone lip */
const Channel: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[FX, 0.045, 3.2]}>
      <planeGeometry args={[120, 1.25]} />
      <meshStandardMaterial color="#6cc9d8" roughness={0.1} metalness={0.25} emissive="#1d6477" emissiveIntensity={0.3 + 0.05 * Math.sin(t * 2.2)} />
    </mesh>
    <Stones n={150} box={[FX - 30, FX + 30, 2.4, 2.65]} />
    <Stones n={150} box={[FX - 30, FX + 30, 3.75, 4.0]} />
  </group>
);

/** a plastered mud hut (storehouse) with a flat roof and a dark doorway */
const Hut: React.FC<{ x: number; z: number }> = ({ x, z }) => {
  const wall = usePBR("clay_plaster", [3, 1.4]);
  const roof = usePBR("old_planks_02", [3, 1]);
  if (!wall || !roof) return null;
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 1.4, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.6, 2.8, 6.4]} />
        <meshStandardMaterial map={wall.map} normalMap={wall.normalMap} roughnessMap={wall.roughnessMap} color={new THREE.Color(1.5, 1.38, 1.15)} roughness={1} />
      </mesh>
      <mesh position={[0, 2.95, 0]} castShadow receiveShadow>
        <boxGeometry args={[5.1, 0.3, 6.9]} />
        <meshStandardMaterial map={roof.map} normalMap={roof.normalMap} roughnessMap={roof.roughnessMap} color={new THREE.Color(1.3, 1.15, 0.95)} roughness={1} />
      </mesh>
      <mesh position={[2.32, 1.0, 0.3]}>
        <boxGeometry args={[0.1, 2.0, 1.2]} />
        <meshStandardMaterial color="#2a1b10" roughness={1} />
      </mesh>
      <mesh position={[2.33, 1.0, 2.4]}>
        <boxGeometry args={[0.08, 0.8, 0.8]} />
        <meshStandardMaterial color="#3a2616" roughness={1} />
      </mesh>
    </group>
  );
};

/** a heap of grain: a lumpy lathe cone textured with real sand grains tinted gold, rising with k (0..1) */
const Heap: React.FC<{ x: number; z: number; r: number; h: number; seed: number; k: number }> = ({ x, z, r, h, seed, k }) => {
  const sand = usePBR("sand_01", [4, 4]);
  const geo = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    const N = 22;
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      pts.push(new THREE.Vector2(r * Math.pow(1 - u, 0.8) + 0.001, h * (1 - Math.pow(1 - u, 1.7))));
    }
    const g = new THREE.LatheGeometry(pts, 40);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i));
      const n = (hash2(Math.round(a * 5 + seed * 11), seed) - 0.5) * 0.35 + (hash2(Math.round(p.getY(i) * 3), seed + 4) - 0.5) * 0.22;
      p.setXYZ(i, p.getX(i) * (1 + n * 0.5), Math.max(0, p.getY(i) * (1 + n * 0.12)), p.getZ(i) * (1 + n * 0.5));
    }
    g.computeVertexNormals();
    return g;
  }, [r, h, seed]);
  if (!sand || k <= 0.001) return null;
  const e = Math.min(1, k);
  return (
    <mesh geometry={geo} position={[x, 0, z]} scale={[0.35 + 0.65 * e, e, 0.35 + 0.65 * e]} castShadow receiveShadow>
      <meshStandardMaterial map={sand.map} normalMap={sand.normalMap} normalScale={new THREE.Vector2(1.6, 1.6)} roughnessMap={sand.roughnessMap} color={new THREE.Color(2.1, 1.55, 0.62)} roughness={1} />
    </mesh>
  );
};

/** seeds falling from the sowing hand (a few golden grains with gravity) */
const Seeds: React.FC<{ f: number }> = ({ f }) => {
  if (f < K.SOW - 2 || f > L5 + 4) return null;
  const k = ck(f, K.SOW, L5 - 2);
  const hx = lerp(FX - 2.6, FX + 2.6, io(k));
  const hz = -3.4;
  return (
    <>
      {Array.from({ length: 26 }, (_, i) => {
        const s0 = K.SOW + i * 1.3;
        const age = (f - s0) / 30;
        if (age < 0 || age > 0.55) return null;
        const x0 = lerp(FX - 2.6, FX + 2.6, io(ck(s0, K.SOW, L5 - 2)));
        const vx = (hash2(i, 3) - 0.5) * 1.1;
        const vz = (hash2(i, 5) - 0.5) * 1.1;
        const y = Math.max(0.05, 1.0 - 4.9 * age * age * 2.2 + 0.6 * age);
        void hx;
        return (
          <mesh key={i} position={[x0 + vx * age, y, hz + vz * age]}>
            <sphereGeometry args={[0.028, 6, 6]} />
            <meshStandardMaterial color="#e2b650" roughness={0.6} />
          </mesh>
        );
      })}
    </>
  );
};

/** soft green hills behind the farm (instead of the desert dunes) */
const GreenHills: React.FC = () => (
  <group>
    {[0, 1, 2, 3, 4, 5, 6].map((i) => (
      <mesh key={i} position={[FX - 90 + i * 30, -3, -75 - (i % 3) * 14]} scale={[34 + (i % 2) * 8, 11 + (i % 3) * 3, 20]}>
        <sphereGeometry args={[1, 24, 14]} />
        <meshStandardMaterial color={new THREE.Color(0.32 + (i % 3) * 0.04, 0.5, 0.2)} roughness={1} />
      </mesh>
    ))}
  </group>
);

const FarmWorld: React.FC<{ f: number; t: number }> = ({ f, t }) => {
  const c = cropAt(f);
  return (
    <>
      <GreenHills />
      <Ground />
      <Channel t={t} />
      <Hut x={FX - 17} z={-7} />
      <Blades pts={GRASS_TUFTS} t={t} base="#3d6a1e" tip="#9ccc4e" w={0.04} wind={0.9} seed={5} />
      {c.grow > 0.01 && <Blades pts={WHEAT} t={t} base="#3f6a1c" tip="#a9c24d" w={0.05} wind={1} seed={3} grow={c.grow} ripe={c.ripe} />}
      {HEAPS.map((h, i) => (
        <Heap key={i} x={h.x} z={h.z} r={h.r} h={h.h} seed={h.seed} k={ik(f, K.CUT + 4 + i * 6, K.HEAP + 46 + i * 8) * (c.heap > 0 ? 1 : 0)} />
      ))}
      <RealTreeSet t={t} spots={TREES} apples ripe={0.7} cards={1} />
      <Palm3D at={[FX - 24, 0, -6]} h={8.4} lean={[0.7, 0.3]} seed={3} t={t} />
      <Palm3D at={[FX + 25, 0, -5]} h={9.2} lean={[-0.6, 0.2]} seed={7} t={t} />
      <Palm3D at={[FX - 12, 0, 6.5]} h={7.2} lean={[0.4, -0.5]} seed={11} fronds={18} t={t} />
      <Palm3D at={[FX + 14, 0, 7]} h={8.0} lean={[-0.5, 0.4]} seed={13} fronds={18} t={t} />
      <Seeds f={f} />
      <Stones n={90} box={[PLOT[0] - 1, PLOT[1] + 1, PLOT[3] + 0.4, PLOT[3] + 1.3]} />
    </>
  );
};

// ------------------------------------------------------------------ people on the farm
const P = (key: string, look: Partial<Look>, h: number, at: V3, face: V3, pose: Partial<MusafirPose>, extra: Partial<Puppet3DActor> = {}): Puppet3DActor => ({ key, at, face, h, look, pose, light: "r", ...extra });
const kisanPose = (f: number, over: Partial<MusafirPose> = {}): Partial<MusafirPose> => ({ ...base(f, 5), hold: "hoe", grip: true, lean: 2, headTilt: 4, armF: [12, 26], armB: [-6, 12], brow: 0.1, mouth: "neutral", look: 0.2, ...over });

/** the farmer's position and pose for the shots that show his whole body (s2) */
const kisanBody = (f: number): Puppet3DActor => {
  // run to the plot, dig, then sow along the first row
  if (f < K.RUN) return P("kisan", KISAN, H_K, KISAN_AT, [0.3, 0, -1], kisanPose(f, { headTilt: -8, brow: 0.5, look: 0.6 }), { hero: true, light: "l" });
  if (f < K.DIG) {
    const k = ck(f, K.RUN, K.DIG);
    return P("kisan", KISAN, H_K, [lerp(KISAN_AT[0], FX - 0.4, k), 0, lerp(KISAN_AT[2], -2.1, k)], [0, 0, -1], kisanPose(f, { walk: 1, step: f / 3.2, lean: 14, armF: [34, 60], headTilt: 8 }), { hero: true, light: "l" });
  }
  if (f < K.SOW) {
    const ph = (f - K.DIG) / 8;
    return P("kisan", KISAN, H_K, [FX - 0.4, 0, -2.2], [0, 0, -1], kisanPose(f, { lean: 22 + 6 * Math.sin(ph), armF: [18 + 50 * (0.5 + 0.5 * Math.sin(ph)), 42], armB: [10, 40], headTilt: 14, brow: 0.3, mouth: "smile" }), { hero: true, light: "l" });
  }
  const k = ck(f, K.SOW, L5 - 2);
  const ph = (f - K.SOW) / 4;
  return P("kisan", KISAN, H_K, [lerp(FX - 2.6, FX + 2.6, io(k)), 0, -3.4], [1, 0, 0], { ...base(f, 5), hold: null, grip: false, walk: 1, step: f / 3.4, lean: 12, headTilt: 12, armF: [8, 20], armB: [28 + 34 * Math.sin(ph), 26], brow: 0.35, mouth: "smile", look: 0.4 }, { hero: true, light: "l" });
};

// ------------------------------------------------------------------ the masjid scene: the listeners
const hall = (f: number, kind: "wide" | "smile" | "gesture"): Puppet3DActor[] => {
  const sm = kind === "smile" ? ik(f, K.SMILE, K.SMILE + 26) : 0;
  const pose = (seed: number, tilt: number): Partial<MusafirPose> => ({ ...base(f, seed), kneel: 1, lean: 6, headTilt: tilt + 2 * sn(f, 23, seed), armF: [14, 30], armB: [10, 26], brow: 0.1 + 0.4 * sm, mouth: sm > 0.4 ? "smile" : "neutral", look: -0.4 });
  const speak = f >= L9 && f < L10;
  const gest = kind === "gesture" ? 1 : 0;
  return [
    P("ameer", AMEER, H_A, [MX - 1.6, 0, SZ], [-0.8, 0, 0.6], pose(3, -2)),
    P("mazdoor", MAZDOOR, H_M, [MX - 0.55, 0, SZ + 0.1], [-0.8, 0, 0.6], pose(5, -4)),
    P("ladka", LADKA, H_L, [MX + 0.5, 0, SZ], [-0.8, 0, 0.6], pose(9, -2)),
    P("dehaati", DEHAATI, H_D, [MX + 1.55, 0, SZ + 0.2], [-0.8, 0, 0.5], { ...pose(11, 0), headTilt: 2, armF: [lerp(24, 58, gest) + 8 * sn(f, 9), lerp(34, 20, gest)], armB: [lerp(10, 44, gest) + 6 * sn(f, 7), 26], brow: 0.3 + 0.2 * sm, talk: speak ? 0.4 + 0.4 * Math.abs(Math.sin(f / 3)) : 0, mouth: sm > 0.4 ? "smile" : "neutral" }, { hero: true }),
  ];
};

// ------------------------------------------------------------------ the shot plan
const TONE = {
  sun: "brightness(1.02) saturate(1.08) sepia(0.06)",
  shade: "brightness(0.92) saturate(1.0) sepia(0.12) hue-rotate(-4deg)",
  warm: "brightness(1.02) saturate(1.1) sepia(0.16)",
};
type Kind = "face" | "world";
type FaceSpec = { who: "kisan" | "dehaati" | "ameer" | "mazdoor" | "ladka"; pose: Partial<FrontPose>; s0?: number; push?: number; x?: number; y?: number; light?: "l" | "r"; talkWho?: string; held?: "ear"; a: number; b: number };
type Plan = { kind: Kind; shot: Shot; focus: V3; range: number; actors: Puppet3DActor[]; face?: FaceSpec; tone?: string; bloom?: number; shafts?: boolean; dust?: boolean; hideActors?: boolean };
const empty: Puppet3DActor[] = [];
const faceBg = (f: number, pos: V3, at: V3, extra: Partial<Plan>): Plan => ({ kind: "face", shot: drift(f, sh(pos, at, 40), 0.015), focus: pos, range: 0.3, actors: empty, ...extra });

const planAt = (f: number): Plan => {
  // ---------------------------------------------------------------- s1: he has everything, he asks for the soil
  if (f < K.UP) {
    // frame 0: his face (right) beside the bare plot; the green garden behind him; the camera slides from the garden to the plot
    const k = ck(f, 0, K.GLANCE);
    const s = moveShot(f, 0, K.UP, sh([FX + 1.8, 1.25, 4.4], [FX - 1.6, 0.45, -4], 54), sh([FX + 1.4, 1.3, 4.0], [FX - 0.2, 0.5, -4.5], 50));
    return {
      kind: "face",
      shot: drift(f, s, 0.012),
      focus: [FX - 4, 1.2, -4],
      range: 12,
      actors: empty,
      face: { who: "kisan", a: 0, b: K.UP, s0: 1.05, push: 0.1, x: VW * 0.72, y: 1330, light: "l", pose: { brow: 0.2, lookX: lerp(-0.7, -0.55, k), lookY: 0.05, mouth: "neutral", tilt: -3, turn: -0.4 } },
      tone: TONE.sun,
    };
  }
  if (f < L3) {
    // Allah asks: the whole man in his garden, hoe planted, he looks up (the question is told, never shown)
    const k = ck(f, K.UP, L3);
    const s = moveShot(f, K.UP, L3, sh([FX - 3.0, 0.85, 3.0], [FX - 0.7, 1.4, 0.7], 44), sh([FX - 2.3, 1.0, 2.3], [FX - 0.6, 1.5, 0.7], 38));
    const a = P("kisan", KISAN, H_K, KISAN_AT, [-0.5, 0, 1], kisanPose(f, { headTilt: lerp(-6, -12, k), brow: lerp(0.3, 0.6, k), look: 0.8, armF: [10, 22] }), { hero: true, light: "r" });
    return { kind: "world", shot: drift(f, s, 0.012), focus: [FX - 0.6, 1.3, 0.7], range: 6, actors: [a], tone: TONE.sun, dust: true };
  }
  if (f < L4) {
    // "Mila, ya Rab… lekin mujhe kheti karna pasand hai": his own voice
    const k = ck(f, L3, L4);
    return faceBg(f, [FX + 1.4, 1.5, 3.4], [FX - 0.6, 1.1, -6], {
      face: { who: "kisan", a: L3, b: L4, s0: 1.75, push: 0.2, y: 1450, light: "l", talkWho: "kisan", pose: { brow: 0.45, lookX: lerp(0.1, -0.5, ik(f, L3 + 40, L3 + 70)), lookY: lerp(0.2, -0.3, ik(f, L3 + 40, L3 + 70)), mouth: "smile", tilt: lerp(-2, 3, k), turn: -0.1 } },
      tone: TONE.sun,
    });
  }
  // ---------------------------------------------------------------- s2: he hurries to the plot, digs, sows
  if (f < K.DIG) {
    const s = moveShot(f, L4, K.DIG, sh([FX + 5.2, 1.0, 4.4], [FX - 1.2, 1.1, -0.6], 44), sh([FX + 4.2, 0.9, 0.4], [FX - 0.4, 0.9, -2.2], 40));
    return { kind: "world", shot: drift(f, s, 0.015), focus: [FX - 0.4, 1, -1.4], range: 4.5, actors: [kisanBody(f)], tone: TONE.sun, dust: true };
  }
  if (f < K.SOW) {
    // low beside the furrow: the hoe bites, soil flies
    const s = moveShot(f, K.DIG, K.SOW, sh([FX + 3.6, 0.55, -0.4], [FX - 0.4, 0.8, -2.5], 38), sh([FX + 2.8, 0.7, -0.9], [FX - 0.5, 0.9, -2.4], 34));
    return { kind: "world", shot: drift(f, s, 0.012), focus: [FX - 0.4, 0.9, -2.2], range: 3, actors: [kisanBody(f)], tone: TONE.sun, dust: true };
  }
  if (f < L5) {
    // sowing: tracking along the row, the seeds fall from his hand
    const k = ck(f, K.SOW, L5);
    const s = moveShot(f, K.SOW, L5, sh([FX - 3.6, 1.15, 0.8], [FX - 2.2, 0.9, -3.4], 42), sh([FX + 1.6, 1.15, 0.8], [FX + 3.2, 0.9, -3.4], 40));
    return { kind: "world", shot: drift(f, s, 0.012), focus: [lerp(FX - 2.6, FX + 2.6, io(k)), 0.9, -3.4], range: 3.5, actors: [kisanBody(f)], tone: TONE.sun, dust: true };
  }
  // ---------------------------------------------------------------- "palak jhapakte hi": the field grows, ripens, is cut
  if (f < K.CUT) {
    // along the furrow, camera low: the shoots rise around him, his wide-eyed face over them
    const k = ck(f, L5, K.CUT);
    return faceBg(f, [FX + 2.4, 0.9, 1.6], [FX - 0.8, 0.9, -5.5], {
      range: 7,
      face: { who: "kisan", a: L5, b: K.CUT, s0: 1.5, push: 0.3, x: VW * 0.64, y: 1500, light: "l", pose: { brow: lerp(0.2, 0.9, ik(f, L5, L5 + 18)), wide: 0.9 * ik(f, L5 + 4, L5 + 22), lookX: -0.65, lookY: lerp(0.2, 0.05, k), mouth: "smile", talk: 0, tilt: -4, turn: -0.4 } },
      tone: TONE.sun,
    });
  }
  if (f < L6) {
    // "kat bhi gaye": wide from the front, the field turns to stubble and the first heap rises
    const s = moveShot(f, K.CUT, L6, sh([FX + 1.0, 1.5, 4.0], [FX - 1.6, 1.1, -9], 46), sh([FX - 1.0, 1.7, 3.2], [FX - 2.0, 1.3, -10], 44));
    const a = P("kisan", KISAN, H_K, [FX - 0.7, 0, -1.0], [0, 0, -1], { ...base(f, 5), hold: null, grip: false, lean: 4, headTilt: -6, armF: [28 + 20 * ik(f, K.CUT, L6), 24], armB: [24, 20], brow: 0.8, mouth: "smile", look: 0.2 }, { hero: true, light: "l" });
    return { kind: "world", shot: drift(f, s, 0.014), focus: [FX - 1.2, 1.1, -3], range: 7, actors: [a], tone: TONE.sun, dust: true };
  }
  // ---------------------------------------------------------------- "pahaadon jaise": the camera rises from the man to the heaps
  if (f < L7) {
    const k = ck(f, L6, L7);
    const s = moveShot(f, L6, L7, sh([FX - 1.2, 0.9, 5.2], [FX - 1.4, 1.1, -0.4], 46), sh([FX - 1.8, 3.4, 9.4], [FX - 0.6, 2.3, -12], 50));
    const a = P("kisan", KISAN, H_K, [FX - 1.4, 0, -0.4], [0, 0, 1], { ...base(f, 5), hold: null, grip: false, lean: -2, headTilt: lerp(-12, -4, k), armF: [6, 12], armB: [4, 12], brow: 0.9, mouth: "smile", look: 0 }, { hero: true, light: "r" });
    return { kind: "world", shot: drift(f, s, 0.012), focus: [lerp(FX - 1.4, FX - 0.8, k), lerp(1.1, 1.8, k), lerp(-0.4, -6, k)], range: lerp(4, 16, k), actors: [a], tone: TONE.sun, dust: true };
  }
  if (f < L7 + 70) {
    // Allah's words, warm: the whole man among his heaps, a shy smile
    const k = ck(f, L7, L7 + 70);
    const s = moveShot(f, L7, L7 + 70, sh([FX + 1.6, 1.0, 3.2], [FX - 1.2, 1.4, -0.4], 46), sh([FX + 0.6, 1.1, 2.4], [FX - 1.2, 1.5, -0.4], 40));
    const a = P("kisan", KISAN, H_K, [FX - 1.2, 0, -0.4], [0.5, 0, 1], { ...base(f, 5), hold: null, grip: false, lean: 2, headTilt: lerp(2, 10, k), armF: [8, 16], armB: [6, 14], brow: 0.55, mouth: "smile", look: -0.3 }, { hero: true, light: "r" });
    return { kind: "world", shot: drift(f, s, 0.012), focus: [FX - 1.2, 1.4, -0.4], range: 6, actors: [a], tone: TONE.warm, dust: true };
  }
  if (f < L8)
    return faceBg(f, [FX + 1.6, 1.5, 3.4], [FX - 5, 3.4, -16], {
      range: 14,
      face: { who: "kisan", a: L7 + 70, b: L8, s0: 1.7, push: 0.2, y: 1450, light: "l", held: "ear", pose: { hands: "hold", handsUp: 0.95, holdW: 50, brow: 0.55, lookX: 0.1, lookY: 0.1, mouth: "smile", tilt: 3, turn: 0.1 } },
      tone: TONE.warm,
    });
  // ---------------------------------------------------------------- s3: the masjid of Madinah, the listeners
  if (f < L8 + 100) {
    const s = moveShot(f, L8, L8 + 100, sh([MX - 0.1, 1.35, SZ + 7.0], [MX, 0.8, SZ], 58), sh([MX, 1.2, SZ + 5.6], [MX, 0.8, SZ], 52));
    return { kind: "world", shot: drift(f, s, 0.01), focus: [MX, 0.9, SZ], range: 3.4, actors: hall(f, "wide"), tone: TONE.shade, shafts: true, bloom: 0.5 };
  }
  if (f < L9) {
    const s = moveShot(f, L8 + 100, L9, sh([MX + 0.3, 1.1, SZ + 4.6], [MX + 0.9, 0.85, SZ], 44), sh([MX + 1.3, 1.0, SZ + 2.4], [MX + 1.55, 0.95, SZ], 32));
    return { kind: "world", shot: drift(f, s, 0.01), focus: [MX + 1.5, 0.9, SZ], range: 2.6, actors: hall(f, "wide"), tone: TONE.shade, shafts: true, bloom: 0.5 };
  }
  if (f < L9 + 66)
    return faceBg(f, [MX + 4.6, 1.0, SZ + 1.6], [MX - 2, 1.2, SZ - 1.5], {
      face: { who: "dehaati", a: L9, b: L9 + 66, s0: 1.7, push: 0.2, y: 1450, light: "r", talkWho: "narrator", pose: { brow: 0.45, lookX: -0.35, lookY: 0.05, mouth: "neutral", tilt: -2, turn: -0.1 } },
      tone: TONE.shade,
      shafts: true,
    });
  if (f < L10) {
    // "hum to nahi!": he opens his hands, medium shot from his side
    const s = moveShot(f, L9 + 66, L10, sh([MX + 3.6, 1.1, SZ + 2.8], [MX + 1.55, 0.9, SZ], 36), sh([MX + 3.0, 1.1, SZ + 2.4], [MX + 1.55, 0.95, SZ], 32));
    return { kind: "world", shot: drift(f, s, 0.01), focus: [MX + 1.55, 0.9, SZ], range: 2.4, actors: hall(f, "gesture"), tone: TONE.shade, shafts: true, bloom: 0.5 };
  }
  if (f < L10 + 80) {
    // "muskura diye": the listeners' faces warm up (the Prophet ﷺ is only felt in their faces, never shown)
    const s = moveShot(f, L10, L10 + 80, sh([MX - 1.4, 1.1, SZ + 5.0], [MX - 0.6, 0.9, SZ], 46), sh([MX + 0.8, 1.1, SZ + 4.4], [MX + 0.4, 0.9, SZ], 44));
    return { kind: "world", shot: drift(f, s, 0.01), focus: [MX, 0.9, SZ], range: 3, actors: hall(f, "smile"), tone: TONE.warm, shafts: true, bloom: 0.55 };
  }
  if (f < L11)
    return faceBg(f, [MX + 4.6, 1.0, SZ + 1.6], [MX - 2, 1.2, SZ - 1.5], {
      face: { who: "dehaati", a: L10 + 80, b: L11, s0: 1.7, push: 0.15, y: 1450, light: "r", pose: { brow: 0.6, lookX: -0.4, lookY: 0.1, mouth: "smile", tilt: 2, turn: -0.1 } },
      tone: TONE.warm,
      shafts: true,
    });
  // ---------------------------------------------------------------- s4: the question: back on the farm, the farmer smiling with an ear of wheat
  return faceBg(f, [FX + 1.8, 1.5, 3.2], [FX - 5, 3.2, -16], {
    range: 14,
    face: { who: "kisan", a: L11, b: B("s4-sawal"), s0: 1.65, push: 0.15, y: 1160 + 300 * ik(f, K.END_CARD - 12, K.END_CARD + 8), light: "l", held: "ear", pose: { hands: "hold", handsUp: 0.95, holdW: 50, brow: 0.5, lookX: 0, lookY: 0, mouth: "smile", tilt: 2, turn: 0.05 } },
    tone: TONE.warm,
  });
};

// ------------------------------------------------------------------ 3D world (farm at x = FX, masjid at x = 40)
const SHAFTS = [0, 1, 2, 3, 4].map((i) => ({ from: [MX - 5 + i * 2.6, MDN.ROOF_Y + 0.2, MDN.HALL_Z - 1.4] as V3, to: [MX - 5.6 + i * 2.6, 0, MDN.HALL_Z + 0.6] as V3, r: 0.32 }));
const World: React.FC<{ f: number; plan?: Plan }> = ({ f, plan }) => {
  const t = f / 30;
  const p = plan ?? planAt(f);
  const inFarm = p.shot.pos[0] < 0;
  const at: V3 = [p.focus[0], 0, p.focus[2]];
  const u = inFarm ? 0.82 : 0.0;
  return (
    <>
      <CameraRig shot={p.shot} />
      <SebSky u={u} />
      <RealSebLights u={u} at={at} shadow={inFarm ? 26 : 20} ambBoost={inFarm ? 1.25 : 1.15} />
      <FarHills />
      <RealGround size={420} tile={4.5} yard={{ at: [MX, 0, -1], rx: 11, rz: 10 }} />
      <group visible={inFarm}>
        <FarmWorld f={f} t={t} />
      </group>
      <group visible={!inFarm}>
        <RealMasjid t={t} />
      </group>
      {p.shafts && <Shafts3D beams={SHAFTS} opacity={0.05} />}
      {inFarm && <Dust3D c={[p.focus[0], 1.4, p.focus[2]]} t={t} r={7} n={150} color="#fff0b0" size={0.03} />}
      {p.actors
        .filter((a) => a.at[1] < 0.1)
        .map((a) => (
          <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.24} opacity={0.3} />
        ))}
      <PostFX focus={p.focus} range={p.range} bloom={p.bloom ?? 0.35} saturation={0.14} contrast={0.1} brightness={0.0} />
    </>
  );
};

// ------------------------------------------------------------------ 2D layer
const LOOKOF = { kisan: KISAN, dehaati: DEHAATI, ameer: AMEER, mazdoor: MAZDOOR, ladka: LADKA } as const;

/** a small sheaf of wheat held in the two fists (front view, drawn on the fists) */
const earHeld = (): React.ReactNode => (
  <g transform="translate(0 -10)">
    {[-26, -14, -3, 8, 19].map((x, i) => (
      <g key={i} transform={`rotate(${(i - 2) * 7} ${x} 20)`}>
        <path d={`M ${x} 26 L ${x} -52`} stroke="#b88a2c" strokeWidth={4} strokeLinecap="round" />
        {[0, 1, 2, 3, 4, 5].map((j) => (
          <g key={j}>
            <ellipse cx={x - 7} cy={-52 - j * 12 + 6} rx={4.5} ry={9} fill="#e8c254" stroke="#7a5212" strokeWidth={1.6} transform={`rotate(-34 ${x - 7} ${-52 - j * 12 + 6})`} />
            <ellipse cx={x + 7} cy={-52 - j * 12 + 6} rx={4.5} ry={9} fill="#f0cd62" stroke="#7a5212" strokeWidth={1.6} transform={`rotate(34 ${x + 7} ${-52 - j * 12 + 6})`} />
          </g>
        ))}
      </g>
    ))}
  </g>
);

const FaceCU: React.FC<{ f: number; spec: FaceSpec; tone?: string; ctx?: SceneCtx }> = ({ f, spec, tone, ctx }) => {
  const k = ck(f, spec.a, spec.b);
  const s = (spec.s0 ?? 1.7) + (spec.push ?? 0.2) * io(k);
  const x = (spec.x ?? VW / 2) + sn(f, 46) * 10 + (1 - io(k)) * 14;
  const y = (spec.y ?? 1650) + sn(f, 53) * 5;
  const talk = spec.talkWho && ctx ? Math.min(1, ctx.talk(spec.talkWho)) : spec.pose.talk ?? 0;
  return (
    <>
      <rect width={VW} height={VH} fill="#1a120a" opacity={0.12} />
      <g transform={`translate(${x} ${y})`} style={tone ? { filter: tone } : undefined}>
        <MusafirFront x={0} y={0} s={s} look={LOOKOF[spec.who]} pose={{ t: f / 30, eyeOpen: blink(f, 5), ...spec.pose, talk }} light={spec.light} held={spec.held === "ear" ? earHeld() : undefined} />
      </g>
    </>
  );
};

const Picture: React.FC<{ f: number; ctx?: SceneCtx }> = ({ f, ctx }) => {
  const p = planAt(f);
  if (p.kind === "face" && p.face)
    return (
      <>
        {p.actors.length > 0 && <Puppets3D shot={p.shot} actors={p.actors} heroMinPx={0} filter={() => `${p.tone ?? ""} blur(1.5px)`} />}
        <FaceCU f={f} spec={p.face} tone={p.tone} ctx={ctx} />
      </>
    );
  if (!p.actors.length) return null;
  return <Puppets3D shot={p.shot} actors={p.actors} heroMinPx={0} filter={() => p.tone} />;
};

// ------------------------------------------------------------------ overlay: hook, end line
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
  { at: K.UP, col: "#2a3a1c", w: 4 },
  { at: L3, col: "#2a3a1c", w: 4 },
  { at: L4, col: "#2a3a1c", w: 5 },
  { at: K.DIG, col: "#2a3a1c", w: 4 },
  { at: K.SOW, col: "#2a3a1c", w: 4 },
  { at: L5, col: "#2a3a1c", w: 5 },
  { at: K.CUT, col: "#3a2c14", w: 5 },
  { at: L6, col: "#3a2c14", w: 6 },
  { at: L7, col: "#3a2c14", w: 6 },
  { at: L8, col: "#2c2014", w: 9 },
  { at: L9, col: "#2c2014", w: 5 },
  { at: L10, col: "#2c2014", w: 5 },
  { at: L11, col: "#2a3a1c", w: 9 },
];

const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const dip = Math.max(0, ...DIPS().map((d) => 1 - Math.abs(f - d.at) / d.w));
  const dipCol = DIPS().reduce((b, d) => (Math.abs(f - d.at) < Math.abs(f - b.at) ? d : b)).col;
  return (
    <AbsoluteFill>
      {f < 66 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 380, opacity: interpolate(f, [0, 3, 54, 66], [0.9, 1, 1, 0], { extrapolateRight: "clamp" }) }}>
          <div style={{ ...textStyle(100, "#ffe28a"), maxWidth: 1000, lineHeight: 1.04 }}>{tr(lang, { ur: "Jannat mein sab kuch…", en: "Everything in Paradise…" })}</div>
          <div style={{ ...textStyle(110, "#ffffff"), maxWidth: 1000, lineHeight: 1.04, marginTop: 4 }}>{tr(lang, { ur: "phir bhi kheti?", en: "yet he asked for a farm?" })}</div>
        </AbsoluteFill>
      )}
      {f >= K.END_CARD && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 190, opacity: Math.min(1, (f - K.END_CARD) / 12) }}>
          <div style={{ ...textStyle(98), maxWidth: 940, lineHeight: 1.1 }}>{tr(lang, { ur: "Jannat mein shauq bhi poore.", en: "In Paradise, even hobbies come true." })}</div>
          <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 34, color: "#f4ecd8", marginTop: 18, textShadow: "0 2px 6px #14100a" }}>Sahih al-Bukhari 7519</div>
        </AbsoluteFill>
      )}
      {dip > 0 && <AbsoluteFill style={{ background: dipCol, opacity: io(dip) * 0.6 }} />}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (real CC0 recordings already in the library)
const sfx = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const sfxList = (): FilmVisuals["sfx"] => [
  sfx("meadow.mp3", 0, 0.2, L8),
  sfx("birds.mp3", 0, 0.16, L8),
  sfx("river.mp3", 0, 0.1, L8),
  sfx("breeze.mp3", 0, 0.14, L8),
  sfx("step-sand.mp3", K.RUN, 0.2, K.DIG),
  sfx("dig-sand.mp3", K.DIG, 0.3, K.SOW),
  sfx("grain-pour.mp3", K.SOW, 0.22, L5),
  sfx("magic-shimmer.mp3", K.GROW, 0.3),
  sfx("wings.mp3", K.RIPE, 0.1, K.CUT),
  sfx("grain-pour.mp3", K.CUT + 4, 0.34, L7),
  sfx("heartbeat-slow.mp3", L6, 0.2, L7),
  sfx("cloth.mp3", L7 + 8, 0.16),
  sfx("crowd-murmur.mp3", L8, 0.14, L11),
  sfx("pigeon.mp3", L8 + 10, 0.12, L10),
  sfx("breeze.mp3", L8, 0.14, L11),
  sfx("crowd-laugh.mp3", L10 + 14, 0.1, L10 + 70),
  sfx("birds.mp3", L11, 0.2, B("s4-sawal")),
  { file: "sfx/chime.wav", at: K.END_CARD, volume: 0.3 },
];

const scene = (id: SId): SceneVisual => ({
  nominal: [A(id), B(id)],
  world: (f) => <World f={f} />,
  render: (f, ctx) => <Picture f={f} ctx={ctx} />,
});

export const jannatiKisanVisuals: FilmVisuals = {
  scenes: Object.fromEntries(SIDS.map((id) => [id, scene(id)])),
  sfx: sfxList(),
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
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

void L1;
void K;
void kisanBody;
void Blob;
void MX;
