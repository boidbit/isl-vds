// Hybrid 3D set: the plain of the Day of Judgement as imagination (tasawwur), built for muflis-kaun.
// Nothing here depicts Allah, angels or any holy person: only an endless plain of light, people, their deeds shown
// as lanterns, and far away a gate of light with a garden behind it (the hope of Jannah) that can close.
//  - QiyamatPlain: endless pale-gold ground fading into white light, soft light pillars on the horizon, drifting motes.
//  - JannatGate: a huge carved gold arch in a wall of light; through it a glowing garden: rivers of light, trees,
//    white domed pavilions, rising sparks; two tall doors that close (`close` 0..1).
//  - DeedLantern: one good deed as a small gold lantern with a living flame (`glow` 0..1).
//  - SinStone: a dark, rough stone (a sin) with a faint red rim.
//  - FireCracks: red glowing cracks opening in the ground under someone (`k` 0..1). The Fire itself is never shown.
// All motion comes from `t` (seconds).

import React, { useMemo } from "react";
import * as THREE from "three";
import { canvasTex, hash2, type V3 } from "./World3D";
import { GardenSky, Palm } from "./Baagh3D";
import { Dome3D } from "./Palace3D";

export const GATE_Z = -70; // the gate wall
export const GATE_W = 14; // opening width
export const GATE_H = 26; // opening height (top of the arch)
export const QIYAMAT_SKY = { top: "#b9a47c", mid: "#e8d4a8", low: "#fff4dc" };

const plainTex = () =>
  canvasTex(
    512,
    512,
    (c) => {
      c.fillStyle = "#e2cc9c";
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 1800; i++) {
        c.fillStyle = `hsla(${38 + hash2(i, 1) * 10}, ${30 + hash2(i, 2) * 25}%, ${70 + hash2(i, 3) * 22}%, 0.45)`;
        c.beginPath();
        c.ellipse(hash2(i, 4) * 512, hash2(i, 5) * 512, 3 + hash2(i, 6) * 14, 1 + hash2(i, 7) * 3, 0, 0, Math.PI * 2);
        c.fill();
      }
    },
    [30, 30],
  );

const archShape = (w: number, h0: number, h1: number, s: THREE.Path = new THREE.Path()) => {
  s.moveTo(-w / 2, 0);
  s.lineTo(-w / 2, h0);
  s.quadraticCurveTo(-w / 2, h0 + (h1 - h0) * 0.75, 0, h1);
  s.quadraticCurveTo(w / 2, h0 + (h1 - h0) * 0.75, w / 2, h0);
  s.lineTo(w / 2, 0);
  s.closePath();
  return s;
};

/** Endless plain of light. */
export const QiyamatPlain: React.FC<{ t: number; dim?: number }> = ({ t, dim = 0 }) => {
  const tex = useMemo(plainTex, []);
  const k = 1 - 0.45 * dim;
  return (
    <>
      <GardenSky cols={QIYAMAT_SKY} sun={[0, 0.25, -1]} sunPower={1.4 * k} />
      <hemisphereLight args={["#fff8e8", "#d8c49a", 1.25 * k]} />
      <ambientLight intensity={0.35 * k} color="#fff4dc" />
      <directionalLight position={[0, 30, -60]} intensity={1.4 * k} color="#fff0c8" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -60]}>
        <planeGeometry args={[600, 600]} />
        <meshStandardMaterial map={tex} roughness={1} color={new THREE.Color("#ffffff").multiplyScalar(k)} />
      </mesh>
      {/* soft light pillars far away on the horizon */}
      {Array.from({ length: 9 }, (_, i) => {
        const x = -160 + i * 40 + hash2(i, 2) * 12;
        const z = -180 - hash2(i, 3) * 80;
        return (
          <mesh key={i} position={[x, 60, z]}>
            <cylinderGeometry args={[2 + hash2(i, 4) * 3, 4 + hash2(i, 5) * 4, 120, 16, 1, true]} />
            <meshBasicMaterial color="#fff2c8" transparent opacity={(0.1 + 0.05 * Math.sin(t * 0.7 + i)) * k} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
        );
      })}
    </>
  );
};

/** The gate of light at GATE_Z, facing +z, with the garden behind it. `close` 0..1 swings the doors shut, `glow` 0..1. */
export const JannatGate: React.FC<{ t: number; close?: number; glow?: number }> = ({ t, close = 0, glow = 1 }) => {
  const wall = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-60, 0);
    s.lineTo(60, 0);
    s.lineTo(60, 42);
    s.lineTo(-60, 42);
    s.closePath();
    s.holes.push(archShape(GATE_W, GATE_H * 0.62, GATE_H));
    return new THREE.ExtrudeGeometry(s, { depth: 3, bevelEnabled: false, curveSegments: 24 });
  }, []);
  const frame = useMemo(() => {
    const s = archShape(GATE_W + 3.2, GATE_H * 0.62 + 0.4, GATE_H + 2.4, new THREE.Shape()) as THREE.Shape;
    s.holes.push(archShape(GATE_W, GATE_H * 0.62, GATE_H));
    return new THREE.ExtrudeGeometry(s, { depth: 1.2, bevelEnabled: true, bevelSize: 0.3, bevelThickness: 0.3, bevelSegments: 2, curveSegments: 24 });
  }, []);
  const doorGeo = useMemo(() => {
    // one leaf: the half arch, hinged at its outer edge (x = 0 .. GATE_W/2)
    const s = new THREE.Shape();
    const h0 = GATE_H * 0.62;
    s.moveTo(0, 0);
    s.lineTo(0, h0);
    s.quadraticCurveTo(0, h0 + (GATE_H - h0) * 0.75, GATE_W / 2, GATE_H);
    s.lineTo(GATE_W / 2, 0);
    s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: 0.6, bevelEnabled: false, curveSegments: 16 });
  }, []);
  const g = glow * (0.9 + 0.1 * Math.sin(t * 1.7));
  const open = 1 - close;
  return (
    <group position={[0, 0, GATE_Z]}>
      {/* the wall of light the gate stands in (fades into the sky) */}
      <mesh geometry={wall} position={[0, 0, -3]}>
        <meshStandardMaterial color="#e8d2a2" emissive="#f4dca8" emissiveIntensity={0.18} roughness={0.8} />
      </mesh>
      {/* carved gold frame */}
      <mesh geometry={frame} position={[0, 0, -0.4]}>
        <meshStandardMaterial color="#e8b84a" metalness={0.8} roughness={0.25} emissive="#e0a030" emissiveIntensity={0.8 * g} />
      </mesh>
      {/* jewel rosettes on the frame */}
      {Array.from({ length: 11 }, (_, i) => {
        const a = (i / 10) * Math.PI;
        const x = -Math.cos(a) * (GATE_W / 2 + 1.0);
        const y = GATE_H * 0.62 * Math.min(1, Math.sin(a) * 1.6) + (a > 0.6 && a < Math.PI - 0.6 ? (GATE_H * 0.38 + 1) * Math.sin(a) * Math.sin(a) : 0);
        return (
          <mesh key={i} position={[x, Math.max(1.2, y), 1.1]}>
            <sphereGeometry args={[0.45, 14, 10]} />
            <meshStandardMaterial color={i % 2 ? "#2ab88a" : "#ffffff"} emissive={i % 2 ? "#1a9a6a" : "#fff0c0"} emissiveIntensity={1.2 * g} toneMapped={false} />
          </mesh>
        );
      })}
      {/* doors: left leaf hinged at -W/2, right leaf at +W/2; open = swung back into the garden */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * (GATE_W / 2), 0, -0.6]} rotation={[0, s * open * 1.45, 0]}>
          <mesh geometry={doorGeo} scale={[-s, 1, 1]}>
            <meshStandardMaterial color="#c8962e" metalness={0.75} roughness={0.3} emissive="#a8701a" emissiveIntensity={0.25 * g} />
          </mesh>
          {[0.25, 0.5, 0.75].map((k) => (
            <mesh key={k} position={[-s * GATE_W * 0.25, GATE_H * 0.62 * k, 0.65]}>
              <torusGeometry args={[0.9, 0.12, 8, 24]} />
              <meshStandardMaterial color="#fff0b0" emissive="#ffd860" emissiveIntensity={0.7 * g} toneMapped={false} />
            </mesh>
          ))}
        </group>
      ))}
      {/* the garden behind */}
      <group position={[0, 0, -6]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -40]}>
          <planeGeometry args={[160, 90]} />
          <meshStandardMaterial fog={false} color="#5ac870" emissive="#3aa858" emissiveIntensity={0.9 * g} roughness={1} />
        </mesh>
        {/* two rivers of light winding to the gate */}
        {[-1, 1].map((s) => (
          <group key={s}>
            {Array.from({ length: 10 }, (_, i) => (
              <mesh key={i} rotation={[-Math.PI / 2, 0, Math.sin(i * 0.8 + s) * 0.5]} position={[s * (3.5 + Math.sin(i * 0.9) * 2.4), 0.05, -2 - i * 6]}>
                <planeGeometry args={[2.2, 6.6]} />
                <meshBasicMaterial fog={false} color={new THREE.Color("#d8f4ff").multiplyScalar(0.8 + 0.25 * Math.sin(t * 3 + i))} toneMapped={false} />
              </mesh>
            ))}
          </group>
        ))}
        {/* round fruit trees + palms */}
        {Array.from({ length: 14 }, (_, i) => {
          const s = i % 2 ? 1 : -1;
          const x = s * (8 + hash2(i, 1) * 14);
          const z = -6 - hash2(i, 2) * 50;
          const r = 2 + hash2(i, 3) * 1.8;
          return (
            <group key={i} position={[x, 0, z]}>
              <mesh position={[0, 1.6, 0]}>
                <cylinderGeometry args={[0.22, 0.3, 3.2, 8]} />
                <meshStandardMaterial fog={false} color="#7a5a3a" roughness={1} />
              </mesh>
              <mesh position={[0, 3.4 + r * 0.6 + Math.sin(t + i) * 0.05, 0]}>
                <icosahedronGeometry args={[r, 2]} />
                <meshStandardMaterial fog={false} color="#3aa85a" emissive="#2a9a4a" emissiveIntensity={0.85 * g} roughness={0.8} flatShading />
              </mesh>
              {Array.from({ length: 5 }, (_, j) => (
                <mesh key={j} position={[Math.cos(j * 1.9) * r * 0.85, 3.4 + r * 0.6 + Math.sin(j * 2.3) * r * 0.5, Math.sin(j * 1.9) * r * 0.85]}>
                  <sphereGeometry args={[0.22, 8, 6]} />
                  <meshBasicMaterial fog={false} color={j % 2 ? "#ffd040" : "#ff6a4a"} toneMapped={false} />
                </mesh>
              ))}
            </group>
          );
        })}
        <Palm x={-4.5} z={-14} s={1.6} lean={0.5} t={t} />
        <Palm x={5} z={-18} s={1.7} lean={-0.4} t={t} />
        {/* white pavilions with domes on a hill */}
        {[-14, 0, 15].map((x, i) => (
          <group key={x} position={[x, 0, -46 - i * 4]}>
            <mesh position={[0, 3, 0]}>
              <boxGeometry args={[6, 6, 6]} />
              <meshStandardMaterial fog={false} color="#ffffff" emissive="#fff4e0" emissiveIntensity={0.6 * g} roughness={0.6} />
            </mesh>
            <Dome3D at={[0, 6, 0]} r={2.8} />
          </group>
        ))}
        {/* rising sparks of light */}
        {Array.from({ length: 40 }, (_, i) => {
          const y = ((t * (0.6 + hash2(i, 1) * 0.6) + hash2(i, 2) * 20) % 20) + 0.5;
          return (
            <mesh key={i} position={[(hash2(i, 3) - 0.5) * 30 + Math.sin(t + i) * 0.4, y, -4 - hash2(i, 4) * 40]}>
              <sphereGeometry args={[0.09 + hash2(i, 5) * 0.08, 6, 4]} />
              <meshBasicMaterial fog={false} color="#fff6c8" toneMapped={false} transparent opacity={Math.sin((y / 20) * Math.PI)} />
            </mesh>
          );
        })}
        {/* the garden's own sky + rolling green hills, so the opening is full of colour */}
        <mesh position={[0, 30, -95]}>
          <planeGeometry args={[260, 80]} />
          <meshBasicMaterial fog={false} color="#a8e0f0" toneMapped={false} />
        </mesh>
        <mesh position={[0, 6, -94]}>
          <planeGeometry args={[260, 14]} />
          <meshBasicMaterial fog={false} color="#f8f0c8" toneMapped={false} transparent opacity={0.8} />
        </mesh>
        {[-40, -18, 0, 20, 42].map((x, i) => (
          <mesh key={x} position={[x, -4, -80 - (i % 2) * 6]} scale={[22, 12 + (i % 3) * 3, 10]}>
            <sphereGeometry args={[1, 20, 10]} />
            <meshStandardMaterial fog={false} color={i % 2 ? "#4ab866" : "#62c878"} emissive="#2a9a4a" emissiveIntensity={0.7 * g} roughness={1} />
          </mesh>
        ))}
        {/* a waterfall of light down the far hill */}
        <mesh position={[0, 7, -78]}>
          <planeGeometry args={[3, 16]} />
          <meshBasicMaterial fog={false} color={new THREE.Color("#e8fbff").multiplyScalar(0.9 + 0.15 * Math.sin(t * 4))} toneMapped={false} />
        </mesh>
        <pointLight position={[0, 10, -8]} color="#fff0c0" intensity={60 * g} distance={60} />
      </group>
      {/* light pouring out of the opening onto the plain (shrinks as the doors close) */}
      <mesh position={[0, 0.06, 18]} rotation={[-Math.PI / 2, 0, 0]} scale={[open * 0.9 + 0.1, 1, 1]}>
        <planeGeometry args={[GATE_W * 1.1, 40]} />
        <meshBasicMaterial color="#fff2c0" transparent opacity={0.4 * g * (0.3 + 0.7 * open)} depthWrite={false} toneMapped={false} />
      </mesh>
      {[-0.35, -0.12, 0.12, 0.35].map((r, i) => (
        <mesh key={i} position={[Math.sin(r) * 30, GATE_H * 0.45 + Math.cos(r * 3) * 2, 24]} rotation={[Math.PI / 2 - 0.12, 0, r]}>
          <cylinderGeometry args={[GATE_W * 0.32, 1.2, 60, 12, 1, true]} />
          <meshBasicMaterial color="#fff0b8" transparent opacity={(0.07 + 0.03 * Math.sin(t * 0.9 + i)) * g * open} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      ))}
      <pointLight position={[0, 12, 6]} color="#ffe8b0" intensity={45 * g * (0.3 + 0.7 * open)} distance={70} />
    </group>
  );
};

/** One good deed as a gold lantern with a living flame. */
export const DeedLantern: React.FC<{ at: V3; t: number; glow?: number; s?: number; seed?: number }> = ({ at, t, glow = 1, s = 1, seed = 0 }) => {
  const fl = glow * (1 + 0.12 * Math.sin(t * 13 + seed) + 0.08 * Math.sin(t * 5.1 + seed * 2));
  return (
    <group position={at} scale={s} rotation={[0, t * 0.6 + seed, Math.sin(t * 2 + seed) * 0.08]}>
      {/* cap + ring */}
      <mesh position={[0, 0.19, 0]}>
        <coneGeometry args={[0.13, 0.12, 8]} />
        <meshStandardMaterial color="#c8962e" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.28, 0]}>
        <torusGeometry args={[0.04, 0.012, 6, 12]} />
        <meshStandardMaterial color="#c8962e" metalness={0.8} roughness={0.3} />
      </mesh>
      {/* glass body */}
      <mesh>
        <cylinderGeometry args={[0.1, 0.12, 0.26, 8]} />
        <meshStandardMaterial color="#fff2c0" emissive="#ffc850" emissiveIntensity={2.2 * fl} transparent opacity={0.85} toneMapped={false} />
      </mesh>
      {/* cage bars */}
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} position={[Math.cos((i / 6) * Math.PI * 2) * 0.115, 0, Math.sin((i / 6) * Math.PI * 2) * 0.115]}>
          <boxGeometry args={[0.012, 0.27, 0.012]} />
          <meshStandardMaterial color="#a8781e" metalness={0.8} roughness={0.35} />
        </mesh>
      ))}
      <mesh position={[0, -0.15, 0]}>
        <cylinderGeometry args={[0.13, 0.1, 0.05, 8]} />
        <meshStandardMaterial color="#c8962e" metalness={0.8} roughness={0.3} />
      </mesh>
      {/* halo */}
      <mesh>
        <sphereGeometry args={[0.32, 12, 8]} />
        <meshBasicMaterial color="#ffd870" transparent opacity={0.22 * fl} depthWrite={false} toneMapped={false} />
      </mesh>
      <pointLight color="#ffc860" intensity={2.2 * fl} distance={3} />
    </group>
  );
};

/** A dark rough stone (a sin) with a faint red rim. */
export const SinStone: React.FC<{ at: V3; t: number; s?: number; seed?: number }> = ({ at, t, s = 1, seed = 0 }) => (
  <group position={at} scale={s} rotation={[t * 0.9 + seed, t * 0.7 + seed * 2, 0]}>
    <mesh>
      <dodecahedronGeometry args={[0.16, 0]} />
      <meshStandardMaterial color="#1e1418" roughness={1} flatShading emissive="#5a0a08" emissiveIntensity={0.35} />
    </mesh>
    <mesh>
      <sphereGeometry args={[0.24, 10, 8]} />
      <meshBasicMaterial color="#3a0a08" transparent opacity={0.25} depthWrite={false} />
    </mesh>
  </group>
);

/** Red glowing cracks opening in the ground around `at` (k 0..1). The Fire itself is never shown. */
export const FireCracks: React.FC<{ at: V3; t: number; k: number }> = ({ at, t, k }) => {
  const lines = useMemo(
    () =>
      Array.from({ length: 9 }, (_, i) => {
        const a = (i / 9) * Math.PI * 2 + hash2(i, 1) * 0.5;
        const pts: THREE.Vector3[] = [];
        let x = 0;
        let z = 0;
        for (let s = 0; s < 7; s++) {
          x += Math.cos(a + (hash2(i, s) - 0.5) * 0.9) * 0.55;
          z += Math.sin(a + (hash2(i, s + 9) - 0.5) * 0.9) * 0.55;
          pts.push(new THREE.Vector3(x, 0.03, z));
        }
        return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.05, 4, false);
      }),
    [],
  );
  if (k <= 0) return null;
  const fl = 0.85 + 0.15 * Math.sin(t * 9);
  return (
    <group position={at} scale={[0.3 + 0.9 * k, 1, 0.3 + 0.9 * k]}>
      {lines.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshBasicMaterial color={new THREE.Color("#ff4a1a").multiplyScalar(1.6 * fl)} toneMapped={false} transparent opacity={Math.min(1, k * 1.5)} />
        </mesh>
      ))}
      <pointLight position={[0, 0.4, 0]} color="#ff3a10" intensity={10 * k * fl} distance={6} />
    </group>
  );
};
