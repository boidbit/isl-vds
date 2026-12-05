// Hybrid 3D kit (skill `hybrid-3d`), moved out of the approved test (QabeelaTest3D): the ThreeCanvas layer the film
// player draws under the SVG picture, one camera per shot that the 3D world AND the 2D cut-outs share, the manual
// post stack (depth of field, bloom, ACES, colour) and small helpers (contact shadow, canvas textures).
// Everything is driven by the frame number: no clock, no unseeded random, R3F's own loop does not run in Remotion.

import React, { useEffect, useMemo } from "react";
import { AbsoluteFill } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import * as PP from "postprocessing";
import * as THREE from "three";

export type V3 = [number, number, number];
/** One camera: position, look-at point, vertical field of view (degrees). */
export type Shot = { pos: V3; at: V3; fov?: number; roll?: number };

const DEFAULT_FOV = 42;

/** The 3D layer under the SVG picture (used by FilmPlayer / Thumbnail when a scene has `world`). */
export const World3D: React.FC<{ w: number; h: number; children: React.ReactNode }> = ({ w, h, children }) => (
  <AbsoluteFill>
    <ThreeCanvas width={w} height={h} shadows gl={{ antialias: false, preserveDrawingBuffer: true }} camera={{ fov: DEFAULT_FOV, near: 0.05, far: 1500, position: [0, 2, 8] }}>
      {children}
    </ThreeCanvas>
  </AbsoluteFill>
);

// ------------------------------------------------------------------ camera
export const mixV = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const easeIO = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
/** Camera move from shot a to shot b over frames [f0, f1] (eased in and out). */
export const moveShot = (f: number, f0: number, f1: number, a: Shot, b: Shot, ease = easeIO): Shot => {
  const k = ease(Math.max(0, Math.min(1, (f - f0) / (f1 - f0))));
  return { pos: mixV(a.pos, b.pos, k), at: mixV(a.at, b.at, k), fov: (a.fov ?? DEFAULT_FOV) + ((b.fov ?? DEFAULT_FOV) - (a.fov ?? DEFAULT_FOV)) * k, roll: (a.roll ?? 0) + ((b.roll ?? 0) - (a.roll ?? 0)) * k };
};

const applyShot = (cam: THREE.PerspectiveCamera, s: Shot) => {
  cam.fov = s.fov ?? DEFAULT_FOV;
  cam.near = 0.05;
  cam.far = 1500;
  cam.position.set(...s.pos);
  cam.up.set(Math.sin(((s.roll ?? 0) * Math.PI) / 180), Math.cos(((s.roll ?? 0) * Math.PI) / 180), 0);
  cam.lookAt(...s.at);
  cam.updateMatrixWorld();
  cam.updateProjectionMatrix();
};

/** A plain camera for projecting cut-outs (same maths as the 3D layer). */
export const shotCamera = (s: Shot, w: number, h: number) => {
  const cam = new THREE.PerspectiveCamera(s.fov ?? DEFAULT_FOV, w / h, 0.05, 1500);
  applyShot(cam, s);
  return cam;
};

/** Sets the R3F camera to the shot (put it first inside a scene's `world`). */
export const CameraRig: React.FC<{ shot: Shot }> = ({ shot }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  applyShot(camera, shot);
  return null;
};

export type Projected = { x: number; y: number; pxPerM: number; dist: number; inFront: boolean };
/** World point -> screen px + meters-to-px scale at that point. */
export const project = (cam: THREE.PerspectiveCamera, p: V3, w: number, h: number): Projected => {
  const v = new THREE.Vector3(...p);
  const dist = v.distanceTo(cam.position);
  const inFront = v.clone().applyMatrix4(cam.matrixWorldInverse).z < -0.1;
  v.project(cam);
  const pxPerM = h / 2 / (dist * Math.tan(((cam.fov / 2) * Math.PI) / 180));
  return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h, pxPerM, dist, inFront };
};

// ------------------------------------------------------------------ post stack
/**
 * Manual post stack (R3F's own loop does not run inside Remotion's frame loop): soft depth of field on `focus`,
 * bloom (lamps, moon), ACES, then colour (owner-approved: saturation +0.28, contrast +0.14).
 */
export const PostFX: React.FC<{ focus: V3; range: number; bloom?: number; saturation?: number; contrast?: number; brightness?: number }> = ({
  focus,
  range,
  bloom = 0.45,
  saturation = 0.28,
  contrast = 0.14,
  brightness = 0.02,
}) => {
  const { gl, scene, camera } = useThree();
  const fx = useMemo(() => {
    const composer = new PP.EffectComposer(gl, { frameBufferType: THREE.HalfFloatType });
    composer.addPass(new PP.RenderPass(scene, camera));
    const dof = new PP.DepthOfFieldEffect(camera, { worldFocusRange: 3, bokehScale: 3.2, resolutionScale: 0.5 });
    dof.target = new THREE.Vector3();
    const bl = new PP.BloomEffect({ intensity: bloom, luminanceThreshold: 0.7, luminanceSmoothing: 0.25, mipmapBlur: true, radius: 0.7 });
    const tone = new PP.ToneMappingEffect({ mode: PP.ToneMappingMode.ACES_FILMIC });
    const smaa = new PP.SMAAEffect();
    const hue = new PP.HueSaturationEffect({ saturation });
    const bc = new PP.BrightnessContrastEffect({ brightness, contrast });
    composer.addPass(new PP.EffectPass(camera, dof));
    composer.addPass(new PP.EffectPass(camera, bl, tone, hue, bc, smaa));
    return { composer, dof };
  }, [gl, scene, camera, bloom, saturation, contrast, brightness]);
  // free the old composer's GPU buffers when a prop change builds a new one (a per-frame change used to leak until
  // the WebGL context was lost: "Cannot read properties of null (reading 'alpha')")
  useEffect(() => () => fx.composer.dispose(), [fx]);
  const size = gl.getSize(new THREE.Vector2());
  fx.composer.setSize(size.x, size.y, false);
  fx.dof.target!.set(...focus);
  fx.dof.cocMaterial.worldFocusRange = range;
  useFrame(() => {
    fx.composer.render();
  }, 1);
  return null;
};

// ------------------------------------------------------------------ helpers
/** Soft contact shadow under a cut-out's feet. */
export const Blob: React.FC<{ x: number; z: number; r: number; color?: string; opacity?: number }> = ({ x, z, r, color = "#0a0818", opacity = 0.32 }) => (
  <mesh position={[x, 0.02, z]} rotation={[-Math.PI / 2, 0, 0]} scale={[r, r * 0.6, 1]}>
    <circleGeometry args={[1, 24]} />
    <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} />
  </mesh>
);

/** Seeded 0..1 noise from a 2D point (never Math.random). */
export const hash2 = (x: number, z: number) => {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** Procedural texture drawn on a canvas once. */
export const canvasTex = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat: [number, number] = [1, 1]) => {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  draw(cv.getContext("2d")!);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(...repeat);
  tex.anisotropy = 4;
  return tex;
};
