// Akhaada3D: hybrid-3D sets for pehelwan-jo-jaan-boojh-kar-haara (Junaid Baghdadi lets a frail hungry Sayyid win).
// New look (LOOKS-LOG), three places:
//  - Akhaada: Baghdad's royal wrestling ground in bright MIDDAY sun: a round red-earth pit with a whitewashed rim,
//    four tiers of brick treads with turquoise-tile risers all round it full of a seated crowd (instanced figures that
//    stand up and bounce on `up`/`cheer`), a stair cut on the east side, the khalifa's saffron canopy on the top tier to
//    the north, a prize table at the pit edge (coin bag + folded robe), pigeons, sun beams and dust motes, a big slow
//    dust cloud in the pit (`dust`), and beyond the back wall Baghdad: flat roofs, domes, minarets and the Tigris to the
//    north. `eve` 0..1 turns the midday into a gold evening for the crane-up.
//  - Ghar: a glimpse inside a poor house: bare mud walls, a cold hearth with an EMPTY pot, a rolled mat, one beam of
//    light from the door (the children are 2D puppets).
// Driven by t (seconds) and plain numbers only; no Math.random. Nothing depicts Allah, angels or a Prophet.

import React, { useMemo } from "react";
import * as THREE from "three";
import { canvasTex, hash2, type V3 } from "./World3D";
import { Atmosphere, Dust3D, Flock3D, Shafts3D, mixLight, type Light } from "./Feel3D";

const H = (i: number, k = 0) => hash2(i * 1.37 + k * 7.13, k * 3.31 + i * 0.71);
const ss = (a: number, b: number, x: number) => {
  const k = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

// ------------------------------------------------------------------ textures
const baseCache: Record<string, THREE.Texture> = {};
const texCache: Record<string, THREE.Texture> = {};
const tex = (key: string, rep: [number, number], make: () => THREE.Texture) => {
  const base = (baseCache[key] ??= make());
  const k = `${key}:${rep[0].toFixed(2)}x${rep[1].toFixed(2)}`;
  if (!texCache[k]) {
    const t = base.clone();
    t.repeat.set(rep[0], rep[1]);
    t.needsUpdate = true;
    texCache[k] = t;
  }
  return texCache[k];
};
const earthTex = () =>
  canvasTex(512, 512, (c) => {
    c.fillStyle = "#b8573a";
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4200; i++) {
      const l = hash2(i, 1) > 0.55;
      c.fillStyle = l ? `rgba(236,150,104,${0.12 + hash2(i, 2) * 0.2})` : `rgba(90,34,20,${0.08 + hash2(i, 3) * 0.14})`;
      c.fillRect(hash2(i, 4) * 512, hash2(i, 5) * 512, 1 + hash2(i, 6) * 6, 1 + hash2(i, 7) * 3);
    }
    // raked, scuffed rings and footprints
    c.strokeStyle = "rgba(120,46,26,0.18)";
    for (let i = 0; i < 40; i++) {
      c.lineWidth = 1 + hash2(i, 8) * 3;
      c.beginPath();
      c.arc(256, 256, 20 + i * 6 + hash2(i, 9) * 4, hash2(i, 10) * 6, hash2(i, 10) * 6 + 1 + hash2(i, 11) * 2);
      c.stroke();
    }
  });
const brickTex = () =>
  canvasTex(256, 128, (c) => {
    c.fillStyle = "#c89a6a";
    c.fillRect(0, 0, 256, 128);
    for (let y = 0; y < 128; y += 16)
      for (let x = (y / 16) % 2 ? -16 : 0; x < 256; x += 32) {
        const k = hash2(x, y);
        c.fillStyle = `rgb(${200 + k * 30},${150 + k * 24},${100 + k * 20})`;
        c.fillRect(x + 1, y + 1, 30, 14);
      }
    for (let i = 0; i < 500; i++) {
      c.fillStyle = `rgba(${hash2(i, 12) > 0.5 ? "255,236,200" : "90,60,40"},${0.05 + hash2(i, 13) * 0.1})`;
      c.fillRect(hash2(i, 14) * 256, hash2(i, 15) * 128, 1 + hash2(i, 16) * 4, 1 + hash2(i, 17) * 2);
    }
  });
const tileTex = () =>
  canvasTex(256, 64, (c) => {
    c.fillStyle = "#1f8f9a";
    c.fillRect(0, 0, 256, 64);
    for (let x = 0; x < 256; x += 32) {
      c.fillStyle = "#e8f4f0";
      c.beginPath();
      c.moveTo(x + 16, 8);
      c.lineTo(x + 28, 32);
      c.lineTo(x + 16, 56);
      c.lineTo(x + 4, 32);
      c.closePath();
      c.fill();
      c.fillStyle = "#1a4f8a";
      c.beginPath();
      c.arc(x + 16, 32, 7, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = "#f2c24a";
      c.beginPath();
      c.arc(x + 16, 32, 2.5, 0, Math.PI * 2);
      c.fill();
    }
    c.fillStyle = "#0e5a62";
    c.fillRect(0, 0, 256, 4);
    c.fillRect(0, 60, 256, 4);
  });
const mudTex = () =>
  canvasTex(256, 256, (c) => {
    c.fillStyle = "#8a6a4e";
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 30; i++) {
      c.fillStyle = `rgba(${hash2(i, 21) > 0.5 ? "170,134,100" : "70,50,36"},${0.25 + hash2(i, 22) * 0.3})`;
      c.beginPath();
      c.ellipse(hash2(i, 23) * 256, hash2(i, 24) * 256, 14 + hash2(i, 25) * 40, 10 + hash2(i, 26) * 24, hash2(i, 27) * 3, 0, Math.PI * 2);
      c.fill();
    }
    for (let i = 0; i < 1000; i++) {
      c.fillStyle = `rgba(${hash2(i, 28) > 0.5 ? "220,190,150" : "40,28,20"},${0.05 + hash2(i, 29) * 0.1})`;
      c.fillRect(hash2(i, 30) * 256, hash2(i, 31) * 256, 1 + hash2(i, 32) * 4, 1 + hash2(i, 33) * 2);
    }
  });

// ------------------------------------------------------------------ primitives
type M = { c: string; r?: number; map?: THREE.Texture; e?: string; ei?: number; side?: THREE.Side };
const mat = (m: M) => <meshStandardMaterial color={m.c} roughness={m.r ?? 0.92} map={m.map} emissive={m.e ?? "#000000"} emissiveIntensity={m.e ? (m.ei ?? 1) : 0} side={m.side ?? THREE.FrontSide} />;
const Box: React.FC<{ p: V3; s: V3; rot?: V3; m: M; shadow?: boolean }> = ({ p, s, rot, m, shadow = true }) => (
  <mesh position={p} scale={s} rotation={rot} castShadow={shadow} receiveShadow>
    <boxGeometry args={[1, 1, 1]} />
    {mat(m)}
  </mesh>
);
const Cyl: React.FC<{ p: V3; r: number; r2?: number; h: number; c: string; rot?: V3; seg?: number; map?: THREE.Texture }> = ({ p, r, r2, h, c, rot, seg = 12, map }) => (
  <mesh position={p} rotation={rot} castShadow receiveShadow>
    <cylinderGeometry args={[r, r2 ?? r, h, seg]} />
    <meshStandardMaterial color={c} roughness={0.9} map={map} />
  </mesh>
);
const Dome: React.FC<{ p: V3; r: number; c: string }> = ({ p, r, c }) => (
  <mesh position={p} castShadow={false}>
    <sphereGeometry args={[r, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
    <meshStandardMaterial color={c} roughness={0.5} />
  </mesh>
);

// ------------------------------------------------------------------ light presets (new: hot turquoise midday, gold evening)
export const MIDDAY: Light = { top: "#1a64c8", mid: "#78c2ee", low: "#f6e4c0", sun: [0.42, 0.86, 0.3], sunCol: "#fff2d8", sunI: 3.1, amb: "#d6dcea", ambI: 0.95, fog: "#ecdab8", near: 70, far: 760, stars: 0 };
export const EVENING: Light = { top: "#3a56a8", mid: "#f2a86a", low: "#ffdca8", sun: [-0.85, 0.24, 0.35], sunCol: "#ffc884", sunI: 2.6, amb: "#d0b09c", ambI: 0.95, fog: "#f2c08c", near: 90, far: 900, stars: 0 };

// ------------------------------------------------------------------ the ground's layout
export const AKHAADA = {
  PIT_R: 5.4,
  STEP: 1.1, // tread depth
  RISE: 0.45, // riser height
  TIERS: 4,
  BACK_R: 9.9,
  GAP: 0.17, // half-angle of the stair cut on the east (+x)
  CANOPY: [0, 1.8, -9.0] as V3, // the khalifa's seat on the top tier (north)
  TABLE: [-3.2, 0, -3.9] as V3, // the prize table at the pit edge
  BAG: [-3.2, 0.72, -3.9] as V3,
};
/** height of the stair/tier tread at radius r (the step under the feet) */
export const stairY = (r: number) => Math.max(0, Math.min(AKHAADA.TIERS, Math.ceil((r - AKHAADA.PIT_R) / AKHAADA.STEP - 0.04))) * AKHAADA.RISE;
/** a seat on tier i (0 = lowest) at angle a (radians; 0 = +x east, PI/2 = north -z) */
export const seatAt = (i: number, a: number, inset = 0.55): V3 => {
  const r = AKHAADA.PIT_R + i * AKHAADA.STEP + inset;
  return [Math.cos(a) * r, (i + 1) * AKHAADA.RISE, -Math.sin(a) * r];
};

// ------------------------------------------------------------------ crowd (instanced seated people)
type Folk = { p: V3; a: number; robe: THREE.Color; cap: THREE.Color; skin: THREE.Color; ph: number; h: number; capOn: boolean };
const ROBES = ["#f4ead6", "#e8d8b0", "#2f6a8a", "#b8472f", "#5a7a3a", "#d9a63a", "#6a4a7a", "#e8e2d0", "#3a4f86", "#a8553a", "#f0f0e8", "#7a8a96"];
const CAPS = ["#ffffff", "#f2ece0", "#e8c77a", "#a8382e", "#2a3a5a", "#f6f2e8", "#3a5a4a", "#e8e0cc"];
const SKINS = ["#e8b48a", "#d99a66", "#c48a5a", "#a8703f", "#8a5a34", "#e2a774"];
const buildFolk = (): Folk[] => {
  const out: Folk[] = [];
  let n = 0;
  for (let i = 0; i < AKHAADA.TIERS; i++) {
    const r = AKHAADA.PIT_R + i * AKHAADA.STEP + 0.55;
    const count = Math.floor((Math.PI * 2 * r) / 0.52);
    for (let j = 0; j < count; j++) {
      const a = (j / count) * Math.PI * 2 + H(j, i) * 0.05;
      n++;
      const gapA = Math.atan2(Math.sin(a), Math.cos(a));
      if (Math.abs(gapA) < AKHAADA.GAP + 0.12) continue; // the stair
      const north = Math.abs(gapA - Math.PI / 2);
      if (i >= 2 && north < 0.38) continue; // the canopy
      if (i === 0 && gapA > 1.97 && gapA < 3.16) continue; // the prize table's gap and the 2D front row (seats 2.45..3.08)
      if (H(n, 41) < 0.06) continue; // a few empty places
      const rr = r + (H(n, 42) - 0.5) * 0.18;
      out.push({
        p: [Math.cos(a) * rr, (i + 1) * AKHAADA.RISE, -Math.sin(a) * rr],
        a,
        robe: new THREE.Color(ROBES[Math.floor(H(n, 43) * ROBES.length)]),
        cap: new THREE.Color(CAPS[Math.floor(H(n, 44) * CAPS.length)]),
        skin: new THREE.Color(SKINS[Math.floor(H(n, 45) * SKINS.length)]),
        ph: H(n, 46) * 6.28,
        h: 0.9 + H(n, 47) * 0.2,
        capOn: H(n, 48) > 0.2,
      });
    }
  }
  return out;
};
const BEARDS = ["#2a1c14", "#3a2a1e", "#6a6058", "#e8e4dc", "#4a3424"];
const SHAWLS = ["#f2ead8", "#c9b48a", "#8a3a2a", "#3a5a7a", "#6a7a4a", "#b88a3a", "#5a3a5a"];
const SASHES = ["#b5643c", "#7a2a2a", "#d9b25a", "#2a4a5a", "#4a3a2a"];
/** The crowd on the tiers, instanced but dressed (owner, 2026-12-16: "baaki ke darshak itne basic kyo hai, unko bhi detailing do"):
 *  neck, face (eyes, nose, beard), headwear by type (cap, wrapped turban, bare hair), shawl over the shoulders, sash, sleeves and hands. */
const Crowd3D: React.FC<{ t: number; up: number; cheer: number }> = ({ t, up, cheer }) => {
  const folk = useMemo(buildFolk, []);
  const meshes = useMemo(() => {
    const n = folk.length;
    const mk = (g: THREE.BufferGeometry, count = n, rough = 0.9) => new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: rough }), count);
    const m = {
      body: mk(new THREE.CylinderGeometry(0.12, 0.23, 1, 12), n, 0.95),
      hem: mk(new THREE.CylinderGeometry(0.235, 0.24, 0.05, 12)),
      sash: mk(new THREE.CylinderGeometry(0.165, 0.175, 0.06, 12)),
      shawl: mk(new THREE.CylinderGeometry(0.1, 0.2, 0.2, 12)),
      neck: mk(new THREE.CylinderGeometry(0.045, 0.05, 0.09, 8), n, 0.8),
      head: mk(new THREE.SphereGeometry(0.1, 14, 10), n, 0.8),
      cap: mk(new THREE.SphereGeometry(0.108, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2)),
      wrap: mk(new THREE.TorusGeometry(0.095, 0.035, 8, 16)),
      beard: mk(new THREE.SphereGeometry(0.065, 10, 8, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55)),
      eye: mk(new THREE.SphereGeometry(0.014, 6, 5), n * 2, 0.4),
      nose: mk(new THREE.SphereGeometry(0.018, 6, 5), n, 0.8),
      arm: mk(new THREE.CylinderGeometry(0.038, 0.048, 0.44, 8), n * 2, 0.95),
      hand: mk(new THREE.SphereGeometry(0.035, 8, 6), n * 2, 0.8),
    };
    const dark = new THREE.Color("#1a120c");
    folk.forEach((f, i) => {
      const shawl = new THREE.Color(SHAWLS[Math.floor(H(i, 71) * SHAWLS.length)]);
      const sash = new THREE.Color(SASHES[Math.floor(H(i, 72) * SASHES.length)]);
      const beard = new THREE.Color(BEARDS[Math.floor(H(i, 73) * BEARDS.length)]);
      m.body.setColorAt(i, f.robe);
      m.hem.setColorAt(i, f.robe.clone().multiplyScalar(0.78));
      m.sash.setColorAt(i, sash);
      m.shawl.setColorAt(i, H(i, 74) < 0.55 ? shawl : f.robe.clone().multiplyScalar(0.88));
      m.neck.setColorAt(i, f.skin.clone().multiplyScalar(0.86));
      m.head.setColorAt(i, f.skin);
      m.nose.setColorAt(i, f.skin.clone().multiplyScalar(0.82));
      m.cap.setColorAt(i, f.capOn ? f.cap : beard.clone().multiplyScalar(0.7));
      m.wrap.setColorAt(i, f.cap.clone().lerp(new THREE.Color("#ffffff"), 0.3));
      m.beard.setColorAt(i, beard);
      for (const k of [0, 1]) {
        m.eye.setColorAt(i * 2 + k, dark);
        m.arm.setColorAt(i * 2 + k, f.robe.clone().multiplyScalar(0.92));
        m.hand.setColorAt(i * 2 + k, f.skin);
      }
    });
    for (const x of Object.values(m)) {
      x.castShadow = true;
      x.receiveShadow = true;
      x.frustumCulled = false;
    }
    return m;
  }, [folk]);
  const o = useMemo(() => new THREE.Object3D(), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  const hide = useMemo(() => new THREE.Matrix4().makeScale(0, 0, 0), []);
  folk.forEach((f, i) => {
    const myUp = ss(H(i, 51) * 0.4, H(i, 51) * 0.4 + 0.6, up);
    const bob = cheer * Math.max(0, Math.sin(t * (7 + H(i, 52) * 4) + f.ph)) * 0.09;
    const sway = Math.sin(t * 0.9 + f.ph) * 0.03;
    const bh = (0.58 + myUp * 0.6) * f.h;
    const y0 = f.p[1] + bob;
    const rotY = Math.PI / 2 - f.a + Math.PI; // face the pit centre
    const fw: V3 = [-Math.cos(f.a), 0, Math.sin(f.a)]; // towards the pit
    const sd: V3 = [Math.sin(f.a), 0, Math.cos(f.a)];
    const at = (mesh: THREE.InstancedMesh, idx: number, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, rx = 0) => {
      o.position.set(x, y, z);
      o.rotation.set(rx, rotY, sway);
      o.scale.set(sx, sy, sz);
      o.updateMatrix();
      mesh.setMatrixAt(idx, o.matrix);
    };
    const [px, , pz] = f.p;
    at(meshes.body, i, px, y0 + bh / 2, pz, 1, bh, 1);
    at(meshes.hem, i, px, y0 + 0.03, pz);
    at(meshes.sash, i, px, y0 + bh * 0.52, pz);
    at(meshes.shawl, i, px, y0 + bh - 0.07, pz);
    at(meshes.neck, i, px, y0 + bh + 0.03, pz);
    const hy = y0 + bh + 0.15;
    at(meshes.head, i, px, hy, pz, 1, 1.08, 1);
    const kind = H(i, 75); // headwear: cap / wrapped turban / bare
    if (kind < 0.45 && f.capOn) at(meshes.cap, i, px, hy + 0.035, pz);
    else if (kind < 0.8 && f.capOn) {
      at(meshes.cap, i, px, hy + 0.05, pz, 1.02, 1.1, 1.02);
      o.position.set(px, hy + 0.045, pz);
      o.rotation.set(Math.PI / 2, 0, 0);
      o.scale.set(1.05, 1.05, 1.15);
      o.updateMatrix();
      meshes.wrap.setMatrixAt(i, o.matrix);
    } else at(meshes.cap, i, px, hy + 0.025, pz, 0.98, 0.7, 0.98); // hair
    if (!(kind >= 0.45 && kind < 0.8 && f.capOn)) meshes.wrap.setMatrixAt(i, hide);
    // face, towards the pit
    for (const k of [0, 1]) {
      const s = k ? 1 : -1;
      at(meshes.eye, i * 2 + k, px + fw[0] * 0.088 + sd[0] * 0.036 * s, hy + 0.018, pz + fw[2] * 0.088 + sd[2] * 0.036 * s);
    }
    at(meshes.nose, i, px + fw[0] * 0.1, hy - 0.01, pz + fw[2] * 0.1);
    if (H(i, 76) < 0.55) at(meshes.beard, i, px + fw[0] * 0.045, hy - 0.035, pz + fw[2] * 0.045, 1.1, 1, 1.1);
    else meshes.beard.setMatrixAt(i, hide);
    // arms: down at the sides, thrown up on a cheer; a hand at the end of each sleeve
    const raise = cheer * ss(0.2, 0.9, H(i, 53)) * (0.7 + 0.3 * Math.sin(t * 6 + f.ph));
    for (const s of [-1, 1]) {
      const ox = sd[0] * 0.19 * s, oz = sd[2] * 0.19 * s;
      const ang = raise * 2.6;
      o.position.set(px + ox, y0 + bh * 0.82 - 0.2 * Math.cos(ang), pz + oz);
      o.rotation.set(0, rotY, s * ang * 0.85 + s * 0.08);
      o.scale.set(1, 1, 1);
      o.updateMatrix();
      const j = i * 2 + (s > 0 ? 1 : 0);
      meshes.arm.setMatrixAt(j, o.matrix);
      v.set(0, -0.25, 0).applyMatrix4(o.matrix);
      o.position.copy(v);
      o.updateMatrix();
      meshes.hand.setMatrixAt(j, o.matrix);
    }
  });
  for (const m of Object.values(meshes)) m.instanceMatrix.needsUpdate = true;
  return (
    <>
      {Object.values(meshes).map((m, i) => (
        <primitive key={i} object={m} />
      ))}
    </>
  );
};

// ------------------------------------------------------------------ the big slow dust cloud (soft spheres that swell and thin)
const DustCloud: React.FC<{ c: V3; k: number; t: number }> = ({ c, k, t }) => {
  if (k <= 0.001) return null;
  return (
    <>
      {Array.from({ length: 60 }, (_, i) => {
        const a = H(i, 61) * Math.PI * 2;
        const spread = (0.3 + H(i, 62) * 1.6) * ss(0, 0.6, k) + k * 0.5;
        const rise = (0.2 + H(i, 63) * 1.5) * ss(0, 0.8, k);
        const r = (0.35 + H(i, 64) * 0.55) * (0.5 + k * 1.3);
        const op = (0.3 - H(i, 65) * 0.12) * ss(0, 0.12, k) * (1 - ss(0.6, 1, k));
        return (
          <mesh key={i} position={[c[0] + Math.cos(a) * spread + Math.sin(t * 0.4 + i) * 0.05, c[1] + 0.25 + rise, c[2] + Math.sin(a) * spread * 0.8]}>
            <sphereGeometry args={[r, 14, 10]} />
            <meshBasicMaterial color={i % 3 ? "#e8b088" : "#f6d0a8"} transparent opacity={op} depthWrite={false} />
          </mesh>
        );
      })}
    </>
  );
};

// ------------------------------------------------------------------ the khalifa's canopy
const Canopy: React.FC<{ at: V3; t: number }> = ({ at, t }) => {
  const flap = Math.sin(t * 1.7) * 0.03;
  return (
    <group position={at}>
      <Box p={[0, 0.12, -0.2]} s={[3.4, 0.24, 2.2]} m={{ c: "#e8dcc4" }} />
      <Box p={[0, 0.25, -0.3]} s={[3.0, 0.04, 1.8]} m={{ c: "#8a1f2a" }} />
      {[
        [-1.6, -1.2],
        [1.6, -1.2],
        [-1.6, 0.8],
        [1.6, 0.8],
      ].map(([x, z], i) => (
        <Cyl key={i} p={[x, 1.6, z]} r={0.06} h={3.0} c="#c8a050" />
      ))}
      <mesh position={[0, 3.12, -0.2]} rotation={[flap, 0, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.6, 0.06, 2.4]} />
        <meshStandardMaterial color="#f0902a" roughness={0.8} />
      </mesh>
      {/* scalloped saffron valance */}
      {Array.from({ length: 12 }, (_, i) => (
        <mesh key={i} position={[-1.65 + i * 0.3, 2.98, 1.0]} rotation={[flap * 2, 0, 0]}>
          <sphereGeometry args={[0.16, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
          <meshStandardMaterial color={i % 2 ? "#e07a1a" : "#f2b03a"} roughness={0.8} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {/* the seat: a gold-trimmed cushion and a bolster */}
      <Box p={[0, 0.42, -0.6]} s={[1.3, 0.3, 0.9]} m={{ c: "#2a4f8a" }} />
      <Box p={[0, 0.58, -0.62]} s={[1.34, 0.04, 0.94]} m={{ c: "#e8c04a", r: 0.4 }} />
      <Cyl p={[0, 0.72, -1.0]} r={0.16} h={1.2} c="#8a1f2a" rot={[0, 0, Math.PI / 2]} />
      {/* two banners */}
      {[-1.9, 1.9].map((x, i) => (
        <group key={i}>
          <Cyl p={[x, 2.2, 0.9]} r={0.035} h={4.4} c="#d8c090" />
          <mesh position={[x + 0.32, 3.8, 0.9]} rotation={[0, Math.sin(t * 2 + i) * 0.2, 0]}>
            <planeGeometry args={[0.6, 0.9]} />
            <meshStandardMaterial color={i ? "#1f8f9a" : "#f0902a"} side={THREE.DoubleSide} roughness={0.8} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

// ------------------------------------------------------------------ Baghdad beyond the wall, the Tigris to the north
const City: React.FC = () => (
  <group>
    {Array.from({ length: 90 }, (_, i) => {
      const a = H(i, 71) * Math.PI * 2;
      const r = 16 + H(i, 72) * 46;
      const x = Math.cos(a) * r;
      const z = -Math.sin(a) * r;
      if (z < -40) return null; // the river bank
      const h = 2.6 + H(i, 73) * 4;
      const w = 3 + H(i, 74) * 4;
      return <Box key={i} p={[x, h / 2, z]} s={[w, h, 3 + H(i, 75) * 4]} m={{ c: H(i, 76) > 0.5 ? "#e8cfae" : "#d6b48e" }} shadow={false} />;
    })}
    {/* the big mosque by the river: dome + two minarets */}
    <Box p={[-8, 4, -34]} s={[16, 8, 10]} m={{ c: "#efe0c8" }} shadow={false} />
    <Dome p={[-8, 8, -34]} r={5} c="#2a8a9a" />
    <Dome p={[-14, 8, -34]} r={2} c="#2a8a9a" />
    <Dome p={[-2, 8, -34]} r={2} c="#2a8a9a" />
    {[-18, 2].map((x, i) => (
      <group key={i} position={[x, 0, -36]}>
        <Cyl p={[0, 9, 0]} r={0.7} r2={0.95} h={18} c="#f2e2cc" />
        <Cyl p={[0, 18.4, 0]} r={1.1} h={0.6} c="#e0caa8" />
        <mesh position={[0, 19.6, 0]}>
          <coneGeometry args={[0.7, 2, 10]} />
          <meshStandardMaterial color="#2a8a9a" roughness={0.5} />
        </mesh>
      </group>
    ))}
    {Array.from({ length: 6 }, (_, i) => (
      <Dome key={"d" + i} p={[18 + i * 9 + H(i, 77) * 3, 4.5 + H(i, 78) * 2, -20 - H(i, 79) * 16]} r={2.2 + H(i, 80) * 1.4} c={i % 2 ? "#f2e6d2" : "#c8a060"} />
    ))}
    {/* the Tigris: a wide band of water with palms on both banks */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, -58]}>
      <planeGeometry args={[600, 30]} />
      <meshStandardMaterial color="#3a8aa8" roughness={0.15} metalness={0.3} />
    </mesh>
    {Array.from({ length: 34 }, (_, i) => {
      const x = (i - 17) * 9 + H(i, 81) * 5;
      const z = i % 2 ? -42 : -75;
      const h = 6 + H(i, 82) * 4;
      return (
        <group key={"p" + i} position={[x, 0, z]}>
          <Cyl p={[0, h / 2, 0]} r={0.2} r2={0.3} h={h} c="#7a5a3a" rot={[0, 0, (H(i, 83) - 0.5) * 0.2]} />
          {Array.from({ length: 7 }, (_, j) => (
            <mesh key={j} position={[0, h, 0]} rotation={[0.9, (j / 7) * Math.PI * 2, 0]}>
              <coneGeometry args={[0.35, 3.2, 4]} />
              <meshStandardMaterial color="#3a6a2a" roughness={0.9} />
            </mesh>
          ))}
        </group>
      );
    })}
    {/* far bank and hills */}
    {Array.from({ length: 7 }, (_, i) => (
      <mesh key={"h" + i} position={[(i - 3) * 70 + H(i, 84) * 20, 0, -170 - H(i, 85) * 40]} scale={[50 + H(i, 86) * 30, 14 + H(i, 87) * 12, 30]}>
        <sphereGeometry args={[1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#c8a080" roughness={1} />
      </mesh>
    ))}
  </group>
);

/**
 * The akhaada. `up` 0..1 the crowd on its feet, `cheer` 0..1 arms up and bouncing, `dust` 0..1 the slow dust cloud in
 * the pit centre, `bag` 1 = the coin bag still on the table, `eve` 0..1 midday to gold evening.
 */
export const Akhaada: React.FC<{ t: number; up?: number; cheer?: number; dust?: number; dustAt?: V3; bag?: number; eve?: number }> = ({ t, up = 0, cheer = 0, dust = 0, dustAt = [0, 0, 0], bag = 1, eve = 0 }) => {
  const A = AKHAADA;
  const L = eve > 0 ? mixLight(MIDDAY, EVENING, eve) : MIDDAY;
  const brick = { c: "#ffffff", map: tex("brick", [40, 1], brickTex), side: THREE.DoubleSide };
  const tile = { c: "#ffffff", map: tex("tile", [60, 1], tileTex), side: THREE.DoubleSide };
  const g = A.GAP;
  return (
    <group>
      <Atmosphere L={L} at={[0, 0, -1]} shadow={14} />
      {/* the sun disc for the evening crane */}
      {eve > 0.02 && (
        <mesh position={[-520, 120 - eve * 60, 200]}>
          <sphereGeometry args={[18, 24, 16]} />
          <meshBasicMaterial color={new THREE.Color("#ffd08a").multiplyScalar(1.4 + eve)} fog={false} toneMapped={false} transparent opacity={eve} />
        </mesh>
      )}
      {/* ground outside and the red pit */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[700, 700]} />
        <meshStandardMaterial color="#d8c0a0" roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} receiveShadow>
        <circleGeometry args={[A.PIT_R, 64]} />
        <meshStandardMaterial color="#ffffff" roughness={1} map={tex("earth", [2.5, 2.5], earthTex)} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <ringGeometry args={[A.PIT_R - 0.16, A.PIT_R, 64]} />
        <meshStandardMaterial color="#f4eee2" roughness={0.8} />
      </mesh>
      {/* tiers: turquoise-tile risers and brick treads, cut on the east for the stair */}
      {Array.from({ length: A.TIERS }, (_, i) => {
        const r0 = A.PIT_R + i * A.STEP;
        const y0 = i * A.RISE;
        return (
          <group key={i}>
            <mesh position={[0, y0 + A.RISE / 2, 0]} receiveShadow castShadow>
              <cylinderGeometry args={[r0, r0, A.RISE, 96, 1, true, Math.PI / 2 + g, Math.PI * 2 - 2 * g]} />
              {mat(tile)}
            </mesh>
            <mesh position={[0, y0 + A.RISE, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
              <ringGeometry args={[r0, r0 + A.STEP, 96, 1, g, Math.PI * 2 - 2 * g]} />
              {mat(brick)}
            </mesh>
          </group>
        );
      })}
      {/* the outer wall behind the top tier, with a coping */}
      <mesh position={[0, 1.6, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[A.BACK_R, A.BACK_R, 3.2, 96, 1, true, Math.PI / 2 + g, Math.PI * 2 - 2 * g]} />
        {mat({ c: "#ffffff", map: tex("brick", [60, 3], brickTex), side: THREE.DoubleSide })}
      </mesh>
      <mesh position={[0, 3.22, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[A.BACK_R - 0.05, A.BACK_R + 0.35, 96, 1, g, Math.PI * 2 - 2 * g]} />
        <meshStandardMaterial color="#1f8f9a" roughness={0.6} side={THREE.DoubleSide} />
      </mesh>
      {/* the stair on the east: four steps down into the pit, low walls either side */}
      {Array.from({ length: A.TIERS }, (_, i) => {
        const x0 = A.PIT_R + i * A.STEP;
        const h = (i + 1) * A.RISE - 0.006;
        return <Box key={"st" + i} p={[x0 + A.STEP / 2, h / 2, 0]} s={[A.STEP, h, 2.0]} m={{ c: "#ffffff", map: tex("brick", [1, 1], brickTex) }} />;
      })}
      <Box p={[A.BACK_R + 0.4, 1.6, 0]} s={[0.8, 3.2, 2.6]} m={{ c: "#ffffff", map: tex("brick", [1, 3], brickTex) }} />
      {/* a low parapet on the north side of the stair only (the south side stays open for the camera) */}
      <Box p={[(A.PIT_R + A.BACK_R) / 2 + 0.3, 0.55, -1.15]} s={[A.BACK_R - A.PIT_R + 0.4, 1.1, 0.24]} m={{ c: "#e8d4b4" }} />
      {/* the prize table: coin bag and a folded robe of honour */}
      <group position={A.TABLE}>
        <Box p={[0, 0.3, 0]} s={[1.3, 0.06, 0.7]} m={{ c: "#6a3a1e" }} />
        {[
          [-0.55, -0.28],
          [0.55, -0.28],
          [-0.55, 0.28],
          [0.55, 0.28],
        ].map(([x, z], i) => (
          <Cyl key={i} p={[x, 0.15, z]} r={0.04} h={0.3} c="#4a2a14" />
        ))}
        <Box p={[0, 0.34, 0]} s={[1.24, 0.02, 0.64]} m={{ c: "#8a1f2a" }} />
        <Box p={[0.32, 0.4, 0]} s={[0.5, 0.1, 0.42]} m={{ c: "#f2e8d0" }} />
        <Box p={[0.32, 0.46, 0]} s={[0.5, 0.02, 0.1]} m={{ c: "#e8c04a", r: 0.35 }} />
        {bag > 0.5 && (
          <group position={[-0.3, 0.36, 0]}>
            <mesh position={[0, 0.16, 0]} scale={[0.22, 0.2, 0.2]} castShadow>
              <sphereGeometry args={[1, 14, 10]} />
              <meshStandardMaterial color="#a8743a" roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.36, 0]}>
              <cylinderGeometry args={[0.05, 0.08, 0.08, 8]} />
              <meshStandardMaterial color="#e8c04a" roughness={0.4} metalness={0.4} />
            </mesh>
            {[0, 1, 2, 3].map((k) => (
              <mesh key={k} position={[0.2 + k * 0.07, 0.01, 0.12 - k * 0.05]} rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.035, 12]} />
                <meshStandardMaterial color="#f2c84a" roughness={0.3} metalness={0.6} />
              </mesh>
            ))}
          </group>
        )}
      </group>
      <Canopy at={A.CANOPY} t={t} />
      <Crowd3D t={t} up={up} cheer={cheer} />
      <City />
      <DustCloud c={dustAt} k={dust} t={t} />
      {/* sun beams and motes over the pit, pigeons wheeling */}
      <Shafts3D beams={[{ from: [9, 22, 6], to: [0.5, 0, 0], r: 3.2 }, { from: [14, 22, 2], to: [3, 0, -2.5], r: 2.2 }]} color="#fff0c8" opacity={0.045 * (1 - eve * 0.6)} />
      <Dust3D c={[0, 0, 0]} t={t} r={6} n={320} color={eve > 0.5 ? "#ffd090" : "#ffe8c0"} size={0.03} />
      <Flock3D c={[4, 15, -8]} t={t} n={22} spread={10} scale={1.1} />
    </group>
  );
};

// ------------------------------------------------------------------ Ghar (the glimpse of the hungry house)
export const GHAR = {
  ORIGIN: [80, 0, 0] as V3, // far from the akhaada; the world swaps place, not lights
  POT: [80.0, 0, -1.3] as V3,
  KID1: [79.65, 0, -0.75] as V3,
  KID2: [80.45, 0, -0.7] as V3,
  MAA: [80.95, 0, -1.75] as V3,
};
export const Ghar: React.FC<{ t: number }> = ({ t }) => {
  const O = GHAR.ORIGIN;
  const mud = { c: "#ffffff", map: tex("mud", [2, 1], mudTex) };
  const L: Light = { top: "#2a2420", mid: "#4a3a2c", low: "#6a5440", sun: [0.6, 0.5, 0.6], sunCol: "#ffe0b0", sunI: 1.6, amb: "#9a8a76", ambI: 0.9, fog: "#2a2018", near: 10, far: 60, stars: 0 };
  return (
    <group>
      <Atmosphere L={L} at={O} shadow={6} />
      <group position={O}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[12, 12]} />
          <meshStandardMaterial color="#6a5038" roughness={1} />
        </mesh>
        <Box p={[0, 1.4, -2.6]} s={[6, 2.8, 0.2]} m={mud} />
        <Box p={[-2.9, 1.4, 0]} s={[0.2, 2.8, 5.4]} m={mud} />
        <Box p={[2.9, 1.4, -1.4]} s={[0.2, 2.8, 2.6]} m={mud} />
        <Box p={[2.9, 2.4, 1.0]} s={[0.2, 0.8, 2.2]} m={mud} />
        <Box p={[0, 2.85, 0]} s={[6, 0.1, 5.4]} m={{ c: "#3a2a1c" }} />
        {/* the cold hearth and the empty pot (tipped open, nothing in it) */}
        <group position={[GHAR.POT[0] - O[0], 0, GHAR.POT[2] - O[2]]}>
          {[-0.28, 0.28].map((x, i) => (
            <Box key={i} p={[x, 0.12, 0]} s={[0.16, 0.24, 0.42]} m={{ c: "#5a4030" }} />
          ))}
          <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.22, 14]} />
            <meshStandardMaterial color="#3a3430" roughness={1} />
          </mesh>
          <mesh position={[0, 0.38, 0]} castShadow>
            <cylinderGeometry args={[0.28, 0.22, 0.3, 18, 1, true]} />
            <meshStandardMaterial color="#5a5a5e" roughness={0.5} metalness={0.4} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0.235, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.22, 18]} />
            <meshStandardMaterial color="#3e3e42" roughness={0.6} metalness={0.3} />
          </mesh>
        </group>
        {/* a rolled mat and a hanging empty basket */}
        <Cyl p={[-2.2, 0.12, -1.8]} r={0.12} h={1.4} c="#a88a5a" rot={[0, 0.3, Math.PI / 2]} />
        <Cyl p={[1.8, 2.2, -2.3]} r={0.22} r2={0.16} h={0.26} c="#8a6a3a" />
        <Cyl p={[1.8, 2.55, -2.3]} r={0.006} h={0.5} c="#4a3a2a" />
        {/* the door light */}
        <pointLight position={[2.4, 1.8, 1.0]} color="#ffd8a0" intensity={9 + Math.sin(t * 0.5) * 0.3} distance={10} decay={2} />
        <pointLight position={[0, 1.2, 0.8]} color="#ffcf98" intensity={3} distance={5} decay={2} />
        <Shafts3D beams={[{ from: [4.2, 2.2, 1.0], to: [0.2, 0, -0.6], r: 1.2 }]} color="#ffe0b0" opacity={0.07} />
        <Dust3D c={[1, 0.4, -0.2]} t={t} r={1.6} n={90} color="#ffe2b0" size={0.016} />
      </group>
    </group>
  );
};
