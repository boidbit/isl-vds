// Hashr3D: hybrid-3D sets for sabse-pehle-teen (Sahih Muslim 1905: the first three judged on the Day of
// Resurrection). All code-made and seeded (never Math.random); driven by t (seconds) and plain numbers only.
//  - HashrPlain (NEW look, tasawwur): an endless SILVER-WHITE plain under a flat pearl sky, no sun, no fire, no red;
//    every nation kneeling in wide rings round an empty centre (instanced, thousands), soft white mist. `dark` 0..1
//    draws a black band up from the far horizon on one side (the man is dragged towards it; no flames shown).
//    Relics: three things left on the empty centre at the end (a sword, a qalam with an ink pot, a coin purse).
//  - BattleField: a dusty ochre plain at war, a low hill with a crowd watching (instanced), far enemy lines,
//    fallen spears, a torn banner, dust. Lit by the caller (warm gold for the flashback, hazy for the charge).
//  - MadinahYard: an empty mud-brick courtyard at night, one clay oil lamp, a reed mat, a clay cup (`tremble`).
//  - MasjidHall: an old masjid inside: white columns + pointed arches, red rug rows, a mihrab niche, brass lamps, a
//    low wooden rehal with a closed Quran (always shown with respect: never in a Fire shot).
//  - Haveli: a rich man's tall carved gate in an ochre wall, three steps, open chests of gold coins.
// Islamic rules: Allah is never shown in any form (no hand, no light from above, no figure); no angels; no Prophet.

import React, { useMemo } from "react";
import * as THREE from "three";
import { canvasTex, hash2, type V3 } from "./World3D";
import type { Light } from "./Feel3D";

const H = (i: number, k = 0) => hash2(i * 1.37 + k * 7.13, k * 3.31 + i * 0.71);

// ------------------------------------------------------------------ light presets
/** The plain: flat pearl-white light from everywhere, no sun disc (sun far behind the top of the sky). */
export const HASHR_LIGHT: Light = { top: "#8e98a8", mid: "#cfd4da", low: "#eeece6", sun: [0.15, 1, 0.25], sunCol: "#eef0f4", sunI: 1.6, amb: "#dde2ea", ambI: 1.25, fog: "#dcdfe3", near: 18, far: 170, stars: 0 };
export const BATTLE_GOLD: Light = { top: "#4a6aa8", mid: "#e6b07a", low: "#ffd8a6", sun: [-0.75, 0.32, 0.55], sunCol: "#ffcc8a", sunI: 2.8, amb: "#d8b08e", ambI: 0.9, fog: "#e8c49a", near: 30, far: 320, stars: 0 };
export const BATTLE_DUST: Light = { top: "#6a6458", mid: "#b8a283", low: "#d8c09a", sun: [-0.5, 0.45, 0.6], sunCol: "#ffe2b8", sunI: 2.2, amb: "#b8a48a", ambI: 0.95, fog: "#c8b08c", near: 10, far: 150, stars: 0 };
export const YARD_NIGHT: Light = { top: "#050814", mid: "#101a34", low: "#26304a", sun: [0.4, 0.7, -0.5], sunCol: "#a6b8ec", sunI: 0.95, amb: "#4a5680", ambI: 0.95, fog: "#0a0e1a", near: 8, far: 60, stars: 1 };
export const MASJID_LIGHT: Light = { top: "#2a2218", mid: "#5a4630", low: "#7a6040", sun: [-0.6, 0.55, 0.4], sunCol: "#ffe0b0", sunI: 1.5, amb: "#b09070", ambI: 0.85, fog: "#3a2c1e", near: 14, far: 60, stars: 0 };
export const HAVELI_LIGHT: Light = { top: "#3e5a96", mid: "#e2a670", low: "#ffd29a", sun: [-0.8, 0.38, 0.45], sunCol: "#ffc27a", sunI: 2.7, amb: "#caa088", ambI: 0.9, fog: "#d8a87e", near: 25, far: 200, stars: 0 };

// ------------------------------------------------------------------ positions (metres)
export const HASHR = {
  /** the empty centre where each man is brought */
  CENTRE: [0, 0, 0] as V3,
  /** the first ring of kneeling people */
  R0: 9,
  /** the side the dark rises on (the drag goes this way) */
  DARK_DIR: [0.35, 0, -1] as V3,
  /** where the second / third man rises from the first ring (behind the camera side, +z) */
  RISE: [1.6, 0, 9.2] as V3,
};
export const FIELD = {
  /** where the hero stands / falls */
  HERO: [0, 0, 0] as V3,
  /** the watching hill (the crowd stands on its top) */
  HILL: [-16, 0, -26] as V3,
  HILL_TOP: 2.6,
  /** the enemy lines far ahead */
  ENEMY_Z: -70,
};
export const YARD = { LAMP: [-1.6, 0.95, -2.6] as V3, CUP: [0.25, 0.05, -1.2] as V3, MAT: [0, 0.01, -1.4] as V3 };
export const MASJID = {
  /** the teacher's place in front of the mihrab, the rehal in front of him */
  TEACHER: [0, 0, -9.2] as V3,
  REHAL: [0, 0, -8.25] as V3,
  /** the door where the admirers stand (behind the halqa, +z) */
  DOOR: [3.4, 0, 1.5] as V3,
};
export const HAVELI = { GATE: [0, 0, -6] as V3, TOP: [0, 0.75, -5.0] as V3, CHEST_L: [-1.7, 0.75, -5.2] as V3, CHEST_R: [1.7, 0.75, -5.2] as V3 };

// ------------------------------------------------------------------ textures
const dustTex = (base: string, dark: string, light: string, seed: number, cracks = 0) =>
  canvasTex(
    512,
    512,
    (c) => {
      c.fillStyle = base;
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 2600; i++) {
        const x = H(i, seed) * 512;
        const y = H(i + 9000, seed + 1) * 512;
        const r = 0.6 + H(i, seed + 2) * 3.2;
        c.fillStyle = H(i, seed + 3) > 0.5 ? light : dark;
        c.globalAlpha = 0.05 + H(i, seed + 4) * 0.12;
        c.beginPath();
        c.arc(x, y, r, 0, Math.PI * 2);
        c.fill();
      }
      c.globalAlpha = 0.18;
      c.strokeStyle = dark;
      for (let i = 0; i < cracks; i++) {
        let x = H(i, seed + 7) * 512;
        let y = H(i, seed + 8) * 512;
        c.lineWidth = 0.6 + H(i, seed + 9) * 1.2;
        c.beginPath();
        c.moveTo(x, y);
        for (let s = 0; s < 6; s++) {
          x += (H(i * 7 + s, seed + 10) - 0.5) * 60;
          y += (H(i * 7 + s, seed + 11) - 0.5) * 60;
          c.lineTo(x, y);
        }
        c.stroke();
      }
      c.globalAlpha = 1;
    },
    [40, 40],
  );

const rugTex = () =>
  canvasTex(
    256,
    256,
    (c) => {
      c.fillStyle = "#7a1a1a";
      c.fillRect(0, 0, 256, 256);
      // one prayer-rug row: arch outlines in gold, a dark green border line
      c.strokeStyle = "#c89a44";
      c.lineWidth = 4;
      for (let i = 0; i < 2; i++) {
        const x0 = i * 128 + 14;
        c.beginPath();
        c.moveTo(x0, 240);
        c.lineTo(x0, 90);
        c.quadraticCurveTo(x0 + 50, 10, x0 + 100, 90);
        c.lineTo(x0 + 100, 240);
        c.stroke();
      }
      c.fillStyle = "#1f3a2a";
      c.fillRect(0, 248, 256, 8);
    },
    [6, 6],
  );

const mudTex = (base: string, seed: number) =>
  canvasTex(
    256,
    256,
    (c) => {
      c.fillStyle = base;
      c.fillRect(0, 0, 256, 256);
      for (let row = 0; row < 9; row++) {
        const off = (row % 2) * 22;
        for (let col = -1; col < 6; col++) {
          const v = H(row * 9 + col, seed);
          c.fillStyle = `rgba(${v > 0.5 ? "255,236,210" : "50,30,20"},${0.05 + v * 0.08})`;
          c.fillRect(col * 44 + off + 1, row * 29 + 1, 42, 27);
        }
      }
    },
    [3, 2],
  );

const woodTex = () =>
  canvasTex(
    128,
    256,
    (c) => {
      c.fillStyle = "#5a321a";
      c.fillRect(0, 0, 128, 256);
      for (let i = 0; i < 40; i++) {
        c.strokeStyle = `rgba(${H(i, 5) > 0.5 ? "30,14,6" : "140,90,50"},0.35)`;
        c.lineWidth = 1 + H(i, 6) * 2;
        const x = H(i, 7) * 128;
        c.beginPath();
        c.moveTo(x, 0);
        c.bezierCurveTo(x + 6, 80, x - 6, 170, x + 3, 256);
        c.stroke();
      }
      // carved panels
      c.strokeStyle = "rgba(20,8,2,0.6)";
      c.lineWidth = 4;
      for (let r = 0; r < 4; r++) c.strokeRect(14, 12 + r * 60, 100, 50);
      c.fillStyle = "rgba(220,170,80,0.55)";
      for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) c.fillRect(30 + k * 32, 34 + r * 60, 6, 6);
    },
    [1, 1],
  );

const gradTex = () =>
  canvasTex(16, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(0.45, "rgba(2,2,4,0.85)");
    g.addColorStop(1, "rgba(0,0,0,1)");
    c.fillStyle = g;
    c.fillRect(0, 0, 16, 256);
  });

// ------------------------------------------------------------------ people (instanced, far)
type Body = { x: number; z: number; face: number; s: number; ph: number; c: THREE.Color; kneel: boolean };
const useBodies = (list: Body[], skin = "#8a6450") => {
  const parts = useMemo(() => {
    const robe = new THREE.CylinderGeometry(0.17, 0.33, 1.38, 8);
    robe.translate(0, 0.69, 0);
    const shoulders = new THREE.SphereGeometry(0.24, 8, 6);
    shoulders.scale(1, 0.55, 0.75);
    shoulders.translate(0, 1.38, 0);
    const head = new THREE.SphereGeometry(0.13, 8, 6);
    head.scale(0.9, 1.05, 0.95);
    head.translate(0, 1.6, 0);
    const cloth = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.92 });
    const sk = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.85 });
    const mk = (g: THREE.BufferGeometry, m: THREE.Material, col: boolean) => {
      const im = new THREE.InstancedMesh(g, m, list.length);
      if (col) list.forEach((p, i) => im.setColorAt(i, p.c));
      im.castShadow = false;
      return im;
    };
    return [mk(robe, cloth, true), mk(shoulders, cloth, true), mk(head, sk, false)];
  }, [list, skin]);
  return parts;
};
const placeBodies = (parts: THREE.InstancedMesh[], list: Body[], t: number, o: THREE.Object3D, wave = 0) => {
  list.forEach((p, i) => {
    o.position.set(p.x, 0, p.z);
    // kneeling = squashed low and bent forward; a slow breath / sway
    const sway = 0.03 * Math.sin(t * 0.7 + p.ph);
    o.rotation.set(p.kneel ? 0.32 + sway + wave * Math.sin(t * 1.3 + p.ph) * 0.05 : sway * 0.6, p.face, 0.02 * Math.sin(t * 0.5 + p.ph));
    o.scale.set(p.s, p.s * (p.kneel ? 0.6 : 1), p.s);
    o.updateMatrix();
    for (const im of parts) im.setMatrixAt(i, o.matrix);
  });
  for (const im of parts) im.instanceMatrix.needsUpdate = true;
};

/** Every nation on its knees in wide rings round the empty centre, facing it. */
export const KneelingRings: React.FC<{ t: number; rows?: number; skip?: (x: number, z: number) => boolean }> = ({ t, rows = 24, skip }) => {
  const list = useMemo(() => {
    const l: Body[] = [];
    const cols = ["#f2f0ea", "#e6e2d8", "#d8d6d0", "#c8ccd2", "#b8aa94", "#9aa0ac", "#d0c4ae", "#ecece8", "#8a8478", "#a89c88"];
    for (let r = 0; r < rows; r++) {
      const rad = HASHR.R0 + r * 1.9 + r * r * 0.11;
      const n = Math.floor(rad * 2.4);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + (H(r, i) - 0.5) * 0.04 + r * 0.17;
        const x = Math.sin(a) * rad + (H(i, r + 3) - 0.5) * 0.6;
        const z = Math.cos(a) * rad + (H(r + 5, i) - 0.5) * 0.6;
        if (skip && skip(x, z)) continue;
        const shade = 0.78 + H(i, r + 9) * 0.22;
        l.push({ x, z, face: Math.atan2(-x, -z), s: 0.9 + H(i + 2, r) * 0.2, ph: H(i, r + 11) * 6, c: new THREE.Color(cols[Math.floor(H(i, r + 13) * cols.length)]).multiplyScalar(shade), kneel: true });
      }
    }
    return l;
  }, [rows, skip]);
  const parts = useBodies(list, "#7a5a48");
  const o = useMemo(() => new THREE.Object3D(), []);
  placeBodies(parts, list, t, o);
  return (
    <>
      {parts.map((im, i) => (
        <primitive key={i} object={im} />
      ))}
    </>
  );
};

/** The aisle the men walk to the centre along +z, and the place the second man rises from: no kneeling bodies there. */
const AISLE = (x: number, z: number) => (Math.abs(x) < 1.5 && z > 0) || Math.hypot(x - HASHR.RISE[0], z - HASHR.RISE[2]) < 1.1;
/** The silver-white plain: ground, mist banks, the kneeling rings and (optional) the dark rising far away. */
export const HashrPlain: React.FC<{ t: number; dark?: number; darkDir?: V3; rings?: boolean; mist?: number }> = ({ t, dark = 0, darkDir = HASHR.DARK_DIR, rings = true, mist = 1 }) => {
  const ground = useMemo(() => dustTex("#d6d6d2", "#8a8c90", "#ffffff", 3, 60), []);
  const grad = useMemo(gradTex, []);
  const mistMat = useMemo(() => new THREE.MeshBasicMaterial({ color: "#f4f4f2", transparent: true, opacity: 0.22, depthWrite: false, fog: true, side: THREE.DoubleSide }), []);
  const dl = Math.hypot(darkDir[0], darkDir[2]) || 1;
  const dx = darkDir[0] / dl;
  const dz = darkDir[2] / dl;
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[1400, 1400]} />
        <meshStandardMaterial map={ground} roughness={0.96} color="#e4e4e0" />
      </mesh>
      {/* low mist banks drifting across the far rings */}
      {Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2 + t * 0.004;
        const r = 40 + H(i, 1) * 50;
        return (
          <mesh key={i} position={[Math.sin(a) * r, 1.2 + H(i, 2) * 1.6, Math.cos(a) * r]} rotation={[0, a, 0]} material={mistMat} scale={[30 + H(i, 3) * 20, 3 + H(i, 4) * 2, 1]}>
            <planeGeometry args={[1, 1]} />
          </mesh>
        );
      })}
      {rings && <KneelingRings t={t} skip={AISLE} />}
      {/* the dark: a wall of black rising from the far horizon on one side (no fire, no flames) */}
      {dark > 0.001 && (
        <group position={[dx * 70, 0, dz * 70]} rotation={[0, Math.atan2(dx, dz), 0]}>
          <mesh position={[0, 40 * dark - 6, 0]}>
            <planeGeometry args={[700, 90]} />
            <meshBasicMaterial map={grad} transparent opacity={Math.min(1, dark * 1.4)} depthWrite={false} fog={false} side={THREE.DoubleSide} color="#000000" />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 20 - 40 * dark]}>
            <planeGeometry args={[700, 120]} />
            <meshBasicMaterial color="#030306" transparent opacity={0.85 * dark} depthWrite={false} />
          </mesh>
        </group>
      )}
    </>
  );
};

/** Three things left on the empty centre: a sword, a qalam with an ink pot, a coin purse (s9). `k` 0..1 fades them in. */
export const Relics: React.FC<{ k: number; glow?: number }> = ({ k, glow = 0 }) => {
  const steel = useMemo(() => new THREE.MeshStandardMaterial({ color: "#c8ccd2", metalness: 0.85, roughness: 0.3 }), []);
  const leather = useMemo(() => new THREE.MeshStandardMaterial({ color: "#4a2c18", roughness: 0.8 }), []);
  const gold = useMemo(() => new THREE.MeshStandardMaterial({ color: "#d8a838", metalness: 0.8, roughness: 0.3, emissive: "#5a3a08", emissiveIntensity: 0.4 }), []);
  const ink = useMemo(() => new THREE.MeshStandardMaterial({ color: "#1a1612", roughness: 0.4 }), []);
  const reed = useMemo(() => new THREE.MeshStandardMaterial({ color: "#b89a62", roughness: 0.7 }), []);
  const cloth = useMemo(() => new THREE.MeshStandardMaterial({ color: "#6a2a1a", roughness: 0.9 }), []);
  const s = 0.6 + 0.4 * k;
  if (k <= 0) return null;
  return (
    <group scale={s}>
      {/* sword lying on the ground, left */}
      <group position={[-1.5, 0.04, 0.3]} rotation={[0, 0.5, 0]}>
        <mesh material={steel} position={[0.55, 0, 0]} castShadow>
          <boxGeometry args={[1.0, 0.012, 0.06]} />
        </mesh>
        <mesh material={gold} position={[0.03, 0, 0]} castShadow>
          <boxGeometry args={[0.04, 0.03, 0.24]} />
        </mesh>
        <mesh material={leather} position={[-0.12, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.022, 0.022, 0.24, 8]} />
        </mesh>
      </group>
      {/* qalam + ink pot, middle */}
      <group position={[0, 0, -0.2]}>
        <mesh material={ink} position={[0, 0.07, 0]} castShadow>
          <cylinderGeometry args={[0.06, 0.08, 0.14, 14]} />
        </mesh>
        <mesh material={reed} position={[0.18, 0.02, 0.05]} rotation={[0, 0.6, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.009, 0.006, 0.34, 6]} />
        </mesh>
      </group>
      {/* coin purse, right, a few coins spilled */}
      <group position={[1.5, 0, 0.3]}>
        <mesh material={cloth} position={[0, 0.11, 0]} scale={[1, 0.85, 1]} castShadow>
          <sphereGeometry args={[0.14, 14, 10]} />
        </mesh>
        <mesh material={cloth} position={[0, 0.25, 0]} castShadow>
          <coneGeometry args={[0.06, 0.1, 10]} />
        </mesh>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} material={gold} position={[0.18 + i * 0.07, 0.006, 0.08 - i * 0.05]} rotation={[0.02 * i, 0, 0]}>
            <cylinderGeometry args={[0.035, 0.035, 0.008, 16]} />
          </mesh>
        ))}
      </group>
      {glow > 0 && <pointLight position={[0, 1.4, 1]} intensity={glow * 3} distance={8} color="#ffe2a8" />}
    </group>
  );
};

// ------------------------------------------------------------------ battlefield
export const BattleField: React.FC<{ t: number; cam: V3; crowdCheer?: number }> = ({ t, crowdCheer = 0 }) => {
  const ground = useMemo(() => dustTex("#a88a62", "#5a4630", "#e6cfa6", 11, 0), []);
  const hillMat = useMemo(() => new THREE.MeshStandardMaterial({ map: dustTex("#9a7c56", "#5a4630", "#d8c09a", 13, 0), roughness: 0.97 }), []);
  const crowd = useMemo(() => {
    const l: Body[] = [];
    const cols = ["#c8322a", "#e8b030", "#2a4a9a", "#e8e0d0", "#6a3a2a", "#2a7a5a", "#7a2a6a", "#d8c8a8"];
    for (let i = 0; i < 140; i++) {
      const a = H(i, 1) * Math.PI * 2;
      const r = Math.sqrt(H(i, 2)) * 4.5;
      const x = FIELD.HILL[0] + Math.cos(a) * r;
      const z = FIELD.HILL[2] + Math.sin(a) * r * 0.7;
      l.push({ x, z, face: Math.atan2(-x, -z) + (H(i, 3) - 0.5) * 0.4, s: 0.95 + H(i, 4) * 0.15, ph: H(i, 5) * 6, c: new THREE.Color(cols[i % cols.length]).multiplyScalar(0.75 + H(i, 6) * 0.25), kneel: false });
    }
    return l;
  }, []);
  const enemy = useMemo(() => {
    const l: Body[] = [];
    for (let i = 0; i < 260; i++) {
      const x = -60 + (i % 65) * 1.9 + (H(i, 7) - 0.5) * 0.8;
      const z = FIELD.ENEMY_Z - Math.floor(i / 65) * 2.2;
      l.push({ x, z, face: 0, s: 1, ph: H(i, 8) * 6, c: new THREE.Color("#2a2420").multiplyScalar(0.8 + H(i, 9) * 0.3), kneel: false });
    }
    return l;
  }, []);
  const cParts = useBodies(crowd);
  const eParts = useBodies(enemy, "#3a2a20");
  const o = useMemo(() => new THREE.Object3D(), []);
  // the hill crowd stands on the hill top: lift them
  placeBodies(cParts, crowd, t * (1 + crowdCheer), o);
  for (const im of cParts) {
    for (let i = 0; i < crowd.length; i++) {
      const m = new THREE.Matrix4();
      im.getMatrixAt(i, m);
      const jump = crowdCheer * Math.max(0, Math.sin(t * 7 + crowd[i].ph)) * 0.18;
      m.elements[13] += FIELD.HILL_TOP + jump;
      im.setMatrixAt(i, m);
    }
    im.instanceMatrix.needsUpdate = true;
  }
  placeBodies(eParts, enemy, t, o);
  const spear = useMemo(() => new THREE.MeshStandardMaterial({ color: "#5a3a20", roughness: 0.8 }), []);
  const banner = useMemo(() => new THREE.MeshStandardMaterial({ color: "#7a1a14", roughness: 0.9, side: THREE.DoubleSide }), []);
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[900, 900]} />
        <meshStandardMaterial map={ground} roughness={0.97} />
      </mesh>
      <mesh position={[FIELD.HILL[0], FIELD.HILL_TOP - 9, FIELD.HILL[2]]} scale={[1.6, 1, 1.1]} material={hillMat} receiveShadow>
        <sphereGeometry args={[9, 32, 16]} />
      </mesh>
      {cParts.map((im, i) => (
        <primitive key={`c${i}`} object={im} />
      ))}
      {eParts.map((im, i) => (
        <primitive key={`e${i}`} object={im} />
      ))}
      {/* fallen spears and a torn banner on the ground */}
      {Array.from({ length: 18 }, (_, i) => (
        <mesh key={i} material={spear} position={[(H(i, 21) - 0.5) * 30, 0.04, -4 - H(i, 22) * 30]} rotation={[0, H(i, 23) * Math.PI, Math.PI / 2 - 0.03]} castShadow>
          <cylinderGeometry args={[0.025, 0.025, 2.4, 5]} />
        </mesh>
      ))}
      <group position={[4.5, 0, -8]} rotation={[0, 0, -0.35]}>
        <mesh material={spear} position={[0, 1.6, 0]} castShadow>
          <cylinderGeometry args={[0.035, 0.035, 3.2, 6]} />
        </mesh>
        <mesh material={banner} position={[0.45, 2.75, 0]} rotation={[0, 0.2 + 0.1 * Math.sin(t * 2), 0]} castShadow>
          <planeGeometry args={[0.9, 0.6]} />
        </mesh>
      </group>
    </>
  );
};

// ------------------------------------------------------------------ Madinah courtyard at night
export const MadinahYard: React.FC<{ t: number; tremble?: number; flicker?: number }> = ({ t, tremble = 0, flicker = 0 }) => {
  const wall = useMemo(() => new THREE.MeshStandardMaterial({ map: mudTex("#8a6a4a", 3), roughness: 0.95 }), []);
  const ground = useMemo(() => dustTex("#6a5640", "#3a2c1e", "#a08a6a", 21, 0), []);
  const mat = useMemo(() => {
    const tx = canvasTex(128, 128, (c) => {
      c.fillStyle = "#b89a62";
      c.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 32; i++) {
        c.fillStyle = i % 2 ? "rgba(90,60,30,0.35)" : "rgba(240,220,170,0.2)";
        c.fillRect(i * 4, 0, 4, 128);
      }
    });
    return new THREE.MeshStandardMaterial({ map: tx, roughness: 0.9 });
  }, []);
  const clay = useMemo(() => new THREE.MeshStandardMaterial({ color: "#c07a4a", roughness: 0.8, side: THREE.DoubleSide, emissive: "#6a3418", emissiveIntensity: 1 }), []);
  const stand = useMemo(() => new THREE.MeshStandardMaterial({ map: mudTex("#a07a56", 1), roughness: 0.95, emissive: "#4a3626", emissiveIntensity: 1 }), []);
  const palm = useMemo(() => new THREE.MeshStandardMaterial({ color: "#3a2a1a", roughness: 0.95 }), []);
  const frond = useMemo(() => new THREE.MeshStandardMaterial({ color: "#1e2a18", roughness: 0.9, side: THREE.DoubleSide }), []);
  // the lamp breathes; on each sob (flicker 0..1 pulse) it dips
  const fl = 0.85 + 0.1 * Math.sin(t * 9) + 0.05 * Math.sin(t * 23) - 0.45 * flicker;
  const shake = tremble * 0.012;
  const cupX = YARD.CUP[0] + Math.sin(t * 61) * shake;
  const cupZ = YARD.CUP[2] + Math.cos(t * 47) * shake;
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial map={ground} roughness={0.97} />
      </mesh>
      {/* three walls of the yard and a door gap on the right */}
      <mesh material={wall} position={[0, 1.6, -4.2]} receiveShadow castShadow>
        <boxGeometry args={[9, 3.2, 0.5]} />
      </mesh>
      <mesh material={wall} position={[-4.4, 1.6, 0]} receiveShadow castShadow>
        <boxGeometry args={[0.5, 3.2, 8.4]} />
      </mesh>
      <mesh material={wall} position={[4.4, 1.6, -2.4]} receiveShadow castShadow>
        <boxGeometry args={[0.5, 3.2, 3.6]} />
      </mesh>
      {/* a low mud stand for the lamp */}
      {/* cool moonlight fill from the open side of the yard */}
      <pointLight position={[2.4, 3.4, 2.6]} intensity={16} distance={18} decay={1.2} color="#8e9ed8" />
      <mesh material={stand} position={[YARD.LAMP[0], (YARD.LAMP[1] - 0.04) / 2, YARD.LAMP[2]]} castShadow receiveShadow>
        <cylinderGeometry args={[0.2, 0.26, YARD.LAMP[1] - 0.04, 12]} />
      </mesh>
      {/* the date palm in the corner */}
      <mesh material={palm} position={[3.2, 3.2, -3.4]} rotation={[0, 0, -0.06]} castShadow>
        <cylinderGeometry args={[0.16, 0.22, 6.4, 8]} />
      </mesh>
      {Array.from({ length: 9 }, (_, i) => {
        const a = (i / 9) * Math.PI * 2;
        return (
          <mesh key={i} material={frond} position={[3.2 + Math.cos(a) * 1.2, 6.2 - 0.3 * Math.abs(Math.sin(a)), -3.4 + Math.sin(a) * 1.2]} rotation={[0.9 * Math.sin(a), -a, 0.6 * Math.cos(a) + 0.03 * Math.sin(t + i)]} castShadow>
            <planeGeometry args={[2.6, 0.45]} />
          </mesh>
        );
      })}
      {/* reed mat and the cup on it */}
      <mesh material={mat} position={YARD.MAT} rotation={[-Math.PI / 2, 0, 0.08]} receiveShadow>
        <planeGeometry args={[2.2, 1.4]} />
      </mesh>
      <group position={[cupX, YARD.CUP[1], cupZ]} rotation={[Math.sin(t * 53) * shake * 2, 0, Math.cos(t * 41) * shake * 2]}>
        <mesh material={clay} position={[0, 0.07, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.05, 0.14, 18, 1, true]} />
        </mesh>
        <mesh material={clay} position={[0, 0.005, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 0.01, 18]} />
        </mesh>
        {/* water inside, ripples with the tremble */}
        <mesh position={[0, 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.065, 20]} />
          <meshStandardMaterial color="#20283a" metalness={0.6} roughness={0.1 + tremble * 0.3} emissive="#ffb060" emissiveIntensity={0.08 * fl} />
        </mesh>
      </group>
      {/* the clay oil lamp */}
      <group position={YARD.LAMP}>
        <mesh material={clay} scale={[1.6, 0.6, 1]} castShadow>
          <sphereGeometry args={[0.07, 14, 8]} />
        </mesh>
        <mesh position={[0.11, 0.06, 0]} scale={[0.6, 1.4 * fl, 0.6]}>
          <sphereGeometry args={[0.03, 10, 8]} />
          <meshBasicMaterial color="#ffd07a" toneMapped={false} />
        </mesh>
        <pointLight position={[0.11, 0.18, 0.1]} intensity={3.6 * fl} distance={7} decay={1.7} color="#ffb060" castShadow />
      </group>
    </>
  );
};

// ------------------------------------------------------------------ masjid inside
export const MasjidHall: React.FC<{ t: number }> = ({ t }) => {
  const rug = useMemo(() => new THREE.MeshStandardMaterial({ map: rugTex(), roughness: 0.95 }), []);
  const lime = useMemo(() => new THREE.MeshStandardMaterial({ color: "#e8dcc4", roughness: 0.9 }), []);
  const limeDark = useMemo(() => new THREE.MeshStandardMaterial({ color: "#c8b898", roughness: 0.9 }), []);
  const gold = useMemo(() => new THREE.MeshStandardMaterial({ color: "#c8a040", metalness: 0.7, roughness: 0.35, emissive: "#3a2808", emissiveIntensity: 0.6 }), []);
  const brass = useMemo(() => new THREE.MeshStandardMaterial({ color: "#b8862c", metalness: 0.8, roughness: 0.3 }), []);
  const wood = useMemo(() => new THREE.MeshStandardMaterial({ map: woodTex(), roughness: 0.7 }), []);
  const cover = useMemo(() => new THREE.MeshStandardMaterial({ color: "#1e4a32", roughness: 0.6 }), []);
  const page = useMemo(() => new THREE.MeshStandardMaterial({ color: "#f2e8d0", roughness: 0.8 }), []);
  const archShape = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-1.6, 0);
    s.lineTo(1.6, 0);
    s.lineTo(1.6, 1.3);
    s.lineTo(-1.6, 1.3);
    s.lineTo(-1.6, 0);
    const hole = new THREE.Path();
    hole.moveTo(-1.35, 0);
    hole.quadraticCurveTo(-1.35, 0.9, 0, 1.15);
    hole.quadraticCurveTo(1.35, 0.9, 1.35, 0);
    hole.lineTo(-1.35, 0);
    s.holes.push(hole);
    return new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false });
  }, []);
  const zs = [-11, -7.8, -4.6, -1.4, 1.8, 5];
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={rug} receiveShadow>
        <planeGeometry args={[30, 40]} />
      </mesh>
      {/* columns in two rows with pointed arches between them along z, and across to the walls */}
      {[-3.4, 3.4].map((x) =>
        zs.map((z) => (
          <group key={`${x}${z}`}>
            <mesh material={lime} position={[x, 1.9, z]} castShadow receiveShadow>
              <cylinderGeometry args={[0.24, 0.28, 3.8, 14]} />
            </mesh>
            <mesh material={limeDark} position={[x, 3.85, z]}>
              <boxGeometry args={[0.62, 0.18, 0.62]} />
            </mesh>
          </group>
        )),
      )}
      {[-3.4, 3.4].map((x) =>
        zs.slice(0, -1).map((z) => (
          <mesh key={`a${x}${z}`} geometry={archShape} material={lime} position={[x + 0.25, 3.94, z + 1.6]} rotation={[0, -Math.PI / 2, 0]} castShadow receiveShadow />
        )),
      )}
      {/* ceiling */}
      <mesh material={limeDark} position={[0, 5.4, -3]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[16, 30]} />
      </mesh>
      {/* back (qibla) wall with the mihrab */}
      <mesh material={lime} position={[0, 2.7, -12.4]} receiveShadow>
        <boxGeometry args={[16, 5.4, 0.4]} />
      </mesh>
      <mesh position={[0, 1.4, -12.18]}>
        <planeGeometry args={[1.5, 2.8]} />
        <meshStandardMaterial color="#9a7a4a" emissive="#4a3818" emissiveIntensity={1} roughness={0.8} />
      </mesh>
      <mesh position={[0, 2.85, -12.17]}>
        <circleGeometry args={[0.75, 24, 0, Math.PI]} />
        <meshStandardMaterial color="#9a7a4a" emissive="#4a3818" emissiveIntensity={1} roughness={0.8} />
      </mesh>
      <mesh material={gold} position={[0, 1.4, -12.16]}>
        <boxGeometry args={[1.66, 0.06, 0.02]} />
      </mesh>
      {/* side walls with high windows (light comes in from the left) */}
      {[-7.4, 7.4].map((x) => (
        <mesh key={x} material={lime} position={[x, 2.7, -3]} receiveShadow>
          <boxGeometry args={[0.4, 5.4, 30]} />
        </mesh>
      ))}
      {[-9, -5.5, -2, 1.5].map((z) => (
        <mesh key={z} position={[-7.18, 3.6, z]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[1.0, 1.6]} />
          <meshBasicMaterial color="#ffe6b8" toneMapped={false} />
        </mesh>
      ))}
      {/* hanging brass lamps */}
      {[-9, -5, -1].map((z, i) => (
        <group key={z} position={[0, 3.6 + 0.02 * Math.sin(t + i), z]}>
          <mesh material={brass} position={[0, 0.9, 0]}>
            <cylinderGeometry args={[0.005, 0.005, 1.8, 4]} />
          </mesh>
          <mesh material={brass}>
            <sphereGeometry args={[0.16, 14, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
          </mesh>
          <mesh position={[0, 0.04, 0]}>
            <sphereGeometry args={[0.05, 10, 8]} />
            <meshBasicMaterial color="#ffd690" toneMapped={false} />
          </mesh>
          <pointLight intensity={3.2} distance={9} decay={1.6} color="#ffc070" />
        </group>
      ))}
      {/* the rehal (X stand) with the closed Quran, before the teacher */}
      <group position={MASJID.REHAL}>
        {[-1, 1].map((s) => (
          <mesh key={s} material={wood} position={[0, 0.16, s * 0.06]} rotation={[s * 0.7, 0, 0]} castShadow>
            <boxGeometry args={[0.42, 0.34, 0.02]} />
          </mesh>
        ))}
        <group position={[0, 0.36, 0]}>
          <mesh material={cover} castShadow>
            <boxGeometry args={[0.3, 0.05, 0.22]} />
          </mesh>
          <mesh material={page} position={[0, 0, 0.004]}>
            <boxGeometry args={[0.285, 0.036, 0.215]} />
          </mesh>
          <mesh material={gold} position={[0, 0.027, 0]}>
            <boxGeometry args={[0.12, 0.002, 0.08]} />
          </mesh>
        </group>
      </group>
    </>
  );
};

// ------------------------------------------------------------------ the rich man's gate
export const Haveli: React.FC<{ t: number; open?: number }> = ({ t, open = 1 }) => {
  const wall = useMemo(() => new THREE.MeshStandardMaterial({ map: mudTex("#c89a62", 7), roughness: 0.9 }), []);
  const trim = useMemo(() => new THREE.MeshStandardMaterial({ color: "#e8d8b0", roughness: 0.8 }), []);
  const wood = useMemo(() => new THREE.MeshStandardMaterial({ map: woodTex(), roughness: 0.6 }), []);
  const gold = useMemo(() => new THREE.MeshStandardMaterial({ color: "#e0b040", metalness: 0.85, roughness: 0.28, emissive: "#6a4a08", emissiveIntensity: 0.5 }), []);
  const ground = useMemo(() => dustTex("#c8a678", "#7a5a3a", "#f2dcb0", 31, 0), []);
  const coins = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.03, 0.03, 0.008, 12);
    const im = new THREE.InstancedMesh(g, gold, 240);
    const o = new THREE.Object3D();
    for (let i = 0; i < 240; i++) {
      const side = i < 120 ? -1 : 1;
      const j = i % 120;
      const r = Math.sqrt(H(j, side + 3)) * 0.32;
      const a = H(j, side + 4) * Math.PI * 2;
      const h = 0.38 * (1 - r / 0.4) * H(j, side + 5);
      o.position.set(side * 1.7 + Math.cos(a) * r, 0.75 + 0.38 + h * 0.4, -5.2 + Math.sin(a) * r * 0.6);
      o.rotation.set(H(j, 6) * 0.8, H(j, 7) * 3, H(j, 8) * 0.8);
      o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
    }
    return im;
  }, [gold]);
  const g = HAVELI.GATE;
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[300, 300]} />
        <meshStandardMaterial map={ground} roughness={0.96} />
      </mesh>
      {/* the high wall with the gate in the middle */}
      {[-1, 1].map((s) => (
        <mesh key={s} material={wall} position={[g[0] + s * 9.6, 3.6, g[2] - 0.4]} castShadow receiveShadow>
          <boxGeometry args={[16, 7.2, 0.8]} />
        </mesh>
      ))}
      <mesh material={wall} position={[g[0], 6.4, g[2] - 0.4]} castShadow>
        <boxGeometry args={[3.2, 1.6, 0.8]} />
      </mesh>
      <mesh material={trim} position={[g[0], 7.3, g[2] - 0.2]} castShadow>
        <boxGeometry args={[36, 0.3, 1.0]} />
      </mesh>
      {/* the gate leaves, swung open */}
      {[-1, 1].map((s) => (
        <group key={s} position={[g[0] + s * 1.6, 0.75, g[2] - 0.2]} rotation={[0, s * -1.2 * open, 0]}>
          <mesh material={wood} position={[-s * 0.8, 2.4, 0]} castShadow>
            <boxGeometry args={[1.6, 4.8, 0.14]} />
          </mesh>
          {[0, 1, 2, 3, 4].map((k) => (
            <mesh key={k} material={gold} position={[-s * 0.8, 0.6 + k * 0.9, 0.08]}>
              <sphereGeometry args={[0.045, 8, 6]} />
            </mesh>
          ))}
        </group>
      ))}
      {/* the warm lit court inside the gate */}
      <mesh position={[g[0], 3.15, g[2] - 0.82]}>
        <planeGeometry args={[3.2, 4.8]} />
        <meshStandardMaterial color="#c88a4e" emissive="#7a4420" emissiveIntensity={1} roughness={0.9} />
      </mesh>
      {/* three steps up to the gate */}
      {[0, 1, 2].map((k) => (
        <mesh key={k} material={trim} position={[g[0], 0.125 + k * 0.25, g[2] + 1.7 - k * 0.5]} castShadow receiveShadow>
          <boxGeometry args={[7.5 - k * 0.6, 0.25, 0.5 + (2 - k) * 0.0]} />
        </mesh>
      ))}
      <mesh material={trim} position={[g[0], 0.375, g[2] + 0.45]} receiveShadow>
        <boxGeometry args={[6.3, 0.75, 1.5]} />
      </mesh>
      {/* two open chests of gold on the top step */}
      {[HAVELI.CHEST_L, HAVELI.CHEST_R].map((c, i) => (
        <group key={i} position={c}>
          <mesh material={wood} position={[0, 0.2, 0]} castShadow>
            <boxGeometry args={[0.8, 0.4, 0.5]} />
          </mesh>
          <mesh material={wood} position={[0, 0.52, -0.28]} rotation={[-1.1, 0, 0]} castShadow>
            <boxGeometry args={[0.8, 0.06, 0.5]} />
          </mesh>
          <mesh material={gold} position={[0, 0.39, 0]}>
            <boxGeometry args={[0.74, 0.04, 0.44]} />
          </mesh>
        </group>
      ))}
      <primitive object={coins} />
      {/* bunting of cloth over the gate, moving a little */}
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} position={[g[0] - 4 + i, 6.9 - 0.25 * Math.sin((i / 8) * Math.PI), g[2] + 0.1]} rotation={[0.1 * Math.sin(t * 2 + i), 0, 0]}>
          <planeGeometry args={[0.5, 0.5]} />
          <meshStandardMaterial color={["#c8322a", "#e8b030", "#2a5a9a"][i % 3]} side={THREE.DoubleSide} roughness={0.9} />
        </mesh>
      ))}
    </>
  );
};
