// Hybrid 3D set "Seb ka baagh" (aadha-seb): an apple orchard behind a dry-stone wall with a dirt lane along it, a long
// country road with far hills, the garden owner's mud-and-timber house with a verandah and lantern, and the small
// lamp-lit hujra (room) with a taq niche, a carpet and an embroidered curtain. All places sit in ONE world at
// different x so a shot just moves the camera:  wall / orchard x ~ -50..40 (z = -3 wall), lane z ~ 0.2, road to
// x = 160, owner's house x ~ 75, hujra x ~ 140.  Everything is driven by frame numbers (`t` seconds, `u` sky time 0..1);
// no clock, no Math.random. Time of day `u` (0 gold afternoon .. 0.14 sunset .. 0.38 night .. 0.68 sunrise ..
// 0.82 morning .. 1 lantern dusk) blends sky, sun, ambient, fog, stars and the moon.

import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { canvasTex, hash2, type V3 } from "./World3D";
import { GardenSky } from "./Baagh3D";

const cl = (k: number) => Math.max(0, Math.min(1, k));
const lc = (a: string, b: string, k: number) => new THREE.Color(a).lerp(new THREE.Color(b), cl(k));
const mixn = (a: number, b: number, k: number) => a + (b - a) * cl(k);

// ------------------------------------------------------------------ places (world metres)
export const SEB = {
  WALL_Z: -3,
  WALL_H: 1.38,
  LANE_Z: 0.4,
  /** the spot at the foot of the wall where Thabit finds the apple and stands */
  SPOT: [0.4, 0, -1.7] as V3,
  /** the overhanging limb: its tip (apples hang here) */
  LIMB_TIP: [-0.2, 2.5, -1.4] as V3,
  HOUSE: [75, 0, -9] as V3,
  YARD_GATE: [75, 0, 4] as V3,
  /** the charpai on the verandah where the owner sits */
  OWNER_SEAT: [73.2, 0.84, -6.5] as V3,
  HUJRA: [140, 0, 0] as V3,
  DIYA: [137.4, 0.9, -1.2] as V3,
  CURTAIN: [140, 0, -1.7] as V3,
};

// ------------------------------------------------------------------ time of day
type SK = { u: number; top: string; mid: string; low: string; sunCol: string; sunI: number; sun: V3; hs: string; hg: string; hi: number; amb: number; fog: string; stars: number };
const KEYS: SK[] = [
  { u: 0.0, top: "#3d78c8", mid: "#8fc0e8", low: "#ffe2b0", sunCol: "#fff0d0", sunI: 2.5, sun: [0.45, 0.42, 0.8], hs: "#cfe6ff", hg: "#7a6a3a", hi: 0.95, amb: 0.2, fog: "#f2dfb8", stars: 0 },
  { u: 0.14, top: "#34428a", mid: "#e0805a", low: "#ffb060", sunCol: "#ffb070", sunI: 2.0, sun: [0.55, 0.14, 0.8], hs: "#e8b8a0", hg: "#6a4a30", hi: 0.75, amb: 0.22, fog: "#e8a070", stars: 0 },
  { u: 0.26, top: "#1c2250", mid: "#5a4a80", low: "#d8805a", sunCol: "#c88090", sunI: 0.9, sun: [0.55, 0.05, 0.8], hs: "#8a78a8", hg: "#3a3040", hi: 0.5, amb: 0.3, fog: "#9a6a7a", stars: 0.25 },
  { u: 0.38, top: "#050a1c", mid: "#0e1a3a", low: "#1c2848", sunCol: "#8aa0d8", sunI: 0.5, sun: [-0.4, 0.55, 0.7], hs: "#3a4a78", hg: "#14181e", hi: 0.5, amb: 0.34, fog: "#141c32", stars: 1 },
  { u: 0.55, top: "#0e1630", mid: "#2a3a64", low: "#6a6a90", sunCol: "#a0a8d8", sunI: 0.45, sun: [-0.4, 0.5, 0.7], hs: "#5a6a98", hg: "#1c1c24", hi: 0.55, amb: 0.34, fog: "#4a5278", stars: 0.5 },
  { u: 0.68, top: "#3a5a98", mid: "#e8a080", low: "#ffd090", sunCol: "#ffc890", sunI: 1.8, sun: [-0.5, 0.18, 0.8], hs: "#f0d0b0", hg: "#7a6040", hi: 0.8, amb: 0.22, fog: "#f0c890", stars: 0 },
  { u: 0.82, top: "#3f7cc8", mid: "#a0cdf0", low: "#fff0d0", sunCol: "#fff0d0", sunI: 2.4, sun: [-0.4, 0.4, 0.8], hs: "#d0e8ff", hg: "#7a6a3a", hi: 0.95, amb: 0.2, fog: "#f6e6c4", stars: 0 },
  { u: 1.0, top: "#2a3070", mid: "#c8708a", low: "#ffa860", sunCol: "#ffa868", sunI: 1.1, sun: [0.5, 0.1, 0.8], hs: "#d89aa8", hg: "#4a3a3a", hi: 0.6, amb: 0.3, fog: "#d88a70", stars: 0.1 },
];
export type SkyNow = { top: string; mid: string; low: string; sunCol: THREE.Color; sunI: number; sun: V3; hs: THREE.Color; hg: THREE.Color; hi: number; amb: number; fog: THREE.Color; stars: number };
export const skyAt = (u: number): SkyNow => {
  const x = cl(u);
  let i = 0;
  while (i < KEYS.length - 2 && x > KEYS[i + 1].u) i++;
  const a = KEYS[i];
  const b = KEYS[i + 1];
  const k = cl((x - a.u) / (b.u - a.u));
  const sm = k * k * (3 - 2 * k);
  const c = (p: string, q: string) => lc(p, q, sm);
  return {
    top: "#" + c(a.top, b.top).getHexString(),
    mid: "#" + c(a.mid, b.mid).getHexString(),
    low: "#" + c(a.low, b.low).getHexString(),
    sunCol: c(a.sunCol, b.sunCol),
    sunI: mixn(a.sunI, b.sunI, sm),
    sun: [mixn(a.sun[0], b.sun[0], sm), mixn(a.sun[1], b.sun[1], sm), mixn(a.sun[2], b.sun[2], sm)],
    hs: c(a.hs, b.hs),
    hg: c(a.hg, b.hg),
    hi: mixn(a.hi, b.hi, sm),
    amb: mixn(a.amb, b.amb, sm),
    fog: c(a.fog, b.fog),
    stars: mixn(a.stars, b.stars, sm),
  };
};

// ------------------------------------------------------------------ geometry helpers
const paint = (g: THREE.BufferGeometry, color: string | THREE.Color, jitter = 0, seed = 0) => {
  const c = new THREE.Color(color);
  const p = g.attributes.position as THREE.BufferAttribute;
  const arr = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const j = jitter ? 1 + (hash2(p.getX(i) * 7.3 + seed, p.getY(i) * 5.1 + p.getZ(i) * 3.7) - 0.5) * jitter : 1;
    arr[i * 3] = c.r * j;
    arr[i * 3 + 1] = c.g * j;
    arr[i * 3 + 2] = c.b * j;
  }
  g.setAttribute("color", new THREE.BufferAttribute(arr, 3));
  return g;
};
const place = (g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
  if (rx || ry || rz) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)));
  g.translate(x, y, z);
  return g;
};
const finish = (parts: THREE.BufferGeometry[]) => {
  const flat = parts.map((g) => {
    const n = g.index ? g.toNonIndexed() : g;
    if (!n.attributes.uv) n.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n.attributes.position.count * 2), 2));
    return n;
  });
  const m = mergeGeometries(flat)!;
  m.computeVertexNormals();
  return m;
};
const B = (w: number, h: number, d: number, x: number, y: number, z: number, color: string, o: { rx?: number; ry?: number; rz?: number; j?: number; s?: number } = {}) =>
  paint(place(new THREE.BoxGeometry(w, h, d), x, y, z, o.rx, o.ry, o.rz), color, o.j ?? 0.12, o.s ?? 0);
const Cy = (rt: number, rb: number, h: number, x: number, y: number, z: number, color: string, o: { rx?: number; ry?: number; rz?: number; seg?: number; j?: number } = {}) =>
  paint(place(new THREE.CylinderGeometry(rt, rb, h, o.seg ?? 8), x, y, z, o.rx, o.ry, o.rz), color, o.j ?? 0.1);
const Sp = (r: number, x: number, y: number, z: number, color: string, o: { sx?: number; sy?: number; sz?: number; det?: number; j?: number; s?: number } = {}) => {
  const g = new THREE.IcosahedronGeometry(r, o.det ?? 1);
  g.scale(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1);
  return paint(place(g, x, y, z), color, o.j ?? 0.2, o.s ?? 0);
};

const vcMat = (rough = 0.92, flat = true) => <meshStandardMaterial vertexColors roughness={rough} metalness={0} flatShading={flat} />;

// ------------------------------------------------------------------ textures
const groundTex = () =>
  canvasTex(256, 256, (c) => {
    c.fillStyle = "#7f8f48";
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1800; i++) {
      const g = hash2(i, 9) < 0.75;
      c.fillStyle = g ? `hsl(${74 + hash2(i, 1) * 30}, ${30 + hash2(i, 2) * 26}%, ${26 + hash2(i, 3) * 22}%)` : `hsl(34, ${22 + hash2(i, 2) * 14}%, ${32 + hash2(i, 3) * 14}%)`;
      c.fillRect(hash2(i, 4) * 256, hash2(i, 5) * 256, 2, 3 + hash2(i, 6) * 7);
    }
  }, [90, 90]);
const laneTex = () =>
  canvasTex(256, 256, (c) => {
    c.fillStyle = "#b5946a";
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1600; i++) {
      c.fillStyle = `hsl(${28 + hash2(i, 1) * 10}, ${26 + hash2(i, 2) * 14}%, ${42 + hash2(i, 3) * 22}%)`;
      c.fillRect(hash2(i, 4) * 256, hash2(i, 5) * 256, 1 + hash2(i, 7) * 3, 1 + hash2(i, 8) * 2);
    }
    c.fillStyle = "rgba(80,56,34,0.28)";
    c.fillRect(0, 70, 256, 14);
    c.fillRect(0, 170, 256, 14);
  }, [60, 2]);
const plasterTex = (base: string, seed: number) =>
  canvasTex(256, 256, (c) => {
    c.fillStyle = base;
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) {
      c.fillStyle = hash2(i, seed) < 0.5 ? "rgba(255,240,210,0.07)" : "rgba(90,60,30,0.08)";
      const w = 4 + hash2(i, seed + 1) * 26;
      c.fillRect(hash2(i, seed + 2) * 256, hash2(i, seed + 3) * 256, w, 2 + hash2(i, seed + 4) * 10);
    }
    c.strokeStyle = "rgba(70,46,26,0.25)";
    for (let i = 0; i < 9; i++) {
      c.beginPath();
      let x = hash2(i, seed + 5) * 256;
      let y = hash2(i, seed + 6) * 256;
      c.moveTo(x, y);
      for (let s = 0; s < 6; s++) {
        x += (hash2(i * 9 + s, seed + 7) - 0.5) * 24;
        y += 6 + hash2(i * 9 + s, seed + 8) * 14;
        c.lineTo(x, y);
      }
      c.stroke();
    }
  }, [3, 1.4]);
export const carpetTex = () =>
  canvasTex(512, 512, (c) => {
    c.fillStyle = "#7a1e22";
    c.fillRect(0, 0, 512, 512);
    c.strokeStyle = "#e0b45a";
    c.lineWidth = 8;
    c.strokeRect(16, 16, 480, 480);
    c.strokeStyle = "#1d2c52";
    c.lineWidth = 22;
    c.strokeRect(46, 46, 420, 420);
    c.strokeStyle = "#e0b45a";
    c.lineWidth = 4;
    c.strokeRect(74, 74, 364, 364);
    // medallion
    c.save();
    c.translate(256, 256);
    for (let r = 0; r < 4; r++) {
      c.fillStyle = ["#e0b45a", "#1d2c52", "#b8442e", "#f0dca0"][r];
      c.beginPath();
      for (let a = 0; a < 8; a++) {
        const ang = (a / 8) * Math.PI * 2 + (r % 2) * 0.39;
        const rad = 120 - r * 26;
        c.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      }
      c.closePath();
      c.fill();
    }
    c.restore();
    for (let i = 0; i < 60; i++) {
      c.fillStyle = hash2(i, 3) < 0.5 ? "rgba(255,230,170,0.5)" : "rgba(30,10,10,0.35)";
      const a = (i / 60) * Math.PI * 2;
      c.fillRect(256 + Math.cos(a) * 170, 256 + Math.sin(a) * 170, 10, 10);
    }
    for (let i = 0; i < 1500; i++) {
      c.fillStyle = `rgba(${hash2(i, 5) < 0.5 ? "255,240,200" : "30,10,10"},0.05)`;
      c.fillRect(hash2(i, 1) * 512, hash2(i, 2) * 512, 3, 3);
    }
  });
export const curtainTex = () =>
  canvasTex(256, 512, (c) => {
    c.fillStyle = "#6a1428";
    c.fillRect(0, 0, 256, 512);
    for (let x = 0; x < 256; x += 16) {
      c.fillStyle = x % 32 ? "rgba(255,200,160,0.07)" : "rgba(0,0,0,0.14)";
      c.fillRect(x, 0, 8, 512);
    }
    c.strokeStyle = "#e6bd62";
    c.lineWidth = 10;
    c.strokeRect(6, 6, 244, 500);
    for (let r = 0; r < 6; r++) {
      c.fillStyle = r % 2 ? "#e6bd62" : "#2a8a7a";
      c.beginPath();
      const y = 70 + r * 66;
      c.moveTo(128, y - 26);
      c.lineTo(160, y);
      c.lineTo(128, y + 26);
      c.lineTo(96, y);
      c.closePath();
      c.fill();
    }
  });

// ------------------------------------------------------------------ sky, lights, fog, stars, moon
export const SebSky: React.FC<{ u: number }> = ({ u }) => {
  const s = skyAt(u);
  const sunPow = u > 0.2 && u < 0.64 ? 0.1 : 1;
  return (
    <>
      <GardenSky cols={{ top: s.top, mid: s.mid, low: s.low }} sun={s.sun} sunPower={sunPow} />
      <fog attach="fog" args={["#" + s.fog.getHexString(), 70, 620]} />
      <SebStars k={s.stars} />
      <mesh position={[-260, 360, -520]} scale={[1, 1, 1]}>
        <circleGeometry args={[20, 32]} />
        <meshBasicMaterial color="#f4f0dc" transparent opacity={cl((s.stars - 0.2) * 1.4)} fog={false} depthWrite={false} />
      </mesh>
    </>
  );
};
const SebStars: React.FC<{ k: number }> = ({ k }) => {
  const geo = useMemo(() => {
    const n = 420;
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const th = hash2(i, 1) * Math.PI * 2;
      const ph = Math.acos(0.06 + 0.94 * hash2(i, 2));
      a[i * 3] = 1000 * Math.sin(ph) * Math.cos(th);
      a[i * 3 + 1] = 1000 * Math.cos(ph);
      a[i * 3 + 2] = 1000 * Math.sin(ph) * Math.sin(th);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(a, 3));
    return g;
  }, []);
  return (
    <points geometry={geo}>
      <pointsMaterial color="#fff6e0" size={4} sizeAttenuation={false} transparent opacity={cl(k)} fog={false} depthWrite={false} />
    </points>
  );
};
export const SebLights: React.FC<{ u: number; boost?: number }> = ({ u, boost = 1 }) => {
  const s = skyAt(u);
  return (
    <>
      <directionalLight position={[s.sun[0] * 80, s.sun[1] * 80, s.sun[2] * 80]} intensity={s.sunI * boost} color={s.sunCol} />
      <hemisphereLight args={[s.hs, s.hg, s.hi * boost]} />
      <ambientLight intensity={s.amb} color="#b8c0d8" />
    </>
  );
};

// ------------------------------------------------------------------ ground, lane, grass, far hills
export const SebGround: React.FC = () => {
  const gt = useMemo(() => groundTex(), []);
  const lt = useMemo(() => laneTex(), []);
  const grass = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 2600; i++) {
      const x = -70 + hash2(i, 11) * 260;
      const z = hash2(i, 12) < 0.5 ? 2.4 + hash2(i, 13) * 26 : -2.8 + hash2(i, 14) * 1.2 - (hash2(i, 15) < 0.3 ? 0 : 0);
      if (z > -2.2 && z < 2.1) continue;
      if (x > 60 && x < 92 && z > -16 && z < 8) continue;
      if (x > 120) continue;
      const h = 0.18 + hash2(i, 16) * 0.32;
      const g = new THREE.ConeGeometry(0.035, h, 3);
      parts.push(paint(place(g, x, h / 2, z, (hash2(i, 17) - 0.5) * 0.3, hash2(i, 18) * 6, (hash2(i, 19) - 0.5) * 0.3), hash2(i, 20) < 0.85 ? "#6f8a3a" : "#a8a24a", 0.4, i));
    }
    // tiny wildflowers
    for (let i = 0; i < 160; i++) {
      const x = -60 + hash2(i, 31) * 200;
      const z = 2.6 + hash2(i, 32) * 14;
      if (x > 60 && x < 92) continue;
      parts.push(Sp(0.05, x, 0.25, z, ["#f4e8c8", "#f0c040", "#e07a8a"][i % 3], { det: 0, j: 0.1 }));
    }
    return finish(parts);
  }, []);
  const stones = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 90; i++) {
      const x = -60 + hash2(i, 41) * 200;
      const z = hash2(i, 42) < 0.5 ? 1.4 + hash2(i, 43) * 8 : -1.7 + hash2(i, 44) * 0.8;
      if (x > 60 && x < 92 && z > -16 && z < 8) continue;
      const r = 0.07 + hash2(i, 45) * 0.16;
      parts.push(Sp(r, x, r * 0.5, z, "#9a9288", { sy: 0.6, det: 0, j: 0.3 }));
    }
    return finish(parts);
  }, []);
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[40, -0.01, -20]}>
        <planeGeometry args={[900, 700]} />
        <meshStandardMaterial map={gt} roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[50, 0.012, 0.4]}>
        <planeGeometry args={[300, 4]} />
        <meshStandardMaterial map={lt} roughness={1} />
      </mesh>
      <mesh geometry={grass}>{vcMat(1, false)}</mesh>
      <mesh geometry={stones}>{vcMat(1)}</mesh>
    </>
  );
};
export const FarHills: React.FC = () => {
  const geo = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2;
      const rad = 330 + hash2(i, 2) * 70;
      const x = 70 + Math.cos(a) * rad;
      const z = -20 + Math.sin(a) * rad;
      const s = 38 + hash2(i, 3) * 40;
      parts.push(Sp(1, x, 0, z, hash2(i, 5) < 0.5 ? "#6f8a5a" : "#7c8f6c", { sx: s * 1.5, sy: s * 0.6, sz: s, det: 2, j: 0.12, s: i }));
    }
    return finish(parts);
  }, []);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial vertexColors roughness={1} />
    </mesh>
  );
};

// ------------------------------------------------------------------ stone wall
export const StoneWall: React.FC<{ x0: number; x1: number; z: number; h?: number }> = ({ x0, x1, z, h = SEB.WALL_H }) => {
  const geo = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    const courses = 4;
    const ch = h / courses;
    for (let c = 0; c < courses; c++) {
      let x = x0 + (c % 2) * 0.3;
      let i = 0;
      while (x < x1) {
        const w = 0.45 + hash2(c * 999 + i, 3) * 0.4;
        const hh = ch * (0.9 + hash2(c * 999 + i, 4) * 0.22);
        const grey = 0.72 + hash2(c * 999 + i, 5) * 0.32;
        const warm = hash2(c * 999 + i, 6) < 0.4;
        const col = warm ? new THREE.Color(0.78 * grey, 0.68 * grey, 0.54 * grey) : new THREE.Color(0.66 * grey, 0.64 * grey, 0.6 * grey);
        parts.push(B(w - 0.03, hh, 0.62 + hash2(c * 999 + i, 7) * 0.12, x + w / 2, c * ch + hh / 2, z + (hash2(c * 999 + i, 8) - 0.5) * 0.06, "#" + col.getHexString(), { ry: (hash2(c * 999 + i, 9) - 0.5) * 0.07, j: 0.18, s: i }));
        x += w;
        i++;
      }
    }
    // cap stones with moss
    let x = x0;
    let i = 0;
    while (x < x1) {
      const w = 0.6 + hash2(i, 70) * 0.5;
      parts.push(B(w - 0.04, 0.16, 0.74, x + w / 2, h + 0.06, z, hash2(i, 71) < 0.3 ? "#8a9a68" : "#a8a094", { ry: (hash2(i, 72) - 0.5) * 0.05, j: 0.2, s: i }));
      x += w;
      i++;
    }
    return finish(parts);
  }, [x0, x1, z, h]);
  return <mesh geometry={geo}>{vcMat(1)}</mesh>;
};

// ------------------------------------------------------------------ apple trees
const treeGeo = (seed: number, fruit: number, ripe: number) => {
  const parts: THREE.BufferGeometry[] = [];
  parts.push(Cy(0.13, 0.22, 1.7, 0, 0.85, 0, "#5c4230", { seg: 7, j: 0.2 }));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + hash2(seed, i) * 0.8;
    parts.push(Cy(0.04, 0.09, 1.3, Math.cos(a) * 0.5, 1.9, Math.sin(a) * 0.5, "#5c4230", { rx: Math.sin(a) * 0.55, rz: -Math.cos(a) * 0.55, seg: 5 }));
  }
  const greens = ["#4a7a30", "#5a8a36", "#3f6e2c", "#6a9a3c"];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + hash2(seed, 20 + i);
    const rad = i === 0 ? 0 : 0.9 + hash2(seed, 30 + i) * 0.55;
    const r = 0.85 + hash2(seed, 40 + i) * 0.5;
    parts.push(Sp(r, Math.cos(a) * rad, 2.55 + hash2(seed, 50 + i) * 0.7, Math.sin(a) * rad, greens[i % 4], { sy: 0.82, j: 0.3, s: seed + i }));
  }
  const apples = ["#c0281c", "#d03a22", "#c8602a", "#b8201c", "#d8b040"];
  for (let i = 0; i < fruit; i++) {
    const a = hash2(seed, 60 + i) * Math.PI * 2;
    const rad = 0.8 + hash2(seed, 80 + i) * 1.25;
    const y = 1.85 + hash2(seed, 100 + i) * 1.25;
    parts.push(Sp(0.1, Math.cos(a) * rad, y, Math.sin(a) * rad, hash2(seed, 120 + i) < ripe ? apples[i % 4] : "#9aa83a", { det: 1, j: 0.12 }));
  }
  return finish(parts);
};
const useTree = (seed: number, fruit = 28, ripe = 0.85) => useMemo(() => treeGeo(seed, fruit, ripe), [seed, fruit, ripe]);

/** Rows of apple trees behind the wall, a slight breeze in the canopies. */
export const Orchard: React.FC<{ t: number; ripe?: number; rows?: number }> = ({ t, ripe = 0.85, rows = 5 }) => {
  const a = useTree(1, 30, ripe);
  const b = useTree(2, 26, ripe);
  const c = useTree(3, 34, ripe);
  const trees = useMemo(() => {
    const out: { x: number; z: number; s: number; r: number; g: number }[] = [];
    for (let row = 0; row < rows; row++) {
      for (let k = 0; k < 17; k++) {
        const x = -46 + k * 5.4 + (row % 2) * 2.7 + (hash2(row, k) - 0.5) * 1.1;
        if (x > 40) continue;
        out.push({ x, z: -7 - row * 5 + (hash2(k, row + 3) - 0.5) * 1.2, s: 0.95 + hash2(row + 5, k) * 0.3, r: hash2(k, row + 9) * 6, g: (row * 7 + k) % 3 });
      }
    }
    return out;
  }, [rows]);
  const geos = [a, b, c];
  return (
    <>
      {trees.map((tr, i) => (
        <mesh key={i} geometry={geos[tr.g]} position={[tr.x, 0, tr.z]} scale={tr.s} rotation={[0, tr.r, Math.sin(t * 1.1 + i) * 0.012]}>
          {vcMat(0.95)}
        </mesh>
      ))}
      <Limb t={t} ripe={ripe} />
    </>
  );
};

/** The big limb that leans over the wall (apples hang at its tip, at the lane side): the apple that falls to Thabit. */
export const Limb: React.FC<{ t: number; ripe?: number }> = ({ t, ripe = 0.9 }) => {
  const geo = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    // trunk of its tree behind the wall
    parts.push(Cy(0.17, 0.26, 2.2, -1.2, 1.1, -5.6, "#5c4230", { seg: 8, j: 0.2 }));
    // limb: three segments curving over the wall towards the lane
    parts.push(Cy(0.1, 0.16, 1.9, -1.1, 2.35, -4.7, "#5c4230", { rx: 0.95, rz: -0.08, seg: 7 }));
    parts.push(Cy(0.07, 0.1, 1.6, -0.8, 2.7, -3.5, "#5c4230", { rx: 1.2, rz: -0.12, seg: 6 }));
    parts.push(Cy(0.04, 0.07, 1.3, -0.45, 2.7, -2.3, "#5c4230", { rx: 1.4, rz: -0.18, seg: 6 }));
    const greens = ["#4a7a30", "#5a8a36", "#3f6e2c", "#6a9a3c"];
    for (let i = 0; i < 10; i++) {
      const k = hash2(i, 5);
      parts.push(Sp(0.45 + hash2(i, 6) * 0.35, -1.1 + k * 0.9 + (hash2(i, 7) - 0.5) * 0.9, 2.6 + (hash2(i, 8) - 0.3) * 0.8, -5 + k * 3.4 + (hash2(i, 9) - 0.5) * 0.7, greens[i % 4], { sy: 0.7, j: 0.3, s: i }));
    }
    parts.push(Sp(1.3, -1.4, 3.2, -6.4, "#4a7a30", { sy: 0.8, j: 0.3 }));
    parts.push(Sp(1.1, -2.2, 2.8, -5.4, "#5a8a36", { sy: 0.8, j: 0.3 }));
    for (let i = 0; i < 7; i++) {
      const k = hash2(i, 12);
      const x = -0.9 + k * 0.9;
      parts.push(Cy(0.012, 0.012, 0.16, x, 2.74 - k * 0.1, -3.6 + k * 1.7, "#4a3a22", { seg: 3 }));
      parts.push(Sp(0.115, x, 2.58 - k * 0.1 - (i % 3) * 0.07, -3.6 + k * 1.7, hash2(i, 13) < ripe ? ["#c0281c", "#d03a22", "#c8602a"][i % 3] : "#9aa83a", { det: 1, j: 0.12 }));
    }
    return finish(parts);
  }, [ripe]);
  return (
    <mesh geometry={geo} rotation={[0, 0, Math.sin(t * 1.3) * 0.004]}>
      {vcMat(0.95)}
    </mesh>
  );
};

/** A single apple (whole or with a bite) at a world point; `y` lifts it, `s` scales it. */
export const Apple3D: React.FC<{ at: V3; s?: number; bite?: boolean; rot?: number }> = ({ at, s = 1, bite = false, rot = 0 }) => (
  <group position={at} scale={s} rotation={[0.3, rot, 0.2]}>
    <mesh position={[0, 0.08, 0]} scale={[1, 0.92, 1]}>
      <sphereGeometry args={[0.08, 16, 12]} />
      <meshStandardMaterial color="#c0281c" roughness={0.45} />
    </mesh>
    {bite && (
      <mesh position={[0.05, 0.1, 0.045]}>
        <sphereGeometry args={[0.036, 10, 8]} />
        <meshStandardMaterial color="#f0e2a8" roughness={0.8} />
      </mesh>
    )}
    <mesh position={[0, 0.17, 0]} rotation={[0, 0, 0.3]}>
      <cylinderGeometry args={[0.004, 0.004, 0.04, 4]} />
      <meshStandardMaterial color="#4a3a22" />
    </mesh>
  </group>
);

// ------------------------------------------------------------------ distant orchards + road trees (the journey)
export const RoadSide: React.FC<{ t: number }> = ({ t }) => {
  const a = useTree(4, 10, 0.8);
  const spots = useMemo(() => {
    const o: { x: number; z: number; s: number }[] = [];
    for (let i = 0; i < 22; i++) {
      const x = 40 + i * 4.2 + hash2(i, 51) * 2;
      if (x > 62 && x < 92) continue;
      if (x > 120) continue;
      o.push({ x, z: (hash2(i, 52) < 0.5 ? -9 : 11) - hash2(i, 53) * 6, s: 0.9 + hash2(i, 54) * 0.5 });
    }
    return o;
  }, []);
  return (
    <>
      {spots.map((p, i) => (
        <mesh key={i} geometry={a} position={[p.x, 0, p.z]} scale={p.s} rotation={[0, i * 1.3, Math.sin(t + i) * 0.01]}>
          {vcMat(0.95)}
        </mesh>
      ))}
    </>
  );
};

// ------------------------------------------------------------------ the owner's house + yard
export const OwnerHouse: React.FC<{ t: number; lit: number; dawn?: number }> = ({ t, lit, dawn = 0 }) => {
  const [hx, , hz] = SEB.HOUSE;
  const wallT = useMemo(() => plasterTex("#c9a878", 5), []);
  const yardT = useMemo(() => laneTex(), []);
  const geo = useMemo(() => {
    const p: THREE.BufferGeometry[] = [];
    const wood = "#5a3a22";
    // roof slab + parapet + beam ends
    p.push(B(8.4, 0.3, 5.0, hx, 3.1, hz - 0.2, "#8a6a48", { j: 0.12 }));
    p.push(B(8.4, 0.28, 0.2, hx, 3.38, hz + 2.1, "#c2a070", { j: 0.1 }));
    p.push(B(8.4, 0.28, 0.2, hx, 3.38, hz - 2.5, "#c2a070", { j: 0.1 }));
    for (let i = 0; i < 9; i++) p.push(Cy(0.09, 0.09, 0.5, hx - 4 + i * 1, 3.1, hz + 2.55, wood, { rx: Math.PI / 2, seg: 6 }));
    // verandah platform (raised) + posts + beam
    p.push(B(8.4, 0.42, 1.9, hx, 0.21, hz + 3.0, "#a88a5e", { j: 0.14 }));
    for (const dx of [-3.6, 3.6]) p.push(Cy(0.09, 0.11, 2.45, hx + dx, 1.62, hz + 3.75, wood, { seg: 6 }));
    p.push(B(8.2, 0.24, 0.26, hx, 2.9, hz + 3.75, "#4a2e1a", { j: 0.12 }));
    p.push(B(8.4, 0.2, 2.1, hx, 3.0, hz + 3.0, "#8a6a48", { j: 0.12 }));
    // door (carved panels + studs + lintel)
    p.push(B(1.3, 2.25, 0.16, hx, 1.55, hz + 2.1, "#3a2414", { j: 0.1 }));
    for (const [dx, dy] of [[-0.3, 2.1], [0.3, 2.1], [-0.3, 1.2], [0.3, 1.2]]) p.push(B(0.46, 0.7, 0.06, hx + dx, dy, hz + 2.2, "#5a3a20", { j: 0.18 }));
    for (let i = 0; i < 9; i++) p.push(Sp(0.03, hx - 0.55 + (i % 3) * 0.55, 1.0 + Math.floor(i / 3) * 0.55, hz + 2.26, "#c8a040", { det: 0, j: 0.1 }));
    p.push(B(1.8, 0.22, 0.22, hx, 2.78, hz + 2.1, "#2e1c10", { j: 0.1 }));
    // two shuttered windows
    for (const dx of [-2.7, 2.7]) {
      p.push(B(1.0, 1.1, 0.12, hx + dx, 1.9, hz + 2.1, "#3a2414", { j: 0.1 }));
      p.push(B(0.42, 0.9, 0.05, hx + dx - 0.5, 1.9, hz + 2.28, "#5a3a20", { ry: -0.9, j: 0.15 }));
      p.push(B(0.42, 0.9, 0.05, hx + dx + 0.5, 1.9, hz + 2.28, "#5a3a20", { ry: 0.9, j: 0.15 }));
    }
    // charpai (string bed) for the owner, standing on the verandah platform (top y 0.42)
    const cx = SEB.OWNER_SEAT[0];
    const cz = SEB.OWNER_SEAT[2];
    p.push(B(2.0, 0.07, 1.15, cx, 0.8, cz, "#6a4a2a", { j: 0.1 }));
    for (const sx of [-0.92, 0.92]) for (const sz of [-0.5, 0.5]) p.push(B(0.09, 0.38, 0.09, cx + sx, 0.61, cz + sz, "#5a3a22", { j: 0.1 }));
    for (let i = 0; i < 9; i++) p.push(B(1.92, 0.012, 0.025, cx, 0.84, cz - 0.5 + i * 0.125, "#d8c8a0", { j: 0.1 }));
    // clay pots, firewood, hay
    for (const [dx, dz, r] of [[-3.1, 4.5, 0.32], [3.3, 4.4, 0.27]]) {
      p.push(Sp(r, hx + dx, r * 1.05 + 0.42, hz + dz, "#b0683c", { sy: 1.1, j: 0.2 }));
      p.push(Cy(r * 0.5, r * 0.7, r * 0.5, hx + dx, r * 2.1 + 0.42, hz + dz, "#b0683c", { seg: 10 }));
      p.push(Cy(r * 0.62, r * 0.55, r * 0.14, hx + dx, r * 2.42 + 0.42, hz + dz, "#8a4a28", { seg: 10 }));
    }
    for (let i = 0; i < 12; i++) p.push(Cy(0.07, 0.07, 1.4, hx + 3.6 + (i % 4) * 0.15, 0.1 + Math.floor(i / 4) * 0.15 + 0.42, hz + 4.2 + (i % 2) * 0.1, "#6a4a2a", { rx: Math.PI / 2, rz: 0.1 * (i % 3), seg: 6 }));
    return finish(p);
  }, [hx, hz]);
  const yardWall = useMemo(() => {
    const p: THREE.BufferGeometry[] = [];
    for (const side of [-1, 1]) for (let i = 0; i < 9; i++) p.push(B(1.1, 1.1 + hash2(i, side + 3) * 0.1, 0.5, hx + side * (3.6 + i * 1.15), 0.55 + 0.4, hz + 9.0, "#b89868", { j: 0.2, s: i }));
    // side walls
    for (let i = 0; i < 12; i++) for (const side of [-1, 1]) p.push(B(0.5, 1.1, 1.15, hx + side * 14, 0.95, hz - 2.4 + i * 1.15, "#b89868", { j: 0.2, s: i }));
    // gate posts
    for (const side of [-1, 1]) p.push(B(0.42, 1.8, 0.42, hx + side * 2.9, 1.3, hz + 9.0, "#5a3a22", { j: 0.12 }));
    return finish(p);
  }, [hx, hz]);
  const lanternPos: V3 = [hx - 1.2, 2.55, hz + 3.72];
  const glow = lit;
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[hx, 0.02, hz + 4]}>
        <planeGeometry args={[27, 18]} />
        <meshStandardMaterial map={yardT} roughness={1} color="#d8c4a0" />
      </mesh>
      {/* the plastered body of the house */}
      <mesh position={[hx, 1.55, hz - 0.2]}>
        <boxGeometry args={[8.2, 3.1, 4.2]} />
        <meshStandardMaterial map={wallT} roughness={1} />
      </mesh>
      <mesh geometry={geo}>{vcMat(0.95)}</mesh>
      <mesh geometry={yardWall}>{vcMat(1)}</mesh>
      {/* window glass + the door crack glow */}
      {[-2.7, 2.7].map((dx) => (
        <mesh key={dx} position={[hx + dx, 1.9, hz + 2.17]}>
          <planeGeometry args={[0.72, 0.9]} />
          <meshBasicMaterial color={lc("#1a2230", "#ffc070", glow)} toneMapped={false} />
        </mesh>
      ))}
      <group position={lanternPos}>
        <mesh>
          <cylinderGeometry args={[0.09, 0.11, 0.26, 8]} />
          <meshBasicMaterial color={lc("#403020", "#ffd080", glow)} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.17, 0]}>
          <coneGeometry args={[0.12, 0.1, 8]} />
          <meshStandardMaterial color="#2a1c10" />
        </mesh>
        <pointLight color="#ffb060" intensity={(3.2 * glow) * (0.92 + 0.08 * Math.sin(t * 9))} distance={11} decay={2} />
      </group>
      <pointLight position={[hx + 1.5, 2.4, hz + 4]} color="#ffb870" intensity={2.0 * glow} distance={9} decay={2} />
      {/* two apple trees in the yard */}
      <YardTree t={t} x={hx + 8.5} z={hz + 1.5} seed={5} />
      <YardTree t={t} x={hx - 9} z={hz + 5} seed={6} />
    </>
  );
};
const YardTree: React.FC<{ t: number; x: number; z: number; seed: number }> = ({ t, x, z, seed }) => {
  const g = useTree(seed, 24, 0.9);
  return (
    <mesh geometry={g} position={[x, 0, z]} scale={1.35} rotation={[0, seed, Math.sin(t * 1.2 + seed) * 0.01]}>
      {vcMat(0.95)}
    </mesh>
  );
};

// ------------------------------------------------------------------ the hujra: a small lamp-lit room
export const Hujra: React.FC<{ t: number; part?: number }> = ({ t, part = 0 }) => {
  const [hx, , hz] = SEB.HUJRA;
  const cpt = useMemo(() => carpetTex(), []);
  const curT = useMemo(() => curtainTex(), []);
  const wallT = useMemo(() => plasterTex("#d8c4a0", 8), []);
  const room = useMemo(() => {
    const p: THREE.BufferGeometry[] = [];
    const wood = "#4a2e1a";
    // ceiling beams + low skirting + niche frame + window frame
    for (let i = 0; i < 6; i++) p.push(B(5.2, 0.16, 0.18, hx, 2.55, hz - 1.5 + i * 0.7, wood, { j: 0.12 }));
    p.push(B(5.0, 0.12, 0.05, hx, 0.06, hz - 1.78, "#6a4a2a"));
    // door frame in the back wall (doorway 1.15 x 2.15)
    p.push(B(0.16, 2.3, 0.2, hx - 0.66, 1.15, hz - 1.74, wood));
    p.push(B(0.16, 2.3, 0.2, hx + 0.66, 1.15, hz - 1.74, wood));
    p.push(B(1.5, 0.18, 0.22, hx, 2.3, hz - 1.74, wood));
    // taq niche in the left wall (recess frame) + shelf for the diya
    p.push(B(0.14, 0.8, 0.8, hx - 2.5, 1.0, hz - 1.2, "#4a2e1a"));
    p.push(B(0.5, 0.06, 0.46, hx - 2.34, 0.92, hz - 1.2, "#6a4a2a"));
    // window in the right wall
    p.push(B(0.12, 1.0, 0.08, hx + 2.46, 1.7, hz + 0.4, wood));
    p.push(B(0.12, 0.08, 0.9, hx + 2.46, 1.2, hz + 0.4, wood));
    p.push(B(0.12, 0.08, 0.9, hx + 2.46, 2.2, hz + 0.4, wood));
    // takiya (bolster), copper jug + plate, rehal
    p.push(Cy(0.17, 0.17, 1.0, hx + 1.6, 0.2, hz - 1.0, "#b8442e", { rz: Math.PI / 2, seg: 10, j: 0.12 }));
    p.push(Cy(0.11, 0.15, 0.34, hx - 1.8, 0.17, hz + 0.9, "#b8723a", { seg: 10, j: 0.12 }));
    p.push(Cy(0.3, 0.3, 0.03, hx - 1.4, 0.02, hz + 0.9, "#c88a48", { seg: 14 }));
    return finish(p);
  }, [hx, hz]);
  const flick = 0.9 + 0.08 * Math.sin(t * 11) + 0.05 * Math.sin(t * 17.3);
  return (
    <>
      {/* room box (inside faces) */}
      <mesh position={[hx, 1.35, hz]}>
        <boxGeometry args={[5.0, 2.7, 3.6]} />
        <meshStandardMaterial map={wallT} side={THREE.BackSide} roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[hx, 0.01, hz]}>
        <planeGeometry args={[4.4, 3.2]} />
        <meshStandardMaterial map={cpt} roughness={1} />
      </mesh>
      <mesh geometry={room}>{vcMat(0.95)}</mesh>
      {/* the curtain in the doorway (soft sway; opens by `part` 0..1 to the left) */}
      <Curtain t={t} part={part} map={curT} x={hx} z={hz - 1.66} />
      {/* behind the doorway: a warm dim glow so the opening is not a black hole */}
      <mesh position={[hx, 1.1, hz - 2.4]}>
        <planeGeometry args={[1.4, 2.3]} />
        <meshBasicMaterial color={lc("#1a0e0c", "#a05a30", part * 0.9 + 0.1)} toneMapped={false} />
      </mesh>
      <pointLight position={[hx, 1.3, hz - 2.2]} color="#ff9a50" intensity={1.6 * part} distance={5} decay={2} />
      {/* the window: night through it */}
      <mesh position={[hx + 2.46, 1.7, hz + 0.4]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[0.86, 0.92]} />
        <meshBasicMaterial color="#0c1838" toneMapped={false} />
      </mesh>
      {/* the diya in the niche: flame + the room's light */}
      <group position={[hx - 2.34, 0.95, hz - 1.2]}>
        <mesh scale={[1, 0.9, 1]}>
          <sphereGeometry args={[0.07, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
          <meshStandardMaterial color="#b8723a" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0.1 * flick, 0]} scale={[0.55, 1.5 * flick, 0.55]}>
          <sphereGeometry args={[0.05, 10, 8]} />
          <meshBasicMaterial color="#ffd890" toneMapped={false} />
        </mesh>
        <pointLight position={[0.2, 0.3, 0.1]} color="#ffa850" intensity={4.2 * flick} distance={7.5} decay={1.6} />
      </group>
      <pointLight position={[hx + 0.4, 1.9, hz + 0.6]} color="#ff9a60" intensity={0.9 * flick} distance={6} decay={2} />
    </>
  );
};
const Curtain: React.FC<{ t: number; part: number; map: THREE.Texture; x: number; z: number }> = ({ t, part, map, x, z }) => {
  const geo = useMemo(() => new THREE.PlaneGeometry(1.2, 2.2, 24, 8), []);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const base = useMemo(() => Float32Array.from(pos.array as Float32Array), [pos]);
  for (let i = 0; i < pos.count; i++) {
    const bx = base[i * 3];
    const by = base[i * 3 + 1];
    // sideways gather towards the left edge when `part` > 0, soft folds + a gentle sway
    const gather = part * (bx + 0.6) * 0.88;
    pos.setX(i, bx - gather);
    pos.setZ(i, 0.06 * Math.sin(bx * 22 + t * 0.9) * (1 - part * 0.5) + 0.04 * Math.sin(by * 2.4 + t * 1.3) * (0.4 + part) + part * 0.1 * Math.sin((bx + 0.6) * 14));
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return (
    <mesh geometry={geo} position={[x, 1.15, z]}>
      <meshStandardMaterial map={map} roughness={0.9} side={THREE.DoubleSide} />
    </mesh>
  );
};

// ------------------------------------------------------------------ small life
/** Drifting leaves / petals in the air near a point (x, y, z centre) for foreground parallax. */
export const Leaves: React.FC<{ t: number; at: V3; n?: number; spread?: number; color?: string }> = ({ t, at, n = 14, spread = 5, color = "#8aa43a" }) => (
  <>
    {Array.from({ length: n }, (_, i) => {
      const ph = hash2(i, 61) * 20;
      const x = at[0] + (hash2(i, 62) - 0.5) * spread + Math.sin(t * 0.6 + ph) * 0.8 + t * 0.35;
      const y = at[1] + 1.5 + hash2(i, 63) * 2.4 - ((t * (0.25 + hash2(i, 64) * 0.2) + ph) % 3.2);
      const z = at[2] + (hash2(i, 65) - 0.5) * spread * 0.7;
      return (
        <mesh key={i} position={[((x - at[0] + spread / 2) % spread) + at[0] - spread / 2, Math.max(0.05, y), z]} rotation={[t * 1.3 + i, t * 0.9 + i, 0]}>
          <planeGeometry args={[0.07, 0.04]} />
          <meshBasicMaterial color={color} side={THREE.DoubleSide} />
        </mesh>
      );
    })}
  </>
);
