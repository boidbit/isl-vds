// Allah ka parda (allah-ka-parda, Short 9:16, Hybrid 3D Real: real CC0 photo textures + look-pool puppets).
// Source: Sahih al-Bukhari 2441 / Muslim 2768 (Allah brings the believer near, covers him with His screen, asks him sin by sin, he says
// "yes, my Lord", thinks he is ruined, then "I hid them for you in the world and forgive them today", and he is given the book of his
// good deeds). The man, his feelings, the scroll of ink stains and the morning-road ending are tasawwur. Allah is never shown or
// voiced: the PARDA is only a curtain of light, the questions and the forgiveness are the narrator's; the Prophet ﷺ is never shown.
// Look (new, "Qiyamat plain is resting"): a vast PALE SAND plain (sand_02) in cold pre-dawn silver-blue; only the parda is warm gold.
// Frame 0: the hero (ameer, pool seed 9201) 3/4, head down, clutching a closed scroll that leaks ink, a crowd around him holds open registers.
// Nominal frames = the Urdu voice (AllahKaPardaClock.ts, scripts/voice-clock.py).

import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx, type SceneVisual } from "../film/types";
import { blink, VH, VW } from "../kit";
import { CameraRig, moveShot, PostFX, Blob, hash2, type Shot, type V3 } from "../../three-d/library/World3D";
import { SebSky } from "../../three-d/library/Orchard3D";
import { RealSebLights } from "../../three-d/library/RealOrchard";
import { RealTreeSet } from "../../three-d/library/RealPlaces";
import { Blades, FarHills, Palm3D, Stones, scatterPoints, usePBR } from "../../three-d/library/RealWorld";
import { Dust3D } from "../../three-d/library/Feel3D";
import { Puppets3D, type Puppet3DActor } from "../library/Puppet3D";
import type { Look, MusafirPose } from "../Musafir";
import { MusafirFront, type FrontPose } from "../FrontFace";
import { poolLook, poolScale } from "../library/LookPool";
import { R, L } from "./AllahKaPardaClock";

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
const HEROLOOK: Partial<Look> = poolLook("ameer", 9201, 2);
const FRIENDLOOK: Partial<Look> = poolLook("pardesi", 9203, 2);
const H_HERO = 1.78 * poolScale("ameer");
const H_FRIEND = 1.78 * poolScale("pardesi");
const base = (f: number, seed: number): Partial<MusafirPose> => ({ time: f / 30, step: 0, walk: 0, eyeOpen: blink(f, seed) });

// ------------------------------------------------------------------ key frames
const S2 = A("s2-parda");
const S3 = A("s3-sawal");
const S4 = A("s4-barbaad");
const S5 = A("s5-maafi");
const S6 = A("s6-register");
const S7 = A("s7-hadith");
const S8 = A("s8-sawal");
const ASK = L["s8-sawal#0"];
const Q1 = L["s3-sawal#0"];
const MQ = L["s3-sawal#1"];
const K = {
  HANDS: 70, // cut to the fist with the scroll
  FACE1: 122, // his eyes scan the crowd
  WALK0: S2 + 8,
  WALK1: S2 + 135, // he stops at the end of the lane
  CURT0: S2 + 128, // the parda starts to fall
  CURT1: S3 - 4, // closed round him
  SLIP: Q1 + 46, // the scroll slips from his hand
  FACEM: MQ - 4,
  RACE0: S4 + 4, // the scroll races to the horizon
  CRANE: S4 + 84, // wide crane up, he kneels
  EYES: S4 + 136,
  DIM: S5, // silence, the far end starts to clear
  WAVE0: S5 + 42, // the clean wave runs back to his feet
  WAVE1: S5 + 94,
  RELIEF: S5 + 94,
  ROLL0: S6, // the clean scroll rolls up into his hands
  ROLL1: S6 + 46,
  ROAD: S8,
  SHAWL0: S8 + 14,
  SHAWL1: S8 + 40,
  END_CARD: S8 + 46,
};
const CZ = -8; // the end of the lane: the parda stands here
const RX = 300; // the morning road world
const SD = 1; // the scroll runs along +x from his feet

// ------------------------------------------------------------------ crowd (registers open in their hands)
const CROWD_IDS = ["dukaandaar", "mazdoor", "kisan", "ladka", "maa", "nani", "buzurg-ganja", "naujawan", "pardesi", "ameer"] as const;
const CROWD = Array.from({ length: 26 }, (_, i) => {
  const id = CROWD_IDS[i % CROWD_IDS.length];
  let a = hash2(i, 1) * Math.PI * 2;
  let r = 4.6 + hash2(i, 2) * 24;
  let x = Math.sin(a) * r;
  let z = -Math.cos(a) * r;
  if (Math.abs(x) < 2.6) x = (x < 0 ? -1 : 1) * (2.6 + hash2(i, 3) * 2.2); // the lane stays free
  if (Math.hypot(x, z - CZ) < 7) {
    a += 1.2;
    r += 8;
    x = Math.sin(a) * r;
    z = -Math.cos(a) * r;
    if (Math.abs(x) < 2.6) x = (x < 0 ? -1 : 1) * 3.4;
  }
  return { id, key: `c${i}`, look: poolLook(id, 9410 + i, i % 3), h: 1.72 * poolScale(id), at: [x, 0, z] as V3, yaw0: hash2(i, 4) * Math.PI * 2, seed: 30 + i };
});

const heroAt = (f: number): V3 => [0, 0, f < K.WALK0 ? 0 : lerp(0, CZ, ik(f, K.WALK0, K.WALK1))];
const crowdActors = (f: number): Puppet3DActor[] => {
  const hp = heroAt(f);
  const turn = ik(f, S2 - 4, S2 + 40); // heads turn to follow him
  return CROWD.map((c, i) => {
    const toH = Math.atan2(hp[0] - c.at[0], hp[2] - c.at[2]);
    const yaw = lerp(c.yaw0, toH, turn);
    return {
      key: c.key,
      at: c.at,
      face: [Math.sin(yaw), 0, Math.cos(yaw)] as V3,
      h: c.h,
      look: c.look,
      light: "l" as const,
      pose: { ...base(f, c.seed), lean: 1.5, headTilt: 4 * sn(f, 47, i) + 3, armF: [28, 70], armB: [24, 66], grip: true, brow: -0.3, mouth: "neutral" as const, look: 0.5 * sn(f, 71, i) },
    };
  });
};

// ------------------------------------------------------------------ held things (in the fist, never floating)
/** the closed scroll across his fist (the rod sticks out on both sides of the fist, so the hand really holds it); ink seeps and drips.
 * Drawn at the hand in every view; `arm` turns the rod across the forearm. */
const holdScroll = (f: number, arm?: [number, number]): React.ReactNode => {
  const rot = arm ? -(arm[0] + arm[1]) : 0;
  const drip = (i: number) => {
    const u = ((f + i * 17) % 52) / 52;
    return <circle key={i} cx={-20 + i * 20} cy={11 + u * 30} r={3.4 * (1 - u * 0.5)} fill="#14101a" opacity={1 - u * 0.4} />;
  };
  return (
    <g transform={`rotate(${rot})`}>
      <rect x={-40} y={-12} width={80} height={24} rx={11} fill="#efe3c6" stroke="#4a3a24" strokeWidth={3} />
      <path d="M -40 0 C -37 -5 -33 5 -40 7" fill="none" stroke="#bfae88" strokeWidth={3} />
      <rect x={-6} y={-13} width={11} height={26} fill="#a8742c" stroke="#4a3a24" strokeWidth={2} />
      <path d="M -26 11 q 3 9 -2 16 M 18 11 q -3 8 2 14 M -6 12 q 2 6 0 10" stroke="#14101a" strokeWidth={4.4} fill="none" strokeLinecap="round" />
      {[0, 1, 2].map(drip)}
    </g>
  );
};
/** the small bright register of his good deeds, glowing in his hands */
const holdRegister = (f: number, arm?: [number, number]): React.ReactNode => {
  void arm;
  return (
    <g transform="translate(0 -10)">
      <circle r={52} fill="#ffd77a" opacity={0.3 + 0.1 * Math.sin(f / 6)} />
      <rect x={-28} y={-20} width={56} height={40} rx={4} fill="#fff4cf" stroke="#b88a2a" strokeWidth={3} />
      <rect x={-28} y={-20} width={11} height={40} rx={3} fill="#d9a63a" />
      <path d="M -9 -8 h 30 M -9 2 h 30 M -9 12 h 20" stroke="#c9a24a" strokeWidth={3} />
    </g>
  );
};

// ------------------------------------------------------------------ the hero
type HeroOver = Partial<Puppet3DActor> & { hold?: "scroll" | "register" };
const hero = (f: number, pose: Partial<MusafirPose>, over: HeroOver = {}): Puppet3DActor => {
  const { hold, ...rest } = over;
  const arm = pose.armF;
  const holdF = hold === "scroll" ? holdScroll(f, arm) : hold === "register" ? holdRegister(f, arm) : undefined;
  return { key: "hero", at: heroAt(f), face: [0, 0, 1], h: H_HERO, look: HEROLOOK, pose: { ...base(f, 7), ...pose }, hero: true, light: "r", holdF, ...rest };
};
const yawOf = (a: number): V3 => [Math.sin(a), 0, Math.cos(a)];
const cz = (x: number, y: number, z: number): V3 => [x, y, z + CZ]; // a point relative to the end of the lane
const sh2 = (pos: V3, at: V3, fov = 40, roll = 0): Shot => sh(cz(...pos), cz(...at), fov, roll);

// ------------------------------------------------------------------ world pieces
const DRY = scatterPoints(3200, [-60, 60, -90, 24], (x, z) => Math.abs(x) < 2.6 && z > -40 && z < 2, 23);
const FAR = (() => {
  const n = 2400;
  return Array.from({ length: n }, (_, i) => {
    const a = hash2(i, 11) * Math.PI * 2;
    const r = 34 + 100 * Math.pow(hash2(i, 12), 1.35);
    return { x: Math.sin(a) * r, z: -Math.cos(a) * r, c: hash2(i, 13), s: 1.0 + hash2(i, 14) * 0.3 };
  }).filter((p) => !(Math.abs(p.x) < 2.6) && Math.hypot(p.x, p.z - CZ) > 14);
})();
const ROBES = ["#e8e0cc", "#cfc2a4", "#f0ead8", "#9fb0c0", "#b9a98c", "#dcd2b8", "#8fa890", "#c9a890", "#f4f0e4", "#7f8fb0"];

const PlainGround: React.FC = () => {
  const sand = usePBR("sand_01", [120, 120]);
  if (!sand) return null;
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -20]} receiveShadow>
      <planeGeometry args={[320, 320]} />
      <meshStandardMaterial map={sand.map} normalMap={sand.normalMap} normalScale={new THREE.Vector2(1.3, 1.3)} roughnessMap={sand.roughnessMap} color={new THREE.Color(1.5, 1.58, 1.8)} roughness={1} />
    </mesh>
  );
};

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

type Inst = { p: V3; s?: number | V3; r?: V3 } | null;
const Swarm: React.FC<{ n: number; make: () => { geo: THREE.BufferGeometry; mat: THREE.Material }; fn: (i: number) => Inst; color?: (i: number) => string }> = ({ n, make, fn, color }) => {
  const { mesh, o } = useMemo(() => {
    const { geo, mat } = make();
    const m = new THREE.InstancedMesh(geo, mat, n);
    m.frustumCulled = false;
    if (color) {
      const c = new THREE.Color();
      for (let i = 0; i < n; i++) {
        c.set(color(i));
        m.setColorAt(i, c);
      }
    }
    return { mesh: m, o: new THREE.Object3D() };
  }, [n]);
  for (let i = 0; i < n; i++) {
    const r = fn(i);
    if (!r) {
      o.position.set(0, -80, 0);
      o.scale.setScalar(1e-4);
      o.rotation.set(0, 0, 0);
    } else {
      o.position.set(r.p[0], r.p[1], r.p[2]);
      const sc = r.s ?? 1;
      if (typeof sc === "number") o.scale.setScalar(sc);
      else o.scale.set(sc[0], sc[1], sc[2]);
      o.rotation.set(r.r?.[0] ?? 0, r.r?.[1] ?? 0, r.r?.[2] ?? 0);
    }
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

/** open registers the crowd holds up, one in front of every near person (their own sins, not his) */
const REG_MAT = () => ({ geo: new THREE.BoxGeometry(0.5, 0.38, 0.02), mat: new THREE.MeshStandardMaterial({ color: "#f4ecd6", roughness: 0.9, emissive: new THREE.Color("#3a3220"), emissiveIntensity: 0.9 }) });
const CrowdRegisters: React.FC<{ f: number }> = ({ f }) => {
  const acts = crowdActors(f);
  return (
    <Swarm
      n={acts.length}
      make={REG_MAT}
      fn={(i) => {
        const a = acts[i];
        return { p: [a.at[0] + a.face[0] * 0.3, 1.1 * (a.h / 1.72), a.at[2] + a.face[2] * 0.3], r: [-0.5, Math.atan2(a.face[0], a.face[2]), 0] };
      }}
    />
  );
};

// ----- the scroll: a long ribbon of paper from his feet along +x, dark ink stains on it that lift as gold dust when he is forgiven
const STAINS = Array.from({ length: 130 }, (_, i) => {
  const x = 1.0 + Math.pow(hash2(i, 81), 0.85) * 66;
  return { x, z: (hash2(i, 82) - 0.5) * 0.46, w: 0.14 + hash2(i, 83) * 0.2, d: 0.08 + hash2(i, 84) * 0.1 };
});
const scrollLen = (f: number): number => {
  if (f < K.SLIP) return 0;
  const slip = ik(f, K.SLIP, K.SLIP + 38); // falls open to a metre or two
  const race = ik(f, K.RACE0, K.RACE0 + 70);
  const roll = 1 - ik(f, K.ROLL0, K.ROLL1);
  return lerp(lerp(0.2, 2.2, slip), 70, race) * (f >= K.ROLL0 ? roll : 1);
};
/** where the clean wave has got to: it starts at the far end (x = 70) and reaches his feet (x = 0.5) */
const waveX = (f: number): number => lerp(70, 0.3, ik(f, K.WAVE0, K.WAVE1));
const stainOn = (f: number, i: number): number => (f < K.SLIP + 6 + i * 0.35 ? 0 : 1); // they bloom one by one (a tick each)
const stainScale = (f: number, i: number): number => {
  const s = STAINS[i];
  const bloom = ik(f, K.SLIP + 6 + i * 0.35, K.SLIP + 14 + i * 0.35);
  const cleaned = f >= K.WAVE0 && s.x > waveX(f) ? 1 - ik(f, 0, 1) : 1;
  return bloom * stainOn(f, i) * cleaned;
};
const Scroll: React.FC<{ f: number }> = ({ f }) => {
  const len = scrollLen(f);
  if (len < 0.05) return null;
  const clean = f >= K.WAVE0 ? 1 : 0;
  return (
    <group position={[0, 0, CZ]}>
      <mesh position={[0.2 * SD + len / 2, 0.02, 0]} scale={[len, 1, 1]} receiveShadow>
        <boxGeometry args={[1, 0.02, 0.62]} />
        <meshStandardMaterial color={clean ? "#fff4d6" : "#efe6cf"} roughness={0.95} emissive={new THREE.Color(clean ? "#a07a22" : "#2a2418")} emissiveIntensity={clean ? 0.5 : 0.3} />
      </mesh>
      {f >= K.ROLL0 && len > 0.4 && (
        <mesh position={[0.2 * SD + len, 0.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.1, 0.1, 0.64, 14]} />
          <meshStandardMaterial color="#fff0c4" emissive={new THREE.Color("#c99a2a")} emissiveIntensity={0.7} />
        </mesh>
      )}
    </group>
  );
};
const STAIN_MAT = () => ({ geo: new THREE.CylinderGeometry(1, 1, 0.012, 14), mat: new THREE.MeshBasicMaterial({ color: "#14101a" }) });
const DUST_MAT = () => ({ geo: new THREE.SphereGeometry(0.04, 6, 5), mat: new THREE.MeshBasicMaterial({ color: "#ffd060" }) });
const Stains: React.FC<{ f: number }> = ({ f }) => {
  const len = scrollLen(f);
  return (
    <>
      <Swarm
        n={STAINS.length}
        make={STAIN_MAT}
        fn={(i) => {
          const s = STAINS[i];
          if (s.x > len) return null;
          const k = stainScale(f, i);
          if (k < 0.02) return null;
          return { p: [0.2 * SD + s.x, 0.034, CZ + s.z], s: [s.w * k, 1, s.d * k * 1.4] };
        }}
      />
      <Swarm
        n={STAINS.length * 3}
        make={DUST_MAT}
        fn={(i) => {
          const s = STAINS[Math.floor(i / 3)];
          const j = i % 3;
          const lift = f >= K.WAVE0 ? (waveX(f) - s.x) / 6 : -1; // < 0: not lifted yet; the wave passes after he is forgiven
          if (lift < 0 || lift > 1.2 || s.x > len + 1) return null;
          const t = Math.max(0, lift);
          return { p: [0.2 * SD + s.x + (hash2(i, 91) - 0.5) * 0.5, 0.05 + t * (1.2 + j * 0.7 + 1.5 * hash2(i, 92)), CZ + s.z + (hash2(i, 93) - 0.5) * 0.4], s: (1 - t / 1.2) * (1 + hash2(i, 94)) };
        }}
      />
    </>
  );
};

// ----- the parda: a curtain of light falls round him and closes (pearl-blue when he fears, gold once he is forgiven)
const PARDA_N = 44;
const PARDA_R = 2.5;
const cold = new THREE.Color("#a8c4ec");
const warm = new THREE.Color("#ffd98a");
const pardaTone = (f: number): number => {
  if (f < K.RACE0) return 0.62; // pearl, a little warm
  if (f < K.WAVE0) return lerp(0.62, 0.08, ik(f, K.RACE0, K.RACE0 + 80)); // colder as the scroll runs out
  return lerp(0.08, 1, ik(f, K.WAVE0 - 30, K.WAVE1)); // warm gold
};
const Parda: React.FC<{ f: number }> = ({ f }) => {
  const fall = ck(f, K.CURT0, K.CURT1);
  if (fall <= 0) return null;
  const col = cold.clone().lerp(warm, pardaTone(f));
  const open = ik(f, S6 + 60, S7 - 6) * 0.9; // parts at the end of the register scene
  const beam = ik(f, S7, S7 + 40); // seen from the sky it is one beam of light among the crowd
  const top = 9 + 13 * beam;
  const strips = Array.from({ length: PARDA_N }, (_, i) => {
    const a = (i / PARDA_N) * Math.PI * 2;
    const gap = Math.max(0, Math.cos(a - Math.PI / 2 + 0.6) - 1 + open * 1.1) > 0 ? 0 : 1; // the door that opens at the end
    if (open > 0.2 && Math.abs(Math.sin(a / 2 - 0.4)) < open * 0.55 && Math.cos(a - 0.9) > 0.2) return null;
    void gap;
    const delay = hash2(i, 5) * 0.5;
    const u = ck(fall, delay, delay + 0.5);
    const yb = lerp(top, 0, io(u));
    const h = top - yb;
    if (h < 0.05) return null;
    const x = Math.sin(a) * PARDA_R + 0.06 * sn(f, 31, i);
    const z = CZ + Math.cos(a) * PARDA_R;
    return (
      <mesh key={i} position={[x, yb + h / 2, z]} rotation={[0, a + Math.PI / 2, 0]}>
        <planeGeometry args={[(PARDA_R * 2 * Math.PI) / PARDA_N + 0.02, h]} />
        <meshBasicMaterial color={col} transparent opacity={(i % 3 === 0 ? 0.15 : 0.07) * (0.8 + 0.2 * sn(f, 23, i))} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
    );
  });
  return (
    <group>
      {strips}
      {[1.0, 0.82, 0.64, 0.46, 0.28].map((q, i) => (
        <mesh key={i} position={[0, 0.05 + i * 0.002, CZ]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[PARDA_R * 1.1 * q, 40]} />
          <meshBasicMaterial color={col} transparent opacity={(0.03 + 0.045 * pardaTone(f)) * fall} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
};

// ----- gold motes rising round him once he is forgiven
const MoteField: React.FC<{ f: number }> = ({ f }) => {
  const on = ik(f, K.WAVE1 - 20, K.WAVE1 + 20);
  if (on < 0.02) return null;
  return (
    <Swarm
      n={60}
      make={DUST_MAT}
      fn={(i) => {
        const tau = ((f + i * 13) % 90) / 90;
        const a = hash2(i, 95) * Math.PI * 2;
        const r = 0.4 + hash2(i, 96) * 1.7;
        return { p: [Math.sin(a) * r, 0.2 + tau * 3.2, CZ + Math.cos(a) * r], s: on * (1 - tau) * (0.8 + hash2(i, 97)) };
      }}
    />
  );
};

const PlainWorld: React.FC<{ f: number; t: number }> = ({ f, t }) => (
  <>
    <PlainGround />
    <FarCrowd />
    <CrowdRegisters f={f} />
    <Blades pts={DRY} t={t} base="#3a4048" tip="#9aa6b0" w={0.03} wind={0.4} seed={9} />
    <Stones n={120} box={[-40, 40, -60, 12]} avoid={(x, z) => Math.abs(x) < 3 && z > -44 && z < 3} />
    <Scroll f={f} />
    <Stains f={f} />
    <Parda f={f} />
    <MoteField f={f} />
  </>
);

// ------------------------------------------------------------------ the morning road (x = RX)
const ROAD_TREES = [
  { x: RX - 7, z: -4, s: 1.2, r: 0.4, g: 0 },
  { x: RX + 8, z: -9, s: 1.35, r: 2.1, g: 1 },
  { x: RX - 11, z: -16, s: 1.4, r: 1.0, g: 2 },
  { x: RX + 12, z: -22, s: 1.45, r: 3.0, g: 0 },
  { x: RX - 6, z: -30, s: 1.4, r: 0.7, g: 1 },
  { x: RX + 7, z: -38, s: 1.35, r: 2.5, g: 2 },
];
const ROAD_GRASS = scatterPoints(3600, [RX - 26, RX + 26, -50, 14], (x) => Math.abs(x - RX) < 2.5, 41);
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
      <RealTreeSet t={t} spots={ROAD_TREES} cards={1} />
      <Palm3D at={[RX - 5, 0, -12]} h={8.6} lean={[0.7, 0.3]} seed={3} t={t} />
      <Palm3D at={[RX + 5.5, 0, -20]} h={9.2} lean={[-0.6, 0.2]} seed={7} t={t} />
      <Palm3D at={[RX + 6.5, 0, 3]} h={8.0} lean={[-0.5, 0.4]} seed={13} fronds={18} t={t} />
      <group position={[RX, 0, 0]}>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} position={[-70 + i * 35, -3, -85 - (i % 3) * 14]} scale={[34 + (i % 2) * 8, 11 + (i % 3) * 3, 20]}>
            <sphereGeometry args={[1, 24, 14]} />
            <meshStandardMaterial color={new THREE.Color(0.32 + (i % 3) * 0.04, 0.5, 0.2)} roughness={1} />
          </mesh>
        ))}
      </group>
    </group>
  );
};
/** his shawl flies from his hands onto his friend's shoulders (a folded cloth that settles) */
const Shawl: React.FC<{ f: number }> = ({ f }) => {
  const u = ik(f, K.SHAWL0, K.SHAWL1);
  if (f < K.SHAWL0 - 2) return null;
  const sx = RX + 0.0;
  const from: V3 = [sx - 0.2, 1.1, 2.0];
  const to: V3 = [sx + 0.55, 1.42, 2.0];
  const arc = 0.4 * 4 * u * (1 - u);
  return (
    <mesh position={[lerp(from[0], to[0], u), lerp(from[1], to[1], u) + arc, lerp(from[2], to[2], u)]} rotation={[lerp(0.2, 1.1, u) + 0.2 * sn(f, 5), 0.3, 0.1 * sn(f, 7)]} scale={[lerp(0.5, 1, u), 1, lerp(0.7, 1, u)]}>
      <boxGeometry args={[0.95, 0.03, 0.55]} />
      <meshStandardMaterial color="#c9a24a" roughness={0.9} emissive={new THREE.Color("#5a3e10")} emissiveIntensity={0.5} />
    </mesh>
  );
};

// ------------------------------------------------------------------ the shot plan
const TONE = {
  plain: "brightness(0.98) saturate(0.78) hue-rotate(6deg)",
  inside: "brightness(1.02) saturate(0.95) sepia(0.08)",
  road: "brightness(1.04) saturate(1.14) sepia(0.06)",
};
type FaceSpec = { pose: Partial<FrontPose>; s0?: number; push?: number; x?: number; y?: number; light?: "l" | "r"; talkWho?: string; a: number; b: number };
type Plan = { kind: "face" | "world"; shot: Shot; focus: V3; range: number; actors: Puppet3DActor[]; face?: FaceSpec; tone?: string; bloom?: number; dust?: boolean; road?: boolean; warm?: number };

const faceBg = (f: number, pos: V3, at: V3, extra: Partial<Plan>): Plan => ({ kind: "face", shot: drift(f, sh(pos, at, 40), 0.015), focus: pos, range: 0.3, actors: [], ...extra });
/** he stands at the end of the lane in the parda: scroll in his fist */
const standing = (f: number, over: Partial<MusafirPose> = {}): Partial<MusafirPose> => ({ lean: 6, headTilt: 20, armF: [16, 84], armB: [12, 78], grip: true, brow: -0.8, mouth: "neutral", look: 0.1 + 0.5 * sn(f, 19), sweat: 0.6, ...over });
const kneelK = (f: number) => ik(f, K.CRANE + 14, K.CRANE + 46) * (1 - ik(f, K.ROLL0 + 4, K.ROLL0 + 38));
const holdFor = (f: number): "scroll" | "register" | undefined => (f < K.SLIP ? "scroll" : f >= K.ROLL1 ? "register" : undefined);

const planAt = (f: number): Plan => {
  const crowd = crowdActors(f);
  const tone = TONE.plain;
  // ---------------------------------------------------------------- s1: frame 0 = the man, head down, a leaking scroll at his chest; then the fist; then his eyes on the crowd
  if (f < K.HANDS) {
    const s = moveShot(f, 0, K.HANDS, sh([2.3, 1.25, 4.5], [0, 1.15, 0], 40), sh([1.6, 1.25, 3.3], [0, 1.2, 0], 38));
    return { kind: "world", shot: drift(f, s, 0.012), focus: [0, 1.3, 0], range: 6, actors: [hero(f, standing(f), { face: yawOf(-0.7), hold: holdFor(f) }), ...crowd], tone, dust: true };
  }
  if (f < K.FACE1) {
    const s = moveShot(f, K.HANDS, K.FACE1, sh([2.2, 1.3, 3.6], [-0.25, 1.15, 0], 32), sh([1.8, 1.28, 3.0], [-0.25, 1.15, 0], 28));
    return { kind: "world", shot: drift(f, s, 0.008), focus: [0, 1.2, 0], range: 2.6, actors: [hero(f, standing(f, { headTilt: 14 }), { face: yawOf(-0.5), hold: holdFor(f) }), ...crowd], tone, dust: true };
  }
  if (f < S2)
    return faceBg(f, [0.9, 1.45, 3.2], [0, 1.2, -6], {
      range: 14,
      actors: crowd,
      face: { a: K.FACE1, b: S2, s0: 1.7, push: 0.2, y: 1450, light: "l", pose: { brow: -0.9, wide: 0.15, lookX: 0.8 * sn(f, 9), lookY: -0.2, mouth: "pant", tilt: -3, turn: -0.1 } },
      tone,
    });
  // ---------------------------------------------------------------- s2: he is called: a lane opens, he walks it, the parda falls round him
  const hp = heroAt(f);
  if (f < S2 + 66) {
    const z = hp[2];
    const s = moveShot(f, S2, S2 + 66, sh([3.2, 0.9, z + 4.0], [0, 0.95, z - 0.4], 46), sh([3.0, 1.0, z + 3.4], [0, 0.95, z - 0.6], 44), (k) => k);
    const a = hero(f, { walk: 1, step: f / 2.8, lean: 7, headTilt: 12, armF: [8, 22], armB: [6, 20], brow: -0.7, mouth: "neutral", look: -0.4, sweat: 0.4, grip: false }, { face: yawOf(Math.PI), view: "side", hold: "scroll" });
    return { kind: "world", shot: drift(f, s, 0.012), focus: [0, 0.9, z], range: 6, actors: [{ ...a, face: [0, 0, -1] }, ...crowd], tone, dust: true };
  }
  if (f < K.CURT0) {
    const z = hp[2];
    const s = moveShot(f, S2 + 66, K.CURT0, sh([0.3, 1.5, z + 3.8], [0, 1.15, z - 4], 50), sh([0.2, 1.6, z + 3.2], [0, 1.1, z - 6], 52), (k) => k);
    const a = hero(f, { walk: 1, step: f / 2.8, lean: 6, headTilt: 12, armF: [8, 22], armB: [6, 20], brow: -0.7, mouth: "neutral", look: 0, sweat: 0.4 }, { face: [0, 0, -1], hold: "scroll" });
    return { kind: "world", shot: drift(f, s, 0.012), focus: [0, 1.1, z - 1], range: 9, actors: [a, ...crowd], tone, dust: true };
  }
  if (f < S3) {
    const s = moveShot(f, K.CURT0, S3, sh2([-2.0, 2.4, 11.5], [0, 1.4, 0], 44), sh2([-5.2, 2.0, 7.2], [0, 1.9, 0], 46));
    return { kind: "world", shot: drift(f, s, 0.012), focus: cz(0, 1.5, 0), range: 11, actors: [hero(f, standing(f, { headTilt: 18 }), { face: [0, 0, 1], hold: "scroll" }), ...crowd], tone: TONE.inside, dust: true, warm: 1 };
  }
  // ---------------------------------------------------------------- s3: inside the parda: the questions; the scroll slips; "Ji, mere Rab"
  if (f < K.SLIP - 4)
    return faceBg(f, cz(0.9, 1.45, 3.2), cz(0, 1.2, -6), {
      range: 8,
      actors: [],
      face: { a: S3, b: K.SLIP, s0: 1.7, push: 0.22, y: 1450, light: "l", pose: { brow: lerp(-0.9, -0.2, ik(f, S3 + 10, S3 + 40)), wide: 0.1 * ik(f, S3 + 10, S3 + 40), lookX: 0.1, lookY: lerp(-0.6, 0.15, ik(f, S3 + 10, S3 + 40)), mouth: "neutral", tilt: -2, turn: 0.1 } },
      tone: TONE.inside,
      warm: 1,
    });
  if (f < K.FACEM) {
    const slip = ik(f, K.SLIP - 4, K.SLIP + 14);
    const s = moveShot(f, K.SLIP - 4, K.FACEM, sh2([-2.2, 1.1, 3.8], [0.2, 0.6, 0], 44), sh2([-1.0, 1.9, 3.8], [0.9, 0.3, 0], 46));
    const a = hero(f, standing(f, { headTilt: 24 + 6 * slip, armF: [lerp(50, 14, slip), lerp(118, 10, slip)], grip: slip < 0.5, brow: -0.7 }), { face: yawOf(0.7), hold: slip < 0.5 ? "scroll" : undefined });
    return { kind: "world", shot: drift(f, s, 0.01), focus: cz(0.8, 0.4, 0), range: 5, actors: [a], tone: TONE.inside, warm: 1 };
  }
  if (f < S4 - 18)
    return faceBg(f, cz(0.8, 1.45, 3.0), cz(0, 1.2, -6), {
      range: 8,
      actors: [],
      face: { a: K.FACEM, b: S4, s0: 1.95, push: 0.3, y: 1500, light: "l", talkWho: "banda", pose: { brow: -0.95, lookX: -0.1, lookY: 0.1, mouth: "sad", tear: ik(f, MQ + 40, MQ + 70), tilt: 4, turn: 0 } },
      tone: TONE.inside,
      warm: 1,
    });
  if (f < S4) {
    const s = moveShot(f, S4 - 18, S4, sh2([-1.4, 0.85, 2.0], [0, 0.95, 0], 40), sh2([-1.2, 0.95, 2.2], [0, 0.95, 0], 38));
    return { kind: "world", shot: drift(f, s, 0.02), focus: cz(0, 0.95, 0), range: 3, actors: [hero(f, { lean: 10, headTilt: 26, armF: [30 + 6 * sn(f, 3), 30], armB: [28 - 6 * sn(f, 3), 28], brow: -0.9, mouth: "pant", sweat: 0.7 }, { face: yawOf(0.6) })], tone: TONE.inside, warm: 1 };
  }
  // ---------------------------------------------------------------- s4: every sin from his own mouth: the scroll races to the horizon, he kneels, it is the end of him
  if (f < K.CRANE) {
    const s = moveShot(f, S4, K.CRANE, sh2([-1.4, 0.9, 3.2], [0.4, 0.7, 0], 50), sh2([1.0, 0.8, 1.9], [30, 0.3, 0], 56));
    const a = hero(f, { lean: 12, headTilt: 24, armF: [24, 30], armB: [22, 28], brow: -0.9, mouth: "open", talk: 0.5 + 0.4 * sn(f, 3), sweat: 0.7 }, { face: yawOf(0.9) });
    return { kind: "world", shot: drift(f, s, 0.012), focus: cz(8, 0.4, 0), range: 20, actors: [a], tone: TONE.inside, warm: 1 };
  }
  if (f < K.EYES) {
    const k = ck(f, K.CRANE, K.EYES);
    const s = moveShot(f, K.CRANE, K.EYES, sh2([-5, 1.6, 6.6], [8, 0.4, -0.5], 54), sh2([-9, 12, 16], [10, 0.4, -1], 58));
    const a = hero(f, { kneel: kneelK(f), lean: 14, headTilt: 26, armF: [lerp(24, 70, k), 20], armB: [lerp(22, 66, k), 20], brow: -1, mouth: "sad", sweat: 0.6 }, { face: yawOf(0.9) });
    return { kind: "world", shot: drift(f, s, 0.01), focus: cz(0, 0.8, 0), range: 22, actors: [a], tone: TONE.inside, warm: 1 };
  }
  if (f < S5)
    return faceBg(f, cz(0.8, 1.2, 2.6), cz(0, 1.1, -6), {
      range: 8,
      actors: [],
      face: { a: K.EYES, b: S5, s0: 2.1, push: 0.4, y: 1380, light: "l", pose: { brow: -1, wide: 0.25, lookX: 0, lookY: 0.4, mouth: "sad", tear: ik(f, K.EYES + 10, K.EYES + 50), tilt: 6, turn: 0 } },
      tone: TONE.inside,
      warm: 1,
    });
  // ---------------------------------------------------------------- s5: silence, then "I hid them, I forgive them": the clean wave runs back along the scroll
  if (f < K.WAVE0) {
    const k = ck(f, K.DIM, K.WAVE0);
    const s = moveShot(f, K.DIM, K.WAVE0, sh2([-2.4, 0.9, 2.8], [3.0, 0.4, -0.2], 46), sh2([-1.6, 1.0, 2.6], [5.0, 0.5, -0.2], 48));
    const a = hero(f, { kneel: kneelK(f), lean: 14, headTilt: 28, armF: [60, 18], armB: [56, 18], brow: -1, mouth: "sad", sweat: 0.4 }, { face: yawOf(0.8) });
    void k;
    return { kind: "world", shot: drift(f, s, 0.006), focus: cz(0, 0.7, 0), range: 6, actors: [a], tone: TONE.inside, warm: 1 };
  }
  if (f < K.WAVE1) {
    const wx = waveX(f);
    const s = moveShot(f, K.WAVE0, K.WAVE1, sh2([34, 1.3, 3.2], [20, 0.3, 0], 56), sh2([-0.8, 1.0, 2.3], [0.5, 0.4, 0], 48), (k) => k * k);
    const a = hero(f, { kneel: kneelK(f), lean: 12, headTilt: 26, armF: [60, 18], armB: [56, 18], brow: -0.9, mouth: "sad" }, { face: yawOf(0.8) });
    return { kind: "world", shot: drift(f, s, 0.01), focus: cz(wx * 0.5, 0.5, 0), range: 20, actors: [a], tone: TONE.inside, warm: 1 };
  }
  if (f < S6)
    return faceBg(f, cz(0.8, 1.3, 2.8), cz(0, 1.2, -6), {
      range: 8,
      actors: [],
      face: { a: K.RELIEF, b: S6, s0: 1.8, push: 0.2, y: 1450, light: "l", pose: { brow: lerp(-0.6, 0.55, ik(f, K.RELIEF + 8, K.RELIEF + 40)), wide: 0.2, lookX: 0, lookY: -0.5, mouth: f > K.RELIEF + 36 ? "smile" : "sad", tear: ik(f, K.RELIEF + 8, K.RELIEF + 44), tilt: 2, turn: -0.05 } },
      tone: TONE.inside,
      warm: 1,
    });
  // ---------------------------------------------------------------- s6: the clean scroll rolls up into a small bright register in his cupped hands; he opens it
  if (f < K.ROLL1) {
    const s = moveShot(f, K.ROLL0, K.ROLL1, sh2([-2.2, 1.3, 4.2], [0.3, 0.8, 0], 46), sh2([-1.3, 1.2, 3.0], [0.3, 0.9, 0], 40));
    const a = hero(f, { kneel: kneelK(f), lean: 10, headTilt: 18, armF: [lerp(40, 66, ik(f, K.ROLL0 + 20, K.ROLL1)), 60], armB: [lerp(36, 62, ik(f, K.ROLL0 + 20, K.ROLL1)), 58], brow: 0.2, mouth: "neutral" }, { face: yawOf(0.9) });
    return { kind: "world", shot: drift(f, s, 0.01), focus: cz(0.5, 0.9, 0), range: 6, actors: [a], tone: TONE.inside, warm: 1 };
  }
  if (f < S7) {
    const s = moveShot(f, K.ROLL1, S7, sh2([2.4, 1.5, 3.8], [0, 1.1, 0], 42), sh2([2.0, 1.5, 3.2], [0, 1.15, 0], 38));
    const a = hero(f, { lean: 10, headTilt: 14, armF: [66, 62], armB: [62, 60], grip: true, brow: 0.5, mouth: "smile", look: 0.2 }, { face: yawOf(-0.7), hold: "register" });
    return { kind: "world", shot: drift(f, s, 0.01), focus: cz(0, 1.2, 0), range: 5, actors: [a], tone: TONE.inside, warm: 1 };
  }
  // ---------------------------------------------------------------- s7: the Hadith: the camera rises over the whole crowd; his parda is one beam of light among them
  if (f < S8) {
    const s = moveShot(f, S7, S8, sh2([3.4, 4.2, 9], [0, 2.0, 0], 46), sh2([-6, 26, 26], [0, 4.0, -2], 56));
    const a = hero(f, { lean: 6, headTilt: 10, armF: [66, 62], armB: [62, 60], grip: true, brow: 0.5, mouth: "smile" }, { face: yawOf(-0.4), hold: "register" });
    return { kind: "world", shot: drift(f, s, 0.01), focus: cz(0, 2.5, 0), range: 30, actors: [a, ...crowd], tone: TONE.inside, dust: true, warm: 1 };
  }
  // ---------------------------------------------------------------- s8: dunya, a warm morning: he puts his shawl on a friend who sits ashamed; the question, held on his face
  const friend = (f2: number): Puppet3DActor => ({
    key: "friend",
    at: [RX + 0.45, 0, 2.0],
    face: [-1, 0, 0],
    h: H_FRIEND,
    look: FRIENDLOOK,
    pose: { ...base(f2, 11), lean: 14, headTilt: lerp(28, 8, ik(f2, K.SHAWL1 - 4, K.SHAWL1 + 24)), armF: [26, 70], armB: [22, 66], grip: true, brow: lerp(-1, 0.1, ik(f2, K.SHAWL1, K.SHAWL1 + 24)), mouth: "sad", look: -0.3 },
    light: "r",
  });
  if (f < K.END_CARD) {
    const u = ik(f, K.SHAWL0, K.SHAWL1);
    const s = moveShot(f, S8, K.END_CARD, sh([RX + 0.3, 1.25, 6.8], [RX - 0.05, 1.05, 2.0], 40), sh([RX + 0.2, 1.3, 6.2], [RX - 0.05, 1.15, 2.0], 40));
    const a = hero(f, { lean: lerp(3, 8, u), headTilt: 6, armF: [lerp(18, 60, u), lerp(20, 50, u)], armB: [lerp(16, 52, u), lerp(18, 46, u)], brow: 0.3, mouth: "neutral", look: 0.3 }, { at: [RX - 0.5, 0, 2.0], face: [1, 0, 0] });
    return { kind: "world", shot: drift(f, s, 0.01), focus: [RX, 1.1, 2.0], range: 7, actors: [a, friend(f)], tone: TONE.road, dust: true, road: true, bloom: 0.5 };
  }
  return faceBg(f, [RX + 1.5, 1.5, 4.2], [RX - 1, 1.3, -10], {
    range: 14,
    road: true,
    bloom: 0.5,
    face: { a: K.END_CARD - 10, b: B("s8-sawal"), s0: 1.65, push: 0.15, y: 1160 + 300 * ik(f, K.END_CARD - 12, K.END_CARD + 8), light: "r", pose: { brow: 0.35, lookX: 0.1, lookY: 0.05, mouth: "smile" } },
    tone: TONE.road,
  });
};

// ------------------------------------------------------------------ 3D world
const World: React.FC<{ f: number; plan?: Plan }> = ({ f, plan }) => {
  const t = f / 30;
  const p = plan ?? planAt(f);
  const road = !!p.road;
  const inner = f >= S3 - 4 && f < S7;
  const at: V3 = [p.focus[0], 0, p.focus[2]];
  return (
    <>
      <CameraRig shot={p.shot} />
      <SebSky u={road ? 0.0 : 0.6} />
      <RealSebLights u={road ? 0.0 : 0.6} at={at} shadow={road ? 24 : 26} ambBoost={road ? 1.2 : 1.3} />
      {!road && inner && <pointLight position={[0, 2.2, CZ + 0.4]} color={cold.clone().lerp(warm, pardaTone(f))} intensity={3 + 8 * pardaTone(f)} distance={11} decay={1.6} />}
      <group visible={!road}>
        <FarHills />
        <PlainWorld f={f} t={t} />
      </group>
      <group visible={road}>
        <group position={[RX, 0, 0]}>
          <FarHills />
        </group>
        <RoadWorld t={t} />
        <Shawl f={f} />
      </group>
      {p.dust && <Dust3D c={[p.focus[0], 1.2, p.focus[2]]} t={t} r={road ? 7 : 9} n={road ? 140 : 200} color={road ? "#fff0b0" : "#cfd8e8"} size={road ? 0.03 : 0.035} />}
      {p.actors
        .filter((a) => a.at[1] < 0.1)
        .map((a) => (
          <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.24} opacity={0.32} />
        ))}
      <PostFX focus={p.focus} range={p.range} bloom={p.bloom ?? (inner ? 0.5 : 0.3)} saturation={road ? 0.2 : -0.1} contrast={0.12} brightness={road ? 0.0 : -0.02} />
    </>
  );
};

// ------------------------------------------------------------------ 2D layer
const FaceCU: React.FC<{ f: number; spec: FaceSpec; tone?: string; ctx?: SceneCtx }> = ({ f, spec, tone, ctx }) => {
  const k = ck(f, spec.a, spec.b);
  const s = (spec.s0 ?? 1.7) + (spec.push ?? 0.2) * io(k);
  const x = (spec.x ?? VW / 2) + sn(f, 46) * 10 + (1 - io(k)) * 14;
  const y = (spec.y ?? 1650) + sn(f, 53) * 5;
  const talk = spec.talkWho && ctx ? Math.min(1, ctx.talk(spec.talkWho)) : spec.pose.talk ?? 0;
  return (
    <>
      <rect width={VW} height={VH} fill="#0e1018" opacity={0.1} />
      <g transform={`translate(${x} ${y})`} style={tone ? { filter: tone } : undefined}>
        <MusafirFront x={0} y={0} s={s} look={HEROLOOK} pose={{ t: f / 30, eyeOpen: blink(f, 7), ...spec.pose, talk }} light={spec.light} />
      </g>
    </>
  );
};

const Picture: React.FC<{ f: number; ctx?: SceneCtx }> = ({ f, ctx }) => {
  const p = planAt(f);
  const puppets = p.actors.length > 0 ? <Puppets3D shot={p.shot} actors={p.actors} heroMinPx={0} filter={() => (p.kind === "face" ? `${p.tone ?? ""} blur(1.5px)` : p.tone)} /> : null;
  if (p.kind === "face" && p.face)
    return (
      <>
        {puppets}
        <FaceCU f={f} spec={p.face} tone={p.tone} ctx={ctx} />
      </>
    );
  return <>{puppets}</>;
};

// ------------------------------------------------------------------ overlay: hook, reference, end line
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
  { at: S2, col: "#141c2a", w: 6 },
  { at: S3, col: "#fff0c8", w: 6 },
  { at: S4, col: "#141c2a", w: 5 },
  { at: S5, col: "#141c2a", w: 7 },
  { at: S6, col: "#fff0c8", w: 6 },
  { at: S7, col: "#fff0c8", w: 6 },
  { at: S8, col: "#fff2cc", w: 9 },
];

const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const dip = Math.max(0, ...DIPS().map((d) => 1 - Math.abs(f - d.at) / d.w));
  const dipCol = DIPS().reduce((b, d) => (Math.abs(f - d.at) < Math.abs(f - b.at) ? d : b)).col;
  return (
    <AbsoluteFill>
      {f < 66 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 210, opacity: interpolate(f, [0, 3, 54, 66], [0.9, 1, 1, 0], { extrapolateRight: "clamp" }) }}>
          <div style={{ ...textStyle(92, "#ffe28a"), maxWidth: 1040, lineHeight: 1.04, whiteSpace: "nowrap" }}>{tr(lang, { ur: "Qiyamat ka din…", en: "Judgement Day…" })}</div>
          <div style={{ ...textStyle(lang === "en" ? 76 : 84, "#ffffff"), maxWidth: 1040, lineHeight: 1.04, marginTop: 4, whiteSpace: "nowrap" }}>{tr(lang, { ur: "ek raaz sabse chhupa!", en: "a secret no one saw!" })}</div>
        </AbsoluteFill>
      )}
      {f >= S7 + 6 && f < S8 && (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-end", paddingBottom: 330, opacity: Math.min(1, (f - S7 - 6) / 12) }}>
          <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 800, fontSize: 40, color: "#f4ecd8", textShadow: "0 2px 8px #14100a" }}>Sahih al-Bukhari 2441</div>
        </AbsoluteFill>
      )}
      {f >= K.END_CARD && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 190, opacity: Math.min(1, (f - K.END_CARD) / 12) }}>
          <div style={{ ...textStyle(lang === "en" ? 90 : 98), maxWidth: 940, lineHeight: 1.1 }}>{tr(lang, { ur: "Rab ne chhupaya, Rab ne maaf kiya.", en: "He hid it. He forgave it." })}</div>
          <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 34, color: "#f4ecd8", marginTop: 18, textShadow: "0 2px 6px #14100a" }}>Sahih al-Bukhari 2441</div>
        </AbsoluteFill>
      )}
      {dip > 0 && <AbsoluteFill style={{ background: dipCol, opacity: io(dip) * 0.55 }} />}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (real CC0 recordings already in the library)
const sfx = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const sfxList = (): FilmVisuals["sfx"] => [
  sfx("breeze.mp3", 0, 0.12, K.ROAD),
  sfx("heartbeat-slow.mp3", 0, 0.2, S2 + 40),
  sfx("crowd-murmur.mp3", 0, 0.14, K.CURT0 + 20),
  sfx("step-sand.mp3", K.WALK0, 0.2, K.WALK1),
  sfx("cloth.mp3", K.CURT0, 0.2, K.CURT1),
  sfx("magic-shimmer.mp3", K.CURT0 + 10, 0.22),
  sfx("paper.mp3", K.SLIP, 0.18, K.SLIP + 40),
  sfx("heartbeat.mp3", MQ - 30, 0.22, K.RACE0 + 60),
  sfx("paper.mp3", K.RACE0, 0.26, K.RACE0 + 70),
  sfx("breath-sigh.mp3", K.EYES + 20, 0.2),
  sfx("magic-shimmer.mp3", K.WAVE0 - 10, 0.3),
  sfx("paper.mp3", K.ROLL0, 0.2, K.ROLL1),
  sfx("crowd-murmur.mp3", S7, 0.1, S8),
  sfx("birds.mp3", K.ROAD - 4, 0.22),
  sfx("rooster-dawn.mp3", K.ROAD + 4, 0.1, K.END_CARD),
  sfx("cloth.mp3", K.SHAWL0, 0.2, K.SHAWL1),
  { file: "sfx/chime.wav", at: K.END_CARD, volume: 0.3 },
];

const scene = (id: SId): SceneVisual => ({
  nominal: [A(id), B(id)],
  world: (f) => <World f={f} />,
  render: (f, ctx) => <Picture f={f} ctx={ctx} />,
});

export const allahKaPardaVisuals: FilmVisuals = {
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
