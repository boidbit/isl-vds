// Sui3D: hybrid-3D sets for samundar-aur-sui (Sahih Muslim 2577, Hadith Qudsi: "…no more than a needle takes from
// the sea"). Environment first (owner 2026-12-14: "puppet basic hain, baaki env top level"). Six places, each drawn
// alone at the origin (a scene shows one place at a time):
//  - NeedleMacro: a polished steel needle tip with one refracting water drop hanging from it, a sea of soft bokeh
//    lights behind, slow glints; the drop can swell (the hook push-in).
//  - Kamra: Karim's mud-brick room at night: plastered walls with cracks, wooden roof beams, a niche with a flickering
//    diya (real point light), an empty clay handi on its side, a straw mat, a quilt with two sleeping children
//    (breathing), a small window with the moon and stars, moonlight on the floor, dust in the lamp light.
//    `dawn` 0..1 turns the window light from night blue to a warm first light (the last scene).
//  - Khet: a dawn wheat field to the horizon (14k blades swaying in waves of wind), a river of light through it,
//    trees, a far village with chimney smoke, flocks crossing the sun; a sky dome with a rising sun and rays.
//  - Maidan: one plain without end at dusk, ringed by far blue mountains; `fill` 0..1 fills it with people outward
//    from the centre (instanced, 36k + a far carpet of points), `rise` 0..1 sends a light up from each person (duas)
//    that drifts up into the sky and becomes stars.
//  - Samundar: an open ocean at golden sunset (Gerstner waves, fresnel sky, sun glitter, crest foam), a huge low sun.
//    The needle can dip into it (`dip` 0..1..0) and come out with one drop.
//  - Zameen: the earth from space: a blue ocean globe with cloud bands, a glowing atmosphere rim, the sun, stars.
// Driven by t (seconds) and plain numbers only; no clock, no Math.random. Nothing depicts Allah, angels or jinn.

import React, { useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { canvasTex, hash2, type V3 } from "./World3D";
import { Flock3D } from "./Feel3D";

const H = (i: number, k: number) => hash2(i * 1.37 + k * 0.11, k * 3.7 + i * 0.013);
const ss = (a: number, b: number, x: number) => {
  const k = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

// ------------------------------------------------------------------ shared: sky dome + environment for reflections
const SKY_VERT = `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const SKY_FRAG = `
uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uLow; uniform vec3 uSunDir; uniform vec3 uSunCol; uniform float uSunSize; uniform float uStars; uniform float uTime;
varying vec3 vDir;
float h(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
void main(){
  vec3 d = normalize(vDir);
  float y = d.y;
  vec3 c = y > 0.0 ? mix(uMid, uTop, pow(clamp(y,0.0,1.0), 0.55)) : mix(uMid, uLow, clamp(-y*6.0,0.0,1.0));
  float sd = max(dot(d, normalize(uSunDir)), 0.0);
  c += uSunCol * (pow(sd, 900.0/uSunSize) * 6.0 + pow(sd, 60.0) * 0.55 + pow(sd, 6.0) * 0.22);
  // stars: a hashed grid on the sphere, twinkling
  if (uStars > 0.0) {
    vec3 g = floor(d * 220.0);
    float s = h(g);
    float tw = 0.6 + 0.4 * sin(uTime * (1.0 + s * 3.0) + s * 40.0);
    float star = step(0.9965, s) * tw * smoothstep(-0.05, 0.25, y);
    // a faint milky band
    float band = exp(-pow(dot(d, normalize(vec3(0.3, 0.55, -0.8))) * 3.2, 2.0)) * 0.10;
    c += uStars * (vec3(star) * 1.6 + vec3(0.55, 0.6, 0.85) * band * (0.6 + 0.4 * h(floor(d * 90.0))));
  }
  gl_FragColor = vec4(c, 1.0);
}`;

export type SkyDef = { top: string; mid: string; low: string; sun: V3; sunCol: string; sunSize?: number; stars?: number };

export const SkyDome: React.FC<{ s: SkyDef; t: number; r?: number }> = ({ s, t, r = 1200 }) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          uTop: { value: new THREE.Color() },
          uMid: { value: new THREE.Color() },
          uLow: { value: new THREE.Color() },
          uSunDir: { value: new THREE.Vector3() },
          uSunCol: { value: new THREE.Color() },
          uSunSize: { value: 1 },
          uStars: { value: 0 },
          uTime: { value: 0 },
        },
        vertexShader: SKY_VERT,
        fragmentShader: SKY_FRAG,
      }),
    [],
  );
  const u = mat.uniforms;
  u.uTop.value.set(s.top);
  u.uMid.value.set(s.mid);
  u.uLow.value.set(s.low);
  u.uSunDir.value.set(...s.sun).normalize();
  u.uSunCol.value.set(s.sunCol);
  u.uSunSize.value = s.sunSize ?? 1;
  u.uStars.value = s.stars ?? 0;
  u.uTime.value = t;
  const cam = useThree((st) => st.camera);
  r = Math.min(r, 1000); // inside the camera's far plane (1500)
  return (
    <mesh position={cam.position.toArray() as V3} material={mat} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[r, 48, 32]} />
    </mesh>
  );
};

/** Sets scene.environment to a soft gradient (metal and water need something to reflect). */
export const EnvGrad: React.FC<{ top: string; mid: string; low: string; spot?: string }> = ({ top, mid, low, spot = "#ffffff" }) => {
  const scene = useThree((st) => st.scene);
  const tex = useMemo(() => {
    const t = canvasTex(512, 256, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, top);
      g.addColorStop(0.48, mid);
      g.addColorStop(0.52, low);
      g.addColorStop(1, low);
      c.fillStyle = g;
      c.fillRect(0, 0, 512, 256);
      // bright soft windows for crisp highlights
      for (let i = 0; i < 5; i++) {
        const rg = c.createRadialGradient(60 + i * 100, 70 + (i % 2) * 30, 2, 60 + i * 100, 70 + (i % 2) * 30, 34);
        rg.addColorStop(0, spot);
        rg.addColorStop(1, "rgba(255,255,255,0)");
        c.fillStyle = rg;
        c.fillRect(0, 0, 512, 256);
      }
    });
    t.mapping = THREE.EquirectangularReflectionMapping;
    return t;
  }, [top, mid, low, spot]);
  scene.environment = tex;
  return null;
};

// ------------------------------------------------------------------ the needle and the drop
/** Needle along +y from its tip at `tip` (the tip points down), length `len` (m), rotated by `tilt` (rad, about z). */
export const Needle3D: React.FC<{ tip: V3; len?: number; tilt?: number; yaw?: number }> = ({ tip, len = 3.2, tilt = 0.18, yaw = 0 }) => {
  const geo = useMemo(() => {
    // a lathe profile: sharp point, long shaft, flattened eye end
    const r = 0.06;
    const pts: THREE.Vector2[] = [];
    pts.push(new THREE.Vector2(0.0005, 0));
    for (let i = 1; i <= 14; i++) {
      const k = i / 14;
      pts.push(new THREE.Vector2(r * Math.pow(k, 0.62), 0.55 * k));
    }
    pts.push(new THREE.Vector2(r, len - 0.25));
    pts.push(new THREE.Vector2(r * 0.92, len - 0.05));
    pts.push(new THREE.Vector2(r * 0.5, len));
    pts.push(new THREE.Vector2(0.0005, len + 0.01));
    const g = new THREE.LatheGeometry(pts, 48);
    return g;
  }, [len]);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#e8ecf2", metalness: 1, roughness: 0.12, envMapIntensity: 1.6 }), []);
  return (
    <group position={tip} rotation={[0, yaw, tilt]}>
      <mesh geometry={geo} material={mat} castShadow />
      {/* the eye: a dark slot near the top */}
      <mesh position={[0, len - 0.32, 0]} scale={[0.064, 0.16, 0.02]}>
        <sphereGeometry args={[1, 16, 12]} />
        <meshBasicMaterial color="#0a0c12" />
      </mesh>
    </group>
  );
};

/** One water drop: refracting, with a bright rim; `r` radius, hangs below `at` (pear shape when hanging). */
export const Drop3D: React.FC<{ at: V3; r: number; wobble?: number; t: number }> = ({ at, r, wobble = 0, t }) => {
  const mat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: "#ffffff",
        metalness: 0,
        roughness: 0.02,
        transmission: 1,
        thickness: 0.35,
        ior: 1.33,
        clearcoat: 1,
        clearcoatRoughness: 0.02,
        envMapIntensity: 2.2,
        attenuationColor: new THREE.Color("#d8f2ff"),
        attenuationDistance: 6,
      }),
    [],
  );
  const sq = 1 + Math.sin(t * 7) * 0.025 * wobble;
  return (
    <group position={[at[0], at[1] - r * 0.92, at[2]]} scale={[r / sq, r * sq * 1.12, r / sq]}>
      <mesh material={mat}>
        <sphereGeometry args={[1, 64, 48]} />
      </mesh>
      <mesh scale={1.04}>
        <sphereGeometry args={[1, 48, 32]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          side={THREE.BackSide}
          vertexShader={`varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`}
          fragmentShader={`varying vec3 vN; varying vec3 vV; void main(){ float r = pow(1.0 - abs(dot(vN, vV)), 2.5); gl_FragColor = vec4(vec3(0.75,0.9,1.0) * r * 1.6, r); }`}
        />
      </mesh>
      {/* the neck where it clings to the tip */}
      <mesh position={[0, 0.86, 0]} scale={[0.34, 0.42, 0.34]} material={mat}>
        <sphereGeometry args={[1, 24, 16]} />
      </mesh>
      {/* a tiny bright highlight + the warm caustic in its belly */}
      <mesh position={[-0.38, 0.42, 0.72]} scale={0.09}>
        <sphereGeometry args={[1, 12, 8]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      <mesh position={[0.2, -0.55, 0.62]} scale={[0.32, 0.12, 0.1]}>
        <sphereGeometry args={[1, 12, 8]} />
        <meshBasicMaterial color="#ffd89a" transparent opacity={0.55} />
      </mesh>
    </group>
  );
};

/** Soft round lights far behind the needle (they blur into bokeh with the depth of field). */
const Bokeh: React.FC<{ t: number; n?: number; c?: V3; spread?: number; cols?: string[] }> = ({ t, n = 90, c = [0, 0, -18], spread = 16, cols = ["#ffd28a", "#8ad0ff", "#ffffff", "#ffb36a"] }) => {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ toneMapped: false }), n);
    const col = new THREE.Color();
    for (let i = 0; i < n; i++) m.setColorAt(i, col.set(cols[i % cols.length]).multiplyScalar(1.2 + H(i, 9) * 1.4));
    m.frustumCulled = false;
    return m;
  }, [n, cols]);
  const o = useMemo(() => new THREE.Object3D(), []);
  for (let i = 0; i < n; i++) {
    o.position.set(c[0] + (H(i, 1) - 0.5) * spread * 2 + Math.sin(t * 0.3 + i) * 0.3, c[1] + (H(i, 2) - 0.5) * spread * 1.4 + Math.cos(t * 0.25 + i) * 0.2, c[2] - H(i, 3) * spread);
    o.scale.setScalar(0.08 + H(i, 4) * 0.22);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

export const NEEDLE_TIP: V3 = [0, 1.6, 0];

/** The hook macro: the needle tip, the drop, bokeh. `swell` grows the drop (0..1). */
export const NeedleMacro: React.FC<{ t: number; swell?: number }> = ({ t, swell = 0 }) => (
  <>
    <color attach="background" args={["#0c1c3e"]} />
    <EnvGrad top="#3a5aa8" mid="#ffd29a" low="#0c1a3a" spot="#ffffff" />
    <ambientLight intensity={0.25} color="#6a80c0" />
    <directionalLight position={[3, 5, 4]} intensity={2.4} color="#ffe2b0" />
    <pointLight position={[-2, 2.4, 2]} intensity={6} distance={8} color="#8ac8ff" />
    <Needle3D tip={NEEDLE_TIP} tilt={0.16} yaw={0.4} />
    <Drop3D at={NEEDLE_TIP} r={0.12 + 0.05 * swell} wobble={1} t={t} />
    <Bokeh t={t} />
    <Bokeh t={t} n={60} c={[0, -2, -12]} spread={12} cols={["#3a8ad8", "#8ad0ff", "#ffd28a"]} />
  </>
);

// ------------------------------------------------------------------ Karim's room
export const KAMRA = { W: 5.2, D: 4.6, Hgt: 3.0, KARIM: [0.5, 0, -0.6] as V3, KIDS: [-1.35, 0, -1.2] as V3, DIYA: [1.9, 1.35, -2.18] as V3, HANDI: [1.25, 0, 0.35] as V3, WINDOW: [-0.6, 1.75, -2.3] as V3 };

const mudTex = (base: string, dark: string, seed: number) =>
  canvasTex(
    512,
    512,
    (c) => {
      c.fillStyle = base;
      c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 2600; i++) {
        const x = hash2(i, seed) * 512,
          y = hash2(i, seed + 1) * 512,
          r = 2 + hash2(i, seed + 2) * 14;
        c.fillStyle = `rgba(${hash2(i, 3) > 0.5 ? "255,240,210" : "60,36,20"},${0.03 + hash2(i, seed + 4) * 0.06})`;
        c.beginPath();
        c.arc(x, y, r, 0, Math.PI * 2);
        c.fill();
      }
      // hairline cracks
      c.strokeStyle = dark;
      c.lineWidth = 1.4;
      for (let k = 0; k < 7; k++) {
        let x = hash2(k, seed + 9) * 512,
          y = hash2(k, seed + 10) * 512;
        c.beginPath();
        c.moveTo(x, y);
        for (let s = 0; s < 12; s++) {
          x += (hash2(k * 20 + s, seed + 11) - 0.5) * 40;
          y += 8 + hash2(k * 20 + s, seed + 12) * 20;
          c.lineTo(x, y);
        }
        c.stroke();
      }
    },
    [2, 1],
  );

const Diya: React.FC<{ at: V3; t: number; glow?: number }> = ({ at, t, glow = 1 }) => {
  const fl = 1 + Math.sin(t * 17) * 0.08 + Math.sin(t * 29 + 1) * 0.06 + Math.sin(t * 7.3) * 0.05;
  return (
    <group position={at}>
      <mesh scale={[0.11, 0.035, 0.08]}>
        <sphereGeometry args={[1, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
        <meshStandardMaterial color="#9a4a24" roughness={0.8} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0.06, 0.05, 0]} scale={[0.022 * fl, 0.07 * fl, 0.022 * fl]}>
        <sphereGeometry args={[1, 12, 10]} />
        <meshBasicMaterial color="#fff2b0" toneMapped={false} />
      </mesh>
      <mesh position={[0.06, 0.07, 0]} scale={[0.05 * fl, 0.13 * fl, 0.05 * fl]}>
        <sphereGeometry args={[1, 12, 10]} />
        <meshBasicMaterial color="#ff9a3a" transparent opacity={0.45} toneMapped={false} depthWrite={false} />
      </mesh>
      <pointLight position={[0.06, 0.15, 0.1]} intensity={5.5 * fl * glow} distance={7.5} decay={1.6} color="#ffd0a0" castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} />
    </group>
  );
};

/** A clay cooking pot (handi), lying on its side when `tipped`. */
const Handi: React.FC<{ at: V3; tipped?: number; s?: number }> = ({ at, tipped = 1, s = 1 }) => {
  const geo = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 24; i++) {
      const k = i / 24;
      const y = k * 0.36;
      const r = 0.05 + Math.sin(Math.min(1, k * 1.15) * Math.PI) * 0.17 + (k > 0.86 ? (k - 0.86) * 0.5 : 0);
      pts.push(new THREE.Vector2(r, y));
    }
    return new THREE.LatheGeometry(pts, 40);
  }, []);
  return (
    <group position={[at[0], at[1] + 0.2 * tipped * s, at[2]]} rotation={[0, 0.6, (Math.PI / 2) * 0.92 * tipped]} scale={s}>
      <mesh geometry={geo} castShadow>
        <meshStandardMaterial color="#8a4a2a" roughness={0.75} side={THREE.DoubleSide} />
      </mesh>
      {/* a black soot ring + one dry grain left inside */}
      <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.1, 20]} />
        <meshStandardMaterial color="#1a120c" roughness={1} />
      </mesh>
    </group>
  );
};

/** A quilt over two sleeping children; `breath` uses t. */
const SleepingKids: React.FC<{ at: V3; t: number }> = ({ at, t }) => {
  const b = (ph: number) => 1 + Math.sin(t * 1.6 + ph) * 0.03;
  const quilt = useMemo(
    () =>
      canvasTex(256, 256, (c) => {
        c.fillStyle = "#6a2a4a";
        c.fillRect(0, 0, 256, 256);
        const cols = ["#c8a040", "#2a5a6a", "#a03a2a", "#e8d8b0"];
        for (let y = 0; y < 8; y++)
          for (let x = 0; x < 8; x++) {
            c.fillStyle = cols[(x + y * 3) % 4];
            c.globalAlpha = 0.55;
            c.fillRect(x * 32 + 4, y * 32 + 4, 24, 24);
          }
        c.globalAlpha = 1;
      }),
    [],
  );
  return (
    <group position={at} rotation={[0, 0.35, 0]}>
      {/* mattress */}
      <mesh position={[0, 0.05, 0]} scale={[1.9, 0.1, 1.1]}>
        <boxGeometry />
        <meshStandardMaterial color="#d8ccb0" roughness={0.95} />
      </mesh>
      {[0, 1].map((k) => (
        <group key={k} position={[0.15, 0, -0.25 + k * 0.5]}>
          <mesh position={[0, 0.16, 0]} scale={[0.7 * (k ? 0.86 : 1), 0.13 * b(k * 2), 0.22]}>
            <sphereGeometry args={[1, 24, 14]} />
            <meshStandardMaterial map={quilt} roughness={0.9} />
          </mesh>
          {/* head on a small pillow */}
          <mesh position={[-0.78 * (k ? 0.86 : 1), 0.17, 0]} scale={[0.12, 0.08, 0.16]}>
            <sphereGeometry args={[1, 16, 10]} />
            <meshStandardMaterial color="#efe6d2" roughness={1} />
          </mesh>
          <mesh position={[-0.7 * (k ? 0.86 : 1), 0.27, 0]} scale={0.13 * (k ? 0.9 : 1)}>
            <sphereGeometry args={[1, 20, 14]} />
            <meshStandardMaterial color="#b98258" roughness={0.7} />
          </mesh>
          {/* hair on the pillow side, the sleeping face turned up: closed eyes, a small nose, a soft mouth */}
          <mesh position={[-0.73 * (k ? 0.86 : 1), 0.27, 0]} rotation={[0, 0, Math.PI / 2]} scale={0.135 * (k ? 0.9 : 1)}>
            <sphereGeometry args={[1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#1e1410" roughness={0.8} />
          </mesh>
          {[-1, 1].map((sd) => (
            <mesh key={sd} position={[-0.66 * (k ? 0.86 : 1), 0.385 * (k ? 0.96 : 1), sd * 0.045]} rotation={[0, 0, 0]} scale={[0.012, 0.004, 0.03]}>
              <sphereGeometry args={[1, 8, 6]} />
              <meshBasicMaterial color="#3a2014" />
            </mesh>
          ))}
          <mesh position={[-0.6 * (k ? 0.86 : 1), 0.39 * (k ? 0.96 : 1), 0]} scale={[0.02, 0.016, 0.016]}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshStandardMaterial color="#a8704a" roughness={0.8} />
          </mesh>
          <mesh position={[-0.56 * (k ? 0.86 : 1), 0.37 * (k ? 0.96 : 1), 0]} scale={[0.008, 0.004, 0.022]}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshBasicMaterial color="#7a3a2a" />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/** Floating dust motes in a light beam. */
const Motes: React.FC<{ c: V3; t: number; n?: number; r?: number; color?: string }> = ({ c, t, n = 160, r = 1.4, color = "#ffd8a0" }) => {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, toneMapped: false, depthWrite: false }), n);
    m.frustumCulled = false;
    return m;
  }, [n, color]);
  const o = useMemo(() => new THREE.Object3D(), []);
  for (let i = 0; i < n; i++) {
    const y = ((H(i, 1) + t * 0.02 * (0.5 + H(i, 2))) % 1) * r * 1.6 - r * 0.8;
    o.position.set(c[0] + (H(i, 3) - 0.5) * r * 2 + Math.sin(t * 0.4 + i) * 0.1, c[1] + y, c[2] + (H(i, 4) - 0.5) * r * 2 + Math.cos(t * 0.3 + i) * 0.1);
    o.scale.setScalar(0.004 + H(i, 5) * 0.006);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

export const Kamra: React.FC<{ t: number; dawn?: number; diya?: number }> = ({ t, dawn = 0, diya = 1 }) => {
  const { W, D, Hgt } = KAMRA;
  const wall = useMemo(() => mudTex("#c4ac8c", "rgba(60,40,24,0.4)", 11), []);
  const floor = useMemo(() => mudTex("#6e4a30", "rgba(30,18,10,0.4)", 23), []);
  const mat = useMemo(
    () =>
      canvasTex(256, 256, (c) => {
        c.fillStyle = "#c8a868";
        c.fillRect(0, 0, 256, 256);
        for (let y = 0; y < 256; y += 6) {
          c.fillStyle = y % 12 ? "rgba(120,80,30,0.25)" : "rgba(255,240,200,0.2)";
          c.fillRect(0, y, 256, 3);
        }
        c.fillStyle = "#8a2a2a";
        c.fillRect(0, 20, 256, 10);
        c.fillRect(0, 226, 256, 10);
      }),
    [],
  );
  const winCol = new THREE.Color("#3a5a9a").lerp(new THREE.Color("#ffc27a"), dawn);
  const sky = new THREE.Color("#0a1430").lerp(new THREE.Color("#f0a860"), dawn);
  return (
    <>
      <color attach="background" args={["#05060c"]} />
      <EnvGrad top="#1a1a28" mid="#5a4a3a" low="#120e0a" spot="#ffd8b0" />
      <ambientLight intensity={0.3 + dawn * 0.25} color={dawn > 0.5 ? "#ffd2a0" : "#5a6aa0"} />
      {/* floor, walls, ceiling */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[W, D]} />
        <meshStandardMaterial map={floor} roughness={0.95} />
      </mesh>
      <mesh position={[0, Hgt / 2, -D / 2]} receiveShadow>
        <planeGeometry args={[W, Hgt]} />
        <meshStandardMaterial map={wall} roughness={0.95} />
      </mesh>
      <mesh position={[-W / 2, Hgt / 2, 0]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[D, Hgt]} />
        <meshStandardMaterial map={wall} roughness={0.95} />
      </mesh>
      <mesh position={[W / 2, Hgt / 2, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[D, Hgt]} />
        <meshStandardMaterial map={wall} roughness={0.95} />
      </mesh>
      <mesh position={[0, Hgt / 2, D / 2]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[W, Hgt]} />
        <meshStandardMaterial map={wall} roughness={0.95} />
      </mesh>
      <mesh position={[0, Hgt, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[W, D]} />
        <meshStandardMaterial color="#3a2618" roughness={1} />
      </mesh>
      {/* roof beams */}
      {[-1.8, -0.6, 0.6, 1.8].map((x) => (
        <mesh key={x} position={[x, Hgt - 0.08, 0]} castShadow>
          <boxGeometry args={[0.16, 0.16, D]} />
          <meshStandardMaterial color="#4a3020" roughness={0.9} />
        </mesh>
      ))}
      {/* the window: a deep opening with a wooden frame, the night (or dawn) sky, the moon, stars */}
      <group position={KAMRA.WINDOW}>
        <mesh position={[0, 0, -0.05]}>
          <planeGeometry args={[0.9, 0.8]} />
          <meshBasicMaterial color={sky} toneMapped={false} />
        </mesh>
        {Array.from({ length: 26 }, (_, i) => (
          <mesh key={i} position={[(H(i, 1) - 0.5) * 0.84, (H(i, 2) - 0.5) * 0.74, -0.04]} scale={0.004 + H(i, 3) * 0.004}>
            <circleGeometry args={[1, 6]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={(1 - dawn) * (0.5 + 0.5 * Math.sin(t * 2 + i))} toneMapped={false} />
          </mesh>
        ))}
        <mesh position={[0.22, 0.18, -0.03]}>
          <circleGeometry args={[0.07, 24]} />
          <meshBasicMaterial color="#fff6dc" transparent opacity={1 - dawn * 0.8} toneMapped={false} />
        </mesh>
        {[
          [0, 0.43, 1.02, 0.08],
          [0, -0.43, 1.02, 0.08],
          [-0.47, 0, 0.08, 0.94],
          [0.47, 0, 0.08, 0.94],
          [0, 0, 0.05, 0.86],
        ].map(([x, y, w, h], i) => (
          <mesh key={i} position={[x, y, 0.02]}>
            <boxGeometry args={[w, h, 0.12]} />
            <meshStandardMaterial color="#3a2414" roughness={0.9} />
          </mesh>
        ))}
      </group>
      {/* moon / dawn light through the window onto the floor */}
      <spotLight position={[KAMRA.WINDOW[0] - 0.2, KAMRA.WINDOW[1] + 0.3, -D / 2 - 1.2]} target-position={[0.2, 0, 0.4]} angle={0.36} penumbra={0.6} intensity={18 + dawn * 40} distance={9} decay={1.4} color={winCol} castShadow />
      <mesh position={[-0.45, 1.35, -1.75]} rotation={[0.75, 0, 0]}>
        <cylinderGeometry args={[0.3, 0.6, 1.6, 20, 1, true]} />
        <meshBasicMaterial color={winCol} transparent opacity={0.05 + dawn * 0.06} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
      </mesh>
      {/* the niche with the diya */}
      <mesh position={[KAMRA.DIYA[0], KAMRA.DIYA[1] + 0.16, -D / 2 + 0.01]}>
        <planeGeometry args={[0.46, 0.5]} />
        <meshStandardMaterial color="#2a1810" roughness={1} />
      </mesh>
      <mesh position={[KAMRA.DIYA[0], KAMRA.DIYA[1] - 0.04, -D / 2 + 0.12]}>
        <boxGeometry args={[0.5, 0.05, 0.26]} />
        <meshStandardMaterial color="#7a5034" roughness={0.9} />
      </mesh>
      <Diya at={[KAMRA.DIYA[0], KAMRA.DIYA[1], KAMRA.DIYA[2] + 0.05]} t={t} glow={diya} />
      {/* mat, quilt + children, the empty handi, a water pitcher, a hanging cloth */}
      <mesh position={[0.4, 0.012, -0.3]} rotation={[-Math.PI / 2, 0, 0.08]} receiveShadow>
        <planeGeometry args={[1.6, 1.1]} />
        <meshStandardMaterial map={mat} roughness={1} />
      </mesh>
      <SleepingKids at={KAMRA.KIDS} t={t} />
      <Handi at={KAMRA.HANDI} tipped={1} />
      <Handi at={[2.05, 0, -1.6]} tipped={0} s={1.4} />
      <mesh position={[-2.4, 1.9, 0.8]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[0.9, 1.1, 8, 8]} />
        <meshStandardMaterial color="#2a4a6a" roughness={1} side={THREE.DoubleSide} />
      </mesh>
      <Motes c={[0.6, 1.4, -1]} t={t} />
    </>
  );
};

// ------------------------------------------------------------------ the wheat field at dawn
const WHEAT_N = 14000;
export const Khet: React.FC<{ t: number; sunUp?: number }> = ({ t, sunUp = 0.5 }) => {
  const wheat = useMemo(() => {
    const g = new THREE.PlaneGeometry(0.05, 1.0, 1, 4);
    g.translate(0, 0.5, 0);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      pos.setX(i, pos.getX(i) * (1 - y * 0.6));
    }
    const m = new THREE.MeshStandardMaterial({ color: "#e8b850", roughness: 0.7, side: THREE.DoubleSide });
    const u = { uTime: { value: 0 } };
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nuniform float uTime;")
        .replace(
          "#include <begin_vertex>",
          `vec3 transformed = vec3(position);
           vec4 wp = instanceMatrix * vec4(0.0,0.0,0.0,1.0);
           float gust = sin(wp.x * 0.18 + wp.z * 0.09 - uTime * 1.6) * 0.5 + 0.5;
           float bend = (0.18 + 0.5 * gust) * position.y * position.y;
           transformed.x += bend * 0.8; transformed.z += bend * 0.3;`,
        );
    };
    m.userData.u = u;
    const mesh = new THREE.InstancedMesh(g, m, WHEAT_N);
    const o = new THREE.Object3D();
    const col = new THREE.Color();
    for (let i = 0; i < WHEAT_N; i++) {
      // a field on both sides of the river (x = 0 strip kept clear), denser near the camera path
      const side = H(i, 1) > 0.5 ? 1 : -1;
      const x = side * (2.2 + Math.pow(H(i, 2), 1.6) * 60);
      const z = 10 - H(i, 3) * 120;
      o.position.set(x, 0, z);
      o.rotation.set(0, H(i, 4) * Math.PI, 0);
      o.scale.set(1, 0.8 + H(i, 5) * 0.5, 1);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, col.set(H(i, 6) > 0.45 ? "#f0c860" : H(i, 6) > 0.15 ? "#d8b048" : "#9aa848").multiplyScalar(0.8 + H(i, 7) * 0.4));
    }
    mesh.frustumCulled = false;
    return mesh;
  }, []);
  (wheat.material as THREE.MeshStandardMaterial).userData.u.uTime.value = t;
  const river = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ color: "#6ab0d8", metalness: 0.9, roughness: 0.08, envMapIntensity: 1.5 });
    return m;
  }, []);
  const sunY = -0.05 + sunUp * 0.3;
  const sky: SkyDef = { top: "#1f5ec8", mid: "#8cc0ec", low: "#e8dcb0", sun: [0, sunY, -1], sunCol: "#fff0c0", sunSize: 0.8 };
  return (
    <>
      <SkyDome s={sky} t={t} />
      <EnvGrad top="#5a8ad0" mid="#e8eef0" low="#6a7a3a" spot="#fff6dc" />
      <fog attach="fog" args={["#b8d0e4", 110, 320]} />
      <hemisphereLight args={["#bcd8ff", "#7a5a2a", 0.7]} />
      <directionalLight position={[0, 6 + sunUp * 10, -40]} intensity={2.0} color="#fff2d8" />
      <directionalLight position={[10, 20, 20]} intensity={0.6} color="#ffffff" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -50]}>
        <planeGeometry args={[400, 260]} />
        <meshStandardMaterial color="#a8883a" roughness={1} />
      </mesh>
      <primitive object={wheat} />
      {/* the river: a strip of light that winds to the sun */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -50]} material={river}>
        <planeGeometry args={[3.2, 140, 1, 60]} />
      </mesh>
      {/* tree lines and a far village with smoke */}
      {Array.from({ length: 40 }, (_, i) => {
        const x = (i % 2 ? 1 : -1) * (8 + H(i, 1) * 50);
        const z = -60 - H(i, 2) * 40;
        const s = 2.5 + H(i, 3) * 3;
        return (
          <group key={i} position={[x, 0, z]}>
            <mesh position={[0, s * 0.5, 0]}>
              <cylinderGeometry args={[0.15, 0.2, s, 6]} />
              <meshStandardMaterial color="#4a3020" />
            </mesh>
            <mesh position={[0, s * 1.05, 0]} scale={[s * 0.6, s * 0.5, s * 0.6]}>
              <sphereGeometry args={[1, 12, 8]} />
              <meshStandardMaterial color={H(i, 4) > 0.5 ? "#4a6a2a" : "#5a7a30"} roughness={1} />
            </mesh>
          </group>
        );
      })}
      {Array.from({ length: 9 }, (_, i) => (
        <group key={i} position={[14 + i * 2.2, 0, -82 - (i % 3) * 2]}>
          <mesh position={[0, 0.9, 0]}>
            <boxGeometry args={[1.8, 1.8, 1.6]} />
            <meshStandardMaterial color="#c8a070" roughness={1} />
          </mesh>
          {i % 3 === 0 &&
            Array.from({ length: 8 }, (_, k) => {
              const ph = (t * 0.25 + k / 8) % 1;
              return (
                <mesh key={k} position={[Math.sin(ph * 4 + i) * 0.4 + ph * 2, 2 + ph * 7, 0]} scale={0.4 + ph * 1.4}>
                  <sphereGeometry args={[1, 10, 8]} />
                  <meshBasicMaterial color="#e8dccc" transparent opacity={0.35 * (1 - ph)} depthWrite={false} />
                </mesh>
              );
            })}
        </group>
      ))}
      <Flock3D c={[0, 22, -40]} t={t} n={260} spread={22} scale={0.9} />
      <Motes c={[0, 2, -4]} t={t} n={220} r={4} color="#fff0c0" />
    </>
  );
};

// ------------------------------------------------------------------ the one plain
export const CROWD_N = 36000;
export const MAIDAN_R = 900;
/** radius of person i (phyllotaxis spiral, denser near the centre so the near crowd reads) */
const crowdR = (i: number) => 3 + Math.pow(i / CROWD_N, 0.72) * MAIDAN_R;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const crowdP = (i: number): [number, number] => {
  const r = crowdR(i) + (H(i, 2) - 0.5) * 1.2;
  const a = i * GOLDEN;
  return [Math.cos(a) * r, Math.sin(a) * r];
};

export const Maidan: React.FC<{ t: number; fill: number; rise: number; dusk?: number }> = ({ t, fill, rise, dusk = 0.5 }) => {
  const people = useMemo(() => {
    const body = new THREE.CylinderGeometry(0.17, 0.26, 1.3, 8);
    body.translate(0, 0.65, 0);
    const head = new THREE.SphereGeometry(0.13, 10, 8);
    head.translate(0, 1.47, 0);
    const mb = new THREE.InstancedMesh(body, new THREE.MeshStandardMaterial({ roughness: 0.9 }), CROWD_N);
    const mh = new THREE.InstancedMesh(head, new THREE.MeshStandardMaterial({ roughness: 0.9 }), CROWD_N);
    const col = new THREE.Color();
    const cloth = ["#e8e0cc", "#2a4a7a", "#8a3a2a", "#3a6a4a", "#c8a050", "#5a4a6a", "#f0f0f0", "#7a5a3a", "#2a2a2a", "#a86a8a"];
    const skin = ["#c89070", "#a06a48", "#7a4a2e", "#e0b090", "#5a3a24"];
    for (let i = 0; i < CROWD_N; i++) {
      mb.setColorAt(i, col.set(cloth[Math.floor(H(i, 5) * cloth.length)]));
      mh.setColorAt(i, col.set(H(i, 8) > 0.35 ? skin[Math.floor(H(i, 6) * skin.length)] : cloth[Math.floor(H(i, 7) * cloth.length)]));
    }
    mb.frustumCulled = mh.frustumCulled = false;
    return [mb, mh];
  }, []);
  const lights = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), CROWD_N);
    const col = new THREE.Color();
    for (let i = 0; i < CROWD_N; i++) m.setColorAt(i, col.set(H(i, 9) > 0.25 ? "#ffd27a" : "#ffeec8").multiplyScalar(2.4 + H(i, 10) * 2));
    m.frustumCulled = false;
    return m;
  }, []);
  // the rising lights: a thick cloud (not a flat sheet, which reads as a line on the horizon)
  const cloud = useMemo(() => {
    const n = 20000;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const r = MAIDAN_R * 0.5 + Math.pow(H(i, 41), 0.8) * 650;
      const a = H(i, 42) * Math.PI * 2;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = H(i, 43) * 140;
      pos[i * 3 + 2] = Math.sin(a) * r;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);
  // a far carpet of points beyond the instanced crowd, to the horizon
  const carpet = useMemo(() => {
    const n = 60000;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const r = Math.min(1240, MAIDAN_R * 0.55 + Math.pow(H(i, 31), 0.8) * 700);
      const a = H(i, 32) * Math.PI * 2;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = 0.8;
      pos[i * 3 + 2] = Math.sin(a) * r;
    }
    const cl = new Float32Array(n * 3);
    const pal = ["#f4f0e6", "#f4f0e6", "#2a4a8a", "#7a2a2a", "#2a6a4a", "#c8a040", "#5a3a6a", "#3a3a3a"].map((c) => new THREE.Color(c));
    for (let i = 0; i < n; i++) pal[Math.floor(H(i, 33) * pal.length)].toArray(cl, i * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(cl, 3));
    return g;
  }, []);
  const o = useMemo(() => new THREE.Object3D(), []);
  const fillR = 2 + Math.pow(fill, 1.6) * (MAIDAN_R + 200);
  const [mb, mh] = people;
  for (let i = 0; i < CROWD_N; i++) {
    const [x, z] = crowdP(i);
    const r = Math.hypot(x, z);
    const k = ss(r - 30, r, fillR);
    // they rise out of the ground light (a soft pop) and face the centre-ish
    o.position.set(x, -1.6 * (1 - k), z);
    o.rotation.set(0, Math.atan2(x, z) + Math.PI + (H(i, 11) - 0.5) * 0.8, 0);
    o.scale.set(1, (0.86 + H(i, 12) * 0.3) * (k > 0 ? 1 : 0), 1);
    o.updateMatrix();
    mb.setMatrixAt(i, o.matrix);
    mh.setMatrixAt(i, o.matrix);
    // the light: leaves the person's raised hands at its own time and rises, swaying, into the sky
    const start = H(i, 13) * 0.55 + (r / MAIDAN_R) * 0.25;
    const lk = Math.max(0, rise - start) / (1 - start + 0.001);
    const up = lk > 0 ? 1.9 + Math.pow(lk, 1.5) * (90 + H(i, 14) * 160) : -10;
    o.position.set(x + Math.sin(t * 0.7 + i) * lk * 4, up, z + Math.cos(t * 0.6 + i) * lk * 4);
    o.rotation.set(0, 0, 0);
    o.scale.setScalar(lk > 0 ? (1 + lk * 3) * (k > 0.5 ? 1 : 0) : 0);
    o.updateMatrix();
    lights.setMatrixAt(i, o.matrix);
  }
  mb.instanceMatrix.needsUpdate = mh.instanceMatrix.needsUpdate = lights.instanceMatrix.needsUpdate = true;
  const sky: SkyDef = {
    top: dusk > 0.5 ? "#16367a" : "#1f5ec8",
    mid: dusk > 0.5 ? "#7ea8dc" : "#8cc0ec",
    low: "#dcd4b8",
    sun: [0.6, 0.04 + (1 - dusk) * 0.12, -1],
    sunCol: "#fff0c8",
    sunSize: 1.4,
    stars: 0.3 + rise * 0.7,
  };
  return (
    <>
      <SkyDome s={sky} t={t} />
      <fog attach="fog" args={["#a8c4e0", 600, 2200]} />
      <hemisphereLight args={["#cfe0ff", "#7a7048", 1.3]} />
      <directionalLight position={[80, 120, 260]} intensity={2.3} color="#fff4e0" />
      <directionalLight position={[60, 30, -300]} intensity={0.8} color="#ffd8b0" />
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1300, 64]} />
        <meshStandardMaterial color="#a09868" roughness={1} />
      </mesh>
      {/* far mountains in a ring */}
      {Array.from({ length: 36 }, (_, i) => {
        const a = (i / 36) * Math.PI * 2 + H(i, 1) * 0.1;
        const r = 1250 + H(i, 2) * 150;
        const h = 90 + H(i, 3) * 170;
        return (
          <mesh key={i} position={[Math.cos(a) * r, h * 0.45, Math.sin(a) * r]}>
            <coneGeometry args={[h * 1.6, h, 5]} />
            <meshStandardMaterial color="#4e5e78" roughness={1} flatShading />
          </mesh>
        );
      })}
      <primitive object={mb} />
      <primitive object={mh} />
      <points geometry={carpet}>
        <pointsMaterial vertexColors size={2.2} sizeAttenuation transparent opacity={ss(0.55, 1, fill) * 0.9} depthWrite={false} />
      </points>
      <primitive object={lights} />
      {/* far lights rising beyond the crowd, a haze of gold */}
      <points geometry={cloud} position={[0, 4 + rise * 160, 0]}>
        <pointsMaterial color="#ffd88a" size={3} sizeAttenuation transparent opacity={ss(0.2, 0.9, rise)} depthWrite={false} toneMapped={false} />
      </points>
    </>
  );
};

// ------------------------------------------------------------------ the open ocean at sunset
const OCEAN_WAVES = `
uniform float uTime; uniform float uAmp;
vec3 gerst(vec2 p, vec2 d, float k, float a, float w){ float ph = dot(d,p)*k - uTime*w; return vec3(a*sin(ph), a*k*cos(ph)*d.x, a*k*cos(ph)*d.y); }
vec3 wave(vec2 p){
  vec3 r = vec3(0.0);
  r += gerst(p, normalize(vec2(0.2, 1.0)), 0.045, 1.10, 0.62);
  r += gerst(p, normalize(vec2(-0.5, 1.0)), 0.09, 0.55, 0.88);
  r += gerst(p, normalize(vec2(0.9, 0.4)), 0.21, 0.22, 1.35);
  r += gerst(p, normalize(vec2(-0.8, 0.2)), 0.47, 0.09, 2.1);
  r += gerst(p, normalize(vec2(0.3, -0.9)), 1.1, 0.035, 3.3);
  r += gerst(p, normalize(vec2(-0.2, 0.7)), 2.3, 0.02, 4.9);
  r += gerst(p, normalize(vec2(0.7, -0.5)), 4.1, 0.012, 6.3);
  r += gerst(p, normalize(vec2(-0.6, -0.6)), 6.7, 0.007, 8.1);
  return r * uAmp;
}`;

const oceanMat = (deep: string, sky: string, sun: THREE.Vector3) => {
  const m = new THREE.MeshStandardMaterial({ color: deep, roughness: 0.06, metalness: 0.1, envMapIntensity: 1.4 });
  const u = { uTime: { value: 0 }, uAmp: { value: 1 }, uSky: { value: new THREE.Color(sky) }, uSun: { value: sun } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", `#include <common>\n${OCEAN_WAVES}\nvarying float vH; varying vec3 vWp;`)
      .replace("#include <beginnormal_vertex>", "vec4 wp0 = modelMatrix * vec4(position,1.0); vec3 wv = wave(wp0.xz); vec3 objectNormal = normalize(vec3(-wv.y, 1.0, -wv.z));")
      .replace("#include <begin_vertex>", "vec3 transformed = vec3(position); transformed.y += wv.x; vH = wv.x; vWp = wp0.xyz;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uSky; uniform vec3 uSun; uniform float uTime; varying float vH; varying vec3 vWp;")
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
         vec3 V = normalize(vViewPosition);
         float fres = pow(1.0 - abs(dot(V, normal)), 4.0);
         diffuseColor.rgb = mix(diffuseColor.rgb, uSky, clamp(fres * 0.55, 0.0, 0.6));
         // subsurface green-blue in the wave faces, white foam on the crests
         diffuseColor.rgb += vec3(0.02, 0.12, 0.12) * smoothstep(-0.4, 0.9, vH);
         float foam = smoothstep(1.05, 1.5, vH) * (0.6 + 0.4 * fract(sin(dot(floor(vWp.xz*3.0), vec2(12.9,78.2)))*43758.5));
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95,0.93,0.88), foam * 0.8);`,
      );
  };
  m.userData.u = u;
  return m;
};

export const Samundar: React.FC<{ t: number; amp?: number }> = ({ t, amp = 1 }) => {
  const sunDir = useMemo(() => new THREE.Vector3(0, 0.06, -1).normalize(), []);
  const near = useMemo(() => {
    const g = new THREE.PlaneGeometry(600, 600, 360, 360);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  const far = useMemo(() => {
    // a ring of coarse water to the horizon around the fine patch
    const g = new THREE.RingGeometry(290, 1450, 128, 30);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  const m1 = useMemo(() => oceanMat("#06405a", "#f0b890", sunDir), [sunDir]);
  const m2 = useMemo(() => oceanMat("#06405a", "#f0b890", sunDir), [sunDir]);
  const cam = useThree((st) => st.camera);
  for (const m of [m1, m2]) {
    m.userData.u.uTime.value = t;
    m.userData.u.uAmp.value = amp;
  }
  // the fine patch follows the camera (snapped, so the waves do not slide)
  const cx = Math.round(cam.position.x / 20) * 20;
  const cz = Math.round(cam.position.z / 20) * 20;
  const sky: SkyDef = { top: "#16306a", mid: "#ff9a6a", low: "#1a3a4a", sun: [0, 0.05, -1], sunCol: "#ffcf8a", sunSize: 5, stars: 0.2 };
  return (
    <>
      <SkyDome s={sky} t={t} />
      <EnvGrad top="#1a3a7a" mid="#4a7aa8" low="#04121e" spot="#ffd8a0" />
      <fog attach="fog" args={["#b08a9a", 300, 1400]} />
      <hemisphereLight args={["#ffd0a8", "#0a3040", 0.55]} />
      <directionalLight position={[0, 60, -1000]} intensity={3.2} color="#ffc070" />
      <mesh geometry={near} material={m1} position={[cx, 0, cz]} />
      <mesh geometry={far} material={m2} position={[cx, -0.05, cz]} />
      {/* the sun's road on the water: a glittering strip */}
      {Array.from({ length: 220 }, (_, i) => {
        const z = cz - 10 - Math.pow(H(i, 1), 1.4) * 1300;
        const spread = 4 + (cz - z) * 0.05;
        const tw = Math.max(0, Math.sin(t * (4 + H(i, 2) * 6) + i));
        return (
          <mesh key={i} position={[cx + (H(i, 3) - 0.5) * spread, 0.05 + amp * (0.4 + Math.min(1, (cz - z) / 400) * 1.2), z]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.6 + (cz - z) * 0.006, 0.12 + (cz - z) * 0.001, 1]}>
            <planeGeometry />
            <meshBasicMaterial color="#fff0c0" transparent opacity={tw * 0.9} toneMapped={false} depthWrite={false} />
          </mesh>
        );
      })}
    </>
  );
};

/** The needle above the waves: `dip` 0 (above) → 1 (in) → 0 (out with a drop). */
export const NeedleOverSea: React.FC<{ t: number; dip: number; drop: number; base?: V3 }> = ({ t, dip, drop, base = [0, 0, -6] }) => {
  const tip: V3 = [base[0], base[1] + 1.6 - dip * 2.2, base[2]];
  return (
    <>
      <Needle3D tip={tip} tilt={0.12} yaw={0.3} />
      {drop > 0 && <Drop3D at={tip} r={0.13 * drop} wobble={1} t={t} />}
      {/* rings where it touches the water */}
      {dip > 0.55 &&
        [0, 1, 2].map((k) => {
          const ph = ((t * 0.9 + k / 3) % 1) as number;
          return (
            <mesh key={k} position={[base[0], 0.12, base[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={0.2 + ph * 2.2}>
              <ringGeometry args={[0.9, 1, 48]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={(1 - ph) * 0.5} depthWrite={false} />
            </mesh>
          );
        })}
    </>
  );
};

// ------------------------------------------------------------------ the earth from space
export const EARTH_R = 100;
export const Zameen: React.FC<{ t: number; spin?: number }> = ({ t, spin = 0 }) => {
  const surf = useMemo(
    () =>
      canvasTex(1024, 512, (c) => {
        const g = c.createLinearGradient(0, 0, 0, 512);
        g.addColorStop(0, "#1a4a8a");
        g.addColorStop(0.5, "#0e3a7a");
        g.addColorStop(1, "#1a4a8a");
        c.fillStyle = g;
        c.fillRect(0, 0, 1024, 512);
        // a few soft land masses (no real map)
        for (let k = 0; k < 9; k++) {
          const cx = hash2(k, 1) * 1024,
            cy = 120 + hash2(k, 2) * 280;
          for (let i = 0; i < 70; i++) {
            c.fillStyle = `rgba(${150 + hash2(k * 70 + i, 3) * 60},${120 + hash2(k * 70 + i, 4) * 50},70,0.5)`;
            c.beginPath();
            c.arc(cx + (hash2(k * 70 + i, 5) - 0.5) * 160, cy + (hash2(k * 70 + i, 6) - 0.5) * 90, 6 + hash2(k * 70 + i, 7) * 22, 0, Math.PI * 2);
            c.fill();
          }
        }
      }),
    [],
  );
  const clouds = useMemo(
    () =>
      canvasTex(1024, 512, (c) => {
        c.clearRect(0, 0, 1024, 512);
        for (let i = 0; i < 900; i++) {
          const y = 40 + hash2(i, 8) * 430;
          c.fillStyle = `rgba(255,255,255,${0.05 + hash2(i, 9) * 0.12})`;
          c.beginPath();
          c.ellipse(hash2(i, 10) * 1024, y, 20 + hash2(i, 11) * 70, 4 + hash2(i, 12) * 10, 0, 0, Math.PI * 2);
          c.fill();
        }
      }),
    [],
  );
  const atmo = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {},
        vertexShader: `varying vec3 vN; varying vec3 vV; void main(){ vN = normalize(normalMatrix*normal); vec4 mv = modelViewMatrix*vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
        fragmentShader: `varying vec3 vN; varying vec3 vV; void main(){ float r = pow(0.78 - dot(vN, vV), 3.0); gl_FragColor = vec4(vec3(0.35,0.62,1.0)*r*3.0, r); }`,
      }),
    [],
  );
  const stars = useMemo(() => {
    const n = 7000;
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = H(i, 41) * 2 - 1;
      const a = H(i, 42) * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      pos[i * 3] = Math.cos(a) * s * 1200;
      pos[i * 3 + 1] = u * 1200;
      pos[i * 3 + 2] = Math.sin(a) * s * 1200;
    }
    const cl = new Float32Array(n * 3);
    const pal = ["#f4f0e6", "#f4f0e6", "#2a4a8a", "#7a2a2a", "#2a6a4a", "#c8a040", "#5a3a6a", "#3a3a3a"].map((c) => new THREE.Color(c));
    for (let i = 0; i < n; i++) pal[Math.floor(H(i, 33) * pal.length)].toArray(cl, i * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.BufferAttribute(cl, 3));
    return g;
  }, []);
  return (
    <>
      <color attach="background" args={["#010208"]} />
      <ambientLight intensity={0.08} />
      <directionalLight position={[-300, 120, 200]} intensity={3.2} color="#fff2dc" />
      <points geometry={stars}>
        <pointsMaterial color="#ffffff" size={5} sizeAttenuation={false} transparent opacity={0.85} toneMapped={false} />
      </points>
      <group rotation={[0.35, spin + t * 0.02, 0.1]}>
        <mesh>
          <sphereGeometry args={[EARTH_R, 96, 64]} />
          <meshStandardMaterial map={surf} roughness={0.35} metalness={0.15} />
        </mesh>
        <mesh rotation={[0, t * 0.012, 0]}>
          <sphereGeometry args={[EARTH_R * 1.012, 96, 64]} />
          <meshStandardMaterial map={clouds} transparent depthWrite={false} roughness={1} />
        </mesh>
      </group>
      <mesh material={atmo}>
        <sphereGeometry args={[EARTH_R * 1.09, 64, 48]} />
      </mesh>
      {/* the sun far off */}
      <mesh position={[-900, 340, 600]}>
        <sphereGeometry args={[22, 24, 16]} />
        <meshBasicMaterial color="#fff6e0" toneMapped={false} />
      </mesh>
    </>
  );
};
