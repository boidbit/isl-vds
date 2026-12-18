// Khajoor3D: hybrid-3D sets for aadhi-khajoor (Sahih Bukhari 7512 / 6539, Sahih Muslim 1016: "protect yourselves from
// the Fire, even with half a date"). New look (LOOKS-LOG), two places:
//  - Kothri: a labourer's one-room mud hut on a FROSTY STEEL-GREY winter night (not the resting blue/amber night, not
//    khaali-ghar's milk moon): grey-lilac sky with a small hard moon, rime on the lane, breath-mist; inside one tiny
//    diya on a ledge (a single warm pool of light), a rope charpai, his spade and an empty basket by the wall, a
//    patched blanket, an empty clay handi, a plank door with gaps that lets the cold blue in.
//  - Maidan: the plain of Qiyamah in a NEW look (the gold plain of register/muflis/jannat is resting): an endless
//    ASH-GREY plain under a low churning charcoal-plum sky, ash drifting down, his deeds on his right and left as small
//    dim clay lamps and dull stones (the same on both sides), and far ahead a wall of fire across the horizon that
//    lights his face orange. `date` 0..1 lights the half date between him and the fire.
// Driven by t (seconds) and plain numbers only; no Math.random. Nothing depicts Allah, angels or a Prophet: no light
// from above, no figure, no throne.

import React, { useMemo } from "react";
import * as THREE from "three";
import { canvasTex, hash2, type V3 } from "./World3D";
import { Atmosphere, Dust3D, Shafts3D, mixLight, type Light } from "./Feel3D";

const H = (i: number, k = 0) => hash2(i * 1.37 + k * 7.13, k * 3.31 + i * 0.71);

// ------------------------------------------------------------------ textures (cached per repeat)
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
    c.fillStyle = "#a08a72";
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 70; i++) {
      c.fillStyle = `rgba(${H(i, 1) > 0.5 ? "196,180,158" : "112,94,76"},${0.16 + H(i, 2) * 0.2})`;
      c.beginPath();
      c.ellipse(H(i, 3) * 256, H(i, 4) * 256, 18 + H(i, 5) * 46, 5 + H(i, 6) * 12, H(i, 7) - 0.5, 0, Math.PI * 2);
      c.fill();
    }
    // straw in the plaster
    c.strokeStyle = "rgba(214,190,130,0.35)";
    c.lineWidth = 1;
    for (let i = 0; i < 160; i++) {
      const x = H(i, 8) * 256, y = H(i, 9) * 256, a = H(i, 10) * Math.PI;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(a) * 7, y + Math.sin(a) * 7);
      c.stroke();
    }
    c.strokeStyle = "rgba(50,38,28,0.35)";
    c.lineWidth = 1.2;
    for (let i = 0; i < 10; i++) {
      let x = H(i, 11) * 256, y = H(i, 12) * 256;
      c.beginPath();
      c.moveTo(x, y);
      for (let k = 0; k < 6; k++) {
        x += (H(i, 13 + k) - 0.5) * 26;
        y += 8 + H(i, 20 + k) * 12;
        c.lineTo(x, y);
      }
      c.stroke();
    }
    for (let i = 0; i < 1200; i++) {
      c.fillStyle = `rgba(${H(i, 30) > 0.5 ? "236,224,204" : "50,40,30"},${0.05 + H(i, 31) * 0.1})`;
      c.fillRect(H(i, 32) * 256, H(i, 33) * 256, 1 + H(i, 34) * 4, 1 + H(i, 35) * 2);
    }
  });
const frostTex = () =>
  canvasTex(512, 512, (c) => {
    c.fillStyle = "#6c6a70";
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 3200; i++) {
      c.fillStyle = `rgba(${H(i, 41) > 0.45 ? "226,232,240" : "40,36,40"},${0.05 + H(i, 42) * 0.14})`;
      c.fillRect(H(i, 43) * 512, H(i, 44) * 512, 1 + H(i, 45) * 5, 1 + H(i, 46) * 3);
    }
    // cart ruts and footprints, rimed white at the edges
    c.strokeStyle = "rgba(230,236,246,0.18)";
    c.lineWidth = 6;
    for (const y of [190, 320]) {
      c.beginPath();
      c.moveTo(0, y);
      for (let x = 0; x <= 512; x += 32) c.lineTo(x, y + Math.sin(x / 70) * 8);
      c.stroke();
    }
  });
const plankTex = () =>
  canvasTex(128, 256, (c) => {
    c.fillStyle = "#5a4230";
    c.fillRect(0, 0, 128, 256);
    for (let p = 0; p < 4; p++) {
      c.fillStyle = `rgba(${p % 2 ? "120,90,60" : "70,50,34"},0.5)`;
      c.fillRect(p * 32 + 1, 0, 30, 256);
      c.strokeStyle = "rgba(20,12,8,0.8)";
      c.lineWidth = 2;
      c.strokeRect(p * 32, 0, 32, 256);
      c.strokeStyle = "rgba(30,20,12,0.35)";
      c.lineWidth = 1;
      for (let g = 0; g < 7; g++) {
        c.beginPath();
        c.moveTo(p * 32 + 4 + g * 4, 0);
        for (let y = 0; y <= 256; y += 16) c.lineTo(p * 32 + 4 + g * 4 + Math.sin(y / 30 + g + p) * 2, y);
        c.stroke();
      }
    }
    // two cross battens with nail heads
    for (const y of [40, 200]) {
      c.fillStyle = "#4a3424";
      c.fillRect(0, y, 128, 18);
      c.fillStyle = "#1c1410";
      for (let x = 10; x < 128; x += 30) c.fillRect(x, y + 7, 4, 4);
    }
  });
const ashTex = () =>
  canvasTex(512, 512, (c) => {
    c.fillStyle = "#5e5a58";
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = `rgba(${H(i, 51) > 0.5 ? "170,164,160" : "26,22,22"},${0.06 + H(i, 52) * 0.16})`;
      c.beginPath();
      c.ellipse(H(i, 53) * 512, H(i, 54) * 512, 2 + H(i, 55) * 10, 1 + H(i, 56) * 3, H(i, 57) * 3, 0, Math.PI * 2);
      c.fill();
    }
    // dry cracks
    c.strokeStyle = "rgba(18,14,14,0.55)";
    c.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      let x = H(i, 58) * 512, y = H(i, 59) * 512;
      c.beginPath();
      c.moveTo(x, y);
      for (let k = 0; k < 8; k++) {
        x += (H(i, 60 + k) - 0.5) * 60;
        y += (H(i, 70 + k) - 0.5) * 60;
        c.lineTo(x, y);
      }
      c.stroke();
    }
  });
const ropeTex = () =>
  canvasTex(128, 128, (c) => {
    c.fillStyle = "#8a6e48";
    c.fillRect(0, 0, 128, 128);
    c.strokeStyle = "rgba(60,44,26,0.8)";
    c.lineWidth = 3;
    for (let i = -128; i < 256; i += 12) {
      c.beginPath();
      c.moveTo(i, 0);
      c.lineTo(i + 128, 128);
      c.stroke();
      c.beginPath();
      c.moveTo(i + 128, 0);
      c.lineTo(i, 128);
      c.stroke();
    }
  });

// ------------------------------------------------------------------ primitives
type M = { c: string; r?: number; map?: THREE.Texture; e?: string; ei?: number; m?: number };
const Box: React.FC<{ p: V3; s: V3; rot?: V3; m: M; shadow?: boolean }> = ({ p, s, rot, m, shadow = true }) => (
  <mesh position={p} scale={s} rotation={rot} castShadow={shadow} receiveShadow>
    <boxGeometry args={[1, 1, 1]} />
    <meshStandardMaterial color={m.c} roughness={m.r ?? 0.95} metalness={m.m ?? 0} map={m.map} emissive={m.e ?? "#000000"} emissiveIntensity={m.e ? (m.ei ?? 1) : 0} />
  </mesh>
);
const Mud: React.FC<{ p: V3; s: V3; rot?: V3; tint?: string }> = ({ p, s, rot, tint = "#ffffff" }) => (
  <Box p={p} s={s} rot={rot} m={{ c: tint, map: tex("mud", [Math.max(0.3, Math.max(s[0], s[2]) / 1.8), Math.max(0.3, s[1] / 1.8)], mudTex) }} />
);
const Cyl: React.FC<{ p: V3; r: number; r2?: number; h: number; c: string; rot?: V3; seg?: number; e?: string; ei?: number }> = ({ p, r, r2, h, c, rot, seg = 14, e, ei = 1 }) => (
  <mesh position={p} rotation={rot} castShadow receiveShadow>
    <cylinderGeometry args={[r, r2 ?? r, h, seg]} />
    <meshStandardMaterial color={c} roughness={0.9} emissive={e ?? "#000000"} emissiveIntensity={e ? ei : 0} />
  </mesh>
);
const potGeo = new THREE.LatheGeometry(
  [
    [0.0, 0],
    [0.14, 0.0],
    [0.26, 0.1],
    [0.3, 0.26],
    [0.25, 0.42],
    [0.15, 0.5],
    [0.17, 0.55],
  ].map(([x, y]) => new THREE.Vector2(x, y)),
  20,
);
const Pot: React.FC<{ at: V3; s?: number; c?: string }> = ({ at, s = 1, c = "#8e5434" }) => (
  <mesh geometry={potGeo} position={at} scale={s} castShadow receiveShadow>
    <meshStandardMaterial color={c} roughness={0.85} side={THREE.DoubleSide} />
  </mesh>
);
const diyaGeo = new THREE.LatheGeometry(
  [
    [0, 0],
    [0.05, 0],
    [0.075, 0.025],
    [0.07, 0.035],
    [0.05, 0.02],
  ].map(([x, y]) => new THREE.Vector2(x, y)),
  16,
);
/** A clay diya with a living flame and its warm light (`power` 0..1). */
export const Diya: React.FC<{ at: V3; t: number; power?: number; s?: number }> = ({ at, t, power = 1, s = 1 }) => {
  const fl = power * (1 + 0.1 * Math.sin(t * 11) + 0.07 * Math.sin(t * 4.3 + 1) + 0.05 * Math.sin(t * 23));
  return (
    <group position={at} scale={s}>
      <mesh geometry={diyaGeo} castShadow>
        <meshStandardMaterial color="#9a5a34" roughness={0.8} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0.055, 0.06, 0]} scale={[0.022, 0.05 * (0.9 + 0.2 * Math.sin(t * 9)), 0.022]}>
        <sphereGeometry args={[1, 10, 8]} />
        <meshBasicMaterial color={new THREE.Color("#ffd27a").multiplyScalar(2.2)} toneMapped={false} />
      </mesh>
      <mesh position={[0.055, 0.07, 0]}>
        <sphereGeometry args={[0.16, 12, 8]} />
        <meshBasicMaterial color="#ffb050" transparent opacity={0.16 * fl} depthWrite={false} toneMapped={false} />
      </mesh>
      <pointLight position={[0.05, 0.15, 0.05]} color="#ffb860" intensity={7 * fl} distance={5.5} decay={1.6} castShadow={false} />
    </group>
  );
};

// ------------------------------------------------------------------ light presets (new: frost steel night, ash plain)
export const FROST_NIGHT: Light = { top: "#0c0f18", mid: "#2a2e40", low: "#5c5a6c", sun: [-0.45, 0.62, 0.62], sunCol: "#d6e0f4", sunI: 0.95, amb: "#4a5066", ambI: 0.5, fog: "#2a2c3a", near: 10, far: 90, stars: 0.6 };
export const ROOM_DARK: Light = { top: "#0c0f18", mid: "#2a2e40", low: "#5c5a6c", sun: [-0.45, 0.62, 0.62], sunCol: "#b8c6e8", sunI: 0.45, amb: "#3a3c4e", ambI: 0.34, fog: "#1a1a24", near: 8, far: 60, stars: 0.6 };
export const ASH_PLAIN: Light = { top: "#1e1820", mid: "#5a3a34", low: "#b0502e", sun: [0, 0.38, -1], sunCol: "#ff9a5a", sunI: 2.3, amb: "#9a8480", ambI: 1.05, fog: "#5e4440", near: 22, far: 170, stars: 0 };

// ------------------------------------------------------------------ Kothri (the labourer's hut)
export const KOTHRI = {
  // interior x -2.3..2.3, z -3.3..0; front wall z 0..0.25 with the doorway at x -0.45..0.45
  X0: -2.3,
  X1: 2.3,
  Z_BACK: -3.3,
  Z_FRONT: 0,
  H: 2.45,
  DOOR_X: 0.45,
  DOOR_H: 1.85,
  CHARPAI: [-1.15, 0, -2.25] as V3, // centre; long side along x
  DIYA: [0.15, 0.62, -3.12] as V3, // on a mud ledge by the back wall
  SPADE: [2.18, 0, -1.0] as V3,
  BASKET: [1.6, 0, -2.6] as V3,
  HANDI: [0.95, 0, -3.0] as V3,
  WINDOW: [-2.3, 1.75, -1.4] as V3,
  // lane outside: z 0.25..4.4, wall opposite at z 4.4
  LANE_WALL_Z: 4.4,
  MOON: [-60, 70, 120] as V3,
};
const WT = 0.25;

/** A rope charpai: wooden frame on four legs with a woven rope bed and a folded patched blanket. */
const Charpai: React.FC<{ at: V3 }> = ({ at }) => {
  const wood = { c: "#5e4430", r: 0.85 };
  const L = 1.85, W = 0.82, h = 0.44;
  return (
    <group position={at}>
      {[
        [-L / 2, -W / 2],
        [L / 2, -W / 2],
        [-L / 2, W / 2],
        [L / 2, W / 2],
      ].map(([x, z], i) => (
        <Cyl key={i} p={[x, h / 2, z]} r={0.045} r2={0.055} h={h} c="#4e3826" seg={8} />
      ))}
      <Box p={[0, h, -W / 2]} s={[L + 0.1, 0.07, 0.07]} m={wood} />
      <Box p={[0, h, W / 2]} s={[L + 0.1, 0.07, 0.07]} m={wood} />
      <Box p={[-L / 2, h, 0]} s={[0.07, 0.07, W]} m={wood} />
      <Box p={[L / 2, h, 0]} s={[0.07, 0.07, W]} m={wood} />
      <mesh position={[0, h - 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[L - 0.04, W - 0.04]} />
        <meshStandardMaterial map={tex("rope", [5, 2.2], ropeTex)} roughness={1} side={THREE.DoubleSide} />
      </mesh>
      {/* folded blanket with patches at the foot */}
      <Box p={[L / 2 - 0.35, h + 0.06, 0]} s={[0.55, 0.1, W - 0.12]} m={{ c: "#5a4e6a" }} />
      <Box p={[L / 2 - 0.42, h + 0.115, -0.12]} s={[0.18, 0.012, 0.16]} m={{ c: "#8a5a3a" }} shadow={false} />
      <Box p={[L / 2 - 0.25, h + 0.115, 0.15]} s={[0.14, 0.012, 0.12]} m={{ c: "#4a6a5a" }} shadow={false} />
    </group>
  );
};

/** His spade leaning on the wall and an empty reed basket: the day's work. */
const Tools: React.FC = () => {
  const K = KOTHRI;
  return (
    <group>
      <group position={K.SPADE} rotation={[0, 0, 0.16]}>
        <Cyl p={[0, 0.72, 0]} r={0.022} h={1.3} c="#6a4c32" seg={8} />
        <Box p={[0, 0.07, 0]} s={[0.22, 0.24, 0.02]} m={{ c: "#5a5c60", r: 0.5, m: 0.6 }} />
      </group>
      <group position={K.BASKET}>
        <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.3, 0.22, 0.28, 18, 1, true]} />
          <meshStandardMaterial map={tex("rope", [3, 1], ropeTex)} color="#c8a46a" roughness={1} side={THREE.DoubleSide} />
        </mesh>
        <Cyl p={[0, 0.005, 0]} r={0.22} h={0.01} c="#6a5030" />
      </group>
      <Pot at={K.HANDI} s={0.7} c="#6a4430" />
      {/* a tipped-over empty cup by the handi */}
      <Cyl p={[K.HANDI[0] - 0.32, 0.05, K.HANDI[2] + 0.18]} r={0.05} r2={0.04} h={0.1} c="#8a5a3a" rot={[0, 0, Math.PI / 2]} />
    </group>
  );
};

/** The plank door, hinged at x = -DOOR_X, opening inwards. `open` 0..1, `shake` 0..1 (the knock). */
const Door: React.FC<{ t: number; open: number; shake: number }> = ({ t, open, shake }) => {
  const K = KOTHRI;
  const w = K.DOOR_X * 2;
  const jit = shake * Math.sin(t * 70) * 0.012;
  return (
    <group position={[-K.DOOR_X, 0, WT * 0.5]} rotation={[0, -open * 1.75 + jit, 0]}>
      <mesh position={[w / 2, K.DOOR_H / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w - 0.02, K.DOOR_H - 0.02, 0.05]} />
        <meshStandardMaterial map={tex("plank", [1, 1], plankTex)} roughness={0.9} />
      </mesh>
      {/* iron ring */}
      <mesh position={[w - 0.12, 1.0, -0.04]}>
        <torusGeometry args={[0.04, 0.008, 6, 14]} />
        <meshStandardMaterial color="#2a2624" metalness={0.7} roughness={0.5} />
      </mesh>
    </group>
  );
};

/** Moonlight through the door gaps and the small window: thin cold lines on the floor. */
const ColdLines: React.FC<{ open: number }> = ({ open }) => (
  <>
    {[-0.3, -0.05, 0.22].map((x, i) => (
      <mesh key={i} position={[x, 0.004, -0.55]} rotation={[-Math.PI / 2, 0, 0.12]}>
        <planeGeometry args={[0.025, 1.1]} />
        <meshBasicMaterial color="#b8c8ec" transparent opacity={0.22 * (1 - open)} depthWrite={false} />
      </mesh>
    ))}
    <mesh position={[0.15, 0.004, -0.75]} rotation={[-Math.PI / 2, 0, 0.1]}>
      <planeGeometry args={[0.95, 1.5 * open + 0.01]} />
      <meshBasicMaterial color="#9fb0dc" transparent opacity={0.18 * open} depthWrite={false} />
    </mesh>
  </>
);

/** Breath mist: soft puffs that rise and fade from `at` (mouth height), `on` 0..1. */
export const Breath: React.FC<{ at: V3; t: number; on?: number; dir?: V3 }> = ({ at, t, on = 1, dir = [0, 0, 1] }) => (
  <>
    {[0, 1, 2].map((i) => {
      const ph = (t * 0.55 + i / 3) % 1;
      return (
        <mesh key={i} position={[at[0] + dir[0] * ph * 0.35, at[1] + ph * 0.18, at[2] + dir[2] * ph * 0.35]} scale={0.05 + ph * 0.14}>
          <sphereGeometry args={[1, 10, 8]} />
          <meshBasicMaterial color="#e8eef8" transparent opacity={on * 0.14 * Math.sin(ph * Math.PI)} depthWrite={false} />
        </mesh>
      );
    })}
  </>
);

/** A bare winter tree (branches only). */
const BareTree: React.FC<{ at: V3; s?: number; seed?: number }> = ({ at, s = 1, seed = 0 }) => {
  const parts = useMemo(() => {
    const out: { p: V3; r: V3; l: number; w: number }[] = [];
    const grow = (p: V3, ang: number, tilt: number, l: number, w: number, d: number, k: number) => {
      const end: V3 = [p[0] + Math.sin(tilt) * Math.cos(ang) * l, p[1] + Math.cos(tilt) * l, p[2] + Math.sin(tilt) * Math.sin(ang) * l];
      out.push({ p: [(p[0] + end[0]) / 2, (p[1] + end[1]) / 2, (p[2] + end[2]) / 2], r: [Math.sin(ang) * tilt, 0, -Math.cos(ang) * tilt], l, w });
      if (d <= 0) return;
      for (let b = 0; b < 2 + (d > 1 ? 1 : 0); b++) grow(end, ang + (H(k + b, seed) - 0.5) * 2.6 + b * 2.1, tilt + 0.3 + H(k + b, seed + 3) * 0.4, l * 0.68, w * 0.62, d - 1, k * 3 + b + 1);
    };
    grow([0, 0, 0], 0, 0.05, 1.6, 0.11, 3, 1);
    return out;
  }, [seed]);
  return (
    <group position={at} scale={s}>
      {parts.map((b, i) => (
        <mesh key={i} position={b.p} rotation={b.r} castShadow>
          <cylinderGeometry args={[b.w * 0.6, b.w, b.l, 6]} />
          <meshStandardMaterial color="#2e2a2c" roughness={1} />
        </mesh>
      ))}
    </group>
  );
};

export const Kothri: React.FC<{ t: number; door?: number; shake?: number; outside?: number }> = ({ t, door = 0, shake = 0, outside = 0 }) => {
  const K = KOTHRI;
  const L = mixLight(ROOM_DARK, FROST_NIGHT, outside);
  const wall = "#ffffff";
  const roofY = K.H + 0.08;
  return (
    <group>
      <Atmosphere L={L} at={[0, 0, 1]} shadow={12} />
      {/* the small hard moon with a faint ring */}
      <mesh position={K.MOON}>
        <sphereGeometry args={[3.2, 20, 14]} />
        <meshBasicMaterial color={new THREE.Color("#eef2ff").multiplyScalar(1.6)} toneMapped={false} fog={false} />
      </mesh>
      <mesh position={K.MOON}>
        <sphereGeometry args={[9, 20, 14]} />
        <meshBasicMaterial color="#aab8e0" transparent opacity={0.12} depthWrite={false} fog={false} />
      </mesh>
      {/* ground: frosted lane outside, packed earth inside */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 6]} receiveShadow>
        <planeGeometry args={[80, 40]} />
        <meshStandardMaterial map={tex("frost", [10, 5], frostTex)} roughness={0.9} color={new THREE.Color(1.15, 1.15, 1.22)} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, (K.Z_BACK + K.Z_FRONT) / 2]} receiveShadow>
        <planeGeometry args={[K.X1 - K.X0, K.Z_FRONT - K.Z_BACK]} />
        <meshStandardMaterial map={tex("mud", [2.4, 1.8], mudTex)} color="#b8a48c" roughness={1} />
      </mesh>
      {/* walls of the hut */}
      <Mud p={[0, K.H / 2, K.Z_BACK - WT / 2]} s={[K.X1 - K.X0 + 2 * WT, K.H, WT]} tint={wall} />
      <Mud p={[K.X0 - WT / 2, K.H / 2, (K.Z_BACK + K.Z_FRONT) / 2]} s={[WT, K.H, K.Z_FRONT - K.Z_BACK]} tint={wall} />
      <Mud p={[K.X1 + WT / 2, K.H / 2, (K.Z_BACK + K.Z_FRONT) / 2]} s={[WT, K.H, K.Z_FRONT - K.Z_BACK]} tint={wall} />
      {/* front wall with the doorway */}
      <Mud p={[(K.X0 - WT + -K.DOOR_X) / 2, K.H / 2, WT / 2]} s={[-K.DOOR_X - (K.X0 - WT), K.H, WT]} tint={wall} />
      <Mud p={[(K.X1 + WT + K.DOOR_X) / 2, K.H / 2, WT / 2]} s={[K.X1 + WT - K.DOOR_X, K.H, WT]} tint={wall} />
      <Mud p={[0, (K.H + K.DOOR_H) / 2, WT / 2]} s={[K.DOOR_X * 2, K.H - K.DOOR_H, WT]} tint={wall} />
      {/* wooden lintel over the door */}
      <Box p={[0, K.DOOR_H + 0.05, WT + 0.02]} s={[K.DOOR_X * 2 + 0.3, 0.1, 0.08]} m={{ c: "#4a3424" }} />
      {/* roof: beams + reed thatch, low and heavy */}
      <Box p={[0, roofY, (K.Z_BACK + K.Z_FRONT) / 2]} s={[K.X1 - K.X0 + 2 * WT + 0.5, 0.14, K.Z_FRONT - K.Z_BACK + 2 * WT + 0.6]} m={{ c: "#4a3c2c" }} />
      {Array.from({ length: 6 }, (_, i) => (
        <Cyl key={i} p={[K.X0 + 0.35 + i * 0.72, K.H - 0.02, (K.Z_BACK + K.Z_FRONT) / 2]} r={0.06} h={K.Z_FRONT - K.Z_BACK + 0.6} c="#3a2c20" rot={[Math.PI / 2, 0, 0]} seg={8} />
      ))}
      {/* little window high on the left wall: a wooden lattice letting a cold beam in */}
      <Box p={[K.X0 + 0.01, K.WINDOW[1], K.WINDOW[2]]} s={[0.04, 0.4, 0.5]} m={{ c: "#0c1018", e: "#5a6a90", ei: 0.35 }} shadow={false} />
      {[-0.12, 0, 0.12].map((dz) => (
        <Box key={dz} p={[K.X0 + 0.04, K.WINDOW[1], K.WINDOW[2] + dz]} s={[0.04, 0.42, 0.025]} m={{ c: "#3a2c20" }} />
      ))}
      <Shafts3D beams={[{ from: [K.X0 + 0.05, K.WINDOW[1], K.WINDOW[2]], to: [K.X0 + 1.6, 0, K.WINDOW[2] + 0.3], r: 0.42 }]} color="#a8b8e8" opacity={0.05} />
      {/* mud ledge with the diya, a peg with his old shawl */}
      <Mud p={[K.DIYA[0], K.DIYA[1] / 2 - 0.02, K.Z_BACK + 0.2]} s={[0.7, K.DIYA[1] - 0.04, 0.4]} tint="#e6dccc" />
      <Diya at={K.DIYA} t={t} power={1} s={1.1} />
      <Cyl p={[-2.05, 1.65, K.Z_BACK + 0.08]} r={0.02} h={0.16} c="#3a2a1c" rot={[Math.PI / 2, 0, 0]} seg={6} />
      <Box p={[-2.05, 1.32, K.Z_BACK + 0.12]} s={[0.36, 0.62, 0.04]} rot={[0.05, 0, 0.04]} m={{ c: "#6a5a4c" }} />
      <Charpai at={K.CHARPAI} />
      <Tools />
      <Door t={t} open={door} shake={shake} />
      <ColdLines open={door} />
      {/* the lane: the opposite wall with a shut door, a bare tree, a neighbour's dark doorway, frost on the edges */}
      <Mud p={[0, 1.3, K.LANE_WALL_Z + 0.2]} s={[22, 2.6, 0.4]} tint="#c8c4cc" />
      <Box p={[1.8, 0.95, K.LANE_WALL_Z - 0.01]} s={[0.9, 1.9, 0.04]} m={{ c: "#3a2c22", map: tex("plank", [1, 1], plankTex) }} />
      <Mud p={[-7, 1.2, 1.2]} s={[9, 2.4, 0.4]} tint="#c8c4cc" />
      <Mud p={[7, 1.2, 1.2]} s={[9, 2.4, 0.4]} tint="#c8c4cc" />
      <BareTree at={[-3.6, 0, 3.6]} s={1.3} seed={3} />
      <BareTree at={[5.2, 0, 3.9]} s={1.1} seed={7} />
      {/* rime along the base of the walls */}
      <Box p={[0, 0.03, K.LANE_WALL_Z - 0.05]} s={[22, 0.06, 0.18]} m={{ c: "#e6ecf6", r: 0.6 }} shadow={false} />
      <Box p={[0, 0.03, WT + 0.1]} s={[K.X1 - K.X0 + 0.5, 0.06, 0.14]} m={{ c: "#e6ecf6", r: 0.6 }} shadow={false} />
      {/* drifting frost motes outside, a few dust motes in the diya light */}
      <Dust3D c={[0, 0.4, 2.4]} t={t} r={6} n={220} color="#e6ecf8" size={0.03} />
      <Dust3D c={[0, 0.3, -1.6]} t={t * 0.6} r={1.8} n={60} color="#ffd8a0" size={0.012} />
    </group>
  );
};

// ------------------------------------------------------------------ Maidan (the ash plain of Qiyamah)
export const MAIDAN = {
  MAN: [0, 0, 0] as V3, // he faces -z, towards the fire
  FIRE_Z: -62,
  DATE: [0, 0.32, -2.2] as V3, // the half date, between him and the fire
};
/** His deeds on his right (+x) and his left (-x): the same small dim lamps and dull stones on both sides. */
const DEEDS: { at: V3; kind: 0 | 1; s: number }[] = Array.from({ length: 14 }, (_, i) => {
  const side = i < 7 ? 1 : -1;
  const j = i % 7;
  return { at: [side * (1.5 + j * 0.55 + H(i, 1) * 0.25), 0, -0.6 + j * 0.42 - H(i, 2) * 0.6] as V3, kind: (j % 3 === 1 ? 0 : 1) as 0 | 1, s: 0.75 + H(i, 3) * 0.35 };
});
const DeedLamp: React.FC<{ at: V3; t: number; s: number; seed: number; glow: number }> = ({ at, t, s, seed, glow }) => {
  const fl = glow * (0.55 + 0.1 * Math.sin(t * 7 + seed));
  return (
    <group position={at} scale={s * 1.9}>
      <mesh geometry={diyaGeo} scale={1.6}>
        <meshStandardMaterial color="#7a6250" roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0.09, 0.09, 0]} scale={[0.025, 0.05, 0.025]}>
        <sphereGeometry args={[1, 8, 6]} />
        <meshBasicMaterial color={new THREE.Color("#ffcc88").multiplyScalar(2.2 * fl)} toneMapped={false} />
      </mesh>
      <mesh position={[0.09, 0.1, 0]}>
        <sphereGeometry args={[0.14, 10, 8]} />
        <meshBasicMaterial color="#ffb070" transparent opacity={0.16 * fl} depthWrite={false} />
      </mesh>
    </group>
  );
};
const DeedStone: React.FC<{ at: V3; s: number; seed: number }> = ({ at, s, seed }) => (
  <mesh position={[at[0], 0.13 * s, at[2]]} scale={[0.3 * s, 0.19 * s, 0.25 * s]} rotation={[0, seed, 0]} castShadow receiveShadow>
    <dodecahedronGeometry args={[1, 0]} />
    <meshStandardMaterial color="#7a7274" roughness={1} flatShading />
  </mesh>
);

/** The wall of fire across the horizon: layered flame blades, a hot band and a glow. `rise` 0..1 grows it. */
const FireWall: React.FC<{ t: number; rise: number }> = ({ t, rise }) => {
  const Z = MAIDAN.FIRE_Z;
  const blades = useMemo(() => Array.from({ length: 90 }, (_, i) => ({ x: -120 + i * 2.7 + H(i, 4) * 2, z: Z - H(i, 5) * 10, h: 7 + H(i, 6) * 12, w: 2.2 + H(i, 7) * 2.6, ph: H(i, 8) * 9 })), [Z]);
  const k = 0.35 + 0.65 * rise;
  return (
    <group>
      {/* hot glowing band on the ground line */}
      <mesh position={[0, 1.2, Z + 2]}>
        <planeGeometry args={[300, 3.2]} />
        <meshBasicMaterial color={new THREE.Color("#ff9a40").multiplyScalar(1.6)} transparent opacity={0.9 * k} toneMapped={false} depthWrite={false} />
      </mesh>
      {blades.map((b, i) => {
        const fl = 0.75 + 0.25 * Math.sin(t * 3.1 + b.ph) + 0.12 * Math.sin(t * 7.7 + b.ph * 2);
        const h = b.h * k * fl;
        return (
          <mesh key={i} position={[b.x, h / 2, b.z]} scale={[b.w, h, 1]}>
            <coneGeometry args={[0.5, 1, 4, 1, true]} />
            <meshBasicMaterial color={new THREE.Color(i % 3 ? "#ff5a1c" : "#ffb040").multiplyScalar(1.3)} transparent opacity={0.55 + 0.25 * fl} toneMapped={false} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
        );
      })}
      {/* smoke and glow above it */}
      <mesh position={[0, 16 * k, Z - 6]}>
        <planeGeometry args={[320, 34]} />
        <meshBasicMaterial color="#ff6a2a" transparent opacity={0.22 * k} depthWrite={false} toneMapped={false} />
      </mesh>
      <pointLight position={[0, 6, Z + 10]} color="#ff7a3a" intensity={90 * k} distance={90} decay={1.2} />
    </group>
  );
};

/** The half date: a small glowing gold half on the ash, with a soft warm halo. `on` 0..1. */
export const HalfDate3D: React.FC<{ at: V3; t: number; on: number }> = ({ at, t, on }) => {
  if (on <= 0) return null;
  const pulse = 1 + 0.08 * Math.sin(t * 3);
  return (
    <group position={at} scale={0.9 + 0.1 * on}>
      {/* a date split lengthwise, lying cut face up: the skin dome below, the amber flesh and its groove on top */}
      <group rotation={[0, 0.5, 0]}>
      <mesh scale={[0.17, 0.07, 0.06]} rotation={[Math.PI / 2, 0, 0]}>
        <sphereGeometry args={[1, 18, 12, 0, Math.PI]} />
        <meshStandardMaterial color="#6a2e14" roughness={0.45} emissive="#ffb24a" emissiveIntensity={0.55 * on * pulse} side={THREE.DoubleSide} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[0.17, 0.07, 1]} position={[0, 0.001, 0]}>
        <circleGeometry args={[1, 18]} />
        <meshStandardMaterial color="#c8843c" roughness={0.6} emissive="#ffd27a" emissiveIntensity={0.55 * on * pulse} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.004, 0]} scale={[0.11, 1, 0.012]}>
        <boxGeometry args={[1, 0.004, 1]} />
        <meshStandardMaterial color="#7a4420" roughness={0.8} />
      </mesh>
      </group>
      <mesh>
        <sphereGeometry args={[0.15, 14, 10]} />
        <meshBasicMaterial color="#ffd27a" transparent opacity={0.08 * on * pulse} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.42, 14, 10]} />
        <meshBasicMaterial color="#ffc060" transparent opacity={0.025 * on} depthWrite={false} toneMapped={false} />
      </mesh>
      <pointLight color="#ffc870" intensity={2.4 * on * pulse} distance={2.2} decay={1.6} />
    </group>
  );
};

export const Maidan: React.FC<{ t: number; fire?: number; date?: number; deeds?: number }> = ({ t, fire = 0, date = 0, deeds = 1 }) => {
  const L = ASH_PLAIN;
  return (
    <group>
      <Atmosphere L={L} at={[0, 0, -4]} shadow={14} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -40]} receiveShadow>
        <planeGeometry args={[400, 300]} />
        <meshStandardMaterial map={tex("ash", [40, 30], ashTex)} roughness={1} color={new THREE.Color(1.45, 1.32, 1.28)} />
      </mesh>
      {/* low ash ridges far away, cut out against the fire */}
      {Array.from({ length: 14 }, (_, i) => (
        <mesh key={i} position={[-130 + i * 20 + H(i, 1) * 8, 0, -44 - H(i, 2) * 6]} scale={[10 + H(i, 3) * 8, 1.2 + H(i, 4) * 2.2, 4]}>
          <sphereGeometry args={[1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#2a2426" roughness={1} />
        </mesh>
      ))}
      <FireWall t={t} rise={fire} />
      {DEEDS.map((d, i) => (d.kind === 0 ? <DeedLamp key={i} at={d.at} t={t} s={d.s} seed={i} glow={deeds} /> : <DeedStone key={i} at={d.at} s={d.s} seed={i} />))}
      <HalfDate3D at={MAIDAN.DATE} t={t} on={date} />
      {/* falling ash all around him */}
      <Dust3D c={[0, 0.2, -2]} t={t} r={9} n={420} color="#cfc8c4" size={0.035} />
      <Dust3D c={[0, 1.2, -16]} t={t * 1.3} r={22} n={300} color="#ff9a5a" size={0.06} />
    </group>
  );
};
