// Shared hybrid-3D helpers (skill hybrid-3d): camera keys, projection of 2D cut-outs into the 3D world, and town
// parts (mud houses, stone trough, ground crack). Built for "jo-aaj-bhi-dhans-raha-hai"; the desert parts of the
// approved test (Sky, Clouds, Palm3D, Pot3D, ClothLine3D, Banner, Blob, PostFX) are exported from QabeelaTest3D.
import React, { useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { VH, VW } from "../two-d/kit";
import { canvasTex, FOV } from "./QabeelaTest3D";

export type V3 = [number, number, number];
export type CamKey = { pos: V3; at: V3; fov?: number; roll?: number };
export const mixV = (a: number[], b: number[], k: number) => a.map((v, i) => v + (b[i] - v) * k) as V3;

export const makeCam = (c: CamKey) => {
  const cam = new THREE.PerspectiveCamera(c.fov ?? FOV, VW / VH, 0.05, 1500);
  cam.position.set(...c.pos);
  cam.lookAt(...c.at);
  if (c.roll) cam.rotateZ(c.roll);
  cam.updateMatrixWorld();
  cam.updateProjectionMatrix();
  return cam;
};

/** World point -> screen px, metres-to-px at that depth, distance, in front of the camera. */
export const project = (cam: THREE.PerspectiveCamera, p: V3) => {
  const v = new THREE.Vector3(...p);
  const dist = v.distanceTo(cam.position);
  const inFront = v.clone().applyMatrix4(cam.matrixWorldInverse).z < -0.1;
  v.project(cam);
  const pxPerM = VH / 2 / (dist * Math.tan(((cam.fov / 2) * Math.PI) / 180));
  return { x: (v.x * 0.5 + 0.5) * VW, y: (-v.y * 0.5 + 0.5) * VH, pxPerM, dist, inFront };
};

/** Drives the R3F camera from a key every frame (R3F's own loop does not run in Remotion). */
export const Rig: React.FC<{ k: CamKey }> = ({ k }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  camera.fov = k.fov ?? FOV;
  camera.near = 0.05;
  camera.far = 1500;
  camera.position.set(...k.pos);
  camera.lookAt(...k.at);
  if (k.roll) camera.rotateZ(k.roll);
  camera.updateProjectionMatrix();
  return null;
};

const rnd = (i: number) => {
  const v = Math.sin(i * 91.17 + 3.7) * 43758.5453;
  return v - Math.floor(v);
};

const plaster = (base: string, shade: string, seed: number) =>
  canvasTex(
    256,
    256,
    (c) => {
      c.fillStyle = base;
      c.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 900; i++) {
        c.fillStyle = rnd(i + seed) > 0.5 ? shade : "rgba(255,240,210,0.35)";
        c.globalAlpha = 0.12 + rnd(i * 3 + seed) * 0.18;
        c.fillRect(rnd(i * 7 + seed) * 256, rnd(i * 11 + seed) * 256, 2 + rnd(i) * 5, 2 + rnd(i * 5) * 4);
      }
      c.globalAlpha = 0.5;
      c.strokeStyle = shade;
      c.lineWidth = 1.5;
      for (let i = 0; i < 5; i++) {
        let x = rnd(i * 13 + seed) * 256;
        let y = rnd(i * 17 + seed) * 200;
        c.beginPath();
        c.moveTo(x, y);
        for (let j = 0; j < 5; j++) {
          x += (rnd(i * 31 + j) - 0.5) * 30;
          y += 8 + rnd(i * 37 + j) * 14;
          c.lineTo(x, y);
        }
        c.stroke();
      }
      c.globalAlpha = 0.35;
      c.fillStyle = shade;
      c.fillRect(0, 226, 256, 30);
      c.globalAlpha = 1;
    },
    [1, 1],
  );

/** Flat-roofed mud-plaster house facing +z (front at z + d/2): plinth, parapet, door, windows, roof beams, awning. */
export const House3D: React.FC<{ x: number; z: number; w: number; d?: number; h: number; tone?: number; rot?: number; awning?: string; t: number }> = ({ x, z, w, d = 4, h, tone = 0, rot = 0, awning, t }) => {
  const tones = [
    ["#e2b583", "#b98a5a"],
    ["#d9a878", "#a97c52"],
    ["#ecc89a", "#c49a6c"],
    ["#d39c6c", "#a0704a"],
  ][tone % 4];
  const tex = useMemo(() => {
    const m = plaster(tones[0], tones[1], tone * 97 + w);
    m.repeat.set(Math.max(1, w / 3), Math.max(1, h / 3));
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tone, w, h]);
  const front = d / 2 + 0.01;
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial map={tex} roughness={1} />
      </mesh>
      {/* parapet */}
      {[
        [0, d / 2 - 0.1, w, 0.2],
        [0, -d / 2 + 0.1, w, 0.2],
      ].map(([px, pz, pw, pd], i) => (
        <mesh key={i} position={[px, h + 0.25, pz]} castShadow>
          <boxGeometry args={[pw, 0.5, pd]} />
          <meshStandardMaterial map={tex} roughness={1} />
        </mesh>
      ))}
      {/* roof beam ends */}
      {Array.from({ length: Math.max(2, Math.floor(w / 0.9)) }).map((_, i) => (
        <mesh key={`b${i}`} position={[-w / 2 + 0.45 + i * 0.9, h - 0.25, front + 0.12]} castShadow>
          <cylinderGeometry args={[0.07, 0.07, 0.3, 6]} />
          <meshStandardMaterial color="#6e4426" roughness={1} />
        </mesh>
      ))}
      {/* plinth */}
      <mesh position={[0, 0.15, front + 0.05]} receiveShadow>
        <boxGeometry args={[w + 0.1, 0.3, 0.2]} />
        <meshStandardMaterial color={tones[1]} roughness={1} />
      </mesh>
      {/* door */}
      <mesh position={[w * 0.18, 1.0, front]}>
        <planeGeometry args={[1.0, 2.0]} />
        <meshStandardMaterial color="#5a3820" roughness={0.9} />
      </mesh>
      <mesh position={[w * 0.18, 2.06, front + 0.02]}>
        <boxGeometry args={[1.3, 0.14, 0.1]} />
        <meshStandardMaterial color="#6e4426" roughness={1} />
      </mesh>
      {/* windows */}
      {[-w * 0.25, w * 0.4].map((wx, i) =>
        Math.abs(wx) < w / 2 - 0.4 ? (
          <group key={`w${i}`} position={[wx, h * 0.62, front]}>
            <mesh>
              <planeGeometry args={[0.7, 0.8]} />
              <meshStandardMaterial color="#2a1a10" roughness={1} />
            </mesh>
            {[-0.18, 0, 0.18].map((bx) => (
              <mesh key={bx} position={[bx, 0, 0.02]}>
                <boxGeometry args={[0.05, 0.8, 0.05]} />
                <meshStandardMaterial color="#8a5a34" />
              </mesh>
            ))}
          </group>
        ) : null,
      )}
      {/* cloth awning that sways */}
      {awning && (
        <mesh position={[w * 0.18, 2.45, front + 0.55]} rotation={[0.55 + Math.sin(t * 2.2 + x) * 0.05, 0, 0]} castShadow>
          <planeGeometry args={[1.8, 1.2]} />
          <meshStandardMaterial color={awning} side={THREE.DoubleSide} roughness={0.9} />
        </mesh>
      )}
    </group>
  );
};

/** Stone water trough (hauz) with a water surface that ripples (shake 0..1 makes waves). */
export const Trough3D: React.FC<{ x: number; z: number; t: number; shake?: number }> = ({ x, z, t, shake = 0 }) => {
  const tex = useMemo(() => plaster("#b9ab92", "#8c7f68", 7), []);
  const wob = Math.sin(t * 20) * 0.02 * shake;
  return (
    <group position={[x, 0, z]}>
      {[
        [0, 0.35, 0.75, 2.2, 0.7, 0.12],
        [0, 0.35, -0.75, 2.2, 0.7, 0.12],
        [1.05, 0.35, 0, 0.12, 0.7, 1.6],
        [-1.05, 0.35, 0, 0.12, 0.7, 1.6],
        [0, 0.08, 0, 2.2, 0.16, 1.6],
      ].map(([px, py, pz, sx, sy, sz], i) => (
        <mesh key={i} position={[px, py, pz]} castShadow receiveShadow>
          <boxGeometry args={[sx, sy, sz]} />
          <meshStandardMaterial map={tex} roughness={1} />
        </mesh>
      ))}
      <mesh position={[0, 0.58 + wob, 0]} rotation={[-Math.PI / 2 + wob, 0, 0]}>
        <planeGeometry args={[2.0, 1.4]} />
        <meshStandardMaterial color="#3f7f8f" roughness={0.12} metalness={0.35} />
      </mesh>
      {/* spout post */}
      <mesh position={[-1.0, 0.9, -0.6]} castShadow>
        <boxGeometry args={[0.3, 1.1, 0.3]} />
        <meshStandardMaterial map={tex} roughness={1} />
      </mesh>
    </group>
  );
};

const crackTex = () =>
  canvasTex(512, 512, (c) => {
    c.clearRect(0, 0, 512, 512);
    c.strokeStyle = "rgba(46,24,10,0.92)";
    c.lineCap = "round";
    for (let i = 0; i < 11; i++) {
      let a = (i / 11) * Math.PI * 2 + rnd(i) * 0.4;
      let px = 256 + Math.cos(a) * 60;
      let py = 256 + Math.sin(a) * 60;
      c.beginPath();
      c.moveTo(px, py);
      for (let j = 0; j < 7; j++) {
        a += (rnd(i * 13 + j) - 0.5) * 0.7;
        px += Math.cos(a) * 30;
        py += Math.sin(a) * 30;
        c.lineWidth = Math.max(1.5, 8 - j);
        c.lineTo(px, py);
      }
      c.stroke();
    }
    // lifted lips of broken earth around the centre
    c.fillStyle = "rgba(120,80,46,0.55)";
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      c.beginPath();
      c.ellipse(256 + Math.cos(a) * 92, 256 + Math.sin(a) * 84, 22, 10, a, 0, Math.PI * 2);
      c.fill();
    }
  });
const holeTex = () =>
  canvasTex(256, 256, (c) => {
    c.clearRect(0, 0, 256, 256);
    c.beginPath();
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const rr = 110 + (rnd(i * 7) - 0.5) * 30;
      const px = 128 + Math.cos(a) * rr;
      const py = 128 + Math.sin(a) * rr * 0.92;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    const g = c.createRadialGradient(128, 128, 6, 128, 128, 124);
    g.addColorStop(0, "#030201");
    g.addColorStop(0.7, "#140a04");
    g.addColorStop(1, "#4a2e18");
    c.fillStyle = g;
    c.fill();
  });

/** Broken ground at (x, z): cracks spread with `k` (0..1), a dark opening of size `hole` (0..1). Flat on the ground. */
export const Crack: React.FC<{ x: number; z: number; k: number; hole?: number; r?: number }> = ({ x, z, k, hole = k, r = 1.6 }) => {
  const ct = useMemo(crackTex, []);
  const ht = useMemo(holeTex, []);
  return (
    <group position={[x, 0, z]}>
      {k > 0.01 && (
        <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[r * 2.4 * k, r * 2.4 * k, 1]}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={ct} transparent depthWrite={false} />
        </mesh>
      )}
      {hole > 0.01 && (
        <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[r * 0.95 * hole, r * 0.8 * hole, 1]}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial map={ht} transparent depthWrite={false} />
        </mesh>
      )}
    </group>
  );
};

/** Flat town ground (dirt street) that rises into far dunes; vertex-coloured dust with a lighter road band. */
export const TownGround: React.FC<{ h: (x: number, z: number) => number }> = ({ h }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(700, 700, 220, 220);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const col: number[] = [];
    const dirt = new THREE.Color("#c99a68");
    const road = new THREE.Color("#e2bd8c");
    const far = new THREE.Color("#e8b77e");
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = h(x, z);
      pos.setY(i, y);
      const onRoad = Math.max(0, 1 - Math.abs(z) / 2.6);
      const c = dirt.clone().lerp(road, onRoad * 0.8).lerp(far, Math.min(1, Math.max(0, y / 10)));
      c.offsetHSL(0, 0, (rnd(Math.floor(x * 3) * 131 + Math.floor(z * 3)) - 0.5) * 0.05);
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, [h]);
  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial vertexColors roughness={1} metalness={0} />
    </mesh>
  );
};
