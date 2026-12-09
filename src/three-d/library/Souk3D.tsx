// Hybrid 3D set: a sunny afternoon spice souk (built for muflis-kaun, reusable for any old-town DAY market story).
// Street along z (fronts at x = ±SOUK_W), sun from the right-front so canopies throw striped shade on the ground.
//  - SoukHouse: two-storey plaster house (ochre / cream / terracotta / pale rose), wooden beam ends, shuttered windows,
//    a carved wooden balcony on some, a hanging carpet on others.
//  - SoukStall: a table under a striped canopy: spice cones (red chilli, saffron, turmeric, green henna, brown cumin),
//    baskets, brass pots, cloth bolts; canopy cloth breathes in the wind.
//  - SoukSet: both rows + overhead cloth strips across the street + a small masjid arch gate (left) + the far city gate
//    with two palms + pigeons on the roofs; day sky + sun.
// All motion comes from `t` (seconds).

import React, { useMemo } from "react";
import * as THREE from "three";
import { canvasTex, hash2, type V3 } from "./World3D";
import { GardenSky, Palm } from "./Baagh3D";
import { Dome3D } from "./Palace3D";

export const SOUK_W = 3.4; // half width of the street
export const SOUK_MASJID: V3 = [-SOUK_W, 0, -2.5]; // threshold of the masjid arch on the left
export const SOUK_SKY = { top: "#2a6fd0", mid: "#8cc4f2", low: "#fff0d2" };

const plasterTex = (base: string, seed: number) =>
  canvasTex(
    256,
    256,
    (c) => {
      c.fillStyle = base;
      c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 900; i++) {
        const v = hash2(i + seed, 3.1);
        c.fillStyle = `rgba(${v > 0.5 ? "255,250,235" : "90,60,40"},${0.03 + hash2(i, seed) * 0.06})`;
        c.beginPath();
        c.arc(hash2(i, 1 + seed) * 256, hash2(i, 2 + seed) * 256, 2 + hash2(i, 5) * 9, 0, Math.PI * 2);
        c.fill();
      }
      // a few cracks and the damp line near the ground
      c.strokeStyle = "rgba(80,50,30,0.25)";
      c.lineWidth = 1.5;
      for (let k = 0; k < 4; k++) {
        let x = hash2(k, seed) * 256;
        let y = hash2(k, seed + 4) * 200;
        c.beginPath();
        c.moveTo(x, y);
        for (let s = 0; s < 6; s++) {
          x += (hash2(k * 7 + s, seed) - 0.5) * 20;
          y += 8 + hash2(s, k) * 10;
          c.lineTo(x, y);
        }
        c.stroke();
      }
      const g = c.createLinearGradient(0, 210, 0, 256);
      g.addColorStop(0, "rgba(90,60,40,0)");
      g.addColorStop(1, "rgba(90,60,40,0.25)");
      c.fillStyle = g;
      c.fillRect(0, 210, 256, 46);
    },
    [1, 1],
  );

const groundTex = () =>
  canvasTex(
    512,
    512,
    (c) => {
      c.fillStyle = "#c9a878";
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 2600; i++) {
        c.fillStyle = `hsla(${28 + hash2(i, 1) * 12}, ${25 + hash2(i, 2) * 20}%, ${48 + hash2(i, 3) * 25}%, 0.5)`;
        c.fillRect(hash2(i, 4) * 512, hash2(i, 5) * 512, 2 + hash2(i, 6) * 5, 2 + hash2(i, 7) * 3);
      }
      // worn cobbles down the middle
      for (let r = 0; r < 16; r++)
        for (let k = 0; k < 8; k++) {
          const x = 128 + k * 32 + (r % 2) * 16 + (hash2(r, k) - 0.5) * 6;
          const y = r * 32 + (hash2(k, r) - 0.5) * 6;
          c.fillStyle = `rgba(150,120,90,${0.25 + hash2(r * 3, k) * 0.2})`;
          c.beginPath();
          c.ellipse(x, y, 13, 11, 0, 0, Math.PI * 2);
          c.fill();
        }
    },
    [2, 14],
  );

const stripes = (a: string, b: string, n = 8) =>
  canvasTex(128, 32, (c) => {
    for (let i = 0; i < n; i++) {
      c.fillStyle = i % 2 ? a : b;
      c.fillRect((i * 128) / n, 0, 128 / n, 32);
    }
    c.fillStyle = "rgba(0,0,0,0.12)";
    c.fillRect(0, 28, 128, 4);
  });

const carpetTex = (seed: number) =>
  canvasTex(64, 128, (c) => {
    const cols = ["#8a1f22", "#1f3f7a", "#c98a2a", "#efe2c4", "#2a5a3a"];
    c.fillStyle = cols[seed % 2];
    c.fillRect(0, 0, 64, 128);
    c.strokeStyle = cols[2 + (seed % 2)];
    c.lineWidth = 5;
    c.strokeRect(5, 5, 54, 118);
    for (let k = 0; k < 4; k++) {
      c.fillStyle = cols[(seed + k + 2) % 5];
      c.beginPath();
      c.moveTo(32, 18 + k * 26);
      c.lineTo(48, 31 + k * 26);
      c.lineTo(32, 44 + k * 26);
      c.lineTo(16, 31 + k * 26);
      c.closePath();
      c.fill();
    }
  });

const TONES = ["#d9a86a", "#ead8b4", "#c87a52", "#e2b9a4", "#d4b47c", "#e8cfa0"];

/** A two-storey plaster house front on one side of the street (side -1 = left, faces +x). */
export const SoukHouse: React.FC<{ z: number; side: -1 | 1; w?: number; h?: number; tone?: number; seed?: number; balcony?: boolean; carpet?: boolean }> = ({
  z,
  side,
  w = 5,
  h = 6,
  tone = 0,
  seed = 0,
  balcony,
  carpet,
}) => {
  const tex = useMemo(() => plasterTex(TONES[tone % TONES.length], seed), [tone, seed]);
  const rug = useMemo(() => (carpet ? carpetTex(seed) : null), [carpet, seed]);
  const D = 6;
  const fx = side * SOUK_W; // front plane x
  const out = -side; // direction into the street
  return (
    <group>
      <mesh position={[fx + side * (D / 2), h / 2, z]} castShadow receiveShadow>
        <boxGeometry args={[D, h, w]} />
        <meshStandardMaterial map={tex} roughness={0.95} />
      </mesh>
      {/* parapet lip */}
      <mesh position={[fx + side * (D / 2), h + 0.12, z]} castShadow>
        <boxGeometry args={[D + 0.2, 0.24, w + 0.1]} />
        <meshStandardMaterial color={new THREE.Color(TONES[tone % TONES.length]).multiplyScalar(0.85)} roughness={1} />
      </mesh>
      {/* ground floor: a deep dark shop opening with a wooden lintel */}
      <mesh position={[fx + out * 0.02, 1.25, z]}>
        <boxGeometry args={[0.05, 2.5, w * 0.62]} />
        <meshStandardMaterial color="#2a1a12" roughness={1} />
      </mesh>
      <mesh position={[fx + out * 0.08, 2.55, z]} castShadow>
        <boxGeometry args={[0.16, 0.18, w * 0.7]} />
        <meshStandardMaterial color="#6a4226" roughness={0.9} />
      </mesh>
      {/* upper windows with blue / green shutters */}
      {[-1, 1].map((k) => (
        <group key={k} position={[fx + out * 0.03, 4.0, z + k * w * 0.24]}>
          <mesh>
            <boxGeometry args={[0.05, 1.0, 0.7]} />
            <meshStandardMaterial color="#1e1612" roughness={1} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[out * 0.06, 0, s * 0.52]} rotation={[0, s * out * 0.5, 0]}>
              <boxGeometry args={[0.04, 1.0, 0.35]} />
              <meshStandardMaterial color={hash2(seed, k) > 0.5 ? "#2a6a8a" : "#3a7a4a"} roughness={0.8} />
            </mesh>
          ))}
        </group>
      ))}
      {/* beam ends sticking out under the roof */}
      {Array.from({ length: Math.round(w / 0.8) }, (_, i) => (
        <mesh key={i} position={[fx + out * 0.25, h - 0.45, z - w / 2 + 0.4 + i * 0.8]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.07, 0.07, 0.5, 6]} />
          <meshStandardMaterial color="#5a3a22" roughness={1} />
        </mesh>
      ))}
      {balcony && (
        <group position={[fx + out * 0.5, 3.4, z]}>
          <mesh castShadow>
            <boxGeometry args={[1.0, 0.12, w * 0.55]} />
            <meshStandardMaterial color="#6a4226" roughness={0.9} />
          </mesh>
          <mesh position={[out * 0.45, 0.85, 0]} castShadow>
            <boxGeometry args={[0.08, 1.6, w * 0.55]} />
            <meshStandardMaterial color="#7a5030" roughness={0.9} />
          </mesh>
          <mesh position={[0, 1.7, 0]} castShadow>
            <boxGeometry args={[1.05, 0.1, w * 0.58]} />
            <meshStandardMaterial color="#5a3a22" roughness={0.9} />
          </mesh>
        </group>
      )}
      {rug && (
        <mesh position={[fx + out * 0.06, 4.0, z]} rotation={[0, side < 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
          <planeGeometry args={[1.1, 2.0]} />
          <meshStandardMaterial map={rug} roughness={1} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
};

const SPICES = ["#b8281e", "#e8a020", "#d8b81e", "#4a7a2a", "#7a4a26", "#c8501e"];

/** A market stall: table + spice cones / pots / cloth under a striped canopy. `kind` changes the goods. */
export const SoukStall: React.FC<{ z: number; side: -1 | 1; t: number; kind?: "spice" | "brass" | "cloth" | "fruit"; cols?: [string, string]; seed?: number }> = ({
  z,
  side,
  t,
  kind = "spice",
  cols = ["#efe2c4", "#b8322a"],
  seed = 0,
}) => {
  const tex = useMemo(() => stripes(cols[0], cols[1]), [cols]);
  const x = side * (SOUK_W - 0.75);
  const sway = Math.sin(t * 1.3 + seed) * 0.025;
  return (
    <group position={[x, 0, z]}>
      {/* table */}
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.9, 0.84, 2.2]} />
        <meshStandardMaterial color="#7a5232" roughness={0.9} />
      </mesh>
      {/* goods */}
      {kind === "spice" &&
        Array.from({ length: 6 }, (_, i) => (
          <group key={i} position={[(i % 2) * 0.36 - 0.18, 0.84, -0.8 + Math.floor(i / 2) * 0.8]}>
            <mesh position={[0, 0.06, 0]}>
              <cylinderGeometry args={[0.2, 0.2, 0.12, 14]} />
              <meshStandardMaterial color="#a8824a" roughness={1} />
            </mesh>
            <mesh position={[0, 0.25, 0]} castShadow>
              <coneGeometry args={[0.19, 0.3, 14]} />
              <meshStandardMaterial color={SPICES[(i + seed) % SPICES.length]} roughness={1} />
            </mesh>
          </group>
        ))}
      {kind === "brass" &&
        Array.from({ length: 5 }, (_, i) => (
          <mesh key={i} position={[(i % 2) * 0.3 - 0.15, 1.02 + (i % 3) * 0.04, -0.85 + i * 0.42]} castShadow>
            <sphereGeometry args={[0.17 + (i % 3) * 0.04, 16, 12]} />
            <meshStandardMaterial color="#d8a838" metalness={0.85} roughness={0.25} />
          </mesh>
        ))}
      {kind === "cloth" &&
        Array.from({ length: 5 }, (_, i) => (
          <mesh key={i} position={[0, 0.95 + (i % 2) * 0.05, -0.85 + i * 0.42]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.13, 0.13, 0.8, 12]} />
            <meshStandardMaterial color={["#2a4a9a", "#9a2a5a", "#e8c040", "#2a7a5a", "#e8e0d0"][(i + seed) % 5]} roughness={0.9} />
          </mesh>
        ))}
      {kind === "fruit" &&
        Array.from({ length: 4 }, (_, i) => (
          <group key={i} position={[0, 0.84, -0.8 + i * 0.53]}>
            <mesh position={[0, 0.12, 0]}>
              <cylinderGeometry args={[0.24, 0.18, 0.24, 12, 1, true]} />
              <meshStandardMaterial color="#b88a4a" roughness={1} side={THREE.DoubleSide} />
            </mesh>
            {Array.from({ length: 5 }, (_, j) => (
              <mesh key={j} position={[Math.cos(j * 1.3) * 0.1, 0.24 + (j % 2) * 0.06, Math.sin(j * 1.3) * 0.1]}>
                <sphereGeometry args={[0.07, 10, 8]} />
                <meshStandardMaterial color={["#e85a1e", "#c8281e", "#6a1a3a", "#e8c030"][(i + seed) % 4]} roughness={0.6} />
              </mesh>
            ))}
          </group>
        ))}
      {/* poles + striped canopy sloping down to the street */}
      {[-1.1, 1.1].map((dz) => (
        <mesh key={dz} position={[-side * 0.6, 1.1, dz]} castShadow>
          <cylinderGeometry args={[0.035, 0.035, 2.2, 6]} />
          <meshStandardMaterial color="#5a3a22" roughness={1} />
        </mesh>
      ))}
      <mesh position={[side * 0.1, 2.38 + sway, 0]} rotation={[0, 0, side * 0.32 + sway]} castShadow receiveShadow>
        <boxGeometry args={[1.7, 0.03, 2.5]} />
        <meshStandardMaterial map={tex} roughness={0.95} side={THREE.DoubleSide} />
      </mesh>
      {/* sacks on the ground */}
      {[-0.7, 0.75].map((dz, i) => (
        <mesh key={dz} position={[-side * 0.65, 0.28, dz]} scale={[1, 1.3, 1]} castShadow>
          <sphereGeometry args={[0.24, 12, 10]} />
          <meshStandardMaterial color={i ? "#c8b088" : "#b89a6a"} roughness={1} />
        </mesh>
      ))}
    </group>
  );
};

/** A small masjid gate in the left row: pointed arch door, dome and a slim minaret behind. */
export const SoukMasjid: React.FC<{ z: number }> = ({ z }) => {
  const tex = useMemo(() => plasterTex("#f2ead8", 77), []);
  const arch = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.9, 0);
    s.lineTo(-0.9, 2.2);
    s.quadraticCurveTo(-0.9, 3.0, 0, 3.4);
    s.quadraticCurveTo(0.9, 3.0, 0.9, 2.2);
    s.lineTo(0.9, 0);
    s.closePath();
    return new THREE.ShapeGeometry(s, 16);
  }, []);
  const x = -SOUK_W;
  return (
    <group>
      <mesh position={[x - 3.5, 3.6, z]} castShadow receiveShadow>
        <boxGeometry args={[7, 7.2, 6]} />
        <meshStandardMaterial map={tex} roughness={0.9} />
      </mesh>
      {/* framed arch: green tile frame + dark doorway */}
      <mesh geometry={arch} position={[x + 0.02, 0, z]} rotation={[0, Math.PI / 2, 0]} scale={1.18}>
        <meshStandardMaterial color="#1f6a5a" roughness={0.7} />
      </mesh>
      <mesh geometry={arch} position={[x + 0.04, 0, z]} rotation={[0, Math.PI / 2, 0]}>
        <meshStandardMaterial color="#2a1c12" roughness={1} />
      </mesh>
      {[0.25, 0.5].map((y, i) => (
        <mesh key={y} position={[x + 0.25 - i * 0.25, y / 2, z]} receiveShadow>
          <boxGeometry args={[0.5 + i * 0.5, y, 2.6]} />
          <meshStandardMaterial color="#e8dcc4" roughness={1} />
        </mesh>
      ))}
      <Dome3D at={[x - 3.5, 7.2, z]} r={2.4} />
      <mesh position={[x - 6.2, 6, z + 2.4]} castShadow>
        <cylinderGeometry args={[0.45, 0.55, 12, 12]} />
        <meshStandardMaterial map={tex} roughness={0.9} />
      </mesh>
      <mesh position={[x - 6.2, 10.4, z + 2.4]}>
        <cylinderGeometry args={[0.8, 0.8, 0.3, 14]} />
        <meshStandardMaterial color="#1f6a5a" roughness={0.7} />
      </mesh>
      <mesh position={[x - 6.2, 12.6, z + 2.4]} castShadow>
        <coneGeometry args={[0.5, 1.6, 12]} />
        <meshStandardMaterial color="#1f6a5a" roughness={0.6} />
      </mesh>
    </group>
  );
};

/** The whole day souk: houses, stalls, overhead cloths, masjid, far gate with palms, sky, sun. */
export const SoukSet: React.FC<{ t: number; sun?: number }> = ({ t, sun = 1 }) => {
  const ground = useMemo(groundTex, []);
  const cloths = useMemo(() => ["#c8322a", "#e8b030", "#2a5a9a", "#e86a2a", "#2a7a5a", "#9a2a6a"].map((c) => stripes("#f4ead2", c, 6)), []);
  const L: [number, number, number, boolean, boolean][] = [
    [8, 6.2, 1, false, true],
    [3, 5.4, 2, true, false],
    [-9, 6.8, 3, false, true],
    [-14, 5.6, 4, true, false],
    [-19, 6.4, 5, false, false],
    [-24, 5.8, 0, true, true],
  ];
  const R: [number, number, number, boolean, boolean][] = [
    [8.5, 5.8, 3, true, false],
    [3.5, 6.6, 0, false, true],
    [-1.5, 5.2, 4, false, false],
    [-6.5, 6.4, 2, true, false],
    [-11.5, 5.6, 5, false, true],
    [-16.5, 6.8, 1, false, false],
    [-21.5, 5.4, 3, true, true],
  ];
  return (
    <>
      <GardenSky cols={SOUK_SKY} sun={[0.6, 0.45, 0.65]} sunPower={0.8} />
      <directionalLight
        position={[18, 22, 12]}
        intensity={2.6 * sun}
        color="#fff0d4"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
        shadow-camera-far={80}
        shadow-bias={-0.0004}
      />
      <hemisphereLight args={["#cfe6ff", "#a07a50", 0.85]} />
      <ambientLight intensity={0.18} color="#ffe8c8" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -8]} receiveShadow>
        <planeGeometry args={[40, 80]} />
        <meshStandardMaterial map={ground} roughness={1} />
      </mesh>
      {L.map(([z, h, tone, b, c], i) => (
        <SoukHouse key={`L${i}`} z={z} side={-1} h={h} tone={tone} seed={i} balcony={b} carpet={c} />
      ))}
      {R.map(([z, h, tone, b, c], i) => (
        <SoukHouse key={`R${i}`} z={z} side={1} h={h} tone={tone} seed={i + 11} balcony={b} carpet={c} />
      ))}
      <SoukMasjid z={-2.5} />
      <SoukStall z={6.4} side={-1} t={t} kind="spice" seed={0} />
      <SoukStall z={-7.5} side={-1} t={t} kind="cloth" cols={["#f4ead2", "#2a5a9a"]} seed={1} />
      <SoukStall z={-15} side={-1} t={t} kind="brass" cols={["#f4ead2", "#2a7a5a"]} seed={2} />
      <SoukStall z={9.5} side={1} t={t} kind="fruit" cols={["#f4ead2", "#e8b030"]} seed={3} />
      <SoukStall z={0.2} side={1} t={t} kind="spice" cols={["#f4ead2", "#c8501e"]} seed={4} />
      <SoukStall z={-5.2} side={1} t={t} kind="brass" seed={5} />
      <SoukStall z={-12} side={1} t={t} kind="spice" cols={["#f4ead2", "#9a2a6a"]} seed={6} />
      <SoukStall z={-19} side={1} t={t} kind="cloth" cols={["#f4ead2", "#e86a2a"]} seed={7} />
      {/* cloth strips across the street, breathing in the wind */}
      {cloths.map((tex, i) => {
        const z = 4 - i * 4.6;
        const w = Math.sin(t * 1.1 + i) * 0.06;
        return (
          <mesh key={i} position={[0, 5.2 + (i % 2) * 0.5, z]} rotation={[w, 0, 0.03 * Math.sin(i)]} castShadow>
            <boxGeometry args={[SOUK_W * 2, 0.02, 1.1]} />
            <meshStandardMaterial map={tex} roughness={1} side={THREE.DoubleSide} transparent opacity={0.95} />
          </mesh>
        );
      })}
      {/* far city gate + two palms + distant hills */}
      <group position={[0, 0, -30]}>
        {[-3.2, 3.2].map((x) => (
          <mesh key={x} position={[x, 4, 0]} castShadow>
            <boxGeometry args={[2.4, 8, 2.4]} />
            <meshStandardMaterial color="#d4a870" roughness={1} />
          </mesh>
        ))}
        <mesh position={[0, 7.2, 0]} castShadow>
          <boxGeometry args={[4.2, 1.6, 2.2]} />
          <meshStandardMaterial color="#c89a62" roughness={1} />
        </mesh>
      </group>
      <Palm x={-6} z={-33} s={1.3} lean={0.4} t={t} />
      <Palm x={6.5} z={-34} s={1.2} lean={-0.5} t={t} />
      {[-60, -10, 45].map((x, i) => (
        <mesh key={x} position={[x, -8, -140 - i * 12]} scale={[55, 24 + i * 5, 30]}>
          <sphereGeometry args={[1, 16, 8]} />
          <meshStandardMaterial color="#c8a888" roughness={1} />
        </mesh>
      ))}
    </>
  );
};
