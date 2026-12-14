// Rotiyan3D: hybrid-3D set for rabia-do-rotiyan (Attar, Tazkirat al-Awliya; Quran 6:160). One place, seen from inside:
//  - Ghar: a small rose-ochre lime-washed mud-brick room in Basra on a bright AFTERNOON (new look, LOOKS-LOG): palm-trunk
//    rafters under a reed ceiling, a high small window on the left wall throwing a sun beam with floating dust, a
//    wall niche with an unlit clay lamp and pots on the right wall, a reed mat with an indigo dastarkhwan (two empty
//    clay plates, a water jug + cup), a hanging basket, a broom, a low wooden stool by the door.
//    The back wall has an arched doorway with two wooden leaves (`door` 0..1 open) onto a sun-white lane: a facing
//    mud wall with a small arched door, a date palm over it, a cloth line, birds, a sky dome.
//  - Thaal3D: a brass tray of rotis laid in two rings (n = 2..20), `lit` rotis glow as they are counted, `cover`
//    a cloth over them.
// Driven by t (seconds) and plain numbers only; no Math.random. Nothing depicts Allah, angels or a Prophet.

import React from "react";
import * as THREE from "three";
import { canvasTex, hash2, type V3 } from "./World3D";
import { EnvGrad, SkyDome, type SkyDef } from "./Sui3D";
import { Dust3D, Flock3D, Shafts3D } from "./Feel3D";
import { Roti3D } from "./Roti3D";

const texCache: Record<string, THREE.Texture> = {};
const getTex = (key: string, make: () => THREE.Texture) => (texCache[key] ??= make());

const Box: React.FC<{ p: V3; s: V3; c: string; r?: number; m?: number; rot?: V3; map?: THREE.Texture; e?: string; ei?: number }> = ({ p, s, c, r = 0.9, m = 0, rot, map, e, ei = 1 }) => (
  <mesh position={p} scale={s} rotation={rot}>
    <boxGeometry args={[1, 1, 1]} />
    <meshStandardMaterial color={c} roughness={r} metalness={m} map={map} emissive={e} emissiveIntensity={e ? ei : 0} />
  </mesh>
);
const Cyl: React.FC<{ p: V3; r: number; r2?: number; h: number; c: string; rot?: V3; m?: number; ro?: number; seg?: number; map?: THREE.Texture }> = ({ p, r, r2, h, c, rot, m = 0, ro = 0.8, seg = 16, map }) => (
  <mesh position={p} rotation={rot}>
    <cylinderGeometry args={[r, r2 ?? r, h, seg]} />
    <meshStandardMaterial color={c} roughness={ro} metalness={m} map={map} />
  </mesh>
);

// ------------------------------------------------------------------ textures
const limeTex = () =>
  getTex("lime", () =>
    canvasTex(
      256,
      256,
      (c) => {
        c.fillStyle = "#f4f4f4";
        c.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 1600; i++) {
          const x = hash2(i, 1) * 256,
            y = hash2(i, 2) * 256,
            r = 1 + hash2(i, 3) * 10;
          c.fillStyle = `rgba(${hash2(i, 4) > 0.5 ? "255,255,255" : "120,90,70"},${0.03 + hash2(i, 5) * 0.06})`;
          c.beginPath();
          c.arc(x, y, r, 0, Math.PI * 2);
          c.fill();
        }
        // faint brick courses under the lime wash
        for (let y = 0; y < 256; y += 21) {
          c.fillStyle = "rgba(120,80,60,0.06)";
          c.fillRect(0, y, 256, 2);
          for (let x = (y / 21) % 2 ? 0 : 22; x < 256; x += 44) c.fillRect(x, y, 2, 21);
        }
      },
      [2, 1],
    ),
  );
const earthTex = () =>
  getTex("earth", () =>
    canvasTex(
      512,
      512,
      (c) => {
        c.fillStyle = "#b88a62";
        c.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 2600; i++) {
          c.fillStyle = `rgba(${hash2(i, 6) > 0.5 ? "230,200,160" : "90,60,40"},${0.05 + hash2(i, 7) * 0.08})`;
          c.fillRect(hash2(i, 8) * 512, hash2(i, 9) * 512, 2 + hash2(i, 10) * 8, 2 + hash2(i, 11) * 5);
        }
      },
      [3, 3],
    ),
  );
const matTex = () =>
  getTex("reedmat", () =>
    canvasTex(256, 256, (c) => {
      c.fillStyle = "#d8b878";
      c.fillRect(0, 0, 256, 256);
      for (let x = 0; x < 256; x += 6) {
        c.fillStyle = (x / 6) % 2 ? "rgba(140,100,50,0.35)" : "rgba(255,240,200,0.25)";
        c.fillRect(x, 0, 3, 256);
      }
      for (let y = 0; y < 256; y += 32) {
        c.fillStyle = "rgba(110,70,40,0.5)";
        c.fillRect(0, y, 256, 3);
      }
    }),
  );
const clothTex = () =>
  getTex("dastar", () =>
    canvasTex(256, 256, (c) => {
      c.fillStyle = "#28407a";
      c.fillRect(0, 0, 256, 256);
      c.strokeStyle = "#e8c070";
      c.lineWidth = 8;
      c.strokeRect(14, 14, 228, 228);
      c.fillStyle = "#f2e2b8";
      for (let i = 0; i < 12; i++) {
        c.beginPath();
        c.arc(20 + i * 20, 32, 3, 0, Math.PI * 2);
        c.arc(20 + i * 20, 224, 3, 0, Math.PI * 2);
        c.fill();
      }
      c.strokeStyle = "rgba(240,220,170,0.6)";
      c.lineWidth = 3;
      c.beginPath();
      c.arc(128, 128, 46, 0, Math.PI * 2);
      c.stroke();
    }),
  );
const woodTex = () =>
  getTex("doorwood", () =>
    canvasTex(128, 256, (c) => {
      c.fillStyle = "#7a4e2c";
      c.fillRect(0, 0, 128, 256);
      for (let x = 0; x < 128; x += 32) {
        c.fillStyle = "rgba(40,22,10,0.6)";
        c.fillRect(x, 0, 3, 256);
        for (let k = 0; k < 10; k++) {
          c.fillStyle = `rgba(${hash2(x, k) > 0.5 ? "200,150,100" : "50,30,15"},0.15)`;
          c.fillRect(x + 4 + hash2(k, x) * 24, hash2(x + 1, k) * 256, 2, 30 + hash2(k, x + 2) * 60);
        }
      }
      c.fillStyle = "#3a2a1c";
      [40, 216].forEach((y) => c.fillRect(0, y, 128, 10));
      c.fillStyle = "#c8a060";
      [40, 216].forEach((y) => [16, 48, 80, 112].forEach((x) => c.fillRect(x - 3, y + 2, 6, 6)));
    }),
  );

// ------------------------------------------------------------------ the tray of rotis
/** where roti i (0-based) lies on a tray, in tray units (r of the tray = 1): 2 rings + a centre */
const traySlot = (i: number, n: number): [number, number] => {
  const outer = Math.min(n, n >= 16 ? 12 : n);
  if (i < outer) {
    const a = (i / outer) * Math.PI * 2 - Math.PI / 2;
    return [Math.cos(a) * 0.68, Math.sin(a) * 0.68];
  }
  const m = n - outer;
  const j = i - outer;
  const inner = Math.min(m, 7);
  if (j < inner) {
    const a = (j / inner) * Math.PI * 2 - Math.PI / 2 + 0.3;
    return [Math.cos(a) * 0.32, Math.sin(a) * 0.32];
  }
  return [0, 0];
};
/** world position of roti i on a tray at `at` with radius r */
export const traySlotWorld = (at: V3, i: number, n: number, r = 0.34): V3 => {
  const [x, z] = traySlot(i, n);
  return [at[0] + x * r, at[1] + 0.03 + (i >= 12 ? 0.012 : 0) + (i >= 19 ? 0.012 : 0), at[2] + z * r];
};
export const Thaal3D: React.FC<{ at: V3; n: number; lit?: number; cover?: number; r?: number; steam?: number; t?: number; skip?: number[] }> = ({ at, n, lit = 0, cover = 0, r = 0.34, steam = 0, t = 0, skip = [] }) => (
  <group>
    {/* brass tray with a raised rim and an engraved ring */}
    <Cyl p={[at[0], at[1] + 0.008, at[2]]} r={r} h={0.016} c="#c89a3a" m={0.85} ro={0.32} seg={48} />
    <mesh position={[at[0], at[1] + 0.02, at[2]]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[r, 0.012, 8, 48]} />
      <meshStandardMaterial color="#e0b44a" metalness={0.9} roughness={0.25} />
    </mesh>
    {Array.from({ length: n }, (_, i) => {
      if (skip.includes(i)) return null;
      const p = traySlotWorld(at, i, n, r);
      const on = lit > i ? Math.min(1, lit - i) : 0;
      return (
        <group key={i}>
          <Roti3D at={p} r={r * 0.2} puff={0.25 + hash2(i, 3) * 0.2} yaw={hash2(i, 4) * 6} tilt={(hash2(i, 5) - 0.5) * 0.08} />
          {on > 0 && (
            <mesh position={[p[0], p[1] + 0.02, p[2]]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[r * 0.17, r * 0.27, 32]} />
              <meshBasicMaterial color="#ffe27a" transparent opacity={0.85 * on} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
            </mesh>
          )}
        </group>
      );
    })}
    {cover > 0 && (
      <mesh position={[at[0], at[1] + 0.07, at[2]]} scale={[1, cover, 1]}>
        <sphereGeometry args={[r * 1.02, 32, 10, 0, Math.PI * 2, 0, Math.PI / 2.6]} />
        <meshStandardMaterial color="#e6d8b8" roughness={0.95} />
      </mesh>
    )}
    {steam > 0 &&
      Array.from({ length: 10 }, (_, i) => {
        const ph = (t * 0.35 + hash2(i, 9)) % 1;
        return (
          <mesh key={"st" + i} position={[at[0] + (hash2(i, 1) - 0.5) * r * 1.2 + Math.sin(t + i) * 0.03, at[1] + 0.06 + ph * 0.5, at[2] + (hash2(i, 2) - 0.5) * r * 1.2]}>
            <sphereGeometry args={[0.03 + ph * 0.05, 8, 6]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={steam * 0.16 * Math.sin(ph * Math.PI)} depthWrite={false} />
          </mesh>
        );
      })}
  </group>
);

// ------------------------------------------------------------------ the house
export const GHAR = {
  L: -3.0,
  R: 3.0,
  BACK: -3.0,
  H: 3.1,
  DOOR_X: 0.9,
  DOOR_W: 1.25,
  DOOR_H: 2.2,
  WIN: [-3.0, 2.35, -1.3] as V3,
  DASTAR: [-0.9, 0.0, -0.4] as V3,
  STOOL: [2.05, 0.0, -2.45] as V3,
  NICHE: [3.0, 1.35, -1.2] as V3,
  /** standing spots */
  RABIA_DOOR: [0.9, 0, -2.45] as V3,
  OUT_DOOR: [0.9, 0, -3.7] as V3,
  GUEST_A: [-1.2, 0, -1.0] as V3,
  GUEST_B: [-0.6, 0, -1.0] as V3,
  /** the stone bench in the lane (top at y 0.765) */
  LEDGE: [0.45, 0, -6.72] as V3,
};
export const TRAY_LEDGE: V3 = [GHAR.LEDGE[0] - 0.25, 0.77, GHAR.LEDGE[2] + 0.02];
export const TRAY_STOOL: V3 = [GHAR.STOOL[0], 0.46, GHAR.STOOL[2]];
export const TRAY_DASTAR: V3 = [GHAR.DASTAR[0], 0.012, GHAR.DASTAR[2]];
export const GHAR_SKY: SkyDef = { top: "#3a7ad8", mid: "#a6d0f2", low: "#fff0d0", sun: [-0.5, 0.55, -0.7], sunCol: "#fff4d8", sunSize: 0.03 };

const Palm: React.FC<{ at: V3; t: number; h?: number }> = ({ at, t, h = 6 }) => (
  <group position={at}>
    {Array.from({ length: 10 }, (_, i) => (
      <Cyl key={i} p={[Math.sin(i * 0.3) * 0.08, (i + 0.5) * (h / 10), 0]} r={0.17 - i * 0.004} r2={0.19 - i * 0.004} h={h / 10 + 0.02} c={i % 2 ? "#7a5a3a" : "#6a4a2e"} seg={8} />
    ))}
    {Array.from({ length: 11 }, (_, i) => {
      const a = (i / 11) * Math.PI * 2;
      const sway = Math.sin(t * 1.3 + i) * 0.06;
      return (
        <group key={"f" + i} position={[0.1, h, 0]} rotation={[0, a, 0.9 + sway + (i % 3) * 0.12]}>
          <mesh position={[0, 1.1, 0]} rotation={[0, 0, 0]}>
            <planeGeometry args={[0.42, 2.3]} />
            <meshStandardMaterial color={i % 2 ? "#4f7a34" : "#5e8a3c"} roughness={0.85} side={THREE.DoubleSide} />
          </mesh>
        </group>
      );
    })}
    {[0, 1, 2].map((i) => (
      <mesh key={"d" + i} position={[Math.cos(i * 2) * 0.22, h - 0.25, Math.sin(i * 2) * 0.22]}>
        <sphereGeometry args={[0.16, 8, 6]} />
        <meshStandardMaterial color="#b8642a" roughness={0.7} />
      </mesh>
    ))}
  </group>
);

/** the lane outside the door: sunny, white-gold */
const Gali: React.FC<{ t: number }> = ({ t }) => {
  const wall = limeTex();
  const earth = earthTex();
  return (
    <>
      <SkyDome s={GHAR_SKY} t={t} />
      <mesh position={[0, -0.005, -9]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[40, 14]} />
        <meshStandardMaterial map={earth} color="#f2d4a8" roughness={1} />
      </mesh>
      {/* facing wall across the lane with a small arched door */}
      <mesh position={[0, 1.9, -7.2]}>
        <planeGeometry args={[30, 3.8]} />
        <meshStandardMaterial map={wall} color="#f0cfa8" roughness={1} />
      </mesh>
      <Box p={[1.6, 0.95, -7.15]} s={[0.9, 1.9, 0.06]} c="#3a5a7a" map={woodTex()} />
      <mesh position={[1.6, 1.9, -7.14]}>
        <circleGeometry args={[0.45, 24, 0, Math.PI]} />
        <meshStandardMaterial color="#3a5a7a" roughness={0.9} />
      </mesh>
      {[-4.5, -1.6, 4.2].map((x, i) => (
        <Box key={i} p={[x, 3.85, -7.1]} s={[1.4, 0.14, 0.4]} c="#d8b08a" />
      ))}
      {/* a stone bench along the facing wall (s8: the maid rests the tray here) */}
      <Box p={[GHAR.LEDGE[0], 0.36, GHAR.LEDGE[2]]} s={[1.7, 0.72, 0.5]} c="#c8a888" map={wall} />
      <Box p={[GHAR.LEDGE[0], 0.74, GHAR.LEDGE[2]]} s={[1.8, 0.05, 0.58]} c="#b89878" />
      <Palm at={[-1.6, 0, -9.4]} t={t} h={6.4} />
      <Palm at={[4.4, 0, -11.5]} t={t + 2} h={7.2} />
      {/* a cloth line across the lane */}
      <mesh position={[0, 2.85, -5.6]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.006, 0.006, 12, 4]} />
        <meshStandardMaterial color="#5a4a3a" />
      </mesh>
      {[
        [-2.6, "#c0504a"],
        [-1.4, "#f2e6c8"],
        [2.9, "#4a7ab8"],
      ].map(([x, col], i) => (
        <mesh key={i} position={[x as number, 2.45, -5.6]} rotation={[Math.sin(t * 1.6 + i) * 0.15, 0, Math.sin(t * 1.1 + i) * 0.05]}>
          <planeGeometry args={[0.8, 0.75]} />
          <meshStandardMaterial color={col as string} roughness={0.9} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <Flock3D c={[0, 9, -30]} t={t} n={14} spread={8} />
    </>
  );
};

export const Ghar: React.FC<{ t: number; door?: number; beam?: number }> = ({ t, door = 1, beam = 1 }) => {
  const wall = limeTex();
  const earth = earthTex();
  const mat = matTex();
  const cloth = clothTex();
  const wood = woodTex();
  const { L, R, BACK, H, DOOR_X, DOOR_W, DOOR_H, WIN, DASTAR, STOOL, NICHE } = GHAR;
  const dl = DOOR_X - DOOR_W / 2;
  const dr = DOOR_X + DOOR_W / 2;
  const wallCol = "#e8b49a";
  const sideCol = "#dca68e";
  const beamTo: V3 = [-1.2, 0, -0.9];
  return (
    <>
      <EnvGrad top="#a8c8f0" mid="#f4d6b8" low="#7a5a40" spot="#fff0d0" />
      <hemisphereLight args={["#ffe8d0", "#8a6448", 0.95]} />
      {/* afternoon sun through the doorway and the window */}
      <directionalLight position={[DOOR_X + 1.5, 4.5, -9]} intensity={1.7} color="#ffe6b8" />
      <directionalLight position={[-6, 4.2, -1.3]} intensity={0.9 * beam} color="#ffe0a8" />
      <directionalLight position={[1, 3, 8]} intensity={0.45} color="#fff0e0" />
      <pointLight position={[DOOR_X, 1.2, -2.2]} intensity={1.6} distance={5} decay={1.5} color="#ffd8a8" />
      <pointLight position={[-1.0, 1.6, 0.6]} intensity={0.8} distance={5} decay={1.5} color="#ffc890" />
      {/* floor + reed mat + dastarkhwan */}
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[R - L, 9]} />
        <meshStandardMaterial map={earth} roughness={1} />
      </mesh>
      <mesh position={[DASTAR[0], 0.006, DASTAR[2]]} rotation={[-Math.PI / 2, 0, 0.05]}>
        <planeGeometry args={[3.0, 2.0]} />
        <meshStandardMaterial map={mat} roughness={1} />
      </mesh>
      <mesh position={[DASTAR[0], 0.01, DASTAR[2]]} rotation={[-Math.PI / 2, 0, 0.05]}>
        <planeGeometry args={[1.15, 1.15]} />
        <meshStandardMaterial map={cloth} roughness={0.95} />
      </mesh>
      {[
        [-0.32, 0.3],
        [0.34, -0.28],
      ].map(([dx, dz], i) => (
        <group key={i}>
          <Cyl p={[DASTAR[0] + dx, 0.025, DASTAR[2] + dz]} r={0.14} r2={0.09} h={0.03} c="#b8643a" seg={24} />
          <Cyl p={[DASTAR[0] + dx, 0.042, DASTAR[2] + dz]} r={0.11} h={0.004} c="#8a4628" seg={24} />
        </group>
      ))}
      {/* water jug + cup */}
      <mesh position={[DASTAR[0] + 0.55, 0.16, DASTAR[2] + 0.4]}>
        <sphereGeometry args={[0.13, 16, 12]} />
        <meshStandardMaterial color="#c8784a" roughness={0.75} />
      </mesh>
      <Cyl p={[DASTAR[0] + 0.55, 0.32, DASTAR[2] + 0.4]} r={0.045} r2={0.06} h={0.12} c="#c8784a" />
      <Cyl p={[DASTAR[0] + 0.35, 0.05, DASTAR[2] + 0.52]} r={0.05} r2={0.04} h={0.09} c="#9a8a6a" m={0.6} ro={0.35} />
      {/* back wall around the arched doorway */}
      <mesh position={[(L + dl) / 2, H / 2, BACK]}>
        <planeGeometry args={[dl - L, H]} />
        <meshStandardMaterial map={wall} color={wallCol} roughness={1} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[(dr + R) / 2, H / 2, BACK]}>
        <planeGeometry args={[R - dr, H]} />
        <meshStandardMaterial map={wall} color={wallCol} roughness={1} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[DOOR_X, (DOOR_H + H) / 2 + 0.3, BACK]}>
        <planeGeometry args={[DOOR_W, H - DOOR_H - 0.6]} />
        <meshStandardMaterial map={wall} color={wallCol} roughness={1} side={THREE.DoubleSide} />
      </mesh>
      {/* the arch: a half-ring of wall filling the top corners */}
      {Array.from({ length: 10 }, (_, i) => {
        const a0 = (i / 10) * Math.PI;
        const x = DOOR_X + Math.cos(a0 + Math.PI / 20) * (DOOR_W / 2 + 0.05);
        const y = DOOR_H - 0.3 + Math.sin(a0 + Math.PI / 20) * 0.36;
        return <Box key={i} p={[x, y + 0.2, BACK]} s={[0.22, 0.36, 0.3]} c={wallCol} map={wall} rot={[0, 0, a0 - Math.PI / 2]} />;
      })}
      {/* thick doorway reveal + threshold stone */}
      <Box p={[dl - 0.04, DOOR_H / 2, BACK - 0.15]} s={[0.08, DOOR_H, 0.3]} c={sideCol} map={wall} />
      <Box p={[dr + 0.04, DOOR_H / 2, BACK - 0.15]} s={[0.08, DOOR_H, 0.3]} c={sideCol} map={wall} />
      <Box p={[DOOR_X, 0.04, BACK - 0.15]} s={[DOOR_W + 0.1, 0.08, 0.34]} c="#a89070" />
      {/* two wooden leaves opening inwards */}
      {[-1, 1].map((s) => {
        const hx = s < 0 ? dl : dr;
        const ang = s * -1 * door * 1.45;
        return (
          <group key={s} position={[hx, 0, BACK + 0.02]} rotation={[0, ang, 0]}>
            <Box p={[(-s * DOOR_W) / 4, (DOOR_H - 0.3) / 2, 0]} s={[DOOR_W / 2, DOOR_H - 0.3, 0.06]} c="#ffffff" map={wood} />
            <mesh position={[(-s * DOOR_W) / 2.3, 1.05, 0.05]}>
              <torusGeometry args={[0.05, 0.01, 6, 14]} />
              <meshStandardMaterial color="#2a2a2a" metalness={0.7} roughness={0.4} />
            </mesh>
          </group>
        );
      })}
      {/* side walls */}
      <mesh position={[L, H / 2, 1.5]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[9, H]} />
        <meshStandardMaterial map={wall} color={sideCol} roughness={1} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[R, H / 2, 1.5]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[9, H]} />
        <meshStandardMaterial map={wall} color={sideCol} roughness={1} side={THREE.DoubleSide} />
      </mesh>
      {/* high window (bright opening) + its beam and dust */}
      <mesh position={[WIN[0] + 0.02, WIN[1], WIN[2]]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[0.7, 0.55]} />
        <meshBasicMaterial color="#fff6dc" toneMapped={false} />
      </mesh>
      {[-1, 1].map((s) => (
        <Box key={s} p={[WIN[0] + 0.05, WIN[1], WIN[2] + s * 0.17]} s={[0.06, 0.55, 0.035]} c="#6a4a2e" />
      ))}
      <Shafts3D beams={[{ from: [WIN[0] + 0.1, WIN[1], WIN[2]], to: beamTo, r: 0.55 }]} opacity={0.09 * beam} />
      <mesh position={[beamTo[0], 0.012, beamTo[2]]} rotation={[-Math.PI / 2, 0, 0.4]}>
        <planeGeometry args={[0.9, 0.6]} />
        <meshBasicMaterial color="#ffe6b0" transparent opacity={0.28 * beam} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      <Dust3D c={[-1.9, 0.6, -1.1]} t={t} r={0.9} n={120} color="#fff0c8" size={0.012} />
      {/* the door's sunlit patch on the floor */}
      <mesh position={[DOOR_X, 0.011, BACK + 0.9]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[DOOR_W * 1.1, 1.6]} />
        <meshBasicMaterial color="#ffe8b8" transparent opacity={0.3 * door} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {/* ceiling: palm-trunk rafters over reeds */}
      <mesh position={[0, H, 1.5]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[R - L, 9]} />
        <meshStandardMaterial map={mat} color="#a8885a" roughness={1} side={THREE.DoubleSide} />
      </mesh>
      {[-2.2, -1.2, -0.2, 0.8, 1.8, 2.8].map((z) => (
        <Cyl key={z} p={[0, H - 0.1, z]} r={0.09} h={R - L} c="#6a4a30" rot={[0, 0, Math.PI / 2]} seg={8} />
      ))}
      {/* right wall niche: clay lamp + pots */}
      <Box p={[NICHE[0] - 0.08, NICHE[1], NICHE[2]]} s={[0.16, 0.62, 0.7]} c="#9a6a50" />
      <mesh position={[NICHE[0] - 0.17, NICHE[1] - 0.18, NICHE[2] + 0.12]}>
        <sphereGeometry args={[0.07, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#a8582e" roughness={0.8} />
      </mesh>
      <Cyl p={[NICHE[0] - 0.2, NICHE[1] - 0.12, NICHE[2] - 0.16]} r={0.08} r2={0.06} h={0.22} c="#c8784a" />
      {/* big water matka in a corner + a broom + hanging basket */}
      <mesh position={[R - 0.45, 0.34, BACK + 0.5]}>
        <sphereGeometry args={[0.34, 20, 14]} />
        <meshStandardMaterial color="#b86a40" roughness={0.75} />
      </mesh>
      <Cyl p={[R - 0.45, 0.72, BACK + 0.5]} r={0.12} r2={0.16} h={0.12} c="#b86a40" />
      <group position={[L + 0.25, 0, BACK + 0.35]} rotation={[0.25, 0, -0.1]}>
        <Cyl p={[0, 0.7, 0]} r={0.015} h={1.2} c="#8a6a3a" seg={6} />
        <Cyl p={[0, 0.12, 0]} r={0.12} r2={0.03} h={0.3} c="#c8a860" seg={10} />
      </group>
      <group position={[-1.8, H - 0.75, -2.2]} rotation={[0, t * 0.15, Math.sin(t * 0.8) * 0.03]}>
        <Cyl p={[0, 0.45, 0]} r={0.004} h={0.9} c="#5a4a3a" seg={4} />
        <Cyl p={[0, -0.05, 0]} r={0.22} r2={0.15} h={0.18} c="#c89a58" seg={18} />
      </group>
      {/* stool by the door */}
      <Box p={[STOOL[0], 0.43, STOOL[2]]} s={[0.5, 0.05, 0.42]} c="#7a5032" />
      {[-1, 1].flatMap((a) => [-1, 1].map((b) => <Box key={`${a}${b}`} p={[STOOL[0] + a * 0.2, 0.2, STOOL[2] + b * 0.16]} s={[0.05, 0.4, 0.05]} c="#6a4228" />))}
      <Gali t={t} />
    </>
  );
};
