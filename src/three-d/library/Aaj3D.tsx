// Hybrid 3D set: a modern city street at sunset ("aaj ki duniya"), built for do-baagh-wala's present-day mirror scene
// and reusable for any film that ends in today's world. Road along z (x in [-4, 4]), raised footpaths, shop rows with
// lit windows and boards on both sides, lamp posts, overhead wires, a few parked cars, and a shiny new motorbike.
// Driven by `t` (seconds) and plain numbers only.

import React, { useMemo } from "react";
import * as THREE from "three";
import { canvasTex, hash2, type V3 } from "./World3D";

const asphaltTex = () =>
  canvasTex(
    256,
    256,
    (c) => {
      c.fillStyle = "#3a3a40";
      c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 2200; i++) {
        c.fillStyle = `rgba(${hash2(i, 1) < 0.5 ? "255,255,255" : "0,0,0"},${0.04 + hash2(i, 2) * 0.06})`;
        c.fillRect(hash2(i, 3) * 256, hash2(i, 4) * 256, 2, 2);
      }
    },
    [4, 40],
  );

const windowsTex = (seed: number, base: string) =>
  canvasTex(256, 512, (c) => {
    c.fillStyle = base;
    c.fillRect(0, 0, 256, 512);
    for (let y = 24; y < 512; y += 64)
      for (let x = 18; x < 256; x += 60) {
        const lit = hash2(x + seed, y) < 0.45;
        c.fillStyle = lit ? `hsl(${34 + hash2(x, y + seed) * 14}, 90%, ${60 + hash2(y, x) * 15}%)` : "#2a3040";
        c.fillRect(x, y, 34, 40);
        c.fillStyle = "rgba(0,0,0,0.25)";
        c.fillRect(x, y + 36, 34, 4);
      }
  });

const BLOCKS = Array.from({ length: 18 }, (_, i) => {
  const side = i % 2 ? 1 : -1;
  const j = Math.floor(i / 2);
  return { x: side * (10 + hash2(i, 1) * 1.5), z: 6 - j * 9, w: 7 + hash2(i, 2) * 2, d: 8, h: 7 + hash2(i, 3) * 9, seed: i, base: ["#c8b8a0", "#b8a890", "#d0c0a8", "#a89888"][i % 4] };
});
const BOARDS = ["#e04a3a", "#2a8ad0", "#f0b030", "#3aa060", "#c050a0"];

/** The whole street. `lamps` 0..1 switches the street lights on (evening). */
export const AajStreet: React.FC<{ t: number; lamps?: number }> = ({ t, lamps = 1 }) => {
  const road = useMemo(() => asphaltTex(), []);
  const wins = useMemo(() => BLOCKS.map((b) => windowsTex(b.seed * 13, b.base)), []);
  return (
    <group>
      {/* road + centre dashes */}
      <mesh position={[0, 0, -30]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[8, 120]} />
        <meshStandardMaterial map={road} roughness={0.85} />
      </mesh>
      {Array.from({ length: 30 }, (_, i) => (
        <mesh key={i} position={[0, 0.01, 8 - i * 4]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.15, 2]} />
          <meshStandardMaterial color="#e8e4d8" roughness={0.6} />
        </mesh>
      ))}
      {/* footpaths + kerbs */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 5.5, 0.08, -30]}>
            <boxGeometry args={[3, 0.16, 120]} />
            <meshStandardMaterial color="#9a948a" roughness={0.95} />
          </mesh>
          <mesh position={[s * 4.05, 0.1, -30]}>
            <boxGeometry args={[0.12, 0.2, 120]} />
            <meshStandardMaterial color="#d8d0c0" roughness={0.9} />
          </mesh>
        </group>
      ))}
      {/* shop blocks with lit windows, awnings and boards */}
      {BLOCKS.map((b, i) => (
        <group key={i} position={[b.x + Math.sign(b.x) * (b.w / 2 - 3), 0, b.z]}>
          <mesh position={[0, b.h / 2, 0]}>
            <boxGeometry args={[b.w, b.h, b.d]} />
            <meshStandardMaterial map={wins[i]} roughness={0.9} emissiveMap={wins[i]} emissive="#ffffff" emissiveIntensity={0.12 + lamps * 0.25} />
          </mesh>
          <mesh position={[-Math.sign(b.x) * (b.w / 2 + 0.6), 2.6, 0]} rotation={[0, 0, Math.sign(b.x) * 0.25]}>
            <boxGeometry args={[1.4, 0.06, b.d * 0.9]} />
            <meshStandardMaterial color={BOARDS[i % 5]} roughness={0.7} />
          </mesh>
          <mesh position={[-Math.sign(b.x) * (b.w / 2 + 0.05), 3.3, 0]}>
            <boxGeometry args={[0.1, 0.8, b.d * 0.7]} />
            <meshStandardMaterial color={BOARDS[(i + 2) % 5]} emissive={BOARDS[(i + 2) % 5]} emissiveIntensity={0.25 + lamps * 0.5} />
          </mesh>
        </group>
      ))}
      {/* lamp posts + wires */}
      {Array.from({ length: 8 }, (_, i) => {
        const s = i % 2 ? 1 : -1;
        const z = 4 - i * 8;
        return (
          <group key={i} position={[s * 4.4, 0, z]}>
            <mesh position={[0, 3, 0]}>
              <cylinderGeometry args={[0.06, 0.09, 6, 8]} />
              <meshStandardMaterial color="#4a4e56" metalness={0.5} roughness={0.5} />
            </mesh>
            <mesh position={[-s * 0.7, 6, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.04, 0.04, 1.4, 6]} />
              <meshStandardMaterial color="#4a4e56" metalness={0.5} />
            </mesh>
            <mesh position={[-s * 1.3, 5.9, 0]}>
              <sphereGeometry args={[0.16, 10, 8]} />
              <meshBasicMaterial color={new THREE.Color("#ffd890").multiplyScalar(0.4 + 2 * lamps)} toneMapped={false} />
            </mesh>
            {lamps > 0.3 && <pointLight position={[-s * 1.3, 5.6, 0]} intensity={6 * lamps} distance={12} color="#ffc070" />}
          </group>
        );
      })}
      {Array.from({ length: 3 }, (_, k) => (
        <mesh key={k} position={[0, 6.4 + k * 0.25 + Math.sin(t * 0.8 + k) * 0.03, -20]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.012, 0.012, 9, 4]} />
          <meshBasicMaterial color="#1a1a20" />
        </mesh>
      ))}
      {/* parked cars far down the street */}
      {[
        [-2.6, -22, "#c8ccd4"],
        [2.7, -30, "#2a5a9a"],
        [-2.7, -38, "#8a2a2a"],
      ].map(([x, z, col], i) => (
        <group key={i} position={[x as number, 0, z as number]}>
          <mesh position={[0, 0.55, 0]}>
            <boxGeometry args={[1.7, 0.7, 4.1]} />
            <meshStandardMaterial color={col as string} metalness={0.6} roughness={0.35} />
          </mesh>
          <mesh position={[0, 1.15, -0.2]}>
            <boxGeometry args={[1.5, 0.55, 2.2]} />
            <meshStandardMaterial color="#1a2030" metalness={0.8} roughness={0.15} />
          </mesh>
          {[-1, 1].flatMap((a) =>
            [-1.3, 1.3].map((b) => (
              <mesh key={`${a}${b}`} position={[a * 0.85, 0.32, b]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.32, 0.32, 0.2, 14]} />
                <meshStandardMaterial color="#111" roughness={0.8} />
              </mesh>
            )),
          )}
        </group>
      ))}
    </group>
  );
};

/** A new motorbike: red tank and side panels, chrome, black seat; `yaw` turns it, `shine` adds a sweeping highlight. */
export const Bike3D: React.FC<{ at: V3; yaw?: number; color?: string; shine?: number }> = ({ at, yaw = 0, color = "#d02a2a", shine = 0 }) => {
  const chrome = useMemo(() => new THREE.MeshStandardMaterial({ color: "#d8dde4", metalness: 1, roughness: 0.18 }), []);
  const paint = useMemo(() => new THREE.MeshStandardMaterial({ metalness: 0.5, roughness: 0.22 }), []);
  paint.color.set(color);
  paint.emissive.set("#ff8060");
  paint.emissiveIntensity = 0.12 * shine;
  const tyre = useMemo(() => new THREE.MeshStandardMaterial({ color: "#151515", roughness: 0.9 }), []);
  const wheel = (z: number) => (
    <group position={[0, 0.33, z]} rotation={[0, Math.PI / 2, 0]}>
      <mesh material={tyre}>
        <torusGeometry args={[0.28, 0.07, 10, 26]} />
      </mesh>
      <mesh material={chrome} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.07, 0.07, 0.14, 12]} />
      </mesh>
      {Array.from({ length: 6 }, (_, i) => (
        <mesh key={i} material={chrome} rotation={[0, 0, (i / 6) * Math.PI]}>
          <boxGeometry args={[0.5, 0.012, 0.012]} />
        </mesh>
      ))}
    </group>
  );
  return (
    <group position={at} rotation={[0, yaw, 0]}>
      {wheel(0.68)}
      {wheel(-0.68)}
      {/* frame */}
      <mesh material={chrome} position={[0, 0.55, 0.05]} rotation={[Math.PI / 2 - 0.25, 0, 0]}>
        <cylinderGeometry args={[0.035, 0.035, 1.1, 8]} />
      </mesh>
      <mesh material={chrome} position={[0, 0.62, 0.62]} rotation={[-0.35, 0, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 0.75, 8]} />
      </mesh>
      {/* engine */}
      <mesh position={[0, 0.42, 0]}>
        <boxGeometry args={[0.28, 0.3, 0.45]} />
        <meshStandardMaterial color="#3a3a3e" metalness={0.7} roughness={0.35} />
      </mesh>
      {/* tank + side panel */}
      <mesh material={paint} position={[0, 0.86, 0.25]} scale={[0.2, 0.15, 0.36]}>
        <sphereGeometry args={[1, 16, 12]} />
      </mesh>
      <mesh material={paint} position={[0, 0.66, -0.3]}>
        <boxGeometry args={[0.24, 0.18, 0.4]} />
      </mesh>
      {/* seat */}
      <mesh position={[0, 0.85, -0.25]} scale={[0.15, 0.06, 0.36]}>
        <sphereGeometry args={[1, 12, 8]} />
        <meshStandardMaterial color="#1a1a1c" roughness={0.6} />
      </mesh>
      {/* handlebar + headlight + mirrors */}
      <mesh material={chrome} position={[0, 1.0, 0.72]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.018, 0.018, 0.7, 8]} />
      </mesh>
      <mesh position={[0, 0.88, 0.86]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.1, 0.1, 0.08, 16]} />
        <meshStandardMaterial color="#fff6d8" emissive="#fff0c0" emissiveIntensity={0.6} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} material={chrome} position={[s * 0.3, 1.18, 0.7]} scale={[0.06, 0.04, 0.01]}>
          <sphereGeometry args={[1, 10, 6]} />
        </mesh>
      ))}
      {/* exhaust + mudguards */}
      <mesh material={chrome} position={[0.17, 0.3, -0.4]} rotation={[Math.PI / 2 + 0.1, 0, 0]}>
        <cylinderGeometry args={[0.04, 0.05, 0.7, 10]} />
      </mesh>
      {[0.68, -0.68].map((z) => (
        <mesh key={z} material={paint} position={[0, 0.66, z]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.33, 0.03, 6, 16, Math.PI * 0.8]} />
        </mesh>
      ))}
    </group>
  );
};
