// Deewar3D: hybrid-3D sets for daaku-jo-deewar-par-ruk-gaya (Fuzail bin Iyaz's tauba; Siyar 8/423, Quran 57:16).
// New look (LOOKS-LOG), three places:
//  - Qasba: a frosty Khorasan mud-brick lane under a cold SILVER moon (not the resting blue/amber night): a tall
//    straw-plastered house wall with a lit window (a plain room behind it: plinth floor, lime walls, a diya on a stand,
//    a rehal with an open book), a thief's rope hanging from the wall top, peg-beams to climb on, frost on the coping,
//    a bare mulberry tree, low neighbour walls, far town roofs, light frost flakes in the air.
//  - Khandar: a roofless ruined caravanserai: a broken arcade of four brick arches (one fallen), rubble, a fallen beam,
//    a gate gap onto a dark road, a red-orange campfire with embers, travellers' bundles; `dawn` pales the sky.
//  - Raah: a gold dawn road over sand towards a far walled town in the hills (white domes, minarets, an arcade),
//    the sun coming up behind it.
// Driven by t (seconds) and plain numbers only; no Math.random. Nothing depicts Allah, angels or a Prophet.

import React, { useMemo } from "react";
import * as THREE from "three";
import { canvasTex, hash2, type V3 } from "./World3D";
import { Atmosphere, Dust3D, Flock3D, Shafts3D, type Light } from "./Feel3D";
import { Diya3D } from "./NightTown";

const H = (i: number, k = 0) => hash2(i * 1.37 + k * 7.13, k * 3.31 + i * 0.71);

// ------------------------------------------------------------------ textures (one canvas each, a clone per repeat)
const baseCache: Record<string, THREE.Texture> = {};
const texCache: Record<string, THREE.Texture> = {};
const tex = (key: string, rep: [number, number], make: () => THREE.Texture) => {
  const base = (baseCache[key] ??= make());
  const k = `${key}:${rep[0].toFixed(2)}x${rep[1].toFixed(2)}`;
  if (!texCache[k]) {
    const t = base.clone();
    t.repeat.set(rep[0], rep[1]);
    t.needsUpdate = true;
    texCache[k] = t;
  }
  return texCache[k];
};
const mudTex = () =>
  canvasTex(256, 256, (c) => {
    c.fillStyle = "#b89a78";
    c.fillRect(0, 0, 256, 256);
    // mud bricks under a straw plaster that has fallen off in patches
    for (let y = 0; y < 256; y += 32)
      for (let x = (y / 32) % 2 ? -32 : 0; x < 256; x += 64) {
        const k = hash2(x, y);
        c.fillStyle = `rgb(${150 + k * 30},${118 + k * 24},${88 + k * 18})`;
        c.fillRect(x + 2, y + 2, 60, 28);
      }
    for (let i = 0; i < 26; i++) {
      c.fillStyle = `rgba(214,196,164,${0.55 + hash2(i, 3) * 0.3})`;
      c.beginPath();
      c.ellipse(hash2(i, 1) * 256, hash2(i, 2) * 256, 18 + hash2(i, 4) * 40, 12 + hash2(i, 5) * 26, hash2(i, 6) * 3, 0, Math.PI * 2);
      c.fill();
    }
    for (let i = 0; i < 900; i++) {
      c.fillStyle = `rgba(${hash2(i, 7) > 0.5 ? "250,236,200" : "70,50,34"},${0.05 + hash2(i, 8) * 0.1})`;
      c.fillRect(hash2(i, 9) * 256, hash2(i, 10) * 256, 1 + hash2(i, 11) * 5, 1 + hash2(i, 12) * 2);
    }
  });
const frostTex = () =>
  canvasTex(512, 512, (c) => {
    c.fillStyle = "#6e6a66";
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 3200; i++) {
      const w = hash2(i, 21) > 0.62;
      c.fillStyle = w ? `rgba(236,244,255,${0.25 + hash2(i, 22) * 0.5})` : `rgba(40,34,30,${0.1 + hash2(i, 23) * 0.12})`;
      c.fillRect(hash2(i, 24) * 512, hash2(i, 25) * 512, 1 + hash2(i, 26) * (w ? 3 : 7), 1 + hash2(i, 27) * 3);
    }
    // cart ruts
    c.strokeStyle = "rgba(30,26,24,0.35)";
    c.lineWidth = 7;
    [190, 320].forEach((x) => {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x + 10, 512);
      c.stroke();
    });
  });
const limeTex = () =>
  canvasTex(128, 128, (c) => {
    c.fillStyle = "#efe6d6";
    c.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 400; i++) {
      c.fillStyle = `rgba(150,120,90,${0.03 + hash2(i, 31) * 0.07})`;
      c.beginPath();
      c.arc(hash2(i, 32) * 128, hash2(i, 33) * 128, 1 + hash2(i, 34) * 7, 0, Math.PI * 2);
      c.fill();
    }
  });
const slabTex = () =>
  canvasTex(256, 256, (c) => {
    c.fillStyle = "#6a5e52";
    c.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 43)
      for (let x = (y / 43) % 2 ? -30 : 0; x < 256; x += 60) {
        const k = hash2(x + 3, y);
        c.fillStyle = `rgb(${96 + k * 34},${84 + k * 28},${72 + k * 22})`;
        c.fillRect(x + 3, y + 3, 54, 37);
      }
    for (let i = 0; i < 700; i++) {
      c.fillStyle = `rgba(${hash2(i, 41) > 0.5 ? "200,180,150" : "30,24,20"},${0.06 + hash2(i, 42) * 0.1})`;
      c.fillRect(hash2(i, 43) * 256, hash2(i, 44) * 256, 1 + hash2(i, 45) * 6, 1 + hash2(i, 46) * 3);
    }
  });
const sandTex = () =>
  canvasTex(512, 512, (c) => {
    c.fillStyle = "#d8a874";
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 60; i++) {
      c.strokeStyle = `rgba(150,96,56,${0.08 + hash2(i, 51) * 0.1})`;
      c.lineWidth = 2;
      c.beginPath();
      const y = hash2(i, 52) * 512;
      c.moveTo(0, y);
      for (let x = 0; x <= 512; x += 32) c.lineTo(x, y + Math.sin(x / 40 + i) * 6);
      c.stroke();
    }
    for (let i = 0; i < 2400; i++) {
      c.fillStyle = `rgba(${hash2(i, 53) > 0.5 ? "255,236,196" : "120,80,50"},${0.06 + hash2(i, 54) * 0.1})`;
      c.fillRect(hash2(i, 55) * 512, hash2(i, 56) * 512, 1 + hash2(i, 57) * 3, 1 + hash2(i, 58) * 2);
    }
  });
const woodTex = () =>
  canvasTex(64, 256, (c) => {
    c.fillStyle = "#5a3a22";
    c.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 40; i++) {
      c.fillStyle = `rgba(${hash2(i, 61) > 0.5 ? "150,100,60" : "30,18,10"},0.3)`;
      c.fillRect(hash2(i, 62) * 64, 0, 1 + hash2(i, 63) * 3, 256);
    }
  });

// ------------------------------------------------------------------ primitives
type M = { c: string; r?: number; map?: THREE.Texture; e?: string; ei?: number };
const Box: React.FC<{ p: V3; s: V3; rot?: V3; m: M; shadow?: boolean }> = ({ p, s, rot, m, shadow = true }) => (
  <mesh position={p} scale={s} rotation={rot} castShadow={shadow} receiveShadow>
    <boxGeometry args={[1, 1, 1]} />
    <meshStandardMaterial color={m.c} roughness={m.r ?? 0.95} map={m.map} emissive={m.e ?? "#000000"} emissiveIntensity={m.e ? (m.ei ?? 1) : 0} />
  </mesh>
);
/** a box with the mud texture tiled at ~1 m per brick block (front face) */
const Mud: React.FC<{ p: V3; s: V3; rot?: V3; tint?: string }> = ({ p, s, rot, tint = "#c4cad8" }) => (
  <Box p={p} s={s} rot={rot} m={{ c: tint, map: tex("mud", [Math.max(0.3, s[0] / 1.2), Math.max(0.3, s[1] / 1.2)], mudTex) }} />
);
const Cyl: React.FC<{ p: V3; r: number; r2?: number; h: number; c: string; rot?: V3; seg?: number; map?: THREE.Texture }> = ({ p, r, r2, h, c, rot, seg = 12, map }) => (
  <mesh position={p} rotation={rot} castShadow receiveShadow>
    <cylinderGeometry args={[r, r2 ?? r, h, seg]} />
    <meshStandardMaterial color={c} roughness={0.9} map={map} />
  </mesh>
);

// ------------------------------------------------------------------ light presets (new: cold silver moon, fire ruin, gold dawn)
export const FROST: Light = { top: "#050a16", mid: "#182640", low: "#3a4a66", sun: [-0.35, 0.72, 0.6], sunCol: "#b8ccff", sunI: 1.5, amb: "#5a6c96", ambI: 0.7, fog: "#162034", near: 22, far: 210, stars: 1 };
export const RUIN_NIGHT: Light = { top: "#08061a", mid: "#201838", low: "#3a2a44", sun: [0.4, 0.7, 0.5], sunCol: "#a8b0f0", sunI: 0.6, amb: "#4a4c78", ambI: 0.62, fog: "#140e20", near: 14, far: 120, stars: 1 };
export const RUIN_DAWN: Light = { top: "#2a3466", mid: "#8a78a8", low: "#e6a890", sun: [0.6, 0.18, -0.7], sunCol: "#ffc8a0", sunI: 0.9, amb: "#8a82a4", ambI: 0.7, fog: "#6a5a78", near: 20, far: 160, stars: 0.2 };
export const GOLD_DAWN: Light = { top: "#2c4280", mid: "#e89a6a", low: "#ffd8a0", sun: [0.04, 0.1, -1], sunCol: "#ffc882", sunI: 2.3, amb: "#c0a4a0", ambI: 0.85, fog: "#ecbc90", near: 40, far: 520, stars: 0 };

// ------------------------------------------------------------------ Qasba (the wall at night)
export const QASBA = {
  WALL_FRONT: 0.2, // outer face z
  WALL_BACK: -0.25,
  WALL_H: 3.7,
  WIN_X0: -0.45,
  WIN_X1: 0.45,
  WIN_Y0: 2.25,
  WIN_Y1: 3.05,
  FLOOR_Y: 1.75, // room plinth inside
  CLIMB_X: 0.98,
  CLIMB_Z: 0.44,
  READER: [0.12, 1.75, -1.62] as V3,
  REHAL: [0.12, 1.75, -1.24] as V3,
  DIYA: [-0.58, 2.2, -1.32] as V3,
  MOON: [-20, 120, -200] as V3,
};
/** the window opening's corners (outer face) for clipping the reader cut-out */
export const qasbaWindow = (): V3[] => [
  [QASBA.WIN_X0, QASBA.WIN_Y0, QASBA.WALL_FRONT],
  [QASBA.WIN_X1, QASBA.WIN_Y0, QASBA.WALL_FRONT],
  [QASBA.WIN_X1, QASBA.WIN_Y1, QASBA.WALL_FRONT],
  [QASBA.WIN_X0, QASBA.WIN_Y1, QASBA.WALL_FRONT],
];

const MoonHalo: React.FC<{ at: V3; r: number }> = ({ at, r }) => (
  <group position={at}>
    <mesh>
      <sphereGeometry args={[r, 24, 16]} />
      <meshBasicMaterial color={new THREE.Color("#eef2ff").multiplyScalar(1.6)} fog={false} toneMapped={false} />
    </mesh>
    {[2.2, 3.6, 6].map((k, i) => (
      <mesh key={i}>
        <sphereGeometry args={[r * k, 24, 16]} />
        <meshBasicMaterial color="#9eb4e8" transparent opacity={[0.16, 0.08, 0.035][i]} depthWrite={false} fog={false} />
      </mesh>
    ))}
  </group>
);

const BareTree: React.FC<{ at: V3; s?: number; t: number }> = ({ at, s = 1, t }) => {
  const sway = Math.sin(t * 0.8) * 0.02;
  const branches = Array.from({ length: 9 }, (_, i) => i);
  return (
    <group position={at} scale={s} rotation={[0, 0, sway]}>
      <Cyl p={[0, 1.1, 0]} r={0.12} r2={0.18} h={2.2} c="#3a2c24" />
      {branches.map((i) => {
        const a = (i / 9) * Math.PI * 2 + H(i, 71);
        const up = 0.5 + H(i, 72) * 0.5;
        const len = 0.9 + H(i, 73) * 0.9;
        return (
          <group key={i} position={[0, 1.6 + H(i, 74) * 0.9, 0]} rotation={[Math.cos(a) * up, a, Math.sin(a) * up]}>
            <Cyl p={[0, len / 2, 0]} r={0.025} r2={0.06} h={len} c="#33261f" seg={6} />
            <Cyl p={[0.05, len * 0.9, 0]} r={0.012} r2={0.025} h={len * 0.5} c="#33261f" rot={[0, 0, -0.6]} seg={5} />
          </group>
        );
      })}
    </group>
  );
};

/** the far town: low flat-roofed houses and a few domes, far off in the frost haze */
const FarRoofs: React.FC<{ z0: number; seed: number; tone?: string }> = ({ z0, seed, tone = "#5c5a66" }) => (
  <>
    {Array.from({ length: 22 }, (_, i) => {
      const x = (i - 11) * 6.5 + H(i, seed) * 4;
      const z = z0 - H(i, seed + 1) * 26;
      const h = 3 + H(i, seed + 2) * 5;
      const w = 4 + H(i, seed + 3) * 4;
      return (
        <group key={i}>
          <Box p={[x, h / 2, z]} s={[w, h, 4 + H(i, seed + 4) * 3]} m={{ c: tone }} shadow={false} />
          {H(i, seed + 5) > 0.82 && (
            <mesh position={[x, h, z]}>
              <sphereGeometry args={[w * 0.32, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color={tone} roughness={0.9} />
            </mesh>
          )}
          {H(i, seed + 6) > 0.7 && <Box p={[x + w * 0.2, h * 0.6, z + 2.6]} s={[0.35, 0.45, 0.05]} m={{ c: "#000", e: "#ffb060", ei: 1.4 }} shadow={false} />}
        </group>
      );
    })}
  </>
);

export const Qasba: React.FC<{ t: number; lamp?: number }> = ({ t, lamp = 1 }) => {
  const Q = QASBA;
  const wallW = 13;
  const thick = Q.WALL_FRONT - Q.WALL_BACK;
  const zc = (Q.WALL_FRONT + Q.WALL_BACK) / 2;
  const lime = { c: "#ffffff", map: tex("lime", [2, 1], limeTex) };
  const flick = lamp * (1 + Math.sin(t * 13) * 0.06 + Math.sin(t * 29) * 0.04);
  return (
    <group>
      <Atmosphere L={FROST} at={[0, 0, 0]} shadow={14} />
      <MoonHalo at={Q.MOON} r={9} />
      {/* frosty lane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[220, 220]} />
        <meshStandardMaterial color="#ffffff" roughness={0.88} map={tex("frost", [40, 40], frostTex)} />
      </mesh>
      {/* the house wall, built round the window */}
      <Mud p={[(-wallW / 2 + Q.WIN_X0) / 2, Q.WALL_H / 2, zc]} s={[Q.WIN_X0 + wallW / 2, Q.WALL_H, thick]} />
      <Mud p={[(wallW / 2 + Q.WIN_X1) / 2, Q.WALL_H / 2, zc]} s={[wallW / 2 - Q.WIN_X1, Q.WALL_H, thick]} />
      <Mud p={[0, Q.WIN_Y0 / 2, zc]} s={[Q.WIN_X1 - Q.WIN_X0, Q.WIN_Y0, thick]} />
      <Mud p={[0, (Q.WALL_H + Q.WIN_Y1) / 2, zc]} s={[Q.WIN_X1 - Q.WIN_X0, Q.WALL_H - Q.WIN_Y1, thick]} />
      {/* coping with frost on top, plinth band */}
      <Box p={[0, Q.WALL_H + 0.06, zc]} s={[wallW + 0.2, 0.12, thick + 0.16]} m={{ c: "#8a7460" }} />
      <Box p={[0, Q.WALL_H + 0.13, zc]} s={[wallW + 0.2, 0.03, thick + 0.12]} m={{ c: "#e8f0ff", r: 0.5 }} />
      <Box p={[0, 0.25, Q.WALL_FRONT + 0.04]} s={[wallW, 0.5, 0.08]} m={{ c: "#7a6450" }} />
      {/* window: wooden frame, a sill, one shutter open */}
      <Box p={[0, Q.WIN_Y0 - 0.04, Q.WALL_FRONT + 0.05]} s={[1.08, 0.08, 0.16]} m={{ c: "#5a3a22", map: tex("wood", [1, 1], woodTex) }} />
      <Box p={[0, Q.WIN_Y1 + 0.04, Q.WALL_FRONT + 0.03]} s={[1.08, 0.08, 0.1]} m={{ c: "#5a3a22" }} />
      {[Q.WIN_X0 - 0.04, Q.WIN_X1 + 0.04].map((x, i) => (
        <Box key={i} p={[x, (Q.WIN_Y0 + Q.WIN_Y1) / 2, Q.WALL_FRONT + 0.03]} s={[0.08, Q.WIN_Y1 - Q.WIN_Y0 + 0.12, 0.1]} m={{ c: "#5a3a22" }} />
      ))}
      <Box p={[Q.WIN_X0 - 0.3, (Q.WIN_Y0 + Q.WIN_Y1) / 2, Q.WALL_FRONT + 0.26]} s={[0.05, Q.WIN_Y1 - Q.WIN_Y0, 0.48]} rot={[0, -0.5, 0]} m={{ c: "#6a4628", map: tex("wood", [1, 1], woodTex) }} />
      {/* peg-beams sticking out of the wall (his footholds) and the thief's rope */}
      {[
        [0.75, 0.9],
        [1.25, 1.35],
        [0.7, 1.85],
        [1.3, 2.4],
        [-1.6, 2.9],
        [2.4, 2.9],
        [-2.6, 2.9],
        [3.6, 2.9],
      ].map(([x, y], i) => (
        <Cyl key={i} p={[x, y, Q.WALL_FRONT + 0.14]} r={0.06} h={0.3} c="#4a3220" rot={[Math.PI / 2, 0, 0]} seg={7} />
      ))}
      <Cyl p={[Q.CLIMB_X + 0.22, Q.WALL_H / 2 + 0.05, Q.WALL_FRONT + 0.05]} r={0.016} h={Q.WALL_H} c="#8a7050" seg={6} rot={[0, 0, Math.sin(t * 1.3) * 0.01]} />
      <Box p={[Q.CLIMB_X + 0.22, Q.WALL_H + 0.08, zc]} s={[0.08, 0.06, 0.5]} m={{ c: "#2a2a30", r: 0.4 }} />
      {/* the room behind the window: plinth floor, lime walls, ceiling, rehal + book, diya on a stand */}
      <group>
        <Box p={[0, Q.FLOOR_Y - 0.05, -1.8]} s={[4, 0.1, 3.1]} m={{ c: "#a8845c" }} />
        <Box p={[0, Q.FLOOR_Y + 0.01, -1.55]} s={[1.6, 0.02, 1.1]} m={{ c: "#7a2a2a" }} />
        <Box p={[0, Q.FLOOR_Y + 1.2, -3.35]} s={[4, 2.4, 0.1]} m={lime} />
        <Box p={[-1.95, Q.FLOOR_Y + 1.2, -1.8]} s={[0.1, 2.4, 3.1]} m={lime} />
        <Box p={[1.95, Q.FLOOR_Y + 1.2, -1.8]} s={[0.1, 2.4, 3.1]} m={lime} />
        <Box p={[0, Q.FLOOR_Y + 2.35, -1.8]} s={[4, 0.1, 3.1]} m={{ c: "#4a3828" }} />
        {/* wall niche with a jug */}
        <Box p={[0.9, Q.FLOOR_Y + 1.25, -3.28]} s={[0.5, 0.6, 0.06]} m={{ c: "#8a6a4a" }} />
        <Cyl p={[0.9, Q.FLOOR_Y + 1.12, -3.2]} r={0.07} r2={0.1} h={0.28} c="#a0603a" />
        {/* the rehal (X stand) with an open book */}
        <Box p={[Q.REHAL[0] - 0.06, Q.REHAL[1] + 0.12, Q.REHAL[2]]} s={[0.03, 0.26, 0.22]} rot={[0, 0, 0.5]} m={{ c: "#6a4426" }} />
        <Box p={[Q.REHAL[0] + 0.06, Q.REHAL[1] + 0.12, Q.REHAL[2]]} s={[0.03, 0.26, 0.22]} rot={[0, 0, -0.5]} m={{ c: "#6a4426" }} />
        <Box p={[Q.REHAL[0] - 0.08, Q.REHAL[1] + 0.27, Q.REHAL[2]]} s={[0.16, 0.012, 0.22]} rot={[0, 0, 0.42]} m={{ c: "#f2e8d0", e: "#ffd8a0", ei: 0.25 }} />
        <Box p={[Q.REHAL[0] + 0.08, Q.REHAL[1] + 0.27, Q.REHAL[2]]} s={[0.16, 0.012, 0.22]} rot={[0, 0, -0.42]} m={{ c: "#f2e8d0", e: "#ffd8a0", ei: 0.25 }} />
        <Cyl p={[Q.DIYA[0], Q.DIYA[1] - 0.22, Q.DIYA[2]]} r={0.05} r2={0.09} h={0.44} c="#5a3a22" />
        <Diya3D pos={Q.DIYA} flame={lamp} t={t} light={0} />
        <pointLight position={[Q.DIYA[0] + 0.1, Q.DIYA[1] + 0.3, Q.DIYA[2]]} color="#ffb060" intensity={9 * flick} distance={6} decay={2} />
      </group>
      {/* window light spilling out on the frost and on him */}
      <Shafts3D beams={[{ from: [0, 2.65, -0.6], to: [0.5, 0.2, 3.2], r: 1.2 }]} color="#ffd49a" opacity={0.05 * lamp} />
      <pointLight position={[0.2, 2.6, 0.9]} color="#ffc078" intensity={0.9 * flick} distance={3} decay={2} />
      {/* the lane: neighbour walls, a far gate, the bare tree, far roofs */}
      <Mud p={[-7.5, 1.6, 4]} s={[0.45, 3.2, 8]} tint="#d8d0d0" />
      <Mud p={[8, 1.3, 3.5]} s={[0.45, 2.6, 7]} tint="#d8d0d0" />
      <Mud p={[-12, 2.4, -6]} s={[8, 4.8, 6]} tint="#c0b8c4" />
      <Mud p={[13, 2.0, -5]} s={[9, 4, 6]} tint="#c0b8c4" />
      <BareTree at={[-2.9, 0, 1.6]} s={1.15} t={t} />
      <BareTree at={[5.4, 0, -2.2]} s={0.9} t={t + 2} />
      <FarRoofs z0={-34} seed={81} tone="#4c4a58" />
      <FarRoofs z0={40} seed={91} tone="#3c3a48" />
      {/* hills */}
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={i} position={[(i - 3) * 60 + H(i, 101) * 20, 0, -150 - H(i, 102) * 40]} scale={[40 + H(i, 103) * 30, 22 + H(i, 104) * 20, 30]}>
          <sphereGeometry args={[1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#2c3448" roughness={1} />
        </mesh>
      ))}
      {/* frost flakes drifting */}
      <Dust3D c={[0.6, 0, 1.4]} t={t} r={6} n={420} color="#eef4ff" size={0.022} />
    </group>
  );
};

// ------------------------------------------------------------------ Khandar (the ruined sarai)
export const KHANDAR = {
  FIRE: [0, 0, -2] as V3,
  SETH: [-0.95, 0, -2.85] as V3,
  NANI: [0.05, 0, -3.2] as V3,
  JAWAN: [1.0, 0, -2.8] as V3,
  CORNER: [-2.35, 0, 0.75] as V3,
  GATE: [3.6, 0, 0.2] as V3,
};
const Arch: React.FC<{ x: number; z: number; w?: number; h?: number; broken?: boolean; rotY?: number }> = ({ x, z, w = 1.8, h = 2.3, broken = false, rotY = 0 }) => {
  const r = w / 2;
  return (
    <group position={[x, 0, z]} rotation={[0, rotY, 0]}>
      <Mud p={[-r, h / 2, 0]} s={[0.42, h, 0.5]} tint="#a8a4ac" />
      {!broken && <Mud p={[r, h / 2, 0]} s={[0.42, h, 0.5]} tint="#a8a4ac" />}
      {broken && <Mud p={[r, h * 0.28, 0]} s={[0.42, h * 0.56, 0.5]} tint="#a8a4ac" />}
      <mesh position={[0, h, 0]} castShadow receiveShadow>
        <torusGeometry args={[r, 0.21, 8, 20, broken ? Math.PI * 0.42 : Math.PI]} />
        <meshStandardMaterial color="#8c8890" roughness={0.95} map={tex("mud", [1, 0.4], mudTex)} />
      </mesh>
      {!broken && <Mud p={[0, h + r + 0.35, 0]} s={[w + 0.45, 0.5, 0.5]} tint="#a09ca4" />}
    </group>
  );
};
const Fire3D: React.FC<{ at: V3; t: number; level: number }> = ({ at, t, level }) => {
  const flames = Array.from({ length: 7 }, (_, i) => i);
  const fl = level * (1 + Math.sin(t * 9) * 0.1 + Math.sin(t * 23) * 0.06);
  return (
    <group position={at}>
      {/* stone ring and logs */}
      {Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2;
        return <Box key={i} p={[Math.cos(a) * 0.48, 0.08, Math.sin(a) * 0.48]} s={[0.2, 0.16, 0.16]} rot={[0, -a, H(i, 111) * 0.3]} m={{ c: "#4a4440" }} />;
      })}
      {[0, 1.1, 2.2].map((a, i) => (
        <Cyl key={i} p={[0, 0.1, 0]} r={0.05} h={0.75} c="#2a1a10" rot={[Math.PI / 2, a, 0.2]} seg={7} />
      ))}
      {level > 0.02 &&
        flames.map((i) => {
          const a = (i / 7) * Math.PI * 2;
          const k = 0.75 + 0.35 * Math.sin(t * (7 + i) + i * 1.7);
          const hgt = (0.45 + H(i, 121) * 0.35) * k * level;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.12, 0.14 + hgt / 2, Math.sin(a) * 0.12]} rotation={[Math.sin(t * 5 + i) * 0.12, 0, Math.cos(t * 4 + i) * 0.12]}>
              <coneGeometry args={[0.1 + H(i, 122) * 0.05, hgt, 8]} />
              <meshBasicMaterial color={new THREE.Color(i % 2 ? "#ff6a1a" : "#ffb03a").multiplyScalar(2.4)} toneMapped={false} transparent opacity={0.85} depthWrite={false} />
            </mesh>
          );
        })}
      {level > 0.02 && (
        <mesh position={[0, 0.22, 0]}>
          <sphereGeometry args={[0.2 * level, 12, 8]} />
          <meshBasicMaterial color={new THREE.Color("#ffd27a").multiplyScalar(3)} toneMapped={false} />
        </mesh>
      )}
      {/* embers lying in the ash once it dies down */}
      <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.32, 16]} />
        <meshBasicMaterial color={new THREE.Color("#ff4a10").multiplyScalar(0.6 + 1.2 * (1 - level))} toneMapped={false} />
      </mesh>
      <pointLight position={[0, 0.7, 0]} color="#ffa458" intensity={5 * fl + 0.8} distance={8} decay={2} castShadow={false} />
      <Dust3D c={[0, 0.3, 0]} t={t * 3} r={0.5} n={60} color="#ffa040" size={0.03} />
    </group>
  );
};
const Bundle: React.FC<{ at: V3; c: string; s?: number }> = ({ at, c, s = 1 }) => (
  <group position={at} scale={s}>
    <mesh position={[0, 0.2, 0]} scale={[0.32, 0.22, 0.26]} castShadow>
      <sphereGeometry args={[1, 14, 10]} />
      <meshStandardMaterial color={c} roughness={1} />
    </mesh>
    <mesh position={[0, 0.42, 0]} scale={[0.06, 0.08, 0.06]}>
      <sphereGeometry args={[1, 8, 6]} />
      <meshStandardMaterial color={c} roughness={1} />
    </mesh>
  </group>
);
export const Khandar: React.FC<{ t: number; fire?: number; dawn?: number }> = ({ t, fire = 1, dawn = 0 }) => {
  const K = KHANDAR;
  const L: Light = dawn > 0 ? mixL(RUIN_NIGHT, RUIN_DAWN, dawn) : RUIN_NIGHT;
  return (
    <group>
      <Atmosphere L={L} at={[0, 0, -1]} shadow={10} />
      {dawn < 0.6 && <MoonHalo at={[60, 80, -200]} r={6} />}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[160, 160]} />
        <meshStandardMaterial color="#c8b8a8" roughness={0.95} map={tex("slab", [40, 40], slabTex)} />
      </mesh>
      {/* back arcade: four arches, the third one fallen */}
      {[-3, -1, 1, 3].map((x, i) => (
        <Arch key={i} x={x * 1.05} z={-4.7} broken={i === 2} />
      ))}
      <Mud p={[0, 1.1, -5.4]} s={[9.5, 2.2, 0.4]} tint="#9c98a2" />
      {/* side walls, broken to uneven heights */}
      {Array.from({ length: 7 }, (_, i) => (
        <Mud key={"l" + i} p={[-4.6, (1.2 + H(i, 131) * 1.8) / 2, -4.4 + i * 1.05]} s={[0.45, 1.2 + H(i, 131) * 1.8, 1.08]} tint="#a4a0a8" />
      ))}
      {Array.from({ length: 7 }, (_, i) =>
        i === 4 ? null : <Mud key={"r" + i} p={[4.6, (1.0 + H(i, 132) * 2.0) / 2, -4.4 + i * 1.05]} s={[0.45, 1.0 + H(i, 132) * 2.0, 1.08]} tint="#a4a0a8" />,
      )}
      {/* the gate gap onto the dark road */}
      <Arch x={4.6} z={K.GATE[2]} w={1.1} h={2.1} rotY={Math.PI / 2} />
      <mesh position={[9, 0.01, 0.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[9, 1.4]} />
        <meshStandardMaterial color="#3a3028" roughness={1} />
      </mesh>
      {/* rubble, a fallen beam, broken pots */}
      {Array.from({ length: 26 }, (_, i) => {
        const x = -4 + H(i, 141) * 8;
        const z = -4.3 + H(i, 142) * 6.2;
        if (Math.hypot(x - K.FIRE[0], z - K.FIRE[2]) < 1.6) return null;
        const s = 0.12 + H(i, 143) * 0.3;
        return <Mud key={"rb" + i} p={[x, s / 2, z]} s={[s * 1.4, s, s]} rot={[0, H(i, 144) * 3, H(i, 145) * 0.4]} tint="#94909a" />;
      })}
      <Cyl p={[-3.2, 0.14, -2.6]} r={0.12} h={2.6} c="#3a2a1c" rot={[0, 0.5, Math.PI / 2 - 0.1]} />
      <Cyl p={[2.9, 0.16, -3.6]} r={0.13} r2={0.17} h={0.3} c="#8a4a2a" />
      {/* the travellers' camp */}
      <Fire3D at={K.FIRE} t={t} level={fire} />
      <Bundle at={[-1.6, 0, -3.4]} c="#6a4a6a" />
      <Bundle at={[1.65, 0, -3.3]} c="#4a5a3a" s={0.9} />
      <Bundle at={[0.7, 0, -3.75]} c="#8a5a2a" s={0.8} />
      <Box p={[-0.5, 0.18, -3.7]} s={[0.6, 0.36, 0.4]} m={{ c: "#5a3a22", map: tex("wood", [1, 0.5], woodTex) }} />
      {/* outside: dark dunes beyond the walls */}
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} position={[(i - 2.5) * 30, 0, -60 - H(i, 151) * 30]} scale={[22, 7 + H(i, 152) * 6, 14]}>
          <sphereGeometry args={[1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#2a2236" roughness={1} />
        </mesh>
      ))}
    </group>
  );
};
const mixL = (a: Light, b: Light, k: number): Light => {
  const c = (x: string, y: string) => "#" + new THREE.Color(x).lerp(new THREE.Color(y), k).getHexString();
  return {
    top: c(a.top, b.top),
    mid: c(a.mid, b.mid),
    low: c(a.low, b.low),
    sun: [a.sun[0] + (b.sun[0] - a.sun[0]) * k, a.sun[1] + (b.sun[1] - a.sun[1]) * k, a.sun[2] + (b.sun[2] - a.sun[2]) * k],
    sunCol: c(a.sunCol, b.sunCol),
    sunI: a.sunI + (b.sunI - a.sunI) * k,
    amb: c(a.amb, b.amb),
    ambI: a.ambI + (b.ambI - a.ambI) * k,
    fog: c(a.fog, b.fog),
    near: a.near + (b.near - a.near) * k,
    far: a.far + (b.far - a.far) * k,
    stars: a.stars + (b.stars - a.stars) * k,
  };
};

// ------------------------------------------------------------------ Raah (the gold dawn road)
const FarTown: React.FC<{ z: number }> = ({ z }) => (
  <group position={[0, 0, z]}>
    {/* hills round the town */}
    {Array.from({ length: 9 }, (_, i) => (
      <mesh key={i} position={[(i - 4) * 34 + H(i, 161) * 12, 0, -20 - H(i, 162) * 40]} scale={[30 + H(i, 163) * 20, 16 + H(i, 164) * 18, 22]}>
        <sphereGeometry args={[1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#6a5048" roughness={1} />
      </mesh>
    ))}
    {/* the town wall and houses */}
    <Box p={[0, 2.2, 6]} s={[70, 4.4, 1.5]} m={{ c: "#d8b49a" }} shadow={false} />
    {Array.from({ length: 30 }, (_, i) => {
      const x = (i - 15) * 4.4 + H(i, 171) * 2;
      const h = 4 + H(i, 172) * 6;
      return <Box key={i} p={[x, h / 2, -2 - H(i, 173) * 16]} s={[3.6, h, 3.6]} m={{ c: H(i, 174) > 0.5 ? "#e8cbb0" : "#d4b096" }} shadow={false} />;
    })}
    {/* an arcade, white domes and minarets */}
    {Array.from({ length: 9 }, (_, i) => (
      <group key={"ar" + i} position={[-12 + i * 3, 0, 0]}>
        <Box p={[0, 3, 0]} s={[0.6, 6, 0.8]} m={{ c: "#f2e2cc" }} shadow={false} />
        <mesh position={[1.5, 6, 0]}>
          <torusGeometry args={[1.2, 0.3, 6, 12, Math.PI]} />
          <meshStandardMaterial color="#f2e2cc" roughness={0.9} />
        </mesh>
      </group>
    ))}
    {[-8, 0, 9].map((x, i) => (
      <mesh key={"d" + i} position={[x, 9, -6]}>
        <sphereGeometry args={[3.2 - i * 0.4, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#fff2de" roughness={0.6} />
      </mesh>
    ))}
    {[-16, -4, 14, 22].map((x, i) => (
      <group key={"m" + i} position={[x, 0, -4 - i]}>
        <Cyl p={[0, 9, 0]} r={0.6} r2={0.8} h={18} c="#f4e4d0" />
        <Cyl p={[0, 18.6, 0]} r={0.9} h={0.6} c="#e8d4bc" />
        <mesh position={[0, 19.6, 0]}>
          <coneGeometry args={[0.55, 1.6, 10]} />
          <meshStandardMaterial color="#d8b880" roughness={0.6} />
        </mesh>
      </group>
    ))}
  </group>
);
export const Raah: React.FC<{ t: number; sun?: number }> = ({ t, sun = 0.5 }) => {
  const L: Light = { ...GOLD_DAWN, sun: [0.04, 0.06 + sun * 0.12, -1] };
  return (
    <group>
      <Atmosphere L={L} at={[0, 0, -3]} shadow={12} />
      {/* the rising sun, low behind the town */}
      <mesh position={[8, 12 + sun * 30, -480]}>
        <sphereGeometry args={[16, 24, 16]} />
        <meshBasicMaterial color={new THREE.Color("#ffe0a0").multiplyScalar(2)} fog={false} toneMapped={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[600, 600]} />
        <meshStandardMaterial color="#ffffff" roughness={0.95} map={tex("sand", [60, 60], sandTex)} />
      </mesh>
      {/* the road: a trodden strip with stones along it */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -80]} receiveShadow>
        <planeGeometry args={[2.2, 180]} />
        <meshStandardMaterial color="#c4a07a" roughness={1} />
      </mesh>
      {Array.from({ length: 50 }, (_, i) => {
        const z = 6 - i * 3.4;
        const x = (i % 2 ? 1.3 : -1.3) + (H(i, 181) - 0.5) * 0.4;
        const s = 0.12 + H(i, 182) * 0.2;
        return <Box key={i} p={[x, s / 2, z]} s={[s * 1.4, s, s]} rot={[0, H(i, 183) * 3, 0]} m={{ c: "#8a6a50" }} />;
      })}
      {/* dunes either side */}
      {Array.from({ length: 14 }, (_, i) => {
        const side = i % 2 ? 1 : -1;
        return (
          <mesh key={i} position={[side * (8 + H(i, 191) * 20), 0, 4 - i * 14 - H(i, 192) * 8]} scale={[10 + H(i, 193) * 10, 2 + H(i, 194) * 3.5, 8 + H(i, 195) * 6]} receiveShadow castShadow>
            <sphereGeometry args={[1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#e0aa74" roughness={1} map={tex("sand", [2, 2], sandTex)} />
          </mesh>
        );
      })}
      <FarTown z={-190} />
      <Shafts3D beams={[{ from: [8, 40, -420], to: [0, 0, -40], r: 60 }]} color="#ffd8a0" opacity={0.04} />
      <Flock3D c={[6, 26, -90]} t={t} n={24} spread={14} scale={1.2} />
      <Dust3D c={[0, 0, -2]} t={t} r={5} n={160} color="#ffe2b0" size={0.025} />
    </group>
  );
};
