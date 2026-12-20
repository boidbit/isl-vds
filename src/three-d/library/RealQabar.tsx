// Real-world places for `qabar-ki-pehli-raat` (Sahih al-Bukhari 1338 + Jami` at-Tirmidhi 1071; style #3 Asli Duniya 3D,
// owner 2026-12-20). Four places side by side in ONE world; the film shows one at a time (`<group visible>`):
//  YARD  (x = 0):   the graveyard in the late-afternoon sun: his father's fresh mound (wet where water was sprinkled, a
//                   rough stone at the head), old graves with stone kerbs and headstones, a dirt path to the whitewashed
//                   gate in a rough stone wall, trees, dry tufts, a far mosque dome in the haze.
//  GRAVE (x = 200): inside the grave: a narrow earth pit under a plank roof. `open` 0..1 slides the four walls out to
//                   ~30 m each way ("sattar-sattar haath") while the roof lifts and dissolves; `glow` 0..1 = the light that
//                   fills it; `cold` 0..1 = the pale light when the questioners come (never a figure: light only).
//  SHOP  (x = 400): a lane of small shops at dawn; his shop (weathered blue plaster, green board) has a painted rolling
//                   shutter (`up` 0..1) with a padlock (`lock`), shelves of jars, sacks, a counter with a brass scale.
//  ROOM  (x = 600): the family's room at night: whitewashed walls with a blue dado, a jaali window (the moon draws its
//                   lattice on the floor), a cool tube light, two charpais, abba's cap on a peg, his chappals by the door,
//                   a tin trunk, a clay pot, a wall clock.
// Same Poly Haven CC0 photo textures as the other Real* sets (usePBR, scripts/fetch-env.py). Driven by plain numbers.
import React, { useMemo } from "react";
import * as THREE from "three";
import { canvasTex, hash2, type V3 } from "./World3D";
import { Blades, FarHills, Stones, scatterPoints, usePBR } from "./RealWorld";
import { M, RealTreeSet, bx, cyl, merge, potGeo, softRect, weaveTex } from "./RealPlaces";

const cl = (k: number) => Math.max(0, Math.min(1, k));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const io = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

export const QB = {
  YARD: 0,
  GRAVE: 200,
  SHOP: 400,
  ROOM: 600,
  /** the fresh mound (long along x). The yard set is drawn turned half round (rotation y = pi): in WORLD space the
   * gate is at z = -15.5 and the boy kneels on the +z side of the mound, facing it */
  MOUND: [0, 0, 0] as V3,
  BOY: [-0.14, 0, -0.86] as V3,
  GATE_Z: 15.5,
  /** grave pit (inner half sizes) and how far the walls go */
  PIT_X: 1.2,
  PIT_Z: 0.56,
  PIT_H: 2.0,
  OPEN: 30,
  /** shop: opening centred on x = 400, front plane z = 0 (the lane is +z) */
  SHOP_W: 2.4,
  SHOP_H: 2.3,
  /** room: inner half sizes */
  ROOM_X: 2.3,
  ROOM_Z: 1.8,
  ROOM_H: 3.0,
  BED_H: 0.5,
  /** the boy's charpai (long along x) and nani's (long along z) */
  BED_BOY: [599.45, 0, -1.12] as V3,
  BED_NANI: [598.22, 0, 0.78] as V3,
  CAP: [601.3, 1.62, -1.7] as V3,
  DOOR: [602.3, 0, 0.25] as V3,
};

// ------------------------------------------------------------------ YARD: the graveyard
const OLD: [number, number, number][] = [
  // x, z, age (0 neat .. 1 sunken, the headstone leaning)
  [-3.3, 0.15, 0.2],
  [3.5, -0.15, 0.55],
  [-2.9, 2.9, 0.6],
  [3.0, 3.1, 0.3],
  [-5.8, 3.0, 0.85],
  [6.1, 2.7, 0.4],
  [-3.2, 5.8, 0.3],
  [3.4, 6.0, 0.7],
  [-6.3, 6.1, 0.5],
  [6.5, 5.8, 0.2],
  [-3.0, 8.9, 0.9],
  [3.2, 9.2, 0.4],
  [-6.1, 9.4, 0.3],
  [6.7, 9.0, 0.6],
  [-3.4, 12.1, 0.5],
  [3.6, 12.3, 0.8],
  [-3.1, -3.2, 0.4],
  [3.0, -3.4, 0.6],
  [-6.0, -0.6, 0.7],
  [6.4, -3.0, 0.3],
];
const nearGrave = (x: number, z: number) => OLD.some(([gx, gz]) => Math.abs(x - gx) < 1.2 && Math.abs(z - gz) < 0.62);
const onPath = (x: number, z: number) => Math.abs(x) < 1.05 && z > 0.9;
const nearMound = (x: number, z: number) => Math.abs(x) < 1.7 && Math.abs(z) < 1.25;

/** the fresh heap: long, rounded, lumpy; darker along the ridge where water was sprinkled (vertex colour) */
const moundGeo = () => {
  const g = new THREE.PlaneGeometry(2.7, 1.3, 64, 30);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  const col: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    const ex = Math.min(1, Math.abs(x) / 1.24);
    const ez = Math.min(1, Math.abs(z) / 0.58);
    const body = Math.pow(Math.max(0, 1 - Math.pow(ex, 4)), 0.5) * Math.pow(Math.max(0, 1 - ez * ez), 0.7);
    const lump = (0.022 * Math.sin(x * 9.1 + z * 4.3) * Math.sin(z * 13.7 - x * 3.1) + 0.012 * Math.sin(x * 23 + z * 17)) * body;
    p.setY(i, 0.36 * body + lump - 0.025);
    uv.setXY(i, x / 0.85 + 0.3, z / 0.85 + 0.1);
    const ridge = Math.exp(-Math.pow(z / 0.2, 2)) * (1 - Math.pow(ex, 3));
    const wet = 1 - 0.3 * ridge * (0.75 + 0.25 * Math.sin(x * 5.3));
    col.push(wet, wet * 0.98, wet * 0.96);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
};

/** loose clods around (and on) the fresh heap */
const Clods: React.FC<{ c: V3; n: number }> = ({ c, n }) => {
  const mesh = useMemo(() => {
    const geo = new THREE.DodecahedronGeometry(1, 0);
    const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 1 }), n);
    const o = new THREE.Object3D();
    const col = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const a = hash2(i, 61) * Math.PI * 2;
      const ring = hash2(i, 62);
      const x = Math.cos(a) * (1.18 + ring * 0.5);
      const z = Math.sin(a) * (0.5 + ring * 0.42);
      const s = 0.025 + hash2(i, 63) * 0.05;
      o.position.set(c[0] + x, s * 0.4, c[2] + z);
      o.rotation.set(hash2(i, 64) * 6, hash2(i, 65) * 6, 0);
      o.scale.set(s, s * 0.75, s);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, col.set(i % 3 === 0 ? "#5a3e2a" : i % 3 === 1 ? "#73513a" : "#4a3222"));
    }
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }, [c, n]);
  return <primitive object={mesh} />;
};

export const QabristanSet: React.FC<{ t: number }> = ({ t }) => {
  const ground = usePBR("brown_mud_leaves_01", [600 / 3.2, 600 / 3.2]);
  const soil = usePBR("excavated_soil_wall", [1, 1]);
  const rock = usePBR("rustic_stone_wall", [1, 1]);
  const dry = usePBR("dry_ground_01", [1, 1]);
  const path = usePBR("stony_dirt_path", [1, 22 / 1.7]);
  const lime = usePBR("damaged_plaster", [1, 1]);
  const soft = softRect();
  const mound = useMemo(() => moundGeo(), []);
  const g = useMemo(() => {
    const kerb: THREE.BufferGeometry[] = [];
    const fill: THREE.BufferGeometry[] = [];
    OLD.forEach(([x, z, age], i) => {
      const sink = age * 0.07;
      // stone kerb (a piece missing on the oldest ones)
      kerb.push(bx(2.05, 0.2, 0.13, x, 0.1, z - 0.44, 0.9, { seed: 100 + i }));
      if (age < 0.8) kerb.push(bx(2.05, 0.2, 0.13, x, 0.1, z + 0.44, 0.9, { seed: 140 + i }));
      else kerb.push(bx(1.2, 0.17, 0.13, x - 0.4, 0.085, z + 0.44, 0.9, { seed: 140 + i, rz: 0.04 }));
      kerb.push(bx(0.13, 0.2, 1.0, x - 0.96, 0.1, z, 0.9, { seed: 180 + i }));
      kerb.push(bx(0.13, 0.2, 1.0, x + 0.96, 0.1, z, 0.9, { seed: 220 + i }));
      // headstone at the head (-x), older ones lean
      const hh = 0.5 + hash2(i, 7) * 0.28;
      kerb.push(bx(0.1, hh, 0.46 + hash2(i, 9) * 0.12, x - 1.06, hh / 2 - 0.02, z, 0.7, { seed: 260 + i, rz: (hash2(i, 11) - 0.5) * 0.5 * age, rx: (hash2(i, 13) - 0.5) * 0.25 * age }));
      // the earth inside, sunken with age
      fill.push(bx(1.8, 0.16, 0.76, x, 0.1 - sink, z, 1.3, { seed: 300 + i }));
    });
    // the rough stone at the head of the fresh grave
    const head = new THREE.DodecahedronGeometry(1, 1);
    const hp = head.attributes.position;
    for (let i = 0; i < hp.count; i++) {
      const k = 0.85 + hash2(hp.getX(i) * 5 + 2, hp.getY(i) * 7 + hp.getZ(i) * 3) * 0.3;
      hp.setXYZ(i, hp.getX(i) * k, hp.getY(i) * k, hp.getZ(i) * k);
    }
    head.scale(0.11, 0.22, 0.16).rotateZ(-0.12).translate(-1.36, 0.16, 0.02);
    head.computeVertexNormals();
    // boundary wall (rough stone) with a plastered coping; the gate gap on the south side
    const wall: THREE.BufferGeometry[] = [];
    const cope: THREE.BufferGeometry[] = [];
    const W = 22;
    const N = -12;
    const S = QB.GATE_Z;
    for (const [x0, x1] of [[-W, -1.9], [1.9, W]]) {
      wall.push(bx(x1 - x0, 1.6, 0.45, (x0 + x1) / 2, 0.8, S, 1.6, { seed: 400 + x0 }));
      cope.push(bx(x1 - x0, 0.12, 0.6, (x0 + x1) / 2, 1.66, S, 1.4, { seed: 410 + x0 }));
    }
    wall.push(bx(2 * W, 1.6, 0.45, 0, 0.8, N, 1.6, { seed: 420 }));
    cope.push(bx(2 * W, 0.12, 0.6, 0, 1.66, N, 1.4, { seed: 421 }));
    for (const s of [-1, 1]) {
      wall.push(bx(0.45, 1.6, S - N, s * W, 0.8, (S + N) / 2, 1.6, { seed: 430 + s }));
      cope.push(bx(0.6, 0.12, S - N, s * W, 1.66, (S + N) / 2, 1.4, { seed: 440 + s }));
      // whitewashed gate pillars with a small dome
      cope.push(bx(0.62, 2.5, 0.62, s * 1.6, 1.25, S, 1.2, { seed: 450 + s }));
      cope.push(bx(0.78, 0.14, 0.78, s * 1.6, 2.55, S, 1.2, { seed: 452 + s }));
      cope.push(new THREE.SphereGeometry(0.3, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(s * 1.6, 2.62, S));
    }
    cope.push(bx(3.84, 0.3, 0.5, 0, 2.78, S, 1.2, { seed: 460 }));
    return { kerb: merge(kerb), fill: merge(fill), wall: merge(wall), cope: merge(cope), head };
  }, []);
  const tufts = useMemo(() => scatterPoints(950, [-21, 21, -11.4, 15], (x, z) => onPath(x, z) || nearMound(x, z) || nearGrave(x, z), 71), []);
  const outside = useMemo(() => scatterPoints(500, [-30, 30, 16.2, 34], (x) => Math.abs(x) < 1.4, 72), []);
  const trees = useMemo(
    () => [
      { x: -7.6, z: 7.4, s: 1.55, r: 0.4, g: 0 },
      { x: 8.6, z: 4.4, s: 1.4, r: 2.1, g: 1 },
      { x: -9.6, z: -2.6, s: 1.6, r: 1.2, g: 2 },
      { x: 10.6, z: 12.2, s: 1.45, r: 3.0, g: 0 },
      { x: -12, z: 23, s: 2.0, r: 0.8, g: 1 },
      { x: 5, z: 27, s: 2.2, r: 1.7, g: 2 },
      { x: 17, z: 21, s: 1.9, r: 2.6, g: 0 },
      { x: -26, z: 6, s: 2.1, r: 0.2, g: 2 },
      { x: 26, z: 2, s: 2.0, r: 1.1, g: 1 },
      { x: -5, z: -18, s: 2.0, r: 2.2, g: 0 },
      { x: 12, z: -20, s: 2.2, r: 0.6, g: 2 },
    ],
    [],
  );
  if (!ground || !soil || !rock || !dry || !path || !lime) return null;
  return (
    <group rotation={[0, Math.PI, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[600, 600]} />
        <meshStandardMaterial map={ground.map} normalMap={ground.normalMap} roughnessMap={ground.roughnessMap} color={new THREE.Color(1.25, 1.12, 0.98)} roughness={1} emissive="#ffffff" emissiveMap={ground.map} emissiveIntensity={0.12} />
      </mesh>
      {/* the dirt path to the gate (and on outside it) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 8.4 + 3]} receiveShadow>
        <planeGeometry args={[1.9, 22]} />
        <meshStandardMaterial map={path.map} normalMap={path.normalMap} roughnessMap={path.roughnessMap} color={new THREE.Color(1.35, 1.22, 1.05)} roughness={1} alphaMap={soft} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-1} />
      </mesh>
      {/* the fresh mound */}
      <mesh geometry={mound} castShadow receiveShadow>
        <meshStandardMaterial map={soil.map} normalMap={soil.normalMap} roughnessMap={soil.roughnessMap} vertexColors color={new THREE.Color(1.34, 1.16, 0.98)} roughness={0.95} emissive="#ffffff" emissiveMap={soil.map} emissiveIntensity={0.17} />
      </mesh>
      <Clods c={QB.MOUND} n={70} />
      <mesh geometry={g.kerb} castShadow receiveShadow>
        <M p={rock} tint={new THREE.Color(1.25, 1.18, 1.08)} ns={1.3} em={0.14} />
      </mesh>
      <mesh geometry={g.head} castShadow receiveShadow>
        <M p={rock} tint={new THREE.Color(1.1, 1.04, 0.96)} ns={1.3} em={0.14} />
      </mesh>
      <mesh geometry={g.fill} receiveShadow>
        <M p={dry} tint={new THREE.Color(1.05, 0.92, 0.78)} ns={1.1} em={0.12} />
      </mesh>
      <mesh geometry={g.wall} castShadow receiveShadow>
        <M p={rock} tint={new THREE.Color(1.15, 1.08, 1.0)} ns={1.4} em={0.14} />
      </mesh>
      <mesh geometry={g.cope} castShadow receiveShadow>
        <M p={lime} tint={new THREE.Color(1.45, 1.42, 1.36)} ns={1.0} em={0.16} />
      </mesh>
      <Blades pts={tufts} t={t} base="#4f5a26" tip="#c8b56c" w={0.04} wind={0.7} seed={3} />
      <Blades pts={outside} t={t} base="#55622a" tip="#cbbf74" w={0.045} wind={0.8} seed={4} />
      <Stones n={140} box={[-20, 20, -11, 15]} avoid={(x, z) => onPath(x, z) || nearMound(x, z) || nearGrave(x, z)} />
      <RealTreeSet t={t} spots={trees} cards={0.9} />
      {/* a mosque far beyond the wall, in the haze (no shadows) */}
      <group position={[-17, 0, 48]}>
        <mesh position={[0, 2.6, 0]}>
          <boxGeometry args={[9, 5.2, 7]} />
          <meshStandardMaterial color="#efe8dc" roughness={1} />
        </mesh>
        <mesh position={[0, 5.2, 0]}>
          <sphereGeometry args={[2.7, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#f4efe6" roughness={0.9} />
        </mesh>
        <mesh position={[5.2, 7, -1.5]}>
          <cylinderGeometry args={[0.45, 0.6, 14, 12]} />
          <meshStandardMaterial color="#ece4d6" roughness={1} />
        </mesh>
        <mesh position={[5.2, 11.4, -1.5]}>
          <cylinderGeometry args={[0.85, 0.85, 0.3, 14]} />
          <meshStandardMaterial color="#e2d8c6" roughness={1} />
        </mesh>
        <mesh position={[5.2, 14.2, -1.5]}>
          <sphereGeometry args={[0.6, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#f4efe6" roughness={0.9} />
        </mesh>
      </group>
      <FarHills z={230} spread={300} />
    </group>
  );
};

// ------------------------------------------------------------------ GRAVE: the pit that widens and fills with light
export const QabarSet: React.FC<{ t: number; open: number; glow: number; cold: number }> = ({ t, open, glow, cold }) => {
  const x0 = QB.GRAVE;
  const soilW = usePBR("excavated_soil_wall", [1, 1]);
  const soilF = usePBR("excavated_soil_wall", [70 / 1.5, 70 / 1.5], 0.7);
  const plank = usePBR("old_planks_02", [1, 1]);
  const geo = useMemo(
    () => ({
      wallX: bx(0.6, 9, 64, 0, 4.5, 0, 1.5, { seed: 3 }),
      wallZ: bx(64, 9, 0.6, 0, 4.5, 0, 1.5, { seed: 5 }),
      roof: merge(Array.from({ length: 11 }, (_, i) => bx(0.235, 0.06, 1.8, -1.3 + i * 0.26, 0, 0, 1.0, { seed: 30 + i, rz: (hash2(i, 3) - 0.5) * 0.03 }))),
      roots: merge(
        Array.from({ length: 9 }, (_, i) => {
          const side = i % 2 ? 1 : -1;
          return cyl(0.008, 0.016, 0.3 + hash2(i, 4) * 0.4, -1.0 + i * 0.25, 1.6 - hash2(i, 5) * 0.3, side * (QB.PIT_Z - 0.01), 5, { rz: (hash2(i, 6) - 0.5) * 0.5, rx: side * 0.2 });
        }),
      ),
    }),
    [],
  );
  if (!soilW || !soilF || !plank) return null;
  const e = io(cl(open));
  const hx = QB.PIT_X + 0.3 + e * QB.OPEN;
  const hz = QB.PIT_Z + 0.3 + e * QB.OPEN;
  const roofK = cl(open * 2.2);
  const roofY = QB.PIT_H + 0.03 + io(roofK) * 6;
  const em = lerp(0.05, 0.85, glow) + 0.08 * cold;
  const tint = new THREE.Color(1.0, 0.92, 0.84).lerp(new THREE.Color(0.86, 0.92, 1.12), cold * (1 - glow)).lerp(new THREE.Color(1.6, 1.42, 1.06), glow);
  return (
    <group position={[x0, 0, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[70, 70]} />
        <meshStandardMaterial map={soilF.map} normalMap={soilF.normalMap} roughnessMap={soilF.roughnessMap} color={tint.clone().multiplyScalar(0.92)} roughness={1} emissive="#ffffff" emissiveMap={soilF.map} emissiveIntensity={em} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={`x${s}`} geometry={geo.wallX} position={[s * hx, 0, 0]} castShadow receiveShadow>
          <M p={soilW} tint={tint} ns={1.5} em={em} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={`z${s}`} geometry={geo.wallZ} position={[0, 0, s * hz]} castShadow receiveShadow>
          <M p={soilW} tint={tint} ns={1.5} em={em} />
        </mesh>
      ))}
      {roofK < 1 && (
        <mesh geometry={geo.roof} position={[0, roofY, 0]} castShadow>
          <meshStandardMaterial map={plank.map} normalMap={plank.normalMap} roughnessMap={plank.roughnessMap} color={tint.clone().multiplyScalar(0.8)} roughness={1} emissive="#ffffff" emissiveMap={plank.map} emissiveIntensity={em * 0.8} transparent opacity={1 - roofK} depthWrite={roofK < 0.05} />
        </mesh>
      )}
      {e < 0.2 && (
        <mesh geometry={geo.roots} castShadow>
          <meshStandardMaterial color="#3a2a1c" roughness={1} />
        </mesh>
      )}
    </group>
  );
};

// ------------------------------------------------------------------ SHOP: the lane of shops at dawn
type Unit = { cx: number; wall: 0 | 1 | 2 | 3; tint: [number, number, number]; board: string; shutter: "his" | "rust"; floors: number };
const UNITS: Unit[] = [
  { cx: 391, wall: 1, tint: [1.4, 1.3, 1.12], board: "#c23a2e", shutter: "rust", floors: 2 },
  { cx: 394, wall: 2, tint: [1.25, 1.3, 1.05], board: "#e0b02a", shutter: "rust", floors: 1 },
  { cx: 397, wall: 3, tint: [1.45, 1.22, 1.0], board: "#2a6ab8", shutter: "rust", floors: 2 },
  { cx: 400, wall: 0, tint: [1.12, 1.16, 1.2], board: "#1f8a4c", shutter: "his", floors: 2 },
  { cx: 403, wall: 1, tint: [1.42, 1.18, 1.18], board: "#7a3a9a", shutter: "rust", floors: 2 },
  { cx: 406, wall: 2, tint: [1.3, 1.25, 1.0], board: "#d8602a", shutter: "rust", floors: 1 },
  { cx: 409, wall: 3, tint: [1.2, 1.3, 1.25], board: "#2a8a8a", shutter: "rust", floors: 2 },
];
const goodsColors = ["#e8b830", "#c8321e", "#f2ece0", "#6a9a3a", "#8a5a2a", "#e07a2a", "#f4d878"];

export const DukaanSet: React.FC<{ t: number; up: number; lock: number; lit: number }> = ({ t, up, lock, lit }) => {
  const blue = usePBR("blue_plaster_weathered", [1, 1]);
  const dmg = usePBR("damaged_plaster", [1, 1]);
  const pw = usePBR("plastered_wall_04", [1, 1]);
  const clay = usePBR("clay_plaster", [1, 1]);
  const lane = usePBR("stony_dirt_path", [60 / 2.4, 30 / 2.4]);
  const shut = usePBR("painted_metal_shutter", [1, 1]);
  const rust = usePBR("rusty_metal_shutter", [1, 1]);
  const wood = usePBR("wood_planks_dirt", [1, 1]);
  const floorT = usePBR("clay_floor_001", [1, 1]);
  const g = useMemo(() => {
    const walls: THREE.BufferGeometry[][] = [[], [], [], []];
    const conc: THREE.BufferGeometry[] = [];
    const rusty: THREE.BufferGeometry[] = [];
    const dark: THREE.BufferGeometry[] = [];
    const wd: THREE.BufferGeometry[] = [];
    const roll: THREE.BufferGeometry[] = [];
    for (const u of UNITS) {
      const W = walls[u.wall];
      const cx = u.cx;
      // ground floor: piers + lintel
      W.push(bx(0.3, 3.4, 0.3, cx - 1.35, 1.7, -0.15, 1.6, { seed: cx }));
      W.push(bx(0.3, 3.4, 0.3, cx + 1.35, 1.7, -0.15, 1.6, { seed: cx + 1 }));
      W.push(bx(2.4, 1.1, 0.3, cx, 2.85, -0.15, 1.6, { seed: cx + 2 }));
      // slab band
      conc.push(bx(3.06, 0.16, 0.55, cx, 3.46, -0.02, 1.4, { seed: cx + 3 }));
      if (u.floors > 1) {
        W.push(bx(0.9, 3.0, 0.3, cx - 1.05, 4.9, -0.15, 1.6, { seed: cx + 4 }));
        W.push(bx(0.9, 3.0, 0.3, cx + 1.05, 4.9, -0.15, 1.6, { seed: cx + 5 }));
        W.push(bx(1.2, 1.15, 0.3, cx, 3.975, -0.15, 1.6, { seed: cx + 6 }));
        W.push(bx(1.2, 0.55, 0.3, cx, 6.125, -0.15, 1.6, { seed: cx + 7 }));
        W.push(bx(3.0, 0.55, 0.26, cx, 6.67, -0.13, 1.6, { seed: cx + 8 }));
        dark.push(bx(1.2, 1.3, 0.05, cx, 5.2, -0.26));
        // window frame + bars + half-open wooden shutters
        wd.push(bx(1.3, 0.08, 0.1, cx, 5.87, -0.08, 0.6));
        wd.push(bx(1.3, 0.08, 0.1, cx, 4.53, -0.08, 0.6));
        for (let b = 0; b < 4; b++) wd.push(cyl(0.012, 0.012, 1.3, cx - 0.45 + b * 0.3, 5.2, -0.12, 5));
        wd.push(bx(0.55, 1.25, 0.04, cx - 0.86, 5.2, 0.12, 0.7, { ry: -0.9, seed: cx + 9 }));
        wd.push(bx(0.55, 1.25, 0.04, cx + 0.86, 5.2, 0.12, 0.7, { ry: 0.9, seed: cx + 10 }));
      } else {
        W.push(bx(3.0, 0.5, 0.26, cx, 3.75, -0.13, 1.6, { seed: cx + 11 }));
      }
      // roll housing on the facade
      roll.push(cyl(0.16, 0.16, 2.5, cx, 2.47, 0.1, 14, { rz: Math.PI / 2 }));
      // the back box of the shop (dark); his is built apart
      if (u.shutter === "rust") {
        rusty.push(bx(2.4, 2.3, 0.05, cx, 1.15, -0.12, 2.4, { seed: cx + 12 }));
        dark.push(bx(2.4, 2.3, 0.1, cx, 1.15, -2.2));
      }
      // the step in front
      conc.push(bx(3.0, 0.12, 0.5, cx, 0.06, 0.25, 1.4, { seed: cx + 13 }));
    }
    // his shop inside: floor, back + side walls, ceiling, shelves, a counter
    const ins: THREE.BufferGeometry[] = [];
    ins.push(bx(2.4, 2.3, 0.1, 400, 1.15, -2.95, 1.6, { seed: 1 }));
    ins.push(bx(0.1, 2.3, 2.7, 398.75, 1.15, -1.6, 1.6, { seed: 2 }));
    ins.push(bx(0.1, 2.3, 2.7, 401.25, 1.15, -1.6, 1.6, { seed: 3 }));
    ins.push(bx(2.4, 0.1, 2.7, 400, 2.35, -1.6, 1.6, { seed: 4 }));
    const fl = [bx(2.4, 0.04, 2.7, 400, 0.02, -1.6, 1.4, { seed: 5 })];
    for (const y of [0.85, 1.32, 1.8]) wd.push(bx(2.2, 0.04, 0.36, 400, y, -2.72, 0.8, { seed: Math.round(y * 10) }));
    for (const x of [398.95, 401.05]) wd.push(bx(0.05, 1.9, 0.36, x, 1.3, -2.72, 0.8));
    wd.push(bx(0.55, 0.92, 1.5, 400.88, 0.46, -1.25, 0.8, { seed: 9 }));
    wd.push(bx(0.65, 0.04, 1.6, 400.88, 0.94, -1.25, 0.8, { seed: 10 }));
    // the lane: an open plot opposite (low wall), an electric pole with wires
    const far: THREE.BufferGeometry[] = [];
    far.push(bx(40, 1.3, 0.35, 400, 0.65, 8.4, 1.6, { seed: 21 }));
    for (let i = 0; i < 7; i++) {
      const w = 4.5 + hash2(i, 2) * 2.5;
      const h = 4.5 + hash2(i, 3) * 3.5;
      far.push(bx(w, h, 4, 384 + i * 5.6, h / 2, 28 + hash2(i, 4) * 4, 2, { seed: 30 + i }));
    }
    conc.push(cyl(0.11, 0.15, 8.6, 404.6, 4.3, 1.5, 10));
    conc.push(bx(1.4, 0.1, 0.1, 404.6, 8.0, 1.5, 1));
    return {
      walls: walls.map((w) => merge(w)),
      conc: merge(conc),
      rusty: merge(rusty),
      dark: merge(dark),
      wd: merge(wd),
      roll: merge(roll),
      ins: merge(ins),
      fl: merge(fl),
      far: merge(far),
    };
  }, []);
  // goods on the shelves (glass jars of dal, rice, chilli…), sacks in front, a brass scale on the counter
  const goods = useMemo(() => {
    const byCol = goodsColors.map(() => [] as THREE.BufferGeometry[]);
    let k = 0;
    for (const y of [0.87, 1.34, 1.82])
      for (let i = 0; i < 9; i++) {
        const c = Math.floor(hash2(k++, 3) * goodsColors.length);
        const box = hash2(k, 5) > 0.6;
        byCol[c].push(box ? bx(0.16, 0.2 + hash2(k, 6) * 0.1, 0.14, 399.08 + i * 0.23, y + 0.12, -2.72, 0.5) : cyl(0.07, 0.07, 0.2, 399.08 + i * 0.23, y + 0.12, -2.72, 12));
      }
    return byCol.map((a) => (a.length ? merge(a) : null));
  }, []);
  const wires = useMemo(() => {
    const out: THREE.BufferGeometry[] = [];
    const ends: [V3, V3][] = [
      [[404.0, 7.95, 1.5], [396, 6.0, 0.05]],
      [[405.2, 7.95, 1.5], [412, 6.2, 0.05]],
      [[404.2, 7.9, 1.5], [398, 7.5, 8.4]],
      [[405.0, 7.9, 1.5], [418, 7.2, 3]],
    ];
    for (const [a, b] of ends) {
      const mid: V3 = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 0.7, (a[2] + b[2]) / 2];
      const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(...a), new THREE.Vector3(...mid), new THREE.Vector3(...b)]);
      out.push(new THREE.TubeGeometry(curve, 24, 0.012, 4, false));
    }
    return merge(out);
  }, []);
  const trees = useMemo(
    () => [
      { x: 392, z: 11, s: 1.5, r: 0.3, g: 0 },
      { x: 401, z: 12.5, s: 1.7, r: 1.4, g: 1 },
      { x: 409, z: 10.5, s: 1.4, r: 2.4, g: 2 },
      { x: 386, z: 14, s: 1.9, r: 0.9, g: 1 },
      { x: 415, z: 14, s: 1.8, r: 2.0, g: 0 },
    ],
    [],
  );
  const plot = useMemo(() => scatterPoints(420, [384, 416, 8.8, 22], undefined, 81), []);
  if (!blue || !dmg || !pw || !clay || !lane || !shut || !rust || !wood || !floorT) return null;
  const WT = [blue, dmg, pw, clay];
  const hs = QB.SHOP_H * (1 - cl(up));
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[400, 0, 12]} receiveShadow>
        <planeGeometry args={[60, 30]} />
        <meshStandardMaterial map={lane.map} normalMap={lane.normalMap} roughnessMap={lane.roughnessMap} color={new THREE.Color(1.2, 1.1, 0.98)} roughness={1} emissive="#ffffff" emissiveMap={lane.map} emissiveIntensity={0.12} />
      </mesh>
      {g.walls.map((geo, i) => (
        <mesh key={i} geometry={geo} castShadow receiveShadow>
          <M p={WT[i]} tint={i === 0 ? new THREE.Color(1.05, 1.15, 1.25) : new THREE.Color(...UNITS.find((u) => u.wall === i)!.tint)} ns={1.3} em={0.18} />
        </mesh>
      ))}
      <mesh geometry={g.conc} castShadow receiveShadow>
        <M p={pw} tint={new THREE.Color(1.05, 1.02, 0.98)} ns={1.0} em={0.15} />
      </mesh>
      <mesh geometry={g.rusty} castShadow receiveShadow>
        <M p={rust} tint={new THREE.Color(1.15, 1.05, 0.95)} ns={1.2} em={0.16} />
      </mesh>
      <mesh geometry={g.roll} castShadow>
        <meshStandardMaterial color="#5d6a6e" roughness={0.6} metalness={0.3} />
      </mesh>
      <mesh geometry={g.dark}>
        <meshStandardMaterial color="#141210" roughness={1} />
      </mesh>
      <mesh geometry={g.wd} castShadow receiveShadow>
        <M p={wood} tint={new THREE.Color(1.1, 0.95, 0.82)} ns={1.1} em={0.16} />
      </mesh>
      {/* sign boards, plain colour (no lettering) */}
      {UNITS.map((u) => (
        <group key={u.cx} position={[u.cx, 3.0, 0.06]}>
          <mesh castShadow>
            <boxGeometry args={[2.8, 0.58, 0.05]} />
            <meshStandardMaterial color={u.board} roughness={0.7} emissive={u.board} emissiveIntensity={0.12} />
          </mesh>
          <mesh position={[0, 0, 0.03]}>
            <boxGeometry args={[2.62, 0.42, 0.01]} />
            <meshStandardMaterial color={new THREE.Color(u.board).lerp(new THREE.Color("#ffffff"), 0.25)} roughness={0.8} />
          </mesh>
        </group>
      ))}
      {/* his shop inside */}
      <mesh geometry={g.ins} receiveShadow castShadow>
        <M p={clay} tint={new THREE.Color(1.55, 1.42, 1.2)} ns={1.0} em={0.12 + 0.2 * lit} />
      </mesh>
      <mesh geometry={g.fl} receiveShadow>
        <M p={floorT} tint={new THREE.Color(1.3, 1.18, 1.0)} ns={1.0} em={0.12 + 0.15 * lit} />
      </mesh>
      {goods.map((geo, i) =>
        geo ? (
          <mesh key={i} geometry={geo} castShadow receiveShadow>
            <meshStandardMaterial color={goodsColors[i]} roughness={0.45} emissive={goodsColors[i]} emissiveIntensity={0.08 + 0.15 * lit} />
          </mesh>
        ) : null,
      )}
      {[0, 1, 2].map((i) => (
        <group key={i} position={[399.1 + i * 0.5, 0, -0.75 - (i % 2) * 0.25]}>
          <mesh position={[0, 0.27, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.2, 0.24, 0.54, 14]} />
            <meshStandardMaterial color="#b89a64" roughness={1} />
          </mesh>
          <mesh position={[0, 0.55, 0]}>
            <cylinderGeometry args={[0.19, 0.2, 0.04, 14]} />
            <meshStandardMaterial color={goodsColors[i * 2]} roughness={1} />
          </mesh>
        </group>
      ))}
      {/* brass scale on the counter */}
      <group position={[400.88, 0.96, -1.05]}>
        <mesh position={[0, 0.3, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 0.6, 6]} />
          <meshStandardMaterial color="#c89a3a" metalness={0.7} roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.58, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.01, 0.01, 0.5, 6]} />
          <meshStandardMaterial color="#c89a3a" metalness={0.7} roughness={0.35} />
        </mesh>
        {[-0.22, 0.22].map((z) => (
          <mesh key={z} position={[0, 0.12, z]}>
            <cylinderGeometry args={[0.1, 0.06, 0.04, 16]} />
            <meshStandardMaterial color="#d8aa48" metalness={0.75} roughness={0.3} />
          </mesh>
        ))}
      </group>
      {/* the bulb */}
      <mesh position={[400, 2.08, -1.5]}>
        <sphereGeometry args={[0.05, 12, 8]} />
        <meshStandardMaterial color="#fff2c8" emissive="#ffd88a" emissiveIntensity={0.2 + 3 * lit} />
      </mesh>
      {/* HIS shutter: rolls up into the housing; the padlock hangs at the bottom */}
      {hs > 0.02 && (
        <mesh position={[400, QB.SHOP_H - hs / 2, -0.12]} castShadow receiveShadow>
          <boxGeometry args={[2.4, hs, 0.05]} />
          <M p={shut} tint={new THREE.Color(0.78, 1.12, 1.02)} ns={1.3} em={0.16} />
        </mesh>
      )}
      {lock > 0 && hs > 2.1 && (
        <group position={[400, 0.16, -0.06]}>
          <mesh castShadow>
            <boxGeometry args={[0.1, 0.085, 0.035]} />
            <meshStandardMaterial color="#b88a2e" metalness={0.7} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.06 + (1 - lock) * 0.03, 0]}>
            <torusGeometry args={[0.03, 0.007, 6, 14, Math.PI]} />
            <meshStandardMaterial color="#c8ccd0" metalness={0.8} roughness={0.3} />
          </mesh>
        </group>
      )}
      <mesh geometry={wires}>
        <meshStandardMaterial color="#1a1a1a" roughness={0.8} />
      </mesh>
      <mesh geometry={g.far} receiveShadow>
        <M p={dmg} tint={new THREE.Color(1.35, 1.2, 1.05)} ns={1.0} em={0.22} />
      </mesh>
      <RealTreeSet t={t} spots={trees} cards={0.8} />
      <Blades pts={plot} t={t} base="#4f5a26" tip="#c8b56c" w={0.04} wind={0.6} seed={9} />
    </>
  );
};

// ------------------------------------------------------------------ ROOM: the family's room at night
const rugTex = () =>
  canvasTex(256, 256, (c) => {
    const cols = ["#7a2430", "#d8a03a", "#2a4a7a", "#e8dcc4", "#7a2430", "#3a7a5a"];
    for (let i = 0; i < 16; i++) {
      c.fillStyle = cols[i % cols.length];
      c.fillRect(0, i * 16, 256, 16);
    }
    c.fillStyle = "rgba(255,255,255,0.18)";
    for (let i = 0; i < 64; i++) c.fillRect((i * 37) % 256, (i * 53) % 256, 6, 3);
  }, [1, 1]);
const quiltTex = () =>
  canvasTex(256, 256, (c) => {
    c.fillStyle = "#b8262e";
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = "#f2b83a";
    for (let y = 8; y < 256; y += 32) for (let x = 8 + ((y / 32) % 2) * 16; x < 256; x += 32) {
      c.beginPath();
      c.arc(x, y, 5, 0, Math.PI * 2);
      c.fill();
    }
    c.strokeStyle = "#2a5a3a";
    c.lineWidth = 10;
    c.strokeRect(5, 5, 246, 246);
  }, [1, 1]);

export const KamraSet: React.FC<{ t: number; tube: number; capCol: string }> = ({ t, tube, capCol }) => {
  const x0 = QB.ROOM;
  const lime = usePBR("plastered_wall_04", [1, 1]);
  const dado = usePBR("blue_plaster_weathered", [1, 1]);
  const floorT = usePBR("clay_floor_001", [1, 1]);
  const plank = usePBR("old_planks_02", [1, 1]);
  const wood = usePBR("wood_planks_dirt", [1, 1]);
  const metal = usePBR("painted_metal_shutter", [1, 1]);
  const jac = usePBR("quatrefoil_jacquard_fabric", [2, 1]);
  const weave = weaveTex();
  const rug = useMemo(() => rugTex(), []);
  const quilt = useMemo(() => quiltTex(), []);
  const pot = useMemo(() => potGeo(0.5).translate(x0 + 1.95, 0.32, 1.35), [x0]);
  const g = useMemo(() => {
    const X = QB.ROOM_X;
    const Z = QB.ROOM_Z;
    const H = QB.ROOM_H;
    const walls: THREE.BufferGeometry[] = [];
    const blue: THREE.BufferGeometry[] = [];
    const wd: THREE.BufferGeometry[] = [];
    const beams: THREE.BufferGeometry[] = [];
    // back + front walls
    walls.push(bx(2 * X + 0.6, H, 0.3, x0, H / 2, -Z - 0.15, 1.8, { seed: 1 }));
    walls.push(bx(2 * X + 0.6, H, 0.3, x0, H / 2, Z + 0.15, 1.8, { seed: 2 }));
    // left wall with the jaali window opening (z -1.0 .. 0.0, y 1.2 .. 2.2)
    const LX = x0 - X - 0.15;
    walls.push(bx(0.3, H, Z - 0.0, LX, H / 2, Z / 2, 1.8, { seed: 3 }));
    walls.push(bx(0.3, H, Z - 1.0, LX, H / 2, (-Z - 1.0) / 2, 1.8, { seed: 4 }));
    walls.push(bx(0.3, 1.2, 1.0, LX, 0.6, -0.5, 1.8, { seed: 5 }));
    walls.push(bx(0.3, H - 2.2, 1.0, LX, (H + 2.2) / 2, -0.5, 1.8, { seed: 6 }));
    // the jaali: a lattice of thin wooden bars
    for (let i = 1; i < 7; i++) wd.push(bx(0.06, 1.0, 0.035, LX, 1.7, -1.0 + i * (1.0 / 7), 0.5));
    for (let i = 1; i < 7; i++) wd.push(bx(0.06, 0.035, 1.0, LX, 1.2 + i * (1.0 / 7), -0.5, 0.5));
    wd.push(bx(0.34, 0.08, 1.1, LX, 1.17, -0.5, 0.6));
    // right wall with the door (z -0.3 .. 0.8, h 2.1)
    const RX = x0 + X + 0.15;
    walls.push(bx(0.3, H, Z - 0.8, RX, H / 2, (Z + 0.8) / 2, 1.8, { seed: 7 }));
    walls.push(bx(0.3, H, Z - 0.3, RX, H / 2, (-Z - 0.3) / 2, 1.8, { seed: 8 }));
    walls.push(bx(0.3, H - 2.1, 1.1, RX, (H + 2.1) / 2, 0.25, 1.8, { seed: 9 }));
    // two door leaves, closed (a hair of moonlight between them is drawn apart)
    wd.push(bx(0.06, 2.1, 0.54, RX - 0.02, 1.05, -0.03, 0.9, { seed: 10 }));
    wd.push(bx(0.06, 2.1, 0.54, RX - 0.02, 1.05, 0.53, 0.9, { seed: 11 }));
    // ceiling with beams
    walls.push(bx(2 * X + 0.6, 0.12, 2 * Z + 0.6, x0, H + 0.06, 0, 1.8, { seed: 12 }));
    for (let i = 0; i < 6; i++) beams.push(bx(0.16, 0.18, 2 * Z, x0 - X + 0.35 + i * 0.8, H - 0.09, 0, 1.0, { seed: 20 + i }));
    // blue dado (lower metre) on all walls
    blue.push(bx(2 * X, 1.0, 0.02, x0, 0.5, -Z + 0.01, 1.4, { seed: 30 }));
    blue.push(bx(2 * X, 1.0, 0.02, x0, 0.5, Z - 0.01, 1.4, { seed: 31 }));
    blue.push(bx(0.02, 1.0, Z, x0 - X + 0.01, 0.5, Z / 2, 1.4, { seed: 32 }));
    blue.push(bx(0.02, 1.0, Z - 1.0, x0 - X + 0.01, 0.5, (-Z - 1.0) / 2, 1.4, { seed: 33 }));
    blue.push(bx(0.02, 1.0, 1.0, x0 - X + 0.01, 0.5, -0.5, 1.4, { seed: 34 }));
    blue.push(bx(0.02, 1.0, Z - 0.8, x0 + X - 0.01, 0.5, (Z + 0.8) / 2, 1.4, { seed: 35 }));
    blue.push(bx(0.02, 1.0, Z - 0.3, x0 + X - 0.01, 0.5, (-Z - 0.3) / 2, 1.4, { seed: 36 }));
    // charpais: frame + turned legs
    const bed = (c: V3, alongZ: boolean) => {
      const L = 1.9;
      const B = 0.95;
      const [lx, lz] = alongZ ? [B, L] : [L, B];
      const y = QB.BED_H - 0.04;
      for (const s of [-1, 1]) {
        wd.push(alongZ ? bx(0.07, 0.07, lz, c[0] + (s * lx) / 2, y, c[2], 0.6) : bx(lx, 0.07, 0.07, c[0], y, c[2] + (s * lz) / 2, 0.6));
        wd.push(alongZ ? bx(lx, 0.07, 0.07, c[0], y, c[2] + (s * lz) / 2, 0.6) : bx(0.07, 0.07, lz, c[0] + (s * lx) / 2, y, c[2], 0.6));
      }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) wd.push(cyl(0.04, 0.032, y + 0.03, c[0] + (sx * (lx - 0.06)) / 2, (y + 0.03) / 2, c[2] + (sz * (lz - 0.06)) / 2, 8));
    };
    bed(QB.BED_BOY, false);
    bed(QB.BED_NANI, true);
    // pegs: abba's cap hangs on the second one
    for (const dx of [-0.35, 0]) wd.push(cyl(0.018, 0.018, 0.16, QB.CAP[0] + dx, QB.CAP[1] + 0.12, -Z + 0.08, 6, { rx: Math.PI / 2 }));
    // a wooden stand for the pot, a shelf
    wd.push(bx(0.5, 0.3, 0.5, x0 + 1.95, 0.15, 1.35, 0.6, { seed: 40 }));
    wd.push(bx(0.9, 0.04, 0.25, x0 + 0.6, 1.95, -Z + 0.13, 0.6, { seed: 41 }));
    return { walls: merge(walls), blue: merge(blue), wd: merge(wd), beams: merge(beams) };
  }, [x0]);
  if (!lime || !dado || !floorT || !plank || !wood || !metal || !jac) return null;
  const tubeOn = 0.25 + 0.75 * tube;
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x0, 0.002, 0]} receiveShadow>
        <planeGeometry args={[2 * QB.ROOM_X, 2 * QB.ROOM_Z]} />
        <M p={floorT} tint={new THREE.Color(1.2, 1.1, 0.95)} ns={1.0} em={0.1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x0 + 0.55, 0.008, 0.45]} receiveShadow>
        <planeGeometry args={[1.9, 1.3]} />
        <meshStandardMaterial map={rug} roughness={1} />
      </mesh>
      <mesh geometry={g.walls} castShadow receiveShadow>
        <M p={lime} tint={new THREE.Color(1.5, 1.48, 1.42)} ns={1.0} em={0.12} />
      </mesh>
      <mesh geometry={g.blue} receiveShadow>
        <M p={dado} tint={new THREE.Color(0.9, 1.1, 1.2)} ns={1.0} em={0.12} />
      </mesh>
      <mesh geometry={g.wd} castShadow receiveShadow>
        <M p={wood} tint={new THREE.Color(1.0, 0.86, 0.72)} ns={1.1} em={0.12} />
      </mesh>
      <mesh geometry={g.beams} castShadow receiveShadow>
        <M p={plank} tint={new THREE.Color(0.95, 0.82, 0.7)} ns={1.1} em={0.1} />
      </mesh>
      {/* woven charpai tops; a pillow + folded quilt on the boy's, a rolled bedding on nani's */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[QB.BED_BOY[0], QB.BED_H, QB.BED_BOY[2]]} receiveShadow>
        <planeGeometry args={[1.84, 0.9]} />
        <meshStandardMaterial map={weave} roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, Math.PI / 2]} position={[QB.BED_NANI[0], QB.BED_H, QB.BED_NANI[2]]} receiveShadow>
        <planeGeometry args={[1.84, 0.9]} />
        <meshStandardMaterial map={weave} roughness={1} />
      </mesh>
      <mesh position={[QB.BED_BOY[0] - 0.7, QB.BED_H + 0.06, QB.BED_BOY[2]]} castShadow receiveShadow>
        <boxGeometry args={[0.34, 0.12, 0.6]} />
        <meshStandardMaterial color="#efe8da" roughness={1} />
      </mesh>
      <mesh position={[QB.BED_BOY[0] + 0.72, QB.BED_H + 0.08, QB.BED_BOY[2]]} castShadow receiveShadow>
        <boxGeometry args={[0.4, 0.16, 0.86]} />
        <meshStandardMaterial map={quilt} roughness={1} />
      </mesh>
      <mesh position={[QB.BED_NANI[0], QB.BED_H + 0.1, QB.BED_NANI[2] + 0.75]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
        <cylinderGeometry args={[0.14, 0.14, 0.86, 14]} />
        <meshStandardMaterial map={quilt} roughness={1} />
      </mesh>
      {/* abba's embroidered cap on the peg */}
      <group position={QB.CAP} rotation={[0.25, 0, 0.12]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.096, 0.1, 0.11, 20, 1, true]} />
          <meshStandardMaterial map={jac.map} normalMap={jac.normalMap} color={capCol} roughness={0.9} side={THREE.DoubleSide} emissive={capCol} emissiveIntensity={0.1} />
        </mesh>
        <mesh position={[0, 0.056, 0]}>
          <cylinderGeometry args={[0.096, 0.096, 0.012, 20]} />
          <meshStandardMaterial map={jac.map} color={capCol} roughness={0.9} emissive={capCol} emissiveIntensity={0.1} />
        </mesh>
      </group>
      {/* his chappals by the door */}
      {[-0.08, 0.08].map((dz, i) => (
        <mesh key={i} position={[QB.DOOR[0] - 0.45 + i * 0.05, 0.012, QB.DOOR[2] + dz]} rotation={[0, 0.2 - i * 0.35, 0]} castShadow>
          <boxGeometry args={[0.27, 0.022, 0.1]} />
          <meshStandardMaterial color="#5a3420" roughness={0.8} />
        </mesh>
      ))}
      {/* tin trunk */}
      <mesh position={[x0 + 1.5, 0.23, -1.45]} castShadow receiveShadow>
        <boxGeometry args={[0.8, 0.46, 0.5]} />
        <M p={metal} tint={new THREE.Color(0.5, 0.95, 0.85)} ns={1.0} em={0.12} />
      </mesh>
      <mesh geometry={pot} castShadow receiveShadow>
        <meshStandardMaterial color="#b9693a" roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      {/* the wall clock: ten to three */}
      <group position={[x0 + 0.6, 2.42, -QB.ROOM_Z + 0.03]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.17, 0.17, 0.04, 28]} />
          <meshStandardMaterial color="#7a2a2a" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0, 0.022]}>
          <circleGeometry args={[0.145, 28]} />
          <meshStandardMaterial color="#f4f0e4" roughness={0.8} emissive="#f4f0e4" emissiveIntensity={0.15} />
        </mesh>
        <mesh position={[0.045, 0.012, 0.03]} rotation={[0, 0, -1.31]}>
          <boxGeometry args={[0.1, 0.012, 0.005]} />
          <meshStandardMaterial color="#1a1a1a" />
        </mesh>
        <mesh position={[-0.05, 0.03, 0.032]} rotation={[0, 0, 2.62]}>
          <boxGeometry args={[0.12, 0.008, 0.005]} />
          <meshStandardMaterial color="#1a1a1a" />
        </mesh>
      </group>
      {/* the tube light over the boy's bed */}
      <group position={[x0 - 0.55, 2.5, -QB.ROOM_Z + 0.06]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.018, 0.018, 1.1, 8]} />
          <meshStandardMaterial color="#ffffff" emissive="#e8f2ff" emissiveIntensity={0.6 + 2.6 * tubeOn} />
        </mesh>
        <mesh position={[0, 0, -0.025]}>
          <boxGeometry args={[1.2, 0.05, 0.03]} />
          <meshStandardMaterial color="#d8d8d0" roughness={0.6} />
        </mesh>
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[QB.ROOM + QB.ROOM_X - 0.32, 0.006, 0.25]}>
        <planeGeometry args={[0.55, 1.05]} />
        <meshBasicMaterial color="#8fb0ff" transparent opacity={0.22} alphaMap={softRect()} depthWrite={false} />
      </mesh>
      {/* moonlight through the crack of the door: a faint blue hairline */}
      <mesh position={[QB.ROOM + QB.ROOM_X - 0.058, 1.02, 0.25]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[0.008, 1.95]} />
        <meshBasicMaterial color="#a8c0ff" transparent opacity={0.55} />
      </mesh>
    </>
  );
};
