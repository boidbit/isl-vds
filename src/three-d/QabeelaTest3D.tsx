// 10 s TEST (owner asked): real 3D world (three.js) + our 2D puppets standing in it as cut-outs, like hybrid
// 2.5D Shorts. Same captions as the films (style + 2-4 word chunks), real Urdu voice lines of laal-patti-aur-cheel.
// Composition "test-3d-qabeela" (1080x1920, 300 frames). Not a film yet: if the owner likes it, the 3D world becomes a
// library and the film player gets a 3D layer.
// How it works: the 3D layer (desert camp) renders in <ThreeCanvas>; every cut-out has a 3D foot position that is
// projected with the same camera, so it sits on the ground, scales with distance and gets a 3D contact shadow.

import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Easing, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import * as PP from "postprocessing";
import * as THREE from "three";
import { BlurDefs } from "../two-d/film/BlurDefs";
import { sfxPath } from "../two-d/film/sfx";
import { captionChunks, type PlannedLine } from "../two-d/film/timeline";
import { blink, VH, VW } from "../two-d/kit";
import { BASE_POSE, foreAngle, LOOKS, Musafir, type MusafirPose } from "../two-d/Musafir";
import { Cheel, DryShrub } from "../two-d/library/Desert";
import { DustMotes } from "../two-d/library/Courtyard";
import { Birds } from "../two-d/library/Village";
import { Goat, Matka } from "../two-d/library/Village";
import { Camel } from "../two-d/library/Farm";
import { Palm } from "../two-d/Scenery";

export const TEST3D_FRAMES = 300;
export const FOV = 42;
export const SUN = new THREE.Vector3(-0.6, 0.32, 0.74).normalize();
export const FOG = "#f6d6ad";

// ------------------------------------------------------------------ camera per shot
type CamKey = { pos: [number, number, number]; at: [number, number, number] };
const ease = Easing.inOut(Easing.cubic);
const mixV = (a: number[], b: number[], k: number) => a.map((v, i) => v + (b[i] - v) * k) as [number, number, number];
const seg = (f: number, a: number, b: number, e = ease) => e(Math.max(0, Math.min(1, (f - a) / (b - a))));

// actors' paths (meters, y up, camera looks toward -z)
const kidX = (f: number) => 8.5 - ((f * 0.05) % 6);
const kWalkX = (f: number) => interpolate(f, [62, 170], [-8.6, -1.4], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
const GIRL0: [number, number, number] = [0.6, 0, -3.5];
const girlPos = (f: number): [number, number, number] => {
  const k = seg(f, 160, 200);
  return [GIRL0[0] + 1.6 * k, 0, GIRL0[2] + 0.8 * k];
};
const kitePos = (f: number): [number, number, number] => {
  if (f < 80) {
    const c = camAt(f);
    const fw = new THREE.Vector3(...c.at).sub(new THREE.Vector3(...c.pos)).normalize();
    const rt = new THREE.Vector3().crossVectors(fw, new THREE.Vector3(0, 1, 0)).normalize();
    const k = seg(f, 0, 80, (v) => v);
    const p = new THREE.Vector3(...c.pos).addScaledVector(fw, 7 + k * 3).addScaledVector(rt, 3.2 - k * 6.5).add(new THREE.Vector3(0, 1.6 - k * 0.6, 0));
    return [p.x, p.y, p.z];
  }
  const a = (f - 230) / 30;
  return [1.0 + Math.cos(a) * 2.4, 5.6 + Math.sin(a * 0.7) * 0.4, -6.5 + Math.sin(a) * 1.2];
};

const camAt = (f: number): CamKey => {
  if (f < 70) {
    // aerial: dive down toward the camp behind the kite
    const k = seg(f, 0, 70);
    return { pos: mixV([14, 15, 30], [4, 3.6, 12], k), at: mixV([-2, 4, -40], [-2.5, 1.4, -4], k) };
  }
  if (f < 160) {
    // track alongside the woman carrying water past the tents
    const x = kWalkX(f);
    return { pos: [x + 0.9, 1.3, 7.2 - seg(f, 70, 160, (v) => v) * 0.9], at: [x + 0.5, 1.0, 0.5] };
  }
  if (f < 232) {
    // low orbit around the girl coming out of the tent with the red sash
    const g = girlPos(f);
    const a = interpolate(f, [160, 232], [-1.15, -0.35]);
    const r = interpolate(f, [160, 232], [3.6, 3.0]);
    return { pos: [g[0] + Math.sin(a) * r, 0.75, g[2] + Math.cos(a) * r], at: [g[0], 0.72, g[2]] };
  }
  // close on her, then tilt up to the kite circling in the sky
  const g = girlPos(f);
  const up = seg(f, 258, 296) * 0.42;
  return { pos: mixV([g[0] + 0.9, 0.62, g[2] + 2.7], [g[0] + 0.6, 0.45, g[2] + 3.2], seg(f, 232, 300, (v) => v)), at: mixV([g[0], 0.6, g[2]], kitePos(f), up) };
};

const makeCam = (f: number) => {
  const c = camAt(f);
  const cam = new THREE.PerspectiveCamera(FOV, VW / VH, 0.05, 1500);
  cam.position.set(...c.pos);
  cam.lookAt(...c.at);
  cam.updateMatrixWorld();
  cam.updateProjectionMatrix();
  return cam;
};

/** World point -> screen px + meters-to-px scale at that point. */
const project = (cam: THREE.PerspectiveCamera, p: [number, number, number]) => {
  const v = new THREE.Vector3(...p);
  const dist = v.distanceTo(cam.position);
  const inFront = v.clone().applyMatrix4(cam.matrixWorldInverse).z < -0.1;
  v.project(cam);
  const pxPerM = VH / 2 / (dist * Math.tan(((FOV / 2) * Math.PI) / 180));
  return { x: (v.x * 0.5 + 0.5) * VW, y: (-v.y * 0.5 + 0.5) * VH, pxPerM, dist, inFront };
};

// ------------------------------------------------------------------ procedural textures (canvas)
export const canvasTex = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat: [number, number] = [1, 1]) => {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};
const tentTex = (base: string, stripes: string[]) =>
  canvasTex(256, 256, (c) => {
    c.fillStyle = base;
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`;
      c.fillRect(Math.random() * 256, Math.random() * 256, 3, 1);
    }
    // woven bands: wide colour band with thin cream lines + a zigzag row
    [36, 150].forEach((y, k) => {
      c.fillStyle = stripes[k % stripes.length];
      c.fillRect(0, y, 256, 18);
      c.fillStyle = "#f2e2c0";
      c.fillRect(0, y - 4, 256, 3);
      c.fillRect(0, y + 19, 256, 3);
      c.fillStyle = stripes[(k + 1) % stripes.length];
      for (let x = 0; x < 256; x += 16) {
        c.beginPath();
        c.moveTo(x, y + 14);
        c.lineTo(x + 8, y + 4);
        c.lineTo(x + 16, y + 14);
        c.fill();
      }
    });
  });
const rugTex = () =>
  canvasTex(128, 128, (c) => {
    ["#8e1f1a", "#c8862a", "#1f4f5a", "#8e1f1a", "#e6c98a", "#5a1a14"].forEach((col, i) => {
      c.fillStyle = col;
      c.fillRect(0, i * 21, 128, 21);
    });
    c.fillStyle = "#e6c98a";
    for (let x = 0; x < 128; x += 16) c.fillRect(x, 60, 8, 8);
  });
const barkTex = () =>
  canvasTex(64, 256, (c) => {
    c.fillStyle = "#8a6446";
    c.fillRect(0, 0, 64, 256);
    for (let y = 0; y < 256; y += 14) {
      c.fillStyle = "#5e4230";
      c.fillRect(0, y, 64, 4);
    }
  }, [1, 4]);

// ------------------------------------------------------------------ the 3D world
const hash = (x: number, z: number) => {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
export const groundH = (x: number, z: number) => {
  const r = Math.hypot(x, z + 6);
  const dunes = Math.sin(x * 0.045 + 1.3) * Math.cos(z * 0.038) * 6 + Math.sin((x + z) * 0.07) * 3 + Math.sin(x * 0.11 - z * 0.05) * 1.6;
  const rise = THREE.MathUtils.smoothstep(r, 26, 90);
  return (dunes + 5) * rise * 1.6 + Math.sin(x * 2.1 + z * 0.7) * 0.03;
};

const Ground: React.FC = () => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(900, 900, 260, 260);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const col: number[] = [];
    const a = new THREE.Color("#f0a85e");
    const b = new THREE.Color("#ffd396");
    const d = new THREE.Color("#d98a44");
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const h = groundH(x, z);
      pos.setY(i, h);
      const c = a.clone().lerp(b, Math.min(1, Math.max(0, h / 14))).lerp(d, hash(x, z) * 0.18);
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial vertexColors roughness={1} metalness={0} />
    </mesh>
  );
};

export const Sky: React.FC = () => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { top: { value: new THREE.Color("#1f64d0") }, mid: { value: new THREE.Color("#6fb0f0") }, low: { value: new THREE.Color("#ffdcae") }, sun: { value: SUN } },
        vertexShader: "varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
        fragmentShader:
          "uniform vec3 top; uniform vec3 mid; uniform vec3 low; uniform vec3 sun; varying vec3 vDir; void main(){ float h = clamp(vDir.y,0.0,1.0); vec3 c = mix(low, mid, smoothstep(0.0,0.18,h)); c = mix(c, top, smoothstep(0.18,0.7,h)); float s = max(dot(normalize(vDir), sun),0.0); c += vec3(1.0,0.85,0.55)*pow(s,40.0)*0.6 + vec3(1.0,0.95,0.8)*pow(s,900.0)*2.0; gl_FragColor = vec4(c,1.0); }",
      }),
    [],
  );
  return (
    <mesh material={mat} renderOrder={-1}>
      <sphereGeometry args={[1200, 32, 16]} />
    </mesh>
  );
};

export const Clouds: React.FC<{ t: number }> = ({ t }) => (
  <group>
    {[
      [-200, 160, -700, 1.4],
      [150, 210, -800, 1.0],
      [420, 150, -620, 1.2],
      [-520, 230, -500, 0.9],
    ].map(([x, y, z, s], i) => (
      <group key={i} position={[x + t * 3, y, z]} scale={s}>
        {[0, 1, 2, 3].map((j) => (
          <mesh key={j} position={[j * 34 - 50, Math.sin(j * 2) * 8, 0]} scale={[60 - j * 6, 22, 20]}>
            <sphereGeometry args={[1, 12, 8]} />
            <meshBasicMaterial color="#fff6ea" fog={false} transparent opacity={0.85} />
          </mesh>
        ))}
      </group>
    ))}
  </group>
);

/** Bedouin goat-hair tent: ridge with poles, sagging roof sloping to front/back, closed back + sides, open front. */
const Tent3D: React.FC<{ x: number; z: number; w: number; d: number; h: number; rot?: number; tone?: "black" | "brown"; t: number }> = ({ x, z, w, d, h, rot = 0, tone = "black", t }) => {
  const base = tone === "black" ? "#2c231c" : "#6a4a32";
  const tex = useMemo(() => tentTex(base, tone === "black" ? ["#c8302a", "#f0a030", "#1f8a8a"] : ["#1f6aa8", "#e0b040", "#c8302a"]), [base, tone]);
  const poles = [-w / 3, 0, w / 3];
  const edge = h * 0.5;
  const ridge = (px: number) => h * (0.84 + 0.16 * Math.max(...poles.map((p) => Math.exp(-(((px - p) / 0.7) ** 2))))) * (1 - 0.25 * (Math.abs(px) / (w / 2)) ** 4);
  const roof = useMemo(() => {
    const g = new THREE.PlaneGeometry(w, d, 40, 14);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i);
      const pz = p.getZ(i);
      const k = Math.abs(pz) / (d / 2);
      p.setY(i, edge + (ridge(px) - edge) * (1 - k ** 1.5));
    }
    g.computeVertexNormals();
    return g;
  }, [w, d, h]);
  const flap = Math.sin(t * 3.1) * 0.05;
  const wall = (pts: number[][]) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts.flat(), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.computeVertexNormals();
    return g;
  };
  const back = useMemo(() => wall([[-w / 2, 0, -d / 2 - 0.15], [w / 2, 0, -d / 2 - 0.15], [w / 2, edge, -d / 2], [-w / 2, edge, -d / 2]]), [w, d, h]);
  const side = useMemo(() => wall([[0, 0, -d / 2], [0, 0, d / 2 - 0.4], [0, edge, d / 2], [0, edge, -d / 2]]), [w, d, h]);
  const rug = useMemo(() => rugTex(), []);
  return (
    <group position={[x, 0, z]} rotation={[0, rot, 0]}>
      <mesh geometry={roof} castShadow receiveShadow>
        <meshStandardMaterial map={tex} side={THREE.DoubleSide} roughness={0.95} />
      </mesh>
      <mesh geometry={back} castShadow receiveShadow>
        <meshStandardMaterial color={base} side={THREE.DoubleSide} roughness={1} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={side} position={[(s * w) / 2, 0, 0]} castShadow receiveShadow>
          <meshStandardMaterial color={base} side={THREE.DoubleSide} roughness={1} />
        </mesh>
      ))}
      {/* front valance flutters */}
      <mesh position={[0, edge - 0.18, d / 2 + 0.02]} rotation={[flap, 0, 0]} castShadow>
        <planeGeometry args={[w, 0.36]} />
        <meshStandardMaterial map={tex} side={THREE.DoubleSide} roughness={1} />
      </mesh>
      {poles.map((p, i) => (
        <group key={i}>
          <mesh position={[p, ridge(p) / 2, 0]} castShadow>
            <cylinderGeometry args={[0.05, 0.06, ridge(p), 8]} />
            <meshStandardMaterial color="#6e4a2e" />
          </mesh>
          <mesh position={[p, edge / 2, d / 2]} castShadow>
            <cylinderGeometry args={[0.04, 0.05, edge, 8]} />
            <meshStandardMaterial color="#6e4a2e" />
          </mesh>
          <Rope a={[p, edge, d / 2]} b={[p * 1.1, 0, d / 2 + 1.6]} />
        </group>
      ))}
      <mesh position={[0, 0.015, 0.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[w * 0.8, d * 0.7]} />
        <meshStandardMaterial map={rug} roughness={1} />
      </mesh>
      {[
        [-w * 0.25, "#b8822e"],
        [w * 0.05, "#2a5a7a"],
        [w * 0.28, "#8e1f1a"],
      ].map(([cx, c], i) => (
        <mesh key={i} position={[cx as number, 0.2, -d * 0.25]} scale={[0.55, 0.22, 0.32]} castShadow>
          <sphereGeometry args={[1, 16, 10]} />
          <meshStandardMaterial color={c as string} roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
};

const Rope: React.FC<{ a: [number, number, number]; b: [number, number, number] }> = ({ a, b }) => {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const mid = va.clone().add(vb).multiplyScalar(0.5);
  const len = va.distanceTo(vb);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
  return (
    <group>
      <mesh position={mid} quaternion={q}>
        <cylinderGeometry args={[0.012, 0.012, len, 4]} />
        <meshStandardMaterial color="#8a6a48" />
      </mesh>
      <mesh position={[b[0], 0.12, b[2]]}>
        <cylinderGeometry args={[0.03, 0.02, 0.3, 5]} />
        <meshStandardMaterial color="#4a3020" />
      </mesh>
    </group>
  );
};

export const Palm3D: React.FC<{ x: number; z: number; s?: number; lean?: number; t: number }> = ({ x, z, s = 1, lean = 0.5, t }) => {
  const trunk = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.25 * lean, 2.2, 0), new THREE.Vector3(0.6 * lean, 4.4, 0.1), new THREE.Vector3(1.0 * lean, 6.2, 0.15)]);
    return { geo: new THREE.TubeGeometry(curve, 24, 0.17, 8, false), top: curve.getPoint(1) };
  }, [lean]);
  const bark = useMemo(() => barkTex(), []);
  const leaf = useMemo(() => {
    const g = new THREE.PlaneGeometry(3.0, 0.62, 16, 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const u = (p.getX(i) + 1.5) / 3.0;
      p.setY(i, p.getY(i) * (1 - u * 0.85));
      p.setX(i, p.getX(i) + 1.5);
      p.setZ(i, -u * u * 1.3);
    }
    g.rotateX(-Math.PI / 2);
    g.computeVertexNormals();
    return g;
  }, []);
  const sway = Math.sin(t * 1.1 + x) * 0.06;
  return (
    <group position={[x, 0, z]} scale={s}>
      <mesh geometry={trunk.geo} castShadow>
        <meshStandardMaterial map={bark} roughness={1} />
      </mesh>
      <group position={trunk.top} rotation={[sway, 0, sway * 0.6]}>
        {Array.from({ length: 10 }, (_, i) => (
          <mesh key={i} geometry={leaf} rotation={[0.25 + (i % 2) * 0.25, (i / 10) * Math.PI * 2, 0]} castShadow>
            <meshStandardMaterial color={i % 2 ? "#4f8a34" : "#67a040"} side={THREE.DoubleSide} roughness={0.8} />
          </mesh>
        ))}
        <mesh position={[0, -0.15, 0]}>
          <sphereGeometry args={[0.32, 10, 8]} />
          <meshStandardMaterial color="#a0582a" />
        </mesh>
      </group>
    </group>
  );
};

export const Rocks: React.FC = () => {
  const geo = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(1, 1);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (0.8 + hash(i, 1) * 0.4), p.getY(i) * (0.6 + hash(i, 2) * 0.3), p.getZ(i) * (0.8 + hash(i, 3) * 0.4));
    g.computeVertexNormals();
    return g;
  }, []);
  const list = useMemo(
    () => Array.from({ length: 46 }, (_, i) => ({ x: (hash(i, 7) - 0.5) * 70, z: (hash(i, 9) - 0.5) * 60 - 6, s: 0.12 + hash(i, 4) * 0.45 })).filter((r) => Math.hypot(r.x, r.z + 4) > 4),
    [],
  );
  return (
    <group>
      {list.map((r, i) => (
        <mesh key={i} geometry={geo} position={[r.x, groundH(r.x, r.z) + r.s * 0.2, r.z]} scale={r.s} rotation={[0, i, 0]} castShadow receiveShadow>
          <meshStandardMaterial color={i % 3 ? "#b98b62" : "#a07454"} flatShading roughness={1} />
        </mesh>
      ))}
      {Array.from({ length: 40 }, (_, i) => {
        const x = (hash(i, 17) - 0.5) * 60;
        const z = (hash(i, 19) - 0.5) * 50 - 4;
        if (Math.hypot(x, z + 4) < 5) return null;
        return (
          <mesh key={`s${i}`} position={[x, 0.18, z]} scale={[0.35, 0.28, 0.35]} castShadow>
            <icosahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color={i % 2 ? "#8a8a4a" : "#a09456"} flatShading roughness={1} />
          </mesh>
        );
      })}
    </group>
  );
};

const Fire: React.FC<{ x: number; z: number; t: number }> = ({ x, z, t }) => (
  <group position={[x, 0, z]}>
    {Array.from({ length: 9 }, (_, i) => (
      <mesh key={i} position={[Math.cos((i / 9) * 6.283) * 0.42, 0.08, Math.sin((i / 9) * 6.283) * 0.42]} scale={0.12}>
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#6e6258" flatShading />
      </mesh>
    ))}
    {[0, 1, 2].map((i) => (
      <mesh key={i} position={[Math.sin(i * 2) * 0.08, 0.32 + Math.sin(t * 9 + i) * 0.04, Math.cos(i * 2) * 0.08]} scale={[0.16, 0.42 + Math.sin(t * 11 + i * 2) * 0.08, 0.16]}>
        <coneGeometry args={[1, 1.4, 8]} />
        <meshBasicMaterial color={i === 0 ? "#ffd04a" : "#ff7a1a"} transparent opacity={0.9} />
      </mesh>
    ))}
    <pointLight position={[0, 0.7, 0]} color="#ff9a4a" intensity={6 + Math.sin(t * 13) * 1.5} distance={6} />
  </group>
);

export const Pot3D: React.FC<{ x: number; z: number; s?: number }> = ({ x, z, s = 1 }) => {
  const geo = useMemo(() => new THREE.LatheGeometry([new THREE.Vector2(0.01, 0), new THREE.Vector2(0.16, 0.02), new THREE.Vector2(0.24, 0.16), new THREE.Vector2(0.2, 0.34), new THREE.Vector2(0.1, 0.42), new THREE.Vector2(0.12, 0.48)], 20), []);
  return (
    <mesh geometry={geo} position={[x, 0, z]} scale={s} castShadow>
      <meshStandardMaterial color="#b5643c" roughness={0.9} side={THREE.DoubleSide} />
    </mesh>
  );
};

export const ClothLine3D: React.FC<{ a: [number, number]; b: [number, number]; t: number }> = ({ a, b, t }) => {
  const cols = ["#e0382e", "#f2b632", "#2a8fd0", "#7a3aa8", "#2aa06a", "#ff7a2a"];
  const n = 5;
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return (
    <group>
      {[a, b].map(([x, z], i) => (
        <mesh key={i} position={[x, 1.1, z]} castShadow>
          <cylinderGeometry args={[0.04, 0.05, 2.2, 6]} />
          <meshStandardMaterial color="#6e4a2e" />
        </mesh>
      ))}
      <Rope a={[a[0], 2.1, a[1]]} b={[b[0], 2.1, b[1]]} />
      {Array.from({ length: n }, (_, i) => {
        const k = (i + 0.5) / n;
        const x = a[0] + (b[0] - a[0]) * k;
        const z = a[1] + (b[1] - a[1]) * k;
        return (
          <mesh key={i} position={[x, 1.65, z]} rotation={[Math.sin(t * 2.4 + i) * 0.18, -ang, 0]} castShadow>
            <planeGeometry args={[(len / n) * 0.8, 0.85]} />
            <meshStandardMaterial color={cols[i % cols.length]} side={THREE.DoubleSide} roughness={0.9} />
          </mesh>
        );
      })}
    </group>
  );
};

export const Banner: React.FC<{ x: number; z: number; h: number; color: string; t: number }> = ({ x, z, h, color, t }) => (
  <group position={[x, 0, z]}>
    <mesh position={[0, h / 2 + 0.4, 0]} castShadow>
      <cylinderGeometry args={[0.025, 0.03, h + 0.8, 6]} />
      <meshStandardMaterial color="#5a3a22" />
    </mesh>
    <mesh position={[0.28, h + 0.55, 0]} rotation={[0, Math.sin(t * 3) * 0.35, 0]}>
      <planeGeometry args={[0.56, 0.32]} />
      <meshStandardMaterial color={color} side={THREE.DoubleSide} emissive={color} emissiveIntensity={0.15} />
    </mesh>
  </group>
);

export const Smoke: React.FC<{ x: number; z: number; t: number }> = ({ x, z, t }) => (
  <group position={[x, 0, z]}>
    {Array.from({ length: 6 }, (_, i) => {
      const k = ((t * 0.35 + i / 6) % 1 + 1) % 1;
      return (
        <mesh key={i} position={[Math.sin(i * 2 + t) * 0.15 + k * 0.5, 0.8 + k * 2.6, 0]} scale={0.12 + k * 0.32}>
          <sphereGeometry args={[1, 10, 8]} />
          <meshBasicMaterial color="#efe6dc" transparent opacity={0.16 * (1 - k)} depthWrite={false} />
        </mesh>
      );
    })}
  </group>
);

/** Soft round contact shadow under a cut-out. */
export const Blob: React.FC<{ x: number; z: number; r: number }> = ({ x, z, r }) => (
  <mesh position={[x, 0.02, z]} rotation={[-Math.PI / 2, 0, 0]} scale={[r, r * 0.6, 1]}>
    <circleGeometry args={[1, 24]} />
    <meshBasicMaterial color="#3a1c08" transparent opacity={0.28} depthWrite={false} />
  </mesh>
);

const CameraRig: React.FC<{ f: number }> = ({ f }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const c = camAt(f);
  camera.fov = FOV;
  camera.near = 0.05;
  camera.far = 1500;
  camera.position.set(...c.pos);
  camera.lookAt(...c.at);
  camera.updateProjectionMatrix();
  return null;
};

/** Manual post stack (R3F's own loop does not run inside Remotion's frame loop): soft depth of field, bloom, tone map. */
export const PostFX: React.FC<{ focus: [number, number, number]; range: number }> = ({ focus, range }) => {
  const { gl, scene, camera } = useThree();
  const fx = useMemo(() => {
    const composer = new PP.EffectComposer(gl, { frameBufferType: THREE.HalfFloatType });
    composer.addPass(new PP.RenderPass(scene, camera));
    const dof = new PP.DepthOfFieldEffect(camera, { worldFocusRange: 3, bokehScale: 3.2, resolutionScale: 0.5 });
    dof.target = new THREE.Vector3();
    const bloom = new PP.BloomEffect({ intensity: 0.45, luminanceThreshold: 0.8, luminanceSmoothing: 0.25, mipmapBlur: true, radius: 0.7 });
    const tone = new PP.ToneMappingEffect({ mode: PP.ToneMappingMode.ACES_FILMIC });
    const smaa = new PP.SMAAEffect();
    const hue = new PP.HueSaturationEffect({ saturation: 0.28 });
    const bc = new PP.BrightnessContrastEffect({ brightness: 0.02, contrast: 0.14 });
    composer.addPass(new PP.EffectPass(camera, dof));
    composer.addPass(new PP.EffectPass(camera, bloom, tone, hue, bc, smaa));
    return { composer, dof };
  }, [gl, scene, camera]);
  const size = gl.getSize(new THREE.Vector2());
  fx.composer.setSize(size.x, size.y, false);
  fx.dof.target!.set(...focus);
  fx.dof.cocMaterial.worldFocusRange = range;
  useFrame(() => {
    fx.composer.render();
  }, 1);
  return null;
};

const World: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const gl = useThree((s) => s.gl);
  gl.toneMappingExposure = 1.25;
  gl.shadowMap.type = THREE.VSMShadowMap;
  const sunPos = SUN.clone().multiplyScalar(60);
  const c = camAt(f);
  const g = girlPos(f);
  const focus: [number, number, number] = f < 70 ? [-2, 1, -4] : f < 160 ? [kWalkX(f), 1, 1.5] : [g[0], 0.7, g[2]];
  const range = f < 70 ? 14 : f < 160 ? 3.5 : 2.2;
  return (
    <>
      <fog attach="fog" args={[FOG, 90, 650]} />
      <CameraRig f={f} />
      <hemisphereLight args={["#9cc8ff", "#f0a868", 1.0]} />
      <directionalLight
        position={[sunPos.x + c.at[0], sunPos.y, sunPos.z + c.at[2]]}
        target-position={[c.at[0], 0, c.at[2]]}
        color="#ffe2b4"
        intensity={3.4}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-25}
        shadow-camera-right={25}
        shadow-camera-top={25}
        shadow-camera-bottom={-25}
        shadow-camera-near={1}
        shadow-camera-far={160}
        shadow-bias={-0.0004}
        shadow-radius={6}
      />
      <ambientLight intensity={0.12} />
      <Sky />
      <Clouds t={t} />
      <Ground />
      <Rocks />
      <Tent3D x={0} z={-6} w={8} d={4.6} h={2.5} t={t} />
      <Tent3D x={-11} z={-12} w={7} d={4.2} h={2.3} rot={0.3} t={t + 1} />
      <Tent3D x={12} z={-15} w={6.5} d={4} h={2.2} rot={-0.35} tone="brown" t={t + 2} />
      <Tent3D x={-3} z={-30} w={6} d={4} h={2.2} rot={0.1} tone="brown" t={t + 3} />
      {[
        [-7.5, -2, 1.0, 0.6],
        [9, -3, 1.1, -0.5],
        [-16, -6, 1.2, 0.4],
        [16, -9, 0.9, -0.6],
        [4, -22, 1.2, 0.3],
        [-21, -20, 1.0, -0.4],
        [24, -26, 1.3, 0.5],
      ].map(([x, z, s, l], i) => (
        <Palm3D key={i} x={x} z={z} s={s} lean={l} t={t + i} />
      ))}
      <Fire x={-4.4} z={-1.3} t={t} />
      <Pot3D x={2.9} z={-3.2} s={1.1} />
      <Pot3D x={3.4} z={-3.5} s={0.8} />
      <Pot3D x={-5.4} z={-0.6} s={0.9} />
      <ClothLine3D a={[4.6, -1.2]} b={[8.4, -3.4]} t={t} />
      <ClothLine3D a={[-9.5, -2.6]} b={[-6.2, -4.6]} t={t + 1.5} />
      <Smoke x={-4.4} z={-1.3} t={t} />
      {[
        [-2.7, -3.7],
        [2.7, -3.7],
        [-11, -9.8],
        [12, -13],
      ].map(([x, z], i) => (
        <Banner key={i} x={x} z={z} h={i < 2 ? 2.6 : 2.4} color={["#d8302a", "#f0b030", "#1f8aa8", "#e0503a"][i]} t={t + i} />
      ))}
      <Pot3D x={-1.6} z={-3.4} s={0.7} />
      <Pot3D x={5.2} z={-1.0} s={0.9} />
      {/* contact shadows under the cut-outs */}
      <Blob x={kWalkX(f) + 0.05} z={1.5} r={0.42} />
      <Blob x={g[0]} z={g[2]} r={0.28} />
      <Blob x={-5.6} z={-1.6} r={0.5} />
      <Blob x={-2.6} z={-3.6} r={0.55} />
      <Blob x={-9} z={-7.5} r={1.1} />
      <Blob x={4.4} z={0.2} r={0.45} />
      <Blob x={6.2} z={-0.6} r={0.4} />
      <Blob x={5.4} z={1.4} r={0.4} />
      <Blob x={kidX(f)} z={0.9} r={0.3} />
      <PostFX focus={focus} range={range} />
    </>
  );
};

// ------------------------------------------------------------------ 2D cut-outs projected into the 3D world
const pose = (f: number, p: Partial<MusafirPose>, seed = 0): MusafirPose => ({ ...BASE_POSE, time: f / 30, eyeOpen: blink(f, seed), ...p });
type Cut = { key: string; at: [number, number, number]; h: number; draw: (s: number) => React.ReactNode; fog?: boolean };

const CutOuts: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const cam = makeCam(f);
  const K = LOOKS.khatoon;
  const kx = kWalkX(f);
  const kp = pose(f, { walk: f > 62 && f < 170 ? 1 : 0, step: kx * 4.2, armF: [32, 84], armB: [26, 84], lean: 4, look: 0.5, grip: true }, 5);
  const g = girlPos(f);
  const walking = f > 160 && f < 200;
  const twirl = f > 236 && f < 262;
  const gp = pose(f, twirl ? { armF: [160, 10], armB: [150, 10], mouth: "smile", brow: 0.6 } : { walk: walking ? 1 : 0, step: g[0] * 7, armF: [60, 30], armB: [-20, 20], mouth: "smile", brow: 0.5 }, 11);
  const cuts: Cut[] = [
    { key: "camel", at: [-9, 0, -7.5], h: 2.2, draw: (s) => <Camel x={0} y={0} t={t} s={s * 0.0036} saddle /> },
    { key: "goat2", at: [6.2, 0, -0.6], h: 0.7, draw: (s) => <Goat x={0} y={0} t={t + 1} s={s * 0.0042} coat="white" graze={0.4} /> },
    { key: "goat3", at: [5.4, 0, 1.4], h: 0.7, draw: (s) => <Goat x={0} y={0} t={t + 2} s={s * 0.0042} flip coat="black" graze={0.9} /> },
    { key: "kid", at: [kidX(f), 0, 0.9], h: 1.0, draw: (s) => <Musafir x={0} y={0} scale={s / 370} flip look={LOOKS.bachcha} pose={pose(f, { walk: 1, step: f / 3, armF: [70, 20], armB: [40, 20], mouth: "smile", brow: 0.5 }, 21)} light="r" noShadow /> },
    { key: "aunt", at: [-5.6, 0, -1.6], h: 1.6, draw: (s) => <Musafir x={0} y={0} scale={s / 370} look={LOOKS.maa} pose={pose(f, { kneel: 1, lean: 14, armF: [52 + Math.sin(t * 3) * 10, 34], armB: [22, 30], headTilt: 10 }, 7)} light="r" noShadow /> },
    { key: "sardar", at: [-2.6, 0, -3.6], h: 1.75, draw: (s) => <Musafir x={0} y={0} scale={s / 370} look={LOOKS.sardar} pose={pose(f, { kneel: 1, lean: 6, armF: [44 + Math.sin(t * 2.2) * 16, 40], armB: [20, 30], look: 0.7 }, 12)} light="r" noShadow /> },
    { key: "goat", at: [4.4, 0, 0.2], h: 0.8, draw: (s) => <Goat x={0} y={0} t={t} s={s * 0.0042} flip graze={0.7} coat="brown" /> },
    {
      key: "khatoon",
      at: [kx, 0, 1.5],
      h: 1.68,
      draw: (s) => (
        <Musafir x={0} y={0} scale={s / 370} look={K} pose={kp} light="r" noShadow holdF={<g transform={`rotate(${-foreAngle(kp, "F", K)})`}><Matka x={30} y={74} s={0.42} /></g>} />
      ),
    },
    {
      key: "girl",
      at: g,
      h: 1.05,
      draw: (s) => (
        <Musafir x={0} y={0} scale={s / 370} flip={twirl ? Math.floor(f / 5) % 2 === 0 : false} look={LOOKS.bachchi} pose={gp} light="r" noShadow />
      ),
    },
  ];
  const items = cuts
    .map((c) => ({ c, p: project(cam, c.at) }))
    .filter(({ p }) => p.inFront && p.x > -600 && p.x < VW + 600)
    .sort((a, b) => b.p.dist - a.p.dist);
  const kite = project(cam, kitePos(f));
  const kiteS = (kite.pxPerM * 1.4) / 330;
  // the kite flies toward -x: face left
  return (
    <svg width={VW} height={VH} viewBox={`0 0 ${VW} ${VH}`} style={{ position: "absolute", inset: 0 }}>
      <BlurDefs />
      {items.map(({ c, p }) => {
        const s = p.pxPerM * c.h; // pixel height
        const fogK = Math.max(0, Math.min(1, (p.dist - 12) / 60));
        const blur = c.key === "khatoon" || c.key === "girl" ? 0 : Math.min(4, Math.round(Math.abs(p.dist - 6) / 6));
        return (
          <g key={c.key} transform={`translate(${p.x} ${p.y})`} style={{ filter: `saturate(${1 - fogK * 0.5}) brightness(${1 + fogK * 0.25})` }} filter={blur ? `url(#blur${blur})` : undefined}>
            {c.draw(s)}
          </g>
        );
      })}
      {kite.inFront && <Cheel x={kite.x} y={kite.y} s={kiteS} t={t} flip flap={f < 80 ? 0.7 : 0.35} rot={f < 80 ? 8 : 0} />}
      {/* foreground parallax: a palm and shrubs passing close to the lens (soft) */}
      {f >= 70 && f < 160 && (() => {
        const fp = project(cam, [-3.2, 0, 3.6]);
        return fp.inFront ? (
          <g filter="url(#blur8)" opacity={0.95}>
            <Palm x={fp.x} y={fp.y} s={fp.pxPerM * 0.0165} lean={0.4} sway={Math.sin(t) * 3} />
            <DryShrub x={fp.x + 200} y={fp.y} s={fp.pxPerM * 0.012} t={t} />
          </g>
        ) : null;
      })()}
    </svg>
  );
};

/** Things in the air so no frame feels empty: a flock of birds, golden dust in the light, soft foreground near the lens. */
const AirLife: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const close = f >= 160;
  return (
    <svg width={VW} height={VH} viewBox={`0 0 ${VW} ${VH}`} style={{ position: "absolute", inset: 0 }}>
      <BlurDefs />
      <g transform="scale(1.6)">
        <Birds t={t} x={f < 70 ? 120 : 260} y={f < 70 ? 150 : 210} n={6} />
      </g>
      <g style={{ mixBlendMode: "screen" }}>
        <DustMotes t={t} x={0} y={300} w={VW} h={1300} n={34} o={0.75} />
      </g>
      {close && (
        <g filter="url(#blur8)">
          <DryShrub x={60} y={VH + 30} s={3.6} t={t} />
          <DryShrub x={VW - 40} y={VH + 60} s={3.2} t={t + 1} />
          <g transform={`translate(${VW - 120} ${VH - 120}) scale(2.4)`}>
            <path d="M -60 0 Q -80 -90 -30 -120 L 30 -120 Q 80 -90 60 0 Z" fill="#c4582e" />
            <path d="M -40 -110 Q 0 -100 40 -110" stroke="#e8904e" strokeWidth={10} fill="none" />
          </g>
        </g>
      )}
    </svg>
  );
};

// ------------------------------------------------------------------ voice + captions exactly like the films
const LINES: PlannedLine[] = [
  { speaker: "narrator", text: "Woh kabhi ek Arab qabeele ki kaneez thi… azaad hui, magar unhi ke saath rahi.", from: 9, frames: 153, file: "test3d/s3-qabeela-0.wav", env: [] },
  { speaker: "narrator", text: "Ek din qabeele ki ek bachchi, laal chamde ki patti pehne bahar nikli…", from: 168, frames: 126, file: "test3d/s4-patti-0.wav", env: [] },
];

const Caption: React.FC<{ f: number }> = ({ f }) => {
  const line = LINES.find((l) => f >= l.from && f < l.from + l.frames + 6);
  const chunk = line ? captionChunks(line).find((c) => f >= c.from && f < c.to + 4) : null;
  if (!chunk) return null;
  const pop = Math.min(1, (f - chunk.from) / 4);
  return (
    <div style={{ position: "absolute", top: "75%", left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <div
        style={{
          maxWidth: "88%",
          textAlign: "center",
          fontFamily: "'DejaVu Sans', Inter, sans-serif",
          fontWeight: 900,
          fontSize: 78,
          lineHeight: 1.15,
          color: line?.speaker === "narrator" ? "#ffffff" : "#ffe066",
          WebkitTextStroke: "10px #1d120a",
          paintOrder: "stroke fill",
          textShadow: "0 8px 18px rgba(0,0,0,0.45)",
          transform: `scale(${0.82 + pop * 0.18})`,
        }}
      >
        {chunk.text}
      </div>
    </div>
  );
};

const s = (file: string, at: number, volume: number, dur = 6) => (
  <Sequence key={`${file}-${at}`} from={at} durationInFrames={Math.round(dur * 30)}>
    <Audio src={staticFile(sfxPath(`sfx/${file}`))} volume={volume} />
  </Sequence>
);

export const QabeelaTest3D: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: FOG }}>
      <Audio src={staticFile(sfxPath("sfx/desert-bed.wav"))} volume={0.14} loop />
      {LINES.map((l) => (
        <Sequence key={l.file} from={l.from} durationInFrames={l.frames + 10}>
          <Audio src={staticFile(l.file!)} />
        </Sequence>
      ))}
      {s("wings.wav", 10, 0.6)}
      {s("kite-cry.wav", 30, 0.35)}
      {[84, 102, 120, 138, 156].map((a) => s("step-sand.wav", a, 0.3, 1))}
      {s("fire-crackle.wav", 70, 0.2, 3)}
      {s("cloth.wav", 166, 0.4, 1)}
      {s("children-play.wav", 172, 0.14, 4)}
      {s("shimmer.wav", 238, 0.3, 2)}
      {s("kite-cry.wav", 272, 0.3, 1)}
      <AbsoluteFill>
        <AbsoluteFill>
          <ThreeCanvas width={VW} height={VH} shadows gl={{ antialias: false, preserveDrawingBuffer: true }} camera={{ fov: FOV, near: 0.05, far: 1500, position: [0, 2, 8] }}>
            <World f={f} />
          </ThreeCanvas>
        </AbsoluteFill>
        <CutOuts f={f} />
        <AirLife f={f} />
      </AbsoluteFill>
      <Caption f={f} />
    </AbsoluteFill>
  );
};
