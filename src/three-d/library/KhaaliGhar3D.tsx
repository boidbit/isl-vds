// KhaaliGhar3D: hybrid-3D sets for khaali-ghar-ka-chor (Malik bin Dinar and the thief who found nothing; a well-known
// waqia, Ibn al-Jawzi, al-Mawa'iz wal-Majalis). New look (LOOKS-LOG), two places:
//  - Ghar: a poor Basra compound under a MILK-WHITE moon in a deep palm-GREEN night (not the resting blue/amber night):
//    a packed-earth yard inside a plain mud wall with date palms leaning over it, a cold clay oven, a dry water channel,
//    and one bare reed-roofed room: a sack curtain in the doorway, a reed mat (chatai) lit by the moon through the
//    smoke hole, a clay matka with a lid, an empty wall niche, a clay wudu basin; the dark corner where the owner sits.
//    `dawn` turns the hole and the doorway from moon-milk to a pale lilac pre-dawn.
//  - Masjid: an old Basra mud-brick mosque at PEARL Fajr: palm-trunk pillars, beam-and-reed roof, reed mats, a plain
//    mihrab niche, a few hanging clay lamps, an open arcade onto a courtyard under a pearl-lilac sky.
// Driven by t (seconds) and plain numbers only; no Math.random. Nothing depicts Allah, angels or a Prophet.

import React from "react";
import * as THREE from "three";
import { canvasTex, hash2, type V3 } from "./World3D";
import { Atmosphere, Dust3D, Shafts3D, mixLight, type Light } from "./Feel3D";
import { Palm } from "./Khaibar3D";

const H = (i: number, k = 0) => hash2(i * 1.37 + k * 7.13, k * 3.31 + i * 0.71);

// ------------------------------------------------------------------ textures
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
const plasterTex = () =>
  canvasTex(256, 256, (c) => {
    c.fillStyle = "#b8a486";
    c.fillRect(0, 0, 256, 256);
    // hand-smeared mud plaster: wide strokes, cracks, a few bricks showing through
    for (let i = 0; i < 60; i++) {
      c.fillStyle = `rgba(${hash2(i, 1) > 0.5 ? "214,198,168" : "140,118,90"},${0.18 + hash2(i, 2) * 0.2})`;
      c.beginPath();
      c.ellipse(hash2(i, 3) * 256, hash2(i, 4) * 256, 20 + hash2(i, 5) * 50, 6 + hash2(i, 6) * 14, hash2(i, 7) * 0.8 - 0.4, 0, Math.PI * 2);
      c.fill();
    }
    for (let i = 0; i < 3; i++) {
      const x = hash2(i, 8) * 256, y = hash2(i, 9) * 256;
      c.fillStyle = "rgba(120,86,60,0.22)";
      for (let b = 0; b < 3; b++) c.fillRect(x + (b % 2) * 22, y + b * 13, 20, 11);
    }
    c.strokeStyle = "rgba(60,44,30,0.35)";
    c.lineWidth = 1.2;
    for (let i = 0; i < 12; i++) {
      let x = hash2(i, 11) * 256, y = hash2(i, 12) * 256;
      c.beginPath();
      c.moveTo(x, y);
      for (let k = 0; k < 6; k++) {
        x += (hash2(i, 13 + k) - 0.5) * 30;
        y += 8 + hash2(i, 20 + k) * 12;
        c.lineTo(x, y);
      }
      c.stroke();
    }
    for (let i = 0; i < 1100; i++) {
      c.fillStyle = `rgba(${hash2(i, 30) > 0.5 ? "240,228,200" : "60,44,30"},${0.05 + hash2(i, 31) * 0.1})`;
      c.fillRect(hash2(i, 32) * 256, hash2(i, 33) * 256, 1 + hash2(i, 34) * 4, 1 + hash2(i, 35) * 2);
    }
  });
const earthTex = () =>
  canvasTex(512, 512, (c) => {
    c.fillStyle = "#8a7a62";
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 3000; i++) {
      c.fillStyle = `rgba(${hash2(i, 41) > 0.55 ? "200,186,158" : "50,40,30"},${0.06 + hash2(i, 42) * 0.12})`;
      c.fillRect(hash2(i, 43) * 512, hash2(i, 44) * 512, 1 + hash2(i, 45) * 6, 1 + hash2(i, 46) * 3);
    }
    // swept arcs from a broom
    c.strokeStyle = "rgba(60,48,36,0.12)";
    for (let i = 0; i < 40; i++) {
      c.beginPath();
      c.arc(hash2(i, 47) * 512, hash2(i, 48) * 512, 30 + hash2(i, 49) * 60, 0, 1.4);
      c.stroke();
    }
  });
const matTex = () =>
  canvasTex(128, 128, (c) => {
    c.fillStyle = "#b89a5c";
    c.fillRect(0, 0, 128, 128);
    // reed weave: alternating strips
    for (let y = 0; y < 128; y += 8)
      for (let x = 0; x < 128; x += 8) {
        const k = ((x + y) / 8) % 2;
        c.fillStyle = k ? "rgba(120,92,44,0.45)" : "rgba(236,212,150,0.35)";
        c.fillRect(x, y, k ? 8 : 8, k ? 3 : 8);
      }
    c.strokeStyle = "rgba(90,60,30,0.6)";
    c.lineWidth = 2;
    c.strokeRect(2, 2, 124, 124);
  });
const reedTex = () =>
  canvasTex(64, 256, (c) => {
    c.fillStyle = "#6a5a3a";
    c.fillRect(0, 0, 64, 256);
    for (let i = 0; i < 26; i++) {
      c.fillStyle = `rgba(${hash2(i, 51) > 0.5 ? "170,146,96" : "40,30,18"},0.45)`;
      c.fillRect(i * 2.5, 0, 1.5, 256);
    }
  });
const trunkTex = () =>
  canvasTex(64, 256, (c) => {
    c.fillStyle = "#6a5440";
    c.fillRect(0, 0, 64, 256);
    for (let y = 0; y < 256; y += 10) {
      c.fillStyle = `rgba(30,22,14,${0.35 + hash2(y, 61) * 0.25})`;
      c.fillRect(0, y, 64, 3);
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
const Mud: React.FC<{ p: V3; s: V3; rot?: V3; tint?: string }> = ({ p, s, rot, tint = "#ffffff" }) => (
  <Box p={p} s={s} rot={rot} m={{ c: tint, map: tex("plaster", [Math.max(0.3, Math.max(s[0], s[2]) / 2), Math.max(0.3, s[1] / 2)], plasterTex) }} />
);
const Cyl: React.FC<{ p: V3; r: number; r2?: number; h: number; c: string; rot?: V3; seg?: number; map?: THREE.Texture; open?: boolean }> = ({ p, r, r2, h, c, rot, seg = 14, map, open }) => (
  <mesh position={p} rotation={rot} castShadow receiveShadow>
    <cylinderGeometry args={[r, r2 ?? r, h, seg, 1, open]} />
    <meshStandardMaterial color={c} roughness={0.9} map={map} side={open ? THREE.DoubleSide : THREE.FrontSide} />
  </mesh>
);
/** a round-bellied clay pot (lathe) */
const potGeo = new THREE.LatheGeometry(
  [
    [0.0, 0],
    [0.16, 0.0],
    [0.27, 0.12],
    [0.31, 0.3],
    [0.27, 0.5],
    [0.15, 0.62],
    [0.13, 0.7],
    [0.16, 0.74],
  ].map(([x, y]) => new THREE.Vector2(x, y)),
  20,
);
const Matka: React.FC<{ at: V3; s?: number; lid?: number }> = ({ at, s = 1, lid = 0 }) => (
  <group position={at} scale={s}>
    <mesh geometry={potGeo} castShadow receiveShadow>
      <meshStandardMaterial color="#9a5a36" roughness={0.85} side={THREE.DoubleSide} />
    </mesh>
    {/* the lid: a clay plate lifted and tipped to the side */}
    <group position={[lid * 0.26, 0.76 + lid * 0.28, 0]} rotation={[0, 0, -lid * 1.1]}>
      <Cyl p={[0, 0, 0]} r={0.19} r2={0.17} h={0.035} c="#8a4e2e" />
      <Cyl p={[0, 0.04, 0]} r={0.03} h={0.05} c="#7a4428" />
    </group>
  </group>
);

// ------------------------------------------------------------------ light presets (new: moon-milk palm night, pearl Fajr)
export const MOON_MILK: Light = { top: "#030d0c", mid: "#0c2420", low: "#1f3a33", sun: [0.25, 0.8, 0.55], sunCol: "#eef6ec", sunI: 1.25, amb: "#2c4a42", ambI: 0.46, fog: "#081816", near: 14, far: 140, stars: 1 };
export const PRE_DAWN: Light = { top: "#1c2448", mid: "#5a5880", low: "#a88aa0", sun: [0.25, 0.8, 0.55], sunCol: "#d8d0ec", sunI: 0.9, amb: "#6a6688", ambI: 0.62, fog: "#3a3a58", near: 14, far: 140, stars: 0.3 };
export const PEARL_FAJR: Light = { top: "#4a5a8a", mid: "#b4a8c4", low: "#f2dcd2", sun: [0.45, 0.22, 0.85], sunCol: "#ffe4d4", sunI: 1.3, amb: "#a8a2bc", ambI: 0.9, fog: "#c4b8cc", near: 24, far: 220, stars: 0 };

// ------------------------------------------------------------------ Ghar (the poor compound at night)
export const GHAR = {
  // room (interior): x -2.8..2.8, z -4.3..-0.3; walls 0.3 thick; height 2.6
  X0: -2.8,
  X1: 2.8,
  Z_BACK: -4.3,
  Z_FRONT: -0.3,
  H: 2.6,
  DOOR_X: 0.55, // half width of the doorway
  DOOR_H: 1.9,
  HOLE: [1.25, -2.55] as [number, number], // smoke hole (x, z) in the roof, 0.6 m square
  MAT: [0.35, 0, -1.25] as V3,
  MATKA: [1.95, 0, -2.1] as V3,
  NICHE: [-0.5, 1.25, -4.28] as V3,
  BASIN: [-0.55, 0, -1.95] as V3,
  MALIK: [-1.5, 0, -2.85] as V3,
  // yard: z 0..4.6, front wall 4.6..5.0 (height 2.3), side walls at x = ±4.2
  YARD_WALL_Z: 4.6,
  YARD_WALL_H: 2.3,
  OVEN: [-2.9, 0, 2.6] as V3,
  MOON: [46, 103, 165] as V3, // placed so the frame-0 camera (low in the yard) sees it right behind the thief on the wall
};
const ROOM_T = 0.3;

/** The ripple of water in the basin (0..1 strength). */
const Basin: React.FC<{ at: V3; t: number; ripple: number; moon: number }> = ({ at, t, ripple, moon }) => (
  <group position={at}>
    <Cyl p={[0, 0.12, 0]} r={0.36} r2={0.26} h={0.24} c="#8a5434" open />
    <Cyl p={[0, 0.005, 0]} r={0.26} h={0.01} c="#7a4628" />
    <mesh position={[0, 0.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[0.33, 32]} />
      <meshStandardMaterial color="#0e2420" roughness={0.1} metalness={0.2} emissive="#9ec8bc" emissiveIntensity={0.02 + moon * 0.05} />
    </mesh>
    {[0, 1, 2].map((i) => {
      const ph = (t * 0.9 + i / 3) % 1;
      return (
        <mesh key={i} position={[0.04, 0.203, -0.02]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.02 + ph * 0.28, 0.03 + ph * 0.28, 32]} />
          <meshBasicMaterial color="#e8fff6" transparent opacity={ripple * (1 - ph) * 0.55} depthWrite={false} />
        </mesh>
      );
    })}
    {/* a small clay lota beside it */}
    <group position={[-0.44, 0, 0.1]} scale={0.42}>
      <mesh geometry={potGeo} castShadow>
        <meshStandardMaterial color="#a8643c" roughness={0.8} side={THREE.DoubleSide} />
      </mesh>
    </group>
  </group>
);

export const Ghar: React.FC<{ t: number; mat?: number; lid?: number; dawn?: number; ripple?: number; morning?: number }> = ({ t, mat = 0, lid = 0, dawn = 0, ripple = 0, morning = 0 }) => {
  const G = GHAR;
  const L = morning > 0 ? mixLight(PRE_DAWN, PEARL_FAJR, morning) : mixLight(MOON_MILK, PRE_DAWN, dawn);
  const moon = 1 - Math.max(dawn * 0.6, morning);
  const wall = { c: "#ffffff", map: tex("plaster", [2.2, 1.2], plasterTex) };
  const [hx, hz] = G.HOLE;
  const roofY = G.H + 0.06;
  const cloud = 0.85 + 0.15 * Math.sin(t * 0.35); // a thin cloud crossing the moon
  const curtain = Math.sin(t * 1.4) * 0.08 + Math.sin(t * 3.1) * 0.03;
  return (
    <group>
      <Atmosphere L={L} at={[0, 0, -1]} shadow={10} />
      {/* the moon (milk white, soft halo) */}
      <group position={G.MOON}>
        <mesh>
          <sphereGeometry args={[9, 24, 16]} />
          <meshBasicMaterial color={new THREE.Color("#f6fff4").multiplyScalar(1.5 * moon + 0.3)} fog={false} toneMapped={false} />
        </mesh>
        {[2.4, 4.2].map((k, i) => (
          <mesh key={i}>
            <sphereGeometry args={[9 * k, 24, 16]} />
            <meshBasicMaterial color="#cfe6da" transparent opacity={[0.14, 0.05][i] * moon} depthWrite={false} fog={false} />
          </mesh>
        ))}
      </group>
      {/* ground: packed earth everywhere, floor plaster inside */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[160, 160]} />
        <meshStandardMaterial color="#c8c4b8" roughness={0.95} map={tex("earth", [30, 30], earthTex)} />
      </mesh>
      <Box p={[0, 0.01, (G.Z_BACK + G.Z_FRONT) / 2]} s={[G.X1 - G.X0, 0.02, G.Z_FRONT - G.Z_BACK]} m={{ c: "#a89878", map: tex("earth", [3, 2], earthTex) }} shadow={false} />
      {/* room walls: back, sides, front with the doorway */}
      <Box p={[0, G.H / 2, G.Z_BACK - ROOM_T / 2]} s={[G.X1 - G.X0 + 2 * ROOM_T, G.H, ROOM_T]} m={wall} />
      <Box p={[G.X0 - ROOM_T / 2, G.H / 2, (G.Z_BACK + G.Z_FRONT) / 2]} s={[ROOM_T, G.H, G.Z_FRONT - G.Z_BACK]} m={wall} />
      <Box p={[G.X1 + ROOM_T / 2, G.H / 2, (G.Z_BACK + G.Z_FRONT) / 2]} s={[ROOM_T, G.H, G.Z_FRONT - G.Z_BACK]} m={wall} />
      <Box p={[(G.X0 - ROOM_T - G.DOOR_X) / 2, G.H / 2, G.Z_FRONT + ROOM_T / 2]} s={[-G.DOOR_X - G.X0 + ROOM_T, G.H, ROOM_T]} m={wall} />
      <Box p={[(G.X1 + ROOM_T + G.DOOR_X) / 2, G.H / 2, G.Z_FRONT + ROOM_T / 2]} s={[G.X1 + ROOM_T - G.DOOR_X, G.H, ROOM_T]} m={wall} />
      <Box p={[0, (G.H + G.DOOR_H) / 2, G.Z_FRONT + ROOM_T / 2]} s={[2 * G.DOOR_X, G.H - G.DOOR_H, ROOM_T]} m={wall} />
      {/* door frame + a sack curtain swaying in the doorway, tied back on one side */}
      <Box p={[0, G.DOOR_H + 0.05, G.Z_FRONT + ROOM_T + 0.02]} s={[2 * G.DOOR_X + 0.2, 0.1, 0.08]} m={{ c: "#4a3420" }} />
      <mesh position={[-G.DOOR_X + 0.2, G.DOOR_H / 2 + 0.05, G.Z_FRONT + ROOM_T + 0.05]} rotation={[curtain, 0, curtain * 0.5]}>
        <planeGeometry args={[0.42, G.DOOR_H - 0.1, 1, 6]} />
        <meshStandardMaterial color="#7a6844" roughness={1} side={THREE.DoubleSide} />
      </mesh>
      {/* the empty niche (taaq) in the back wall */}
      <Box p={[G.NICHE[0], G.NICHE[1], G.Z_BACK + 0.02]} s={[0.5, 0.55, 0.05]} m={{ c: "#2a2218" }} shadow={false} />
      <Box p={[G.NICHE[0], G.NICHE[1] - 0.3, G.Z_BACK + 0.08]} s={[0.6, 0.05, 0.16]} m={{ c: "#8a7454" }} />
      {/* a peg with an old shawl: the only other thing in the room */}
      <Cyl p={[G.X0 + 0.08, 1.75, -3.0]} r={0.025} h={0.18} c="#4a3420" rot={[0, 0, Math.PI / 2]} />
      <mesh position={[G.X0 + 0.04, 1.42, -3.0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[0.38, 0.62]} />
        <meshStandardMaterial color="#4a5a52" roughness={1} side={THREE.DoubleSide} />
      </mesh>
      {/* roof: palm-trunk beams and reed thatch, built round the smoke hole */}
      {Array.from({ length: 6 }, (_, i) => {
        const x = G.X0 + 0.45 + i * 0.98;
        return <Cyl key={i} p={[x, roofY - 0.08, (G.Z_BACK + G.Z_FRONT) / 2]} r={0.08} h={G.Z_FRONT - G.Z_BACK + 0.7} c="#5a4632" rot={[Math.PI / 2, 0, 0]} map={tex("trunk", [1, 3], trunkTex)} />;
      })}
      {(() => {
        const rx0 = G.X0 - ROOM_T, rx1 = G.X1 + ROOM_T, rz0 = G.Z_BACK - ROOM_T, rz1 = G.Z_FRONT + ROOM_T;
        const reed = { c: "#d8d0c0", map: tex("reed", [6, 1], reedTex) };
        const a = hx - 0.3, b = hx + 0.3, c = hz - 0.3, d = hz + 0.3;
        return (
          <>
            <Box p={[(rx0 + a) / 2, roofY, (rz0 + rz1) / 2]} s={[a - rx0, 0.1, rz1 - rz0]} m={reed} />
            <Box p={[(b + rx1) / 2, roofY, (rz0 + rz1) / 2]} s={[rx1 - b, 0.1, rz1 - rz0]} m={reed} />
            <Box p={[hx, roofY, (rz0 + c) / 2]} s={[0.6, 0.1, c - rz0]} m={reed} />
            <Box p={[hx, roofY, (d + rz1) / 2]} s={[0.6, 0.1, rz1 - d]} m={reed} />
            <Box p={[0, roofY + 0.12, (rz0 + rz1) / 2]} s={[rx1 - rx0 + 0.1, 0.14, rz1 - rz0 + 0.1]} m={{ c: "#5a4c36" }} shadow={false} />
          </>
        );
      })()}
      {/* the moon shaft through the smoke hole (dims a little as a thin cloud crosses), dust in it */}
      <Shafts3D beams={[{ from: [hx, roofY, hz], to: [GHAR.MAT[0], 0.02, GHAR.MAT[2]], r: 0.55 }]} color={morning > 0 ? "#ffe8d8" : "#e6fff2"} opacity={0.06 * cloud * (0.5 + moon * 0.5)} />
      <Dust3D c={[(hx + GHAR.MAT[0]) / 2, 0.2, (hz + GHAR.MAT[2]) / 2]} t={t} r={0.7} n={160} color="#eafff2" size={0.012} />
      <pointLight position={[hx - 0.5, 0.5, hz + 0.9]} color={morning > 0 ? "#ffe0cc" : "#d8f0e4"} intensity={2.2 * cloud * (0.4 + moon * 0.6) + morning * 3} distance={4.5} decay={2} />
      {/* doorway spill (moon in the yard) */}
      <pointLight position={[0, 1.2, 0.6]} color={dawn > 0.5 || morning > 0 ? "#c8b8e0" : "#a8d0c0"} intensity={1.1 + dawn * 1.4 + morning * 3} distance={4} decay={2} />
      {/* the reed mat: its near corner lifts with `mat` */}
      <group position={[GHAR.MAT[0], 0.025, GHAR.MAT[2]]}>
        <Box p={[0, 0, 0.12]} s={[1.5, 0.02, 0.76]} m={{ c: "#ffffff", map: tex("mat", [3, 1.5], matTex) }} shadow={false} />
        <group position={[0, 0, -0.26]} rotation={[-mat * 1.05, 0, 0]}>
          <Box p={[0, 0, -0.13]} s={[1.5, 0.02, 0.26]} m={{ c: "#ffffff", map: tex("mat", [3, 0.5], matTex) }} />
        </group>
      </group>
      <Matka at={GHAR.MATKA} s={1.05} lid={lid} />
      <Basin at={GHAR.BASIN} t={t} ripple={ripple} moon={moon} />
      {/* the owner's prayer spot: a small worn cloth in the dark corner */}
      <Box p={[GHAR.MALIK[0], 0.022, GHAR.MALIK[2] - 0.15]} s={[0.7, 0.012, 1.0]} m={{ c: "#3c4a3a" }} shadow={false} />
      {/* ------------------------------------------------ the yard */}
      <Mud p={[0, G.YARD_WALL_H / 2, G.YARD_WALL_Z + 0.2]} s={[8.8, G.YARD_WALL_H, 0.4]} tint="#e8ece4" />
      <Mud p={[-4.4, G.YARD_WALL_H / 2, 2.3]} s={[0.4, G.YARD_WALL_H, 5.2]} tint="#e8ece4" />
      <Mud p={[4.4, G.YARD_WALL_H / 2, 2.3]} s={[0.4, G.YARD_WALL_H, 5.2]} tint="#e8ece4" />
      <Box p={[0, G.YARD_WALL_H + 0.05, G.YARD_WALL_Z + 0.2]} s={[8.9, 0.1, 0.5]} m={{ c: "#6a5a44" }} />
      {/* rubble steps the thief comes down on, a cold clay oven, a dry channel, a broken pot */}
      {[
        [1.6, 4.25, 0.32],
        [2.2, 4.3, 0.22],
        [1.1, 4.32, 0.18],
      ].map(([x, z, h], i) => (
        <Box key={i} p={[x, h / 2, z]} s={[0.5, h, 0.4]} rot={[0, H(i, 3), 0]} m={{ c: "#9a8a72" }} />
      ))}
      <Cyl p={[G.OVEN[0], 0.42, G.OVEN[2]]} r={0.38} r2={0.55} h={0.84} c="#8a5c3c" />
      <Cyl p={[G.OVEN[0], 0.85, G.OVEN[2]]} r={0.2} h={0.03} c="#1a120c" />
      <Box p={[2.9, 0.02, 1.8]} s={[0.24, 0.04, 4.6]} m={{ c: "#5a4c3a" }} shadow={false} />
      <Matka at={[3.4, 0, 3.5]} s={0.6} />
      <group position={[-3.6, 0, 3.9]} rotation={[0, 0, 1.4]}>
        <mesh geometry={potGeo} scale={0.5}>
          <meshStandardMaterial color="#8a5434" roughness={0.9} side={THREE.DoubleSide} />
        </mesh>
      </group>
      {/* date palms outside, leaning over the walls; neighbour roofs */}
      <Palm at={[-5.4, 0, 6.2]} h={8.5} seed={3} t={t} />
      <Palm at={[5.8, 0, 7.6]} h={9.5} seed={7} t={t + 1.3} />
      <Palm at={[-6.4, 0, -6.5]} h={9} seed={11} t={t + 0.7} />
      <Palm at={[4.6, 0, -7.4]} h={7.5} seed={5} t={t + 2.1} />
      {Array.from({ length: 10 }, (_, i) => {
        const side = i % 2 ? 1 : -1;
        const z = -12 + Math.floor(i / 2) * 7 + H(i, 91) * 3;
        const h = 2.8 + H(i, 92) * 1.6;
        return <Mud key={i} p={[side * (10 + H(i, 93) * 4), h / 2, z]} s={[5 + H(i, 94) * 3, h, 5]} tint="#9aa49a" />;
      })}
    </group>
  );
};

// ------------------------------------------------------------------ Masjid (old Basra mosque at Fajr)
export const MASJID = {
  QIBLA_Z: -8,
  FRONT_Z: 0, // open arcade onto the courtyard
  X: 7,
  H: 3.8,
  COLS_X: [-5.4, -1.8, 1.8, 5.4],
  COLS_Z: [-1.6, -4.6],
};
const Lamp: React.FC<{ at: V3; t: number; i: number; level: number }> = ({ at, t, i, level }) => {
  const f = level * (1 + Math.sin(t * 11 + i) * 0.06 + Math.sin(t * 23 + i * 2) * 0.04);
  return (
    <group position={at}>
      <Cyl p={[0, 0.5, 0]} r={0.006} h={1.0} c="#2a2018" seg={4} />
      <Cyl p={[0, 0, 0]} r={0.12} r2={0.07} h={0.1} c="#8a5434" />
      <mesh position={[0, 0.09, 0]}>
        <sphereGeometry args={[0.03, 8, 6]} />
        <meshBasicMaterial color={new THREE.Color("#ffc070").multiplyScalar(2 * f)} toneMapped={false} />
      </mesh>
      <pointLight position={[0, 0.1, 0]} color="#ffb870" intensity={2.4 * f} distance={4} decay={2} />
    </group>
  );
};
export const Masjid: React.FC<{ t: number; light?: number }> = ({ t, light = 0 }) => {
  const M = MASJID;
  const L = mixLight(PRE_DAWN, PEARL_FAJR, 0.55 + light * 0.45);
  const wall = { c: "#fffdf8", map: tex("plaster", [4, 1.2], plasterTex) };
  return (
    <group>
      <Atmosphere L={L} at={[0, 0, -3]} shadow={14} />
      <hemisphereLight args={["#fbeef4", "#9a8a7c", 1.1 + light * 0.4]} />
      <pointLight position={[0, 2.2, 1.5]} color="#ffe8e0" intensity={6 + light * 4} distance={14} decay={1.5} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial color="#d8ccc0" roughness={0.95} map={tex("earth", [36, 36], earthTex)} />
      </mesh>
      {/* reed mats in rows over the hall floor */}
      {Array.from({ length: 5 }, (_, r) => (
        <Box key={r} p={[0, 0.012, -1 - r * 1.4]} s={[2 * M.X - 0.4, 0.015, 1.2]} m={{ c: "#ffffff", map: tex("mat", [10, 1], matTex) }} shadow={false} />
      ))}
      {/* qibla wall with a plain mihrab niche; side walls */}
      <Box p={[0, M.H / 2, M.QIBLA_Z - 0.2]} s={[2 * M.X + 0.8, M.H, 0.4]} m={wall} />
      <Box p={[0, 1.15, M.QIBLA_Z + 0.02]} s={[1.0, 2.3, 0.06]} m={{ c: "#6a5a4a" }} shadow={false} />
      <mesh position={[0, 2.3, M.QIBLA_Z + 0.03]}>
        <circleGeometry args={[0.5, 24, 0, Math.PI]} />
        <meshStandardMaterial color="#6a5a4a" />
      </mesh>
      <Box p={[-M.X - 0.2, M.H / 2, -4]} s={[0.4, M.H, 8.4]} m={wall} />
      <Box p={[M.X + 0.2, M.H / 2, -4]} s={[0.4, M.H, 8.4]} m={wall} />
      {/* palm-trunk pillars + the front arcade posts */}
      {M.COLS_X.flatMap((x) => [...M.COLS_Z, M.FRONT_Z].map((z) => <Cyl key={`${x}:${z}`} p={[x, M.H / 2, z]} r={0.16} r2={0.19} h={M.H} c="#7a6450" map={tex("trunk", [1, 4], trunkTex)} />))}
      {/* roof: beams + reed, with a gap strip that lets the dawn in */}
      {Array.from({ length: 9 }, (_, i) => (
        <Cyl key={i} p={[0, M.H, -0.2 - i * 0.98]} r={0.09} h={2 * M.X + 0.8} c="#5a4632" rot={[0, 0, Math.PI / 2]} map={tex("trunk", [1, 4], trunkTex)} />
      ))}
      <Box p={[0, M.H + 0.12, -5.2]} s={[2 * M.X + 0.8, 0.1, 6.0]} m={{ c: "#d8d0c0", map: tex("reed", [12, 1], reedTex) }} />
      <Box p={[0, M.H + 0.12, -0.9]} s={[2 * M.X + 0.8, 0.1, 1.6]} m={{ c: "#d8d0c0", map: tex("reed", [12, 1], reedTex) }} />
      <Shafts3D beams={[{ from: [-2, M.H + 0.1, -2.2], to: [-1.0, 0.02, -1.0], r: 0.8 }, { from: [3, M.H + 0.1, -2.2], to: [4.0, 0.02, -1.0], r: 0.8 }]} color="#ffe8f0" opacity={0.04 + light * 0.03} />
      {/* hanging clay lamps, still burning */}
      {[-3.6, 0, 3.6].flatMap((x, i) => [-3.1, -6.2].map((z, j) => <Lamp key={`${i}${j}`} at={[x, 2.5, z]} t={t} i={i * 2 + j} level={1 - light * 0.5} />))}
      {/* the courtyard: low walls, a well, palms, the town beyond in pearl haze */}
      <Mud p={[0, 0.9, 9]} s={[16, 1.8, 0.4]} tint="#f4ece8" />
      <Mud p={[-8, 0.9, 4.5]} s={[0.4, 1.8, 9]} tint="#f4ece8" />
      <Mud p={[8, 0.9, 4.5]} s={[0.4, 1.8, 9]} tint="#f4ece8" />
      <Cyl p={[-3.5, 0.4, 5.2]} r={0.55} h={0.8} c="#a88c70" />
      <Palm at={[4.5, 0, 5.8]} h={8} seed={13} t={t} />
      <Palm at={[-6, 0, 7.5]} h={9} seed={17} t={t + 0.9} />
      <Palm at={[9.5, 0, 12]} h={10} seed={19} t={t + 1.7} />
      {Array.from({ length: 12 }, (_, i) => {
        const x = (i - 6) * 6 + H(i, 101) * 3;
        const h = 3 + H(i, 102) * 4;
        return <Mud key={i} p={[x, h / 2, 22 + H(i, 103) * 10]} s={[4 + H(i, 104) * 3, h, 4]} tint="#c8bccc" />;
      })}
      {/* minaret over the arcade (seen from inside through the gap / from the yard) */}
      <Mud p={[6.2, 4.5, 1.2]} s={[1.0, 9, 1.0]} tint="#f2e8e2" />
      <Box p={[6.2, 9.2, 1.2]} s={[1.3, 0.3, 1.3]} m={{ c: "#8a7a6a" }} />
      <Dust3D c={[0, 0.4, -2.5]} t={t} r={4} n={200} color="#fff0e8" size={0.014} />
    </group>
  );
};
