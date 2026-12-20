// "Real world" kit for the hybrid-3D style (owner, 2026-12-17: "us YT video me environment top notch hai lekin hamara
// environment aisa kyo nahi hai"). Our older worlds are boxes + 64-256 px canvas textures; this kit adds what the
// reference Short has: REAL CC0 photo textures (Poly Haven, scripts/fetch-env.py -> public/env/<id>/diff|nor|rough.jpg),
// thousands of instanced crop blades in rows with wind, real palm trees (bark texture, drooping leaflet fronds),
// scattered stones, a fence with plank texture, and long BLUE cast shadows under cut-outs (warm sun, cool shade).
// Everything is driven by the frame number (no clock, no unseeded random) like the rest of the 3D kit.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { continueRender, delayRender, staticFile } from "remotion";
import { useThree } from "@react-three/fiber";
import { hash2, type V3 } from "./World3D";
import type { Light } from "./Feel3D";

// ------------------------------------------------------------------ real textures
export type PBR = { map: THREE.Texture; normalMap: THREE.Texture; roughnessMap: THREE.Texture };

const imgCache = new Map<string, Promise<THREE.Texture>>();
const loadImg = (path: string, srgb: boolean) => {
  const key = path + (srgb ? "#s" : "#l");
  let p = imgCache.get(key);
  if (!p) {
    p = new Promise<THREE.Texture>((res, rej) =>
      new THREE.TextureLoader().load(
        staticFile(path),
        (t) => {
          t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
          res(t);
        },
        undefined,
        () => rej(new Error(`texture not found: ${path} (run: python3 scripts/fetch-env.py <id>)`)),
      ),
    );
    imgCache.set(key, p);
  }
  return p;
};


// One shared "draw again" for ALL textures that arrive together. Every usePBR used to run 4 full-scene advance() calls of its own;
// with ~15 sets in a heavy scene (orchard, full size, software GL) that is 60 slow draws before frame 0 and the first-frame
// delayRender timeout was hit (GitHub part 0 of aadha-seb-real, 2026-12-17). Now: wait a moment for the others, draw twice, release all.
const waiting: number[] = [];
let flushTimer: ReturnType<typeof setTimeout> | null = null;
// every canvas that got new textures is drawn again, not only the last one: with two worlds mounted at once (the Shorts
// loop blends frame 0 over the last frames) only the second canvas was redrawn and the first one showed its sky alone
// (qabar-ki-pehli-raat en, 48.0 s: a lilac flash at the loop point, 2026-12-20)
const pendingAdvance = new Set<(t: number) => void>();
const flushLater = (advance: (t: number) => void, handle: number) => {
  waiting.push(handle);
  pendingAdvance.add(advance);
  if (flushTimer) clearTimeout(flushTimer);
  flushTimer = setTimeout(() => {
    flushTimer = null;
    const handles = waiting.splice(0);
    const advances = [...pendingAdvance];
    pendingAdvance.clear();
    let n = 0;
    const tick = () => {
      const now = performance.now();
      advances.forEach((adv) => adv(now));
      if (++n < 2) requestAnimationFrame(tick);
      else handles.forEach((hd) => continueRender(hd));
    };
    requestAnimationFrame(tick);
  }, 400);
};

/** One Poly Haven set (colour + normal + roughness) with its own repeat; holds the render until it is loaded. */
export const usePBR = (id: string, repeat: [number, number], rot = 0): PBR | null => {
  const [h] = useState(() => delayRender(`pbr ${id}`));
  const [t, setT] = useState<PBR | null>(null);
  useEffect(() => {
    let alive = true;
    Promise.all([loadImg(`env/${id}/diff.jpg`, true), loadImg(`env/${id}/nor.jpg`, false), loadImg(`env/${id}/rough.jpg`, false)])
      .then(([m, n, r]) => {
        if (!alive) return;
        const set = (x: THREE.Texture) => {
          const c = x.clone();
          c.wrapS = c.wrapT = THREE.RepeatWrapping;
          c.repeat.set(...repeat);
          c.anisotropy = 8;
          if (rot) {
            c.center.set(0.5, 0.5);
            c.rotation = rot;
          }
          c.needsUpdate = true;
          return c;
        };
        setT({ map: set(m), normalMap: set(n), roughnessMap: set(r) });
      })
      .catch((e) => {
        console.error(e);
        continueRender(h);
      });
    return () => {
      alive = false;
    };
  }, [id]);
  // release the render only after the textures are in the scene
  // R3F's own loop never runs inside Remotion (frameloop "never": one advance() per frame), so a texture that arrives
  // AFTER the first draw is invisible until we draw again: advance() once the textured meshes are committed.
  const advance = useThree((st) => st.advance);
  useEffect(() => {
    if (!t) return;
    flushLater(advance, h);
  }, [t]);
  return t;
};

// ------------------------------------------------------------------ light: warm low sun, cool shade, dusty haze
/** Golden hour, sun low behind-right so shadows fall long toward the camera-left; ambient is COOL blue (blue shadows). */
export const GOLDEN_FARM: Light = {
  top: "#5a82c0",
  mid: "#f3c996",
  low: "#fbe4bc",
  sun: [0.55, 0.27, -0.6],
  sunCol: "#ffd3a0",
  sunI: 2.5,
  amb: "#a9bbe0",
  ambI: 0.9,
  fog: "#f1d9b4",
  near: 25,
  far: 300,
  stars: 0,
};

// ------------------------------------------------------------------ ground
/** Sand with real photo texture + normal map; a cracked-mud yard (blends out at the edge). */
export const RealGround: React.FC<{ size?: number; tile?: number; yard?: { at: V3; rx: number; rz: number } }> = ({ size = 500, tile = 4.5, yard }) => {
  const sand = usePBR("sand_01", [size / tile, size / tile]);
  const mud = usePBR("mud_cracked_dry_03", [1, 1]);
  const fade = useMemo(() => {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 256;
    const c = cv.getContext("2d")!;
    const g = c.createRadialGradient(128, 128, 60, 128, 128, 126);
    g.addColorStop(0, "#fff");
    g.addColorStop(0.72, "#fff");
    g.addColorStop(1, "#000");
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(cv);
  }, []);
  if (!sand || !mud) return null;
  mud.map.repeat.set(yard ? (yard.rx * 2) / 3 : 1, yard ? (yard.rz * 2) / 3 : 1);
  mud.normalMap.repeat.copy(mud.map.repeat);
  mud.roughnessMap.repeat.copy(mud.map.repeat);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[size, size]} />
        <meshStandardMaterial color={new THREE.Color(1.6, 1.5, 1.3)} map={sand.map} normalMap={sand.normalMap} normalScale={new THREE.Vector2(1.4, 1.4)} roughnessMap={sand.roughnessMap} roughness={1} />
      </mesh>
      {yard && (
        <mesh position={[yard.at[0], 0.012, yard.at[2]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[yard.rx * 2, yard.rz * 2]} />
          <meshStandardMaterial color={new THREE.Color(1.45, 1.38, 1.22)} map={mud.map} normalMap={mud.normalMap} normalScale={new THREE.Vector2(1.8, 1.8)} roughnessMap={mud.roughnessMap} roughness={1} alphaMap={fade} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-1} />
        </mesh>
      )}
    </group>
  );
};

/** Far dunes / hills so the horizon is not a flat line (they melt into the haze). */
export const FarHills: React.FC<{ z?: number; spread?: number }> = ({ z = -170, spread = 260 }) => (
  <group>
    {Array.from({ length: 9 }, (_, i) => {
      const x = -spread + (i / 8) * spread * 2 + (hash2(i, 3) - 0.5) * 40;
      const w = 70 + hash2(i, 5) * 70;
      const h = 9 + hash2(i, 7) * 20;
      return (
        <mesh key={i} position={[x, h * 0.15, z - hash2(i, 9) * 50]} scale={[w, h, 38]}>
          <sphereGeometry args={[1, 28, 14]} />
          <meshStandardMaterial color={hash2(i, 11) > 0.5 ? "#d8b78a" : "#c9a577"} roughness={1} />
        </mesh>
      );
    })}
  </group>
);

// ------------------------------------------------------------------ instanced blades (wheat rows, dry tufts)
const bladeGeometry = (base: string, tip: string, w = 0.045, tipLean = 0.05) => {
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const a = new THREE.Color(base);
  const b = new THREE.Color(tip);
  const segs = 3;
  for (let q = 0; q < 2; q++) {
    const ang = (q * Math.PI) / 2;
    const dx = Math.cos(ang);
    const dz = Math.sin(ang);
    const o = pos.length / 3;
    for (let i = 0; i <= segs; i++) {
      const k = i / segs;
      const ww = w * (1 - k * 0.9);
      const c = a.clone().lerp(b, Math.pow(k, 0.8));
      for (const s of [-1, 1]) {
        pos.push(dx * s * ww + k * k * tipLean, k, dz * s * ww);
        col.push(c.r, c.g, c.b);
      }
    }
    for (let i = 0; i < segs; i++) {
      const p = o + i * 2;
      idx.push(p, p + 1, p + 2, p + 1, p + 3, p + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

export type BladePt = [number, number, number]; // x, z, height (m)

/** Thousands of blades in ONE draw call; the wind is a vertex-shader wave driven by `t` (seconds). */
export const Blades: React.FC<{ pts: BladePt[]; t: number; base?: string; tip?: string; w?: number; wind?: number; seed?: number; grow?: number; ripe?: number }> = ({
  pts,
  t,
  base = "#3d5a1a",
  tip = "#b9c456",
  w = 0.045,
  wind = 1,
  seed = 1,
  grow = 1,
  ripe = 0,
}) => {
  const geo = useMemo(() => bladeGeometry(base, tip, w), [base, tip, w]);
  const { mat, uni } = useMemo(() => {
    const uni = { uT: { value: 0 }, uW: { value: wind }, uG: { value: 1 }, uR: { value: 0 } };
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, side: THREE.DoubleSide });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uT = uni.uT;
      sh.uniforms.uW = uni.uW;
      sh.uniforms.uG = uni.uG;
      sh.uniforms.uR = uni.uR;
      sh.vertexShader = "uniform float uT; uniform float uW; uniform float uG; uniform float uR;\n" + sh.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        transformed.y *= uG;
        #ifdef USE_INSTANCING
        vec4 iw = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float hh = position.y * position.y;
        float wave = sin(uT * 1.7 + iw.x * 0.45 + iw.z * 0.3) * 0.07 + sin(uT * 3.3 + iw.z * 1.3 + iw.x * 0.6) * 0.03;
        transformed.x += wave * uW * hh;
        transformed.z += wave * uW * hh * 0.6;
        #endif`,
      ).replace(
        "#include <color_vertex>",
        `#include <color_vertex>
        #ifdef USE_COLOR
        vColor.rgb = mix(vColor.rgb, clamp(vColor.rgb * vec3(1.25, 1.05, 0.5) + vec3(0.16, 0.1, 0.0), 0.0, 1.0), uR);
        #endif`,
      );
    };
    return { mat, uni };
  }, [wind]);
  uni.uT.value = t;
  uni.uG.value = grow;
  uni.uR.value = ripe;
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(geo, mat, pts.length);
    const o = new THREE.Object3D();
    pts.forEach(([x, z, h], i) => {
      o.position.set(x, 0, z);
      o.rotation.set(0, hash2(i, seed) * Math.PI, 0);
      o.scale.set(1, h, 1);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    m.castShadow = false;
    m.receiveShadow = true;
    m.frustumCulled = false;
    return m;
  }, [geo, mat, pts, seed]);
  return <primitive object={mesh} />;
};

/** Crop in rows (rows run along z, so they converge in perspective): [x0, x1, z0, z1] in metres. */
export const wheatPoints = (box: [number, number, number, number], rowGap = 0.5, step = 0.085, h = 0.55): BladePt[] => {
  const pts: BladePt[] = [];
  let r = 0;
  for (let x = box[0]; x <= box[1]; x += rowGap, r++) {
    for (let z = box[2]; z <= box[3]; z += step) {
      const k = r * 977 + Math.round(z * 100);
      const jx = (hash2(k, 1) - 0.5) * 0.16;
      const jz = (hash2(k, 2) - 0.5) * step;
      // a second blade next to it every other step makes the row dense
      pts.push([x + jx, z + jz, h * (0.7 + hash2(k, 3) * 0.6)]);
      if (hash2(k, 4) > 0.45) pts.push([x + jx + 0.05, z + jz + 0.03, h * (0.6 + hash2(k, 5) * 0.5)]);
    }
  }
  return pts;
};

/** Dark soil with row lines under the crop so the field reads as ROWS even where blades are thin. */
export const FieldBed: React.FC<{ box: [number, number, number, number]; rowGap?: number }> = ({ box, rowGap = 0.5 }) => {
  const tex = useMemo(() => {
    const cv = document.createElement("canvas");
    cv.width = 128;
    cv.height = 16;
    const c = cv.getContext("2d")!;
    c.fillStyle = "#6b5334";
    c.fillRect(0, 0, 128, 16);
    c.fillStyle = "#3b4a1e";
    c.fillRect(46, 0, 36, 16);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set((box[1] - box[0]) / rowGap, 1);
    return t;
  }, [box[0], box[1]]);
  return (
    <mesh position={[(box[0] + box[1]) / 2, 0.016, (box[2] + box[3]) / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[box[1] - box[0] + 0.5, box[3] - box[2]]} />
      <meshStandardMaterial map={tex} roughness={1} />
    </mesh>
  );
};

/** Dry grass tufts + stones scattered around (ground is never bare). */
export const scatterPoints = (n: number, box: [number, number, number, number], avoid?: (x: number, z: number) => boolean, seed = 1): BladePt[] => {
  const out: BladePt[] = [];
  for (let i = 0; out.length < n && i < n * 4; i++) {
    const x = box[0] + hash2(i, seed) * (box[1] - box[0]);
    const z = box[2] + hash2(i, seed + 7) * (box[3] - box[2]);
    if (avoid?.(x, z)) continue;
    // a tuft = 4 blades
    const hh = 0.25 + hash2(i, seed + 3) * 0.35;
    for (let b = 0; b < 4; b++) out.push([x + (hash2(i, b + 11) - 0.5) * 0.18, z + (hash2(i, b + 17) - 0.5) * 0.18, hh * (0.6 + hash2(i, b + 23) * 0.6)]);
  }
  return out;
};

export const Stones: React.FC<{ n: number; box: [number, number, number, number]; avoid?: (x: number, z: number) => boolean }> = ({ n, box, avoid }) => {
  const mesh = useMemo(() => {
    const geo = new THREE.IcosahedronGeometry(1, 1);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const k = 0.82 + hash2(p.getX(i) * 9 + 1, p.getZ(i) * 7 + p.getY(i) * 5) * 0.36;
      p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
    }
    geo.computeVertexNormals();
    const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.95 }), n);
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    let k = 0;
    for (let i = 0; k < n && i < n * 5; i++) {
      const x = box[0] + hash2(i, 41) * (box[1] - box[0]);
      const z = box[2] + hash2(i, 43) * (box[3] - box[2]);
      if (avoid?.(x, z)) continue;
      const s = 0.035 + Math.pow(hash2(i, 47), 3) * 0.16;
      o.position.set(x, s * 0.25, z);
      o.rotation.set(hash2(i, 51) * 3, hash2(i, 53) * 6, hash2(i, 57) * 3);
      o.scale.set(s * (1 + hash2(i, 59) * 0.8), s * 0.6, s * (1 + hash2(i, 61) * 0.5));
      o.updateMatrix();
      m.setMatrixAt(k, o.matrix);
      c.set(hash2(i, 63) > 0.5 ? "#d2b98c" : "#a89070").multiplyScalar(0.85 + hash2(i, 65) * 0.3);
      m.setColorAt(k, c);
      k++;
    }
    m.count = k;
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }, [n, box[0], box[1], box[2], box[3]]);
  return <primitive object={mesh} />;
};

// ------------------------------------------------------------------ fence (real plank texture)
const FENCE_TINT = new THREE.Color(1.9, 1.7, 1.45); // the photo is dark: lift it (colours may go above 1)
/** A post-and-rail fence along a polyline; `gaps` = [from, to] distances along it to leave open. */
export const Fence3D: React.FC<{ path: V3[]; gaps?: [number, number][]; h?: number }> = ({ path, gaps = [], h = 1.15 }) => {
  const wood = usePBR("old_planks_02", [1, 1]);
  const railWood = usePBR("old_planks_02", [1, 1], Math.PI / 2);
  const parts = useMemo(() => {
    const posts: { p: V3 }[] = [];
    const rails: { a: V3; b: V3; y: number }[] = [];
    let d0 = 0;
    for (let i = 0; i < path.length - 1; i++) {
      const A = path[i];
      const B = path[i + 1];
      const L = Math.hypot(B[0] - A[0], B[2] - A[2]);
      const n = Math.max(1, Math.round(L / 1.7));
      for (let k = 0; k <= n; k++) {
        const u = k / n;
        const d = d0 + u * L;
        if (gaps.some(([g0, g1]) => d > g0 - 0.01 && d < g1 + 0.01)) continue;
        posts.push({ p: [A[0] + (B[0] - A[0]) * u, 0, A[2] + (B[2] - A[2]) * u] });
        if (k < n) {
          const d2 = d0 + ((k + 1) / n) * L;
          if (gaps.some(([g0, g1]) => (d + d2) / 2 > g0 && (d + d2) / 2 < g1)) continue;
          const a: V3 = [A[0] + (B[0] - A[0]) * u, 0, A[2] + (B[2] - A[2]) * u];
          const b: V3 = [A[0] + (B[0] - A[0]) * ((k + 1) / n), 0, A[2] + (B[2] - A[2]) * ((k + 1) / n)];
          rails.push({ a, b, y: h * 0.38 }, { a, b, y: h * 0.86 });
        }
      }
      d0 += L;
    }
    return { posts, rails };
  }, [path, gaps, h]);
  if (!wood || !railWood) return null;
  return (
    <group>
      {parts.posts.map((s, i) => (
        <mesh key={`p${i}`} position={[s.p[0], h / 2, s.p[2]]} rotation={[0, hash2(i, 2) * 3, (hash2(i, 5) - 0.5) * 0.05]} castShadow receiveShadow>
          <boxGeometry args={[0.13, h, 0.13]} />
          <meshStandardMaterial map={wood.map} normalMap={wood.normalMap} roughnessMap={wood.roughnessMap} color={FENCE_TINT} roughness={1} />
        </mesh>
      ))}
      {parts.rails.map((r, i) => {
        const dx = r.b[0] - r.a[0];
        const dz = r.b[2] - r.a[2];
        const L = Math.hypot(dx, dz);
        return (
          <mesh key={`r${i}`} position={[(r.a[0] + r.b[0]) / 2, r.y + (hash2(i, 8) - 0.5) * 0.03, (r.a[2] + r.b[2]) / 2]} rotation={[0, -Math.atan2(dz, dx), 0]} castShadow receiveShadow>
            <boxGeometry args={[L, 0.085, 0.05]} />
            <meshStandardMaterial map={railWood.map} normalMap={railWood.normalMap} roughnessMap={railWood.roughnessMap} color={FENCE_TINT} roughness={1} />
          </mesh>
        );
      })}
    </group>
  );
};

// ------------------------------------------------------------------ palm tree (real bark + drooping leaflet fronds)
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const palmGeometry = (h: number, lean: [number, number], seed: number, fronds: number) => {
  const crownP = (s: number) => v3(lean[0] * s * s * h * 0.1, s * h, lean[1] * s * s * h * 0.1);
  // ---- trunk (u around, v along: the bark photo has horizontal rings)
  const tp: number[] = [];
  const tn: number[] = [];
  const tuv: number[] = [];
  const ti: number[] = [];
  const N = 30;
  const R = 12;
  for (let i = 0; i <= N; i++) {
    const s = i / N;
    const P = crownP(s);
    const T = crownP(Math.min(1, s + 0.01)).sub(crownP(Math.max(0, s - 0.01))).normalize();
    const A = new THREE.Vector3().crossVectors(T, v3(0, 0, 1)).normalize();
    const B = new THREE.Vector3().crossVectors(T, A).normalize();
    const flare = 1 + Math.max(0, 0.1 - s) * 5;
    const bulge = 1 + Math.exp(-Math.pow((s - 0.93) / 0.03, 2)) * 0.28; // thick near the crown
    const r = (0.3 - 0.11 * s) * flare * bulge;
    for (let j = 0; j <= R; j++) {
      const th = (j / R) * Math.PI * 2;
      const n = A.clone().multiplyScalar(Math.cos(th)).add(B.clone().multiplyScalar(Math.sin(th)));
      const p = P.clone().add(n.clone().multiplyScalar(r));
      tp.push(p.x, p.y, p.z);
      tn.push(n.x, n.y, n.z);
      tuv.push(j / R, (s * h) / 2.2);
    }
  }
  for (let i = 0; i < N; i++)
    for (let j = 0; j < R; j++) {
      const a = i * (R + 1) + j;
      const b = a + R + 1;
      ti.push(a, a + 1, b, a + 1, b + 1, b);
    }
  const trunk = new THREE.BufferGeometry();
  trunk.setAttribute("position", new THREE.Float32BufferAttribute(tp, 3));
  trunk.setAttribute("normal", new THREE.Float32BufferAttribute(tn, 3));
  trunk.setAttribute("uv", new THREE.Float32BufferAttribute(tuv, 2));
  trunk.setIndex(ti);

  // ---- crown: each frond = a drooping rachis with leaflets on both sides, hanging in a V
  const lp: number[] = [];
  const lc: number[] = [];
  const top = crownP(1);
  const dark = new THREE.Color("#3c5c20");
  const mid = new THREE.Color("#6a8a30");
  const tipC = new THREE.Color("#b9c75a");
  const dry = new THREE.Color("#8d7432");
  const push = (p: THREE.Vector3, c: THREE.Color) => {
    lp.push(p.x, p.y, p.z);
    lc.push(c.r, c.g, c.b);
  };
  for (let f = 0; f < fronds; f++) {
    const yaw = f * 2.399963 + hash2(f, seed) * 0.5; // golden angle
    const young = f / fronds; // 0 = lowest/oldest, 1 = top
    const elev0 = (-38 + young * 100 + (hash2(f, seed + 1) - 0.5) * 14) * (Math.PI / 180);
    const droop = (50 + hash2(f, seed + 2) * 30 - young * 25) * (Math.PI / 180);
    const L = (3.3 + hash2(f, seed + 3) * 1.4) * (0.75 + young * 0.35);
    const dir = v3(Math.cos(yaw), 0, Math.sin(yaw));
    const side = v3(-Math.sin(yaw), 0, Math.cos(yaw));
    const M = 40;
    let p = top.clone().add(v3(0, 0.15, 0));
    const age = new THREE.Color().copy(mid).lerp(dry, Math.max(0, 0.55 - young) * hash2(f, seed + 4));
    for (let m = 0; m < M; m++) {
      const u = m / M;
      const el = elev0 - droop * Math.pow(u, 1.5);
      const fwd = dir.clone().multiplyScalar(Math.cos(el)).add(v3(0, Math.sin(el), 0)).normalize();
      const q = p.clone().add(fwd.clone().multiplyScalar(L / M));
      if (m > 1) {
        // two leaflets per station (left + right), longest at 40% of the frond
        const len = (0.22 + 0.62 * Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.95)) ** 0.8) * (0.8 + hash2(f * 31 + m, seed) * 0.35);
        for (const sg of [-1, 1]) {
          const sv = side.clone().multiplyScalar(sg);
          // leaflets open sideways and hang down; they curl more toward the tip
          const lv = sv.multiplyScalar(0.8).add(fwd.clone().multiplyScalar(0.5 - u * 0.15)).add(v3(0, -(0.55 + u * 0.6), 0)).normalize().multiplyScalar(len);
          const w = 0.045;
          const a = p.clone().add(fwd.clone().multiplyScalar(-w));
          const b = p.clone().add(fwd.clone().multiplyScalar(w));
          const tip = p.clone().add(lv).add(fwd.clone().multiplyScalar(0.06));
          const mix = age.clone().lerp(tipC, Math.min(1, u * 0.55 + 0.1));
          push(a, dark);
          push(b, dark);
          push(tip, mix);
        }
      }
      p = q;
    }
  }
  const leaves = new THREE.BufferGeometry();
  leaves.setAttribute("position", new THREE.Float32BufferAttribute(lp, 3));
  leaves.setAttribute("color", new THREE.Float32BufferAttribute(lc, 3));
  leaves.computeVertexNormals();
  return { trunk, leaves };
};

/** A real-looking date palm; `t` = seconds (the crown sways a little). `crownOnly` skips the trunk. */
export const Palm3D: React.FC<{ at: V3; h?: number; lean?: [number, number]; seed?: number; yaw?: number; fronds?: number; t: number; sway?: number }> = ({
  at,
  h = 8,
  lean = [0.6, 0.2],
  seed = 1,
  yaw = 0,
  fronds = 17,
  t,
  sway = 1,
}) => {
  const bark = usePBR("palm_tree_bark", [1, 1]);
  const { trunk, leaves } = useMemo(() => palmGeometry(h, lean, seed, fronds), [h, lean[0], lean[1], seed, fronds]);
  if (!bark) return null;
  const sw = Math.sin(t * 1.1 + seed) * 0.012 * sway + Math.sin(t * 2.3 + seed * 2) * 0.006 * sway;
  const top = [lean[0] * h * 0.1, h, lean[1] * h * 0.1] as V3;
  return (
    <group position={at} rotation={[0, yaw, 0]}>
      <mesh geometry={trunk} castShadow receiveShadow>
        <meshStandardMaterial map={bark.map} normalMap={bark.normalMap} roughnessMap={bark.roughnessMap} color="#d8c7ae" roughness={1} />
      </mesh>
      <group position={top} rotation={[sw, 0, sw * 0.6]}>
        <group position={[-top[0], -top[1], -top[2]]}>
          <mesh geometry={leaves} castShadow>
            <meshStandardMaterial vertexColors side={THREE.DoubleSide} roughness={0.7} emissive="#3d5218" emissiveIntensity={0.55} />
          </mesh>
        </group>
      </group>
    </group>
  );
};

// ------------------------------------------------------------------ cast shadows of cut-outs (long and BLUE)
let shadowTex: THREE.CanvasTexture | null = null;
const getShadowTex = () => {
  if (!shadowTex) {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 128;
    const c = cv.getContext("2d")!;
    const g = c.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, "#6f86c4"); // multiplied over the ground: warm sand -> cool blue-grey shade
    g.addColorStop(0.5, "#8399cf");
    g.addColorStop(1, "#ffffff");
    c.fillStyle = "#ffffff";
    c.fillRect(0, 0, 128, 128);
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
    shadowTex = new THREE.CanvasTexture(cv);
    shadowTex.colorSpace = THREE.SRGBColorSpace;
  }
  return shadowTex;
};

/** The sun's horizontal azimuth gives the shadow direction; length = height / tan(elevation). Soft-edged and BLUE. */
export const CastShadow: React.FC<{ at: V3; height: number; width: number; sun?: V3; opacity?: number }> = ({ at, height, width, sun = GOLDEN_FARM.sun, opacity = 0.85 }) => {
  const hx = -sun[0];
  const hz = -sun[2];
  const hl = Math.hypot(hx, hz) || 1;
  const elev = Math.atan2(sun[1], hl);
  const len = Math.min(height / Math.tan(elev), height * 5);
  const ang = -Math.atan2(hz, hx); // (rotation X -90 turns local y into world -z)
  return (
    <mesh position={[at[0] + (hx / hl) * len * 0.4, 0.03, at[2] + (hz / hl) * len * 0.4]} rotation={[-Math.PI / 2, 0, ang]} scale={[len * 0.55, width * 0.55, 1]}>
      <planeGeometry args={[2, 2]} />
      <meshBasicMaterial map={getShadowTex()} transparent blending={THREE.MultiplyBlending} premultipliedAlpha opacity={opacity} depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
    </mesh>
  );
};
