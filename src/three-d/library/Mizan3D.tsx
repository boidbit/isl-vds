// Hybrid 3D set for register-aur-parchi (Tirmidhi 2639, the Hadith of the Card), tasawwur (imagination).
// Nothing here depicts Allah or angels: an endless dusk plain (indigo-violet sky, slate ground, silver mist), the
// waiting crowd of all creation as far rows of small figures, a man's 99 scrolls unrolled on the ground to the
// horizon, the card (bitaqa) with a warm living glow, and the scale (mizan) of bronze and gold.
//  - MizanPlain: sky dome + ground + cool rim lights + far mist pillars.
//  - FarCrowd: rows of small standing figures in arcs (instanced), gently swaying.
//  - Scrolls99: 99 parchment ribbons fanning out from `origin` towards -z, unrolling with `k` 0..1; `fold` 0..1 rolls
//    them back up into rolls that lift away.
//  - ScrollPile: a mound of rolled scrolls (on the pan).
//  - Bitaqa: the small card, glow 0..1, spins gently.
//  - Mizan: the scale; `tilt` degrees (+ = left pan down); `pileK` / `cardK` show the load on each pan.
// All motion comes from `t` (seconds); random is seeded (hash2).

import React, { useMemo } from "react";
import * as THREE from "three";
import { canvasTex, hash2, type V3 } from "./World3D";
import { GardenSky } from "./Baagh3D";

export const MIZAN_AT: V3 = [0, 0, -18];
export const MIZAN_H = 11; // beam height
export const MIZAN_ARM = 7; // half beam length
export const PAN_DROP = 6.4; // chains: beam end -> pan
export const MIZAN_SKY = { top: "#15133a", mid: "#41356a", low: "#c3907e" };

const groundTex = () =>
  canvasTex(
    512,
    512,
    (c) => {
      c.fillStyle = "#3a3d52";
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 2200; i++) {
        c.fillStyle = `hsla(${228 + hash2(i, 1) * 30}, ${10 + hash2(i, 2) * 18}%, ${22 + hash2(i, 3) * 26}%, 0.5)`;
        c.beginPath();
        c.ellipse(
          hash2(i, 4) * 512,
          hash2(i, 5) * 512,
          2 + hash2(i, 6) * 16,
          1 + hash2(i, 7) * 4,
          hash2(i, 8) * 3,
          0,
          Math.PI * 2,
        );
        c.fill();
      }
      // silver dust glints
      for (let i = 0; i < 260; i++) {
        c.fillStyle = `rgba(220,225,255,${0.25 + hash2(i, 9) * 0.4})`;
        c.fillRect(hash2(i, 10) * 512, hash2(i, 11) * 512, 1.5, 1.5);
      }
      // fine cracks
      c.strokeStyle = "rgba(20,20,34,0.55)";
      c.lineWidth = 1.4;
      for (let i = 0; i < 40; i++) {
        let x = hash2(i, 12) * 512;
        let y = hash2(i, 13) * 512;
        c.beginPath();
        c.moveTo(x, y);
        for (let j = 0; j < 5; j++) {
          x += (hash2(i, j + 20) - 0.5) * 60;
          y += (hash2(i, j + 30) - 0.5) * 60;
          c.lineTo(x, y);
        }
        c.stroke();
      }
    },
    [40, 40],
  );

const parchTex = () =>
  canvasTex(256, 1024, (c) => {
    const g = c.createLinearGradient(0, 0, 256, 0);
    g.addColorStop(0, "#b89a6c");
    g.addColorStop(0.08, "#e6d3aa");
    g.addColorStop(0.92, "#e2cda0");
    g.addColorStop(1, "#b09064");
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 1024);
    // stains
    for (let i = 0; i < 60; i++) {
      c.fillStyle = `rgba(120,86,40,${0.04 + hash2(i, 1) * 0.08})`;
      c.beginPath();
      c.arc(
        hash2(i, 2) * 256,
        hash2(i, 3) * 1024,
        6 + hash2(i, 4) * 30,
        0,
        Math.PI * 2,
      );
      c.fill();
    }
    // dense lines of dark writing (unreadable at this scale; no words)
    for (let y = 20; y < 1010; y += 13) {
      let x = 22;
      while (x < 230) {
        const w = 8 + hash2(x, y) * 26;
        c.fillStyle = `rgba(36,24,20,${0.55 + hash2(y, x) * 0.3})`;
        c.fillRect(
          x,
          y,
          Math.min(w, 232 - x),
          3 + (hash2(x + 1, y) > 0.7 ? 2 : 0),
        );
        x += w + 4 + hash2(x + 2, y) * 6;
      }
    }
  });

const cardTex = () =>
  canvasTex(512, 320, (c) => {
    const g = c.createRadialGradient(256, 160, 20, 256, 160, 300);
    g.addColorStop(0, "#fffaf0");
    g.addColorStop(1, "#f1dfb4");
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 320);
    c.strokeStyle = "#c8972e";
    c.lineWidth = 10;
    c.strokeRect(14, 14, 484, 292);
    c.lineWidth = 3;
    c.strokeRect(32, 32, 448, 256);
    // two lines of gold "script" (the shahada is drawn readable in the 2D close-up)
    c.fillStyle = "#a8741a";
    for (const [y, w] of [
      [120, 340],
      [196, 390],
    ] as const) {
      let x = 256 + w / 2;
      while (x > 256 - w / 2) {
        const s = 14 + hash2(x, y) * 34;
        c.beginPath();
        c.ellipse(x - s / 2, y, s / 2, 5 + hash2(y, x) * 6, 0, 0, Math.PI * 2);
        c.fill();
        if (hash2(x, y + 1) > 0.5) c.fillRect(x - 4, y - 30, 4, 30);
        x -= s + 6;
      }
    }
  });

/** Sky, ground and light of the plain. `warm` 0..1 lifts the light toward gold (after the card appears). */
export const MizanPlain: React.FC<{ t: number; warm?: number }> = ({
  t,
  warm = 0,
}) => {
  const tex = useMemo(groundTex, []);
  const sky = {
    top: new THREE.Color(MIZAN_SKY.top)
      .lerp(new THREE.Color("#2a2250"), warm)
      .getStyle(),
    mid: new THREE.Color(MIZAN_SKY.mid)
      .lerp(new THREE.Color("#8a5a6a"), warm)
      .getStyle(),
    low: new THREE.Color(MIZAN_SKY.low)
      .lerp(new THREE.Color("#ffcf8a"), warm)
      .getStyle(),
  };
  return (
    <>
      <GardenSky cols={sky} sun={[0, 0.06, -1]} sunPower={0.6 + 0.8 * warm} />
      <hemisphereLight args={["#b8b8f0", "#2a2438", 0.9]} />
      <ambientLight intensity={0.35} color="#c8c4ff" />
      <directionalLight
        position={[0, 14, -80]}
        intensity={1.6 + 0.8 * warm}
        color={new THREE.Color("#ffb890").lerp(
          new THREE.Color("#ffd890"),
          warm,
        )}
      />
      <directionalLight
        position={[30, 20, 40]}
        intensity={0.9}
        color="#9aa8ff"
      />
      <directionalLight
        position={[-12, 16, 30]}
        intensity={1.1 + 0.6 * warm}
        color={new THREE.Color("#e8c8ff").lerp(
          new THREE.Color("#ffe0b0"),
          warm,
        )}
      />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -60]}>
        <planeGeometry args={[800, 800]} />
        <meshStandardMaterial map={tex} roughness={0.95} metalness={0.05} />
      </mesh>
      {/* far mist pillars on the horizon, slowly breathing */}
      {Array.from({ length: 11 }, (_, i) => {
        const x = -220 + i * 44 + hash2(i, 2) * 14;
        const z = -220 - hash2(i, 3) * 90;
        return (
          <mesh key={i} position={[x, 50, z]}>
            <cylinderGeometry
              args={[
                3 + hash2(i, 4) * 4,
                7 + hash2(i, 5) * 6,
                100,
                16,
                1,
                true,
              ]}
            />
            <meshBasicMaterial
              color="#d8c8ff"
              transparent
              opacity={0.06 + 0.03 * Math.sin(t * 0.6 + i)}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        );
      })}
    </>
  );
};

/** All creation waiting: rows of robed figures in arcs around the origin (behind +z and to the sides), instanced. */
export const FarCrowd: React.FC<{ t: number; r0?: number; rows?: number }> = ({
  t,
  r0 = 12,
  rows = 26,
}) => {
  const { parts, list } = useMemo(() => {
    const robe = new THREE.CylinderGeometry(0.17, 0.33, 1.38, 10);
    robe.translate(0, 0.69, 0);
    const shoulders = new THREE.SphereGeometry(0.24, 10, 6);
    shoulders.scale(1, 0.55, 0.75);
    shoulders.translate(0, 1.38, 0);
    const head = new THREE.SphereGeometry(0.13, 10, 8);
    head.scale(0.9, 1.05, 0.95);
    head.translate(0, 1.6, 0);
    const cloth = new THREE.MeshStandardMaterial({
      color: "#ffffff",
      roughness: 0.9,
    });
    const skin = new THREE.MeshStandardMaterial({
      color: "#8a6450",
      roughness: 0.8,
    });
    const l: { x: number; z: number; s: number; ph: number; c: THREE.Color }[] =
      [];
    for (let r = 0; r < rows; r++) {
      const rad = r0 + r * 2.0 + r * r * 0.06;
      const n = Math.floor(rad * 2.6);
      for (let i = 0; i < n; i++) {
        // the arc leaves the front (-z) open for the scrolls and the scale
        const a =
          (-0.62 + (1.24 * i) / n) * Math.PI + (hash2(r, i) - 0.5) * 0.03;
        const x = Math.sin(a) * rad;
        const z = Math.cos(a) * rad;
        if (z < -4) continue;
        const shade = 0.72 + hash2(i, r + 3) * 0.28;
        const c = new THREE.Color(
          hash2(r, i + 5) > 0.8 ? "#c8c0b0" : "#ece8e0",
        ).multiplyScalar(shade);
        l.push({
          x: x + (hash2(i, r) - 0.5) * 0.7,
          z: z + (hash2(r, i + 7) - 0.5) * 0.7,
          s: 0.88 + hash2(i + 3, r) * 0.22,
          ph: hash2(i, r + 9) * 6,
          c,
        });
      }
    }
    const mk = (g: THREE.BufferGeometry, m: THREE.Material, col: boolean) => {
      const im = new THREE.InstancedMesh(g, m, l.length);
      if (col) l.forEach((p, i) => im.setColorAt(i, p.c));
      return im;
    };
    return {
      parts: [
        mk(robe, cloth, true),
        mk(shoulders, cloth, true),
        mk(head, cloth, true),
      ],
      list: l,
    };
  }, [r0, rows]);
  const o = useMemo(() => new THREE.Object3D(), []);
  list.forEach((p, i) => {
    o.position.set(p.x, 0, p.z);
    o.rotation.set(
      0.025 * Math.sin(t * 0.8 + p.ph),
      Math.atan2(-p.x, -p.z) + Math.PI,
      0.02 * Math.sin(t * 0.6 + p.ph),
    );
    o.scale.setScalar(p.s);
    o.updateMatrix();
    for (const im of parts) im.setMatrixAt(i, o.matrix);
  });
  for (const im of parts) im.instanceMatrix.needsUpdate = true;
  return (
    <>
      {parts.map((im, i) => (
        <primitive key={i} object={im} />
      ))}
    </>
  );
};

/** A seeded fan of 99 scrolls from `origin` towards -z; `k` 0..1 unrolls; `fold` 0..1 rolls them up and lifts. */
export const Scrolls99: React.FC<{
  origin: V3;
  k: number;
  fold?: number;
  t: number;
  maxLen?: number;
}> = ({ origin, k, fold = 0, t, maxLen = 260 }) => {
  const tex = useMemo(parchTex, []);
  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.85,
        side: THREE.DoubleSide,
      }),
    [tex],
  );
  const roll = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#efdcb0", roughness: 0.8, emissive: "#3a2a14", emissiveIntensity: 0.4 }),
    [],
  );
  const cap = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#6a4422",
        roughness: 0.6,
        metalness: 0.2,
      }),
    [],
  );
  const items = useMemo(
    () =>
      Array.from({ length: 99 }, (_, i) => {
        const a = ((i / 98 - 0.5) * 1.5 + (hash2(i, 1) - 0.5) * 0.02) * 1; // fan angle (rad)
        const len = maxLen * (0.55 + 0.45 * hash2(i, 2));
        const w = 1.0 + hash2(i, 3) * 0.35;
        const delay = Math.abs(i - 49) / 49;
        const start = 1.6 + hash2(i, 4) * 1.2;
        return { a, len, w, delay, start, y: 0.012 + (i % 7) * 0.003 };
      }),
    [maxLen],
  );
  return (
    <group position={origin}>
      {items.map((s, i) => {
        const kk = Math.max(0, Math.min(1, (k * 1.5 - s.delay * 0.5) / 1));
        const e = 1 - Math.pow(1 - kk, 3);
        const L = Math.max(0.01, s.len * e * (1 - fold));
        const lift = fold * (3 + 10 * hash2(i, 6));
        const dx = Math.sin(s.a);
        const dz = -Math.cos(s.a);
        const x0 = dx * s.start;
        const z0 = dz * s.start;
        if (kk <= 0) return null;
        const flutter = 0.05 * Math.sin(t * 2 + i);
        return (
          <group
            key={i}
            position={[x0, s.y + lift, z0]}
            rotation={[0, -s.a, 0]}
          >
            <mesh
              material={mat}
              position={[0, 0, -L / 2]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <planeGeometry args={[s.w, L]} />
            </mesh>
            {/* the roll at the far end, rolling away */}
            <group
              position={[0, 0.16 + flutter * 0.2, -L]}
              rotation={[(-L / 0.16) % (Math.PI * 2), 0, 0]}
            >
              <mesh material={roll} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.16, 0.16, s.w, 12]} />
              </mesh>
            </group>
            
          </group>
        );
      })}
    </group>
  );
};

/** A mound of rolled scrolls (seeded), centred on its base. */
export const ScrollPile: React.FC<{ r?: number; n?: number }> = ({
  r = 2,
  n = 99,
}) => {
  const roll = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#d9c194", roughness: 0.8 }),
    [],
  );
  const dark = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#b89a68", roughness: 0.8 }),
    [],
  );
  const list = useMemo(
    () =>
      Array.from({ length: n }, (_, i) => {
        const layer = Math.floor(Math.sqrt(i / n) * 5);
        const rad = r * (1 - layer / 5.5) * Math.sqrt(hash2(i, 1));
        const a = hash2(i, 2) * Math.PI * 2;
        return {
          p: [Math.cos(a) * rad, 0.2 + layer * 0.36, Math.sin(a) * rad] as V3,
          ry: hash2(i, 3) * Math.PI,
          len: 0.9 + hash2(i, 4) * 0.7,
          alt: i % 3 === 0,
        };
      }),
    [r, n],
  );
  return (
    <group>
      {list.map((s, i) => (
        <mesh
          key={i}
          material={s.alt ? dark : roll}
          position={s.p}
          rotation={[0, s.ry, Math.PI / 2]}
        >
          <cylinderGeometry args={[0.18, 0.18, s.len, 10]} />
        </mesh>
      ))}
    </group>
  );
};

/** The card: cream with gold border and gold writing, a living warm glow around it. */
export const Bitaqa: React.FC<{
  at: V3;
  t: number;
  glow?: number;
  s?: number;
  ry?: number;
  flat?: boolean;
}> = ({ at, t, glow = 1, s = 1, ry = 0, flat = false }) => {
  const tex = useMemo(cardTex, []);
  const halo = useMemo(
    () =>
      canvasTex(128, 128, (c) => {
        const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
        g.addColorStop(0, "rgba(255,230,160,1)");
        g.addColorStop(0.35, "rgba(255,200,110,0.45)");
        g.addColorStop(1, "rgba(255,180,80,0)");
        c.fillStyle = g;
        c.fillRect(0, 0, 128, 128);
      }),
    [],
  );
  const pulse = 0.85 + 0.15 * Math.sin(t * 3.1);
  return (
    <group
      position={at}
      rotation={
        flat
          ? [-Math.PI / 2, 0, ry]
          : [
              0.05 * Math.sin(t * 1.3),
              ry + 0.18 * Math.sin(t * 0.9),
              0.03 * Math.sin(t * 1.7),
            ]
      }
      scale={s}
    >
      <mesh>
        <planeGeometry args={[0.5, 0.31]} />
        <meshStandardMaterial
          map={tex}
          emissive="#ffd890"
          emissiveIntensity={0.55 * glow}
          emissiveMap={tex}
          roughness={0.6}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh position={[0, 0, -0.01]} scale={[3.2, 3.2, 1]}>
        <planeGeometry args={[0.5, 0.5]} />
        <meshBasicMaterial
          map={halo}
          transparent
          opacity={0.9 * glow * pulse}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
        />
      </mesh>
      <pointLight color="#ffcf80" intensity={6 * glow} distance={6} decay={2} />
    </group>
  );
};

/** Where a pan hangs (its centre) for a given tilt; side -1 = left, +1 = right. */
export const panAt = (side: -1 | 1, tilt: number): V3 => {
  const a = (-tilt * Math.PI) / 180;
  const x = MIZAN_AT[0] + side * MIZAN_ARM * Math.cos(a);
  const y = MIZAN_H - side * MIZAN_ARM * Math.sin(a) - PAN_DROP;
  return [x, y, MIZAN_AT[2]];
};

const Chain: React.FC<{ a: V3; b: V3; mat: THREE.Material }> = ({
  a,
  b,
  mat,
}) => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = d.length();
  const mid: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const q = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    d.normalize(),
  );
  return (
    <mesh material={mat} position={mid} quaternion={q}>
      <cylinderGeometry args={[0.035, 0.035, len, 6]} />
    </mesh>
  );
};

/** The scale. `tilt` + = left pan down. `pile` 0..1 lowers the scroll mound onto the left pan, `card` the card. */
export const Mizan: React.FC<{
  t: number;
  tilt: number;
  pile?: number;
  card?: number;
  cardGlow?: number;
}> = ({ t, tilt, pile = 0, card = 0, cardGlow = 1 }) => {
  const gold = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#c9973a",
        metalness: 0.85,
        roughness: 0.32,
        emissive: "#3a2408",
        emissiveIntensity: 0.3,
      }),
    [],
  );
  const bronze = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#7a5228",
        metalness: 0.7,
        roughness: 0.45,
      }),
    [],
  );
  const stone = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#4a465e", roughness: 0.85 }),
    [],
  );
  const a = (-tilt * Math.PI) / 180;
  const top: V3 = [MIZAN_AT[0], MIZAN_H, MIZAN_AT[2]];
  const ends = ([-1, 1] as const).map(
    (s) =>
      [
        top[0] + s * MIZAN_ARM * Math.cos(a),
        top[1] - s * MIZAN_ARM * Math.sin(a),
        top[2],
      ] as V3,
  );
  const pans = ([-1, 1] as const).map((s) => panAt(s, tilt));
  const sway = 0.02 * Math.sin(t * 1.1);
  return (
    <group>
      {/* stepped stone base */}
      {[0, 1, 2].map((i) => (
        <mesh
          key={i}
          material={stone}
          position={[MIZAN_AT[0], 0.25 + i * 0.5, MIZAN_AT[2]]}
        >
          <cylinderGeometry args={[3.2 - i * 0.8, 3.4 - i * 0.8, 0.5, 40]} />
        </mesh>
      ))}
      {/* pillar with gold rings */}
      <mesh
        material={bronze}
        position={[MIZAN_AT[0], 1.5 + (MIZAN_H - 1.5) / 2, MIZAN_AT[2]]}
      >
        <cylinderGeometry args={[0.32, 0.5, MIZAN_H - 1.5, 24]} />
      </mesh>
      {[2.2, 5, 8, 10.2].map((y, i) => (
        <mesh key={i} material={gold} position={[MIZAN_AT[0], y, MIZAN_AT[2]]}>
          <torusGeometry args={[0.48 - y * 0.012, 0.08, 10, 30]} />
        </mesh>
      ))}
      {/* the crown and the pointer */}
      <mesh material={gold} position={[top[0], top[1] + 0.7, top[2]]}>
        <sphereGeometry args={[0.55, 24, 16]} />
      </mesh>
      <mesh material={gold} position={[top[0], top[1] + 1.5, top[2]]}>
        <coneGeometry args={[0.18, 1.2, 16]} />
      </mesh>
      {/* the beam */}
      <group position={top} rotation={[0, 0, -a]}>
        <mesh material={gold}>
          <boxGeometry args={[MIZAN_ARM * 2 + 0.4, 0.32, 0.32]} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} material={gold} position={[s * MIZAN_ARM, 0, 0]}>
            <sphereGeometry args={[0.3, 16, 12]} />
          </mesh>
        ))}
        <mesh material={bronze} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.7, 0.12, 10, 30]} />
        </mesh>
      </group>
      {/* chains and pans */}
      {pans.map((p, i) => {
        const e = ends[i];
        const pp: V3 = [p[0] + sway * (i ? -1 : 1), p[1], p[2]];
        return (
          <group key={i}>
            {[0, 1, 2].map((j) => {
              const ang = (j / 3) * Math.PI * 2 + 0.4;
              return (
                <Chain
                  key={j}
                  a={e}
                  b={[
                    pp[0] + Math.cos(ang) * 2.1,
                    pp[1] + 0.35,
                    pp[2] + Math.sin(ang) * 2.1,
                  ]}
                  mat={gold}
                />
              );
            })}
            <mesh material={gold} position={pp} rotation={[Math.PI, 0, 0]}>
              <sphereGeometry
                args={[2.3, 36, 12, 0, Math.PI * 2, 0, Math.PI / 3.2]}
              />
            </mesh>
            <mesh
              material={bronze}
              position={[pp[0], pp[1] + 0.33, pp[2]]}
              rotation={[Math.PI / 2, 0, 0]}
            >
              <torusGeometry args={[2.12, 0.07, 8, 40]} />
            </mesh>
            {i === 0 && pile > 0 && (
              <group position={[pp[0], pp[1] - 0.6 + 9 * (1 - pile), pp[2]]}>
                <ScrollPile r={1.9} n={99} />
              </group>
            )}
            {i === 1 && card > 0 && (
              <Bitaqa
                at={[pp[0], pp[1] + 0.05 + 5 * (1 - card), pp[2] + 0.2]}
                t={t}
                glow={cardGlow}
                s={1.6}
                flat={card >= 1}
              />
            )}
          </group>
        );
      })}
    </group>
  );
};

/** Gold sparks rising (after the card wins). */
export const RisingSparks: React.FC<{
  at: V3;
  t: number;
  k: number;
  n?: number;
}> = ({ at, t, k, n = 40 }) => (
  <group position={at}>
    {Array.from({ length: n }, (_, i) => {
      const life = (t * 0.5 + hash2(i, 1)) % 1;
      const r = 0.5 + hash2(i, 2) * 3;
      const a = hash2(i, 3) * Math.PI * 2 + t * 0.3;
      return (
        <mesh key={i} position={[Math.cos(a) * r, life * 9, Math.sin(a) * r]}>
          <sphereGeometry args={[0.05 + hash2(i, 4) * 0.05, 6, 4]} />
          <meshBasicMaterial
            color="#ffd77a"
            transparent
            opacity={k * (1 - life)}
          />
        </mesh>
      );
    })}
  </group>
);
