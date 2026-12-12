// Hybrid 3D set for jannat-ka-aakhri-aadmi (Bukhari 6571, Muslim 186), tasawwur (imagination).
// One long world along -z: a glowing red chasm with rising smoke behind (z > 0; the Fire itself is NEVER shown, only
// its red light and smoke), burnt ground turning to ash, then sand, then green grass; far ahead a huge pearl-white gate
// (GATE_Z) with a wall of soft light; through it a crowded glow of lights and domes (it "looks full"); beyond and around
// it the garden as wide as the world: rolling green hills, rivers of light, trees, white domed palaces to the horizon,
// clouds low over it. Nothing depicts Allah, angels or any Prophet.
//  - JannatSky: sky dome (dark smoky behind, gold-teal ahead), lights; `glory` 0..1 brightens towards the garden.
//  - Chasm: the red crack + smoke columns + red light at CHASM_Z.
//  - PathGround: burnt -> ash -> sand -> grass ground along the way.
//  - PearlGate: the gate at GATE_Z; `full` 0..1 = the crowded glow seen through it.
//  - GardenWorld: hills, rivers, trees, palaces, clouds, birds beyond the gate (huge).
// All motion from `t` (seconds); random is seeded (hash2).

import React, { useMemo } from "react";
import * as THREE from "three";
import { canvasTex, hash2, type V3 } from "./World3D";
import { GardenSky, Birds } from "./Baagh3D";

export const CHASM_Z = 9;
export const GATE_Z = -70;
export const GATE_W = 16;
export const GATE_H = 30;

const mixC = (a: string, b: string, k: number) => new THREE.Color(a).lerp(new THREE.Color(b), k).getStyle();

export const JannatSky: React.FC<{ glory?: number }> = ({ glory = 0 }) => {
  const cols = { top: mixC("#0e0808", "#2a6ac8", glory), mid: mixC("#4a1c14", "#8ec8f0", glory), low: mixC("#c4501c", "#fff6d8", glory) };
  return (
    <>
      <GardenSky cols={cols} sun={[0, 0.12, -1]} sunPower={1.2 + 0.6 * glory} />
      <hemisphereLight args={[mixC("#ffd8b0", "#fff8e8", glory), mixC("#3a2a22", "#4a7a3a", glory), 1.0 + 0.4 * glory]} />
      <ambientLight intensity={0.3 + 0.2 * glory} color="#fff0e0" />
      <directionalLight position={[10, 30, -120]} intensity={1.8 + 0.6 * glory} color="#ffd8a0" />
      <directionalLight position={[-20, 25, 40]} intensity={0.9 + 0.4 * glory} color={mixC("#d8b8ff", "#fff4e0", glory)} />
    </>
  );
};

/** The red crack across the plain behind him, smoke rising; red light on everything near. */
export const Chasm: React.FC<{ t: number; k?: number }> = ({ t, k = 1 }) => {
  const glowTex = useMemo(
    () =>
      canvasTex(512, 64, (c) => {
        const g = c.createLinearGradient(0, 0, 0, 64);
        g.addColorStop(0, "rgba(255,90,20,0)");
        g.addColorStop(0.5, "rgba(255,150,60,1)");
        g.addColorStop(1, "rgba(255,90,20,0)");
        c.fillStyle = g;
        c.fillRect(0, 0, 512, 64);
      }),
    [],
  );
  return (
    <group position={[0, 0, CHASM_Z]}>
      {/* jagged crack: several glowing strips */}
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} position={[-24 + i * 6 + hash2(i, 1) * 2, 0.03, (hash2(i, 2) - 0.5) * 1.6]} rotation={[-Math.PI / 2, 0, (hash2(i, 3) - 0.5) * 0.5]}>
          <planeGeometry args={[7, 1.2 + hash2(i, 4) * 1.2]} />
          <meshBasicMaterial map={glowTex} transparent opacity={0.85 * k * (0.85 + 0.15 * Math.sin(t * 3 + i))} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
      ))}
      {/* dark rims */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, 0.15, s * 1.4]} rotation={[0, 0, 0]}>
          <boxGeometry args={[60, 0.3, 0.8]} />
          <meshStandardMaterial color="#1a100c" roughness={1} />
        </mesh>
      ))}
      {/* smoke columns */}
      {Array.from({ length: 26 }, (_, i) => {
        const life = (t * 0.12 + hash2(i, 5)) % 1;
        const x = -22 + hash2(i, 6) * 44;
        const r = 1.5 + life * 5;
        return (
          <mesh key={`s${i}`} position={[x + Math.sin(t * 0.3 + i) * 1.5, 1 + life * 24, 1 + hash2(i, 7) * 6]}>
            <sphereGeometry args={[r, 12, 8]} />
            <meshStandardMaterial color={mixC("#5a2a1a", "#2a2026", life)} transparent opacity={0.42 * (1 - life) * k} depthWrite={false} roughness={1} />
          </mesh>
        );
      })}
      <pointLight position={[0, 1.2, 0]} color="#ff5a1a" intensity={60 * k} distance={40} decay={1.6} />
      {/* a far wall of dark smoke so the sky behind is never empty */}
      <mesh position={[0, 30, 30]}>
        <planeGeometry args={[400, 80]} />
        <meshBasicMaterial color="#2a1a18" transparent opacity={0.55 * k} depthWrite={false} />
      </mesh>
    </group>
  );
};

/** Burnt ground near the chasm fading to ash, sand and then grass towards the gate. */
export const PathGround: React.FC = () => {
  const tex = useMemo(
    () =>
      canvasTex(256, 1024, (c) => {
        const g = c.createLinearGradient(0, 0, 0, 1024);
        // top of the canvas = far (-z), bottom = near the chasm (+z)
        g.addColorStop(0, "#4e8a34");
        g.addColorStop(0.38, "#6a9a40");
        g.addColorStop(0.55, "#b8a070");
        g.addColorStop(0.75, "#6a5a4c");
        g.addColorStop(0.92, "#2a201c");
        g.addColorStop(1, "#1a120e");
        c.fillStyle = g;
        c.fillRect(0, 0, 256, 1024);
        for (let i = 0; i < 4000; i++) {
          const y = hash2(i, 1) * 1024;
          const green = y < 520;
          c.fillStyle = green ? `hsla(${90 + hash2(i, 2) * 30}, 45%, ${28 + hash2(i, 3) * 25}%, 0.55)` : `hsla(${20 + hash2(i, 2) * 20}, 20%, ${12 + hash2(i, 3) * 40 * (1 - y / 1400)}%, 0.5)`;
          c.fillRect(hash2(i, 4) * 256, y, 1 + hash2(i, 5) * 3, 2 + hash2(i, 6) * (green ? 6 : 3));
        }
      }),
    [],
  );
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -25]}>
        <planeGeometry args={[160, 110]} />
        <meshStandardMaterial map={tex} roughness={1} />
      </mesh>
      {/* the base ground everywhere else (grass far, dark behind) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -400]}>
        <planeGeometry args={[2400, 2400]} />
        <meshStandardMaterial color="#4a8030" roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 60]}>
        <planeGeometry args={[400, 70]} />
        <meshStandardMaterial color="#1a120e" roughness={1} />
      </mesh>
      {/* scattered rocks along the burnt part */}
      {Array.from({ length: 40 }, (_, i) => {
        const z = 8 - hash2(i, 1) * 30;
        const x = (hash2(i, 2) - 0.5) * 40;
        if (Math.abs(x) < 2.2) return null;
        return (
          <mesh key={i} position={[x, 0.15, z]} rotation={[hash2(i, 3), hash2(i, 4) * 3, 0]}>
            <dodecahedronGeometry args={[0.2 + hash2(i, 5) * 0.6, 0]} />
            <meshStandardMaterial color="#2e2420" roughness={1} />
          </mesh>
        );
      })}
    </>
  );
};

const pearl = () => new THREE.MeshStandardMaterial({ color: "#fbf6ee", roughness: 0.25, metalness: 0.15, emissive: "#ffeccc", emissiveIntensity: 0.18 });

/** The pearl gate. `full` 0..1: the crowded glow through it (it looks full). `open` 0..1 doors. */
export const PearlGate: React.FC<{ t: number; full?: number; open?: number; walls?: number }> = ({ t, full = 0, open = 1, walls = 1 }) => {
  const mat = useMemo(pearl, []);
  const gold = useMemo(() => new THREE.MeshStandardMaterial({ color: "#e0b050", metalness: 0.8, roughness: 0.3, emissive: "#4a3010", emissiveIntensity: 0.4 }), []);
  const crowd = useMemo(
    () =>
      Array.from({ length: 160 }, (_, i) => ({
        p: [(hash2(i, 1) - 0.5) * GATE_W * 1.6, 0.5 + hash2(i, 2) * GATE_H * 0.9, GATE_Z - 3 - hash2(i, 3) * 40] as V3,
        r: 0.3 + hash2(i, 4) * 0.6,
        ph: hash2(i, 5) * 6,
      })),
    [],
  );
  return (
    <group>
      {/* towers */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * (GATE_W / 2 + 2), 0, GATE_Z]}>
          <mesh material={mat} position={[0, GATE_H / 2 + 2, 0]}>
            <cylinderGeometry args={[2.0, 2.6, GATE_H + 4, 24]} />
          </mesh>
          <mesh material={mat} position={[0, GATE_H + 5.5, 0]}>
            <sphereGeometry args={[2.4, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </mesh>
          <mesh material={gold} position={[0, GATE_H + 8.4, 0]}>
            <coneGeometry args={[0.35, 2.4, 12]} />
          </mesh>
          {[0.25, 0.55, 0.8].map((y, j) => (
            <mesh key={j} material={gold} position={[0, y * GATE_H, 0]}>
              <torusGeometry args={[2.35 - y * 0.4, 0.12, 8, 32]} />
            </mesh>
          ))}
        </group>
      ))}
      {/* the arch */}
      <mesh material={mat} position={[0, GATE_H - 3, GATE_Z]}>
        <torusGeometry args={[GATE_W / 2 + 1, 1.3, 16, 48, Math.PI]} />
      </mesh>
      <mesh material={gold} position={[0, GATE_H - 3, GATE_Z + 0.9]}>
        <torusGeometry args={[GATE_W / 2 + 0.2, 0.25, 10, 48, Math.PI]} />
      </mesh>
      {/* walls of soft light either side, to the horizon */}
      {[-1, 1].map((s) => (
        <mesh key={`w${s}`} position={[s * (GATE_W / 2 + 2 + 150), 14, GATE_Z]}>
          <planeGeometry args={[300, 28]} />
          <meshBasicMaterial color="#fff4dc" transparent opacity={0.3 * walls} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {/* doors (swing inwards) */}
      {[-1, 1].map((s) => (
        <group key={`d${s}`} position={[s * (GATE_W / 2), 0, GATE_Z]} rotation={[0, -s * open * 1.3, 0]}>
          <mesh material={gold} position={[-s * GATE_W / 4, GATE_H * 0.4, 0]}>
            <boxGeometry args={[GATE_W / 2, GATE_H * 0.8, 0.3]} />
          </mesh>
        </group>
      ))}
      {/* the light in the opening */}
      <mesh position={[0, GATE_H * 0.45, GATE_Z - 0.6]}>
        <planeGeometry args={[GATE_W, GATE_H * 0.9]} />
        <meshBasicMaterial color="#fff2c8" transparent opacity={0.1 + 0.06 * full} depthWrite={false} />
      </mesh>
      {/* it looks full: crowded glowing domes and lights behind the gate */}
      {full > 0.01 &&
        crowd.map((c, i) => (
          <mesh key={`c${i}`} position={c.p}>
            <sphereGeometry args={[c.r, 10, 8]} />
            <meshBasicMaterial color={i % 3 ? "#ffe8a8" : "#fff8ec"} transparent opacity={full * (0.16 + 0.08 * Math.sin(t * 2 + c.ph))} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
        ))}
      {full > 0.02 && <FullCity full={full} t={t} />}
      <pointLight position={[0, 8, GATE_Z + 4]} color="#ffe6b0" intensity={40} distance={60} decay={1.5} />
    </group>
  );
};

/** "It seems full": behind the gate, tiers of white palaces with gold domes packed edge to edge, rising so that
 * they fill the whole opening, warm lights in every window; no empty place to stand. Grows with `full` 0..1. */
const FullCity: React.FC<{ full: number; t: number }> = ({ full }) => {
  const [ib, id, il] = useMemo(() => {
    const base = new THREE.BoxGeometry(2.6, 3, 2.6);
    base.translate(0, 1.5, 0);
    const dome = new THREE.SphereGeometry(1.3, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    dome.translate(0, 3, 0);
    const win = new THREE.PlaneGeometry(0.7, 1.1);
    win.translate(0, 1.4, 1.31);
    const pts: [number, number, number, number][] = [];
    for (let row = 0; row < 16; row++)
      for (let col = 0; col < 9; col++) {
        const z = GATE_Z - 6 - row * 3.4;
        const x = -11 + col * 2.75 + (row % 2) * 1.35 + (hash2(row, col) - 0.5) * 0.6;
        pts.push([x, row * 1.75, z, 0.85 + hash2(col, row) * 0.4]);
      }
    const mat = new THREE.MeshStandardMaterial({ color: "#fbf6ee", roughness: 0.35, emissive: "#ffe0b0", emissiveIntensity: 0.25 });
    const gold = new THREE.MeshStandardMaterial({ color: "#f0c860", metalness: 0.6, roughness: 0.3, emissive: "#6a4a10", emissiveIntensity: 0.5 });
    const lit = new THREE.MeshBasicMaterial({ color: "#ffd890" });
    const a = new THREE.InstancedMesh(base, mat, pts.length);
    const b = new THREE.InstancedMesh(dome, gold, pts.length);
    const c = new THREE.InstancedMesh(win, lit, pts.length);
    const o = new THREE.Object3D();
    pts.forEach(([x, y, z, s], i) => {
      o.position.set(x, y, z);
      o.scale.setScalar(s);
      o.updateMatrix();
      a.setMatrixAt(i, o.matrix);
      b.setMatrixAt(i, o.matrix);
      c.setMatrixAt(i, o.matrix);
    });
    return [a, b, c];
  }, []);
  return (
    <group scale={[1, Math.max(0.01, full), 1]}>
      <primitive object={ib} />
      <primitive object={id} />
      <primitive object={il} />
    </group>
  );
};

/** The garden beyond the gate, as wide as the world (seen whole from the sky). */
export const GardenWorld: React.FC<{ t: number }> = ({ t }) => {
  const terrain = useMemo(() => {
    const g = new THREE.PlaneGeometry(1600, 1400, 160, 140);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    const col: number[] = [];
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i);
      const h = Math.max(0, 6 * Math.sin(x * 0.012) * Math.cos(z * 0.01) + 4 * Math.sin(x * 0.031 + z * 0.02) + 2);
      // flat near the gate (local z = +700) and along the walk (|x| small)
      p.setY(i, h * Math.min(1, Math.abs(z - 700) / 120) * Math.min(1, Math.max(0, Math.abs(x) - 30) / 60));
      c.setHSL(0.27 + 0.05 * Math.sin(x * 0.02), 0.55, 0.32 + h * 0.02);
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  const trees = useMemo(() => {
    const trunk = new THREE.CylinderGeometry(0.25, 0.4, 3, 6);
    trunk.translate(0, 1.5, 0);
    const crown = new THREE.SphereGeometry(2.2, 10, 8);
    crown.translate(0, 4.4, 0);
    const n = 700;
    const it = new THREE.InstancedMesh(trunk, new THREE.MeshStandardMaterial({ color: "#6a4a2a" }), n);
    const ic = new THREE.InstancedMesh(crown, new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.8 }), n);
    const o = new THREE.Object3D();
    const cc = new THREE.Color();
    for (let i = 0; i < n; i++) {
      let x = (hash2(i, 1) - 0.5) * 900;
      const z = GATE_Z - 8 - hash2(i, 2) * 650;
      if (Math.abs(x) < 34 && z > GATE_Z - 320) x += Math.sign(x || 1) * 34; // keep his walk clear
      o.position.set(x, 1.5 * Math.sin(x * 0.012) + 1, z);
      o.scale.setScalar(0.8 + hash2(i, 3) * 1.4);
      o.updateMatrix();
      it.setMatrixAt(i, o.matrix);
      ic.setMatrixAt(i, o.matrix);
      const fruit = hash2(i, 4);
      cc.set(fruit > 0.85 ? "#e8f0a0" : fruit > 0.7 ? "#f0c0d8" : "#3a8a3a").multiplyScalar(0.8 + hash2(i, 5) * 0.4);
      ic.setColorAt(i, cc);
    }
    return [it, ic];
  }, []);
  const palaces = useMemo(() => {
    const base = new THREE.CylinderGeometry(3, 3.4, 4, 16);
    base.translate(0, 2, 0);
    const dome = new THREE.SphereGeometry(3, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    dome.translate(0, 4, 0);
    const n = 140;
    const mat = new THREE.MeshStandardMaterial({ color: "#fbf6ee", roughness: 0.3, emissive: "#ffe8c0", emissiveIntensity: 0.25 });
    const gold = new THREE.MeshStandardMaterial({ color: "#f0d080", metalness: 0.6, roughness: 0.3, emissive: "#5a4010", emissiveIntensity: 0.4 });
    const ib = new THREE.InstancedMesh(base, mat, n);
    const id = new THREE.InstancedMesh(dome, gold, n);
    const o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      let x = (hash2(i, 11) - 0.5) * 1000;
      const z = GATE_Z - 30 - hash2(i, 12) * 640;
      if (Math.abs(x) < 30 && z > GATE_Z - 320) x += Math.sign(x || 1) * 30;
      o.position.set(x, 1, z);
      o.scale.setScalar(1 + hash2(i, 13) * 2.5);
      o.updateMatrix();
      ib.setMatrixAt(i, o.matrix);
      id.setMatrixAt(i, o.matrix);
    }
    return [ib, id];
  }, []);
  const riverTex = useMemo(
    () =>
      canvasTex(64, 512, (c) => {
        c.fillStyle = "#bfe8ff";
        c.fillRect(0, 0, 64, 512);
        for (let i = 0; i < 300; i++) {
          c.fillStyle = `rgba(255,255,255,${0.2 + hash2(i, 1) * 0.5})`;
          c.fillRect(hash2(i, 2) * 64, hash2(i, 3) * 512, 6 + hash2(i, 4) * 12, 2);
        }
      }, [1, 20]),
    [],
  );
  riverTex.offset.y = -t * 0.08;
  const rivers = [-180, -18, 90, 240].map((x0, i) => {
    const amp = i === 1 ? 8 : 40; // river #1 runs beside his walk (flat ground)
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 30; k++) {
      const z = GATE_Z - 10 - k * 22;
      pts.push(new THREE.Vector3(x0 + amp * Math.sin(k * 0.45 + i), 0.6, z));
    }
    return { curve: new THREE.CatmullRomCurve3(pts), w: 6 + i * 2 };
  });
  return (
    <group>
      <mesh geometry={terrain} position={[0, 0, GATE_Z - 700]}>
        <meshStandardMaterial vertexColors roughness={0.95} />
      </mesh>
      {trees.map((m, i) => (
        <primitive key={`t${i}`} object={m} />
      ))}
      {palaces.map((m, i) => (
        <primitive key={`p${i}`} object={m} />
      ))}
      {rivers.map((r, i) => (
        <mesh key={`r${i}`} scale={[1, 0.08, 1]}>
          <tubeGeometry args={[r.curve, 120, r.w / 2, 4, false]} />
          <meshStandardMaterial map={riverTex} color="#7ec4f0" emissive="#5aa8e8" emissiveIntensity={0.22} roughness={0.15} metalness={0.2} />
        </mesh>
      ))}
      {/* clouds low over the garden */}
      {Array.from({ length: 30 }, (_, i) => (
        <mesh key={`k${i}`} position={[(hash2(i, 21) - 0.5) * 900 + t * 1.2, 70 + hash2(i, 22) * 40, GATE_Z - 60 - hash2(i, 23) * 600]} scale={[30 + hash2(i, 24) * 40, 6, 16 + hash2(i, 25) * 20]}>
          <sphereGeometry args={[1, 14, 8]} />
          <meshStandardMaterial color="#ffffff" transparent opacity={0.75} depthWrite={false} roughness={1} emissive="#fff4e0" emissiveIntensity={0.2} />
        </mesh>
      ))}
      <Birds t={t} from={[-60, 26, GATE_Z - 40]} dir={[1, 0.02, -0.3]} n={12} speed={5} color="#f8f4ea" />
    </group>
  );
};

/** The man's own palace (the near one he walks to at the end). */
export const HisPalace: React.FC<{ at: V3; t: number }> = ({ at, t }) => {
  const mat = useMemo(pearl, []);
  const gold = useMemo(() => new THREE.MeshStandardMaterial({ color: "#e8c060", metalness: 0.7, roughness: 0.3, emissive: "#5a4010", emissiveIntensity: 0.5 }), []);
  return (
    <group position={at}>
      <mesh material={mat} position={[0, 4, 0]}>
        <boxGeometry args={[18, 8, 12]} />
      </mesh>
      <mesh material={gold} position={[0, 8, 0]}>
        <sphereGeometry args={[5.5, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh material={mat} position={[s * 10, 7, 0]}>
            <cylinderGeometry args={[0.9, 1.1, 14, 16]} />
          </mesh>
          <mesh material={gold} position={[s * 10, 14.6, 0]}>
            <coneGeometry args={[1.1, 2.4, 16]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 3, 6.05]}>
        <planeGeometry args={[4, 6]} />
        <meshBasicMaterial color="#fff0c0" />
      </mesh>
      <pointLight position={[0, 4, 9]} color="#ffe0a0" intensity={8 + 2 * Math.sin(t * 2)} distance={20} />
    </group>
  );
};
