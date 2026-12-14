// Teen Sau Saath Jodd (teen-sau-saath-jodd, Short 9:16, hybrid 3D): Sahih Muslim 1007 (360 joints, a charity for
// each) + Sahih Muslim 720 (two rak'ahs of Duha are enough). Irfan, a young shopkeeper, wakes tired before dawn; in
// the air stands "his body" as 360 points of light, 0/360 (hook) → the rushed morning, he runs out → in the lane every
// SubhanAllah / Alhamdulillah / Allahu Akbar, a thorn lifted off the road and a kind word fly as sparks into the
// body-map and light points (counter climbs) → the Arabic card: wa yujzi'u min dhalika rak'atani yarka'uhuma minad-
// duha → on the rooftop he prays two rak'ahs and the whole map lights from the feet up: 360/360 → his calm face.
// Look (new, LOOKS-LOG): Jodd3D sets (teal room before dawn, a small-town lane in colour, a rooftop at Duha).
// Hero: Irfan, a young man (teal kurta, mustard waistcoat, bare head, makeFace 7501). Extras: a chai-wala (7502), a boy (7503).
// Islamic rules: the Prophet ﷺ is only quoted by the narrator, never shown; Irfan and his morning are a misaal
// (tasawwur), the Hadith words are real. No fire on screen ("Jahannam se door" is narration only).
// Nominal frames = the Urdu voice (TeenSauSaathJoddClock.ts, scripts/voice-clock.py).

import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx, type SceneVisual } from "../film/types";
import { useAmiriQuran } from "../film/Tilawat";
import { CameraRig, moveShot, PostFX, Blob, World3D, type Shot, type V3 } from "../../three-d/library/World3D";
import { BodyMap, Chhat, CHHAT, IrfanRoom, LANE, mapNodeWorld, Qasba, ROOM, Streaks } from "../../three-d/library/Jodd3D";
import { Puppets3D, type Puppet3DActor } from "../library/Puppet3D";
import type { Look, MusafirPose } from "../Musafir";
import { makeFace } from "../faces";
import { HadithCard, type CardDef } from "./EkDubki";
import { HighCtrThumb } from "../film/HighCtrThumb";
import { VH, VW } from "../kit";
import { L, R } from "./TeenSauSaathJoddClock";

type SId = keyof typeof R;
const SIDS = Object.keys(R) as SId[];
const A = (id: SId) => R[id][0];
const B = (id: SId) => R[id][1];
const LN = (id: SId, i: number, d = 0) => (L[`${id}#${i}`] ?? A(id)) + d;
const LEN = (id: SId, i: number) => (L[`${id}#${i + 1}`] ?? B(id)) - LN(id, i);
/** frame at fraction k of line i */
const T = (id: SId, i: number, k: number) => Math.round(LN(id, i) + k * LEN(id, i));
const cl = (v: number) => Math.max(0, Math.min(1, v));
const ck = (f: number, a: number, b: number) => cl((f - a) / Math.max(1, b - a));
const io = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const ik = (f: number, a: number, b: number) => io(ck(f, a, b));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const sn = (f: number, p: number, ph = 0) => Math.sin(f / p + ph);
const sh = (pos: V3, at: V3, fov = 40, roll = 0): Shot => ({ pos, at, fov, roll });
const mix3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

// ------------------------------------------------------------------ people (new looks, LOOKS-LOG)
const IRFAN: Partial<Look> = {
  ...makeFace(7501, { age: 0.18 }),
  robe: "#2f8a88",
  robeShade: "#236e6c",
  sash: "#c89a3a",
  vest: "#e0b04a",
  headwear: "none",
  hairColor: "#1a1310",
  beardLength: 0.12,
  build: 0.95,
  height: 1.0,
};
const CHAIWALA: Partial<Look> = {
  ...makeFace(7502, { age: 0.6 }),
  robe: "#e8dcc0",
  robeShade: "#c8bc9c",
  sash: "#8a3a2a",
  headwear: "turban",
  turban: "#b8483a",
  turbanShade: "#8f362c",
  beardLength: 0.7,
  beardGrey: true,
  build: 1.1,
  height: 0.97,
};
const BOY: Partial<Look> = {
  ...makeFace(7503, { age: 0.05 }),
  robe: "#4a78b8",
  robeShade: "#38608f",
  sash: "#e8dcc0",
  headwear: "cap",
  turban: "#f4f0e6",
  turbanShade: "#d8d2c4",
  beardLength: 0,
  height: 0.72,
};

const base = (f: number): Partial<MusafirPose> => ({ time: f / 30, step: 0, walk: 0 });

// ------------------------------------------------------------------ key frames
type Place = "room" | "lane" | "chhat";
type ShotOut = { place: Place; shot: Shot; focus: V3; range: number };
const LANE0 = () => A("s2-amal") - 6; // the room → the lane
const CARD0 = () => LN("s3-duha", 0) - 4;
const CARD1 = () => LN("s3-duha", 2) - 3;
const CHHAT0 = () => CARD1();
const END0 = () => LN("s3-duha", 3) - 6;
const placeAt = (f: number): Place => (f < LANE0() ? "room" : f < CHHAT0() ? "lane" : "chhat");

// the count of lit points (0..360) and the sparks that carry it
const SP = [
  { id: "s2-amal" as SId, i: 0, a: 0.16, b: 0.36, n0: 0, n1: 10 }, // SubhanAllah
  { id: "s2-amal" as SId, i: 0, a: 0.4, b: 0.58, n0: 10, n1: 22 }, // Alhamdulillah
  { id: "s2-amal" as SId, i: 0, a: 0.64, b: 0.84, n0: 22, n1: 36 }, // Allahu Akbar
  { id: "s2-amal" as SId, i: 1, a: 0.5, b: 0.78, n0: 36, n1: 46 }, // the thorn (its sparks fly when it is lifted)
  { id: "s2-amal" as SId, i: 1, a: 0.82, b: 1.0, n0: 46, n1: 56 }, // a kind word
];
const spf = (s: (typeof SP)[number]) => [T(s.id, s.i, s.a), T(s.id, s.i, s.b)] as const;
const SWEEP = () => [T("s3-duha", 2, 0.42), T("s3-duha", 2, 0.86)] as const;
const litAt = (f: number) => {
  let n = 0;
  SP.forEach((s) => {
    const [a, b] = spf(s);
    const k = ik(f, a + 10, b + 8);
    if (k > 0) n = Math.max(n, lerp(s.n0, s.n1, k));
  });
  return n;
};
const countAt = (f: number) => {
  const [a, b] = SWEEP();
  return Math.round(lerp(litAt(f), 360, ik(f, a, b)));
};

// ------------------------------------------------------------------ Irfan + the others, per place
const KFR = () => [T("s2-amal", 1, 0.04), T("s2-amal", 1, 0.3), T("s2-amal", 1, 0.5), T("s2-amal", 1, 0.62)] as const; // bend, lift, toss, boy arrives
const irfLane = (f: number): V3 => {
  const [bend, , , ] = KFR();
  const l0 = LANE0();
  const v = 1.45;
  const walkEnd = bend;
  const z = f <= walkEnd ? -2.5 - (v * (f - l0)) / 30 : -2.5 - (v * (walkEnd - l0)) / 30 - 0.7 * ik(f, KFR()[2] - 4, KFR()[3]);
  return [0.15 + Math.sin(f / 23) * 0.06 * (f <= walkEnd ? 1 : 0), 0, z];
};
const THORN_LIFT = () => [KFR()[0] + 10, KFR()[1]] as const;
const thornPos = (f: number): V3 => {
  const [, lift, toss] = KFR();
  const ir = irfLane(f);
  const ground = LANE.THORN;
  const hand: V3 = [ir[0] + 0.2, 1.05, ir[2] - 0.32];
  const gutter: V3 = [ir[0] - 1.05, 0.03, ir[2] - 0.15];
  if (f < THORN_LIFT()[0]) return ground;
  if (f < lift) return mix3(ground, hand, ik(f, THORN_LIFT()[0], lift));
  if (f < toss) return hand;
  const k = ik(f, toss, toss + 16);
  const p = mix3(hand, gutter, k);
  return [p[0], p[1] + Math.sin(k * Math.PI) * 0.5, p[2]];
};

const irfanPose = (f: number): { at: V3; face: V3; pose: Partial<MusafirPose>; hero: boolean } => {
  const p = placeAt(f);
  if (p === "room") {
    const go = ik(f, LN("s1-jodd", 1) + 52, LN("s1-jodd", 1) + 104);
    const x = lerp(-0.55, 2.0, go);
    const stretch = Math.sin(f / 9) * 0.5 + 0.5;
    return {
      at: [x, 0, lerp(-0.1, 0.25, go)],
      face: go > 0.02 ? [1, 0, 0.12] : [0.12, 0, 1],
      hero: true,
      pose: {
        ...base(f),
        walk: go > 0.02 && go < 0.98 ? 1 : 0,
        step: f / 4.4,
        lean: go > 0.02 ? 9 : 5,
        headTilt: go > 0.02 ? 4 : 10 + stretch * 8 * ck(f, LN("s1-jodd", 1) - 6, LN("s1-jodd", 1) + 50),
        armF: go > 0.02 ? [24, 40] : [24 + (1 - ck(f, LN("s1-jodd", 1) + 20, LN("s1-jodd", 1) + 46)) * 44, 40 + (1 - ck(f, LN("s1-jodd", 1) + 20, LN("s1-jodd", 1) + 46)) * 56], // front view: the arm swings in the frame plane, so [68, 96] = a hand rubbing the neck/jaw (150/120 made a hooked arm)
        armB: [6, 12],
        brow: -0.5,
        eyeOpen: 0.7,
        mouth: "neutral",
        look: 0.2,
      },
    };
  }
  if (p === "lane") {
    const [bend, lift, toss, boy] = KFR();
    const ir = irfLane(f);
    const bendK = ik(f, bend, bend + 14) * (1 - ik(f, lift + 6, toss + 6));
    const walking = f < bend - 2 || f > toss + 10;
    const talkK = ck(f, boy + 4, boy + 30) * (1 - ck(f, boy + 36, boy + 44));
    const phr = SP.slice(0, 3).some((s) => f >= spf(s)[0] && f <= spf(s)[1]);
    return {
      at: ir,
      face: [0, 0, -1],
      hero: true,
      pose: {
        ...base(f),
        walk: walking ? (f > toss + 10 && f > boy ? 0 : 1) : 0,
        step: f / 5.2,
        lean: 5 + bendK * 55,
        headTilt: 6 + bendK * 18,
        armF: bendK > 0.02 || (f > lift && f < toss + 8) ? [8 + bendK * 60 + ik(f, lift, toss) * 80 * (1 - ik(f, toss, toss + 8)), 30 + bendK * 30] : [24, 40],
        armB: [-6, 20],
        brow: phr ? 0.35 : 0.2,
        mouth: talkK > 0.05 || phr ? "open" : "smile",
        talk: talkK > 0.05 ? Math.abs(Math.sin(f / 3)) * 0.6 : phr ? Math.abs(Math.sin(f / 2.6)) * 0.4 : 0,
        look: 0.1,
      } as Partial<MusafirPose>,
    };
  }
  // the rooftop: two rak'ahs on the mat (stylised: qiyam, ruku, sujood, sujood, sitting, salaam), then he turns to us
  const t0 = CHHAT0() + 4;
  const at = CHHAT.MAT;
  const turn = ik(f, t0 + 150, t0 + 172);
  const face: V3 = [lerp(1, 0.05, turn), 0, lerp(0, 1, turn)];
  const sit = ik(f, t0 + 78, t0 + 90);
  const ruku = ik(f, t0 + 16, t0 + 30) * (1 - ik(f, t0 + 30, t0 + 42));
  const sj1 = ik(f, t0 + 56, t0 + 70) * (1 - ik(f, t0 + 76, t0 + 86));
  const sj2 = ik(f, t0 + 98, t0 + 108) * (1 - ik(f, t0 + 116, t0 + 124));
  const kneel = f < t0 + 52 ? 0 : f < t0 + 130 ? Math.max(sit, ik(f, t0 + 52, t0 + 62)) : 1;
  const sajda = Math.max(sj1, sj2);
  const standing = f < t0 + 52;
  return {
    at: [at[0], 0, at[2]],
    face,
    hero: false,
    pose: {
      ...base(f),
      kneel,
      lean: standing ? 3 + ruku * 78 : 6 + sajda * 62,
      headTilt: standing ? 8 - ruku * 8 : 8 + sajda * 12,
      armF: standing ? [lerp(34, 12, ruku), lerp(104, 10, ruku)] : sajda > 0.1 ? [lerp(36, 62, sajda), 24] : [26, 20],
      armB: standing ? [lerp(30, 8, ruku), lerp(100, 10, ruku)] : sajda > 0.1 ? [lerp(30, 56, sajda), 24] : [22, 20],
      brow: 0.25,
      mouth: f > t0 + 150 ? "smile" : "neutral",
      eyeOpen: sajda > 0.5 ? 0.15 : f > t0 + 150 ? 0.9 : 0.55,
      look: f > t0 + 150 ? 0 : 0.1,
    } as Partial<MusafirPose>,
  };
};

const actorsAt = (f: number): Puppet3DActor[] => {
  const p = placeAt(f);
  const ir = irfanPose(f);
  const out: Puppet3DActor[] = [{ key: "irfan", at: ir.at, face: ir.face, h: 1.72, look: IRFAN, pose: ir.pose, hero: ir.hero, light: "r" }];
  if (p === "lane") {
    const [, , , boy] = KFR();
    out.push({ key: "chai", at: [-1.15, 0, LANE.STALL[2] - 0.15], face: [0.5, 0, 0.9], h: 1.64, look: CHAIWALA, pose: { ...base(f), pour: true, mouth: "smile", brow: 0.3, armF: [40, 80], armB: [10, 30] } as Partial<MusafirPose> });
    const ir0 = irfLane(f);
    const bz = lerp(-26, ir0[2] - 0.8, ik(f, boy - 40, boy + 2));
    const arrived = f > boy + 2;
    out.push({
      key: "boy",
      at: [-0.3, 0, bz],
      face: [0.35, 0, 1],
      h: 1.22,
      look: BOY,
      pose: {
        ...base(f),
        walk: arrived ? 0 : 1,
        step: f / 4.2,
        mouth: arrived && f > boy + 22 ? "smile" : "neutral",
        brow: arrived && f > boy + 22 ? 0.5 : 0.1,
        armF: arrived && f > boy + 26 ? [44, 100] : [10, 20],
        armB: [-4, 14],
        headTilt: -3,
      } as Partial<MusafirPose>,
    });
  }
  return out;
};

// ------------------------------------------------------------------ camera per place
const ROOM_IRF: V3 = [-0.55, 0, -0.1];
const HOLO_ROOM: V3 = [0.7, 0, -0.5];
const shotAt = (f: number): ShotOut => {
  const p = placeAt(f);
  if (p === "room") {
    const w0 = sh([-0.3, 1.3, 1.5], [-0.5, 1.36, -0.1], 33);
    const w1 = sh([-0.42, 1.34, 1.15], [-0.55, 1.4, -0.1], 31);
    const w2 = sh([0.1, 1.2, 4.3], [0.08, 0.98, -0.2], 42);
    const w3 = sh([0.22, 1.2, 4.0], [0.1, 1.0, -0.2], 41);
    const a = 70;
    const b = 118;
    const c = LN("s1-jodd", 1) - 4;
    const ir = irfanPose(f).at;
    let s: Shot;
    if (f < a) s = moveShot(f, 0, a, w0, w1);
    else if (f < b) s = moveShot(f, a, b, w1, w2);
    else if (f < c) s = moveShot(f, b, c, w2, w3);
    else s = moveShot(f, c, LANE0(), w3, sh([ir[0] * 0.5 + 0.7, 1.25, 3.2], [ir[0] * 0.7 + 0.2, 1.05, 0.1], 40));
    return { place: p, shot: s, focus: [ir[0], 1.2, ir[2]], range: 6 };
  }
  if (p === "lane") {
    const l0 = LANE0();
    const [bend, lift, toss, boy] = KFR();
    const ir = irfLane(f);
    const track = (off: V3, y: number): Shot => sh([ir[0] + off[0], y, ir[2] + off[2]], [ir[0], 1.15, ir[2]], 40);
    const kA = ik(f, l0, T("s2-amal", 0, 0.62));
    const kB = ik(f, T("s2-amal", 0, 0.62), bend + 2);
    let s: Shot;
    if (f < T("s2-amal", 0, 0.62)) s = moveShot(f, l0, T("s2-amal", 0, 0.62), track([-0.5, 0, -4.6], 1.45), track([1.35, 0, -3.3], 1.35));
    else if (f <= bend + 2) s = moveShot(f, T("s2-amal", 0, 0.62), bend + 2, track([1.35, 0, -3.3], 1.35), track([1.5, 0, -1.7], 1.2));
    else if (f < lift) {
      // down to the thorn: a macro at ground level
      s = moveShot(f, bend + 2, bend + 14, track([1.5, 0, -1.7], 1.2), sh([0.85, 0.34, LANE.THORN[2] + 1.6], [0.2, 0.12, LANE.THORN[2]], 34));
    } else if (f < toss + 6) {
      s = moveShot(f, lift - 14, lift + 10, sh([0.85, 0.34, LANE.THORN[2] + 1.6], [0.2, 0.12, LANE.THORN[2]], 34), sh([0.55, 1.1, ir[2] - 2.9], [0.05, 0.95, ir[2] - 0.1], 56));
    } else {
      s = moveShot(f, toss + 6, boy + 8, sh([0.55, 1.1, ir[2] - 2.9], [0.05, 0.95, ir[2] - 0.1], 56), sh([1.95, 1.15, ir[2] - 0.4], [-0.05, 1.0, ir[2] - 0.4], 68));
    }
    void kA;
    void kB;
    return { place: p, shot: s, focus: [ir[0], 1.1, ir[2]], range: 7 };
  }
  // rooftop
  const c0 = CHHAT0();
  const [s0, s1] = SWEEP();
  const hologramAt = CHHAT.HOLO;
  const w0 = sh([0.5, 1.05, 3.9], [0.55, 0.72, -0.2], 40);
  const wA = sh([0.5, 1.5, 5.3], [0.5, 0.95, -0.9], 44);
  const w2 = sh([0.38, 1.75, 5.9], [0.5, 1.0, -0.9], 46);
  const face0 = sh([0.6, 1.04, 3.4], [0.6, 1.04, -0.2], 30);
  const face1 = sh([0.6, 1.04, 3.0], [0.6, 1.04, -0.2], 29);
  let s: Shot;
  const endCut = LN("s3-duha", 3) - 10;
  if (f < s0) s = moveShot(f, c0, s0, w0, wA);
  else if (f < endCut - 30) s = moveShot(f, s0, endCut - 30, wA, w2);
  else if (f < endCut + 18) s = moveShot(f, endCut - 30, endCut + 18, w2, face0);
  else s = moveShot(f, endCut + 18, B("s3-duha"), face0, face1);
  void s1;
  void hologramAt;
  const ir = irfanPose(f).at;
  return { place: p, shot: s, focus: f >= endCut + 10 ? [0.6, 1.1, -0.2] : [ir[0], 1.0, ir[2]], range: f >= endCut + 10 ? 4 : 8 };
};

/** the body-map's place + the way it faces (always towards the camera, so it never turns edge-on) */
const holoAt = (f: number): { at: V3; yaw: number; scale: number; appear: number } => {
  const p = placeAt(f);
  const cam = shotAt(f).shot.pos;
  let at: V3;
  let scale = 1;
  if (p === "room") at = HOLO_ROOM;
  else if (p === "lane") {
    const ir = irfLane(f);
    at = [ir[0] + 0.95, 0, ir[2] + 0.55];
    scale = 0.92;
  } else {
    at = CHHAT.HOLO;
    scale = f >= END0() - 40 ? 0.9 : 1;
  }
  const yaw = Math.atan2(cam[0] - at[0], cam[2] - at[2]);
  const appear = p === "room" ? ik(f, 14, 118) : 1;
  return { at, yaw, scale, appear };
};

// ------------------------------------------------------------------ 3D world
const World: React.FC<{ f: number; so?: Shot; sharp?: boolean; holoO?: { at: V3; scale: number } }> = ({ f, so, sharp, holoO }) => {
  const t = f / 30;
  const { place, shot: shot0, focus, range } = shotAt(f);
  const shot = so ?? shot0;
  const actors = actorsAt(f);
  const holo0 = holoAt(f);
  const holo = holoO ? { ...holo0, at: holoO.at, scale: holoO.scale, yaw: Math.atan2(shot.pos[0] - holoO.at[0], shot.pos[2] - holoO.at[2]) } : holo0;
  const lit = litAt(f);
  const [sw0, sw1] = SWEEP();
  const sweep = ik(f, sw0, sw1);
  const ir = irfanPose(f).at;
  const mouth: V3 = [ir[0], 1.55, ir[2] + (place === "lane" ? -0.1 : 0)];
  // one burst at a time (the sparks for the point that lights next)
  let burst: { k: number; n: number; to: V3[] } | null = null;
  SP.forEach((s, bi) => {
    const [a, b] = spf(s);
    const k = ck(f, a, b);
    if (k > 0 && k < 1) {
      const from: V3 = bi === 3 ? thornPos(f) : mouth;
      const targets = Array.from({ length: 6 }, (_, j) => mapNodeWorld(s.n0 + (j / 6) * (s.n1 - s.n0), holo.at, holo.yaw, holo.scale));
      burst = { k, n: 12 + (bi % 2) * 4, to: targets };
      void from;
    }
  });
  const sparkFrom: V3 = (() => {
    const bi = SP.findIndex((s) => {
      const [a, b] = spf(s);
      return f >= a && f <= b;
    });
    return bi === 3 ? thornPos(f) : mouth;
  })();
  const th = placeAt(f) === "lane" ? thornPos(f) : LANE.THORN;
  return (
    <>
      <CameraRig shot={shot} />
      {place === "room" && <IrfanRoom t={t} alarm={f < 44 ? 1 : 0} light={0} />}
      {place === "lane" && <Qasba t={t} thorn={1} thornAt={th} />}
      {place === "chhat" && <Chhat t={t} />}
      <BodyMap t={t} at={holo.at} yaw={holo.yaw} scale={holo.scale} lit={lit} sweep={sweep} appear={holo.appear} glow={1 + sweep * 0.6} />
      {burst && <Streaks from={sparkFrom} to={(burst as { to: V3[] }).to} k={(burst as { k: number }).k} n={(burst as { n: number }).n} />}
      {actors.map((a) => (
        <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.26} opacity={0.3} />
      ))}
      <PostFX focus={focus} range={sharp ? 80 : range} bloom={0.55} saturation={place === "room" ? 0.1 : 0.2} contrast={0.12} brightness={place === "room" ? 0.03 : 0} />
    </>
  );
};

/** The 2D puppets (the player draws `render` inside its SVG). */
const Picture: React.FC<{ f: number; so?: Shot }> = ({ f, so }) => {
  const actors = actorsAt(f);
  const p = placeAt(f);
  const dim = p === "room" ? "brightness(0.92) sepia(0.06)" : undefined;
  return <Puppets3D shot={so ?? shotAt(f).shot} actors={actors} filter={dim ? () => dim : undefined} />;
};

// ------------------------------------------------------------------ Hadith card (Arabic from films/teen-sau-saath-jodd/source.md, Muslim 720)
const CARDS = (): CardDef[] => [
  {
    from: CARD0(),
    to: CARD1(),
    arabic: ["وَيُجْزِئُ مِنْ ذَلِكَ رَكْعَتَانِ", "يَرْكَعُهُمَا مِنَ الضُّحَى"],
    translit: "Wa yujzi'u min dhalika rak'atani yarka'uhuma minad-duha.",
    tarjuma: { ur: "Aur in sab ki jagah, do rakat Duha kaafi hain.", en: "And in place of all of that, two rak'ahs of Duha are enough." },
  },
];
const cardAt = (f: number) => CARDS().find((c) => f >= c.from && f < c.to);
const CardLayer: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  useAmiriQuran();
  const c = cardAt(f);
  if (!c) return null;
  const k = Math.min(interpolate(f, [c.from, c.from + 12], [0, 1], { extrapolateRight: "clamp" }), interpolate(f, [c.to - 10, c.to], [1, 0], { extrapolateLeft: "clamp" }));
  const sweep = interpolate(f, [c.from + 6, c.to - 12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return <HadithCard c={c} lang={lang} k={k} t={f / 30} sweep={sweep} source="Sahih Muslim 720" arSize={100} trSize={50} />;
};

// ------------------------------------------------------------------ overlay
const textStyle = (size: number, color = "#ffe27a"): React.CSSProperties => ({
  fontFamily: "Inter, 'DejaVu Sans', sans-serif",
  fontWeight: 900,
  fontSize: size,
  color,
  textAlign: "center",
  WebkitTextStroke: `${Math.round(size / 9)}px #1a1008`,
  paintOrder: "stroke fill",
  textShadow: "0 8px 18px rgba(0,0,0,0.5)",
});
const DIPS = (): { at: number; col: string; w: number }[] => [
  { at: LANE0(), col: "#fff8ea", w: 9 },
  { at: CHHAT0(), col: "#fff6e0", w: 9 },
];
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  useAmiriQuran();
  const dip = Math.max(0, ...DIPS().map((d) => 1 - Math.abs(f - d.at) / d.w));
  const dipCol = DIPS().reduce((b, d) => (Math.abs(f - d.at) < Math.abs(f - b.at) ? d : b)).col;
  const n = countAt(f);
  const showCount = f >= 52 && f < END0() - 4 && !cardAt(f);
  const pop = 1 + 0.12 * Math.max(0, ...SP.map((s) => 1 - Math.abs(f - spf(s)[1] - 8) / 10)) + 0.18 * (n >= 360 ? Math.max(0, 1 - (f - SWEEP()[1]) / 20) : 0);
  return (
    <AbsoluteFill>
      {f < 110 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 96, opacity: interpolate(f, [6, 16, 98, 110], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
          <div style={{ ...textStyle(40, "#ffffff"), background: "#d8352a", WebkitTextStroke: "0px", paintOrder: "normal", textShadow: "none", padding: "10px 26px", borderRadius: 10, maxWidth: 960, lineHeight: 1.1, letterSpacing: 1 }}>
            {tr(lang, { ur: "Jo kehta hai 'time nahi', use bhejna", en: "Send to a friend who says 'no time'" })}
          </div>
        </AbsoluteFill>
      )}
      {f >= LN("s1-jodd", 1) && f < LANE0() && (
        <AbsoluteFill style={{ alignItems: "flex-start", justifyContent: "flex-start", padding: "120px 0 0 70px", opacity: interpolate(f, [LN("s1-jodd", 1), LN("s1-jodd", 1) + 12, LANE0() - 12, LANE0()], [0, 0.9, 0.9, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
          <div style={{ ...textStyle(40, "#fff2d0"), WebkitTextStroke: "5px #1a1008", letterSpacing: 2 }}>{tr(lang, { ur: "EK MISAAL", en: "AN EXAMPLE" })}</div>
        </AbsoluteFill>
      )}
      {showCount && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: f < 110 ? 190 : 150, opacity: Math.min(1, (f - 52) / 14) }}>
          <div style={{ ...textStyle(150), transform: `scale(${pop})`, lineHeight: 1 }}>
            {n}
            <span style={{ fontSize: 80, color: "#fff2d0" }}> / 360</span>
          </div>
          <div style={{ ...textStyle(34, "#fff2d0"), WebkitTextStroke: "4px #1a1008", marginTop: 6 }}>{tr(lang, { ur: "jodd ka sadqa", en: "joints' charity" })}</div>
        </AbsoluteFill>
      )}
      <CardLayer f={f} lang={lang} />
      {f >= END0() && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 170, opacity: Math.min(1, (f - END0()) / 12) }}>
          <div style={{ ...textStyle(88), maxWidth: 1000, lineHeight: 1.08 }}>{tr(lang, { ur: "Do rakat… 360 sadqe.", en: "Two rak'ahs… 360 charities." })}</div>
          <div style={{ ...textStyle(34, "#fff2d0"), WebkitTextStroke: "4px #1a1008", marginTop: 18, maxWidth: 900 }}>{tr(lang, { ur: "Sahih Muslim 720 · 1007", en: "Sahih Muslim 720 · 1007" })}</div>
        </AbsoluteFill>
      )}
      {dip > 0 && <AbsoluteFill style={{ background: dipCol, opacity: io(dip) }} />}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (real CC0 recordings in public/sfx/real)
const sfx = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const sfxList = (): FilmVisuals["sfx"] => [
  sfx("phone-vibrate.mp3", 2, 0.22, 44),
  sfx("room-fan.mp3", 0, 0.16, LANE0()),
  sfx("magic-shimmer.mp3", 40, 0.28),
  sfx("door.mp3", LANE0() - 18, 0.3),
  sfx("city-street.mp3", LANE0(), 0.18, CARD0()),
  sfx("footsteps-stone.mp3", LANE0() + 4, 0.22, KFR()[0]),
  sfx("crows.mp3", LANE0() + 20, 0.12, KFR()[0] + 40),
  sfx("bicycle-bell.mp3", T("s2-amal", 0, 0.7), 0.16),
  ...SP.map((s) => sfx("magic-shimmer.mp3", spf(s)[0] + 6, 0.22)),
  sfx("pebbles.mp3", KFR()[2] + 6, 0.2),
  sfx("birds.mp3", CHHAT0(), 0.16, B("s3-duha")),
  sfx("breeze.mp3", CHHAT0(), 0.14, B("s3-duha")),
  sfx("pigeon.mp3", CHHAT0() + 30, 0.14, CHHAT0() + 130),
  sfx("magic-shimmer.mp3", SWEEP()[0], 0.4),
  { file: "sfx/chime.wav", at: END0(), volume: 0.3 },
];

// ------------------------------------------------------------------ cover (owner's high-CTR model, new-film 3c): the tired morning on top, the lit 360 below
const ThumbPanel: React.FC<{ f: number; so: Shot; tint: string; holoO?: { at: V3; scale: number } }> = ({ f, so, tint, holoO }) => (
  <AbsoluteFill style={{ background: "#0a0c12" }}>
    <World3D w={VW} h={VH}>
      <World f={f} so={so} sharp holoO={holoO} />
    </World3D>
    <svg width={VW} height={VH} viewBox={`0 0 ${VW} ${VH}`} style={{ position: "absolute", inset: 0 }}>
      <Picture f={f} so={so} />
    </svg>
    <AbsoluteFill style={{ background: tint, mixBlendMode: "multiply" }} />
  </AbsoluteFill>
);
const ThumbSplit: React.FC<{ lang: Lang }> = ({ lang }) => (
  <HighCtrThumb
    top={<ThumbPanel f={10} so={sh([-0.2, 1.3, 1.45], [-0.45, 1.34, -0.1], 33)} tint="#9db0dc" />}
    bottom={<ThumbPanel f={END0() + 12} so={sh([0.85, 1.05, 2.1], [0.95, 0.9, -0.6], 55)} holoO={{ at: [1.5, 0, -1.3], scale: 0.85 }} tint="#ffe9b8" />}
    topShift={-720}
    bottomShift={-420}
    label={lang === "en" ? "THIS MORNING'S ACCOUNT" : "SUBAH KA HISAAB"}
    lines={lang === "en" ? ["360 JOINTS,", "CHARITY PAID?"] : ["360 JODD KA", "SADQA DIYA?"]}
    ribbon="Sahih Muslim 720 · 1007"
  />
);

const beatsOf = (id: SId) => Object.keys(L).filter((k) => k.startsWith(id + "#")).sort().map((k) => L[k]);
const scene = (id: SId): SceneVisual => ({
  nominal: [A(id), B(id)],
  beats: beatsOf(id),
  world: (f) => <World f={f} />,
  render: (f) => <Picture f={f} />,
});

export const teenSauSaathJoddVisuals: FilmVisuals = {
  scenes: Object.fromEntries(SIDS.map((id) => [id, scene(id)])),
  sfx: sfxList(),
  thumbnails: [ThumbSplit],
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
  noCaptions: (f) => !!cardAt(f),
  inspect: (f: number, _ctx: SceneCtx) => {
    const p = placeAt(f);
    const a = actorsAt(f);
    return {
      closeUp: (p === "room" && f < 70) || f >= LN("s3-duha", 3) - 10,
      shot: shotAt(f).shot,
      actors: a.map((x) => ({ key: x.key, at: x.at, h: x.pose.kneel ? x.h * 0.62 : x.h, face: x.face })),
      solids: p === "room" ? [[ROOM.L - 1, ROOM.L, 0, 3, -3, 6], [ROOM.R, ROOM.R + 1, 0, 3, -3, 6], [-3, 3, 0, 3, ROOM.BACK - 1, ROOM.BACK]] : [],
    };
  },
};
