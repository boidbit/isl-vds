// Roti3D: hybrid-3D sets for kabhi-khaali-na-hone-wala-haath (Sahih al-Bukhari 7419 + 4684: "Allah's Right Hand is
// full; spending day and night does not lessen it… since He created the heavens and the earth"). Two places, each
// drawn alone at the origin (a scene shows one place at a time):
//  - Dukan: a monsoon river-bank roti stall in the rain: bamboo poles under a rusty corrugated tin roof (a drip line
//    along its front edge), a mud chulha with live embers (real point light), an iron tava with the last roti
//    (it can puff, flip, lift off), steam, an empty flour tin, an empty brass paraat, folded empty sacks, a clay
//    matka, firewood, a faded tarp, banana trees, a muddy bank with puddles and rain rings, a wide grey-green river
//    with a tied boat, misty hills. `dusk` 0..1 dims it to a green-grey dusk; `moon` brings a full moon over the river.
//  - Wadi: one river valley through all of time. `era` 0..1: bare black rock under the first storms (lightning) →
//    the river cuts and fills → grass climbs the slopes, a forest grows → birds → huts and fields on the terraces →
//    dusk with a chulha smoke and a warm door from every hut. Clouds race (a time-lapse), the sun wheels over (`sunA`),
//    `moon` lifts a full moon over the far hills. A sparrow can peck grain on a river stone (`SPARROW`).
// Driven by t (seconds) and plain numbers only; no clock, no Math.random. Allah is never shown in any form: no hand,
// no light from above, no figure. Nothing here stands for Him; the narration alone speaks of Him.

import React, { useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { canvasTex, hash2, type V3 } from "./World3D";
import { Flock3D } from "./Feel3D";
import { EnvGrad, SkyDome, type SkyDef } from "./Sui3D";

const H = (i: number, k: number) => hash2(i * 1.37 + k * 0.11, k * 3.7 + i * 0.013);
const ss = (a: number, b: number, x: number) => {
  const k = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const fract = (x: number) => x - Math.floor(x);
const C = (a: string, b: string, k: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), Math.max(0, Math.min(1, k))).getHexString();

// ------------------------------------------------------------------ shared: rain, rings, steam, moon, lightning
/** Rain streaks in a box round `c` (they stay put in the world while the box follows the camera). `skip` keeps
 * drops out of a roof's shelter. */
export const Rain3D: React.FC<{ c: V3; t: number; n?: number; size?: V3; amount?: number; len?: number; speed?: number; color?: string; opacity?: number; skip?: (x: number, z: number) => boolean; wind?: number }> = ({
  c,
  t,
  n = 5000,
  size = [16, 10, 16],
  amount = 1,
  len = 0.42,
  speed = 9,
  color = "#d4e0dc",
  opacity = 0.32,
  skip,
  wind = 0.1,
}) => {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, fog: true }), n);
    m.frustumCulled = false;
    return m;
  }, [n, color, opacity]);
  const o = useMemo(() => new THREE.Object3D(), []);
  const wrap = (v: number, base: number, s: number) => base + ((((v - base + s / 2) % s) + s) % s) - s / 2;
  const on = Math.floor(n * Math.max(0, Math.min(1, amount)));
  for (let i = 0; i < n; i++) {
    const x = wrap(H(i, 1) * 997 + t * speed * wind, c[0], size[0]);
    const z = wrap(H(i, 2) * 991, c[2], size[2]);
    const y = wrap(H(i, 3) * 983 - t * speed * (0.85 + H(i, 4) * 0.3), c[1], size[1]);
    const hide = i >= on || y < -0.3 || (skip ? skip(x, z) : false);
    o.position.set(x, y, z);
    o.rotation.set(0, 0, wind * 0.9);
    const w = 0.006 + H(i, 5) * 0.006;
    o.scale.set(hide ? 0 : w, hide ? 0 : len * (0.7 + H(i, 6) * 0.6), hide ? 0 : w);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

/** Expanding rain rings on a flat surface (puddles, the river): additive, fading by instance colour. */
export const RainRings: React.FC<{ c: V3; t: number; n?: number; r?: number; y?: number; size?: number; period?: number; amount?: number; inside?: (x: number, z: number) => boolean }> = ({
  c,
  t,
  n = 300,
  r = 6,
  y = 0.01,
  size = 0.2,
  period = 0.7,
  amount = 1,
  inside,
}) => {
  const mesh = useMemo(() => {
    const g = new THREE.RingGeometry(0.82, 1, 28);
    g.rotateX(-Math.PI / 2);
    const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), n);
    m.frustumCulled = false;
    return m;
  }, [n]);
  const o = useMemo(() => new THREE.Object3D(), []);
  const col = useMemo(() => new THREE.Color(), []);
  for (let i = 0; i < n; i++) {
    const ph = t / period + H(i, 1);
    const cyc = Math.floor(ph);
    const k = fract(ph);
    const x = c[0] + (hash2(i * 3.1 + cyc * 0.71, 11) - 0.5) * 2 * r;
    const z = c[2] + (hash2(i * 1.7 + cyc * 0.37, 23) - 0.5) * 2 * r;
    const ok = i < n * amount && (inside ? inside(x, z) : true);
    o.position.set(x, y, z);
    o.scale.setScalar(ok ? size * (0.15 + k) : 0);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    mesh.setColorAt(i, col.setRGB(0.55, 0.62, 0.62).multiplyScalar(Math.pow(1 - k, 1.5)));
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return <primitive object={mesh} />;
};

/** Soft steam puffs rising from a point (a hot roti, a tava). */
export const Steam3D: React.FC<{ at: V3; t: number; amount?: number; n?: number; rise?: number; spread?: number; s?: number }> = ({ at, t, amount = 1, n = 16, rise = 0.55, spread = 0.12, s = 1 }) => {
  if (amount <= 0.01) return null;
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const k = fract(t * 0.45 + H(i, 1));
        const x = at[0] + (H(i, 2) - 0.5) * spread + Math.sin(t * 1.3 + i) * 0.03 * k * s + k * 0.06 * s;
        const z = at[2] + (H(i, 3) - 0.5) * spread;
        return (
          <mesh key={i} position={[x, at[1] + k * rise * s, z]} scale={(0.03 + k * 0.11) * s}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshBasicMaterial color="#f4f1ea" transparent opacity={0.16 * amount * Math.sin(k * Math.PI)} depthWrite={false} />
          </mesh>
        );
      })}
    </>
  );
};

/** A full moon far away in direction `dir` from `from` (fog-free, glowing). */
export const Moon3D: React.FC<{ from: V3; dir: V3; k: number; dist?: number; r?: number }> = ({ from, dir, k, dist = 700, r = 15 }) => {
  const map = useMemo(
    () =>
      canvasTex(256, 128, (c) => {
        c.fillStyle = "#fff6e0";
        c.fillRect(0, 0, 256, 128);
        for (let i = 0; i < 26; i++) {
          const x = hash2(i, 4) * 256,
            y = 20 + hash2(i, 5) * 88,
            rr = 6 + hash2(i, 6) * 22;
          const g = c.createRadialGradient(x, y, 1, x, y, rr);
          g.addColorStop(0, "rgba(170,160,140,0.55)");
          g.addColorStop(1, "rgba(170,160,140,0)");
          c.fillStyle = g;
          c.fillRect(0, 0, 256, 128);
        }
      }),
    [],
  );
  if (k <= 0.001) return null;
  const l = Math.hypot(...dir) || 1;
  const p: V3 = [from[0] + (dir[0] / l) * dist, from[1] + (dir[1] / l) * dist, from[2] + (dir[2] / l) * dist];
  return (
    <group position={p}>
      <mesh rotation={[0, -Math.PI / 2, 0]}>
        <sphereGeometry args={[r, 32, 20]} />
        <meshBasicMaterial map={map} color="#fff8e8" toneMapped={false} fog={false} transparent opacity={k} />
      </mesh>
      <mesh>
        <sphereGeometry args={[r * 2.4, 24, 16]} />
        <meshBasicMaterial color="#ffe8b0" transparent opacity={0.1 * k} depthWrite={false} toneMapped={false} fog={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <mesh>
        <sphereGeometry args={[r * 5, 24, 16]} />
        <meshBasicMaterial color="#c8d8e0" transparent opacity={0.05 * k} depthWrite={false} toneMapped={false} fog={false} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  );
};

/** A forked lightning bolt from a cloud base to the ground, shown while `k` > 0. */
const Bolt: React.FC<{ seed: number; from: V3; to: V3; k: number }> = ({ seed, from, to, k }) => {
  const geo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const N = 14;
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const j = i === 0 || i === N ? 0 : 1;
      pts.push(new THREE.Vector3(from[0] + (to[0] - from[0]) * u + (hash2(seed, i) - 0.5) * 22 * j, from[1] + (to[1] - from[1]) * u, from[2] + (to[2] - from[2]) * u + (hash2(seed, i + 40) - 0.5) * 12 * j));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.1), 60, 0.5, 5, false);
  }, [seed, from, to]);
  if (k <= 0.01) return null;
  return (
    <mesh geometry={geo}>
      <meshBasicMaterial color="#eef2ff" toneMapped={false} transparent opacity={k} fog={false} />
    </mesh>
  );
};

// ------------------------------------------------------------------ the roti
const rotiTex = () =>
  canvasTex(256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 10, 128, 128, 128);
    g.addColorStop(0, "#efd49c");
    g.addColorStop(0.8, "#e2bf80");
    g.addColorStop(1, "#c8955a");
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
    // char spots from the tava, and a dusting of flour
    for (let i = 0; i < 70; i++) {
      const x = 30 + hash2(i, 1) * 196,
        y = 30 + hash2(i, 2) * 196,
        r = 3 + hash2(i, 3) * 11;
      const rg = c.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, `rgba(${90 + hash2(i, 4) * 40},${50 + hash2(i, 5) * 20},20,${0.45 + hash2(i, 6) * 0.35})`);
      rg.addColorStop(1, "rgba(120,70,30,0)");
      c.fillStyle = rg;
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fill();
    }
    for (let i = 0; i < 300; i++) {
      c.fillStyle = `rgba(255,252,240,${0.15 + hash2(i, 9) * 0.25})`;
      c.fillRect(hash2(i, 7) * 256, hash2(i, 8) * 256, 2, 2);
    }
  });

/** One roti: a thin round with tava marks; `puff` 0..1 swells it like a phulka; `flip` turns it over. */
export const Roti3D: React.FC<{ at: V3; r?: number; puff?: number; flip?: number; yaw?: number; tilt?: number }> = ({ at, r = 0.15, puff = 0, flip = 0, yaw = 0, tilt = 0 }) => {
  const map = useMemo(rotiTex, []);
  return (
    <group position={at} rotation={[tilt + flip * Math.PI, yaw, 0]}>
      <mesh scale={[r, 0.006 + puff * r * 0.45, r]} castShadow>
        <sphereGeometry args={[1, 40, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial map={map} roughness={0.85} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} scale={[r, r, 1]}>
        <circleGeometry args={[1, 40]} />
        <meshStandardMaterial map={map} roughness={0.9} color="#e8d0a0" />
      </mesh>
    </group>
  );
};

// ------------------------------------------------------------------ the stall (Dukan)
export const DUKAN = {
  CHULHA: [0, 0, -0.45] as V3,
  TAVA_Y: 0.345,
  ROTI: [0, 0.352, -0.45] as V3,
  HERO: [-0.66, 0, -0.62] as V3,
  /** the traveller first stops just outside the drip line, then steps under the roof edge */
  TRAV_OUT: [1.45, 0, 1.95] as V3,
  TRAV_IN: [0.78, 0, 0.62] as V3,
  TIN: [-1.0, 0, 0.02] as V3,
  ROOF_FRONT: 1.42,
  ROOF_HALF_W: 1.8,
};
/** under the roof (no rain) */
export const underRoof = (x: number, z: number) => Math.abs(x) < DUKAN.ROOF_HALF_W && z < DUKAN.ROOF_FRONT && z > -1.45;

const mudTex = (base: string, seed: number, puddleDark = false) =>
  canvasTex(
    512,
    512,
    (c) => {
      c.fillStyle = base;
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 2400; i++) {
        const x = hash2(i, seed) * 512,
          y = hash2(i, seed + 1) * 512,
          r = 2 + hash2(i, seed + 2) * 16;
        c.fillStyle = `rgba(${hash2(i, 3) > 0.5 ? "200,190,160" : "30,24,16"},${0.04 + hash2(i, seed + 4) * 0.07})`;
        c.beginPath();
        c.arc(x, y, r, 0, Math.PI * 2);
        c.fill();
      }
      // foot and cart tracks
      c.strokeStyle = puddleDark ? "rgba(20,16,10,0.25)" : "rgba(40,30,20,0.18)";
      c.lineWidth = 7;
      for (let k = 0; k < 6; k++) {
        c.beginPath();
        c.moveTo(0, 60 + k * 80 + hash2(k, 5) * 30);
        c.bezierCurveTo(170, 40 + k * 80, 340, 100 + k * 80, 512, 60 + k * 80 + hash2(k, 6) * 30);
        c.stroke();
      }
    },
    [6, 6],
  );

const tinTex = () =>
  canvasTex(
    256,
    256,
    (c) => {
      c.fillStyle = "#7a7c78";
      c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 60; i++) {
        const x = hash2(i, 1) * 256;
        const w = 4 + hash2(i, 2) * 18;
        const g = c.createLinearGradient(0, 0, 0, 256);
        g.addColorStop(0, "rgba(140,70,30,0)");
        g.addColorStop(0.3 + hash2(i, 3) * 0.4, `rgba(${120 + hash2(i, 4) * 50},${55 + hash2(i, 5) * 25},25,${0.25 + hash2(i, 6) * 0.4})`);
        g.addColorStop(1, "rgba(140,70,30,0.05)");
        c.fillStyle = g;
        c.fillRect(x, 0, w, 256);
      }
    },
    [3, 1],
  );

/** Rusty corrugated tin roof: ridges run down the slope; front edge low (the drip line). */
const TinRoof: React.FC = () => {
  const { geo, mat } = useMemo(() => {
    const W = DUKAN.ROOF_HALF_W * 2 + 0.25,
      D = 3.05;
    const g = new THREE.PlaneGeometry(W, D, 120, 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin((p.getX(i) / 0.076) * Math.PI) * 0.014);
    g.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ map: tinTex(), metalness: 0.55, roughness: 0.55, side: THREE.DoubleSide, color: "#b8b8b0" });
    return { geo: g, mat: m };
  }, []);
  // front edge (z = 1.42) at y 2.12, back edge (z = -1.6) at y 2.5
  const slope = Math.atan2(0.38, 3.0);
  return <mesh geometry={geo} material={mat} position={[0, 2.31, -0.09]} rotation={[-Math.PI / 2 - slope, 0, 0]} castShadow receiveShadow />;
};

const Bamboo: React.FC<{ x: number; z: number; h: number }> = ({ x, z, h }) => (
  <group position={[x, 0, z]}>
    <mesh position={[0, h / 2, 0]} castShadow>
      <cylinderGeometry args={[0.042, 0.05, h, 10]} />
      <meshStandardMaterial color="#b49a5c" roughness={0.6} />
    </mesh>
    {Array.from({ length: Math.floor(h / 0.42) }, (_, i) => (
      <mesh key={i} position={[0, 0.3 + i * 0.42, 0]}>
        <torusGeometry args={[0.047, 0.008, 6, 14]} />
        <meshStandardMaterial color="#8a7240" roughness={0.7} />
      </mesh>
    ))}
  </group>
);

const lathe = (prof: (k: number) => number, h: number, n = 24) => {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= n; i++) pts.push(new THREE.Vector2(Math.max(0.001, prof(i / n)), (i / n) * h));
  return new THREE.LatheGeometry(pts, 36);
};

/** Mud chulha with live embers + an iron tava on top. */
const Chulha: React.FC<{ t: number; heat: number }> = ({ t, heat }) => {
  const geo = useMemo(() => lathe((k) => 0.34 - k * 0.07 + Math.sin(k * 9) * 0.006, 0.33), []);
  const fl = 1 + Math.sin(t * 13) * 0.1 + Math.sin(t * 23 + 1) * 0.07 + Math.sin(t * 5.1) * 0.06;
  const { CHULHA, TAVA_Y } = DUKAN;
  return (
    <group position={CHULHA}>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial color="#9a6440" roughness={0.95} />
      </mesh>
      {/* the fire mouth facing the front, with glowing embers and wood ends */}
      <mesh position={[0, 0.12, 0.27]} rotation={[0, 0, 0]}>
        <planeGeometry args={[0.24, 0.2]} />
        <meshBasicMaterial color="#1a0a04" />
      </mesh>
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} position={[(H(i, 1) - 0.5) * 0.18, 0.05 + H(i, 2) * 0.06, 0.2 + H(i, 3) * 0.06]} scale={0.022 + H(i, 4) * 0.02}>
          <sphereGeometry args={[1, 8, 6]} />
          <meshBasicMaterial color={H(i, 5) > 0.5 ? "#ff7a20" : "#ffb040"} toneMapped={false} transparent opacity={0.55 + 0.45 * Math.abs(Math.sin(t * (3 + H(i, 6) * 5) + i))} />
        </mesh>
      ))}
      {[-0.06, 0.05].map((x, i) => (
        <mesh key={i} position={[x, 0.07, 0.36]} rotation={[Math.PI / 2 - 0.15, 0, 0.2 - i * 0.4]}>
          <cylinderGeometry args={[0.022, 0.026, 0.3, 7]} />
          <meshStandardMaterial color="#3a2418" roughness={1} />
        </mesh>
      ))}
      <mesh position={[0, 0.16, 0.32]} scale={[0.14, 0.1 * fl, 0.05]}>
        <sphereGeometry args={[1, 12, 8]} />
        <meshBasicMaterial color="#ff8a30" transparent opacity={0.4} toneMapped={false} depthWrite={false} />
      </mesh>
      {/* tava: shallow iron disc */}
      <mesh position={[0, TAVA_Y - 0.008, 0]} castShadow>
        <cylinderGeometry args={[0.28, 0.25, 0.014, 40]} />
        <meshStandardMaterial color="#26221e" metalness={0.75} roughness={0.42} />
      </mesh>
      <mesh position={[0, TAVA_Y - 0.0005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.24, 0.28, 40]} />
        <meshStandardMaterial color="#3a2a20" metalness={0.6} roughness={0.5} emissive="#ff5010" emissiveIntensity={0.25 * heat} />
      </mesh>
      <pointLight position={[0, 0.22, 0.42]} intensity={4.2 * fl * heat} distance={5.5} decay={1.6} color="#ff9a48" castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-bias={-0.002} />
    </group>
  );
};

const BananaTree: React.FC<{ at: V3; t: number; s?: number; ph?: number }> = ({ at, t, s = 1, ph = 0 }) => {
  const leaf = useMemo(() => {
    const g = new THREE.PlaneGeometry(0.45, 1.8, 2, 10);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) / 1.8 + 0.5;
      p.setX(i, p.getX(i) * Math.sin(Math.min(1, y * 1.05) * Math.PI) * 1.2);
      p.setZ(i, -y * y * 0.9 + Math.abs(p.getX(i)) * 0.25);
    }
    g.translate(0, 0.9, 0);
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <group position={at} scale={s}>
      <mesh position={[0, 1.1, 0]} castShadow>
        <cylinderGeometry args={[0.1, 0.15, 2.2, 10]} />
        <meshStandardMaterial color="#6a7a4a" roughness={0.8} />
      </mesh>
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2 + ph;
        const sway = Math.sin(t * 1.4 + i + ph) * 0.06;
        return (
          <mesh key={i} geometry={leaf} position={[0, 2.1, 0]} rotation={[0.55 + H(i, 1) * 0.4 + sway, a, 0]}>
            <meshStandardMaterial color={H(i, 2) > 0.3 ? "#4c7a34" : "#6a8a3a"} roughness={0.65} side={THREE.DoubleSide} />
          </mesh>
        );
      })}
    </group>
  );
};

/** Water drops falling from the roof's front edge, plus a few from its corners. */
const RoofDrips: React.FC<{ t: number; amount: number }> = ({ t, amount }) => {
  const N = 26 * 3;
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ color: "#dfe8e6", metalness: 0.1, roughness: 0.05, transparent: true, opacity: 0.8 }), N);
    m.frustumCulled = false;
    return m;
  }, [N]);
  const o = useMemo(() => new THREE.Object3D(), []);
  for (let i = 0; i < N; i++) {
    const col = i % 26;
    const x = -DUKAN.ROOF_HALF_W + (col / 25) * DUKAN.ROOF_HALF_W * 2;
    const k = fract(t * (0.9 + H(col, 1) * 0.5) + Math.floor(i / 26) / 3 + H(col, 2));
    const y = 2.1 - k * k * 2.6;
    o.position.set(x, y, DUKAN.ROOF_FRONT + 0.03);
    const on = y > 0 && H(col, 3) < amount;
    o.scale.set(on ? 0.012 : 0, on ? 0.012 + k * 0.05 : 0, on ? 0.012 : 0);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

const PUDDLES: [number, number, number, number][] = [
  [1.2, 2.6, 0.9, 0.5],
  [-1.6, 2.3, 0.7, 0.45],
  [2.9, 1.0, 0.8, 0.6],
  [0.1, 3.9, 1.3, 0.6],
  [-3.0, 0.4, 0.9, 0.5],
  [3.4, 3.4, 1.0, 0.55],
  [-2.2, 4.6, 1.1, 0.5],
  [2.0, -2.4, 0.8, 0.5],
];
const inPuddle = (x: number, z: number) => PUDDLES.some(([px, pz, rx, rz]) => ((x - px) / rx) ** 2 + ((z - pz) / rz) ** 2 < 1);

export const Dukan: React.FC<{ t: number; cam: V3; dusk?: number; moon?: number; rain?: number; roti?: { at: V3; puff: number; flip?: number; tilt?: number } | null; steam?: number; travSteam?: V3 | null; moonDir?: V3 }> = ({
  t,
  cam,
  dusk = 0,
  moon = 0,
  rain = 1,
  roti,
  steam = 1,
  travSteam,
  moonDir = [-0.35, 0.16, -1],
}) => {
  const ground = useMemo(() => mudTex("#5a4a36", 31, true), []);
  const floor = useMemo(() => mudTex("#7a644a", 37), []);
  const water = useMemo(() => new THREE.MeshStandardMaterial({ color: "#56665e", metalness: 0.85, roughness: 0.16, envMapIntensity: 1.2 }), []);
  const puddle = useMemo(() => new THREE.MeshStandardMaterial({ color: "#2e3430", metalness: 0.9, roughness: 0.06, envMapIntensity: 1.4 }), []);
  const matka = useMemo(() => lathe((k) => 0.05 + Math.sin(Math.min(1, k * 1.1) * Math.PI) * 0.19 + (k > 0.9 ? (k - 0.9) * 0.6 : 0), 0.44), []);
  const sky: SkyDef = {
    top: C("#4b5a57", "#1f2a34", dusk),
    mid: C("#a3ae9f", "#6c7470", dusk),
    low: C("#5e6658", "#2e322e", dusk),
    sun: [-0.4, 0.25, -1],
    sunCol: C("#202020", "#3a2a1a", dusk),
    sunSize: 0.6,
  };
  const fogCol = C("#98a497", "#4e5652", dusk);
  return (
    <>
      <SkyDome s={sky} t={t} />
      <EnvGrad top={C("#7a8a84", "#2a3440", dusk)} mid={C("#c0c8bc", "#7a7266", dusk)} low={C("#3a3a30", "#1a1a18", dusk)} spot="#e8f0e8" />
      <fog attach="fog" args={[fogCol, 7, 85]} />
      <hemisphereLight args={[C("#b8c6be", "#6a7a8a", dusk), "#4a4030", 0.95 - dusk * 0.5]} />
      <directionalLight position={[-6, 12, 6]} intensity={0.55 - dusk * 0.3} color="#dfe6e0" />
      <ambientLight intensity={0.12} color="#a0b0a8" />
      {moon > 0 && <directionalLight position={[moonDir[0] * 50, 30, moonDir[2] * 50]} intensity={0.35 * moon} color="#c8d4e8" />}
      {/* ground: wet mud, the dry floor under the roof, puddles */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 12]} receiveShadow>
        <planeGeometry args={[90, 30]} />
        <meshStandardMaterial map={ground} roughness={0.55} metalness={0.1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, -0.05]} receiveShadow>
        <planeGeometry args={[3.5, 2.9]} />
        <meshStandardMaterial map={floor} roughness={0.95} />
      </mesh>
      {PUDDLES.map(([x, z, rx, rz], i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.006, z]} scale={[rx, rz, 1]} material={puddle}>
          <circleGeometry args={[1, 32]} />
        </mesh>
      ))}
      <RainRings c={[0.5, 0, 2.5]} t={t} n={260} r={4.5} y={0.012} size={0.14} amount={rain} inside={inPuddle} />
      {/* the bank slopes down to the river */}
      <mesh position={[0, -0.3, -3.25]} rotation={[-Math.PI / 2 + 0.35, 0, 0]} receiveShadow>
        <planeGeometry args={[90, 1.8]} />
        <meshStandardMaterial map={ground} roughness={0.6} color="#8a8070" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, -1.7]} receiveShadow>
        <planeGeometry args={[90, 1.5]} />
        <meshStandardMaterial map={ground} roughness={0.6} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.58, -90]} material={water}>
        <planeGeometry args={[500, 175]} />
      </mesh>
      <RainRings c={[0, 0, -9]} t={t + 3} n={300} r={7} y={-0.57} size={0.22} period={0.9} amount={rain} />
      {/* far bank and misty hills */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.4, -190]}>
        <planeGeometry args={[700, 40]} />
        <meshStandardMaterial color="#4a5a3a" roughness={1} />
      </mesh>
      {Array.from({ length: 16 }, (_, i) => (
        <mesh key={i} position={[-260 + i * 36 + H(i, 1) * 20, -6, -230 - H(i, 2) * 80]} scale={[40 + H(i, 3) * 40, 26 + H(i, 4) * 40, 30]}>
          <icosahedronGeometry args={[1, 2]} />
          <meshStandardMaterial color={H(i, 5) > 0.5 ? "#3a4a34" : "#46563c"} roughness={1} flatShading />
        </mesh>
      ))}
      {Array.from({ length: 30 }, (_, i) => (
        <mesh key={i} position={[-120 + i * 8 + H(i, 1) * 6, 2.5 + H(i, 2) * 2, -172 - H(i, 3) * 12]} scale={[3 + H(i, 4) * 3, 4 + H(i, 5) * 3, 3]}>
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color="#3e5034" roughness={1} />
        </mesh>
      ))}
      {/* low mist bands over the river */}
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[Math.sin(t * 0.05 + i) * 6, 1.5 + i * 2.5, -30 - i * 40]}>
          <planeGeometry args={[260, 6 + i * 4]} />
          <meshBasicMaterial color={fogCol} transparent opacity={0.28} depthWrite={false} />
        </mesh>
      ))}
      {/* the boat, tied */}
      <group position={[-3.4, -0.52, -6.2]} rotation={[0, 0.5 + Math.sin(t * 0.7) * 0.03, Math.sin(t * 0.9) * 0.025]}>
        <mesh scale={[0.6, 0.32, 2.6]} rotation={[0, 0, Math.PI]}>
          <sphereGeometry args={[1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#5a3e28" roughness={0.8} side={THREE.DoubleSide} />
        </mesh>
        {[-0.6, 0.6].map((z) => (
          <mesh key={z} position={[0, 0.02, z]}>
            <boxGeometry args={[1.05, 0.04, 0.16]} />
            <meshStandardMaterial color="#7a5a3a" />
          </mesh>
        ))}
      </group>
      <mesh position={[-2.75, 0.25, -3.0]}>
        <cylinderGeometry args={[0.035, 0.04, 0.6, 6]} />
        <meshStandardMaterial color="#4a3a28" />
      </mesh>
      <mesh position={[-3.05, -0.1, -4.6]} rotation={[0.62, 0.1, 0]}>
        <cylinderGeometry args={[0.008, 0.008, 3.4, 4]} />
        <meshStandardMaterial color="#8a7a5a" />
      </mesh>
      {/* banana trees */}
      <BananaTree at={[3.3, 0, -2.0]} t={t} s={1.05} />
      <BananaTree at={[-3.9, 0, -1.4]} t={t} s={0.95} ph={1} />
      <BananaTree at={[5.8, 0, 1.4]} t={t} s={1.15} ph={2} />
      <BananaTree at={[-6.0, 0, 2.6]} t={t} s={1.1} ph={3} />
      <BananaTree at={[8.5, 0, -4.5]} t={t} s={1.2} ph={4} />
      {/* the stall */}
      <TinRoof />
      <Bamboo x={-DUKAN.ROOF_HALF_W} z={DUKAN.ROOF_FRONT - 0.05} h={2.12} />
      <Bamboo x={DUKAN.ROOF_HALF_W} z={DUKAN.ROOF_FRONT - 0.05} h={2.12} />
      <Bamboo x={-DUKAN.ROOF_HALF_W} z={-1.45} h={2.48} />
      <Bamboo x={DUKAN.ROOF_HALF_W} z={-1.45} h={2.48} />
      {/* a faded green tarp tied at the back left */}
      <mesh position={[-DUKAN.ROOF_HALF_W - 0.02, 1.35, -0.6]} rotation={[0, Math.PI / 2, Math.sin(t * 0.8) * 0.02]}>
        <planeGeometry args={[1.7, 1.6, 10, 10]} />
        <meshStandardMaterial color="#4e7a6a" roughness={0.8} side={THREE.DoubleSide} />
      </mesh>
      <Chulha t={t} heat={1} />
      {roti && <Roti3D at={roti.at} puff={roti.puff} flip={roti.flip ?? 0} tilt={roti.tilt ?? 0} />}
      <Steam3D at={[0, DUKAN.TAVA_Y + 0.02, -0.45]} t={t} amount={steam} />
      {travSteam && <Steam3D at={travSteam} t={t + 2} amount={1} n={12} rise={0.45} spread={0.08} s={0.9} />}
      {/* the empty flour tin (a little dust left at the bottom), the empty brass paraat, empty sacks */}
      <group position={DUKAN.TIN}>
        <mesh position={[0, 0.15, 0]} castShadow>
          <cylinderGeometry args={[0.16, 0.16, 0.3, 28, 1, true]} />
          <meshStandardMaterial color="#9aa0a0" metalness={0.7} roughness={0.35} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.155, 28]} />
          <meshStandardMaterial color="#e8e4da" roughness={1} />
        </mesh>
        <mesh position={[0.2, 0.17, 0.05]} rotation={[0.3, 0, 1.3]}>
          <cylinderGeometry args={[0.165, 0.165, 0.02, 28]} />
          <meshStandardMaterial color="#8a9090" metalness={0.7} roughness={0.4} />
        </mesh>
      </group>
      <mesh position={[-0.45, 0.035, 0.18]} castShadow>
        <cylinderGeometry args={[0.24, 0.17, 0.07, 32, 1, true]} />
        <meshStandardMaterial color="#c8962e" metalness={0.85} roughness={0.28} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[-0.45, 0.004, 0.18]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.17, 28]} />
        <meshStandardMaterial color="#b8862a" metalness={0.85} roughness={0.3} />
      </mesh>
      {[
        [-1.35, -0.95, 0.2],
        [-1.15, -1.2, -0.5],
      ].map(([x, z, r], i) => (
        <mesh key={i} position={[x, 0.05, z]} rotation={[0, r, 0]} scale={[0.34, 0.06, 0.26]} castShadow>
          <sphereGeometry args={[1, 16, 10]} />
          <meshStandardMaterial color="#a88e5e" roughness={1} />
        </mesh>
      ))}
      {/* clay matka with a steel glass, firewood */}
      <group position={[1.25, 0, -0.95]}>
        <mesh castShadow geometry={matka}>
          <meshStandardMaterial color="#9a4a2a" roughness={0.8} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.48, 0]}>
          <cylinderGeometry args={[0.04, 0.032, 0.09, 16]} />
          <meshStandardMaterial color="#c8ccd0" metalness={0.9} roughness={0.2} />
        </mesh>
      </group>
      {Array.from({ length: 7 }, (_, i) => (
        <mesh key={i} position={[0.75 + (i % 3) * 0.06, 0.05 + Math.floor(i / 3) * 0.08, -1.0 + (i % 2) * 0.05]} rotation={[0, 0.3 + H(i, 1) * 0.3, Math.PI / 2]}>
          <cylinderGeometry args={[0.035, 0.04, 0.6, 7]} />
          <meshStandardMaterial color={H(i, 2) > 0.5 ? "#5a4030" : "#6a4a32"} roughness={1} />
        </mesh>
      ))}
      <RoofDrips t={t} amount={rain} />
      <Rain3D c={[cam[0], cam[1], cam[2] - 4]} t={t} n={5200} size={[14, 9, 14]} amount={rain} skip={underRoof} />
      <Moon3D from={cam} dir={moonDir} k={moon} />
    </>
  );
};

// ------------------------------------------------------------------ the valley through time (Wadi)
export const meander = (z: number) => 22 * Math.sin(z / 70) + 8 * Math.sin(z / 23 + 1);
const vn = (x: number, z: number) => {
  const ix = Math.floor(x),
    iz = Math.floor(z);
  let fx = x - ix,
    fz = z - iz;
  fx = fx * fx * (3 - 2 * fx);
  fz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz),
    b = hash2(ix + 1, iz),
    c = hash2(ix, iz + 1),
    d = hash2(ix + 1, iz + 1);
  return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
};
/** Valley floor height (m): the river bed at x = meander(z), low terraces, then the walls. */
export const wadiH = (x: number, z: number) => {
  const dx = Math.abs(x - meander(z));
  const wall = Math.pow(ss(9, 175, dx), 1.12) * 78;
  const n = (vn(x * 0.02, z * 0.02) - 0.5) * 22 * ss(20, 120, dx) + (vn(x * 0.09, z * 0.09) - 0.5) * 3.5 * ss(6, 30, dx);
  const bed = dx < 9 ? -2.6 * (1 - (dx / 9) ** 2) : 0;
  return wall + n + bed;
};
export const WADI = { X0: -340, X1: 340, Z0: 160, Z1: -820 };

const TERRAIN_VS = `
varying vec3 vP; varying float vUp;
`;
const TERRAIN_FS = `
uniform float uGreen; uniform float uWet; uniform float uFields;
varying vec3 vP; varying float vUp;
float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float vn2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hh(i),hh(i+vec2(1,0)),f.x), mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x), f.y); }
`;
const TERRAIN_COLOR = `
  float n = vn2(vP.xz*0.05)*0.6 + vn2(vP.xz*0.21)*0.4;
  vec3 rock = mix(vec3(0.11,0.105,0.10), vec3(0.27,0.25,0.23), n);
  rock = mix(rock, vec3(0.36,0.30,0.24), smoothstep(0.35, 0.0, vUp) * 0.5);
  float g = smoothstep(0.0, 0.14, uGreen * 1.45 - vP.y / 95.0 - n * 0.3) * smoothstep(0.45, 0.75, vUp);
  vec3 grass = mix(vec3(0.15,0.27,0.10), vec3(0.30,0.43,0.16), n);
  vec3 c = mix(rock, grass, g);
  float mx = 22.0*sin(vP.z/70.0) + 8.0*sin(vP.z/23.0+1.0);
  float dx = abs(vP.x - mx);
  float terr = smoothstep(13.0, 17.0, dx) * (1.0 - smoothstep(58.0, 72.0, dx)) * smoothstep(0.92, 0.985, vUp);
  vec2 cell = floor(vec2(vP.x/13.0 + sin(vP.z*0.01)*2.0, vP.z/9.0));
  float fc = hh(cell);
  float fieldOn = terr * step(fc, 0.78) * smoothstep(fc*0.6, fc*0.6+0.12, uFields) * step(-760.0, vP.z) * step(vP.z, 40.0);
  vec3 fcol = fc < 0.3 ? vec3(0.50,0.56,0.16) : fc < 0.55 ? vec3(0.24,0.46,0.12) : vec3(0.58,0.48,0.22);
  fcol *= 0.86 + 0.14*step(0.5, fract(vP.x*0.7 + fc*3.0));
  c = mix(c, fcol, fieldOn);
  float silt = (1.0 - smoothstep(8.0, 13.0, dx)) * uGreen;
  c = mix(c, vec3(0.30,0.26,0.20), silt*0.6);
  c *= 1.0 - uWet * 0.38;
  diffuseColor.rgb = c;
`;

const Terrain: React.FC<{ green: number; wet: number; fields: number }> = ({ green, wet, fields }) => {
  const mesh = useMemo(() => {
    const W = WADI.X1 - WADI.X0,
      D = WADI.Z0 - WADI.Z1;
    const g = new THREE.PlaneGeometry(W, D, 230, 300);
    g.rotateX(-Math.PI / 2);
    g.translate((WADI.X0 + WADI.X1) / 2, 0, (WADI.Z0 + WADI.Z1) / 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setY(i, wadiH(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    const u = { uGreen: { value: 0 }, uWet: { value: 0 }, uFields: { value: 0 } };
    const m = new THREE.MeshStandardMaterial({ roughness: 0.92, color: "#ffffff" });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\n" + TERRAIN_VS).replace("#include <begin_vertex>", "#include <begin_vertex>\nvP = position; vUp = normal.y;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\n" + TERRAIN_FS).replace("#include <color_fragment>", "#include <color_fragment>\n" + TERRAIN_COLOR);
    };
    m.userData.u = u;
    const me = new THREE.Mesh(g, m);
    me.receiveShadow = true;
    return me;
  }, []);
  const u = (mesh.material as THREE.MeshStandardMaterial).userData.u;
  u.uGreen.value = green;
  u.uWet.value = wet;
  u.uFields.value = fields;
  return <primitive object={mesh} />;
};

const River: React.FC<{ fill: number }> = ({ fill }) => {
  const geo = useMemo(() => {
    const N = 330;
    const pos: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= N; i++) {
      const z = WADI.Z0 - (i / N) * (WADI.Z0 - WADI.Z1);
      const x = meander(z);
      pos.push(x - 15, 0, z, x + 15, 0, z);
      if (i < N) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, []);
  if (fill <= 0.01) return null;
  return (
    <mesh geometry={geo} position={[0, -3.0 + fill * 2.55, 0]}>
      <meshStandardMaterial color="#4e6a6c" metalness={0.88} roughness={0.14} envMapIntensity={1.3} />
    </mesh>
  );
};

type TreeSpot = { x: number; y: number; z: number; s: number; t0: number; c: number };
const TREES = (() => {
  const out: TreeSpot[] = [];
  for (let i = 0; out.length < 3400 && i < 40000; i++) {
    const x = WADI.X0 + 20 + H(i, 1) * (WADI.X1 - WADI.X0 - 40);
    const z = WADI.Z0 - 30 - H(i, 2) * (WADI.Z0 - WADI.Z1 - 60);
    const dx = Math.abs(x - meander(z));
    if (dx < 11 || dx > 175) continue;
    const y = wadiH(x, z);
    if (y > 58) continue;
    if (dx > 15 && dx < 62 && H(i, 3) > 0.22) continue; // the terraces stay open for fields and huts
    if (vn(x * 0.03, z * 0.03) < 0.32) continue; // clumps and clearings
    out.push({ x, y, z, s: 2.4 + H(i, 4) * 3.2, t0: 0.3 + (y / 58) * 0.16 + H(i, 5) * 0.06, c: H(i, 6) });
  }
  return out;
})();

const Forest: React.FC<{ grow: number; t: number }> = ({ grow, t }) => {
  const { trunk, crown } = useMemo(() => {
    const n = TREES.length;
    const tr = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.2, 1, 5).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: "#3a2a1c", roughness: 1 }), n);
    const cg = new THREE.IcosahedronGeometry(1, 1);
    const cr = new THREE.InstancedMesh(cg, new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }), n);
    const col = new THREE.Color();
    TREES.forEach((p, i) => cr.setColorAt(i, col.set(p.c < 0.33 ? "#2c4a1c" : p.c < 0.66 ? "#3c5a22" : "#4a6626").multiplyScalar(0.85 + p.c * 0.3)));
    tr.frustumCulled = cr.frustumCulled = false;
    cr.castShadow = true;
    return { trunk: tr, crown: cr };
  }, []);
  const o = useMemo(() => new THREE.Object3D(), []);
  TREES.forEach((p, i) => {
    const k = ss(p.t0, p.t0 + 0.09, grow);
    const s = p.s * k;
    o.position.set(p.x, p.y - 0.2, p.z);
    o.rotation.set(0, 0, 0);
    o.scale.set(s * 0.6, s * 1.3, s * 0.6);
    o.updateMatrix();
    trunk.setMatrixAt(i, o.matrix);
    const sw = Math.sin(t * 1.2 + p.x * 0.1) * 0.04;
    o.position.set(p.x + sw * s, p.y + s * 1.55, p.z);
    o.rotation.set(sw, p.c * 6, 0);
    o.scale.set(s * 0.95, s * (0.9 + p.c * 0.35), s * 0.95);
    o.updateMatrix();
    crown.setMatrixAt(i, o.matrix);
  });
  trunk.instanceMatrix.needsUpdate = crown.instanceMatrix.needsUpdate = true;
  if (grow <= 0.28) return null;
  return (
    <>
      <primitive object={trunk} />
      <primitive object={crown} />
    </>
  );
};

type HutSpot = { x: number; y: number; z: number; rot: number; t0: number; v: number };
const HUTS = (() => {
  const out: HutSpot[] = [];
  const villages = 16;
  for (let v = 0; v < villages; v++) {
    const zc = 30 - v * 48 - H(v, 1) * 14;
    const side = v % 2 ? 1 : -1;
    const xc = meander(zc) + side * (26 + H(v, 2) * 18);
    for (let j = 0; j < 22; j++) {
      const a = H(v * 40 + j, 3) * Math.PI * 2;
      const r = 3 + Math.sqrt(H(v * 40 + j, 4)) * 17;
      const x = xc + Math.cos(a) * r,
        z = zc + Math.sin(a) * r * 0.8;
      const dx = Math.abs(x - meander(z));
      if (dx < 14 || dx > 64) continue;
      out.push({ x, y: wadiH(x, z), z, rot: H(v * 40 + j, 5) * Math.PI, t0: 0.66 + v * 0.008 + H(v * 40 + j, 6) * 0.08, v });
    }
  }
  return out;
})();

const Village: React.FC<{ build: number; dusk: number; smoke: number; t: number }> = ({ build, dusk, smoke, t }) => {
  const PUFFS = 6;
  const { walls, roofs, doors, puffs } = useMemo(() => {
    const n = HUTS.length;
    const w = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: "#9a7650", roughness: 1 }), n);
    const rg = new THREE.ConeGeometry(0.78, 0.65, 4, 1).rotateY(Math.PI / 4).translate(0, 0.32, 0);
    const r = new THREE.InstancedMesh(rg, new THREE.MeshStandardMaterial({ color: "#6e5c3a", roughness: 1, flatShading: true }), n);
    const d = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: "#ffa448", toneMapped: false }), n);
    const p = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: "#d0ccc4", roughness: 1, transparent: true, opacity: 0.32, depthWrite: false }), n * PUFFS);
    for (const m of [w, r, d, p]) m.frustumCulled = false;
    w.castShadow = true;
    return { walls: w, roofs: r, doors: d, puffs: p };
  }, []);
  const o = useMemo(() => new THREE.Object3D(), []);
  HUTS.forEach((h, i) => {
    const k = ss(h.t0, h.t0 + 0.05, build);
    o.position.set(h.x, h.y - 0.1, h.z);
    o.rotation.set(0, h.rot, 0);
    o.scale.set(3.2 * k, 2.3 * k, 3.8 * k);
    o.updateMatrix();
    walls.setMatrixAt(i, o.matrix);
    o.position.set(h.x, h.y + 2.2 * k, h.z);
    o.scale.set(3.6 * 1.25 * k, 2.4 * k, 4.2 * 1.25 * k);
    o.updateMatrix();
    roofs.setMatrixAt(i, o.matrix);
    // a warm door on the front face once dusk comes
    const fx = Math.sin(h.rot),
      fz = Math.cos(h.rot);
    o.position.set(h.x + fx * 1.92 * k, h.y + 0.75 * k, h.z + fz * 1.92 * k);
    o.rotation.set(0, h.rot, 0);
    const dk = k * ss(0.1, 0.6, dusk);
    o.scale.set(0.8 * dk, 1.3 * dk, 1);
    o.updateMatrix();
    doors.setMatrixAt(i, o.matrix);
    for (let j = 0; j < PUFFS; j++) {
      const ph = fract(t * 0.22 + j / PUFFS + H(i, 7));
      const sk = k * smoke * Math.sin(ph * Math.PI);
      o.position.set(h.x + 0.8 + ph * 5 + Math.sin(t * 0.7 + i + j) * 0.6, h.y + 3.2 + ph * 16, h.z + ph * 1.5);
      o.rotation.set(0, 0, 0);
      o.scale.setScalar(sk * (0.6 + ph * 3.2));
      o.updateMatrix();
      puffs.setMatrixAt(i * PUFFS + j, o.matrix);
    }
  });
  for (const m of [walls, roofs, doors, puffs]) m.instanceMatrix.needsUpdate = true;
  if (build <= 0.64) return null;
  return (
    <>
      <primitive object={walls} />
      <primitive object={roofs} />
      <primitive object={doors} />
      {smoke > 0.01 && <primitive object={puffs} />}
    </>
  );
};

/** Clouds racing over the valley (a time-lapse): `storm` darkens and thickens them. */
const Clouds: React.FC<{ t: number; speed: number; storm: number; dusk: number; night: number }> = ({ t, speed, storm, dusk, night }) => {
  const N = 70;
  const { mesh, mat } = useMemo(() => {
    const mt = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, transparent: true, opacity: 0.85, depthWrite: false, flatShading: true });
    const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), mt, N);
    m.frustumCulled = false;
    return { mesh: m, mat: mt };
  }, []);
  const o = useMemo(() => new THREE.Object3D(), []);
  for (let i = 0; i < N; i++) {
    const span = 1100;
    const x = ((((H(i, 1) * span + speed) % span) + span) % span) - span / 2;
    const z = WADI.Z0 - 100 - H(i, 2) * 900;
    const show = i < N * (0.35 + 0.65 * storm);
    o.position.set(x, 190 + H(i, 3) * 60 - storm * 40, z);
    o.scale.set(show ? 60 + H(i, 4) * 70 : 0, show ? 14 + H(i, 5) * 14 + storm * 12 : 0, show ? 40 + H(i, 6) * 50 : 0);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  mat.color.set(C(C(C("#f4f2ee", "#3e4446", storm), "#e8a888", dusk * (1 - storm)), "#1a2030", night));
  mat.opacity = 0.55 + storm * 0.4;
  void t;
  return <primitive object={mesh} />;
};

/** A sparrow pecking grain on a stone: `p` is where it stands. */
const Sparrow: React.FC<{ p: V3; t: number; rot?: number; s?: number }> = ({ p, t, rot = 0, s = 1 }) => {
  const peck = Math.max(0, Math.sin(t * 7.5)) ** 3;
  const hop = Math.max(0, Math.sin(t * 1.3 + 1)) ** 20 * 0.02;
  const brown = <meshStandardMaterial color="#7a5434" roughness={0.75} />;
  return (
    <group position={[p[0], p[1] + hop, p[2]]} rotation={[0, rot, 0]} scale={s}>
      <mesh position={[0, 0.06, 0]} scale={[0.045, 0.04, 0.075]} rotation={[0.25, 0, 0]} castShadow>
        <sphereGeometry args={[1, 18, 12]} />
        {brown}
      </mesh>
      <mesh position={[0, 0.05, -0.01]} scale={[0.038, 0.032, 0.06]}>
        <sphereGeometry args={[1, 16, 10]} />
        <meshStandardMaterial color="#d8c6a6" roughness={0.9} />
      </mesh>
      {/* wings with dark streaks */}
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[sd * 0.034, 0.072, 0.012]} rotation={[0.3, sd * 0.2, sd * 0.25]} scale={[0.012, 0.03, 0.06]}>
          <sphereGeometry args={[1, 10, 8]} />
          <meshStandardMaterial color="#5a3a22" roughness={0.8} />
        </mesh>
      ))}
      <mesh position={[0, 0.07, 0.085]} rotation={[-0.4, 0, 0]} scale={[0.02, 0.006, 0.05]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#4a3020" />
      </mesh>
      <group position={[0, 0.09, -0.055]} rotation={[0.2 + peck * 1.0, 0, 0]}>
        <mesh position={[0, 0.0, -0.012]} scale={0.03}>
          <sphereGeometry args={[1, 16, 12]} />
          {brown}
        </mesh>
        <mesh position={[0, 0.012, -0.01]} scale={[0.031, 0.018, 0.028]}>
          <sphereGeometry args={[1, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#8a8a86" roughness={0.8} />
        </mesh>
        {[-1, 1].map((sd) => (
          <mesh key={sd} position={[sd * 0.02, 0.004, -0.026]} scale={0.0045}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshStandardMaterial color="#0a0806" roughness={0.2} />
          </mesh>
        ))}
        <mesh position={[0, -0.006, -0.046]} rotation={[-Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.008, 0.022, 8]} />
          <meshStandardMaterial color="#2a2218" />
        </mesh>
      </group>
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[sd * 0.015, 0.012, 0]}>
          <cylinderGeometry args={[0.0025, 0.0025, 0.03, 4]} />
          <meshStandardMaterial color="#6a5040" />
        </mesh>
      ))}
    </group>
  );
};

/** Where the sparrow pecks: a flat river stone on the bank, with grain round it. */
export const SPARROW: V3 = (() => {
  const z = -150;
  const x = meander(z) + 12.5;
  return [x, wadiH(x, z) + 0.36, z];
})();

const GrainStone: React.FC<{ t: number }> = ({ t }) => (
  <group position={[SPARROW[0], SPARROW[1] - 0.36, SPARROW[2]]}>
    <mesh position={[0, 0.14, 0]} scale={[0.75, 0.22, 0.55]} castShadow receiveShadow>
      <sphereGeometry args={[1, 24, 12]} />
      <meshStandardMaterial color="#6a665e" roughness={0.6} />
    </mesh>
    {Array.from({ length: 28 }, (_, i) => (
      <mesh key={i} position={[(H(i, 1) - 0.5) * 0.5, 0.355 - (H(i, 1) - 0.5) ** 2 * 0.1, (H(i, 2) - 0.5) * 0.36]} rotation={[0, H(i, 3) * 3, Math.PI / 2]} scale={[0.006, 0.012, 0.006]}>
        <sphereGeometry args={[1, 6, 4]} />
        <meshStandardMaterial color="#d8b050" roughness={0.6} />
      </mesh>
    ))}
    <Sparrow p={[0.08, 0.36, 0.02]} t={t} rot={2.4} s={1.4} />
    <Sparrow p={[-0.22, 0.34, -0.1]} t={t + 1.7} rot={-0.6} s={1.25} />
  </group>
);

export type WadiState = {
  /** 0 bare rock → 1 today */
  era: number;
  /** storm amount 0..1 (dark sky, rain, lightning) */
  storm: number;
  /** sun angle (rad): wheels round for the time-lapse */
  sunA: number;
  /** 0..1 dusk warmth (the end) */
  dusk: number;
  /** cloud offset (m), grows with the lapse speed */
  cloud: number;
  /** lightning flash 0..1 (and which bolt) */
  flash: number;
  bolt: number;
  /** full moon over the far hills 0..1 */
  moon: number;
};

export const Wadi: React.FC<{ t: number; cam: V3; s: WadiState; rainNear?: number; rings?: number }> = ({ t, cam, s, rainNear, rings = 0 }) => {
  const { era, storm, sunA, dusk, flash, moon } = s;
  const sunY = Math.sin(sunA);
  // a time-lapse never drops to a black night: the darkest pass is a blue moonlit dusk, so every frame stays readable
  const day = 0.5 + 0.5 * ss(-0.12, 0.25, sunY);
  const night = (1 - day) * (1 - dusk * 0.6);
  const green = ss(0.14, 0.62, era);
  const fill = ss(0.06, 0.3, era);
  const fields = ss(0.72, 0.86, era);
  const smoke = ss(0.82, 0.92, era);
  const sky: SkyDef = {
    top: C(C(C("#07101e", "#4d7fb4", day), "#30465e", dusk), "#3a4448", storm),
    mid: C(C(C("#141c2e", "#cfdde4", day), "#e8a274", dusk), "#76807c", storm),
    low: C(C(C("#0a0e16", "#7d8a7a", day), "#5a4636", dusk), "#444a46", storm),
    sun: [Math.cos(sunA) * 0.5, sunY, -0.85],
    sunCol: C(C("#000000", "#ffe0b0", day * (1 - storm)), "#ff9a58", dusk),
    sunSize: 1.1,
    stars: night * (1 - storm) * 0.9,
  };
  const fog = C(C(C("#101828", "#b6c4c4", day), "#b88a70", dusk), "#5e6866", storm);
  const sunI = 1.7 * day * (1 - storm * 0.75);
  return (
    <>
      <SkyDome s={sky} t={t} r={1000} />
      <EnvGrad top={sky.top} mid={sky.mid} low={sky.low} spot="#ffffff" />
      <fog attach="fog" args={[fog, 70 - storm * 30, 760 - storm * 300]} />
      <hemisphereLight args={[C(C("#2a3450", "#c4d6e4", day), "#ffc8a0", dusk), "#3a3428", 0.35 + 0.55 * day + flash * 2.5]} />
      <directionalLight position={[Math.cos(sunA) * 300, Math.max(20, sunY * 400), -300]} intensity={sunI + dusk * 0.6} color={C("#fff0d8", "#ffa868", dusk)} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-300} shadow-camera-right={300} shadow-camera-top={300} shadow-camera-bottom={-300} shadow-camera-far={1500} />
      <ambientLight intensity={0.1 + night * 0.12 + flash * 1.8} color={flash > 0.1 ? "#dfe6ff" : "#8a9ab8"} />
      <Terrain green={green} wet={storm * 0.8 + (1 - green) * 0.15} fields={fields} />
      <River fill={fill} />
      {rings > 0 && fill > 0.5 && <RainRings c={[meander(cam[2] - 8), 0, cam[2] - 8]} t={t} n={420} r={11} y={-3.0 + fill * 2.55 + 0.02} size={0.35} period={0.8} amount={rings} inside={(x, z) => Math.abs(x - meander(z)) < 10} />}
      <Forest grow={era} t={t} />
      <Village build={era} dusk={dusk} smoke={smoke} t={t} />
      <Clouds t={t} speed={s.cloud} storm={storm} dusk={dusk} night={night} />
      {era > 0.42 && era < 0.95 && <Flock3D c={[meander(-200) + 20, 34, -200]} t={t} n={420} spread={46} arrive={ss(0.42, 0.52, era)} scale={1.3} />}
      <GrainStone t={t} />
      <Bolt seed={s.bolt} from={[cam[0] - 60 + (s.bolt % 3) * 60, 200, cam[2] - 260]} to={[cam[0] - 40 + (s.bolt % 3) * 50, wadiH(cam[0] - 40 + (s.bolt % 3) * 50, cam[2] - 260), cam[2] - 260]} k={flash} />
      <Rain3D c={cam} t={t} n={4200} size={[30, 22, 30]} amount={rainNear ?? storm * 0.75} len={0.8} speed={14} opacity={0.2} />
      <Moon3D from={cam} dir={[-0.18, 0.12 + moon * 0.06, -1]} k={moon} dist={900} r={26} />
    </>
  );
};

/** The direction of the valley's moon from a camera (for a shot that frames it). */
export const wadiMoonAt = (cam: V3, moon: number): V3 => {
  const d: V3 = [-0.18, 0.12 + moon * 0.06, -1];
  const l = Math.hypot(...d);
  return [cam[0] + (d[0] / l) * 900, cam[1] + (d[1] / l) * 900, cam[2] + (d[2] / l) * 900];
};

/** Helper used by the film's frame check: true inside the valley's hut clusters. */
export const HUT_COUNT = HUTS.length;
export const TREE_COUNT = TREES.length;
export const useCamPos = () => (useThree((st) => st.camera).position.toArray() as V3);
