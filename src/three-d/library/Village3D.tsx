// Village pieces in 3D (moved out of uwais-ki-dua, reused by daakuon-ke-saamne-bachcha): a mud house with a lit
// window, a charpai, a torch on a pole, cargo bundles and a loot chest. Frame-driven (t = seconds), no randomness.
import React from "react";
import type { V3 } from "./World3D";

export const MudHouse3D: React.FC<{ at: V3; t: number; lit: number }> = ({ at, t, lit }) => {
  const fl = 1 + Math.sin(t * 9) * 0.06;
  return (
    <group position={at}>
      <mesh position={[0, 1.3, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.4, 2.6, 3.4]} />
        <meshStandardMaterial color="#c98a5a" roughness={1} />
      </mesh>
      <mesh position={[0, 2.68, 0]} castShadow>
        <boxGeometry args={[4.7, 0.18, 3.7]} />
        <meshStandardMaterial color="#8a5a3a" roughness={1} />
      </mesh>
      {[-2, -1, 0, 1, 2].map((x) => (
        <mesh key={x} position={[x, 2.62, 1.86]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.07, 0.4, 6]} />
          <meshStandardMaterial color="#5a3a24" />
        </mesh>
      ))}
      <mesh position={[0.4, 0.9, 1.71]}>
        <planeGeometry args={[0.95, 1.8]} />
        <meshStandardMaterial color="#2a1a12" />
      </mesh>
      <mesh position={[-1.3, 1.6, 1.71]}>
        <planeGeometry args={[0.55, 0.5]} />
        <meshStandardMaterial color="#ffc860" emissive="#ffb040" emissiveIntensity={lit * 1.6 * fl} />
      </mesh>
      <pointLight position={[-1.3, 1.6, 2.3]} color="#ffb060" intensity={lit * 3 * fl} distance={5} />
      <mesh position={[2.6, 0.35, 0.8]} castShadow>
        <boxGeometry args={[0.9, 0.7, 2.4]} />
        <meshStandardMaterial color="#b87a4c" roughness={1} />
      </mesh>
    </group>
  );
};
export const Charpai3D: React.FC<{ at: V3 }> = ({ at }) => (
  <group position={at}>
    {[
      [-0.9, -0.45],
      [0.9, -0.45],
      [-0.9, 0.45],
      [0.9, 0.45],
    ].map(([x, z], i) => (
      <mesh key={i} position={[x, 0.2, z]} castShadow>
        <cylinderGeometry args={[0.05, 0.06, 0.4, 8]} />
        <meshStandardMaterial color="#6e4a2e" />
      </mesh>
    ))}
    <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
      <boxGeometry args={[1.95, 0.06, 1.0]} />
      <meshStandardMaterial color="#d8b878" roughness={1} />
    </mesh>
    <mesh position={[0.2, 0.45, 0]} castShadow>
      <boxGeometry args={[1.1, 0.05, 0.9]} />
      <meshStandardMaterial color="#5a6a9a" roughness={1} />
    </mesh>
  </group>
);


/** A torch on a pole stuck in the sand (or carried: put it in a group), flickering flame + warm light. */
export const Torch3D: React.FC<{ pos: V3; t: number; h?: number; light?: number; seed?: number }> = ({ pos, t, h = 1.9, light = 4, seed = 0 }) => {
  const fl = 1 + Math.sin(t * 13 + seed) * 0.12 + Math.sin(t * 7.3 + seed * 2) * 0.08;
  return (
    <group position={pos}>
      <mesh position={[0, h / 2, 0]} castShadow>
        <cylinderGeometry args={[0.035, 0.045, h, 6]} />
        <meshStandardMaterial color="#4a2e1a" roughness={1} />
      </mesh>
      <mesh position={[0, h + 0.04, 0]}>
        <cylinderGeometry args={[0.07, 0.05, 0.16, 8]} />
        <meshStandardMaterial color="#2a1a10" roughness={1} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[Math.sin(i * 2.1 + t * 3) * 0.03, h + 0.2 + i * 0.03, Math.cos(i * 2.1) * 0.03]} scale={[0.08 - i * 0.015, (0.26 - i * 0.04) * fl, 0.08 - i * 0.015]}>
          <coneGeometry args={[1, 1.5, 8]} />
          <meshBasicMaterial color={i === 0 ? "#ff7a1a" : i === 1 ? "#ffb03a" : "#fff0a0"} transparent opacity={0.92} />
        </mesh>
      ))}
      <pointLight position={[0, h + 0.3, 0]} color="#ff9a48" intensity={light * fl} distance={7} decay={1.6} />
    </group>
  );
};

/** Cargo of a caravan: tied cloth bundles, a sack and a wooden box (rot = yaw). */
export const Bundles3D: React.FC<{ at: V3; rot?: number; tone?: number }> = ({ at, rot = 0, tone = 0 }) => {
  const cloth = ["#8a3a2a", "#2f5a7a", "#a8823e", "#5a6a3a"];
  return (
    <group position={at} rotation={[0, rot, 0]}>
      <mesh position={[0, 0.22, 0]} castShadow receiveShadow scale={[0.5, 0.3, 0.38]}>
        <sphereGeometry args={[1, 12, 8]} />
        <meshStandardMaterial color={cloth[tone % 4]} roughness={1} />
      </mesh>
      <mesh position={[0.62, 0.18, 0.15]} castShadow scale={[0.3, 0.26, 0.3]}>
        <sphereGeometry args={[1, 10, 8]} />
        <meshStandardMaterial color="#cdb488" roughness={1} />
      </mesh>
      <mesh position={[-0.55, 0.2, -0.1]} rotation={[0, 0.4, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.55, 0.4, 0.45]} />
        <meshStandardMaterial color="#7a5232" roughness={0.9} />
      </mesh>
      <mesh position={[-0.55, 0.41, -0.1]} rotation={[0, 0.4, 0]}>
        <boxGeometry args={[0.58, 0.03, 0.12]} />
        <meshStandardMaterial color="#c9a24a" metalness={0.5} roughness={0.5} />
      </mesh>
    </group>
  );
};

/** The bandit chief's seat: a brass-bound chest on a rug. */
export const Chest3D: React.FC<{ at: V3; rot?: number; open?: number }> = ({ at, rot = 0, open = 0 }) => (
  <group position={at} rotation={[0, rot, 0]}>
    <mesh position={[0, 0.01, 0.3]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[2.2, 1.5]} />
      <meshStandardMaterial color="#7a1e22" roughness={1} />
    </mesh>
    <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
      <boxGeometry args={[0.9, 0.5, 0.55]} />
      <meshStandardMaterial color="#5a3420" roughness={0.85} />
    </mesh>
    {[-0.3, 0.3].map((x) => (
      <mesh key={x} position={[x, 0.26, 0]}>
        <boxGeometry args={[0.06, 0.52, 0.57]} />
        <meshStandardMaterial color="#c9a24a" metalness={0.6} roughness={0.4} />
      </mesh>
    ))}
    <group position={[0, 0.5, -0.27]} rotation={[-open * 1.2, 0, 0]}>
      <mesh position={[0, 0.04, 0.27]} castShadow>
        <boxGeometry args={[0.92, 0.08, 0.56]} />
        <meshStandardMaterial color="#6a3e26" roughness={0.85} />
      </mesh>
    </group>
  </group>
);
