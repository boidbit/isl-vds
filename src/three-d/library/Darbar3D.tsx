// Hybrid 3D set: a royal hall (darbar) at night, Abbasid style (built for nastik-jo-khud-haar-gaya, reusable for any
// court / palace story). Long hall along z: big wooden doors at the front (z = DOOR_Z, they open with `door`), a red
// runner carpet to the raised throne dais at the back (z = DAIS_Z), two rows of columns with pointed arches, side
// carpets with cushions, tall lattice windows with the night sky, swaying chandeliers, incense burners, curtains,
// banners, and a fountain in the middle (FOUNTAIN) under an open skylight (the camera can crane out to the stars).
// All motion comes from `t` (seconds). Coordinates in meters.

import React, { useMemo } from "react";
import * as THREE from "three";
import { canvasTex, hash2, type V3 } from "./World3D";

export const HALL_W = 11; // side walls at x = ±HALL_W
export const COL_X = 6.2; // column rows at x = ±COL_X
export const DOOR_Z = 7;
export const DAIS_Z = -27;
export const FOUNTAIN: V3 = [0, 0, -9];
export const CEIL = 10.5;
export const SKY_HOLE: [number, number, number, number] = [-3.6, 3.6, -13.4, -4.6]; // x0 x1 z0 z1 of the skylight
export const COL_ZS = [3, -2, -7, -12, -17, -22];

// ------------------------------------------------------------------ textures
const marbleTex = () =>
  canvasTex(
    512,
    512,
    (c) => {
      for (let r = 0; r < 8; r++)
        for (let q = 0; q < 8; q++) {
          c.fillStyle = (r + q) % 2 ? "#e8dcc4" : "#b8a488";
          c.fillRect(q * 64, r * 64, 64, 64);
        }
      c.strokeStyle = "rgba(90,70,50,0.35)";
      c.lineWidth = 2;
      for (let i = 0; i < 40; i++) {
        c.beginPath();
        c.moveTo(hash2(i, 1) * 512, hash2(i, 2) * 512);
        c.bezierCurveTo(hash2(i, 3) * 512, hash2(i, 4) * 512, hash2(i, 5) * 512, hash2(i, 6) * 512, hash2(i, 7) * 512, hash2(i, 8) * 512);
        c.stroke();
      }
      c.fillStyle = "#7a3a2a";
      for (let r = 0; r < 8; r++) for (let q = 0; q < 8; q++) c.fillRect(q * 64 + 28, r * 64 + 28, 8, 8);
    },
    [6, 10],
  );

const rugTex = (base: string, edge: string, motif: string) =>
  canvasTex(256, 512, (c) => {
    c.fillStyle = base;
    c.fillRect(0, 0, 256, 512);
    c.strokeStyle = edge;
    c.lineWidth = 14;
    c.strokeRect(10, 10, 236, 492);
    c.lineWidth = 4;
    c.strokeRect(30, 30, 196, 452);
    c.fillStyle = motif;
    for (let y = 70; y < 470; y += 64) {
      c.beginPath();
      c.moveTo(128, y - 26);
      c.lineTo(160, y);
      c.lineTo(128, y + 26);
      c.lineTo(96, y);
      c.closePath();
      c.fill();
      c.beginPath();
      c.arc(60, y + 32, 7, 0, Math.PI * 2);
      c.arc(196, y + 32, 7, 0, Math.PI * 2);
      c.fill();
    }
  });

const wallTex = () =>
  canvasTex(
    256,
    256,
    (c) => {
      c.fillStyle = "#d8c8a8";
      c.fillRect(0, 0, 256, 256);
      c.strokeStyle = "#b09a74";
      c.lineWidth = 3;
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          c.beginPath();
          const x = i * 64 + 32;
          const y = j * 64 + 32;
          for (let k = 0; k < 8; k++) {
            const a = (k / 8) * Math.PI * 2;
            const r = k % 2 ? 14 : 28;
            c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
          }
          c.closePath();
          c.stroke();
        }
    },
    [10, 3],
  );

const latticeTex = () =>
  canvasTex(128, 256, (c) => {
    c.fillStyle = "#1a2a5a";
    c.fillRect(0, 0, 128, 256);
    c.strokeStyle = "#3a2414";
    c.lineWidth = 6;
    for (let y = -128; y < 256; y += 24) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(128, y + 128);
      c.moveTo(128, y);
      c.lineTo(0, y + 128);
      c.stroke();
    }
    c.fillStyle = "#fff4c0";
    for (let i = 0; i < 14; i++) c.fillRect(hash2(i, 9) * 128, hash2(i, 10) * 200, 2, 2);
  });

// ------------------------------------------------------------------ parts
/** A pointed (Islamic) arch outline in the x/y plane, width w, spring height h0, peak height h1. */
const archShape = (w: number, h0: number, h1: number, thick = 0.5) => {
  const s = new THREE.Shape();
  s.moveTo(-w / 2 - thick, 0);
  s.lineTo(-w / 2 - thick, h1 + thick);
  s.lineTo(w / 2 + thick, h1 + thick);
  s.lineTo(w / 2 + thick, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, h0);
  s.quadraticCurveTo(w / 2, h0 + (h1 - h0) * 0.7, 0, h1);
  s.quadraticCurveTo(-w / 2, h0 + (h1 - h0) * 0.7, -w / 2, h0);
  s.lineTo(-w / 2, 0);
  s.closePath();
  return s;
};

const Column: React.FC<{ x: number; z: number; h: number }> = ({ x, z, h }) => (
  <group position={[x, 0, z]}>
    <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
      <boxGeometry args={[1.0, 0.5, 1.0]} />
      <meshStandardMaterial color="#d8c4a0" roughness={0.6} />
    </mesh>
    <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.34, 0.4, h, 16]} />
      <meshStandardMaterial color="#efe2c6" roughness={0.45} />
    </mesh>
    {[0.9, h - 0.6].map((y, i) => (
      <mesh key={i} position={[0, y, 0]}>
        <torusGeometry args={[0.4, 0.06, 8, 20]} />
        <meshStandardMaterial color="#c9962e" metalness={0.7} roughness={0.35} />
      </mesh>
    ))}
    <mesh position={[0, h, 0]} castShadow>
      <boxGeometry args={[1.1, 0.5, 1.1]} />
      <meshStandardMaterial color="#c9a46a" roughness={0.5} />
    </mesh>
  </group>
);

/** Arcade between two columns of one row (x fixed), spanning z0..z1. */
const Arch: React.FC<{ x: number; z0: number; z1: number; h: number }> = ({ x, z0, z1, h }) => {
  const geo = useMemo(() => new THREE.ExtrudeGeometry(archShape(Math.abs(z1 - z0) - 1.0, h - 1.6, h + 0.6, 0.35), { depth: 0.7, bevelEnabled: false }), [z0, z1, h]);
  return (
    <mesh geometry={geo} position={[x - 0.35, 0, (z0 + z1) / 2]} rotation={[0, Math.PI / 2, 0]} castShadow receiveShadow>
      <meshStandardMaterial color="#e8dcc4" roughness={0.6} />
    </mesh>
  );
};

/** Chandelier: brass rings on a chain with small flames, sways. */
export const Chandelier: React.FC<{ pos: V3; t: number; seed?: number; light?: number; r?: number }> = ({ pos, t, seed = 0, light = 5, r = 0.9 }) => {
  const sw = Math.sin(t * 0.9 + seed) * 0.05;
  const fl = 1 + Math.sin(t * 11 + seed) * 0.06 + Math.sin(t * 17 + seed * 2) * 0.04;
  const chain = CEIL - pos[1];
  return (
    <group position={[pos[0], CEIL, pos[2]]} rotation={[sw, 0, sw * 0.7]}>
      <mesh position={[0, -chain / 2, 0]}>
        <cylinderGeometry args={[0.015, 0.015, chain, 4]} />
        <meshStandardMaterial color="#5a4220" metalness={0.6} />
      </mesh>
      <group position={[0, -chain, 0]}>
        {[r, r * 0.6].map((rr, i) => (
          <mesh key={i} position={[0, i * 0.35, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[rr, 0.04, 8, 28]} />
            <meshStandardMaterial color="#c9962e" metalness={0.8} roughness={0.3} />
          </mesh>
        ))}
        <mesh position={[0, -0.25, 0]}>
          <sphereGeometry args={[0.18, 12, 8]} />
          <meshStandardMaterial color="#b8862a" metalness={0.8} roughness={0.3} />
        </mesh>
        {Array.from({ length: 10 }, (_, i) => {
          const a = (i / 10) * Math.PI * 2;
          const rr = i % 2 ? r : r * 0.6;
          const y = i % 2 ? 0.1 : 0.45;
          return (
            <group key={i} position={[Math.cos(a) * rr, y, Math.sin(a) * rr]}>
              <mesh>
                <cylinderGeometry args={[0.05, 0.035, 0.1, 8]} />
                <meshStandardMaterial color="#e8d8b0" />
              </mesh>
              <mesh position={[0, 0.1, 0]} scale={[1, fl * (1 + 0.15 * Math.sin(t * 9 + i)), 1]}>
                <coneGeometry args={[0.035, 0.12, 8]} />
                <meshBasicMaterial color={new THREE.Color("#ffd27a").multiplyScalar(3)} toneMapped={false} />
              </mesh>
            </group>
          );
        })}
        <pointLight position={[0, 0.2, 0]} color="#ffb060" intensity={light * fl} distance={16} decay={1.5} />
      </group>
    </group>
  );
};

/** Brass incense burner on legs with a wisp of smoke. */
export const Incense: React.FC<{ at: V3; t: number; seed?: number }> = ({ at, t, seed = 0 }) => (
  <group position={at}>
    {[0, 1, 2].map((i) => (
      <mesh key={i} position={[Math.cos((i * Math.PI * 2) / 3) * 0.2, 0.3, Math.sin((i * Math.PI * 2) / 3) * 0.2]} rotation={[0, 0, Math.cos((i * Math.PI * 2) / 3) * 0.2]}>
        <cylinderGeometry args={[0.025, 0.025, 0.6, 5]} />
        <meshStandardMaterial color="#8a6420" metalness={0.7} />
      </mesh>
    ))}
    <mesh position={[0, 0.66, 0]}>
      <sphereGeometry args={[0.28, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshStandardMaterial color="#c9962e" metalness={0.8} roughness={0.3} side={THREE.DoubleSide} />
    </mesh>
    <mesh position={[0, 0.7, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[0.24, 16]} />
      <meshBasicMaterial color={new THREE.Color("#ff7a2a").multiplyScalar(1.6)} toneMapped={false} />
    </mesh>
    {Array.from({ length: 7 }, (_, i) => {
      const life = (t * 0.22 + i / 7 + seed) % 1;
      return (
        <mesh key={i} position={[Math.sin(life * 7 + i + seed) * 0.25 * life, 0.8 + life * 3.2, Math.cos(life * 5 + i) * 0.15 * life]} scale={0.15 + life * 0.55}>
          <sphereGeometry args={[1, 10, 8]} />
          <meshBasicMaterial color="#d8d0e0" transparent opacity={0.16 * (1 - life)} depthWrite={false} />
        </mesh>
      );
    })}
    <pointLight position={[0, 0.9, 0]} color="#ff8a3a" intensity={1.2} distance={3} decay={2} />
  </group>
);

/** A curtain that ripples (vertex wave), hanging from y = top. */
const Curtain: React.FC<{ at: V3; w: number; h: number; rot?: number; color: string; t: number; seed?: number }> = ({ at, w, h, rot = 0, color, t, seed = 0 }) => {
  const geo = useMemo(() => new THREE.PlaneGeometry(w, h, 24, 6), [w, h]);
  const base = useMemo(() => Float32Array.from((geo.attributes.position as THREE.BufferAttribute).array), [geo]);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = base[i * 3];
    const y = base[i * 3 + 1];
    const hang = (h / 2 - y) / h; // 0 at top, 1 at bottom
    p.setZ(i, Math.sin(x * 5 + seed) * 0.12 + Math.sin(t * 1.4 + x * 1.7 + seed) * 0.1 * hang);
  }
  p.needsUpdate = true;
  geo.computeVertexNormals();
  return (
    <mesh geometry={geo} position={[at[0], at[1] - h / 2, at[2]]} rotation={[0, rot, 0]} castShadow>
      <meshStandardMaterial color={color} side={THREE.DoubleSide} roughness={0.8} />
    </mesh>
  );
};

/** Cushion row on a side carpet. */
const Cushions: React.FC<{ x: number; z0: number; z1: number; side: 1 | -1 }> = ({ x, z0, z1, side }) => {
  const n = Math.floor(Math.abs(z1 - z0) / 1.3);
  const cols = ["#7a1e2a", "#1f5a62", "#c9962e", "#3a2a6a"];
  return (
    <>
      {Array.from({ length: n }, (_, i) => (
        <mesh key={i} position={[x + side * 0.9, 0.35, z0 - i * 1.3 - 0.6]} rotation={[0, 0, side * 0.25]} castShadow>
          <boxGeometry args={[0.3, 0.6, 1.0]} />
          <meshStandardMaterial color={cols[i % cols.length]} roughness={0.9} />
        </mesh>
      ))}
    </>
  );
};

/** The fountain: octagonal basin, ripples, a jet and falling drops. */
export const Fountain: React.FC<{ at: V3; t: number }> = ({ at, t }) => {
  const water = useMemo(() => new THREE.CircleGeometry(1.9, 48), []);
  return (
    <group position={at}>
      <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[2.3, 2.45, 0.7, 8, 1, true]} />
        <meshStandardMaterial color="#e8dcc4" roughness={0.4} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.72, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 8]}>
        <ringGeometry args={[1.95, 2.45, 8]} />
        <meshStandardMaterial color="#d8c4a0" roughness={0.4} />
      </mesh>
      <mesh geometry={water} position={[0, 0.6, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <meshStandardMaterial color="#2a6a8a" roughness={0.08} metalness={0.3} emissive="#0a2a3a" />
      </mesh>
      {[0, 1, 2].map((i) => {
        const k = (t * 0.5 + i / 3) % 1;
        return (
          <mesh key={i} position={[0, 0.61, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.3 + k * 1.5, 0.34 + k * 1.5, 40]} />
            <meshBasicMaterial color="#cfeaff" transparent opacity={0.35 * (1 - k)} depthWrite={false} />
          </mesh>
        );
      })}
      <mesh position={[0, 1.0, 0]}>
        <cylinderGeometry args={[0.18, 0.3, 0.8, 8]} />
        <meshStandardMaterial color="#d8c4a0" />
      </mesh>
      <mesh position={[0, 1.45, 0]}>
        <sphereGeometry args={[0.45, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
        <meshStandardMaterial color="#e8dcc4" side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 1.9, 0]}>
        <cylinderGeometry args={[0.02, 0.05, 0.9, 6]} />
        <meshBasicMaterial color="#dff4ff" transparent opacity={0.6} />
      </mesh>
      {Array.from({ length: 16 }, (_, i) => {
        const k = (t * 0.9 + i / 16) % 1;
        const a = (i / 16) * Math.PI * 2;
        const r = 0.2 + k * 0.9;
        return (
          <mesh key={i} position={[Math.cos(a) * r, 2.35 + 1.4 * k - 3.2 * k * k, Math.sin(a) * r]}>
            <sphereGeometry args={[0.035, 6, 4]} />
            <meshBasicMaterial color="#e8f8ff" transparent opacity={0.8} />
          </mesh>
        );
      })}
      <pointLight position={[0, 1.2, 0]} color="#7ac8ff" intensity={1.5} distance={5} decay={2} />
    </group>
  );
};

/** Big double door at the hall front; `open` 0..1 swings the leaves in, `glow` = light pouring in from outside. */
const Doors: React.FC<{ open: number; glow: number }> = ({ open, glow }) => {
  const a = open * 1.3;
  return (
    <group position={[0, 0, DOOR_Z]}>
      <mesh position={[0, 3.6, 0.2]} receiveShadow>
        <boxGeometry args={[HALL_W * 2, 7.2 + 4, 0.4]} />
        <meshStandardMaterial color="#8a6e52" roughness={0.8} />
      </mesh>
      {/* the opening (bright outside) */}
      <mesh position={[0, 2.6, 0.45]}>
        <planeGeometry args={[3.2, 5.2]} />
        <meshBasicMaterial color={new THREE.Color("#ffe0a0").multiplyScalar(0.3 + 2.2 * glow)} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 1.6, 0, 0]} rotation={[0, s * a, 0]}>
          <mesh position={[-s * 0.8, 2.6, 0]} castShadow>
            <boxGeometry args={[1.6, 5.2, 0.16]} />
            <meshStandardMaterial color="#5a2e18" roughness={0.6} />
          </mesh>
          {[1.2, 2.6, 4.0].map((y) => (
            <mesh key={y} position={[-s * 0.8, y, -0.1]}>
              <boxGeometry args={[1.5, 0.08, 0.04]} />
              <meshStandardMaterial color="#c9962e" metalness={0.8} roughness={0.3} />
            </mesh>
          ))}
          <mesh position={[-s * 1.35, 2.6, -0.12]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.1, 0.025, 6, 16]} />
            <meshStandardMaterial color="#c9962e" metalness={0.8} />
          </mesh>
        </group>
      ))}
      {/* the pointed arch over the doorway */}
      <mesh position={[0, 5.5, 0]}>
        <torusGeometry args={[1.7, 0.18, 8, 24, Math.PI]} />
        <meshStandardMaterial color="#c9962e" metalness={0.6} roughness={0.4} />
      </mesh>
      {/* light beam on the floor */}
      {glow > 0.01 && (
        <mesh position={[0, 0.03, -4.5]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[3.0 + open * 1.2, 9]} />
          <meshBasicMaterial color="#ffe6b0" transparent opacity={0.28 * glow} depthWrite={false} />
        </mesh>
      )}
      {glow > 0.01 && <pointLight position={[0, 3, -1.5]} color="#ffd8a0" intensity={6 * glow} distance={14} decay={1.4} />}
    </group>
  );
};

/** Throne dais with steps, a canopy and two fan banners. */
const Dais: React.FC<{ t: number }> = ({ t }) => (
  <group position={[0, 0, DAIS_Z]}>
    {[0, 1, 2].map((i) => (
      <mesh key={i} position={[0, 0.2 + i * 0.4, -i * 0.7]} receiveShadow castShadow>
        <boxGeometry args={[9 - i * 1.6, 0.4, 4 - i * 0.7]} />
        <meshStandardMaterial color={i === 2 ? "#7a1e2a" : "#d8c4a0"} roughness={0.6} />
      </mesh>
    ))}
    <group position={[0, 1.2, -1.8]}>
      <mesh position={[0, 0.5, 0]} castShadow>
        <boxGeometry args={[1.8, 1.0, 1.2]} />
        <meshStandardMaterial color="#c9962e" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position={[0, 1.6, -0.5]} castShadow>
        <boxGeometry args={[1.8, 2.0, 0.25]} />
        <meshStandardMaterial color="#7a1e2a" roughness={0.8} />
      </mesh>
      <mesh position={[0, 2.8, -0.5]}>
        <torusGeometry args={[0.9, 0.08, 8, 20, Math.PI]} />
        <meshStandardMaterial color="#c9962e" metalness={0.8} />
      </mesh>
    </group>
    {/* canopy */}
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * 2.6, 2.8, -1.6]}>
        <cylinderGeometry args={[0.08, 0.08, 4.4, 8]} />
        <meshStandardMaterial color="#c9962e" metalness={0.7} />
      </mesh>
    ))}
    <mesh position={[0, 5.05, -1.6]} rotation={[0, 0, 0]}>
      <boxGeometry args={[5.6, 0.12, 2.6]} />
      <meshStandardMaterial color="#1f5a62" />
    </mesh>
    {Array.from({ length: 14 }, (_, i) => (
      <mesh key={i} position={[-2.6 + i * 0.4, 4.85 + Math.sin(t * 2 + i) * 0.02, -0.3]}>
        <coneGeometry args={[0.1, 0.35, 4]} />
        <meshStandardMaterial color="#c9962e" metalness={0.6} />
      </mesh>
    ))}
  </group>
);

/** Whole hall. `door` 0..1 opens the front doors; `doorGlow` light outside; `lamps` 0..1 dims every light. */
export const DarbarHall: React.FC<{ t: number; door?: number; doorGlow?: number; lamps?: number }> = ({ t, door = 0, doorGlow = 0, lamps = 1 }) => {
  const marble = useMemo(() => marbleTex(), []);
  const runner = useMemo(() => rugTex("#8a1e2a", "#e0b050", "#e0b050"), []);
  const sideRugs = useMemo(() => [rugTex("#1f4a6a", "#d8b060", "#c84a3a"), rugTex("#5a2a5a", "#e0b050", "#3aa0a0")], []);
  const wall = useMemo(() => wallTex(), []);
  const lattice = useMemo(() => latticeTex(), []);
  const zs = COL_ZS;
  const len = DOOR_Z - (DAIS_Z - 6);
  const midZ = (DOOR_Z + DAIS_Z - 6) / 2;
  const [hx0, hx1, hz0, hz1] = SKY_HOLE;
  return (
    <>
      {/* floor */}
      <mesh position={[0, 0, midZ]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[HALL_W * 2, len]} />
        <meshStandardMaterial map={marble} roughness={0.35} metalness={0.05} />
      </mesh>
      {/* runner carpet door -> dais (stops around the fountain) */}
      <mesh position={[0, 0.015, (DOOR_Z + FOUNTAIN[2] + 2.6) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[2.4, DOOR_Z - FOUNTAIN[2] - 2.6]} />
        <meshStandardMaterial map={runner} roughness={1} />
      </mesh>
      <mesh position={[0, 0.015, (FOUNTAIN[2] - 2.6 + DAIS_Z + 2) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[2.4, FOUNTAIN[2] - 2.6 - DAIS_Z - 2]} />
        <meshStandardMaterial map={runner} roughness={1} />
      </mesh>
      {/* side carpets for the seated scholars */}
      {[-1, 1].map((s, i) => (
        <group key={s}>
          <mesh position={[s * 8.6, 0.016, -9]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[3.4, 26]} />
            <meshStandardMaterial map={sideRugs[i]} roughness={1} />
          </mesh>
          <Cushions x={s * 8.6} z0={4} z1={-22} side={s as 1 | -1} />
        </group>
      ))}
      {/* side walls with lattice windows */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * HALL_W, CEIL / 2, midZ]} rotation={[0, -s * (Math.PI / 2), 0]} receiveShadow>
            <planeGeometry args={[len, CEIL]} />
            <meshStandardMaterial map={wall} roughness={0.8} side={THREE.DoubleSide} />
          </mesh>
          {zs.map((z, i) => (
            <group key={i} position={[s * (HALL_W - 0.05), 4.6, z - 2.5]} rotation={[0, -s * (Math.PI / 2), 0]}>
              <mesh>
                <planeGeometry args={[1.6, 3.6]} />
                <meshBasicMaterial map={lattice} />
              </mesh>
              <mesh position={[0, 2.1, 0.02]}>
                <circleGeometry args={[0.8, 20, 0, Math.PI]} />
                <meshBasicMaterial map={lattice} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
      {/* back wall behind the dais */}
      <mesh position={[0, CEIL / 2, DAIS_Z - 6]} receiveShadow>
        <planeGeometry args={[HALL_W * 2, CEIL]} />
        <meshStandardMaterial map={wall} roughness={0.8} />
      </mesh>
      {/* ceiling with the skylight hole */}
      <group position={[0, CEIL, 0]}>
        {(
          [
            [-HALL_W, hx0],
            [hx1, HALL_W],
          ] as [number, number][]
        ).map(([x0, x1], i) => (
          <mesh key={i} position={[(x0 + x1) / 2, 0, (DOOR_Z + DAIS_Z - 6) / 2]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[x1 - x0, len]} />
            <meshStandardMaterial color="#5a3a24" side={THREE.DoubleSide} roughness={0.9} />
          </mesh>
        ))}
        {[
          [DOOR_Z, hz1],
          [hz0, DAIS_Z - 6],
        ].map(([z0, z1], i) => (
          <mesh key={`m${i}`} position={[0, 0, (z0 + z1) / 2]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[hx1 - hx0, Math.abs(z0 - z1)]} />
            <meshStandardMaterial color="#5a3a24" side={THREE.DoubleSide} roughness={0.9} />
          </mesh>
        ))}
        {/* carved beams */}
        {Array.from({ length: 9 }, (_, i) => (
          <mesh key={`b${i}`} position={[0, -0.15, DOOR_Z - 1 - i * 4]}>
            <boxGeometry args={[HALL_W * 2, 0.3, 0.3]} />
            <meshStandardMaterial color="#8a5a2a" roughness={0.7} />
          </mesh>
        ))}
      </group>
      {/* columns + arches */}
      {[-1, 1].map((s) => (
        <group key={s}>
          {zs.map((z) => (
            <Column key={z} x={s * COL_X} z={z} h={6.4} />
          ))}
          {zs.slice(0, -1).map((z, i) => (
            <Arch key={z} x={s * COL_X} z0={z} z1={zs[i + 1]} h={6.4} />
          ))}
        </group>
      ))}
      {/* curtains behind the columns, banners */}
      {[-1, 1].map((s) =>
        zs.slice(0, -1).map((z, i) => (
          <Curtain key={`${s}${z}`} at={[s * (COL_X + 0.6), 6.6, z - 2.5]} w={1.4} h={5.4} rot={Math.PI / 2} color={i % 2 ? "#7a1e2a" : "#1f5a62"} t={t} seed={i + s} />
        )),
      )}
      <Doors open={door} glow={doorGlow} />
      <Dais t={t} />
      <Fountain at={FOUNTAIN} t={t} />
      {/* chandeliers */}
      {(
        [
          [0, 6.6, 2],
          [-3.2, 7.2, -4],
          [3.2, 7.2, -4],
          [-3.2, 7.2, -17],
          [3.2, 7.2, -17],
          [0, 6.8, -22],
        ] as V3[]
      ).map((p, i) => (
        <Chandelier key={i} pos={p} t={t} seed={i * 1.3} light={4.5 * lamps} />
      ))}
      {/* incense on both sides of the runner and by the dais */}
      {(
        [
          [-2.2, 0, 0],
          [2.2, 0, 0],
          [-3.4, 0, DAIS_Z + 3],
          [3.4, 0, DAIS_Z + 3],
        ] as V3[]
      ).map((p, i) => (
        <Incense key={i} at={p} t={t} seed={i * 0.37} />
      ))}
      {/* moonlight through the skylight */}
      <spotLight position={[1, CEIL + 8, -9]} target-position={[0, 0, -9]} angle={0.42} penumbra={0.6} color="#9ab4ff" intensity={30 * lamps} distance={40} decay={1.2} castShadow />
    </>
  );
};

/** Courtiers' props: a spear held by a guard (stands next to a cut-out). */
export const Spear3D: React.FC<{ at: V3 }> = ({ at }) => (
  <group position={at}>
    <mesh position={[0, 1.25, 0]}>
      <cylinderGeometry args={[0.022, 0.026, 2.5, 6]} />
      <meshStandardMaterial color="#5a3a1e" />
    </mesh>
    <mesh position={[0, 2.62, 0]}>
      <coneGeometry args={[0.06, 0.28, 6]} />
      <meshStandardMaterial color="#d8d8e0" metalness={0.9} roughness={0.2} />
    </mesh>
  </group>
);
