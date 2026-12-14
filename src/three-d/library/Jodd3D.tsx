// Jodd3D: hybrid-3D sets for teen-sau-saath-jodd (Sahih Muslim 1007 + 720: 360 joints, a charity for each, and
// two rak'ahs of Duha are enough). Four parts:
//  - BodyMap: "you" as 360 points of light in the shape of a body (skull, neck, spine, ribs, pelvis, arms, 5 fingers
//    per hand, legs, 5 toes per foot). `lit` (0..360, may be fractional) lights points in a scattered order, `sweep`
//    (0..1) lights the rest from the feet up, `appear` assembles it out of scattered sparks. Streaks: sparks flying
//    from a mouth to points of the map (every dhikr / good deed lights one).
//  - IrfanRoom: a small teal room before dawn (iron bed, alarm clock, table fan, tiffin on a shelf, window).
//  - Qasba: a small-town lane in the morning (plaster houses in 8 colours, awnings, shutters, balconies, water tanks,
//    a laundry line, bunting, a chai stall with steam, a bicycle, puddles that mirror the sky, a thorny branch).
//  - Chhat: a rooftop at Duha time (prayer mat, parapet, laundry, water tanks, a minaret, kites, pigeons).
// Driven by t (seconds) and plain numbers only; no Math.random. Nothing depicts Allah, angels or the Prophet.

import React, { useMemo } from "react";
import * as THREE from "three";
import { canvasTex, hash2, type V3 } from "./World3D";
import { EnvGrad, SkyDome, type SkyDef } from "./Sui3D";
import { Flock3D } from "./Feel3D";

const H = (i: number, k: number) => hash2(i * 1.37 + k * 0.11, k * 3.7 + i * 0.013);
const cl = (v: number) => Math.max(0, Math.min(1, v));
const texCache: Record<string, THREE.Texture> = {};
const getTex = (key: string, make: () => THREE.Texture) => (texCache[key] ??= make());

// ------------------------------------------------------------------ the body map: 360 points of light
type Pl = { p: [number, number][]; w: number };
const fingers = (s: number): Pl[] =>
  ([[0.43, 0.72], [0.41, 0.7], [0.4, 0.69], [0.385, 0.7], [0.36, 0.74]] as [number, number][]).map(([x, y]) => ({ p: [[s * 0.4, 0.86], [s * x, y]], w: 2.6 }));
const toes = (s: number): Pl[] =>
  ([[0.14, 0.0], [0.12, 0.0], [0.1, 0.0], [0.08, 0.0], [0.06, 0.01]] as [number, number][]).map(([x, y]) => ({ p: [[s * 0.1, 0.07], [s * x, y]], w: 2 }));
const SKULL: Pl = { p: Array.from({ length: 13 }, (_, i) => [Math.cos((i / 12) * Math.PI * 2) * 0.095, 1.6 + Math.sin((i / 12) * Math.PI * 2) * 0.11] as [number, number]), w: 7 };
const BODY_PL: Pl[] = [
  SKULL,
  { p: [[0, 1.5], [0, 1.42]], w: 3 },
  { p: [[0, 1.42], [0, 0.95]], w: 12 },
  { p: [[-0.2, 1.41], [0, 1.42], [0.2, 1.41]], w: 4 },
  ...[1.36, 1.28, 1.2, 1.12].flatMap((y) => [-1, 1].map((s) => ({ p: [[0, y], [s * 0.15, y - 0.07]] as [number, number][], w: 1.5 }))),
  { p: [[-0.14, 0.95], [0, 0.9], [0.14, 0.95]], w: 5 },
  ...[-1, 1].flatMap((s) => [
    { p: [[s * 0.2, 1.41], [s * 0.33, 1.12], [s * 0.4, 0.86]] as [number, number][], w: 10 },
    ...fingers(s),
    { p: [[s * 0.09, 0.92], [s * 0.11, 0.5], [s * 0.1, 0.08]] as [number, number][], w: 18 },
    ...toes(s),
  ]),
];
type MapNode = { x: number; y: number; z: number; rank: number };
export const MAP_N = 360;
const NODES: MapNode[] = (() => {
  const total = BODY_PL.reduce((a, b) => a + b.w, 0);
  const counts = BODY_PL.map((pl) => Math.max(1, Math.round((MAP_N * pl.w) / total)));
  counts[2] += MAP_N - counts.reduce((a, b) => a + b, 0); // the spine takes the rounding
  const out: MapNode[] = [];
  BODY_PL.forEach((pl, pi) => {
    const seg: number[] = [];
    let len = 0;
    for (let i = 1; i < pl.p.length; i++) {
      const d = Math.hypot(pl.p[i][0] - pl.p[i - 1][0], pl.p[i][1] - pl.p[i - 1][1]);
      seg.push(d);
      len += d;
    }
    for (let j = 0; j < counts[pi]; j++) {
      let s = ((j + 0.5) / counts[pi]) * len;
      let si = 0;
      while (si < seg.length - 1 && s > seg[si]) {
        s -= seg[si];
        si++;
      }
      const u = seg[si] > 0 ? s / seg[si] : 0;
      const a = pl.p[si];
      const b = pl.p[si + 1];
      const n = out.length;
      out.push({ x: a[0] + (b[0] - a[0]) * u + (H(n, 1) - 0.5) * 0.012, y: a[1] + (b[1] - a[1]) * u + (H(n, 2) - 0.5) * 0.012, z: (H(n, 3) - 0.5) * 0.05, rank: 0 });
    }
  });
  const order = out.map((_, i) => i).sort((p, q) => H(p, 7) - H(q, 7));
  order.forEach((idx, r) => (out[idx].rank = r));
  return out;
})();
const BY_RANK: MapNode[] = [...NODES].sort((a, b) => a.rank - b.rank);
/** world position of the point with this lighting rank (for the sparks to fly to) */
export const mapNodeWorld = (rank: number, at: V3, yaw = 0, scale = 1): V3 => {
  const n = BY_RANK[Math.max(0, Math.min(MAP_N - 1, Math.round(rank)))];
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  return [at[0] + (n.x * c + n.z * s) * scale, at[1] + n.y * scale, at[2] + (-n.x * s + n.z * c) * scale];
};

export const BodyMap: React.FC<{ t: number; at: V3; yaw?: number; scale?: number; lit: number; sweep?: number; appear?: number; glow?: number }> = ({
  t,
  at,
  yaw = 0,
  scale = 1,
  lit,
  sweep = 0,
  appear = 1,
  glow = 1,
}) => {
  const { dots, halos, bones } = useMemo(() => {
    const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), MAP_N);
    dots.frustumCulled = false;
    const halos = new THREE.InstancedMesh(
      new THREE.SphereGeometry(1, 10, 8),
      new THREE.MeshBasicMaterial({ color: "#ffcf5a", transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
      MAP_N,
    );
    halos.frustumCulled = false;
    const pos: number[] = [];
    BODY_PL.forEach((pl) => {
      for (let i = 1; i < pl.p.length; i++) pos.push(pl.p[i - 1][0], pl.p[i - 1][1], 0, pl.p[i][0], pl.p[i][1], 0);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    const bones = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: "#8cc4ff", transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false }));
    return { dots, halos, bones };
  }, []);
  const o = useMemo(() => new THREE.Object3D(), []);
  const col = useMemo(() => new THREE.Color(), []);
  const cUnlit = useMemo(() => new THREE.Color("#6a9ae0"), []);
  const cGold = useMemo(() => new THREE.Color("#ffd24a"), []);
  let sum = 0;
  NODES.forEach((n, i) => {
    const l = Math.max(cl(lit - n.rank), cl((sweep * 1.25 - n.y / 1.7) * 6));
    sum += l;
    const a = cl(appear * 1.7 - H(i, 9) * 0.7);
    const ea = 1 - Math.pow(1 - a, 3);
    const sc = (1 - ea) * (1 - ea) * 2.4;
    o.position.set(n.x + (H(i, 11) - 0.5) * sc, n.y + (H(i, 12) - 0.3) * sc, n.z + (H(i, 13) - 0.5) * sc);
    const pulse = 1 + 0.16 * Math.sin(t * 5 + i);
    o.scale.setScalar((0.011 + 0.0085 * l * pulse) * (0.4 + 0.6 * ea));
    o.updateMatrix();
    dots.setMatrixAt(i, o.matrix);
    col.copy(cUnlit).lerp(cGold, l).multiplyScalar(0.9 + 2.0 * l * glow);
    dots.setColorAt(i, col);
    o.scale.setScalar(l > 0.02 ? 0.05 * l * pulse * glow * ea : 0.00001);
    o.updateMatrix();
    halos.setMatrixAt(i, o.matrix);
  });
  dots.instanceMatrix.needsUpdate = halos.instanceMatrix.needsUpdate = true;
  if (dots.instanceColor) dots.instanceColor.needsUpdate = true;
  (bones.material as THREE.LineBasicMaterial).opacity = (0.1 + 0.22 * (sum / MAP_N)) * cl(appear * 1.4);
  const ringY = ((t * 0.55) % 1) * 1.8;
  return (
    <group position={at} rotation={[0, yaw, 0]} scale={scale}>
      <primitive object={bones} />
      <primitive object={dots} />
      <primitive object={halos} />
      {/* a scan ring sliding up the body, and a glowing base */}
      <mesh position={[0, ringY, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.34, 0.355, 48]} />
        <meshBasicMaterial color="#9fd0ff" transparent opacity={0.26 * cl(appear * 1.5)} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.3, 0.42, 48]} />
        <meshBasicMaterial color="#ffd86a" transparent opacity={(0.18 + 0.5 * (sum / MAP_N)) * cl(appear * 1.5)} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      <pointLight position={[0, 1.0, 0.5]} intensity={(0.4 + 3.2 * (sum / MAP_N)) * cl(appear)} distance={5} decay={1.6} color="#ffd890" />
    </group>
  );
};

/** Sparks flying from `from` (a mouth, a hand) to points of the map: k 0..1 over the burst. */
export const Streaks: React.FC<{ from: V3; to: V3[]; k: number; n?: number; color?: string }> = ({ from, to, k, n = 14, color = "#ffe27a" }) => {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), new THREE.MeshBasicMaterial({ color, toneMapped: false, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending }), 48);
    m.frustumCulled = false;
    return m;
  }, [color]);
  const o = useMemo(() => new THREE.Object3D(), []);
  for (let i = 0; i < 48; i++) {
    const u = i < n && to.length ? cl((k - (i / n) * 0.45) / 0.55) : 0;
    if (u <= 0 || u >= 1) {
      o.position.set(0, -99, 0);
      o.scale.setScalar(0.00001);
    } else {
      const tg = to[i % to.length];
      const e = u * u * (3 - 2 * u);
      const cx = (from[0] + tg[0]) / 2 + (H(i, 1) - 0.5) * 0.7;
      const cy = Math.max(from[1], tg[1]) + 0.4 + H(i, 2) * 0.5;
      const cz = (from[2] + tg[2]) / 2 + (H(i, 3) - 0.5) * 0.7;
      const a = 1 - e;
      o.position.set(a * a * from[0] + 2 * a * e * cx + e * e * tg[0], a * a * from[1] + 2 * a * e * cy + e * e * tg[1], a * a * from[2] + 2 * a * e * cz + e * e * tg[2]);
      o.scale.setScalar(0.034 * (0.6 + 0.8 * Math.sin(u * Math.PI)));
    }
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

// ------------------------------------------------------------------ small helpers
const Box: React.FC<{ p: V3; s: V3; c: string; r?: number; m?: number; rot?: V3; map?: THREE.Texture; e?: string; ei?: number }> = ({ p, s, c, r = 0.85, m = 0, rot, map, e, ei = 1 }) => (
  <mesh position={p} scale={s} rotation={rot}>
    <boxGeometry args={[1, 1, 1]} />
    <meshStandardMaterial color={c} roughness={r} metalness={m} map={map} emissive={e} emissiveIntensity={e ? ei : 0} />
  </mesh>
);
const Cyl: React.FC<{ p: V3; r: number; h: number; c: string; rot?: V3; m?: number; ro?: number; seg?: number }> = ({ p, r, h, c, rot, m = 0, ro = 0.7, seg = 14 }) => (
  <mesh position={p} rotation={rot}>
    <cylinderGeometry args={[r, r, h, seg]} />
    <meshStandardMaterial color={c} roughness={ro} metalness={m} />
  </mesh>
);
const plasterTex = () =>
  getTex("plaster", () =>
    canvasTex(256, 256, (c) => {
      c.fillStyle = "#f2f2f2";
      c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 1400; i++) {
        const x = hash2(i, 1) * 256,
          y = hash2(i, 2) * 256,
          r = 1 + hash2(i, 3) * 9;
        c.fillStyle = `rgba(${hash2(i, 4) > 0.5 ? "255,255,255" : "120,110,100"},${0.035 + hash2(i, 5) * 0.05})`;
        c.beginPath();
        c.arc(x, y, r, 0, Math.PI * 2);
        c.fill();
      }
      for (let k = 0; k < 4; k++) {
        c.strokeStyle = "rgba(90,80,70,0.25)";
        c.lineWidth = 1;
        let x = hash2(k, 6) * 256,
          y = hash2(k, 7) * 256;
        c.beginPath();
        c.moveTo(x, y);
        for (let s = 0; s < 8; s++) {
          x += (hash2(k * 9 + s, 8) - 0.5) * 24;
          y += 6 + hash2(k * 9 + s, 9) * 14;
          c.lineTo(x, y);
        }
        c.stroke();
      }
    }),
  );
const stripeTex = (a: string, key: string) =>
  getTex("stripe" + key, () =>
    canvasTex(128, 128, (c) => {
      c.fillStyle = "#f4efe2";
      c.fillRect(0, 0, 128, 128);
      c.fillStyle = a;
      for (let x = 0; x < 128; x += 32) c.fillRect(x, 0, 16, 128);
    }),
  );

/** a gentle motion of cloth on a line */
const Cloth: React.FC<{ p: V3; w: number; h: number; c: string; t: number; ph?: number; rotY?: number }> = ({ p, w, h, c, t, ph = 0, rotY = 0 }) => (
  <mesh position={[p[0], p[1] - h / 2, p[2]]} rotation={[Math.sin(t * 1.7 + ph) * 0.12, rotY, Math.sin(t * 1.1 + ph * 2) * 0.07]}>
    <planeGeometry args={[w, h]} />
    <meshStandardMaterial color={c} roughness={0.9} side={THREE.DoubleSide} />
  </mesh>
);

// ------------------------------------------------------------------ IrfanRoom: a small teal room before dawn
export const ROOM = { L: -2.3, R: 2.3, BACK: -2.2, H: 2.9, WIN: [0.9, 1.7, -2.19] as V3, DOOR: [2.25, 1.05, 0.2] as V3 };
export const IrfanRoom: React.FC<{ t: number; alarm?: number; light?: number }> = ({ t, alarm = 0, light = 0 }) => {
  const wall = plasterTex();
  const floor = getTex("planks", () =>
    canvasTex(
      512,
      512,
      (c) => {
        c.fillStyle = "#a88460";
        c.fillRect(0, 0, 512, 512);
        for (let y = 0; y < 512; y += 64) {
          c.fillStyle = `rgba(${hash2(y, 1) > 0.5 ? "255,235,200" : "70,40,20"},0.12)`;
          c.fillRect(0, y, 512, 64);
          c.fillStyle = "rgba(50,28,14,0.55)";
          c.fillRect(0, y, 512, 3);
          for (let k = 0; k < 6; k++) {
            c.fillStyle = "rgba(60,36,20,0.18)";
            c.fillRect(hash2(y, k) * 512, y + 6 + hash2(k, y) * 50, 30 + hash2(y, k + 3) * 80, 2);
          }
        }
      },
      [2, 3],
    ),
  );
  const rug = getTex("rug", () =>
    canvasTex(256, 384, (c) => {
      c.fillStyle = "#b8483a";
      c.fillRect(0, 0, 256, 384);
      c.fillStyle = "#f0dfb8";
      c.fillRect(14, 14, 228, 356);
      c.fillStyle = "#2f6f8f";
      c.fillRect(30, 30, 196, 324);
      c.fillStyle = "#f0dfb8";
      for (let i = 0; i < 6; i++) {
        c.beginPath();
        c.moveTo(128, 60 + i * 50);
        c.lineTo(160, 85 + i * 50);
        c.lineTo(128, 110 + i * 50);
        c.lineTo(96, 85 + i * 50);
        c.closePath();
        c.fill();
      }
    }),
  );
  const sky = getTex("winsky", () =>
    canvasTex(64, 256, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, "#5f7fd0");
      g.addColorStop(0.55, "#b9a8e0");
      g.addColorStop(1, "#ffc8a4");
      c.fillStyle = g;
      c.fillRect(0, 0, 64, 256);
    }),
  );
  const { L, R, BACK, H: HT, WIN } = ROOM;
  return (
    <>
      <EnvGrad top="#9bb8e8" mid="#f2d6c0" low="#6a5a48" spot="#ffe6c0" />
      <hemisphereLight args={["#d4dcff", "#8a7a64", 1.05]} />
      <directionalLight position={[0.9, 2.6, -6]} intensity={1.1 + light * 1.4} color={light > 0.5 ? "#ffe2b8" : "#b9c8ff"} />
      <directionalLight position={[-2, 3, 8]} intensity={0.55} color="#fff0e0" />
      <pointLight position={[-0.6, 1.1, -1.5]} intensity={1.6} distance={4.5} decay={1.6} color="#ffcf9a" />
      {/* shell */}
      <mesh position={[0, 0, 1.8]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[R - L, 8]} />
        <meshStandardMaterial map={floor} roughness={0.8} />
      </mesh>
      <mesh position={[0, HT / 2, BACK]}>
        <planeGeometry args={[R - L, HT]} />
        <meshStandardMaterial map={wall} color="#82bcc0" roughness={0.95} />
      </mesh>
      <Box p={[0, 0.45, BACK + 0.02]} s={[R - L, 0.9, 0.04]} c="#3f8088" />
      <mesh position={[L, HT / 2, 1.8]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[8, HT]} />
        <meshStandardMaterial map={wall} color="#78b2b8" roughness={0.95} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[R, HT / 2, 1.8]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[8, HT]} />
        <meshStandardMaterial map={wall} color="#78b2b8" roughness={0.95} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, HT, 1.8]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[R - L, 8]} />
        <meshStandardMaterial color="#efe6d4" roughness={1} side={THREE.DoubleSide} />
      </mesh>
      {/* window with the first light */}
      <mesh position={WIN}>
        <planeGeometry args={[1.1, 1.3]} />
        <meshBasicMaterial map={sky} toneMapped={false} />
      </mesh>
      <Box p={[WIN[0], WIN[1] + 0.67, BACK + 0.04]} s={[1.24, 0.08, 0.1]} c="#f4f0e6" />
      <Box p={[WIN[0], WIN[1] - 0.67, BACK + 0.04]} s={[1.24, 0.08, 0.1]} c="#f4f0e6" />
      <Box p={[WIN[0] - 0.58, WIN[1], BACK + 0.04]} s={[0.08, 1.3, 0.1]} c="#f4f0e6" />
      <Box p={[WIN[0] + 0.58, WIN[1], BACK + 0.04]} s={[0.08, 1.3, 0.1]} c="#f4f0e6" />
      <Box p={[WIN[0], WIN[1], BACK + 0.04]} s={[0.04, 1.3, 0.06]} c="#f4f0e6" />
      <Box p={[WIN[0], WIN[1] + 0.1, BACK + 0.04]} s={[1.1, 0.04, 0.06]} c="#f4f0e6" />
      {/* iron bed, head against the back wall */}
      <Box p={[-1.45, 0.5, -1.1]} s={[1.0, 0.2, 2.0]} c="#f2ead8" />
      <Box p={[-1.45, 0.62, -0.7]} s={[1.02, 0.12, 1.2]} c="#d9776a" r={0.95} />
      <Box p={[-1.45, 0.62, -1.82]} s={[0.7, 0.13, 0.38]} c="#ffffff" r={0.95} />
      <Box p={[-1.45, 0.88, -2.1]} s={[1.06, 0.62, 0.05]} c="#2a2a34" m={0.5} />
      {[-0.4, -0.2, 0, 0.2, 0.4].map((x) => (
        <Cyl key={x} p={[-1.45 + x, 0.88, -2.08]} r={0.012} h={0.6} c="#3a3a44" m={0.6} seg={6} />
      ))}
      {[
        [-1.93, -2.08],
        [-0.97, -2.08],
        [-1.93, -0.12],
        [-0.97, -0.12],
      ].map(([x, z], i) => (
        <Cyl key={i} p={[x, 0.2, z]} r={0.03} h={0.4} c="#2a2a34" m={0.5} seg={8} />
      ))}
      {/* nightstand + alarm clock */}
      <Box p={[-0.5, 0.28, -1.95]} s={[0.45, 0.56, 0.4]} c="#7a4a2a" />
      <group position={[-0.5, 0.62, -1.95]} rotation={[0, 0, Math.sin(t * 70) * 0.06 * alarm]}>
        <Cyl p={[0, 0.07, 0]} r={0.075} h={0.06} c="#e8e2d2" rot={[Math.PI / 2, 0, 0]} />
        <mesh position={[0, 0.07, 0.035]}>
          <circleGeometry args={[0.062, 20]} />
          <meshStandardMaterial color="#fff8e8" />
        </mesh>
        <Box p={[0, 0.075, 0.04]} s={[0.006, 0.045, 0.004]} c="#222" rot={[0, 0, 0.1]} />
        <Box p={[0.012, 0.07, 0.04]} s={[0.03, 0.006, 0.004]} c="#222" />
        <mesh position={[-0.05, 0.155, 0]}>
          <sphereGeometry args={[0.03, 10, 8]} />
          <meshStandardMaterial color="#b88a2a" metalness={0.8} roughness={0.35} />
        </mesh>
        <mesh position={[0.05, 0.155, 0]}>
          <sphereGeometry args={[0.03, 10, 8]} />
          <meshStandardMaterial color="#b88a2a" metalness={0.8} roughness={0.35} />
        </mesh>
      </group>
      {/* table fan on a stool */}
      <Cyl p={[1.55, 0.3, -1.8]} r={0.2} h={0.6} c="#8a5a34" />
      <Cyl p={[1.55, 0.72, -1.8]} r={0.04} h={0.25} c="#3a3a44" m={0.4} />
      <group position={[1.55, 0.92, -1.7]}>
        <Cyl p={[0, 0, 0]} r={0.06} h={0.12} c="#3a3a44" rot={[Math.PI / 2, 0, 0]} />
        <group rotation={[0, 0, t * 14]}>
          {[0, 1, 2].map((i) => (
            <Box key={i} p={[Math.cos((i * Math.PI * 2) / 3) * 0.1, Math.sin((i * Math.PI * 2) / 3) * 0.1, 0.07]} s={[0.1, 0.18, 0.008]} c="#9ac0d8" rot={[0, 0, (i * Math.PI * 2) / 3 - Math.PI / 2]} />
          ))}
        </group>
      </group>
      {/* shelf with the tiffin + a wall clock + a shirt on a hook */}
      <Box p={[2.1, 1.15, -1.0]} s={[0.4, 0.04, 0.7]} c="#6a4528" />
      {[0, 1, 2].map((i) => (
        <Cyl key={i} p={[2.1, 1.22 + i * 0.075, -1.0]} r={0.1} h={0.07} c="#c8ccd4" m={0.9} ro={0.3} seg={18} />
      ))}
      <mesh position={[2.1, 1.5, -1.0]} rotation={[0, 0, 0]}>
        <torusGeometry args={[0.07, 0.008, 6, 16, Math.PI]} />
        <meshStandardMaterial color="#c8ccd4" metalness={0.9} roughness={0.3} />
      </mesh>
      <Cyl p={[-0.25, 2.1, BACK + 0.04]} r={0.2} h={0.04} c="#f6f0e0" rot={[Math.PI / 2, 0, 0]} seg={24} />
      <Box p={[-0.25, 2.1, BACK + 0.07]} s={[0.012, 0.15, 0.006]} c="#1a1a1a" />
      <Box p={[-0.25, 2.0, BACK + 0.07]} s={[0.012, 0.1, 0.006]} c="#1a1a1a" rot={[0, 0, 1.2]} />
      <Box p={[L + 0.04, 1.5, 0.9]} s={[0.03, 0.55, 0.4]} c="#3b6fa0" r={1} />
      {/* door, shoes, rug */}
      <Box p={[R - 0.05, 1.05, 0.2]} s={[0.1, 2.1, 1.0]} c="#6a4528" />
      <Box p={[R - 0.12, 1.0, -0.15]} s={[0.05, 0.05, 0.12]} c="#d8b860" m={0.8} />
      <Box p={[1.9, 0.05, 0.9]} s={[0.12, 0.09, 0.3]} c="#2a2a2a" rot={[0, 0.3, 0]} />
      <Box p={[2.05, 0.05, 0.75]} s={[0.12, 0.09, 0.3]} c="#2a2a2a" rot={[0, -0.2, 0]} />
      <mesh position={[0.4, 0.012, 0.2]} rotation={[-Math.PI / 2, 0, 0.1]}>
        <planeGeometry args={[1.6, 2.4]} />
        <meshStandardMaterial map={rug} roughness={1} />
      </mesh>
    </>
  );
};

// ------------------------------------------------------------------ Qasba: a small-town lane in the morning
type House = { side: -1 | 1; zc: number; w: number; h: number; col: string; kind: "door" | "shop"; awning: number; balc: boolean; tank: boolean; win: boolean; doorDz: number; shut: string; i: number };
const PALETTE = ["#e8b86a", "#e08e7e", "#8cc6b2", "#f0dcb0", "#7cb4cc", "#e6a4b4", "#c6d88c", "#f2c49c"];
const SHUT = ["#2f7a5a", "#b8483a", "#2f6a98", "#c88a2a"];
const HOUSES: House[] = (() => {
  const out: House[] = [];
  ([-1, 1] as const).forEach((side) => {
    let z = 15;
    let i = 0;
    while (z > -46) {
      const w = 4.2 + H(i + side * 50, 1) * 2.6;
      out.push({
        side,
        zc: z - w / 2,
        w,
        h: 3.7 + Math.floor(H(i + side * 50, 2) * 3) * 1.3,
        col: PALETTE[Math.floor(H(i + side * 50, 3) * PALETTE.length)],
        kind: H(i + side * 50, 4) > 0.55 ? "shop" : "door",
        awning: H(i + side * 50, 5) > 0.45 ? 1 : 0,
        balc: H(i + side * 50, 6) > 0.6,
        tank: H(i + side * 50, 7) > 0.55,
        win: true,
        doorDz: (H(i + side * 50, 8) - 0.5) * w * 0.3,
        shut: SHUT[Math.floor(H(i + side * 50, 9) * SHUT.length)],
        i: i + (side > 0 ? 40 : 0),
      });
      z -= w;
      i++;
    }
  });
  return out;
})();
export const LANE = { HALF: 2.2, THORN: [0.15, 0.02, -15.4] as V3, STALL: [-1.45, 0, -10.2] as V3, STONE: [-0.35, 0.1, -16.0] as V3 };

const HouseFront: React.FC<{ h: House; t: number }> = ({ h, t }) => {
  const tex = plasterTex();
  const sx = h.side;
  const fx = sx * (LANE.HALF - 0.06); // features sit just inside the facade
  const stripes = stripeTex(h.i % 2 ? "#c8483a" : "#2f8a88", h.i % 2 ? "r" : "t");
  return (
    <group>
      <Box p={[sx * (LANE.HALF + 2.2), h.h / 2, h.zc]} s={[4.4, h.h, h.w]} c={h.col} map={tex} r={0.95} />
      <Box p={[sx * (LANE.HALF + 0.12), h.h + 0.18, h.zc]} s={[0.5, 0.36, h.w + 0.1]} c="#f3eee2" r={0.95} />
      {h.kind === "door" ? (
        <>
          <Box p={[fx, 1.05, h.zc + h.doorDz]} s={[0.12, 2.1, 0.95]} c="#5a3a2a" />
          <Box p={[fx, 2.2, h.zc + h.doorDz]} s={[0.14, 0.12, 1.2]} c="#e8e0cc" />
        </>
      ) : (
        <>
          <Box p={[fx, 0.95, h.zc]} s={[0.1, 1.9, h.w * 0.72]} c="#8a9aa8" m={0.5} r={0.5} />
          <Box p={[fx - sx * 0.01, 1.9, h.zc]} s={[0.12, 0.2, h.w * 0.72]} c="#6e7e8c" m={0.5} r={0.5} />
        </>
      )}
      {h.awning ? <Box p={[sx * (LANE.HALF - 0.55), 2.5, h.zc]} s={[1.1, 0.05, h.w * 0.82]} c="#ffffff" map={stripes} rot={[0, 0, -sx * 0.28]} r={0.9} /> : null}
      {h.h > 4.5 &&
        [-1, 1].map((k) => (
          <group key={k}>
            <Box p={[fx, h.h - 1.25, h.zc + k * h.w * 0.25]} s={[0.1, 0.85, 0.6]} c="#1e2a34" />
            <Box p={[fx - sx * 0.04, h.h - 1.25, h.zc + k * h.w * 0.25 - 0.32]} s={[0.05, 0.85, 0.3]} c={h.shut} />
            <Box p={[fx - sx * 0.04, h.h - 1.25, h.zc + k * h.w * 0.25 + 0.32]} s={[0.05, 0.85, 0.3]} c={h.shut} />
          </group>
        ))}
      {h.balc && h.h > 4.5 && (
        <group>
          <Box p={[sx * (LANE.HALF - 0.4), h.h - 1.95, h.zc]} s={[0.8, 0.08, h.w * 0.6]} c="#d8d0bc" />
          {[-2, -1, 0, 1, 2].map((k) => (
            <Cyl key={k} p={[sx * (LANE.HALF - 0.75), h.h - 1.55, h.zc + k * h.w * 0.12]} r={0.012} h={0.7} c="#2a2a34" seg={5} />
          ))}
          <Box p={[sx * (LANE.HALF - 0.75), h.h - 1.2, h.zc]} s={[0.04, 0.04, h.w * 0.6]} c="#2a2a34" />
        </group>
      )}
      {h.tank && <Cyl p={[sx * (LANE.HALF + 1.2), h.h + 0.9, h.zc]} r={0.5} h={1.0} c="#2a2e34" seg={14} />}
      {h.tank && <Cloth p={[sx * (LANE.HALF + 0.9), h.h + 1.6, h.zc + h.w * 0.3]} w={0.6} h={0.5} c={PALETTE[(h.i * 3) % 8]} t={t} ph={h.i} />}
    </group>
  );
};

/** the thorny branch on the ground (or lifted / flown: pass the position) */
export const Kaanta: React.FC<{ at: V3; rotY?: number; rotZ?: number; s?: number }> = ({ at, rotY = 0.4, rotZ = 0, s = 1 }) => (
  <group position={at} rotation={[0, rotY, rotZ]} scale={s}>
    <Cyl p={[0, 0, 0]} r={0.022} h={1.0} c="#5a3c22" rot={[0, 0, Math.PI / 2]} seg={6} />
    <Cyl p={[0.2, 0.06, 0.1]} r={0.014} h={0.4} c="#5a3c22" rot={[0.5, 0, 1.0]} seg={5} />
    <Cyl p={[-0.22, 0.05, -0.08]} r={0.014} h={0.36} c="#5a3c22" rot={[-0.5, 0, 2.2]} seg={5} />
    {Array.from({ length: 16 }, (_, i) => (
      <mesh key={i} position={[-0.45 + (i / 15) * 0.9, 0.03 * (i % 2 ? 1 : -1), (H(i, 5) - 0.5) * 0.06]} rotation={[0, 0, (i % 2 ? 1 : -1) * 0.9]}>
        <coneGeometry args={[0.012, 0.07, 4]} />
        <meshStandardMaterial color="#2a1a10" />
      </mesh>
    ))}
    {Array.from({ length: 5 }, (_, i) => (
      <mesh key={i} position={[-0.3 + i * 0.16, 0.07, (H(i, 6) - 0.5) * 0.1]} scale={[1, 0.3, 0.7]}>
        <sphereGeometry args={[0.05, 8, 6]} />
        <meshStandardMaterial color="#6a8a3a" roughness={0.9} />
      </mesh>
    ))}
  </group>
);

const Steam: React.FC<{ at: V3; t: number }> = ({ at, t }) => {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false }), 30);
    m.frustumCulled = false;
    return m;
  }, []);
  const o = useMemo(() => new THREE.Object3D(), []);
  for (let i = 0; i < 30; i++) {
    const u = (t * 0.45 + H(i, 1)) % 1;
    o.position.set(at[0] + Math.sin(t + i) * 0.08 * u + (H(i, 2) - 0.5) * 0.1, at[1] + u * 0.9, at[2] + (H(i, 3) - 0.5) * 0.1);
    o.scale.setScalar(0.04 + u * 0.1);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

const Bicycle: React.FC<{ at: V3; rotY?: number }> = ({ at, rotY = 0 }) => (
  <group position={at} rotation={[0, rotY, 0]}>
    {[-0.5, 0.5].map((z) => (
      <mesh key={z} position={[0, 0.36, z]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.34, 0.018, 6, 28]} />
        <meshStandardMaterial color="#1c1c1c" roughness={0.6} />
      </mesh>
    ))}
    <Cyl p={[0, 0.55, 0]} r={0.015} h={1.05} c="#b8483a" rot={[Math.PI / 2, 0, 0]} m={0.5} seg={6} />
    <Cyl p={[0, 0.5, 0.2]} r={0.015} h={0.55} c="#b8483a" rot={[0.55, 0, 0]} m={0.5} seg={6} />
    <Cyl p={[0, 0.7, 0.5]} r={0.014} h={0.4} c="#b8483a" rot={[0.2, 0, 0]} m={0.5} seg={6} />
    <Box p={[0, 0.84, -0.18]} s={[0.1, 0.04, 0.24]} c="#222" />
    <Box p={[0, 0.9, 0.5]} s={[0.5, 0.025, 0.03]} c="#222" />
  </group>
);

export const Qasba: React.FC<{ t: number; thorn?: number; thornAt?: V3 }> = ({ t, thorn = 1, thornAt }) => {
  const cob = getTex("cobble", () =>
    canvasTex(
      512,
      512,
      (c) => {
        c.fillStyle = "#b8a488";
        c.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 260; i++) {
          const x = hash2(i, 21) * 512,
            y = hash2(i, 22) * 512,
            r = 16 + hash2(i, 23) * 20;
          c.fillStyle = `rgba(${hash2(i, 24) > 0.5 ? "170,150,120" : "120,102,82"},${0.35 + hash2(i, 25) * 0.3})`;
          c.beginPath();
          c.ellipse(x, y, r, r * 0.7, hash2(i, 26) * 3, 0, Math.PI * 2);
          c.fill();
          c.strokeStyle = "rgba(60,48,36,0.5)";
          c.lineWidth = 2;
          c.stroke();
        }
      },
      [1.1, 22],
    ),
  );
  const sky: SkyDef = { top: "#2c6fc4", mid: "#b4d8f0", low: "#f2e8cc", sun: [-0.1, 0.16, -1], sunCol: "#fff1c8", sunSize: 1.3 };
  const [stx, , stz] = LANE.STALL;
  return (
    <>
      <SkyDome s={sky} t={t} r={900} />
      <EnvGrad top="#6a9ee0" mid="#e9efe8" low="#8a7a60" spot="#fff3d8" />
      <fog attach="fog" args={["#d4e4ee", 40, 130]} />
      <hemisphereLight args={["#cfe2ff", "#9a8460", 1.15]} />
      <directionalLight position={[-3, 6, -30]} intensity={2.3} color="#fff0d0" />
      <directionalLight position={[-5, 10, 6]} intensity={1.0} color="#ffffff" />
      {/* ground: cobbles, a gutter, puddles that mirror the sky */}
      <mesh position={[0, 0, -15]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[LANE.HALF * 2 + 0.2, 80]} />
        <meshStandardMaterial map={cob} roughness={0.9} />
      </mesh>
      {[
        [0.7, -3.2, 0.9, 0.4],
        [-0.6, -8.5, 1.1, 0.5],
        [0.2, -13.2, 0.8, 0.4],
        [0.6, -19, 1.2, 0.5],
      ].map(([x, z, w, d], i) => (
        <mesh key={i} position={[x, 0.012, z]} rotation={[-Math.PI / 2, 0, 0.3 * i]} scale={[w, d, 1]}>
          <circleGeometry args={[1, 24]} />
          <meshStandardMaterial color="#9ec6e0" metalness={0.95} roughness={0.06} envMapIntensity={1.6} />
        </mesh>
      ))}
      {HOUSES.map((h) => (
        <HouseFront key={`${h.side}${h.i}`} h={h} t={t} />
      ))}
      {/* the lane's far end closes with a tree + a wall */}
      <Box p={[0, 3, -48]} s={[12, 6, 1]} c="#e8d0a8" map={plasterTex()} />
      <Cyl p={[0.6, 1.6, -46.5]} r={0.25} h={3.2} c="#5a3c22" />
      <mesh position={[0.6, 4.2, -46.5]} scale={[2.2, 1.7, 2.2]}>
        <sphereGeometry args={[1, 14, 10]} />
        <meshStandardMaterial color="#4a8a3a" roughness={0.9} />
      </mesh>
      {/* wires across the lane, a laundry line, bunting */}
      {[3.4, -24].map((z, i) => (
        <group key={i}>
          <Cyl p={[0, 4.4 - i * 0.3, z]} r={0.008} h={4.6} c="#1c1c1c" rot={[0, 0, Math.PI / 2]} seg={4} />
          {[-1.6, -0.9, -0.2, 0.5, 1.2, 1.8].map((x, k) => (
            <Cloth key={k} p={[x, 4.4 - i * 0.3, z]} w={0.5} h={0.7 + (k % 3) * 0.2} c={PALETTE[(k * 3 + i) % 8]} t={t} ph={k + i * 4} rotY={0.2} />
          ))}
        </group>
      ))}
      <Cyl p={[0, 5.0, -6]} r={0.008} h={4.6} c="#1c1c1c" rot={[0, 0, Math.PI / 2]} seg={4} />
      {Array.from({ length: 14 }, (_, k) => (
        <mesh key={k} position={[-2 + k * 0.3, 4.92 - Math.sin((k / 13) * Math.PI) * -0.08, -6]} rotation={[Math.sin(t * 1.4 + k) * 0.15, 0, Math.PI]}>
          <coneGeometry args={[0.09, 0.2, 3]} />
          <meshStandardMaterial color={PALETTE[(k * 5) % 8]} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {/* chai stall at the left wall */}
      <group position={[stx, 0, stz]}>
        <Box p={[0, 0.45, 0]} s={[0.8, 0.9, 1.7]} c="#8a5a34" />
        <Box p={[0, 0.92, 0]} s={[0.84, 0.05, 1.74]} c="#c8a070" />
        <Box p={[-0.05, 2.05, 0]} s={[0.04, 1.9, 0.04]} c="#5a3c22" rot={[0, 0, 0]} />
        <Box p={[0.3, 2.0, 0.82]} s={[0.04, 2.1, 0.04]} c="#5a3c22" />
        <Box p={[0.3, 2.0, -0.82]} s={[0.04, 2.1, 0.04]} c="#5a3c22" />
        <Box p={[0.15, 3.05, 0]} s={[1.1, 0.05, 1.9]} c="#ffffff" map={stripeTex("#e0a030", "y")} rot={[0, 0, 0.18]} />
        <Cyl p={[0.1, 1.08, 0.25]} r={0.1} h={0.28} c="#c8ccd4" m={0.9} ro={0.25} />
        <mesh position={[0.1, 1.28, 0.25]}>
          <coneGeometry args={[0.1, 0.12, 14]} />
          <meshStandardMaterial color="#c8ccd4" metalness={0.9} roughness={0.25} />
        </mesh>
        <Cyl p={[0.12, 1.0, -0.35]} r={0.12} h={0.12} c="#2a2a2a" />
        <mesh position={[0.12, 1.06, -0.35]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.1, 16]} />
          <meshBasicMaterial color="#ff7a2a" toneMapped={false} />
        </mesh>
        {[0, 1, 2, 3].map((k) => (
          <Cyl key={k} p={[0.15, 1.0, 0.6 + k * 0.1]} r={0.025} h={0.07} c="#e8f0f0" seg={8} />
        ))}
        <Steam at={[0.1, 1.38, 0.25]} t={t} />
      </group>
      <Box p={[-1.1, 0.22, stz + 1.4]} s={[0.35, 0.44, 0.35]} c="#9a6a3a" />
      <Box p={[-1.1, 0.22, stz - 1.4]} s={[0.35, 0.44, 0.35]} c="#9a6a3a" />
      <Bicycle at={[1.7, 0, -6]} rotY={0.04} />
      {/* clay pots by the doors */}
      {[
        [-1.95, -3.2],
        [1.95, -12.4],
        [-1.95, -21],
        [1.95, -2.4],
      ].map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 0.2, 0]}>
            <cylinderGeometry args={[0.2, 0.14, 0.4, 14]} />
            <meshStandardMaterial color="#b8643a" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.55, 0]} scale={[1, 0.8, 1]}>
            <sphereGeometry args={[0.24, 10, 8]} />
            <meshStandardMaterial color={i % 2 ? "#4a8a3a" : "#6aa040"} roughness={0.9} />
          </mesh>
        </group>
      ))}
      {/* the thorny branch + a stone lying in the lane */}
      {thorn > 0 && <Kaanta at={thornAt ?? LANE.THORN} />}
      <mesh position={LANE.STONE} scale={[1, 0.7, 0.9]}>
        <dodecahedronGeometry args={[0.14, 0]} />
        <meshStandardMaterial color="#8a8680" roughness={0.9} />
      </mesh>
      <Flock3D c={[0, 13, -22]} t={t} n={50} spread={22} scale={0.35} />
    </>
  );
};

// ------------------------------------------------------------------ Chhat: a rooftop at Duha time
export const CHHAT = { MAT: [0.6, 0.015, -0.2] as V3, HOLO: [-1.5, 0, -0.9] as V3 };
export const Chhat: React.FC<{ t: number }> = ({ t }) => {
  const concrete = getTex("concrete", () =>
    canvasTex(
      512,
      512,
      (c) => {
        c.fillStyle = "#c8c0b0";
        c.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 1800; i++) {
          c.fillStyle = `rgba(${hash2(i, 31) > 0.5 ? "255,250,240" : "90,80,70"},${0.03 + hash2(i, 32) * 0.06})`;
          c.beginPath();
          c.arc(hash2(i, 33) * 512, hash2(i, 34) * 512, 2 + hash2(i, 35) * 16, 0, Math.PI * 2);
          c.fill();
        }
        c.strokeStyle = "rgba(60,50,40,0.35)";
        c.lineWidth = 2;
        for (let x = 0; x <= 512; x += 256) {
          c.beginPath();
          c.moveTo(x, 0);
          c.lineTo(x, 512);
          c.stroke();
          c.beginPath();
          c.moveTo(0, x);
          c.lineTo(512, x);
          c.stroke();
        }
      },
      [2, 2],
    ),
  );
  const mat = getTex("matprayer", () =>
    canvasTex(256, 512, (c) => {
      c.fillStyle = "#1f6a4a";
      c.fillRect(0, 0, 256, 512);
      c.fillStyle = "#e8d8a8";
      c.fillRect(12, 12, 232, 488);
      c.fillStyle = "#1f6a4a";
      c.fillRect(26, 26, 204, 460);
      c.fillStyle = "#e8d8a8";
      c.beginPath();
      c.moveTo(128, 70);
      c.quadraticCurveTo(190, 130, 190, 220);
      c.lineTo(66, 220);
      c.quadraticCurveTo(66, 130, 128, 70);
      c.closePath();
      c.fill();
      c.fillStyle = "#1f6a4a";
      c.beginPath();
      c.moveTo(128, 92);
      c.quadraticCurveTo(172, 138, 172, 208);
      c.lineTo(84, 208);
      c.quadraticCurveTo(84, 138, 128, 92);
      c.closePath();
      c.fill();
    }),
  );
  const sky: SkyDef = { top: "#2874d8", mid: "#a8d4f2", low: "#f0e6c8", sun: [0.45, 0.5, -0.75], sunCol: "#fff4d0", sunSize: 1.4 };
  const roofs = useMemo(
    () =>
      Array.from({ length: 34 }, (_, i) => ({
        x: -26 + (i % 9) * 6.5 + (H(i, 1) - 0.5) * 3,
        z: -10 - Math.floor(i / 9) * 9 - H(i, 2) * 6,
        w: 4 + H(i, 3) * 3,
        d: 4 + H(i, 4) * 3,
        h: 1.2 + H(i, 5) * 5.5,
        col: PALETTE[Math.floor(H(i, 6) * 8)],
        tank: H(i, 7) > 0.5,
      })),
    [],
  );
  return (
    <>
      <SkyDome s={sky} t={t} r={900} />
      <EnvGrad top="#6a9ee0" mid="#eaf0f0" low="#9a8a70" spot="#fff6dc" />
      <fog attach="fog" args={["#d2e4f0", 45, 160]} />
      <hemisphereLight args={["#d4e6ff", "#a89478", 1.2]} />
      <directionalLight position={[-3, 7, 8]} intensity={2.5} color="#fff2dc" />
      <directionalLight position={[6, 5, -4]} intensity={0.6} color="#cfe0ff" />
      {/* the floor, the parapet */}
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[9, 9]} />
        <meshStandardMaterial map={concrete} roughness={0.95} />
      </mesh>
      <Box p={[0, 0.45, -4.5]} s={[9.4, 0.9, 0.22]} c="#f0dcc8" map={plasterTex()} />
      <Box p={[-4.6, 0.45, 0]} s={[0.22, 0.9, 9]} c="#f0dcc8" map={plasterTex()} />
      <Box p={[4.6, 0.45, 0]} s={[0.22, 0.9, 9]} c="#f0dcc8" map={plasterTex()} />
      <Box p={[0, 0.92, -4.5]} s={[9.6, 0.06, 0.32]} c="#e6c9a8" />
      {/* the stair hut with its door ajar */}
      <Box p={[-3.4, 1.2, -3.2]} s={[1.8, 2.4, 1.8]} c="#e8b86a" map={plasterTex()} />
      <Box p={[-3.4, 1.0, -2.28]} s={[0.8, 2.0, 0.08]} c="#5a3a2a" />
      <Box p={[-3.4, 2.45, -3.2]} s={[2.0, 0.1, 2.0]} c="#f3eee2" />
      {/* the prayer mat */}
      <mesh position={CHHAT.MAT} rotation={[-Math.PI / 2, 0, -Math.PI / 2]}>
        <planeGeometry args={[0.85, 1.7]} />
        <meshStandardMaterial map={mat} roughness={1} />
      </mesh>
      {/* a laundry line + clothes, water tanks, a charpai with chillies */}
      <Cyl p={[2.4, 2.1, -1.5]} r={0.012} h={4.0} c="#222" rot={[0, 0, Math.PI / 2]} seg={4} />
      <Box p={[0.4, 1.05, -1.5]} s={[0.05, 2.1, 0.05]} c="#4a3a2a" />
      <Box p={[4.4, 1.05, -1.5]} s={[0.05, 2.1, 0.05]} c="#4a3a2a" />
      {[0.8, 1.4, 2.0, 2.6, 3.2, 3.8].map((x, k) => (
        <Cloth key={k} p={[x, 2.1, -1.5]} w={0.45} h={0.9} c={PALETTE[(k * 3) % 8]} t={t} ph={k} />
      ))}
      <Cyl p={[3.6, 0.5, -3.7]} r={0.55} h={1.0} c="#2a2e34" seg={16} />
      <Cyl p={[3.6, 1.1, -3.7]} r={0.2} h={0.2} c="#2a2e34" seg={10} />
      <Box p={[3.0, 0.16, 1.7]} s={[1.0, 0.3, 1.8]} c="#7a4a2a" />
      <Box p={[3.0, 0.33, 1.7]} s={[0.9, 0.04, 1.7]} c="#b8483a" />
      {/* the town beyond: roofs, tanks, a minaret and dome */}
      {roofs.map((r, i) => (
        <group key={i}>
          <Box p={[r.x, r.h / 2 - 0.3, r.z]} s={[r.w, r.h, r.d]} c={r.col} map={plasterTex()} />
          {r.tank && <Cyl p={[r.x + 0.5, r.h + 0.1, r.z]} r={0.4} h={0.8} c="#2a2e34" seg={10} />}
        </group>
      ))}
      <Cyl p={[8, 9, -34]} r={0.9} h={18} c="#f3ead4" seg={14} />
      <mesh position={[8, 18.6, -34]}>
        <coneGeometry args={[1.1, 2.2, 14]} />
        <meshStandardMaterial color="#2f8a6a" roughness={0.5} metalness={0.2} />
      </mesh>
      <Cyl p={[8, 13, -34]} r={1.15} h={0.5} c="#e0c890" seg={14} />
      <mesh position={[-4, 2.4, -26]}>
        <sphereGeometry args={[3.2, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#2f8a6a" roughness={0.5} metalness={0.2} />
      </mesh>
      <Cyl p={[-4, 0.6, -26]} r={3.2} h={3.6} c="#f3ead4" seg={18} />
      {/* kites far away, pigeons close */}
      {[
        [7, 13, -30, "#e0483a"],
        [-8, 17, -38, "#f0b020"],
        [12, 10, -24, "#2f8ad0"],
      ].map(([x, y, z, c], i) => (
        <group key={i} position={[x as number, (y as number) + Math.sin(t * 0.7 + i) * 0.5, z as number]} rotation={[0, 0, 0.5 + Math.sin(t * 0.9 + i) * 0.15]}>
          <mesh>
            <planeGeometry args={[1.2, 1.5]} />
            <meshBasicMaterial color={c as string} side={THREE.DoubleSide} />
          </mesh>
          <Cyl p={[0, -2.3, 0]} r={0.01} h={3.2} c="#e8e0d0" seg={3} />
        </group>
      ))}
      <Flock3D c={[2, 7, -8]} t={t} n={46} spread={9} scale={0.45} />
    </>
  );
};
