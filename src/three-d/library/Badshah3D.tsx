// Hybrid 3D sets for badshah-kahan-hain (Sahih al-Bukhari 7382), tasawwur (imagination). Three places:
//  - KingsHall: a vast hall of black basalt and gold. Four thrones of four kingdoms in a row on one long stepped
//    dais (desert red, Persian turquoise, Roman purple, Hindustani saffron), each with its own banner, fire braziers
//    between them, tall pillars with gold bands, light shafts from high windows, gold inlay on a polished floor.
//    `life` 0..1: the living court (fires, warm light) vs the empty hall in dust (cold, braziers out).
//  - ArmyField: a king's balcony over an endless plain of soldiers in rows (spears, shields, banners) under a red-gold
//    dusk sky. The parapet is the foreground layer.
//  - The heavens (CosmosSky + Earth3D + SkyScroll): stars and a soft nebula; the earth drawn in (`k` 0..1: it shrinks
//    into the dark with a gold rim), the sky sheet of stars rolled up like a scroll (`k` 0..1).
// Nothing here depicts Allah, angels or any Prophet: no hand, no shape, no figure of light; only the earth, the stars,
// the sky and the kings' things. All motion from `t` (seconds); random is seeded (hash2).

import React, { useMemo } from "react";
import * as THREE from "three";
import { canvasTex, hash2, type V3 } from "./World3D";
import { GardenSky } from "./Baagh3D";

// ------------------------------------------------------------------ constants
export const DAIS_Z = -14; // front edge of the lowest step of the throne dais
export const DAIS_H = 0.9; // height of the top step (its front edge is at DAIS_Z - 1)
export const DAIS_BACK = -19.6;
export const THRONE_X = [-5.4, -1.8, 1.8, 5.4];
export const THRONE_Z = -16.7;
/** Seat point of throne i (a seated cut-out's feet go here). */
export const seatAt = (i: number): V3 => [THRONE_X[i], DAIS_H, THRONE_Z + 0.35];
/** Where a king stands, on the top step in front of his throne. */
export const KING_Z = -15.4;
/** Where a crown lies on the floor in front of the middle of the dais (the hook's crown lands here). */
export const CROWN_FLOOR: V3 = [0.2, 0.0, -9.5];
export const KINGDOMS = [
  { name: "desert", main: "#a8201c", trim: "#e8b830", cushion: "#c83a28" },
  { name: "persia", main: "#127a7a", trim: "#e8c860", cushion: "#1c9a92" },
  { name: "rome", main: "#5a1a6a", trim: "#e0c070", cushion: "#7a2a8a" },
  { name: "hind", main: "#d8701a", trim: "#f0d070", cushion: "#e8902a" },
];
const PILLAR_ZS = [4, -1, -6, -11, -16, -21, -26];
const PILLAR_X = 8.5;
const mixC = (a: string, b: string, k: number) => new THREE.Color(a).lerp(new THREE.Color(b), Math.max(0, Math.min(1, k))).getStyle();

// ------------------------------------------------------------------ textures
const useBasalt = () =>
  useMemo(
    () =>
      canvasTex(
        1024,
        1024,
        (c) => {
          c.fillStyle = "#3a3236";
          c.fillRect(0, 0, 1024, 1024);
          for (let i = 0; i < 3000; i++) {
            const g = 44 + hash2(i, 1) * 34;
            c.fillStyle = `rgba(${g + 6},${g},${g + 2},0.5)`;
            c.fillRect(hash2(i, 2) * 1024, hash2(i, 3) * 1024, 2 + hash2(i, 4) * 6, 2 + hash2(i, 5) * 6);
          }
          // big slabs with gold inlay lines and a star motif in every slab
          c.strokeStyle = "rgba(220,170,70,0.85)";
          c.lineWidth = 5;
          for (let k = 0; k <= 4; k++) {
            c.beginPath();
            c.moveTo(k * 256, 0);
            c.lineTo(k * 256, 1024);
            c.moveTo(0, k * 256);
            c.lineTo(1024, k * 256);
            c.stroke();
          }
          c.lineWidth = 3;
          for (let i = 0; i < 4; i++)
            for (let j = 0; j < 4; j++) {
              const cx = i * 256 + 128;
              const cy = j * 256 + 128;
              c.beginPath();
              for (let p = 0; p < 16; p++) {
                const a = (p / 16) * Math.PI * 2;
                const r = p % 2 ? 34 : 70;
                c[p ? "lineTo" : "moveTo"](cx + Math.cos(a) * r, cy + Math.sin(a) * r);
              }
              c.closePath();
              c.stroke();
            }
        },
        [8, 8],
      ),
    [],
  );

const bannerTex = (main: string, trim: string, seed: number) =>
  canvasTex(256, 512, (c) => {
    c.fillStyle = main;
    c.fillRect(0, 0, 256, 512);
    c.fillStyle = trim;
    c.fillRect(0, 0, 256, 26);
    c.fillRect(0, 470, 256, 18);
    c.fillRect(16, 26, 10, 444);
    c.fillRect(230, 26, 10, 444);
    // a big round emblem, different per kingdom
    c.strokeStyle = trim;
    c.lineWidth = 10;
    c.beginPath();
    c.arc(128, 220, 78, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = trim;
    const n = 5 + seed * 2;
    c.beginPath();
    for (let p = 0; p < n * 2; p++) {
      const a = (p / (n * 2)) * Math.PI * 2 - Math.PI / 2;
      const r = p % 2 ? 26 : 58;
      c[p ? "lineTo" : "moveTo"](128 + Math.cos(a) * r, 220 + Math.sin(a) * r);
    }
    c.closePath();
    c.fill();
    // tassel points at the bottom
    for (let i = 0; i < 6; i++) {
      c.beginPath();
      c.moveTo(i * 44 + 6, 488);
      c.lineTo(i * 44 + 28, 512);
      c.lineTo(i * 44 + 50, 488);
      c.fill();
    }
  });

// ------------------------------------------------------------------ hall parts
const Gold: React.FC<{ glow?: number }> = ({ glow = 0 }) => <meshStandardMaterial color="#d8a838" metalness={0.85} roughness={0.28} emissive="#ff9a20" emissiveIntensity={glow} />;

/** A spot light that really aims at `to` (its target object is put in the scene). */
export const SpotAt: React.FC<{ from: V3; to: V3; intensity: number; angle: number; color: string; distance?: number }> = ({ from, to, intensity, angle, color, distance = 40 }) => {
  const target = useMemo(() => new THREE.Object3D(), []);
  target.position.set(to[0], to[1], to[2]);
  target.updateMatrixWorld();
  return (
    <>
      <primitive object={target} />
      <spotLight position={from} target={target} angle={angle} penumbra={0.7} intensity={intensity} distance={distance} decay={1.6} color={color} />
    </>
  );
};

/** A big royal crown that reads in any light: gold band with 7 points, pearls, red/teal stones, a crimson velvet cap. */
export const GoldCrown: React.FC<{ glow?: number }> = ({ glow = 0.3 }) => {
  const g = <meshStandardMaterial color="#f2c040" metalness={0.55} roughness={0.3} emissive="#ff9a10" emissiveIntensity={0.18 + glow * 0.5} />;
  return (
    <group>
      <mesh position={[0, 0.3, 0]}>
        <cylinderGeometry args={[1, 0.96, 0.6, 40, 1, true]} />
        {React.cloneElement(g, { side: THREE.DoubleSide })}
      </mesh>
      {[0.04, 0.56].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <torusGeometry args={[0.99, 0.06, 8, 40]} />
          {g}
        </mesh>
      ))}
      <mesh position={[0, 0.62, 0]} scale={[0.92, 0.55, 0.92]}>
        <sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#8a1022" roughness={0.85} emissive="#5a0812" emissiveIntensity={0.3} />
      </mesh>
      <mesh position={[0, 1.22, 0]}>
        <sphereGeometry args={[0.12, 12, 8]} />
        {g}
      </mesh>
      {Array.from({ length: 7 }, (_, i) => {
        const a = (i / 7) * Math.PI * 2;
        return (
          <group key={i} position={[Math.cos(a) * 0.98, 0.6, Math.sin(a) * 0.98]} rotation={[0, -a + Math.PI / 2, 0]}>
            <mesh position={[0, 0.32, 0]}>
              <coneGeometry args={[0.24, 0.66, 4]} />
              {g}
            </mesh>
            <mesh position={[0, 0.72, 0]}>
              <sphereGeometry args={[0.1, 12, 8]} />
              <meshStandardMaterial color="#fffaf0" roughness={0.25} emissive="#fff4e0" emissiveIntensity={0.3} />
            </mesh>
            <mesh position={[0, -0.3, 0.05]}>
              <sphereGeometry args={[0.12, 12, 8]} />
              <meshStandardMaterial color={i % 2 ? "#e0203a" : "#20b0b0"} roughness={0.1} emissive={i % 2 ? "#e0203a" : "#20b0b0"} emissiveIntensity={0.5 + glow * 0.5} />
            </mesh>
          </group>
        );
      })}
      <pointLight position={[0, 1.6, 1.2]} color="#ffd080" intensity={1.5 + glow * 3} distance={4} decay={2} />
    </group>
  );
};

/** One throne: stepped base, seat, tall back with a pointed gold crest, armrests, a cushion in the kingdom colour. */
export const Throne3D: React.FC<{ at: V3; main: string; trim: string; cushion: string; glow?: number }> = ({ at, main, cushion, glow = 0 }) => (
  <group position={at}>
    <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
      <boxGeometry args={[1.6, 0.5, 1.3]} />
      <Gold glow={glow * 0.15} />
    </mesh>
    <mesh position={[0, 0.62, 0.05]} castShadow>
      <boxGeometry args={[1.25, 0.22, 1.0]} />
      <meshStandardMaterial color={cushion} roughness={0.75} />
    </mesh>
    {/* back */}
    <mesh position={[0, 1.65, -0.48]} castShadow>
      <boxGeometry args={[1.35, 2.2, 0.18]} />
      <meshStandardMaterial color={main} roughness={0.6} />
    </mesh>
    <mesh position={[0, 1.65, -0.58]}>
      <boxGeometry args={[1.55, 2.4, 0.08]} />
      <Gold glow={glow * 0.2} />
    </mesh>
    <mesh position={[0, 3.05, -0.55]} rotation={[0, 0, Math.PI / 4]}>
      <boxGeometry args={[0.8, 0.8, 0.1]} />
      <Gold glow={glow * 0.3} />
    </mesh>
    <mesh position={[0, 3.45, -0.55]}>
      <sphereGeometry args={[0.16, 14, 10]} />
      <meshStandardMaterial color="#c81e3a" roughness={0.15} metalness={0.3} emissive="#c81e3a" emissiveIntensity={0.3 + glow * 0.5} />
    </mesh>
    {/* armrests with lion-paw ends */}
    {[-1, 1].map((s) => (
      <group key={s} position={[s * 0.72, 0.9, 0]}>
        <mesh castShadow>
          <boxGeometry args={[0.18, 0.18, 1.1]} />
          <Gold glow={glow * 0.15} />
        </mesh>
        <mesh position={[0, -0.32, 0.5]}>
          <cylinderGeometry args={[0.09, 0.12, 0.5, 10]} />
          <Gold />
        </mesh>
        <mesh position={[0, 0.06, 0.6]}>
          <sphereGeometry args={[0.14, 12, 8]} />
          <Gold glow={glow * 0.2} />
        </mesh>
      </group>
    ))}
  </group>
);

/** A bronze fire bowl on a tripod; `lit` 0..1 (0 = cold ash). Light included. */
export const Brazier: React.FC<{ at: V3; t: number; lit: number; seed?: number }> = ({ at, t, lit, seed = 0 }) => {
  const fl = 0.85 + 0.15 * Math.sin(t * 11 + seed * 3) * Math.sin(t * 7.3 + seed);
  return (
    <group position={at}>
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2 + seed;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.32, 0.55, Math.sin(a) * 0.32]} rotation={[Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25]}>
            <cylinderGeometry args={[0.04, 0.05, 1.15, 6]} />
            <meshStandardMaterial color="#6a4a26" metalness={0.7} roughness={0.4} />
          </mesh>
        );
      })}
      <mesh position={[0, 1.15, 0]}>
        <sphereGeometry args={[0.5, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
        <meshStandardMaterial color="#9a6a2a" metalness={0.8} roughness={0.35} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 1.14, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.46, 20]} />
        <meshStandardMaterial color={lit > 0.1 ? "#3a1a08" : "#4a4648"} emissive="#ff5a10" emissiveIntensity={lit * 1.2} roughness={1} />
      </mesh>
      {lit > 0.02 &&
        [0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[(hash2(i, seed) - 0.5) * 0.4, 1.4 + i * 0.05, (hash2(seed, i) - 0.5) * 0.4]} scale={[1, fl * (1 - i * 0.12) * lit, 1]}>
            <coneGeometry args={[0.2 - i * 0.03, 0.9 - i * 0.1, 8]} />
            <meshBasicMaterial color={i % 2 ? "#ffd060" : "#ff7a20"} transparent opacity={0.75 * lit} toneMapped={false} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
        ))}
      <pointLight position={[0, 2, 0]} color="#ff9a40" intensity={lit * 14 * fl} distance={12} decay={2} />
    </group>
  );
};

/** A tall pillar of black stone with gold bands and a gold capital. */
const Pillar: React.FC<{ at: V3; tex: THREE.Texture }> = ({ at, tex }) => (
  <group position={at}>
    <mesh position={[0, 0.4, 0]} receiveShadow>
      <boxGeometry args={[1.6, 0.8, 1.6]} />
      <meshStandardMaterial color="#241e20" roughness={0.5} map={tex} />
    </mesh>
    <mesh position={[0, 7, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.55, 0.62, 12.4, 24]} />
      <meshStandardMaterial color="#2a2426" roughness={0.35} metalness={0.15} />
    </mesh>
    {[2.4, 6.5, 10.5].map((y) => (
      <mesh key={y} position={[0, y, 0]}>
        <cylinderGeometry args={[0.66, 0.66, 0.22, 24]} />
        <Gold />
      </mesh>
    ))}
    <mesh position={[0, 13.4, 0]}>
      <cylinderGeometry args={[1.1, 0.62, 0.8, 24]} />
      <Gold />
    </mesh>
  </group>
);

/** A slanted shaft of window light (additive), with a slow shimmer. */
const LightShaft: React.FC<{ at: V3; t: number; o: number; seed: number; rot?: number; w?: number }> = ({ at, t, o, seed, rot = 0.5, w = 2.4 }) => {
  const tex = useMemo(
    () =>
      canvasTex(64, 256, (c) => {
        const g = c.createLinearGradient(0, 0, 0, 256);
        g.addColorStop(0, "rgba(255,226,170,0.9)");
        g.addColorStop(1, "rgba(255,226,170,0)");
        c.fillStyle = g;
        c.fillRect(0, 0, 64, 256);
      }),
    [],
  );
  return (
    <mesh position={at} rotation={[0, 0, rot]}>
      <planeGeometry args={[w, w === 2.4 ? 18 : 13]} />
      <meshBasicMaterial map={tex} transparent opacity={o * (0.22 + 0.05 * Math.sin(t * 0.7 + seed))} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
    </mesh>
  );
};

/** Dust drifting in the air of the hall (instanced specks). */
const HallDust: React.FC<{ t: number; o: number }> = ({ t, o }) => {
  const im = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.012, 5, 4), new THREE.MeshBasicMaterial({ color: "#ffe0b0", transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }), 140);
    return m;
  }, []);
  const ob = useMemo(() => new THREE.Object3D(), []);
  for (let i = 0; i < 140; i++) {
    ob.position.set((hash2(i, 1) - 0.5) * 18 + Math.sin(t * 0.2 + i) * 0.4, ((hash2(i, 2) * 9 + t * 0.12 * (0.5 + hash2(i, 3))) % 9) + 0.2, 2 - hash2(i, 4) * 22);
    ob.updateMatrix();
    im.setMatrixAt(i, ob.matrix);
  }
  im.instanceMatrix.needsUpdate = true;
  (im.material as THREE.MeshBasicMaterial).opacity = 0.35 * o;
  return <primitive object={im} />;
};

/**
 * The hall of kings. life 1 = the living court (warm, fires lit), 0 = empty and cold in dust.
 * cold 0..1 tints the light blue-grey for the Qiyamat return.
 */
export const KingsHall: React.FC<{ t: number; life: number; cold?: number; spot?: V3 }> = ({ t, life, cold = 0, spot = CROWN_FLOOR }) => {
  const basalt = useBasalt();
  const banners = useMemo(() => KINGDOMS.map((k, i) => bannerTex(k.main, k.trim, i)), []);
  const warm = life * (1 - cold);
  return (
    <>
      <color attach="background" args={[mixC("#0a0608", "#06080e", cold)]} />
      <hemisphereLight args={[mixC("#ffd8a0", "#a8b8d8", cold), "#2a2024", 0.55 + 0.25 * warm]} />
      <ambientLight intensity={0.28 + 0.1 * warm} color={mixC("#ffe8c8", "#c8d4f0", cold)} />
      <directionalLight position={[-12, 22, 10]} intensity={1.0 + 0.7 * warm + 0.5 * cold} color={mixC("#ffd090", "#b8c8f0", cold)} />
      <SpotAt from={[0, 16, -6]} to={[0, 1, THRONE_Z]} intensity={60 + 90 * warm} angle={0.55} color={mixC("#ffe2a8", "#d0dcf8", cold)} />
      {/* the cold moon beam onto the crown on the floor (empty hall) */}
      <SpotAt from={[-2.5, 13, -5]} to={spot} intensity={260 * (1 - warm)} angle={0.22} color="#d8e4ff" />
      {warm < 0.5 && <LightShaft at={[spot[0] - 1.3, 6.2, spot[2] + 0.4]} t={t} o={1.4 * (1 - warm)} seed={9} rot={0.2} w={1.6} />}
      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -12]} receiveShadow>
        <planeGeometry args={[60, 80]} />
        <meshStandardMaterial map={basalt} roughness={0.28} metalness={0.15} color="#ffffff" />
      </mesh>
      {/* red runner carpet to the dais */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -2]}>
        <planeGeometry args={[3, 24]} />
        <meshStandardMaterial color={mixC("#7a1218", "#4a2a2e", cold)} roughness={0.9} />
      </mesh>
      {[-1.6, 1.6].map((x) => (
        <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.012, -2]}>
          <planeGeometry args={[0.14, 24]} />
          <meshStandardMaterial color="#d8a838" metalness={0.6} roughness={0.4} />
        </mesh>
      ))}
      {/* the long stepped dais */}
      {[0, 1, 2].map((s) => {
        const front = DAIS_Z - s * 0.5;
        const h = (s + 1) * (DAIS_H / 3);
        return (
          <mesh key={s} position={[0, h / 2, (front + DAIS_BACK) / 2]} receiveShadow>
            <boxGeometry args={[15.4 - s * 0.6, h, front - DAIS_BACK]} />
            <meshStandardMaterial color={s === 2 ? "#5a4044" : "#463a3e"} roughness={0.4} metalness={0.15} />
          </mesh>
        );
      })}
      <mesh position={[0, DAIS_H + 0.01, DAIS_Z - 1.0]}>
        <boxGeometry args={[14.2, 0.06, 0.06]} />
        <Gold />
      </mesh>
      {/* back wall with arches and the four banners */}
      <mesh position={[0, 9, DAIS_BACK - 0.3]} receiveShadow>
        <boxGeometry args={[34, 18, 0.6]} />
        <meshStandardMaterial color="#1e1a1c" roughness={0.7} map={basalt} />
      </mesh>
      {THRONE_X.map((x, i) => (
        <group key={x}>
          <mesh position={[x, 4.6, DAIS_BACK + 0.05]}>
            <planeGeometry args={[2.2, 4.6]} />
            <meshStandardMaterial map={banners[i]} roughness={0.85} side={THREE.DoubleSide} color={mixC("#ffffff", "#8a8e9a", cold * 0.6 + (1 - life) * 0.3)} />
          </mesh>
          <Throne3D at={[x, DAIS_H, THRONE_Z]} {...KINGDOMS[i]} glow={warm} />
        </group>
      ))}
      {/* braziers between and beside the thrones */}
      {[-7.3, -3.6, 0, 3.6, 7.3].map((x, i) => (
        <Brazier key={x} at={[x, DAIS_H, DAIS_Z - 1.6]} t={t} lit={warm} seed={i} />
      ))}
      {/* pillars and the high window shafts */}
      {PILLAR_ZS.map((z) =>
        [-1, 1].map((s) => <Pillar key={`${z}${s}`} at={[s * PILLAR_X, 0, z]} tex={basalt} />),
      )}
      {[-6, 0, 6].map((x, i) => (
        <LightShaft key={x} at={[x - 2, 8, -6 - i * 3]} t={t} o={0.5 + 0.5 * life - 0.3 * cold} seed={i} />
      ))}
      <HallDust t={t} o={0.6 + 0.4 * (1 - life)} />
    </>
  );
};

// ------------------------------------------------------------------ the army
/** A balcony parapet (foreground) and an endless plain of soldiers in rows under a red-gold dusk sky. */
export const ArmyField: React.FC<{ t: number }> = ({ t }) => {
  const { parts, list } = useMemo(() => {
    const body = new THREE.CylinderGeometry(0.2, 0.3, 1.3, 8);
    body.translate(0, 0.65, 0);
    const helm = new THREE.ConeGeometry(0.17, 0.42, 8);
    helm.translate(0, 1.6, 0);
    const shield = new THREE.CylinderGeometry(0.34, 0.34, 0.06, 12);
    shield.rotateX(Math.PI / 2);
    shield.translate(0.18, 0.9, 0.22);
    const spear = new THREE.CylinderGeometry(0.018, 0.018, 3.0, 4);
    spear.translate(-0.28, 1.5, 0);
    const tip = new THREE.ConeGeometry(0.05, 0.25, 4);
    tip.translate(-0.28, 3.1, 0);
    const cloth = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.85 });
    const metal = new THREE.MeshStandardMaterial({ color: "#c8b070", metalness: 0.8, roughness: 0.35 });
    const wood = new THREE.MeshStandardMaterial({ color: "#5a3a20", roughness: 0.8 });
    const l: { x: number; z: number; ph: number; c: THREE.Color }[] = [];
    const cols = ["#8a1a1a", "#7a5a2a", "#a02a1a", "#5a2a1a"];
    for (let r = 0; r < 40; r++)
      for (let i = -32; i <= 32; i++) {
        const x = i * 1.4 + (r % 2) * 0.7;
        const z = -8 - r * 1.6;
        l.push({ x, z, ph: hash2(i, r) * 6, c: new THREE.Color(cols[(Math.floor((i + 40) / 8) + r) % 4]).multiplyScalar(0.7 + hash2(r, i) * 0.4) });
      }
    const mk = (g: THREE.BufferGeometry, m: THREE.Material, col: boolean) => {
      const im = new THREE.InstancedMesh(g, m, l.length);
      if (col) l.forEach((p, i) => im.setColorAt(i, p.c));
      return im;
    };
    return { parts: [mk(body, cloth, true), mk(helm, metal, false), mk(shield, metal, false), mk(spear, wood, false), mk(tip, metal, false)], list: l };
  }, []);
  const ob = useMemo(() => new THREE.Object3D(), []);
  list.forEach((p, i) => {
    ob.position.set(p.x, 0.03 * Math.abs(Math.sin(t * 3 + p.ph)), p.z);
    ob.rotation.set(0, Math.PI + 0.04 * Math.sin(t + p.ph), 0.015 * Math.sin(t * 1.4 + p.ph));
    ob.updateMatrix();
    for (const im of parts) im.setMatrixAt(i, ob.matrix);
  });
  for (const im of parts) im.instanceMatrix.needsUpdate = true;
  const flags = useMemo(() => KINGDOMS.map((k, i) => bannerTex(k.main, k.trim, i)), []);
  return (
    <>
      <GardenSky cols={{ top: "#2a1020", mid: "#8a3020", low: "#f0a050" }} sun={[0.1, 0.04, -1]} sunPower={0.55} />
      <fog attach="fog" args={["#c0703a", 18, 90]} />
      <hemisphereLight args={["#ffc890", "#3a2018", 0.6]} />
      <directionalLight position={[4, 10, -40]} intensity={1.4} color="#ffb060" />
      <directionalLight position={[-6, 12, 20]} intensity={0.5} color="#b0a0d0" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -60]}>
        <planeGeometry args={[400, 200]} />
        <meshStandardMaterial color="#8a5a34" roughness={1} />
      </mesh>
      {parts.map((im, i) => (
        <primitive key={i} object={im} />
      ))}
      {/* tall banners above the ranks */}
      {Array.from({ length: 12 }, (_, i) => {
        const x = -30 + i * 5.5;
        const z = -12 - (i % 3) * 14;
        return (
          <group key={i} position={[x, 0, z]}>
            <mesh position={[0, 3, 0]}>
              <cylinderGeometry args={[0.04, 0.04, 6, 5]} />
              <meshStandardMaterial color="#4a3018" />
            </mesh>
            <mesh position={[0.7, 5.1, 0]} rotation={[0, 0.25 * Math.sin(t * 1.3 + i), 0.05 * Math.sin(t * 2 + i)]}>
              <planeGeometry args={[1.4, 2.0]} />
              <meshStandardMaterial map={flags[i % 4]} side={THREE.DoubleSide} roughness={0.8} />
            </mesh>
          </group>
        );
      })}
      {/* the balcony: stone floor and a parapet with merlons in the foreground */}
      <mesh position={[0, 3.6, 3.5]} receiveShadow>
        <boxGeometry args={[20, 0.4, 8]} />
        <meshStandardMaterial color="#6a4a3a" roughness={0.8} />
      </mesh>
      <mesh position={[0, 4.35, -0.3]}>
        <boxGeometry args={[20, 1.1, 0.5]} />
        <meshStandardMaterial color="#7a5644" roughness={0.75} />
      </mesh>
      {Array.from({ length: 13 }, (_, i) => (
        <mesh key={i} position={[-9 + i * 1.5, 5.1, -0.3]}>
          <boxGeometry args={[0.7, 0.5, 0.5]} />
          <meshStandardMaterial color="#7a5644" roughness={0.75} />
        </mesh>
      ))}
    </>
  );
};
export const BALCONY_Y = 3.8; // the balcony floor (a standing king's feet)

// ------------------------------------------------------------------ the heavens
/** Black space with a soft violet-gold nebula and many stars (fixed, seeded). `pull` 0..1 draws the stars inwards. */
export const CosmosSky: React.FC<{ t: number; pull?: number; dim?: number }> = ({ t, pull = 0, dim = 0 }) => {
  const neb = useMemo(
    () =>
      canvasTex(1024, 512, (c) => {
        c.fillStyle = "#020208";
        c.fillRect(0, 0, 1024, 512);
        for (let i = 0; i < 26; i++) {
          const x = hash2(i, 1) * 1024;
          const y = 140 + hash2(i, 2) * 240;
          const r = 60 + hash2(i, 3) * 180;
          const g = c.createRadialGradient(x, y, 0, x, y, r);
          const col = i % 3 === 0 ? "90,50,140" : i % 3 === 1 ? "30,50,120" : "60,40,110";
          g.addColorStop(0, `rgba(${col},0.16)`);
          g.addColorStop(1, `rgba(${col},0)`);
          c.fillStyle = g;
          c.fillRect(0, 0, 1024, 512);
        }
      }),
    [],
  );
  const stars = useMemo(() => {
    const n = 2600;
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = hash2(i, 11) * 2 - 1;
      const a = hash2(i, 12) * Math.PI * 2;
      const r = 600;
      const s = Math.sqrt(1 - u * u);
      pos.set([Math.cos(a) * s * r, u * r, Math.sin(a) * s * r], i * 3);
      const w = 0.6 + hash2(i, 13) * 0.4;
      const tint = hash2(i, 14);
      col.set(tint > 0.85 ? [w, w * 0.85, w * 0.6] : tint < 0.15 ? [w * 0.7, w * 0.8, w] : [w, w, w], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return g;
  }, []);
  const sc = 1 - 0.55 * pull;
  return (
    <>
      <color attach="background" args={["#020208"]} />
      <mesh renderOrder={-2}>
        <sphereGeometry args={[900, 32, 16]} />
        <meshBasicMaterial map={neb} side={THREE.BackSide} depthWrite={false} fog={false} transparent opacity={1 - dim} />
      </mesh>
      <points geometry={stars} scale={[sc, sc, sc]} rotation={[0, t * 0.01 + pull * 0.6, 0]}>
        <pointsMaterial size={2.2} sizeAttenuation={false} vertexColors transparent opacity={(0.9 + 0.1 * Math.sin(t * 3)) * (1 - dim)} depthWrite={false} toneMapped={false} />
      </points>
      <ambientLight intensity={0.08} />
      <directionalLight position={[60, 20, 40]} intensity={2.2} color="#fff4e0" />
    </>
  );
};

/**
 * The earth: oceans, seeded continents, ice caps, clouds, a blue atmosphere halo.
 * k 0..1 = drawn in: it shrinks and moves away into the dark, the rim turns gold. Nothing holds it on screen.
 */
export const Earth3D: React.FC<{ at: V3; r: number; t: number; k?: number }> = ({ at, r, t, k = 0 }) => {
  const tex = useMemo(
    () =>
      canvasTex(1024, 512, (c) => {
        c.fillStyle = "#1a4a8a";
        c.fillRect(0, 0, 1024, 512);
        for (let i = 0; i < 1400; i++) {
          const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
          void g;
          c.fillStyle = `rgba(20,${70 + hash2(i, 1) * 40},${130 + hash2(i, 2) * 50},0.25)`;
          c.fillRect(hash2(i, 3) * 1024, hash2(i, 4) * 512, 20, 10);
        }
        // continents: clusters of blobs
        const land = ["#3a7a3a", "#5a8a3a", "#8a7a4a", "#a8905a", "#2e6a34"];
        for (let k2 = 0; k2 < 7; k2++) {
          const cx = hash2(k2, 21) * 1024;
          const cy = 120 + hash2(k2, 22) * 280;
          for (let i = 0; i < 90; i++) {
            const a = hash2(k2 * 100 + i, 23) * Math.PI * 2;
            const d = Math.pow(hash2(k2 * 100 + i, 24), 0.7) * (60 + hash2(k2, 25) * 90);
            c.fillStyle = land[(i + k2) % land.length];
            c.beginPath();
            c.ellipse(cx + Math.cos(a) * d * 1.4, cy + Math.sin(a) * d, 14 + hash2(i, k2) * 26, 10 + hash2(k2, i) * 18, a, 0, Math.PI * 2);
            c.fill();
          }
        }
        c.fillStyle = "#f4f6fa";
        c.fillRect(0, 0, 1024, 30);
        c.fillRect(0, 486, 1024, 26);
      }),
    [],
  );
  const clouds = useMemo(
    () =>
      canvasTex(1024, 512, (c) => {
        c.clearRect(0, 0, 1024, 512);
        for (let i = 0; i < 110; i++) {
          c.fillStyle = `rgba(255,255,255,${0.12 + hash2(i, 31) * 0.22})`;
          c.beginPath();
          c.ellipse(hash2(i, 32) * 1024, 40 + hash2(i, 33) * 430, 14 + hash2(i, 34) * 36, 3 + hash2(i, 35) * 6, (hash2(i, 36) - 0.5) * 0.3, 0, Math.PI * 2);
          c.fill();
        }
      }),
    [],
  );
  const halo = useMemo(
    () =>
      canvasTex(256, 256, (c) => {
        const g = c.createRadialGradient(128, 128, 70, 128, 128, 128);
        g.addColorStop(0, "rgba(120,180,255,0.0)");
        g.addColorStop(0.55, "rgba(120,180,255,0.55)");
        g.addColorStop(1, "rgba(120,180,255,0)");
        c.fillStyle = g;
        c.fillRect(0, 0, 256, 256);
      }),
    [],
  );
  const gold = useMemo(
    () =>
      canvasTex(256, 256, (c) => {
        const g = c.createRadialGradient(128, 128, 70, 128, 128, 128);
        g.addColorStop(0, "rgba(255,210,120,0.0)");
        g.addColorStop(0.55, "rgba(255,210,120,0.8)");
        g.addColorStop(1, "rgba(255,210,120,0)");
        c.fillStyle = g;
        c.fillRect(0, 0, 256, 256);
      }),
    [],
  );
  const e = k * k * (3 - 2 * k);
  const s = r * (1 - 0.82 * e);
  const p: V3 = [at[0], at[1] + e * 2, at[2] - e * 40];
  return (
    <group position={p}>
      <mesh rotation={[0.35, t * 0.12 + e * 2.4, 0]} scale={s}>
        <sphereGeometry args={[1, 64, 32]} />
        <meshStandardMaterial map={tex} roughness={0.75} metalness={0.05} emissive="#ffb040" emissiveIntensity={e * 0.25} />
      </mesh>
      <mesh rotation={[0.35, t * 0.16 + e * 3, 0]} scale={s * 1.012}>
        <sphereGeometry args={[1, 48, 24]} />
        <meshStandardMaterial map={clouds} transparent depthWrite={false} />
      </mesh>
      <sprite scale={[s * 2.7, s * 2.7, 1]}>
        <spriteMaterial map={halo} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={1 - e} />
      </sprite>
      <sprite scale={[s * 2.9, s * 2.9, 1]}>
        <spriteMaterial map={gold} transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={e} />
      </sprite>
    </group>
  );
};

/**
 * The sky as a sheet of stars, rolled up like a scroll from the right: k 0 = flat, 1 = one tight roll at the left.
 * Faces +z (the camera looks at it from z > 0).
 */
export const SkyScroll: React.FC<{ at: V3; w: number; h: number; k: number; t: number }> = ({ at, w, h, k, t }) => {
  const tex = useMemo(
    () =>
      canvasTex(2048, 1024, (c) => {
        const g = c.createLinearGradient(0, 0, 0, 1024);
        g.addColorStop(0, "#0a0a2a");
        g.addColorStop(0.5, "#1a1240");
        g.addColorStop(1, "#0a0a24");
        c.fillStyle = g;
        c.fillRect(0, 0, 2048, 1024);
        for (let i = 0; i < 18; i++) {
          const x = hash2(i, 41) * 2048;
          const y = hash2(i, 42) * 1024;
          const rr = 80 + hash2(i, 43) * 260;
          const gg = c.createRadialGradient(x, y, 0, x, y, rr);
          gg.addColorStop(0, i % 2 ? "rgba(140,80,190,0.3)" : "rgba(220,160,80,0.22)");
          gg.addColorStop(1, "rgba(0,0,0,0)");
          c.fillStyle = gg;
          c.fillRect(0, 0, 2048, 1024);
        }
        for (let i = 0; i < 2600; i++) {
          const b = 160 + hash2(i, 44) * 95;
          c.fillStyle = `rgb(${b},${b},${Math.min(255, b + 20)})`;
          const sz = hash2(i, 45) > 0.97 ? 4 : hash2(i, 45) > 0.85 ? 2.5 : 1.4;
          c.beginPath();
          c.arc(hash2(i, 46) * 2048, hash2(i, 47) * 1024, sz, 0, Math.PI * 2);
          c.fill();
        }
        // the edge of the sheet: a thin gold border
        c.strokeStyle = "rgba(232,184,80,0.9)";
        c.lineWidth = 10;
        c.strokeRect(5, 5, 2038, 1014);
      }),
    [],
  );
  const geo = useMemo(() => new THREE.PlaneGeometry(w, h, 160, 1), [w, h]);
  // page curl: everything right of xr winds back (away from the camera) into a tightening roll
  const e = Math.max(0, Math.min(1, k));
  const R = 0.35 + 1.4 * (1 - e);
  const xr = w / 2 - e * (w + 0.1);
  const base = useMemo(() => Float32Array.from(geo.attributes.position.array as Float32Array), [geo]);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x0 = base[i * 3];
    const y0 = base[i * 3 + 1];
    let x = x0;
    let z = 0;
    if (x0 > xr) {
      const th = (x0 - xr) / R;
      const r = Math.max(0.12, R * (1 - 0.07 * th / (Math.PI * 2)));
      x = xr + r * Math.sin(th);
      z = -(R - r * Math.cos(th));
    }
    pos.setXYZ(i, x, y0, z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return (
    <>
      <directionalLight position={[-4, 6, 8]} intensity={1.6} color="#fff0dc" />
      <ambientLight intensity={0.15} />
      <mesh geometry={geo} position={at} rotation={[0, 0, 0.02 * Math.sin(t * 0.4)]}>
        <meshStandardMaterial map={tex} emissiveMap={tex} emissive="#ffffff" emissiveIntensity={0.55} roughness={0.9} side={THREE.FrontSide} />
      </mesh>
      <mesh geometry={geo} position={at} rotation={[0, 0, 0.02 * Math.sin(t * 0.4)]}>
        <meshStandardMaterial color="#3a2a5a" emissive="#c89a48" emissiveIntensity={0.35} roughness={0.8} side={THREE.BackSide} />
      </mesh>
    </>
  );
};

/** A burst of dust thrown up where something heavy lands (k 0..1 = time since the hit). */
export const DustBurst: React.FC<{ at: V3; k: number; s?: number }> = ({ at, k, s = 1 }) => {
  const im = useMemo(
    () => new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 6, 4), new THREE.MeshStandardMaterial({ color: "#a89070", roughness: 1, transparent: true, opacity: 0.8, depthWrite: false }), 120),
    [],
  );
  const ob = useMemo(() => new THREE.Object3D(), []);
  if (k <= 0 || k >= 1) return null;
  const e = 1 - Math.pow(1 - k, 3);
  for (let i = 0; i < 120; i++) {
    const a = hash2(i, 51) * Math.PI * 2;
    const sp = 0.6 + hash2(i, 52) * 1.6;
    const up = hash2(i, 53) * 0.9;
    ob.position.set(at[0] + Math.cos(a) * sp * e * s, at[1] + up * Math.sin(Math.PI * Math.min(1, k * 1.6)) * s + 0.05, at[2] + Math.sin(a) * sp * e * s);
    ob.scale.setScalar((1 + 2.5 * e) * (0.6 + hash2(i, 54)) * s);
    ob.updateMatrix();
    im.setMatrixAt(i, ob.matrix);
  }
  im.instanceMatrix.needsUpdate = true;
  (im.material as THREE.MeshStandardMaterial).opacity = 0.75 * (1 - k);
  return <primitive object={im} />;
};
