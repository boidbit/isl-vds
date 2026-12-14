// Mandi3D: hybrid-3D set for do-halke-kalime (Sahih al-Bukhari 7563 / 6406: "two phrases light on the tongue,
// heavy on the scale, beloved to the Most Merciful"). One place at the origin, an old-era grain mandi:
//  - a packed-earth yard (ochre, spilled wheat, cart tracks) under a hot bleached noon that turns copper at dusk (`dusk`)
//  - the mandi's big beam balance (Tarazu3D): two timber posts + a cross-beam, an iron balance beam on a pivot, two
//    brass pans on three chains each; `tilt` swings the beam (+ = left pan down), `left`/`right` load the pans
//  - jute sack pyramids (instanced, stencil stripe), a long godown arcade with whitewashed arches and wooden doors,
//    a seth's low takht with a ledger and a cash box, a bullock cart loaded with sacks, a small white masjid with a
//    green arched door, a dome, a little minaret and a raised verandah (chabutra) with straw mats
//  - dust in the air, sun shafts under the arcade
//  - GiantTarazu: the same balance, huge, standing over the mandi in the copper sky for the signature moment: a
//    lifetime of sacks heaped in one pan, a gold glow in the other (the two phrases are drawn as 2D text on it).
// Driven by t (seconds) and plain numbers only; no clock, no Math.random. Allah is never shown in any form.

import React, { useMemo } from "react";
import * as THREE from "three";
import { canvasTex, hash2, type V3 } from "./World3D";
import { Atmosphere, Dust3D, mixLight, Shafts3D, type Light } from "./Feel3D";

const H = (i: number, k: number) => hash2(i * 1.37 + k * 0.11, k * 3.7 + i * 0.013);

// ------------------------------------------------------------------ light
export const MANDI_NOON: Light = { top: "#5a86c0", mid: "#c8d8e4", low: "#f4e6c8", sun: [-0.35, 0.88, 0.32], sunCol: "#fff6e4", sunI: 2.9, amb: "#e8dcc8", ambI: 0.95, fog: "#e8dcc0", near: 30, far: 260, stars: 0 };
export const MANDI_DUSK: Light = { top: "#3a3260", mid: "#d06a3e", low: "#ffb066", sun: [-0.82, 0.22, 0.45], sunCol: "#ffa862", sunI: 2.5, amb: "#c09080", ambI: 0.95, fog: "#c87a50", near: 24, far: 300, stars: 0 };

// ------------------------------------------------------------------ positions (metres)
export const MANDI = {
  /** the mandi's big balance: centre of the frame between its posts */
  TARAZU: [0, 0, -2.2] as V3,
  /** where the hero drops his sack (in front of the left pan) */
  DROP: [-1.15, 0, -1.35] as V3,
  /** the masjid verandah (chabutra) front edge, centre */
  MASJID: [-7.4, 0, 3.2] as V3,
  /** the lane past the masjid (the hero walks along it) */
  LANE: [-4.6, 0, 3.6] as V3,
  /** the sack heap the hero lifts from */
  HEAP: [3.6, 0, 1.4] as V3,
  /** the seth's takht */
  TAKHT: [1.9, 0, -1.0] as V3,
  /** the giant balance in the sky (signature) */
  GIANT: [0, 14, -46] as V3,
  GIANT_S: 10,
};

// geometry of the balance in its own units (scale 1)
const POST_H = 3.3;
const BEAM_Y = 2.75;
const ARM = 1.15;
const PAN_DROP = 1.55;
const PAN_R = 0.46;

/** World point of a pan's centre (top of the dish) for a balance at `at`, scale `s`, tilt `tilt`. */
export const panAt = (at: V3, s: number, tilt: number, side: -1 | 1): V3 => {
  // + tilt = left pan (side -1) goes down
  const x = side * ARM * Math.cos(tilt);
  const y = BEAM_Y + side * ARM * Math.sin(tilt) - PAN_DROP;
  return [at[0] + x * s, at[1] + y * s, at[2]];
};

// ------------------------------------------------------------------ textures
const earthTex = () =>
  canvasTex(
    512,
    512,
    (c) => {
      c.fillStyle = "#c69c62";
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 3000; i++) {
        const x = hash2(i, 11) * 512,
          y = hash2(i, 12) * 512,
          r = 1 + hash2(i, 13) * 10;
        c.fillStyle = `rgba(${hash2(i, 14) > 0.5 ? "240,220,170" : "90,60,30"},${0.04 + hash2(i, 15) * 0.08})`;
        c.beginPath();
        c.arc(x, y, r, 0, Math.PI * 2);
        c.fill();
      }
      // spilled wheat grains
      for (let i = 0; i < 900; i++) {
        const x = hash2(i, 21) * 512,
          y = hash2(i, 22) * 512;
        c.fillStyle = `rgba(${200 + hash2(i, 23) * 40},${150 + hash2(i, 24) * 30},70,0.75)`;
        c.beginPath();
        c.ellipse(x, y, 2.2, 1.3, hash2(i, 25) * 3, 0, Math.PI * 2);
        c.fill();
      }
      c.strokeStyle = "rgba(110,76,40,0.22)";
      c.lineWidth = 9;
      for (let k = 0; k < 4; k++) {
        c.beginPath();
        c.moveTo(0, 90 + k * 120 + hash2(k, 5) * 30);
        c.bezierCurveTo(170, 60 + k * 120, 340, 140 + k * 120, 512, 90 + k * 120);
        c.stroke();
      }
    },
    [10, 10],
  );

const juteTex = () =>
  canvasTex(
    256,
    256,
    (c) => {
      c.fillStyle = "#c7a46a";
      c.fillRect(0, 0, 256, 256);
      c.globalAlpha = 0.22;
      for (let i = 0; i < 256; i += 4) {
        c.fillStyle = i % 8 ? "#8a6a3a" : "#e8d0a0";
        c.fillRect(i, 0, 2, 256);
        c.fillRect(0, i, 256, 2);
      }
      c.globalAlpha = 1;
      // a faded stencil stripe and mark, like an old grain sack
      c.fillStyle = "rgba(150,40,30,0.55)";
      c.fillRect(0, 108, 256, 12);
      c.fillRect(0, 134, 256, 6);
      c.fillStyle = "rgba(40,60,120,0.45)";
      c.beginPath();
      c.arc(128, 70, 22, 0, Math.PI * 2);
      c.fill();
    },
    [1, 1],
  );

const plasterTex = (base: string, seed: number) =>
  canvasTex(
    256,
    256,
    (c) => {
      c.fillStyle = base;
      c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 900; i++) {
        c.fillStyle = `rgba(${hash2(i, seed) > 0.5 ? "255,250,240" : "110,90,60"},${0.03 + hash2(i, seed + 1) * 0.06})`;
        c.fillRect(hash2(i, seed + 2) * 256, hash2(i, seed + 3) * 256, 2 + hash2(i, seed + 4) * 14, 2 + hash2(i, seed + 5) * 10);
      }
      // a damp stain along the foot of the wall
      const g = c.createLinearGradient(0, 256, 0, 170);
      g.addColorStop(0, "rgba(120,90,60,0.35)");
      g.addColorStop(1, "rgba(120,90,60,0)");
      c.fillStyle = g;
      c.fillRect(0, 170, 256, 86);
    },
    [2, 1],
  );

/** A sack: a squashed sphere with a tied neck bump, flat on the bottom. */
export const sackGeo = () => {
  const g = new THREE.SphereGeometry(1, 18, 12);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    if (y < -0.35) y = -0.35 - (y + 0.35) * 0.25; // flat bottom
    const bulge = 1 + 0.08 * Math.sin(x * 5 + z * 3);
    x *= 0.32 * bulge;
    z *= 0.52;
    y *= 0.24;
    // the tied neck at one end
    if (z > 0.42) y += (z - 0.42) * 0.25;
    p.setXYZ(i, x, y + 0.085, z);
  }
  g.computeVertexNormals();
  return g;
};

/** Sack positions for a neat pyramid at c (rows of `n` along x, `layers` high). */
const pyramid = (c: V3, n: number, layers: number, rot = 0, deep = 2): { p: V3; r: number }[] => {
  const out: { p: V3; r: number }[] = [];
  for (let l = 0; l < layers; l++) {
    const m = Math.max(1, n - l);
    for (let d = 0; d < Math.max(1, deep - (l > 1 ? 1 : 0)); d++)
      for (let i = 0; i < m; i++) {
        const lx = (i - (m - 1) / 2) * 0.62;
        const lz = (d - (deep - 1) / 2) * 1.02;
        const x = c[0] + lx * Math.cos(rot) - lz * Math.sin(rot);
        const z = c[2] + lx * Math.sin(rot) + lz * Math.cos(rot);
        out.push({ p: [x, c[1] + l * 0.36, z], r: rot + Math.PI / 2 + (H(i + l * 9, d + 3) - 0.5) * 0.25 });
      }
  }
  return out;
};

export const SACKS: { p: V3; r: number }[] = [
  ...pyramid([-4.4, 0, -3.6], 6, 5, 0.1),
  ...pyramid([4.8, 0, -4.4], 7, 5, -0.15),
  ...pyramid([-2.8, 0, -9.0], 9, 6, 0.0, 3),
  ...pyramid([4.0, 0, -10.0], 8, 6, 0.05, 3),
  ...pyramid([MANDI.HEAP[0] + 0.2, 0, MANDI.HEAP[2] - 0.2], 4, 3, 1.3),
  ...pyramid([9.0, 0, -2.0], 5, 4, 1.45),
];

export const Sacks: React.FC<{ list: { p: V3; r: number }[]; scale?: number; tint?: string }> = ({ list, scale = 1, tint = "#ffffff" }) => {
  const { geo, mat } = useMemo(() => ({ geo: sackGeo(), mat: new THREE.MeshStandardMaterial({ map: juteTex(), roughness: 0.95, color: tint }) }), [tint]);
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length));
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }, [geo, mat, list.length]);
  const o = new THREE.Object3D();
  list.forEach((s, i) => {
    o.position.set(...s.p);
    o.rotation.set(0, s.r, (H(i, 7) - 0.5) * 0.08);
    o.scale.setScalar(scale);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  });
  mesh.count = list.length;
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

/** One sack (a hero prop: on a head, in a pan). */
export const Sack3D: React.FC<{ at: V3; rot?: number; tiltZ?: number; s?: number }> = ({ at, rot = 0, tiltZ = 0, s = 1 }) => {
  const geo = useMemo(() => sackGeo(), []);
  const map = useMemo(() => juteTex(), []);
  return (
    <mesh geometry={geo} position={at} rotation={[0, rot, tiltZ]} scale={s} castShadow>
      <meshStandardMaterial map={map} roughness={0.95} />
    </mesh>
  );
};

// ------------------------------------------------------------------ the balance
const Chain: React.FC<{ from: V3; to: V3; r?: number }> = ({ from, to, r = 0.012 }) => {
  const d = new THREE.Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const len = d.length();
  const mid: V3 = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2];
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  return (
    <mesh position={mid} quaternion={q}>
      <cylinderGeometry args={[r, r, len, 5]} />
      <meshStandardMaterial color="#3a3430" metalness={0.8} roughness={0.45} />
    </mesh>
  );
};

/** The mandi's beam balance. `left` = sacks in the left pan (local positions on the dish), `glow` = gold light in
 * the right pan (0..1). `frame` false for the giant one in the sky (it hangs from nothing we see). */
export const Tarazu3D: React.FC<{ at: V3; s?: number; tilt: number; left?: number; right?: number; glow?: number; frame?: boolean; heap?: number; t: number }> = ({
  at,
  s = 1,
  tilt,
  left = 0,
  right = 0,
  glow = 0,
  frame = true,
  heap = 0,
  t,
}) => {
  const wood = useMemo(() => new THREE.MeshStandardMaterial({ color: "#6a4a2e", roughness: 0.85 }), []);
  const brass = useMemo(() => new THREE.MeshStandardMaterial({ color: "#d8a440", metalness: 0.45, roughness: 0.32, emissive: "#3a2408", side: THREE.DoubleSide }), []);
  const iron = useMemo(() => new THREE.MeshStandardMaterial({ color: "#2e2a28", metalness: 0.75, roughness: 0.4 }), []);
  const heapList = useMemo(() => {
    // a mountain of sacks heaped in the left pan (dish-local, y up)
    const out: { p: V3; r: number }[] = [];
    let i = 0;
    for (let l = 0; l < 7; l++) {
      const rr = 0.42 * (1 - l / 7.5);
      const n = Math.max(1, Math.round(6 * (1 - l / 7)));
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + l * 0.7;
        out.push({ p: [Math.cos(a) * rr, 0.02 + l * 0.11, Math.sin(a) * rr * 0.8], r: a + H(i++, 3) });
      }
    }
    return out;
  }, []);
  const sway = Math.sin(t * 1.3) * 0.01;
  const ends: [number, number][] = [-1, 1].map((sd) => [sd * ARM * Math.cos(tilt), BEAM_Y + sd * ARM * Math.sin(tilt)]);
  return (
    <group position={at} scale={s}>
      {frame && (
        <>
          {[-1.45, 1.45].map((x) => (
            <mesh key={x} position={[x, POST_H / 2, 0]} material={wood} castShadow receiveShadow>
              <boxGeometry args={[0.18, POST_H, 0.18]} />
            </mesh>
          ))}
          <mesh position={[0, POST_H, 0]} material={wood} castShadow>
            <boxGeometry args={[3.3, 0.2, 0.22]} />
          </mesh>
          {[-1.45, 1.45].map((x) => (
            <mesh key={`b${x}`} position={[x * 0.82, POST_H - 0.34, 0]} rotation={[0, 0, x > 0 ? 0.8 : -0.8]} material={wood}>
              <boxGeometry args={[0.09, 0.7, 0.09]} />
            </mesh>
          ))}
          <Chain from={[0, POST_H - 0.1, 0]} to={[0, BEAM_Y + 0.08, 0]} r={0.02} />
        </>
      )}
      {/* the beam on its pivot, with a pointer */}
      <group position={[0, BEAM_Y, 0]} rotation={[0, 0, tilt]}>
        <mesh material={iron} castShadow>
          <boxGeometry args={[ARM * 2 + 0.12, 0.07, 0.07]} />
        </mesh>
        <mesh position={[0, 0.2, 0]} material={brass}>
          <coneGeometry args={[0.035, 0.42, 8]} />
        </mesh>
        {[-1, 1].map((sd) => (
          <mesh key={sd} position={[sd * ARM, 0, 0]} material={brass}>
            <sphereGeometry args={[0.06, 12, 8]} />
          </mesh>
        ))}
      </group>
      <mesh position={[0, BEAM_Y, 0]} material={brass}>
        <torusGeometry args={[0.11, 0.025, 8, 20]} />
      </mesh>
      {/* the pans hang straight down from the beam ends */}
      {ends.map(([ex, ey], i) => {
        const sd = i === 0 ? -1 : 1;
        const py = ey - PAN_DROP;
        const swing = sway * (sd === -1 ? 1 : -1);
        return (
          <group key={i} position={[ex, py, 0]} rotation={[swing, 0, swing * 0.6]}>
            {[0, 1, 2].map((k) => {
              const a = (k / 3) * Math.PI * 2 + 0.5;
              return <Chain key={k} from={[0, PAN_DROP, 0]} to={[Math.cos(a) * PAN_R * 0.92, 0.04, Math.sin(a) * PAN_R * 0.92]} />;
            })}
            <mesh material={brass} castShadow receiveShadow position={[0, -0.04, 0]}>
              <sphereGeometry args={[PAN_R, 32, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 4.2]} />
            </mesh>
            <mesh material={brass} position={[0, 0.03, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[PAN_R * 0.97, 0.018, 8, 40]} />
            </mesh>
            {sd === -1 && left > 0 && <Sacks list={[{ p: [0, -0.02, 0], r: 0.4 }]} scale={0.62 * Math.min(1, left)} />}
            {sd === -1 && heap > 0 && <Sacks list={heapList.slice(0, Math.max(1, Math.round(heapList.length * Math.min(1, heap))))} scale={0.42} tint="#e6d0b0" />}
            {sd === 1 && right > 0 && <Sacks list={[{ p: [0, -0.02, 0], r: 0.2 }]} scale={0.62 * Math.min(1, right)} />}
            {sd === 1 && glow > 0 && (
              <>
                <mesh position={[0, 0.05, 0]}>
                  <sphereGeometry args={[PAN_R * 0.55 * glow, 24, 16]} />
                  <meshBasicMaterial color="#ffe6a0" transparent opacity={0.85 * glow} />
                </mesh>
                <mesh position={[0, 0.1, 0]}>
                  <sphereGeometry args={[PAN_R * 1.3 * glow, 24, 16]} />
                  <meshBasicMaterial color="#ffc860" transparent opacity={0.22 * glow} depthWrite={false} />
                </mesh>
                <pointLight position={[0, 0.4, 0]} color="#ffd080" intensity={6 * glow * s} distance={4 * s} />
              </>
            )}
          </group>
        );
      })}
    </group>
  );
};

// ------------------------------------------------------------------ buildings
const Arcade: React.FC<{ z: number; x0: number; x1: number; dusk: number }> = ({ z, x0, x1, dusk }) => {
  const plaster = useMemo(() => plasterTex("#eadfc8", 41), []);
  const n = Math.round((x1 - x0) / 3.2);
  return (
    <group>
      <mesh position={[(x0 + x1) / 2, 2.4, z - 1.6]} receiveShadow>
        <boxGeometry args={[x1 - x0, 4.8, 0.4]} />
        <meshStandardMaterial map={plaster} roughness={0.95} />
      </mesh>
      {/* front piers and arches */}
      {Array.from({ length: n + 1 }, (_, i) => (
        <mesh key={i} position={[x0 + i * 3.2, 1.7, z]} castShadow receiveShadow>
          <boxGeometry args={[0.55, 3.4, 0.55]} />
          <meshStandardMaterial map={plaster} roughness={0.95} />
        </mesh>
      ))}
      {Array.from({ length: n }, (_, i) => (
        <mesh key={`a${i}`} position={[x0 + 1.6 + i * 3.2, 3.4, z]} rotation={[0, 0, 0]}>
          <torusGeometry args={[1.32, 0.18, 8, 24, Math.PI]} />
          <meshStandardMaterial map={plaster} roughness={0.95} />
        </mesh>
      ))}
      <mesh position={[(x0 + x1) / 2, 4.65, z - 0.8]} castShadow>
        <boxGeometry args={[x1 - x0 + 0.6, 0.35, 2.1]} />
        <meshStandardMaterial map={plaster} roughness={0.95} color="#e2cfae" />
      </mesh>
      {/* dark doors of the godowns, some half open */}
      {Array.from({ length: n }, (_, i) => (
        <group key={`d${i}`} position={[x0 + 1.6 + i * 3.2, 0, z - 1.38]}>
          <mesh position={[0, 1.2, 0]}>
            <planeGeometry args={[1.6, 2.4]} />
            <meshStandardMaterial color={H(i, 2) > 0.4 ? "#3a2a1c" : "#1a120c"} roughness={1} />
          </mesh>
          <mesh position={[-0.55, 1.2, 0.08]} rotation={[0, 0.6 + H(i, 3) * 0.5, 0]}>
            <boxGeometry args={[0.8, 2.3, 0.06]} />
            <meshStandardMaterial color={H(i, 4) > 0.5 ? "#2e6a6a" : "#6a3a22"} roughness={0.8} />
          </mesh>
        </group>
      ))}
      {/* a faded tin awning stretched out on poles */}
      {dusk < 2 && (
        <mesh position={[(x0 + x1) / 2, 3.0, z + 1.6]} rotation={[-0.25, 0, 0]} receiveShadow castShadow>
          <planeGeometry args={[x1 - x0 - 4, 2.4]} />
          <meshStandardMaterial color="#8a8a80" metalness={0.5} roughness={0.6} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
};

const Masjid: React.FC<{ t: number; dusk: number }> = ({ t, dusk }) => {
  const white = useMemo(() => plasterTex("#f4f0e6", 61), []);
  const [mx, , mz] = MANDI.MASJID;
  return (
    <group position={[mx, 0, mz]} rotation={[0, Math.PI / 2, 0]}>
      {/* the raised verandah (chabutra) and its two steps */}
      <mesh position={[0, 0.25, -1.2]} castShadow receiveShadow>
        <boxGeometry args={[6.2, 0.5, 3.0]} />
        <meshStandardMaterial map={white} roughness={0.95} color="#ece2cc" />
      </mesh>
      {[0, 1].map((k) => (
        <mesh key={k} position={[0, 0.08 + k * 0.17, 0.45 - k * 0.22]} receiveShadow>
          <boxGeometry args={[2.0, 0.17, 0.3]} />
          <meshStandardMaterial map={white} color="#e0d4bc" />
        </mesh>
      ))}
      {/* straw mats */}
      {[-1.8, 0, 1.8].map((x) => (
        <mesh key={x} position={[x, 0.505, -1.25]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.5, 2.4]} />
          <meshStandardMaterial color="#d8b868" roughness={1} />
        </mesh>
      ))}
      {/* the prayer hall: white walls, a green arched door with warm light inside, a dome, a small minaret */}
      <mesh position={[0, 2.25, -4.4]} castShadow receiveShadow>
        <boxGeometry args={[6.2, 3.5, 3.4]} />
        <meshStandardMaterial map={white} roughness={0.95} />
      </mesh>
      <mesh position={[0, 1.6, -2.69]}>
        <planeGeometry args={[1.3, 2.2]} />
        <meshBasicMaterial color={dusk > 0.4 ? "#ffcf86" : "#f2d6a0"} />
      </mesh>
      <mesh position={[0, 2.7, -2.69]}>
        <circleGeometry args={[0.65, 24, 0, Math.PI]} />
        <meshBasicMaterial color={dusk > 0.4 ? "#ffcf86" : "#f2d6a0"} />
      </mesh>
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[sd * 0.88, 1.6, -2.62]} rotation={[0, sd * 0.9, 0]}>
          <boxGeometry args={[0.62, 2.2, 0.06]} />
          <meshStandardMaterial color="#2f7a52" roughness={0.6} />
        </mesh>
      ))}
      {[-2.2, 2.2].map((x) => (
        <mesh key={x} position={[x, 2.2, -2.69]}>
          <planeGeometry args={[0.6, 1.0]} />
          <meshStandardMaterial color="#2f7a52" />
        </mesh>
      ))}
      <mesh position={[0, 4.0, -4.4]} castShadow>
        <sphereGeometry args={[1.45, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial map={white} roughness={0.9} />
      </mesh>
      <mesh position={[0, 5.55, -4.4]}>
        <coneGeometry args={[0.08, 0.6, 8]} />
        <meshStandardMaterial color="#c8962e" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[2.7, 3.2, -3.0]} castShadow>
        <cylinderGeometry args={[0.28, 0.34, 6.4, 12]} />
        <meshStandardMaterial map={white} roughness={0.9} />
      </mesh>
      <mesh position={[2.7, 6.6, -3.0]}>
        <sphereGeometry args={[0.36, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial map={white} />
      </mesh>
      <pointLight position={[0, 1.6, -3.4]} color="#ffc070" intensity={2.5 + dusk * 4 + Math.sin(t * 3) * 0.2} distance={6} />
    </group>
  );
};

const Takht: React.FC = () => {
  const [x, , z] = MANDI.TAKHT;
  return (
    <group position={[x, 0, z]} rotation={[0, -0.4, 0]}>
      <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.6, 0.12, 1.1]} />
        <meshStandardMaterial color="#7a5232" roughness={0.8} />
      </mesh>
      {[
        [-0.7, -0.45],
        [0.7, -0.45],
        [-0.7, 0.45],
        [0.7, 0.45],
      ].map(([a, b], i) => (
        <mesh key={i} position={[a, 0.11, b]}>
          <boxGeometry args={[0.1, 0.22, 0.1]} />
          <meshStandardMaterial color="#5a3a22" />
        </mesh>
      ))}
      <mesh position={[0, 0.35, 0]}>
        <boxGeometry args={[1.5, 0.02, 1.0]} />
        <meshStandardMaterial color="#e8e0c8" roughness={1} />
      </mesh>
      {/* a red ledger, a cash box, a brass weight set */}
      <mesh position={[-0.3, 0.39, 0.1]} rotation={[0, 0.3, 0]}>
        <boxGeometry args={[0.36, 0.06, 0.26]} />
        <meshStandardMaterial color="#a8302a" roughness={0.7} />
      </mesh>
      <mesh position={[0.4, 0.44, -0.2]}>
        <boxGeometry args={[0.36, 0.16, 0.24]} />
        <meshStandardMaterial color="#3a4a5a" metalness={0.5} roughness={0.5} />
      </mesh>
      {[0, 1, 2, 3].map((k) => (
        <mesh key={k} position={[0.2 + k * 0.09, 0.38 + 0.02 * (3 - k), 0.32]}>
          <cylinderGeometry args={[0.03 + k * 0.012, 0.04 + k * 0.012, 0.05 + 0.02 * (3 - k), 12]} />
          <meshStandardMaterial color="#b8862a" metalness={0.85} roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
};

const Cart: React.FC<{ at: V3; rot: number }> = ({ at, rot }) => (
  <group position={at} rotation={[0, rot, 0]}>
    <mesh position={[0, 0.85, 0]} castShadow receiveShadow>
      <boxGeometry args={[1.5, 0.12, 2.6]} />
      <meshStandardMaterial color="#7a5636" roughness={0.85} />
    </mesh>
    {[-1, 1].map((sd) => (
      <group key={sd} position={[sd * 0.86, 0.68, 0.1]} rotation={[0, 0, Math.PI / 2]}>
        <mesh castShadow>
          <torusGeometry args={[0.66, 0.06, 8, 28]} />
          <meshStandardMaterial color="#5a3e26" roughness={0.9} />
        </mesh>
        {Array.from({ length: 8 }, (_, k) => (
          <mesh key={k} rotation={[0, 0, (k / 8) * Math.PI]}>
            <boxGeometry args={[1.3, 0.05, 0.05]} />
            <meshStandardMaterial color="#6a4a2e" />
          </mesh>
        ))}
      </group>
    ))}
    <mesh position={[0, 0.7, 2.2]} rotation={[0.18, 0, 0]}>
      <boxGeometry args={[0.12, 0.1, 2.2]} />
      <meshStandardMaterial color="#6a4a2e" />
    </mesh>
    <Sacks list={pyramid([0, 0.91, 0], 2, 3, Math.PI / 2, 3)} />
  </group>
);

// ------------------------------------------------------------------ the whole mandi
export type MandiState = {
  dusk: number;
  tilt: number;
  /** sack in the left pan of the mandi's tarazu (0..1) */
  left: number;
  /** the giant balance in the sky: 0 = not there */
  giant: number;
  giantTilt: number;
  giantHeap: number;
  giantGlow: number;
  /** a sack held on the hero's head, world position (null = none) */
  headSack: V3 | null;
  headSackRot?: number;
  dust?: number;
};

export const Mandi: React.FC<{ t: number; cam: V3; s: MandiState }> = ({ t, cam, s }) => {
  const earth = useMemo(() => earthTex(), []);
  const L = mixLight(MANDI_NOON, MANDI_DUSK, s.dusk);
  const tz = MANDI.TARAZU;
  void cam;
  return (
    <>
      <Atmosphere L={L} at={[0, 0, -2]} shadow={22} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -10]} receiveShadow>
        <planeGeometry args={[220, 220]} />
        <meshStandardMaterial map={earth} roughness={1} />
      </mesh>
      <Arcade z={-12.5} x0={-16} x1={16} dusk={s.dusk} />
      {/* side wall and far roofs */}
      <mesh position={[14, 2.2, -2]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[24, 4.4]} />
        <meshStandardMaterial color="#d8c4a0" roughness={1} />
      </mesh>
      {Array.from({ length: 14 }, (_, i) => (
        <mesh key={i} position={[-40 + i * 6.5 + H(i, 1) * 2, 4 + H(i, 2) * 4, -26 - H(i, 3) * 10]} castShadow>
          <boxGeometry args={[5 + H(i, 4) * 3, 8 + H(i, 5) * 8, 5]} />
          <meshStandardMaterial color={H(i, 6) > 0.5 ? "#e6d2b0" : "#d6b48a"} roughness={1} />
        </mesh>
      ))}
      <Masjid t={t} dusk={s.dusk} />
      <Takht />
      <Cart at={[7.2, 0, 2.0]} rot={-0.5} />
      <Sacks list={SACKS} />
      <Tarazu3D at={tz} tilt={s.tilt} left={s.left} t={t} />
      {s.headSack && <Sack3D at={s.headSack} rot={s.headSackRot ?? 0} s={0.95} />}
      {s.giant > 0 && (
        <Tarazu3D at={[MANDI.GIANT[0], MANDI.GIANT[1] - (1 - s.giant) * 40, MANDI.GIANT[2]]} s={MANDI.GIANT_S} tilt={s.giantTilt} heap={s.giantHeap} glow={s.giantGlow} frame={false} t={t * 0.5} />
      )}
      <Dust3D c={[0, 1.5, -1]} t={t} r={10} n={420} color={s.dusk > 0.5 ? "#ffc890" : "#f6e2b8"} size={0.035} />
      <Shafts3D
        beams={[
          { from: [-8, 6, -14], to: [-6, 0, -9], r: 0.9 },
          { from: [-1, 6, -14], to: [1, 0, -9], r: 0.9 },
          { from: [6, 6, -14], to: [8, 0, -9], r: 0.9 },
        ]}
        color={s.dusk > 0.5 ? "#ffb070" : "#fff0c8"}
        opacity={0.06 + 0.04 * s.dusk}
      />
    </>
  );
};
