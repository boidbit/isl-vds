// Style sample (owner, 2026-12-13): a 5 s "epic" look test in hybrid 3D, built on the Badshah kahan hain hall.
// A king's gold crown falls in front of the empty thrones, hits the basalt floor and settles. The epic grammar:
//  - speed ramp: real speed while it falls, 0.12x slow motion at the hit (sparks, dust and embers hang in the air),
//    then snap back to real speed for the bounce and the wobble;
//  - backlight: a bright high window behind the thrones with god rays towards the lens, cold moon beam vs warm fire;
//  - grade: muted colour, heavy contrast, teal shadows / warm highlights, vignette, moving film grain;
//  - camera: low heroic angle near the floor, slow push in with a slight roll, a small shake on the hit.
// Original shot: no character, logo or frame copied from any film. Nothing depicts Allah, angels or a Prophet.
// Everything is driven by the frame number (seeded random only).

import React, { useEffect, useMemo } from "react";
import { AbsoluteFill, Audio, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import * as PP from "postprocessing";
import * as THREE from "three";
import { CameraRig, hash2, mixV, type Shot, type V3 } from "./library/World3D";
import { CROWN_FLOOR, KingsHall } from "./library/Badshah3D";
import { useAmiriQuran } from "../two-d/film/Tilawat";

const FPS = 30;
export const EPIC_SAMPLE_FRAMES = 150;
const VW = 1080;
const VH = 1920;

// ------------------------------------------------------------------ speed ramp (real seconds -> story seconds)
const smooth = (k: number) => k * k * (3 - 2 * k);
const SLOW = 0.12;
const speed = (r: number) => {
  if (r < 1.05) return 1;
  if (r < 1.25) return 1 + (SLOW - 1) * smooth((r - 1.05) / 0.2);
  if (r < 3.6) return SLOW;
  if (r < 3.9) return SLOW + (1 - SLOW) * smooth((r - 3.6) / 0.3);
  return 1;
};
/** Story time for each frame (the integral of the speed ramp). */
const TAU: number[] = (() => {
  const out: number[] = [0];
  let tau = 0;
  const sub = 20;
  for (let f = 1; f <= EPIC_SAMPLE_FRAMES; f++) {
    for (let i = 0; i < sub; i++) tau += speed((f - 1 + (i + 0.5) / sub) / FPS) / (FPS * sub);
    out.push(tau);
  }
  return out;
})();

// ------------------------------------------------------------------ the crown's motion (story time)
const G = 9.8;
const S = 0.42; // crown scale (the crown model is 2 m wide)
const DROP = 6.8; // fall height (m)
const HIT = Math.sqrt((2 * DROP) / G); // story time of the first contact
const LAND_TILT = 0.75;
const REST_TILT = 0.3;
export const SPOT: V3 = [CROWN_FLOOR[0], 0, CROWN_FLOOR[2]];
/** Real frame of the first contact (for sound and shake). */
export const HIT_FRAME = TAU.findIndex((t) => t >= HIT);
const bounceH = (d: number) => {
  const v1 = 1.9;
  const t1 = (2 * v1) / G;
  if (d < t1) return v1 * d - 0.5 * G * d * d;
  const v2 = 0.55;
  const t2 = (2 * v2) / G;
  const e = d - t1;
  if (e < t2) return v2 * e - 0.5 * G * e * e;
  return 0;
};
const SECOND_CONTACT = HIT + (2 * 1.9) / G;
const crownPose = (tau: number) => {
  if (tau < HIT) {
    const y = DROP - 0.5 * G * tau * tau;
    const rest = S * (Math.sin(LAND_TILT) + 0.06);
    return { pos: [SPOT[0] - 0.25 * (HIT - tau), rest + y, SPOT[2] + 0.15 * (HIT - tau)] as V3, tilt: LAND_TILT + 2.7 * (HIT - tau), yaw: 1.4 * tau, roll: 0.35 * (HIT - tau) };
  }
  const d = tau - HIT;
  const tilt = REST_TILT + (LAND_TILT - REST_TILT) * Math.exp(-3.2 * d) * Math.cos(9 * d);
  const y = S * (Math.abs(Math.sin(tilt)) + 0.06) + bounceH(d);
  const slide = 0.3 * (1 - Math.exp(-2.5 * d));
  return { pos: [SPOT[0] + slide * 0.8, y, SPOT[2] + slide * 0.2] as V3, tilt, yaw: 1.4 * HIT + 2.4 * (1 - Math.exp(-1.6 * d)), roll: 0 };
};

// ------------------------------------------------------------------ the crown (the film's GoldCrown with its two gold rims laid flat round the band)
/** A big royal crown: gold band with 7 points, pearls, red/teal stones, a crimson velvet cap. */
export const SampleCrown: React.FC<{ glow?: number }> = ({ glow = 0.3 }) => {
  const g = <meshStandardMaterial color="#f2c040" metalness={0.55} roughness={0.3} emissive="#ff9a10" emissiveIntensity={0.18 + glow * 0.5} />;
  return (
    <group>
      <mesh position={[0, 0.3, 0]}>
        <cylinderGeometry args={[1, 0.96, 0.6, 40, 1, true]} />
        {React.cloneElement(g, { side: THREE.DoubleSide })}
      </mesh>
      {[0.04, 0.56].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.99, 0.06, 8, 40]} />
          {g}
        </mesh>
      ))}
      <mesh position={[0, 0.62, 0]} scale={[0.92, 0.55, 0.92]}>
        <sphereGeometry args={[1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#8a1022" roughness={0.85} emissive="#5a0812" emissiveIntensity={0.3} />
      </mesh>
      <mesh position={[0, 1.22, 0]}>
        <sphereGeometry args={[0.12, 12, 8]} />
        {g}
      </mesh>
      {Array.from({ length: 7 }, (_, i) => {
        const a = (i / 7) * Math.PI * 2;
        return (
          <group key={i} position={[Math.cos(a) * 0.98, 0.6, Math.sin(a) * 0.98]} rotation={[0, -a + Math.PI / 2, 0]}>
            <mesh position={[0, 0.32, 0]}>
              <coneGeometry args={[0.24, 0.66, 4]} />
              {g}
            </mesh>
            <mesh position={[0, 0.72, 0]}>
              <sphereGeometry args={[0.1, 12, 8]} />
              <meshStandardMaterial color="#fffaf0" roughness={0.25} emissive="#fff4e0" emissiveIntensity={0.3} />
            </mesh>
            <mesh position={[0, -0.3, 0.05]}>
              <sphereGeometry args={[0.12, 12, 8]} />
              <meshStandardMaterial color={i % 2 ? "#e0203a" : "#20b0b0"} roughness={0.1} emissive={i % 2 ? "#e0203a" : "#20b0b0"} emissiveIntensity={0.5 + glow * 0.5} />
            </mesh>
          </group>
        );
      })}
      <pointLight position={[0, 1.6, 1.2]} color="#ffd080" intensity={1.5 + glow * 3} distance={4} decay={2} />
    </group>
  );
};


// ------------------------------------------------------------------ sparks, chips, embers, shock ring
const SPARKS = 55;
const Sparks: React.FC<{ tau: number }> = ({ tau }) => {
  const im = useMemo(
    () =>
      new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.0055, 0.0055, 1),
        new THREE.MeshBasicMaterial({ color: "#ffd890", transparent: true, opacity: 1, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending }),
        SPARKS,
      ),
    [],
  );
  const ob = useMemo(() => new THREE.Object3D(), []);
  const d = tau - HIT;
  im.visible = d > 0 && d < 0.9;
  if (!im.visible) return <primitive object={im} />;
  for (let i = 0; i < SPARKS; i++) {
    const a = hash2(i, 7) * Math.PI * 2;
    const out = 2.5 + hash2(i, 8) * 5.5;
    const up = 1.5 + hash2(i, 9) * 4.5;
    const life = 0.22 + hash2(i, 10) * 0.4;
    const v = new THREE.Vector3(Math.cos(a) * out, up, Math.sin(a) * out * 0.8);
    const p = new THREE.Vector3(SPOT[0] + v.x * d, Math.max(0.02, 0.08 + v.y * d - 0.5 * G * d * d), SPOT[2] + v.z * d);
    const vel = new THREE.Vector3(v.x, v.y - G * d, v.z);
    const len = Math.min(0.24, 0.03 + vel.length() * 0.02) * (d < life ? 1 : 0);
    ob.position.copy(p);
    ob.lookAt(p.clone().add(vel));
    ob.scale.set(1, 1, Math.max(0.0001, len));
    ob.updateMatrix();
    im.setMatrixAt(i, ob.matrix);
  }
  im.instanceMatrix.needsUpdate = true;
  (im.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - d / 0.65);
  return <primitive object={im} />;
};

const CHIPS = 16;
const Chips: React.FC<{ tau: number }> = ({ tau }) => {
  const im = useMemo(() => new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.035, 0), new THREE.MeshStandardMaterial({ color: "#2a2426", roughness: 0.6, metalness: 0.2 }), CHIPS), []);
  const ob = useMemo(() => new THREE.Object3D(), []);
  const d = Math.max(0, tau - HIT);
  im.visible = tau > HIT;
  for (let i = 0; i < CHIPS; i++) {
    const a = hash2(i, 21) * Math.PI * 2;
    const out = 0.8 + hash2(i, 22) * 2.2;
    const up = 1 + hash2(i, 23) * 2.6;
    const tFly = (2 * up) / G;
    const dd = Math.min(d, tFly);
    const skid = Math.max(0, d - tFly) * 0.3;
    ob.position.set(SPOT[0] + Math.cos(a) * out * (dd + skid * (1 - Math.exp(-d))), 0.03 + Math.max(0, up * dd - 0.5 * G * dd * dd), SPOT[2] + Math.sin(a) * out * (dd + skid));
    ob.rotation.set(d * 9 * hash2(i, 24), d * 7, 0);
    ob.scale.setScalar(0.3 + hash2(i, 25) * 0.6);
    ob.updateMatrix();
    im.setMatrixAt(i, ob.matrix);
  }
  im.instanceMatrix.needsUpdate = true;
  return <primitive object={im} />;
};

const EMBERS = 260;
export const Embers: React.FC<{ tau: number }> = ({ tau }) => {
  const im = useMemo(
    () =>
      new THREE.InstancedMesh(
        new THREE.SphereGeometry(0.018, 6, 4),
        new THREE.MeshBasicMaterial({ color: "#ff8a30", transparent: true, opacity: 0.9, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending }),
        EMBERS,
      ),
    [],
  );
  const ob = useMemo(() => new THREE.Object3D(), []);
  for (let i = 0; i < EMBERS; i++) {
    const x0 = (hash2(i, 31) - 0.5) * 16;
    const z0 = -4 - hash2(i, 32) * 15;
    const rise = 0.35 + hash2(i, 33) * 0.7;
    const h = (hash2(i, 34) * 9 + tau * rise) % 9;
    const sw = Math.sin(tau * (1.2 + hash2(i, 35)) + i) * 0.35;
    ob.position.set(x0 + sw + tau * 0.25, 0.2 + h, z0 + Math.cos(tau * 0.9 + i) * 0.25);
    ob.scale.setScalar((0.5 + hash2(i, 36) * 1.3) * Math.sin(Math.PI * (h / 9)));
    ob.updateMatrix();
    im.setMatrixAt(i, ob.matrix);
  }
  im.instanceMatrix.needsUpdate = true;
  return <primitive object={im} />;
};

const puffTex = () => {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  const c = cv.getContext("2d")!;
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,0.9)");
  g.addColorStop(0.45, "rgba(255,255,255,0.35)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(cv);
};
const PUFFS = 70;
/** Soft billowing dust from the hit: camera-facing puffs that roll outward along the floor and slowly rise. */
const SoftDust: React.FC<{ tau: number }> = ({ tau }) => {
  const tex = useMemo(puffTex, []);
  const d = tau - HIT;
  if (d <= 0 || d > 2.6) return null;
  return (
    <group>
      {Array.from({ length: PUFFS }, (_, i) => {
        const a = hash2(i, 61) * Math.PI * 2;
        const sp = 0.7 + hash2(i, 62) * 1.6;
        const k = 1 - Math.exp(-2.2 * d * (0.7 + hash2(i, 63)));
        const r = 0.15 + sp * k;
        const y = 0.12 + (0.15 + hash2(i, 64) * 0.7) * k + d * 0.08;
        const size = 0.25 + 1.1 * k * (0.6 + hash2(i, 65));
        const o = 0.55 * Math.min(1, d * 8) * Math.max(0, 1 - d / 2.6) * (0.5 + hash2(i, 66) * 0.5);
        return (
          <sprite key={i} position={[SPOT[0] + Math.cos(a) * r, y, SPOT[2] + Math.sin(a) * r * 0.7]} scale={[size, size * 0.8, 1]}>
            <spriteMaterial map={tex} color={hash2(i, 67) > 0.5 ? "#d0bc9c" : "#a89680"} transparent opacity={o} depthWrite={false} rotation={hash2(i, 68) * 6} />
          </sprite>
        );
      })}
    </group>
  );
};

const ShockRing: React.FC<{ tau: number }> = ({ tau }) => {
  const d = tau - HIT;
  if (d <= 0 || d > 0.9) return null;
  const k = 1 - Math.pow(1 - d / 0.9, 2.2);
  return (
    <mesh position={[SPOT[0], 0.03, SPOT[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.3 + 3.4 * k, 0.3 + 3.4 * k, 1]}>
      <ringGeometry args={[0.82, 1, 64]} />
      <meshBasicMaterial color="#c8b090" transparent opacity={0.45 * (1 - k)} depthWrite={false} />
    </mesh>
  );
};

const beamTex = () => {
  const cv = document.createElement("canvas");
  cv.width = 8;
  cv.height = 256;
  const c = cv.getContext("2d")!;
  const g = c.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, "rgba(255,255,255,0.9)");
  g.addColorStop(0.6, "rgba(255,255,255,0.45)");
  g.addColorStop(1, "rgba(255,255,255,0.05)");
  c.fillStyle = g;
  c.fillRect(0, 0, 8, 256);
  return new THREE.CanvasTexture(cv);
};
/** A soft cone of light from the window (`from`) spreading onto the floor (`to`): additive, brightest at the window. */
export const Beam: React.FC<{ from: V3; to: V3; r0: number; r1: number; o: number }> = ({ from, to, r0, r1, o }) => {
  const tex = useMemo(beamTex, []);
  const a = new THREE.Vector3(...from);
  const b = new THREE.Vector3(...to);
  const dir = b.clone().sub(a);
  const len = dir.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize().negate());
  const mid = a.clone().add(b).multiplyScalar(0.5);
  return (
    <mesh position={mid} quaternion={q}>
      <cylinderGeometry args={[r0, r1, len, 32, 1, true]} />
      <meshBasicMaterial map={tex} color="#ffd8a0" transparent opacity={o} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} />
    </mesh>
  );
};

/** The high window behind the thrones: the backlight and the god-ray source. */
export const useSun = () =>
  useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-0.32, -1.2);
    shape.lineTo(0.32, -1.2);
    shape.lineTo(0.32, 0.8);
    shape.absarc(0, 0.8, 0.32, 0, Math.PI, false);
    shape.lineTo(-0.32, -1.2);
    const m = new THREE.Mesh(
      new THREE.ShapeGeometry(shape, 24),
      new THREE.MeshBasicMaterial({ color: "#d8b888", transparent: true, depthWrite: false, toneMapped: false }),
    );
    m.position.set(0, 5.0, -19.45);
    return m;
  }, []);

// ------------------------------------------------------------------ post stack (epic grade)
export const EpicFX: React.FC<{ sun: THREE.Mesh; focus: V3; range?: number; bokeh?: number }> = ({ sun, focus, range = 2.2, bokeh = 4.2 }) => {
  const { gl, scene, camera } = useThree();
  const fx = useMemo(() => {
    const composer = new PP.EffectComposer(gl, { frameBufferType: THREE.HalfFloatType });
    composer.addPass(new PP.RenderPass(scene, camera));
    const dof = new PP.DepthOfFieldEffect(camera, { worldFocusRange: range, bokehScale: bokeh, resolutionScale: 0.5 });
    dof.target = new THREE.Vector3();
    const rays = new PP.GodRaysEffect(camera, sun, { samples: 100, density: 0.97, decay: 0.955, weight: 0.6, exposure: 0.7, clampMax: 1, blur: true, resolutionScale: 0.5 });
    const bloom = new PP.BloomEffect({ intensity: 0.8, luminanceThreshold: 0.78, luminanceSmoothing: 0.2, mipmapBlur: true, radius: 0.8 });
    const tone = new PP.ToneMappingEffect({ mode: PP.ToneMappingMode.ACES_FILMIC });
    const hue = new PP.HueSaturationEffect({ saturation: -0.5 });
    const bc = new PP.BrightnessContrastEffect({ brightness: -0.05, contrast: 0.4 });
    const vig = new PP.VignetteEffect({ offset: 0.28, darkness: 0.72 });
    const ca = new PP.ChromaticAberrationEffect({ offset: new THREE.Vector2(0.0011, 0.0007), radialModulation: true, modulationOffset: 0.3 });
    composer.addPass(new PP.EffectPass(camera, dof));
    composer.addPass(new PP.EffectPass(camera, rays));
    composer.addPass(new PP.EffectPass(camera, bloom, tone, hue, bc, vig));
    composer.addPass(new PP.EffectPass(camera, ca));
    composer.addPass(new PP.EffectPass(camera, new PP.SMAAEffect()));
    return { composer, dof };
  }, [gl, scene, camera, sun, range, bokeh]);
  useEffect(() => () => fx.composer.dispose(), [fx]);
  const size = gl.getSize(new THREE.Vector2());
  fx.composer.setSize(size.x, size.y, false);
  fx.dof.target!.set(...focus);
  gl.toneMappingExposure = 1.0;
  useFrame(() => {
    fx.composer.render();
  }, 1);
  return null;
};

// ------------------------------------------------------------------ camera (real time, with a hit shake)
const CAM_A: Shot = { pos: [0.95, 0.3, -3.8], at: [0.1, 2.0, -10.5], fov: 54, roll: -4 };
const CAM_B: Shot = { pos: [0.6, 0.3, -5.4], at: [0.25, 1.55, -10.5], fov: 48, roll: 2 };
const camAt = (f: number, tau: number): Shot => {
  const k = smooth(Math.min(1, f / (EPIC_SAMPLE_FRAMES - 1)));
  const d = tau - HIT;
  const sh = d > 0 ? 0.05 * Math.exp(-4 * d) : 0;
  const shake: V3 = [Math.sin(tau * 71) * sh, Math.sin(tau * 53 + 1) * sh, 0];
  const pos = mixV(CAM_A.pos, CAM_B.pos, k);
  return { pos: [pos[0] + shake[0], pos[1] + shake[1], pos[2]], at: mixV(CAM_A.at, CAM_B.at, k), fov: CAM_A.fov! + (CAM_B.fov! - CAM_A.fov!) * k, roll: CAM_A.roll! + (CAM_B.roll! - CAM_A.roll!) * k };
};

/** The whole crown-fall shot; the film reuses it (f = local frame, `shot` overrides the camera, `cold` the hall's coldness). */
export const EpicCrownWorld: React.FC<{ f: number; shot?: Shot; cold?: number; life?: number }> = ({ f, shot: over, cold = 0.55, life = 0.42 }) => {
  const tau = TAU[Math.max(0, Math.min(f, TAU.length - 1))];
  const sun = useSun();
  const c = crownPose(tau);
  const shot = over ?? camAt(f, tau);
  const lift = Math.max(0, c.pos[1] - 0.5);
  return (
    <>
      <CameraRig shot={shot} />
      <KingsHall t={tau} life={life} cold={cold} spot={SPOT} />
      <fog attach="fog" args={["#07080c", 15, 48]} />
      <primitive object={sun} />
      <Beam from={[0, 5.2, -19.3]} to={[SPOT[0] + 0.3, 0, SPOT[2] + 0.5]} r0={0.35} r1={1.9} o={0.11} />
      <Beam from={[0, 5.2, -19.3]} to={[-3.2, 0, -8.5]} r0={0.3} r1={1.3} o={0.06} />
      <Beam from={[0, 5.2, -19.3]} to={[3.4, 0, -9.5]} r0={0.3} r1={1.2} o={0.05} />
      {/* the backlight: a hard rim from the window down onto the floor in front of the thrones */}
      <directionalLight position={[0, 6, -19]} intensity={2.4} color="#ffe2b8" />
      <pointLight position={[SPOT[0], 0.5, SPOT[2] - 1.2]} intensity={tau > HIT ? 9 * Math.exp(-5 * (tau - HIT)) : 0} color="#ffa040" distance={6} decay={2} />
      <group position={c.pos} rotation={new THREE.Euler(c.tilt, c.yaw, c.roll, "YXZ")} scale={S}>
        <SampleCrown glow={0.35} />
      </group>
      {/* contact shadow that sharpens as the crown comes down */}
      <mesh position={[c.pos[0], 0.015, c.pos[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.55 + lift * 0.1, 0.4 + lift * 0.08, 1]}>
        <circleGeometry args={[1, 32]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.55 / (1 + lift)} depthWrite={false} />
      </mesh>
      <SoftDust tau={tau} />
      <ShockRing tau={tau} />
      <Sparks tau={tau} />
      <Chips tau={tau} />
      <Embers tau={tau} />
      <EpicFX sun={sun} focus={c.pos} />
    </>
  );
};

// ------------------------------------------------------------------ 2D layers on top: tint, grain, title
export const EpicGrade: React.FC<{ f: number }> = ({ f }) => (
  <>
    {/* teal shadows, warm top light */}
    <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(255,170,90,0.20) 0%, rgba(20,60,72,0.0) 45%, rgba(8,48,60,0.38) 100%)", mixBlendMode: "soft-light" }} />
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 55%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.55) 100%)" }} />
    {/* moving film grain */}
    <AbsoluteFill style={{ opacity: 0.16, mixBlendMode: "overlay" }}>
      <svg width={VW} height={VH}>
        <filter id={`grain-${f}`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={f + 1} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width={VW} height={VH} filter={`url(#grain-${f})`} />
      </svg>
    </AbsoluteFill>
  </>
);

const Title: React.FC<{ f: number }> = ({ f }) => {
  const o = interpolate(f, [118, 134], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const y = interpolate(f, [118, 149], [14, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <>
    <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.45) 24%, rgba(0,0,0,0) 40%)", opacity: o }} />
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 170, opacity: o, transform: `translateY(${y}px)` }}>
      <div style={{ fontFamily: "AmiriQuran, serif", fontSize: 64, color: "#f0d8a0", direction: "rtl", textShadow: "0 0 24px rgba(255,190,90,0.55)" }}>أَيْنَ مُلُوكُ الأَرْضِ</div>
      <div style={{ marginTop: 18, fontFamily: "Georgia, 'Times New Roman', serif", fontSize: 50, letterSpacing: 10, color: "#e8dcc4", textTransform: "uppercase", textShadow: "0 2px 18px rgba(0,0,0,0.8)" }}>
        Kahan hain
      </div>
      <div style={{ fontFamily: "Georgia, 'Times New Roman', serif", fontSize: 50, letterSpacing: 10, color: "#e8dcc4", textTransform: "uppercase", textShadow: "0 2px 18px rgba(0,0,0,0.8)" }}>
        zameen ke badshah?
      </div>
    </AbsoluteFill>
    </>
  );
};

const sfx = (file: string, from: number, volume: number, dur = 5) => (
  <Sequence key={`${file}-${from}`} from={Math.max(0, from)} durationInFrames={Math.round(dur * FPS)}>
    <Audio src={staticFile(file)} volume={volume} />
  </Sequence>
);

export const EpicCrownSample: React.FC = () => {
  const f = useCurrentFrame();
  useAmiriQuran();
  const second = TAU.findIndex((t) => t >= SECOND_CONTACT);
  const fadeIn = interpolate(f, [0, 8], [1, 0], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "#05060a" }}>
      {sfx("sfx/real/rumble.mp3", 0, 0.35, 5)}
      {sfx("sfx/whoosh.wav", 4, 0.5, 2)}
      {sfx("sfx/slowmo.wav", 30, 0.55, 3)}
      {sfx("sfx/real/crown-clink.mp3", HIT_FRAME, 0.9, 3)}
      {sfx("sfx/real/boom.mp3", HIT_FRAME, 0.6, 4)}
      {second > 0 && sfx("sfx/real/crown-clink.mp3", second, 0.45, 3)}
      <AbsoluteFill>
        <ThreeCanvas width={VW} height={VH} shadows gl={{ antialias: false, preserveDrawingBuffer: true }} camera={{ fov: 50, near: 0.05, far: 1500, position: [0, 2, 8] }}>
          <EpicCrownWorld f={f} />
        </ThreeCanvas>
      </AbsoluteFill>
      <EpicGrade f={f} />
      <Title f={f} />
      <AbsoluteFill style={{ background: "#000", opacity: fadeIn }} />
    </AbsoluteFill>
  );
};
