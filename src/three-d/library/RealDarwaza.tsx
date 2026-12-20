// Real-world place for `darwaze-par-kaun` (Sunan Abi Dawud 5095 + Jami` at-Tirmidhi 3426; style #3 Asli Duniya 3D,
// owner 2026-12-20). ONE place, every shot is in it:
//  HOUSE  (z = 0 plane, facing +z): an old two-storey house of red brick with lime patches, a plastered plinth, a heavy
//         double wooden door (iron studs, a brass ring, a chain latch) in a thick frame, a worn stone dehleez, a chajja
//         over the door, an upper window with open blue shutters and an iron grill (the mother's), a second closed one.
//  INSIDE (behind the door): the deorhi passage (whitewash over a blue dado, a wall clock, a shoe rack, a bulb) and the
//         upper room behind the window (warm bulb).
//  YARD   (z 0 .. 6.2): flagstones, brick walls, the parked motorbike, pots, a cloth line, a charpai, a bucket.
//  GATE   (z = 6.2): a green iron gate (two leaves of bars) between brick pillars.
//  LANE   (z 6.5 .. 10.6): wet grey setts, a drain, an electric pole with a sodium lamp and sagging wires, the houses
//         across the lane, neighbours' facades on both sides.
// The watcher at the door is only a SHADOW on the wall (no face, no eyes, no horns, nobody casting it). Poly Haven CC0
// textures (scripts/fetch-env.py). Driven by plain numbers from the film.
import React, { useMemo } from "react";
import * as THREE from "three";
import { hash2, type V3 } from "./World3D";
import { usePBR } from "./RealWorld";
import { M, cyl, merge, potGeo, weaveTex } from "./RealPlaces";

const cl = (k: number) => Math.max(0, Math.min(1, k));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

export const DZ = {
  DOOR_W: 1.24,
  DOOR_H: 2.25,
  SILL: 0.15, // the dehleez stands this high above the yard and the passage floor
  WALL_T: 0.42, // the facade is thick: the dehleez runs through it (z -0.42 .. 0.12)
  WIN: [1.85, 3.95, 0] as V3, // the mother's window: centre x, sill y
  WIN_W: 1.0,
  WIN_H: 1.25,
  UP_Y: 3.4, // the upper floor
  GATE_Z: 6.2,
  GATE_W: 2.08,
  LANE_Z: 8.55, // middle of the lane
  ACROSS_Z: 10.6, // the houses across the lane (their fronts face -z)
  POLE: [3.3, 0, 6.95] as V3,
  LAMP: [2.45, 5.2, 6.95] as V3,
  BIKE: [-1.5, 0, 3.7] as V3,
  CLOCK: [-1.27, 2.08, -1.6] as V3,
  /** where people stand */
  SON_DOOR: [0.06, 0.15, -0.14] as V3, // on the dehleez
  MAA_WIN: [1.85, 3.4, -0.75] as V3, // at the window, inside
  MAA_HALL: [-0.28, 0, -1.75] as V3, // behind him in the passage
  /** the shadow by the door: bottom centre on the wall left of the door */
  SHADE: [-1.2, 0, 0.045] as V3,
};

// ------------------------------------------------------------------ geometry: boxes with world-aligned uv (no seams)
const wbx = (w: number, h: number, d: number, x: number, y: number, z: number, tile = 2, ou = 0, ov = 0) => {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y, z);
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const nx = n.getX(i);
    const ny = n.getY(i);
    const nz = n.getZ(i);
    const X = p.getX(i);
    const Y = p.getY(i);
    const Z = p.getZ(i);
    if (Math.abs(nx) > 0.5) uv.setXY(i, (-Z * Math.sign(nx)) / tile + ou, Y / tile + ov);
    else if (Math.abs(ny) > 0.5) uv.setXY(i, X / tile + ou, Z / tile + ov);
    else uv.setXY(i, (X * Math.sign(nz)) / tile + ou, Y / tile + ov);
  }
  return g;
};
type Hole = [number, number, number, number]; // x0, x1, y0, y1
/** a wall between x0..x1, y0..y1 whose front face is at zf (depth d toward -z, or +z when d < 0), with holes */
const holed = (x0: number, x1: number, y0: number, y1: number, zf: number, d: number, holes: Hole[], tile = 2, ou = 0) => {
  const xs = [...new Set([x0, x1, ...holes.flatMap((h) => [h[0], h[1]])].filter((x) => x >= x0 && x <= x1))].sort((a, b) => a - b);
  const out: THREE.BufferGeometry[] = [];
  for (let i = 0; i < xs.length - 1; i++) {
    const a = xs[i];
    const b = xs[i + 1];
    if (b - a < 1e-3) continue;
    const mid = (a + b) / 2;
    const hs = holes.filter((h) => h[0] <= mid && h[1] >= mid).sort((p, q) => p[2] - q[2]);
    let y = y0;
    for (const h of hs) {
      if (h[2] > y) out.push(wbx(b - a, h[2] - y, Math.abs(d), mid, (y + h[2]) / 2, zf - d / 2, tile, ou));
      y = Math.max(y, h[3]);
    }
    if (y1 > y) out.push(wbx(b - a, y1 - y, Math.abs(d), mid, (y + y1) / 2, zf - d / 2, tile, ou));
  }
  return out;
};
/** a sagging wire between two points */
const wire = (a: V3, b: V3, sag: number, r = 0.008) => {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 16; i++) {
    const k = i / 16;
    pts.push(new THREE.Vector3(lerp(a[0], b[0], k), lerp(a[1], b[1], k) - sag * 4 * k * (1 - k), lerp(a[2], b[2], k)));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, r, 4, false);
};

// ------------------------------------------------------------------ canvas textures
let shadeCache: THREE.CanvasTexture | null = null;
/** the crouched shadow: a figure on its haunches facing the door (+x), bowed head, hunched back, a long arm hanging to
 * the ground. Only a silhouette: no face, no eyes, no horns. */
const shadeBody = (c: CanvasRenderingContext2D) => {
  c.beginPath();
  c.moveTo(62, 312); // heel of the back foot
  c.bezierCurveTo(40, 270, 34, 205, 58, 160); // haunch up the back
  c.bezierCurveTo(78, 122, 112, 104, 138, 112); // the hunched shoulders
  c.bezierCurveTo(150, 116, 158, 124, 164, 134); // neck bowed forward
  c.bezierCurveTo(172, 150, 176, 176, 178, 200); // chest down to the knee
  c.bezierCurveTo(196, 214, 204, 250, 202, 300); // shin
  c.lineTo(222, 312); // toes
  c.closePath();
  c.fill();
  // bowed head, pushed forward toward the door
  c.beginPath();
  c.ellipse(170, 116, 30, 34, 0.5, 0, Math.PI * 2);
  c.fill();
  // the long arm, from the shoulder down past the knee, fingers to the ground
  c.beginPath();
  c.moveTo(126, 128);
  c.bezierCurveTo(150, 170, 176, 222, 214, 288);
  c.lineTo(236, 306);
  c.lineTo(226, 312);
  c.bezierCurveTo(186, 262, 144, 210, 110, 150);
  c.closePath();
  c.fill();
};
const shadeCanvas = (blurs: [number, string][]) => {
  const cv = document.createElement("canvas");
  cv.width = 256;
  cv.height = 320;
  const c = cv.getContext("2d")!;
  c.fillStyle = "#000";
  c.fillRect(0, 0, 256, 320);
  for (const [b, col] of blurs) {
    c.fillStyle = col;
    c.filter = `blur(${b}px)`;
    shadeBody(c);
  }
  return new THREE.CanvasTexture(cv);
};
/** the dark figure: a crisp core inside a smoky haze */
const shadeTex = () => (shadeCache ??= shadeCanvas([[18, "rgba(255,255,255,0.55)"], [3, "#fff"]]));
let glowCache: THREE.CanvasTexture | null = null;
/** a wide soft halo of the same shape: a faint cold glow behind the figure, so it reads on a dark wall too */
const shadeGlowTex = () => (glowCache ??= shadeCanvas([[26, "#fff"]]));
let wispCache: THREE.CanvasTexture | null = null;
/** smoke-like soft blobs that drift up off the shadow's edge (repeats vertically) */
const wispTex = () => {
  if (wispCache) return wispCache;
  const cv = document.createElement("canvas");
  cv.width = 256;
  cv.height = 256;
  const c = cv.getContext("2d")!;
  c.fillStyle = "#000";
  c.fillRect(0, 0, 256, 256);
  c.filter = "blur(16px)";
  for (let i = 0; i < 14; i++) {
    c.fillStyle = `rgba(255,255,255,${0.25 + 0.4 * hash2(i, 5)})`;
    c.beginPath();
    c.arc(50 + hash2(i, 6) * 156, hash2(i, 7) * 256, 14 + hash2(i, 8) * 22, 0, Math.PI * 2);
    c.fill();
  }
  wispCache = new THREE.CanvasTexture(cv);
  wispCache.wrapS = wispCache.wrapT = THREE.RepeatWrapping;
  return wispCache;
};
let clockCache: THREE.CanvasTexture | null = null;
const clockTex = () => {
  if (clockCache) return clockCache;
  const cv = document.createElement("canvas");
  cv.width = cv.height = 256;
  const c = cv.getContext("2d")!;
  c.fillStyle = "#f3ead2";
  c.fillRect(0, 0, 256, 256);
  c.strokeStyle = "#3a2a18";
  c.lineWidth = 10;
  c.beginPath();
  c.arc(128, 128, 118, 0, Math.PI * 2);
  c.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    c.lineWidth = i % 3 === 0 ? 9 : 4;
    c.beginPath();
    c.moveTo(128 + Math.sin(a) * 92, 128 - Math.cos(a) * 92);
    c.lineTo(128 + Math.sin(a) * 106, 128 - Math.cos(a) * 106);
    c.stroke();
  }
  clockCache = new THREE.CanvasTexture(cv);
  return clockCache;
};

// ------------------------------------------------------------------ the shadow on the wall
/** `o` visible 0..1, `lean` 0..1 leans toward the door, `shrink` 0..1 goes back into the wall */
export const Shade3D: React.FC<{ at: V3; t: number; o: number; lean?: number; shrink?: number; yaw?: number; w?: number; h?: number }> = ({ at, t, o, lean = 0, shrink = 0, yaw = 0, w = 0.9, h = 1.3 }) => {
  const body = shadeTex();
  const glow = shadeGlowTex();
  const wisp = wispTex();
  wisp.offset.set(0, -((t * 0.11) % 1));
  const s = 1 - 0.82 * shrink;
  const breathe = 1 + 0.03 * Math.sin(t * 1.6) * (1 - shrink);
  const op = o * (1 - 0.92 * shrink);
  if (op < 0.01) return null;
  return (
    <group position={[at[0] + lean * 0.22, at[1], at[2]]} rotation={[0, yaw, 0]}>
      <group rotation={[0, 0, -lean * 0.16]} scale={[s * (1 + lean * 0.06), s * breathe, 1]}>
        <mesh position={[0, h / 2, -0.006]} renderOrder={1} scale={[1.12, 1.08, 1]}>
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial color="#5a6a9a" alphaMap={glow} transparent opacity={0.3 * op} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
        <mesh position={[0, h / 2, 0]} renderOrder={2}>
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial color="#030208" alphaMap={body} transparent opacity={0.92 * op} depthWrite={false} />
        </mesh>
        <mesh position={[0.06, h * 0.86, 0.002]} renderOrder={3}>
          <planeGeometry args={[w * 0.9, h * 0.72]} />
          <meshBasicMaterial color="#05040c" alphaMap={wisp} transparent opacity={0.36 * op} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
};

// ------------------------------------------------------------------ the motorbike (a plain 125 cc commuter, red)
export const Bike3D: React.FC<{ at: V3; yaw?: number; lamp?: number; stand?: number }> = ({ at, yaw = 0, lamp = 0, stand = 1 }) => {
  const lean = 0.09 * stand; // on the side stand it leans a little
  return (
    <group position={at} rotation={[0, yaw, 0]}>
      <group rotation={[lean, 0, 0]}>
        {[0.66, -0.64].map((x, i) => (
          <group key={i} position={[x, 0.31, 0]}>
            <mesh rotation={[0, 0, 0]} castShadow>
              <torusGeometry args={[0.27, 0.055, 10, 28]} />
              <meshStandardMaterial color="#141414" roughness={0.9} />
            </mesh>
            {/* alloy wheel: a small hub and five dark spokes (not a solid disc) */}
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.06, 0.06, 0.09, 14]} />
              <meshStandardMaterial color="#8e9298" metalness={0.6} roughness={0.35} />
            </mesh>
            {[0, 1, 2, 3, 4].map((j) => {
              const a = (j / 5) * Math.PI * 2 + i;
              return (
                <mesh key={j} position={[Math.cos(a) * 0.115, Math.sin(a) * 0.115, 0]} rotation={[0, 0, a]}>
                  <boxGeometry args={[0.19, 0.024, 0.02]} />
                  <meshStandardMaterial color="#26272a" metalness={0.4} roughness={0.5} />
                </mesh>
              );
            })}
            <mesh>
              <torusGeometry args={[0.215, 0.018, 6, 28]} />
              <meshStandardMaterial color="#3a3b3e" metalness={0.5} roughness={0.4} />
            </mesh>
          </group>
        ))}
        {/* frame, tank, seat, side panel, engine, exhaust */}
        <mesh position={[0.36, 0.62, 0]} rotation={[0, 0, -0.42]} castShadow>
          <cylinderGeometry args={[0.025, 0.025, 0.62, 8]} />
          <meshStandardMaterial color="#2a2a2c" roughness={0.6} />
        </mesh>
        <mesh position={[0.6, 0.6, 0.07]} rotation={[0, 0, 0.32]}>
          <cylinderGeometry args={[0.02, 0.02, 0.62, 8]} />
          <meshStandardMaterial color="#b8bcc2" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0.6, 0.6, -0.07]} rotation={[0, 0, 0.32]}>
          <cylinderGeometry args={[0.02, 0.02, 0.62, 8]} />
          <meshStandardMaterial color="#b8bcc2" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0.2, 0.86, 0]} scale={[0.3, 0.12, 0.14]} castShadow>
          <sphereGeometry args={[1, 16, 12]} />
          <meshStandardMaterial color="#b0141c" roughness={0.32} metalness={0.2} />
        </mesh>
        <mesh position={[-0.28, 0.83, 0]} castShadow>
          <boxGeometry args={[0.62, 0.08, 0.24]} />
          <meshStandardMaterial color="#121212" roughness={0.7} />
        </mesh>
        <mesh position={[-0.2, 0.66, 0]}>
          <boxGeometry args={[0.42, 0.2, 0.2]} />
          <meshStandardMaterial color="#9c1218" roughness={0.4} />
        </mesh>
        <mesh position={[0.08, 0.42, 0]} castShadow>
          <boxGeometry args={[0.36, 0.26, 0.22]} />
          <meshStandardMaterial color="#4a4c50" roughness={0.6} metalness={0.3} />
        </mesh>
        <mesh position={[-0.36, 0.34, 0.15]} rotation={[0, 0, 0.12]}>
          <cylinderGeometry args={[0.045, 0.04, 0.8, 10]} />
          <meshStandardMaterial color="#c4c8ce" metalness={0.8} roughness={0.25} />
        </mesh>
        <mesh position={[-0.6, 0.62, 0]} rotation={[0, 0, 0.2]}>
          <boxGeometry args={[0.36, 0.04, 0.16]} />
          <meshStandardMaterial color="#9c1218" roughness={0.4} />
        </mesh>
        {/* handlebar, mirrors, headlight, tail light */}
        <mesh position={[0.5, 1.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.014, 0.014, 0.68, 8]} />
          <meshStandardMaterial color="#1c1c1c" roughness={0.5} metalness={0.4} />
        </mesh>
        {[0.27, -0.27].map((z, i) => (
          <mesh key={i} position={[0.46, 1.2, z]}>
            <boxGeometry args={[0.02, 0.08, 0.1]} />
            <meshStandardMaterial color="#222" roughness={0.3} metalness={0.6} />
          </mesh>
        ))}
        <mesh position={[0.66, 0.94, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.085, 0.07, 0.1, 18]} />
          <meshStandardMaterial color="#26262a" roughness={0.4} metalness={0.5} />
        </mesh>
        <mesh position={[0.715, 0.94, 0]} rotation={[0, 0, Math.PI / 2]}>
          <circleGeometry args={[0.07, 18]} />
          <meshStandardMaterial color="#fff6dc" emissive="#fff2cc" emissiveIntensity={0.3 + 3 * lamp} roughness={0.2} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[-0.8, 0.7, 0]}>
          <boxGeometry args={[0.03, 0.05, 0.1]} />
          <meshStandardMaterial color="#9a1010" emissive="#ff2020" emissiveIntensity={0.2 + 1.5 * lamp} />
        </mesh>
      </group>
      <mesh position={[-0.12, 0.14, 0.2]} rotation={[0.5 * stand, 0, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 0.3, 6]} />
        <meshStandardMaterial color="#333" metalness={0.5} />
      </mesh>
    </group>
  );
};

// ------------------------------------------------------------------ the whole place
export type DarwazaProps = {
  t: number;
  door: number; // 0 closed .. 1 open (inward)
  gate: number; // 0 closed .. 1 open (outward)
  lamp: number; // the street lamp
  porch: number; // the bulb over the door (left on for him at night)
  win: number; // the window bulb
  hall: number; // the passage bulb
  wet: number; // rain-wet ground
  shade: number; // the shadow by the door
  lean?: number;
  shrink?: number;
  bike?: { at: V3; yaw: number; stand: number };
  passX?: number | null; // a passing bike's headlight in the lane at night
  clockMin: number; // minutes past 7
  cloth?: number; // wind on the cloth line
};

const HOLES_FRONT: Hole[] = [
  [-0.62, 0.62, 0, 2.25], // the door
  [-2.9, -2.0, 1.05, 2.15], // ground window
  [1.35, 2.35, 3.95, 5.2], // the mother's window
  [-2.35, -1.35, 3.95, 5.2], // the other upper window
];

export const DarwazaSet: React.FC<DarwazaProps> = (p) => {
  const { t } = p;
  const brick = usePBR("red_brick_plaster_patch_02", [1, 1]);
  const doorT = usePBR("rough_pine_door", [1, 1]);
  const paint = usePBR("wood_peeling_paint_weathered", [1, 1]);
  const lane = usePBR("brick_pavement_02", [60 / 1.5, 4.4 / 1.5]);
  const yardT = usePBR("monastery_stone_floor", [9.6 / 2.4, 6.2 / 2.4]);
  const pw = usePBR("plastered_wall_04", [1, 1]);
  const clay = usePBR("clay_plaster", [1, 1]);
  const dmg = usePBR("damaged_plaster", [1, 1]);
  const blue = usePBR("blue_plaster_weathered", [1, 1]);
  const wood = usePBR("old_planks_02", [1, 1]);
  const rust = usePBR("rusty_metal_shutter", [1, 1]);
  const shut = usePBR("painted_metal_shutter", [1, 1]);
  const stone = usePBR("rock_wall", [1, 1]);
  const floorT = usePBR("clay_floor_001", [1, 1]);

  const g = useMemo(() => {
    // the house front: brick with holes, a plaster plinth, bands, a parapet
    const front = holed(-4.8, 4.8, 0.55, 6.5, 0, DZ.WALL_T, HOLES_FRONT, 2.2);
    const plinth = holed(-4.8, 4.8, 0, 0.55, 0.035, DZ.WALL_T + 0.035, [[-0.62, 0.62, 0, 2.25]], 1.8);
    const band = [wbx(9.7, 0.16, 0.12, 0, 3.3, 0.04, 1.6), wbx(9.8, 0.14, 0.16, 0, 6.5, 0.05, 1.6), wbx(9.7, 0.42, 0.3, 0, 6.78, -0.1, 1.6)];
    const chajja = [wbx(2.5, 0.09, 0.62, 0, 2.72, 0.27, 1.2), wbx(1.4, 0.07, 0.36, 1.85, 5.42, 0.16, 1.2), wbx(1.4, 0.07, 0.36, -1.85, 5.42, 0.16, 1.2)];
    const sills = [wbx(1.18, 0.07, 0.16, 1.85, 3.915, 0.06, 0.8), wbx(1.18, 0.07, 0.16, -1.85, 3.915, 0.06, 0.8), wbx(1.06, 0.06, 0.14, -2.45, 1.02, 0.05, 0.8)];
    // neighbours: left (blue), right (yellowish), across the lane (three houses + a shop)
    const nLeft = [...holed(-14, -4.8, 0, 5.6, -0.1, 0.4, [[-8.2, -7.1, 0, 2.2], [-10.6, -9.6, 3.6, 4.8], [-7.2, -6.2, 3.6, 4.8]], 2)];
    const nRight = [...holed(4.8, 14, 0, 6.2, -0.06, 0.4, [[7.4, 8.5, 0, 2.2], [6.2, 7.2, 3.7, 4.9], [9.6, 10.6, 3.7, 4.9]], 2)];
    const across: THREE.BufferGeometry[][] = [[], [], []];
    const units = [
      { x0: -14, x1: -6.2, h: 5.2, m: 0, holes: [[-10.4, -9.3, 0, 2.1], [-12.6, -11.6, 3.2, 4.3], [-8.4, -7.4, 3.2, 4.3]] as Hole[] },
      { x0: -6.2, x1: 0.4, h: 6.6, m: 1, holes: [[-3.6, -1.2, 0, 2.6], [-4.6, -3.7, 3.9, 5.1], [-1.4, -0.5, 3.9, 5.1]] as Hole[] },
      { x0: 0.4, x1: 6.6, h: 4.6, m: 2, holes: [[2.6, 3.7, 0, 2.15], [4.6, 5.6, 1.1, 2.1], [1.2, 2.2, 3.1, 4.1]] as Hole[] },
      { x0: 6.6, x1: 14, h: 5.8, m: 0, holes: [[9.0, 10.1, 0, 2.2], [11.2, 12.2, 3.4, 4.5], [7.6, 8.6, 3.4, 4.5]] as Hole[] },
    ];
    const darkIn: THREE.BufferGeometry[] = [];
    for (const u of units) {
      across[u.m].push(...holed(u.x0, u.x1, 0, u.h, DZ.ACROSS_Z, -0.4, u.holes, 2.1, u.m * 0.37));
      across[u.m].push(wbx(u.x1 - u.x0, 0.14, 0.3, (u.x0 + u.x1) / 2, u.h + 0.07, DZ.ACROSS_Z - 0.1, 1.6));
      for (const h of u.holes) darkIn.push(wbx(h[1] - h[0], h[3] - h[2], 0.05, (h[0] + h[1]) / 2, (h[2] + h[3]) / 2, DZ.ACROSS_Z + 0.22));
    }
    for (const h of [[-8.2, -7.1, 0, 2.2], [-10.6, -9.6, 3.6, 4.8], [-7.2, -6.2, 3.6, 4.8], [7.4, 8.5, 0, 2.2], [6.2, 7.2, 3.7, 4.9], [9.6, 10.6, 3.7, 4.9]] as Hole[])
      darkIn.push(wbx(h[1] - h[0], h[3] - h[2], 0.05, (h[0] + h[1]) / 2, (h[2] + h[3]) / 2, -0.32));
    darkIn.push(wbx(0.9, 1.1, 0.05, -2.45, 1.6, -0.3)); // behind the ground window shutters
    darkIn.push(wbx(1.0, 1.25, 0.05, -1.85, 4.575, -0.3));
    // yard walls (sides + front with the gate), pillars, coping; the neighbours' lane walls
    const yw = [
      wbx(0.3, 2.1, 6.5, -4.95, 1.05, 3.25, 2),
      wbx(0.3, 2.1, 6.5, 4.95, 1.05, 3.25, 2),
      wbx(3.6, 2.0, 0.3, -3.05, 1.0, 6.35, 2),
      wbx(3.6, 2.0, 0.3, 3.05, 1.0, 6.35, 2),
      wbx(0.44, 2.4, 0.44, -1.26, 1.2, 6.35, 1.4),
      wbx(0.44, 2.4, 0.44, 1.26, 1.2, 6.35, 1.4),
      wbx(9.0, 2.0, 0.3, -9.5, 1.0, 6.35, 2),
      wbx(9.0, 2.0, 0.3, 9.5, 1.0, 6.35, 2),
    ];
    const coping = [wbx(3.7, 0.08, 0.38, -3.05, 2.04, 6.35, 1), wbx(3.7, 0.08, 0.38, 3.05, 2.04, 6.35, 1), wbx(0.56, 0.1, 0.56, -1.26, 2.45, 6.35, 1), wbx(0.56, 0.1, 0.56, 1.26, 2.45, 6.35, 1), wbx(0.38, 0.08, 6.6, -4.95, 2.14, 3.25, 1), wbx(0.38, 0.08, 6.6, 4.95, 2.14, 3.25, 1)];
    // door frame, lintel, window frames (dark wood)
    const frame = [
      wbx(0.13, 2.42, 0.3, -0.685, 1.21, -0.05, 0.8),
      wbx(0.13, 2.42, 0.3, 0.685, 1.21, -0.05, 0.8),
      wbx(1.5, 0.2, 0.3, 0, 2.35, -0.05, 0.8),
      wbx(1.9, 0.14, 0.2, 0, 2.52, 0.0, 0.8),
      ...[1.85, -1.85].flatMap((cx) => [wbx(1.1, 0.07, 0.12, cx, 5.235, -0.04, 0.6), wbx(0.07, 1.32, 0.12, cx - 0.535, 4.575, -0.04, 0.6), wbx(0.07, 1.32, 0.12, cx + 0.535, 4.575, -0.04, 0.6)]),
    ];
    // window shutters: the mother's two open ones, the other window's two closed, the ground window's closed pair
    // dir = +1: the closed shutter reaches +x from its hinge; opening swings it out (+z) and back toward the wall
    const sh = (hx: number, dir: number, ang: number, y0: number, h: number, w = 0.5) => {
      const s = wbx(w, h, 0.04, dir * w * 0.5, h / 2, 0.02, 0.9);
      s.applyMatrix4(new THREE.Matrix4().makeRotationY(-dir * ang));
      s.translate(hx, y0, 0.04);
      return s;
    };
    const shutters = [sh(1.35, 1, 1.95, 3.95, 1.25), sh(2.35, -1, 1.95, 3.95, 1.25), sh(-2.35, 1, 0, 3.95, 1.25), sh(-1.35, -1, 0, 3.95, 1.25), sh(-2.9, 1, 0, 1.05, 1.1, 0.45), sh(-2.0, -1, 0, 1.05, 1.1, 0.45)];
    // iron: window grill + ground window bars + the pole's crossarm + the lamp arm
    const iron: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 7; i++) iron.push(cyl(0.011, 0.011, 1.25, 1.42 + i * 0.143, 4.575, -0.1, 6));
    iron.push(wbx(1.0, 0.03, 0.02, 1.85, 4.2, -0.1), wbx(1.0, 0.03, 0.02, 1.85, 4.95, -0.1));
    iron.push(cyl(0.03, 0.03, 1.6, DZ.POLE[0], 7.1, DZ.POLE[2], 6, { rz: Math.PI / 2 }));
    iron.push(cyl(0.022, 0.022, 0.95, (DZ.POLE[0] + DZ.LAMP[0]) / 2 + 0.03, 5.34, DZ.POLE[2], 6, { rz: Math.PI / 2 + 0.2 }));
    // wires (from the pole along the lane both ways, to the house, across)
    const wires = [
      wire([-30, 6.9, 6.95], [DZ.POLE[0] - 0.7, 7.12, DZ.POLE[2]], 0.6),
      wire([DZ.POLE[0] + 0.7, 7.12, DZ.POLE[2]], [30, 6.9, 6.95], 0.6),
      wire([-30, 6.6, 7.05], [DZ.POLE[0], 6.7, DZ.POLE[2]], 0.75),
      wire([DZ.POLE[0], 6.7, DZ.POLE[2]], [30, 6.55, 7.05], 0.7),
      wire([DZ.POLE[0] - 0.3, 6.95, DZ.POLE[2]], [3.6, 6.3, 0.15], 0.35, 0.006),
      wire([DZ.POLE[0] + 0.3, 6.95, DZ.POLE[2]], [-2.0, 5.9, DZ.ACROSS_Z - 0.05], 0.45, 0.006),
    ];
    // the passage behind the door and the room behind the window (inward-facing walls)
    const hallWalls = [wbx(0.1, 3.1, 4.2, -1.32, 1.55, -2.5, 2.2), wbx(0.1, 3.1, 4.2, 1.32, 1.55, -2.5, 2.2), wbx(2.74, 0.1, 4.2, 0, 3.15, -2.5, 2.2)];
    const hallEnd = holed(-1.3, 1.3, 0, 3.1, -4.55, 0.1, [[-0.55, 0.55, 0, 2.2]], 2.2);
    const hallFront = holed(-1.27, 1.27, 0, 3.1, -0.42, 0.03, [[-0.62, 0.62, 0, 2.25]], 2.2);
    const dado = [wbx(0.03, 1.0, 4.1, -1.255, 0.5, -2.5, 1.2), wbx(0.03, 1.0, 4.1, 1.255, 0.5, -2.5, 1.2)];
    const room = [wbx(3.0, 3.0, 0.1, 1.85, 4.9, -3.4, 2.2), wbx(0.1, 3.0, 3.0, 0.35, 4.9, -1.9, 2.2), wbx(0.1, 3.0, 3.0, 3.35, 4.9, -1.9, 2.2), wbx(3.0, 0.1, 3.0, 1.85, 6.4, -1.9, 2.2)];
    const roomFloor = [wbx(3.1, 0.1, 3.1, 1.85, DZ.UP_Y - 0.05, -1.9, 1.6), wbx(2.7, 0.06, 4.3, 0, -0.03, -2.5, 1.6)];
    // the dehleez: one worn stone block through the wall
    const sill = [wbx(1.42, DZ.SILL, 0.56, 0, DZ.SILL / 2, -0.15, 0.9)];
    // drain along the yard wall in the lane
    const drain = [wbx(60, 0.05, 0.3, 0, 0.01, 6.68, 1.2)];
    return { front, plinth, band, chajja, sills, nLeft, nRight, across, darkIn, yw, coping, frame, shutters, iron, wires, hallWalls, hallEnd, hallFront, dado, room, roomFloor, sill, drain };
  }, []);
  const mm = useMemo(
    () => ({
      front: merge(g.front),
      plinth: merge(g.plinth),
      band: merge([...g.band, ...g.chajja, ...g.sills]),
      nLeft: merge(g.nLeft),
      nRight: merge(g.nRight),
      a0: merge(g.across[0]),
      a1: merge(g.across[1]),
      a2: merge(g.across[2]),
      darkIn: merge(g.darkIn),
      yw: merge(g.yw),
      coping: merge(g.coping),
      frame: merge(g.frame),
      shutters: merge(g.shutters),
      iron: merge(g.iron),
      wires: merge(g.wires),
      hall: merge([...g.hallWalls, ...g.hallEnd, ...g.hallFront]),
      dado: merge(g.dado),
      room: merge(g.room),
      floors: merge(g.roomFloor),
      sill: merge(g.sill),
      drain: merge(g.drain),
    }),
    [g],
  );
  const wet = p.wet;
  const laneR = lerp(0.95, 0.32, wet);
  const stoneR = lerp(1, 0.5, wet);
  return (
    <group>
      {/* ground: the yard flagstones, the wet lane, the drain */}
      {yardT && (
        <mesh position={[0, 0.001, 3.1]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[9.6, 6.2]} />
          <M p={yardT} tint="#cdbfa8" r={stoneR} em={0.12} />
        </mesh>
      )}
      {lane && (
        <mesh position={[0, 0, DZ.LANE_Z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[60, 4.4]} />
          <M p={lane} tint={wet > 0.5 ? "#8a8c92" : "#b8b2a6"} r={laneR} em={0.1} />
        </mesh>
      )}
      <mesh position={[0, -0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[80, 60]} />
        <meshStandardMaterial color="#3a342c" roughness={1} />
      </mesh>
      {stone && (
        <mesh geometry={mm.drain} receiveShadow>
          <M p={stone} tint="#4a463e" r={0.6} em={0.05} />
        </mesh>
      )}
      {/* puddles in the lane (shine when wet) */}
      {wet > 0.05 &&
        [
          [-1.2, 7.6, 1.1, 0.5],
          [1.8, 8.9, 0.8, 0.4],
          [-4.6, 9.2, 1.3, 0.55],
          [4.9, 7.8, 0.9, 0.45],
          [0.4, 5.4, 0.7, 0.3],
        ].map(([x, z, rx, rz], i) => (
          <mesh key={i} position={[x, 0.004, z]} rotation={[-Math.PI / 2, 0, i]} scale={[rx, rz, 1]}>
            <circleGeometry args={[1, 24]} />
            <meshStandardMaterial color="#20242c" roughness={0.06} metalness={0.3} transparent opacity={0.7 * wet} />
          </mesh>
        ))}
      {/* the house */}
      {brick && (
        <mesh geometry={mm.front} castShadow receiveShadow>
          <M p={brick} tint="#d4c6ba" em={0.12} />
        </mesh>
      )}
      {dmg && (
        <mesh geometry={mm.plinth} receiveShadow>
          <M p={dmg} tint="#c9a878" em={0.12} />
        </mesh>
      )}
      {pw && (
        <mesh geometry={mm.band} castShadow receiveShadow>
          <M p={pw} tint="#e8e0d0" em={0.12} />
        </mesh>
      )}
      {wood && (
        <mesh geometry={mm.frame} castShadow>
          <M p={wood} tint="#6a4a30" em={0.1} />
        </mesh>
      )}
      {paint && (
        <mesh geometry={mm.shutters} castShadow>
          <M p={paint} tint="#9fb8d0" em={0.12} />
        </mesh>
      )}
      <mesh geometry={mm.darkIn}>
        <meshStandardMaterial color="#120e0c" roughness={1} />
      </mesh>
      <mesh geometry={mm.iron} castShadow>
        <meshStandardMaterial color="#2a2c2e" roughness={0.6} metalness={0.5} />
      </mesh>
      <mesh geometry={mm.wires}>
        <meshStandardMaterial color="#141414" roughness={0.8} />
      </mesh>
      {stone && (
        <mesh geometry={mm.sill} castShadow receiveShadow>
          <M p={stone} tint="#a89c8a" r={stoneR} em={0.1} />
        </mesh>
      )}
      <Door t={t} open={p.door} doorT={doorT} />
      {/* neighbours and the lane */}
      {blue && (
        <mesh geometry={mm.nLeft} castShadow receiveShadow>
          <M p={blue} tint="#c8d6dc" em={0.12} />
        </mesh>
      )}
      {clay && (
        <mesh geometry={mm.nRight} castShadow receiveShadow>
          <M p={clay} tint="#e8c890" em={0.12} />
        </mesh>
      )}
      {dmg && (
        <mesh geometry={mm.a0} receiveShadow>
          <M p={dmg} tint="#d8c8b0" em={0.12} />
        </mesh>
      )}
      {blue && (
        <mesh geometry={mm.a1} receiveShadow>
          <M p={blue} tint="#a8c4c0" em={0.12} />
        </mesh>
      )}
      {clay && (
        <mesh geometry={mm.a2} receiveShadow>
          <M p={clay} tint="#f0d8b8" em={0.12} />
        </mesh>
      )}
      {shut && (
        <mesh position={[-2.4, 1.3, DZ.ACROSS_Z + 0.16]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[2.4, 2.6]} />
          <M p={shut} tint="#8aa0a8" em={0.1} />
        </mesh>
      )}
      {brick && (
        <mesh geometry={mm.yw} castShadow receiveShadow>
          <M p={brick} tint="#d8b8a0" em={0.13} />
        </mesh>
      )}
      {pw && (
        <mesh geometry={mm.coping} castShadow>
          <M p={pw} tint="#cfc4b0" em={0.12} />
        </mesh>
      )}
      <Gate open={p.gate} rust={rust} />
      {/* the pole and the sodium lamp */}
      <mesh position={[DZ.POLE[0], 3.7, DZ.POLE[2]]} castShadow>
        <cylinderGeometry args={[0.085, 0.13, 7.4, 10]} />
        <meshStandardMaterial color="#8a8680" roughness={0.9} />
      </mesh>
      <mesh position={[DZ.LAMP[0], DZ.LAMP[1], DZ.LAMP[2]]}>
        <boxGeometry args={[0.42, 0.1, 0.2]} />
        <meshStandardMaterial color="#3a3c3e" roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh position={[DZ.LAMP[0], DZ.LAMP[1] - 0.07, DZ.LAMP[2]]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.34, 0.14]} />
        <meshStandardMaterial color="#ffd8a0" emissive="#ffb050" emissiveIntensity={0.1 + 4 * p.lamp} side={THREE.DoubleSide} />
      </mesh>
      <pointLight position={[DZ.LAMP[0], DZ.LAMP[1] - 0.25, DZ.LAMP[2]]} color="#ffb468" intensity={10 * p.lamp} distance={16} decay={1.6} />
      {/* inside: the passage (whitewash, blue dado, clock, shoe rack, bulb) and the upper room (warm bulb) */}
      {pw && (
        <mesh geometry={mm.hall}>
          <M p={pw} tint="#f0e2c8" em={0.16} side={THREE.DoubleSide} />
        </mesh>
      )}
      {blue && (
        <mesh geometry={mm.dado}>
          <M p={blue} tint="#8fa88a" em={0.12} />
        </mesh>
      )}
      {clay && (
        <mesh geometry={mm.room}>
          <M p={clay} tint="#e8d0a8" em={0.16} side={THREE.DoubleSide} />
        </mesh>
      )}
      {floorT && (
        <mesh geometry={mm.floors} receiveShadow>
          <M p={floorT} tint="#b8a088" em={0.1} />
        </mesh>
      )}
      {/* a cloth curtain in the doorway at the passage's end */}
      <mesh position={[0, 1.1, -4.6]}>
        <planeGeometry args={[1.1, 2.2, 12, 1]} />
        <meshStandardMaterial color="#6a2a2e" roughness={0.95} emissive="#3a1214" emissiveIntensity={0.15} />
      </mesh>
      <Clock at={DZ.CLOCK} min={p.clockMin} />
      <ShoeRack />
      <mesh position={[0, 2.92, -1.7]}>
        <sphereGeometry args={[0.06, 12, 10]} />
        <meshStandardMaterial color="#fff2d0" emissive="#ffd890" emissiveIntensity={0.2 + 3 * p.hall} />
      </mesh>
      <pointLight position={[0, 2.75, -1.7]} color="#ffc878" intensity={6 * p.hall} distance={7} decay={1.4} />
      {/* the bulb over the door, under the chajja */}
      <mesh position={[0, 2.6, 0.3]}>
        <sphereGeometry args={[0.055, 12, 10]} />
        <meshStandardMaterial color="#fff2d0" emissive="#ffd28a" emissiveIntensity={0.2 + 4 * p.porch} />
      </mesh>
      <mesh position={[0, 2.66, 0.3]}>
        <cylinderGeometry args={[0.025, 0.03, 0.06, 10]} />
        <meshStandardMaterial color="#3a3a3a" />
      </mesh>
      <pointLight position={[0, 2.5, 0.42]} color="#ffcf88" intensity={4.2 * p.porch} distance={6.5} decay={1.5} />
      {/* the same bulb's spill on the wall left of the door: the shadow is read against it */}
      <pointLight position={[DZ.SHADE[0] + 0.25, 1.05, 0.95]} color="#ffc98a" intensity={3.6 * p.porch} distance={2.8} decay={2} />
      <mesh position={[1.85, 6.15, -1.7]}>
        <sphereGeometry args={[0.06, 12, 10]} />
        <meshStandardMaterial color="#fff2d0" emissive="#ffc878" emissiveIntensity={0.2 + 3.5 * p.win} />
      </mesh>
      <pointLight position={[1.85, 5.9, -1.5]} color="#ffbf70" intensity={4.2 * p.win} distance={8} decay={1.4} />
      {/* the yard */}
      {p.bike && <Bike3D at={p.bike.at} yaw={p.bike.yaw} stand={p.bike.stand} />}
      <YardThings t={t} cloth={p.cloth ?? 0.4} />
      {/* a passing bike's light in the lane at night (not his: it never stops) */}
      {p.passX !== undefined && p.passX !== null && (
        <>
          <mesh position={[p.passX, 0.95, DZ.LANE_Z + 0.6]}>
            <sphereGeometry args={[0.07, 10, 8]} />
            <meshStandardMaterial color="#fff8e8" emissive="#fff4dc" emissiveIntensity={4} />
          </mesh>
          <pointLight position={[p.passX + 0.6, 1.0, DZ.LANE_Z + 0.4]} color="#fff4e0" intensity={22} distance={14} decay={1.5} />
        </>
      )}
      <Shade3D at={DZ.SHADE} t={t} o={p.shade} lean={p.lean ?? 0} shrink={p.shrink ?? 0} w={1.25} h={1.75} />
    </group>
  );
};

/** the double door: two leaves hinged in the frame, opening inward; iron studs, a brass ring each, a chain latch */
const Door: React.FC<{ t: number; open: number; doorT: ReturnType<typeof usePBR> }> = ({ open, doorT }) => {
  const LH = DZ.DOOR_H - DZ.SILL - 0.02;
  const leaf = useMemo(() => {
    // left leaf: hinge = the photo's left edge, meeting edge = its middle; the right leaf is mirrored, so its uv runs back
    const mk = (u0: number, du: number) => {
      const gg = new THREE.BoxGeometry(0.62, LH, 0.07);
      const uv = gg.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * du, uv.getY(i));
      return gg;
    };
    return [mk(0, 0.5), mk(1, -0.5)];
  }, [LH]);
  const studs = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    for (let r = 0; r < 6; r++) for (let c = 0; c < 3; c++) parts.push(new THREE.SphereGeometry(0.018, 8, 6).translate(0.11 + c * 0.2, 0.2 + r * 0.34, 0.04));
    return merge(parts);
  }, []);
  const a = open * 1.72;
  return (
    <group>
      {([-1, 1] as const).map((side) => (
        // both leaves swing inward (-z), into the passage
        <group key={side} position={[side * 0.62, DZ.SILL, -0.16]} rotation={[0, -side * a, 0]}>
          <group scale={[-side, 1, 1]}>
            {doorT && (
              <mesh geometry={side < 0 ? leaf[0] : leaf[1]} position={[0.31, LH / 2, 0]} castShadow receiveShadow>
                <M p={doorT} tint="#c8a888" em={0.1} />
              </mesh>
            )}
            <mesh geometry={studs}>
              <meshStandardMaterial color="#2a2622" metalness={0.6} roughness={0.5} />
            </mesh>
            <mesh position={[0.54, 0.98, 0.05]}>
              <torusGeometry args={[0.055, 0.009, 8, 20]} />
              <meshStandardMaterial color="#c8a050" metalness={0.85} roughness={0.3} />
            </mesh>
            <mesh position={[0.54, 1.04, 0.045]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.022, 0.022, 0.02, 12]} />
              <meshStandardMaterial color="#b89040" metalness={0.85} roughness={0.3} />
            </mesh>
          </group>
        </group>
      ))}
      {/* the chain latch (kundi) on the right post */}
      <mesh position={[0.6, 1.95, 0.06]}>
        <torusGeometry args={[0.04, 0.007, 6, 14]} />
        <meshStandardMaterial color="#4a4a4a" metalness={0.7} roughness={0.4} />
      </mesh>
    </group>
  );
};

/** the green iron gate: two leaves of bars with spear tips, opening inward (-z, into the yard) */
const Gate: React.FC<{ open: number; rust: ReturnType<typeof usePBR> }> = ({ open, rust }) => {
  const leafGeo = useMemo(() => {
    const parts: THREE.BufferGeometry[] = [];
    const W = 1.0;
    parts.push(wbx(W, 0.05, 0.04, W / 2, 0.12, 0, 0.6), wbx(W, 0.05, 0.04, W / 2, 1.0, 0, 0.6), wbx(W, 0.05, 0.04, W / 2, 1.72, 0, 0.6));
    parts.push(wbx(0.05, 1.68, 0.05, 0.025, 0.92, 0, 0.6), wbx(0.05, 1.68, 0.05, W - 0.025, 0.92, 0, 0.6));
    for (let i = 1; i < 9; i++) {
      const x = (i / 9) * W;
      parts.push(cyl(0.012, 0.012, 1.78, x, 0.98, 0, 6));
      parts.push(new THREE.ConeGeometry(0.026, 0.09, 6).translate(x, 1.91, 0));
    }
    for (let i = 0; i < 4; i++) parts.push(new THREE.TorusGeometry(0.1, 0.009, 6, 16).translate(0.125 + i * 0.25, 1.36, 0));
    return merge(parts);
  }, []);
  const a = open * 1.6;
  return (
    <group position={[0, 0, DZ.GATE_Z + 0.15]}>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 1.04, 0, 0]} rotation={[0, side * -a, 0]}>
          <group scale={[-side, 1, 1]}>
            <mesh geometry={leafGeo} castShadow>{rust ? <M p={rust} tint="#5f9a6c" r={0.6} em={0.12} /> : <meshStandardMaterial color="#3f7a50" />}</mesh>
          </group>
        </group>
      ))}
    </group>
  );
};

/** the wall clock on the passage's left wall, its face looking along +x; `min` = minutes past 7 */
const Clock: React.FC<{ at: V3; min: number }> = ({ at, min }) => {
  const face = clockTex();
  const hA = -(((7 + min / 60) % 12) / 12) * Math.PI * 2;
  const mA = -((min % 60) / 60) * Math.PI * 2;
  const sA = -(((min * 60) % 60) / 60) * Math.PI * 2;
  const hand = (ang: number, w: number, len: number, z: number, col: string) => (
    <group rotation={[0, 0, ang]}>
      <mesh position={[0, len / 2 - 0.015, z]}>
        <planeGeometry args={[w, len]} />
        <meshBasicMaterial color={col} />
      </mesh>
    </group>
  );
  return (
    <group position={at} rotation={[0, Math.PI / 2, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.2, 0.2, 0.05, 32]} />
        <meshStandardMaterial color="#5a3a20" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0, 0.027]}>
        <circleGeometry args={[0.18, 32]} />
        <meshStandardMaterial map={face} roughness={0.6} emissive="#ffffff" emissiveMap={face} emissiveIntensity={0.25} />
      </mesh>
      {hand(hA, 0.018, 0.11, 0.031, "#1a1208")}
      {hand(mA, 0.012, 0.155, 0.033, "#1a1208")}
      {hand(sA, 0.005, 0.165, 0.035, "#b01818")}
    </group>
  );
};

const ShoeRack: React.FC = () => (
  <group position={[1.08, 0, -1.25]}>
    {[0.12, 0.42].map((y, i) => (
      <mesh key={i} position={[0, y, 0]}>
        <boxGeometry args={[0.32, 0.03, 0.7]} />
        <meshStandardMaterial color="#6a4a30" roughness={0.8} />
      </mesh>
    ))}
    {[-0.22, 0.02, 0.24].map((z, i) => (
      <mesh key={i} position={[-0.02, 0.17 + (i % 2) * 0.3, z]}>
        <boxGeometry args={[0.26, 0.06, 0.1]} />
        <meshStandardMaterial color={["#3a2a20", "#7a5a3a", "#2a2a30"][i]} roughness={0.7} />
      </mesh>
    ))}
  </group>
);

/** pots with plants, a charpai leaning on the wall, a bucket and lota, the cloth line */
const YardThings: React.FC<{ t: number; cloth: number }> = ({ t, cloth }) => {
  const pot = useMemo(() => potGeo(0.5), []);
  const weave = weaveTex();
  return (
    <group>
      {[
        [-4.4, 1.2, 1.1],
        [-4.35, 2.3, 0.85],
        [4.4, 0.9, 1.0],
        [-0.95, 0.55, 0.7],
        [1.05, 0.55, 0.7],
      ].map(([x, z, s], i) => (
        <group key={i} position={[x, 0, z]} scale={s}>
          <mesh geometry={pot} castShadow>
            <meshStandardMaterial color={i % 2 ? "#a8553a" : "#b8683e"} roughness={0.9} />
          </mesh>
          {Array.from({ length: 7 }, (_, j) => {
            const a = (j / 7) * Math.PI * 2 + i;
            const sw = Math.sin(t * 1.3 + j + i) * 0.06;
            return (
              <mesh key={j} position={[Math.cos(a) * 0.06, 0.52, Math.sin(a) * 0.06]} rotation={[Math.cos(a) * 0.5 + sw, a, Math.sin(a) * 0.5]}>
                <planeGeometry args={[0.09, 0.42]} />
                <meshStandardMaterial color={j % 2 ? "#4e7a34" : "#3e6a2a"} side={THREE.DoubleSide} roughness={0.8} />
              </mesh>
            );
          })}
        </group>
      ))}
      {/* charpai on its side against the right wall */}
      <group position={[4.62, 0.95, 3.4]} rotation={[0, Math.PI / 2, 0.16]}>
        <mesh>
          <boxGeometry args={[1.9, 0.08, 0.06]} />
          <meshStandardMaterial color="#6a4a2c" roughness={0.8} />
        </mesh>
        <mesh position={[0, -0.84, 0]}>
          <boxGeometry args={[1.9, 0.08, 0.06]} />
          <meshStandardMaterial color="#6a4a2c" roughness={0.8} />
        </mesh>
        <mesh position={[0, -0.42, 0]}>
          <planeGeometry args={[1.8, 0.78]} />
          <meshStandardMaterial map={weave} color="#d8c8a0" side={THREE.DoubleSide} roughness={0.9} />
        </mesh>
      </group>
      {/* bucket + lota by the right wall */}
      <mesh position={[4.3, 0.17, 5.2]} castShadow>
        <cylinderGeometry args={[0.17, 0.13, 0.34, 18]} />
        <meshStandardMaterial color="#5a7a9a" roughness={0.5} metalness={0.3} />
      </mesh>
      <mesh position={[4.0, 0.1, 5.45]} castShadow>
        <sphereGeometry args={[0.1, 14, 10]} />
        <meshStandardMaterial color="#c89a50" roughness={0.35} metalness={0.7} />
      </mesh>
      {/* the cloth line across the yard, two clothes swaying */}
      <mesh position={[0, 2.18, 2.6]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.006, 0.006, 9.6, 4]} />
        <meshStandardMaterial color="#d8d0c0" />
      </mesh>
      {[
        [2.6, "#c84a4a", 0.7],
        [3.4, "#4a7ab0", 0.55],
        [-3.3, "#e8dcc0", 0.8],
      ].map(([x, col, w], i) => (
        <group key={i} position={[x as number, 2.18, 2.6]} rotation={[Math.sin(t * 1.1 + i * 2) * 0.12 * cloth, 0, 0]}>
          <mesh position={[0, -0.34, 0]}>
            <planeGeometry args={[w as number, 0.68]} />
            <meshStandardMaterial color={col as string} side={THREE.DoubleSide} roughness={0.9} />
          </mesh>
        </group>
      ))}
    </group>
  );
};
