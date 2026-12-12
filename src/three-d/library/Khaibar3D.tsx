// Ink + hybrid 3D sets for chori-ki-chadar (Sahih al-Bukhari 4234): toon-shaded three.js meshes with an ink
// outline (inverted hull) in the ink palette (cobalt, salmon, mustard, cream; Ink.tsx `C`), so the 3D world reads
// like the hand-inked films while the camera flies through real depth.
//  - Khaibar (around the origin): the booty pile (sacks, bundles, rolled rugs, pots, the striped chadar on top) on a
//    threshing floor between date-palm orchards, mud-brick garden walls, the stone fort on its rock hill behind.
//  - Wadi al-Qura (around WADI): a red-rock valley at sunset, acacias, a caravan track, the fallen saddle (rahl).
// Props: Chadar3D (striped cloth whose stripes burn like fuses, `burn` 0..1), Arrow3D, Rahl3D (saddle), Straps3D.
// Metres, y up; the camera mostly looks towards -z. Nothing here depicts a person: people are 2D cut-outs.

import React, { useMemo } from "react";
import * as THREE from "three";
import { canvasTex, hash2, type V3 } from "./World3D";

export const INKC = {
  ink: "#1b1530",
  blue: "#2648b4",
  blueD: "#1c3289",
  blueL: "#4a6fd8",
  pink: "#ee8676",
  pinkD: "#d4625c",
  pinkL: "#f7a896",
  yel: "#f5c64f",
  yelL: "#fde39a",
  cream: "#f2e5c6",
  sand: "#e9c88e",
  sandD: "#d2a46a",
  rock: "#c9705a",
  rockD: "#9c4c44",
  palm: "#2f6f79",
  palmD: "#214f58",
  wood: "#7a4a30",
};

export const PILE: V3 = [0, 0, 0];
export const WADI: V3 = [400, 0, 0];
/** Where the saddle falls and the crowd gathers in the valley (world). */
export const RAHL_AT: V3 = [WADI[0] + 1.2, 0, -6];

// ------------------------------------------------------------------ ink materials
let GRAD: THREE.DataTexture | null = null;
const grad = () => {
  if (GRAD) return GRAD;
  const d = new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]);
  GRAD = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat);
  GRAD.minFilter = GRAD.magFilter = THREE.NearestFilter;
  GRAD.needsUpdate = true;
  return GRAD;
};
const MATS = new Map<string, THREE.Material>();
export const toonMat = (color: string, map?: THREE.Texture) => {
  const k = color + (map ? map.uuid : "");
  let m = MATS.get(k);
  if (!m) {
    m = new THREE.MeshToonMaterial({ color, gradientMap: grad(), map });
    MATS.set(k, m);
  }
  return m;
};
const OUTLINE = new THREE.MeshBasicMaterial({ color: INKC.ink, side: THREE.BackSide });

type GeoEl = React.ReactElement;
/** A toon mesh with an ink outline (inverted hull, `line` = outline thickness as a fraction of the size). */
export const Ink: React.FC<{ geo: GeoEl; color: string; pos?: V3; rot?: V3; scale?: V3; line?: number; map?: THREE.Texture; noLine?: boolean }> = ({
  geo,
  color,
  pos = [0, 0, 0],
  rot = [0, 0, 0],
  scale = [1, 1, 1],
  line = 0.04,
  map,
  noLine,
}) => (
  <group position={pos} rotation={rot} scale={scale}>
    <mesh material={toonMat(color, map)} castShadow receiveShadow>
      {geo}
    </mesh>
    {!noLine && (
      <mesh material={OUTLINE} scale={[1 + line, 1 + line, 1 + line]}>
        {geo}
      </mesh>
    )}
  </group>
);

// ------------------------------------------------------------------ ground (ink hatching on sand)
const sandTex = (base: string, dot: string) =>
  canvasTex(
    512,
    512,
    (c) => {
      c.fillStyle = base;
      c.fillRect(0, 0, 512, 512);
      c.strokeStyle = dot;
      c.lineWidth = 2;
      for (let i = 0; i < 900; i++) {
        const x = hash2(i, 11) * 512;
        const y = hash2(i, 12) * 512;
        const l = 4 + hash2(i, 13) * 10;
        c.globalAlpha = 0.18 + hash2(i, 14) * 0.25;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + l, y - l * 0.35);
        c.stroke();
      }
      c.globalAlpha = 1;
    },
    [60, 60],
  );

const Ground: React.FC<{ c: V3; base: string; dot: string; size?: number }> = ({ c, base, dot, size = 900 }) => {
  const tex = useMemo(() => sandTex(base, dot), [base, dot]);
  return (
    <mesh position={[c[0], -0.01, c[2]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={toonMat("#ffffff", tex)}>
      <planeGeometry args={[size, size]} />
    </mesh>
  );
};

// ------------------------------------------------------------------ pieces
export const Palm: React.FC<{ at: V3; h?: number; seed?: number; t?: number }> = ({ at, h = 9, seed = 0, t = 0 }) => {
  const lean = (hash2(seed, 3) - 0.5) * 0.18;
  const sway = Math.sin(t * 0.9 + seed) * 0.04;
  return (
    <group position={at} rotation={[0, hash2(seed, 5) * 6.28, lean + sway]}>
      <Ink geo={<cylinderGeometry args={[0.16, 0.24, h, 7]} />} color={INKC.wood} pos={[0, h / 2, 0]} line={0.12} />
      {Array.from({ length: 9 }, (_, i) => {
        const a = (i / 9) * Math.PI * 2;
        const droop = 0.55 + hash2(seed + i, 7) * 0.35 + Math.sin(t * 1.4 + i + seed) * 0.04;
        return (
          <group key={i} position={[0, h, 0]} rotation={[0, a, 0]}>
            <Ink geo={<boxGeometry args={[0.55, 0.05, 3.4]} />} color={i % 2 ? INKC.palm : INKC.palmD} pos={[0, -0.5, 1.45]} rot={[droop, 0, 0]} line={0.06} />
          </group>
        );
      })}
      {/* date bunches */}
      <Ink geo={<sphereGeometry args={[0.32, 8, 6]} />} color={INKC.yel} pos={[0.3, h - 0.5, 0.2]} />
      <Ink geo={<sphereGeometry args={[0.28, 8, 6]} />} color={INKC.pinkD} pos={[-0.3, h - 0.55, -0.1]} />
    </group>
  );
};

const Hill: React.FC<{ at: V3; r: number; h: number; color: string; seed: number }> = ({ at, r, h, color, seed }) => (
  <Ink geo={<coneGeometry args={[r, h, 7, 1]} />} color={color} pos={[at[0], h / 2 - 0.5, at[2]]} rot={[0, hash2(seed, 1) * 3, 0]} line={0.012} />
);

/** The stone fort of Khaibar on its rock hill (towers + crenellated wall). */
const Fort: React.FC<{ at: V3 }> = ({ at }) => (
  <group position={at}>
    <Ink geo={<cylinderGeometry args={[26, 34, 14, 9]} />} color={INKC.rock} pos={[0, 7, 0]} line={0.015} />
    <Ink geo={<boxGeometry args={[34, 9, 18]} />} color={INKC.cream} pos={[0, 18.5, 0]} line={0.02} />
    {[-17, -6, 6, 17].map((x, i) => (
      <Ink key={i} geo={<boxGeometry args={[5, 14, 5]} />} color={i % 2 ? INKC.cream : INKC.sand} pos={[x, 21, 9]} line={0.03} />
    ))}
    {Array.from({ length: 12 }, (_, i) => (
      <Ink key={"c" + i} geo={<boxGeometry args={[1.4, 1.4, 1.4]} />} color={INKC.sand} pos={[-16.5 + i * 3, 23.6, 9]} line={0.05} />
    ))}
    {/* dark doorways / slit windows */}
    {[-11, 0, 11].map((x, i) => (
      <mesh key={"w" + i} position={[x, 17.5, 9.05]} material={toonMat(INKC.ink)}>
        <planeGeometry args={[1.6, 3.2]} />
      </mesh>
    ))}
  </group>
);

const MudWall: React.FC<{ a: V3; b: V3 }> = ({ a, b }) => {
  const dx = b[0] - a[0];
  const dz = b[2] - a[2];
  const len = Math.hypot(dx, dz);
  return <Ink geo={<boxGeometry args={[len, 1.6, 0.5]} />} color={INKC.sandD} pos={[(a[0] + b[0]) / 2, 0.8, (a[2] + b[2]) / 2]} rot={[0, -Math.atan2(dz, dx), 0]} line={0.03} />;
};

// ------------------------------------------------------------------ the booty pile
const STRIPE_COLS = [INKC.blue, INKC.cream, INKC.pink, INKC.cream, INKC.yel, INKC.cream, INKC.blue];

/** The booty pile: sacks, bundles, rolled rugs, pots and a folded cloth bed where the chadar lay (`gone` hides it). */
export const BootyPile: React.FC<{ at?: V3 }> = ({ at = PILE }) => (
  <group position={at}>
    {/* a spread mat under the pile */}
    <Ink geo={<cylinderGeometry args={[3.4, 3.4, 0.06, 20]} />} color={INKC.pinkD} pos={[0, 0.03, 0]} line={0.02} />
    {Array.from({ length: 11 }, (_, i) => {
      const a = (i / 11) * Math.PI * 2;
      const r = 1.2 + (i % 3) * 0.55;
      return <Ink key={"s" + i} geo={<sphereGeometry args={[0.55, 10, 8]} />} color={i % 3 ? INKC.sand : INKC.cream} pos={[Math.cos(a) * r, 0.42, Math.sin(a) * r]} scale={[1, 0.8, 1]} />;
    })}
    {[0, 1, 2].map((i) => (
      <Ink key={"r" + i} geo={<cylinderGeometry args={[0.28, 0.28, 2.4, 10]} />} color={[INKC.blue, INKC.pink, INKC.yel][i]} pos={[-0.8 + i * 0.8, 1.05 + (i === 1 ? 0.3 : 0), -0.2]} rot={[0, 0.3 * i, Math.PI / 2]} />
    ))}
    {[0, 1, 2, 3].map((i) => (
      <Ink key={"p" + i} geo={<sphereGeometry args={[0.36, 10, 8]} />} color={INKC.rockD} pos={[2.6 * Math.cos(i * 1.7 + 0.5), 0.36, 2.6 * Math.sin(i * 1.7 + 0.5)]} scale={[1, 1.2, 1]} />
    ))}
    {/* a box chest + bundle on top: the chadar lies folded on it (Chadar3D, placed by the film at CHADAR_ON_PILE) */}
    <Ink geo={<boxGeometry args={[1.5, 0.8, 1.0]} />} color={INKC.blueD} pos={[0.2, 1.45, 0.4]} line={0.03} />
  </group>
);
/** Top of the chest on the pile, where the folded chadar lies in Khaibar. */
export const CHADAR_ON_PILE: V3 = [PILE[0] + 0.2, 1.87, PILE[2] + 0.4];

// ------------------------------------------------------------------ the chadar (striped cloth that burns)
const CHADAR_VS = `uniform float time; varying vec2 vUv; varying vec3 vPos;
void main(){ vUv = uv; vec3 p = position; p.z += sin(p.x*4.0 + time*1.3)*0.025 + sin(p.y*6.0 + time*0.8)*0.02; vPos = p;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0); }`;
const CHADAR_FS = `uniform float burn; uniform float time; uniform vec3 c0; uniform vec3 c1; uniform vec3 c2; uniform vec3 c3; uniform vec3 ink; varying vec2 vUv;
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
void main(){
  float s = vUv.y*7.0; float i = floor(s); float f = fract(s);
  vec3 col = mod(i,2.0) < 0.5 ? c1 : (mod(i,4.0) < 1.5 ? c0 : (mod(i,6.0) < 3.5 ? c2 : c3));
  float edge = smoothstep(0.0,0.06,f)*smoothstep(1.0,0.94,f);
  col = mix(ink, col, 0.35 + 0.65*edge);
  // the fuse: each stripe catches from the left, one after another
  float start = i/7.0*0.55; float k = clamp((burn - start)/0.45, 0.0, 1.0);
  float front = k*1.25 - vUv.x;
  float lit = smoothstep(0.0, 0.08, front);
  float n = h21(floor(vUv*vec2(60.0,40.0)) + floor(time*12.0));
  vec3 ember = mix(vec3(1.0,0.42,0.12), vec3(1.0,0.86,0.36), n);
  vec3 burnt = mix(ink, ember*(1.6 + 0.8*n), 0.6 + 0.4*sin(time*9.0 + vUv.x*30.0));
  col = mix(col, burnt, lit*(mod(i,2.0) < 0.5 ? 0.6 : 1.0));
  col += vec3(1.0,0.6,0.2)*smoothstep(0.08,0.0,abs(front))*k*2.0;
  float border = step(vUv.x,0.02)+step(0.98,vUv.x)+step(vUv.y,0.02)+step(0.98,vUv.y);
  col = mix(col, ink, clamp(border,0.0,1.0));
  gl_FragColor = vec4(col,1.0);
}`;
/** The striped sheet: lies flat (or folded), waves a little; `burn` 0..1 lights the stripes one by one like fuses. */
export const Chadar3D: React.FC<{ at: V3; yaw?: number; size?: [number, number]; burn?: number; t: number; tilt?: number }> = ({ at, yaw = 0, size = [1.8, 1.1], burn = 0, t, tilt = 0 }) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        uniforms: {
          burn: { value: 0 },
          time: { value: 0 },
          c0: { value: new THREE.Color(INKC.blue) },
          c1: { value: new THREE.Color(INKC.cream) },
          c2: { value: new THREE.Color(INKC.pink) },
          c3: { value: new THREE.Color(INKC.yel) },
          ink: { value: new THREE.Color(INKC.ink) },
        },
        vertexShader: CHADAR_VS,
        fragmentShader: CHADAR_FS,
      }),
    [],
  );
  mat.uniforms.burn.value = burn;
  mat.uniforms.time.value = t;
  return (
    <mesh position={[at[0], at[1] + 0.03, at[2]]} rotation={[-Math.PI / 2 + tilt, 0, yaw]} material={mat}>
      <planeGeometry args={[size[0], size[1], 24, 16]} />
    </mesh>
  );
};
export const STRIPES = STRIPE_COLS;

// ------------------------------------------------------------------ arrow, saddle, straps
/** An arrow from `p` pointing along `dir` (unit). */
export const Arrow3D: React.FC<{ p: V3; dir: V3; s?: number }> = ({ p, dir, s = 1 }) => {
  const q = useMemo(() => new THREE.Quaternion(), []);
  q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir).normalize());
  return (
    <group position={p} quaternion={q} scale={[s, s, s]}>
      <Ink geo={<cylinderGeometry args={[0.012, 0.012, 0.85, 6]} />} color={INKC.wood} line={0.5} />
      <Ink geo={<coneGeometry args={[0.035, 0.12, 6]} />} color={INKC.blueD} pos={[0, 0.48, 0]} line={0.2} />
      {[0, 1, 2].map((i) => (
        <group key={i} rotation={[0, (i * Math.PI * 2) / 3, 0]}>
          <Ink geo={<boxGeometry args={[0.07, 0.16, 0.004]} />} color={INKC.pink} pos={[0.04, -0.36, 0]} line={0.15} />
        </group>
      ))}
    </group>
  );
};

/** The camel saddle (rahl): wooden frame, red cloth, rope; `fall` 0..1 tips it over (the film moves `at` down). */
export const Rahl3D: React.FC<{ at: V3; yaw?: number; fall?: number }> = ({ at, yaw = 0, fall = 0 }) => (
  <group position={[at[0], at[1] + 0.1, at[2]]} rotation={[0, yaw, fall * 1.3]}>
    <Ink geo={<boxGeometry args={[1.1, 0.16, 0.9]} />} color={INKC.pinkD} line={0.05} />
    {[-0.42, 0.42].map((x, i) => (
      <Ink key={i} geo={<torusGeometry args={[0.36, 0.05, 6, 14, Math.PI]} />} color={INKC.wood} pos={[x, 0.05, 0]} rot={[0, Math.PI / 2, 0]} line={0.12} />
    ))}
    <Ink geo={<cylinderGeometry args={[0.04, 0.04, 1.0, 6]} />} color={INKC.wood} pos={[0, 0.4, 0]} rot={[0, 0, Math.PI / 2]} line={0.2} />
    <Ink geo={<boxGeometry args={[1.2, 0.04, 0.2]} />} color={INKC.yel} pos={[0, 0.09, 0.46]} line={0.1} />
  </group>
);

/** Two leather shoe straps (shiraak): thin flat dark-leather bands with a knot; `glow` 0..1 turns them to embers. */
export const Straps3D: React.FC<{ at: V3; yaw?: number; glow?: number; t: number }> = ({ at, yaw = 0, glow = 0, t }) => {
  const g = glow * (0.75 + 0.25 * Math.sin(t * 11));
  const col = "#" + new THREE.Color("#4a2a1a").lerp(new THREE.Color("#ff6a1a"), g * 0.85).getHexString();
  return (
    <group position={at} rotation={[0, yaw, 0]}>
      {[0, 1].map((i) => (
        <group key={i} position={[i * 0.06 - 0.03, 0.006, i * 0.05]} rotation={[0, i * 1.1, 0]}>
          {/* a sandal strap: a flat curved leather band with a small loop at one end */}
          <Ink geo={<torusGeometry args={[0.065, 0.008, 4, 20, Math.PI * 1.25]} />} color={col} rot={[-Math.PI / 2, 0, 0]} scale={[1, 1, 0.45]} line={0.1} />
          <Ink geo={<torusGeometry args={[0.016, 0.005, 4, 10]} />} color={col} pos={[0.065, 0.004, 0]} rot={[-Math.PI / 2, 0, 0]} line={0.15} />
        </group>
      ))}
    </group>
  );
};

// ------------------------------------------------------------------ sets
/** Khaibar: the threshing floor with the pile, orchards on both sides, garden walls, the fort hill behind. */
export const KhaibarSet: React.FC<{ t: number }> = ({ t }) => {
  const palms = useMemo(() => {
    const out: { at: V3; h: number; seed: number }[] = [];
    let i = 0;
    for (let z = -70; z <= 20; z += 6.5)
      for (const side of [-1, 1])
        for (let r = 0; r < 4; r++) {
          const x = side * (9 + r * 6.5 + hash2(i, 1) * 2.5);
          if (z > 6 && Math.abs(x) < 14) continue;
          out.push({ at: [x, 0, z + hash2(i, 2) * 3], h: 7 + hash2(i, 3) * 4, seed: i++ });
        }
    return out;
  }, []);
  return (
    <group>
      <Ground c={PILE} base={INKC.sand} dot={INKC.rockD} />
      {/* the threshing floor: a lighter beaten circle */}
      <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]} material={toonMat(INKC.cream)} receiveShadow>
        <circleGeometry args={[7.5, 40]} />
      </mesh>
      <BootyPile />
      {palms.map((p) => (
        <Palm key={p.seed} at={p.at} h={p.h} seed={p.seed} t={t} />
      ))}
      <MudWall a={[-8, 0, -14]} b={[-8, 0, 8]} />
      <MudWall a={[8, 0, -14]} b={[8, 0, 4]} />
      <MudWall a={[-30, 0, -40]} b={[-10, 0, -40]} />
      <MudWall a={[12, 0, -46]} b={[34, 0, -46]} />
      <Fort at={[6, 0, -120]} />
      {[
        [-90, 70, 50, INKC.rockD],
        [-40, 45, 28, INKC.rock],
        [70, 60, 40, INKC.rockD],
        [120, 80, 55, INKC.rock],
        [-150, 90, 60, INKC.pinkD],
      ].map(([x, r, h, c], i) => (
        <Hill key={i} at={[x as number, 0, -170 - i * 12]} r={r as number} h={h as number} color={c as string} seed={i} />
      ))}
    </group>
  );
};

/** Wadi al-Qura at sunset: a long sand floor between red-rock walls, acacias, rocks, the caravan track. */
export const WadiSet: React.FC<{ t: number }> = ({ t }) => {
  const walls = useMemo(() => {
    const out: { at: V3; r: number; h: number; c: string; seed: number }[] = [];
    for (let i = 0; i < 26; i++) {
      const side = i % 2 ? 1 : -1;
      out.push({ at: [WADI[0] + side * (26 + hash2(i, 1) * 18), 0, 40 - i * 9], r: 12 + hash2(i, 2) * 10, h: 16 + hash2(i, 3) * 22, c: i % 3 ? INKC.rock : INKC.rockD, seed: i });
    }
    return out;
  }, []);
  return (
    <group>
      <Ground c={WADI} base="#f2dcb0" dot={INKC.rockD} />
      {walls.map((w) => (
        <Hill key={w.seed} at={w.at} r={w.r} h={w.h} color={w.c} seed={w.seed} />
      ))}
      {Array.from({ length: 10 }, (_, i) => {
        const x = WADI[0] + (i % 2 ? 1 : -1) * (7 + hash2(i, 9) * 12);
        const z = 20 - i * 12;
        return (
          <group key={"a" + i} position={[x, 0, z]}>
            <Ink geo={<cylinderGeometry args={[0.1, 0.16, 2.2, 6]} />} color={INKC.wood} pos={[0, 1.1, 0]} rot={[0, 0, 0.15]} line={0.12} />
            <Ink geo={<sphereGeometry args={[1.6, 9, 6]} />} color={i % 2 ? INKC.palm : INKC.palmD} pos={[0.2, 2.5 + Math.sin(t + i) * 0.03, 0]} scale={[1.3, 0.38, 1.1]} line={0.03} />
          </group>
        );
      })}
      {Array.from({ length: 18 }, (_, i) => (
        <Ink key={"r" + i} geo={<dodecahedronGeometry args={[0.4 + hash2(i, 4) * 0.7, 0]} />} color={i % 2 ? INKC.rockD : INKC.rock} pos={[WADI[0] + (hash2(i, 5) - 0.5) * 30, 0.2, 10 - hash2(i, 6) * 80]} line={0.05} />
      ))}
    </group>
  );
};

/** Sunset light for the valley and a bright morning for Khaibar, in the ink palette. */
export const KHAIBAR_DAY = { top: "#2648b4", mid: "#7fa0e6", low: "#fde39a", sun: [0.45, 0.8, 0.45] as V3, sunCol: "#fff0cc", sunI: 2.6, amb: "#d8c8d8", ambI: 1.05, fog: "#f2dcb4", near: 90, far: 700, stars: 0 };
export const WADI_SUNSET = { top: "#1c3289", mid: "#a58ad0", low: "#f7a896", sun: [0.35, 0.22, -1] as V3, sunCol: "#ffd2a8", sunI: 2.0, amb: "#9ea8e0", ambI: 1.0, fog: "#e8b8a8", near: 80, far: 600, stars: 0 };
