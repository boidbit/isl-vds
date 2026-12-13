// Toon hillside (kaanton-wali-daali, 2026-12-13): a new Gol-Sir Toon set, nothing like the Makkah valley or the dunes.
//  - Hillside3D: green rolling hillside, higher to -x, falling away to +x towards a small white village far below;
//    a narrow tan footpath (pagdandi) runs along z through it (PATH_X(z)), flat across its width so feet sit on it.
//  - StoneWalls3D: low dry-stone walls along both sides of the path (seeded stones, grey + warm).
//  - Olives3D: gnarled toon olive trees (silver-green blob canopies) scattered on the slope, kept off the path.
//  - Meadow3D: grass tufts + small flowers near the path (instanced, cheap).
//  - Village3DFar: white flat-roofed houses and one small dome far below.
//  - TOON_ASR (late afternoon gold-pink) and TOON_MAGHRIB_GOLD (deeper gold for the ending).
// groundH matches the rendered mesh (2 m grid, bilinear), so feet sit on the drawn ground. Never Math.random.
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

export const TOON_ASR: Light = {
  top: "#3a6cc4",
  mid: "#9cc8ee",
  low: "#ffe6c0",
  sun: [-0.55, 0.55, 0.55],
  sunCol: "#ffe2b0",
  sunI: 2.6,
  amb: "#c4c0c8",
  ambI: 0.95,
  fog: "#f0dcc0",
  near: 120,
  far: 900,
  stars: 0,
};
export const TOON_MAGHRIB_GOLD: Light = {
  top: "#3c58a8",
  mid: "#f2a890",
  low: "#ffcf8a",
  sun: [-0.75, 0.22, 0.6],
  sunCol: "#ffbe78",
  sunI: 2.5,
  amb: "#c89c94",
  ambI: 1.0,
  fog: "#f2b890",
  near: 100,
  far: 800,
  stars: 0,
};

/** Path centre line (x) at depth z. */
export const PATH_X = (z: number) => 1.6 * Math.sin(z * 0.045) + 0.6 * Math.sin(z * 0.11 + 1);
export const PATH_W = 1.5;

const GRID = 2;
const SIZE = 520;
/** raw terrain: slope up to -x, rolling bumps, flat across the path */
export const hillH = (x: number, z: number) => {
  const slope = -x * 0.13;
  const roll = Math.sin(x * 0.045 + z * 0.02) * 2.2 + Math.sin(z * 0.03 - x * 0.02 + 2) * 1.6 + Math.sin(x * 0.12 + z * 0.09) * 0.35;
  const px = PATH_X(z);
  const onPath = 1 - ss(PATH_W * 0.6, PATH_W * 2.6, Math.abs(x - px));
  const pathY = -px * 0.13 + Math.sin(px * 0.045 + z * 0.02) * 2.2 + Math.sin(z * 0.03 - px * 0.02 + 2) * 1.6;
  const raw = slope + roll;
  // the hill keeps rising behind (-x) and drops into the valley (+x) far away
  const far = ss(40, 160, x) * -10 + ss(30, 140, -x) * 14;
  return raw * (1 - onPath) + pathY * onPath + far;
};
export const groundH = (x: number, z: number) => {
  const x0 = Math.floor(x / GRID) * GRID, z0 = Math.floor(z / GRID) * GRID, u = (x - x0) / GRID, v = (z - z0) / GRID;
  const a = hillH(x0, z0), b = hillH(x0 + GRID, z0), c = hillH(x0, z0 + GRID), d = hillH(x0 + GRID, z0 + GRID);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
};
export const on = (x: number, z: number): V3 => [x, groundH(x, z), z];
/** a point on the path: s = sideways offset from the centre line */
export const onPath = (z: number, s = 0): V3 => on(PATH_X(z) + s, z);

export const Hillside3D: React.FC = () => {
  const geo = useMemo(() => {
    const n = SIZE / GRID;
    const g = new THREE.PlaneGeometry(SIZE, SIZE, n, n);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const col: number[] = [];
    const grassLo = C("#6aa040"), grassHi = C("#9cc456"), dry = C("#c8b860"), dirt = C("#d8b484"), dirtEdge = C("#b89060"), dark = C("#4c8034");
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const h = hillH(x, z);
      pos.setY(i, h);
      const c = grassLo.clone().lerp(grassHi, ss(-6, 8, h + Math.sin(x * 0.2 + z * 0.13) * 2));
      c.lerp(dry, ss(0.72, 1, hash2(x * 0.03, z * 0.03)) * 0.45);
      c.lerp(dark, ss(0.8, 1, hash2(x * 0.11 + 3, z * 0.11)) * 0.3);
      const d = Math.abs(x - PATH_X(z));
      c.lerp(dirtEdge, 1 - ss(PATH_W * 0.55, PATH_W * 0.95, d));
      c.lerp(dirt, 1 - ss(PATH_W * 0.25, PATH_W * 0.6, d));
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
      {/* far ring: hazy blue-green hills all round the horizon */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -6, 0]}>
        <ringGeometry args={[SIZE * 0.48, 1400, 64]} />
        <meshStandardMaterial color="#8cb07a" roughness={1} />
      </mesh>
      {Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2 + H(i, 3) * 0.3;
        const r = 330 + H(i, 4) * 120;
        const s = 60 + H(i, 5) * 70;
        return (
          <mesh key={i} position={[Math.cos(a) * r, -8, Math.sin(a) * r]} scale={[s * 1.6, s * (0.35 + H(i, 6) * 0.25), s]}>
            <sphereGeometry args={[1, 20, 10]} />
            <meshStandardMaterial color={i % 2 ? "#7aa078" : "#86aa86"} roughness={1} flatShading />
          </mesh>
        );
      })}
    </>
  );
};

/** Low dry-stone walls along both sides of the path, z from z0 to z1, with a few gaps. */
export const StoneWalls3D: React.FC<{ z0?: number; z1?: number }> = ({ z0 = -46, z1 = 30 }) => {
  const stones = useMemo(() => {
    const out: { p: V3; s: V3; r: number; c: string }[] = [];
    const cols = ["#b8aa98", "#a49482", "#c8bca8", "#9c8c7a", "#bfa68a"];
    let i = 0;
    for (const side of [-1, 1]) {
      for (let z = z0; z < z1; z += 0.55) {
        i++;
        if (Math.abs(Math.sin(z * 0.21 + side)) < 0.08) continue; // gaps
        const off = side * (PATH_W * 1.25 + 0.35 + H(i, 1) * 0.15);
        const x = PATH_X(z) + off;
        const y = groundH(x, z);
        for (let row = 0; row < 2; row++) {
          const k = H(i, 2 + row);
          if (row === 1 && k < 0.25) continue;
          const sz = 0.26 + k * 0.12;
          out.push({ p: [x + (H(i, 5 + row) - 0.5) * 0.12, y + 0.14 + row * 0.3, z + row * 0.22], s: [sz * 1.3, sz * 0.85, sz], r: k * 6, c: cols[(i + row) % cols.length] });
        }
      }
    }
    return out;
  }, [z0, z1]);
  return (
    <>
      {stones.map(({ p, s, r, c }, i) => (
        <mesh key={i} position={p} scale={s} rotation={[0, r, r * 0.2]} castShadow receiveShadow>
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color={c} roughness={1} flatShading />
        </mesh>
      ))}
    </>
  );
};

/** One toon olive tree: twisted trunk, 4-6 silver-green canopy blobs. ~4 m tall at s = 1. */
export const Olive3D: React.FC<{ x: number; z: number; s?: number; t: number; seed?: number }> = ({ x, z, s = 1, t, seed = 0 }) => {
  const y = groundH(x, z);
  const sway = Math.sin(t * 1.1 + seed) * 0.02;
  const lean = (H(seed, 1) - 0.5) * 0.3;
  const blobs: [number, number, number, number][] = [
    [0, 3.2, 0, 1.55],
    [1.1, 2.8, 0.4, 1.1],
    [-1.0, 2.9, -0.3, 1.15],
    [0.3, 3.6, -0.9, 0.95],
    [-0.4, 2.6, 1.0, 0.9],
  ];
  return (
    <group position={[x, y, z]} scale={[s, s, s]} rotation={[0, H(seed, 2) * 6, lean]}>
      {[
        [0, 0, 0, 0.25, 1.4, 0.1, 0.26],
        [0.25, 1.3, 0.1, -0.2, 2.5, -0.15, 0.2],
        [0.2, 1.4, 0.1, 0.9, 2.5, 0.3, 0.14],
      ].map(([x0, y0, z0, x1, y1, z1, r], i) => {
        const a = new THREE.Vector3(x0, y0, z0), b = new THREE.Vector3(x1, y1, z1);
        const mid = a.clone().add(b).multiplyScalar(0.5);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
        return (
          <mesh key={i} position={mid} quaternion={q} castShadow>
            <cylinderGeometry args={[r * 0.7, r, a.distanceTo(b), 7]} />
            <meshStandardMaterial color="#6e5640" roughness={0.95} flatShading />
          </mesh>
        );
      })}
      <group rotation={[sway, 0, sway]}>
        {blobs.map(([bx, by, bz, r], i) => (
          <mesh key={i} position={[bx, by, bz]} scale={[r, r * 0.72, r]} castShadow>
            <icosahedronGeometry args={[1, 1]} />
            <meshStandardMaterial color={i % 2 ? "#8aa060" : "#7a9456"} roughness={0.9} flatShading />
          </mesh>
        ))}
        <mesh position={[0, 3.55, 0]} scale={[1.1, 0.5, 1.1]}>
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color="#a8b878" roughness={0.9} flatShading />
        </mesh>
      </group>
    </group>
  );
};

/** Olive trees scattered on the hillside, kept clear of the path (and of `clear`). */
export const Olives3D: React.FC<{ t: number; n?: number }> = ({ t, n = 46 }) => {
  const trees = useMemo(() => {
    const out: [number, number, number, number][] = [];
    for (let i = 0; i < 600 && out.length < n; i++) {
      const z = -80 + H(i, 11) * 130;
      const x = PATH_X(z) + (H(i, 12) - 0.5) * 110;
      if (Math.abs(x - PATH_X(z)) < PATH_W * 1.25 + 2.6) continue;
      out.push([x, z, 0.8 + H(i, 13) * 0.5, i]);
    }
    return out;
  }, [n]);
  return (
    <>
      {trees.map(([x, z, s, i]) => (
        <Olive3D key={i} x={x} z={z} s={s} t={t} seed={i} />
      ))}
    </>
  );
};

/** Grass tufts and little flowers along the path verges (instanced). */
export const Meadow3D: React.FC<{ z0?: number; z1?: number; t: number }> = ({ z0 = -40, z1 = 24, t }) => {
  const { tufts, flowers } = useMemo(() => {
    const tufts: THREE.Matrix4[] = [];
    const flowers: { m: THREE.Matrix4; c: THREE.Color }[] = [];
    const fc = ["#ffffff", "#ffd23a", "#e86a8a", "#b48ae0"].map(C);
    for (let i = 0; i < 1400; i++) {
      const z = z0 + H(i, 41) * (z1 - z0);
      const side = H(i, 42) < 0.5 ? -1 : 1;
      const d = PATH_W * 0.75 + H(i, 43) * 9;
      const x = PATH_X(z) + side * d;
      const y = groundH(x, z);
      const s = 0.05 + H(i, 44) * 0.07;
      const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y + s * 0.5, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, H(i, 45) * 6, 0)), new THREE.Vector3(s, s * 1.6, s));
      if (H(i, 46) < 0.78) tufts.push(m);
      else flowers.push({ m: new THREE.Matrix4().compose(new THREE.Vector3(x, y + 0.14, z), new THREE.Quaternion(), new THREE.Vector3(0.06, 0.06, 0.06)), c: fc[i % fc.length] });
    }
    return { tufts, flowers };
  }, [z0, z1]);
  const tRef = useMemo(() => {
    const geo = new THREE.ConeGeometry(1, 1, 5);
    const mat = new THREE.MeshStandardMaterial({ color: "#5c9a38", roughness: 1, flatShading: true });
    const im = new THREE.InstancedMesh(geo, mat, tufts.length);
    tufts.forEach((m, i) => im.setMatrixAt(i, m));
    im.instanceMatrix.needsUpdate = true;
    return im;
  }, [tufts]);
  const fRef = useMemo(() => {
    const geo = new THREE.IcosahedronGeometry(1, 0);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.8 });
    const im = new THREE.InstancedMesh(geo, mat, flowers.length);
    flowers.forEach(({ m, c }, i) => {
      im.setMatrixAt(i, m);
      im.setColorAt(i, c);
    });
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    return im;
  }, [flowers]);
  void t;
  return (
    <>
      <primitive object={tRef} />
      <primitive object={fRef} />
    </>
  );
};

/** A small white village far below the hill (+x), flat roofs, one dome, a few palms. */
export const VillageFar3D: React.FC<{ c?: V3 }> = ({ c = [150, 0, -70] }) => {
  const houses = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => {
        const x = c[0] + (H(i, 51) - 0.5) * 70;
        const z = c[2] + (H(i, 52) - 0.5) * 60;
        return { x, z, w: 4 + H(i, 53) * 5, d: 4 + H(i, 54) * 4, h: 3 + H(i, 55) * 3.5, col: i % 3 ? "#f4ead8" : "#e8d4b4" };
      }),
    [c],
  );
  return (
    <>
      {houses.map((hs, i) => {
        const y = groundH(hs.x, hs.z);
        return (
          <mesh key={i} position={[hs.x, y + hs.h / 2 - 0.3, hs.z]} castShadow receiveShadow>
            <boxGeometry args={[hs.w, hs.h, hs.d]} />
            <meshStandardMaterial color={hs.col} roughness={0.95} />
          </mesh>
        );
      })}
      <mesh position={[c[0], groundH(c[0], c[2]) + 6.5, c[2]]} castShadow>
        <sphereGeometry args={[3.2, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#f8f0e0" roughness={0.8} />
      </mesh>
      <mesh position={[c[0], groundH(c[0], c[2]) + 3.2, c[2]]} castShadow>
        <cylinderGeometry args={[3.4, 3.4, 6.6, 20]} />
        <meshStandardMaterial color="#f0e2c8" roughness={0.9} />
      </mesh>
    </>
  );
};
