// Sahil3D: the town by the sea (hafte-ki-machhliyan, Quran 7:163-166). A new set (films/LOOKS-LOG.md): a whitewashed
// fishing town on a beach, an open turquoise sea with real waves (displaced water, fresnel sky tint), the sea floor
// with seaweed and sun rays for the underwater shots, silver fish as one InstancedMesh (school / surface / pool / net),
// stone-rimmed pits by the waterline (the trick: nets laid on Friday, lifted on Sunday), boats pulled up on the sand,
// drying nets on poles, a market square with stalls and fish baskets, a land-side town wall with a wooden gate, and
// the warners' tents outside the wall. Driven by t (seconds) and a few state numbers; no clock, no Math.random.
// Layout: x right, y up, the sea at z < 0 (waterline z = 0), the beach z 0..10, the town z 10..34, the wall at z = 34,
// the camp outside it at z 38..48.

import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { canvasTex, hash2, type V3 } from "./World3D";
import { Palm } from "./Baagh3D";

// ------------------------------------------------------------------ layout (the film places people with these)
export const WALL_Z = 34;
export const WALL_X = 19;
export const WALL_H = 3.6;
export const GATE_W = 3.2;
export const GATE_AT: V3 = [0, 0, WALL_Z];
export const MARKET_AT: V3 = [0, 0, 22];
export type HouseDef = { x: number; z: number; w: number; d: number; h: number; rot: number; wall: string; trim: string; door: string; awning?: string };
/** The elder brother's house: front row, door facing the beach (-z). */
export const ELDER_HOUSE: HouseDef = { x: -5, z: 13.2, w: 4.4, d: 3.8, h: 3.3, rot: 0, wall: "#f2ece0", trim: "#c8823a", door: "#7a5a3e", awning: "#d8c08a" };
export const ELDER_DOOR: V3 = [ELDER_HOUSE.x, 0, ELDER_HOUSE.z - ELDER_HOUSE.d / 2];
export const HOUSES: HouseDef[] = [
  ELDER_HOUSE,
  { x: -11.5, z: 13.6, w: 4.8, d: 4.0, h: 3.0, rot: 0.04, wall: "#efe6d4", trim: "#a85a3a", door: "#6a4e36", awning: "#c8a870" },
  { x: -17, z: 14.4, w: 3.6, d: 3.6, h: 2.8, rot: -0.05, wall: "#ece4d6", trim: "#d0a050", door: "#5e4632" },
  { x: 1.6, z: 13.8, w: 4.0, d: 3.6, h: 3.6, rot: -0.03, wall: "#f4eee4", trim: "#3f7f86", door: "#7a6248", awning: "#e0caa0" },
  { x: 7.6, z: 14.2, w: 4.6, d: 4.0, h: 3.1, rot: 0.05, wall: "#eee2cc", trim: "#b8743a", door: "#6e5038" },
  { x: 13.6, z: 13.6, w: 4.2, d: 3.8, h: 3.4, rot: -0.02, wall: "#f0e8da", trim: "#8a4a3a", door: "#5a4430", awning: "#d4b880" },
  { x: -12.5, z: 21.5, w: 5.0, d: 4.4, h: 3.8, rot: -Math.PI / 2, wall: "#efe8dc", trim: "#c8823a", door: "#6a4e36" },
  { x: 12.5, z: 22.0, w: 5.0, d: 4.4, h: 3.4, rot: Math.PI / 2, wall: "#f2eadc", trim: "#3f7f86", door: "#7a5a3e", awning: "#c8a870" },
  { x: -6.5, z: 28.5, w: 4.6, d: 4.0, h: 3.2, rot: 0, wall: "#ece2d0", trim: "#a85a3a", door: "#5e4632" },
  { x: 6.8, z: 28.4, w: 4.6, d: 4.0, h: 3.0, rot: 0, wall: "#efe6d4", trim: "#8a4a3a", door: "#7a6248" },
  { x: -15.5, z: 28.8, w: 4.0, d: 4.0, h: 2.9, rot: -Math.PI / 2, wall: "#ece4d6", trim: "#b8743a", door: "#6e5038" },
  { x: 15.5, z: 28.6, w: 4.0, d: 4.0, h: 3.1, rot: Math.PI / 2, wall: "#f0e8da", trim: "#c8823a", door: "#5a4430" },
];
/** The pits by the waterline (centre x, z), each 1.5 x 1.1 m, with a channel to the sea. */
export const PITS: [number, number][] = [
  [6.4, 1.7],
  [8.5, 2.2],
  [10.6, 1.6],
  [12.6, 2.3],
];
export const PIT_W = 1.5;
export const PIT_D = 1.1;
export const BOATS: { x: number; z: number; rot: number; hull: string }[] = [
  { x: -12.4, z: 4.4, rot: 0.5, hull: "#6a4a32" },
  { x: -8.6, z: 3.2, rot: -0.3, hull: "#7a5a3a" },
  { x: -3.4, z: 5.4, rot: 0.15, hull: "#5a3e2a" },
];
export const NET_POLES: [number, number] = [2.2, 7.6];
export const CAMP_AT: V3 = [0, 0, 43];
export const STALLS: { x: number; z: number; rot: number; cloth: string }[] = [
  { x: -3.8, z: 20.4, rot: 0.25, cloth: "#c8582e" },
  { x: -1.2, z: 19.6, rot: 0.05, cloth: "#e0b040" },
  { x: 1.6, z: 19.8, rot: -0.1, cloth: "#3f7f86" },
  { x: 4.2, z: 20.6, rot: -0.3, cloth: "#a83a4a" },
];
/** Ground height (sand slopes down under the sea). */
export const groundY = (z: number) => (z >= 0 ? 0 : Math.max(-9, z * 0.32));

// ------------------------------------------------------------------ textures
const sandTex = () =>
  canvasTex(
    256,
    256,
    (c) => {
      c.fillStyle = "#e4cfa4";
      c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 2600; i++) {
        const x = hash2(i, 3) * 256;
        const y = hash2(i, 7) * 256;
        const v = hash2(i, 11);
        c.fillStyle = v < 0.5 ? `rgba(160,128,84,${0.12 + v * 0.2})` : `rgba(255,246,222,${(v - 0.5) * 0.5})`;
        c.fillRect(x, y, 1 + (i % 3), 1 + ((i >> 2) % 2));
      }
    },
    [40, 40],
  );
const floorTex = () =>
  canvasTex(
    256,
    256,
    (c) => {
      c.fillStyle = "#c8b48a";
      c.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 9) {
        c.strokeStyle = "rgba(120,100,70,0.35)";
        c.lineWidth = 3;
        c.beginPath();
        for (let x = 0; x <= 256; x += 8) c.lineTo(x, y + Math.sin(x / 18 + y) * 3);
        c.stroke();
      }
    },
    [30, 30],
  );
const limeTex = (base: string) =>
  canvasTex(128, 128, (c) => {
    c.fillStyle = base;
    c.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 260; i++) {
      const v = hash2(i, 5);
      c.fillStyle = `rgba(${v < 0.5 ? "150,130,100" : "255,255,250"},${0.05 + hash2(i, 9) * 0.1})`;
      c.beginPath();
      c.arc(hash2(i, 1) * 128, hash2(i, 2) * 128, 2 + hash2(i, 4) * 9, 0, Math.PI * 2);
      c.fill();
    }
    // dirt band at the foot, salt stains
    const g = c.createLinearGradient(0, 96, 0, 128);
    g.addColorStop(0, "rgba(140,110,70,0)");
    g.addColorStop(1, "rgba(140,110,70,0.45)");
    c.fillStyle = g;
    c.fillRect(0, 96, 128, 32);
  });
const stoneTex = () =>
  canvasTex(
    256,
    128,
    (c) => {
      c.fillStyle = "#b8a488";
      c.fillRect(0, 0, 256, 128);
      for (let r = 0; r < 8; r++)
        for (let k = 0; k < 6; k++) {
          const x = k * 48 + (r % 2) * 24 - 10;
          const v = hash2(r, k);
          c.fillStyle = `rgb(${172 + v * 30},${152 + v * 26},${120 + v * 22})`;
          c.fillRect(x + 2, r * 16 + 2, 44, 13);
        }
    },
    [6, 1],
  );
const woodTex = (base: string) =>
  canvasTex(64, 128, (c) => {
    c.fillStyle = base;
    c.fillRect(0, 0, 64, 128);
    for (let x = 0; x < 64; x += 16) {
      c.fillStyle = "rgba(0,0,0,0.28)";
      c.fillRect(x, 0, 2, 128);
      for (let y = 0; y < 128; y += 6) {
        c.fillStyle = `rgba(255,240,220,${hash2(x, y) * 0.08})`;
        c.fillRect(x + 3, y, 12, 2);
      }
    }
  });
const netTex = () =>
  canvasTex(
    128,
    128,
    (c) => {
      c.clearRect(0, 0, 128, 128);
      c.strokeStyle = "rgba(70,52,34,0.95)";
      c.lineWidth = 2;
      for (let i = -128; i < 256; i += 16) {
        c.beginPath();
        c.moveTo(i, 0);
        c.lineTo(i + 128, 128);
        c.stroke();
        c.beginPath();
        c.moveTo(i + 128, 0);
        c.lineTo(i, 128);
        c.stroke();
      }
    },
    [3, 2],
  );
const strawTex = (base: string) =>
  canvasTex(128, 64, (c) => {
    c.fillStyle = base;
    c.fillRect(0, 0, 128, 64);
    for (let i = 0; i < 180; i++) {
      c.strokeStyle = `rgba(${hash2(i, 1) < 0.5 ? "120,90,50" : "255,240,200"},0.35)`;
      c.beginPath();
      const x = hash2(i, 2) * 128;
      c.moveTo(x, 0);
      c.lineTo(x + (hash2(i, 3) - 0.5) * 10, 64);
      c.stroke();
    }
  });

// ------------------------------------------------------------------ the sea
const WAVES = `
uniform float uTime; uniform float uAmp;
vec3 wave(vec2 p){
  // (height, d/dx, d/dz): four travelling swells towards the shore (+z) plus chop
  vec3 r = vec3(0.0);
  vec4 A = vec4(0.16, 0.09, 0.05, 0.025) * uAmp;
  vec4 K = vec4(0.22, 0.41, 0.93, 1.9);
  vec4 W = vec4(0.9, 1.3, 2.1, 3.3);
  vec2 D0 = normalize(vec2(0.15, 1.0)); vec2 D1 = normalize(vec2(-0.4, 1.0)); vec2 D2 = normalize(vec2(0.8, 0.6)); vec2 D3 = normalize(vec2(-0.9, 0.3));
  float a;
  a = dot(D0, p) * K.x - uTime * W.x; r += vec3(A.x * sin(a), A.x * K.x * cos(a) * D0.x, A.x * K.x * cos(a) * D0.y);
  a = dot(D1, p) * K.y - uTime * W.y; r += vec3(A.y * sin(a), A.y * K.y * cos(a) * D1.x, A.y * K.y * cos(a) * D1.y);
  a = dot(D2, p) * K.z - uTime * W.z; r += vec3(A.z * sin(a), A.z * K.z * cos(a) * D2.x, A.z * K.z * cos(a) * D2.y);
  a = dot(D3, p) * K.w - uTime * W.w; r += vec3(A.w * sin(a), A.w * K.w * cos(a) * D3.x, A.w * K.w * cos(a) * D3.y);
  // calmer right at the shore
  float s = smoothstep(1.5, -6.0, p.y);
  return r * (0.35 + 0.65 * s);
}
`;

/** Open sea: displaced water with a fresnel tint toward the sky colour (looks right from above and from below). */
export const SeaWater: React.FC<{ t: number; deep?: string; sky?: string; amp?: number; opacity?: number }> = ({ t, deep = "#1d7f8c", sky = "#bfe6ee", amp = 1, opacity = 0.86 }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(700, 420, 220, 150);
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0, -210 + 1.2);
    return g;
  }, []);
  const mat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ color: deep, roughness: 0.12, metalness: 0.15, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false });
    const u = { uTime: { value: 0 }, uAmp: { value: 1 }, uSky: { value: new THREE.Color(sky) } };
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", `#include <common>\n${WAVES}`)
        .replace("#include <beginnormal_vertex>", "vec3 wv = wave(position.xz); vec3 objectNormal = normalize(vec3(-wv.y, 1.0, -wv.z));")
        .replace("#include <begin_vertex>", "vec3 transformed = vec3(position); transformed.y += wv.x;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform vec3 uSky;")
        .replace(
          "#include <normal_fragment_maps>",
          "#include <normal_fragment_maps>\nfloat fres = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 3.0); diffuseColor.rgb = mix(diffuseColor.rgb, uSky, clamp(fres * 0.8, 0.0, 0.85));",
        );
    };
    m.userData.u = u;
    return m;
  }, [deep, sky, opacity]);
  mat.userData.u.uTime.value = t;
  mat.userData.u.uAmp.value = amp;
  return <mesh geometry={geo} material={mat} renderOrder={2} />;
};

/** White foam line where the waves break on the sand (slides up and back). */
const Foam: React.FC<{ t: number }> = ({ t }) => {
  const tex = useMemo(
    () =>
      canvasTex(
        256,
        32,
        (c) => {
          c.clearRect(0, 0, 256, 32);
          for (let i = 0; i < 90; i++) {
            c.fillStyle = `rgba(255,255,255,${0.35 + hash2(i, 4) * 0.5})`;
            c.beginPath();
            c.ellipse(hash2(i, 1) * 256, 10 + hash2(i, 2) * 14, 6 + hash2(i, 3) * 18, 2 + hash2(i, 5) * 3, 0, 0, Math.PI * 2);
            c.fill();
          }
        },
        [14, 1],
      ),
    [],
  );
  return (
    <>
      {[0, 1].map((k) => {
        const ph = (t * 0.32 + k * 0.5) % 1;
        const z = 0.9 - Math.sin(ph * Math.PI) * 1.4;
        return (
          <mesh key={k} position={[0, 0.035, z]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[220, 1.3]} />
            <meshBasicMaterial map={tex} transparent opacity={0.75 * Math.sin(ph * Math.PI)} depthWrite={false} />
          </mesh>
        );
      })}
    </>
  );
};

/** The sea floor, seaweed, rocks and sun rays: seen from under the water. */
export const SeaFloor: React.FC<{ t: number; rays?: number }> = ({ t, rays = 1 }) => {
  const tex = useMemo(() => floorTex(), []);
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(400, 200, 80, 60);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const z = p.getZ(i) - 100 + 0.5;
      p.setZ(i, z);
      p.setY(i, groundY(z) - 0.04 + Math.sin(p.getX(i) * 0.3) * 0.15 * (z < -4 ? 1 : 0));
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const weeds = useMemo(() => Array.from({ length: 46 }, (_, i) => ({ x: -16 + hash2(i, 1) * 34, z: -24 + hash2(i, 2) * 21, h: 0.8 + hash2(i, 3) * 1.8, c: hash2(i, 4) < 0.5 ? "#3f7a3a" : "#6a8a2a" })), []);
  const rocks = useMemo(() => Array.from({ length: 22 }, (_, i) => ({ x: -18 + hash2(i, 6) * 36, z: -26 + hash2(i, 7) * 23, s: 0.25 + hash2(i, 8) * 0.8 })), []);
  return (
    <>
      <mesh geometry={geo}>
        <meshStandardMaterial map={tex} roughness={1} color="#d8c8a0" />
      </mesh>
      {rocks.map((r, i) => (
        <mesh key={`r${i}`} position={[r.x, groundY(r.z) + r.s * 0.2, r.z]} scale={[r.s, r.s * 0.6, r.s * 0.8]} rotation={[0, i, 0]}>
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color={i % 3 ? "#6a6a5a" : "#7a6a52"} roughness={1} flatShading />
        </mesh>
      ))}
      {weeds.map((w, i) => {
        const y0 = groundY(w.z);
        return (
          <group key={`w${i}`} position={[w.x, y0, w.z]} rotation={[Math.sin(t * 1.2 + i) * 0.18, i * 0.7, Math.cos(t * 0.9 + i) * 0.14]}>
            <mesh position={[0, w.h / 2, 0]}>
              <planeGeometry args={[0.18, w.h, 1, 4]} />
              <meshStandardMaterial color={w.c} side={THREE.DoubleSide} roughness={0.9} />
            </mesh>
          </group>
        );
      })}
      {/* sun rays from the surface (additive, flickering with the waves) */}
      {rays > 0 &&
        Array.from({ length: 12 }, (_, i) => {
          const x = -10 + hash2(i, 12) * 22;
          const z = -20 + hash2(i, 13) * 16;
          const o = (0.05 + 0.05 * Math.sin(t * 1.7 + i * 1.9)) * rays;
          return (
            <mesh key={`ray${i}`} position={[x + 1.2, -2.6, z]} rotation={[0, i * 0.6, 0.28]}>
              <coneGeometry args={[0.9 + hash2(i, 14) * 0.8, 6.5, 8, 1, true]} />
              <meshBasicMaterial color="#e8fff6" transparent opacity={o} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} fog={false} />
            </mesh>
          );
        })}
    </>
  );
};

// ------------------------------------------------------------------ fish (one InstancedMesh)
export type FishPt = { p: V3; yaw: number; pitch?: number; s?: number; flap?: number };
const fishGeo = () => {
  const body = new THREE.SphereGeometry(1, 12, 8);
  body.scale(0.17, 0.055, 0.032);
  const tail = new THREE.BufferGeometry();
  tail.setAttribute("position", new THREE.Float32BufferAttribute([-0.15, 0, 0, -0.27, 0.07, 0, -0.27, -0.07, 0, -0.15, 0, 0.001, -0.27, -0.07, 0.001, -0.27, 0.07, 0.001], 3));
  tail.setAttribute("normal", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, -1, 0, 0, -1], 3));
  tail.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 2));
  const fin = new THREE.BufferGeometry();
  fin.setAttribute("position", new THREE.Float32BufferAttribute([-0.04, 0.05, 0, 0.05, 0.05, 0, -0.06, 0.1, 0], 3));
  fin.setAttribute("normal", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  fin.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 2));
  const g = mergeGeometries([body.toNonIndexed(), tail, fin]);
  return g!;
};
const FISH_MAX = 320;
const O3 = new THREE.Object3D();
/** Silver fish. `fish` comes from schoolPts / surfacePts / poolPts (or the film's own maths). */
export const FishSchool: React.FC<{ fish: FishPt[]; glow?: number }> = ({ fish, glow = 0.12 }) => {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(fishGeo(), new THREE.MeshStandardMaterial({ color: "#ffffff", metalness: 0.65, roughness: 0.28, emissive: "#8fb8c4", emissiveIntensity: glow, side: THREE.DoubleSide }), FISH_MAX);
    m.frustumCulled = false;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < FISH_MAX; i++) m.setColorAt(i, new THREE.Color().setHSL(0.53 + hash2(i, 1) * 0.06, 0.18 + hash2(i, 2) * 0.2, 0.72 + hash2(i, 3) * 0.16));
    return m;
  }, [glow]);
  for (let i = 0; i < FISH_MAX; i++) {
    const f = fish[i];
    if (!f) {
      O3.scale.set(0, 0, 0);
    } else {
      O3.position.set(...f.p);
      O3.rotation.set(0, f.yaw, (f.pitch ?? 0) + Math.sin(f.flap ?? 0) * 0.08);
      const s = f.s ?? 1;
      O3.scale.set(s, s, s * (1 + Math.sin(f.flap ?? 0) * 0.15));
    }
    O3.updateMatrix();
    mesh.setMatrixAt(i, O3.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};
/** A swirling school around c (radius r), for the underwater shots. */
export const schoolPts = (t: number, c: V3, n: number, r = 3, seed = 0): FishPt[] =>
  Array.from({ length: n }, (_, i) => {
    const a0 = hash2(i, seed + 1) * Math.PI * 2;
    const ri = r * (0.35 + 0.65 * Math.sqrt(hash2(i, seed + 2)));
    const sp = 0.32 + hash2(i, seed + 3) * 0.12;
    const a = a0 + t * sp;
    const y = c[1] + (hash2(i, seed + 4) - 0.5) * r * 0.5 + Math.sin(t * 0.8 + i) * 0.15;
    return { p: [c[0] + Math.cos(a) * ri, y, c[2] + Math.sin(a) * ri * 0.7], yaw: -a - Math.PI / 2 + Math.PI, s: 0.8 + hash2(i, seed + 5) * 0.5, flap: t * 14 + i };
  });
/** Fish swimming just under the surface towards the shore inside a band (Sabbath shots); some leap. */
export const surfacePts = (t: number, x0: number, x1: number, z0: number, z1: number, n: number, seed = 0, leap = 0.06): FishPt[] =>
  Array.from({ length: n }, (_, i) => {
    const x = x0 + hash2(i, seed + 1) * (x1 - x0) + Math.sin(t * 0.7 + i) * 0.4;
    const len = z1 - z0;
    const z = z0 + ((hash2(i, seed + 2) * len + t * (0.35 + hash2(i, seed + 3) * 0.3)) % len);
    const cyc = (t * 0.45 + hash2(i, seed + 4) * 10) % 4;
    const jumping = hash2(i, seed + 6) < leap && cyc < 0.7;
    const jk = cyc / 0.7;
    const y = jumping ? Math.sin(jk * Math.PI) * 0.55 : -0.07 - hash2(i, seed + 5) * 0.12;
    return { p: [x, y, z], yaw: -Math.PI / 2 + Math.sin(t + i) * 0.3, pitch: jumping ? (0.5 - jk) * 1.6 : 0, s: 0.9 + hash2(i, seed + 7) * 0.5, flap: t * 12 + i };
  });
/** Fish circling inside one pit (or bunched in a lifted net when `bunch`). */
export const poolPts = (t: number, pit: [number, number], n: number, seed = 0, bunch = 0): FishPt[] =>
  Array.from({ length: n }, (_, i) => {
    const a = hash2(i, seed + 1) * Math.PI * 2 + t * (0.6 + hash2(i, seed + 2) * 0.5) * (i % 2 ? 1 : -1);
    const rx = (PIT_W / 2 - 0.2) * (0.3 + 0.7 * hash2(i, seed + 3)) * (1 - bunch * 0.7);
    const rz = (PIT_D / 2 - 0.15) * (0.3 + 0.7 * hash2(i, seed + 4)) * (1 - bunch * 0.7);
    return { p: [pit[0] + Math.cos(a) * rx, -0.16 + bunch * 0.3 + hash2(i, seed + 5) * 0.06, pit[1] + Math.sin(a) * rz], yaw: -a + (i % 2 ? 0 : Math.PI), s: 0.9 + hash2(i, seed + 6) * 0.4, flap: t * 16 + i };
  });

// ------------------------------------------------------------------ the beach + pits
export const Beach: React.FC<{ t: number; wetDark?: number }> = ({ t, wetDark = 1 }) => {
  const tex = useMemo(() => sandTex(), []);
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 60]}>
        <planeGeometry args={[400, 120]} />
        <meshStandardMaterial map={tex} roughness={1} color="#ffffff" />
      </mesh>
      {/* the wet band along the water */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 1.4]}>
        <planeGeometry args={[400, 2.8]} />
        <meshStandardMaterial color="#b89a6a" roughness={0.5} transparent opacity={0.55 * wetDark} depthWrite={false} />
      </mesh>
      <Foam t={t} />
    </>
  );
};

/** One pit: a stone rim, water inside, a channel to the sea; `dug` 0..1 grows it, `net` 0..1 lays the net on top. */
export const Pit: React.FC<{ at: [number, number]; dug: number; net: number; t: number; i: number }> = ({ at, dug, net, t, i }) => {
  const nt = useMemo(() => netTex(), []);
  if (dug <= 0.01) return null;
  const w = PIT_W * (0.4 + 0.6 * dug);
  const d = PIT_D * (0.4 + 0.6 * dug);
  return (
    <group position={[at[0], 0, at[1]]}>
      {/* dark wet hole + water */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]}>
        <planeGeometry args={[w, d]} />
        <meshStandardMaterial color="#6a5a40" roughness={0.6} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <planeGeometry args={[w * 0.92, d * 0.9]} />
        <meshStandardMaterial color="#3a8a90" roughness={0.1} metalness={0.2} transparent opacity={0.72 * dug} />
      </mesh>
      {/* the channel to the sea */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -at[1] / 2 - d / 4]}>
        <planeGeometry args={[0.28, at[1] - d / 2 + 0.6]} />
        <meshStandardMaterial color="#5a8a86" roughness={0.2} transparent opacity={0.8 * dug} />
      </mesh>
      {/* the dug sand heaped round it + stones */}
      {dug > 0.02 && (
        <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[w / 2 + 0.2, d / 2 + 0.18, 0.35 * dug]}>
          <torusGeometry args={[1, 0.13, 6, 28]} />
          <meshStandardMaterial color="#e6d6b0" roughness={1} />
        </mesh>
      )}
      {[0, 1, 2].map((k) => {
        const a = (k / 3) * Math.PI * 2 + hash2(i, k) * 2;
        return (
          <mesh key={k} position={[Math.cos(a) * (w / 2 + 0.45), 0.05, Math.sin(a) * (d / 2 + 0.42)]} scale={[0.16 + hash2(i, k) * 0.1, 0.09, 0.13]} rotation={[0, a, 0]}>
            <sphereGeometry args={[1, 8, 5]} />
            <meshStandardMaterial color="#8a8070" roughness={1} />
          </mesh>
        );
      })}
      {net > 0.01 && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06 + Math.sin(t * 2 + i) * 0.01, 0]} scale={[net, 1, 1]}>
          <planeGeometry args={[w + 0.5, d + 0.4]} />
          <meshStandardMaterial map={nt} transparent alphaTest={0.3} side={THREE.DoubleSide} roughness={1} />
        </mesh>
      )}
      {/* net pegs */}
      {net > 0.5 &&
        [-1, 1].flatMap((sx) =>
          [-1, 1].map((sz) => (
            <mesh key={`${sx}${sz}`} position={[sx * (w / 2 + 0.25), 0.15, sz * (d / 2 + 0.2)]}>
              <cylinderGeometry args={[0.03, 0.04, 0.3, 6]} />
              <meshStandardMaterial color="#6a4a2e" />
            </mesh>
          )),
        )}
    </group>
  );
};

// ------------------------------------------------------------------ boats, nets
export const Boat3D: React.FC<{ x: number; z: number; rot: number; hull: string; t: number }> = ({ x, z, rot, hull, t }) => {
  const wood = useMemo(() => woodTex(hull), [hull]);
  return (
    <group position={[x, 0.32, z]} rotation={[0, rot, 0.08]}>
      <mesh scale={[2.3, 0.62, 0.82]}>
        <sphereGeometry args={[1, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
        <meshStandardMaterial map={wood} roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} scale={[2.3, 0.82, 1]}>
        <torusGeometry args={[1, 0.035, 6, 32]} />
        <meshStandardMaterial color="#3a2a1e" />
      </mesh>
      <mesh position={[0.2, -0.12, 0]}>
        <boxGeometry args={[0.18, 0.05, 1.5]} />
        <meshStandardMaterial color="#8a6a4a" />
      </mesh>
      {/* a folded net and an oar */}
      <mesh position={[-0.9, -0.15, 0.1]} scale={[0.5, 0.18, 0.4]}>
        <sphereGeometry args={[1, 8, 6]} />
        <meshStandardMaterial color="#6a5236" roughness={1} />
      </mesh>
      <mesh position={[0.4, 0.05, 0.55]} rotation={[0, 0, 1.45 + Math.sin(t * 0.5 + x) * 0.01]}>
        <cylinderGeometry args={[0.03, 0.03, 2.6, 6]} />
        <meshStandardMaterial color="#9a7a52" />
      </mesh>
    </group>
  );
};

/** Two poles with a sagging net drying in the wind (cork floats along the top). */
export const NetPoles: React.FC<{ t: number; at?: [number, number]; full?: number }> = ({ t, at = NET_POLES, full = 1 }) => {
  const nt = useMemo(() => netTex(), []);
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(4.2, 1.8, 16, 6);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const u = (p.getX(i) + 2.1) / 4.2;
      p.setY(i, p.getY(i) - Math.sin(u * Math.PI) * 0.35 * (1 - (p.getY(i) + 0.9) / 1.8));
    }
    return g;
  }, []);
  return (
    <group position={[at[0], 0, at[1]]}>
      {[-2.2, 2.2].map((x) => (
        <mesh key={x} position={[x, 1.3, 0]}>
          <cylinderGeometry args={[0.06, 0.08, 2.6, 6]} />
          <meshStandardMaterial color="#7a5a3a" roughness={1} />
        </mesh>
      ))}
      <mesh geometry={geo} position={[0, 1.55, 0]} rotation={[Math.sin(t * 1.3) * 0.12, 0, 0]} scale={[1, full, 1]}>
        <meshStandardMaterial map={nt} transparent alphaTest={0.3} side={THREE.DoubleSide} roughness={1} />
      </mesh>
      {Array.from({ length: 9 }, (_, k) => (
        <mesh key={k} position={[-2 + k * 0.5, 2.42, 0]}>
          <sphereGeometry args={[0.06, 6, 4]} />
          <meshStandardMaterial color="#c8a050" />
        </mesh>
      ))}
    </group>
  );
};

// ------------------------------------------------------------------ town
/** A whitewashed coastal house: flat roof with a parapet, beam ends, plank door, small windows, a straw awning. */
export const CoastHouse: React.FC<{ h: HouseDef; t: number; lamp?: number; i: number; doorAjar?: number }> = ({ h, t, lamp = 0, i, doorAjar = 0 }) => {
  const lime = useMemo(() => limeTex(h.wall), [h.wall]);
  const door = useMemo(() => woodTex(h.door), [h.door]);
  const straw = useMemo(() => strawTex(h.awning ?? "#d8c08a"), [h.awning]);
  const fz = h.d / 2 + 0.005; // front face (local -z is the front)
  return (
    <group position={[h.x, 0, h.z]} rotation={[0, h.rot, 0]}>
      <mesh position={[0, h.h / 2, 0]}>
        <boxGeometry args={[h.w, h.h, h.d]} />
        <meshStandardMaterial map={lime} roughness={0.95} />
      </mesh>
      {/* parapet + coloured band */}
      <mesh position={[0, h.h + 0.18, 0]}>
        <boxGeometry args={[h.w + 0.16, 0.36, h.d + 0.16]} />
        <meshStandardMaterial map={lime} roughness={0.95} />
      </mesh>
      <mesh position={[0, h.h - 0.12, -fz - 0.01]}>
        <planeGeometry args={[h.w, 0.16]} />
        <meshStandardMaterial color={h.trim} roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      {/* beam ends */}
      {Array.from({ length: Math.floor(h.w / 0.7) }, (_, k) => (
        <mesh key={k} position={[-h.w / 2 + 0.4 + k * 0.7, h.h - 0.32, -fz - 0.12]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.06, 0.06, 0.26, 6]} />
          <meshStandardMaterial color="#5a4030" />
        </mesh>
      ))}
      {/* door frame + door (opens inward on a hinge) */}
      <mesh position={[0, 1.08, -fz - 0.02]}>
        <boxGeometry args={[1.25, 2.2, 0.06]} />
        <meshStandardMaterial color={h.trim} roughness={0.9} />
      </mesh>
      <group position={[-0.5, 0, -fz - 0.06]} rotation={[0, -doorAjar * 1.2, 0]}>
        <mesh position={[0.5, 1.0, 0]}>
          <boxGeometry args={[1.0, 2.0, 0.06]} />
          <meshStandardMaterial map={door} roughness={1} />
        </mesh>
        <mesh position={[0.85, 1.05, -0.05]}>
          <torusGeometry args={[0.07, 0.015, 6, 12]} />
          <meshStandardMaterial color="#3a3a3a" metalness={0.6} roughness={0.5} />
        </mesh>
      </group>
      {/* windows (glow at night) */}
      {[-1, 1].map((s) =>
        h.w > 3.6 ? (
          <mesh key={s} position={[s * (h.w / 2 - 0.75), h.h * 0.62, -fz - 0.01]}>
            <planeGeometry args={[0.5, 0.6]} />
            <meshStandardMaterial color={lamp > 0 ? "#ffb860" : "#2a2420"} emissive="#ffa040" emissiveIntensity={lamp * (1.6 + 0.2 * Math.sin(t * 7 + i + s))} side={THREE.DoubleSide} />
          </mesh>
        ) : null,
      )}
      {/* straw awning on two poles */}
      {h.awning && (
        <>
          <mesh position={[h.w * 0.22, 2.25, -fz - 0.8]} rotation={[-1.25 + Math.sin(t * 1.4 + i) * 0.015, 0, 0]}>
            <planeGeometry args={[h.w * 0.5, 1.7]} />
            <meshStandardMaterial map={straw} side={THREE.DoubleSide} roughness={1} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[h.w * 0.22 + s * h.w * 0.23, 1.0, -fz - 1.55]}>
              <cylinderGeometry args={[0.04, 0.05, 2.0, 6]} />
              <meshStandardMaterial color="#6a4a2e" />
            </mesh>
          ))}
        </>
      )}
      {/* water jars by the door */}
      <mesh position={[0.95, 0.32, -fz - 0.35]}>
        <sphereGeometry args={[0.3, 10, 8]} />
        <meshStandardMaterial color="#b8643a" roughness={0.8} />
      </mesh>
      <mesh position={[1.35, 0.22, -fz - 0.3]}>
        <sphereGeometry args={[0.2, 10, 8]} />
        <meshStandardMaterial color="#c87a4a" roughness={0.8} />
      </mesh>
    </group>
  );
};

/** Land-side town wall (stone, crenellated) with side walls down to the beach and a wooden gate (open 0..1). */
export const TownWall: React.FC<{ gateOpen: number }> = ({ gateOpen }) => {
  const st = useMemo(() => stoneTex(), []);
  const gate = useMemo(() => woodTex("#6a4a30"), []);
  const segs: { x: number; z: number; len: number; rot: number }[] = [
    { x: -(WALL_X + GATE_W / 2) / 2, z: WALL_Z, len: WALL_X - GATE_W / 2, rot: 0 },
    { x: (WALL_X + GATE_W / 2) / 2, z: WALL_Z, len: WALL_X - GATE_W / 2, rot: 0 },
    { x: -WALL_X, z: (WALL_Z + 11) / 2, len: WALL_Z - 11, rot: Math.PI / 2 },
    { x: WALL_X, z: (WALL_Z + 11) / 2, len: WALL_Z - 11, rot: Math.PI / 2 },
  ];
  return (
    <>
      {segs.map((s, i) => (
        <group key={i} position={[s.x, 0, s.z]} rotation={[0, s.rot, 0]}>
          <mesh position={[0, WALL_H / 2, 0]}>
            <boxGeometry args={[s.len, WALL_H, 0.8]} />
            <meshStandardMaterial map={st} roughness={1} />
          </mesh>
          {Array.from({ length: Math.floor(s.len / 1.1) }, (_, k) => (
            <mesh key={k} position={[-s.len / 2 + 0.45 + k * 1.1, WALL_H + 0.25, 0]}>
              <boxGeometry args={[0.6, 0.5, 0.8]} />
              <meshStandardMaterial map={st} roughness={1} />
            </mesh>
          ))}
        </group>
      ))}
      {/* gate towers + lintel */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (GATE_W / 2 + 0.6), (WALL_H + 1) / 2, WALL_Z]}>
          <boxGeometry args={[1.2, WALL_H + 1, 1.3]} />
          <meshStandardMaterial map={st} roughness={1} />
        </mesh>
      ))}
      <mesh position={[0, WALL_H + 0.1, WALL_Z]}>
        <boxGeometry args={[GATE_W + 0.2, 0.8, 1.2]} />
        <meshStandardMaterial map={st} roughness={1} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={`g${s}`} position={[s * GATE_W * 0.5, 0, WALL_Z + 0.1]} rotation={[0, s * gateOpen * 1.3, 0]}>
          <mesh position={[-s * GATE_W * 0.25, (WALL_H - 0.3) / 2, 0]}>
            <boxGeometry args={[GATE_W * 0.5, WALL_H - 0.3, 0.14]} />
            <meshStandardMaterial map={gate} roughness={1} />
          </mesh>
          {[0.8, 1.8, 2.8].map((y) => (
            <mesh key={y} position={[-s * GATE_W * 0.25, y, 0.08]}>
              <boxGeometry args={[GATE_W * 0.48, 0.08, 0.02]} />
              <meshStandardMaterial color="#2a2420" metalness={0.5} roughness={0.6} />
            </mesh>
          ))}
        </group>
      ))}
    </>
  );
};

/** Market stalls round the square: cloth awnings, tables of fish baskets (`fish` 0..1), fish hanging on strings. */
export const MarketStalls: React.FC<{ t: number; fish: number }> = ({ t, fish }) => (
  <>
    {STALLS.map((s, i) => (
      <group key={i} position={[s.x, 0, s.z]} rotation={[0, s.rot, 0]}>
        {[-1, 1].flatMap((sx) =>
          [-1, 1].map((sz) => (
            <mesh key={`${sx}${sz}`} position={[sx * 0.95, 1.1, sz * 0.6]}>
              <cylinderGeometry args={[0.04, 0.05, 2.2, 6]} />
              <meshStandardMaterial color="#6a4a2e" />
            </mesh>
          )),
        )}
        <mesh position={[0, 2.22, 0]} rotation={[-0.12 + Math.sin(t * 2 + i) * 0.03, 0, 0]}>
          <boxGeometry args={[2.2, 0.04, 1.5]} />
          <meshStandardMaterial color={s.cloth} roughness={1} />
        </mesh>
        <mesh position={[0, 0.78, 0]}>
          <boxGeometry args={[1.9, 0.08, 1.1]} />
          <meshStandardMaterial color="#8a6a48" />
        </mesh>
        {[-0.55, 0, 0.55].map((x, k) => (
          <group key={k} position={[x, 0.95, -0.1]}>
            <mesh>
              <cylinderGeometry args={[0.26, 0.2, 0.2, 10, 1, true]} />
              <meshStandardMaterial color="#b8925a" side={THREE.DoubleSide} />
            </mesh>
            {fish > 0.05 && (
              <group position={[0, 0.04, 0]}>
                {[0, 1, 2, 3, 4].map((j) => (
                  <mesh key={j} position={[(j - 2) * 0.07, 0.02 + (j % 2) * 0.03 * fish, (j % 3) * 0.05 - 0.05]} rotation={[0, (j % 2 ? 0.5 : -0.4) + j * 0.2, 0]} scale={[0.19, 0.03, 0.055]} visible={j / 5 < fish}>
                    <sphereGeometry args={[1, 10, 6]} />
                    <meshStandardMaterial color="#d8e2e6" metalness={0.35} roughness={0.25} emissive="#5a6a70" emissiveIntensity={0.25} />
                  </mesh>
                ))}
              </group>
            )}
          </group>
        ))}
        {fish > 0.3 &&
          [-0.6, -0.2, 0.2, 0.6].map((x, k) => (
            <group key={`h${k}`} position={[x, 1.75, -0.6]} rotation={[0, 0, Math.sin(t * 2.2 + k + i) * 0.12]}>
              <mesh position={[0, -0.2, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1.7, 0.42, 0.7]}>
                <sphereGeometry args={[0.12, 10, 6]} />
                <meshStandardMaterial color="#d8e2e6" metalness={0.35} roughness={0.25} emissive="#5a6a70" emissiveIntensity={0.25} />
              </mesh>
              <mesh position={[0, -0.42, 0]} rotation={[Math.PI, 0, 0]} scale={[1, 1, 0.3]}>
                <coneGeometry args={[0.07, 0.1, 4]} />
                <meshStandardMaterial color="#b8c4ca" roughness={0.4} />
              </mesh>
            </group>
          ))}
      </group>
    ))}
  </>
);

/** The warners' camp outside the wall: low tents, a small fire. */
export const WarnersCamp: React.FC<{ t: number; fire?: number }> = ({ t, fire = 1 }) => (
  <group position={CAMP_AT}>
    {[
      [-4.5, 1.2, 0.3, "#c8b48a"],
      [-1.2, 3.2, -0.2, "#a8584a"],
      [2.6, 1.6, 0.5, "#d8c8a8"],
      [5.6, 3.8, -0.4, "#6a7a8a"],
    ].map(([x, z, r, c], i) => (
      <group key={i} position={[x as number, 0, z as number]} rotation={[0, r as number, 0]}>
        <mesh position={[0, 0.85, 0]} rotation={[0, Math.PI / 4, 0]}>
          <coneGeometry args={[1.6, 1.7, 4, 1, true]} />
          <meshStandardMaterial color={c as string} side={THREE.DoubleSide} roughness={1} />
        </mesh>
      </group>
    ))}
    {fire > 0 && (
      <group position={[0.8, 0, -1.6]}>
        {[-0.3, 0.3].map((r, k) => (
          <mesh key={`log${k}`} position={[0, 0.06, 0]} rotation={[0, r * 2, Math.PI / 2]}>
            <cylinderGeometry args={[0.05, 0.06, 0.7, 6]} />
            <meshStandardMaterial color="#3a281a" roughness={1} />
          </mesh>
        ))}
        {[0, 1, 2, 3].map((k) => (
          <mesh key={k} position={[Math.sin(k * 2.1) * 0.09, 0.2 + k * 0.03 + Math.sin(t * 9 + k) * 0.03, Math.cos(k * 2.1) * 0.09]} rotation={[Math.sin(t * 7 + k) * 0.15, k, Math.sin(t * 6 + k * 2) * 0.15]} scale={[1 - k * 0.15, 1 + Math.sin(t * 11 + k * 1.7) * 0.25, 1 - k * 0.15]}>
            <coneGeometry args={[0.13, 0.42 - k * 0.05, 7]} />
            <meshBasicMaterial color={k === 3 ? "#fff0a0" : k % 2 ? "#ff8a30" : "#ffb848"} transparent opacity={0.6 * fire} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
        ))}
        <pointLight position={[0, 0.6, 0]} intensity={4 * fire} distance={8} color="#ffa040" />
      </group>
    )}
  </group>
);

// ------------------------------------------------------------------ the whole set
export type SahilState = { pits: number; nets: number; gateOpen: number; marketFish: number; lamps: number; elderLamp?: number; netDry?: number; fire?: number };
const PALMS: [number, number, number, number][] = [
  [-21, 9, 1.1, 0.6],
  [-18.5, 6.5, 0.9, -0.5],
  [17, 7.5, 1.05, 0.7],
  [21, 10, 0.95, -0.4],
  [-9, 36.5, 1.0, 0.4],
  [9.5, 37, 1.1, -0.6],
  [-3, 47, 1.0, 0.5],
  [6, 49, 0.9, -0.3],
  [-24, 26, 1.1, 0.5],
  [24, 24, 1.0, -0.5],
];
export const SahilSet: React.FC<{ t: number; s: SahilState }> = ({ t, s }) => (
  <>
    <Beach t={t} />
    {PITS.map((p, i) => (
      <Pit key={i} at={p} dug={Math.max(0, Math.min(1, s.pits * PITS.length - i))} net={Math.max(0, Math.min(1, s.nets * PITS.length - i))} t={t} i={i} />
    ))}
    {BOATS.map((b, i) => (
      <Boat3D key={i} {...b} t={t} />
    ))}
    <NetPoles t={t} full={s.netDry ?? 1} />
    {HOUSES.map((h, i) => (
      <CoastHouse key={i} h={h} t={t} i={i} lamp={i === 0 && s.elderLamp !== undefined ? s.elderLamp : s.lamps * (i % 3 === 1 ? 0.3 : 1)} />
    ))}
    <MarketStalls t={t} fish={s.marketFish} />
    <TownWall gateOpen={s.gateOpen} />
    <WarnersCamp t={t} fire={s.fire ?? 0} />
    {PALMS.map(([x, z, sc, lean], i) => (
      <Palm key={i} x={x} z={z} s={sc} lean={lean} t={t} />
    ))}
    {/* rocks at the ends of the bay */}
    {[
      [-26, -1, 2.2],
      [-23, 1.5, 1.4],
      [26, -0.5, 2.4],
      [23.5, 2, 1.2],
    ].map(([x, z, r], i) => (
      <mesh key={`rk${i}`} position={[x, r * 0.35, z]} scale={[r, r * 0.7, r * 0.9]} rotation={[0, i * 1.3, 0]}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#8a7a62" roughness={1} flatShading />
      </mesh>
    ))}
  </>
);

/** A round moon (emissive) for the night shot. */
export const Moon: React.FC<{ at?: V3; r?: number }> = ({ at = [-60, 70, -260], r = 9 }) => (
  <mesh position={at}>
    <sphereGeometry args={[r, 20, 14]} />
    <meshBasicMaterial color="#f4f0dc" fog={false} />
  </mesh>
);
