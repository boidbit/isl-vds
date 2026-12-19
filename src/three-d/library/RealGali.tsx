// Real-world colourful lane for `tum-to-badshah-ho` (Sahih Muslim 2979; owner 2026-12-19, style Asli Duniya 3D "with more
// colour"). A narrow old lane (along x, 3.4 m wide, z = 0 is its middle) between two rows of plastered houses painted
// saffron, pink, sky blue, lime, lavender, turquoise; arched doors in turquoise / cobalt / red with brass studs; shutters,
// flower boxes, bougainvillea curtains, clothes lines across the lane, coloured-glass lanterns, palms above the roofs.
// The poor man's house (north row, door at x = 0) is the heart of the set:
//  - his straw mat (`chatai`) in front of the door turns into a rich carpet (`rich` 0..1);
//  - his turquoise door swings inward (`door` 0..1) onto a warm lit room (`home` 0..1 = the room's lamp);
//  - the lanterns light up at dusk (`lamps` 0..1); his window glows with them;
//  - a striped canopy with gold-tipped poles unfurls over the mat (`canopy` 0..1) for "badshahon mein se ho".
// Same Poly Haven CC0 photo textures as the other Real* sets (usePBR). Everything is tasawwur; nobody holy is drawn.
// Driven by `t` (seconds) and plain numbers only.
import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { canvasTex, hash2, type V3 } from "./World3D";
import { Palm3D, usePBR, type PBR } from "./RealWorld";

const W = 3.4; // lane width
const NZ = -W / 2; // north house fronts
const SZ = W / 2; // south house fronts

export const GALI = {
  W,
  NZ,
  SZ,
  /** the poor man sits on his mat in front of his door, facing the lane */
  SEAT: [0, 0, -0.95] as V3,
  MAT: [0, 0, -0.95] as V3,
  DOOR: [0, 0, NZ] as V3,
  /** the wife's mark: just inside the open door */
  WIFE: [0.05, 0, -2.0] as V3,
  /** his window (lit at dusk) */
  WINDOW: [1.05, 1.75, NZ] as V3,
  /** where the servant sets the tray down, beside the man on the mat */
  TRAY: [0.38, 0, -0.6] as V3,
  /** canopy front poles */
  POLE_Z: 0.45,
  POLE_X: 1.35,
};

type House = { x0: number; x1: number; h: number; side: -1 | 1; wall: string; door: string; doorX: number; win?: number[]; shutter?: string; bloom?: boolean };
const HOUSES: House[] = [
  // north row (fronts at z = -1.7, facing the lane)
  { x0: -13.5, x1: -8.6, h: 4.4, side: -1, wall: "#b4d46a", door: "#2f57c8", doorX: -10.9, win: [-12.3, -9.4], shutter: "#2f57c8" },
  { x0: -8.6, x1: -4.6, h: 3.8, side: -1, wall: "#ee7ea2", door: "#17a69c", doorX: -6.4, win: [-7.7, -5.2], shutter: "#17a69c", bloom: true },
  { x0: -4.6, x1: -1.55, h: 4.9, side: -1, wall: "#a98ce2", door: "#d9452f", doorX: -3.05, win: [-3.05], shutter: "#f2cf55" },
  { x0: -1.55, x1: 1.6, h: 3.55, side: -1, wall: "#f0aa4c", door: "#18a89c", doorX: 0, win: [], shutter: "#2a6fd0" }, // HIS house (door + window built apart)
  { x0: 1.6, x1: 5.2, h: 4.3, side: -1, wall: "#64b6ea", door: "#e3622c", doorX: 3.45, win: [2.3, 4.6], shutter: "#e3622c", bloom: true },
  { x0: 5.2, x1: 9.4, h: 3.9, side: -1, wall: "#e9697d", door: "#3a9e50", doorX: 7.3, win: [6.0, 8.6], shutter: "#3a9e50" },
  { x0: 9.4, x1: 14.2, h: 4.6, side: -1, wall: "#f3cf52", door: "#2f57c8", doorX: 11.7, win: [10.3, 13.2], shutter: "#d9452f", bloom: true },
  // south row (fronts at z = +1.7)
  { x0: -13.5, x1: -9.0, h: 4.0, side: 1, wall: "#4ec4b4", door: "#e9b33a", doorX: -11.2, win: [-12.6, -9.9], shutter: "#e9b33a" },
  { x0: -9.0, x1: -5.0, h: 4.5, side: 1, wall: "#f2903c", door: "#2f57c8", doorX: -7.1, win: [-8.2, -5.9], shutter: "#2f57c8", bloom: true },
  { x0: -5.0, x1: -1.2, h: 3.7, side: 1, wall: "#d95c9e", door: "#17a69c", doorX: -3.0, win: [-4.2, -1.9], shutter: "#f3cf52" },
  { x0: -1.2, x1: 2.8, h: 4.2, side: 1, wall: "#8fd8a6", door: "#d9452f", doorX: 0.8, win: [-0.4, 2.0], shutter: "#d9452f", bloom: true },
  { x0: 2.8, x1: 7.0, h: 3.9, side: 1, wall: "#e8b95c", door: "#7a4ab4", doorX: 4.9, win: [3.7, 6.1], shutter: "#7a4ab4" },
  { x0: 7.0, x1: 11.0, h: 4.4, side: 1, wall: "#7cc6f2", door: "#e3622c", doorX: 9.0, win: [7.9, 10.1], shutter: "#e3622c", bloom: true },
  { x0: 11.0, x1: 14.2, h: 4.1, side: 1, wall: "#f07c66", door: "#3a9e50", doorX: 12.6, win: [11.7], shutter: "#3a9e50" },
];
// coloured-glass lanterns on brackets beside the doors: [x, y, side, glass colour, casts light?]
const LANTERNS: [number, number, -1 | 1, string, boolean][] = [
  [0.82, 2.35, -1, "#ffb347", true],
  [-6.95, 2.4, -1, "#ff5a7a", false],
  [-2.45, 2.45, -1, "#5ad1ff", false],
  [4.05, 2.4, -1, "#7dff8a", true],
  [7.9, 2.4, -1, "#ffcf4a", false],
  [-3.6, 2.35, 1, "#c88aff", false],
  [-1.9, 2.4, 1, "#ff7a4a", true], // (not at x 1.45: the crane down passed through it)
  [5.5, 2.35, 1, "#5ad1ff", false],
  [9.6, 2.45, 1, "#ff5a7a", false],
  [-7.7, 2.4, 1, "#7dff8a", false],
];
// clothes lines across the lane: x, cloth colours
const LINES: [number, string[]][] = [
  [-5.6, ["#e8384f", "#f6d04d", "#2fa6e0", "#ffffff", "#9b4fd8"]],
  [3.0, ["#ff8a3d", "#1fb6a0", "#f25c9a", "#3a64d8"]],
  [8.8, ["#f6d04d", "#e8384f", "#7ad04a", "#ffffff", "#2fa6e0"]],
];

type Rot = { rx?: number; ry?: number; rz?: number };
const rotate = (g: THREE.BufferGeometry, o: Rot) => {
  if (o.rx || o.ry || o.rz) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0)));
  return g;
};
/** paint every vertex of a geometry one colour (merged meshes use vertexColors) */
const paint = (g: THREE.BufferGeometry, hex: string, jitter = 0, seed = 1) => {
  const c = new THREE.Color(hex);
  if (jitter) c.offsetHSL(0, (hash2(seed, 2) - 0.5) * jitter, (hash2(seed, 3) - 0.5) * jitter);
  const n = g.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute("color", new THREE.BufferAttribute(a, 3));
  return g;
};
/** box with uv scaled per face (one texture tile = `tile` m) and a random offset per box */
const bx = (w: number, h: number, d: number, x: number, y: number, z: number, tile = 2, o: Rot & { seed?: number } = {}) => {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const oo = hash2(o.seed ?? Math.round(x * 7 + y * 13 + z * 3), 3);
  for (let f = 0; f < 6; f++) {
    const [a, b] = f < 2 ? [d, h] : f < 4 ? [w, d] : [w, h];
    for (let v = 0; v < 4; v++) {
      const i = f * 4 + v;
      uv.setXY(i, oo + (uv.getX(i) * a) / tile, oo * 0.7 + (uv.getY(i) * b) / tile);
    }
  }
  rotate(g, o).translate(x, y, z);
  return g;
};
const cyl = (rt: number, rb: number, h: number, x: number, y: number, z: number, seg = 10, o: Rot = {}) => {
  const g = new THREE.CylinderGeometry(rt, rb, h, seg);
  rotate(g, o).translate(x, y, z);
  return g;
};
/** half-ring arch in the wall plane (door top) */
const arch = (r: number, tube: number, x: number, y: number, z: number) => new THREE.TorusGeometry(r, tube, 6, 18, Math.PI).translate(x, y, z);
const merge = (parts: THREE.BufferGeometry[]) => mergeGeometries(parts, false)!;
const PbrMat: React.FC<{ p: PBR; vc?: boolean; tint?: string; ns?: number; em?: number }> = ({ p, vc = true, tint = "#ffffff", ns = 1, em = 0 }) => (
  <meshStandardMaterial
    map={p.map}
    normalMap={p.normalMap}
    normalScale={new THREE.Vector2(ns, ns)}
    roughnessMap={p.roughnessMap}
    vertexColors={vc}
    color={tint}
    roughness={1}
    emissive={tint}
    emissiveMap={p.map}
    emissiveIntensity={em}
  />
);

// ------------------------------------------------------------------ painted textures
/** worn straw mat: woven strips, a frayed edge, two dark stains, one hole */
const matTex = () =>
  canvasTex(256, 176, (c) => {
    c.fillStyle = "#c8a560";
    c.fillRect(0, 0, 256, 176);
    for (let y = 0; y < 176; y += 8)
      for (let x = 0; x < 256; x += 16) {
        const o = (y / 8) % 2 ? 8 : 0;
        c.fillStyle = (x + y) % 32 ? "#b8934e" : "#d6b672";
        c.fillRect(x + o, y, 12, 6);
      }
    c.strokeStyle = "rgba(80,52,20,0.5)";
    c.lineWidth = 2;
    for (let y = 0; y < 176; y += 8) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(256, y);
      c.stroke();
    }
    c.fillStyle = "rgba(70,44,20,0.32)";
    c.beginPath();
    c.ellipse(70, 60, 30, 18, 0.4, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.ellipse(190, 120, 22, 14, -0.3, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#3a2a1a";
    c.beginPath();
    c.ellipse(150, 40, 9, 6, 0.2, 0, Math.PI * 2);
    c.fill();
    for (let x = 0; x < 256; x += 5) {
      c.strokeStyle = "#a88848";
      c.beginPath();
      c.moveTo(x, 172);
      c.lineTo(x + (hash2(x, 1) - 0.5) * 6, 176);
      c.stroke();
    }
  });
/** rich carpet: crimson field, gold + navy borders, a medallion, small flowers, white fringe at both ends */
const carpetTex = () =>
  canvasTex(512, 352, (c) => {
    c.fillStyle = "#f4efe2";
    c.fillRect(0, 0, 512, 352);
    c.fillStyle = "#1f2c6e";
    c.fillRect(14, 8, 484, 336);
    c.fillStyle = "#e8b84a";
    c.fillRect(26, 18, 460, 316);
    c.fillStyle = "#a3172c";
    c.fillRect(44, 34, 424, 284);
    // border flowers
    for (let i = 0; i < 26; i++) {
      const x = 32 + i * 17.6;
      for (const y of [25, 327]) {
        c.fillStyle = i % 2 ? "#1f6e4a" : "#c8273a";
        c.beginPath();
        c.arc(x, y, 5, 0, Math.PI * 2);
        c.fill();
      }
    }
    // medallion
    const g = c.createRadialGradient(256, 176, 6, 256, 176, 92);
    g.addColorStop(0, "#ffe08a");
    g.addColorStop(0.35, "#e8b84a");
    g.addColorStop(0.55, "#1f2c6e");
    g.addColorStop(0.8, "#2a8a6a");
    g.addColorStop(1, "rgba(42,138,106,0)");
    c.fillStyle = g;
    c.beginPath();
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      const r = k % 2 ? 64 : 96;
      c.lineTo(256 + Math.cos(a) * r * 1.35, 176 + Math.sin(a) * r);
    }
    c.closePath();
    c.fill();
    // corner pieces + small flowers in the field
    for (const [x, y] of [[60, 50], [452, 50], [60, 302], [452, 302]]) {
      c.fillStyle = "#e8b84a";
      c.beginPath();
      c.arc(x, y, 20, 0, Math.PI * 2);
      c.fill();
    }
    for (let i = 0; i < 40; i++) {
      const x = 60 + hash2(i, 7) * 392;
      const y = 50 + hash2(i, 8) * 252;
      if (Math.hypot((x - 256) / 1.35, y - 176) < 104) continue;
      c.fillStyle = ["#ffe08a", "#ffffff", "#5ad1a8"][i % 3];
      c.beginPath();
      c.arc(x, y, 4, 0, Math.PI * 2);
      c.fill();
    }
    // fringe
    c.strokeStyle = "#fffaf0";
    c.lineWidth = 2;
    for (let y = 10; y < 342; y += 5) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(14, y);
      c.moveTo(498, y);
      c.lineTo(512, y);
      c.stroke();
    }
  });
/** canopy cloth: crimson, saffron and emerald stripes with a gold edge */
const canopyTex = () =>
  canvasTex(256, 256, (c) => {
    const cols = ["#c41e3a", "#f4b23c", "#1e9a6a", "#f4b23c"];
    for (let k = 0; k < 16; k++) {
      c.fillStyle = cols[k % 4];
      c.fillRect(k * 16, 0, 16, 256);
    }
    c.fillStyle = "#ffd65a";
    c.fillRect(0, 240, 256, 16);
    c.fillStyle = "rgba(255,255,255,0.12)";
    for (let y = 0; y < 240; y += 6) c.fillRect(0, y, 256, 2);
  });

// ------------------------------------------------------------------ parts with their own motion
const Lantern: React.FC<{ x: number; y: number; side: -1 | 1; col: string; t: number; lit: number; light: boolean; seed: number }> = ({ x, y, side, col, t, lit, light, seed }) => {
  const z = side * (W / 2 - 0.32);
  const sw = 0.05 * Math.sin(t * 1.7 + seed);
  const fl = 1 + 0.1 * Math.sin(t * 11 + seed * 2.1) + 0.06 * Math.sin(t * 23 + seed);
  return (
    <group position={[x, y, z]}>
      {/* bracket from the wall */}
      <mesh position={[0, 0.3, side * 0.16]}>
        <boxGeometry args={[0.03, 0.03, 0.34]} />
        <meshStandardMaterial color="#2a2018" roughness={0.6} metalness={0.4} />
      </mesh>
      <group rotation={[sw, 0, sw * 0.6]} position={[0, 0.3, 0]}>
        <mesh position={[0, -0.12, 0]}>
          <cylinderGeometry args={[0.006, 0.006, 0.22, 4]} />
          <meshStandardMaterial color="#2a2018" />
        </mesh>
        <mesh position={[0, -0.27, 0]} castShadow>
          <coneGeometry args={[0.13, 0.1, 6]} />
          <meshStandardMaterial color="#c8922a" metalness={0.7} roughness={0.35} />
        </mesh>
        <mesh position={[0, -0.47, 0]}>
          <cylinderGeometry args={[0.11, 0.09, 0.3, 6]} />
          <meshStandardMaterial color={col} emissive={col} emissiveIntensity={0.25 + 2.4 * lit * fl} transparent opacity={0.88} roughness={0.25} toneMapped={false} />
        </mesh>
        <mesh position={[0, -0.65, 0]}>
          <coneGeometry args={[0.09, 0.08, 6]} />
          <meshStandardMaterial color="#c8922a" metalness={0.7} roughness={0.35} />
        </mesh>
        <mesh position={[0, -0.47, 0]}>
          <sphereGeometry args={[0.3, 10, 8]} />
          <meshBasicMaterial color={col} transparent opacity={0.16 * lit * fl} depthWrite={false} toneMapped={false} />
        </mesh>
        {light && <pointLight position={[0, -0.5, -side * 0.1]} color={col} intensity={3.2 * lit * fl} distance={6.5} decay={1.6} />}
      </group>
    </group>
  );
};

const Cloth: React.FC<{ x: number; z: number; y: number; col: string; t: number; seed: number }> = ({ x, z, y, col, t, seed }) => {
  const sway = 0.18 * Math.sin(t * 1.3 + seed * 1.7) + 0.06 * Math.sin(t * 3.1 + seed);
  return (
    <group position={[x, y, z]} rotation={[sway, 0.05 * Math.sin(t + seed), 0]}>
      <mesh position={[0, -0.32, 0]} castShadow>
        <planeGeometry args={[0.46, 0.62, 1, 3]} />
        <meshStandardMaterial color={col} side={THREE.DoubleSide} roughness={0.95} emissive={col} emissiveIntensity={0.1} />
      </mesh>
      {[-0.17, 0.17].map((dx) => (
        <mesh key={dx} position={[dx, 0, 0]}>
          <boxGeometry args={[0.03, 0.06, 0.03]} />
          <meshStandardMaterial color="#c8a070" />
        </mesh>
      ))}
    </group>
  );
};

/** instanced little blossoms / leaves (one draw call per kind) */
const Blossoms: React.FC<{ pts: [number, number, number, string, number][]; t: number; leaf?: boolean }> = ({ pts, t, leaf }) => {
  const mesh = useMemo(() => {
    const geo = leaf ? new THREE.IcosahedronGeometry(1, 0) : new THREE.IcosahedronGeometry(1, 1);
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.8, emissive: "#ffffff", emissiveIntensity: leaf ? 0.02 : 0.12 });
    const m = new THREE.InstancedMesh(geo, mat, pts.length);
    pts.forEach((p, i) => m.setColorAt(i, new THREE.Color(p[3])));
    m.castShadow = true;
    return m;
  }, [pts, leaf]);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  pts.forEach(([x, y, z, , r], i) => {
    const w = 0.012 * Math.sin(t * 1.6 + x * 3.1 + y * 2.3);
    dummy.position.set(x + w, y, z + w * 0.5);
    dummy.scale.setScalar(r);
    dummy.rotation.set(x * 7, y * 5, z * 3);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

// ------------------------------------------------------------------ the lane
export const RealGali: React.FC<{ t: number; rich?: number; door?: number; home?: number; lamps?: number; canopy?: number; tray?: number; fill?: number }> = ({
  t,
  rich = 0,
  door = 0,
  home = 0,
  lamps = 0,
  canopy = 0,
  tray = 0,
  fill = 1,
}) => {
  const plaster = usePBR("plastered_wall_04", [1, 1]);
  const wood = usePBR("old_planks_02", [1, 1]);
  const path = usePBR("stony_dirt_path", [30 / 2.4, W / 2.4]);
  const dirt = usePBR("raked_dirt", [60, 60]);
  const mat = useMemo(() => matTex(), []);
  const carpet = useMemo(() => carpetTex(), []);
  const awn = useMemo(() => canopyTex(), []);

  const g = useMemo(() => {
    const walls: THREE.BufferGeometry[] = [];
    const doors: THREE.BufferGeometry[] = [];
    const trim: THREE.BufferGeometry[] = [];
    const dark: THREE.BufferGeometry[] = [];
    const brass: THREE.BufferGeometry[] = [];
    const clay: THREE.BufferGeometry[] = [];
    const rope: THREE.BufferGeometry[] = [];
    HOUSES.forEach((h, i) => {
      const fz = h.side * (W / 2); // front face z
      const cz = fz + h.side * 2; // box centre (4 m deep)
      const wdt = h.x1 - h.x0;
      const cx = (h.x0 + h.x1) / 2;
      const s = -h.side; // towards the lane
      const lighter = new THREE.Color(h.wall).offsetHSL(0, -0.05, 0.08).getStyle();
      if (h.doorX === 0) {
        // his house: built around a real door opening (1.1 x 2.25) so the door can swing into the lit room
        walls.push(paint(bx(-0.55 - h.x0, h.h, 4, (h.x0 - 0.55) / 2, h.h / 2, cz, 2.2, { seed: 700 }), h.wall));
        walls.push(paint(bx(h.x1 - 0.55, h.h, 4, (h.x1 + 0.55) / 2, h.h / 2, cz, 2.2, { seed: 701 }), h.wall));
        walls.push(paint(bx(1.1, h.h - 2.25, 0.4, 0, 2.25 + (h.h - 2.25) / 2, fz - 0.2, 2.2, { seed: 702 }), h.wall));
        dark.push(paint(new THREE.CircleGeometry(0.5, 18, 0, Math.PI).translate(0, 2.25, fz + 0.012), "#2a1c14"));
      } else {
        walls.push(paint(bx(wdt, h.h, 4, cx, h.h / 2, cz, 2.2, { seed: 600 + i }), h.wall, 0.06, i));
      }
      // parapet + a few crenels, a painted dado band at the foot
      walls.push(paint(bx(wdt + 0.04, 0.22, 0.3, cx, h.h + 0.11, fz + s * -0.12, 1.5, { seed: 650 + i }), lighter));
      for (let k = 0; k < Math.floor(wdt / 0.9); k++) walls.push(paint(bx(0.32, 0.2, 0.3, h.x0 + 0.45 + k * 0.9, h.h + 0.32, fz + s * -0.12, 1.5, { seed: 660 + i * 9 + k }), lighter));
      trim.push(paint(bx(wdt, 0.42, 0.04, cx, 0.21, fz + s * 0.02, 1, { seed: 670 + i }), new THREE.Color(h.wall).offsetHSL(0, 0.05, -0.16).getStyle()));
      // door: white arch frame, door leaves (not for his house: built below), brass studs + ring, a stone step
      const dz = fz + s * 0.045;
      trim.push(paint(arch(0.6, 0.07, h.doorX, 2.1, dz), "#fbf4e6"));
      for (const dx of [-0.6, 0.6]) trim.push(paint(bx(0.14, 2.1, 0.09, h.doorX + dx, 1.05, dz, 1), "#fbf4e6"));
      clay.push(paint(bx(1.5, 0.12, 0.45, h.doorX, 0.06, fz + s * 0.22, 1, { seed: 680 + i }), "#cfc6b4"));
      if (h.doorX !== 0) {
        dark.push(paint(new THREE.CircleGeometry(0.54, 18, 0, Math.PI).translate(h.doorX, 2.1, fz + s * 0.012), "#1a1410"));
        for (const dx of [-0.27, 0.27]) doors.push(paint(bx(0.52, 2.08, 0.07, h.doorX + dx, 1.04, fz + s * 0.03, 1.1, { seed: 690 + i + dx }), h.door, 0.04, i * 3 + (dx > 0 ? 1 : 0)));
        for (const dx of [-0.38, -0.16, 0.16, 0.38]) for (const dy of [0.5, 1.0, 1.5]) brass.push(new THREE.SphereGeometry(0.022, 6, 5).translate(h.doorX + dx, dy, fz + s * 0.07));
        brass.push(new THREE.TorusGeometry(0.06, 0.012, 6, 14).translate(h.doorX + 0.1, 1.15, fz + s * 0.075));
      }
      // windows: dark recess, painted shutters folded open, a flower box below
      for (const wx of h.win ?? []) {
        const wy = h.h > 4.2 ? 2.9 : 2.0;
        dark.push(paint(bx(0.62, 0.82, 0.04, wx, wy, fz + s * 0.01, 1), "#1c1a24"));
        trim.push(paint(bx(0.76, 0.08, 0.1, wx, wy + 0.45, fz + s * 0.04, 1), "#fbf4e6"));
        trim.push(paint(bx(0.76, 0.08, 0.1, wx, wy - 0.45, fz + s * 0.04, 1), "#fbf4e6"));
        for (const side of [-1, 1]) doors.push(paint(bx(0.34, 0.84, 0.04, wx + side * 0.52, wy, fz + s * 0.14, 1, { ry: side * s * 0.95, seed: 720 + i }), h.shutter ?? h.door));
        clay.push(paint(bx(0.74, 0.14, 0.2, wx, wy - 0.56, fz + s * 0.12, 1), "#b45a32"));
      }
    });
    // his door: arch opening behind (lit room), the frame + step; the leaf is a separate hinged mesh
    // the lit room behind his door (a box seen from inside)
    // clothes-line ropes: a sagging curve from wall to wall
    for (const [x] of LINES) {
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 12; k++) {
        const q = k / 12;
        pts.push(new THREE.Vector3(x + 0.15 * Math.sin(q * 3), 3.25 - 0.28 * Math.sin(Math.PI * q), NZ + 0.05 + q * (W - 0.1)));
      }
      rope.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.008, 4, false));
    }
    // west end wall (indigo, with a niche + pot) and the east gateway arch
    walls.push(paint(bx(0.5, 4.6, W + 0.6, -13.75, 2.3, 0, 2.2, { seed: 800 }), "#5d5ad6"));
    dark.push(paint(bx(0.04, 1.3, 0.9, -13.48, 1.5, 0, 1), "#2a2860"));
    walls.push(paint(bx(0.6, 4.8, 0.7, 14.5, 2.4, NZ + 0.35, 2.2, { seed: 801 }), "#f0aa4c"));
    walls.push(paint(bx(0.6, 4.8, 0.7, 14.5, 2.4, SZ - 0.35, 2.2, { seed: 802 }), "#f0aa4c"));
    walls.push(paint(bx(0.6, 1.4, W, 14.5, 4.1, 0, 2.2, { seed: 803 }), "#f0aa4c"));
    trim.push(paint(new THREE.TorusGeometry(W / 2 - 0.7, 0.1, 6, 20, Math.PI).rotateY(Math.PI / 2).translate(14.18, 3.38, 0), "#fbf4e6"));
    return {
      walls: merge(walls),
      doors: merge(doors),
      trim: merge(trim),
      dark: merge(dark),
      brass: merge(brass),
      clay: merge(clay),
      rope: merge(rope),
    };
  }, []);

  // flowers + leaves: bougainvillea curtains over the "bloom" houses, an arch of blossoms round HIS door, window boxes, pots
  const flora = useMemo(() => {
    const fl: [number, number, number, string, number][] = [];
    const lf: [number, number, number, string, number][] = [];
    const pinks = ["#e8338a", "#f25cb0", "#c81e78", "#ff7ac8", "#b03ad0"];
    let n = 0;
    HOUSES.forEach((h) => {
      const fz = h.side * (W / 2) - h.side * 0.08;
      if (h.bloom) {
        const x0 = h.x0 + 0.3;
        const x1 = Math.min(h.x1 - 0.3, x0 + 2.4);
        for (let k = 0; k < 150; k++) {
          const q = hash2(n, 1);
          const x = x0 + q * (x1 - x0);
          const hang = (0.4 + 1.5 * Math.sin(Math.PI * q) * hash2(n, 2)) * (0.7 + 0.3 * Math.sin(q * 9));
          const y = h.h + 0.2 - hash2(n, 3) * hang;
          fl.push([x, y, fz - h.side * hash2(n, 4) * 0.18, pinks[n % pinks.length], 0.05 + hash2(n, 5) * 0.035]);
          if (k % 3 === 0) lf.push([x + 0.06, y + 0.05, fz - h.side * 0.1, "#3a8a3a", 0.06]);
          n++;
        }
      }
      for (const wx of h.win ?? []) {
        const wy = (h.h > 4.2 ? 2.9 : 2.0) - 0.48;
        for (let k = 0; k < 14; k++) {
          fl.push([wx - 0.32 + hash2(n, 6) * 0.64, wy + hash2(n, 7) * 0.12, h.side * (W / 2 - 0.16), ["#ff3a3a", "#ffd24a", "#ff7ac8", "#ffffff"][n % 4], 0.045]);
          lf.push([wx - 0.32 + hash2(n, 8) * 0.64, wy - 0.02, h.side * (W / 2 - 0.18), "#2f7a34", 0.06]);
          n++;
        }
      }
    });
    // HIS door: a blossom arch (a gift of colour over a poor man's door)
    for (let k = 0; k < 120; k++) {
      const a = Math.PI * hash2(n, 9);
      const r = 0.72 + hash2(n, 10) * 0.12;
      const x = Math.cos(a) * r;
      const y = 2.12 + Math.sin(a) * r;
      fl.push([x, y, NZ + 0.12, pinks[n % pinks.length], 0.045 + hash2(n, 11) * 0.03]);
      if (k % 2) lf.push([x * 1.04, y + 0.03, NZ + 0.1, "#3a8a3a", 0.055]);
      n++;
    }
    for (let k = 0; k < 40; k++) {
      const y = hash2(n, 12) * 2.1;
      const x = -0.78 - hash2(n, 13) * 0.12;
      fl.push([x, y, NZ + 0.12, pinks[n % pinks.length], 0.04 + hash2(n, 14) * 0.02]);
      lf.push([x - 0.02, y + 0.05, NZ + 0.1, "#2f7a34", 0.05]);
      n++;
    }
    // pots by doors: geraniums
    for (const [x, z] of [[1.0, NZ + 0.32], [-1.0, NZ + 0.3], [-6.4 + 0.95, NZ + 0.3], [3.45 - 0.95, NZ + 0.3], [-3.0 + 0.95, SZ - 0.3], [9.0 - 0.95, SZ - 0.3]] as [number, number][]) {
      for (let k = 0; k < 18; k++) lf.push([x + (hash2(n, 15) - 0.5) * 0.34, 0.5 + hash2(n, 16) * 0.32, z + (hash2(n, 17) - 0.5) * 0.3, "#2f8a3c", 0.07]), n++;
      for (let k = 0; k < 9; k++) fl.push([x + (hash2(n, 18) - 0.5) * 0.3, 0.72 + hash2(n, 19) * 0.16, z + (hash2(n, 20) - 0.5) * 0.26, "#ff2a3a", 0.045]), n++;
    }
    return { fl, lf };
  }, []);
  const pots = useMemo(
    () =>
      merge(
        ([[1.0, NZ + 0.32], [-1.0, NZ + 0.3], [-6.4 + 0.95, NZ + 0.3], [3.45 - 0.95, NZ + 0.3], [-3.0 + 0.95, SZ - 0.3], [9.0 - 0.95, SZ - 0.3]] as [number, number][]).map(([x, z]) =>
          new THREE.LatheGeometry([new THREE.Vector2(0.1, 0), new THREE.Vector2(0.17, 0.08), new THREE.Vector2(0.2, 0.32), new THREE.Vector2(0.17, 0.5), new THREE.Vector2(0.2, 0.54)], 14).translate(x, 0, z),
        ),
      ),
    [],
  );

  if (!plaster || !wood || !path || !dirt) return null;
  const doorOpen = Math.min(1, Math.max(0, door));
  const canopyK = Math.min(1, Math.max(0, canopy));
  return (
    <group>
      {/* fill light down the lane so the painted fronts keep their colour in the shade of the narrow lane */}
      <directionalLight position={[2, 6, 12]} intensity={0.85 * fill} color="#fff1dc" />
      <directionalLight position={[-3, 5, -12]} intensity={0.45 * fill} color="#e8eeff" />
      {/* ground: the stony lane, plain earth beyond */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.3, 0.004, 0]} receiveShadow>
        <planeGeometry args={[29, W]} />
        <PbrMat p={path} vc={false} tint="#f4e2c4" ns={1.2} em={0.14} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[400, 400]} />
        <PbrMat p={dirt} vc={false} tint="#d8b88a" />
      </mesh>
      {/* houses */}
      <mesh geometry={g.walls} castShadow receiveShadow>
        <PbrMat p={plaster} ns={1.3} />
      </mesh>
      <mesh geometry={g.doors} castShadow receiveShadow>
        <PbrMat p={wood} ns={0.8} em={0.05} />
      </mesh>
      <mesh geometry={g.trim} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.85} />
      </mesh>
      <mesh geometry={g.dark}>
        <meshStandardMaterial vertexColors roughness={1} />
      </mesh>
      <mesh geometry={g.brass}>
        <meshStandardMaterial color="#d8a83a" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh geometry={g.clay} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.95} />
      </mesh>
      <mesh geometry={pots} castShadow>
        <meshStandardMaterial color="#b4582e" roughness={0.9} />
      </mesh>
      <mesh geometry={g.rope}>
        <meshStandardMaterial color="#8a7050" roughness={1} />
      </mesh>
      {LINES.map(([x, cols], li) =>
        cols.map((col, k) => {
          const q = (k + 1) / (cols.length + 1);
          return <Cloth key={`${li}-${k}`} x={x + 0.15 * Math.sin(q * 3)} z={NZ + 0.05 + q * (W - 0.1)} y={3.25 - 0.28 * Math.sin(Math.PI * q)} col={col} t={t} seed={li * 7 + k} />;
        }),
      )}
      <Blossoms pts={flora.lf} t={t} leaf />
      <Blossoms pts={flora.fl} t={t} />
      {LANTERNS.map(([x, y, side, col, light], i) => (
        <Lantern key={i} x={x} y={y} side={side} col={col} t={t} lit={lamps} light={light} seed={i} />
      ))}
      {/* HIS door: the frame's dark gap is the lit room; the leaf swings inward from its left hinge */}
      <group position={[0, 0, NZ]}>
        <mesh position={[0, 1.6, -0.85]}>
          <boxGeometry args={[1.7, 3.2, 1.6]} />
          <meshStandardMaterial side={THREE.BackSide} color="#e8a868" emissive="#ff9a48" emissiveIntensity={0.1 + 0.32 * home} roughness={1} />
        </mesh>
        <mesh position={[0, 0.02, -0.85]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.5, 1.4]} />
          <meshStandardMaterial map={carpet} emissive="#ff9a48" emissiveIntensity={0.15 * home} roughness={1} />
        </mesh>
        <mesh position={[0.45, 2.0, -1.55]}>
          <sphereGeometry args={[0.07, 10, 8]} />
          <meshBasicMaterial color="#ffd27a" transparent opacity={home} toneMapped={false} />
        </mesh>
        {home > 0.02 && <pointLight position={[0.2, 1.9, -1.1]} color="#ffb05a" intensity={3 * home} distance={4.5} decay={1.6} />}
        {/* the door leaf, hinged at x = -0.55 */}
        <group position={[-0.55, 0, 0.0]} rotation={[0, doorOpen * 1.75, 0]}>
          <mesh position={[0.55, 1.12, -0.04]} castShadow>
            <boxGeometry args={[1.08, 2.24, 0.07]} />
            <meshStandardMaterial map={wood.map} normalMap={wood.normalMap} color="#1fc2b4" roughness={0.9} emissive="#1fc2b4" emissiveIntensity={0.22} />
          </mesh>
          {[0.18, 0.55, 0.92].map((dx) => [0.55, 1.1, 1.65].map((dy) => (
            <mesh key={`${dx}-${dy}`} position={[dx, dy, 0.0]}>
              <sphereGeometry args={[0.024, 6, 5]} />
              <meshStandardMaterial color="#d8a83a" metalness={0.8} roughness={0.3} />
            </mesh>
          )))}
          <mesh position={[0.9, 1.15, 0.02]}>
            <torusGeometry args={[0.06, 0.012, 6, 14]} />
            <meshStandardMaterial color="#d8a83a" metalness={0.8} roughness={0.3} />
          </mesh>
        </group>
        {/* his window: wooden lattice over a warm glow */}
        <mesh position={[1.05, 1.75, 0.02]}>
          <planeGeometry args={[0.6, 0.78]} />
          <meshStandardMaterial color="#2a1c14" emissive="#ff9a3a" emissiveIntensity={0.1 + 0.75 * Math.max(lamps, home)} />
        </mesh>
        {[-0.2, 0, 0.2].map((dx) => (
          <mesh key={`v${dx}`} position={[1.05 + dx, 1.75, 0.05]}>
            <boxGeometry args={[0.035, 0.8, 0.04]} />
            <meshStandardMaterial color="#2a6fd0" roughness={0.8} />
          </mesh>
        ))}
        {[-0.26, 0, 0.26].map((dy) => (
          <mesh key={`h${dy}`} position={[1.05, 1.75 + dy, 0.05]}>
            <boxGeometry args={[0.62, 0.035, 0.04]} />
            <meshStandardMaterial color="#2a6fd0" roughness={0.8} />
          </mesh>
        ))}
      </group>
      {/* the mat in front of his door, and the carpet it becomes */}
      <mesh position={[GALI.MAT[0], 0.016, GALI.MAT[2]]} rotation={[-Math.PI / 2, 0, 0.02]} receiveShadow>
        <planeGeometry args={[1.5, 1.0]} />
        <meshStandardMaterial map={mat} roughness={1} transparent opacity={1 - rich} />
      </mesh>
      {rich > 0.001 && (
        <mesh position={[GALI.MAT[0], 0.02, GALI.MAT[2] + 0.05]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.75 + 0.25 * rich, 0.75 + 0.25 * rich, 1]} receiveShadow>
          <planeGeometry args={[2.1, 1.44]} />
          <meshStandardMaterial map={carpet} roughness={0.95} transparent opacity={rich} emissive="#ffffff" emissiveMap={carpet} emissiveIntensity={0.12 * rich} />
        </mesh>
      )}
      {/* the servant's brass tray once set down: dates + a water jug */}
      {tray > 0.001 && (
        <group position={GALI.TRAY} scale={tray}>
          <mesh position={[0, 0.03, 0]}>
            <cylinderGeometry args={[0.26, 0.24, 0.03, 24]} />
            <meshStandardMaterial color="#d8a83a" metalness={0.8} roughness={0.3} />
          </mesh>
          {Array.from({ length: 11 }, (_, i) => (
            <mesh key={i} position={[-0.1 + 0.07 * Math.cos(i * 2.4) * (i % 3), 0.07 + (i > 7 ? 0.03 : 0), 0.04 * Math.sin(i * 2.4) * (i % 3) - 0.02]} rotation={[0, i, Math.PI / 2]}>
              <capsuleGeometry args={[0.022, 0.035, 4, 8]} />
              <meshStandardMaterial color="#5a2412" roughness={0.5} />
            </mesh>
          ))}
          <mesh position={[0.11, 0.14, 0.02]} castShadow>
            <latheGeometry args={[[new THREE.Vector2(0.05, 0), new THREE.Vector2(0.08, 0.06), new THREE.Vector2(0.07, 0.16), new THREE.Vector2(0.035, 0.22), new THREE.Vector2(0.045, 0.25)], 14]} />
            <meshStandardMaterial color="#c8922a" metalness={0.7} roughness={0.35} />
          </mesh>
        </group>
      )}
      {/* the canopy: unfurls from the wall above his door to two gold-tipped poles */}
      {canopyK > 0.001 && (
        <group>
          {[-GALI.POLE_X, GALI.POLE_X].map((px) => (
            <group key={px} position={[px, 0, GALI.POLE_Z]} scale={[1, canopyK, 1]}>
              <mesh position={[0, 1.3, 0]} castShadow>
                <cylinderGeometry args={[0.035, 0.045, 2.6, 8]} />
                <meshStandardMaterial color="#7a3a1a" roughness={0.7} />
              </mesh>
              <mesh position={[0, 2.66, 0]}>
                <sphereGeometry args={[0.08, 12, 10]} />
                <meshStandardMaterial color="#ffd04a" metalness={0.9} roughness={0.2} emissive="#ffb030" emissiveIntensity={0.4} />
              </mesh>
            </group>
          ))}
          <group position={[0, 2.95, NZ + 0.05]} rotation={[-0.2, 0, 0]}>
            <mesh position={[0, 0, ((GALI.POLE_Z - NZ) * canopyK) / 2]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, canopyK, 1]} castShadow>
              <planeGeometry args={[2 * GALI.POLE_X + 0.3, GALI.POLE_Z - NZ + 0.1]} />
              <meshStandardMaterial map={awn} side={THREE.DoubleSide} roughness={0.9} emissive="#ffffff" emissiveMap={awn} emissiveIntensity={0.15} />
            </mesh>
            {canopyK > 0.6 &&
              Array.from({ length: 13 }, (_, k) => (
                <mesh key={k} position={[-GALI.POLE_X + (k * 2 * GALI.POLE_X) / 12, -0.08, (GALI.POLE_Z - NZ) * canopyK + 0.03]} rotation={[0.15 * Math.sin(t * 2 + k), 0, 0]}>
                  <coneGeometry args={[0.04, 0.16, 6]} />
                  <meshStandardMaterial color={k % 2 ? "#ffd04a" : "#c41e3a"} emissive="#ffb030" emissiveIntensity={0.2} />
                </mesh>
              ))}
          </group>
        </group>
      )}
      {/* palms above the roofs */}
      <Palm3D at={[-6.2, 0, -9.5]} h={9.5} t={t} seed={3} />
      <Palm3D at={[6.8, 0, -10.5]} h={10.5} t={t} seed={5} lean={[0.4, -0.3]} />
      <Palm3D at={[11.5, 0, 8.6]} h={8.6} t={t} seed={7} />
      <Palm3D at={[19, 0, -2.5]} h={9} t={t} seed={9} />
      <Palm3D at={[23, 0, 3]} h={10} t={t} seed={11} lean={[0.3, 0.4]} />
    </group>
  );
};
