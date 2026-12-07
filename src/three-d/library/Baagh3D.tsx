// Hybrid 3D set: two vineyards with a river and crops between them, palms all around (Quran, Surah Al-Kahf 18:32-33),
// built for do-baagh-wala and reusable for any garden / farm story. Left garden x < -5, right garden x > 5, crops in
// the middle strip with the river (nehar) at x = 0, rows run along z from the gate (z ~ 1) to the far palms (z ~ -44).
// Everything takes `ruin` 0..1 (green and full -> vines collapsed on their trellises, leaves brown, fruit dried) and
// `wind` (sway), plus a Sky that blends day -> storm -> grey dawn. Driven by frame numbers only (no clock, no random).

import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { canvasTex, hash2, type V3 } from "./World3D";

const cl = (k: number) => Math.max(0, Math.min(1, k));
const lerpC = (a: string, b: string, k: number) => new THREE.Color(a).lerp(new THREE.Color(b), cl(k));

/** Vine rows (x of each trellis line) on both sides; the left garden has its aisle (gate path) at x = GATE_X. */
export const ROWS_X = [6.3, 8.6, 10.9, 14.1, 16.4, 18.7].flatMap((x) => [-x, x]);
export const GATE_X = -12.5;
export const GATE_Z = 1.6;
export const Z_NEAR = -0.5;
export const Z_FAR = -40;
const POST_STEP = 2.6;
const CANOPY_Y = 1.95;

// ------------------------------------------------------------------ sky
export type SkyCols = { top: string; mid: string; low: string };
export const SKY_DAY: SkyCols = { top: "#1f62cc", mid: "#76b8f0", low: "#fff1cf" };
export const SKY_STORM: SkyCols = { top: "#13161e", mid: "#262b36", low: "#3c3e48" };
export const SKY_DAWN: SkyCols = { top: "#4c5a72", mid: "#9aa2b2", low: "#e2c6ae" };
export const SKY_SUNSET: SkyCols = { top: "#2a3a78", mid: "#d8705a", low: "#ffc070" };
/** Blend of the film's moods: storm 0..1 over day, dawn 0..1 over that. */
export const skyMix = (storm: number, dawn: number): SkyCols => {
  const m = (k: keyof SkyCols) => "#" + lerpC(SKY_DAY[k], SKY_STORM[k], storm).lerp(new THREE.Color(SKY_DAWN[k]), cl(dawn)).getHexString();
  return { top: m("top"), mid: m("mid"), low: m("low") };
};

export const GardenSky: React.FC<{ cols: SkyCols; sun?: V3; sunPower?: number }> = ({ cols, sun = [0.3, 0.35, 0.88], sunPower = 1 }) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sun: { value: new THREE.Vector3() }, pw: { value: 1 } },
        vertexShader: "varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
        fragmentShader:
          "uniform vec3 top; uniform vec3 mid; uniform vec3 low; uniform vec3 sun; uniform float pw; varying vec3 vDir; void main(){ float h = clamp(vDir.y,0.0,1.0); vec3 c = mix(low, mid, smoothstep(0.0,0.2,h)); c = mix(c, top, smoothstep(0.2,0.75,h)); float s = max(dot(normalize(vDir), sun),0.0); c += pw*(vec3(1.0,0.85,0.55)*pow(s,30.0)*0.55 + vec3(1.0,0.95,0.8)*pow(s,700.0)*1.8); gl_FragColor = vec4(c,1.0); }",
      }),
    [],
  );
  mat.uniforms.top.value.set(cols.top);
  mat.uniforms.mid.value.set(cols.mid);
  mat.uniforms.low.value.set(cols.low);
  mat.uniforms.sun.value.set(...sun).normalize();
  mat.uniforms.pw.value = sunPower;
  return (
    <mesh material={mat} renderOrder={-1}>
      <sphereGeometry args={[1200, 32, 16]} />
    </mesh>
  );
};

/** Day clouds drifting (white) that grow, darken and drop low in the storm. */
export const GardenClouds: React.FC<{ t: number; storm: number }> = ({ t, storm }) => {
  const col = lerpC("#fff6ea", "#2a2d36", storm);
  const list: [number, number, number, number][] = [
    [-220, 170, -700, 1.4],
    [140, 220, -820, 1.0],
    [420, 160, -640, 1.2],
    [-520, 240, -520, 0.9],
    [0, 260, -560, 1.6],
    [-60, 150, -300, 0.8],
  ];
  return (
    <group>
      {list.map(([x, y, z, s], i) => (
        <group key={i} position={[x + t * (3 + storm * 14), y - storm * 90, z]} scale={s * (1 + storm * 1.2)}>
          {[0, 1, 2, 3, 4].map((j) => (
            <mesh key={j} position={[j * 30 - 60, Math.sin(j * 2 + i) * 9, (j % 2) * 10]} scale={[58 - j * 5, 24 + (j % 3) * 4, 22]}>
              <sphereGeometry args={[1, 12, 8]} />
              <meshBasicMaterial color={col} fog={false} transparent opacity={0.86 + storm * 0.1} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
};

/** A low, dark cloud bank that rolls in over the horizon as `storm` rises (shown toward -z). */
export const StormFront: React.FC<{ t: number; storm: number }> = ({ t, storm }) =>
  storm <= 0.02 ? null : (
    <group position={[-10 + t * 2, 40 + (1 - storm) * 60, -160]}>
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} position={[(i - 4) * 34 + Math.sin(i * 3) * 10, Math.sin(i * 1.7) * 10, (i % 3) * 14]} scale={[46, 26 + (i % 3) * 6, 30]}>
          <sphereGeometry args={[1, 24, 16]} />
          <meshBasicMaterial color={lerpC("#4a4e5a", "#1c1f28", storm)} fog={false} transparent opacity={Math.min(1, storm * 3)} />
        </mesh>
      ))}
    </group>
  );

/** Sun + sky light; storm dims it, `flash` (0..1) is a lightning strike. */
export const GardenLights: React.FC<{ storm: number; dawn: number; flash?: number; sun?: V3 }> = ({ storm, dawn, flash = 0, sun = [30, 40, 60] }) => {
  const k = 1 - 0.6 * storm;
  const sunCol = lerpC("#fff0d0", "#b8c0d8", Math.max(storm, dawn * 0.8));
  return (
    <>
      <directionalLight position={sun} intensity={2.4 * k * (1 - dawn * 0.2) + flash * 3} color={flash > 0.1 ? "#dfe8ff" : sunCol} />
      <hemisphereLight args={[lerpC("#bfe0ff", "#5a6278", storm), lerpC("#6a5a30", "#1a1814", storm), 0.9 * k + 0.35 + flash * 2]} />
      <ambientLight intensity={0.15 + dawn * 0.55 + storm * 0.35} color="#b8c0d4" />
    </>
  );
};

// ------------------------------------------------------------------ ground
const soilTex = () =>
  canvasTex(
    256,
    256,
    (c) => {
      c.fillStyle = "#7d8a44";
      c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 1400; i++) {
        const g = hash2(i, 9) < 0.7;
        c.fillStyle = g ? `hsl(${78 + hash2(i, 1) * 26}, ${32 + hash2(i, 2) * 22}%, ${28 + hash2(i, 3) * 20}%)` : `hsl(30, ${25 + hash2(i, 2) * 15}%, ${30 + hash2(i, 3) * 15}%)`;
        c.fillRect(hash2(i, 4) * 256, hash2(i, 5) * 256, 2, 3 + hash2(i, 6) * 6);
      }
    },
    [160, 120],
  );

export const GardenGround: React.FC<{ ruin: number }> = ({ ruin }) => {
  const tex = useMemo(() => soilTex(), []);
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(400, 300, 100, 60);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i);
      const inside = Math.abs(x) < 24 && z < 6 && z > -48;
      const river = Math.abs(x) < 1.4 ? -0.35 * (1 - Math.abs(x) / 1.4) : 0;
      p.setY(i, inside ? river : 0.4 * Math.sin(x * 0.05) * Math.cos(z * 0.06) + 0.6 * cl((Math.abs(x) - 30) / 60) * 3);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geo} position={[0, 0, -20]} receiveShadow>
      <meshStandardMaterial map={tex} color={lerpC("#ffffff", "#c0ae96", ruin)} roughness={1} />
    </mesh>
  );
};

// ------------------------------------------------------------------ the river (nehar) between the gardens
export const Nehar: React.FC<{ t: number; storm: number }> = ({ t, storm }) => {
  const geo = useMemo(() => new THREE.PlaneGeometry(2.2, 60, 8, 120), []);
  const base = useMemo(() => Float32Array.from((geo.attributes.position as THREE.BufferAttribute).array), [geo]);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = base[i * 3];
    const y = base[i * 3 + 1];
    p.setZ(i, Math.sin(y * 1.4 + t * 3.2) * 0.025 + Math.sin(x * 4 + y * 0.6 - t * 2.1) * 0.015);
  }
  p.needsUpdate = true;
  geo.computeVertexNormals();
  return (
    <group>
      <mesh geometry={geo} position={[0, -0.12, -20]} rotation={[-Math.PI / 2, 0, 0]}>
        <meshStandardMaterial color={lerpC("#3a8fa8", "#2a3a40", storm)} roughness={0.1} metalness={0.4} emissive="#0a3848" emissiveIntensity={0.45 * (1 - storm * 0.7)} transparent opacity={0.95} />
      </mesh>
      {Array.from({ length: 40 }, (_, i) => {
        const z = 9 - hash2(i, 2) * 58;
        const tw = Math.max(0, Math.sin(t * (2 + hash2(i, 3) * 3) + i * 1.7)) * (1 - storm);
        return (
          <mesh key={i} position={[(hash2(i, 1) - 0.5) * 1.6, -0.06, z - ((t * 1.2) % 2)]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.18 + hash2(i, 4) * 0.2, 0.04, 1]}>
            <circleGeometry args={[1, 8]} />
            <meshBasicMaterial color={new THREE.Color("#fff6d8").multiplyScalar(1.6)} transparent opacity={0.6 * tw * tw} toneMapped={false} depthWrite={false} />
          </mesh>
        );
      })}
      {/* stone edges of the channel */}
      {[-1.15, 1.15].map((x) => (
        <mesh key={x} position={[x, 0.02, -20]} scale={[0.22, 0.12, 60]}>
          <boxGeometry />
          <meshStandardMaterial color="#9a8a6a" roughness={1} />
        </mesh>
      ))}
    </group>
  );
};

// ------------------------------------------------------------------ instancing helper
/** One InstancedMesh made once; the film sets its matrices/colours every frame (Remotion renders frame by frame). */
const useInst = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number) =>
  useMemo(() => {
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.frustumCulled = false;
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.setColorAt(0, new THREE.Color());
    return m;
  }, [geo, mat, n]);
const O = new THREE.Object3D();
const set = (m: THREE.InstancedMesh, i: number, p: V3, r: V3, s: V3, c?: THREE.Color) => {
  O.position.set(...p);
  O.rotation.set(...r);
  O.scale.set(...s);
  O.updateMatrix();
  m.setMatrixAt(i, O.matrix);
  if (c) m.setColorAt(i, c);
};

/** A grape bunch: small berries in a hanging cone (pivot at the stem, hangs down). */
const bunchGeo = (berries = 18, r = 0.036, seg: [number, number] = [7, 5]) => {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < berries; i++) {
    const k = i / berries;
    const ring = 0.075 * (1 - k * 0.75);
    const a = i * 2.4;
    const g = new THREE.SphereGeometry(r * (0.85 + hash2(i, 3) * 0.3), seg[0], seg[1]);
    g.translate(Math.cos(a) * ring, -0.03 - k * 0.24, Math.sin(a) * ring);
    parts.push(g);
  }
  const stem = new THREE.CylinderGeometry(0.006, 0.006, 0.06, 4);
  stem.translate(0, 0, 0);
  parts.push(stem);
  return mergeGeometries(parts.map((g) => g.toNonIndexed()))!;
};

// ------------------------------------------------------------------ vineyards
const LEAVES = 7;
/** Five-lobed vine leaf with veins (alpha cut-out), drawn once. */
const vineLeafTex = () =>
  canvasTex(128, 128, (c) => {
    c.clearRect(0, 0, 128, 128);
    c.fillStyle = "#ffffff";
    c.beginPath();
    const lobes = [-90, -38, 14, 166, 218];
    c.moveTo(64, 120);
    for (const d of [...lobes, -90].slice(0, 5)) {
      const a = (d * Math.PI) / 180;
      c.quadraticCurveTo(64 + Math.cos(a - 0.45) * 40, 64 + Math.sin(a - 0.45) * 40, 64 + Math.cos(a) * 58, 64 + Math.sin(a) * 58);
      c.quadraticCurveTo(64 + Math.cos(a + 0.45) * 40, 64 + Math.sin(a + 0.45) * 40, 64 + Math.cos(a + 0.5) * 26, 64 + Math.sin(a + 0.5) * 26);
    }
    c.closePath();
    c.fill();
    c.strokeStyle = "rgba(60,80,30,0.55)";
    c.lineWidth = 3;
    for (const d of lobes) {
      const a = (d * Math.PI) / 180;
      c.beginPath();
      c.moveTo(64, 70);
      c.lineTo(64 + Math.cos(a) * 48, 64 + Math.sin(a) * 48);
      c.stroke();
    }
  });
type RowItem = { x: number; z: number; h: number };
const posts: RowItem[] = ROWS_X.flatMap((x) => Array.from({ length: Math.floor((Z_NEAR - Z_FAR) / POST_STEP) + 1 }, (_, j) => ({ x, z: Z_NEAR - j * POST_STEP, h: hash2(x, j) })));
const clumps: RowItem[] = ROWS_X.flatMap((x) => Array.from({ length: 50 }, (_, j) => ({ x: x + (hash2(x, j + 50) - 0.5) * 0.35, z: Z_NEAR - 0.3 - j * 0.79, h: hash2(x * 3, j) })));
const bunches: RowItem[] = ROWS_X.flatMap((x) => Array.from({ length: 34 }, (_, j) => ({ x: x + (hash2(x, j + 9) - 0.5) * 0.6, z: Z_NEAR - 0.6 - j * 1.15 - hash2(x, j) * 0.3, h: hash2(x * 7, j) })));

/**
 * Both vineyards: wooden posts and top beams (the trellis), a leafy canopy on top and grape bunches hanging under it.
 * ruin 0..1: canopies sag down onto the trellis, posts lean, beams drop, leaves brown, fruit dark and dry, some on
 * the ground. `ripe` 0..1 darkens the grapes from green to deep purple; `picked` hides a share of the near bunches.
 */
export const Vineyard: React.FC<{ t: number; ruin: number; wind?: number; picked?: number }> = ({ t, ruin, wind = 1, picked = 0 }) => {
  const wood = useMemo(() => new THREE.MeshStandardMaterial({ color: "#7a5636", roughness: 1 }), []);
  const leafMat = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.75, map: vineLeafTex(), alphaTest: 0.45, side: THREE.DoubleSide }), []);
  const grapeMat = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.05 }), []);
  const postGeo = useMemo(() => new THREE.CylinderGeometry(0.06, 0.08, 2.0, 6).translate(0, 1.0, 0), []);
  const beamGeo = useMemo(() => new THREE.BoxGeometry(0.07, 0.07, POST_STEP).translate(0, 0, -POST_STEP / 2), []);
  const crossGeo = useMemo(() => new THREE.BoxGeometry(1.25, 0.05, 0.05), []);
  const leafGeo = useMemo(() => new THREE.PlaneGeometry(0.34, 0.34), []);
  const bGeo = useMemo(() => bunchGeo(), []);
  const P = useInst(postGeo, wood, posts.length);
  const Bm = useInst(beamGeo, wood, posts.length);
  const X = useInst(crossGeo, wood, posts.length);
  const Lf = useInst(leafGeo, leafMat, clumps.length * LEAVES);
  const G = useInst(bGeo, grapeMat, bunches.length);
  posts.forEach((p, i) => {
    const lean = ruin * (p.h - 0.5) * 0.9;
    const drop = ruin * (0.6 + p.h * 0.9);
    set(P, i, [p.x, 0, p.z], [lean * 0.4, 0, lean], [1, 1 - ruin * p.h * 0.35, 1]);
    set(Bm, i, [p.x, CANOPY_Y - drop * 0.4, p.z], [-ruin * (p.h - 0.3) * 0.55, 0, lean * 0.5], [1, 1, 1]);
    set(X, i, [p.x, CANOPY_Y - drop * 0.3, p.z], [0, 0, lean + ruin * (p.h - 0.5) * 0.6], [1, 1, 1]);
  });
  const green = [new THREE.Color("#3f8a34"), new THREE.Color("#5fa83e"), new THREE.Color("#78b848")];
  const brown = [new THREE.Color("#8a6a3a"), new THREE.Color("#a07a44"), new THREE.Color("#6e5230")];
  clumps.forEach((c, i) => {
    const sway = Math.sin(t * 1.6 + c.z * 0.4 + c.x) * 0.05 * wind;
    const sag = ruin * (1.0 + c.h * 0.7) * (0.6 + 0.4 * Math.sin(c.z * 0.9 + c.x));
    const sz = 1 - ruin * 0.3;
    for (let k = 0; k < LEAVES; k++) {
      const a = k * 2.4 + c.h * 6;
      const r = 0.12 + ((k * 37) % 10) / 30;
      const flut = Math.sin(t * 3.1 + k + c.z) * 0.12 * wind;
      const col = green[(i + k) % 3].clone().multiplyScalar(0.82 + ((k * 13) % 7) / 20).lerp(brown[(i + k) % 3], cl(ruin * 1.3 - ((k * 7) % 5) * 0.04));
      set(Lf, i * LEAVES + k, [c.x + Math.cos(a) * r * 1.4 + sway, CANOPY_Y + 0.05 + ((k * 17) % 9) / 40 - sag * (0.8 + 0.2 * Math.sin(a)), c.z + Math.sin(a) * r], [-Math.PI / 2 + 0.5 * Math.sin(a * 1.3) + flut + ruin * 0.9, a, 0.4 * Math.cos(a) + flut], [sz, sz, sz], col);
    }
  });
  const ripe = new THREE.Color("#4a1f5c");
  const dry = new THREE.Color("#5a4030");
  bunches.forEach((b, i) => {
    const hidden = picked > 0 && b.z > -14 && b.h < picked;
    const fallen = ruin > 0.5 && b.h < 0.45;
    const sway = Math.sin(t * 2.1 + b.z + b.x) * 0.04 * wind;
    const y = fallen ? 0.06 : CANOPY_Y - 0.12 - ruin * (1.1 + b.h * 0.5);
    const col = ripe.clone().lerp(new THREE.Color(b.h < 0.2 ? "#6a8a2a" : "#5a2468"), 0.25).lerp(dry, cl(ruin * 1.2));
    const s = hidden ? 0.0001 : (1 - ruin * 0.3) * (0.9 + b.h * 0.4);
    set(G, i, [b.x, y, b.z], fallen ? [Math.PI / 2, b.h * 6, 0] : [sway, b.h * 6, sway * 0.5], [s, s, s], col);
  });
  for (const m of [P, Bm, X, Lf, G]) {
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }
  return (
    <>
      <primitive object={P} />
      <primitive object={Bm} />
      <primitive object={X} />
      <primitive object={Lf} />
      <primitive object={G} />
    </>
  );
};

/** One detailed bunch for close-ups (macro hook): `ruin` dries and shrivels it. */
export const HeroBunch: React.FC<{ at: V3; ruin: number; s?: number; t: number; rot?: number }> = ({ at, ruin, s = 1, t, rot = 0 }) => {
  const geo = useMemo(() => bunchGeo(34, 0.04, [14, 10]), []);
  const sw = Math.sin(t * 1.3) * 0.05;
  const col = lerpC("#5a2468", "#6a4a34", ruin);
  return (
    <group position={at} rotation={[sw, rot, sw * 0.4]} scale={s * (1 - ruin * 0.12)}>
      <mesh geometry={geo}>
        <meshStandardMaterial color={col} roughness={0.42 + ruin * 0.5} metalness={0.02} />
      </mesh>
      {/* two leaves on the stem */}
      {[-1, 1].map((d) => (
        <mesh key={d} position={[0.09 * d, 0.03, 0.02]} rotation={[0.3, 0, d * (0.6 + ruin * 0.8)]} scale={[0.12, 0.02, 0.1]}>
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color={lerpC("#4f9a3a", "#5a4226", ruin)} roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
};

// ------------------------------------------------------------------ crops between the gardens
const blades: RowItem[] = Array.from({ length: 1700 }, (_, i) => {
  const side = i % 2 ? 1 : -1;
  return { x: side * (1.5 + hash2(i, 1) * 3.2), z: 3 - hash2(i, 2) * 46, h: hash2(i, 3) };
});
export const Crops: React.FC<{ t: number; ruin: number; wind?: number }> = ({ t, ruin, wind = 1 }) => {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ roughness: 0.9 }), []);
  const geo = useMemo(() => new THREE.BoxGeometry(0.025, 0.75, 0.025).translate(0, 0.375, 0), []);
  const M = useInst(geo, mat, blades.length);
  const a = new THREE.Color("#a8b848");
  const b = new THREE.Color("#d8b858");
  const d = new THREE.Color("#5a4a34");
  blades.forEach((c, i) => {
    const sway = Math.sin(t * 2.2 + c.z * 0.5 + c.x * 0.3) * 0.12 * wind;
    const flat = ruin * (0.9 + c.h * 0.5);
    set(M, i, [c.x, 0, c.z], [sway + flat * 0.9, c.h * 6, sway * 0.4 + flat * (c.h - 0.5)], [1, 0.8 + c.h * 0.5, 1], a.clone().lerp(b, c.h).lerp(d, cl(ruin * 1.2)));
  });
  M.instanceMatrix.needsUpdate = true;
  if (M.instanceColor) M.instanceColor.needsUpdate = true;
  return <primitive object={M} />;
};

// ------------------------------------------------------------------ palms around both gardens
const barkTex = () =>
  canvasTex(
    64,
    256,
    (c) => {
      c.fillStyle = "#8a6446";
      c.fillRect(0, 0, 64, 256);
      for (let y = 0; y < 256; y += 14) {
        c.fillStyle = "#5e4230";
        c.fillRect(0, y, 64, 4);
      }
    },
    [1, 4],
  );
export const Palm: React.FC<{ x: number; z: number; s?: number; lean?: number; t: number; ruin?: number; wind?: number }> = ({ x, z, s = 1, lean = 0.5, t, ruin = 0, wind = 1 }) => {
  const trunk = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.25 * lean, 2.2, 0), new THREE.Vector3(0.6 * lean, 4.4, 0.1), new THREE.Vector3(1.0 * lean, 6.2, 0.15)]);
    return { geo: new THREE.TubeGeometry(curve, 20, 0.17, 7, false), top: curve.getPoint(1) };
  }, [lean]);
  const bark = useMemo(() => barkTex(), []);
  const leaf = useMemo(() => {
    const g = new THREE.PlaneGeometry(3.0, 0.62, 14, 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const u = (p.getX(i) + 1.5) / 3.0;
      p.setY(i, p.getY(i) * (1 - u * 0.85));
      p.setX(i, p.getX(i) + 1.5);
      p.setZ(i, -u * u * 1.3);
    }
    g.rotateX(-Math.PI / 2);
    g.computeVertexNormals();
    return g;
  }, []);
  const sway = Math.sin(t * 1.1 + x) * 0.06 * wind;
  const droop = ruin * 0.6;
  return (
    <group position={[x, 0, z]} scale={s}>
      <mesh geometry={trunk.geo}>
        <meshStandardMaterial map={bark} roughness={1} />
      </mesh>
      <group position={trunk.top} rotation={[sway, 0, sway * 0.6]}>
        {Array.from({ length: 10 }, (_, i) => (
          <mesh key={i} geometry={leaf} rotation={[0.25 + (i % 2) * 0.25 + droop, (i / 10) * Math.PI * 2, 0]}>
            <meshStandardMaterial color={lerpC(i % 2 ? "#4f8a34" : "#67a040", i % 2 ? "#6a5a34" : "#7a6438", ruin)} side={THREE.DoubleSide} roughness={0.8} />
          </mesh>
        ))}
        {/* date clusters */}
        {[0, 2.1, 4.2].map((a) => (
          <mesh key={a} position={[Math.cos(a) * 0.35, -0.45, Math.sin(a) * 0.35]} scale={[0.22, 0.4, 0.22]}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshStandardMaterial color={lerpC("#c8602a", "#4a3020", ruin)} roughness={0.6} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

const PALMS: [number, number, number, number][] = [
  ...Array.from({ length: 12 }, (_, i): [number, number, number, number] => [-22 - hash2(i, 1) * 2, 2 - i * 4, 1 + hash2(i, 2) * 0.25, 0.3 + hash2(i, 3) * 0.5]),
  ...Array.from({ length: 12 }, (_, i): [number, number, number, number] => [22 + hash2(i, 4) * 2, 1 - i * 4, 1 + hash2(i, 5) * 0.25, -0.3 - hash2(i, 6) * 0.5]),
  ...Array.from({ length: 12 }, (_, i): [number, number, number, number] => [-20 + i * 3.6, -44 - hash2(i, 7) * 3, 1.1 + hash2(i, 8) * 0.3, (hash2(i, 9) - 0.5) * 0.8]),
];
export const PalmRing: React.FC<{ t: number; ruin: number; wind?: number }> = ({ t, ruin, wind = 1 }) => (
  <>
    {PALMS.map(([x, z, s, l], i) => (
      <Palm key={i} x={x} z={z} s={s} lean={l} t={t + i} ruin={ruin} wind={wind} />
    ))}
  </>
);

// ------------------------------------------------------------------ the gate, baskets, birds
/** Mud-brick gate into the left garden (the owner walks in through it). `open` 0..1 swings the wooden doors. */
export const GardenGate: React.FC<{ open?: number }> = ({ open = 1 }) => {
  const brick = useMemo(
    () =>
      canvasTex(128, 256, (c) => {
        c.fillStyle = "#c8a070";
        c.fillRect(0, 0, 128, 256);
        for (let y = 0; y < 256; y += 16)
          for (let x = (y / 16) % 2 ? 0 : -16; x < 128; x += 32) {
            c.strokeStyle = "#9a7448";
            c.lineWidth = 2;
            c.strokeRect(x, y, 32, 16);
          }
      }),
    [],
  );
  return (
    <group position={[GATE_X, 0, GATE_Z]}>
      {[-1.45, 1.45].map((x) => (
        <mesh key={x} position={[x, 1.6, 0]}>
          <boxGeometry args={[0.7, 3.2, 0.7]} />
          <meshStandardMaterial map={brick} roughness={1} />
        </mesh>
      ))}
      <mesh position={[0, 3.35, 0]}>
        <boxGeometry args={[3.6, 0.5, 0.75]} />
        <meshStandardMaterial map={brick} roughness={1} />
      </mesh>
      {/* low garden wall running off both sides */}
      {[-1, 1].map((d) => (
        <mesh key={d} position={[d * 6.2, 0.6, 0]}>
          <boxGeometry args={[9.0, 1.2, 0.45]} />
          <meshStandardMaterial map={brick} roughness={1} />
        </mesh>
      ))}
      {[-1, 1].map((d) => (
        <group key={d} position={[d * 1.1, 0, 0]} rotation={[0, d * (Math.PI / 2) * open, 0]}>
          <mesh position={[-d * 0.55, 1.35, 0]}>
            <boxGeometry args={[1.1, 2.7, 0.08]} />
            <meshStandardMaterial color="#6a4228" roughness={0.9} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/** Woven basket, full of grapes (`full` 0..1). */
export const Basket3D: React.FC<{ at: V3; full?: number; s?: number }> = ({ at, full = 1, s = 1 }) => {
  const weave = useMemo(
    () =>
      canvasTex(128, 64, (c) => {
        c.fillStyle = "#b8864a";
        c.fillRect(0, 0, 128, 64);
        for (let y = 0; y < 64; y += 8)
          for (let x = (y / 8) % 2 ? 0 : 8; x < 128; x += 16) {
            c.fillStyle = "#8a5e30";
            c.fillRect(x, y, 8, 8);
          }
      }),
    [],
  );
  const geo = useMemo(() => bunchGeo(20, 0.045), []);
  return (
    <group position={at} scale={s}>
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.32, 0.24, 0.4, 14, 1, true]} />
        <meshStandardMaterial map={weave} side={THREE.DoubleSide} roughness={1} />
      </mesh>
      {full > 0 &&
        [0, 1, 2, 3].map((i) => (
          <mesh key={i} geometry={geo} position={[Math.cos(i * 1.6) * 0.12, 0.38 * full + 0.06, Math.sin(i * 1.6) * 0.12]} rotation={[Math.PI / 2, i, 0]}>
            <meshStandardMaterial color="#56226a" roughness={0.35} />
          </mesh>
        ))}
    </group>
  );
};

/** A loose flock crossing the sky (two flapping wings each). */
export const Birds: React.FC<{ t: number; from: V3; dir: V3; n?: number; speed?: number; color?: string }> = ({ t, from, dir, n = 9, speed = 6, color = "#2a2a30" }) => (
  <>
    {Array.from({ length: n }, (_, i) => {
      const d = t * speed;
      const p: V3 = [from[0] + dir[0] * d + (hash2(i, 1) - 0.5) * 8, from[1] + dir[1] * d + (hash2(i, 2) - 0.5) * 3 + Math.sin(t * 2 + i) * 0.3, from[2] + dir[2] * d + (hash2(i, 3) - 0.5) * 8];
      const flap = Math.sin(t * 14 + i * 2) * 0.6;
      const yaw = Math.atan2(dir[0], dir[2]);
      return (
        <group key={i} position={p} rotation={[0, yaw, 0]}>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.25, 0, 0]} rotation={[0, 0, s * flap]}>
              <boxGeometry args={[0.5, 0.02, 0.14]} />
              <meshBasicMaterial color={color} />
            </mesh>
          ))}
        </group>
      );
    })}
  </>
);

/** The whole garden in one tag (sets the film needs most often). */
export const BaaghSet: React.FC<{ t: number; ruin: number; wind?: number; storm?: number; picked?: number }> = ({ t, ruin, wind = 1, storm = 0, picked = 0 }) => (
  <>
    <GardenGround ruin={ruin} />
    <Nehar t={t} storm={storm} />
    <Crops t={t} ruin={ruin} wind={wind} />
    <Vineyard t={t} ruin={ruin} wind={wind} picked={picked} />
    <PalmRing t={t} ruin={ruin} wind={wind} />
    <GardenGate />
  </>
);
