// Hybrid 3D sets for a royal palace at night (built for mahal-ki-chhat-par-oont, reusable for any palace / king story):
//  - PalaceRoof: a flat stone roof terrace high above a city (parapet with pointed merlons, a big tiled dome, corner
//    kiosks (chhatri), a stair hut with a glowing door, a swinging lantern, silk awnings and cypress pots), the city of
//    houses with lit windows far below, a minaret and snowy mountains on the horizon.
//  - Khwabgah: the king's bedchamber (canopy bed with silk drapes, pillows, oil-lamp stands, carpets, a gold chest,
//    an arched window to the moon, wooden ceiling beams that shed dust when someone walks above).
//  - Crown3D: a gold crown with stones (set it on the throne of Darbar3D: CROWN_ON_THRONE).
//  - BalkhCity: houses + mountains only (also used under the roof).
// All motion comes from `t` (seconds). Coordinates in meters.

import React, { useMemo } from "react";
import * as THREE from "three";
import { canvasTex, hash2, type V3 } from "./World3D";

// ------------------------------------------------------------------ constants
export const ROOF = { x0: -10, x1: 10, z0: -16, z1: 6 }; // roof terrace (floor y = 0)
export const DOME_AT: V3 = [0, 0, -10.5];
export const STAIR_DOOR: V3 = [6.4, 0, 1.2]; // where someone steps out of the stair hut onto the roof
export const LANTERN_AT: V3 = [-3.2, 0, -3.5];
export const CITY_Y = -16; // the city ground, far below the roof
/** On the Darbar3D throne seat. */
export const CROWN_ON_THRONE: V3 = [0, 2.22, -28.4];
// Khwabgah (own world): room x -6..6, z -9..4, floor 0, ceiling KH_CEIL
export const KH_CEIL = 5.2;
export const BED_AT: V3 = [0, 0, -5.6];
export const KH_WINDOW: V3 = [4.6, 2.4, -9];

// ------------------------------------------------------------------ textures
const tileTex = (a: string, b: string, line: string, rep: [number, number]) =>
  canvasTex(
    256,
    256,
    (c) => {
      for (let r = 0; r < 4; r++)
        for (let q = 0; q < 4; q++) {
          c.fillStyle = (r + q) % 2 ? a : b;
          c.fillRect(q * 64, r * 64, 64, 64);
          c.fillStyle = `rgba(60,40,30,${0.05 + hash2(r, q) * 0.12})`;
          c.fillRect(q * 64, r * 64, 64, 64);
        }
      c.strokeStyle = line;
      c.lineWidth = 3;
      for (let i = 0; i <= 4; i++) {
        c.beginPath();
        c.moveTo(i * 64, 0);
        c.lineTo(i * 64, 256);
        c.moveTo(0, i * 64);
        c.lineTo(256, i * 64);
        c.stroke();
      }
    },
    rep,
  );

/** Blue-and-turquoise glazed dome tiles in a diamond net (Timurid/Khorasan look). */
const domeTex = () =>
  canvasTex(
    256,
    256,
    (c) => {
      c.fillStyle = "#1f5a8a";
      c.fillRect(0, 0, 256, 256);
      c.strokeStyle = "#5ad0d0";
      c.lineWidth = 6;
      for (let y = -256; y < 512; y += 32) {
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(256, y + 256);
        c.moveTo(256, y);
        c.lineTo(0, y + 256);
        c.stroke();
      }
      c.fillStyle = "#f0d070";
      for (let x = 0; x < 256; x += 32) for (let y = 16; y < 256; y += 32) c.fillRect(x + 13, y - 3, 6, 6);
    },
    [10, 5],
  );

const plasterTex = (base: string, motif: string) =>
  canvasTex(
    256,
    256,
    (c) => {
      c.fillStyle = base;
      c.fillRect(0, 0, 256, 256);
      c.strokeStyle = motif;
      c.lineWidth = 3;
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          const x = i * 64 + 32;
          const y = j * 64 + 32;
          c.beginPath();
          for (let k = 0; k < 16; k++) {
            const a = (k / 16) * Math.PI * 2;
            const r = k % 2 ? 13 : 27;
            c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
          }
          c.closePath();
          c.stroke();
        }
      c.fillStyle = "rgba(255,255,255,0.05)";
      for (let i = 0; i < 300; i++) c.fillRect(hash2(i, 3) * 256, hash2(i, 4) * 256, 2, 2);
    },
    [6, 3],
  );

const silkTex = (base: string, gold: string) =>
  canvasTex(128, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 128, 0);
    g.addColorStop(0, base);
    g.addColorStop(0.5, "#ffffff22");
    g.addColorStop(1, base);
    c.fillStyle = base;
    c.fillRect(0, 0, 128, 256);
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 256);
    c.fillStyle = gold;
    for (let y = 18; y < 256; y += 40)
      for (let x = 16; x < 128; x += 32) {
        c.beginPath();
        c.arc(x + ((y / 40) % 2) * 16, y, 4, 0, Math.PI * 2);
        c.fill();
      }
    c.fillRect(0, 240, 128, 16);
  });

const rugTex = () =>
  canvasTex(256, 384, (c) => {
    c.fillStyle = "#7a1a24";
    c.fillRect(0, 0, 256, 384);
    c.strokeStyle = "#e0b050";
    c.lineWidth = 12;
    c.strokeRect(10, 10, 236, 364);
    c.strokeStyle = "#1f4a6a";
    c.lineWidth = 8;
    c.strokeRect(30, 30, 196, 324);
    c.fillStyle = "#e0b050";
    c.beginPath();
    c.ellipse(128, 192, 60, 100, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#1f4a6a";
    c.beginPath();
    c.ellipse(128, 192, 40, 74, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#e8d8b0";
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      c.beginPath();
      c.arc(128 + Math.cos(a) * 26, 192 + Math.sin(a) * 50, 6, 0, Math.PI * 2);
      c.fill();
    }
  });

const woodTex = () =>
  canvasTex(
    128,
    128,
    (c) => {
      c.fillStyle = "#5a3418";
      c.fillRect(0, 0, 128, 128);
      c.strokeStyle = "rgba(30,15,5,0.5)";
      for (let i = 0; i < 18; i++) {
        c.lineWidth = 1 + hash2(i, 1) * 2;
        c.beginPath();
        c.moveTo(0, i * 7 + hash2(i, 2) * 4);
        c.bezierCurveTo(40, i * 7 + 4, 80, i * 7 - 4, 128, i * 7 + hash2(i, 3) * 4);
        c.stroke();
      }
    },
    [1, 4],
  );

// ------------------------------------------------------------------ small parts
const M = {
  stone: "#cdb894",
  stoneDark: "#a8916c",
  gold: "#c9962e",
};

/** Pointed-arch opening shape in x/y (for doors, windows). */
const archHole = (w: number, h0: number, h1: number) => {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(-w / 2, h0);
  s.quadraticCurveTo(-w / 2, h0 + (h1 - h0) * 0.7, 0, h1);
  s.quadraticCurveTo(w / 2, h0 + (h1 - h0) * 0.7, w / 2, h0);
  s.lineTo(w / 2, 0);
  s.closePath();
  return s;
};

const ArchGlow: React.FC<{ w: number; h0: number; h1: number; color: string; level: number }> = ({ w, h0, h1, color, level }) => {
  const geo = useMemo(() => new THREE.ShapeGeometry(archHole(w, h0, h1)), [w, h0, h1]);
  return (
    <mesh geometry={geo}>
      <meshBasicMaterial color={new THREE.Color(color).multiplyScalar(0.4 + level * 1.6)} toneMapped={false} />
    </mesh>
  );
};

/** Onion-ish dome on a drum, with a gold finial and a crescent. */
export const Dome3D: React.FC<{ at: V3; r: number; tiles?: boolean }> = ({ at, r, tiles = true }) => {
  const tex = useMemo(() => (tiles ? domeTex() : null), [tiles]);
  return (
    <group position={at}>
      <mesh position={[0, r * 0.45, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[r * 1.02, r * 1.08, r * 0.9, 32]} />
        <meshStandardMaterial color={M.stone} roughness={0.7} />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * r * 1.085, r * 0.45, Math.sin(a) * r * 1.085]} rotation={[0, -a + Math.PI / 2, 0]}>
            <planeGeometry args={[r * 0.22, r * 0.5]} />
            <meshStandardMaterial color="#1a2a4a" emissive="#ffb050" emissiveIntensity={i % 3 === 0 ? 0.8 : 0.1} />
          </mesh>
        );
      })}
      <mesh position={[0, r * 0.95, 0]} scale={[1, 1.3, 1]} castShadow>
        <sphereGeometry args={[r * 1.04, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial map={tex ?? undefined} color={tex ? "#ffffff" : "#e8dcc4"} roughness={0.35} metalness={0.15} />
      </mesh>
      <mesh position={[0, r * 0.95 + r * 1.3 * 1.04, 0]}>
        <cylinderGeometry args={[0.04 * r, 0.1 * r, 0.5 * r, 12]} />
        <meshStandardMaterial color={M.gold} metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[0, r * 0.95 + r * 1.3 * 1.04 + 0.36 * r, 0]}>
        <torusGeometry args={[0.13 * r, 0.03 * r, 8, 20, Math.PI * 1.4]} />
        <meshStandardMaterial color={M.gold} metalness={0.9} roughness={0.25} />
      </mesh>
    </group>
  );
};

/** A small open kiosk: 4 slim columns, a ledge and a little dome. */
const Chhatri: React.FC<{ at: V3; s?: number }> = ({ at, s = 1 }) => (
  <group position={at} scale={s}>
    <mesh position={[0, 0.15, 0]} castShadow receiveShadow>
      <boxGeometry args={[2.2, 0.3, 2.2]} />
      <meshStandardMaterial color={M.stoneDark} />
    </mesh>
    {[-1, 1].map((x) =>
      [-1, 1].map((z) => (
        <mesh key={`${x}${z}`} position={[x * 0.85, 1.35, z * 0.85]} castShadow>
          <cylinderGeometry args={[0.09, 0.11, 2.2, 10]} />
          <meshStandardMaterial color="#efe2c6" />
        </mesh>
      )),
    )}
    <mesh position={[0, 2.55, 0]} castShadow>
      <boxGeometry args={[2.5, 0.22, 2.5]} />
      <meshStandardMaterial color={M.stone} />
    </mesh>
    <mesh position={[0, 2.65, 0]} scale={[1, 1.25, 1]} castShadow>
      <sphereGeometry args={[0.95, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshStandardMaterial color="#e8dcc4" roughness={0.5} />
    </mesh>
    <mesh position={[0, 3.95, 0]}>
      <coneGeometry args={[0.07, 0.4, 8]} />
      <meshStandardMaterial color={M.gold} metalness={0.8} />
    </mesh>
  </group>
);

/** Parapet wall along one edge (from a to b on the floor) with pointed merlons. */
const Parapet: React.FC<{ a: [number, number]; b: [number, number] }> = ({ a, b }) => {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const n = Math.floor(len / 0.9);
  return (
    <group position={[(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2]} rotation={[0, -ang, 0]}>
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[len, 1.0, 0.4]} />
        <meshStandardMaterial color={M.stone} roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.04, 0]}>
        <boxGeometry args={[len, 0.08, 0.5]} />
        <meshStandardMaterial color={M.stoneDark} />
      </mesh>
      {Array.from({ length: n }, (_, i) => (
        <mesh key={i} position={[-len / 2 + 0.45 + i * 0.9, 1.3, 0]} castShadow>
          <coneGeometry args={[0.24, 0.5, 4]} />
          <meshStandardMaterial color={M.stone} roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
};

/** Cypress in a glazed pot. */
const Cypress: React.FC<{ at: V3; t: number; h?: number }> = ({ at, t, h = 2.2 }) => (
  <group position={at}>
    <mesh position={[0, 0.3, 0]} castShadow>
      <cylinderGeometry args={[0.32, 0.22, 0.6, 14]} />
      <meshStandardMaterial color="#2a6a8a" roughness={0.3} />
    </mesh>
    <mesh position={[0, 0.6 + h / 2, 0]} rotation={[Math.sin(t * 1.3 + at[0]) * 0.03, 0, Math.sin(t * 1.1 + at[2]) * 0.04]} castShadow>
      <coneGeometry args={[0.42, h, 10]} />
      <meshStandardMaterial color="#1e3a24" roughness={0.9} />
    </mesh>
  </group>
);

/** A hanging lantern on a bracket post. `swing` scales the sway (shaken by footsteps). */
export const Lantern3D: React.FC<{ at: V3; t: number; swing?: number; light?: number }> = ({ at, t, swing = 1, light = 4 }) => {
  const a = Math.sin(t * 2.1) * 0.12 * swing + Math.sin(t * 5.3) * 0.03 * swing;
  const fl = 1 + 0.12 * Math.sin(t * 17) + 0.08 * Math.sin(t * 7.3);
  return (
    <group position={at}>
      <mesh position={[0, 1.4, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.07, 2.8, 8]} />
        <meshStandardMaterial color="#2a1a10" metalness={0.4} />
      </mesh>
      <mesh position={[0.35, 2.75, 0]}>
        <boxGeometry args={[0.8, 0.05, 0.05]} />
        <meshStandardMaterial color="#2a1a10" metalness={0.4} />
      </mesh>
      <group position={[0.7, 2.72, 0]} rotation={[a * 0.6, 0, a]}>
        <mesh position={[0, -0.25, 0]}>
          <cylinderGeometry args={[0.01, 0.01, 0.5, 4]} />
          <meshStandardMaterial color="#1a1a1a" />
        </mesh>
        <mesh position={[0, -0.62, 0]}>
          <cylinderGeometry args={[0.16, 0.2, 0.42, 6]} />
          <meshStandardMaterial color="#ffcf7a" emissive="#ffa040" emissiveIntensity={1.6 * fl} transparent opacity={0.92} />
        </mesh>
        <mesh position={[0, -0.36, 0]}>
          <coneGeometry args={[0.22, 0.16, 6]} />
          <meshStandardMaterial color={M.gold} metalness={0.7} />
        </mesh>
        <pointLight position={[0, -0.62, 0]} color="#ffb060" intensity={light * fl} distance={9} decay={1.6} />
      </group>
    </group>
  );
};

/** Silk awning on two poles, its cloth ripples. */
const Awning: React.FC<{ at: V3; rot: number; color: string; t: number }> = ({ at, rot, color, t }) => (
  <group position={at} rotation={[0, rot, 0]}>
    {[-1.4, 1.4].map((x) => (
      <mesh key={x} position={[x, 1.25, 0.9]}>
        <cylinderGeometry args={[0.04, 0.04, 2.5, 6]} />
        <meshStandardMaterial color="#5a3418" />
      </mesh>
    ))}
    {Array.from({ length: 6 }, (_, i) => (
      <mesh key={i} position={[-1.4 + 0.47 * i + 0.235, 2.42 + Math.sin(t * 3 + i) * 0.04, 0.45]} rotation={[-0.35 + Math.sin(t * 2.6 + i * 0.8) * 0.08, 0, 0]}>
        <planeGeometry args={[0.47, 1.0]} />
        <meshStandardMaterial color={i % 2 ? color : "#f0e0c0"} side={THREE.DoubleSide} roughness={0.7} />
      </mesh>
    ))}
  </group>
);

// ------------------------------------------------------------------ city + horizon
type House = { x: number; z: number; w: number; d: number; h: number; tone: number; lit: number };
const houses = (): House[] => {
  const out: House[] = [];
  for (let i = 0; i < 170; i++) {
    const a = hash2(i, 21) * Math.PI * 2;
    const r = 24 + Math.pow(hash2(i, 22), 0.7) * 120;
    out.push({ x: Math.cos(a) * r, z: Math.sin(a) * r - 10, w: 3 + hash2(i, 23) * 5, d: 3 + hash2(i, 24) * 5, h: 3 + hash2(i, 25) * 5, tone: hash2(i, 26), lit: hash2(i, 27) });
  }
  return out;
};

/** Balkh below: mud-brick houses with lit windows, a minaret, small domes, snowy mountains far away. */
export const BalkhCity: React.FC<{ y?: number; dawn?: number; t: number }> = ({ y = CITY_Y, dawn = 0, t }) => {
  const hs = useMemo(houses, []);
  const lit = 1 - dawn * 0.8;
  return (
    <group position={[0, y, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -10]} receiveShadow>
        <circleGeometry args={[260, 48]} />
        <meshStandardMaterial color="#5a4a3a" roughness={1} />
      </mesh>
      {hs.map((h, i) => (
        <group key={i} position={[h.x, 0, h.z]}>
          <mesh position={[0, h.h / 2, 0]} castShadow receiveShadow>
            <boxGeometry args={[h.w, h.h, h.d]} />
            <meshStandardMaterial color={new THREE.Color("#b89a74").lerp(new THREE.Color("#8a6e50"), h.tone)} roughness={0.95} />
          </mesh>
          {h.lit > 0.45 && (
            <mesh position={[0, h.h * 0.55, h.d / 2 + 0.02]}>
              <planeGeometry args={[0.6, 0.8]} />
              <meshBasicMaterial color={new THREE.Color("#ffb860").multiplyScalar(0.5 + lit * (1.2 + 0.25 * Math.sin(t * 2 + i)))} toneMapped={false} />
            </mesh>
          )}
          {h.lit > 0.8 && (
            <mesh position={[h.w / 2 + 0.02, h.h * 0.5, 0]} rotation={[0, Math.PI / 2, 0]}>
              <planeGeometry args={[0.5, 0.7]} />
              <meshBasicMaterial color={new THREE.Color("#ffc070").multiplyScalar(0.4 + lit * 1.3)} toneMapped={false} />
            </mesh>
          )}
        </group>
      ))}
      {/* city minaret + two mosque domes */}
      <group position={[-34, 0, -70]}>
        <mesh position={[0, 14, 0]} castShadow>
          <cylinderGeometry args={[1.2, 1.7, 28, 16]} />
          <meshStandardMaterial color="#c8aa80" />
        </mesh>
        <mesh position={[0, 26, 0]}>
          <cylinderGeometry args={[2.1, 2.1, 0.6, 16]} />
          <meshStandardMaterial color="#a8916c" />
        </mesh>
        <mesh position={[0, 29.5, 0]}>
          <coneGeometry args={[1.4, 4, 16]} />
          <meshStandardMaterial color="#2a6a8a" />
        </mesh>
        <pointLight position={[0, 26.6, 0]} color="#ffb060" intensity={6 * lit} distance={30} />
      </group>
      <Dome3D at={[-24, 0, -78]} r={5} />
      <Dome3D at={[44, 0, -95]} r={4} tiles={false} />
      {/* mountains (Hindu Kush) with snow caps */}
      {Array.from({ length: 14 }, (_, i) => {
        const a = -Math.PI * 0.95 + (i / 13) * Math.PI * 0.9;
        const r = 330 + hash2(i, 31) * 60;
        const h = 70 + hash2(i, 32) * 80;
        return (
          <group key={i} position={[Math.cos(a) * r, 0, Math.sin(a) * r]}>
            <mesh position={[0, h / 2, 0]}>
              <coneGeometry args={[h * 1.2, h, 6]} />
              <meshStandardMaterial color={new THREE.Color("#2a3150").lerp(new THREE.Color("#8a6a7a"), dawn)} roughness={1} fog={false} />
            </mesh>
            <mesh position={[0, h * 0.86, 0]}>
              <coneGeometry args={[h * 1.2 * 0.28, h * 0.28, 6]} />
              <meshStandardMaterial color={new THREE.Color("#c8d4f0").lerp(new THREE.Color("#ffd8c0"), dawn)} roughness={1} fog={false} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

// ------------------------------------------------------------------ the roof
/** Stair hut: a little room with an arched door that glows when `door` (0..1) light is on. */
const StairHut: React.FC<{ door: number }> = ({ door }) => (
  <group position={[STAIR_DOOR[0] + 1.3, 0, STAIR_DOOR[2]]}>
    <mesh position={[0, 1.6, 0]} castShadow receiveShadow>
      <boxGeometry args={[2.4, 3.2, 2.6]} />
      <meshStandardMaterial color={M.stone} roughness={0.8} />
    </mesh>
    <mesh position={[0, 3.3, 0]}>
      <boxGeometry args={[2.7, 0.2, 2.9]} />
      <meshStandardMaterial color={M.stoneDark} />
    </mesh>
    <group position={[-1.21, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
      <ArchGlow w={1.1} h0={1.7} h1={2.4} color="#ff9a40" level={door} />
    </group>
    {door > 0.05 && <pointLight position={[-1.8, 1.4, 0]} color="#ffa050" intensity={6 * door} distance={8} decay={1.6} />}
  </group>
);

/**
 * The palace roof terrace. `door` lights the stair door, `swing` shakes the lantern, `dawn` 0..1 warms the city.
 * `steps` (0..1 pulses) are footstep thumps: the lantern jumps and the cloth lifts a little.
 */
export const PalaceRoof: React.FC<{ t: number; door?: number; swing?: number; dawn?: number }> = ({ t, door = 0, swing = 1, dawn = 0 }) => {
  const tiles = useMemo(() => tileTex("#c8b28c", "#b49c76", "#7a6448", [10, 11]), []);
  const { x0, x1, z0, z1 } = ROOF;
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(x0 + x1) / 2, 0, (z0 + z1) / 2]} receiveShadow>
        <planeGeometry args={[x1 - x0, z1 - z0]} />
        <meshStandardMaterial map={tiles} roughness={0.85} />
      </mesh>
      {/* the palace body under the roof edge (seen when the camera dives past it) */}
      <mesh position={[(x0 + x1) / 2, CITY_Y / 2 - 0.05, (z0 + z1) / 2]} receiveShadow>
        <boxGeometry args={[x1 - x0 + 0.6, -CITY_Y - 0.1, z1 - z0 + 0.6]} />
        <meshStandardMaterial color="#b89e78" roughness={0.9} />
      </mesh>
      {[...Array(5)].map((_, i) => (
        <mesh key={i} position={[x0 + 2 + i * 4, -6, z1 + 0.32]}>
          <planeGeometry args={[1.0, 1.8]} />
          <meshBasicMaterial color={new THREE.Color("#ffb050").multiplyScalar(i % 2 ? 0.9 : 1.6)} toneMapped={false} />
        </mesh>
      ))}
      <Parapet a={[x0, z1]} b={[x1, z1]} />
      <Parapet a={[x0, z0]} b={[x1, z0]} />
      <Parapet a={[x0, z0]} b={[x0, z1]} />
      <Parapet a={[x1, z0]} b={[x1, z1]} />
      <Dome3D at={DOME_AT} r={3.2} />
      <Chhatri at={[x0 + 1.6, 0, z0 + 1.6]} />
      <Chhatri at={[x1 - 1.6, 0, z0 + 1.6]} />
      <Chhatri at={[x0 + 1.6, 0, z1 - 1.6]} s={0.85} />
      <StairHut door={door} />
      <Lantern3D at={LANTERN_AT} t={t} swing={swing} light={3.5} />
      <Lantern3D at={[x1 - 2.2, 0, -6]} t={t + 1.3} swing={0.6} light={2.2} />
      <Awning at={[-6.5, 0, -1.2]} rot={0.5} color="#8a1e2a" t={t} />
      <Awning at={[2.6, 0, -15.2]} rot={0} color="#1f5a62" t={t + 0.7} />
      {[
        [-8.8, 0, 3.8],
        [-8.8, 0, -6],
        [8.8, 0, -3],
        [4.6, 0, 4.8],
        [-2, 0, -14.8],
      ].map((p, i) => (
        <Cypress key={i} at={p as V3} t={t} h={1.9 + (i % 3) * 0.35} />
      ))}
      {/* a low carpet and cushions under the red awning: the king's evening seat */}
      <mesh rotation={[-Math.PI / 2, 0, 0.5]} position={[-6.2, 0.02, -0.4]} receiveShadow>
        <planeGeometry args={[2.6, 1.8]} />
        <meshStandardMaterial color="#7a1a24" roughness={1} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[-7 + i * 0.6, 0.18, -0.9 + i * 0.3]} castShadow>
          <boxGeometry args={[0.55, 0.32, 0.4]} />
          <meshStandardMaterial color={["#c9962e", "#1f5a62", "#8a1e2a"][i]} roughness={0.7} />
        </mesh>
      ))}
      <BalkhCity dawn={dawn} t={t} />
      {/* a tall palace minaret just off the roof */}
      <group position={[-14, CITY_Y, -20]}>
        <mesh position={[0, 15, 0]} castShadow>
          <cylinderGeometry args={[1.0, 1.5, 34, 16]} />
          <meshStandardMaterial color="#d2b88e" roughness={0.8} />
        </mesh>
        <mesh position={[0, 30, 0]}>
          <cylinderGeometry args={[1.8, 1.8, 0.5, 16]} />
          <meshStandardMaterial color={M.stoneDark} />
        </mesh>
        <mesh position={[0, 33.6, 0]}>
          <coneGeometry args={[1.2, 4.2, 16]} />
          <meshStandardMaterial color="#2a6a8a" />
        </mesh>
      </group>
    </>
  );
};

// ------------------------------------------------------------------ the bedchamber
const Drape: React.FC<{ at: V3; rot: number; t: number; tex: THREE.Texture; open?: number }> = ({ at, rot, t, tex, open = 0 }) => (
  <group position={at} rotation={[0, rot, 0]}>
    {Array.from({ length: 5 }, (_, i) => (
      <mesh key={i} position={[(i - 2) * 0.32 * (1 - open * 0.6), 1.95, Math.sin(t * 1.4 + i) * 0.05]} rotation={[0, Math.sin(t * 1.1 + i * 0.9) * 0.18, Math.sin(t * 0.9 + i) * 0.02]}>
        <planeGeometry args={[0.36, 3.6]} />
        <meshStandardMaterial map={tex} side={THREE.DoubleSide} transparent opacity={0.88} roughness={0.5} />
      </mesh>
    ))}
  </group>
);

/** Oil-lamp stand with a flickering flame. */
export const LampStand: React.FC<{ at: V3; t: number; i?: number; level?: number }> = ({ at, t, i = 0, level = 1 }) => {
  const fl = (1 + 0.14 * Math.sin(t * 15 + i * 3) + 0.08 * Math.sin(t * 6.1 + i)) * level;
  return (
    <group position={at}>
      <mesh position={[0, 0.7, 0]} castShadow>
        <cylinderGeometry args={[0.04, 0.12, 1.4, 10]} />
        <meshStandardMaterial color={M.gold} metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[0, 1.44, 0]}>
        <cylinderGeometry args={[0.22, 0.08, 0.1, 14]} />
        <meshStandardMaterial color={M.gold} metalness={0.8} roughness={0.3} />
      </mesh>
      {level > 0.02 && (
        <>
          <mesh position={[0, 1.6 + 0.02 * Math.sin(t * 11 + i), 0]} scale={[1, fl, 1]}>
            <coneGeometry args={[0.05, 0.2, 8]} />
            <meshBasicMaterial color={new THREE.Color("#ffc060").multiplyScalar(2.2)} toneMapped={false} />
          </mesh>
          <pointLight position={[0, 1.8, 0]} color="#ffa850" intensity={3.2 * fl} distance={8} decay={1.7} castShadow={i === 0} />
        </>
      )}
    </group>
  );
};

/**
 * The king's bedchamber. `lamps` 0..1 (the oil burns down at night), `shake` 0..1 trembles the hanging lamp and
 * drops dust from the beams (footsteps above), `dawn` 0..1 turns the window light warm.
 */
export const Khwabgah: React.FC<{ t: number; lamps?: number; shake?: number; dawn?: number }> = ({ t, lamps = 1, shake = 0, dawn = 0 }) => {
  const wall = useMemo(() => plasterTex("#d8c4a0", "#a88a5e"), []);
  const floor = useMemo(() => tileTex("#e6d8bc", "#c2ac86", "#8a6e4a", [6, 7]), []);
  const silk = useMemo(() => silkTex("#8a1a2a", "#e8c060"), []);
  const silk2 = useMemo(() => silkTex("#e8dcc0", "#c9962e"), []);
  const rug = useMemo(() => rugTex(), []);
  const wood = useMemo(() => woodTex(), []);
  const [bx, , bz] = BED_AT;
  const quiver = shake * (Math.sin(t * 40) * 0.6 + Math.sin(t * 27) * 0.4);
  return (
    <>
      {/* floor, rug, walls, ceiling beams */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -2.5]} receiveShadow>
        <planeGeometry args={[12, 13]} />
        <meshStandardMaterial map={floor} roughness={0.4} metalness={0.05} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, -1.6]} receiveShadow>
        <planeGeometry args={[4.4, 6.2]} />
        <meshStandardMaterial map={rug} roughness={1} />
      </mesh>
      <mesh position={[0, KH_CEIL / 2, -9]} receiveShadow>
        <planeGeometry args={[12, KH_CEIL]} />
        <meshStandardMaterial map={wall} roughness={0.8} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 6, KH_CEIL / 2, -2.5]} rotation={[0, -s * (Math.PI / 2), 0]} receiveShadow>
          <planeGeometry args={[13, KH_CEIL]} />
          <meshStandardMaterial map={wall} roughness={0.8} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <mesh position={[0, KH_CEIL, -2.5]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[12, 13]} />
        <meshStandardMaterial color="#3a2414" roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={i} position={[0, KH_CEIL - 0.18 + (i === 3 ? quiver * 0.01 : 0), -8.4 + i * 1.9]} castShadow>
          <boxGeometry args={[12, 0.32, 0.36]} />
          <meshStandardMaterial map={wood} roughness={0.85} />
        </mesh>
      ))}
      {/* skirting band of glazed tiles */}
      {[
        [0, -8.98, 0],
        [-5.98, -2.5, Math.PI / 2],
        [5.98, -2.5, -Math.PI / 2],
      ].map(([x, z, r], i) => (
        <mesh key={i} position={[x, 0.45, z]} rotation={[0, r, 0]}>
          <planeGeometry args={[i ? 13 : 12, 0.9]} />
          <meshStandardMaterial color="#1f5a7a" roughness={0.3} />
        </mesh>
      ))}
      {/* arched window to the night (moon outside) */}
      <group position={KH_WINDOW}>
        <ArchGlow w={1.8} h0={1.6} h1={2.7} color={dawn > 0.5 ? "#ffb878" : "#4a62b8"} level={0.35 + dawn * 0.4} />
        <mesh position={[0, 1.2, 0.02]}>
          <planeGeometry args={[0.06, 2.6]} />
          <meshStandardMaterial color="#2a1a10" />
        </mesh>
        <mesh position={[0, 1.2, 0.02]} rotation={[0, 0, Math.PI / 2]}>
          <planeGeometry args={[0.06, 1.8]} />
          <meshStandardMaterial color="#2a1a10" />
        </mesh>
        <mesh position={[0.5, 2.1, 0.01]}>
          <circleGeometry args={[0.18, 24]} />
          <meshBasicMaterial color={new THREE.Color("#fff4d6").multiplyScalar(dawn > 0.5 ? 0.6 : 2)} toneMapped={false} />
        </mesh>
      </group>
      <spotLight position={[KH_WINDOW[0], KH_WINDOW[1] + 1.6, KH_WINDOW[2] + 0.3]} target-position={[bx + 0.6, 0.6, bz + 1.2]} color={dawn > 0.5 ? "#ffc890" : "#8aa0ff"} intensity={14 + dawn * 10} angle={0.5} penumbra={0.7} distance={16} castShadow />
      {/* canopy bed */}
      <group position={BED_AT}>
        <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.8, 0.7, 3.4]} />
          <meshStandardMaterial color="#5a3418" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.82, 0.05]} castShadow receiveShadow>
          <boxGeometry args={[2.6, 0.28, 3.2]} />
          <meshStandardMaterial map={silk2} roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.98, 0.6]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[2.62, 2.2]} />
          <meshStandardMaterial map={silk} roughness={0.45} side={THREE.DoubleSide} />
        </mesh>
        {[-0.65, 0.65].map((x) => (
          <mesh key={x} position={[x, 1.08, -1.25]} castShadow>
            <capsuleGeometry args={[0.18, 0.7, 6, 12]} />
            <meshStandardMaterial color="#e8c060" roughness={0.5} />
          </mesh>
        ))}
        <mesh position={[0, 1.6, -1.65]} castShadow>
          <boxGeometry args={[2.8, 1.6, 0.14]} />
          <meshStandardMaterial color="#5a3418" roughness={0.6} />
        </mesh>
        <mesh position={[0, 2.5, -1.62]}>
          <torusGeometry args={[0.7, 0.07, 8, 20, Math.PI]} />
          <meshStandardMaterial color={M.gold} metalness={0.8} />
        </mesh>
        {[-1.35, 1.35].map((x) =>
          [-1.6, 1.6].map((z) => (
            <mesh key={`${x}${z}`} position={[x, 1.85, z]} castShadow>
              <cylinderGeometry args={[0.06, 0.07, 3.7, 10]} />
              <meshStandardMaterial color={M.gold} metalness={0.7} roughness={0.35} />
            </mesh>
          )),
        )}
        <mesh position={[0, 3.72, 0]}>
          <boxGeometry args={[2.9, 0.12, 3.4]} />
          <meshStandardMaterial map={silk} roughness={0.6} />
        </mesh>
        <Drape at={[-1.42, 0, 1.6]} rot={0} t={t} tex={silk2} open={0.8} />
        <Drape at={[1.42, 0, 1.6]} rot={0} t={t + 0.6} tex={silk2} open={0.8} />
        <Drape at={[-1.42, 0, 0]} rot={Math.PI / 2} t={t + 1.2} tex={silk2} />
        <Drape at={[1.42, 0, 0]} rot={Math.PI / 2} t={t + 1.8} tex={silk2} />
      </group>
      {/* lamp stands, a gold chest, a low table with a jug, cushions */}
      <LampStand at={[bx - 2.2, 0, bz + 1.6]} t={t} i={0} level={lamps} />
      <LampStand at={[bx + 2.2, 0, bz + 1.6]} t={t} i={1} level={lamps} />
      <LampStand at={[-4.8, 0, 1.8]} t={t} i={2} level={lamps * 0.9} />
      <group position={[-4.2, 0, -7.6]}>
        <mesh position={[0, 0.45, 0]} castShadow>
          <boxGeometry args={[1.4, 0.9, 0.8]} />
          <meshStandardMaterial color="#6a3a1a" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.92, 0]}>
          <boxGeometry args={[1.45, 0.08, 0.85]} />
          <meshStandardMaterial color={M.gold} metalness={0.8} roughness={0.3} />
        </mesh>
      </group>
      <group position={[2.8, 0, -1.4]}>
        <mesh position={[0, 0.32, 0]} castShadow>
          <cylinderGeometry args={[0.55, 0.5, 0.08, 20]} />
          <meshStandardMaterial color={M.gold} metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.16, 0]}>
          <cylinderGeometry args={[0.06, 0.12, 0.3, 8]} />
          <meshStandardMaterial color="#5a3418" />
        </mesh>
        <mesh position={[0.15, 0.52, 0]} castShadow>
          <sphereGeometry args={[0.16, 14, 10]} />
          <meshStandardMaterial color="#c9962e" metalness={0.8} roughness={0.25} />
        </mesh>
        <mesh position={[-0.2, 0.42, 0.1]}>
          <cylinderGeometry args={[0.06, 0.05, 0.14, 10]} />
          <meshStandardMaterial color="#d8e0f0" metalness={0.5} roughness={0.2} />
        </mesh>
      </group>
      {[-3.6, -2.9].map((x, i) => (
        <mesh key={x} position={[x, 0.2, 2.6 - i * 0.3]} castShadow>
          <boxGeometry args={[0.7, 0.36, 0.5]} />
          <meshStandardMaterial color={i ? "#1f5a62" : "#8a1e2a"} roughness={0.7} />
        </mesh>
      ))}
      {/* hanging brass lamp in the middle (trembles with the footsteps) */}
      <group position={[0.8, KH_CEIL, -1.6]} rotation={[quiver * 0.05, 0, Math.sin(t * 1.3) * 0.03 + quiver * 0.07]}>
        <mesh position={[0, -0.6, 0]}>
          <cylinderGeometry args={[0.01, 0.01, 1.2, 4]} />
          <meshStandardMaterial color="#1a1a1a" />
        </mesh>
        <mesh position={[0, -1.3, 0]}>
          <sphereGeometry args={[0.26, 12, 10]} />
          <meshStandardMaterial color={M.gold} emissive="#ff9a40" emissiveIntensity={0.9 * lamps} metalness={0.6} roughness={0.3} />
        </mesh>
        {lamps > 0.02 && <pointLight position={[0, -1.4, 0]} color="#ffaa55" intensity={3 * lamps} distance={9} decay={1.7} />}
      </group>
    </>
  );
};

// ------------------------------------------------------------------ crown
/** A gold crown: band, five points with pearls, red and teal stones. `glow` adds a soft shine (dawn light on it). */
export const Crown3D: React.FC<{ at: V3; t: number; s?: number; glow?: number; rot?: number }> = ({ at, t, s = 0.22, glow = 0, rot = 0 }) => (
  <group position={at} scale={s} rotation={[0, rot + t * 0.05, 0]}>
    <mesh position={[0, 0.35, 0]} castShadow>
      <cylinderGeometry args={[1, 0.95, 0.7, 32, 1, true]} />
      <meshStandardMaterial color="#e8b830" metalness={0.9} roughness={0.22} emissive="#ffb030" emissiveIntensity={glow * 0.5} side={THREE.DoubleSide} />
    </mesh>
    <mesh position={[0, 0.0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[0.95, 32]} />
      <meshStandardMaterial color="#7a1a2a" roughness={0.8} />
    </mesh>
    {Array.from({ length: 5 }, (_, i) => {
      const a = (i / 5) * Math.PI * 2;
      return (
        <group key={i} position={[Math.cos(a), 0.7, Math.sin(a)]} rotation={[0, -a, 0]}>
          <mesh position={[0, 0.4, 0]} castShadow>
            <coneGeometry args={[0.28, 0.8, 4]} />
            <meshStandardMaterial color="#e8b830" metalness={0.9} roughness={0.22} emissive="#ffb030" emissiveIntensity={glow * 0.5} />
          </mesh>
          <mesh position={[0, 0.88, 0]}>
            <sphereGeometry args={[0.11, 12, 8]} />
            <meshStandardMaterial color="#fff6e8" roughness={0.2} />
          </mesh>
          <mesh position={[0, -0.35, 0.02]}>
            <sphereGeometry args={[0.13, 12, 8]} />
            <meshStandardMaterial color={i % 2 ? "#c81e3a" : "#1fa0a0"} roughness={0.1} metalness={0.3} emissive={i % 2 ? "#c81e3a" : "#1fa0a0"} emissiveIntensity={0.25 + glow * 0.6} />
          </mesh>
        </group>
      );
    })}
  </group>
);
