// Nazar Se Hifazat (nazar-se-hifazat, Short 9:16, Sahih al-Bukhari 3371 + Sahih Muslim 2708): Hybrid 3D Real, MODERN world.
// Owner (2026-12-18): "hybrid 3d modern world me 2.5d puppet" (the first Ink version was all front-facing, flat). Now a real 3D camera in
// a modern flat at night (window with a lit city, sofa, rug, lamp) and a modern city street at dusk (glass towers, lamps, cars, a hotel),
// with our 2D look-pool puppets standing in it (front / side / back / top views from the camera), and close-up faces over a blurred 3D room.
// A dua reel: the narrator speaks the Arabic dua FIRST, then its tarjuma; the Arabic glows on screen (AmiriQuran, harakat from the Bukhari text),
// the roman under each phrase. Dark wisps (no figures) leave the room through the window. The Prophet ﷺ, Ibrahim, Hasan and Husain are never
// drawn; unnamed mother, child, grandmother and a traveller only (tasawwur, said in the description).
// People (look pool, logged): maa 9001 p0, ladka 9002 p1, nani 9003 p2, naujawan 9005 p2.
// Nominal frames = the Urdu voice clock (NazarSeHifazatClock).

import React from "react";
import { AbsoluteFill } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx, type SceneVisual } from "../film/types";
import { useAmiriQuran } from "../film/Tilawat";
import { blink, VH, VW } from "../kit";
import { CameraRig, moveShot, PostFX, Blob, type Shot, type V3 } from "../../three-d/library/World3D";
import { RealSebLights } from "../../three-d/library/RealOrchard";
import { SebSky } from "../../three-d/library/Orchard3D";
import { Dust3D, Shafts3D } from "../../three-d/library/Feel3D";
import { ModernFlat, ModernStreet, RM, ST, SuitCase, Wisps3D } from "../../three-d/library/RealModern";
import { Puppets3D, type Puppet3DActor } from "../library/Puppet3D";
import type { Look, MusafirPose } from "../Musafir";
import { MusafirFront, type FrontPose } from "../FrontFace";
import { poolLook, poolScale } from "../library/LookPool";
import { L, R } from "./NazarSeHifazatClock";

type SId = keyof typeof R;
const SIDS = Object.keys(R) as SId[];
const cl = (v: number) => Math.max(0, Math.min(1, v));
const ck = (f: number, a: number, b: number) => cl((f - a) / Math.max(1, b - a));
const io = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const ik = (f: number, a: number, b: number) => io(ck(f, a, b));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const sn = (f: number, p: number, ph = 0) => Math.sin(f / p + ph);
const sh = (pos: V3, at: V3, fov = 40, roll = 0): Shot => ({ pos, at, fov, roll });
const drift = (f: number, s: Shot, a = 0.02): Shot => ({ ...s, pos: [s.pos[0] + sn(f, 37) * a, s.pos[1] + sn(f, 29) * a * 0.7, s.pos[2] + sn(f, 43) * a * 0.5] });

// ------------------------------------------------------------------ people (random look pool, logged in films/look-pool-log.json)
const MAA: Partial<Look> = poolLook("maa", 9001, 0);
const LADKA: Partial<Look> = poolLook("ladka", 9002, 1);
const NANI: Partial<Look> = poolLook("nani", 9003, 2);
const NAUJ: Partial<Look> = poolLook("naujawan", 9005, 2);
const H_M = 1.7 * poolScale("maa");
const H_C = 1.72 * poolScale("ladka");
const H_N = 1.62 * poolScale("nani");
const H_T = 1.76 * poolScale("naujawan");
const base = (f: number, seed: number): Partial<MusafirPose> => ({ time: f / 30, step: 0, walk: 0, eyeOpen: blink(f, seed) });

// ------------------------------------------------------------------ key frames (the Urdu voice)
const L1 = L["s1-maa#0"];
const L2 = L["s1-maa#1"];
const L3 = L["s2-dua#0"];
const L4 = L["s2-dua#1"];
const L5 = L["s3-jagah#0"];
const L6 = L["s4-sawal#0"];
const T = {
  ar1: L3 + 8,
  ar2: L3 + 78,
  ar3: L3 + 142,
  tj1: L4 + 40,
  tj2: L4 + 112,
  tj3: L4 + 190,
  w1: L4 + 122,
  w2: L4 + 156,
  w3: L4 + 205,
};
const K = {
  FACE_M: 104, // the mother's worry
  LINE: L2 + 3, // three generations
  CALM: 340, // the child calms
  CALM_W: 430,
  PRAY: R["s2-dua"][0],
  BACK: 750, // wisps leave through the window
  WALK: R["s3-jagah"][0],
  DUA: 1108,
  DOOR: 1190,
  HOME: R["s4-sawal"][0],
  FACE_E: L6 + 70,
  END_CARD: L6 + 88,
};

// ------------------------------------------------------------------ people on stage
const P = (key: string, look: Partial<Look>, h: number, at: V3, face: V3, pose: Partial<MusafirPose>, extra: Partial<Puppet3DActor> = {}): Puppet3DActor => ({ key, at, face, h, look, pose, light: "r", ...extra });

const cry = (f: number) => ({ eyeOpen: 0.3 + 0.12 * Math.sin(f / 5), brow: -0.7, mouth: "sad" as const, headTilt: 9 + 2 * sn(f, 6), look: 0.2 });
const calmKid = (k: number) => ({ eyeOpen: lerp(0.25, 1, ck(k, 0.2, 0.8)), brow: lerp(-0.5, 0.25, k), mouth: (k > 0.6 ? "smile" : "neutral") as "smile" | "neutral", headTilt: lerp(9, 0, k), look: 0 });

/** s1 + s4: mother, child, (grandmother) in the flat. `k` = how calm the child is (0 crying .. 1 calm). */
const flatPeople = (f: number, k: number, who: { nani?: boolean; hand?: boolean; arrangement?: "front" | "row" | "home" }): Puppet3DActor[] => {
  const arr = who.arrangement ?? "front";
  const out: Puppet3DActor[] = [];
  const kid = k < 0.5 ? { ...cry(f), ...(k > 0 ? {} : {}) } : calmKid(k);
  const mAt: V3 = arr === "row" ? [-0.15, 0, -0.1] : arr === "home" ? [0.15, 0, -0.35] : [0.3, 0, -0.35];
  const cAt: V3 = arr === "row" ? [1.15, 0, 0.1] : arr === "home" ? [-0.5, 0, 0.0] : [-0.3, 0, 0.0];
  const nAt: V3 = arr === "row" ? [-1.6, 0, -0.3] : [1.05, 0, -0.6];
  out.push(
    P("maa", MAA, H_M, mAt, arr === "row" ? [0.7, 0, 0.7] : [-0.25, 0, 1], { ...base(f, 5), lean: 3, headTilt: -3 + 2 * sn(f, 31), armF: who.hand ? [68, 12] : [10, 18], armB: [4, 14], brow: k < 0.5 ? -0.35 : 0.3, mouth: k < 0.6 ? "neutral" : "smile", look: -0.4 }, { hero: true }),
  );
  out.push(P("ladka", LADKA, H_C, cAt, arr === "row" ? [-0.5, 0, 1] : [0.3, 0, 1], { ...base(f, 9), lean: 2, armF: [6, 12], armB: [2, 10], ...kid }));
  if (who.nani) out.push(P("nani", NANI, H_N, nAt, arr === "row" ? [0.8, 0, 0.6] : [-0.6, 0, 0.8], { ...base(f, 13), lean: 4, headTilt: 3, armF: [10, 20], armB: [6, 16], brow: 0.3, mouth: "smile", look: 0.2 }));
  return out;
};

/** s2: mother and child kneel on the rug and pray (dua hands), eyes soft */
const prayers = (f: number, at: V3, face: V3, glow: number): Puppet3DActor[] => {
  const pr = (seed: number, tilt: number): Partial<MusafirPose> => ({ ...base(f, seed), kneel: 1, lean: 5, headTilt: tilt + 1.5 * sn(f, 27, seed), armF: [48, 78], armB: [48, 78], eyeOpen: 0.22 + 0.1 * Math.sin(f / 40 + seed), brow: 0.15 + 0.3 * glow, mouth: glow > 0.6 ? "smile" : "neutral", look: -0.2 });
  const side: V3 = [face[2] * 0.75, 0, -face[0] * 0.75];
  return [
    P("maa", MAA, H_M, at, face, pr(5, 6), { hero: true }),
    P("ladka", LADKA, H_C, [at[0] + side[0], 0, at[2] + side[2]], face, pr(9, 8)),
  ];
};

/** s3: the traveller walks the pavement, stops at the hotel, back to the camera */
const WALK_X = ST.X + 5.2;
const trav = (f: number): { a: Puppet3DActor; z: number; x: number } => {
  if (f < K.DUA) {
    const k = ck(f, K.WALK, K.DUA);
    const z = lerp(4.5, -3.0, io(k));
    return { z, x: WALK_X, a: P("tr", NAUJ, H_T, [WALK_X, 0, z], [0, 0, -1], { ...base(f, 5), walk: 1, step: f / 3.3, lean: 4, headTilt: 2, armF: [10, 12], armB: [-8, 12], brow: 0.1, mouth: "neutral", look: 0.2 }, { hero: true, light: "l" }) };
  }
  const k = ck(f, K.DUA, K.DOOR);
  const z = lerp(-3.0, ST.HOTEL_Z + 0.3, io(k));
  const standing = f >= K.DOOR - 6;
  const x = lerp(WALK_X, ST.X + 5.6, ik(f, K.DOOR - 30, K.DOOR + 10));
  const face: V3 = f < K.DOOR - 40 ? [0.2, 0, -1] : [1, 0, 0];
  return { z, x, a: P("tr", NAUJ, H_T, [x, 0, z], face, { ...base(f, 5), walk: standing ? 0 : 1, step: f / 3.4, lean: 3, headTilt: -2, armF: standing ? [60 + 14 * ik(f, K.DOOR + 10, K.DOOR + 40), 50] : [10, 12], armB: standing ? [58, 52] : [-8, 12], brow: 0.3, mouth: "neutral", look: 0.3 }, { hero: true, light: "l" }) };
};

// ------------------------------------------------------------------ the shot plan
const TONE = {
  night: "brightness(1.02) saturate(1.08)",
  warm: "brightness(1.04) saturate(1.1) sepia(0.1)",
  dusk: "brightness(1.0) saturate(1.1) hue-rotate(-3deg)",
};
type Kind = "face" | "world";
type FaceSpec = { who: "maa" | "ladka" | "nani" | "nauj"; pose: Partial<FrontPose>; s0?: number; push?: number; x?: number; y?: number; light?: "l" | "r"; a: number; b: number };
type Plan = { kind: Kind; shot: Shot; focus: V3; range: number; actors: Puppet3DActor[]; face?: FaceSpec; tone?: string; bloom?: number; beam?: boolean; glow?: { at: V3; i: number }; street?: boolean; extra?: React.ReactNode };
const empty: Puppet3DActor[] = [];
const faceBg = (f: number, pos: V3, at: V3, extra: Partial<Plan>): Plan => ({ kind: "face", shot: drift(f, sh(pos, at, 40), 0.012), focus: pos, range: 0.3, actors: empty, ...extra });

const wispFrom: V3 = [-0.2, 1.0, -0.7];
const wispTo: V3 = [-0.2, 1.7, RM.Z0 - 0.5];

const planAt = (f: number): Plan => {
  // ---------------------------------------------------------------- s1: a crying child, a worried mother, the old dua
  if (f < K.FACE_M) {
    // frame 0: mother + crying child in the flat, the lit window and city behind; the camera pushes in and drifts round
    const s = moveShot(f, 0, K.FACE_M, sh([2.3, 1.0, 4.0], [0.1, 0.72, -0.3], 46), sh([1.3, 1.05, 3.0], [0.1, 0.78, -0.3], 44));
    return { kind: "world", shot: drift(f, s, 0.012), focus: [0.1, 0.9, -0.3], range: 5, actors: flatPeople(f, 0, { hand: true }), tone: TONE.night };
  }
  if (f < K.LINE)
    return faceBg(f, [0.9, 1.4, 1.6], [-0.9, 1.4, -4.0], {
      range: 9,
      face: { who: "maa", a: K.FACE_M, b: K.LINE, s0: 1.75, push: 0.2, y: 1450, light: "r", pose: { brow: -0.45, lookX: lerp(-0.5, -0.3, ck(f, K.FACE_M, K.LINE)), lookY: 0.15, mouth: "neutral", tilt: -3, turn: -0.15 } },
      tone: TONE.night,
    });
  if (f < K.CALM) {
    // three generations in a row: the camera slides from grandmother to the child; a gold glow travels with it ("the dua goes down")
    const k = ck(f, K.LINE, K.CALM);
    const s = moveShot(f, K.LINE, K.CALM, sh([-2.3, 1.1, 3.8], [-1.4, 0.95, -0.3], 52), sh([1.8, 1.1, 3.6], [0.8, 0.95, 0.0], 50));
    return { kind: "world", shot: drift(f, s, 0.01), focus: [lerp(-1.5, 0.9, k), 0.95, 0], range: 5, actors: flatPeople(f, 0, { nani: true, arrangement: "row", hand: true }), tone: TONE.night, glow: { at: [lerp(-1.6, 1.1, io(k)), 1.3, 0.9], i: 7 * Math.sin(Math.PI * Math.min(1, k * 1.1)) } };
  }
  if (f < K.CALM_W)
    return faceBg(f, [0.4, 0.95, 2.2], [-1.5, 1.2, -4.0], {
      range: 7,
      face: { who: "ladka", a: K.CALM, b: K.CALM_W, s0: 1.75, push: 0.15, y: 1450, light: "r", pose: { brow: lerp(-0.5, 0.3, ck(f, K.CALM, K.CALM_W)), eyeOpen: lerp(0.55, 1, ck(f, K.CALM + 20, K.CALM_W)), mouth: f > K.CALM + 50 ? "smile" : "sad", lookX: lerp(0.4, -0.2, ck(f, K.CALM, K.CALM_W)), lookY: lerp(0.6, 0.1, ck(f, K.CALM, K.CALM_W)), tilt: lerp(5, -1, ck(f, K.CALM, K.CALM_W)), turn: 0.1, tear: lerp(0.9, 0, ck(f, K.CALM, K.CALM + 60)) } },
      tone: TONE.warm,
    });
  if (f < K.PRAY) {
    // low angle on mother and the calm child, her hand on his head
    const s = moveShot(f, K.CALM_W, K.PRAY, sh([1.1, 0.42, 2.7], [0.15, 0.95, -0.3], 52), sh([0.5, 0.5, 2.4], [0.15, 1.0, -0.3], 48));
    return { kind: "world", shot: drift(f, s, 0.01), focus: [0.15, 0.9, -0.3], range: 4.5, actors: flatPeople(f, 1, { hand: true }), tone: TONE.warm };
  }
  // ---------------------------------------------------------------- s2: the dua (Arabic first), then the tarjuma; the wisps leave through the window
  if (f < K.BACK) {
    const k = ck(f, K.PRAY, K.BACK);
    const s = moveShot(f, K.PRAY, K.BACK, sh([-1.0, 1.85, 3.0], [0.35, 0.9, 0.0], 44), sh([1.2, 1.55, 3.0], [0.4, 0.8, 0.0], 40));
    return { kind: "world", shot: drift(f, s, 0.012), focus: [0.4, 0.7, 0.0], range: 4, actors: prayers(f, [0.1, 0, 0.0], [0.15, 0, 1], 0), tone: TONE.night, beam: true, bloom: 0.5, glow: { at: [0.4, 1.6, 0.4], i: 2 + 2 * Math.sin(k * 6) } };
  }
  if (f < R["s2-dua"][1]) {
    const k = ck(f, K.BACK, R["s2-dua"][1]);
    const w = ik(f, T.w1, T.w3 + 30);
    const s = moveShot(f, K.BACK, R["s2-dua"][1], sh([-0.1, 1.2, 2.9], [-0.2, 1.35, -3.6], 52), sh([-0.2, 1.15, 1.9], [-0.2, 1.4, -3.8], 48));
    return {
      kind: "world",
      shot: drift(f, s, 0.01),
      focus: [0.5, 1.2, -2.2],
      range: 10,
      actors: prayers(f, [0.1, 0, -0.5], [0, 0, -1], w),
      tone: TONE.night,
      beam: true,
      bloom: 0.5 + 0.3 * w,
      glow: { at: [0.4, 1.5, -0.2], i: 2 + 4 * w },
      extra: <Wisps3D f={f} from={wispFrom} to={wispTo} t0={T.w1 - 30} t1={T.w3 + 10} n={22} />,
    };
  }
  // ---------------------------------------------------------------- s3: a new place: a modern street at dusk, a hotel
  if (f < K.DUA) {
    // tracking: the camera walks backwards ahead of him; towers, lamps and cars converge behind him
    const tv = trav(f);
    const s = moveShot(f, K.WALK, K.DUA, sh([WALK_X - 1.7, 1.05, 0.2], [WALK_X, 1.0, 3.8], 48), sh([WALK_X - 1.9, 1.0, -6.0], [WALK_X, 1.0, -2.6], 46));
    return { kind: "world", shot: drift(f, s, 0.012), focus: [WALK_X, 1, tv.z], range: 6, actors: [tv.a], tone: TONE.dusk, street: true, extra: <SuitCase at={[tv.x - 0.55, 0, tv.z + 0.15]} yaw={0.3} /> };
  }
  if (f < K.DOOR) {
    // he steps off, stops and says the dua (open palms): the lit lobby blurs behind him
    return faceBg(f, [ST.X + 3.5, 1.45, ST.HOTEL_Z + 3.3], [ST.X + 10, 1.8, ST.HOTEL_Z - 1.2], {
      range: 10,
      face: { who: "nauj", a: K.DUA, b: K.DOOR, s0: 1.55, push: 0.15, y: 1250, light: "l", pose: { hands: "dua", handsUp: ik(f, K.DUA + 8, K.DUA + 40), brow: 0.35, lookX: lerp(0.1, -0.1, ck(f, K.DUA, K.DOOR)), lookY: 0.1, mouth: "neutral", tilt: -2, turn: 0.1, eyeOpen: 0.85 } },
      tone: TONE.dusk,
      street: true,
    });
  }
  if (f < K.HOME) {
    // the door opens, warm light spills over him (back view): low camera, slow orbit
    const tv = trav(f);
    const s = moveShot(f, K.DOOR, K.HOME, sh([ST.X + 2.4, 0.8, ST.HOTEL_Z + 3.6], [ST.X + 6.6, 1.2, ST.HOTEL_Z - 0.4], 52), sh([ST.X + 3.4, 0.85, ST.HOTEL_Z + 2.8], [ST.X + 6.9, 1.35, ST.HOTEL_Z - 0.4], 46));
    return { kind: "world", shot: drift(f, s, 0.012), focus: [ST.X + 6, 1.2, ST.HOTEL_Z], range: 8, actors: [tv.a], tone: TONE.warm, street: true, extra: <SuitCase at={[tv.x - 0.2, 0, tv.z + 0.7]} yaw={1.2} /> };
  }
  // ---------------------------------------------------------------- s4: back home: the question to the viewer
  if (f < K.FACE_E) {
    const s = moveShot(f, K.HOME, K.FACE_E, sh([1.0, 1.15, 3.7], [0.0, 0.95, -0.4], 48), sh([0.5, 1.1, 2.8], [0.0, 0.95, -0.4], 44));
    return { kind: "world", shot: drift(f, s, 0.01), focus: [0, 0.95, -0.3], range: 5, actors: flatPeople(f, 1, { nani: true, arrangement: "home", hand: true }), tone: TONE.warm, glow: { at: [0, 1.4, 0.8], i: 3 } };
  }
  return faceBg(f, [0.6, 1.3, 2.0], [-1.0, 1.3, -4.0], {
    range: 9,
    face: { who: "maa", a: K.FACE_E, b: R["s4-sawal"][1] + 200, s0: 1.7, push: 0.15, y: 1180 + 300 * ik(f, K.END_CARD - 12, K.END_CARD + 8), light: "r", pose: { brow: 0.45, lookX: 0, lookY: 0, mouth: "smile", tilt: 3, turn: 0.05 } },
    tone: TONE.warm,
    glow: { at: [0, 1.4, 0.8], i: 3 },
  });
};

// ------------------------------------------------------------------ 3D world: the flat at x = 0, the street at x = 60
const World: React.FC<{ f: number; plan?: Plan }> = ({ f, plan }) => {
  const t = f / 30;
  const p = plan ?? planAt(f);
  const inFlat = p.shot.pos[0] < 30;
  const warm = ik(f, T.w1, T.w3 + 30) * (f < K.WALK ? 1 : 0) + (f >= K.HOME ? 1 : 0);
  const door = ik(f, K.DOOR, K.DOOR + 40);
  const at: V3 = [p.focus[0], 0, p.focus[2]];
  return (
    <>
      <CameraRig shot={p.shot} />
      <SebSky u={inFlat ? 0.45 : 0.2} />
      {!inFlat && <RealSebLights u={0.2} at={at} shadow={24} boost={1.1} ambBoost={2.6} />}
      <group visible={inFlat}>
        <ModernFlat t={t} lamp={f >= K.PRAY && f < K.BACK ? 0.75 : 1} warm={Math.min(1, warm)} />
      </group>
      <group visible={!inFlat}>
        <ModernStreet t={t} lamps={1} door={door} />
      </group>
      {p.glow && <pointLight position={p.glow.at} color="#ffcc66" intensity={p.glow.i} distance={9} decay={1.7} />}
      {p.beam && <Shafts3D beams={[{ from: [0.3, RM.H, 0.1], to: [0.3, 0, 0.1], r: 1.0 }]} opacity={0.075} />}
      {inFlat && <Dust3D c={[0.3, 1.2, 0]} t={t} r={3.2} n={120} color="#ffe8b8" size={0.02} />}
      {p.extra}
      {p.actors
        .filter((a) => a.at[1] < 0.1)
        .map((a) => (
          <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.22} opacity={0.35} />
        ))}
      <PostFX focus={p.focus} range={p.range} bloom={p.bloom ?? 0.35} saturation={0.12} contrast={0.1} brightness={0.0} />
    </>
  );
};

// ------------------------------------------------------------------ 2D layer: puppets standing in the 3D, close-up faces
const LOOKOF = { maa: MAA, ladka: LADKA, nani: NANI, nauj: NAUJ } as const;

const FaceCU: React.FC<{ f: number; spec: FaceSpec; tone?: string }> = ({ f, spec, tone }) => {
  const k = ck(f, spec.a, spec.b);
  const s = (spec.s0 ?? 1.7) + (spec.push ?? 0.2) * io(k);
  const x = (spec.x ?? VW / 2) + sn(f, 46) * 10 + (1 - io(k)) * 14;
  const y = (spec.y ?? 1650) + sn(f, 53) * 5;
  return (
    <>
      <rect width={VW} height={VH} fill="#0a0c18" opacity={0.1} />
      <g transform={`translate(${x} ${y})`} style={tone ? { filter: tone } : undefined}>
        <MusafirFront x={0} y={0} s={s} look={LOOKOF[spec.who]} pose={{ t: f / 30, eyeOpen: blink(f, 5), ...spec.pose }} light={spec.light} />
      </g>
    </>
  );
};

const Picture: React.FC<{ f: number; ctx?: SceneCtx }> = ({ f }) => {
  const p = planAt(f);
  if (p.kind === "face" && p.face)
    return (
      <>
        {p.actors.length > 0 && <Puppets3D shot={p.shot} actors={p.actors} heroMinPx={0} filter={() => `${p.tone ?? ""} blur(1.5px)`} />}
        <FaceCU f={f} spec={p.face} tone={p.tone} />
      </>
    );
  if (!p.actors.length) return null;
  return <Puppets3D shot={p.shot} actors={p.actors} heroMinPx={0} filter={() => p.tone} />;
};

// ------------------------------------------------------------------ overlay: hook, the Arabic dua + tarjuma, end card
const AR = ["أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّةِ", "مِنْ كُلِّ شَيْطَانٍ وَهَامَّةٍ", "وَمِنْ كُلِّ عَيْنٍ لَامَّةٍ"];
const MEAN = {
  ur: ["Allah ke mukammal kalimaat ki panah", "har shaitan se, har zehreeli cheez se", "aur har buri nazar se"],
  en: ["in Allah's perfect words I seek refuge", "from every devil, every poisonous pest", "and from every evil eye"],
};
const ROMAN = ["A'udhu bi kalimatillahit-tammati", "min kulli shaytanin wa hammatin", "wa min kulli aynin lammah"];
const YEL = "#ffd25a";
const textStyle = (size: number, color = YEL): React.CSSProperties => ({
  fontFamily: "Inter, 'DejaVu Sans', sans-serif",
  fontWeight: 900,
  fontSize: size,
  color,
  textAlign: "center",
  WebkitTextStroke: `${Math.round(size / 9)}px #14100a`,
  paintOrder: "stroke fill",
  textShadow: "0 8px 18px rgba(0,0,0,0.45)",
});
const END_CARD = K.END_CARD;
const DUA_A = R["s2-dua"][0] + 6;
const DUA_B = R["s2-dua"][1] - 4;
const outE = (k: number) => 1 - Math.pow(1 - k, 3);

const Phrase: React.FC<{ f: number; at: number; ar: string; roman: string; mean: string; y: number; show: number }> = ({ f, at, ar, roman, mean, y, show }) => {
  const k = outE(ck(f, at, at + 18));
  const m = outE(ck(f, show, show + 16));
  const glow = 0.55 + 0.25 * Math.sin(f / 9);
  if (k <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, textAlign: "center", opacity: k, transform: `translateY(${(1 - k) * 22}px)` }}>
      <div style={{ fontFamily: "AmiriQuran, 'DejaVu Sans', serif", fontSize: 80, lineHeight: 1.2, direction: "rtl", color: "#ffe6a0", textShadow: `0 0 ${24 * glow}px rgba(245,198,79,${glow}), 0 4px 10px rgba(0,0,0,0.6)` }}>{ar}</div>
      <div style={{ fontFamily: "Inter, 'DejaVu Sans', sans-serif", fontWeight: 600, fontSize: 28, color: "#f4ecd8", opacity: 0.85, marginTop: 12, letterSpacing: 0.5, textShadow: "0 2px 6px #000" }}>{roman}</div>
      <div style={{ fontFamily: "Inter, 'DejaVu Sans', sans-serif", fontWeight: 800, fontSize: 40, color: "#ffe28a", marginTop: 8, opacity: m, transform: `translateY(${(1 - m) * 10}px)`, textShadow: "0 2px 8px #000" }}>{mean}</div>
    </div>
  );
};

const DIPS: { at: number; col: string; w: number }[] = [
  { at: K.FACE_M, col: "#0c1020", w: 5 },
  { at: K.LINE, col: "#0c1020", w: 5 },
  { at: K.CALM, col: "#0c1020", w: 5 },
  { at: K.CALM_W, col: "#16100c", w: 5 },
  { at: K.PRAY, col: "#0c1020", w: 8 },
  { at: K.BACK, col: "#0c1020", w: 6 },
  { at: K.WALK, col: "#241a30", w: 9 },
  { at: K.DUA, col: "#241a30", w: 5 },
  { at: K.DOOR, col: "#241a30", w: 5 },
  { at: K.HOME, col: "#0c1020", w: 9 },
  { at: K.FACE_E, col: "#16100c", w: 5 },
];

const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  useAmiriQuran();
  const hook = f < 80 ? Math.min(1, f / 8) * (1 - ck(f, 66, 80)) : 0;
  const dip = Math.max(0, ...DIPS.map((d) => 1 - Math.abs(f - d.at) / d.w));
  const dipCol = DIPS.reduce((b, d) => (Math.abs(f - d.at) < Math.abs(f - b.at) ? d : b)).col;
  return (
    <AbsoluteFill>
      {hook > 0 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 330, opacity: hook }}>
          <div style={{ ...textStyle(76), lineHeight: 1.12, maxWidth: 940, whiteSpace: "pre-line" }}>{tr(lang, { ur: "Bachcha ruwansa…\nkya nazar lag gayi?", en: "A child crying…\nthe evil eye?" })}</div>
        </AbsoluteFill>
      )}
      {f >= DUA_A && f < DUA_B && (
        <AbsoluteFill style={{ opacity: Math.min(1, (f - DUA_A) / 10) * (1 - ck(f, DUA_B - 14, DUA_B)) }}>
          <AbsoluteFill style={{ background: "linear-gradient(to bottom, rgba(6,8,20,0.62) 0%, rgba(6,8,20,0.5) 38%, rgba(6,8,20,0) 56%)" }} />
          {AR.map((a, i) => (
            <Phrase key={i} f={f} at={[T.ar1, T.ar2, T.ar3][i]} ar={a} roman={ROMAN[i]} mean={MEAN[lang][i]} y={[170, 385, 600][i]} show={[T.tj1, T.tj2, T.tj3][i]} />
          ))}
        </AbsoluteFill>
      )}
      {f >= END_CARD && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 170, opacity: Math.min(1, (f - END_CARD) / 10) }}>
          <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 32, color: "#f4ecd8", marginBottom: 18, textShadow: "0 2px 6px #14100a" }}>Sahih al-Bukhari 3371</div>
          <div style={{ ...textStyle(92), maxWidth: 900, lineHeight: 1.1 }}>{tr(lang, { ur: "Dua baap se beton tak.", en: "A dua, parent to child." })}</div>
        </AbsoluteFill>
      )}
      {dip > 0 && <AbsoluteFill style={{ background: dipCol, opacity: io(dip) * 0.6 }} />}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (real CC0 recordings already in the library; nominal frames)
const s = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const g = (file: string, at: number, volume: number) => ({ file: `sfx/${file}`, at, volume });

const scene = (id: SId): SceneVisual => ({
  nominal: [R[id][0], R[id][1]],
  world: (f) => <World f={f} />,
  render: (f, ctx) => <Picture f={f} ctx={ctx} />,
  ...(id === "s1-maa" ? { beats: [null, L2] } : {}),
});

export const nazarSeHifazatVisuals: FilmVisuals = {
  scenes: Object.fromEntries(SIDS.map((id) => [id, scene(id)])),
  // the overlay draws the Arabic + its meaning itself: the word captions step aside there
  noCaptions: (f) => f >= DUA_A && f < DUA_B,
  sfx: [
    s("room-fan.mp3", 0, 0.12, K.WALK),
    s("baby-cry.mp3", 6, 0.3, K.CALM),
    s("breath-sigh.mp3", K.CALM + 40, 0.3),
    s("magic-shimmer.mp3", 232, 0.35),
    s("magic-shimmer.mp3", 282, 0.35),
    s("heartbeat-slow.mp3", 360, 0.25, K.PRAY),
    s("magic-shimmer.mp3", T.ar1, 0.35),
    s("magic-shimmer.mp3", T.w1, 0.4),
    s("magic-shimmer.mp3", T.w3, 0.45),
    s("city-street.mp3", K.WALK - 4, 0.22, K.HOME),
    s("footsteps-stone.mp3", K.WALK, 0.35, K.DUA),
    s("door.mp3", K.DOOR + 4, 0.35),
    s("magic-shimmer.mp3", K.DOOR + 10, 0.4),
    s("room-fan.mp3", K.HOME, 0.1, K.HOME + 140),
    g("chime.wav", END_CARD, 0.45),
  ],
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

void L1;
