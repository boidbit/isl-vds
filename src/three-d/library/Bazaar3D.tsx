// Hybrid 3D set: a night bazaar street with a masjid on one side and a baker's (naanbai) shop on the other
// (built for istighfar-wala-naanbai, reusable for any old-town night story with a masjid or a bakery).
// Same street as NightTown (runs along z, left fronts at x = -STREET, right fronts at x = +STREET).
//  - MasjidFront: stone facade with a tall pointed arch door (warm glow inside, doors that can swing), three steps,
//    blind arches, a minaret with a balcony, a dome behind the parapet, a hanging lantern over the door.
//  - NaanShop: an open-front shop across the street: a clay tandoor with a glowing mouth (flickering light, sparks and
//    smoke rising), a dough trough (parat) on a low platform, stacked naan on the counter, flour sacks, a shelf of jars,
//    a hanging oil lamp, a striped awning, a sleeping mat for a guest.
//  - BazaarRows: the rest of the street (StoneHouses around the masjid and the shop) + far wall and hills.
// All motion comes from `t` (seconds).

import React, { useMemo } from "react";
import * as THREE from "three";
import { canvasTex, hash2, type V3 } from "./World3D";
import { STREET, StoneHouse, WallLamp } from "./NightTown";
import { Dome3D, Lantern3D } from "./Palace3D";

export const MASJID_Z = -6; // centre of the masjid front (left side)
export const MASJID_W = 9;
export const MASJID_DOOR: V3 = [-STREET, 0, MASJID_Z]; // threshold of the arch door
export const SHOP_Z = -6; // centre of the shop front (right side), straight across the street
export const SHOP_W = 5.6;
export const SHOP_D = 4.4; // depth of the shop room (x from STREET to STREET + SHOP_D)
export const TANDOOR_AT: V3 = [STREET + 3.0, 0, SHOP_Z - 1.6];
export const PARAT_AT: V3 = [STREET + 1.3, 0, SHOP_Z + 0.6]; // where the baker kneels at the dough trough
export const GUEST_MAT: V3 = [STREET + 3.1, 0, SHOP_Z + 1.7];
export const SHOP_LAMP: V3 = [STREET + 2.2, 2.5, SHOP_Z];

const sandTex = (base: string, seed: number) =>
  canvasTex(
    256,
    256,
    (c) => {
      c.fillStyle = base;
      c.fillRect(0, 0, 256, 256);
      for (let row = 0; row < 10; row++) {
        const off = (row % 2) * 20;
        for (let col = -1; col < 7; col++) {
          const v = hash2(row + seed, col * 2.3 + seed);
          c.fillStyle = `rgba(${v > 0.5 ? "255,240,220" : "60,40,30"},${0.06 + v * 0.07})`;
          c.fillRect(col * 40 + off + 1, row * 26 + 1, 38, 24);
        }
      }
      c.strokeStyle = "rgba(70,50,40,0.25)";
      c.lineWidth = 2;
      for (let row = 0; row <= 10; row++) {
        c.beginPath();
        c.moveTo(0, row * 26);
        c.lineTo(256, row * 26);
        c.stroke();
      }
    },
    [3, 3],
  );

const tileTex = () =>
  canvasTex(256, 64, (c) => {
    c.fillStyle = "#1f5a7a";
    c.fillRect(0, 0, 256, 64);
    for (let i = 0; i < 8; i++) {
      c.fillStyle = i % 2 ? "#e8d8a8" : "#2a7a9a";
      c.beginPath();
      c.moveTo(i * 32 + 16, 6);
      c.lineTo(i * 32 + 30, 32);
      c.lineTo(i * 32 + 16, 58);
      c.lineTo(i * 32 + 2, 32);
      c.closePath();
      c.fill();
    }
    c.fillStyle = "#e8d8a8";
    c.fillRect(0, 0, 256, 4);
    c.fillRect(0, 60, 256, 4);
  });

const stripeTex = () =>
  canvasTex(128, 32, (c) => {
    for (let i = 0; i < 8; i++) {
      c.fillStyle = i % 2 ? "#e8dcc0" : "#a8322a";
      c.fillRect(i * 16, 0, 16, 32);
    }
  });

const naanTex = () =>
  canvasTex(64, 64, (c) => {
    const g = c.createRadialGradient(32, 32, 4, 32, 32, 32);
    g.addColorStop(0, "#f0c070");
    g.addColorStop(0.7, "#d89040");
    g.addColorStop(1, "#8a4a1a");
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
    c.fillStyle = "#5a2a10";
    for (let i = 0; i < 14; i++) c.fillRect(10 + hash2(i, 1) * 44, 10 + hash2(i, 2) * 44, 3, 3);
  });

/** A pointed (ogee-ish) arch outline as a THREE.Shape, width w, spring height h0, top height h1. */
const archShape = (w: number, h0: number, h1: number) => {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(-w / 2, h0);
  s.quadraticCurveTo(-w / 2, h0 + (h1 - h0) * 0.7, 0, h1);
  s.quadraticCurveTo(w / 2, h0 + (h1 - h0) * 0.7, w / 2, h0);
  s.lineTo(w / 2, 0);
  s.closePath();
  return s;
};

const Arch: React.FC<{ w: number; h0: number; h1: number; color: string; z?: number; glow?: boolean; depth?: number }> = ({ w, h0, h1, color, z = 0, glow, depth = 0 }) => {
  const geo = useMemo(() => (depth ? new THREE.ExtrudeGeometry(archShape(w, h0, h1), { depth, bevelEnabled: false }) : new THREE.ShapeGeometry(archShape(w, h0, h1), 16)), [w, h0, h1, depth]);
  return (
    <mesh geometry={geo} position={[0, 0, z]}>
      {glow ? <meshBasicMaterial color={color} toneMapped={false} /> : <meshStandardMaterial color={color} roughness={0.9} />}
    </mesh>
  );
};

/** The masjid front on the left side of the street, facing +x. `door` 0..1 opens the two wooden leaves, `glow` 0..1
 * the warm light inside, `lantern` the hanging lantern's swing. */
export const MasjidFront: React.FC<{ t: number; door?: number; glow?: number; swing?: number }> = ({ t, door = 0.15, glow = 1, swing = 1 }) => {
  const wall = useMemo(() => sandTex("#d8c09a", 3), []);
  const tiles = useMemo(tileTex, []);
  const H = 6.4;
  const D = 10;
  const inside = new THREE.Color("#ffb060").multiplyScalar(0.5 + glow * 1.6);
  const k = 1 + Math.sin(t * 8) * 0.05 + Math.sin(t * 19) * 0.03;
  return (
    <group position={[-STREET - D / 2, 0, MASJID_Z]}>
      {/* main block */}
      <mesh position={[0, H / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[D, H, MASJID_W]} />
        <meshStandardMaterial map={wall} roughness={0.92} />
      </mesh>
      {/* front face details (local +x = street) */}
      <group position={[D / 2 + 0.01, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        {/* tile band + crenellated parapet */}
        <mesh position={[0, H - 0.55, 0.02]}>
          <planeGeometry args={[MASJID_W, 0.5]} />
          <meshStandardMaterial map={tiles} roughness={0.5} />
        </mesh>
        {Array.from({ length: 11 }, (_, i) => (
          <mesh key={i} position={[-MASJID_W / 2 + 0.4 + i * 0.82, H + 0.25, -0.1]} castShadow>
            <boxGeometry args={[0.42, 0.5, 0.3]} />
            <meshStandardMaterial color="#c8ae86" roughness={1} />
          </mesh>
        ))}
        {/* deep portal: a frame around the door */}
        <mesh position={[0, 2.6, 0.18]} castShadow>
          <boxGeometry args={[3.6, 5.2, 0.36]} />
          <meshStandardMaterial color="#c4a77e" roughness={0.9} />
        </mesh>
        <mesh position={[0, 4.95, 0.37]}>
          <planeGeometry args={[3.6, 0.42]} />
          <meshStandardMaterial map={tiles} roughness={0.5} />
        </mesh>
        <Arch w={2.6} h0={2.9} h1={4.6} color="#7a5a3e" z={0.37} />
        <Arch w={2.2} h0={2.7} h1={4.25} color={`#${inside.getHexString()}`} z={0.38} glow />
        {/* two wooden leaves, hinged at the sides */}
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 1.1, 0, 0.4]} rotation={[0, s * door * 1.4, 0]}>
            <mesh position={[-s * 0.55, 1.45, 0.03]} castShadow>
              <boxGeometry args={[1.1, 2.9, 0.08]} />
              <meshStandardMaterial color="#5a3420" roughness={0.75} />
            </mesh>
            {[0.6, 1.45, 2.3].map((y) => (
              <mesh key={y} position={[-s * 0.55, y, 0.08]}>
                <boxGeometry args={[1.0, 0.06, 0.02]} />
                <meshStandardMaterial color="#c9962e" metalness={0.6} roughness={0.4} />
              </mesh>
            ))}
          </group>
        ))}
        {/* blind arches on both sides of the portal */}
        {[-3.3, -2.3, 2.3, 3.3].map((x) => (
          <group key={x} position={[x, 1.3, 0.02]}>
            <Arch w={0.7} h0={1.6} h1={2.3} color="#a88a66" />
          </group>
        ))}
        {/* three steps */}
        {[0, 1, 2].map((i) => (
          <mesh key={i} position={[0, 0.09 * (3 - i), 0.6 + i * 0.32]} castShadow receiveShadow>
            <boxGeometry args={[4.2 - i * 0.3, 0.18 * (3 - i), 0.34]} />
            <meshStandardMaterial color="#b8a088" roughness={1} />
          </mesh>
        ))}
      </group>
      {/* light spilling out of the door onto the steps */}
      <pointLight position={[D / 2 + 0.9, 1.6, 0]} color="#ffa040" intensity={(2 + glow * 6) * k} distance={8} decay={2} />
      {/* the hanging lantern over the door */}
      <Lantern3D at={[D / 2 + 0.3, 0, 2.3]} t={t} swing={swing} light={3.5} />
      {/* minaret at the near corner */}
      <group position={[D / 2 - 0.9, 0, MASJID_W / 2 + 0.6]}>
        <mesh position={[0, 6, 0]} castShadow>
          <cylinderGeometry args={[0.6, 0.75, 12, 16]} />
          <meshStandardMaterial map={wall} roughness={0.9} />
        </mesh>
        <mesh position={[0, 9.3, 0]}>
          <cylinderGeometry args={[0.95, 0.85, 0.35, 16]} />
          <meshStandardMaterial color="#c4a77e" roughness={0.9} />
        </mesh>
        <mesh position={[0, 10.4, 0]}>
          <cylinderGeometry args={[0.62, 0.62, 0.3, 16]} />
          <meshStandardMaterial map={tiles} roughness={0.5} />
        </mesh>
        <mesh position={[0, 12.2, 0]}>
          <coneGeometry args={[0.7, 1.6, 16]} />
          <meshStandardMaterial color="#2a6a8a" roughness={0.4} metalness={0.2} />
        </mesh>
        <mesh position={[0, 13.3, 0]}>
          <sphereGeometry args={[0.12, 10, 8]} />
          <meshStandardMaterial color="#e0b040" metalness={0.8} roughness={0.3} />
        </mesh>
        {/* a small lamp in the balcony */}
        <mesh position={[0.5, 9.7, 0]}>
          <sphereGeometry args={[0.1, 8, 6]} />
          <meshBasicMaterial color={new THREE.Color("#ffc070").multiplyScalar(2 * k)} toneMapped={false} />
        </mesh>
      </group>
      <Dome3D at={[-0.5, H, 0]} r={3.2} />
    </group>
  );
};

/** Sparks rising out of the tandoor mouth. */
const Sparks: React.FC<{ at: V3; t: number; n?: number; fire: number }> = ({ at, t, n = 16, fire }) => (
  <>
    {Array.from({ length: n }, (_, i) => {
      const life = 1.6 + hash2(i, 3) * 1.2;
      const k = ((t + hash2(i, 1) * 5) % life) / life;
      const x = at[0] + (hash2(i, 2) - 0.5) * 0.4 + Math.sin(t * 3 + i) * 0.15 * k;
      const z = at[2] + (hash2(i, 4) - 0.5) * 0.4 + Math.cos(t * 2.4 + i) * 0.15 * k;
      const y = at[1] + k * (1.6 + hash2(i, 5));
      return (
        <mesh key={i} position={[x, y, z]}>
          <sphereGeometry args={[0.018 + 0.012 * (1 - k), 6, 4]} />
          <meshBasicMaterial color={new THREE.Color("#ffb040").multiplyScalar(3 * (1 - k) * fire)} toneMapped={false} transparent opacity={1 - k} />
        </mesh>
      );
    })}
  </>
);

/** Soft smoke puffs (grey spheres growing and fading as they rise). */
const Smoke: React.FC<{ at: V3; t: number; n?: number }> = ({ at, t, n = 7 }) => (
  <>
    {Array.from({ length: n }, (_, i) => {
      const k = ((t * 0.22 + i / n) % 1 + 1) % 1;
      return (
        <mesh key={i} position={[at[0] + Math.sin(t * 0.7 + i) * 0.3 * k, at[1] + k * 3, at[2] + k * 0.4]} scale={0.25 + k * 0.9}>
          <sphereGeometry args={[1, 10, 8]} />
          <meshStandardMaterial color="#8a8078" transparent opacity={0.14 * (1 - k)} depthWrite={false} />
        </mesh>
      );
    })}
  </>
);

/** Clay tandoor: a fat clay cylinder with a glowing mouth on top; `fire` 0..1. */
export const Tandoor3D: React.FC<{ at: V3; t: number; fire?: number }> = ({ at, t, fire = 1 }) => {
  const k = fire * (1 + Math.sin(t * 9) * 0.08 + Math.sin(t * 23) * 0.06 + Math.sin(t * 3.1) * 0.05);
  return (
    <group position={at}>
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.48, 0.62, 1.0, 20]} />
        <meshStandardMaterial color="#a8603a" roughness={0.95} />
      </mesh>
      <mesh position={[0, 1.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.26, 0.5, 24]} />
        <meshStandardMaterial color="#7a4028" roughness={1} />
      </mesh>
      <mesh position={[0, 1.0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.27, 24]} />
        <meshBasicMaterial color={new THREE.Color("#ff8a2a").multiplyScalar(1.5 + 2.5 * k)} toneMapped={false} />
      </mesh>
      {/* the front air hole with embers */}
      <mesh position={[0, 0.16, 0.6]}>
        <circleGeometry args={[0.1, 12]} />
        <meshBasicMaterial color={new THREE.Color("#ff6a1a").multiplyScalar(1 + 2 * k)} toneMapped={false} />
      </mesh>
      {/* clay rim ridges */}
      {[0.3, 0.7].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <torusGeometry args={[0.56 - y * 0.08, 0.025, 6, 24]} />
          <meshStandardMaterial color="#8a4a2a" roughness={1} />
        </mesh>
      ))}
      <pointLight position={[0, 1.6, 0]} color="#ff8a30" intensity={9 * k} distance={9} decay={2} castShadow={false} />
      <pointLight position={[0, 0.3, 0.9]} color="#ff6a20" intensity={2 * k} distance={3} decay={2} />
      <Sparks at={[0, 1.05, 0]} t={t} fire={fire} />
      <Smoke at={[0, 1.4, 0]} t={t} />
    </group>
  );
};

/** The baker's shop on the right side of the street, open to the street (local +x points into the shop). `dough`
 * 0..1 squashes the dough ball (kneading rhythm), `lamp` the hanging lamp level. */
export const NaanShop: React.FC<{ t: number; fire?: number; dough?: number; lamp?: number }> = ({ t, fire = 1, dough = 0, lamp = 1 }) => {
  const wall = useMemo(() => sandTex("#c8a07a", 7), []);
  const stripes = useMemo(stripeTex, []);
  const naan = useMemo(naanTex, []);
  const H = 3.4;
  const x0 = STREET;
  const x1 = STREET + SHOP_D;
  const z0 = SHOP_Z - SHOP_W / 2;
  const z1 = SHOP_Z + SHOP_W / 2;
  const lk = lamp * (1 + Math.sin(t * 10) * 0.06);
  return (
    <group>
      {/* floor, back wall, side walls, ceiling, upper front wall (fascia) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(x0 + x1) / 2, 0.02, SHOP_Z]} receiveShadow>
        <planeGeometry args={[SHOP_D, SHOP_W]} />
        <meshStandardMaterial color="#6a4a34" roughness={1} />
      </mesh>
      <mesh position={[x1 + 0.15, H / 2, SHOP_Z]} receiveShadow>
        <boxGeometry args={[0.3, H, SHOP_W + 0.6]} />
        <meshStandardMaterial map={wall} roughness={0.95} />
      </mesh>
      {[z0 - 0.15, z1 + 0.15].map((z) => (
        <mesh key={z} position={[(x0 + x1) / 2, H / 2, z]} castShadow receiveShadow>
          <boxGeometry args={[SHOP_D + 0.3, H, 0.3]} />
          <meshStandardMaterial map={wall} roughness={0.95} />
        </mesh>
      ))}
      <mesh position={[(x0 + x1) / 2, H + 0.1, SHOP_Z]} receiveShadow>
        <boxGeometry args={[SHOP_D + 0.6, 0.2, SHOP_W + 0.6]} />
        <meshStandardMaterial color="#4a3426" roughness={1} />
      </mesh>
      {/* ceiling beams */}
      {[-1.8, -0.6, 0.6, 1.8].map((dz) => (
        <mesh key={dz} position={[(x0 + x1) / 2, H - 0.08, SHOP_Z + dz]}>
          <boxGeometry args={[SHOP_D, 0.14, 0.16]} />
          <meshStandardMaterial color="#3a2618" roughness={1} />
        </mesh>
      ))}
      <mesh position={[x0 + 0.1, H - 0.35, SHOP_Z]}>
        <boxGeometry args={[0.2, 0.7, SHOP_W + 0.6]} />
        <meshStandardMaterial map={wall} roughness={0.95} />
      </mesh>
      {/* a second storey above the shop */}
      <mesh position={[(x0 + x1) / 2, H + 1.7, SHOP_Z]} castShadow>
        <boxGeometry args={[SHOP_D + 0.6, 3.2, SHOP_W + 0.6]} />
        <meshStandardMaterial map={wall} roughness={0.95} color="#d8c0a0" />
      </mesh>
      <mesh position={[x0 - 0.21, H + 1.9, SHOP_Z + 1.2]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[0.8, 0.8]} />
        <meshBasicMaterial color={new THREE.Color("#ffa850").multiplyScalar(0.9)} toneMapped={false} />
      </mesh>
      {/* striped awning sloping over the street, with a little sway */}
      <group position={[x0 - 0.05, H - 0.1, SHOP_Z]} rotation={[0, 0, -0.32 + Math.sin(t * 1.3) * 0.015]}>
        <mesh position={[-0.75, 0, 0]} castShadow>
          <boxGeometry args={[1.5, 0.03, SHOP_W + 0.4]} />
          <meshStandardMaterial map={stripes} roughness={0.9} side={THREE.DoubleSide} />
        </mesh>
      </group>
      {/* counter at the front (left part of the opening) with stacked naan */}
      <mesh position={[x0 + 0.5, 0.45, SHOP_Z - 1.6]} castShadow receiveShadow>
        <boxGeometry args={[0.8, 0.9, 2.2]} />
        <meshStandardMaterial color="#8a6a4a" roughness={0.9} />
      </mesh>
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} position={[x0 + 0.45 + (i % 3) * 0.04, 0.92 + Math.floor(i / 3) * 0.035, SHOP_Z - 2.2 + (i % 3) * 0.55]} rotation={[-Math.PI / 2, 0, i]}>
          <circleGeometry args={[0.24, 18]} />
          <meshStandardMaterial map={naan} roughness={0.8} />
        </mesh>
      ))}
      <Tandoor3D at={TANDOOR_AT} t={t} fire={fire} />
      {/* low platform with the brass dough trough (parat) and the dough */}
      <mesh position={[PARAT_AT[0] + 0.55, 0.12, PARAT_AT[2]]} castShadow receiveShadow>
        <boxGeometry args={[1.0, 0.24, 1.4]} />
        <meshStandardMaterial color="#7a5a40" roughness={1} />
      </mesh>
      <mesh position={[PARAT_AT[0] + 0.55, 0.3, PARAT_AT[2]]} castShadow>
        <cylinderGeometry args={[0.42, 0.34, 0.12, 24, 1, true]} />
        <meshStandardMaterial color="#c9962e" metalness={0.7} roughness={0.35} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[PARAT_AT[0] + 0.55, 0.3, PARAT_AT[2]]} scale={[1 + dough * 0.18, 0.55 - dough * 0.15, 1 + dough * 0.12]}>
        <sphereGeometry args={[0.24, 18, 12]} />
        <meshStandardMaterial color="#f2e6cc" roughness={0.85} />
      </mesh>
      {/* flour sacks, a shelf with jars, a water pot */}
      {[
        [x1 - 0.5, SHOP_Z + 2.2],
        [x1 - 0.9, SHOP_Z + 2.3],
        [x1 - 0.45, SHOP_Z + 1.65],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.38, z]} scale={[1, 1.15, 0.9]} castShadow>
          <sphereGeometry args={[0.36, 12, 10]} />
          <meshStandardMaterial color={i === 2 ? "#d8c8a4" : "#e8dcc0"} roughness={1} />
        </mesh>
      ))}
      <mesh position={[x1 - 0.12, 1.9, SHOP_Z - 0.3]}>
        <boxGeometry args={[0.3, 0.06, 2.4]} />
        <meshStandardMaterial color="#5a3a24" roughness={1} />
      </mesh>
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} position={[x1 - 0.14, 2.08, SHOP_Z - 1.3 + i * 0.4]} castShadow>
          <cylinderGeometry args={[0.09, 0.11, 0.3 + hash2(i, 9) * 0.12, 10]} />
          <meshStandardMaterial color={["#2a6a8a", "#a8603a", "#c9962e", "#7a3a2a"][i % 4]} roughness={0.6} />
        </mesh>
      ))}
      <mesh position={[x1 - 0.6, 0.35, SHOP_Z - 2.3]} castShadow>
        <sphereGeometry args={[0.32, 14, 10]} />
        <meshStandardMaterial color="#9a5a34" roughness={0.9} />
      </mesh>
      {/* sleeping mat + rolled blanket for the guest */}
      <mesh position={[GUEST_MAT[0], 0.04, GUEST_MAT[2]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[1.8, 0.9]} />
        <meshStandardMaterial color="#8a2a2a" roughness={1} />
      </mesh>
      <mesh position={[GUEST_MAT[0] + 0.8, 0.14, GUEST_MAT[2]]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.13, 0.13, 0.8, 12]} />
        <meshStandardMaterial color="#c8a86a" roughness={1} />
      </mesh>
      {/* peels and rods hanging on the side wall */}
      {[0, 1].map((i) => (
        <mesh key={i} position={[x0 + 1.6 + i * 0.3, 1.9, z0 + 0.05]} rotation={[0, 0, 0.1 - i * 0.2]}>
          <boxGeometry args={[0.04, 1.8, 0.04]} />
          <meshStandardMaterial color="#5a3a24" roughness={1} />
        </mesh>
      ))}
      {/* hanging oil lamp */}
      <group position={SHOP_LAMP} rotation={[Math.sin(t * 1.6) * 0.06, 0, Math.cos(t * 1.3) * 0.05]}>
        <mesh position={[0, 0.45, 0]}>
          <cylinderGeometry args={[0.008, 0.008, 0.9, 4]} />
          <meshStandardMaterial color="#222" />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.1, 10, 8]} />
          <meshBasicMaterial color={new THREE.Color("#ffc070").multiplyScalar(2.2 * lk)} toneMapped={false} />
        </mesh>
        <pointLight color="#ffaa50" intensity={4 * lk} distance={7} decay={2} />
      </group>
    </group>
  );
};

/** The rest of the street around the masjid (left) and the shop (right), plus wall lamps and the far wall/hills. */
export const BazaarRows: React.FC<{ t: number; lit?: number }> = ({ t, lit = 1 }) => {
  const L = [6, 0.6, -13.6, -19, -24.4, -29.8];
  const Rz = [6.6, 1.2, -11.6, -17, -22.4, -27.8];
  const flick = (i: number) => 1 + Math.sin(t * 9 + i) * 0.06;
  return (
    <>
      {L.map((z, i) => (
        <StoneHouse key={`L${z}`} z={z} side={-1} w={5} h={3.2 + hash2(i, 1) * 1.6} tone={i} seed={i} lit={(hash2(i, 2) > 0.45 ? 0.6 : 0.05) * lit * flick(i)} />
      ))}
      {Rz.map((z, i) => (
        <StoneHouse key={`R${z}`} z={z} side={1} w={5} h={3.0 + hash2(i, 3) * 1.8} tone={i + 1} seed={i + 9} lit={(hash2(i, 4) > 0.4 ? 0.7 : 0.05) * lit * flick(i + 3)} />
      ))}
      <StoneHouse z={-1.9} side={1} w={2.2} h={4.2} tone={2} seed={21} lit={0.05} />
      <WallLamp x={-STREET + 0.05} z={1.6} t={t} i={1} />
      <WallLamp x={STREET - 0.05} z={-14} t={t} i={2} />
      <WallLamp x={-STREET + 0.05} z={-16} t={t} i={3} />
      <mesh position={[0, 3, -40]} receiveShadow>
        <boxGeometry args={[60, 6, 1.5]} />
        <meshStandardMaterial color="#5a4a5e" roughness={1} />
      </mesh>
      {[-9, 9].map((x) => (
        <mesh key={x} position={[x, 4.5, -40]}>
          <cylinderGeometry args={[1.8, 2, 9, 12]} />
          <meshStandardMaterial color="#5e4e62" roughness={1} />
        </mesh>
      ))}
      {[-80, -30, 30, 85].map((x, i) => (
        <mesh key={x} position={[x, -6, -160 - i * 10]} scale={[60, 22 + i * 4, 30]}>
          <sphereGeometry args={[1, 16, 8]} />
          <meshStandardMaterial color="#232838" roughness={1} />
        </mesh>
      ))}
    </>
  );
};
