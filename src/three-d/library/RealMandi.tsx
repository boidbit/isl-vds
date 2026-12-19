// Real-world market square + dusk lamps for `das-ghulam-ek-kalima` (Sahih al-Bukhari 6403; owner 2026-12-19, style
// Hybrid 3D Real). The open sand square at the east end of the MDN bazaar (x 19.5..28, past the last houses, before the
// masjid's west wall) becomes the market where a rich man frees ten men:
//  - a raised plank platform under a faded red awning, one long iron chain lying along the deck (the men's wrist chains
//    are 2D, drawn on the puppets' fists), open cuffs left on the deck once they are free (`freed`);
//  - the trader's table in front: ledger, ink pot + reed pen, a hanging brass balance, the rich man's gold bag once paid
//    (`bag`) with coins spilled beside it;
//  - lamp posts at the platform's front corners, clay lamps on the house fronts, a lamp on the masjid wall above the spot
//    where the labourer sits under a palm (`lamps` 0..1 = dusk); his cloth bundle beside him when he sits (`bundle`).
// Same Poly Haven CC0 photo textures as RealMadinah (usePBR). Everything is tasawwur; nobody holy is drawn.
// Driven by `t` (seconds) and plain numbers only.
import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { canvasTex, hash2, type V3 } from "./World3D";
import { Palm3D, Stones, usePBR, type PBR } from "./RealWorld";
import { MDN } from "./RealMadinah";

const PX = 23.5; // platform centre x
const PZ = -2.9; // platform centre z
const PH = 0.6; // deck height
export const GM = {
  PLAT: [PX, 0, PZ] as V3,
  PLAT_W: 8.0,
  PLAT_D: 2.0,
  PLAT_H: PH,
  /** where man i (0..9) of the row stands on the deck (feet) */
  man: (i: number): V3 => [PX + (i - 4.5) * 0.8, PH, -3.05 + 0.5 * Math.max(0, (3 - i) / 3) ** 2 + 0.04 * Math.sin(i * 1.7)],
  CHAIN_Z: -2.74,
  TABLE: [21.6, 0, -0.95] as V3,
  AMEER: [20.95, 0, -0.45] as V3,
  SELLER: [22.25, 0, -1.45] as V3,
  /** the labourer watches from across the square */
  MAZDOOR: [25.9, 0, 1.6] as V3,
  /** he sits with his back to the masjid's west wall, under the palm, facing the street */
  SEAT: [31.0, 0, 3.4] as V3,
  WALL_X: MDN.MASJID[0] - 8.3 - 0.28,
  PALM: [30.1, 0, 5.7] as V3,
  WALL_LAMP: [31.28, 1.78, 2.55] as V3,
};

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
const M: React.FC<{ p: PBR; tint?: THREE.ColorRepresentation; ns?: number; em?: number }> = ({ p, tint = "#ffffff", ns = 1, em = 0.2 }) => (
  <meshStandardMaterial map={p.map} normalMap={p.normalMap} normalScale={new THREE.Vector2(ns, ns)} roughnessMap={p.roughnessMap} color={tint} roughness={1} emissive={tint} emissiveMap={p.map} emissiveIntensity={em} />
);

/** faded madder-red cloth with cream stripes, sun-bleached towards one edge, a few stains */
const awningTex = () =>
  canvasTex(256, 128, (c) => {
    for (let k = 0; k < 22; k++) {
      c.fillStyle = k % 2 ? "#9a4a3c" : "#d8b898";
      c.fillRect(k * (256 / 22), 0, 256 / 22, 128);
    }
    const g = c.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, "rgba(255,240,215,0.32)");
    g.addColorStop(1, "rgba(60,30,20,0.12)");
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 14; i++) {
      c.fillStyle = `rgba(70,40,25,${0.05 + hash2(i, 4) * 0.08})`;
      c.beginPath();
      c.ellipse(hash2(i, 1) * 256, hash2(i, 2) * 128, 6 + hash2(i, 3) * 18, 4 + hash2(i, 5) * 9, 0, 0, Math.PI * 2);
      c.fill();
    }
    c.globalAlpha = 0.16;
    for (let y = 0; y < 128; y += 3) {
      c.fillStyle = y % 6 ? "#000" : "#fff";
      c.fillRect(0, y, 256, 1);
    }
  });

// lamps: [position, casts light?]
const HOUSE_LAMPS: [V3, boolean][] = [
  [[2.6, 2.15, -5.68], false],
  [[8.1, 2.2, -5.68], false],
  [[12.7, 2.1, -5.68], true],
  [[16.3, 2.2, -5.68], true],
  [[5.2, 2.15, 5.68], false],
  [[10.4, 2.1, 5.68], false],
  [[15.1, 2.2, 5.68], true],
];
const POST_LAMPS: V3[] = [
  [PX - 4.15, 2.38, -1.62],
  [PX + 4.15, 2.38, -1.62],
];

const Lamp: React.FC<{ at: V3; t: number; lit: number; light?: boolean; seed: number }> = ({ at, t, lit, light = false, seed }) => {
  const fl = 1 + 0.12 * Math.sin(t * 13 + seed * 2.1) + 0.07 * Math.sin(t * 29 + seed);
  return (
    <group position={at}>
      {/* clay saucer with a spout */}
      <mesh position={[0, 0, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.045, 0.045, 14]} />
        <meshStandardMaterial color="#9a5a32" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.06 * fl, 0]} scale={[1, fl, 1]}>
        <coneGeometry args={[0.022, 0.09, 8]} />
        <meshBasicMaterial color="#ffd27a" transparent opacity={Math.min(1, lit * 1.4)} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.07, 0]}>
        <sphereGeometry args={[0.09, 10, 8]} />
        <meshBasicMaterial color="#ffb050" transparent opacity={0.28 * lit * fl} depthWrite={false} toneMapped={false} />
      </mesh>
      {light && <pointLight position={[0, 0.16, 0]} color="#ffb05a" intensity={2.4 * lit * fl} distance={7.5} decay={1.6} />}
    </group>
  );
};

export const RealMandi: React.FC<{ t: number; bag?: number; lamps?: number; freed?: number; bundle?: number; em?: number }> = ({ t, bag = 0, lamps = 0, freed = 0, bundle = 0, em = 0.2 }) => {
  const wood = usePBR("wood_planks_dirt", [1, 1]);
  const awn = useMemo(() => awningTex(), []);
  const g = useMemo(() => {
    const plank: THREE.BufferGeometry[] = [];
    const post: THREE.BufferGeometry[] = [];
    const iron: THREE.BufferGeometry[] = [];
    const brass: THREE.BufferGeometry[] = [];
    const leather: THREE.BufferGeometry[] = [];
    const crate: THREE.BufferGeometry[] = [];
    const cuffs: THREE.BufferGeometry[] = [];
    const coins: THREE.BufferGeometry[] = [];
    // the platform: deck, skirt boards, a step at the left end
    plank.push(bx(GM.PLAT_W, 0.1, GM.PLAT_D, PX, PH - 0.05, PZ, 1.1, { seed: 501 }));
    plank.push(bx(GM.PLAT_W, PH - 0.1, 0.06, PX, (PH - 0.1) / 2, PZ + GM.PLAT_D / 2 - 0.03, 1.1, { seed: 502 }));
    plank.push(bx(GM.PLAT_W, PH - 0.1, 0.06, PX, (PH - 0.1) / 2, PZ - GM.PLAT_D / 2 + 0.03, 1.1, { seed: 503 }));
    for (const sx of [-1, 1]) plank.push(bx(0.06, PH - 0.1, GM.PLAT_D, PX + sx * (GM.PLAT_W / 2 - 0.03), (PH - 0.1) / 2, PZ, 1.1, { seed: 504 + sx }));
    plank.push(bx(0.55, 0.3, 1.0, PX - GM.PLAT_W / 2 - 0.3, 0.15, PZ + 0.2, 1.1, { seed: 507 }));
    // awning posts (4) + the two lamp posts with a bracket
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) post.push(cyl(0.065, 0.08, 3.35, PX + sx * 3.95, 3.35 / 2, PZ + sz * 0.95, 8));
    for (const p of POST_LAMPS) {
      post.push(cyl(0.05, 0.06, p[1] - 0.04, p[0], (p[1] - 0.04) / 2, p[2], 8));
      post.push(bx(0.18, 0.04, 0.18, p[0], p[1] - 0.03, p[2], 0.5));
    }
    // the long chain lying along the deck: oval links, every other one flat
    const n = 104;
    for (let k = 0; k < n; k++) {
      const x = PX - 3.75 + (k / (n - 1)) * 7.5;
      const z = GM.CHAIN_Z + 0.035 * Math.sin(x * 2.3) + 0.02 * Math.sin(x * 7.1);
      const link = new THREE.TorusGeometry(0.03, 0.0095, 6, 12).scale(1.45, 1, 1);
      if (k % 2) iron.push(link.rotateY(0.04 * Math.sin(k)).translate(x, PH + 0.03, z));
      else iron.push(link.rotateX(Math.PI / 2).translate(x, PH + 0.012, z));
    }
    // the trader's table: top, legs, ledger, ink pot + reed pen, the hanging balance
    const [tx, , tz] = GM.TABLE;
    plank.push(bx(1.3, 0.07, 0.7, tx, 0.8, tz, 1.1, { seed: 520 }));
    for (const sx of [-0.58, 0.58]) for (const sz of [-0.28, 0.28]) plank.push(bx(0.06, 0.78, 0.06, tx + sx, 0.39, tz + sz, 0.6, { seed: 521 }));
    leather.push(bx(0.38, 0.05, 0.28, tx - 0.3, 0.86, tz - 0.08, 1, { ry: 0.12 }));
    leather.push(cyl(0.04, 0.045, 0.07, tx - 0.62, 0.87, tz + 0.12, 10));
    post.push(cyl(0.004, 0.004, 0.3, tx - 0.55, 0.95, tz + 0.12, 4, { rz: 0.5 }));
    brass.push(cyl(0.014, 0.02, 0.5, tx + 0.42, 1.08, tz - 0.12, 8));
    brass.push(cyl(0.009, 0.009, 0.52, tx + 0.42, 1.31, tz - 0.12, 6, { rz: Math.PI / 2 }));
    for (const sx of [-0.25, 0.25]) {
      brass.push(cyl(0.085, 0.06, 0.02, tx + 0.42 + sx, 1.08, tz - 0.12, 16));
      for (const a of [0, 2.1, 4.2]) brass.push(cyl(0.0025, 0.0025, 0.23, tx + 0.42 + sx + Math.cos(a) * 0.06, 1.2, tz - 0.12 + Math.sin(a) * 0.06, 3));
    }
    // set dressing: two crates behind the platform's right end
    crate.push(bx(0.62, 0.55, 0.62, PX + 4.5, 0.275, PZ - 1.4, 0.9, { seed: 530, ry: 0.3 }));
    crate.push(bx(0.5, 0.42, 0.5, PX + 5.0, 0.21, PZ - 0.8, 0.9, { seed: 531, ry: -0.2 }));
    // open cuffs left on the deck once the men are free (half rings, one pair per man)
    for (let i = 0; i < 10; i++) {
      const [x, , z] = GM.man(i);
      for (const s of [-1, 1]) {
        const c = new THREE.TorusGeometry(0.045, 0.012, 6, 12, Math.PI * 1.3).rotateX(Math.PI / 2).rotateY(hash2(i, s + 3) * 6);
        cuffs.push(c.translate(x + s * 0.1 + (hash2(i, s) - 0.5) * 0.06, PH + 0.014, z + 0.2 + hash2(i, s + 7) * 0.08));
      }
    }
    // coins spilled from the paid bag
    for (let k = 0; k < 22; k++) {
      const a = k * 2.399;
      const r = 0.05 + 0.16 * Math.sqrt(k / 22);
      coins.push(cyl(0.022, 0.022, 0.006, tx + 0.18 + Math.cos(a) * r, 0.838 + (k % 3) * 0.004, tz + 0.12 + Math.sin(a) * r * 0.6, 10, { rx: (hash2(k, 1) - 0.5) * 0.4 }));
    }
    return { plank: merge(plank), post: merge(post), iron: merge(iron), brass: merge(brass), leather: merge(leather), crate: merge(crate), cuffs: merge(cuffs), coins: merge(coins) };
  }, []);
  if (!wood) return null;
  const breathe = 0.035 * Math.sin(t * 1.5);
  const [tx, , tz] = GM.TABLE;
  return (
    <>
      <mesh geometry={g.plank} castShadow receiveShadow>
        <M p={wood} tint={new THREE.Color(1.05, 0.9, 0.76)} ns={1.3} em={em} />
      </mesh>
      <mesh geometry={g.crate} castShadow receiveShadow>
        <M p={wood} tint={new THREE.Color(0.95, 0.82, 0.68)} ns={1.2} em={em} />
      </mesh>
      <mesh geometry={g.post} castShadow receiveShadow>
        <meshStandardMaterial color="#5a4630" roughness={0.95} />
      </mesh>
      <mesh geometry={g.iron} castShadow>
        <meshStandardMaterial color="#4a4a52" metalness={0.75} roughness={0.42} />
      </mesh>
      <mesh geometry={g.brass} castShadow>
        <meshStandardMaterial color="#c89a4a" metalness={0.8} roughness={0.35} />
      </mesh>
      <mesh geometry={g.leather} castShadow>
        <meshStandardMaterial color="#5a2a1c" roughness={0.8} />
      </mesh>
      {freed > 0 && (
        <mesh geometry={g.cuffs} castShadow>
          <meshStandardMaterial color="#4a4a52" metalness={0.75} roughness={0.42} transparent opacity={Math.min(1, freed)} />
        </mesh>
      )}
      {/* the awning: faded red cloth sloping to the street + a hanging front valance, breathing in the wind */}
      <mesh position={[PX, 3.3 + breathe * 0.4, PZ]} rotation={[-Math.PI / 2 + 0.16 + breathe, 0, 0]} castShadow receiveShadow>
        <planeGeometry args={[8.5, 2.5]} />
        <meshStandardMaterial map={awn} roughness={1} side={THREE.DoubleSide} emissive="#ffffff" emissiveMap={awn} emissiveIntensity={0.14} />
      </mesh>
      {/* the gold bag on the table once it is paid, its coins spilled out */}
      {bag > 0 && (
        <group>
          <mesh position={[tx + 0.02, 0.95, tz + 0.02]} scale={[0.17, 0.19 * Math.min(1, bag), 0.15]} castShadow>
            <sphereGeometry args={[1, 16, 12]} />
            <meshStandardMaterial color="#b08a52" roughness={1} />
          </mesh>
          <mesh position={[tx + 0.02, 1.13, tz + 0.02]} castShadow>
            <sphereGeometry args={[0.045, 10, 8]} />
            <meshStandardMaterial color="#8a6a3a" roughness={1} />
          </mesh>
          <mesh geometry={g.coins} castShadow>
            <meshStandardMaterial color="#f2c14a" metalness={0.85} roughness={0.28} emissive="#a8741a" emissiveIntensity={0.35 + 0.08 * Math.sin(t * 3)} />
          </mesh>
        </group>
      )}
      {/* the labourer's cloth bundle beside him at the wall */}
      {bundle > 0 && (
        <group position={[GM.SEAT[0] - 0.15, 0, GM.SEAT[2] + 0.62]}>
          <mesh position={[0, 0.17, 0]} scale={[0.27, 0.17, 0.22]} castShadow receiveShadow>
            <sphereGeometry args={[1, 14, 10]} />
            <meshStandardMaterial color="#c9b48a" roughness={1} />
          </mesh>
          <mesh position={[0, 0.33, 0]} castShadow>
            <sphereGeometry args={[0.06, 10, 8]} />
            <meshStandardMaterial color="#a8946a" roughness={1} />
          </mesh>
        </group>
      )}
      {/* the wall lamp's shelf */}
      <mesh position={[GM.WALL_LAMP[0], GM.WALL_LAMP[1] - 0.05, GM.WALL_LAMP[2]]} castShadow>
        <boxGeometry args={[0.24, 0.05, 0.22]} />
        <meshStandardMaterial color="#6a5236" roughness={1} />
      </mesh>
      {POST_LAMPS.map((p, i) => (
        <Lamp key={`p${i}`} at={p} t={t} lit={lamps} light seed={i} />
      ))}
      {HOUSE_LAMPS.map(([p, l], i) => (
        <Lamp key={`h${i}`} at={p} t={t} lit={lamps} light={l} seed={10 + i} />
      ))}
      <Lamp at={GM.WALL_LAMP} t={t} lit={lamps} light seed={30} />
      <Palm3D t={t} at={GM.PALM} h={7.4} lean={[0.5, -0.35]} yaw={1.4} seed={88} fronds={16} />
      <Stones n={46} box={[19, 31, -6, 6]} avoid={(x, z) => (Math.abs(x - PX) < 4.6 && Math.abs(z - PZ) < 1.4) || (Math.abs(x - tx) < 0.9 && Math.abs(z - tz) < 0.6)} />
    </>
  );
};
