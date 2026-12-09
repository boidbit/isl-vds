// Walled old city at dawn (film sheher-ke-kinare-daudta-aadmi, hybrid 3D): terracotta houses along a narrow street
// that runs from the far gate (z = GATE_Z) to a square (z = -26..-10). The runner comes out of the gate; the crowd
// fills the square; the square's east wall takes the shadow of the raised arm (WallShadow, drawn in 3D).
// Metres, y up, the street runs along z. Nothing here depicts a prophet or Allah: people are the 2D cut-outs.

import React, { useMemo } from "react";
import * as THREE from "three";
import { canvasTex, hash2, type V3 } from "./World3D";
import { Cypress } from "./Kahf3D";
import { GardenSky, Birds } from "./Baagh3D";

export const SHEHR = {
  STREET_X: 2.8, // half width of the street
  GATE_Z: -57, // far gate (the runner comes out of it)
  SQ_Z0: -26, // square from z = -26 (north) to -10 (south, nearest the camera)
  SQ_Z1: -10,
  SQ_X: 8, // square half width (inner face of the side walls)
  CENTRE: [0, 0, -18] as V3, // the man stands here
  WELL: [-3.6, 0, -17] as V3,
};

/** Dawn: cool blue over a warm horizon, a low sun behind the gate. */
export const SHEHR_SKY = { top: "#7591c0", mid: "#e8b592", low: "#f8d7a4" };

const TERRA = ["#c98457", "#bb7149", "#d19463", "#b47650", "#cc9568", "#d6a06f"];
const WIN = "#2a1f1a";

const Ground: React.FC = () => {
  const tex = useMemo(
    () =>
      canvasTex(
        512,
        512,
        (c) => {
          c.fillStyle = "#c9a06a";
          c.fillRect(0, 0, 512, 512);
          for (let i = 0; i < 1400; i++) {
            const x = hash2(i, 1) * 512;
            const y = hash2(i, 2) * 512;
            c.fillStyle = hash2(i, 3) > 0.5 ? "rgba(150,100,60,0.18)" : "rgba(240,205,150,0.16)";
            c.beginPath();
            c.ellipse(x, y, 2 + hash2(i, 4) * 6, 1 + hash2(i, 5) * 3, 0, 0, Math.PI * 2);
            c.fill();
          }
        },
        [40, 40],
      ),
    [],
  );
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
      <planeGeometry args={[400, 400]} />
      <meshStandardMaterial map={tex} roughness={1} />
    </mesh>
  );
};

/** Street and square paving (slightly darker than the open ground). */
const Paving: React.FC = () => {
  const street = useMemo(() => canvasTex(64, 256, (c) => { c.fillStyle = "#b08452"; c.fillRect(0, 0, 64, 256); for (let i = 0; i < 60; i++) { c.fillStyle = hash2(i, 9) > 0.5 ? "#9c7044" : "#c39a66"; c.fillRect(hash2(i, 10) * 64, hash2(i, 11) * 256, 6, 3); } }, [4, 14]), []);
  const sq = useMemo(() => canvasTex(128, 128, (c) => { c.fillStyle = "#dcb88a"; c.fillRect(0, 0, 128, 128); c.strokeStyle = "rgba(120,80,50,0.25)"; for (let i = 0; i <= 128; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, 128); c.stroke(); c.beginPath(); c.moveTo(0, i); c.lineTo(128, i); c.stroke(); } }, [4, 4]), []);
  const zs = (SHEHR.GATE_Z + SHEHR.SQ_Z0) / 2;
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, zs]}>
        <planeGeometry args={[SHEHR.STREET_X * 2, SHEHR.SQ_Z0 - SHEHR.GATE_Z]} />
        <meshStandardMaterial map={street} roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, (SHEHR.SQ_Z0 + SHEHR.SQ_Z1) / 2]}>
        <planeGeometry args={[SHEHR.SQ_X * 2, SHEHR.SQ_Z1 - SHEHR.SQ_Z0]} />
        <meshStandardMaterial map={sq} roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 6]}>
        <planeGeometry args={[SHEHR.STREET_X * 2, 40]} />
        <meshStandardMaterial map={street} roughness={1} />
      </mesh>
    </>
  );
};

/** A row of flat-roofed terracotta houses on one side of the street (z from the gate to the square, and south of it). */
const Row: React.FC<{ side: 1 | -1; z0: number; z1: number; seed: number }> = ({ side, z0, z1, seed }) => {
  const blocks = useMemo(() => {
    const out: { z: number; w: number; h: number; col: string; cols: number; rows: number }[] = [];
    let z = z0;
    let i = 0;
    while (z < z1 - 2.5) {
      const w = Math.min(4.2 + hash2(i, seed) * 2.6, z1 - z);
      out.push({
        z: z + w / 2,
        w,
        h: 5.2 + hash2(i + 7, seed) * 3.4,
        col: TERRA[Math.floor(hash2(i + 3, seed * 5) * TERRA.length)],
        cols: 1 + Math.floor(hash2(i, seed + 2) * 2),
        rows: 2 + Math.floor(hash2(i + 5, seed) * 2),
      });
      z += w + 0.25;
      i++;
    }
    return out;
  }, [z0, z1, seed]);
  const DEPTH = 4.6;
  const innerX = side * SHEHR.STREET_X;
  return (
    <>
      {blocks.map((b, i) => (
        <group key={i}>
          <mesh position={[innerX + side * DEPTH / 2 + side * 0.0, b.h / 2, b.z]}>
            <boxGeometry args={[DEPTH, b.h, b.w]} />
            <meshStandardMaterial color={b.col} roughness={0.95} />
          </mesh>
          {/* parapet */}
          <mesh position={[innerX + side * DEPTH / 2, b.h + 0.2, b.z]}>
            <boxGeometry args={[DEPTH + 0.2, 0.4, b.w + 0.1]} />
            <meshStandardMaterial color="#e2b48a" roughness={0.9} />
          </mesh>
          {/* door and windows on the street face */}
          <mesh position={[innerX + side * 0.02, 1.05, b.z - b.w * 0.2]}>
            <boxGeometry args={[0.1, 2.1, 0.9]} />
            <meshStandardMaterial color="#5b3a22" roughness={0.8} />
          </mesh>
          {Array.from({ length: b.rows * b.cols }, (_, k) => {
            const r = Math.floor(k / b.cols);
            const c = k % b.cols;
            const y = 3.0 + r * 1.9;
            const zz = b.z + (c - (b.cols - 1) / 2) * Math.min(1.6, b.w * 0.45) + b.w * 0.18;
            return (
              <mesh key={k} position={[innerX + side * 0.02, y, zz]}>
                <boxGeometry args={[0.1, 0.85, 0.6]} />
                <meshStandardMaterial color={WIN} roughness={0.6} />
              </mesh>
            );
          })}
        </group>
      ))}
    </>
  );
};

/** The far gate: two towers and a lintel, with the dawn showing through the arch. */
const Gate: React.FC = () => (
  <group position={[0, 0, SHEHR.GATE_Z]}>
    <mesh position={[-3.9, 4.0, 0]}>
      <boxGeometry args={[2.2, 8, 4]} />
      <meshStandardMaterial color="#b5653c" roughness={0.95} />
    </mesh>
    <mesh position={[3.9, 4.0, 0]}>
      <boxGeometry args={[2.2, 8, 4]} />
      <meshStandardMaterial color="#b5653c" roughness={0.95} />
    </mesh>
    <mesh position={[0, 6.4, 0]}>
      <boxGeometry args={[9.8, 2.4, 4]} />
      <meshStandardMaterial color="#c27749" roughness={0.95} />
    </mesh>
    {/* battlements on the towers */}
    {[-4.9, -2.9, 2.9, 4.9].map((x, i) => (
      <mesh key={i} position={[x, 8.5, 0]}>
        <boxGeometry args={[0.7, 0.9, 4.2]} />
        <meshStandardMaterial color="#d3905e" roughness={0.95} />
      </mesh>
    ))}
    {/* far city silhouette through the gate (pale, hazy) */}
    <mesh position={[0, 6, -120]}>
      <boxGeometry args={[260, 22, 2]} />
      <meshBasicMaterial color="#d9a983" />
    </mesh>
  </group>
);

/** Square: low walls on both sides (the east one takes the shadow), a well, two cypresses. */
const Square: React.FC<{ t: number }> = ({ t }) => {
  const zc = (SHEHR.SQ_Z0 + SHEHR.SQ_Z1) / 2;
  const len = SHEHR.SQ_Z1 - SHEHR.SQ_Z0;
  return (
    <>
      <mesh position={[SHEHR.SQ_X + 0.8, 3.2, zc]}>
        <boxGeometry args={[1.6, 6.4, len]} />
        <meshStandardMaterial color="#b5653c" roughness={0.95} />
      </mesh>
      <mesh position={[-(SHEHR.SQ_X + 0.8), 3.2, zc]}>
        <boxGeometry args={[1.6, 6.4, len]} />
        <meshStandardMaterial color="#a65a36" roughness={0.95} />
      </mesh>
      <group position={SHEHR.WELL}>
        <mesh position={[0, 0.5, 0]}>
          <cylinderGeometry args={[1.1, 1.2, 1.0, 22]} />
          <meshStandardMaterial color="#8b6a4a" roughness={0.9} />
        </mesh>
        <mesh position={[0, 1.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.8, 22]} />
          <meshBasicMaterial color="#2b2018" />
        </mesh>
      </group>
      <Cypress at={[5.6, 0, -21.5]} s={1.25} t={t} seed={3} color="#2f5a48" />
      <Cypress at={[-6.4, 0, -12.8]} s={1.05} t={t} seed={8} color="#35604c" />
    </>
  );
};

/** A flat dark silhouette (head, body, one raised arm) on the square's east wall (x = SHEHR.SQ_X). k = opacity 0..1. */
export const WallShadow: React.FC<{ z: number; y?: number; k: number; s?: number }> = ({ z, y = 0, k, s = 1 }) => {
  if (k <= 0.01) return null;
  const op = 0.78 * Math.min(1, k);
  const col = "#1b1020";
  return (
    <group position={[SHEHR.SQ_X - 0.03, y, z]} rotation={[0, -Math.PI / 2, 0]} scale={s}>
      <mesh position={[0, 1.7, 0]}>
        <circleGeometry args={[0.2, 20]} />
        <meshBasicMaterial color={col} transparent opacity={op} depthWrite={false} />
      </mesh>
      <mesh position={[0, 1.0, 0]}>
        <planeGeometry args={[0.52, 1.25]} />
        <meshBasicMaterial color={col} transparent opacity={op} depthWrite={false} />
      </mesh>
      <mesh position={[0.36, 1.85, 0]} rotation={[0, 0, -0.35]}>
        <planeGeometry args={[0.13, 1.0]} />
        <meshBasicMaterial color={col} transparent opacity={op} depthWrite={false} />
      </mesh>
      <mesh position={[-0.3, 1.3, 0]} rotation={[0, 0, 0.12]}>
        <planeGeometry args={[0.13, 0.9]} />
        <meshBasicMaterial color={col} transparent opacity={op} depthWrite={false} />
      </mesh>
    </group>
  );
};

/** The whole old city, sky to ground. `t` in seconds drives the cypress and birds. */
export const ShehrSet: React.FC<{ t: number; birds?: boolean }> = ({ t, birds = true }) => (
  <>
    <fog attach="fog" args={["#e6b99a", 26, 150]} />
    <GardenSky cols={SHEHR_SKY} sun={[0.22, 0.3, -1]} sunPower={1.25} />
    <directionalLight position={[-14, 9, 6]} intensity={1.7} color="#ffe2b8" />
    <directionalLight position={[14, 10, 6]} intensity={1.1} color="#ffd9b0" />
    <directionalLight position={[-6, 10, -40]} intensity={0.9} color="#ffd9a4" />
    <hemisphereLight args={["#cfe0f2", "#c9a06a", 0.85]} />
    <Ground />
    <Paving />
    <Row side={1} z0={SHEHR.GATE_Z + 2.5} z1={SHEHR.SQ_Z0 - 0.5} seed={11} />
    <Row side={-1} z0={SHEHR.GATE_Z + 2.5} z1={SHEHR.SQ_Z0 - 0.5} seed={23} />
    <Row side={1} z0={SHEHR.SQ_Z1 + 0.5} z1={16} seed={31} />
    <Row side={-1} z0={SHEHR.SQ_Z1 + 0.5} z1={16} seed={47} />
    <Gate />
    <Square t={t} />
    {/* dawn light shaft through the gate */}
    <mesh position={[0, 5, -36]} rotation={[0, 0, 0.12]}>
      <planeGeometry args={[7, 30]} />
      <meshBasicMaterial color="#ffe3b0" transparent opacity={0.12} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
    </mesh>
    {birds && <Birds t={t} from={[-40, 26, -70]} dir={[1, -0.02, 0.2]} n={6} speed={5} color="#2a1f1a" />}
  </>
);
