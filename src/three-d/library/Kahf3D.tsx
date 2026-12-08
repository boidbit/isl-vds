// Hybrid 3D sets for gufa-wale-naujawan (Ashab al-Kahf, Quran 18:9-26), reusable for any old marble-city or
// mountain-cave story.
//  - MarbleCity: a sunlit Roman-era city street of white/cream marble houses with colonnades, coloured awnings, a
//    plaza with a stone idol on a plinth (faceless, abstract) and braziers, a temple front with columns at the end.
//    `era` 0 = the old idol city (red banners, smoke), 1 = three centuries later (idol gone, a tree on the empty
//    plinth, green/blue awnings, upper floors added, more trees and vines).
//  - CoinShop: an open shop on the right side of the street: wooden counter, a brass balance, coin tray, shelves of
//    jars, hanging lamp, striped awning. The coin can lie on the counter (Coin3D).
//  - CaveSet (placed at x = CAVE_X): a rocky mountain face with a cave mouth looking +z, a stony path up to it, junipers,
//    boulders; inside a rock chamber. `day` 0..1 sweeps the sun patch across the cave floor from the right wall
//    (sunrise) to the left wall (sunset) without reaching the back where the sleepers lie (18:17); `vines` grows ivy
//    over the mouth (time passing), `snow` whitens the ground.
// All motion comes from `t` (seconds).

import React, { useMemo } from "react";
import * as THREE from "three";
import { canvasTex, hash2, type V3 } from "./World3D";

const cl = (x: number) => Math.max(0, Math.min(1, x));
const lerpC = (a: string, b: string, k: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), cl(k)).getHexString();

// ------------------------------------------------------------------ city layout (street along z, x = 0 centre)
export const STREET_W = 4.2; // house fronts at x = ±STREET_W
export const SHOP_X = STREET_W; // shop front (right side)
export const SHOP_Z = -2;
export const COUNTER_TOP = 1.02;
export const COUNTER_X = SHOP_X - 0.25; // street-side edge of the counter
export const KEEPER_AT: V3 = [SHOP_X + 0.75, 0, SHOP_Z - 0.1];
export const BUYER_AT: V3 = [SHOP_X - 1.05, 0, SHOP_Z + 0.05];
export const COIN_AT: V3 = [COUNTER_X + 0.12, COUNTER_TOP + 0.012, SHOP_Z + 0.05];
export const PLAZA_Z = -16; // plaza centre (the street opens into it)
export const IDOL_AT: V3 = [0, 0, PLAZA_Z];
export const TEMPLE_Z = -27;

const marbleTex = (base: string, seed: number, rep: [number, number] = [2, 2]) =>
  canvasTex(
    256,
    256,
    (c) => {
      c.fillStyle = base;
      c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 26; i++) {
        c.strokeStyle = `rgba(120,110,100,${0.05 + hash2(i, seed) * 0.08})`;
        c.lineWidth = 1 + hash2(i, seed + 1) * 2;
        c.beginPath();
        let x = hash2(i, seed + 2) * 256;
        let y = 0;
        c.moveTo(x, y);
        while (y < 256) {
          x += (hash2(i, y + seed) - 0.5) * 40;
          y += 20 + hash2(y, i) * 30;
          c.lineTo(x, y);
        }
        c.stroke();
      }
      c.strokeStyle = "rgba(90,80,70,0.18)";
      c.lineWidth = 2;
      for (let r = 0; r <= 4; r++) {
        c.beginPath();
        c.moveTo(0, r * 64);
        c.lineTo(256, r * 64);
        c.stroke();
        for (let k = 0; k < 3; k++) {
          const x = ((r % 2) * 42 + k * 85) % 256;
          c.beginPath();
          c.moveTo(x, r * 64);
          c.lineTo(x, r * 64 + 64);
          c.stroke();
        }
      }
    },
    rep,
  );

const pavingTex = () =>
  canvasTex(
    512,
    512,
    (c) => {
      c.fillStyle = "#d8c8a8";
      c.fillRect(0, 0, 512, 512);
      for (let r = 0; r < 16; r++)
        for (let k = 0; k < 10; k++) {
          const v = hash2(r, k);
          const x = k * 52 + (r % 2) * 26;
          c.fillStyle = `hsl(${34 + v * 10}, ${18 + v * 14}%, ${66 + v * 14}%)`;
          c.fillRect(x + 2, r * 32 + 2, 48, 28);
        }
      for (let i = 0; i < 900; i++) {
        c.fillStyle = `rgba(80,60,40,${hash2(i, 3) * 0.12})`;
        c.fillRect(hash2(i, 1) * 512, hash2(i, 2) * 512, 2, 2);
      }
    },
    [10, 30],
  );

const rockTex = (base: string, seed: number, rep: [number, number] = [6, 6]) =>
  canvasTex(
    256,
    256,
    (c) => {
      c.fillStyle = base;
      c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 1600; i++) {
        const v = hash2(i, seed);
        c.fillStyle = v > 0.55 ? `rgba(255,240,210,${0.04 + v * 0.06})` : `rgba(40,28,20,${0.05 + v * 0.1})`;
        const s = 2 + hash2(i, seed + 3) * 9;
        c.fillRect(hash2(i, seed + 1) * 256, hash2(i, seed + 2) * 256, s, s * 0.6);
      }
      c.strokeStyle = "rgba(40,28,20,0.22)";
      for (let i = 0; i < 14; i++) {
        c.lineWidth = 1 + hash2(i, 9) * 2;
        c.beginPath();
        let x = hash2(i, 4) * 256;
        let y = hash2(i, 5) * 256;
        c.moveTo(x, y);
        for (let j = 0; j < 5; j++) {
          x += (hash2(i, j) - 0.5) * 60;
          y += (hash2(j, i) - 0.3) * 50;
          c.lineTo(x, y);
        }
        c.stroke();
      }
    },
    rep,
  );

const awningTex = (a: string, b: string) =>
  canvasTex(128, 32, (c) => {
    for (let i = 0; i < 8; i++) {
      c.fillStyle = i % 2 ? a : b;
      c.fillRect(i * 16, 0, 16, 32);
    }
  });

// ------------------------------------------------------------------ small parts
const Column: React.FC<{ at: V3; h: number; r?: number; mat: THREE.Material }> = ({ at, h, r = 0.22, mat }) => (
  <group position={at}>
    <mesh position={[0, 0.1, 0]} material={mat}>
      <boxGeometry args={[r * 2.6, 0.2, r * 2.6]} />
    </mesh>
    <mesh position={[0, h / 2, 0]} material={mat}>
      <cylinderGeometry args={[r * 0.9, r, h - 0.4, 14]} />
    </mesh>
    <mesh position={[0, h - 0.12, 0]} material={mat}>
      <boxGeometry args={[r * 2.8, 0.24, r * 2.8]} />
    </mesh>
  </group>
);

/** A marble house front: walls, flat roof with a parapet, a door, two windows, an optional colonnade and an added upper floor. */
const MarbleHouse: React.FC<{ x: number; z: number; side: -1 | 1; w: number; h: number; tone: number; era: number; seed: number; awning?: [string, string]; t: number }> = ({ x, z, side, w, h, tone, era, seed, awning, t }) => {
  const mats = useMemo(() => {
    const base = ["#efe6d6", "#e8dcc4", "#f2ece2", "#e2d2b8"][tone % 4];
    return {
      wall: new THREE.MeshStandardMaterial({ map: marbleTex(base, seed), roughness: 0.75 }),
      trim: new THREE.MeshStandardMaterial({ color: "#d4c4a4", roughness: 0.7 }),
      door: new THREE.MeshStandardMaterial({ color: ["#6a3a24", "#2a4a6a", "#5a4a2a"][seed % 3], roughness: 0.8 }),
      dark: new THREE.MeshStandardMaterial({ color: "#2a1e18", roughness: 1 }),
      upper: new THREE.MeshStandardMaterial({ map: marbleTex("#e6d8bc", seed + 5), roughness: 0.8 }),
      awn: awning ? new THREE.MeshStandardMaterial({ map: awningTex(awning[0], awning[1]), roughness: 0.9, side: THREE.DoubleSide }) : null,
    };
  }, [tone, seed, awning?.[0], awning?.[1]]);
  const d = 5;
  const fx = x + side * 0.02; // front plane
  const cx = x + (side * d) / 2;
  const up = era > 0.5 && seed % 2 === 0;
  return (
    <group>
      <mesh position={[cx, h / 2, z]} material={mats.wall}>
        <boxGeometry args={[d, h, w]} />
      </mesh>
      <mesh position={[cx, h + 0.15, z]} material={mats.trim}>
        <boxGeometry args={[d + 0.2, 0.3, w + 0.1]} />
      </mesh>
      {up && (
        <mesh position={[cx + side * 0.6, h + 1.4, z]} material={mats.upper}>
          <boxGeometry args={[d - 1.2, 2.4, w - 0.6]} />
        </mesh>
      )}
      {/* door + windows on the street side */}
      <mesh position={[fx - side * 0.01, 1.1, z + w * 0.18]} rotation={[0, (side * Math.PI) / 2, 0]} material={mats.door}>
        <planeGeometry args={[1.1, 2.2]} />
      </mesh>
      {[-0.28, 0.32].map((k, i) => (
        <mesh key={i} position={[fx - side * 0.01, h * 0.62, z + w * k]} rotation={[0, (-side * Math.PI) / 2, 0]} material={mats.dark}>
          <planeGeometry args={[0.7, 1.0]} />
        </mesh>
      ))}
      {mats.awn && (
        <mesh position={[fx - side * 0.7, 2.55 + Math.sin(t * 2 + seed) * 0.02, z]} rotation={[0, 0, side * (0.35 + Math.sin(t * 1.6 + seed) * 0.03)]} material={mats.awn}>
          <planeGeometry args={[1.5, w * 0.8]} />
        </mesh>
      )}
    </group>
  );
};

/** Stone idol (faceless, abstract) on a plinth; era 1 = the plinth empty, cracked, a young tree growing from it. */
export const Idol3D: React.FC<{ at: V3; era: number; t: number }> = ({ at, era, t }) => {
  const mats = useMemo(
    () => ({
      stone: new THREE.MeshStandardMaterial({ map: rockTex("#8a8478", 3, [2, 2]), roughness: 0.9 }),
      plinth: new THREE.MeshStandardMaterial({ map: marbleTex("#d8ccb4", 7), roughness: 0.7 }),
      gold: new THREE.MeshStandardMaterial({ color: "#c89a3a", roughness: 0.4, metalness: 0.6 }),
      flower: new THREE.MeshStandardMaterial({ color: "#e8682a", roughness: 0.8 }),
      leaf: new THREE.MeshStandardMaterial({ color: "#4a8a3a", roughness: 0.8 }),
      bark: new THREE.MeshStandardMaterial({ color: "#6a4a2a", roughness: 1 }),
    }),
    [],
  );
  return (
    <group position={at}>
      <mesh position={[0, 0.6, 0]} material={mats.plinth}>
        <boxGeometry args={[2.6, 1.2, 2.6]} />
      </mesh>
      <mesh position={[0, 1.3, 0]} material={mats.plinth}>
        <boxGeometry args={[2.0, 0.2, 2.0]} />
      </mesh>
      {era < 0.5 ? (
        <group position={[0, 1.4, 0]}>
          {/* a heavy, faceless figure: block legs, robe-like body, crowned head */}
          <mesh position={[0, 1.2, 0]} material={mats.stone}>
            <cylinderGeometry args={[0.55, 0.8, 2.4, 10]} />
          </mesh>
          <mesh position={[0, 2.75, 0]} material={mats.stone}>
            <cylinderGeometry args={[0.75, 0.55, 0.7, 10]} />
          </mesh>
          <mesh position={[0, 3.45, 0]} material={mats.stone}>
            <sphereGeometry args={[0.45, 14, 10]} />
          </mesh>
          <mesh position={[0, 3.95, 0]} material={mats.gold}>
            <cylinderGeometry args={[0.32, 0.4, 0.3, 8]} />
          </mesh>
          {/* garland */}
          {Array.from({ length: 14 }, (_, i) => {
            const a = (i / 14) * Math.PI * 2;
            return (
              <mesh key={i} position={[Math.sin(a) * 0.72, 2.45 - Math.abs(Math.cos(a / 2)) * 0.3, Math.cos(a) * 0.72]} material={mats.flower}>
                <sphereGeometry args={[0.09, 6, 5]} />
              </mesh>
            );
          })}
        </group>
      ) : (
        <group position={[0, 1.4, 0]}>
          {/* broken stump of the old statue + a young tree */}
          <mesh position={[0.5, 0.25, 0.4]} rotation={[0.3, 0, 0.5]} material={mats.stone}>
            <cylinderGeometry args={[0.5, 0.6, 0.5, 9]} />
          </mesh>
          <mesh position={[-0.2, 1.2, -0.1]} material={mats.bark}>
            <cylinderGeometry args={[0.08, 0.14, 2.4, 7]} />
          </mesh>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <mesh key={i} position={[-0.2 + Math.sin(i * 1.9) * 0.6, 2.4 + Math.cos(i * 2.3) * 0.35 + Math.sin(t * 1.5 + i) * 0.03, -0.1 + Math.cos(i * 1.9) * 0.6]} material={mats.leaf}>
              <sphereGeometry args={[0.55 - (i % 3) * 0.08, 10, 8]} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
};

/** Brazier with a flickering fire and a light (old era). */
const Brazier: React.FC<{ at: V3; t: number; seed: number }> = ({ at, t, seed }) => {
  const f = 0.85 + Math.sin(t * 13 + seed) * 0.1 + Math.sin(t * 7.3 + seed * 2) * 0.08;
  return (
    <group position={at}>
      <mesh position={[0, 0.55, 0]}>
        <cylinderGeometry args={[0.06, 0.12, 1.1, 6]} />
        <meshStandardMaterial color="#4a3a2a" metalness={0.5} roughness={0.5} />
      </mesh>
      <mesh position={[0, 1.15, 0]}>
        <cylinderGeometry args={[0.38, 0.2, 0.25, 10]} />
        <meshStandardMaterial color="#6a4a2a" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 1.42, 0]} scale={[1, f, 1]}>
        <coneGeometry args={[0.26, 0.6, 8]} />
        <meshBasicMaterial color="#ffb040" transparent opacity={0.9} />
      </mesh>
      <mesh position={[0, 1.36, 0]} scale={[1, f * 0.8, 1]}>
        <coneGeometry args={[0.14, 0.4, 8]} />
        <meshBasicMaterial color="#fff2a0" />
      </mesh>
      {[0, 1, 2, 3].map((i) => {
        const k = ((t * 0.35 + i / 4 + seed * 0.1) % 1 + 1) % 1;
        return (
          <mesh key={i} position={[Math.sin(t + i) * 0.2 * k, 1.8 + k * 3.2, Math.cos(t * 0.7 + i) * 0.2 * k]} scale={0.25 + k * 0.9}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshBasicMaterial color="#6a6058" transparent opacity={0.28 * (1 - k)} depthWrite={false} />
          </mesh>
        );
      })}
      <pointLight position={[0, 1.7, 0]} intensity={2.5 * f} distance={7} color="#ffa040" />
    </group>
  );
};

/** Pennant banners on poles that wave. */
const Banner: React.FC<{ at: V3; color: string; t: number; seed: number }> = ({ at, color, t, seed }) => (
  <group position={at}>
    <mesh position={[0, 2.2, 0]}>
      <cylinderGeometry args={[0.04, 0.05, 4.4, 6]} />
      <meshStandardMaterial color="#5a4a3a" />
    </mesh>
    {[0, 1, 2, 3].map((i) => (
      <mesh key={i} position={[0.18 + i * 0.32, 3.9 - i * 0.04 + Math.sin(t * 3 + i * 0.8 + seed) * 0.06, Math.sin(t * 3 + i * 0.8 + seed) * 0.08]} rotation={[0, Math.sin(t * 3 + i + seed) * 0.25, 0]}>
        <planeGeometry args={[0.34, 0.7 - i * 0.1]} />
        <meshStandardMaterial color={color} side={THREE.DoubleSide} />
      </mesh>
    ))}
  </group>
);

/** A cypress / juniper cone tree. */
export const Cypress: React.FC<{ at: V3; s?: number; t: number; seed?: number; color?: string }> = ({ at, s = 1, t, seed = 0, color = "#3a5a32" }) => (
  <group position={at} scale={s} rotation={[0, 0, Math.sin(t * 1.1 + seed) * 0.015]}>
    <mesh position={[0, 0.4, 0]}>
      <cylinderGeometry args={[0.08, 0.12, 0.8, 6]} />
      <meshStandardMaterial color="#5a3e26" />
    </mesh>
    <mesh position={[0, 2.2, 0]}>
      <coneGeometry args={[0.7, 3.4, 9]} />
      <meshStandardMaterial color={color} roughness={0.9} flatShading />
    </mesh>
    <mesh position={[0.05, 3.2, 0.02]}>
      <coneGeometry args={[0.45, 1.8, 8]} />
      <meshStandardMaterial color={lerpC(color, "#6a8a4a", 0.25)} roughness={0.9} flatShading />
    </mesh>
  </group>
);

const TempleFront: React.FC<{ era: number }> = ({ era }) => {
  const mats = useMemo(
    () => ({
      m: new THREE.MeshStandardMaterial({ map: marbleTex("#f0e8d8", 11), roughness: 0.6 }),
      dark: new THREE.MeshStandardMaterial({ color: "#3a2c24", roughness: 1 }),
    }),
    [],
  );
  const W = 11;
  return (
    <group position={[0, 0, TEMPLE_Z]}>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[0, 0.2 + i * 0.4, 2.4 - i * 0.5]} material={mats.m}>
          <boxGeometry args={[W + 2 - i * 0.6, 0.4, 2]} />
        </mesh>
      ))}
      <mesh position={[0, 4.5, -2]} material={mats.m}>
        <boxGeometry args={[W, 9, 4]} />
      </mesh>
      <mesh position={[0, 3.6, 0.02]} material={mats.dark}>
        <planeGeometry args={[2.6, 5]} />
      </mesh>
      {Array.from({ length: 6 }, (_, i) => (
        <Column key={i} at={[-W / 2 + 0.8 + i * ((W - 1.6) / 5), 1.2, 1.2]} h={7} r={0.32} mat={mats.m} />
      ))}
      <mesh position={[0, 8.6, 1.2]} material={mats.m}>
        <boxGeometry args={[W + 0.4, 0.7, 1.4]} />
      </mesh>
      {/* pediment */}
      <mesh position={[0, 9.0, 1.2]} rotation={[0, 0, 0]} material={mats.m}>
        <cylinderGeometry args={[0.01, W * 0.62, 2.0, 3, 1, false, Math.PI / 2, Math.PI]} />
      </mesh>
      {era > 0.5 && (
        <mesh position={[0, 9.6, 2.0]} material={mats.dark}>
          <boxGeometry args={[0.08, 0.08, 0.08]} />
        </mesh>
      )}
    </group>
  );
};

/** The whole city street + plaza + temple. */
export const MarbleCity: React.FC<{ t: number; era: number }> = ({ t, era }) => {
  const mats = useMemo(
    () => ({
      ground: new THREE.MeshStandardMaterial({ map: pavingTex(), roughness: 0.9 }),
      hills: new THREE.MeshStandardMaterial({ color: "#b8a080", roughness: 1, flatShading: true }),
    }),
    [],
  );
  const old = era < 0.5;
  const awnOld: [string, string][] = [["#b8322a", "#f2e2c4"], ["#7a2a4a", "#f0dcc0"], ["#c8642a", "#f6e6c8"]];
  const awnNew: [string, string][] = [["#2a7a5a", "#f2ecd8"], ["#2a5a9a", "#f0e8d6"], ["#d8a030", "#f6ecd2"]];
  const awn = old ? awnOld : awnNew;
  const houses: { z: number; side: -1 | 1; w: number; h: number }[] = [];
  for (const side of [-1, 1] as const) {
    let z = 14;
    let i = 0;
    while (z > PLAZA_Z + 6) {
      const w = 4 + hash2(i, side) * 2.4;
      if (!(side === 1 && Math.abs(z - w / 2 - SHOP_Z) < 3.2)) houses.push({ z: z - w / 2, side, w, h: 3.6 + hash2(i, side + 3) * 2.2 });
      z -= w + 0.15;
      i++;
    }
  }
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -10]} material={mats.ground}>
        <planeGeometry args={[60, 120]} />
      </mesh>
      {houses.map((h, i) => (
        <MarbleHouse key={i} x={h.side * STREET_W} z={h.z} side={h.side} w={h.w} h={h.h} tone={i} era={era} seed={i + 3} awning={i % 2 === 0 ? awn[i % 3] : undefined} t={t} />
      ))}
      {/* plaza houses around the square */}
      {[-1, 1].map((side) =>
        [0, 1, 2].map((k) => (
          <MarbleHouse key={`p${side}${k}`} x={side * 10} z={PLAZA_Z + 4 - k * 5.2} side={side as -1 | 1} w={5} h={4.6 + k * 0.6} tone={k + 1} era={era} seed={20 + k + (side > 0 ? 5 : 0)} awning={k === 1 ? awn[(k + 2) % 3] : undefined} t={t} />
        )),
      )}
      <Idol3D at={IDOL_AT} era={era} t={t} />
      {old && (
        <>
          <Brazier at={[-2.4, 0, PLAZA_Z + 2.2]} t={t} seed={1} />
          <Brazier at={[2.4, 0, PLAZA_Z + 2.2]} t={t} seed={2} />
          <Banner at={[-4.6, 0, PLAZA_Z + 5]} color="#b8322a" t={t} seed={1} />
          <Banner at={[4.6, 0, PLAZA_Z + 5]} color="#b8322a" t={t} seed={2} />
          <Banner at={[-4.6, 0, PLAZA_Z - 5]} color="#7a2a4a" t={t} seed={3} />
          <Banner at={[4.6, 0, PLAZA_Z - 5]} color="#7a2a4a" t={t} seed={4} />
        </>
      )}
      {!old && (
        <>
          <Cypress at={[-4.4, 0, PLAZA_Z + 5]} t={t} seed={1} s={1.1} />
          <Cypress at={[4.4, 0, PLAZA_Z + 5]} t={t} seed={2} s={1.2} />
          <Cypress at={[-4.4, 0, PLAZA_Z - 5]} t={t} seed={3} />
          <Cypress at={[4.4, 0, PLAZA_Z - 5]} t={t} seed={4} s={0.9} />
          <Cypress at={[-3.4, 0, 9]} t={t} seed={5} s={0.8} />
          <Banner at={[-4.6, 0, 2]} color="#2a7a5a" t={t} seed={5} />
          <Banner at={[3.4, 0, 6]} color="#2a5a9a" t={t} seed={6} />
        </>
      )}
      <TempleFront era={era} />
      {/* hills beyond the city */}
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} position={[(i - 4) * 26, -2, -70 - (i % 3) * 12]} scale={[22, 14 + (i % 4) * 5, 14]} material={mats.hills}>
          <icosahedronGeometry args={[1, 1]} />
        </mesh>
      ))}
    </group>
  );
};

/** The money changer's / food seller's shop on the right side of the street. */
export const CoinShop: React.FC<{ t: number; era: number }> = ({ t, era }) => {
  const mats = useMemo(
    () => ({
      wall: new THREE.MeshStandardMaterial({ map: marbleTex("#e9dcc2", 31), roughness: 0.8 }),
      wood: new THREE.MeshStandardMaterial({ color: "#7a4a2a", roughness: 0.8 }),
      woodD: new THREE.MeshStandardMaterial({ color: "#4e2e1a", roughness: 0.85 }),
      brass: new THREE.MeshStandardMaterial({ color: "#c8a040", roughness: 0.35, metalness: 0.8 }),
      jar: new THREE.MeshStandardMaterial({ color: "#b8643a", roughness: 0.7 }),
      jar2: new THREE.MeshStandardMaterial({ color: "#3a6a8a", roughness: 0.5 }),
      bread: new THREE.MeshStandardMaterial({ color: "#d89a4a", roughness: 0.9 }),
      fruit: new THREE.MeshStandardMaterial({ color: "#c83a2a", roughness: 0.6 }),
      awn: new THREE.MeshStandardMaterial({ map: era < 0.5 ? awningTex("#b8322a", "#f2e2c4") : awningTex("#2a7a5a", "#f4ecd6"), side: THREE.DoubleSide, roughness: 0.9 }),
    }),
    [era],
  );
  const z = SHOP_Z;
  const x0 = SHOP_X;
  const D = 4;
  return (
    <group>
      {/* room: back wall, side walls, roof */}
      <mesh position={[x0 + D, 2, z]} material={mats.wall}>
        <boxGeometry args={[0.3, 4, 5.6]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[x0 + D / 2, 2, z + s * 2.8]} material={mats.wall}>
          <boxGeometry args={[D, 4, 0.3]} />
        </mesh>
      ))}
      <mesh position={[x0 + D / 2, 4.1, z]} material={mats.wall}>
        <boxGeometry args={[D + 0.4, 0.3, 6]} />
      </mesh>
      {/* counter */}
      <mesh position={[COUNTER_X + 0.35, COUNTER_TOP / 2, z]} material={mats.wood}>
        <boxGeometry args={[0.7, COUNTER_TOP, 3.2]} />
      </mesh>
      <mesh position={[COUNTER_X + 0.35, COUNTER_TOP + 0.03, z]} material={mats.woodD}>
        <boxGeometry args={[0.82, 0.06, 3.3]} />
      </mesh>
      {/* brass balance */}
      <group position={[COUNTER_X + 0.4, COUNTER_TOP + 0.06, z - 1.0]}>
        <mesh position={[0, 0.3, 0]} material={mats.brass}>
          <cylinderGeometry args={[0.015, 0.03, 0.6, 6]} />
        </mesh>
        <mesh position={[0, 0.6, 0]} rotation={[Math.sin(t * 1.3) * 0.06, 0, 0]} material={mats.brass}>
          <boxGeometry args={[0.02, 0.02, 0.6]} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[0, 0.38 + s * Math.sin(t * 1.3) * 0.018, s * 0.29]} material={mats.brass}>
            <cylinderGeometry args={[0.1, 0.08, 0.02, 12]} />
          </mesh>
        ))}
      </group>
      {/* coin tray + stacked coins */}
      <mesh position={[COUNTER_X + 0.45, COUNTER_TOP + 0.08, z + 1.0]} material={mats.woodD}>
        <boxGeometry args={[0.36, 0.05, 0.5]} />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[COUNTER_X + 0.42 + (i % 2) * 0.08, COUNTER_TOP + 0.12 + Math.floor(i / 2) * 0.012, z + 0.86 + i * 0.06]} material={mats.brass}>
          <cylinderGeometry args={[0.03, 0.03, 0.01, 12]} />
        </mesh>
      ))}
      {/* food on the counter: loaves + a fruit bowl */}
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[COUNTER_X + 0.3 + i * 0.12, COUNTER_TOP + 0.12, z - 0.35 + i * 0.05]} scale={[1, 0.55, 1.3]} material={mats.bread}>
          <sphereGeometry args={[0.13, 10, 8]} />
        </mesh>
      ))}
      {/* shelves with jars */}
      {[1.5, 2.4, 3.2].map((y, r) => (
        <group key={r}>
          <mesh position={[x0 + D - 0.35, y, z]} material={mats.woodD}>
            <boxGeometry args={[0.4, 0.06, 4.6]} />
          </mesh>
          {Array.from({ length: 7 }, (_, i) => (
            <mesh key={i} position={[x0 + D - 0.35, y + 0.2, z - 2 + i * 0.66]} material={(i + r) % 3 === 0 ? mats.jar2 : mats.jar}>
              <cylinderGeometry args={[0.1, 0.13, 0.36 - ((i + r) % 2) * 0.08, 10]} />
            </mesh>
          ))}
        </group>
      ))}
      {/* hanging oil lamp */}
      <mesh position={[x0 + 1.6, 3.3 + Math.sin(t * 1.2) * 0.02, z + Math.sin(t * 1.2) * 0.05]} material={mats.brass}>
        <sphereGeometry args={[0.12, 10, 8]} />
      </mesh>
      <pointLight position={[x0 + 1.6, 3.1, z]} intensity={1.6} distance={6} color="#ffc070" />
      {/* awning over the front */}
      <mesh position={[x0 - 0.75, 3.25, z]} rotation={[0, 0, 0.42 + Math.sin(t * 1.7) * 0.02]} material={mats.awn}>
        <planeGeometry args={[1.8, 5.4]} />
      </mesh>
    </group>
  );
};

/** A silver coin (small cylinder) lying flat or held up. */
export const Coin3D: React.FC<{ at: V3; rot?: V3; s?: number; shine?: number }> = ({ at, rot = [0, 0, 0], s = 1, shine = 0 }) => (
  <group position={at} rotation={rot} scale={s}>
    <mesh>
      <cylinderGeometry args={[0.028, 0.028, 0.004, 24]} />
      <meshStandardMaterial color="#d8dce0" metalness={0.9} roughness={0.25} emissive="#fff4d0" emissiveIntensity={shine} />
    </mesh>
  </group>
);

// ------------------------------------------------------------------ the mountain + cave (local coords, then x + CAVE_X)
export const CAVE_X = 300;
export const CAVE_MOUTH: V3 = [CAVE_X, 0, 0]; // centre of the mouth threshold
export const CAVE_DEPTH = 9;
export const MOUTH_W = 2.4; // half width
export const MOUTH_H = 3.4;
/** Where the sleepers lie (back of the chamber) and where the dog lies (just inside the mouth). */
export const SLEEP_Z = -6.6;
export const DOG_AT: V3 = [CAVE_X + 0.4, 0, -0.6];
/** The path up to the mouth: points (x local, z) from the valley to the threshold. */
// soft edges for the dirt path: opaque in the middle, fading out to both sides and at the ends (alphaMap reads green)
let softEdge: THREE.Texture | null = null;
function softEdgeTex(): THREE.Texture {
  if (softEdge) return softEdge;
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const g = c.getContext("2d")!;
  const img = g.createImageData(64, 64);
  for (let y = 0; y < 64; y++)
    for (let x = 0; x < 64; x++) {
      const ex = 1 - Math.abs(x / 31.5 - 1);
      const ey = 1 - Math.abs(y / 31.5 - 1);
      const a = Math.min(1, ex * 2.2) * Math.min(1, ey * 6) * (0.85 + 0.15 * Math.sin(x * 1.7 + y * 2.3));
      const v = Math.round(255 * Math.max(0, Math.min(1, a)));
      img.data.set([v, v, v, 255], (y * 64 + x) * 4);
    }
  g.putImageData(img, 0, 0);
  softEdge = new THREE.CanvasTexture(c);
  return softEdge;
}
export const PATH: [number, number][] = [
  [10, 34],
  [6, 24],
  [-2, 16],
  [-3, 9],
  [0, 3.5],
  [0, 0.5],
];
export const pathAt = (k: number): { at: V3; face: V3 } => {
  const n = PATH.length - 1;
  const f = Math.max(0, Math.min(0.9999, k)) * n;
  const i = Math.floor(f);
  const u = f - i;
  const [x0, z0] = PATH[i];
  const [x1, z1] = PATH[i + 1];
  const dx = x1 - x0;
  const dz = z1 - z0;
  const l = Math.hypot(dx, dz) || 1;
  return { at: [CAVE_X + x0 + dx * u, 0, z0 + dz * u], face: [dx / l, 0, dz / l] };
};

const Boulder: React.FC<{ at: V3; s: V3; mat: THREE.Material; rot?: number }> = ({ at, s, mat, rot = 0 }) => (
  <mesh position={at} scale={s} rotation={[rot, rot * 1.7, rot * 0.6]} material={mat}>
    <dodecahedronGeometry args={[1, 0]} />
  </mesh>
);

export const CaveSet: React.FC<{ t: number; day?: number; vines?: number; snow?: number; green?: number; inside?: number }> = ({ t, day = 0.3, vines = 0, snow = 0, green = 0, inside = 0 }) => {
  const mats = useMemo(
    () => ({
      cliff: new THREE.MeshStandardMaterial({ map: rockTex("#a49682", 5, [8, 6]), roughness: 0.95, flatShading: true }),
      rock: new THREE.MeshStandardMaterial({ map: rockTex("#8e8070", 8, [2, 2]), roughness: 0.95, flatShading: true }),
      inner: new THREE.MeshStandardMaterial({ map: rockTex("#8a7a68", 12, [3, 2]), roughness: 1, side: THREE.DoubleSide }),
      floor: new THREE.MeshStandardMaterial({ map: rockTex("#a08a6c", 14, [4, 4]), roughness: 1 }),
      ground: new THREE.MeshStandardMaterial({ map: rockTex("#b8a284", 17, [30, 30]), roughness: 1 }),
      path: new THREE.MeshStandardMaterial({ color: "#c8a87c", roughness: 1, alphaMap: softEdgeTex(), transparent: true, depthWrite: false }),
      ivy: new THREE.MeshStandardMaterial({ color: "#3e6a34", roughness: 0.9, side: THREE.DoubleSide }),
      far: new THREE.MeshStandardMaterial({ color: "#8a7a90", roughness: 1, flatShading: true }),
    }),
    [],
  );
  mats.ground.color.set(lerpC(lerpC("#ffffff", "#cfe0a0", green), "#f4f6fa", snow));
  mats.cliff.color.set(lerpC("#ffffff", "#f0f2f6", snow * 0.6));
  const W = MOUTH_W;
  const H = MOUTH_H;
  // sun patch on the floor: day 0 = sunrise (enters from the right, x+), 0.5 = noon (outside only), 1 = sunset (left)
  const sx = (0.5 - day) * 2; // +1 .. -1
  const patchX = sx * (W + 0.6);
  const patchZ = -0.8 - (1 - Math.abs(sx)) * 0.4;
  const patchO = 0.42 * Math.min(1, Math.abs(sx) * 2.5) * (1 - snow * 0.3);
  return (
    <group position={[CAVE_X, 0, 0]}>
      {/* valley floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 30]} material={mats.ground}>
        <planeGeometry args={[220, 160]} />
      </mesh>
      {PATH.slice(0, -1).map(([x0, z0], i) => {
        const [x1, z1] = PATH[i + 1];
        const l = Math.hypot(x1 - x0, z1 - z0);
        return (
          <mesh key={i} position={[(x0 + x1) / 2, 0.005, (z0 + z1) / 2]} rotation={[-Math.PI / 2, 0, Math.atan2(x1 - x0, z1 - z0)]} material={mats.path}>
            <planeGeometry args={[1.6, l + 1]} />
          </mesh>
        );
      })}
      {/* the mountain: solid everywhere except the chamber (x ±(W+1.5), z 0..-CAVE_DEPTH, y < 4.4) and the mouth */}
      {[-1, 1].map((sd) => (
        <group key={sd}>
          <mesh position={[sd * (W + 1.5 + 10.25), 13, -(CAVE_DEPTH + 0.3) / 2]} material={mats.cliff}>
            <boxGeometry args={[20.5, 26, CAVE_DEPTH + 0.3]} />
          </mesh>
          <mesh position={[sd * (W + 0.75), 13, -0.6]} material={mats.cliff}>
            <boxGeometry args={[1.5, 26, 1.2]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, H + (26 - H) / 2, -0.6]} material={mats.cliff}>
        <boxGeometry args={[W * 2, 26 - H, 1.2]} />
      </mesh>
      <mesh position={[0, 4.4 + 10.8, -(CAVE_DEPTH + 1.2) / 2]} material={mats.cliff}>
        <boxGeometry args={[(W + 1.5) * 2, 21.6, CAVE_DEPTH - 1.2]} />
      </mesh>
      <mesh position={[0, 13, -CAVE_DEPTH - 0.3 - 15]} material={mats.cliff}>
        <boxGeometry args={[48, 26, 30]} />
      </mesh>
      {/* the mountain above and around */}
      {Array.from({ length: 12 }, (_, i) => (
        <Boulder key={i} at={[(i - 5.5) * 6 + hash2(i, 1) * 3, 22 + hash2(i, 2) * 10, -10 - hash2(i, 3) * 8]} s={[7 + hash2(i, 4) * 4, 8 + hash2(i, 5) * 6, 7]} mat={mats.cliff} rot={hash2(i, 6)} />
      ))}
      {/* jagged rocks around the mouth (break the box edges) */}
      {[
        [-W - 0.3, 0.8, 0.4, 1.0, 1.1, 0.8],
        [W + 0.3, 1.0, 0.35, 0.9, 1.3, 0.8],
        [-W - 0.1, 2.6, 0.3, 0.8, 0.9, 0.7],
        [W + 0.2, 2.9, 0.3, 0.9, 0.8, 0.7],
        [-1.2, H + 0.2, 0.3, 1.1, 0.6, 0.7],
        [1.0, H + 0.3, 0.3, 1.2, 0.7, 0.7],
        [0, H + 0.6, 0.4, 1.0, 0.6, 0.6],
        [-5, 1.2, 0.8, 1.6, 1.4, 1.2],
        [5.5, 1.0, 0.9, 1.8, 1.2, 1.2],
      ].map(([x, y, z, a, b, c], i) => (
        <Boulder key={`m${i}`} at={[x, y, z]} s={[a, b, c]} mat={mats.rock} rot={i * 0.7} />
      ))}
      {/* valley rocks + junipers along the path */}
      {Array.from({ length: 22 }, (_, i) => {
        const x = (hash2(i, 11) - 0.5) * 50;
        const z = 4 + hash2(i, 12) * 40;
        if (Math.abs(x - 2) < 4 && z < 30) return null;
        return <Boulder key={`v${i}`} at={[x, 0.3, z]} s={[0.6 + hash2(i, 13) * 1.4, 0.4 + hash2(i, 14) * 0.9, 0.6 + hash2(i, 15) * 1.2]} mat={mats.rock} rot={i} />;
      })}
      {[
        [-6, 6],
        [7, 9],
        [-8, 15],
        [9, 18],
        [-5, 26],
        [14, 30],
        [-12, 34],
        [4, 40],
      ].map(([x, z], i) => (
        <Cypress key={`c${i}`} at={[x, 0, z]} s={0.8 + hash2(i, 3) * 0.6} t={t} seed={i} color={lerpC("#4a5a34", "#e8eef4", snow * 0.7)} />
      ))}
      {/* far ridges */}
      {Array.from({ length: 8 }, (_, i) => (
        <mesh key={`r${i}`} position={[(i - 3.5) * 40, -6, 130 + (i % 2) * 20]} scale={[30, 26 + (i % 3) * 10, 16]} material={mats.far}>
          <icosahedronGeometry args={[1, 1]} />
        </mesh>
      ))}
      {/* chamber inside: floor, back, sides, ceiling */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, -CAVE_DEPTH / 2]} material={mats.floor}>
        <planeGeometry args={[W * 2 + 3, CAVE_DEPTH]} />
      </mesh>
      <mesh position={[0, 2.2, -CAVE_DEPTH]} material={mats.inner}>
        <planeGeometry args={[W * 2 + 3, 4.6]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (W + 1.5), 2.2, -CAVE_DEPTH / 2]} rotation={[0, (-s * Math.PI) / 2, 0]} material={mats.inner}>
          <planeGeometry args={[CAVE_DEPTH, 4.6]} />
        </mesh>
      ))}
      <mesh position={[0, 4.3, -CAVE_DEPTH / 2]} rotation={[Math.PI / 2, 0, 0]} material={mats.inner}>
        <planeGeometry args={[W * 2 + 3, CAVE_DEPTH]} />
      </mesh>
      {/* rock lumps inside along the walls */}
      {Array.from({ length: 10 }, (_, i) => {
        const s = i % 2 ? 1 : -1;
        return <Boulder key={`in${i}`} at={[s * (W + 1.0), 0.3 + hash2(i, 2) * 0.6, -1.8 - (i >> 1) * 1.5]} s={[0.7, 0.6 + hash2(i, 3) * 0.5, 0.8]} mat={mats.inner} rot={i} />;
      })}
      <Boulder at={[-W - 0.6, 3.8, -4]} s={[1.2, 0.7, 1.4]} mat={mats.inner} rot={2} />
      <Boulder at={[W + 0.4, 3.9, -6.5]} s={[1.0, 0.6, 1.2]} mat={mats.inner} rot={3} />
      {/* the sun patch + its beam (18:17: it never reaches the sleepers at the back) */}
      {patchO > 0.01 && (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[patchX, 0.01, patchZ]} scale={[1.5, 0.6, 1]}>
            <circleGeometry args={[1.0, 24]} />
            <meshBasicMaterial color="#ffd98a" alphaMap={softEdgeTex()} transparent opacity={patchO} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          <mesh position={[(patchX + sx * 4) / 2, 1.8, patchZ + 0.6]} rotation={[0, 0, Math.atan2(3.6, sx * 4)]}>
            <planeGeometry args={[4.2, 1.1]} />
            <meshBasicMaterial color="#ffe0a0" transparent opacity={patchO * 0.22} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
          <pointLight position={[patchX, 0.6, patchZ]} intensity={inside ? 6 * patchO : 0} distance={5} color="#ffd890" />
        </>
      )}
      {/* soft cool light inside so the faces read */}
      <pointLight position={[0, 2.8, -4.0]} intensity={inside ? 9 : 1.5} distance={14} color="#a8d0c8" />
      <pointLight position={[0, 1.6, -0.6]} intensity={inside ? 5 : 0} distance={8} color="#ffe0b0" />
      {/* the dark of the chamber seen from outside: a soft shadow plane just inside the mouth */}
      {!inside && (
        <mesh position={[0, H / 2, -1.2]}>
          <planeGeometry args={[W * 2, H]} />
          <meshBasicMaterial color="#1a1410" transparent opacity={0.7} depthWrite={false} />
        </mesh>
      )}
      {/* ivy creeping over the mouth (time passing) */}
      {vines > 0.01 &&
        Array.from({ length: 26 }, (_, i) => {
          const a = (i / 25) * Math.PI;
          const k = cl(vines * 1.6 - (i % 7) / 10);
          if (k <= 0) return null;
          const x = -Math.cos(a) * (W + 0.15);
          const y = Math.min(H + 0.1, Math.sin(a) * H * 1.15);
          return (
            <mesh key={`iv${i}`} position={[x, y - k * 0.6, 0.12]} scale={[0.35 + k * 0.4, 0.2 + k * 1.1, 1]} rotation={[0, 0, Math.sin(t * 1.4 + i) * 0.05]} material={mats.ivy}>
              <circleGeometry args={[0.5, 7]} />
            </mesh>
          );
        })}
    </group>
  );
};
