// Toon desert (registan-ka-oont, 2026-12-09): a new Gol-Sir Toon set, nothing like the Makkah valley.
//  - Dunes3D: rolling orange-gold dunes with soft crests and wind ripples (vertex colours, no grain), long sweeping
//    ridges that lead the eye, a low flat hollow at the origin where the lone tree stands.
//  - Acacia3D: one toon umbrella acacia (bent trunk, flat layered canopy) whose shadow pool is the only shade for miles.
//  - DesertBits: dry shrubs and a few pale rocks, seeded (never Math.random).
//  - TOON_NOON (white-hot sky, hard sun), TOON_GOLDEN (late gold + pink sky for the ending).
// groundH matches the rendered mesh (2 m grid, bilinear), so feet sit on the drawn sand.
import React, { useMemo } from "react";
import * as THREE from "three";
import type { Light } from "./Feel3D";
import { hash2, type V3 } from "./World3D";

const C = (c: string) => new THREE.Color(c);
const ss = (a: number, b: number, x: number) => {
  const k = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const H = (i: number, k: number) => hash2(i * 1.37 + k * 7.13, k * 3.31 + i * 0.71);

export const TOON_NOON: Light = {
  top: "#2e7cc8",
  mid: "#a8d4f0",
  low: "#fff0d0",
  sun: [-0.25, 0.9, 0.3],
  sunCol: "#fff2d2",
  sunI: 2.5,
  amb: "#c8b8b0",
  ambI: 0.85,
  fog: "#f6dcb4",
  near: 140,
  far: 1200,
  stars: 0,
};
export const TOON_GOLDEN: Light = {
  top: "#3a5ab0",
  mid: "#f0a890",
  low: "#ffd08a",
  sun: [-0.7, 0.32, 0.55],
  sunCol: "#ffc884",
  sunI: 2.4,
  amb: "#c89890",
  ambI: 1.0,
  fog: "#f4b88c",
  near: 120,
  far: 1000,
  stars: 0,
};

const GRID = 2;
const SIZE = 640;
/** Smooth dune field: long ridges running roughly along x, a flat hollow round the tree at the origin. */
export const duneH = (x: number, z: number) => {
  const r1 = Math.sin(x * 0.021 + z * 0.006 + Math.sin(z * 0.013) * 1.4);
  const r2 = Math.sin(z * 0.034 - x * 0.011 + 1.3);
  const crest = (v: number) => Math.pow(0.5 + 0.5 * v, 2.2);
  let h = crest(r1) * 11 + crest(r2) * 6 + Math.sin(x * 0.05 + z * 0.07) * 0.8;
  const d = Math.hypot(x, z);
  const hollow = ss(14, 46, d);
  h = h * hollow + 1.2 * (1 - hollow);
  return h - 1.2;
};
export const groundH = (x: number, z: number) => {
  const x0 = Math.floor(x / GRID) * GRID, z0 = Math.floor(z / GRID) * GRID, u = (x - x0) / GRID, v = (z - z0) / GRID;
  const a = duneH(x0, z0), b = duneH(x0 + GRID, z0), c = duneH(x0, z0 + GRID), d = duneH(x0 + GRID, z0 + GRID);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
};
export const on = (x: number, z: number): V3 => [x, groundH(x, z), z];

export const Dunes3D: React.FC = () => {
  const geo = useMemo(() => {
    const n = SIZE / GRID;
    const g = new THREE.PlaneGeometry(SIZE, SIZE, n, n);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const col: number[] = [];
    const low = C("#d0904e"), high = C("#e8b878"), ripple = C("#b87440"), pale = C("#f0d2a0");
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const h = duneH(x, z);
      pos.setY(i, h);
      const c = low.clone().lerp(high, ss(-1, 12, h));
      const rip = Math.pow(0.5 + 0.5 * Math.sin(x * 0.9 + z * 0.35 + Math.sin(z * 0.2) * 2), 6);
      c.lerp(ripple, rip * 0.18 * ss(0, 30, Math.hypot(x, z)));
      c.lerp(pale, ss(0.86, 1, hash2(x * 0.04, z * 0.04)) * 0.25);
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <>
      <mesh geometry={geo} receiveShadow>
        <meshStandardMaterial vertexColors roughness={1} metalness={0} />
      </mesh>
      {/* far ring so the horizon is sand everywhere */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 2, 0]}>
        <ringGeometry args={[SIZE * 0.48, 1400, 64]} />
        <meshStandardMaterial color="#f0c888" roughness={1} />
      </mesh>
    </>
  );
};

/** One toon umbrella acacia. Canopy ~7 m wide, ~4.5 m high. */
export const Acacia3D: React.FC<{ x?: number; z?: number; t: number; wind?: number }> = ({ x = 0, z = 0, t, wind = 1 }) => {
  const y = groundH(x, z);
  const sway = Math.sin(t * 0.9) * 0.025 * wind;
  const pads: [number, number, number, number][] = [
    [0, 4.5, 0, 3.4],
    [1.8, 4.2, 0.9, 2.2],
    [-1.9, 4.3, -0.6, 2.3],
    [0.6, 4.6, -1.8, 2.0],
    [-0.8, 4.1, 1.9, 2.0],
    [2.6, 3.9, -1.1, 1.5],
  ];
  return (
    <group position={[x, y, z]}>
      {/* trunk: two bent limbs */}
      {[
        [0, 0, 0, 0.3, 2.6, 0.2, 0.32],
        [0.3, 2.4, 0.2, 1.6, 4.0, 0.7, 0.18],
        [0.25, 2.2, 0.15, -1.4, 3.9, -0.4, 0.17],
        [0.3, 2.6, 0.2, 0.5, 4.2, -1.3, 0.14],
      ].map(([x0, y0, z0, x1, y1, z1, r], i) => {
        const a = new THREE.Vector3(x0, y0, z0), b = new THREE.Vector3(x1, y1, z1);
        const mid = a.clone().add(b).multiplyScalar(0.5);
        const len = a.distanceTo(b);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
        return (
          <mesh key={i} position={mid} quaternion={q} castShadow>
            <cylinderGeometry args={[r * 0.75, r, len, 8]} />
            <meshStandardMaterial color="#6a4428" roughness={0.9} />
          </mesh>
        );
      })}
      <group rotation={[sway, 0, sway * 0.6]} position={[0, 0, 0]}>
        {pads.map(([px, py, pz, r], i) => (
          <group key={i} position={[px, py, pz]}>
            <mesh scale={[r, r * 0.28, r]} castShadow>
              <sphereGeometry args={[1, 18, 10]} />
              <meshStandardMaterial color={i % 2 ? "#6c9a3c" : "#5a8a34"} roughness={0.85} flatShading />
            </mesh>
            <mesh scale={[r * 0.82, r * 0.16, r * 0.82]} position={[0, r * 0.16, 0]}>
              <sphereGeometry args={[1, 16, 8]} />
              <meshStandardMaterial color="#8cb84e" roughness={0.85} flatShading />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
};

/** Dry shrubs + pale rocks scattered over the dunes (kept clear of a path strip and the tree hollow). */
export const DesertBits: React.FC<{ clear?: (x: number, z: number) => boolean }> = ({ clear }) => {
  const { shrubs, rocks } = useMemo(() => {
    const shrubs: [number, number, number][] = [];
    const rocks: [number, number, number][] = [];
    for (let i = 0; i < 900 && shrubs.length < 140; i++) {
      const x = (H(i, 21) - 0.5) * 420, z = (H(i, 22) - 0.5) * 420;
      if (Math.hypot(x, z) < 9 || (clear && clear(x, z))) continue;
      if (H(i, 23) < 0.6) shrubs.push([x, z, 0.4 + H(i, 24) * 0.6]);
      else if (rocks.length < 60) rocks.push([x, z, 0.3 + H(i, 25) * 0.7]);
    }
    return { shrubs, rocks };
  }, [clear]);
  return (
    <>
      {shrubs.map(([x, z, s], i) => (
        <mesh key={`s${i}`} position={[x, groundH(x, z) + s * 0.25, z]} scale={[s, s * 0.55, s]} castShadow>
          <icosahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color={i % 3 ? "#9a8a4a" : "#7a7040"} roughness={1} flatShading />
        </mesh>
      ))}
      {rocks.map(([x, z, s], i) => (
        <mesh key={`r${i}`} position={[x, groundH(x, z) + s * 0.2, z]} scale={[s * 1.3, s * 0.6, s]} rotation={[0, i, 0]} castShadow>
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color="#d8b890" roughness={1} flatShading />
        </mesh>
      ))}
    </>
  );
};

/** Blowing sand streaks low over the ground (wind), drifting along +x. */
export const SandWind3D: React.FC<{ c: V3; t: number; r?: number; n?: number; strength?: number }> = ({ c, t, r = 20, n = 160, strength = 1 }) => {
  const seeds = useMemo(() => Array.from({ length: n }, (_, i) => [H(i, 31), H(i, 32), H(i, 33)]), [n]);
  return (
    <>
      {seeds.map(([a, b, k], i) => {
        const span = 2 * r;
        const x = c[0] - r + ((a * span + t * (6 + k * 6) * strength) % span);
        const z = c[2] + (b - 0.5) * 2 * r;
        const y = groundH(x, z) + 0.08 + k * 0.5;
        return (
          <mesh key={i} position={[x, y, z]} scale={[0.6 + k * 1.2, 0.02, 0.02]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshBasicMaterial color="#fff0d2" transparent opacity={0.35 * strength} depthWrite={false} />
          </mesh>
        );
      })}
    </>
  );
};
