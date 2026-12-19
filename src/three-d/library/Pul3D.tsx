// Hybrid 3D set for `pul` (Sahih Muslim 195 / Bukhari 7439: the bridge laid over Hell). Tasawwur for the pictures only.
// One long world along -z: the near cliff (z > 0, a dark rock plain where the crowd stands), the bridge from z = 0 to
// PUL.Z1 (a thin dark span with one bright gold line along its middle), a deep abyss under it with a glowing red-orange
// floor far below (y = PUL.FLOOR), embers and smoke rising, and the far cliff with a warm golden light beyond it (hope).
// Nothing depicts Allah, a Prophet, an angel, or a shape for amanat / rahm (they are two plain pillars of light).
//  - PulSky: smoky dark sky, deep red near the abyss, a gold glow at the far end.
//  - Abyss: the glowing floor far below + embers + smoke + red light from below.
//  - Cliffs: near rock plain (photo texture) and the far cliff + its gold light.
//  - Bridge: the span, `build` 0..1 grows it from the near edge.
//  - Hooks: iron hooks on poles rising from below along both edges (`rise` 0..1), swaying.
//  - LightPillars: two tall columns of light at the start of the bridge (`k` 0..1).
//  - Trail: a glowing streak behind someone crossing (from -> to, `k` brightness).
// All motion from `t` (seconds); random is seeded (hash2).
import React, { useMemo } from "react";
import * as THREE from "three";
import { canvasTex, hash2, type V3 } from "./World3D";
import { GardenSky } from "./Baagh3D";
import { usePBR } from "./RealWorld";

export const PUL = { Z1: -150, W: 0.9, FLOOR: -48, EDGE: 0.47 };

const mixC = (a: string, b: string, k: number) => new THREE.Color(a).lerp(new THREE.Color(b), k).getStyle();

export const PulSky: React.FC<{ hope?: number }> = ({ hope = 0 }) => {
  const cols = { top: mixC("#06050a", "#141226", hope), mid: mixC("#2c0f0b", "#3a2412", hope), low: mixC("#8a2a10", "#c8742a", hope) };
  return (
    <>
      <GardenSky cols={cols} sun={[0, 0.06, -1]} sunPower={0.9 + 0.8 * hope} />
      <fog attach="fog" args={["#2a0f0a", 40, 230]} />
      <hemisphereLight args={["#ffcfa0", "#ff4a18", 0.75]} />
      <ambientLight intensity={0.32} color="#ffe2c8" />
      {/* warm key from the far end (the gold light), a cool soft fill from behind the camera */}
      <directionalLight position={[6, 14, -120]} intensity={1.5 + 0.6 * hope} color="#ffcf8a" />
      <directionalLight position={[-10, 18, 40]} intensity={0.7} color="#c8c0ff" />
    </>
  );
};

/** Glowing floor far below, embers and smoke rising, red light from under the bridge. */
export const Abyss: React.FC<{ t: number; k?: number }> = ({ t, k = 1 }) => {
  const tex = useMemo(
    () =>
      canvasTex(
        512,
        512,
        (c) => {
          c.fillStyle = "#5a0e04";
          c.fillRect(0, 0, 512, 512);
          // glowing cells with dark crusts between them
          for (let i = 0; i < 260; i++) {
            const x = hash2(i, 1) * 512;
            const y = hash2(i, 2) * 512;
            const r = 14 + hash2(i, 3) * 46;
            const g = c.createRadialGradient(x, y, 0, x, y, r);
            g.addColorStop(0, hash2(i, 4) > 0.5 ? "rgba(255,214,120,0.95)" : "rgba(255,140,40,0.9)");
            g.addColorStop(0.55, "rgba(230,70,14,0.6)");
            g.addColorStop(1, "rgba(90,14,4,0)");
            c.fillStyle = g;
            c.beginPath();
            c.arc(x, y, r, 0, Math.PI * 2);
            c.fill();
          }
          c.strokeStyle = "rgba(30,6,2,0.55)";
          for (let i = 0; i < 120; i++) {
            c.lineWidth = 2 + hash2(i, 9) * 5;
            c.beginPath();
            let x = hash2(i, 5) * 512;
            let y = hash2(i, 6) * 512;
            c.moveTo(x, y);
            for (let j = 0; j < 6; j++) {
              x += (hash2(i, j + 10) - 0.5) * 80;
              y += (hash2(i, j + 20) - 0.5) * 80;
              c.lineTo(x, y);
            }
            c.stroke();
          }
        },
        [10, 10],
      ),
    [],
  );
  tex.offset.set((t * 0.004) % 1, (t * 0.007) % 1);
  const EMB = 420;
  const emb = useMemo(() => {
    const geo = new THREE.SphereGeometry(0.06, 5, 4);
    const mat = new THREE.MeshBasicMaterial({ color: "#ffb060", transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
    return new THREE.InstancedMesh(geo, mat, EMB);
  }, []);
  const m = new THREE.Matrix4();
  for (let i = 0; i < EMB; i++) {
    const life = (t * (0.05 + hash2(i, 31) * 0.06) + hash2(i, 32)) % 1;
    const x = (hash2(i, 33) - 0.5) * 70 + Math.sin(t * 0.6 + i) * 1.2;
    const z = 6 - hash2(i, 34) * 120;
    const y = PUL.FLOOR + life * 62;
    const s = (0.6 + hash2(i, 35) * 1.6) * (1 - life * 0.7) * k;
    m.makeScale(s, s, s).setPosition(x, y, z);
    emb.setMatrixAt(i, m);
  }
  emb.instanceMatrix.needsUpdate = true;
  return (
    <group>
      <mesh position={[0, PUL.FLOOR, -60]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[420, 360]} />
        <meshBasicMaterial map={tex} color={new THREE.Color(1.25 * k, 1.1 * k, 1.0 * k)} fog={false} />
      </mesh>
      {/* glow haze over the floor */}
      {[6, 14, 24].map((h, i) => (
        <mesh key={i} position={[0, PUL.FLOOR + h, -60]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[420, 360]} />
          <meshBasicMaterial color="#ff6a1c" transparent opacity={(0.1 - i * 0.025) * k} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} />
        </mesh>
      ))}
      <primitive object={emb} />
      {/* smoke drifting up out of the depth */}
      {Array.from({ length: 22 }, (_, i) => {
        const life = (t * 0.035 + hash2(i, 41)) % 1;
        const r = 4 + life * 10;
        return (
          <mesh key={`s${i}`} position={[(hash2(i, 42) - 0.5) * 90 + Math.sin(t * 0.2 + i) * 3, PUL.FLOOR + 8 + life * 46, 10 - hash2(i, 43) * 150]}>
            <sphereGeometry args={[r, 12, 8]} />
            <meshStandardMaterial color={mixC("#6a2414", "#1e1418", life)} transparent opacity={0.3 * (1 - life) * k} depthWrite={false} roughness={1} />
          </mesh>
        );
      })}
      {[0, -40, -80, -120].map((z, i) => (
        <pointLight key={i} position={[0, -6, z]} color="#ff5a18" intensity={130 * k} distance={60} decay={1.4} />
      ))}
    </group>
  );
};

/** Near rock plain (crowd) + far cliff with gold light behind it. */
export const Cliffs: React.FC<{ t: number; hope?: number }> = ({ t, hope = 0.6 }) => {
  const rock = usePBR("rock_wall", [18, 18]);
  const top = usePBR("mud_cracked_dry_03", [30, 16]);
  return (
    <group>
      {/* the near plain, its top at y = 0, its edge at z = 0 */}
      <mesh position={[0, -0.01, 40]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[220, 80]} />
        {top ? <meshStandardMaterial {...top} color={new THREE.Color(0.55, 0.42, 0.36)} roughness={1} /> : <meshStandardMaterial color="#3a2a22" roughness={1} />}
      </mesh>
      <mesh position={[0, -30, -0.02]}>
        <planeGeometry args={[220, 60]} />
        {rock ? <meshStandardMaterial {...rock} color={new THREE.Color(0.5, 0.36, 0.3)} roughness={1} /> : <meshStandardMaterial color="#2a1a14" roughness={1} />}
      </mesh>
      {/* broken lip of the edge */}
      {Array.from({ length: 70 }, (_, i) => {
        const x = -60 + (i / 70) * 120 + hash2(i, 1) * 1.4;
        if (Math.abs(x) < 1.2) return null;
        const s = 0.4 + hash2(i, 2) * 1.2;
        return (
          <mesh key={i} position={[x, -s * 0.3, -0.2 + hash2(i, 3) * 0.6]} rotation={[hash2(i, 4), hash2(i, 5) * 3, 0]}>
            <dodecahedronGeometry args={[s, 0]} />
            <meshStandardMaterial color="#2c1e18" roughness={1} />
          </mesh>
        );
      })}
      {/* the far cliff and the gold light beyond it */}
      <mesh position={[0, -24, PUL.Z1 - 4]}>
        <boxGeometry args={[240, 50, 8]} />
        <meshStandardMaterial color="#2a1c16" roughness={1} />
      </mesh>
      <mesh position={[0, 30, PUL.Z1 - 60]}>
        <planeGeometry args={[300, 70]} />
        <meshBasicMaterial color="#ffd890" transparent opacity={0.22 * hope} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} />
      </mesh>
      <mesh position={[0, 6, PUL.Z1 - 20]}>
        <sphereGeometry args={[18, 24, 16]} />
        <meshBasicMaterial color="#fff0c0" transparent opacity={(0.32 + 0.04 * Math.sin(t * 0.8)) * hope} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} />
      </mesh>
      <pointLight position={[0, 8, PUL.Z1 - 6]} color="#ffd27a" intensity={260 * hope} distance={70} decay={1.3} />
    </group>
  );
};

/** The bridge: dark thin span, a gold line along its middle; `build` 0..1 grows it from the near edge. */
export const Bridge: React.FC<{ t: number; build?: number; line?: number }> = ({ t, build = 1, line = 1 }) => {
  const len = Math.max(0.01, -PUL.Z1 * build);
  return (
    <group position={[0, 0, -len / 2]}>
      <mesh position={[0, -0.07, 0]}>
        <boxGeometry args={[PUL.W, 0.14, len]} />
        <meshStandardMaterial color="#4a3a34" roughness={0.45} metalness={0.4} emissive="#3a1a10" emissiveIntensity={0.4} />
      </mesh>
      {/* thin rims */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (PUL.W / 2 - 0.02), 0.005, 0]}>
          <boxGeometry args={[0.04, 0.03, len]} />
          <meshStandardMaterial color="#7a5a40" roughness={0.3} metalness={0.7} emissive="#ff6a2a" emissiveIntensity={0.35} />
        </mesh>
      ))}
      {/* the bright gold line */}
      <mesh position={[0, 0.006, 0]}>
        <boxGeometry args={[0.05, 0.012, len]} />
        <meshBasicMaterial color={new THREE.Color(2.4 * line, 1.9 * line, 0.9 * line)} toneMapped={false} />
      </mesh>
      {/* the growing tip glows */}
      {build < 1 && (
        <mesh position={[0, 0.05, -len / 2]}>
          <sphereGeometry args={[0.35 + 0.08 * Math.sin(t * 9), 16, 12]} />
          <meshBasicMaterial color="#ffe0a0" transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
};

/** Iron hooks on poles along both edges, rising out of the depth (`rise` 0..1), swaying. Only z in [z0, z1]. */
export const Hooks: React.FC<{ t: number; rise: number; z0?: number; z1?: number; gap?: number; snap?: { z: number; side: -1 | 1; k: number } }> = ({ t, rise, z0 = -2, z1 = -110, gap = 3.2, snap }) => {
  const n = Math.floor((z0 - z1) / gap);
  const hook = useMemo(() => new THREE.TorusGeometry(0.22, 0.035, 6, 14, Math.PI * 1.25), []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#2a2220", roughness: 0.35, metalness: 0.85, emissive: "#ff3a10", emissiveIntensity: 0.18 }), []);
  if (rise <= 0) return null;
  return (
    <group>
      {Array.from({ length: n * 2 }, (_, j) => {
        const i = j >> 1;
        const side = j % 2 ? 1 : -1;
        const z = z0 - i * gap - hash2(i, side) * 1.2;
        const delay = hash2(i, 7 + side) * 0.5;
        const k = Math.max(0, Math.min(1, (rise - delay) / 0.5));
        if (k <= 0) return null;
        const up = (1 - Math.pow(1 - k, 3)) * (0.9 + hash2(i, 9) * 0.5);
        let sway = 0.12 * Math.sin(t * 1.3 + i * 1.7 + side);
        if (snap && Math.abs(z - snap.z) < gap * 0.6 && side === snap.side) sway += snap.k * 0.6;
        const x = side * (PUL.EDGE + 0.12);
        const len = 10;
        return (
          <group key={j} position={[x, -len + up, z]} rotation={[0, 0, -side * sway]}>
            <mesh position={[0, len / 2, 0]}>
              <cylinderGeometry args={[0.03, 0.05, len, 6]} />
              <primitive object={mat} attach="material" />
            </mesh>
            <mesh geometry={hook} material={mat} position={[-side * 0.2, len + 0.05, 0]} rotation={[0, 0, side > 0 ? Math.PI * 0.15 : Math.PI * 0.6]} />
            {/* the barb */}
            <mesh position={[-side * 0.42, len + 0.0, 0]} rotation={[0, 0, side * 0.7]}>
              <coneGeometry args={[0.04, 0.16, 6]} />
              <primitive object={mat} attach="material" />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

/** Two tall columns of light on both sides of the bridge's start (amanat, rahm): plain light, no shape of a being. */
export const LightPillars: React.FC<{ t: number; k: number; z?: number }> = ({ t, k, z = -3 }) => {
  if (k <= 0) return null;
  const cols = ["#ffd56a", "#7ef0b0"];
  return (
    <group>
      {[-1, 1].map((s, i) => {
        const h = 46 * (1 - Math.pow(1 - k, 2));
        return (
          <group key={s} position={[s * 1.55, 0, z]}>
            <mesh position={[0, h / 2, 0]}>
              <cylinderGeometry args={[0.28, 0.34, h, 24, 1, true]} />
              <meshBasicMaterial color={cols[i]} transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0, h / 2, 0]}>
              <cylinderGeometry args={[0.9, 1.1, h, 24, 1, true]} />
              <meshBasicMaterial color={cols[i]} transparent opacity={0.16} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[1.6, 32]} />
              <meshBasicMaterial color={cols[i]} transparent opacity={0.35 * k} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            {Array.from({ length: 26 }, (_, j) => {
              const life = (t * 0.4 + hash2(j, s + 3)) % 1;
              const a = hash2(j, 5) * Math.PI * 2 + t;
              return (
                <mesh key={j} position={[Math.cos(a) * 0.6, life * h, Math.sin(a) * 0.6]}>
                  <sphereGeometry args={[0.05, 6, 4]} />
                  <meshBasicMaterial color={cols[i]} transparent opacity={(1 - life) * k} blending={THREE.AdditiveBlending} depthWrite={false} />
                </mesh>
              );
            })}
            <pointLight position={[0, 2, 0]} color={cols[i]} intensity={30 * k} distance={14} decay={1.6} />
          </group>
        );
      })}
    </group>
  );
};

/** A glowing streak on the deck behind someone crossing. */
export const Trail: React.FC<{ from: V3; to: V3; k: number; color?: string; w?: number; y?: number }> = ({ from, to, k, color = "#ffe6a0", w = 0.16, y = 0.9 }) => {
  if (k <= 0.01) return null;
  const len = Math.hypot(to[0] - from[0], to[2] - from[2]);
  if (len < 0.05) return null;
  const mid: V3 = [(from[0] + to[0]) / 2, y, (from[2] + to[2]) / 2];
  const yaw = Math.atan2(to[0] - from[0], to[2] - from[2]);
  return (
    <group position={mid} rotation={[0, yaw, 0]}>
      <mesh>
        <boxGeometry args={[w, w * 3, len]} />
        <meshBasicMaterial color={color} transparent opacity={0.55 * k} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh>
        <boxGeometry args={[w * 4, w * 7, len]} />
        <meshBasicMaterial color={color} transparent opacity={0.12 * k} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
};

/** A bright jagged bolt along the deck (the "like lightning" crossing). */
export const Bolt: React.FC<{ z0: number; z1: number; k: number; seed?: number }> = ({ z0, z1, k, seed = 1 }) => {
  if (k <= 0.01) return null;
  const n = 14;
  const pts: V3[] = Array.from({ length: n + 1 }, (_, i) => [(hash2(i, seed) - 0.5) * 0.6, 0.7 + hash2(i, seed + 1) * 1.0, z0 + ((z1 - z0) * i) / n]);
  return (
    <group>
      {pts.slice(1).map((p, i) => (
        <Trail key={i} from={pts[i]} to={p} k={k} color="#d8ecff" w={0.07} y={(pts[i][1] + p[1]) / 2} />
      ))}
      <pointLight position={[0, 1.5, (z0 + z1) / 2]} color="#cfe4ff" intensity={200 * k} distance={40} />
    </group>
  );
};
