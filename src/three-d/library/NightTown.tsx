// Hybrid 3D set: an old stone town at night (built for aabid-ki-kasam, reusable for any night street story).
// Indigo sky with stars and a big moon, cobbled street between two rows of flat-roofed stone houses with warm
// windows, a raised porch with a prayer mat and a clay lamp, a small graveyard with a dead tree at the street end.
// Street runs along z (camera mostly looks toward -z); left row fronts at x = -STREET, right row at x = +STREET.
// `dawn` 0..1 warms the sky for an ending. All motion comes from `t` (seconds = frame / 30).

import React, { useMemo } from "react";
import * as THREE from "three";
import { canvasTex, hash2, type V3 } from "./World3D";

export const STREET = 3.2; // half width of the street (house fronts at x = ±STREET)

// ------------------------------------------------------------------ textures
const stoneTex = (base: string, mortar: string, seed: number) =>
  canvasTex(
    256,
    256,
    (c) => {
      c.fillStyle = mortar;
      c.fillRect(0, 0, 256, 256);
      for (let row = 0; row < 8; row++) {
        const off = (row % 2) * 24;
        for (let col = -1; col < 6; col++) {
          const v = hash2(row + seed, col * 3.1 + seed);
          const col0 = new THREE.Color(base).offsetHSL(0, (v - 0.5) * 0.06, (v - 0.5) * 0.12);
          c.fillStyle = `#${col0.getHexString()}`;
          c.fillRect(col * 48 + off + 2, row * 32 + 2, 44, 28);
        }
      }
    },
    [4, 3],
  );

const cobbleTex = () =>
  canvasTex(
    512,
    512,
    (c) => {
      c.fillStyle = "#3a3836";
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 420; i++) {
        const x = hash2(i, 1) * 512;
        const y = hash2(i, 2) * 512;
        const r = 10 + hash2(i, 3) * 12;
        const l = 38 + hash2(i, 4) * 14;
        c.fillStyle = `hsl(${30 + hash2(i, 5) * 20}, 6%, ${l}%)`;
        c.beginPath();
        c.ellipse(x, y, r, r * 0.8, hash2(i, 6) * 3, 0, Math.PI * 2);
        c.fill();
      }
    },
    [10, 30],
  );

const rugTex = () =>
  canvasTex(128, 256, (c) => {
    c.fillStyle = "#8a1e2a";
    c.fillRect(0, 0, 128, 256);
    c.strokeStyle = "#e0b050";
    c.lineWidth = 8;
    c.strokeRect(10, 10, 108, 236);
    c.fillStyle = "#1f4a6a";
    c.beginPath();
    c.moveTo(64, 30);
    c.lineTo(104, 80);
    c.lineTo(104, 220);
    c.lineTo(24, 220);
    c.lineTo(24, 80);
    c.closePath();
    c.fill();
    c.fillStyle = "#e0b050";
    for (let i = 0; i < 6; i++) c.fillRect(30 + i * 13, 236, 6, 14);
  });

// ------------------------------------------------------------------ sky
/** Gradient dome + seeded stars + moon with a halo. `dawn` 0..1 turns the horizon warm. */
export const NightSky: React.FC<{ dawn?: number; moon?: V3 }> = ({ dawn = 0, moon = [-60, 120, -260] }) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { dawn: { value: 0 } },
        vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
        fragmentShader: `uniform float dawn; varying vec3 vP;
          void main(){
            float h = clamp(vP.y, -0.1, 1.0);
            vec3 top = mix(vec3(0.02,0.04,0.11), vec3(0.16,0.22,0.48), dawn);
            vec3 mid = mix(vec3(0.06,0.10,0.22), vec3(0.55,0.42,0.62), dawn);
            vec3 hor = mix(vec3(0.17,0.20,0.30), vec3(1.0,0.62,0.36), dawn);
            vec3 c = h < 0.18 ? mix(hor, mid, h / 0.18) : mix(mid, top, (h - 0.18) / 0.82);
            gl_FragColor = vec4(c, 1.0);
          }`,
      }),
    [],
  );
  mat.uniforms.dawn.value = dawn;
  const stars = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const p: number[] = [];
    for (let i = 0; i < 900; i++) {
      const a = hash2(i, 11) * Math.PI * 2;
      const e = 0.12 + hash2(i, 12) * 1.3;
      p.push(Math.cos(a) * Math.cos(e) * 600, Math.sin(e) * 600, Math.sin(a) * Math.cos(e) * 600);
    }
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    return g;
  }, []);
  return (
    <>
      <mesh material={mat}>
        <sphereGeometry args={[700, 32, 16]} />
      </mesh>
      <points geometry={stars}>
        <pointsMaterial color="#fff6e0" size={2.2} sizeAttenuation={false} transparent opacity={1 - dawn * 0.9} fog={false} depthWrite={false} />
      </points>
      <group position={moon}>
        <mesh>
          <circleGeometry args={[16, 40]} />
          <meshBasicMaterial color={new THREE.Color("#fff4d6").multiplyScalar(2.2)} fog={false} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0, -1]}>
          <circleGeometry args={[46, 40]} />
          <meshBasicMaterial color="#8fa0ff" transparent opacity={0.16 * (1 - dawn)} fog={false} depthWrite={false} />
        </mesh>
      </group>
    </>
  );
};

/** Slow clouds crossing the moon. */
export const NightClouds: React.FC<{ t: number }> = ({ t }) => (
  <>
    {[0, 1, 2, 3].map((i) => (
      <mesh key={i} position={[-160 + ((t * 2.2 + i * 90) % 360), 110 + i * 14, -250 - i * 10]} scale={[60 + i * 12, 9 + i * 2, 4]}>
        <sphereGeometry args={[1, 24, 12]} />
        <meshBasicMaterial color="#56607a" transparent opacity={0.32} fog={false} depthWrite={false} />
      </mesh>
    ))}
  </>
);

// ------------------------------------------------------------------ lights
/** Moonlight (soft blue, shadows) + sky fill + warm bounce. Put once per world. */
/** `level` scales every light (1 = the town default; lower for a darker open-desert night). */
export const NightLights: React.FC<{ at: V3; dawn?: number; level?: number }> = ({ at, dawn = 0, level = 1 }) => {
  const sun = new THREE.Color("#d4dcf4").lerp(new THREE.Color("#ffc890"), dawn);
  return (
    <>
      <hemisphereLight args={[new THREE.Color("#8e9ab8").lerp(new THREE.Color("#ffd0a0"), dawn), "#3a3230", (0.95 + dawn * 0.6) * level]} />
      <directionalLight
        position={[at[0] + 14, 22, at[2] + 18]}
        target-position={[at[0], 0, at[2]]}
        color={sun}
        intensity={(1.6 + dawn * 1.4) * level}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={22}
        shadow-camera-bottom={-22}
        shadow-camera-near={1}
        shadow-camera-far={90}
        shadow-bias={-0.0004}
        shadow-radius={5}
      />
      <ambientLight intensity={0.28 * level} color="#b0b0b8" />
    </>
  );
};

// ------------------------------------------------------------------ ground
export const Street: React.FC = () => {
  const tex = useMemo(cobbleTex, []);
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -20]} receiveShadow>
        <planeGeometry args={[STREET * 2 + 0.4, 120]} />
        <meshStandardMaterial map={tex} roughness={0.95} color="#c8c4be" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, -60]} receiveShadow>
        <planeGeometry args={[400, 400]} />
        <meshStandardMaterial color="#3a3634" roughness={1} />
      </mesh>
    </>
  );
};

// ------------------------------------------------------------------ houses
/** Flat-roofed stone house. Front faces the street. `lit` 0..1 warm window, `door` 0..1 open. */
export const StoneHouse: React.FC<{ z: number; side: -1 | 1; w?: number; h?: number; d?: number; tone?: number; lit?: number; door?: number; seed?: number }> = ({
  z,
  side,
  w = 5,
  h = 3.6,
  d = 5,
  tone = 0,
  lit = 0,
  door = 0,
  seed = 1,
}) => {
  const base = ["#c9a88a", "#b89c86", "#d2b494", "#a89090"][tone % 4];
  const tex = useMemo(() => stoneTex(base, "#6a5a5a", seed), [base, seed]);
  const fx = side * STREET; // front plane x
  const cx = fx + side * (d / 2);
  const face = side === -1 ? Math.PI / 2 : -Math.PI / 2; // local +z toward the street
  const win = new THREE.Color("#ffb050").multiplyScalar(0.3 + lit * 2.6);
  return (
    <group position={[cx, 0, z]} rotation={[0, face, 0]}>
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial map={tex} roughness={0.9} />
      </mesh>
      {/* parapet */}
      <mesh position={[0, h + 0.15, 0]} castShadow>
        <boxGeometry args={[w + 0.12, 0.3, d + 0.12]} />
        <meshStandardMaterial color="#8a7468" roughness={1} />
      </mesh>
      {/* door (hinged on its left edge) */}
      <group position={[-0.45, 0, d / 2 + 0.01]} rotation={[0, -door * 1.3, 0]}>
        <mesh position={[0.45, 1.05, 0.02]} castShadow>
          <boxGeometry args={[0.9, 2.1, 0.06]} />
          <meshStandardMaterial color="#5a3420" roughness={0.8} />
        </mesh>
      </group>
      {door > 0.02 && (
        <mesh position={[0, 1.05, d / 2 - 0.02]}>
          <planeGeometry args={[0.9, 2.1]} />
          <meshBasicMaterial color={new THREE.Color("#ff9a40").multiplyScalar(0.8 + door * 1.2)} toneMapped={false} />
        </mesh>
      )}
      {/* window */}
      <mesh position={[1.4, 2.0, d / 2 + 0.01]}>
        <planeGeometry args={[0.8, 0.7]} />
        <meshBasicMaterial color={win} toneMapped={false} />
      </mesh>
      <mesh position={[1.4, 2.0, d / 2 + 0.02]}>
        <planeGeometry args={[0.06, 0.7]} />
        <meshBasicMaterial color="#2a1a14" />
      </mesh>
      {lit > 0.05 && <pointLight position={[1.4, 2.0, d / 2 + 0.8]} color="#ffa44a" intensity={lit * 4} distance={6} decay={2} />}
    </group>
  );
};

/** The two rows of houses + a far city wall. `lights` overrides the lit amount of house index i. */
export const TownRows: React.FC<{ t: number; lights?: Record<string, number>; doors?: Record<string, number> }> = ({ t, lights = {}, doors = {} }) => {
  const rows: { key: string; z: number; side: -1 | 1; w: number; h: number; tone: number; lit: number }[] = [];
  for (let i = 0; i < 7; i++) {
    rows.push({ key: `L${i}`, z: 6 - i * 5.4, side: -1, w: 5, h: 3.2 + hash2(i, 1) * 1.6, tone: i, lit: hash2(i, 2) > 0.45 ? 0.6 : 0.05 });
    rows.push({ key: `R${i}`, z: 6.6 - i * 5.4, side: 1, w: 5, h: 3.0 + hash2(i, 3) * 1.8, tone: i + 1, lit: hash2(i, 4) > 0.4 ? 0.7 : 0.05 });
  }
  const flick = (i: number) => 1 + Math.sin(t * 9 + i) * 0.06 + Math.sin(t * 23 + i * 2) * 0.04;
  return (
    <>
      {rows.map((r, i) => (
        <StoneHouse key={r.key} z={r.z} side={r.side} w={r.w} h={r.h} tone={r.tone} seed={i} lit={(lights[r.key] ?? r.lit) * flick(i)} door={doors[r.key] ?? 0} />
      ))}
      {/* far city wall with a gate and two towers */}
      <mesh position={[0, 3, -48]} receiveShadow>
        <boxGeometry args={[60, 6, 1.5]} />
        <meshStandardMaterial color="#6a5a6e" roughness={1} />
      </mesh>
      {[-9, 9].map((x) => (
        <mesh key={x} position={[x, 4.5, -48]}>
          <cylinderGeometry args={[1.8, 2, 9, 12]} />
          <meshStandardMaterial color="#6e5e72" roughness={1} />
        </mesh>
      ))}
      {/* far hills */}
      {[-80, -30, 30, 85].map((x, i) => (
        <mesh key={x} position={[x, -6, -160 - i * 10]} scale={[60, 22 + i * 4, 30]}>
          <sphereGeometry args={[1, 16, 8]} />
          <meshStandardMaterial color="#262c3a" roughness={1} />
        </mesh>
      ))}
    </>
  );
};

// ------------------------------------------------------------------ props
/** Raised stone porch with a prayer mat, in front of a left-row house (the worshipper's place). */
export const Porch: React.FC<{ z: number; empty?: boolean }> = ({ z }) => {
  const rug = useMemo(rugTex, []);
  const x = -STREET + 0.7;
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.15, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.4, 0.3, 3]} />
        <meshStandardMaterial color="#9a8478" roughness={1} />
      </mesh>
      <mesh position={[0, 0.31, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 2]} receiveShadow>
        <planeGeometry args={[0.8, 1.6]} />
        <meshStandardMaterial map={rug} roughness={1} />
      </mesh>
    </group>
  );
};

/** Clay oil lamp with a living flame and warm light. `flame` 0..1 (0 = out). */
export const Diya3D: React.FC<{ pos: V3; flame: number; t: number; light?: number }> = ({ pos, flame, t, light = 3 }) => {
  const geo = useMemo(() => {
    const pts = [
      [0, 0],
      [0.06, 0],
      [0.1, 0.03],
      [0.11, 0.06],
      [0.08, 0.065],
      [0.0, 0.05],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(pts, 24);
  }, []);
  const fl = flame * (1 + Math.sin(t * 17) * 0.08 + Math.sin(t * 31) * 0.05);
  const sway = Math.sin(t * 5) * 0.12 * flame;
  return (
    <group position={pos}>
      <mesh geometry={geo} castShadow>
        <meshStandardMaterial color="#b0603a" roughness={0.8} />
      </mesh>
      {fl > 0.02 && (
        <group position={[0.09, 0.07, 0]} rotation={[0, 0, sway]} scale={[fl, fl, fl]}>
          <mesh position={[0, 0.045, 0]}>
            <coneGeometry args={[0.022, 0.09, 12]} />
            <meshBasicMaterial color={new THREE.Color("#ffd27a").multiplyScalar(3)} toneMapped={false} />
          </mesh>
          <mesh position={[0, 0.03, 0]}>
            <sphereGeometry args={[0.03, 12, 8]} />
            <meshBasicMaterial color={new THREE.Color("#ff8a2a").multiplyScalar(2)} toneMapped={false} transparent opacity={0.8} />
          </mesh>
        </group>
      )}
      <pointLight position={[0.09, 0.2, 0]} color="#ffa040" intensity={light * fl} distance={5} decay={2} />
    </group>
  );
};

/** Earth mound with a headstone. `bloom` 0..1 small flowers grow on it; `dry` adds a dead twig. */
export const Grave3D: React.FC<{ x: number; z: number; bloom?: number; dry?: boolean; t: number }> = ({ x, z, bloom = 0, dry = false, t }) => (
  <group position={[x, 0, z]}>
    <mesh position={[0, 0, 0]} scale={[0.55, 0.28, 1.1]} castShadow receiveShadow>
      <sphereGeometry args={[1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
      <meshStandardMaterial color={dry ? "#6a5848" : "#5a4a40"} roughness={1} />
    </mesh>
    <mesh position={[0, 0.4, -1.05]} castShadow>
      <boxGeometry args={[0.5, 0.8, 0.12]} />
      <meshStandardMaterial color="#8a8494" roughness={1} />
    </mesh>
    {dry && (
      <group position={[0.15, 0.2, 0.2]} rotation={[0, 0, -0.5]}>
        <mesh position={[0, 0.25, 0]}>
          <cylinderGeometry args={[0.012, 0.02, 0.5, 5]} />
          <meshStandardMaterial color="#4a3a2a" />
        </mesh>
        <mesh position={[0.08, 0.38, 0]} rotation={[0, 0, -0.9]}>
          <cylinderGeometry args={[0.008, 0.012, 0.22, 5]} />
          <meshStandardMaterial color="#4a3a2a" />
        </mesh>
      </group>
    )}
    {bloom > 0.01 &&
      Array.from({ length: 22 }).map((_, i) => {
        const a = hash2(i, 41) * Math.PI * 2;
        const r = Math.sqrt(hash2(i, 42));
        const px = Math.cos(a) * r * 0.45;
        const pz = Math.sin(a) * r * 0.95;
        const py = 0.28 * Math.sqrt(Math.max(0, 1 - r * r)) + 0.02;
        const k = Math.max(0, Math.min(1, bloom * 1.6 - hash2(i, 43) * 0.6));
        const col = ["#ffe070", "#ff8ab0", "#ffffff", "#b8a0ff"][i % 4];
        return (
          <group key={i} position={[px, py, pz]} scale={[k, k, k]} rotation={[0, 0, Math.sin(t * 2 + i) * 0.15]}>
            <mesh position={[0, 0.05, 0]}>
              <cylinderGeometry args={[0.006, 0.006, 0.1, 4]} />
              <meshStandardMaterial color="#4a8a3a" />
            </mesh>
            <mesh position={[0, 0.11, 0]}>
              <sphereGeometry args={[0.035, 8, 6]} />
              <meshStandardMaterial color={col} emissive={col} emissiveIntensity={0.35} />
            </mesh>
          </group>
        );
      })}
  </group>
);

/** Bare old tree (graveyard), branches sway a little. */
export const DeadTree3D: React.FC<{ x: number; z: number; t: number; s?: number }> = ({ x, z, t, s = 1 }) => {
  const br: [number, number, number, number][] = [
    [1.6, 0.7, 0.9, 1.2],
    [2.1, -0.8, 0.7, 2.4],
    [2.6, 0.5, 0.6, 3.6],
    [2.9, -0.4, 0.5, 5],
  ];
  return (
    <group position={[x, 0, z]} scale={[s, s, s]}>
      <mesh position={[0, 1.6, 0]} castShadow>
        <cylinderGeometry args={[0.12, 0.26, 3.2, 8]} />
        <meshStandardMaterial color="#3a2a26" roughness={1} />
      </mesh>
      {br.map(([y, rz, len, ry], i) => (
        <group key={i} position={[0, y, 0]} rotation={[0, ry, rz + Math.sin(t * 0.9 + i) * 0.03]}>
          <mesh position={[0, len / 2, 0]} castShadow>
            <cylinderGeometry args={[0.03, 0.08, len, 6]} />
            <meshStandardMaterial color="#3a2a26" roughness={1} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/** Low dry-stone wall around the graveyard. */
export const LowWall: React.FC<{ a: [number, number]; b: [number, number] }> = ({ a, b }) => {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const len = Math.hypot(dx, dz);
  return (
    <mesh position={[(a[0] + b[0]) / 2, 0.35, (a[1] + b[1]) / 2]} rotation={[0, -Math.atan2(dz, dx), 0]} castShadow receiveShadow>
      <boxGeometry args={[len, 0.7, 0.4]} />
      <meshStandardMaterial color="#7a6a70" roughness={1} />
    </mesh>
  );
};

/** Cloth hung between two houses, flutters. */
export const HangingCloth: React.FC<{ z: number; y?: number; color: string; t: number }> = ({ z, y = 3.1, color, t }) => (
  <group position={[0, y, z]}>
    <mesh rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[0.015, 0.015, STREET * 2, 4]} />
      <meshStandardMaterial color="#2a2020" />
    </mesh>
    {[-1.4, -0.2, 1.0].map((x, i) => (
      <mesh key={i} position={[x, -0.35, Math.sin(t * 2.4 + i) * 0.06]} rotation={[Math.sin(t * 2.1 + i * 1.3) * 0.25, 0, 0]}>
        <planeGeometry args={[0.7, 0.7]} />
        <meshStandardMaterial color={[color, "#e8d8b0", "#2a6a8a"][i]} side={THREE.DoubleSide} roughness={1} />
      </mesh>
    ))}
  </group>
);

/** Wall lantern with warm light (street life). */
export const WallLamp: React.FC<{ x: number; z: number; t: number; i?: number }> = ({ x, z, t, i = 0 }) => {
  const k = 1 + Math.sin(t * 11 + i) * 0.08;
  return (
    <group position={[x, 2.4, z]}>
      <mesh>
        <boxGeometry args={[0.18, 0.26, 0.18]} />
        <meshBasicMaterial color={new THREE.Color("#ffb45a").multiplyScalar(2.2 * k)} toneMapped={false} />
      </mesh>
      <pointLight color="#ffa040" intensity={3.2 * k} distance={7} decay={2} />
    </group>
  );
};
