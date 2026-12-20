// Real-world places for `aadha-seb-real` (owner, 2026-12-17, after the orchard was approved): the country road with palms,
// fields and trees (journey), the owner's mud house + yard at dusk and dawn, and the lamp-lit hujra. Same positions and sizes as the
// old Orchard3D places (SEB constants) so every approved camera and puppet stays where it is; only the SKIN is new: photo PBR
// textures (Poly Haven CC0, scripts/fetch-env.py) with per-face UV scale, lathe-turned pots and a real clay diya, instanced trees
// and grass, a woven charpai, a jacquard curtain. One draw call per material, no per-part meshes.
import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { hash2, type V3 } from "./World3D";
import { Blades, FieldBed, Palm3D, Stones, scatterPoints, usePBR, wheatPoints, type PBR } from "./RealWorld";
import { Fruit, LeafCards, makeTree, placeMat } from "./RealOrchard";
import { SEB, carpetTex, curtainTex } from "./Orchard3D";

const cl = (k: number) => Math.max(0, Math.min(1, k));
const lc = (a: string, b: string, k: number) => new THREE.Color(a).lerp(new THREE.Color(b), cl(k));

// ------------------------------------------------------------------ geometry helpers (all indexed, all with uv)
type Rot = { rx?: number; ry?: number; rz?: number };
const rotate = (g: THREE.BufferGeometry, o: Rot) => {
  if (o.rx || o.ry || o.rz) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0)));
  return g;
};
/** A box whose uv is scaled per face so one texture tile = `tile` metres, with a random offset per box. */
export const bx = (w: number, h: number, d: number, x: number, y: number, z: number, tile = 2, o: Rot & { seed?: number } = {}) => {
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
export const cyl = (rt: number, rb: number, h: number, x: number, y: number, z: number, seg = 10, o: Rot = {}) => {
  const g = new THREE.CylinderGeometry(rt, rb, h, seg);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * Math.max(0.3, h / 0.5));
  rotate(g, o).translate(x, y, z);
  return g;
};
export const merge = (parts: THREE.BufferGeometry[]) => mergeGeometries(parts, false)!;

/** A pot turned on a lathe (matka): profile in units of `s` metres. */
export const potGeo = (s: number) => {
  const prof: [number, number][] = [[0, 0], [0.16, 0.01], [0.28, 0.1], [0.33, 0.26], [0.29, 0.42], [0.17, 0.53], [0.14, 0.62], [0.19, 0.67], [0.2, 0.7], [0.15, 0.7], [0.12, 0.62]];
  return new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r * s, y * s)), 20);
};

// `em` = a little self-light in the albedo colour, so shaded faces (long dawn shadows, a night yard) never go black
export const M: React.FC<{ p: PBR; tint?: THREE.ColorRepresentation; ns?: number; r?: number; side?: THREE.Side; em?: number }> = ({ p, tint = "#ffffff", ns = 1, r = 1, side, em = 0.2 }) => (
  <meshStandardMaterial map={p.map} normalMap={p.normalMap} normalScale={new THREE.Vector2(ns, ns)} roughnessMap={p.roughnessMap} color={tint} roughness={r} side={side} emissive="#ffffff" emissiveMap={p.map} emissiveIntensity={em} />
);

// soft rounded rectangle alpha so a patch of yard dirt melts into the grass
let softRectCache: THREE.CanvasTexture | null = null;
export const softRect = () => {
  if (softRectCache) return softRectCache;
  const cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  const c = cv.getContext("2d")!;
  c.fillStyle = "#000";
  c.fillRect(0, 0, 128, 128);
  c.filter = "blur(9px)";
  c.fillStyle = "#fff";
  c.fillRect(18, 18, 92, 92);
  softRectCache = new THREE.CanvasTexture(cv);
  return softRectCache;
};

let weaveCache: THREE.CanvasTexture | null = null;
export const weaveTex = () => {
  if (weaveCache) return weaveCache;
  const cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  const c = cv.getContext("2d")!;
  c.fillStyle = "#6b5a40";
  c.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 16; j++) {
      const over = (i + j) % 2 === 0;
      c.fillStyle = over ? "#d6c196" : "#b9a37a";
      if (over) c.fillRect(j * 8 + 0.5, i * 8 + 1.5, 7, 5);
      else c.fillRect(j * 8 + 1.5, i * 8 + 0.5, 5, 7);
    }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(9, 5);
  t.anisotropy = 8;
  weaveCache = t;
  return t;
};

let sootCache: THREE.CanvasTexture | null = null;
const sootTex = () => {
  if (sootCache) return sootCache;
  const cv = document.createElement("canvas");
  cv.width = cv.height = 64;
  const c = cv.getContext("2d")!;
  const g = c.createRadialGradient(32, 40, 2, 32, 32, 30);
  g.addColorStop(0, "rgba(20,12,8,0.75)");
  g.addColorStop(1, "rgba(20,12,8,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  sootCache = new THREE.CanvasTexture(cv);
  return sootCache;
};

// ------------------------------------------------------------------ trees (shared by road, yard)
type Spot = { x: number; z: number; s: number; r: number; g: number };
export const RealTreeSet: React.FC<{ t: number; spots: Spot[]; apples?: boolean; ripe?: number; cardScale?: number; cards?: number }> = ({ t, spots, apples = false, ripe = 0.85, cardScale = 1, cards = 1 }) => {
  const bark = usePBR("bark_brown_02", [1, 1]);
  const trees = useMemo(() => [makeTree(21, Math.round(330 * cards), apples ? 26 : 0), makeTree(22, Math.round(300 * cards), apples ? 22 : 0), makeTree(23, Math.round(340 * cards), apples ? 30 : 0)], [apples, cards]);
  const { cardMats, fruit } = useMemo(() => {
    const cardMats: THREE.Matrix4[] = [];
    const fruit: { m: THREE.Matrix4; ripe: number }[] = [];
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    spots.forEach((pl, ti) => {
      const tr = trees[pl.g % 3];
      const cos = Math.cos(pl.r);
      const sin = Math.sin(pl.r);
      tr.cards.forEach((c, i) => {
        const x = pl.x + (c[0] * cos + c[2] * sin) * pl.s;
        const z = pl.z + (-c[0] * sin + c[2] * cos) * pl.s;
        e.set((hash2(ti + 40, i + 1) - 0.5) * 2.4, hash2(ti + 40, i + 2) * 6.28, (hash2(ti + 40, i + 3) - 0.5) * 2.4);
        q.setFromEuler(e);
        const sc = (0.62 + hash2(ti + 40, i + 4) * 0.5) * pl.s * cardScale;
        cardMats.push(new THREE.Matrix4().compose(new THREE.Vector3(x, c[1] * pl.s, z), q, new THREE.Vector3(sc, sc, sc)));
      });
      if (apples)
        tr.apples.forEach((a, i) => {
          const x = pl.x + (a.p[0] * cos + a.p[2] * sin) * pl.s;
          const z = pl.z + (-a.p[0] * sin + a.p[2] * cos) * pl.s;
          fruit.push({ m: placeMat(x, a.p[1] * pl.s, z, pl.s, i), ripe: a.ripe > ripe ? 0.95 : a.ripe * 0.8 });
        });
    });
    return { cardMats, fruit };
  }, [spots, trees, apples, ripe, cardScale]);
  if (!bark) return null;
  return (
    <>
      {spots.map((pl, i) => (
        <mesh key={i} geometry={trees[pl.g % 3].wood} position={[pl.x, 0, pl.z]} scale={pl.s} rotation={[0, pl.r, 0]} castShadow receiveShadow>
          <meshStandardMaterial map={bark.map} normalMap={bark.normalMap} roughnessMap={bark.roughnessMap} color={new THREE.Color(1.35, 1.25, 1.1)} roughness={1} />
        </mesh>
      ))}
      <LeafCards mats={cardMats} t={t} />
      {apples && <Fruit items={fruit} />}
    </>
  );
};

// ------------------------------------------------------------------ the road (journey): palms, trees, fields, verge, stones
const ROAD_PALMS: { x: number; z: number; h: number; lean: [number, number]; yaw: number }[] = [
  { x: 46, z: -10.5, h: 7.4, lean: [0.9, 0.2], yaw: 0.4 },
  { x: 53, z: 12.5, h: 8.6, lean: [-0.8, 0.5], yaw: 2.1 },
  { x: 59.5, z: -12.5, h: 6.6, lean: [0.5, -0.3], yaw: 1.2 },
  { x: 99, z: 13.5, h: 8.2, lean: [0.7, -0.4], yaw: 0.2 },
  { x: 106, z: -11.5, h: 7.0, lean: [-0.6, 0.3], yaw: 3.0 },
  { x: 112.5, z: 11.5, h: 9.0, lean: [0.8, 0.4], yaw: 1.8 },
  { x: 119, z: -13.5, h: 7.6, lean: [-0.9, -0.2], yaw: 2.6 },
  { x: 125, z: 12.8, h: 6.8, lean: [0.5, 0.5], yaw: 0.9 },
];

export const RealRoadside: React.FC<{ t: number }> = ({ t }) => {
  const spots = useMemo(() => {
    const o: Spot[] = [];
    for (let i = 0; i < 16; i++) {
      const x = 42 + i * 5.2 + hash2(i, 51) * 2.2;
      if (x > 62 && x < 90) continue;
      o.push({ x, z: (hash2(i, 52) < 0.5 ? -8 : 9.5) + (hash2(i, 52) < 0.5 ? -1 : 1) * hash2(i, 53) * 5, s: 1.05 + hash2(i, 54) * 0.6, r: hash2(i, 55) * 6, g: i % 3 });
    }
    return o;
  }, []);
  const wheatA = useMemo(() => wheatPoints([44, 60, 5.5, 14], 0.6, 0.11, 0.5), []);
  const wheatB = useMemo(() => wheatPoints([97, 124, 5.5, 14], 0.6, 0.11, 0.5), []);
  const verge = useMemo(() => scatterPoints(700, [40, 150, 2.1, 5.2], (x) => x > 62 && x < 90, 21).concat(scatterPoints(500, [40, 150, -2.8, -1.75], undefined, 22)), []);
  return (
    <>
      <RealTreeSet t={t} spots={spots} cardScale={1.1} />
      {ROAD_PALMS.map((p, i) => (
        <Palm3D key={i} t={t} at={[p.x, 0, p.z]} h={p.h} lean={p.lean} yaw={p.yaw} seed={30 + i} fronds={15} />
      ))}
      <FieldBed box={[44, 60, 5.5, 14]} rowGap={0.6} />
      <Blades pts={wheatA} t={t} base="#344f17" tip="#b4bf52" w={0.05} wind={1} seed={3} />
      <FieldBed box={[97, 124, 5.5, 14]} rowGap={0.6} />
      <Blades pts={wheatB} t={t} base="#3b5419" tip="#c2c25a" w={0.05} wind={1} seed={4} />
      <Blades pts={verge} t={t} base="#6d7a34" tip="#c3c070" w={0.03} wind={0.8} seed={8} />
      <Stones n={90} box={[40, 150, -3, 6]} />
    </>
  );
};

// ------------------------------------------------------------------ the owner's house + yard (dusk, lantern; dawn)
export const RealHouse: React.FC<{ t: number; lit: number; em?: number }> = ({ t, lit, em = 0.2 }) => {
  const [hx, , hz] = SEB.HOUSE;
  const clay = usePBR("clay_plaster", [1, 1]);
  const mud = usePBR("clay_floor_001", [1, 1]);
  const wood = usePBR("wood_planks_dirt", [1, 1]);
  const dirt = usePBR("raked_dirt", [27 / 3.2, 18 / 3.2]);
  const pots = useMemo(() => [potGeo(0.62).translate(hx - 3.2, 0.42, hz + 3.5), potGeo(0.5).translate(hx + 3.05, 0.42, hz + 3.45)], [hx, hz]);
  const weave = weaveTex();
  const soft = softRect();
  const g = useMemo(() => {
    const plaster: THREE.BufferGeometry[] = [];
    const mudp: THREE.BufferGeometry[] = [];
    const wd: THREE.BufferGeometry[] = [];
    // body + parapet (plaster), flat roof slab + dado + platform (mud)
    plaster.push(bx(8.2, 3.1, 4.5, hx, 1.55, hz - 0.15, 2.4, { seed: 1 }));
    plaster.push(bx(8.4, 0.3, 0.22, hx, 3.4, hz + 2.2, 2, { seed: 2 }));
    plaster.push(bx(8.4, 0.3, 0.22, hx, 3.4, hz - 2.6, 2, { seed: 3 }));
    for (const s of [-1, 1]) plaster.push(bx(0.22, 0.3, 4.8, hx + s * 4.1, 3.4, hz - 0.2, 2, { seed: 4 + s }));
    mudp.push(bx(8.4, 0.32, 5.0, hx, 3.1, hz - 0.2, 2.4, { seed: 7 }));
    mudp.push(bx(8.4, 0.2, 2.2, hx, 3.02, hz + 3.0, 2.4, { seed: 8 }));
    mudp.push(bx(8.34, 0.55, 4.6, hx, 0.275, hz - 0.15, 2.2, { seed: 9 }));
    mudp.push(bx(8.4, 0.42, 1.9, hx, 0.21, hz + 3.0, 2.2, { seed: 10 }));
    // verandah posts + beam + rafters, door, lintel, studs, windows with shutters, roof beam ends
    for (const dx of [-3.6, 3.6]) wd.push(cyl(0.1, 0.12, 2.5, hx + dx, 1.67, hz + 3.75, 8));
    wd.push(bx(8.2, 0.24, 0.26, hx, 2.9, hz + 3.75, 1.2, { seed: 11 }));
    for (let i = 0; i < 9; i++) wd.push(bx(0.12, 0.14, 1.85, hx - 3.84 + i * 0.96, 2.9, hz + 2.95, 1.2, { seed: 20 + i }));
    for (let i = 0; i < 9; i++) wd.push(cyl(0.09, 0.09, 0.5, hx - 4 + i * 1, 3.1, hz + 2.55, 6, { rx: Math.PI / 2 }));
    wd.push(bx(1.3, 2.25, 0.16, hx, 1.55, hz + 2.12, 1.1, { seed: 30 }));
    wd.push(bx(1.8, 0.22, 0.24, hx, 2.78, hz + 2.12, 1.1, { seed: 31 }));
    for (const [dx, dy] of [[-0.3, 2.1], [0.3, 2.1], [-0.3, 1.2], [0.3, 1.2]]) wd.push(bx(0.46, 0.7, 0.06, hx + dx, dy, hz + 2.22, 0.8, { seed: 32 + dx * 3 + dy }));
    for (const dx of [-2.7, 2.7]) {
      wd.push(bx(1.1, 1.2, 0.1, hx + dx, 1.9, hz + 2.14, 1.1, { seed: 40 }));
      wd.push(bx(0.42, 0.95, 0.05, hx + dx - 0.52, 1.9, hz + 2.3, 0.8, { ry: -0.9, seed: 41 }));
      wd.push(bx(0.42, 0.95, 0.05, hx + dx + 0.52, 1.9, hz + 2.3, 0.8, { ry: 0.9, seed: 42 }));
      wd.push(bx(0.04, 0.96, 0.04, hx + dx, 1.9, hz + 2.22, 0.6, { seed: 43 }));
      wd.push(bx(0.76, 0.04, 0.04, hx + dx, 1.9, hz + 2.22, 0.6, { seed: 44 }));
      wd.push(bx(0.76, 0.05, 0.05, hx + dx, 1.43, hz + 2.22, 0.6, { seed: 45 }));
    }
    // charpai: frame + 4 turned legs (the woven top is a separate plane)
    const cx = SEB.OWNER_SEAT[0];
    const cz = SEB.OWNER_SEAT[2];
    for (const sz of [-0.55, 0.55]) wd.push(bx(2.05, 0.08, 0.08, cx, 0.8, cz + sz, 0.6, { seed: 50 }));
    for (const sx of [-1.0, 1.0]) wd.push(bx(0.08, 0.08, 1.18, cx + sx, 0.8, cz, 0.6, { seed: 51 }));
    for (const sx of [-0.98, 0.98]) for (const sz of [-0.53, 0.53]) wd.push(cyl(0.045, 0.035, 0.4, cx + sx, 0.61, cz + sz, 8));
    // firewood on the platform
    for (let i = 0; i < 12; i++) wd.push(cyl(0.07, 0.07, 1.1, hx + 3.5, 0.5 + Math.floor(i / 4) * 0.13, hz + 2.7 + (i % 4) * 0.15 + (Math.floor(i / 4) % 2) * 0.07, 6, { rz: Math.PI / 2 + (hash2(i, 5) - 0.5) * 0.12 }));
    // yard walls: low plastered walls with a rounded top
    const wall: THREE.BufferGeometry[] = [];
    for (const side of [-1, 1]) {
      wall.push(bx(10.4, 1.15, 0.5, hx + side * 8.8, 0.575, hz + 9.0, 2, { seed: 60 + side }));
      wall.push(bx(10.4, 0.16, 0.66, hx + side * 8.8, 1.2, hz + 9.0, 2, { seed: 62 + side }));
      wall.push(bx(0.5, 1.1, 11.8, hx + side * 14, 0.55, hz + 3.3, 2, { seed: 64 + side }));
      wall.push(bx(0.66, 0.16, 11.8, hx + side * 14, 1.15, hz + 3.3, 2, { seed: 66 + side }));
      wd.push(bx(0.42, 1.9, 0.42, hx + side * 2.9, 0.95, hz + 9.0, 1.1, { seed: 68 + side }));
    }
    return { plaster: merge(plaster), mud: merge(mudp), wood: merge(wd), wall: merge(wall) };
  }, [hx, hz]);
  const yardTufts = useMemo(() => scatterPoints(260, [hx - 18, hx + 18, hz + 9.4, hz + 14], undefined, 31).concat(scatterPoints(120, [hx - 15, hx - 13.4, hz - 3, hz + 9], undefined, 32), scatterPoints(120, [hx + 13.4, hx + 15, hz - 3, hz + 9], undefined, 33), scatterPoints(160, [hx - 5, hx + 5, hz - 7, hz - 2.6], undefined, 34)), [hx, hz]);
  const treeSpots = useMemo<Spot[]>(() => [{ x: hx + 8.5, z: hz + 1.5, s: 1.35, r: 0.4, g: 0 }, { x: hx - 9, z: hz + 5, s: 1.35, r: 2.1, g: 1 }], [hx, hz]);
  const farTrees = useMemo<Spot[]>(() => {
    const o: Spot[] = [];
    for (let i = 0; i < 46; i++) {
      const side = i % 3; // 0,1: behind the house, 2: far in front
      const x = hx - 70 + hash2(i, 91) * 150;
      const z = side < 2 ? hz - 28 - hash2(i, 92) * 80 : hz + 34 + hash2(i, 93) * 70;
      o.push({ x, z, s: 2.0 + hash2(i, 94) * 1.3, r: hash2(i, 95) * 6, g: i % 3 });
    }
    return o;
  }, [hx, hz]);
  const glow = lit;
  const lanternPos: V3 = [hx - 1.2, 2.55, hz + 3.72];
  if (!clay || !mud || !wood || !dirt) return null;
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[hx, 0.018, hz + 4]} receiveShadow>
        <planeGeometry args={[29, 20]} />
        <meshStandardMaterial map={dirt.map} normalMap={dirt.normalMap} roughnessMap={dirt.roughnessMap} color={new THREE.Color(1.55, 1.4, 1.15)} roughness={1} alphaMap={soft} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-1} />
      </mesh>
      <mesh geometry={g.plaster} castShadow receiveShadow>
        <M p={clay} tint={new THREE.Color(1.75, 1.66, 1.5)} ns={1.3} em={em} />
      </mesh>
      <mesh geometry={g.mud} castShadow receiveShadow>
        <M p={mud} tint={new THREE.Color(1.6, 1.48, 1.3)} ns={1.4} em={em} />
      </mesh>
      <mesh geometry={g.wall} castShadow receiveShadow>
        <M p={clay} tint={new THREE.Color(1.7, 1.6, 1.42)} ns={1.3} em={em} />
      </mesh>
      <mesh geometry={g.wood} castShadow receiveShadow>
        <M p={wood} tint={new THREE.Color(1.05, 0.9, 0.78)} ns={1.2} em={em} />
      </mesh>
      {/* woven charpai top */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[SEB.OWNER_SEAT[0], 0.838, SEB.OWNER_SEAT[2]]} receiveShadow>
        <planeGeometry args={[1.98, 1.1]} />
        <meshStandardMaterial map={weave} roughness={1} />
      </mesh>
      {/* clay pots on the platform */}
      {pots.map((p, i) => (
        <mesh key={i} geometry={p} castShadow receiveShadow>
          <meshStandardMaterial color="#b9693a" roughness={0.85} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {/* window glass + glow */}
      {[-2.7, 2.7].map((dx) => (
        <mesh key={dx} position={[hx + dx, 1.9, hz + 2.2]}>
          <planeGeometry args={[0.74, 0.94]} />
          <meshBasicMaterial color={lc("#1a2230", "#ffc070", glow)} toneMapped={false} />
        </mesh>
      ))}
      {/* the hanging lantern: chain, cap, cage posts, glowing glass, base */}
      <group position={lanternPos}>
        <mesh position={[0, 0.2, 0]}>
          <cylinderGeometry args={[0.008, 0.008, 0.3, 4]} />
          <meshStandardMaterial color="#2a2018" />
        </mesh>
        <mesh position={[0, 0.17, 0]}>
          <coneGeometry args={[0.13, 0.1, 8]} />
          <meshStandardMaterial color="#3a2a18" roughness={0.6} metalness={0.4} />
        </mesh>
        <mesh>
          <cylinderGeometry args={[0.095, 0.11, 0.26, 10]} />
          <meshBasicMaterial color={lc("#403020", "#ffd486", glow)} toneMapped={false} />
        </mesh>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[Math.cos((i * Math.PI) / 2 + 0.78) * 0.105, 0, Math.sin((i * Math.PI) / 2 + 0.78) * 0.105]}>
            <cylinderGeometry args={[0.008, 0.008, 0.27, 4]} />
            <meshStandardMaterial color="#2a1c10" />
          </mesh>
        ))}
        <mesh position={[0, -0.14, 0]}>
          <cylinderGeometry args={[0.115, 0.1, 0.03, 10]} />
          <meshStandardMaterial color="#3a2a18" roughness={0.6} metalness={0.4} />
        </mesh>
        <pointLight color="#ffb060" intensity={3.2 * glow * (0.92 + 0.08 * Math.sin(t * 9))} distance={11} decay={2} />
      </group>
      <pointLight position={[hx + 1.5, 2.4, hz + 4]} color="#ffb870" intensity={2.0 * glow} distance={9} decay={2} />
      <RealTreeSet t={t} spots={treeSpots} apples cardScale={1.15} />
      <RealTreeSet t={t} spots={farTrees} cardScale={1.5} cards={0.28} />
      <Blades pts={yardTufts} t={t} base="#5b6c2c" tip="#b9bd62" w={0.035} wind={0.8} seed={9} />
    </>
  );
};

// ------------------------------------------------------------------ the hujra: lamp-lit room with real diya, jacquard curtain, carpet
const Curtain: React.FC<{ t: number; part: number; p: PBR; x: number; z: number }> = ({ t, part, p, x, z }) => {
  const geo = useMemo(() => new THREE.PlaneGeometry(1.2, 2.2, 24, 8), []);
  const ct = useMemo(() => curtainTex(), []); // crimson cloth with the gold border and diamonds; the weave comes from the jacquard normal map
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const base = useMemo(() => Float32Array.from(pos.array as Float32Array), [pos]);
  for (let i = 0; i < pos.count; i++) {
    const bxx = base[i * 3];
    const by = base[i * 3 + 1];
    const gather = part * (bxx + 0.6) * 0.88;
    pos.setX(i, bxx - gather);
    pos.setZ(i, 0.06 * Math.sin(bxx * 22 + t * 0.9) * (1 - part * 0.5) + 0.04 * Math.sin(by * 2.4 + t * 1.3) * (0.4 + part) + part * 0.1 * Math.sin((bxx + 0.6) * 14));
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return (
    <mesh geometry={geo} position={[x, 1.15, z]} castShadow>
      <meshStandardMaterial map={ct} normalMap={p.normalMap} normalScale={new THREE.Vector2(0.9, 0.9)} roughnessMap={p.roughnessMap} roughness={0.9} side={THREE.DoubleSide} />
    </mesh>
  );
};

/** A real clay diya: lathe-turned bowl with a pinched spout, oil, cotton wick and a flickering flame with a soft halo. */
const Diya: React.FC<{ at: V3; t: number }> = ({ at, t }) => {
  const bowl = useMemo(() => {
    const prof: [number, number][] = [[0, 0], [0.04, 0], [0.065, 0.012], [0.08, 0.034], [0.074, 0.044], [0.064, 0.038], [0.052, 0.026], [0, 0.022]];
    return new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 24);
  }, []);
  const flick = 0.9 + 0.08 * Math.sin(t * 11) + 0.05 * Math.sin(t * 17.3);
  const sway = Math.sin(t * 7.3) * 0.012;
  return (
    <group position={at}>
      <mesh geometry={bowl} castShadow>
        <meshStandardMaterial color="#b06a38" roughness={0.8} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0.074, 0.044, 0]} rotation={[0, 0, -0.5]}>
        <coneGeometry args={[0.022, 0.05, 8]} />
        <meshStandardMaterial color="#a8602f" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.026, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.05, 16]} />
        <meshStandardMaterial color="#c9992e" roughness={0.2} emissive="#7a4a10" emissiveIntensity={0.6} />
      </mesh>
      <mesh position={[0.086, 0.052, 0]} rotation={[0, 0, -0.9]}>
        <cylinderGeometry args={[0.004, 0.004, 0.05, 5]} />
        <meshStandardMaterial color="#2a2018" />
      </mesh>
      <group position={[0.1, 0.07, 0]} rotation={[0, 0, sway]}>
        <mesh position={[0, 0.045 * flick, 0]} scale={[0.5, 1.6 * flick, 0.5]}>
          <sphereGeometry args={[0.032, 12, 10]} />
          <meshBasicMaterial color="#ff9a30" toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.035 * flick, 0]} scale={[0.32, 1.1 * flick, 0.32]}>
          <sphereGeometry args={[0.03, 10, 8]} />
          <meshBasicMaterial color="#fff0b0" toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.05, 0]}>
          <sphereGeometry args={[0.2, 14, 10]} />
          <meshBasicMaterial color="#ffb050" transparent opacity={0.13 * flick} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </mesh>
      </group>
      <pointLight position={[0.2, 0.3, 0.1]} color="#ffa850" intensity={4.2 * flick} distance={7.5} decay={1.6} />
    </group>
  );
};

export const RealHujra: React.FC<{ t: number; part?: number }> = ({ t, part = 0 }) => {
  const [hx, , hz] = SEB.HUJRA;
  const clay = usePBR("clay_plaster", [1, 1]);
  const mud = usePBR("clay_floor_001", [1, 1]);
  const floorT = usePBR("clay_floor_001", [4.98 / 1.6, 3.56 / 1.6]);
  const wood = usePBR("wood_planks_dirt", [1, 1]);
  const cloth = usePBR("quatrefoil_jacquard_fabric", [2.4, 3.6]);
  const carpetNor = usePBR("dirty_carpet", [6, 4]);
  const cpt = useMemo(() => carpetTex(), []);
  const soot = sootTex();
  const g = useMemo(() => {
    const wd: THREE.BufferGeometry[] = [];
    // ceiling planks + beams, door frame, niche frame + shelf, window frame + lattice
    wd.push(bx(5.0, 0.05, 3.6, hx, 2.66, hz, 1.2, { seed: 70 }));
    for (let i = 0; i < 6; i++) wd.push(bx(5.2, 0.17, 0.19, hx, 2.55, hz - 1.5 + i * 0.7, 1.2, { seed: 71 + i }));
    wd.push(bx(0.16, 2.3, 0.2, hx - 0.66, 1.15, hz - 1.74, 1.1, { seed: 80 }));
    wd.push(bx(0.16, 2.3, 0.2, hx + 0.66, 1.15, hz - 1.74, 1.1, { seed: 81 }));
    wd.push(bx(1.5, 0.18, 0.22, hx, 2.3, hz - 1.74, 1.1, { seed: 82 }));
    for (const dz of [-0.46, 0.46]) wd.push(bx(0.07, 0.95, 0.07, hx - 2.47, 1.12, hz - 1.2 + dz, 0.8, { seed: 83 }));
    wd.push(bx(0.07, 0.07, 0.99, hx - 2.47, 1.6, hz - 1.2, 0.8, { seed: 84 }));
    wd.push(bx(0.5, 0.06, 0.46, hx - 2.34, 0.92, hz - 1.2, 0.8, { seed: 85 }));
    wd.push(bx(0.08, 1.04, 0.08, hx + 2.46, 1.7, hz + 0.4 - 0.46, 0.8, { seed: 86 }));
    wd.push(bx(0.08, 1.04, 0.08, hx + 2.46, 1.7, hz + 0.4 + 0.46, 0.8, { seed: 87 }));
    wd.push(bx(0.08, 0.08, 0.99, hx + 2.46, 1.2, hz + 0.4, 0.8, { seed: 88 }));
    wd.push(bx(0.08, 0.08, 0.99, hx + 2.46, 2.2, hz + 0.4, 0.8, { seed: 89 }));
    for (let i = -1; i <= 1; i++) wd.push(bx(0.04, 1.0, 0.04, hx + 2.46, 1.7, hz + 0.4 + i * 0.22, 0.8, { seed: 90 + i }));
    // dado band on the four walls (darker clay)
    const dado: THREE.BufferGeometry[] = [];
    dado.push(bx(1.84, 0.7, 0.03, hx - 1.57, 0.35, hz - 1.78, 1.6, { seed: 95 }));
    dado.push(bx(1.84, 0.7, 0.03, hx + 1.57, 0.35, hz - 1.78, 1.6, { seed: 94 }));
    dado.push(bx(4.98, 0.7, 0.03, hx, 0.35, hz + 1.78, 1.6, { seed: 96 }));
    dado.push(bx(0.03, 0.7, 3.56, hx - 2.48, 0.35, hz, 1.6, { seed: 97 }));
    dado.push(bx(0.03, 0.7, 3.56, hx + 2.48, 0.35, hz, 1.6, { seed: 98 }));
    // bolster (takiya) and the room's copper jug + plate
    const room = bx(5.0, 2.7, 3.6, hx, 1.35, hz, 1.7, { seed: 99 });
    room.setIndex(Array.from(room.index!.array as ArrayLike<number>).slice(0, -6)); // no back face: the doorway really opens
    const piece = (w: number, h: number, x: number, y: number) => {
      const pg = new THREE.PlaneGeometry(w, h);
      const uv = pg.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.3 + (uv.getX(i) * w) / 1.7, 0.2 + (uv.getY(i) * h) / 1.7);
      return pg.translate(x, y, hz - 1.8);
    };
    const backWall = merge([piece(1.84, 2.7, hx - 1.58, 1.35), piece(1.84, 2.7, hx + 1.58, 1.35), piece(1.32, 0.4, hx, 2.5)]);
    const bolster = new THREE.CylinderGeometry(0.17, 0.17, 1.0, 14);
    rotate(bolster, { rz: Math.PI / 2 }).translate(hx + 1.6, 0.2, hz - 1.0);
    const jug = new THREE.LatheGeometry([[0, 0], [0.08, 0], [0.11, 0.08], [0.1, 0.2], [0.06, 0.28], [0.07, 0.34], [0.1, 0.38], [0.06, 0.36]].map(([r, y]) => new THREE.Vector2(r, y)), 16);
    jug.translate(hx - 1.8, 0, hz + 0.9);
    const plate = new THREE.CylinderGeometry(0.3, 0.27, 0.03, 20);
    plate.translate(hx - 1.4, 0.02, hz + 0.9);
    const passage = bx(1.5, 2.3, 1.6, hx, 1.15, hz - 2.55, 1.6, { seed: 120 });
    return { wood: merge(wd), dado: merge(dado), room, backWall, bolster, jug, plate, passage };
  }, [hx, hz]);
  if (!clay || !mud || !floorT || !wood || !cloth || !carpetNor) return null;
  return (
    <>
      <mesh geometry={g.room} receiveShadow>
        <M p={clay} tint={new THREE.Color(1.9, 1.75, 1.5)} ns={1.2} side={THREE.BackSide} />
      </mesh>
      <mesh geometry={g.backWall} receiveShadow>
        <M p={clay} tint={new THREE.Color(1.9, 1.75, 1.5)} ns={1.2} />
      </mesh>
      <mesh geometry={g.dado} receiveShadow>
        <M p={mud} tint={new THREE.Color(0.9, 0.78, 0.65)} ns={1.2} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[hx, 0.006, hz]} receiveShadow>
        <planeGeometry args={[4.98, 3.56]} />
        <M p={floorT} tint={new THREE.Color(1.1, 0.95, 0.8)} ns={1.3} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[hx, 0.014, hz]} receiveShadow>
        <planeGeometry args={[4.4, 3.2]} />
        <meshStandardMaterial map={cpt} normalMap={carpetNor.normalMap} normalScale={new THREE.Vector2(0.8, 0.8)} roughness={1} />
      </mesh>
      <mesh geometry={g.wood} castShadow receiveShadow>
        <M p={wood} tint={new THREE.Color(1.25, 1.05, 0.9)} ns={1.2} />
      </mesh>
      <mesh geometry={g.bolster} castShadow receiveShadow>
        <M p={cloth} tint={new THREE.Color(0.95, 0.6, 0.55)} ns={0.8} />
      </mesh>
      <mesh geometry={g.jug} castShadow>
        <meshStandardMaterial color="#c07a3c" roughness={0.4} metalness={0.5} emissive="#4a2808" emissiveIntensity={0.5} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={g.plate} castShadow>
        <meshStandardMaterial color="#c88a48" roughness={0.4} metalness={0.5} emissive="#4a2808" emissiveIntensity={0.5} />
      </mesh>
      {/* the niche: dark recess behind the frame + soot above the flame */}
      <mesh position={[hx - 2.495, 1.12, hz - 1.2]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[0.85, 0.95]} />
        <meshStandardMaterial color="#6a4c32" roughness={1} />
      </mesh>
      <mesh position={[hx - 2.49, 1.5, hz - 1.2]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[0.8, 0.9]} />
        <meshBasicMaterial map={soot} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      {/* the curtain in the doorway (jacquard) */}
      <Curtain t={t} part={part} p={cloth} x={hx} z={hz - 1.66} />
      {/* behind the doorway: a small dim passage (plastered walls, warm light), so the opening has depth, not a flat patch */}
      <mesh geometry={g.passage}>
        <M p={clay} tint={lc("#3a2418", "#b08060", part * 0.8 + 0.2)} ns={1} side={THREE.BackSide} em={0.1 + 0.25 * part} />
      </mesh>
      <pointLight position={[hx, 1.3, hz - 2.2]} color="#ff9a50" intensity={1.6 * part} distance={5} decay={2} />
      <mesh position={[hx + 2.46, 1.7, hz + 0.4]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[0.86, 0.92]} />
        <meshBasicMaterial color="#0c1838" toneMapped={false} />
      </mesh>
      <Diya at={[hx - 2.34, 0.95, hz - 1.2]} t={t} />
      {/* the room is lit by the diya; photo textures are dark, so a warm bounce fills what the flame cannot reach */}
      <ambientLight color="#ffb070" intensity={0.7} />
      <pointLight position={[hx, 2.2, hz]} color="#ffa060" intensity={2.4 * (0.92 + 0.06 * Math.sin(t * 11))} distance={7} decay={1.6} />
      <pointLight position={[hx + 0.4, 1.9, hz + 0.6]} color="#ff9a60" intensity={1.2 * (0.9 + 0.08 * Math.sin(t * 11))} distance={6} decay={2} />
    </>
  );
};
