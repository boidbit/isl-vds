// Hybrid 3D sets for ek-dubki (Sahih Muslim 2807), tasawwur (imagination). Three places, drawn one at a time:
//  - FeastHall: the rich man's life (hook): a crimson + gold feast hall in afternoon sun, tall arched windows with
//    light shafts, a long low table of gold platters, fruit and goblets, cushions, hanging brass lamps, incense.
//  - RainHut: the poor man's life: a leaking mud hut on a grey rainy morning, one cold window light, a straw mat,
//    an empty clay bowl under a drip, a puddle.
//  - The plain of Qiyamat (SaltPlain + DubkiSky): a white cracked salt flat to the horizon under a black-indigo sky
//    with a huge pale sun brought near, far rows of waiting people, a red rift glowing at the left edge (x < 0) and
//    a gold-white rift at the right edge (x > 0). The Fire and Jannat are NEVER shown: only their light, embers /
//    petals and the column of light (`DipColumn`) that closes over a man for one second.
// Nothing depicts Allah, angels or any Prophet. All motion from `t` (seconds); random is seeded (hash2).

import React, { useMemo } from "react";
import * as THREE from "three";
import { canvasTex, hash2, type V3 } from "./World3D";
import { GardenSky } from "./Baagh3D";

export const FIRE_X = -8; // the red rift runs along z at this x
export const JANNAT_X = 8; // the gold rift
const mixC = (a: string, b: string, k: number) => new THREE.Color(a).lerp(new THREE.Color(b), Math.max(0, Math.min(1, k))).getStyle();
const hot = (c: string, k: number) => new THREE.Color(c).multiplyScalar(k);

// ------------------------------------------------------------------ the plain of Qiyamat
export const DubkiSky: React.FC<{ warm?: number }> = ({ warm = 0 }) => (
  <>
    <GardenSky cols={{ top: mixC("#05060f", "#0c1030", warm), mid: mixC("#1a1838", "#2a2450", warm), low: mixC("#b8a8b4", "#f0dcc0", warm) }} sun={[0, 0.06, -1]} sunPower={0.9} />
    <hemisphereLight args={["#c8c8f0", "#4a4440", 0.7]} />
    <ambientLight intensity={0.15} color="#f4f0ff" />
    {/* the near sun ahead, low and pale */}
    <directionalLight position={[0, 40, -200]} intensity={1.1} color="#fff2d8" />
    <directionalLight position={[10, 30, 60]} intensity={0.45} color="#b8bce8" />
  </>
);

/** The huge pale sun "brought near", low over the horizon ahead (-z), with a halo. */
export const NearSun: React.FC<{ t: number }> = ({ t }) => {
  const halo = useMemo(
    () =>
      canvasTex(256, 256, (c) => {
        const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
        g.addColorStop(0, "rgba(255,250,235,1)");
        g.addColorStop(0.35, "rgba(255,236,200,0.55)");
        g.addColorStop(0.7, "rgba(255,210,170,0.12)");
        g.addColorStop(1, "rgba(255,200,160,0)");
        c.fillStyle = g;
        c.fillRect(0, 0, 256, 256);
      }),
    [],
  );
  const p = 1 + 0.02 * Math.sin(t * 0.8);
  return (
    <group position={[0, 70, -700]}>
      <mesh scale={[p, p, 1]}>
        <circleGeometry args={[95, 64]} />
        <meshBasicMaterial color={hot("#fff6e4", 1.6)} toneMapped={false} fog={false} />
      </mesh>
      <mesh position={[0, 0, -1]} scale={[p, p, 1]}>
        <planeGeometry args={[620, 620]} />
        <meshBasicMaterial map={halo} transparent depthWrite={false} blending={THREE.AdditiveBlending} fog={false} />
      </mesh>
    </group>
  );
};

/** White cracked salt flat (polygon crack network), lit red on the left and gold on the right near the rifts. */
export const SaltPlain: React.FC = () => {
  const tex = useMemo(
    () =>
      canvasTex(
        1024,
        1024,
        (c) => {
          c.fillStyle = "#e9e6e0";
          c.fillRect(0, 0, 1024, 1024);
          for (let i = 0; i < 2600; i++) {
            const g = 210 + hash2(i, 1) * 40;
            c.fillStyle = `rgba(${g},${g - 4},${g - 10},0.35)`;
            c.fillRect(hash2(i, 2) * 1024, hash2(i, 3) * 1024, 2 + hash2(i, 4) * 10, 2 + hash2(i, 5) * 10);
          }
          // crack network: jittered grid cells, each a closed polygon outline
          const n = 9;
          const pt = (i: number, j: number): [number, number] => [((i + 0.5 + (hash2(i % n, j % n) - 0.5) * 0.7) * 1024) / n, ((j + 0.5 + (hash2(j % n + 50, i % n) - 0.5) * 0.7) * 1024) / n];
          c.strokeStyle = "rgba(120,112,104,0.75)";
          c.lineWidth = 3;
          c.lineJoin = "round";
          for (let i = 0; i < n; i++)
            for (let j = 0; j < n; j++) {
              const a = pt(i, j);
              for (const [di, dj] of [
                [1, 0],
                [0, 1],
                [1, 1],
              ]) {
                if (di === 1 && dj === 1 && (i + j) % 2) continue;
                const b = pt(i + di, j + dj);
                const bx = b[0] + (i + di >= n ? 0 : 0);
                c.beginPath();
                c.moveTo(a[0], a[1]);
                c.quadraticCurveTo((a[0] + bx) / 2 + (hash2(i, j + 9) - 0.5) * 20, (a[1] + b[1]) / 2 + (hash2(j, i + 7) - 0.5) * 20, bx, b[1]);
                c.stroke();
              }
            }
          // raised rims beside the cracks
          c.strokeStyle = "rgba(255,255,255,0.55)";
          c.lineWidth = 2;
          for (let i = 0; i < n; i++)
            for (let j = 0; j < n; j++) {
              const a = pt(i, j);
              const b = pt(i + 1, j);
              c.beginPath();
              c.moveTo(a[0] + 3, a[1] + 3);
              c.lineTo(b[0] + 3, b[1] + 3);
              c.stroke();
            }
        },
        [60, 60],
      ),
    [],
  );
  const glow = (col: string) =>
    canvasTex(64, 256, (c) => {
      const g = c.createLinearGradient(0, 0, 64, 0);
      g.addColorStop(0, col);
      g.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, 64, 256);
    });
  const red = useMemo(() => glow("rgba(255,70,20,0.9)"), []);
  const gold = useMemo(() => glow("rgba(255,214,120,0.9)"), []);
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -200]} receiveShadow>
        <planeGeometry args={[1600, 1600]} />
        <meshStandardMaterial map={tex} roughness={0.95} color="#b4b0aa" />
      </mesh>
      {/* coloured light pools on the salt beside each rift (the texture runs from the rift inwards) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[FIRE_X + 5, 0.02, -20]}>
        <planeGeometry args={[10, 200]} />
        <meshBasicMaterial map={red} transparent opacity={0.3} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, Math.PI]} position={[JANNAT_X - 5, 0.02, -20]}>
        <planeGeometry args={[10, 200]} />
        <meshBasicMaterial map={gold} transparent opacity={0.25} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
    </>
  );
};

/** A long glowing rift in the salt along z at `x`: fire = red-orange with embers and dark smoke, jannat = gold-white
 * with rising petals and motes. `k` scales the glow. */
export const Rift: React.FC<{ x: number; kind: "fire" | "jannat"; t: number; k?: number }> = ({ x, kind, t, k = 1 }) => {
  const fire = kind === "fire";
  const tex = useMemo(
    () =>
      canvasTex(64, 512, (c) => {
        const g = c.createLinearGradient(0, 0, 64, 0);
        const a = fire ? ["rgba(255,60,10,0)", "rgba(255,150,40,1)", "rgba(255,235,160,1)"] : ["rgba(255,220,140,0)", "rgba(255,240,190,1)", "rgba(255,255,245,1)"];
        g.addColorStop(0, a[0]);
        g.addColorStop(0.35, a[1]);
        g.addColorStop(0.5, a[2]);
        g.addColorStop(0.65, a[1]);
        g.addColorStop(1, a[0]);
        c.fillStyle = g;
        c.fillRect(0, 0, 64, 512);
      }),
    [fire],
  );
  const parts = 70;
  return (
    <group position={[x, 0, 0]}>
      {/* the glowing strip, in jagged pieces */}
      {Array.from({ length: 16 }, (_, i) => (
        <mesh key={i} position={[(hash2(i, 3) - 0.5) * 1.2, 0.04, 40 - i * 12]} rotation={[-Math.PI / 2, 0, (hash2(i, 4) - 0.5) * 0.25]}>
          <planeGeometry args={[3.2 + hash2(i, 5) * 1.6, 13]} />
          <meshBasicMaterial map={tex} transparent opacity={k * (0.85 + 0.15 * Math.sin(t * (fire ? 4 : 1.5) + i))} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </mesh>
      ))}
      {/* a soft wall of haze rising from the rift (colour only, nothing inside it is shown) */}
      <mesh position={[0, 7, -20]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[200, 16]} />
        <meshBasicMaterial color={fire ? "#ff5a20" : "#ffe6a8"} transparent opacity={0.04 * k} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
      </mesh>
      {/* rising embers (fire) or petals + motes (jannat) */}
      {Array.from({ length: parts }, (_, i) => {
        const life = (t * (fire ? 0.35 : 0.18) + hash2(i, 6)) % 1;
        const z = 30 - hash2(i, 7) * 90;
        const y = 0.3 + life * (fire ? 9 : 12);
        const sx = Math.sin(t * 1.3 + i) * (fire ? 0.4 : 1.4) * life;
        const col = fire ? (i % 3 ? "#ff7a20" : "#ffd060") : i % 3 ? "#fff2c8" : i % 5 ? "#ffd6e4" : "#c8f0b0";
        return (
          <mesh key={i} position={[sx + (hash2(i, 8) - 0.5) * 2, y, z]} rotation={[t * 2 + i, t + i, 0]}>
            {fire ? <sphereGeometry args={[0.06 + hash2(i, 9) * 0.05, 6, 4]} /> : <circleGeometry args={[0.09 + hash2(i, 9) * 0.06, 5]} />}
            <meshBasicMaterial color={hot(col, 2)} transparent opacity={(1 - life) * k} depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
          </mesh>
        );
      })}
      {fire &&
        Array.from({ length: 14 }, (_, i) => {
          const life = (t * 0.1 + hash2(i, 11)) % 1;
          return (
            <mesh key={`s${i}`} position={[-3 - life * 4, 2 + life * 20, 20 - hash2(i, 12) * 70]}>
              <sphereGeometry args={[2 + life * 5, 10, 8]} />
              <meshStandardMaterial color="#2a1a1c" transparent opacity={0.35 * (1 - life) * k} depthWrite={false} roughness={1} />
            </mesh>
          );
        })}
      <pointLight position={[0, 1.5, 0]} color={fire ? "#ff4a10" : "#ffe0a0"} intensity={35 * k} distance={22} decay={1.6} />
      <pointLight position={[0, 1.5, -30]} color={fire ? "#ff4a10" : "#ffe0a0"} intensity={30 * k} distance={22} decay={1.6} />
    </group>
  );
};

/** The one dip: a column of light that rises from the rift over a man and falls back. `k` 0..1 = how far it closes
 * over him (1 = he is hidden in it). Fire = red-orange-white, jannat = gold-white with petals. */
export const DipColumn: React.FC<{ at: V3; kind: "fire" | "jannat"; k: number; t: number }> = ({ at, kind, k, t }) => {
  const fire = kind === "fire";
  const tex = useMemo(
    () =>
      canvasTex(64, 256, (c) => {
        const g = c.createLinearGradient(0, 256, 0, 0);
        const a = fire ? ["rgba(255,250,220,1)", "rgba(255,140,40,0.95)", "rgba(220,40,10,0.6)", "rgba(120,10,0,0)"] : ["rgba(255,255,250,1)", "rgba(255,235,170,0.95)", "rgba(255,210,140,0.5)", "rgba(255,220,180,0)"];
        g.addColorStop(0, a[0]);
        g.addColorStop(0.3, a[1]);
        g.addColorStop(0.7, a[2]);
        g.addColorStop(1, a[3]);
        c.fillStyle = g;
        c.fillRect(0, 0, 64, 256);
        for (let i = 0; i < 60; i++) {
          c.fillStyle = fire ? "rgba(255,230,160,0.5)" : "rgba(255,255,255,0.6)";
          c.fillRect(hash2(i, 1) * 64, hash2(i, 2) * 256, 1 + hash2(i, 3) * 2, 10 + hash2(i, 4) * 40);
        }
      }),
    [fire],
  );
  if (k <= 0.001) return null;
  const h = 0.2 + 9 * Math.min(1, k * 1.3);
  return (
    <group position={at}>
      {[1.3, 0.9].map((r, i) => (
        <mesh key={i} position={[0, h / 2, 0]} rotation={[0, t * (i ? -2 : 1.5), 0]}>
          <cylinderGeometry args={[r * (1 - 0.25 * k), r, h, 32, 1, true]} />
          <meshBasicMaterial map={tex} transparent opacity={Math.min(0.85, k * 1.2) * (i ? 1 : 0.7)} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      ))}
      <pointLight position={[0, 1.5, 0]} color={fire ? "#ff6a20" : "#fff0c0"} intensity={70 * k} distance={16} decay={1.6} />
    </group>
  );
};

/** Far rows of the waiting people of Qiyamat: small pale robed figures on an arc around the plain. */
export const WaitingRows: React.FC<{ t: number }> = ({ t }) => {
  const mesh = useMemo(() => {
    const geo = new THREE.CapsuleGeometry(0.28, 1.1, 3, 6);
    const mat = new THREE.MeshStandardMaterial({ color: "#d8d4cc", roughness: 1 });
    const n = 900;
    const m = new THREE.InstancedMesh(geo, mat, n);
    const o = new THREE.Object3D();
    const col = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / 90);
      const a = -Math.PI * 0.95 + (i % 90) * ((Math.PI * 0.9) / 90) + (hash2(i, 1) - 0.5) * 0.02;
      // two arcs: behind on the left and on the right, never in front of the sun
      const side = i % 2 ? 1 : -1;
      const r = 70 + row * 9 + hash2(i, 2) * 4;
      const ang = side * (0.55 + ((i % 90) / 90) * 1.9);
      o.position.set(Math.sin(ang) * r, 0.83, -Math.cos(ang) * r + 10);
      o.scale.setScalar(0.9 + hash2(i, 3) * 0.25);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      col.set(["#e8e4dc", "#d0ccc4", "#bdb8b0", "#e0d8c8"][i % 4]);
      m.setColorAt(i, col);
      void a;
    }
    m.instanceMatrix.needsUpdate = true;
    return m;
  }, []);
  void t;
  return <primitive object={mesh} />;
};

// ------------------------------------------------------------------ the feast hall (rich man's life)
export const HALL = { w: 9, back: -12, front: 8, ceil: 7.5 };
export const HOST_AT: V3 = [0, 0, -8.6]; // the rich man on his cushions at the head of the table

const Goblet: React.FC<{ at: V3; s?: number }> = ({ at, s = 1 }) => (
  <group position={at} scale={s}>
    <mesh position={[0, 0.02, 0]}>
      <cylinderGeometry args={[0.07, 0.08, 0.03, 12]} />
      <meshStandardMaterial color="#d8a838" metalness={0.9} roughness={0.25} />
    </mesh>
    <mesh position={[0, 0.1, 0]}>
      <cylinderGeometry args={[0.015, 0.015, 0.14, 6]} />
      <meshStandardMaterial color="#d8a838" metalness={0.9} roughness={0.25} />
    </mesh>
    <mesh position={[0, 0.22, 0]}>
      <cylinderGeometry args={[0.08, 0.03, 0.12, 14, 1, true]} />
      <meshStandardMaterial color="#e8b840" metalness={0.9} roughness={0.2} side={THREE.DoubleSide} />
    </mesh>
    <mesh position={[0, 0.27, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[0.075, 14]} />
      <meshStandardMaterial color="#8a1a2a" roughness={0.2} />
    </mesh>
  </group>
);

const FruitPile: React.FC<{ at: V3; kind: number }> = ({ at, kind }) => {
  const cols = [
    ["#b8203a", "#d83a3a"], // pomegranates
    ["#5a2a6a", "#7a3a8a"], // grapes
    ["#e8a020", "#f0c040"], // oranges / apricots
  ][kind % 3];
  const r = kind % 3 === 1 ? 0.05 : 0.085;
  const pts: V3[] = [];
  for (let l = 0; l < 4; l++) {
    const n = Math.max(1, 7 - l * 2);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + l;
      const rr = (3 - l) * r * 0.9;
      pts.push([Math.cos(a) * rr, 0.06 + r + l * r * 1.5, Math.sin(a) * rr]);
    }
  }
  return (
    <group position={at}>
      <mesh position={[0, 0.03, 0]}>
        <cylinderGeometry args={[0.32, 0.26, 0.05, 20]} />
        <meshStandardMaterial color="#d8a838" metalness={0.9} roughness={0.25} />
      </mesh>
      {pts.map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[r, 10, 8]} />
          <meshStandardMaterial color={cols[i % 2]} roughness={0.35} />
        </mesh>
      ))}
    </group>
  );
};

const HangingLamp: React.FC<{ at: V3; t: number; seed: number }> = ({ at, t, seed }) => {
  const sw = Math.sin(t * 0.8 + seed) * 0.06;
  const fl = 1 + Math.sin(t * 9 + seed) * 0.06;
  const len = HALL.ceil - at[1];
  return (
    <group position={[at[0], HALL.ceil, at[2]]} rotation={[sw, 0, sw * 0.6]}>
      <mesh position={[0, -len / 2, 0]}>
        <cylinderGeometry args={[0.012, 0.012, len, 4]} />
        <meshStandardMaterial color="#5a4220" metalness={0.6} />
      </mesh>
      <group position={[0, -len, 0]}>
        <mesh>
          <sphereGeometry args={[0.26, 14, 10]} />
          <meshStandardMaterial color="#c8902a" metalness={0.8} roughness={0.3} emissive="#ff9a30" emissiveIntensity={0.5 * fl} />
        </mesh>
        <mesh position={[0, -0.05, 0]}>
          <sphereGeometry args={[0.16, 10, 8]} />
          <meshBasicMaterial color={hot("#ffd080", 3 * fl)} toneMapped={false} />
        </mesh>
        <pointLight color="#ffb060" intensity={4 * fl} distance={10} decay={1.7} />
      </group>
    </group>
  );
};

/** Light shafts from the windows (additive slanted boxes). */
const Shaft: React.FC<{ from: V3; to: V3; r: number; o: number }> = ({ from, to, r, o }) => {
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const len = a.distanceTo(b);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  return (
    <mesh position={mid} quaternion={q}>
      <cylinderGeometry args={[r, r * 1.6, len, 12, 1, true]} />
      <meshBasicMaterial color="#ffd89a" transparent opacity={o} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
    </mesh>
  );
};

export const FeastHall: React.FC<{ t: number; red?: number }> = ({ t, red = 0 }) => {
  const carpet = useMemo(
    () =>
      canvasTex(512, 1024, (c) => {
        c.fillStyle = "#8a1422";
        c.fillRect(0, 0, 512, 1024);
        c.strokeStyle = "#e0b040";
        c.lineWidth = 14;
        c.strokeRect(24, 24, 464, 976);
        c.strokeStyle = "#1a2a6a";
        c.lineWidth = 10;
        c.strokeRect(50, 50, 412, 924);
        for (let i = 0; i < 9; i++) {
          const y = 110 + i * 100;
          c.fillStyle = i % 2 ? "#e0b040" : "#2a3a8a";
          c.beginPath();
          c.moveTo(256, y - 40);
          c.lineTo(310, y);
          c.lineTo(256, y + 40);
          c.lineTo(202, y);
          c.closePath();
          c.fill();
          c.fillStyle = "#f0e0b0";
          c.beginPath();
          c.arc(256, y, 10, 0, Math.PI * 2);
          c.fill();
          for (const x of [120, 392]) {
            c.fillStyle = "#c8902a";
            c.beginPath();
            c.arc(x, y, 18, 0, Math.PI * 2);
            c.fill();
          }
        }
      }),
    [],
  );
  const wall = useMemo(
    () =>
      canvasTex(
        512,
        512,
        (c) => {
          c.fillStyle = "#6a1020";
          c.fillRect(0, 0, 512, 512);
          c.strokeStyle = "rgba(230,180,70,0.55)";
          c.lineWidth = 3;
          for (let i = 0; i < 8; i++)
            for (let j = 0; j < 8; j++) {
              const x = i * 64 + 32;
              const y = j * 64 + 32;
              c.beginPath();
              for (let k = 0; k < 8; k++) {
                const a = (k / 8) * Math.PI * 2;
                const r = k % 2 ? 14 : 26;
                c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
              }
              c.closePath();
              c.stroke();
            }
        },
        [3, 2],
      ),
    [],
  );
  const gold = useMemo(() => new THREE.MeshStandardMaterial({ color: "#d8a838", metalness: 0.85, roughness: 0.28 }), []);
  const tableZ = [-7.2, 2.5];
  const items: React.ReactNode[] = [];
  for (let i = 0; i < 9; i++) {
    const z = tableZ[0] + 0.6 + i * 1.05;
    items.push(<FruitPile key={`f${i}`} at={[i % 2 ? 0.25 : -0.25, 0.42, z]} kind={i} />);
    items.push(<Goblet key={`g${i}`} at={[i % 2 ? -0.42 : 0.45, 0.42, z + 0.35]} s={1.2} />);
    if (i % 3 === 1)
      items.push(
        <group key={`r${i}`} position={[0, 0.5, z + 0.5]}>
          <mesh scale={[1, 0.6, 1.4]}>
            <sphereGeometry args={[0.16, 14, 10]} />
            <meshStandardMaterial color="#8a4a1e" roughness={0.5} />
          </mesh>
        </group>,
      );
    items.push(
      <group key={`c${i}`} position={[i % 2 ? 0.48 : -0.5, 0.42, z - 0.2]}>
        <mesh position={[0, 0.08, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 0.16, 8]} />
          <meshStandardMaterial color="#f4ead0" />
        </mesh>
        <mesh position={[0, 0.2, 0]} scale={[1, 1 + 0.15 * Math.sin(t * 10 + i), 1]}>
          <coneGeometry args={[0.022, 0.07, 8]} />
          <meshBasicMaterial color={hot("#ffcf70", 3)} toneMapped={false} />
        </mesh>
      </group>,
    );
  }
  const emis = mixC("#fff0c8", "#ff3a20", red);
  return (
    <group>
      <ambientLight intensity={0.22} color="#ffe0c0" />
      <hemisphereLight args={["#ffe6c0", "#5a2014", 0.45]} />
      <directionalLight position={[0, 12, -30]} intensity={1.0} color="#ffd89a" />
      {/* floor + carpet */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -2]}>
        <planeGeometry args={[HALL.w * 2, HALL.front - HALL.back + 4]} />
        <meshStandardMaterial color="#e8dcc4" roughness={0.35} metalness={0.05} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -2.4]}>
        <planeGeometry args={[6, 14]} />
        <meshStandardMaterial map={carpet} roughness={0.9} />
      </mesh>
      {/* walls with arches + windows of sunlight */}
      <mesh position={[0, HALL.ceil / 2, HALL.back]}>
        <planeGeometry args={[HALL.w * 2, HALL.ceil]} />
        <meshStandardMaterial map={wall} roughness={0.7} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * HALL.w, HALL.ceil / 2, -2]} rotation={[0, -s * Math.PI / 2, 0]}>
          <planeGeometry args={[HALL.front - HALL.back + 4, HALL.ceil]} />
          <meshStandardMaterial map={wall} roughness={0.7} />
        </mesh>
      ))}
      <mesh position={[0, HALL.ceil, -2]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[HALL.w * 2, HALL.front - HALL.back + 4]} />
        <meshStandardMaterial color="#3a1a10" roughness={0.8} />
      </mesh>
      {/* the back wall: three tall arched windows full of light */}
      {[-4.5, 0, 4.5].map((x, i) => (
        <group key={i} position={[x, 0, HALL.back + 0.02]}>
          <mesh position={[0, 3.2, 0]}>
            <planeGeometry args={[1.8, 4.4]} />
            <meshBasicMaterial color={hot(emis, 1.05)} toneMapped={false} />
          </mesh>
          <mesh position={[0, 5.4, 0]}>
            <circleGeometry args={[0.9, 24, 0, Math.PI]} />
            <meshBasicMaterial color={hot(emis, 1.05)} toneMapped={false} />
          </mesh>
          <mesh position={[0, 3.6, 0.02]}>
            <torusGeometry args={[1.05, 0.08, 6, 30, Math.PI]} />
            <primitive object={gold} attach="material" />
          </mesh>
        </group>
      ))}
      {[-4.5, 0, 4.5].map((x, i) => (
        <Shaft key={i} from={[x, 4.2, HALL.back + 0.1]} to={[x * 0.6, 0, HALL.back + 9]} r={0.7} o={0.05 + 0.02 * Math.sin(t * 0.7 + i)} />
      ))}
      {/* gold columns + crimson drapes */}
      {[-6.4, 6.4].flatMap((x) =>
        [-9, -4, 1, 6].map((z) => (
          <group key={`${x}${z}`} position={[x, 0, z]}>
            <mesh position={[0, HALL.ceil / 2, 0]}>
              <cylinderGeometry args={[0.32, 0.38, HALL.ceil, 16]} />
              <primitive object={gold} attach="material" />
            </mesh>
            <mesh position={[0, 0.2, 0]}>
              <boxGeometry args={[0.95, 0.4, 0.95]} />
              <primitive object={gold} attach="material" />
            </mesh>
            <mesh position={[x > 0 ? 0.6 : -0.6, HALL.ceil / 2 + 0.4, 0]} rotation={[0, Math.PI / 2, Math.sin(t * 0.9 + z) * 0.02]}>
              <planeGeometry args={[1.6, HALL.ceil - 0.8, 6, 1]} />
              <meshStandardMaterial color="#a81a2a" roughness={0.6} side={THREE.DoubleSide} />
            </mesh>
          </group>
        )),
      )}
      {/* the low feast table (dastarkhwan) on the carpet, gold cloth, laden */}
      <mesh position={[0, 0.2, (tableZ[0] + tableZ[1]) / 2]}>
        <boxGeometry args={[1.6, 0.4, tableZ[1] - tableZ[0]]} />
        <meshStandardMaterial color="#c8902a" metalness={0.4} roughness={0.45} />
      </mesh>
      {items}
      {/* his throne of cushions at the head of the table */}
      <group position={[HOST_AT[0], 0, HOST_AT[2] - 0.7]}>
        {[
          [-0.9, 0.3, 0, "#1d3a8a"],
          [0.9, 0.3, 0, "#a81a2a"],
          [0, 0.25, 0.2, "#d8a838"],
          [0, 0.9, -0.5, "#1d3a8a"],
          [-0.7, 0.8, -0.4, "#d8a838"],
          [0.7, 0.8, -0.4, "#a81a2a"],
        ].map(([x, y, z, c], i) => (
          <mesh key={i} position={[x as number, y as number, z as number]} scale={[1, 0.45, 0.8]}>
            <sphereGeometry args={[0.7, 16, 12]} />
            <meshStandardMaterial color={c as string} roughness={0.5} />
          </mesh>
        ))}
        <mesh position={[0, 2.4, -1.4]}>
          <planeGeometry args={[3.4, 4.2]} />
          <meshStandardMaterial color="#e0b040" metalness={0.6} roughness={0.3} />
        </mesh>
      </group>
      {[-3.6, 0, 3.6].flatMap((x) => [-6, 0].map((z) => <HangingLamp key={`${x}${z}`} at={[x, 4.6, z]} t={t} seed={x + z} />))}
      {/* incense smoke curling up in the window light */}
      {Array.from({ length: 12 }, (_, i) => {
        const life = (t * 0.15 + hash2(i, 1)) % 1;
        return (
          <mesh key={i} position={[(i % 2 ? 3 : -3) + Math.sin(t + i) * 0.4 * life, 0.8 + life * 5, -9 + hash2(i, 2)]}>
            <sphereGeometry args={[0.2 + life * 0.6, 10, 8]} />
            <meshStandardMaterial color="#f4e8d8" transparent opacity={0.22 * (1 - life)} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

// ------------------------------------------------------------------ the rain hut (poor man's life)
export const HUT_MAN: V3 = [0.2, 0, -1.2];
export const BOWL_AT: V3 = [0.9, 0, -0.6];

export const RainHut: React.FC<{ t: number }> = ({ t }) => {
  const mud = useMemo(
    () =>
      canvasTex(
        256,
        256,
        (c) => {
          c.fillStyle = "#6a5444";
          c.fillRect(0, 0, 256, 256);
          for (let i = 0; i < 900; i++) {
            const g = 60 + hash2(i, 1) * 50;
            c.fillStyle = `rgba(${g + 30},${g + 14},${g},0.5)`;
            c.fillRect(hash2(i, 2) * 256, hash2(i, 3) * 256, 3 + hash2(i, 4) * 14, 2 + hash2(i, 5) * 6);
          }
          c.strokeStyle = "rgba(30,20,14,0.6)";
          c.lineWidth = 2;
          c.beginPath();
          c.moveTo(40, 0);
          c.lineTo(70, 90);
          c.lineTo(50, 160);
          c.lineTo(90, 256);
          c.stroke();
        },
        [2, 1],
      ),
    [],
  );
  const drip = (t * 1.4) % 1;
  return (
    <group>
      <ambientLight intensity={0.55} color="#a8b4c8" />
      <hemisphereLight args={["#b8c4d8", "#4a3e34", 1.0]} />
      <pointLight position={[-2.2, 1.7, -1.0]} color="#c8d4e8" intensity={14} distance={7} decay={1.5} />
      {/* the cold grey light from the window */}
      <directionalLight position={[-6, 6, -2]} intensity={1.6} color="#c8d4e8" />
      <GardenSky cols={{ top: "#4a5260", mid: "#6a7480", low: "#8a929a" }} sun={[-0.5, 0.2, -0.8]} sunPower={0.1} />
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[8, 8]} />
        <meshStandardMaterial color="#4a3a2e" roughness={1} />
      </mesh>
      {/* puddle */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-1.2, 0.01, -2.0]}>
        <circleGeometry args={[0.6, 24]} />
        <meshStandardMaterial color="#5a6a7a" roughness={0.05} metalness={0.6} />
      </mesh>
      {[0, 1, 2].map((i) => {
        const k = (drip + i / 3) % 1;
        return (
          <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[-1.2, 0.02, -2.0]} scale={[0.1 + k * 0.4, 0.1 + k * 0.4, 1]}>
            <ringGeometry args={[0.9, 1, 24]} />
            <meshBasicMaterial color="#c8d4e0" transparent opacity={0.5 * (1 - k)} depthWrite={false} />
          </mesh>
        );
      })}
      {/* straw mat */}
      <mesh rotation={[-Math.PI / 2, 0, 0.1]} position={[0, 0.015, -1.2]}>
        <planeGeometry args={[1.6, 1.0]} />
        <meshStandardMaterial color="#a8884a" roughness={1} />
      </mesh>
      {/* walls: back, left with a window hole, right */}
      <mesh position={[0, 1.4, -3]}>
        <planeGeometry args={[8, 2.8]} />
        <meshStandardMaterial map={mud} roughness={1} />
      </mesh>
      <mesh position={[-3, 1.4, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[6, 2.8]} />
        <meshStandardMaterial map={mud} roughness={1} />
      </mesh>
      <mesh position={[-2.98, 1.6, -1.0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[0.9, 0.7]} />
        <meshBasicMaterial color={hot("#b8c4d4", 1.3)} toneMapped={false} />
      </mesh>
      <mesh position={[3, 1.4, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[6, 2.8]} />
        <meshStandardMaterial map={mud} roughness={1} />
      </mesh>
      {/* the sagging roof of palm sticks, with a hole over the puddle */}
      {Array.from({ length: 14 }, (_, i) => (i === 4 ? null : (
        <mesh key={i} position={[-3 + i * 0.45, 2.75 - Math.sin((i / 13) * Math.PI) * 0.12, -0.3]} rotation={[Math.PI / 2, 0, 0.04 * Math.sin(i)]}>
          <cylinderGeometry args={[0.06, 0.06, 6, 5]} />
          <meshStandardMaterial color="#5a4630" roughness={1} />
        </mesh>
      )))}
      {/* falling drip through the hole */}
      <mesh position={[-1.2, 2.6 - drip * 2.6, -2.0]}>
        <sphereGeometry args={[0.03, 6, 4]} />
        <meshBasicMaterial color="#d8e4f0" />
      </mesh>
      {/* the empty clay bowl */}
      <group position={BOWL_AT}>
        <mesh position={[0, 0.07, 0]}>
          <sphereGeometry args={[0.16, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
          <meshStandardMaterial color="#9a5a34" roughness={0.9} side={THREE.DoubleSide} />
        </mesh>
      </group>
      {/* a clay pot and a folded blanket */}
      <mesh position={[-2.2, 0.3, -2.4]}>
        <sphereGeometry args={[0.32, 14, 10]} />
        <meshStandardMaterial color="#8a5030" roughness={0.9} />
      </mesh>
      <mesh position={[-1.6, 0.12, -2.5]} scale={[1, 0.3, 0.6]}>
        <boxGeometry args={[0.9, 0.8, 0.9]} />
        <meshStandardMaterial color="#5a5a6a" roughness={1} />
      </mesh>
    </group>
  );
};
