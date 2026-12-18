// Qiyamat ke paanch sawaal (qiyamat-ke-paanch-sawaal, Short 9:16, Hybrid 3D Real: real CC0 photo textures + look-pool puppets).
// Source: Jami` at-Tirmidhi 2416 (grade disputed, owner chose it: "feet of the son of Adam will not move before his Lord until he is asked
// about five things: his life, his youth, his wealth (where earned, where spent), what he did with what he knew"). The naujawan, his two
// lines ("Mere kadam…", "Kal… kal se shuru karta.") and the dawn road are tasawwur. Allah is never shown or voiced: the questions are
// the narrator's; the Prophet ﷺ is never shown (the Hadith line is told over the whole crowd).
// Look (new, owner: Qiyamat plain is "resting", so it must look new): a vast dry CRACKED-MUD plain (mud_cracked_dry_03) in a low, hazy
// golden-hour light, DESATURATED (hushed dread); thousands of people stand still; a trail of footprints leads back to his stuck feet.
// The flip (line 10) is a different world: a warm morning road with palms and trees, saturated, birds: the same bare feet that were stuck
// now walk. No red glow (the two reels that opened on a red Jahannam glow had 48-55% skip).
// Frame 0: the naujawan's face + body (a person, a problem): he leans, hands at his knees, pulling at feet that are sunk in the clay.
// People (random look pool): lead = naujawan (9301, pal 2), barefoot (sandal = skin); the crowd = 26 near puppets from every archetype
// + ~2800 simple far figures (instanced), all unnamed ordinary people.
// Nominal frames = the Urdu voice (QiyamatPaanchClock.ts, scripts/voice-clock.py).

import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx, type SceneVisual } from "../film/types";
import { blink, VH, VW } from "../kit";
import { CameraRig, moveShot, PostFX, Blob, hash2, project, shotCamera, type Shot, type V3 } from "../../three-d/library/World3D";
import { SebSky } from "../../three-d/library/Orchard3D";
import { RealSebLights } from "../../three-d/library/RealOrchard";
import { RealTreeSet } from "../../three-d/library/RealPlaces";
import { Blades, FarHills, Palm3D, Stones, scatterPoints, usePBR } from "../../three-d/library/RealWorld";
import { Dust3D } from "../../three-d/library/Feel3D";
import { Puppets3D, type Puppet3DActor } from "../library/Puppet3D";
import type { Look, MusafirPose } from "../Musafir";
import { MusafirFront, type FrontPose } from "../FrontFace";
import { poolLook, poolScale } from "../library/LookPool";
import { R, L } from "./QiyamatPaanchClock";

type SId = keyof typeof R;
const SIDS = Object.keys(R) as SId[];
const A = (id: SId) => R[id][0];
const B = (id: SId) => R[id][1];
const cl = (v: number) => Math.max(0, Math.min(1, v));
const ck = (f: number, a: number, b: number) => cl((f - a) / Math.max(1, b - a));
const io = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const ik = (f: number, a: number, b: number) => io(ck(f, a, b));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const sn = (f: number, p: number, ph = 0) => Math.sin(f / p + ph);
const sh = (pos: V3, at: V3, fov = 40, roll = 0): Shot => ({ pos, at, fov, roll });
const drift = (f: number, s: Shot, a = 0.03): Shot => ({ ...s, pos: [s.pos[0] + sn(f, 37) * a, s.pos[1] + sn(f, 29) * a * 0.7, s.pos[2] + sn(f, 43) * a * 0.5] });

// ------------------------------------------------------------------ people (random look pool, new face seeds)
const HEROLOOK: Partial<Look> = (() => {
  const l = poolLook("naujawan", 9301, 2);
  return { ...l, sandal: l.skin }; // barefoot
})();
const H_HERO = 1.78 * poolScale("naujawan");
const base = (f: number, seed: number): Partial<MusafirPose> => ({ time: f / 30, step: 0, walk: 0, eyeOpen: blink(f, seed) });

const CROWD_IDS = ["dukaandaar", "mazdoor", "ameer", "kisan", "pardesi", "ladka", "maa", "nani", "buzurg-ganja", "naujawan"] as const;
const CROWD = Array.from({ length: 26 }, (_, i) => {
  const id = CROWD_IDS[i % CROWD_IDS.length];
  const a = hash2(i, 1) * Math.PI * 2;
  const r = 4.8 + hash2(i, 2) * 25;
  let x = Math.sin(a) * r;
  const z = -Math.cos(a) * r;
  if (Math.abs(x) < 2.8) x = (x < 0 ? -1 : 1) * (2.8 + hash2(i, 3) * 2.2); // the trail corridor stays free
  const yaw = hash2(i, 4) * Math.PI * 2;
  return { id, key: `c${i}`, look: poolLook(id, 9310 + i, i % 3), h: 1.72 * poolScale(id), at: [x, 0, z] as V3, face: [Math.sin(yaw), 0, Math.cos(yaw)] as V3, seed: 20 + i };
});
const crowdActors = (f: number): Puppet3DActor[] =>
  CROWD.map((c, i) => ({
    key: c.key,
    at: c.at,
    face: c.face,
    h: c.h,
    look: c.look,
    light: "l",
    pose: { ...base(f, c.seed), lean: 1.5, headTilt: 4 * sn(f, 47, i) + 3, armF: [5, 10], armB: [-3, 8], brow: -0.35, mouth: "neutral", look: 0.5 * sn(f, 71, i) },
  }));

// ------------------------------------------------------------------ key frames (the Urdu voice: L = line starts)
const H1 = L["s1-atke#0"];
const H2 = L["s1-atke#1"];
const Q1 = L["s2-umr-jawani#0"];
const Q2 = L["s2-umr-jawani#1"];
const Q3 = L["s3-maal#0"];
const Q5 = L["s4-ilm#0"];
const SEARCH = L["s5-lafz#0"];
const KAL = L["s5-lafz#1"];
const HAD = L["s6-hadith#0"];
const AAJ = L["s7-aaj#0"];
const ASK = L["s8-sawal#0"];
const K = {
  REVEAL: H2 + 76, // the crane has shown the whole plain: back to his face
  S2: A("s2-umr-jawani"),
  COIN_UP: Q3 + 4,
  COIN_DOWN: Q3 + 62,
  FACE_COIN: Q3 + 100,
  S4: A("s4-ilm"),
  BOOK: Q5 + 4,
  FACE_BOOK: Q5 + 56,
  S5: A("s5-lafz"),
  TEAR: KAL + 8,
  S6: A("s6-hadith"),
  S7: A("s7-aaj"),
  ROAD: AAJ + 17, // the cut from the stuck feet to the walking feet
  SIDE: AAJ + 99,
  S8: A("s8-sawal"),
  END_CARD: ASK + 64,
};

// ------------------------------------------------------------------ worlds: the plain at x = 0, the dawn road at x = RX
const RX = 300;
const DRY = scatterPoints(5200, [-60, 60, -90, 24], (x, z) => Math.abs(x) < 3 && z > -40 && z < 2, 23);
const PRINTS = Array.from({ length: 34 }, (_, i) => {
  const z = -1.0 - i * 1.15;
  return { x: 0.55 * Math.sin(z * 0.17) + (i % 2 ? 0.17 : -0.17), z, yaw: 0.06 * Math.cos(z * 0.17) };
});
const FAR = (() => {
  const n = 2800;
  return Array.from({ length: n }, (_, i) => {
    const a = hash2(i, 11) * Math.PI * 2;
    const r = 34 + 100 * Math.pow(hash2(i, 12), 1.35);
    return { x: Math.sin(a) * r, z: -Math.cos(a) * r, c: hash2(i, 13), s: 1.0 + hash2(i, 14) * 0.3 };
  }).filter((p) => !(Math.abs(p.x) < 2.8));
})();
const ROBES = ["#e8e0cc", "#cfc2a4", "#f0ead8", "#9fb0c0", "#b9a98c", "#dcd2b8", "#8fa890", "#c9a890", "#f4f0e4", "#7f8fb0"];

const PlainGround: React.FC = () => {
  const mud = usePBR("mud_cracked_dry_03", [150, 150]);
  if (!mud) return null;
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -20]} receiveShadow>
      <planeGeometry args={[320, 320]} />
      <meshStandardMaterial map={mud.map} normalMap={mud.normalMap} normalScale={new THREE.Vector2(1.7, 1.7)} roughnessMap={mud.roughnessMap} color={new THREE.Color(1.5, 1.34, 1.14)} roughness={1} />
    </mesh>
  );
};

/** ~900 simple standing figures (capsule body + sphere head, instanced): the rest of mankind far behind the 15 drawn puppets */
const FarCrowd: React.FC = () => {
  const { body, head } = useMemo(() => {
    const bm = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.33, 1.45, 10), new THREE.MeshStandardMaterial({ roughness: 1 }), FAR.length);
    const hm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.14, 8, 6), new THREE.MeshStandardMaterial({ roughness: 1 }), FAR.length);
    const o = new THREE.Object3D();
    const col = new THREE.Color();
    FAR.forEach((p, i) => {
      o.position.set(p.x, 0.725 * p.s, p.z);
      o.scale.set(p.s, p.s, p.s);
      o.updateMatrix();
      bm.setMatrixAt(i, o.matrix);
      col.set(ROBES[Math.floor(p.c * ROBES.length) % ROBES.length]);
      bm.setColorAt(i, col);
      o.position.set(p.x, 1.62 * p.s, p.z);
      o.updateMatrix();
      hm.setMatrixAt(i, o.matrix);
      col.set(["#c98c5c", "#a8744c", "#d8a478", "#8a5a3a"][Math.floor(p.c * 40) % 4]);
      hm.setColorAt(i, col);
    });
    return { body: bm, head: hm };
  }, []);
  return (
    <group>
      <primitive object={body} />
      <primitive object={head} />
    </group>
  );
};

/** a trail of footprints leading back from his heels into the distance (the road of his life) */
const Prints: React.FC = () => (
  <group>
    {PRINTS.map((p, i) => (
      <mesh key={i} rotation={[-Math.PI / 2, 0, p.yaw]} position={[p.x, 0.03, p.z]} scale={[0.1, 0.25, 1]}>
        <circleGeometry args={[1, 12]} />
        <meshBasicMaterial color="#2a2016" transparent opacity={0.6} depthWrite={false} />
      </mesh>
    ))}
  </group>
);

/** a heap of coins: sand grains tinted gold, rising with k (0..1) */
const CoinHeap: React.FC<{ x: number; z: number; r: number; h: number; k: number }> = ({ x, z, r, h, k }) => {
  const sand = usePBR("sand_01", [3, 3]);
  const geo = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    const N = 20;
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      pts.push(new THREE.Vector2(r * Math.pow(1 - u, 0.8) + 0.001, h * (1 - Math.pow(1 - u, 1.7))));
    }
    const g = new THREE.LatheGeometry(pts, 36);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i));
      const n = (hash2(Math.round(a * 5 + 3), 6) - 0.5) * 0.3 + (hash2(Math.round(p.getY(i) * 5), 9) - 0.5) * 0.2;
      p.setXYZ(i, p.getX(i) * (1 + n * 0.5), Math.max(0, p.getY(i) * (1 + n * 0.1)), p.getZ(i) * (1 + n * 0.5));
    }
    g.computeVertexNormals();
    return g;
  }, [r, h]);
  if (!sand || k <= 0.001) return null;
  const e = Math.min(1, k);
  return (
    <mesh geometry={geo} position={[x, 0, z]} scale={[0.4 + 0.6 * e, e, 0.4 + 0.6 * e]} castShadow receiveShadow>
      <meshStandardMaterial map={sand.map} normalMap={sand.normalMap} normalScale={new THREE.Vector2(1.4, 1.4)} roughnessMap={sand.roughnessMap} color={new THREE.Color(2.6, 1.85, 0.42)} roughness={0.55} metalness={0.35} />
    </mesh>
  );
};

/** three closed books, a stack that pops in at the foot */
const Books: React.FC<{ at: V3; k: number }> = ({ at, k }) => {
  if (k <= 0.01) return null;
  const e = Math.min(1.08, k * 1.08);
  const bk = (y: number, w: number, c: string, rot: number, key: number) => (
    <group key={key} position={[0, y, 0]} rotation={[0, rot, 0]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[w, 0.09, 0.36]} />
        <meshStandardMaterial color={c} roughness={0.8} />
      </mesh>
      <mesh position={[w * 0.04, 0, 0.012]}>
        <boxGeometry args={[w * 0.96, 0.07, 0.35]} />
        <meshStandardMaterial color="#e8dcc0" roughness={1} />
      </mesh>
      <mesh position={[-w / 2 + 0.01, 0, 0]}>
        <boxGeometry args={[0.03, 0.095, 0.365]} />
        <meshStandardMaterial color="#d4a84a" roughness={0.4} metalness={0.4} />
      </mesh>
    </group>
  );
  return (
    <group position={at} scale={[e, e, e]}>
      {bk(0.045, 0.52, "#1f4a3a", 0.1, 0)}
      {bk(0.135, 0.46, "#6a2a2a", -0.18, 1)}
      {bk(0.225, 0.4, "#2a3a6a", 0.26, 2)}
    </group>
  );
};

const PlainWorld: React.FC<{ f: number; t: number }> = ({ f, t }) => {
  const coin = ik(f, K.COIN_UP, K.COIN_UP + 52) * (1 - ik(f, K.COIN_DOWN, K.COIN_DOWN + 46));
  return (
    <>
      <PlainGround />
      <FarCrowd />
      <Prints />
      <Blades pts={DRY} t={t} base="#3d3122" tip="#a8925c" w={0.03} wind={0.5} seed={9} />
      <Stones n={160} box={[-40, 40, -60, 12]} avoid={(x, z) => Math.abs(x) < 3.2 && z > -44 && z < 3} />
      <CoinHeap x={0.95} z={0.6} r={0.78} h={0.66} k={coin} />
      <Books at={[-0.8, 0, 0.55]} k={ik(f, K.BOOK, K.BOOK + 10)} />
    </>
  );
};

// ------------------------------------------------------------------ the dawn road (x = RX)
const ROAD_TREES = [
  { x: RX - 7, z: -4, s: 1.2, r: 0.4, g: 0 },
  { x: RX + 8, z: -9, s: 1.35, r: 2.1, g: 1 },
  { x: RX - 11, z: -16, s: 1.4, r: 1.0, g: 2 },
  { x: RX + 12, z: -22, s: 1.45, r: 3.0, g: 0 },
  { x: RX - 6, z: -30, s: 1.4, r: 0.7, g: 1 },
  { x: RX + 7, z: -38, s: 1.35, r: 2.5, g: 2 },
  { x: RX - 16, z: -8, s: 1.3, r: 1.6, g: 0 },
  { x: RX + 17, z: -3, s: 1.3, r: 4.0, g: 1 },
  ...Array.from({ length: 10 }, (_, i) => ({ x: RX - 40 + i * 9, z: -55 - (i % 4) * 4, s: 1.7 + (i % 3) * 0.2, r: i * 1.3, g: i % 3 })),
];
const ROAD_GRASS = scatterPoints(5200, [RX - 26, RX + 26, -50, 14], (x) => Math.abs(x - RX) < 2.5, 41);

const RoadWorld: React.FC<{ t: number }> = ({ t }) => {
  const grass = usePBR("leafy_grass", [90, 60]);
  const path = usePBR("stony_dirt_path", [2, 30]);
  if (!grass || !path) return null;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[RX, 0.0, -40]} receiveShadow>
        <planeGeometry args={[260, 200]} />
        <meshStandardMaterial map={grass.map} normalMap={grass.normalMap} normalScale={new THREE.Vector2(1.2, 1.2)} roughnessMap={grass.roughnessMap} color={new THREE.Color(1.05, 1.34, 0.76)} roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[RX, 0.02, -45]} receiveShadow>
        <planeGeometry args={[4.4, 190]} />
        <meshStandardMaterial map={path.map} normalMap={path.normalMap} normalScale={new THREE.Vector2(1.6, 1.6)} roughnessMap={path.roughnessMap} color={new THREE.Color(2.6, 2.15, 1.7)} roughness={1} />
      </mesh>
      <Blades pts={ROAD_GRASS} t={t} base="#3d6a1e" tip="#a2cf52" w={0.04} wind={0.9} seed={5} />
      <Stones n={120} box={[RX - 3.2, RX - 2.3, -50, 10]} />
      <Stones n={120} box={[RX + 2.3, RX + 3.2, -50, 10]} />
      <RealTreeSet t={t} spots={ROAD_TREES} cards={1} />
      <Palm3D at={[RX - 5, 0, -12]} h={8.6} lean={[0.7, 0.3]} seed={3} t={t} />
      <Palm3D at={[RX + 5.5, 0, -20]} h={9.2} lean={[-0.6, 0.2]} seed={7} t={t} />
      <Palm3D at={[RX - 6, 0, 6]} h={7.4} lean={[0.4, -0.5]} seed={11} fronds={18} t={t} />
      <Palm3D at={[RX + 6.5, 0, 3]} h={8.0} lean={[-0.5, 0.4]} seed={13} fronds={18} t={t} />
      <group position={[RX, 0, 0]}>
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <mesh key={i} position={[-90 + i * 30, -3, -85 - (i % 3) * 14]} scale={[34 + (i % 2) * 8, 11 + (i % 3) * 3, 20]}>
            <sphereGeometry args={[1, 24, 14]} />
            <meshStandardMaterial color={new THREE.Color(0.32 + (i % 3) * 0.04, 0.5, 0.2)} roughness={1} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

// ------------------------------------------------------------------ the shot plan
const TONE = {
  plain: "brightness(0.97) saturate(0.82) sepia(0.14)",
  road: "brightness(1.04) saturate(1.14) sepia(0.06)",
};
type FaceSpec = { pose: Partial<FrontPose>; s0?: number; push?: number; x?: number; y?: number; light?: "l" | "r"; talkWho?: string; a: number; b: number };
type Plan = { kind: "face" | "world"; shot: Shot; focus: V3; range: number; actors: Puppet3DActor[]; face?: FaceSpec; tone?: string; bloom?: number; dust?: boolean; clods?: boolean; road?: boolean };

const hero = (f: number, pose: Partial<MusafirPose>, over: Partial<Puppet3DActor> = {}): Puppet3DActor => ({ key: "hero", at: [0, 0, 0], face: [0, 0, 1], h: H_HERO, look: HEROLOOK, pose: { ...base(f, 7), ...pose }, hero: true, light: "l", ...over });
/** the stuck man: leaning, hands pulling at his knees, straining */
const stuck = (f: number, over: Partial<MusafirPose> = {}): Partial<MusafirPose> => ({ lean: 15 + 6 * sn(f, 4.5), headTilt: 8, armF: [24 + 6 * sn(f, 4.5), 5], armB: [20 + 6 * sn(f, 4.5, 1.5), 5], brow: -0.8, mouth: "pant", look: 0.1, sweat: 0.7, ...over });
const roadHero = (f: number, z: number, over: Partial<MusafirPose> = {}): Puppet3DActor =>
  hero(f, { walk: 1, step: f / 3.0, lean: 4, headTilt: 1, armF: [10, 18], armB: [8, 16], brow: 0.25, mouth: "neutral", look: 0.2, ...over }, { at: [RX, 0, z], face: [0, 0, 1], light: "r" });

const faceBg = (f: number, pos: V3, at: V3, extra: Partial<Plan>): Plan => ({ kind: "face", shot: drift(f, sh(pos, at, 40), 0.015), focus: pos, range: 0.3, actors: [], ...extra });
const orbit = (a: number, r: number, y: number, c: V3 = [0, 0, 0]): V3 => [c[0] + Math.sin(a) * r, y, c[2] + Math.cos(a) * r];

const planAt = (f: number, tk = 0): Plan => {
  const crowd = crowdActors(f);
  // ---------------------------------------------------------------- s1: frame 0 = the man stuck; then the reveal of the whole plain
  if (f < H2) {
    const s = moveShot(f, 0, H2, sh([1.9, 0.95, 3.3], [0, 1.15, 0], 44), sh([1.2, 1.05, 2.4], [0, 1.25, 0], 40));
    return { kind: "world", shot: drift(f, s, 0.012), focus: [0, 1.0, 0], range: 6, actors: [hero(f, stuck(f, { talk: tk })), ...crowd], tone: TONE.plain, dust: true, clods: true };
  }
  if (f < K.REVEAL) {
    const k = ck(f, H2, K.REVEAL);
    const s = moveShot(f, H2, K.REVEAL, sh([1.2, 1.05, 2.4], [0, 1.25, 0], 40), sh([-2.6, 2.8, 6.0], [0, 1.1, -3], 52));
    return { kind: "world", shot: drift(f, s, 0.01), focus: [0, lerp(0.5, 1.1, k), lerp(0, -3, k)], range: lerp(3, 12, k), actors: [hero(f, stuck(f)), ...crowd], tone: TONE.plain, dust: true, clods: true };
  }
  if (f < K.S2)
    return faceBg(f, [0.9, 1.45, 3.2], [0, 1.2, -6], {
      range: 14,
      actors: crowd,
      face: { a: K.REVEAL, b: K.S2, s0: 1.65, push: 0.2, y: 1450, light: "l", pose: { brow: -0.9, wide: 0.3, lookX: 0, lookY: -0.5, mouth: "pant", tilt: -3, turn: -0.1 } },
      tone: TONE.plain,
    });
  // ---------------------------------------------------------------- s2: "zindagi kahan guzari?" (the trail of footprints) and "jawani" (his own hands)
  if (f < Q2) {
    const s = moveShot(f, K.S2, Q2, sh([0.4, 1.0, -24], [0, 1.0, 0], 40), sh([0.3, 1.2, -6.4], [0, 1.1, 0], 44));
    return { kind: "world", shot: drift(f, s, 0.012), focus: [0, 1.0, -3], range: 12, actors: [hero(f, stuck(f, { lean: 10, headTilt: 6, armF: [10, 16], armB: [8, 14], sweat: 0.4 }), { face: [0, 0, 1] }), ...crowd], tone: TONE.plain, dust: true, clods: true };
  }
  if (f < Q3) {
    const s = moveShot(f, Q2, Q3, sh([1.9, 1.15, 3.6], [0, 1.15, 0], 44), sh([0.9, 1.25, 2.5], [0, 1.2, 0], 38));
    const a = hero(f, stuck(f, { lean: 8, headTilt: 20, armF: [62, 78], armB: [56, 74], brow: -0.4, mouth: "neutral", sweat: 0.3 }));
    return { kind: "world", shot: drift(f, s, 0.01), focus: [0, 1.1, 0], range: 3.6, actors: [a, ...crowd], tone: TONE.plain, dust: true, clods: true };
  }
  // ---------------------------------------------------------------- s3: "paisa kahan se kamaya… kahan lagaya?" the heap of coins rises, then drains away
  if (f < K.FACE_COIN) {
    const k = ck(f, Q3, K.FACE_COIN);
    const sc = ik(f, K.COIN_DOWN, K.COIN_DOWN + 46);
    const s: Shot = { pos: orbit(lerp(-0.9, 0.55, io(k)), 4.0, 0.85), at: [0.35, 0.75, 0.3], fov: 46 };
    const a = hero(f, stuck(f, { lean: 6, headTilt: lerp(18, 14, sc), armF: [10, 16], armB: [8, 14], brow: lerp(-0.4, -0.85, sc), mouth: sc > 0.3 ? "sad" : "neutral", sweat: 0.3 }));
    return { kind: "world", shot: drift(f, s, 0.01), focus: [0.35, 0.75, 0.3], range: 4, actors: [a, ...crowd], tone: TONE.plain, dust: true, clods: true };
  }
  if (f < K.S4)
    return faceBg(f, [0.8, 1.45, 3.0], [0, 1.2, -6], {
      range: 12,
      actors: crowd,
      face: { a: K.FACE_COIN, b: K.S4, s0: 1.7, push: 0.2, y: 1450, light: "l", pose: { brow: -0.7, lookX: 0.55, lookY: -0.6, mouth: "sad", tilt: 3, turn: 0.1 } },
      tone: TONE.plain,
    });
  // ---------------------------------------------------------------- s4: "jo jaana, us par kya amal kiya?" the closed books at his feet
  if (f < K.FACE_BOOK) {
    const s = moveShot(f, K.S4, K.FACE_BOOK, sh([-2.1, 0.85, 3.5], [-0.35, 0.6, 0.5], 48), sh([-1.5, 0.75, 2.7], [-0.4, 0.6, 0.5], 46));
    const a = hero(f, stuck(f, { lean: 8, headTilt: 24, armF: [10, 16], armB: [8, 14], brow: -0.7, mouth: "neutral", sweat: 0.3 }));
    return { kind: "world", shot: drift(f, s, 0.01), focus: [-0.4, 0.5, 0.5], range: 3.2, actors: [a, ...crowd], tone: TONE.plain, dust: true, clods: true };
  }
  if (f < K.S5)
    return faceBg(f, [0.9, 1.45, 3.2], [0, 1.2, -6], {
      range: 12,
      actors: crowd,
      face: { a: K.FACE_BOOK, b: K.S5, s0: 1.75, push: 0.2, y: 1450, light: "l", pose: { brow: -0.9, lookX: -0.4, lookY: -0.6, mouth: "sad", tilt: 4, turn: -0.15 } },
      tone: TONE.plain,
    });
  // ---------------------------------------------------------------- s5: he searches for an answer; one word comes back: "kal"
  if (f < KAL) {
    const k = ck(f, K.S5, KAL);
    const s: Shot = { pos: orbit(lerp(0.7, -0.9, io(k)), 3.0, 1.3), at: [0, 1.15, 0], fov: 42 };
    const a = hero(f, stuck(f, { lean: 6, headTilt: 3 + 9 * sn(f, 14), armF: [10, 16], armB: [8, 14], brow: -0.75, mouth: "pant", look: 0.9 * sn(f, 17), sweat: 0.5 }));
    return { kind: "world", shot: drift(f, s, 0.01), focus: [0, 1.15, 0], range: 3.4, actors: [a, ...crowd], tone: TONE.plain, dust: true, clods: true };
  }
  if (f < K.S6)
    return faceBg(f, [0.7, 1.4, 2.8], [0, 1.2, -6], {
      range: 10,
      actors: crowd,
      face: { a: KAL, b: K.S6, s0: 1.95, push: 0.3, y: 1500, light: "l", talkWho: "naujawan", pose: { brow: -1, lookX: 0, lookY: -0.6, mouth: "sad", tear: ik(f, K.TEAR, K.TEAR + 34), tilt: 5, turn: 0 } },
      tone: TONE.plain,
    });
  // ---------------------------------------------------------------- s6: the Hadith: the camera rises over everyone who stands there
  if (f < K.S7) {
    const k = ck(f, K.S6, K.S7);
    const s = moveShot(f, K.S6, K.S7, sh([0.7, 1.3, 3.8], [0, 1.25, 0], 40), sh([-2.6, 8.5, 12.5], [0.3, 1.2, -9], 58));
    const a = hero(f, stuck(f, { lean: 4, headTilt: lerp(-8, -2, k), armF: [8, 14], armB: [6, 12], brow: -0.8, mouth: "sad", sweat: 0.2 }));
    return { kind: "world", shot: drift(f, s, 0.01), focus: [0, lerp(1.2, 1.0, k), lerp(0, -6, k)], range: lerp(5, 30, k), actors: [a, ...crowd], tone: TONE.plain, dust: true, clods: true };
  }
  // ---------------------------------------------------------------- s7: the flip: the stuck feet, then the same feet walking on a morning road
  if (f < K.ROAD) {
    const s = moveShot(f, K.S7, K.ROAD, sh([0.5, 0.28, 1.6], [0, 0.15, 0], 40), sh([0.4, 0.3, 1.3], [0, 0.15, 0], 38));
    return { kind: "world", shot: drift(f, s, 0.006), focus: [0, 0.2, 0], range: 1.6, actors: [hero(f, stuck(f, { lean: 8, headTilt: 4 }))], tone: TONE.plain, clods: true };
  }
  if (f < K.SIDE) {
    const z = lerp(-3, 1.0, ck(f, K.ROAD, K.SIDE));
    const s = moveShot(f, K.ROAD, K.SIDE, sh([RX + 0.9, 0.4, 3.6], [RX, 0.55, -0.4], 44), sh([RX + 1.1, 0.9, 5.4], [RX, 0.95, 0.5], 42));
    return { kind: "world", shot: drift(f, s, 0.012), focus: [RX, 0.6, z], range: 5, actors: [roadHero(f, z)], tone: TONE.road, dust: true, road: true, bloom: 0.5 };
  }
  if (f < K.S8) {
    const z = lerp(1.0, 2.4, ck(f, K.SIDE, K.S8));
    const s = moveShot(f, K.SIDE, K.S8, sh([RX + 1.7, 1.25, 5.4], [RX, 1.0, 1.3], 40), sh([RX + 1.5, 1.2, 6.2], [RX, 1.0, 2.5], 38));
    return { kind: "world", shot: drift(f, s, 0.012), focus: [RX, 1.0, z], range: 4, actors: [roadHero(f, z, { brow: 0.35, mouth: "smile", look: -0.2 })], tone: TONE.road, dust: true, road: true, bloom: 0.5 };
  }
  // ---------------------------------------------------------------- s8: the question: his face in the morning light
  return faceBg(f, [RX + 1.6, 1.5, 4.2], [RX - 1, 1.3, -10], {
    range: 14,
    road: true,
    bloom: 0.5,
    face: { a: K.S8, b: B("s8-sawal"), s0: 1.65, push: 0.15, y: 1160 + 300 * ik(f, K.END_CARD - 12, K.END_CARD + 8), light: "r", pose: { brow: 0.35, lookX: 0.1, lookY: 0.05, mouth: ik(f, K.END_CARD - 40, K.END_CARD) > 0.5 ? "smile" : "neutral", tilt: 2, turn: 0.05 } },
    tone: TONE.road,
  });
};

// ------------------------------------------------------------------ 3D world
const World: React.FC<{ f: number; plan?: Plan }> = ({ f, plan }) => {
  const t = f / 30;
  const p = plan ?? planAt(f);
  const road = !!p.road;
  const at: V3 = [p.focus[0], 0, p.focus[2]];
  return (
    <>
      <CameraRig shot={p.shot} />
      <SebSky u={road ? 0.0 : 0.7} />
      <RealSebLights u={road ? 0.0 : 0.7} at={at} shadow={road ? 24 : 26} ambBoost={road ? 1.2 : 1.35} />
      <group visible={!road}>
        <FarHills />
        <PlainWorld f={f} t={t} />
      </group>
      <group visible={road}>
        <group position={[RX, 0, 0]}>
          <FarHills />
        </group>
        <RoadWorld t={t} />
      </group>
      {p.dust && <Dust3D c={[p.focus[0], 1.2, p.focus[2]]} t={t} r={road ? 7 : 9} n={road ? 140 : 220} color={road ? "#fff0b0" : "#d8c49a"} size={road ? 0.03 : 0.04} />}
      {p.actors
        .filter((a) => a.at[1] < 0.1)
        .map((a) => (
          <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.24} opacity={0.32} />
        ))}
      <PostFX focus={p.focus} range={p.range} bloom={p.bloom ?? 0.3} saturation={road ? 0.2 : -0.14} contrast={0.12} brightness={road ? 0.0 : -0.02} />
    </>
  );
};

// ------------------------------------------------------------------ 2D layer
/** clods of dried clay piled around both ankles, drawn over the puppet's feet (he is stuck in the ground) */
const Clods: React.FC<{ shot: Shot }> = ({ shot }) => {
  const cam = shotCamera(shot, VW, VH);
  const pr = project(cam, [0, 0, 0], VW, VH);
  if (!pr.inFront) return null;
  const m = pr.pxPerM;
  const mound = (cx: number, w: number, hh: number, key: number) => (
    <g key={key} transform={`translate(${pr.x + cx * m} ${pr.y})`}>
      <path d={`M ${-w * m} 0 Q ${-w * 0.7 * m} ${-hh * m * 1.1} ${-w * 0.15 * m} ${-hh * m} Q ${w * 0.4 * m} ${-hh * m * 1.25} ${w * m} 0 Q 0 ${0.06 * m} ${-w * m} 0 Z`} fill="#7d6a52" stroke="#3a2e20" strokeWidth={Math.max(2, 0.012 * m)} />
      <path d={`M ${-w * 0.5 * m} ${-hh * m * 0.4} l ${0.1 * m} ${-0.05 * m} l ${0.08 * m} ${0.08 * m} M ${w * 0.1 * m} ${-hh * m * 0.7} l ${0.12 * m} ${0.04 * m} l ${0.05 * m} ${-0.07 * m}`} fill="none" stroke="#3a2e20" strokeWidth={Math.max(1.5, 0.009 * m)} strokeLinecap="round" />
    </g>
  );
  return (
    <g>
      {mound(-0.14, 0.3, 0.17, 0)}
      {mound(0.14, 0.3, 0.17, 1)}
    </g>
  );
};

const FaceCU: React.FC<{ f: number; spec: FaceSpec; tone?: string; ctx?: SceneCtx }> = ({ f, spec, tone, ctx }) => {
  const k = ck(f, spec.a, spec.b);
  const s = (spec.s0 ?? 1.7) + (spec.push ?? 0.2) * io(k);
  const x = (spec.x ?? VW / 2) + sn(f, 46) * 10 + (1 - io(k)) * 14;
  const y = (spec.y ?? 1650) + sn(f, 53) * 5;
  const talk = spec.talkWho && ctx ? Math.min(1, ctx.talk(spec.talkWho)) : spec.pose.talk ?? 0;
  return (
    <>
      <rect width={VW} height={VH} fill="#1a120a" opacity={0.12} />
      <g transform={`translate(${x} ${y})`} style={tone ? { filter: tone } : undefined}>
        <MusafirFront x={0} y={0} s={s} look={HEROLOOK} pose={{ t: f / 30, eyeOpen: blink(f, 7), ...spec.pose, talk }} light={spec.light} />
      </g>
    </>
  );
};

const Picture: React.FC<{ f: number; ctx?: SceneCtx }> = ({ f, ctx }) => {
  const tk = ctx ? Math.min(1, ctx.talk("naujawan")) : 0;
  const p = planAt(f, tk);
  const puppets = p.actors.length > 0 ? <Puppets3D shot={p.shot} actors={p.actors} heroMinPx={0} filter={() => (p.kind === "face" ? `${p.tone ?? ""} blur(1.5px)` : p.tone)} /> : null;
  if (p.kind === "face" && p.face)
    return (
      <>
        {puppets}
        <FaceCU f={f} spec={p.face} tone={p.tone} ctx={ctx} />
      </>
    );
  return (
    <>
      {puppets}
      {p.clods && <Clods shot={p.shot} />}
    </>
  );
};

// ------------------------------------------------------------------ overlay: hook, end line
const textStyle = (size: number, color = "#ffd25a"): React.CSSProperties => ({
  fontFamily: "Inter, 'DejaVu Sans', sans-serif",
  fontWeight: 900,
  fontSize: size,
  color,
  textAlign: "center",
  WebkitTextStroke: `${Math.round(size / 9)}px #14100a`,
  paintOrder: "stroke fill",
  textShadow: "0 8px 18px rgba(0,0,0,0.45)",
});

const DIPS = (): { at: number; col: string; w: number }[] => [
  { at: K.S2, col: "#2c2418", w: 6 },
  { at: K.S4, col: "#2c2418", w: 5 },
  { at: K.S5, col: "#2c2418", w: 5 },
  { at: K.S6, col: "#2c2418", w: 6 },
  { at: K.S7, col: "#2c2418", w: 7 },
  { at: K.ROAD, col: "#fff2cc", w: 7 },
  { at: K.S8, col: "#3a2c14", w: 8 },
];

const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const dip = Math.max(0, ...DIPS().map((d) => 1 - Math.abs(f - d.at) / d.w));
  const dipCol = DIPS().reduce((b, d) => (Math.abs(f - d.at) < Math.abs(f - b.at) ? d : b)).col;
  return (
    <AbsoluteFill>
      {f < 66 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 210, opacity: interpolate(f, [0, 3, 54, 66], [0.9, 1, 1, 0], { extrapolateRight: "clamp" }) }}>
          <div style={{ ...textStyle(92, "#ffe28a"), maxWidth: 1040, lineHeight: 1.04, whiteSpace: "nowrap" }}>{tr(lang, { ur: "Qiyamat ka din…", en: "Judgement Day…" })}</div>
          <div style={{ ...textStyle(lang === "en" ? 84 : 96, "#ffffff"), maxWidth: 1040, lineHeight: 1.04, marginTop: 4, whiteSpace: "nowrap" }}>{tr(lang, { ur: "kadam chipak gaye!", en: "his feet are stuck!" })}</div>
        </AbsoluteFill>
      )}
      {f >= K.END_CARD && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 190, opacity: Math.min(1, (f - K.END_CARD) / 12) }}>
          <div style={{ ...textStyle(98), maxWidth: 940, lineHeight: 1.1 }}>{tr(lang, { ur: "Kadam abhi chal rahe hain.", en: "Your feet are still walking." })}</div>
          <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 34, color: "#f4ecd8", marginTop: 18, textShadow: "0 2px 6px #14100a" }}>Jami` at-Tirmidhi 2416</div>
        </AbsoluteFill>
      )}
      {dip > 0 && <AbsoluteFill style={{ background: dipCol, opacity: io(dip) * 0.6 }} />}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (real CC0 recordings already in the library)
const sfx = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const sfxList = (): FilmVisuals["sfx"] => [
  sfx("desert-bed.mp3", 0, 0.16, K.ROAD),
  sfx("breeze.mp3", 0, 0.12, K.ROAD),
  sfx("heartbeat-slow.mp3", 0, 0.2, H2 + 60),
  sfx("coins.mp3", K.COIN_UP, 0.3, K.COIN_UP + 56),
  sfx("sand-thud.mp3", K.COIN_DOWN, 0.2, K.COIN_DOWN + 40),
  sfx("paper.mp3", K.BOOK, 0.2, K.BOOK + 40),
  sfx("breath-sigh.mp3", KAL + 10, 0.2),
  sfx("heartbeat-slow.mp3", KAL, 0.22, K.S7),
  sfx("crowd-murmur.mp3", HAD, 0.12, K.S7),
  sfx("step-sand.mp3", K.ROAD, 0.2, K.S8),
  sfx("birds.mp3", K.ROAD - 4, 0.22),
  sfx("rooster-dawn.mp3", K.ROAD + 4, 0.1, K.S8),
  sfx("breeze.mp3", K.ROAD, 0.14),
  { file: "sfx/chime.wav", at: K.END_CARD, volume: 0.3 },
];

const scene = (id: SId): SceneVisual => ({
  nominal: [A(id), B(id)],
  world: (f) => <World f={f} />,
  render: (f, ctx) => <Picture f={f} ctx={ctx} />,
});

export const qiyamatPaanchVisuals: FilmVisuals = {
  scenes: Object.fromEntries(SIDS.map((id) => [id, scene(id)])),
  sfx: sfxList(),
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
  inspect: (f: number) => {
    const p = planAt(f);
    return {
      closeUp: p.kind !== "world",
      shot: p.shot,
      actors: p.actors.map((x) => ({ key: x.key, at: x.at, h: x.pose.kneel ? x.h * 0.62 : x.h, face: x.face })),
      solids: [],
    };
  },
};

void H1;
void Q1;
