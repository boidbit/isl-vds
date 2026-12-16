// Chhat3D: hybrid-3D sets for tapakti-chhat (Basra, 8th century: the man whose ceiling dripped neighbour's dirty water
// for twenty years). New look (LOOKS-LOG), two places far apart (the world swaps place, the camera never sees two):
//  - Kamra: a mud-brick room: beaten-earth floor, palm-trunk beams under a reed-mat ceiling with a dark leak stain and a
//    hole where a dirty drop forms, hangs, falls and rings in a clay matka; a lattice window with a wooden shutter, a low
//    door with a cloth curtain and the lane outside, a trunk, a surahi, a shelf of bowls, a rolled quilt, an oil lamp;
//    Sleeper3D (the sick man from behind: quilt, cap, a hand that lifts) lies on a reed mat when `sleeper` is set.
//    Light by `night` (moon blue + lamp) / `dawn` (gold rays through the window) / neither (pale morning).
//  - Gali: the lane at dawn: mud houses, a neighbour's upper storey jutting over his low roof with a clay spout that
//    sends dirty water onto a black patch, an open drain, hanging cloth, jars, a well with a bucket on a pulley, palms.
// Driven by t (seconds) and plain numbers only; no Math.random. Nothing depicts Allah, angels or a Prophet.

import React from "react";
import * as THREE from "three";
import { canvasTex, hash2, type V3 } from "./World3D";
import { Atmosphere, Dust3D, Shafts3D, mixLight, type Light } from "./Feel3D";

const H = (i: number, k = 0) => hash2(i * 1.37 + k * 7.13, k * 3.31 + i * 0.71);

// ------------------------------------------------------------------ lights
export const NIGHT_MOON: Light = {
  top: "#070b1e",
  mid: "#121c3e",
  low: "#26305a",
  sun: [-0.5, 0.55, 0.6],
  sunCol: "#8fa8ec",
  sunI: 1.0,
  amb: "#3c4c82",
  ambI: 0.8,
  fog: "#10162c",
  near: 14,
  far: 120,
  stars: 1,
};
export const DAWN_GOLD: Light = {
  top: "#34488a",
  mid: "#cf9a86",
  low: "#ffd29c",
  sun: [0.92, 0.26, -0.12],
  sunCol: "#ffc888",
  sunI: 2.5,
  amb: "#b8a8b8",
  ambI: 0.8,
  fog: "#e8c4a0",
  near: 20,
  far: 220,
  stars: 0.05,
};
export const MORNING_PALE: Light = {
  top: "#4a78c4",
  mid: "#b8d0ea",
  low: "#f4ead8",
  sun: [0.78, 0.55, 0.2],
  sunCol: "#fff0d8",
  sunI: 2.3,
  amb: "#d4d8e6",
  ambI: 1.0,
  fog: "#ece0cc",
  near: 20,
  far: 220,
  stars: 0,
};
/** 1 = night, 0 = day; `dawn` pulls toward the gold of sunrise */
export const kamraLight = (night: number, dawn: number): Light => {
  const base = mixLight(MORNING_PALE, NIGHT_MOON, Math.max(0, Math.min(1, night)));
  const L = mixLight(base, DAWN_GOLD, Math.max(0, Math.min(1, dawn)) * (1 - night * 0.5));
  // indoors by day: the mud room is shaded, so less ambient and sun than the open lane (no washed-out frames)
  const day = 1 - Math.max(0, Math.min(1, night));
  return { ...L, ambI: L.ambI * (1 - 0.35 * day), sunI: L.sunI * (1 - 0.3 * day) };
};

// ------------------------------------------------------------------ textures
const baseCache: Record<string, THREE.Texture> = {};
const texCache: Record<string, THREE.Texture> = {};
const tex = (key: string, rep: [number, number], make: () => THREE.Texture) => {
  const base = (baseCache[key] ??= make());
  const k = `${key}:${rep[0]}x${rep[1]}`;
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
    c.fillStyle = "#b39870";
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1500; i++) {
      c.fillStyle = `rgba(${H(i, 4) > 0.5 ? "230,210,170" : "96,70,44"},${0.05 + H(i, 5) * 0.09})`;
      c.beginPath();
      c.arc(H(i, 1) * 256, H(i, 2) * 256, 1 + H(i, 3) * 10, 0, Math.PI * 2);
      c.fill();
    }
    c.strokeStyle = "rgba(150,120,70,0.5)"; // chopped straw in the plaster
    c.lineWidth = 1.2;
    for (let i = 0; i < 90; i++) {
      const x = H(i, 6) * 256, y = H(i, 7) * 256, a = H(i, 8) * 6.28;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9);
      c.stroke();
    }
    c.strokeStyle = "rgba(70,50,30,0.35)"; // hairline cracks
    c.lineWidth = 1.5;
    for (let i = 0; i < 5; i++) {
      let x = H(i, 11) * 256, y = H(i, 12) * 120;
      c.beginPath();
      c.moveTo(x, y);
      for (let k = 0; k < 7; k++) {
        x += (H(i * 9 + k, 13) - 0.5) * 22;
        y += 12 + H(i * 9 + k, 14) * 14;
        c.lineTo(x, y);
      }
      c.stroke();
    }
  });
const earthTex = () =>
  canvasTex(256, 256, (c) => {
    c.fillStyle = "#8a6c4a";
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) {
      const v = H(i, 3);
      c.fillStyle = v < 0.5 ? "rgba(60,44,28,0.28)" : v < 0.85 ? "rgba(214,184,140,0.28)" : "rgba(110,80,50,0.35)";
      c.fillRect(H(i, 1) * 256, H(i, 2) * 256, 1 + v * 4, 1 + v * 3);
    }
  });
const reedTex = () =>
  canvasTex(256, 256, (c) => {
    c.fillStyle = "#6a5230";
    c.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 5) {
      c.fillStyle = `rgb(${92 + H(x, 1) * 22},${70 + H(x, 2) * 16},${42 + H(x, 3) * 10})`;
      c.fillRect(x, 0, 4, 256);
    }
    c.fillStyle = "rgba(40,26,12,0.5)";
    for (let y = 0; y < 256; y += 64) c.fillRect(0, y, 256, 3); // cross-binding cords
  });
const barkTex = () =>
  canvasTex(128, 256, (c) => {
    c.fillStyle = "#6a4a2c";
    c.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 420; i++) {
      c.fillStyle = `rgba(${H(i, 4) > 0.5 ? "40,26,14" : "150,112,70"},${0.2 + H(i, 5) * 0.3})`;
      c.fillRect(H(i, 1) * 128, H(i, 2) * 256, 2 + H(i, 3) * 8, 1 + H(i, 6) * 3);
    }
  });
const chatTex = () =>
  canvasTex(128, 256, (c) => {
    c.fillStyle = "#c8a468";
    c.fillRect(0, 0, 128, 256);
    for (let x = 0; x < 128; x += 8) {
      c.fillStyle = x % 16 ? "#b88c4c" : "#d8b878";
      c.fillRect(x, 0, 7, 256);
    }
    c.fillStyle = "rgba(60,40,20,0.35)";
    for (let y = 0; y < 256; y += 16) c.fillRect(0, y, 128, 2);
  });
const quiltTex = () =>
  canvasTex(256, 256, (c) => {
    const cols = ["#7a3a32", "#3a5a7a", "#a8843e", "#4a6a4a", "#8a5a7a"];
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++) {
        c.fillStyle = cols[(x * 3 + y * 2) % cols.length];
        c.fillRect(x * 64, y * 64, 64, 64);
        c.strokeStyle = "rgba(240,224,190,0.5)";
        c.lineWidth = 2;
        c.setLineDash([6, 5]);
        c.strokeRect(x * 64 + 4, y * 64 + 4, 56, 56);
        c.setLineDash([]);
      }
    for (let i = 0; i < 900; i++) {
      c.fillStyle = `rgba(0,0,0,${H(i, 2) * 0.12})`;
      c.fillRect(H(i, 3) * 256, H(i, 4) * 256, 2, 2);
    }
  });
const capTex = () =>
  canvasTex(128, 64, (c) => {
    c.fillStyle = "#e0d6bc";
    c.fillRect(0, 0, 128, 64);
    c.strokeStyle = "rgba(120,104,76,0.45)";
    c.lineWidth = 2;
    for (let x = 0; x < 128; x += 6) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x + 3, 64);
      c.stroke();
    }
    for (let y = 8; y < 64; y += 9) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(128, y);
      c.stroke();
    }
  });
const potTex = () =>
  canvasTex(64, 256, (c) => {
    c.fillStyle = "#b8643a";
    c.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 300; i++) {
      c.fillStyle = `rgba(${H(i, 4) > 0.5 ? "230,150,100" : "90,40,20"},${0.1 + H(i, 5) * 0.2})`;
      c.fillRect(H(i, 1) * 64, H(i, 2) * 256, 2 + H(i, 3) * 5, 1 + H(i, 6) * 3);
    }
    c.fillStyle = "rgba(60,26,12,0.5)"; // incised bands
    c.fillRect(0, 70, 64, 3);
    c.fillRect(0, 80, 64, 2);
    c.fillStyle = "rgba(34,20,12,0.55)"; // old wet-line stain from twenty years of dirty water
    c.fillRect(0, 150, 64, 40);
  });
/** soft round stain, darker in the middle, irregular edge */
const stainTex = () =>
  canvasTex(256, 256, (c) => {
    for (let i = 0; i < 9; i++) {
      const x = 128 + (H(i, 1) - 0.5) * 70, y = 128 + (H(i, 2) - 0.5) * 70, r = 55 + H(i, 3) * 50;
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "rgba(22,15,7,0.85)");
      g.addColorStop(0.6, "rgba(40,28,13,0.5)");
      g.addColorStop(1, "rgba(60,44,24,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, 256, 256);
    }
  });
const mouldTex = () =>
  canvasTex(128, 128, (c) => {
    for (let i = 0; i < 40; i++) {
      const x = H(i, 1) * 128, y = H(i, 2) * 128, r = 6 + H(i, 3) * 22;
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "rgba(28,40,22,0.6)");
      g.addColorStop(1, "rgba(28,40,22,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, 128, 128);
    }
  });
// ------------------------------------------------------------------ helpers
type Mat = { c: string; map?: THREE.Texture; r?: number; m?: number; e?: string; ei?: number; side?: THREE.Side };
const M: React.FC<{ m: Mat }> = ({ m }) => (
  <meshStandardMaterial
    color={m.c}
    map={m.map}
    roughness={m.r ?? 0.9}
    metalness={m.m ?? 0}
    emissive={m.e ?? "#000000"}
    emissiveIntensity={m.e ? (m.ei ?? 1) : 0}
    side={m.side}
  />
);
const Box: React.FC<{ p: V3; s: V3; m: Mat; rot?: V3; shadow?: boolean }> = ({ p, s, m, rot, shadow = true }) => (
  <mesh position={p} scale={s} rotation={rot} castShadow={shadow} receiveShadow>
    <boxGeometry args={[1, 1, 1]} />
    <M m={m} />
  </mesh>
);
const Cyl: React.FC<{ p: V3; r: number; r2?: number; h: number; m: Mat; rot?: V3; seg?: number }> = ({ p, r, r2, h, m, rot, seg = 14 }) => (
  <mesh position={p} rotation={rot} castShadow receiveShadow>
    <cylinderGeometry args={[r, r2 ?? r, h, seg]} />
    <M m={m} />
  </mesh>
);
const Ball: React.FC<{ p: V3; r: number; s?: V3; m: Mat; rot?: V3 }> = ({ p, r, s, m, rot }) => (
  <mesh position={p} scale={s} rotation={rot} castShadow>
    <sphereGeometry args={[r, 18, 14]} />
    <M m={m} />
  </mesh>
);
const wallM = (rep: [number, number] = [1.5, 1], c = "#ffffff"): Mat => ({ c, map: tex("mud", rep, mudTex), r: 1 });
const woodM: Mat = { c: "#6a4426", map: undefined, r: 0.75 };
const darkWood: Mat = { c: "#3e2814", r: 0.8 };

// ------------------------------------------------------------------ the clay matka (a lathe pot, water inside)
const POT_PROFILE: [number, number][] = [
  [0.001, 0],
  [0.12, 0.0],
  [0.18, 0.05],
  [0.225, 0.15],
  [0.245, 0.26],
  [0.225, 0.37],
  [0.165, 0.45],
  [0.12, 0.5],
  [0.125, 0.53],
  [0.15, 0.55],
  [0.145, 0.57],
];
const potR = (y: number) => {
  for (let i = 1; i < POT_PROFILE.length; i++) {
    const [r0, y0] = POT_PROFILE[i - 1], [r1, y1] = POT_PROFILE[i];
    if (y <= y1) return r0 + ((r1 - r0) * (y - y0)) / Math.max(1e-4, y1 - y0);
  }
  return 0.145;
};
export const POT_H = 0.57;
/** water level (metres above the pot's base) for fill 0..1 */
export const waterY = (fill: number) => 0.12 + 0.36 * Math.max(0, Math.min(1, fill));
const geoCache: Record<string, THREE.BufferGeometry> = {};
const potGeo = () =>
  (geoCache.pot ??= new THREE.LatheGeometry(
    POT_PROFILE.map(([r, y]) => new THREE.Vector2(r, y)),
    36,
  ));

export const DRIP_T = 1.2; // seconds between drops
export const FALL_T = 0.8; // seconds a drop takes to fall from the hole to the water
/** drop timing: `u` = seconds since the last impact (impacts at n * DRIP_T), forming 0..0.4, falling 0.4..1.2 */
export const dripU = (t: number) => t - Math.floor(t / DRIP_T) * DRIP_T;

/** A clay matka with dirty water. `fill` 0..1; `ripple` true rings the water at each impact (the drop is drawn by Kamra). */
export const Matka: React.FC<{ at: V3; t: number; fill: number; ripples?: boolean; yaw?: number; s?: number }> = ({ at, t, fill, ripples = false, yaw = 0, s = 1 }) => {
  const wy = waterY(fill);
  const wr = potR(wy) - 0.008;
  const u = dripU(t);
  return (
    <group position={at} rotation={[0, yaw, 0]} scale={s}>
      <mesh geometry={potGeo()} castShadow receiveShadow>
        <meshStandardMaterial map={tex("pot", [1, 1], potTex)} color="#ffffff" roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      {fill > 0.02 && (
        <mesh position={[0, wy, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[wr, 32]} />
          <meshStandardMaterial color="#5a5636" roughness={0.18} metalness={0.2} emissive="#3a3418" emissiveIntensity={0.55} />
        </mesh>
      )}
      {ripples &&
        fill > 0.02 &&
        [0, 0.13, 0.26].map((d, i) => {
          const a = u - d;
          if (a < 0 || a > 0.75) return null;
          const rr = 0.02 + a * 0.22;
          if (rr > wr - 0.004) return null;
          return (
            <mesh key={i} position={[0, wy + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[rr, rr + 0.007, 40]} />
              <meshBasicMaterial color="#d8d0a0" transparent opacity={0.65 * (1 - a / 0.75)} depthWrite={false} />
            </mesh>
          );
        })}
      {ripples &&
        fill > 0.02 &&
        u < 0.34 &&
        [0, 1, 2, 3, 4, 5].map((i) => {
          const ang = (i / 6) * Math.PI * 2 + 0.4;
          const sp = 0.32 + H(i, 3) * 0.2;
          const y = wy + sp * 1.4 * u - 4.9 * u * u;
          const rr = 0.012 + sp * 0.35 * u;
          return (
            <mesh key={i} position={[Math.cos(ang) * rr, Math.max(wy, y), Math.sin(ang) * rr]}>
              <sphereGeometry args={[0.006, 6, 5]} />
              <meshStandardMaterial color="#8a7a50" roughness={0.1} />
            </mesh>
          );
        })}
      {/* a coil of cloth under the pot */}
      <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.1, 0.022, 8, 22]} />
        <meshStandardMaterial color="#8a7a5a" roughness={1} />
      </mesh>
    </group>
  );
};

// ------------------------------------------------------------------ Sleeper3D: the sick man from behind, under a quilt
export const Sleeper3D: React.FC<{ at: V3; yaw?: number; t: number; hand?: number; cough?: number }> = ({ at, yaw = 0, t, hand = 0, cough = 0 }) => {
  const br = 1 + 0.03 * Math.sin(t * 2.1) + cough * 0.04 * Math.sin(t * 17);
  const quilt: Mat = { c: "#ffffff", map: tex("quilt", [1.4, 1.4], quiltTex), r: 1 };
  const skin: Mat = { c: "#a8744e", r: 0.7 };
  return (
    <group position={at} rotation={[0, yaw, 0]}>
      {/* the head is at local +z, the body lies along -z */}
      <Box p={[0, 0.07, 0.12]} s={[0.46, 0.14, 0.4]} m={{ c: "#d8c9a4", r: 1 }} />
      <Ball p={[0, 0.22, 0.04]} r={0.105} s={[0.95, 1, 1.08]} m={skin} />
      {/* wool cap over the head, a ribbed band, the ear and the back of the neck */}
      <mesh position={[0, 0.235, 0.04]} scale={[1, 1, 1.08]} rotation={[0, 0, 0]} castShadow>
        <sphereGeometry args={[0.112, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
        <meshStandardMaterial color="#d6ccb2" map={tex("cap", [3, 2], capTex)} roughness={1} />
      </mesh>
      <Cyl p={[0, 0.226, 0.04]} r={0.113} h={0.032} m={{ c: "#a89c80", r: 1 }} seg={20} />
      <Ball p={[0.1, 0.205, 0.0]} r={0.026} s={[0.5, 1.2, 0.9]} m={skin} />
      <Ball p={[-0.1, 0.205, 0.0]} r={0.026} s={[0.5, 1.2, 0.9]} m={skin} />
      <Cyl p={[0, 0.15, -0.04]} r={0.05} h={0.08} m={skin} seg={10} />
      {/* the breathing mound: shoulders, hips, legs */}
      <group scale={[1, br, 1]} position={[0, 0, 0]}>
        <mesh position={[0, 0.17, -0.3]} rotation={[Math.PI / 2, 0, 0]} scale={[1.28, 1, 0.82]} castShadow receiveShadow>
          <capsuleGeometry args={[0.2, 0.34, 8, 16]} />
          <M m={quilt} />
        </mesh>
        <mesh position={[0, 0.15, -0.82]} rotation={[Math.PI / 2, 0, 0]} scale={[1.12, 1, 0.78]} castShadow receiveShadow>
          <capsuleGeometry args={[0.19, 0.4, 8, 16]} />
          <M m={quilt} />
        </mesh>
        <mesh position={[0.02, 0.1, -1.35]} rotation={[Math.PI / 2, 0, 0]} scale={[1.45, 1, 0.7]} castShadow receiveShadow>
          <capsuleGeometry args={[0.1, 0.46, 8, 12]} />
          <M m={quilt} />
        </mesh>
      </group>
      {/* a fold of quilt at the shoulder and the bare neck line */}
      <Box p={[0, 0.28, -0.12]} s={[0.46, 0.08, 0.12]} m={quilt} rot={[0.2, 0, 0]} />
      {/* his arm: lies on the quilt, the hand lifts a little (hand 0..1) toward the lane side */}
      <group position={[0.26, 0.33 + hand * 0.07, -0.18]} rotation={[0, -0.3 - hand * 0.5, -hand * 0.25]}>
        <Cyl p={[0, 0, -0.11]} r={0.037} h={0.26} m={{ c: "#b99f72", r: 0.95 }} rot={[Math.PI / 2, 0, 0]} seg={10} />
        <Cyl p={[0, 0, -0.245]} r={0.039} h={0.045} m={{ c: "#7a6644", r: 0.95 }} rot={[Math.PI / 2, 0, 0]} seg={10} />
        <Box p={[0, -0.004, -0.31]} s={[0.075, 0.03, 0.09]} m={skin} />
        {[-0.028, -0.009, 0.009, 0.028].map((x, i) => (
          <Cyl
            key={i}
            p={[x, -0.004 + hand * 0.012, -0.38 - hand * 0.012]}
            r={0.009}
            h={0.06 + (i === 1 || i === 2 ? 0.012 : 0)}
            m={skin}
            rot={[Math.PI / 2 - hand * 0.25, 0, 0]}
            seg={6}
          />
        ))}
        <Cyl p={[-0.044, -0.004, -0.33]} r={0.01} h={0.05} m={skin} rot={[Math.PI / 2, 0, 0.7 + hand * 0.3]} seg={6} />
      </group>
    </group>
  );
};

// ------------------------------------------------------------------ Kamra (the mud-brick room)
export const KAMRA = {
  ORIGIN: [0, 0, 0] as V3,
  POT: [0.5, 0, -0.9] as V3,
  HOLE: [0.5, 2.43, -0.9] as V3,
  KNEEL: [0.5, 0, -0.3] as V3, // he kneels here, facing -z, the pot in front of him
  DOOR: [-0.5, 0, -2.0] as V3, // centre of the doorway in the back wall (z = -2.0)
  WIFE: [-0.5, 0, -1.78] as V3,
  BED: [-0.35, 0, 1.15] as V3, // head of the sick man (he lies along -z), on a reed mat
  WINDOW: [1.75, 1.6, -0.3] as V3,
  LAMP: [-1.55, 1.3, 0.55] as V3,
  CEIL: 2.45,
  X: [-1.75, 1.75] as [number, number],
  Z: [-2.0, 2.0] as [number, number],
};
const BEAMS_Z = [-1.8, -1.2, -0.6, 0, 0.6, 1.2, 1.8];

export const Kamra: React.FC<{
  t: number;
  night?: number;
  dawn?: number;
  lamp?: number;
  years?: number;
  fill?: number;
  leak?: boolean;
  shutter?: number;
  curtain?: number;
  sleeper?: { hand?: number; cough?: number } | null;
  carry?: V3 | null;
  potAt?: V3 | null;
  glow?: number;
}> = ({ t, night = 0, dawn = 0, lamp = 1, years = 0, fill = 0.3, leak = true, shutter = 1, curtain = 1, sleeper = null, carry = null, potAt, glow = 0 }) => {
  const O = KAMRA.ORIGIN;
  const wall = wallM([1.6, 1]);
  const fl = 1 + Math.sin(t * 9.3) * 0.07 + Math.sin(t * 23.1) * 0.05;
  const L = kamraLight(night, dawn);
  const hole = KAMRA.HOLE;
  const pot = potAt ?? KAMRA.POT;
  const u = dripU(t);
  const wy = waterY(fill) + pot[1];
  const dropY0 = hole[1] - 0.03;
  const fallD = dropY0 - (wy + 0.02);
  const forming = u < 0.4;
  const dropY = forming ? hole[1] - 0.03 * (u / 0.4) ** 2 : dropY0 - fallD * ((u - 0.4) / FALL_T) ** 2;
  const dropR = forming ? 0.004 + 0.018 * (u / 0.4) ** 0.7 : 0.017;
  const stretch = forming ? 1 + 0.5 * (u / 0.4) ** 3 : 1.6;
  const stainK = 0.35 + 0.65 * years;
  const winOpen = shutter;
  const curtainOpen = curtain;
  const outside = kamraLight(night, dawn);
  const moonlit = night > 0.5;
  return (
    <group>
      <Atmosphere L={L} at={O} shadow={5} />
      <group position={O}>
        {/* beaten-earth floor, a darker wet ring round the pot that spreads with the years */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[3.5, 4.0]} />
          <meshStandardMaterial map={tex("earth", [3, 3.4], earthTex)} color="#ffffff" roughness={1} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[pot[0], 0.004, pot[2]]}>
          <circleGeometry args={[0.38 + 0.4 * years, 28]} />
          <meshBasicMaterial map={tex("stain", [1, 1], stainTex)} transparent opacity={0.8} depthWrite={false} color="#6a5a3a" />
        </mesh>
        {/* floor mat in the sleeping corner */}
        <mesh rotation={[-Math.PI / 2, 0, 0.02]} position={[KAMRA.BED[0], 0.012, 0.2]} receiveShadow>
          <planeGeometry args={[0.95, 2.1]} />
          <meshStandardMaterial map={tex("chat", [1, 2], chatTex)} color="#ffffff" roughness={1} />
        </mesh>
        {/* walls (mud-plaster): back wall with the door opening, left wall, right wall with the window hole, front wall */}
        <Box p={[-1.36, 1.225, -2.0]} s={[0.78, 2.45, 0.22]} m={wall} />
        <Box p={[0.86, 1.225, -2.0]} s={[1.78, 2.45, 0.22]} m={wall} />
        <Box p={[-0.5, 2.2, -2.0]} s={[0.96, 0.5, 0.22]} m={wall} />
        <Box p={[-1.75, 1.225, 0]} s={[0.22, 2.45, 4.22]} m={wallM([1.6, 1])} />
        <Box p={[1.75, 0.625, 0]} s={[0.22, 1.25, 4.22]} m={wallM([1.6, 0.6])} />
        <Box p={[1.75, 2.18, 0]} s={[0.22, 0.55, 4.22]} m={wallM([1.6, 0.4])} />
        <Box p={[1.75, 1.6, -1.15]} s={[0.22, 0.7, 1.7]} m={wallM([0.8, 0.5])} />
        <Box p={[1.75, 1.6, 1.0]} s={[0.22, 0.7, 2.0]} m={wallM([0.9, 0.5])} />
        <Box p={[0, 1.225, 2.0]} s={[3.72, 2.45, 0.22]} m={wall} />
        {/* door frame: palm-wood posts and a lintel, the old wood worn dark */}
        <Box p={[-0.99, 0.98, -1.93]} s={[0.1, 1.96, 0.18]} m={darkWood} />
        <Box p={[-0.01, 0.98, -1.93]} s={[0.1, 1.96, 0.18]} m={darkWood} />
        <Box p={[-0.5, 1.98, -1.93]} s={[1.1, 0.1, 0.2]} m={darkWood} />
        <Box p={[-0.5, 0.025, -1.93]} s={[0.92, 0.05, 0.2]} m={{ c: "#7a6a52", r: 1 }} />
        {/* the cloth curtain: pulled to the left side when open (curtain 1), sways in the draught */}
        <group position={[-0.97 + curtainOpen * 0.72, 1.97, -1.86]}>
          <mesh position={[0.44 * (1 - curtainOpen * 0.78), -0.97, 0]} scale={[1 - curtainOpen * 0.78, 1, 1]} rotation={[0, Math.sin(t * 1.3) * 0.03, 0]}>
            <planeGeometry args={[0.92, 1.94, 10, 1]} />
            <meshStandardMaterial color="#5a3a34" roughness={1} side={THREE.DoubleSide} />
          </mesh>
        </group>
        {/* the lane just outside: a ground strip and the wall across it, moonlit or golden */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-0.5, -0.004, -4.0]}>
          <planeGeometry args={[6, 4]} />
          <meshStandardMaterial map={tex("earth", [4, 3], earthTex)} color={moonlit ? "#6a7098" : "#ffffff"} roughness={1} />
        </mesh>
        <Box p={[-0.5, 1.5, -5.6]} s={[6, 3.0, 0.3]} m={wallM([3, 1.4], moonlit ? "#8890b8" : "#ffffff")} />
        <Box p={[-3.6, 1.5, -3.6]} s={[0.4, 3.0, 4.2]} m={wallM([2, 1.4], moonlit ? "#8890b8" : "#ffffff")} />
        {/* ceiling: reed mat, palm-trunk beams, cross poles */}
        <mesh position={[0, KAMRA.CEIL, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[3.5, 4.0]} />
          <meshStandardMaterial map={tex("reed", [2, 2], reedTex)} color="#ffffff" roughness={1} side={THREE.DoubleSide} />
        </mesh>
        {BEAMS_Z.map((z, i) => (
          <mesh key={i} position={[0, KAMRA.CEIL - 0.1 - H(i, 3) * 0.02, z]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
            <cylinderGeometry args={[0.085 + H(i, 1) * 0.02, 0.095 + H(i, 2) * 0.02, 3.6, 12]} />
            <meshStandardMaterial map={tex("bark", [1, 5], barkTex)} color="#ffffff" roughness={0.9} />
          </mesh>
        ))}
        {[-1.2, 0.2, 1.3].map((x, i) => (
          <Cyl key={i} p={[x, KAMRA.CEIL - 0.22, 0]} r={0.03} h={3.9} m={woodM} rot={[Math.PI / 2, 0, 0]} seg={8} />
        ))}
        {/* the leak: layered stains on the reed ceiling (grow with the years), green-black mould, the hole, streaks down the wall */}
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[hole[0] + (i - 1) * 0.05, KAMRA.CEIL - 0.003 - i * 0.001, hole[2] + (i === 1 ? 0.04 : -0.02)]} rotation={[Math.PI / 2, 0, i * 1.7]}>
            <circleGeometry args={[(0.34 + i * 0.12) * stainK + 0.08, 28]} />
            <meshBasicMaterial map={tex("stain", [1, 1], stainTex)} transparent opacity={0.9 - i * 0.12} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
        ))}
        <mesh position={[hole[0] + 0.1, KAMRA.CEIL - 0.006, hole[2] - 0.05]} rotation={[Math.PI / 2, 0, 0.5]}>
          <circleGeometry args={[0.2 + 0.4 * years, 24]} />
          <meshBasicMaterial map={tex("mould", [1, 1], mouldTex)} transparent opacity={0.85 * Math.min(1, years * 1.4)} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[hole[0], KAMRA.CEIL - 0.01, hole[2]]} rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.12, 20]} />
          <meshBasicMaterial color={night > 0.5 ? "#0b1230" : "#1a1208"} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[hole[0], KAMRA.CEIL - 0.008, hole[2]]} rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.12, 0.21, 24]} />
          <meshStandardMaterial color="#2c2010" roughness={0.2} metalness={0.15} emissive="#4a3414" emissiveIntensity={0.5} side={THREE.DoubleSide} />
        </mesh>
        <pointLight position={[hole[0] + 0.2, 1.9, hole[2] + 0.5]} color="#ffd0a0" intensity={0.9 + 0.5 * night} distance={3.2} decay={2} />
        <mesh position={[hole[0], KAMRA.CEIL - 0.045, hole[2]]} scale={[1, 1.6, 1]}>
          <sphereGeometry args={[0.04, 12, 10]} />
          <meshStandardMaterial color="#4a3a22" roughness={0.25} metalness={0.1} />
        </mesh>
        {/* the drop: swells on the lip, hangs, stretches and falls into the pot */}
        {leak && (
          <mesh position={[hole[0], dropY - dropR * 0.4, hole[2]]} scale={[1, stretch, 1]}>
            <sphereGeometry args={[dropR, 12, 10]} />
            <meshStandardMaterial color={glow > 0.01 ? "#ffd27a" : "#7a6a42"} roughness={0.1} metalness={0.15} transparent opacity={0.92} emissive="#ffb640" emissiveIntensity={0.35 + glow * 0.9} />
          </mesh>
        )}
        {/* a damp patch and running streaks on the wall under the window */}
        <mesh position={[-1.636, 1.9 - 0.3 * years, 0.9]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[0.7 + 0.5 * years, 0.9 + 0.5 * years]} />
          <meshBasicMaterial map={tex("stain", [1, 1], stainTex)} transparent opacity={0.45 * stainK} depthWrite={false} />
        </mesh>
        {/* the window: lattice bars, a wooden shutter that swings open (shutter 0..1) */}
        {[-0.5, -0.4, -0.3, -0.2, -0.1].map((dz, i) => (
          <Cyl key={i} p={[1.74, 1.6, dz]} r={0.012} h={0.7} m={darkWood} seg={6} />
        ))}
        <Box p={[1.74, 1.6, -0.3]} s={[0.025, 0.02, 0.62]} m={darkWood} />
        <group position={[1.62, 1.6, 0.04]} rotation={[0, (1 - winOpen) * -1.5 + 0.35, 0]}>
          <Box p={[0, 0, -0.17]} s={[0.04, 0.68, 0.34]} m={{ c: "#7a5530", r: 0.8 }} />
          <Box p={[0, 0, -0.17]} s={[0.05, 0.05, 0.3]} m={darkWood} />
        </group>
        {/* things in the room: trunk, surahi, shelf of bowls, quilt roll, prayer mat, spare matka, rehal */}
        <group position={[-1.42, 0, -1.3]}>
          <Box p={[0, 0.22, 0]} s={[0.62, 0.44, 0.9]} m={{ c: "#5a3a1e", r: 0.7 }} />
          <Box p={[0, 0.46, 0]} s={[0.66, 0.05, 0.94]} m={{ c: "#6a4426", r: 0.7 }} />
          <Box p={[0.32, 0.26, 0]} s={[0.02, 0.1, 0.12]} m={{ c: "#c8a050", r: 0.4, m: 0.8 }} />
          <Cyl p={[0, 0.58, 0.12]} r={0.06} r2={0.12} h={0.2} m={{ c: "#b8643a", r: 0.8 }} />
          <Cyl p={[0, 0.72, 0.12]} r={0.035} r2={0.06} h={0.12} m={{ c: "#b8643a", r: 0.8 }} />
        </group>
        <group position={[-1.42, 0, 0.2]}>
          {[0, 1, 2].map((i) => (
            <Cyl key={i} p={[0, 0.17 + i * 0.12, 0]} r={0.2 + i * 0.01} h={0.1} m={{ c: ["#c8b898", "#a89878", "#d8c8a8"][i], r: 1 }} rot={[0, 0, Math.PI / 2]} seg={16} />
          ))}
        </group>
        {[0, 1, 2].map((i) => (
          <Cyl key={i} p={[1.58, 1.05 + i * 0.01, 0.9 + i * 0.22]} r={0.07} r2={0.09} h={0.07} m={{ c: ["#c8a070", "#a85a38", "#d8c8a0"][i], r: 0.8 }} seg={14} />
        ))}
        <Box p={[1.63, 0.97, 1.1]} s={[0.26, 0.04, 0.8]} m={woodM} />
        <Matka at={[1.4, 0, 1.55]} t={t} fill={0.8} yaw={0.4} s={1.05} />
        <group position={[0.9, 0, 1.55]} rotation={[0, 0.5, 0]}>
          <Box p={[0, 0.09, 0]} s={[0.46, 0.04, 0.5]} m={{ c: "#2c5a4a", r: 1 }} />
          <Box p={[0, 0.114, 0]} s={[0.36, 0.01, 0.4]} m={{ c: "#c8a860", r: 1 }} />
        </group>
        <group position={[0.2, 0, 1.45]} rotation={[0, -0.2, 0]}>
          <Box p={[0, 0.07, 0]} s={[0.24, 0.02, 0.18]} m={darkWood} rot={[0, 0, 0.5]} />
          <Box p={[0, 0.08, 0]} s={[0.24, 0.02, 0.18]} m={darkWood} rot={[0, 0, -0.5]} />
          <Box p={[0, 0.17, 0]} s={[0.2, 0.05, 0.24]} m={{ c: "#e8dcc0", r: 1 }} rot={[0.25, 0, 0]} />
        </group>
        <Cyl p={[-1.5, 0.22, 1.0]} r={0.11} h={0.5} m={{ c: "#a85a38", r: 0.8 }} rot={[0, 0, Math.PI / 2 * 0.0]} seg={12} />
        <mesh position={[-1.55, 0.2, 1.35]} rotation={[0, 0.2, Math.PI / 2]} castShadow>
          <capsuleGeometry args={[0.1, 0.4, 6, 12]} />
          <M m={{ c: "#ffffff", map: tex("quilt", [1, 1], quiltTex), r: 1 }} />
        </mesh>
        {/* the oil lamp on a wall shelf (left wall), flame with flicker; it dims toward day */}
        <Box p={[-1.62, KAMRA.LAMP[1] - 0.06, KAMRA.LAMP[2]]} s={[0.22, 0.04, 0.3]} m={woodM} />
        <Ball p={[-1.56, KAMRA.LAMP[1] - 0.02, KAMRA.LAMP[2]]} r={0.05} s={[1.3, 0.5, 1]} m={{ c: "#a85a30", r: 0.5 }} />
        <mesh position={[-1.56, KAMRA.LAMP[1] + 0.03, KAMRA.LAMP[2]]} scale={[1, 1.7 * fl, 1]}>
          <sphereGeometry args={[0.014 * lamp, 8, 8]} />
          <meshBasicMaterial color="#ffd27a" />
        </mesh>
        <pointLight position={[-1.4, KAMRA.LAMP[1] + 0.05, KAMRA.LAMP[2]]} color="#ffb060" intensity={2.0 * lamp * fl} distance={4.2} decay={2} castShadow={false} />
        {/* the wife's lamp (carried): a light that follows her hand */}
        {carry && (
          <>
            <mesh position={carry} scale={[1, 1.6 * fl, 1]}>
              <sphereGeometry args={[0.016, 8, 8]} />
              <meshBasicMaterial color="#ffd884" />
            </mesh>
            <pointLight position={[carry[0], carry[1] + 0.05, carry[2] + 0.1]} color="#ffb868" intensity={1.7 * fl} distance={4} decay={2} />
          </>
        )}
        {/* cool moon light through the window at night; warm sky glow through the door at dawn */}
        <pointLight position={[1.3, 1.7, -0.3]} color="#9ab4f0" intensity={2.2 * night * winOpen} distance={4.5} decay={2} />
        <pointLight position={[-0.5, 1.2, -1.7]} color="#ffc890" intensity={2.0 * dawn} distance={4} decay={2} />
        <pointLight position={[pot[0] - 0.25, 1.15, pot[2] + 0.8]} color="#ffc890" intensity={1.1 + 0.6 * night} distance={3} decay={2} />
        {/* the matka under the hole, and the sick man when it is the sickroom */}
        <Matka at={pot} t={t} fill={fill} ripples={leak} />
        {sleeper && <Sleeper3D at={KAMRA.BED} yaw={0} t={t} hand={sleeper.hand} cough={sleeper.cough} />}
        {night > 0.3 && (
          <Shafts3D beams={[{ from: [1.74, 1.7, -0.4], to: [0.2, 0.05, 0.3], r: 0.4 }]} color="#9ab4f0" opacity={0.07 * night * winOpen} />
        )}
        {/* the golden moment: a shaft of light through the hole in the ceiling, the drop glows */}
        {glow > 0.01 && (
          <>
            <Shafts3D beams={[{ from: [hole[0], KAMRA.CEIL, hole[2]], to: [pot[0], 0.45, pot[2]], r: 0.3 }]} color="#ffd27a" opacity={0.1 * glow} />
            <pointLight position={[hole[0], 1.9, hole[2]]} color="#ffd890" intensity={1.9 * glow} distance={4.0} decay={2} />
          </>
        )}
        {/* rays through the window onto the floor (dawn / day) and drifting dust in them */}
        <Shafts3D
          beams={[
            { from: [1.74, 1.75, -0.45], to: [-0.4, 0.05, -0.1], r: 0.42 },
            { from: [1.74, 1.55, -0.15], to: [-0.2, 0.05, 0.4], r: 0.3 },
          ]}
          color={dawn > 0.1 ? "#ffd49a" : "#fff0d4"}
          opacity={(0.035 + 0.025 * dawn) * (1 - night) * winOpen}
        />
        <Dust3D c={[0.3, 1.0, -0.2]} t={t} r={1.5} n={80} color={night > 0.5 ? "#9ab0e0" : "#ffe4b0"} size={0.012} />
      </group>
    </group>
  );
};

// ------------------------------------------------------------------ Gali (the lane at dawn)
export const GALI = {
  ORIGIN: [200, 0, 0] as V3,
  DOOR: [201.3, 0, -3.0] as V3, // his door, in the right-hand house, facing the lane (-x)
  STAND: [200.8, 0, -3.0] as V3, // he stands here to pour
  DRAIN: [200.95, 0, -4.2] as V3, // the open drain along the right side
  WELL: [200, 0, -13] as V3,
  TROUGH: [201.5, 0, -12.2] as V3,
  PIPE: [202.0, 3.2, -3.0] as V3, // the neighbour's clay spout over his roof
  ROOF_PATCH: [202.0, 2.58, -3.0] as V3,
  ROOF_Y: 2.55,
};
const Palm: React.FC<{ p: V3; h: number; t: number; seed: number }> = ({ p, h, t, seed }) => {
  const lean = (H(seed, 1) - 0.5) * 0.18;
  return (
    <group position={p} rotation={[0, 0, lean]}>
      <mesh position={[0, h / 2, 0]} castShadow>
        <cylinderGeometry args={[0.15, 0.24, h, 10]} />
        <meshStandardMaterial map={tex("bark", [1, 6], barkTex)} color="#c8b090" roughness={1} />
      </mesh>
      <group position={[0, h, 0]}>
        {Array.from({ length: 11 }, (_, i) => {
          const a = (i / 11) * Math.PI * 2 + H(seed, i) * 0.4;
          const droop = 0.55 + H(seed + i, 3) * 0.3 + Math.sin(t * 0.9 + i + seed) * 0.05;
          return (
            <group key={i} rotation={[0, a, 0]}>
              <mesh position={[0.85, -0.05, 0]} rotation={[0, 0, -droop]} castShadow>
                <boxGeometry args={[2.3, 0.025, 0.24]} />
                <meshStandardMaterial color={i % 2 ? "#4a6a2c" : "#587a34"} roughness={0.9} side={THREE.DoubleSide} />
              </mesh>
            </group>
          );
        })}
        {[0, 1, 2, 3].map((i) => (
          <Ball key={i} p={[Math.cos(i * 1.6) * 0.22, -0.28, Math.sin(i * 1.6) * 0.22]} r={0.1} s={[0.8, 1.2, 0.8]} m={{ c: "#8a4a22", r: 0.7 }} />
        ))}
      </group>
    </group>
  );
};
const Pigeon: React.FC<{ p: V3; t: number; seed: number; yaw?: number }> = ({ p, t, seed, yaw = 0 }) => {
  const peck = Math.max(0, Math.sin(t * 2.4 + seed * 3)) ** 6;
  return (
    <group position={p} rotation={[0, yaw, 0]}>
      <Ball p={[0, 0.06, 0]} r={0.055} s={[1, 0.85, 1.5]} m={{ c: "#8a8a96", r: 0.8 }} />
      <group position={[0, 0.1 - peck * 0.04, 0.07 + peck * 0.03]} rotation={[peck * 0.8, 0, 0]}>
        <Ball p={[0, 0.02, 0]} r={0.032} m={{ c: "#707080", r: 0.8 }} />
        <mesh position={[0, 0.0, 0.034]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.01, 0.025, 5]} />
          <meshStandardMaterial color="#d8a050" />
        </mesh>
      </group>
      <Box p={[0, 0.07, -0.09]} s={[0.05, 0.012, 0.09]} m={{ c: "#5a5a68", r: 0.9 }} shadow={false} />
    </group>
  );
};
/** a long flap-gliding bird for the sky (V of two wings) */
const SkyBird: React.FC<{ p: V3; t: number; seed: number; s?: number; yaw?: number }> = ({ p, t, seed, s = 1, yaw = 0 }) => {
  const fl = Math.sin(t * 9 + seed * 2) * 0.55;
  return (
    <group position={p} rotation={[0, yaw, 0]} scale={s}>
      <Ball p={[0, 0, 0]} r={0.06} s={[0.7, 0.7, 1.7]} m={{ c: "#22201e", r: 1 }} />
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[sd * 0.17, 0, 0]} rotation={[0, 0, sd * fl]}>
          <boxGeometry args={[0.34, 0.012, 0.13]} />
          <meshStandardMaterial color="#2a2624" roughness={1} />
        </mesh>
      ))}
    </group>
  );
};

/** dirty water: an arc of beads from `a` to `b` (k 0..1 how much has poured; `flow` runs the beads) */
export const Stream3D: React.FC<{ a: V3; b: V3; t: number; k?: number; r?: number; color?: string; n?: number; sag?: number }> = ({ a, b, t, k = 1, r = 0.014, color = "#6a5a34", n = 26, sag = 0.18 }) => {
  if (k <= 0.01) return null;
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const u = ((i / n + t * 1.4) % 1) * k;
        const x = a[0] + (b[0] - a[0]) * u;
        const z = a[2] + (b[2] - a[2]) * u;
        const y = a[1] + (b[1] - a[1]) * u * u - sag * Math.sin(u * Math.PI) * 0.0;
        return (
          <mesh key={i} position={[x, y, z]} scale={[1, 1.5, 1]}>
            <sphereGeometry args={[r * (0.8 + H(i, 5) * 0.5), 6, 5]} />
            <meshStandardMaterial color={color} roughness={0.12} metalness={0.1} />
          </mesh>
        );
      })}
    </>
  );
};

const Cloth: React.FC<{ p: V3; w: number; h: number; c: string; t: number; seed: number }> = ({ p, w, h, c, t, seed }) => (
  <mesh position={p} rotation={[0, Math.sin(t * 1.5 + seed) * 0.08, Math.sin(t * 1.1 + seed * 2) * 0.05]}>
    <planeGeometry args={[w, h, 8, 2]} />
    <meshStandardMaterial color={c} roughness={1} side={THREE.DoubleSide} />
  </mesh>
);

export const Gali: React.FC<{
  t: number;
  dawn?: number;
  years?: number;
  roofLeak?: boolean;
  bucket?: number; // 0..1 how high the well bucket is
  birds?: boolean;
}> = ({ t, dawn = 1, years = 1, roofLeak = true, bucket = 0.2, birds = true }) => {
  const O = GALI.ORIGIN;
  const L = mixLight(MORNING_PALE, DAWN_GOLD, dawn);
  const x0 = O[0];
  const wallL = wallM([4, 1.6], "#e8dcc8");
  const wallR = wallM([4, 1.6], "#f4e4cc");
  const bob = Math.sin(t * 1.4) * 0.04;
  const ropeLen = 0.6 + (1 - bucket) * 1.4;
  return (
    <group>
      <Atmosphere L={L} at={[x0, 0, -6]} shadow={16} />
      <group position={O}>
        {/* lane: packed earth, drain on the right, wet patches */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -6]} receiveShadow>
          <planeGeometry args={[14, 40]} />
          <meshStandardMaterial map={tex("earth", [8, 22], earthTex)} color="#ffffff" roughness={1} />
        </mesh>
        <Box p={[0.95, 0.03, -7]} s={[0.26, 0.06, 16]} m={{ c: "#5a4a34", r: 0.8 }} shadow={false} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.95, 0.062, -7]}>
          <planeGeometry args={[0.16, 16]} />
          <meshStandardMaterial color="#3a3220" roughness={0.1} metalness={0.2} />
        </mesh>
        {Array.from({ length: 7 }, (_, i) => {
          const z = -1 - ((i / 7 + t * 0.07) % 1) * 15;
          return (
            <mesh key={i} position={[0.95, 0.066, z]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.06, 0.22]} />
              <meshBasicMaterial color="#8a7a50" transparent opacity={0.6} depthWrite={false} />
            </mesh>
          );
        })}
        {/* left side: a row of mud houses with doors, shutters, niches, a ladder */}
        <Box p={[-1.45, 1.4, 1.5]} s={[0.3, 2.8, 7]} m={wallL} />
        <Box p={[-1.5, 1.7, -6.5]} s={[0.3, 3.4, 5.5]} m={wallM([3, 1.6], "#ddd0b8")} />
        <Box p={[-1.45, 1.35, -12.5]} s={[0.3, 2.7, 5]} m={wallL} />
        <Box p={[-1.45, 0.95, -3.0]} s={[0.3, 1.9, 1.0]} m={wallL} />
        <Box p={[-1.6, 1.0, -3.0]} s={[0.2, 1.9, 0.9]} m={darkWood} />
        <Box p={[-1.42, 2.4, -1.5]} s={[0.36, 0.5, 0.5]} m={{ c: "#7a5530", r: 0.8 }} />
        {[-1.2, -0.6, 0].map((dz, i) => (
          <Box key={i} p={[-1.48, 1.7 + (i % 2) * 0.05, -9 + dz * 1.4]} s={[0.25, 0.8, 0.6]} m={{ c: "#5a3a1e", r: 0.8 }} />
        ))}
        {[0, 1, 2, 3, 4].map((i) => (
          <Box key={i} p={[-1.3, 0.4 + i * 0.5, -5.7]} s={[0.06, 0.04, 0.5]} m={woodM} />
        ))}
        <Box p={[-1.3, 1.5, -5.95]} s={[0.05, 3.2, 0.05]} m={woodM} rot={[0, 0, -0.06]} />
        <Box p={[-1.3, 1.5, -5.45]} s={[0.05, 3.2, 0.05]} m={woodM} rot={[0, 0, -0.06]} />
        {/* jars along the left wall */}
        {Array.from({ length: 6 }, (_, i) => (
          <Matka key={i} at={[-1.1 - (i % 2) * 0.1, 0, -8.2 - i * 0.55]} t={t} fill={0} yaw={i} s={0.9 + H(i, 2) * 0.3} />
        ))}
        {/* right side: his low house (flat roof, parapet, door) and the neighbour's taller house behind it */}
        <Box p={[2.45, 1.275, 0.2]} s={[2.3, 2.55, 11]} m={wallR} />
        <Box p={[1.3, 0.97, -3.0]} s={[0.12, 1.94, 1.05]} m={{ c: "#2a1a0e", r: 0.9 }} />
        <Box p={[1.2, 0.97, -3.0]} s={[0.1, 1.9, 0.95]} m={darkWood} />
        <Box p={[1.22, 1.98, -3.0]} s={[0.2, 0.1, 1.2]} m={darkWood} />
        <Box p={[1.28, 0.03, -3.0]} s={[0.3, 0.06, 0.9]} m={{ c: "#8a7a62", r: 1 }} />
        <Box p={[1.15, 2.7, 0.2]} s={[0.12, 0.34, 11]} m={wallR} />
        <Box p={[3.0, 2.6, -3.0]} s={[1.8, 0.06, 3.4]} m={wallM([2, 3], "#c8b08a")} />
        {/* the roof patch where the neighbour's dirty water lands, darker every year */}
        <mesh rotation={[-Math.PI / 2, 0, 0.3]} position={[GALI.ROOF_PATCH[0] - x0, GALI.ROOF_PATCH[1] + 0.07, GALI.ROOF_PATCH[2]]}>
          <circleGeometry args={[0.35 + 0.45 * years, 26]} />
          <meshBasicMaterial map={tex("stain", [1, 1], stainTex)} transparent opacity={0.95} depthWrite={false} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[GALI.ROOF_PATCH[0] - x0, GALI.ROOF_PATCH[1] + 0.075, GALI.ROOF_PATCH[2]]}>
          <circleGeometry args={[0.2 + 0.12 * years, 20]} />
          <meshStandardMaterial color="#3a321c" roughness={0.1} metalness={0.2} />
        </mesh>
        {/* the neighbour: a two-storey house whose closet juts out over his roof on brackets, a clay spout underneath */}
        <Box p={[4.2, 3.4, -3.0]} s={[2.8, 5.5, 5.5]} m={wallM([2, 3], "#f0dcc0")} />
        <Box p={[3.0, 3.9, -3.0]} s={[1.9, 1.3, 1.6]} m={wallM([1, 0.7], "#e8d4b4")} />
        {[-0.55, 0, 0.55].map((dz, i) => (
          <Box key={i} p={[2.7, 3.15, -3.0 + dz]} s={[1.3, 0.08, 0.1]} m={darkWood} rot={[0, 0, -0.18]} />
        ))}
        <Box p={[2.1, 3.3, -3.0]} s={[0.06, 0.24, 0.5]} m={{ c: "#4a3a2a", r: 0.8 }} />
        <group position={[GALI.PIPE[0] - x0, GALI.PIPE[1], GALI.PIPE[2]]}>
          <Cyl p={[0.06, 0.05, 0]} r={0.075} h={0.42} m={{ c: "#b8643a", r: 0.8 }} rot={[0, 0, Math.PI / 2 + 0.45]} seg={12} />
          <Cyl p={[-0.12, -0.02, 0]} r={0.082} h={0.08} m={{ c: "#8a4222", r: 0.8 }} rot={[0, 0, 0.35]} seg={12} />
        </group>
        {/* his roof is in the neighbour's shade: a warm fill so the black patch, the spout and the stream read */}
        <pointLight position={[GALI.ROOF_PATCH[0] - x0 - 0.7, GALI.ROOF_PATCH[1] + 1.2, GALI.ROOF_PATCH[2] + 0.9]} color="#fff0d0" intensity={7} distance={6} decay={2} />
        {roofLeak && (
          <>
            <Stream3D a={[GALI.PIPE[0] - x0 - 0.1, GALI.PIPE[1] - 0.05, GALI.PIPE[2]]} b={[GALI.ROOF_PATCH[0] - x0 - 0.05, GALI.ROOF_PATCH[1] + 0.1, GALI.ROOF_PATCH[2]]} t={t} r={0.02} n={16} color="#4a3a1e" />
            <mesh position={[GALI.ROOF_PATCH[0] - x0 - 0.05, GALI.ROOF_PATCH[1] + 0.09, GALI.ROOF_PATCH[2]]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.04 + ((t * 2) % 1) * 0.13, 0.046 + ((t * 2) % 1) * 0.13, 24]} />
              <meshBasicMaterial color="#c8c090" transparent opacity={0.5 * (1 - ((t * 2) % 1))} depthWrite={false} />
            </mesh>
          </>
        )}
        {/* the dark stain down the wall under the spout */}
        {/* cloth line across the lane, clothes swaying; pigeons on the parapet */}
        <mesh position={[0, 3.2, -6.4]} rotation={[0, 0, 0.02]}>
          <boxGeometry args={[2.7, 0.012, 0.012]} />
          <meshStandardMaterial color="#4a3a2a" />
        </mesh>
        {[-0.8, -0.2, 0.5].map((x, i) => (
          <Cloth key={i} p={[x, 2.85, -6.4]} w={0.5} h={0.7} c={["#c8a050", "#a8483a", "#e8dcc0"][i]} t={t} seed={i * 2.3} />
        ))}
        <Pigeon p={[1.4, 2.88, -5.0]} t={t} seed={1} yaw={1.2} />
        <Pigeon p={[1.4, 2.88, -5.5]} t={t} seed={2} yaw={-1.0} />
        <Pigeon p={[-1.3, 2.84, 1.0]} t={t} seed={3} yaw={0.4} />
        {/* the well at the end of the lane: stone ring, frame, pulley, rope, bucket, trough */}
        <group position={[GALI.WELL[0] - x0, 0, GALI.WELL[2]]}>
          <Cyl p={[0, 0.4, 0]} r={0.75} r2={0.8} h={0.8} m={{ c: "#a89880", r: 1 }} seg={22} />
          <mesh position={[0, 0.8, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.55, 0.78, 28]} />
            <meshStandardMaterial color="#8a7a62" roughness={1} />
          </mesh>
          <mesh position={[0, 0.79, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.56, 24]} />
            <meshBasicMaterial color="#05060a" />
          </mesh>
          <Box p={[-0.65, 1.2, 0]} s={[0.09, 2.4, 0.09]} m={woodM} />
          <Box p={[0.65, 1.2, 0]} s={[0.09, 2.4, 0.09]} m={woodM} />
          <Box p={[0, 2.38, 0]} s={[1.4, 0.1, 0.1]} m={woodM} />
          <Cyl p={[0, 2.22, 0]} r={0.14} h={0.07} m={{ c: "#3a2a18", r: 0.7 }} rot={[Math.PI / 2, 0, 0]} seg={14} />
          <Cyl p={[0.02, 2.22 - ropeLen / 2 - 0.06, 0.09]} r={0.008} h={ropeLen + 0.1} m={{ c: "#8a7248", r: 1 }} seg={5} />
          <group position={[0.02 + bob, 2.22 - ropeLen - 0.1, 0.09]}>
            <Cyl p={[0, -0.12, 0]} r={0.12} r2={0.1} h={0.24} m={{ c: "#6a4a2a", r: 0.8 }} seg={12} />
            <Cyl p={[0, -0.01, 0]} r={0.125} h={0.02} m={{ c: "#3a3a40", r: 0.4, m: 0.7 }} seg={12} />
          </group>
        </group>
        <group position={[GALI.TROUGH[0] - x0, 0, GALI.TROUGH[2]]}>
          <Box p={[0, 0.2, 0]} s={[0.55, 0.4, 1.3]} m={{ c: "#9a8c74", r: 1 }} />
          <mesh position={[0, 0.405, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.42, 1.18]} />
            <meshStandardMaterial color="#5a7a80" roughness={0.08} metalness={0.4} emissive="#1a2a30" emissiveIntensity={0.4} />
          </mesh>
        </group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.3, 0.006, -12.6]}>
          <circleGeometry args={[1.8, 24]} />
          <meshBasicMaterial map={tex("stain", [1, 1], stainTex)} transparent opacity={0.55} depthWrite={false} color="#6a5a3a" />
        </mesh>
        {/* palms and the far town in haze (a square minaret, low roofs) */}
        <Palm p={[-2.6, 0, -16.5]} h={7.2} t={t} seed={1} />
        <Palm p={[1.9, 0, -17.5]} h={8.4} t={t} seed={2} />
        <Palm p={[-4.5, 0, -20]} h={6.8} t={t} seed={3} />
        <Palm p={[4.6, 0, -21]} h={7.6} t={t} seed={4} />
        <group position={[-1, 0, -34]}>
          {Array.from({ length: 12 }, (_, i) => (
            <Box key={i} p={[-9 + i * 1.7, 0.9 + H(i, 1) * 1.1, H(i, 2) * -4]} s={[1.5, 1.8 + H(i, 3) * 1.6, 1.4]} m={{ c: "#cdb494", r: 1 }} shadow={false} />
          ))}
          <Box p={[3, 4.4, -2]} s={[1.6, 8.8, 1.6]} m={{ c: "#d6c0a0", r: 1 }} shadow={false} />
          <Box p={[3, 9.2, -2]} s={[2.0, 0.5, 2.0]} m={{ c: "#c8aa84", r: 1 }} shadow={false} />
        </group>
        {birds &&
          Array.from({ length: 5 }, (_, i) => {
            const k = (t * 0.045 + i * 0.19) % 1;
            return <SkyBird key={i} p={[-9 + k * 22, 7.5 + Math.sin(k * 6 + i) * 0.6 + i * 0.4, -15 - i * 1.6]} t={t} seed={i} s={1.4} yaw={-Math.PI / 2} />;
          })}
        <Shafts3D beams={[{ from: [0.5, 9, -24], to: [0.1, 0, -4], r: 2.2 }, { from: [-0.6, 10, -26], to: [-0.4, 0, -8], r: 1.6 }]} color="#ffd8a0" opacity={0.035 * dawn} />
        <Dust3D c={[0, 1.2, -6]} t={t} r={4.5} n={170} color="#ffe2b0" size={0.016} />
      </group>
    </group>
  );
};
