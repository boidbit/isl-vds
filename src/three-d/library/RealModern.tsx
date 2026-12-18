// Modern world kit for `nazar-se-hifazat` (owner, 2026-12-18: "hybrid 3d modern world me 2.5d puppet"): a modern flat at night
// (room with a city window, sofa, rug, lamp, TV cabinet, shelves, plants, toys) and a modern city street at dusk (road with
// lane marks, pavements, glass towers with lit windows, street lamps, trees, a parked car, a passing car, a hotel with a glowing
// glass lobby). Everything is code-made (boxes, cylinders, canvas textures) plus Poly Haven CC0 floor / wall / rug photos
// (usePBR). Positions: the flat is at x = 0 (RM), the street at x = 60 (ST).
import React, { useMemo } from "react";
import * as THREE from "three";
import { canvasTex, hash2, type V3 } from "./World3D";
import { usePBR } from "./RealWorld";

export const RM = {
  X0: -3.3,
  X1: 3.3,
  Z0: -4.2, // window wall
  Z1: 4.8, // front wall (behind the camera)
  H: 2.8,
  WIN: { x0: -1.7, x1: 1.3, y0: 0.85, y1: 2.35 },
  LAMP: [-2.55, 0, -3.1] as V3,
};
export const ST = { X: 60, HOTEL_Z: -9, ROAD: 4.2, WALK: 7.6 };

type BoxP = { at: V3; size: V3; color?: string; em?: string; emI?: number; rough?: number; map?: THREE.Texture | null; rot?: V3; cast?: boolean };
const Box: React.FC<BoxP> = ({ at, size, color = "#ccc", em, emI = 0, rough = 0.85, map, rot, cast = false }) => (
  <mesh position={at} rotation={rot} castShadow={cast} receiveShadow>
    <boxGeometry args={size} />
    <meshStandardMaterial color={color} roughness={rough} map={map ?? undefined} emissive={em ?? "#000"} emissiveIntensity={emI} />
  </mesh>
);

// ------------------------------------------------------------------ textures
/** a facade: dark glass/concrete with a grid of windows, some lit warm (map) and the same grid as an emissive map */
const facadeTex = (seed: number, cols: number, rows: number, litP = 0.45) => {
  const W = 256;
  const H = 512;
  const lit: boolean[] = [];
  const base = canvasTex(W, H, (c) => {
    c.fillStyle = "#4a5877";
    c.fillRect(0, 0, W, H);
    for (let r = 0; r < rows; r++)
      for (let k = 0; k < cols; k++) {
        const on = hash2(k * 7 + seed, r * 13 + seed * 3) < litP;
        lit.push(on);
        const x = (k + 0.14) * (W / cols);
        const y = (r + 0.18) * (H / rows);
        const w = (W / cols) * 0.72;
        const h = (H / rows) * 0.62;
        const warm = hash2(k + seed, r) < 0.7;
        c.fillStyle = on ? (warm ? "#ffd58a" : "#bfe0ff") : "#222c42";
        c.fillRect(x, y, w, h);
      }
  });
  const em = canvasTex(W, H, (c) => {
    c.fillStyle = "#000";
    c.fillRect(0, 0, W, H);
    let i = 0;
    for (let r = 0; r < rows; r++)
      for (let k = 0; k < cols; k++) {
        if (lit[i++]) {
          const x = (k + 0.14) * (W / cols);
          const y = (r + 0.18) * (H / rows);
          c.fillStyle = hash2(k + seed, r) < 0.7 ? "#ffcf80" : "#a8d4ff";
          c.fillRect(x, y, (W / cols) * 0.72, (H / rows) * 0.62);
        }
      }
  });
  return { base, em };
};

const roadTex = () =>
  canvasTex(
    256,
    512,
    (c) => {
      c.fillStyle = "#2a2d33";
      c.fillRect(0, 0, 256, 512);
      for (let i = 0; i < 2600; i++) {
        const v = 30 + Math.floor(hash2(i, 3) * 26);
        c.fillStyle = `rgb(${v},${v},${v + 4})`;
        c.fillRect(hash2(i, 5) * 256, hash2(i, 7) * 512, 2, 2);
      }
      c.fillStyle = "#e9e4cf";
      for (let y = 0; y < 512; y += 128) c.fillRect(124, y + 8, 8, 70);
      c.fillStyle = "#d9d3b0";
      c.fillRect(6, 0, 4, 512);
      c.fillRect(246, 0, 4, 512);
    },
    [1, 14],
  );
const walkTex = () =>
  canvasTex(
    256,
    256,
    (c) => {
      c.fillStyle = "#8d8f96";
      c.fillRect(0, 0, 256, 256);
      c.strokeStyle = "#6c6e75";
      c.lineWidth = 3;
      for (let i = 0; i <= 256; i += 64) {
        c.beginPath();
        c.moveTo(i, 0);
        c.lineTo(i, 256);
        c.moveTo(0, i);
        c.lineTo(256, i);
        c.stroke();
      }
    },
    [3, 40],
  );

// ------------------------------------------------------------------ the flat
const Flat: React.FC<{ t: number; lamp: number; warm: number }> = ({ t, lamp, warm }) => {
  const floor = usePBR("wood_planks_dirt", [3.4, 4.6]);
  const wall = usePBR("plastered_wall_04", [2.6, 1.3]);
  const rug = usePBR("dirty_carpet", [2.2, 1.6]);
  const { X0, X1, Z0, Z1, H, WIN } = RM;
  const cx = (X0 + X1) / 2;
  const w = X1 - X0;
  const d = Z1 - Z0;
  const wallC = new THREE.Color(0.85, 0.78, 0.74);
  const wallMat = (
    <meshStandardMaterial map={wall?.map} normalMap={wall?.normalMap} normalScale={new THREE.Vector2(0.5, 0.5)} roughnessMap={wall?.roughnessMap} color={wallC} roughness={1} />
  );
  const books = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => ({
        x: -0.5 + (i % 11) * 0.092 + (i < 11 ? 0 : 0.0),
        row: i < 11 ? 0 : 1,
        h: 0.2 + hash2(i, 4) * 0.08,
        c: ["#c0563b", "#3b6fa0", "#e1b34a", "#5b8f5a", "#8a5aa0", "#d9d2c0"][Math.floor(hash2(i, 9) * 6)],
      })),
    [],
  );
  const sway = Math.sin(t * 0.9) * 0.01;
  return (
    <group>
      {/* floor (wood) and a soft ceiling */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[cx, 0, (Z0 + Z1) / 2]} receiveShadow>
        <planeGeometry args={[w, d]} />
        <meshStandardMaterial map={floor?.map} normalMap={floor?.normalMap} roughnessMap={floor?.roughnessMap} color={new THREE.Color(0.95, 0.76, 0.6)} roughness={0.7} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[cx, H, (Z0 + Z1) / 2]}>
        <planeGeometry args={[w, d]} />
        <meshStandardMaterial color="#4a4650" roughness={1} />
      </mesh>
      {/* walls; the window wall has a hole */}
      <mesh position={[X0, H / 2, (Z0 + Z1) / 2]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[d, H]} />
        {wallMat}
      </mesh>
      <mesh position={[X1, H / 2, (Z0 + Z1) / 2]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[d, H]} />
        {wallMat}
      </mesh>
      <mesh position={[cx, H / 2, Z1]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[w, H]} />
        {wallMat}
      </mesh>
      {[
        { x: (X0 + WIN.x0) / 2, w: WIN.x0 - X0, y: H / 2, h: H },
        { x: (WIN.x1 + X1) / 2, w: X1 - WIN.x1, y: H / 2, h: H },
        { x: (WIN.x0 + WIN.x1) / 2, w: WIN.x1 - WIN.x0, y: WIN.y0 / 2, h: WIN.y0 },
        { x: (WIN.x0 + WIN.x1) / 2, w: WIN.x1 - WIN.x0, y: (WIN.y1 + H) / 2, h: H - WIN.y1 },
      ].map((p, i) => (
        <mesh key={i} position={[p.x, p.y, Z0]} receiveShadow>
          <planeGeometry args={[p.w, p.h]} />
          {wallMat}
        </mesh>
      ))}
      {/* window frame, mullions, sill, glass sheen, curtains */}
      <Box at={[(WIN.x0 + WIN.x1) / 2, WIN.y1, Z0 + 0.03]} size={[WIN.x1 - WIN.x0 + 0.1, 0.07, 0.09]} color="#f1eee6" />
      <Box at={[(WIN.x0 + WIN.x1) / 2, WIN.y0, Z0 + 0.06]} size={[WIN.x1 - WIN.x0 + 0.2, 0.06, 0.2]} color="#f1eee6" />
      <Box at={[WIN.x0, (WIN.y0 + WIN.y1) / 2, Z0 + 0.03]} size={[0.06, WIN.y1 - WIN.y0, 0.09]} color="#f1eee6" />
      <Box at={[WIN.x1, (WIN.y0 + WIN.y1) / 2, Z0 + 0.03]} size={[0.06, WIN.y1 - WIN.y0, 0.09]} color="#f1eee6" />
      <Box at={[(WIN.x0 + WIN.x1) / 2 - 0.2, (WIN.y0 + WIN.y1) / 2, Z0 + 0.03]} size={[0.045, WIN.y1 - WIN.y0, 0.08]} color="#f1eee6" />
      <Box at={[(WIN.x0 + WIN.x1) / 2 + 0.5, (WIN.y0 + WIN.y1) / 2, Z0 + 0.03]} size={[0.045, WIN.y1 - WIN.y0, 0.08]} color="#f1eee6" />
      <Box at={[WIN.x0 - 0.32, 1.45, Z0 + 0.2 + sway]} size={[0.5, 2.5, 0.12]} color="#d4a574" />
      <Box at={[WIN.x1 + 0.32, 1.45, Z0 + 0.2 - sway]} size={[0.5, 2.5, 0.12]} color="#d4a574" />
      <Box at={[(WIN.x0 + WIN.x1) / 2, 2.72, Z0 + 0.2]} size={[WIN.x1 - WIN.x0 + 1.4, 0.05, 0.05]} color="#3a3a3a" />
      {/* rug + toys */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.1, 0.012, 0.1]} receiveShadow>
        <planeGeometry args={[3.1, 2.5]} />
        <meshStandardMaterial map={rug?.map} normalMap={rug?.normalMap} roughnessMap={rug?.roughnessMap} color={new THREE.Color(0.95, 0.5, 0.42)} roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.1, 0.014, 0.1]}>
        <ringGeometry args={[1.0, 1.08, 40]} />
        <meshStandardMaterial color="#f0d9a8" roughness={1} />
      </mesh>
      <Box at={[1.15, 0.05, 0.85]} size={[0.1, 0.1, 0.1]} color="#e0463a" cast />
      <Box at={[1.3, 0.05, 0.7]} size={[0.1, 0.1, 0.1]} color="#3a78d0" rot={[0, 0.5, 0]} cast />
      <Box at={[1.22, 0.14, 0.78]} size={[0.1, 0.1, 0.1]} color="#f1c232" rot={[0, 0.9, 0]} cast />
      <mesh position={[-1.0, 0.09, 0.9]} castShadow>
        <sphereGeometry args={[0.09, 14, 12]} />
        <meshStandardMaterial color="#4cae6a" roughness={0.6} />
      </mesh>
      {/* sofa against the left wall */}
      <group position={[-2.55, 0, -1.2]}>
        <Box at={[0, 0.22, 0]} size={[0.95, 0.44, 2.1]} color="#3f6f7a" cast />
        <Box at={[-0.38, 0.62, 0]} size={[0.2, 0.55, 2.1]} color="#37636d" cast />
        <Box at={[0.02, 0.58, -1.0]} size={[0.95, 0.34, 0.2]} color="#37636d" cast />
        <Box at={[0.02, 0.58, 1.0]} size={[0.95, 0.34, 0.2]} color="#37636d" cast />
        <Box at={[0.08, 0.5, -0.35]} size={[0.5, 0.12, 0.5]} color="#e4b04a" rot={[0, 0, 0.1]} />
        <Box at={[0.08, 0.5, 0.45]} size={[0.5, 0.12, 0.5]} color="#c7553d" rot={[0, 0.2, -0.1]} />
        {[-0.9, 0.9].flatMap((zz) => [-0.38, 0.38].map((xx) => <Box key={`${zz}${xx}`} at={[xx, 0.03, zz]} size={[0.06, 0.06, 0.06]} color="#222" />))}
      </group>
      {/* low table */}
      <Box at={[-1.25, 0.2, -1.1]} size={[0.8, 0.04, 0.8]} color="#6b4a2e" cast />
      {[-0.32, 0.32].flatMap((a) => [-0.32, 0.32].map((b) => <Box key={`${a}${b}`} at={[-1.25 + a, 0.1, -1.1 + b]} size={[0.05, 0.2, 0.05]} color="#4a3220" />))}
      <Box at={[-1.2, 0.26, -1.05]} size={[0.14, 0.08, 0.14]} color="#f4f0e6" />
      {/* TV cabinet on the right wall */}
      <Box at={[3.0, 0.3, -1.6]} size={[0.5, 0.6, 2.0]} color="#5b4331" cast />
      <Box at={[3.0, 0.97, -1.6]} size={[0.06, 0.78, 1.4]} color="#0b0c10" rough={0.2} />
      <Box at={[3.0, 0.65, -1.6]} size={[0.1, 0.12, 0.3]} color="#202228" />
      {/* bookshelf on the right wall, further back */}
      <Box at={[3.1, 1.1, -3.5]} size={[0.3, 2.2, 1.1]} color="#8b6a46" cast />
      {[0.25, 0.75, 1.25, 1.75].map((y, i) => (
        <Box key={i} at={[2.93, y, -3.5]} size={[0.02, 0.03, 1.0]} color="#5a4430" />
      ))}
      {books.map((b, i) => (
        <Box key={i} at={[2.92, b.row === 0 ? 0.42 : 0.92, -3.95 + (i % 11) * 0.085]} size={[0.18, b.h * 1.4, 0.06]} color={b.c} />
      ))}
      {/* plant in the corner */}
      <mesh position={[2.55, 0.25, -3.8]} castShadow>
        <cylinderGeometry args={[0.2, 0.15, 0.5, 14]} />
        <meshStandardMaterial color="#b6764f" roughness={0.9} />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[2.55 + Math.sin(i * 1.7) * 0.18, 0.75 + (i % 3) * 0.22 + Math.sin(t * 1.1 + i) * 0.01, -3.8 + Math.cos(i * 1.7) * 0.18]} castShadow>
          <sphereGeometry args={[0.2 + (i % 2) * 0.05, 12, 10]} />
          <meshStandardMaterial color="#3f8a4a" roughness={0.8} />
        </mesh>
      ))}
      {/* pictures on the left wall */}
      <Box at={[X0 + 0.03, 1.65, -2.8]} size={[0.04, 0.6, 0.45]} color="#2b2b2b" />
      <Box at={[X0 + 0.055, 1.65, -2.8]} size={[0.02, 0.52, 0.37]} color="#c9b383" />
      <Box at={[X0 + 0.03, 1.55, 0.6]} size={[0.04, 0.5, 0.7]} color="#2b2b2b" />
      <Box at={[X0 + 0.055, 1.55, 0.6]} size={[0.02, 0.42, 0.62]} color="#7aa6b8" />
      {/* floor lamp (shade glows) */}
      <group position={RM.LAMP}>
        <mesh position={[0, 0.02, 0]}>
          <cylinderGeometry args={[0.16, 0.18, 0.04, 14]} />
          <meshStandardMaterial color="#2a2a2a" />
        </mesh>
        <mesh position={[0, 0.8, 0]}>
          <cylinderGeometry args={[0.018, 0.018, 1.6, 8]} />
          <meshStandardMaterial color="#2a2a2a" />
        </mesh>
        <mesh position={[0, 1.55, 0]}>
          <cylinderGeometry args={[0.15, 0.24, 0.36, 18, 1, true]} />
          <meshStandardMaterial color="#ffe3b0" emissive="#ffb866" emissiveIntensity={0.9 * lamp} side={THREE.DoubleSide} roughness={1} />
        </mesh>
        <pointLight position={[0.1, 1.5, 0.15]} color="#ffb870" intensity={8 * lamp} distance={12} decay={1.5} />
      </group>
      {/* a warm gold glow that can travel (the dua passing down) */}
      <pointLight position={[0, 1.3, 0.8]} color="#ffcc66" intensity={0} />
      <ambientLight color="#ffd9a8" intensity={0.2 + 0.3 * warm} />
      <hemisphereLight args={["#8fa0d8", "#5a4636", 0.28]} />
      {/* ceiling downlights */}
      <pointLight position={[0.2, 2.5, 0.4]} color="#ffd8a0" intensity={0.8 + 1.8 * warm} distance={9} decay={1.8} />
    </group>
  );
};

/** the night city outside the window: towers with lit windows, far away so the camera sees it only through the window */
const NightCity: React.FC<{ t: number }> = ({ t }) => {
  const items = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => {
        const x = -70 + i * 6.8 + hash2(i, 3) * 3;
        const z = -38 - hash2(i, 5) * 36;
        const h = 14 + hash2(i, 7) * 46;
        const w = 6 + hash2(i, 9) * 5;
        return { x, z, h, w, tex: facadeTex(i + 3, 6, Math.round(h / 2.2), 0.5) };
      }),
    [],
  );
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -22, -60]}>
        <planeGeometry args={[400, 300]} />
        <meshStandardMaterial color="#10141f" roughness={1} />
      </mesh>
      {items.map((b, i) => (
        <group key={i} position={[b.x, b.h / 2 - 22, b.z]}>
          <mesh>
            <boxGeometry args={[b.w, b.h + 22, b.w]} />
            <meshStandardMaterial color="#171e2e" roughness={1} />
          </mesh>
          <mesh position={[0, 0, b.w / 2 + 0.02]}>
            <planeGeometry args={[b.w * 0.94, b.h + 22]} />
            <meshStandardMaterial map={b.tex.base} emissiveMap={b.tex.em} emissive="#ffffff" emissiveIntensity={1.1 + 0.05 * Math.sin(t * 0.7 + i)} roughness={1} />
          </mesh>
          <mesh position={[b.w * 0.2, b.h / 2 + 11.4, 0]}>
            <sphereGeometry args={[0.18, 6, 6]} />
            <meshBasicMaterial color={Math.sin(t * 3 + i) > 0 ? "#ff4a3a" : "#401010"} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

export const ModernFlat: React.FC<{ t: number; lamp?: number; warm?: number }> = ({ t, lamp = 1, warm = 0 }) => (
  <group>
    <Flat t={t} lamp={lamp} warm={warm} />
    <NightCity t={t} />
  </group>
);

// ------------------------------------------------------------------ the street
const Car: React.FC<{ at: V3; yaw?: number; color: string; lights?: number; light?: boolean }> = ({ at, yaw = 0, color, lights = 1, light = false }) => (
  <group position={at} rotation={[0, yaw, 0]}>
    <Box at={[0, 0.48, 0]} size={[1.8, 0.55, 4.3]} color={color} rough={0.3} cast />
    <Box at={[0, 0.98, -0.1]} size={[1.6, 0.5, 2.3]} color="#1b2230" rough={0.15} cast />
    {[-0.9, 0.9].flatMap((x) => [-1.4, 1.4].map((z) => (
      <mesh key={`${x}${z}`} position={[x, 0.32, z]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.33, 0.33, 0.24, 14]} />
        <meshStandardMaterial color="#14141a" roughness={0.9} />
      </mesh>
    )))}
    {[-0.62, 0.62].map((x) => (
      <Box key={x} at={[x, 0.55, 2.16]} size={[0.4, 0.16, 0.06]} color="#fff6d8" em="#fff2c0" emI={2.2 * lights} />
    ))}
    {[-0.62, 0.62].map((x) => (
      <Box key={x} at={[x, 0.58, -2.16]} size={[0.4, 0.14, 0.06]} color="#ff3030" em="#ff2020" emI={1.8} />
    ))}
    {light && <pointLight position={[0, 0.6, 3.4]} color="#fff0c8" intensity={3 * lights} distance={9} decay={2} />}
  </group>
);

const StreetLamp: React.FC<{ x: number; z: number; side: 1 | -1; k: number }> = ({ x, z, side, k }) => (
  <group position={[x, 0, z]}>
    <Box at={[0, 2.6, 0]} size={[0.12, 5.2, 0.12]} color="#2b2e35" />
    <Box at={[-side * 0.6, 5.15, 0]} size={[1.3, 0.1, 0.1]} color="#2b2e35" />
    <Box at={[-side * 1.15, 5.05, 0]} size={[0.5, 0.12, 0.28]} color="#ffeeba" em="#ffd890" emI={2.6 * k} />
    <mesh position={[-side * 1.15, 4.95, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[3.6, 24]} />
      <meshBasicMaterial color="#ffc870" transparent opacity={0.1 * k} blending={THREE.AdditiveBlending} depthWrite={false} />
    </mesh>
  </group>
);

const StreetTree: React.FC<{ x: number; z: number; s: number; t: number }> = ({ x, z, s, t }) => (
  <group position={[x, 0, z]} scale={s}>
    <mesh position={[0, 1.2, 0]} castShadow>
      <cylinderGeometry args={[0.1, 0.16, 2.4, 8]} />
      <meshStandardMaterial color="#4a3526" roughness={1} />
    </mesh>
    {[0, 1, 2, 3].map((i) => (
      <mesh key={i} position={[Math.sin(i * 2.1) * 0.5 + Math.sin(t * 0.8 + i) * 0.02, 2.9 + (i % 2) * 0.5, Math.cos(i * 2.1) * 0.5]} castShadow>
        <sphereGeometry args={[0.95 - i * 0.06, 12, 10]} />
        <meshStandardMaterial color={i % 2 ? "#2f6f3c" : "#3d8446"} roughness={0.9} />
      </mesh>
    ))}
  </group>
);

export const ModernStreet: React.FC<{ t: number; lamps?: number; door?: number }> = ({ t, lamps = 1, door = 0 }) => {
  const { X, HOTEL_Z, ROAD, WALK } = ST;
  const road = useMemo(() => roadTex(), []);
  const walk = useMemo(() => walkTex(), []);
  const rows = useMemo(() => {
    const out: { x: number; z: number; w: number; h: number; tex: ReturnType<typeof facadeTex>; side: 1 | -1 }[] = [];
    let i = 0;
    for (const side of [-1, 1] as const) {
      let z = 70;
      while (z > -130) {
        const w = 10 + hash2(i, 2) * 6;
        const h = 14 + hash2(i, 4) * 22;
        out.push({ x: X + side * (WALK + 6), z: z - w / 2, w, h, side, tex: facadeTex(i + 11, 5, Math.round(h / 2.4), 0.5) });
        z -= w + 0.4;
        i++;
      }
    }
    return out;
  }, []);
  const lampZ = [14, 4, -6, -16, -26, -38, -52];
  const treeZ = [9, -1, -11, -21, -33, -45];
  const carZ = 10 - ((t * 5.5) % 70);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[X, 0, -50]} receiveShadow>
        <planeGeometry args={[ROAD * 2, 200]} />
        <meshStandardMaterial map={road} roughness={0.55} color="#c8c8d0" />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} rotation={[-Math.PI / 2, 0, 0]} position={[X + s * (ROAD + (WALK - ROAD) / 2), 0.08, -50]} receiveShadow>
          <planeGeometry args={[WALK - ROAD, 200]} />
          <meshStandardMaterial map={walk} roughness={0.9} color="#d6d6de" />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <Box key={s} at={[X + s * ROAD, 0.05, -50]} size={[0.25, 0.12, 200]} color="#b5b6bd" />
      ))}
      {rows.map((b, i) => (
        <group key={i} position={[b.x, b.h / 2, b.z]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[12, b.h, b.w]} />
            <meshStandardMaterial color="#3b465e" roughness={0.8} emissive="#26304a" emissiveIntensity={0.7} />
          </mesh>
          <mesh position={[-b.side * 6.02, 0, 0]} rotation={[0, -b.side * Math.PI / 2, 0]}>
            <planeGeometry args={[b.w * 0.96, b.h]} />
            <meshStandardMaterial map={b.tex.base} emissiveMap={b.tex.em} emissive="#ffffff" emissiveIntensity={1.3} color="#9fb0d8" roughness={0.5} />
          </mesh>
        </group>
      ))}
      {/* the hotel on the right: a lower building with a glass lobby, a canopy and warm light that spills when the door opens */}
      <group position={[X + WALK + 0.4, 0, HOTEL_Z]}>
        <Box at={[2.4, 1.6, 0]} size={[5.6, 3.2, 8.2]} color="#e9e3d6" cast />
        <Box at={[-0.34, 1.35, 0]} size={[0.1, 2.7, 6.2]} color="#ffe2a8" em="#ffcf80" emI={0.7 + 1.5 * door} rough={0.1} />
        <Box at={[-0.38, 1.0, 0]} size={[0.08, 2.0, 1.5]} color="#fff0c8" em="#ffe0a0" emI={0.9 + 2.2 * door} rough={0.1} />
        {[-3.15, 3.15, -1.0, 1.0].map((z) => (
          <Box key={z} at={[-0.4, 1.35, z]} size={[0.14, 2.7, 0.1]} color="#2a2d35" />
        ))}
        <Box at={[-1.2, 3.0, 0]} size={[2.4, 0.14, 7.2]} color="#2d3038" cast />
        <Box at={[-1.2, 3.12, 0]} size={[0.06, 0.5, 4.6]} color="#ffeab0" em="#ffd890" emI={2.2} />
        <Box at={[-0.9, 0.08, 0]} size={[2.0, 0.16, 6.4]} color="#c7c7ce" />
        <Box at={[-1.2, 0.5, -3.0]} size={[0.5, 1.0, 0.5]} color="#4d5260" />
        <Box at={[-1.2, 0.5, 3.0]} size={[0.5, 1.0, 0.5]} color="#4d5260" />
        <pointLight position={[-1.2, 2.2, 0]} color="#ffd9a0" intensity={2.4 + 3.0 * door} distance={13} decay={1.7} />
        {/* the warm patch that lands on the pavement when the door opens */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-3.2, 0.1, 0]}>
          <circleGeometry args={[4.2, 28]} />
          <meshBasicMaterial color="#ffc870" transparent opacity={0.1 + 0.2 * door} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      </group>
      {lampZ.flatMap((z, i) => [<StreetLamp key={`l${i}`} x={X - WALK + 0.8} z={z} side={-1} k={lamps} />, <StreetLamp key={`r${i}`} x={X + WALK - 0.8} z={z - 5} side={1} k={lamps} />])}
      {treeZ.flatMap((z, i) => [<StreetTree key={`tl${i}`} x={X - WALK + 1.4} z={z} s={1.05 + (i % 3) * 0.1} t={t} />, <StreetTree key={`tr${i}`} x={X + WALK - 1.4} z={z - 4} s={1.0 + (i % 2) * 0.12} t={t} />])}
      <Car at={[X - 2.1, 0, -22]} yaw={0} color="#b43a2e" light />
      <Car at={[X + 2.3, 0, carZ]} yaw={Math.PI} color="#3b5f8c" lights={1} />
      <Car at={[X + ROAD - 0.9, 0, 14]} yaw={Math.PI} color="#d8d4c8" lights={0.2} />
    </group>
  );
};

// ------------------------------------------------------------------ dark wisps leaving the room through the window
export const Wisps3D: React.FC<{ f: number; from: V3; to: V3; t0: number; t1: number; n?: number }> = ({ f, from, to, t0, t1, n = 14 }) => {
  if (f < t0 - 4 || f > t1 + 40) return null;
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const delay = (i / n) * (t1 - t0) * 0.6;
        const k = Math.max(0, Math.min(1, (f - t0 - delay) / ((t1 - t0) * 0.55)));
        if (k <= 0 || k >= 1) return null;
        const e = k * k * (3 - 2 * k);
        const p: V3 = [
          from[0] + (to[0] - from[0]) * e + Math.sin(i * 2.3 + f / 14) * 0.25 * (1 - e),
          from[1] + (to[1] - from[1]) * e + Math.sin(i * 1.3 + f / 11) * 0.18 + e * 0.4,
          from[2] + (to[2] - from[2]) * e + Math.cos(i * 1.7 + f / 13) * 0.25 * (1 - e),
        ];
        const s = (0.2 + hash2(i, 3) * 0.2) * (1 + 1.0 * e);
        return (
          <mesh key={i} position={p} scale={[s * 1.6, s, s * 1.2]}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshBasicMaterial color="#120820" transparent opacity={0.9 * (1 - e * e) * Math.min(1, k * 6)} depthWrite={false} />
          </mesh>
        );
      })}
    </>
  );
};

export const SuitCase: React.FC<{ at: V3; yaw?: number }> = ({ at, yaw = 0 }) => (
  <group position={at} rotation={[0, yaw, 0]}>
    <Box at={[0, 0.34, 0]} size={[0.42, 0.62, 0.22]} color="#d0553a" rough={0.4} cast />
    <Box at={[0, 0.7, 0]} size={[0.06, 0.5, 0.04]} color="#1e1e22" />
    <Box at={[0, 0.96, 0]} size={[0.3, 0.04, 0.06]} color="#1e1e22" />
  </group>
);
