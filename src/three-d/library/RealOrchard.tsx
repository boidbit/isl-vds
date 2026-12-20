// Real-world orchard for `aadha-seb-real` (owner, 2026-12-17: "Is par aadha seb banao story"). Same layout as the old
// Orchard3D (SEB constants: wall at z -3, lane at z 0.4, the limb that leans over the wall, rows of trees behind it) so
// the approved cameras and puppets of `aadha-seb` do not move; only the SKIN is new: real photo textures (Poly Haven CC0,
// scripts/fetch-env.py), real tree shapes (bark tube + hundreds of leaf-cluster cards in one draw call, wind in the vertex
// shader, alpha-tested shadows), a rubble wall with a real stone texture, grass blades, and sun shadows.
import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { hash2, type V3 } from "./World3D";
import { Blades, Stones, scatterPoints, usePBR } from "./RealWorld";
import { SEB, skyAt } from "./Orchard3D";

// ------------------------------------------------------------------ light with shadows, time of day from the old sky table
export const RealSebLights: React.FC<{ u: number; at: V3; shadow?: number; boost?: number; ambBoost?: number; sunDir?: V3 }> = ({ u, at, shadow = 22, boost = 1, ambBoost = 1, sunDir }) => {
  const s = skyAt(u);
  const light = useMemo(() => {
    const l = new THREE.DirectionalLight();
    l.castShadow = true;
    l.shadow.mapSize.set(2048, 2048);
    l.shadow.bias = -0.0005;
    l.shadow.normalBias = 0.03;
    return l;
  }, []);
  // sunDir: an optional higher sun than the sky clock's (a bright mid-morning; the clock's own sun stays low)
  const sun = new THREE.Vector3(...(sunDir ?? s.sun)).normalize();
  const cam = light.shadow.camera;
  cam.left = cam.bottom = -shadow;
  cam.right = cam.top = shadow;
  cam.near = 1;
  cam.far = 420;
  cam.updateProjectionMatrix();
  light.position.set(at[0] + sun.x * 160, at[1] + sun.y * 160, at[2] + sun.z * 160);
  light.target.position.set(...at);
  light.target.updateMatrixWorld();
  light.color.copy(s.sunCol);
  light.intensity = s.sunI * boost;
  return (
    <>
      <primitive object={light} />
      <primitive object={light.target} />
      <hemisphereLight args={[s.hs, s.hg, s.hi * boost * 0.8 * ambBoost]} />
      <ambientLight intensity={s.amb * ambBoost} color="#b8c4e4" />
    </>
  );
};

// ------------------------------------------------------------------ helpers
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** A bark tube along a Catmull-Rom path; uv.x around, uv.y along (the bark photo has vertical furrows). */
const tube = (pts: V3[], r0: number, r1: number, seg = 8, uvPer = 1.6): THREE.BufferGeometry => {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const N = Math.max(6, pts.length * 4);
  const len = curve.getLength();
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const s = i / N;
    const P = curve.getPoint(s);
    const T = curve.getTangent(s).normalize();
    const ref = Math.abs(T.z) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
    const A = new THREE.Vector3().crossVectors(T, ref).normalize();
    const B = new THREE.Vector3().crossVectors(T, A).normalize();
    const r = lerp(r0, r1, s) * (1 + (hash2(i, pts.length) - 0.5) * 0.1);
    for (let j = 0; j <= seg; j++) {
      const th = (j / seg) * Math.PI * 2;
      const n = A.clone().multiplyScalar(Math.cos(th)).add(B.clone().multiplyScalar(Math.sin(th)));
      pos.push(P.x + n.x * r, P.y + n.y * r, P.z + n.z * r);
      nor.push(n.x, n.y, n.z);
      uv.push(j / seg, (s * len) / uvPer);
    }
  }
  for (let i = 0; i < N; i++)
    for (let j = 0; j < seg; j++) {
      const a = i * (seg + 1) + j;
      const b = a + seg + 1;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
};

// ------------------------------------------------------------------ one apple tree (shape only; instanced later)
type Tree = { wood: THREE.BufferGeometry; cards: V3[]; apples: { p: V3; ripe: number }[] };

export const makeTree = (seed: number, nCards: number, nApples: number): Tree => {
  const parts: THREE.BufferGeometry[] = [];
  const lean = (hash2(seed, 1) - 0.5) * 0.18;
  parts.push(tube([[0, -0.1, 0], [lean * 0.4, 0.7, 0.03], [lean, 1.45, -0.02]], 0.23, 0.15, 9, 1.8));
  const nb = 5;
  const ends: V3[] = [];
  for (let i = 0; i < nb; i++) {
    const a = (i / nb) * Math.PI * 2 + hash2(seed, 10 + i) * 0.9;
    const y0 = 1.3 + hash2(seed, 20 + i) * 0.3;
    const reach = 1.35 + hash2(seed, 30 + i) * 0.7;
    const mid: V3 = [lean + Math.cos(a) * reach * 0.45, y0 + 0.55, Math.sin(a) * reach * 0.45];
    const end: V3 = [lean + Math.cos(a) * reach, y0 + 1.25 + hash2(seed, 40 + i) * 0.5, Math.sin(a) * reach];
    parts.push(tube([[lean, y0, 0], mid, end], 0.1, 0.035, 6, 1.4));
    ends.push(end);
    for (let k = 0; k < 2; k++) {
      const b = a + (k ? 0.7 : -0.7);
      const e2: V3 = [mid[0] + Math.cos(b) * 0.75, mid[1] + 0.7 + hash2(seed, 50 + i * 2 + k) * 0.4, mid[2] + Math.sin(b) * 0.75];
      parts.push(tube([mid, [(mid[0] + e2[0]) / 2, (mid[1] + e2[1]) / 2 + 0.1, (mid[2] + e2[2]) / 2], e2], 0.04, 0.014, 5, 1));
      ends.push(e2);
    }
  }
  const wood = mergeGeometries(parts, false)!;
  const cards: V3[] = [];
  for (let i = 0; i < nCards; i++) {
    const th = hash2(seed, 100 + i) * Math.PI * 2;
    const ph = Math.acos(1 - 2 * hash2(seed, 200 + i));
    const rr = 0.45 + 0.55 * Math.sqrt(hash2(seed, 300 + i));
    cards.push([lean + Math.sin(ph) * Math.cos(th) * 1.95 * rr, 2.95 + Math.cos(ph) * 1.1 * rr, Math.sin(ph) * Math.sin(th) * 1.95 * rr]);
  }
  const apples: { p: V3; ripe: number }[] = [];
  for (let i = 0; i < nApples; i++) {
    const a = hash2(seed, 400 + i) * Math.PI * 2;
    const rad = 0.8 + hash2(seed, 420 + i) * 1.2;
    apples.push({ p: [lean + Math.cos(a) * rad, 1.95 + hash2(seed, 440 + i) * 1.15, Math.sin(a) * rad], ripe: hash2(seed, 460 + i) });
  }
  void ends;
  return { wood, cards, apples };
};

// ------------------------------------------------------------------ leaf cluster card texture (drawn once)
let leafTexCache: THREE.CanvasTexture | null = null;
const leafTex = () => {
  if (leafTexCache) return leafTexCache;
  const cv = document.createElement("canvas");
  cv.width = cv.height = 256;
  const c = cv.getContext("2d")!;
  const leaf = (x: number, y: number, ang: number, len: number, wid: number, c1: string, c2: string) => {
    c.save();
    c.translate(x, y);
    c.rotate(ang);
    const g = c.createLinearGradient(0, 0, len, 0);
    g.addColorStop(0, c1);
    g.addColorStop(1, c2);
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(len * 0.25, -wid, len * 0.72, -wid * 0.85, len, 0);
    c.bezierCurveTo(len * 0.72, wid * 0.85, len * 0.25, wid, 0, 0);
    c.fill();
    c.strokeStyle = "rgba(24,44,10,0.55)";
    c.lineWidth = 1.6;
    c.stroke();
    c.strokeStyle = "rgba(226,238,160,0.6)";
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(len * 0.9, 0);
    c.stroke();
    c.restore();
  };
  const pal: [string, string][] = [
    ["#3c6a24", "#6c9a38"],
    ["#4d7e2e", "#85ac44"],
    ["#5a8a30", "#a4b84a"],
    ["#35601f", "#5e8c34"],
  ];
  // a leafy twig: many small ovate leaves scattered along 3 short stems (apple leaves are ~8 cm, not palm fans)
  c.strokeStyle = "rgba(70,48,24,0.9)";
  c.lineWidth = 3;
  for (let k = 0; k < 3; k++) {
    const a = hash2(k, 77) * Math.PI * 2;
    c.beginPath();
    c.moveTo(128, 128);
    c.lineTo(128 + Math.cos(a) * 105, 128 + Math.sin(a) * 105);
    c.stroke();
  }
  for (let i = 0; i < 30; i++) {
    const k = i % 3;
    const sa = hash2(k, 77) * Math.PI * 2;
    const d = 18 + hash2(i, 8) * 92;
    const ox = 128 + Math.cos(sa) * d + (hash2(i, 9) - 0.5) * 18;
    const oy = 128 + Math.sin(sa) * d + (hash2(i, 10) - 0.5) * 18;
    const ang = sa + (i % 2 ? 1 : -1) * (0.55 + hash2(i, 11) * 0.8);
    const p = pal[i % 4];
    leaf(ox, oy, ang, 46 + hash2(i, 2) * 26, 15 + hash2(i, 3) * 8, p[0], p[1]);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  leafTexCache = t;
  return t;
};

/** All leaf-cluster cards of many trees in ONE draw call; wind + alpha-tested shadows. */
export const LeafCards: React.FC<{ mats: THREE.Matrix4[]; t: number; shadows?: boolean }> = ({ mats, t, shadows = true }) => {
  const { mesh, uni } = useMemo(() => {
    const tex = leafTex();
    const uni = { uT: { value: 0 } };
    const mat = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.62, emissive: "#2c4412", emissiveIntensity: 0.28 });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uT = uni.uT;
      sh.vertexShader = "uniform float uT;\n" + sh.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
        vec4 iw = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        transformed.x += sin(uT * 1.9 + iw.x * 0.31 + iw.z * 0.27) * 0.045 + sin(uT * 4.1 + iw.y * 1.3 + iw.x) * 0.018;
        transformed.y += sin(uT * 2.3 + iw.z * 0.4) * 0.03;
        #endif`,
      );
    };
    const geo = new THREE.PlaneGeometry(1, 1);
    const m = new THREE.InstancedMesh(geo, mat, mats.length);
    const col = new THREE.Color();
    mats.forEach((mx, i) => {
      m.setMatrixAt(i, mx);
      col.setRGB(0.82 + hash2(i, 5) * 0.34, 0.86 + hash2(i, 6) * 0.26, 0.74 + hash2(i, 7) * 0.3);
      m.setColorAt(i, col);
    });
    m.frustumCulled = false;
    m.castShadow = shadows;
    m.receiveShadow = true;
    if (shadows) m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
    return { mesh: m, uni };
  }, [mats, shadows]);
  uni.uT.value = t;
  return <primitive object={mesh} />;
};

export const Fruit: React.FC<{ items: { m: THREE.Matrix4; ripe: number }[] }> = ({ items }) => {
  const mesh = useMemo(() => {
    const geo = new THREE.SphereGeometry(0.075, 12, 9);
    // slightly apple-shaped: wider at the shoulder, dimple at the top
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) / 0.075;
      p.setXYZ(i, p.getX(i) * (1 + 0.08 * y), p.getY(i) * 0.92 - (y > 0.9 ? 0.012 : 0), p.getZ(i) * (1 + 0.08 * y));
    }
    geo.computeVertexNormals();
    const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 0.38 }), items.length);
    const col = new THREE.Color();
    items.forEach((it, i) => {
      m.setMatrixAt(i, it.m);
      col.set(it.ripe < 0.62 ? ["#c0281c", "#cf3a22", "#b8201c"][i % 3] : it.ripe < 0.86 ? "#d8742c" : "#b8c04a");
      m.setColorAt(i, col);
    });
    m.castShadow = true;
    m.receiveShadow = true;
    m.frustumCulled = false;
    return m;
  }, [items]);
  return <primitive object={mesh} />;
};

// ------------------------------------------------------------------ the orchard (rows behind the wall) + the limb over the wall
export const placeMat = (x: number, y: number, z: number, sc: number, ry: number) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(sc, sc, sc));

export const RealOrchard: React.FC<{ t: number; ripe?: number; rows?: number }> = ({ t, ripe = 0.85, rows = 5 }) => {
  const bark = usePBR("bark_brown_02", [1, 1]);
  const trees = useMemo(() => [makeTree(1, 360, 30), makeTree(2, 330, 26), makeTree(3, 380, 34)], []);
  const placed = useMemo(() => {
    const out: { x: number; z: number; s: number; r: number; g: number; row: number }[] = [];
    for (let row = 0; row < rows; row++)
      for (let k = 0; k < 17; k++) {
        const x = -46 + k * 5.4 + (row % 2) * 2.7 + (hash2(row, k) - 0.5) * 1.1;
        if (x > 40) continue;
        out.push({ x, z: -7 - row * 5 + (hash2(k, row + 3) - 0.5) * 1.2, s: 0.95 + hash2(row + 5, k) * 0.3, r: hash2(k, row + 9) * 6, g: (row * 7 + k) % 3, row });
      }
    return out;
  }, [rows]);
  const { cardMats, fruit } = useMemo(() => {
    const cardMats: THREE.Matrix4[] = [];
    const fruit: { m: THREE.Matrix4; ripe: number }[] = [];
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    placed.forEach((pl, ti) => {
      const tr = trees[pl.g];
      const keep = pl.row < 2 ? 1 : pl.row < 4 ? 0.6 : 0.4;
      const cos = Math.cos(pl.r);
      const sin = Math.sin(pl.r);
      tr.cards.forEach((c, i) => {
        if (hash2(ti, i) > keep) return;
        const x = pl.x + (c[0] * cos + c[2] * sin) * pl.s;
        const z = pl.z + (-c[0] * sin + c[2] * cos) * pl.s;
        e.set((hash2(ti, i + 1) - 0.5) * 2.4, hash2(ti, i + 2) * 6.28, (hash2(ti, i + 3) - 0.5) * 2.4);
        q.setFromEuler(e);
        const sc = (0.62 + hash2(ti, i + 4) * 0.5) * pl.s * (pl.row < 2 ? 1 : 1.25);
        cardMats.push(new THREE.Matrix4().compose(new THREE.Vector3(x, c[1] * pl.s, z), q, new THREE.Vector3(sc, sc, sc)));
      });
      if (pl.row < 3)
        tr.apples.forEach((a, i) => {
          const x = pl.x + (a.p[0] * cos + a.p[2] * sin) * pl.s;
          const z = pl.z + (-a.p[0] * sin + a.p[2] * cos) * pl.s;
          fruit.push({ m: placeMat(x, a.p[1] * pl.s, z, pl.s, i), ripe: a.ripe > ripe ? 0.95 : a.ripe * 0.8 });
        });
    });
    return { cardMats, fruit };
  }, [placed, trees, ripe]);
  if (!bark) return null;
  return (
    <>
      {placed.map((pl, i) => (
        <mesh key={i} geometry={trees[pl.g].wood} position={[pl.x, 0, pl.z]} scale={pl.s} rotation={[0, pl.r, 0]} castShadow receiveShadow>
          <meshStandardMaterial map={bark.map} normalMap={bark.normalMap} roughnessMap={bark.roughnessMap} color={new THREE.Color(1.35, 1.25, 1.1)} roughness={1} />
        </mesh>
      ))}
      <LeafCards mats={cardMats} t={t} />
      <Fruit items={fruit} />
      <RealLimb t={t} ripe={ripe} />
    </>
  );
};

/** The big limb that leans over the wall (apples hang at its tip on the lane side): the apple that falls to Thabit. */
export const RealLimb: React.FC<{ t: number; ripe?: number }> = ({ t, ripe = 0.9 }) => {
  const bark = usePBR("bark_brown_02", [1, 1]);
  const data = useMemo(() => {
    const main = makeTree(99, 520, 0);
    const limbPts: V3[] = [[-1.15, 2.0, -5.6], [-1.1, 2.5, -4.8], [-0.85, 2.82, -3.7], [-0.5, 2.88, -2.6], [-0.15, 2.7, -1.55]];
    const limb = tube(limbPts, 0.17, 0.03, 8, 1.2);
    const twigs: THREE.BufferGeometry[] = [limb];
    const curve = new THREE.CatmullRomCurve3(limbPts.map((p) => new THREE.Vector3(...p)));
    const cards: THREE.Matrix4[] = [];
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const mx = (x: number, y: number, z: number, s: number, i: number) => {
      e.set((hash2(i, 91) - 0.5) * 2.4, hash2(i, 92) * 6.28, (hash2(i, 93) - 0.5) * 2.4);
      q.setFromEuler(e);
      return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(s, s, s));
    };
    for (let i = 0; i < 150; i++) {
      const s = 0.12 + 0.88 * hash2(i, 7);
      const p = curve.getPoint(s);
      const off = 0.55 * (1 - s * 0.4);
      cards.push(mx(p.x + (hash2(i, 8) - 0.5) * off * 2, p.y + (hash2(i, 9) - 0.35) * off * 1.6, p.z + (hash2(i, 10) - 0.5) * off * 2, 0.5 + hash2(i, 11) * 0.4, i));
    }
    // short twigs where the apples hang (like the old limb: x -0.9..0, z -3.6..-1.9)
    const fruit: { m: THREE.Matrix4; ripe: number }[] = [];
    for (let i = 0; i < 8; i++) {
      const k = hash2(i, 12);
      const x = -0.95 + k * 0.95;
      const z = -3.6 + k * 1.7;
      const p = curve.getPoint(0.45 + k * 0.5);
      twigs.push(tube([[p.x, p.y - 0.04, p.z], [x, 2.74 - k * 0.1, z]], 0.012, 0.008, 4, 1));
      fruit.push({ m: placeMat(x, 2.58 - k * 0.1 - (i % 3) * 0.07, z, 1.35, i), ripe: hash2(i, 13) < ripe ? 0.3 : 0.95 });
    }
    return { main, wood: mergeGeometries(twigs, false)!, cards, fruit };
  }, [ripe]);
  const mainCards = useMemo(() => {
    const out: THREE.Matrix4[] = [];
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    data.main.cards.forEach((c, i) => {
      e.set((hash2(i, 31) - 0.5) * 2.4, hash2(i, 32) * 6.28, (hash2(i, 33) - 0.5) * 2.4);
      q.setFromEuler(e);
      const sc = 0.7 + hash2(i, 34) * 0.5;
      out.push(new THREE.Matrix4().compose(new THREE.Vector3(-1.2 + c[0] * 1.15, c[1] * 1.15, -5.6 + c[2] * 1.15), q, new THREE.Vector3(sc, sc, sc)));
    });
    return out.concat(data.cards);
  }, [data]);
  if (!bark) return null;
  const mat = <meshStandardMaterial map={bark.map} normalMap={bark.normalMap} roughnessMap={bark.roughnessMap} color={new THREE.Color(1.35, 1.25, 1.1)} roughness={1} />;
  return (
    <group rotation={[0, 0, Math.sin(t * 1.3) * 0.003]}>
      <mesh geometry={data.main.wood} position={[-1.2, 0, -5.6]} scale={1.15} castShadow receiveShadow>
        {mat}
      </mesh>
      <mesh geometry={data.wood} castShadow receiveShadow>
        {mat}
      </mesh>
      <LeafCards mats={mainCards} t={t} />
      <Fruit items={data.fruit} />
    </group>
  );
};

// ------------------------------------------------------------------ rubble stone wall (real stone photo, irregular top)
export const RealStoneWall: React.FC<{ x0: number; x1: number; z: number; h?: number }> = ({ x0, x1, z, h = SEB.WALL_H }) => {
  const stone = usePBR("rock_wall", [1, 1]);
  const geo = useMemo(() => {
    const L = x1 - x0;
    const T = 0.62;
    const parts: THREE.BufferGeometry[] = [];
    const body = new THREE.BoxGeometry(L, h, T);
    const sc = 1 / 2.4; // one texture tile = 2.4 m
    const uv = body.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (L * sc), uv.getY(i) * (h * sc));
    body.translate((x0 + x1) / 2, h / 2, z);
    parts.push(body);
    // cap stones and bulging stones: boxes whose uv is shifted so no two show the same piece of the photo
    const box = (w: number, hh: number, d: number, x: number, y: number, zz: number, ry: number, seed: number) => {
      const b = new THREE.BoxGeometry(w, hh, d);
      const u = b.attributes.uv;
      const ox = hash2(seed, 1);
      const oy = hash2(seed, 2);
      for (let i = 0; i < u.count; i++) u.setXY(i, ox + u.getX(i) * w * sc * 1.4, oy + u.getY(i) * hh * sc * 1.4);
      b.rotateY(ry);
      b.translate(x, y, zz);
      return b;
    };
    let x = x0;
    for (let i = 0; x < x1; i++) {
      const w = 0.5 + hash2(i, 70) * 0.55;
      parts.push(box(w - 0.04, 0.17 + hash2(i, 73) * 0.07, 0.72, x + w / 2, h + 0.06, z, (hash2(i, 72) - 0.5) * 0.06, i));
      x += w;
    }
    for (let i = 0; i < Math.floor(L * 1.6); i++) {
      const bx = x0 + hash2(i, 80) * L;
      const by = 0.12 + hash2(i, 81) * (h - 0.2);
      const side = hash2(i, 82) < 0.5 ? -1 : 1;
      parts.push(box(0.26 + hash2(i, 83) * 0.3, 0.14 + hash2(i, 84) * 0.12, 0.1, bx, by, z + side * (T / 2 + 0.01), (hash2(i, 85) - 0.5) * 0.12, 200 + i));
    }
    return mergeGeometries(parts, false)!;
  }, [x0, x1, z, h]);
  if (!stone) return null;
  return (
    <mesh geometry={geo} castShadow receiveShadow>
      <meshStandardMaterial map={stone.map} normalMap={stone.normalMap} normalScale={new THREE.Vector2(1.6, 1.6)} roughnessMap={stone.roughnessMap} color={new THREE.Color(1.2, 1.12, 1.02)} roughness={1} />
    </mesh>
  );
};

// ------------------------------------------------------------------ ground: grass photo + dirt lane + grass blades + stones + wildflowers
const laneFade = () => {
  const cv = document.createElement("canvas");
  cv.width = 4;
  cv.height = 64;
  const c = cv.getContext("2d")!;
  const g = c.createLinearGradient(0, 0, 0, 64);
  g.addColorStop(0, "#000");
  g.addColorStop(0.22, "#fff");
  g.addColorStop(0.78, "#fff");
  g.addColorStop(1, "#000");
  c.fillStyle = g;
  c.fillRect(0, 0, 4, 64);
  return new THREE.CanvasTexture(cv);
};

const Flowers: React.FC = () => {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.045, 0), new THREE.MeshStandardMaterial({ roughness: 0.7 }), 220);
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    for (let i = 0; i < 220; i++) {
      const x = -60 + hash2(i, 31) * 130;
      const z = 2.6 + hash2(i, 32) * 14;
      o.position.set(x, 0.26 + hash2(i, 33) * 0.12, z);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      c.set(["#f6ecd0", "#f0c040", "#e07a8a"][i % 3]);
      m.setColorAt(i, c);
    }
    return m;
  }, []);
  return <primitive object={mesh} />;
};

export const RealSebGround: React.FC<{ t: number }> = ({ t }) => {
  const grass = usePBR("leafy_grass", [900 / 3.2, 700 / 3.2]);
  const lane = usePBR("sand_01", [300 / 2.6, 4 / 2.6]);
  const fade = useMemo(laneFade, []);
  const tufts = useMemo(() => scatterPoints(1700, [-70, 70, 2.2, 22], (x) => x > 60 && x < 92, 3), []);
  const wallTufts = useMemo(() => scatterPoints(420, [-60, 60, -2.9, -2.2], undefined, 8), []);
  const laneTufts = useMemo(() => scatterPoints(260, [-60, 70, -1.85, -1.45], undefined, 12).concat(scatterPoints(160, [-60, 70, 2.0, 2.3], undefined, 14)), []);
  if (!grass || !lane) return null;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[40, -0.01, -20]} receiveShadow>
        <planeGeometry args={[900, 700]} />
        <meshStandardMaterial map={grass.map} normalMap={grass.normalMap} normalScale={new THREE.Vector2(1.2, 1.2)} roughnessMap={grass.roughnessMap} color={new THREE.Color(1.15, 1.12, 0.9)} roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[50, 0.012, 0.4]} receiveShadow>
        <planeGeometry args={[300, 4]} />
        <meshStandardMaterial map={lane.map} normalMap={lane.normalMap} normalScale={new THREE.Vector2(1.5, 1.5)} roughnessMap={lane.roughnessMap} color={new THREE.Color(1.5, 1.34, 1.1)} roughness={1} alphaMap={fade} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-1} />
      </mesh>
      <Blades pts={tufts} t={t} base="#4c6a22" tip="#a9bd55" w={0.035} wind={0.9} seed={5} />
      <Blades pts={wallTufts} t={t} base="#486622" tip="#9fb64e" w={0.04} wind={0.8} seed={6} />
      <Blades pts={laneTufts} t={t} base="#6d7a34" tip="#c3c070" w={0.03} wind={0.8} seed={7} />
      <Stones n={140} box={[-60, 70, -2.0, 6]} />
      <Flowers />
    </group>
  );
};
