// Parinda3D: hybrid-3D sets for langda-parinda (Shaqiq Balkhi and the crippled bird, Tazkirat al-Awliya).
// New look (LOOKS-LOG), three places far apart (the world swaps place, the camera never sees two at once):
//  - Kothri: a Balkh merchant's store-room at PRE-DAWN (rose-violet sky in the window, a lamp burned low): plaster
//    walls, shelves of silk bolts, a low desk with a ledger, coin stacks and a coin bag, a woven rug, Balkh roofs and a
//    blue dome outside the window.
//  - Veerana: a stony grey-ochre steppe in hard silver-blue late morning: ruined caravanserai walls with a broken
//    arch, a dead mulberry tree, thorn bushes, poplars and the snowy Hindu Kush far away, a flat stone where the
//    crippled bird sits.
//  - Chowk: the Balkh masjid courtyard in a GOLD MORNING: a blue-tiled iwan with a pointed arch, a turquoise ribbed dome
//    and two minarets, a raised floor with a prayer rug inside the iwan; along the east side an arcade of shops, one of
//    them his (`shut` 0..1 lowers its wooden shutter), cloth bolts and bread baskets inside; pigeons on the bricks.
//  - Sparrow3D: a small brown bird for close-ups (eye with a glint, open/close beak, a seed, wings that flap or
//    hang broken, hop and peck).
// Driven by t (seconds) and plain numbers only; no Math.random. Nothing depicts Allah, angels or a Prophet.

import React, { useMemo } from "react";
import * as THREE from "three";
import { canvasTex, hash2, type V3 } from "./World3D";
import { Atmosphere, Dust3D, Flock3D, Shafts3D, type Light } from "./Feel3D";

const H = (i: number, k = 0) => hash2(i * 1.37 + k * 7.13, k * 3.31 + i * 0.71);

// ------------------------------------------------------------------ lights
export const DAWN_ROSE: Light = {
  top: "#241a4a",
  mid: "#7a4e86",
  low: "#f0a088",
  sun: [0.1, 0.12, -1],
  sunCol: "#ffb090",
  sunI: 0.7,
  amb: "#7a6a98",
  ambI: 0.55,
  fog: "#3a2c4a",
  near: 14,
  far: 90,
  stars: 0.4,
};
export const STEPPE: Light = {
  top: "#2a64b4",
  mid: "#9ccbe6",
  low: "#efe6d2",
  sun: [0.45, 0.8, 0.4],
  sunCol: "#fff6e6",
  sunI: 3.0,
  amb: "#c8d4e4",
  ambI: 0.9,
  fog: "#d8e0e4",
  near: 40,
  far: 420,
  stars: 0,
};
export const GOLD_MORNING: Light = {
  top: "#2c6cc4",
  mid: "#a8d0ee",
  low: "#ffe6b8",
  sun: [0.75, 0.42, 0.5],
  sunCol: "#ffe2b0",
  sunI: 2.8,
  amb: "#e0d2c0",
  ambI: 0.95,
  fog: "#f0dcb8",
  near: 30,
  far: 260,
  stars: 0,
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
const plasterTex = () =>
  canvasTex(256, 256, (c) => {
    c.fillStyle = "#eadcc4";
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1400; i++) {
      c.fillStyle = `rgba(${H(i, 4) > 0.5 ? "255,250,240" : "120,90,60"},${0.03 + H(i, 5) * 0.06})`;
      c.beginPath();
      c.arc(H(i, 1) * 256, H(i, 2) * 256, 1 + H(i, 3) * 9, 0, Math.PI * 2);
      c.fill();
    }
  });
const rugTex = () =>
  canvasTex(256, 384, (c) => {
    c.fillStyle = "#8a1e22";
    c.fillRect(0, 0, 256, 384);
    c.strokeStyle = "#e8c070";
    c.lineWidth = 10;
    c.strokeRect(14, 14, 228, 356);
    c.strokeStyle = "#1e2a5a";
    c.lineWidth = 16;
    c.strokeRect(34, 34, 188, 316);
    for (let i = 0; i < 5; i++) {
      const y = 80 + i * 56;
      c.fillStyle = i % 2 ? "#e8c070" : "#1e2a5a";
      c.beginPath();
      c.moveTo(128, y - 22);
      c.lineTo(160, y);
      c.lineTo(128, y + 22);
      c.lineTo(96, y);
      c.closePath();
      c.fill();
      c.fillStyle = "#c86a30";
      c.fillRect(124, y - 4, 8, 8);
    }
  });
const stoneTex = () =>
  canvasTex(512, 512, (c) => {
    c.fillStyle = "#b8a68a";
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 3800; i++) {
      const g = 120 + Math.floor(H(i, 1) * 90);
      c.fillStyle = `rgba(${g + 20},${g + 6},${g - 18},${0.25 + H(i, 2) * 0.4})`;
      c.beginPath();
      c.ellipse(
        H(i, 3) * 512,
        H(i, 4) * 512,
        1 + H(i, 5) * 6,
        1 + H(i, 6) * 4,
        H(i, 7) * 3,
        0,
        Math.PI * 2,
      );
      c.fill();
    }
    for (let i = 0; i < 160; i++) {
      c.fillStyle = `rgba(90,96,60,${0.15 + H(i, 9) * 0.2})`;
      c.fillRect(H(i, 10) * 512, H(i, 11) * 512, 2, 6 + H(i, 12) * 8);
    }
  });
const mudBrickTex = () =>
  canvasTex(256, 256, (c) => {
    c.fillStyle = "#b08a62";
    c.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 16)
      for (let x = (y / 16) % 2 ? -16 : 0; x < 256; x += 32) {
        const i = x * 7 + y;
        c.fillStyle = `rgba(${150 + H(i, 1) * 40},${110 + H(i, 2) * 30},${70 + H(i, 3) * 20},1)`;
        c.fillRect(x + 1, y + 1, 30, 14);
      }
    for (let i = 0; i < 500; i++) {
      c.fillStyle = `rgba(80,60,40,${0.05 + H(i, 8) * 0.1})`;
      c.fillRect(H(i, 6) * 256, H(i, 7) * 256, 3, 3);
    }
  });
const brickFloorTex = () =>
  canvasTex(256, 256, (c) => {
    c.fillStyle = "#a86a48";
    c.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32)
      for (let x = 0; x < 256; x += 32) {
        const i = x + y * 9;
        const g = (dx: number, dy: number, w: number, h: number) => {
          c.fillStyle = `rgb(${190 + H(i + dx, 1) * 40},${120 + H(i + dy, 2) * 30},${82 + H(i, 3) * 20})`;
          c.fillRect(x + dx, y + dy, w, h);
        };
        if (((x + y) / 32) % 2) {
          g(1, 1, 30, 14);
          g(1, 17, 30, 14);
        } else {
          g(1, 1, 14, 30);
          g(17, 1, 14, 30);
        }
      }
  });
const tileTex = () =>
  canvasTex(256, 256, (c) => {
    c.fillStyle = "#1a4a9a";
    c.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 64)
      for (let x = 0; x < 256; x += 64) {
        c.fillStyle = "#2ab0c8";
        c.beginPath();
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
          const r = k % 2 ? 16 : 30;
          c.lineTo(x + 32 + Math.cos(a) * r, y + 32 + Math.sin(a) * r);
        }
        c.closePath();
        c.fill();
        c.fillStyle = "#f2e6c8";
        c.beginPath();
        c.arc(x + 32, y + 32, 8, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "#e8b64a";
        c.fillRect(x - 3, y - 3, 6, 6);
      }
    c.strokeStyle = "rgba(10,20,50,0.5)";
    c.lineWidth = 2;
    for (let i = 0; i <= 256; i += 64) {
      c.beginPath();
      c.moveTo(i, 0);
      c.lineTo(i, 256);
      c.moveTo(0, i);
      c.lineTo(256, i);
      c.stroke();
    }
  });

// ------------------------------------------------------------------ helpers
type Mat = {
  c: string;
  map?: THREE.Texture;
  r?: number;
  m?: number;
  e?: string;
  ei?: number;
  side?: THREE.Side;
};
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
const Box: React.FC<{ p: V3; s: V3; m: Mat; rot?: V3; shadow?: boolean }> = ({
  p,
  s,
  m,
  rot,
  shadow = true,
}) => (
  <mesh position={p} scale={s} rotation={rot} castShadow={shadow} receiveShadow>
    <boxGeometry args={[1, 1, 1]} />
    <M m={m} />
  </mesh>
);
const Cyl: React.FC<{
  p: V3;
  r: number;
  r2?: number;
  h: number;
  m: Mat;
  rot?: V3;
  seg?: number;
}> = ({ p, r, r2, h, m, rot, seg = 16 }) => (
  <mesh position={p} rotation={rot} castShadow receiveShadow>
    <cylinderGeometry args={[r, r2 ?? r, h, seg]} />
    <M m={m} />
  </mesh>
);
const Ball: React.FC<{ p: V3; r: number; s?: V3; m: Mat; rot?: V3 }> = ({
  p,
  r,
  s,
  m,
  rot,
}) => (
  <mesh position={p} scale={s} rotation={rot} castShadow>
    <sphereGeometry args={[r, 16, 12]} />
    <M m={m} />
  </mesh>
);
/** a flat wall (in its own x/y) with one pointed-arch hole, extruded `d` deep */
const archWall = (w: number, h: number, aw: number, ah: number, d: number) => {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, h);
  s.lineTo(-w / 2, h);
  s.closePath();
  const hole = new THREE.Path();
  const r = aw / 2;
  const spring = ah - r * 1.25;
  hole.moveTo(-r, 0);
  hole.lineTo(-r, spring);
  hole.quadraticCurveTo(-r, ah - r * 0.25, 0, ah);
  hole.quadraticCurveTo(r, ah - r * 0.25, r, spring);
  hole.lineTo(r, 0);
  hole.closePath();
  s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, {
    depth: d,
    bevelEnabled: false,
    curveSegments: 18,
  });
  g.translate(0, 0, -d / 2);
  return g;
};
const geoCache: Record<string, THREE.BufferGeometry> = {};
const geo = (k: string, make: () => THREE.BufferGeometry) =>
  (geoCache[k] ??= make());

// ------------------------------------------------------------------ the sparrow
export type SparrowPose = {
  flap?: number;
  broken?: number;
  hop?: number;
  peck?: number;
  beak?: number;
  seed?: number;
  ruffle?: number;
  head?: number;
  look?: number;
};
/** A small brown bird, about 16 cm long, facing -z. `flap` 0..1 wings beating, `broken` 0..1 the right wing hangs
 * twisted on the ground, `hop` lifts the body, `peck` dips the head, `beak` opens it, `seed` shows a grain in it. */
export const Sparrow3D: React.FC<{
  p: V3;
  rot?: number;
  s?: number;
  t: number;
  pose?: SparrowPose;
  tint?: string;
}> = ({ p, rot = 0, s = 1, t, pose = {}, tint = "#8a5a34" }) => {
  const {
    flap = 0,
    broken = 0,
    hop = 0,
    peck = 0,
    beak = 0,
    seed = 0,
    ruffle = 0,
    head = 0,
    look = 0,
  } = pose;
  const beat = Math.sin(t * 34) * flap;
  const brown: Mat = { c: tint, r: 0.75 };
  const dark: Mat = { c: "#4a2e1a", r: 0.7 };
  const cream: Mat = { c: "#efe0c4", r: 0.85 };
  const breathe = 1 + Math.sin(t * 5) * 0.025;
  return (
    <group
      position={[p[0], p[1] + hop * 0.06, p[2]]}
      rotation={[0, rot, 0]}
      scale={s}
    >
      <group position={[0, 0.045, 0]} scale={[breathe, breathe, 1]}>
        {/* body + belly + back stripes */}
        <Ball p={[0, 0, 0]} r={0.05} s={[0.85, 0.8, 1.35]} m={brown} />
        <Ball
          p={[0, -0.014, -0.012]}
          r={0.045}
          s={[0.75, 0.65, 1.15]}
          m={cream}
        />
        {[-0.012, 0.012].map((x, i) => (
          <Box
            key={i}
            p={[x, 0.036, 0.01]}
            s={[0.006, 0.006, 0.06]}
            m={dark}
            shadow={false}
          />
        ))}
        {ruffle > 0 &&
          [0, 1, 2, 3, 4].map((i) => (
            <mesh
              key={i}
              position={[
                (H(i, 1) - 0.5) * 0.06,
                0.02 + H(i, 2) * 0.02,
                (H(i, 3) - 0.5) * 0.08,
              ]}
              rotation={[H(i, 4) * 1.2, 0, (H(i, 5) - 0.5) * 2]}
              scale={ruffle}
            >
              <coneGeometry args={[0.006, 0.026, 4]} />
              <M m={brown} />
            </mesh>
          ))}
        {/* tail */}
        <Box
          p={[0, 0.012, 0.085]}
          s={[0.034, 0.006, 0.06]}
          rot={[0.35 - hop * 0.3, 0, 0]}
          m={dark}
        />
        {/* head */}
        <group
          position={[0, 0.04 - peck * 0.035, -0.05 - peck * 0.02]}
          rotation={[peck * 0.9 + head, look, 0]}
        >
          <Ball p={[0, 0, 0]} r={0.031} m={brown} />
          <Ball
            p={[0, 0.014, 0.004]}
            r={0.026}
            s={[1, 0.55, 1]}
            m={{ c: "#6a5a54", r: 0.8 }}
          />
          {[-1, 1].map((sd) => (
            <group key={sd} position={[sd * 0.024, 0.006, -0.012]}>
              <Ball p={[0, 0, 0]} r={0.0075} m={{ c: "#0e0a08", r: 0.2 }} />
              <Ball
                p={[sd * 0.002, 0.003, -0.005]}
                r={0.0022}
                m={{ c: "#ffffff", e: "#ffffff", ei: 0.6 }}
              />
            </group>
          ))}
          {/* the beak: two cones that open */}
          <mesh
            position={[0, 0.0, -0.032]}
            rotation={[-Math.PI / 2 + beak * 0.25, 0, 0]}
          >
            <coneGeometry args={[0.009, 0.022, 6]} />
            <M m={{ c: "#e0a83a", r: 0.5 }} />
          </mesh>
          <mesh
            position={[0, -0.006, -0.03]}
            rotation={[-Math.PI / 2 - beak * 0.4, 0, 0]}
            scale={[0.85, 0.85, 0.85]}
          >
            <coneGeometry args={[0.008, 0.02, 6]} />
            <M m={{ c: "#c88a2a", r: 0.5 }} />
          </mesh>
          {seed > 0 && (
            <Ball
              p={[0, -0.003, -0.045]}
              r={0.0065 * seed}
              s={[1, 0.8, 1.5]}
              m={{ c: "#f2d070", r: 0.4, e: "#ffd860", ei: 0.25 }}
            />
          )}
        </group>
        {/* wings: the left always folds/flaps, the right one can hang broken */}
        {[-1, 1].map((sd) => {
          const isBroken = sd === 1 && broken > 0;
          const open = flap > 0 ? 0.25 + Math.abs(beat) * 0.9 : 0.05;
          const rz = isBroken
            ? -0.9 * broken - Math.sin(t * 1.3) * 0.04
            : sd * (beat * 1.2 + open * 0.4);
          const ry = isBroken ? 0.4 * broken : 0;
          return (
            <group
              key={sd}
              position={[
                sd * 0.034,
                0.016 - (isBroken ? 0.02 * broken : 0),
                0.0,
              ]}
              rotation={[0, ry, rz]}
            >
              <mesh
                position={[sd * (0.03 + open * 0.04), 0, 0.012]}
                scale={[0.75 + open * 0.8, 0.12, 1]}
              >
                <sphereGeometry args={[0.05, 12, 8]} />
                <M m={brown} />
              </mesh>
              {[0, 1, 2].map((k) => (
                <Box
                  key={k}
                  p={[
                    sd * (0.03 + open * 0.05 + k * 0.012),
                    -0.002,
                    0.045 + k * 0.006,
                  ]}
                  s={[0.01, 0.004, 0.04]}
                  rot={[0, sd * 0.2 * k, 0]}
                  m={dark}
                  shadow={false}
                />
              ))}
            </group>
          );
        })}
      </group>
      {/* legs (tucked up in flight) */}
      {flap < 0.5 &&
        [-1, 1].map((sd) => (
          <group key={sd} position={[sd * 0.016, 0.022, 0.0]}>
            <Cyl p={[0, -0.011, 0]} r={0.0022} h={0.024} m={{ c: "#8a5a3a" }} />
            {[-0.4, 0, 0.4].map((a, k) => (
              <Box
                key={k}
                p={[Math.sin(a) * 0.006, -0.022, -Math.cos(a) * 0.008]}
                s={[0.002, 0.002, 0.014]}
                rot={[0, a, 0]}
                m={{ c: "#8a5a3a" }}
                shadow={false}
              />
            ))}
          </group>
        ))}
    </group>
  );
};

// ------------------------------------------------------------------ Kothri (pre-dawn store-room)
export const KOTHRI = {
  ORIGIN: [0, 0, 0] as V3,
  SEAT: [-0.35, 0, -0.55] as V3, // Shaqiq sits here, facing +z (the desk is in front of him)
  DESK: [-0.35, 0, 0.15] as V3,
  LAMP: [0.25, 0.42, 0.1] as V3,
  WINDOW: [0.9, 1.7, -2.2] as V3,
  DOOR: [1.95, 0, 1.0] as V3,
};
const silkCols = [
  "#c8283a",
  "#2a5aa8",
  "#e8b030",
  "#1e8a6a",
  "#8a2a8a",
  "#e86a2a",
  "#f2e6c8",
  "#3a2a6a",
];
export const Kothri: React.FC<{ t: number; lamp?: number; dawn?: number }> = ({
  t,
  lamp = 1,
  dawn = 0,
}) => {
  const O = KOTHRI.ORIGIN;
  const wall: Mat = { c: "#ffffff", map: tex("plaster", [2, 1], plasterTex) };
  const wood: Mat = { c: "#5a3820", r: 0.7 };
  const fl = 1 + Math.sin(t * 9) * 0.06 + Math.sin(t * 23) * 0.04;
  const L: Light = { ...DAWN_ROSE, sunI: DAWN_ROSE.sunI + dawn * 0.8 };
  return (
    <group>
      <Atmosphere L={L} at={O} shadow={6} />
      <group position={O}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[5, 4.6]} />
          <meshStandardMaterial color="#5a4030" roughness={1} />
        </mesh>
        <mesh
          rotation={[-Math.PI / 2, 0, 0.04]}
          position={[-0.3, 0.006, -0.2]}
          receiveShadow
        >
          <planeGeometry args={[2.2, 3.0]} />
          <meshStandardMaterial
            map={tex("rug", [1, 1], rugTex)}
            roughness={1}
          />
        </mesh>
        {/* back wall with the window hole (two parts + lintel + sill) */}
        <Box p={[-1.0, 1.5, -2.3]} s={[3.0, 3.0, 0.2]} m={wall} />
        <Box p={[2.0, 1.5, -2.3]} s={[1.0, 3.0, 0.2]} m={wall} />
        <Box p={[0.9, 0.6, -2.3]} s={[1.2, 1.2, 0.2]} m={wall} />
        <Box p={[0.9, 2.65, -2.3]} s={[1.2, 0.7, 0.2]} m={wall} />
        <Box p={[0.9, 1.22, -2.18]} s={[1.3, 0.06, 0.2]} m={wood} />
        {[0.55, 0.9, 1.25].map((x, i) => (
          <Box key={i} p={[x, 1.75, -2.3]} s={[0.03, 1.1, 0.03]} m={wood} />
        ))}
        {/* side walls, ceiling beams */}
        <Box p={[-2.5, 1.5, 0]} s={[0.2, 3.0, 4.6]} m={wall} />
        <Box p={[2.5, 1.5, -1.3]} s={[0.2, 3.0, 2.0]} m={wall} />
        <Box p={[2.5, 2.6, 1.0]} s={[0.2, 0.8, 2.6]} m={wall} />
        <Box p={[0, 3.02, 0]} s={[5, 0.06, 4.6]} m={{ c: "#3a2618" }} />
        {[-1.8, -0.9, 0, 0.9, 1.8].map((x, i) => (
          <Cyl
            key={i}
            p={[x, 2.9, 0]}
            r={0.07}
            h={4.6}
            rot={[Math.PI / 2, 0, 0]}
            m={wood}
            seg={8}
          />
        ))}
        {/* shelves of silk bolts on the left wall */}
        {[0.5, 1.15, 1.8, 2.45].map((y, row) => (
          <group key={row}>
            <Box p={[-2.2, y - 0.07, -0.6]} s={[0.45, 0.04, 2.8]} m={wood} />
            {Array.from({ length: 9 }, (_, k) => (
              <Cyl
                key={k}
                p={[-2.18, y + 0.08, -1.85 + k * 0.31]}
                r={0.12 + H(k + row * 9, 1) * 0.03}
                h={0.42}
                rot={[0, 0, Math.PI / 2]}
                m={{
                  c: silkCols[(k + row * 3) % silkCols.length],
                  r: 0.45,
                  m: 0.05,
                }}
              />
            ))}
          </group>
        ))}
        {/* the low desk: ledger, coin stacks, a coin bag, the lamp */}
        <group position={[KOTHRI.DESK[0], 0, KOTHRI.DESK[2]]}>
          <Box p={[0, 0.2, 0]} s={[1.3, 0.06, 0.6]} m={wood} />
          {[-0.58, 0.58].map((x) =>
            [-0.24, 0.24].map((z) => (
              <Box
                key={`${x}${z}`}
                p={[x, 0.09, z]}
                s={[0.06, 0.18, 0.06]}
                m={wood}
              />
            )),
          )}
          <Box
            p={[-0.25, 0.25, 0.02]}
            s={[0.36, 0.04, 0.26]}
            m={{ c: "#efe2c2", r: 0.9 }}
            rot={[0, 0.1, 0]}
          />
          <Box
            p={[-0.25, 0.27, 0.02]}
            s={[0.012, 0.01, 0.26]}
            m={{ c: "#5a2a1a" }}
            rot={[0, 0.1, 0]}
          />
          {[0, 1, 2, 3].map((k) => (
            <Cyl
              key={k}
              p={[
                0.12 + (k % 2) * 0.08,
                0.235 + 0.01 * Math.floor(k / 2),
                -0.08 + Math.floor(k / 2) * 0.09,
              ]}
              r={0.028}
              h={0.02 + (k % 3) * 0.02}
              m={{ c: "#e8b84a", r: 0.3, m: 0.85 }}
            />
          ))}
          <Ball
            p={[0.38, 0.3, -0.1]}
            r={0.1}
            s={[1, 0.95, 1]}
            m={{ c: "#8a5a32" }}
          />
          <Cyl
            p={[0.38, 0.4, -0.1]}
            r={0.03}
            r2={0.05}
            h={0.06}
            m={{ c: "#6a4022" }}
          />
        </group>
        <group position={KOTHRI.LAMP}>
          <Cyl
            p={[0, -0.18, 0]}
            r={0.04}
            r2={0.06}
            h={0.06}
            m={{ c: "#8a4a2a" }}
          />
          <Ball
            p={[0, -0.135, 0]}
            r={0.05}
            s={[1.3, 0.45, 1]}
            m={{ c: "#a85a30" }}
          />
          <mesh position={[0.05, -0.1, 0]} scale={[1, 1.6 * fl, 1]}>
            <sphereGeometry args={[0.018 * lamp, 10, 8]} />
            <meshBasicMaterial color="#ffd27a" />
          </mesh>
          <pointLight
            position={[0.05, -0.05, 0]}
            color="#ffb060"
            intensity={6 * lamp * fl}
            distance={6}
            decay={2}
          />
        </group>
        {/* a little cool light from the window and the city outside it */}
        <pointLight
          position={[0.9, 1.8, -1.6]}
          color="#c8a0e0"
          intensity={1.6 + dawn * 2}
          distance={5}
          decay={2}
        />
        <group position={[0, 0, -9]}>
          {Array.from({ length: 9 }, (_, i) => (
            <Box
              key={i}
              p={[-4 + i * 1.2, 0.8 + H(i, 1) * 1.6, -H(i, 2) * 6]}
              s={[1.0, 1.6 + H(i, 3) * 2.4, 1]}
              m={{ c: "#3a2c4a", r: 1 }}
              shadow={false}
            />
          ))}
          <Ball
            p={[2.2, 3.4, -8]}
            r={1.4}
            s={[1, 1.1, 1]}
            m={{ c: "#2a4a7a", r: 0.6 }}
          />
          <Cyl
            p={[3.9, 3.2, -8]}
            r={0.22}
            r2={0.28}
            h={6.4}
            m={{ c: "#3a3456" }}
          />
        </group>
        <Shafts3D
          beams={[{ from: [0.9, 1.8, -2.4], to: [-0.2, 0, 0.2], r: 0.5 }]}
          color="#e0b0e8"
          opacity={0.035 + dawn * 0.03}
        />
        <Dust3D
          c={[0, 0.9, -0.3]}
          t={t}
          r={1.4}
          n={60}
          color="#ffd8b0"
          size={0.012}
        />
      </group>
    </group>
  );
};

// ------------------------------------------------------------------ Veerana (stony steppe ruins)
export const VEERANA = {
  ORIGIN: [300, 0, 0] as V3,
  STONE: [300.0, 0, -0.4] as V3, // the flat stone the crippled bird sits on (top at y = STONE_TOP)
  STONE_TOP: 0.28,
  CAMEL: [303.2, 0, 1.4] as V3,
  ARRIVE: [300, 0, 3.6] as V3, // where Shaqiq comes from (walking -z)
};
export const veeranaBird = (): V3 => [
  VEERANA.STONE[0],
  VEERANA.STONE_TOP,
  VEERANA.STONE[2],
];
const Ruin: React.FC<{
  p: V3;
  w: number;
  h: number;
  rot?: number;
  seed: number;
  arch?: boolean;
}> = ({ p, w, h, rot = 0, seed, arch }) => {
  const mud: Mat = {
    c: "#ffffff",
    map: tex(
      "mud",
      [Math.max(1, Math.round(w / 2)), Math.max(1, Math.round(h / 2))],
      mudBrickTex,
    ),
  };
  const n = Math.max(3, Math.round(w / 0.6));
  return (
    <group position={p} rotation={[0, rot, 0]}>
      {arch ? (
        <mesh
          geometry={geo(`arch${w}${h}`, () =>
            archWall(w, h, w * 0.46, h * 0.72, 0.7),
          )}
          castShadow
          receiveShadow
        >
          <M m={mud} />
        </mesh>
      ) : (
        Array.from({ length: n }, (_, i) => {
          const hh = h * (0.45 + H(i + seed, 1) * 0.55);
          return (
            <Box
              key={i}
              p={[-w / 2 + (i + 0.5) * (w / n), hh / 2, 0]}
              s={[w / n + 0.02, hh, 0.7]}
              m={mud}
            />
          );
        })
      )}
      {Array.from({ length: 5 }, (_, i) => (
        <Box
          key={`r${i}`}
          p={[-w / 2 + H(i + seed, 4) * w, 0.1, 0.5 + H(i + seed, 5) * 0.6]}
          s={[0.3, 0.16, 0.22]}
          rot={[0, H(i, 6) * 3, 0.2]}
          m={{ c: "#a88460" }}
        />
      ))}
    </group>
  );
};
const Thorn: React.FC<{ p: V3; s: number; t: number; seed: number }> = ({
  p,
  s,
  t,
  seed,
}) => (
  <group
    position={p}
    scale={s}
    rotation={[
      0,
      Math.sin(t * 0.8 + seed) * 0.03,
      Math.sin(t * 1.1 + seed) * 0.03,
    ]}
  >
    {Array.from({ length: 7 }, (_, i) => (
      <Ball
        key={i}
        p={[
          (H(i + seed, 1) - 0.5) * 0.6,
          0.18 + H(i + seed, 2) * 0.25,
          (H(i + seed, 3) - 0.5) * 0.6,
        ]}
        r={0.16 + H(i + seed, 4) * 0.1}
        m={{ c: i % 2 ? "#6a6a3a" : "#8a7a4a", r: 1 }}
      />
    ))}
  </group>
);
const DeadTree: React.FC<{ p: V3; t: number }> = ({ p, t }) => {
  const bark: Mat = { c: "#6a5442", r: 1 };
  const br = (len: number, a: number, b: number, y: number, k: number) => (
    <group position={[0, y, 0]} rotation={[a, b, 0]}>
      <Cyl
        p={[0, len / 2, 0]}
        r={0.05 * k}
        r2={0.09 * k}
        h={len}
        m={bark}
        seg={7}
      />
    </group>
  );
  return (
    <group position={p} rotation={[0, 0, Math.sin(t * 0.7) * 0.004]}>
      <Cyl
        p={[0, 1.3, 0]}
        r={0.14}
        r2={0.26}
        h={2.6}
        m={bark}
        seg={9}
        rot={[0, 0, 0.08]}
      />
      {br(1.6, 0.6, 0.2, 2.2, 1)}
      {br(1.4, -0.7, 1.2, 2.4, 0.9)}
      {br(1.2, 0.3, 2.6, 2.6, 0.8)}
      {br(1.0, -0.4, -1.8, 1.9, 0.7)}
    </group>
  );
};
export const Veerana: React.FC<{ t: number; birds?: boolean }> = ({
  t,
  birds = true,
}) => {
  const O = VEERANA.ORIGIN;
  const ground = useMemo(() => {
    const g = new THREE.PlaneGeometry(400, 400, 80, 80);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        y = pos.getY(i);
      const d = Math.hypot(x, y);
      const hill =
        d > 14
          ? (d - 14) *
            0.03 *
            (0.6 + Math.sin(x * 0.07) * 0.4 + Math.cos(y * 0.05) * 0.3)
          : 0;
      pos.setZ(i, hill + Math.sin(x * 0.9 + y * 0.4) * 0.03);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <group>
      <Atmosphere L={STEPPE} at={O} shadow={14} />
      <group position={O}>
        <mesh geometry={ground} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <meshStandardMaterial
            map={tex("stone", [60, 60], stoneTex)}
            roughness={1}
          />
        </mesh>
        {/* the bird's flat stone and pebbles */}
        <mesh
          position={[
            VEERANA.STONE[0] - O[0],
            VEERANA.STONE_TOP / 2,
            VEERANA.STONE[2],
          ]}
          scale={[0.55, VEERANA.STONE_TOP, 0.42]}
          castShadow
          receiveShadow
        >
          <dodecahedronGeometry args={[0.5, 1]} />
          <meshStandardMaterial color="#a89c88" roughness={0.95} flatShading />
        </mesh>
        {Array.from({ length: 26 }, (_, i) => (
          <mesh
            key={i}
            position={[(H(i, 1) - 0.5) * 7, 0.04, (H(i, 2) - 0.5) * 7]}
            scale={[
              0.08 + H(i, 3) * 0.14,
              0.05 + H(i, 4) * 0.06,
              0.07 + H(i, 5) * 0.12,
            ]}
            castShadow
          >
            <dodecahedronGeometry args={[1, 0]} />
            <meshStandardMaterial
              color={H(i, 6) > 0.5 ? "#9a8a72" : "#b8a88c"}
              roughness={1}
              flatShading
            />
          </mesh>
        ))}
        {/* ruined caravanserai walls + a broken arch behind the stone */}
        <Ruin p={[-1.2, 0, -4.2]} w={4.2} h={2.6} seed={1} />
        <Ruin p={[2.6, 0, -5.0]} w={3.2} h={3.6} seed={7} arch />
        <Ruin p={[5.6, 0, -3.6]} w={3.0} h={1.8} rot={-0.5} seed={13} />
        <Ruin p={[-4.6, 0, -1.4]} w={3.4} h={2.0} rot={1.2} seed={21} />
        <DeadTree p={[-2.6, 0, -2.6]} t={t} />
        {[
          [1.6, 0.6, 0.9],
          [-1.4, 1.1, 0.7],
          [3.6, -1.8, 1.1],
          [-3.2, 2.6, 1.0],
          [2.2, 3.4, 0.8],
          [-0.6, -2.4, 0.6],
        ].map(([x, z, s], i) => (
          <Thorn key={i} p={[x, 0, z]} s={s} t={t} seed={i * 3} />
        ))}
        {/* poplars and the snowy Hindu Kush far away */}
        {Array.from({ length: 14 }, (_, i) => (
          <mesh
            key={i}
            position={[-40 + i * 6 + H(i, 1) * 3, 4.5, -70 - H(i, 2) * 10]}
            scale={[1, 1 + H(i, 3) * 0.4, 1]}
          >
            <coneGeometry args={[1.1, 9, 8]} />
            <meshStandardMaterial
              color={i % 3 ? "#b8a84a" : "#8a9a4a"}
              roughness={1}
            />
          </mesh>
        ))}
        {Array.from({ length: 9 }, (_, i) => {
          const x = -180 + i * 45 + H(i, 1) * 20,
            h = 50 + H(i, 2) * 45;
          return (
            <group key={i} position={[x, 0, -230 - H(i, 3) * 40]}>
              <mesh position={[0, h / 2, 0]}>
                <coneGeometry args={[h * 0.9, h, 7]} />
                <meshStandardMaterial
                  color="#8a96b4"
                  roughness={1}
                  flatShading
                />
              </mesh>
              <mesh position={[0, h * 0.82, 0]}>
                <coneGeometry args={[h * 0.9 * 0.2, h * 0.37, 7]} />
                <meshStandardMaterial
                  color="#f4f6fa"
                  roughness={0.9}
                  flatShading
                />
              </mesh>
            </group>
          );
        })}
        {birds && (
          <Flock3D c={[6, 18, -30]} t={t} n={14} spread={14} scale={1.4} />
        )}
        <Dust3D
          c={[0, 0.6, 0]}
          t={t}
          r={3}
          n={70}
          color="#f4e6c8"
          size={0.02}
        />
      </group>
    </group>
  );
};

// ------------------------------------------------------------------ Chowk (masjid courtyard + his shop)
export const CHOWK = {
  ORIGIN: [600, 0, 0] as V3,
  IWAN_Z: -7, // the iwan's facade plane
  FLOOR_Y: 0.42, // raised iwan floor
  SEAT: [599.6, 0.42, -8.6] as V3, // where Shaqiq sits inside the iwan (facing +z)
  IBRAHIM_STOP: [600.05, 0.42, -7.65] as V3, // where Ibrahim stands, before him
  GATE: [596.0, 0, 6] as V3, // where Ibrahim comes in
  SHOP: [606.2, 0, -1.0] as V3, // the shop's open front (x = shop wall), centre
  SHOP_COUNTER: [606.95, 0, -1.0] as V3, // he stands here behind the counter, facing -x
  SHOP_FRONT: [605.3, 0, -1.0] as V3, // outside the shop, where he pulls the shutter (facing +x)
  PIGEONS: [602.4, 0, 0.6] as V3,
};
const Pigeons: React.FC<{ c: V3; t: number; n?: number; grain?: number }> = ({
  c,
  t,
  n = 9,
  grain = 0,
}) => (
  <group position={c}>
    {Array.from({ length: n }, (_, i) => {
      const a = H(i, 1) * Math.PI * 2;
      const r = 0.2 + H(i, 2) * 1.0;
      const pk =
        Math.max(0, Math.sin(t * (5 + H(i, 3) * 3) + i * 2)) *
        (0.5 + grain * 0.5);
      return (
        <Sparrow3D
          key={i}
          p={[Math.cos(a) * r, 0, Math.sin(a) * r]}
          rot={a + Math.PI / 2 + Math.sin(t * 0.7 + i) * 0.4}
          s={1.9}
          t={t + i}
          pose={{ peck: pk }}
          tint={i % 3 ? "#8a8a94" : "#6a6a78"}
        />
      );
    })}
    {grain > 0 &&
      Array.from({ length: 40 }, (_, i) => (
        <mesh
          key={`g${i}`}
          position={[(H(i, 7) - 0.5) * 2.2, 0.006, (H(i, 8) - 0.5) * 2.2]}
          scale={grain}
        >
          <sphereGeometry args={[0.012, 6, 4]} />
          <meshStandardMaterial color="#e8c070" roughness={0.6} />
        </mesh>
      ))}
  </group>
);
const Shop: React.FC<{ p: V3; shut: number; mine?: boolean; seed: number }> = ({
  p,
  shut,
  mine,
  seed,
}) => {
  const wall: Mat = { c: "#ffffff", map: tex("plaster", [1, 1], plasterTex) };
  const wood: Mat = { c: "#6a4224", r: 0.7 };
  return (
    <group position={p}>
      {/* the arch front facing -x, the room behind it (+x) */}
      <mesh
        geometry={geo("shopArch", () => archWall(3.2, 3.6, 2.4, 2.9, 0.3))}
        rotation={[0, -Math.PI / 2, 0]}
        castShadow
        receiveShadow
      >
        <M m={wall} />
      </mesh>
      <Box p={[1.6, 1.8, 0]} s={[0.1, 3.6, 3.2]} m={wall} />
      <Box p={[0.8, 3.55, 0]} s={[1.7, 0.1, 3.2]} m={{ c: "#5a3a22" }} />
      <Box p={[0.8, 0.02, 0]} s={[1.7, 0.04, 3.2]} m={{ c: "#7a5236" }} />
      {/* shelves of cloth + a counter with bread baskets and grain sacks */}
      {[0.9, 1.6, 2.3].map((y, r) => (
        <group key={r}>
          <Box p={[1.45, y - 0.06, 0]} s={[0.25, 0.04, 2.4]} m={wood} />
          {Array.from({ length: 7 }, (_, k) => (
            <Cyl
              key={k}
              p={[1.42, y + 0.08, -1.0 + k * 0.33]}
              r={0.11}
              h={0.3}
              rot={[0, 0, Math.PI / 2]}
              m={{ c: silkCols[(k + r * 2 + seed) % silkCols.length], r: 0.45 }}
            />
          ))}
        </group>
      ))}
      <Box p={[0.25, 0.45, 0]} s={[0.5, 0.9, 2.2]} m={wood} />
      {mine &&
        [-0.6, 0.0, 0.6].map((z, i) => (
          <group key={i} position={[0.25, 0.92, z]}>
            <Cyl
              p={[0, 0.06, 0]}
              r={0.2}
              r2={0.15}
              h={0.12}
              m={{ c: "#a87a42" }}
            />
            {[0, 1, 2].map((k) => (
              <Cyl
                key={k}
                p={[(k - 1) * 0.09, 0.13 + (k % 2) * 0.02, 0]}
                r={0.08}
                h={0.03}
                rot={[0.3, 0, 0]}
                m={{ c: "#d8a058", r: 0.8 }}
              />
            ))}
          </group>
        ))}
      {mine &&
        [-0.9, 0.9].map((z, i) => (
          <mesh
            key={i}
            position={[-0.25, 0.32, z]}
            scale={[0.32, 0.62, 0.32]}
            castShadow
          >
            <sphereGeometry args={[0.5, 12, 10]} />
            <meshStandardMaterial color="#c8a878" roughness={1} />
          </mesh>
        ))}
      {/* the shutter: vertical boards rolled up under the arch top; `shut` 1 = down to the ground */}
      <group position={[-0.2, 0, 0]}>
        {shut > 0.01 &&
          Array.from({ length: 8 }, (_, k) => (
            <Box
              key={k}
              p={[0, 2.9 - 1.45 * shut, -1.05 + k * 0.3]}
              s={[0.06, 2.9 * shut + 0.01, 0.28]}
              m={{ c: k % 2 ? "#7a4a28" : "#6a3e20", r: 0.8 }}
            />
          ))}
        {shut > 0.3 && (
          <Box
            p={[-0.04, 2.9 - 2.6 * shut, 0]}
            s={[0.04, 0.08, 2.4]}
            m={{ c: "#2a2a2a", m: 0.6, r: 0.4 }}
          />
        )}
        <Cyl
          p={[0.02, 2.98, 0]}
          r={0.11}
          h={2.5}
          rot={[Math.PI / 2, 0, 0]}
          m={{ c: "#5a3820", r: 0.8 }}
        />
      </group>
      {/* the striped awning */}
      <mesh position={[-0.6, 3.25, 0]} rotation={[0, 0, -0.35]}>
        <boxGeometry args={[1.2, 0.03, 3.0]} />
        <meshStandardMaterial
          color={mine ? "#c83a2a" : seed % 2 ? "#2a6a9a" : "#d8a83a"}
          roughness={0.9}
        />
      </mesh>
    </group>
  );
};
export const Chowk: React.FC<{
  t: number;
  shut?: number;
  grain?: number;
  pigeons?: boolean;
}> = ({ t, shut = 0, grain = 0, pigeons = true }) => {
  const O = CHOWK.ORIGIN;
  const tile: Mat = {
    c: "#ffffff",
    map: tex("tile", [3, 3], tileTex),
    r: 0.35,
    m: 0.05,
  };
  const tileS: Mat = {
    c: "#ffffff",
    map: tex("tile", [1, 3], tileTex),
    r: 0.35,
    m: 0.05,
  };
  const brick: Mat = { c: "#ffffff", map: tex("brick", [3, 3], mudBrickTex) };
  const Z = CHOWK.IWAN_Z;
  return (
    <group>
      <Atmosphere L={GOLD_MORNING} at={O} shadow={16} />
      <group position={O}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[60, 60]} />
          <meshStandardMaterial
            map={tex("brickfloor", [20, 20], brickFloorTex)}
            roughness={0.95}
          />
        </mesh>
        {/* the iwan: a tiled facade with a tall pointed arch, a deep vault, raised floor, mihrab, prayer rug */}
        <mesh
          geometry={geo("iwan", () => archWall(11, 10, 5.4, 8.2, 0.8))}
          position={[0, 0, Z]}
          castShadow
          receiveShadow
        >
          <M m={tile} />
        </mesh>
        <Box
          p={[0, 0.21, Z - 2.4]}
          s={[5.4, 0.42, 4.8]}
          m={{ c: "#e8dcc4", r: 0.8 }}
        />
        <Box p={[0, 4.5, Z - 4.9]} s={[5.6, 9, 0.3]} m={brick} />
        <Box p={[-2.75, 4.5, Z - 2.4]} s={[0.2, 9, 4.8]} m={brick} />
        <Box p={[2.75, 4.5, Z - 2.4]} s={[0.2, 9, 4.8]} m={brick} />
        <Box p={[0, 8.6, Z - 2.4]} s={[5.6, 0.3, 4.8]} m={brick} />
        <mesh
          geometry={geo("mihrab", () => archWall(2.2, 3.2, 1.2, 2.6, 0.2))}
          position={[0, 0.42, Z - 4.7]}
        >
          <M m={tileS} />
        </mesh>
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[CHOWK.SEAT[0] - O[0], 0.425, CHOWK.SEAT[2] + 0.1]}
          receiveShadow
        >
          <planeGeometry args={[1.2, 2.0]} />
          <meshStandardMaterial
            map={tex("rug", [1, 1], rugTex)}
            roughness={1}
          />
        </mesh>
        {/* steps up into the iwan */}
        {[0, 1].map((k) => (
          <Box
            key={k}
            p={[0, 0.105 + k * 0.21, Z + 0.6 - k * 0.3]}
            s={[5.4, 0.21, 0.3]}
            m={{ c: "#d8c8a8" }}
          />
        ))}
        {/* the dome and two minarets */}
        <mesh position={[0, 11.5, Z - 6]} scale={[1, 1.15, 1]} castShadow>
          <sphereGeometry
            args={[4.2, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]}
          />
          <meshStandardMaterial
            color="#2ab0b8"
            roughness={0.3}
            metalness={0.15}
          />
        </mesh>
        <Cyl p={[0, 10.6, Z - 6]} r={4.3} h={2} m={tileS} seg={32} />
        <Cyl
          p={[0, 16.6, Z - 6]}
          r={0.08}
          h={1.6}
          m={{ c: "#e8c04a", m: 0.8, r: 0.3 }}
        />
        {[-6.2, 6.2].map((x, i) => (
          <group key={i} position={[x, 0, Z - 0.5]}>
            <Cyl p={[0, 8, 0]} r={0.75} r2={0.9} h={16} m={tileS} seg={20} />
            <Cyl
              p={[0, 16.3, 0]}
              r={1.05}
              h={0.5}
              m={{ c: "#e8dcc4" }}
              seg={20}
            />
            <mesh position={[0, 17.4, 0]}>
              <coneGeometry args={[0.8, 1.8, 20]} />
              <meshStandardMaterial color="#2ab0b8" roughness={0.3} />
            </mesh>
          </group>
        ))}
        {/* the courtyard's side walls + the arcade of shops on the east side (his shop is the second one) */}
        <Box p={[-9, 2.2, -1]} s={[0.6, 4.4, 16]} m={brick} />
        {[-5.0, -1.0, 3.0, 7.0].map((z, i) => (
          <Shop
            key={i}
            p={[CHOWK.SHOP[0] - O[0], 0, z]}
            shut={i === 1 ? shut : i === 3 ? 0.9 : 0}
            mine={i === 1}
            seed={i}
          />
        ))}
        {[-7.0, -3.0, 1.0, 5.0, 9.0].map((z, i) => (
          <Box
            key={`pier${i}`}
            p={[CHOWK.SHOP[0] - O[0] + 0.8, 1.8, z]}
            s={[1.9, 3.6, 0.8]}
            m={brick}
          />
        ))}
        <Box
          p={[CHOWK.SHOP[0] - O[0] + 0.8, 3.95, 1]}
          s={[1.9, 0.7, 16.8]}
          m={brick}
        />
        {/* a far gate on the south with the city beyond */}
        <mesh
          geometry={geo("gate", () => archWall(8, 6, 3.4, 4.8, 0.8))}
          position={[-4, 0, 9]}
          rotation={[0, Math.PI, 0]}
          castShadow
        >
          <M m={brick} />
        </mesh>
        {pigeons && (
          <Pigeons
            c={[CHOWK.PIGEONS[0] - O[0], 0, CHOWK.PIGEONS[2]]}
            t={t}
            grain={grain}
          />
        )}
        <Flock3D c={[0, 20, -10]} t={t} n={16} spread={12} scale={1.2} />
        <Shafts3D
          beams={[
            { from: [9, 8, 4], to: [0, 0.4, Z - 2.2], r: 1.4 },
            { from: [10, 7, -2], to: [4, 0, 0], r: 1.0 },
          ]}
          color="#ffe0a8"
          opacity={0.05}
        />
        <Dust3D
          c={[1, 1.2, -4]}
          t={t}
          r={4}
          n={110}
          color="#ffe2b0"
          size={0.02}
        />
      </group>
    </group>
  );
};
