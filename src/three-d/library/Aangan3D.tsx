// Hybrid 3D set (built for raah-chalta-aadmi, reusable): a MORNING-GOLD old-town bazaar street with a walled courtyard
// (aangan) off its left side. Behind a weathered wooden double gate: a big shady neem tree on a low brick platform,
// straw mats laid in a ring for a sitting, a clay water pot, sun shafts through the leaves.
// Street along z (fronts at x = ±SOUK_W, reusing the Souk3D houses and stalls in new tones), the gate in the left
// row at z = AANGAN_GATE[2]; the courtyard spans x -3.4 .. -15, z -10 .. 4. A low town of flat roofs all round
// for crane shots. Low sun from the right-front (east), long warm shadows. All motion comes from `t` (seconds).

import React, { useMemo } from "react";
import * as THREE from "three";
import { canvasTex, hash2, type V3 } from "./World3D";
import { GardenSky } from "./Baagh3D";
import { SOUK_W, SoukHouse, SoukStall } from "./Souk3D";

export const AANGAN_GATE: V3 = [-SOUK_W, 0, -3]; // centre of the gateway, on the street front
export const AANGAN_TREE: V3 = [-11.8, 0, -5.6];
export const AANGAN_RING: V3 = [-8.4, 0, -2.4]; // centre of the ring of mats
export const AANGAN_RING_R = 1.55;
export const AANGAN_SKY = { top: "#3474d0", mid: "#9cc8ee", low: "#ffe0b4" };
const X0 = -SOUK_W, X1 = -15, Z0 = -10, Z1 = 4;
const WALL_H = 3.3;
const GATE_W = 1.7, GATE_H = 2.7;

const mud = (base: string, seed: number, dots = 700) =>
  canvasTex(256, 256, (c) => {
    c.fillStyle = base;
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < dots; i++) {
      const v = hash2(i + seed, 3.7);
      c.fillStyle = `rgba(${v > 0.5 ? "255,246,226" : "96,64,40"},${0.03 + hash2(i, seed) * 0.07})`;
      c.beginPath();
      c.arc(hash2(i, 1 + seed) * 256, hash2(i, 2 + seed) * 256, 2 + hash2(i, 5) * 10, 0, Math.PI * 2);
      c.fill();
    }
    const g = c.createLinearGradient(0, 200, 0, 256);
    g.addColorStop(0, "rgba(90,60,40,0)");
    g.addColorStop(1, "rgba(90,60,40,0.3)");
    c.fillStyle = g;
    c.fillRect(0, 200, 256, 56);
  });

const streetTex = () =>
  canvasTex(
    512,
    512,
    (c) => {
      c.fillStyle = "#cfa874";
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 2400; i++) {
        c.fillStyle = `hsla(${26 + hash2(i, 1) * 14}, ${28 + hash2(i, 2) * 20}%, ${46 + hash2(i, 3) * 26}%, 0.5)`;
        c.fillRect(hash2(i, 4) * 512, hash2(i, 5) * 512, 2 + hash2(i, 6) * 5, 2 + hash2(i, 7) * 3);
      }
      for (let r = 0; r < 16; r++)
        for (let k = 0; k < 9; k++) {
          const x = 112 + k * 32 + (r % 2) * 16 + (hash2(r, k) - 0.5) * 6;
          const y = r * 32 + (hash2(k, r) - 0.5) * 6;
          c.fillStyle = `rgba(140,108,78,${0.22 + hash2(r * 3, k) * 0.22})`;
          c.beginPath();
          c.ellipse(x, y, 13, 11, 0, 0, Math.PI * 2);
          c.fill();
          c.strokeStyle = "rgba(255,240,210,0.18)";
          c.lineWidth = 2;
          c.beginPath();
          c.ellipse(x - 2, y - 3, 9, 6, 0, Math.PI, Math.PI * 1.8);
          c.stroke();
        }
    },
    [2, 16],
  );

const yardTex = () =>
  canvasTex(
    512,
    512,
    (c) => {
      c.fillStyle = "#d8b888";
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 2200; i++) {
        c.fillStyle = `hsla(${30 + hash2(i, 8) * 10}, ${24 + hash2(i, 9) * 16}%, ${52 + hash2(i, 10) * 22}%, 0.45)`;
        c.fillRect(hash2(i, 11) * 512, hash2(i, 12) * 512, 2 + hash2(i, 13) * 4, 2 + hash2(i, 14) * 4);
      }
      // swept arcs (the yard is swept every morning)
      c.strokeStyle = "rgba(120,86,56,0.12)";
      c.lineWidth = 2;
      for (let i = 0; i < 70; i++) {
        const x = hash2(i, 21) * 512, y = hash2(i, 22) * 512;
        c.beginPath();
        c.arc(x, y, 30 + hash2(i, 23) * 40, -0.6, 0.6);
        c.stroke();
      }
      // fallen neem leaves
      for (let i = 0; i < 260; i++) {
        c.fillStyle = hash2(i, 31) > 0.6 ? "rgba(214,170,60,0.8)" : "rgba(98,130,52,0.75)";
        c.beginPath();
        c.ellipse(hash2(i, 32) * 512, hash2(i, 33) * 512, 5, 2, hash2(i, 34) * 3, 0, Math.PI * 2);
        c.fill();
      }
    },
    [3, 3],
  );

const matTex = (a: string, b: string) =>
  canvasTex(128, 128, (c) => {
    c.fillStyle = a;
    c.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 6) {
      c.fillStyle = (y / 6) % 2 ? "rgba(255,240,200,0.25)" : "rgba(90,60,20,0.18)";
      c.fillRect(0, y, 128, 3);
    }
    c.fillStyle = b;
    c.fillRect(0, 0, 128, 10);
    c.fillRect(0, 118, 128, 10);
    c.fillRect(0, 58, 128, 6);
  });

const woodTex = () =>
  canvasTex(128, 256, (c) => {
    c.fillStyle = "#7a4e2c";
    c.fillRect(0, 0, 128, 256);
    for (let k = 0; k < 4; k++) {
      c.fillStyle = k % 2 ? "#6a4224" : "#845634";
      c.fillRect(k * 32 + 1, 0, 30, 256);
      for (let i = 0; i < 26; i++) {
        c.strokeStyle = `rgba(40,24,12,${0.15 + hash2(i, k) * 0.2})`;
        c.lineWidth = 1;
        c.beginPath();
        const x = k * 32 + 3 + hash2(i, k + 9) * 26;
        c.moveTo(x, 0);
        c.bezierCurveTo(x + 3, 80, x - 3, 170, x + 2, 256);
        c.stroke();
      }
    }
    // iron studs and straps
    c.fillStyle = "#2a1e16";
    for (const y of [40, 128, 216]) {
      c.fillRect(0, y - 5, 128, 10);
      for (let x = 10; x < 128; x += 22) {
        c.beginPath();
        c.arc(x, y, 4, 0, Math.PI * 2);
        c.fill();
      }
    }
  });

const Box: React.FC<{ p: V3; s: V3; map?: THREE.Texture; color?: string; rough?: number; ry?: number }> = ({ p, s, map, color = "#fff", rough = 0.95, ry = 0 }) => (
  <mesh position={p} rotation={[0, ry, 0]} castShadow receiveShadow>
    <boxGeometry args={s} />
    <meshStandardMaterial map={map} color={map ? "#ffffff" : color} roughness={rough} />
  </mesh>
);

/** The wooden double gate; `open` 0..1 swings both leaves inward (into the courtyard). */
export const AanganGate: React.FC<{ open: number }> = ({ open }) => {
  const wood = useMemo(woodTex, []);
  const stone = useMemo(() => mud("#c9a37a", 41, 400), []);
  const [gx, , gz] = AANGAN_GATE;
  const a = open * 1.35;
  return (
    <group>
      {/* frame: two posts + a carved lintel + a small arch hood */}
      {[-1, 1].map((sd) => (
        <Box key={sd} p={[gx - 0.05, GATE_H / 2 + 0.15, gz + sd * (GATE_W / 2 + 0.16)]} s={[0.5, GATE_H + 0.3, 0.32]} map={stone} />
      ))}
      <Box p={[gx - 0.05, GATE_H + 0.42, gz]} s={[0.56, 0.36, GATE_W + 0.9]} color="#8a5a32" />
      <Box p={[gx + 0.1, GATE_H + 0.66, gz]} s={[0.3, 0.14, GATE_W + 1.2]} color="#6a3e20" />
      <Box p={[gx - 0.1, 0.04, gz]} s={[0.7, 0.08, GATE_W + 0.3]} color="#b89468" />
      {/* the two leaves, hinged at the posts, swinging into the yard (-x) */}
      {[-1, 1].map((sd) => (
        <group key={`l${sd}`} position={[gx - 0.12, 0.1, gz + sd * (GATE_W / 2)]} rotation={[0, sd * a, 0]}>
          <mesh position={[0, GATE_H / 2 - 0.05, -sd * (GATE_W / 4)]} castShadow receiveShadow>
            <boxGeometry args={[0.09, GATE_H - 0.1, GATE_W / 2 - 0.02]} />
            <meshStandardMaterial map={wood} roughness={0.85} />
          </mesh>
          <mesh position={[0.06, GATE_H / 2, -sd * (GATE_W / 2 - 0.16)]}>
            <torusGeometry args={[0.07, 0.015, 6, 12]} />
            <meshStandardMaterial color="#2a2018" metalness={0.6} roughness={0.5} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/** A big toon neem tree: twisted trunk, branches, a wide clustered canopy that sways; `cut` hides canopy blobs that
 * would block a camera inside the crown (pass the camera height). */
export const NeemTree: React.FC<{ at: V3; t: number; s?: number }> = ({ at, t, s = 1 }) => {
  const bark = useMemo(() => mud("#6a4e36", 61, 500), []);
  const branches: [V3, V3, number][] = [
    [[0, 0, 0], [0.25, 3.0, 0.1], 0.55],
    [[0.25, 2.9, 0.1], [2.4, 5.2, 0.8], 0.26],
    [[0.25, 2.9, 0.1], [-2.0, 5.4, -0.6], 0.28],
    [[0.25, 2.9, 0.1], [0.6, 6.0, -1.9], 0.24],
    [[0.25, 2.9, 0.1], [-0.3, 5.8, 2.1], 0.22],
    [[2.4, 5.2, 0.8], [3.4, 5.9, 1.6], 0.12],
    [[-2.0, 5.4, -0.6], [-3.2, 6.2, -0.2], 0.12],
  ];
  const blobs = useMemo(() => {
    const out: [V3, number, string][] = [];
    const greens = ["#4f7a2e", "#5f8a34", "#3f6a2a", "#6a9a3e", "#577f30"];
    for (let i = 0; i < 34; i++) {
      const a = hash2(i, 71) * Math.PI * 2;
      const r = 0.6 + hash2(i, 72) * 3.4;
      out.push([[Math.cos(a) * r, 5.4 + hash2(i, 73) * 2.2 - r * 0.12, Math.sin(a) * r], 1.0 + hash2(i, 74) * 0.9, greens[i % greens.length]]);
    }
    return out;
  }, []);
  const sway = Math.sin(t * 0.7) * 0.025;
  return (
    <group position={at} scale={[s, s, s]}>
      {branches.map(([a0, b0, r], i) => {
        const a = new THREE.Vector3(...a0), b = new THREE.Vector3(...b0);
        const mid = a.clone().add(b).multiplyScalar(0.5);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
        return (
          <mesh key={i} position={mid} quaternion={q} castShadow>
            <cylinderGeometry args={[r * 0.72, r, a.distanceTo(b) + 0.1, 8]} />
            <meshStandardMaterial map={bark} roughness={0.95} flatShading />
          </mesh>
        );
      })}
      <group rotation={[sway, 0, sway * 0.7]}>
        {blobs.map(([p, r, col], i) => (
          <mesh key={`b${i}`} position={[p[0] + Math.sin(t * 1.1 + i) * 0.04, p[1], p[2]]} castShadow>
            <icosahedronGeometry args={[r, 1]} />
            <meshStandardMaterial color={col} roughness={0.9} flatShading />
          </mesh>
        ))}
      </group>
    </group>
  );
};

/** The courtyard: walls, yard floor, tree + brick platform, mats in a ring, water pot, a lamp niche, potted tulsi. */
export const Aangan: React.FC<{ t: number; gate: number }> = ({ t, gate }) => {
  const wall = useMemo(() => mud("#e6cfa6", 13), []);
  const wall2 = useMemo(() => mud("#dcbf92", 17), []);
  const yard = useMemo(yardTex, []);
  const brick = useMemo(() => mud("#b4694a", 23, 300), []);
  const mats = useMemo(() => [matTex("#d8b45e", "#a0302a"), matTex("#ccaa56", "#2a5a8a"), matTex("#d4b060", "#2a7a4a")], []);
  const [rx, , rz] = AANGAN_RING;
  const midX = (X0 + X1) / 2, midZ = (Z0 + Z1) / 2;
  const [gx, , gz] = AANGAN_GATE;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[midX, 0.012, midZ]} receiveShadow>
        <planeGeometry args={[X0 - X1, Z1 - Z0]} />
        <meshStandardMaterial map={yard} roughness={1} />
      </mesh>
      {/* street wall with the gateway gap */}
      <Box p={[X0 - 0.2, WALL_H / 2, (Z1 + gz + GATE_W / 2 + 0.32) / 2]} s={[0.4, WALL_H, Z1 - (gz + GATE_W / 2 + 0.32)]} map={wall} />
      <Box p={[X0 - 0.2, WALL_H / 2, (Z0 + gz - GATE_W / 2 - 0.32) / 2]} s={[0.4, WALL_H, gz - GATE_W / 2 - 0.32 - Z0]} map={wall} />
      <Box p={[X0 - 0.2, GATE_H + 0.9 + (WALL_H + 0.6 - GATE_H - 0.9) / 2, gz]} s={[0.4, WALL_H + 0.6 - GATE_H - 0.9, GATE_W + 0.64]} map={wall} />
      {/* wall cap */}
      <Box p={[X0 - 0.2, WALL_H + 0.06, (Z0 + Z1) / 2]} s={[0.5, 0.12, Z1 - Z0]} color="#c49a6a" />
      {/* back and side walls (a little taller, with a house behind) */}
      <Box p={[X1 - 0.2, WALL_H / 2 + 0.6, midZ]} s={[0.4, WALL_H + 1.2, Z1 - Z0]} map={wall2} />
      <Box p={[midX, WALL_H / 2, Z0 - 0.2]} s={[X0 - X1, WALL_H, 0.4]} map={wall2} />
      <Box p={[midX, WALL_H / 2, Z1 + 0.2]} s={[X0 - X1, WALL_H, 0.4]} map={wall2} />
      {/* a house at the back: verandah with three arches (dark), and a small upper room */}
      <Box p={[X1 + 1.2, 2.6, -1]} s={[2.4, 5.2, 7.5]} map={wall} />
      {[-3.2, -1, 1.2].map((z) => (
        <mesh key={z} position={[X1 + 2.42, 1.1, z]}>
          <planeGeometry args={[1.5, 2.2]} />
          <meshStandardMaterial color="#3a2414" roughness={1} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <Box p={[X1 + 1.2, 5.5, -2]} s={[2.6, 0.2, 4]} color="#a87a4a" />
      {/* lamp niche + a little clay lamp in the side wall */}
      <mesh position={[-6.0, 1.9, Z0 + 0.01]}>
        <planeGeometry args={[0.5, 0.7]} />
        <meshStandardMaterial color="#4a2e1a" roughness={1} />
      </mesh>
      {/* the tree on a round brick platform (chabutra) */}
      <mesh position={[AANGAN_TREE[0], 0.22, AANGAN_TREE[2]]} castShadow receiveShadow>
        <cylinderGeometry args={[1.5, 1.6, 0.44, 24]} />
        <meshStandardMaterial map={brick} roughness={0.95} />
      </mesh>
      <mesh position={[AANGAN_TREE[0], 0.45, AANGAN_TREE[2]]} receiveShadow>
        <cylinderGeometry args={[1.52, 1.52, 0.04, 24]} />
        <meshStandardMaterial color="#e2c494" roughness={1} />
      </mesh>
      <NeemTree at={[AANGAN_TREE[0], 0.44, AANGAN_TREE[2]]} t={t} s={1.15} />
      {/* mats in a ring (each a straw chatai, long side tangent to the ring) */}
      {Array.from({ length: 7 }, (_, i) => {
        const a = (i / 7) * Math.PI * 2 + 0.2;
        return (
          <mesh key={`m${i}`} position={[rx + Math.cos(a) * AANGAN_RING_R, 0.025, rz + Math.sin(a) * AANGAN_RING_R]} rotation={[-Math.PI / 2, 0, -a]} receiveShadow>
            <planeGeometry args={[0.95, 1.5]} />
            <meshStandardMaterial map={mats[i % 3]} roughness={1} />
          </mesh>
        );
      })}
      {/* water pot on a wooden stand by the wall, a brass lota beside it */}
      <group position={[-4.4, 0, 2.6]}>
        <Box p={[0, 0.35, 0]} s={[0.7, 0.7, 0.7]} color="#6a4426" />
        <mesh position={[0, 0.98, 0]} castShadow>
          <sphereGeometry args={[0.34, 16, 12]} />
          <meshStandardMaterial color="#b0603a" roughness={0.9} />
        </mesh>
        <mesh position={[0, 1.33, 0]}>
          <cylinderGeometry args={[0.12, 0.16, 0.12, 12]} />
          <meshStandardMaterial color="#a0552f" roughness={0.9} />
        </mesh>
        <mesh position={[0.55, 0.14, 0.1]} castShadow>
          <sphereGeometry args={[0.14, 12, 10]} />
          <meshStandardMaterial color="#d8a840" metalness={0.7} roughness={0.35} />
        </mesh>
      </group>
      {/* potted plants along the walls */}
      {[
        [-5.0, -9.3],
        [-13.8, 3.2],
        [-13.8, -9.2],
        [-7.6, 3.3],
      ].map(([x, z], i) => (
        <group key={`p${i}`} position={[x, 0, z]}>
          <mesh position={[0, 0.25, 0]} castShadow>
            <cylinderGeometry args={[0.3, 0.22, 0.5, 12]} />
            <meshStandardMaterial color="#b4603a" roughness={0.95} />
          </mesh>
          <mesh position={[0, 0.75, 0]} castShadow>
            <icosahedronGeometry args={[0.42, 0]} />
            <meshStandardMaterial color={i % 2 ? "#4a7a30" : "#5a8a3a"} roughness={0.9} flatShading />
          </mesh>
        </group>
      ))}
      <AanganGate open={gate} />
    </group>
  );
};

/** Low flat-roofed town around the bazaar (seen from crane shots): instanced boxes with parapets. */
const Town: React.FC = () => {
  const boxes = useMemo(() => {
    const out: { p: V3; s: V3; c: string }[] = [];
    const cols = ["#e2c49a", "#d8a874", "#ead8b8", "#c88a62", "#e6c8a8"];
    for (let i = 0; i < 260; i++) {
      const x = (hash2(i, 81) - 0.5) * 110;
      const z = -70 + hash2(i, 82) * 110;
      if (Math.abs(x) < 10 && z > -34 && z < 16) continue;
      if (x < -2 && x > -20 && z > -14 && z < 8) continue;
      const h = 3 + hash2(i, 83) * 5;
      out.push({ p: [x, h / 2, z], s: [3 + hash2(i, 84) * 4, h, 3 + hash2(i, 85) * 4], c: cols[i % cols.length] });
    }
    return out;
  }, []);
  return (
    <>
      {boxes.map((b, i) => (
        <mesh key={i} position={b.p} castShadow receiveShadow>
          <boxGeometry args={b.s} />
          <meshStandardMaterial color={b.c} roughness={1} />
        </mesh>
      ))}
      {/* a far masjid dome and minaret on the skyline (east) */}
      <mesh position={[30, 9, -40]} castShadow>
        <sphereGeometry args={[4, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#f0e6d2" roughness={0.8} />
      </mesh>
      <mesh position={[30, 4.5, -40]}>
        <cylinderGeometry args={[4.2, 4.2, 9, 20]} />
        <meshStandardMaterial color="#e8d8bc" roughness={1} />
      </mesh>
      <mesh position={[36, 9, -37]} castShadow>
        <cylinderGeometry args={[0.6, 0.75, 18, 12]} />
        <meshStandardMaterial color="#efe2c8" roughness={0.9} />
      </mesh>
      <mesh position={[36, 18.9, -37]}>
        <coneGeometry args={[0.8, 2, 12]} />
        <meshStandardMaterial color="#2a7a6a" roughness={0.6} />
      </mesh>
    </>
  );
};

const stripes = (a: string, b: string, n = 6) =>
  canvasTex(128, 32, (c) => {
    for (let i = 0; i < n; i++) {
      c.fillStyle = i % 2 ? a : b;
      c.fillRect((i * 128) / n, 0, 128 / n, 32);
    }
  });

/** The whole set: morning sky + low gold sun, the bazaar street, the courtyard and the town. `gate` 0..1 open. */
export const AanganSet: React.FC<{ t: number; gate?: number; sun?: number }> = ({ t, gate = 1, sun = 1 }) => {
  const ground = useMemo(streetTex, []);
  const cloths = useMemo(() => ["#c8322a", "#e8b030", "#2a4a9a", "#e86a2a", "#2a7a5a"].map((c) => stripes("#f4ead2", c)), []);
  // street houses: [z, h, tone, balcony, carpet]; the left row leaves the courtyard frontage (z 4 .. -10) free
  const L: [number, number, number, boolean, boolean][] = [
    [13.5, 6.0, 1, false, true],
    [8.5, 5.4, 2, true, false],
    [-14.5, 6.2, 4, true, false],
    [-19.5, 5.6, 5, false, true],
  ];
  const R: [number, number, number, boolean, boolean][] = [
    [13, 5.8, 3, true, false],
    [8, 6.6, 0, false, true],
    [3, 5.2, 4, false, false],
    [-2, 6.4, 2, true, false],
    [-7, 5.6, 5, false, true],
    [-12, 6.8, 1, false, false],
    [-17, 5.4, 3, true, true],
  ];
  return (
    <>
      <GardenSky cols={AANGAN_SKY} sun={[0.62, 0.32, 0.72]} sunPower={0.9} />
      <directionalLight
        position={[22, 15, 18]}
        intensity={2.7 * sun}
        color="#ffd9a2"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-24}
        shadow-camera-right={24}
        shadow-camera-top={24}
        shadow-camera-bottom={-24}
        shadow-camera-far={90}
        shadow-bias={-0.0004}
      />
      <hemisphereLight args={["#cfe2ff", "#a87850", 0.8]} />
      <ambientLight intensity={0.16} color="#ffe2c0" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -4]} receiveShadow>
        <planeGeometry args={[46, 90]} />
        <meshStandardMaterial map={ground} roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -20]}>
        <planeGeometry args={[260, 260]} />
        <meshStandardMaterial color="#c8a678" roughness={1} />
      </mesh>
      {L.map(([z, h, tone, b, c], i) => (
        <SoukHouse key={`L${i}`} z={z} side={-1} h={h} tone={tone} seed={i + 30} balcony={b} carpet={c} />
      ))}
      {R.map(([z, h, tone, b, c], i) => (
        <SoukHouse key={`R${i}`} z={z} side={1} h={h} tone={tone} seed={i + 41} balcony={b} carpet={c} />
      ))}
      {/* stalls: the dyer's cloth (indigo + madder) where he works, spices, brass, sweets */}
      <SoukStall z={9.8} side={1} t={t} kind="cloth" cols={["#f4ead2", "#2a3a8a"]} seed={11} />
      <SoukStall z={5.4} side={-1} t={t} kind="spice" cols={["#f4ead2", "#c8501e"]} seed={12} />
      <SoukStall z={1.2} side={1} t={t} kind="fruit" cols={["#f4ead2", "#e8b030"]} seed={13} />
      <SoukStall z={-4.6} side={1} t={t} kind="brass" cols={["#f4ead2", "#2a7a5a"]} seed={14} />
      <SoukStall z={-12.5} side={-1} t={t} kind="spice" cols={["#f4ead2", "#9a2a6a"]} seed={15} />
      <SoukStall z={-9.6} side={1} t={t} kind="cloth" cols={["#f4ead2", "#b8322a"]} seed={16} />
      {cloths.map((tex, i) => {
        const z = 9 - i * 5.2;
        const w = Math.sin(t * 1.1 + i) * 0.06;
        return (
          <mesh key={i} position={[0, 5.0 + (i % 2) * 0.5, z]} rotation={[w, 0, 0.03 * Math.sin(i)]} castShadow>
            <boxGeometry args={[SOUK_W * 2, 0.02, 1.0]} />
            <meshStandardMaterial map={tex} roughness={1} side={THREE.DoubleSide} transparent opacity={0.95} />
          </mesh>
        );
      })}
      <Aangan t={t} gate={gate} />
      <Town />
    </>
  );
};
