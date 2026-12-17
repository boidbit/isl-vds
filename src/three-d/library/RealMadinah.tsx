// Real-world Madinah for `ameer-se-aage-kaun` (owner, 2026-12-17: "us format me jisme naya seb wala bana tha"): the same
// photo-texture kit as aadha-seb-real (Poly Haven CC0 textures via usePBR, instanced blades, Palm3D), two new places in ONE
// world so the camera can travel between them:
//  - MDN bazaar (x -14..16, street along x at z = 0): plastered mud houses with wooden doors and beam ends on both sides,
//    stalls under striped cloth awnings (date baskets, jute sacks, clay pots, a brass tray of gold coins on the rich man's
//    table), date palms, a stony street that melts into the sand.
//  - MDN masjid (centre x = 40): a low mud-brick courtyard wall with a gate towards the bazaar, a roofed hall at the back on
//    palm-trunk pillars + palm-log beams under a roof of frond mats (the slats let the sun through in stripes), sand floor
//    and woven palm-leaf mats where people sit; light shafts through the roof.
// Old-era, simple (the early masjid of Madinah was palm trunks and fronds); everything is tasawwur. Nobody holy is drawn.
// Driven by `t` (seconds) and plain numbers only.
import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { canvasTex, hash2, type V3 } from "./World3D";
import { Blades, Palm3D, RealGround, Stones, scatterPoints, usePBR, type PBR } from "./RealWorld";

export const MDN = {
  /** the rich man's stall (left side of the street) and where he stands */
  STALL: [0, 0, -3.4] as V3,
  AMEER: [0.2, 0, -2.2] as V3,
  /** the labourer stands across the street with his sack */
  MAZDOOR: [1.9, 0, 0.9] as V3,
  /** masjid centre, the hall's sitting line and the saf line in the courtyard */
  MASJID: [40, 0, 0] as V3,
  HALL_Z: -5.2,
  SAF_Z: -1.2,
  WALL_H: 2.3,
  ROOF_Y: 3.05,
};

const cl = (k: number) => Math.max(0, Math.min(1, k));

type Rot = { rx?: number; ry?: number; rz?: number };
const rotate = (g: THREE.BufferGeometry, o: Rot) => {
  if (o.rx || o.ry || o.rz) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0)));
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
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2, uv.getY(i) * Math.max(0.3, h / 0.5));
  rotate(g, o).translate(x, y, z);
  return g;
};
const merge = (parts: THREE.BufferGeometry[]) => mergeGeometries(parts, false)!;
const potGeo = (s: number) => {
  const prof: [number, number][] = [[0, 0], [0.16, 0.01], [0.28, 0.1], [0.33, 0.26], [0.29, 0.42], [0.17, 0.53], [0.14, 0.62], [0.19, 0.67], [0.2, 0.7], [0.15, 0.7], [0.12, 0.62]];
  return new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r * s, y * s)), 18);
};

const M: React.FC<{ p: PBR; tint?: THREE.ColorRepresentation; ns?: number; em?: number; side?: THREE.Side }> = ({ p, tint = "#ffffff", ns = 1, em = 0.2, side }) => (
  <meshStandardMaterial map={p.map} normalMap={p.normalMap} normalScale={new THREE.Vector2(ns, ns)} roughnessMap={p.roughnessMap} color={tint} roughness={1} side={side} emissive="#ffffff" emissiveMap={p.map} emissiveIntensity={em} />
);

// ------------------------------------------------------------------ procedural cloth / weave / slats
const AWNING_COLS: [string, string][] = [
  ["#b8452e", "#e9d3a8"],
  ["#2f5f7a", "#e4d6b4"],
  ["#c9902e", "#efe2c0"],
  ["#5d7a3a", "#e8dcb8"],
  ["#7a3a52", "#ecd9b6"],
];
const awningTex = (i: number) =>
  canvasTex(128, 128, (c) => {
    const [a, b] = AWNING_COLS[i % AWNING_COLS.length];
    for (let k = 0; k < 8; k++) {
      c.fillStyle = k % 2 ? a : b;
      c.fillRect(k * 16, 0, 16, 128);
    }
    c.globalAlpha = 0.18;
    for (let y = 0; y < 128; y += 3) {
      c.fillStyle = y % 6 ? "#000" : "#fff";
      c.fillRect(0, y, 128, 1);
    }
  });
const matTex = () =>
  canvasTex(128, 128, (c) => {
    c.fillStyle = "#8c7448";
    c.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 16; i++)
      for (let j = 0; j < 16; j++) {
        const over = (i + j) % 2 === 0;
        c.fillStyle = over ? "#d9c08a" : "#b99c66";
        if (over) c.fillRect(j * 8 + 0.5, i * 8 + 1.5, 7, 5);
        else c.fillRect(j * 8 + 1.5, i * 8 + 0.5, 5, 7);
      }
  }, [3, 2]);
/** frond-roof colour (dry fronds) */
const frondTex = () =>
  canvasTex(256, 256, (c) => {
    c.fillStyle = "#7a5a32";
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 90; i++) {
      const y = (i * 37) % 256;
      c.strokeStyle = i % 3 ? "#a88552" : "#c9a86a";
      c.lineWidth = 2 + (i % 4);
      c.beginPath();
      c.moveTo(0, y);
      c.quadraticCurveTo(128, y + ((i * 13) % 30) - 15, 256, y + ((i * 7) % 20) - 10);
      c.stroke();
    }
  }, [4, 3]);
/** alpha of the frond roof: mostly solid with thin gaps (sun stripes through the roof) */
const slatAlpha = () =>
  canvasTex(256, 256, (c) => {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = "#000";
    for (let k = 0; k < 7; k++) c.fillRect(0, 14 + k * 36 + ((k * 5) % 9), 256, 7 + (k % 3) * 2);
  }, [1, 3]);

// ------------------------------------------------------------------ the bazaar
type House = { x: number; side: -1 | 1; w: number; h: number; d: number; seed: number };
const HOUSES: House[] = [];
for (let i = 0; i < 7; i++) {
  const x0 = -13 + i * 4.6;
  HOUSES.push({ x: x0 + hash2(i, 3) * 0.4, side: -1, w: 4.3, h: 3.1 + hash2(i, 5) * 1.3, d: 4.2, seed: i });
  HOUSES.push({ x: x0 + 2.1 + hash2(i, 7) * 0.4, side: 1, w: 4.3, h: 3.0 + hash2(i, 9) * 1.4, d: 4.2, seed: 20 + i });
}
const ST = 5.8; // house fronts at z = ±ST
type Stall = { x: number; side: -1 | 1; col: number; kind: "dates" | "sacks" | "pots" | "gold" };
const STALLS: Stall[] = [
  { x: -9.2, side: -1, col: 1, kind: "pots" },
  { x: -4.6, side: -1, col: 3, kind: "dates" },
  { x: 0, side: -1, col: 0, kind: "gold" },
  { x: 4.6, side: -1, col: 2, kind: "sacks" },
  { x: 9.2, side: -1, col: 4, kind: "dates" },
  { x: -7, side: 1, col: 2, kind: "sacks" },
  { x: -2.3, side: 1, col: 4, kind: "dates" },
  { x: 6.9, side: 1, col: 1, kind: "pots" },
  { x: 11.5, side: 1, col: 3, kind: "sacks" },
];
const BAZAAR_PALMS: { x: number; z: number; h: number; lean: [number, number]; yaw: number }[] = [
  { x: -12, z: -9, h: 8.4, lean: [0.6, 0.4], yaw: 0.3 },
  { x: 2.6, z: -10.5, h: 9.2, lean: [-0.5, 0.3], yaw: 1.9 },
  { x: 13.5, z: -8.6, h: 7.6, lean: [0.7, -0.2], yaw: 2.7 },
  { x: -5, z: 10.4, h: 8.0, lean: [0.4, -0.5], yaw: 1.1 },
  { x: 9, z: 10, h: 8.8, lean: [-0.6, -0.3], yaw: 0.6 },
  { x: 18, z: 3.5, h: 7.2, lean: [0.5, 0.2], yaw: 2.2 },
  { x: 22, z: -4.5, h: 8.6, lean: [-0.4, 0.3], yaw: 0.9 },
];

export const RealBazaar: React.FC<{ t: number; em?: number }> = ({ t, em = 0.2 }) => {
  const clay = usePBR("clay_plaster", [1, 1]);
  const mud = usePBR("clay_floor_001", [1, 1]);
  const wood = usePBR("wood_planks_dirt", [1, 1]);
  const path = usePBR("stony_dirt_path", [36 / 4, 7 / 4]);
  const awn = useMemo(() => AWNING_COLS.map((_, i) => awningTex(i)), []);
  const g = useMemo(() => {
    const plaster: THREE.BufferGeometry[] = [];
    const base: THREE.BufferGeometry[] = [];
    const wd: THREE.BufferGeometry[] = [];
    const sack: THREE.BufferGeometry[] = [];
    const basket: THREE.BufferGeometry[] = [];
    const dates: THREE.BufferGeometry[] = [];
    const clayPot: THREE.BufferGeometry[] = [];
    const coins: THREE.BufferGeometry[] = [];
    for (const h of HOUSES) {
      const zc = h.side * (ST + h.d / 2);
      const zf = h.side * ST;
      plaster.push(bx(h.w, h.h, h.d, h.x, h.h / 2, zc, 2.4, { seed: h.seed }));
      plaster.push(bx(h.w + 0.1, 0.28, 0.2, h.x, h.h + 0.14, zf, 2, { seed: h.seed + 40 }));
      base.push(bx(h.w + 0.04, 0.5, 0.08, h.x, 0.25, zf + h.side * -0.02, 2, { seed: h.seed + 60 }));
      // a door, a small window, roof beam ends
      wd.push(bx(1.0, 2.0, 0.1, h.x + (hash2(h.seed, 1) - 0.5) * 1.6, 1.0, zf - h.side * 0.04, 1.1, { seed: h.seed + 80 }));
      wd.push(bx(0.6, 0.5, 0.08, h.x + 1.3, 2.3, zf - h.side * 0.04, 0.8, { seed: h.seed + 90 }));
      for (let i = 0; i < 5; i++) wd.push(cyl(0.07, 0.07, 0.45, h.x - h.w / 2 + 0.4 + i * ((h.w - 0.8) / 4), h.h - 0.25, zf - h.side * 0.2, 6, { rx: Math.PI / 2 }));
    }
    STALLS.forEach((s, i) => {
      const z = s.side * 3.4;
      // table + 4 legs + the awning poles
      wd.push(bx(2.4, 0.1, 1.1, s.x, 0.82, z, 1.2, { seed: 100 + i }));
      for (const sx of [-1.1, 1.1]) for (const sz of [-0.45, 0.45]) wd.push(bx(0.08, 0.8, 0.08, s.x + sx, 0.4, z + sz, 0.6, { seed: 110 + i }));
      for (const sx of [-1.35, 1.35]) wd.push(cyl(0.045, 0.05, 2.5, s.x + sx, 1.25, z - s.side * 0.85, 6));
      if (s.kind === "dates")
        for (let k = 0; k < 4; k++) {
          const x = s.x - 0.85 + k * 0.56;
          basket.push(cyl(0.24, 0.2, 0.2, x, 0.97, z, 14));
          dates.push(new THREE.SphereGeometry(0.21, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.5, 1).translate(x, 1.06, z));
        }
      if (s.kind === "sacks")
        for (let k = 0; k < 5; k++) {
          const x = s.x - 1.1 + k * 0.55 + hash2(i, k) * 0.1;
          sack.push(new THREE.SphereGeometry(0.3, 12, 10).scale(1, 1.25, 0.9).translate(x, 0.36, z + s.side * -0.95));
        }
      if (s.kind === "pots")
        for (let k = 0; k < 4; k++) clayPot.push(potGeo(0.55 + hash2(i, k) * 0.2).translate(s.x - 0.8 + k * 0.53, 0.87, z));
      if (s.kind === "gold") {
        // a brass tray with a heap of gold coins + two money pouches (jute)
        coins.push(cyl(0.42, 0.38, 0.04, s.x, 0.9, z + 0.1, 24));
        for (let k = 0; k < 46; k++) {
          const a = k * 2.399;
          const r = 0.3 * Math.sqrt(k / 46);
          coins.push(cyl(0.035, 0.035, 0.012, s.x + Math.cos(a) * r, 0.93 + (1 - r / 0.3) * 0.08 + (k % 3) * 0.006, z + 0.1 + Math.sin(a) * r, 10, { rx: (hash2(k, 1) - 0.5) * 0.5, rz: (hash2(k, 2) - 0.5) * 0.5 }));
        }
        sack.push(new THREE.SphereGeometry(0.16, 12, 10).scale(1, 1.1, 1).translate(s.x + 0.75, 1.02, z - 0.1));
        sack.push(new THREE.SphereGeometry(0.13, 12, 10).scale(1, 1.15, 1).translate(s.x - 0.8, 1.0, z + 0.2));
      }
    });
    // the labourer's own sack + a rope coil beside him
    sack.push(new THREE.SphereGeometry(0.34, 12, 10).scale(1, 1.2, 0.9).translate(MDN.MAZDOOR[0] + 0.75, 0.38, MDN.MAZDOOR[2] - 0.3));
    return {
      plaster: merge(plaster),
      base: merge(base),
      wood: merge(wd),
      sack: merge(sack),
      basket: merge(basket),
      dates: merge(dates),
      pot: merge(clayPot),
      coins: merge(coins),
    };
  }, []);
  const tufts = useMemo(() => scatterPoints(520, [-16, 24, -9, 9], (x, z) => Math.abs(z) < 4.6 && x < 18, 41), []);
  if (!clay || !mud || !wood || !path) return null;
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[1, 0.014, 0]} receiveShadow>
        <planeGeometry args={[36, 7]} />
        <meshStandardMaterial map={path.map} normalMap={path.normalMap} roughnessMap={path.roughnessMap} color={new THREE.Color(1.45, 1.35, 1.18)} roughness={1} polygonOffset polygonOffsetFactor={-1} />
      </mesh>
      <mesh geometry={g.plaster} castShadow receiveShadow>
        <M p={clay} tint={new THREE.Color(1.7, 1.55, 1.35)} ns={1.3} em={em} />
      </mesh>
      <mesh geometry={g.base} castShadow receiveShadow>
        <M p={mud} tint={new THREE.Color(1.3, 1.15, 0.95)} ns={1.3} em={em} />
      </mesh>
      <mesh geometry={g.wood} castShadow receiveShadow>
        <M p={wood} tint={new THREE.Color(1.05, 0.88, 0.74)} ns={1.2} em={em} />
      </mesh>
      <mesh geometry={g.sack} castShadow receiveShadow>
        <meshStandardMaterial color="#b49360" roughness={1} />
      </mesh>
      <mesh geometry={g.basket} castShadow receiveShadow>
        <meshStandardMaterial color="#8a6a3a" roughness={1} />
      </mesh>
      <mesh geometry={g.dates} castShadow>
        <meshStandardMaterial color="#5a2a14" roughness={0.45} />
      </mesh>
      <mesh geometry={g.pot} castShadow receiveShadow>
        <meshStandardMaterial color="#b9693a" roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={g.coins} castShadow>
        <meshStandardMaterial color="#f2c14a" metalness={0.85} roughness={0.28} emissive="#a8741a" emissiveIntensity={0.35 + 0.08 * Math.sin(t * 3)} />
      </mesh>
      {/* awnings: sloping striped cloth that breathes in the wind */}
      {STALLS.map((s, i) => {
        const z = s.side * 3.4;
        const lift = 0.05 * Math.sin(t * 1.7 + i * 1.3);
        return (
          <mesh key={i} position={[s.x, 2.42 + lift, z - s.side * 0.05]} rotation={[s.side * (0.32 + lift), 0, 0]} castShadow receiveShadow>
            <planeGeometry args={[2.9, 2.0]} />
            <meshStandardMaterial map={awn[s.col]} roughness={1} side={THREE.DoubleSide} emissive="#ffffff" emissiveMap={awn[s.col]} emissiveIntensity={0.15} />
          </mesh>
        );
      })}
      {BAZAAR_PALMS.map((p, i) => (
        <Palm3D key={i} t={t} at={[p.x, 0, p.z]} h={p.h} lean={p.lean} yaw={p.yaw} seed={60 + i} fronds={16} />
      ))}
      <Blades pts={tufts} t={t} base="#7a6a34" tip="#c9b874" w={0.03} wind={0.7} seed={12} />
      <Stones n={70} box={[-16, 24, -5, 5]} />
    </>
  );
};

// ------------------------------------------------------------------ the masjid
const MX = MDN.MASJID[0];
const HALL = { x0: MX - 8, x1: MX + 8, z0: -8.2, z1: -3.0 };
export const PILLARS: V3[] = [];
for (let i = 0; i < 6; i++) for (const z of [-3.4, -6.2]) PILLARS.push([HALL.x0 + 1.4 + i * 2.64, 0, z]);

export const RealMasjid: React.FC<{ t: number; em?: number }> = ({ t, em = 0.2 }) => {
  const mudb = usePBR("mud_cracked_dry_03", [1, 1]);
  const clay = usePBR("clay_plaster", [1, 1]);
  const bark = usePBR("palm_tree_bark", [1, 1]);
  const floor = usePBR("sand_01", [16 / 3, 14 / 3]);
  const fr = useMemo(() => frondTex(), []);
  const slat = useMemo(() => slatAlpha(), []);
  const mat = useMemo(() => matTex(), []);
  const g = useMemo(() => {
    const wall: THREE.BufferGeometry[] = [];
    const cap: THREE.BufferGeometry[] = [];
    const H = MDN.WALL_H;
    // back + sides, front wall with a 3 m gate towards the bazaar (-x side)
    wall.push(bx(16.6, H, 0.55, MX, H / 2, HALL.z0 - 0.3, 2.2, { seed: 201 }));
    wall.push(bx(16.6, H, 0.55, MX, H / 2, 6.2, 2.2, { seed: 202 }));
    wall.push(bx(0.55, H, 14.9, MX + 8.3, H / 2, -1.1, 2.2, { seed: 203 }));
    wall.push(bx(0.55, H, 5.6, MX - 8.3, H / 2, -5.7, 2.2, { seed: 204 }));
    wall.push(bx(0.55, H, 5.6, MX - 8.3, H / 2, 3.5, 2.2, { seed: 205 }));
    for (const [w, d, x, z] of [[16.9, 0.75, MX, HALL.z0 - 0.3], [16.9, 0.75, MX, 6.2], [0.75, 15.1, MX + 8.3, -1.1], [0.75, 5.8, MX - 8.3, -5.7], [0.75, 5.8, MX - 8.3, 3.5]] as [number, number, number, number][])
      cap.push(bx(w, 0.14, d, x, H + 0.07, z, 2, { seed: 210 + x + z }));
    // gate posts
    for (const z of [-2.85, 0.65]) cap.push(bx(0.75, H + 0.5, 0.75, MX - 8.3, (H + 0.5) / 2, z, 1.2, { seed: 220 + z }));
    // palm-trunk pillars + log beams
    const trunk: THREE.BufferGeometry[] = [];
    for (const p of PILLARS) trunk.push(cyl(0.17, 0.2, MDN.ROOF_Y, p[0], MDN.ROOF_Y / 2, p[2], 12));
    for (const z of [-3.4, -6.2]) trunk.push(cyl(0.13, 0.13, 16.4, MX, MDN.ROOF_Y - 0.08, z, 10, { rz: Math.PI / 2 }));
    for (let i = 0; i < 14; i++) trunk.push(cyl(0.07, 0.07, 5.6, HALL.x0 + 0.6 + i * 1.14, MDN.ROOF_Y + 0.06, (HALL.z0 + HALL.z1) / 2, 6, { rx: Math.PI / 2 }));
    return { wall: merge(wall), cap: merge(cap), trunk: merge(trunk) };
  }, []);
  if (!mudb || !clay || !bark || !floor) return null;
  return (
    <>
      {/* sand floor of the courtyard */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[MX, 0.016, -1.1]} receiveShadow>
        <planeGeometry args={[16, 14.4]} />
        <meshStandardMaterial map={floor.map} normalMap={floor.normalMap} roughnessMap={floor.roughnessMap} color={new THREE.Color(1.7, 1.58, 1.36)} roughness={1} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
      {/* palm-leaf mats in the hall and on the saf line */}
      {[[MX - 3.2, MDN.HALL_Z], [MX + 3.2, MDN.HALL_Z], [MX, MDN.SAF_Z]].map(([x, z], i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.024, z]} receiveShadow>
          <planeGeometry args={[5.6, 1.6]} />
          <meshStandardMaterial map={mat} roughness={1} polygonOffset polygonOffsetFactor={-3} />
        </mesh>
      ))}
      <mesh geometry={g.wall} castShadow receiveShadow>
        <M p={mudb} tint={new THREE.Color(1.55, 1.38, 1.12)} ns={1.6} em={em} />
      </mesh>
      <mesh geometry={g.cap} castShadow receiveShadow>
        <M p={clay} tint={new THREE.Color(1.55, 1.42, 1.22)} ns={1.2} em={em} />
      </mesh>
      <mesh geometry={g.trunk} castShadow receiveShadow>
        <meshStandardMaterial map={bark.map} normalMap={bark.normalMap} roughnessMap={bark.roughnessMap} color="#d8c4a4" roughness={1} emissive="#ffffff" emissiveMap={bark.map} emissiveIntensity={em * 0.8} />
      </mesh>
      {/* the frond roof: solid with thin gaps, so the sun falls in stripes on the floor and the people */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[MX, MDN.ROOF_Y + 0.16, (HALL.z0 + HALL.z1) / 2]} castShadow receiveShadow>
        <planeGeometry args={[16.6, HALL.z1 - HALL.z0 + 0.6]} />
        <meshStandardMaterial map={fr} alphaMap={slat} alphaTest={0.5} side={THREE.DoubleSide} roughness={1} emissive="#ffffff" emissiveMap={fr} emissiveIntensity={0.12} />
      </mesh>
      {/* a hanging edge of fronds along the front of the roof */}
      <mesh position={[MX, MDN.ROOF_Y + 0.0, HALL.z1 + 0.28]} rotation={[0.25 + 0.02 * Math.sin(t * 1.3), 0, 0]} castShadow>
        <planeGeometry args={[16.6, 0.5]} />
        <meshStandardMaterial map={fr} alphaMap={slat} alphaTest={0.5} side={THREE.DoubleSide} roughness={1} />
      </mesh>
      {/* palms over the wall */}
      {[[MX - 10.5, -10], [MX + 6, -11.5], [MX + 10.5, 4], [MX - 11, 7.5]].map(([x, z], i) => (
        <Palm3D key={i} t={t} at={[x, 0, z]} h={8.2 + i * 0.5} lean={[0.4 - i * 0.2, 0.3]} yaw={i * 1.3} seed={80 + i} fronds={16} />
      ))}
    </>
  );
};

/** The whole world: sand ground (a cracked-mud patch round the masjid) + bazaar + masjid. `near` = camera x, places far
 * away are not drawn. */
export const RealMadinah: React.FC<{ t: number; near: number; em?: number }> = ({ t, near, em = 0.2 }) => (
  <>
    <RealGround size={420} tile={4.5} yard={{ at: [MX, 0, -1], rx: 11, rz: 10 }} />
    <group visible={near < 30}>
      <RealBazaar t={t} em={em} />
    </group>
    <group visible={near > 12}>
      <RealMasjid t={t} em={em} />
    </group>
  </>
);

void cl;
