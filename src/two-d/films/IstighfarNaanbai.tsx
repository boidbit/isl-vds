// Istighfar Wala Naanbai (istighfar-wala-naanbai): the famous story told about Imam Ahmad bin Hanbal (rah) and the
// baker who never stopped saying istighfar. Not a Hadith (no authentic chain); the lesson is the Quran, Surah Nuh
// 71:10-12. Hybrid 3D (no ink), one three.js world: a night bazaar street (Bazaar3D) with the masjid on the left and
// the baker's shop with its glowing tandoor straight across on the right. Our 2D puppets stand in it as cut-outs.
// Imam Ahmad is a scholar, neither a Prophet nor a Companion: shown, dignified (an old traveller in a worn shawl).
// Nothing depicts Allah: His mercy is told only with the rain and the light over the city.
// Nominal frames = the Urdu voice (IstighfarNaanbaiClock.ts) + Whisper word times (films/<id>/words-ur.json).

import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx, type SceneVisual } from "../film/types";
import { blink, VH, VW } from "../kit";
import { DustMotes } from "../library/Courtyard";
import { BASE_POSE, LOOKS, Musafir, type Look, type MusafirPose } from "../Musafir";
import { MusafirFront, type FrontPose } from "../FrontFace";
import { Blob, CameraRig, moveShot, PostFX, project, shotCamera, type Shot, type V3 } from "../../three-d/library/World3D";
import { NightClouds, NightLights, NightSky, Street } from "../../three-d/library/NightTown";
import { BazaarRows, GUEST_MAT, MasjidFront, NaanShop, PARAT_AT, TANDOOR_AT } from "../../three-d/library/Bazaar3D";
import { L, R } from "./IstighfarNaanbaiClock";
import WORDS from "../../../films/istighfar-wala-naanbai/words-ur.json";

type Sid = keyof typeof R;
const SIDS = Object.keys(R) as Sid[];
const sidAt = (f: number): Sid => SIDS.find((k) => f >= R[k][0] && f < R[k][1]) ?? SIDS[SIDS.length - 1];
const A = (id: Sid) => R[id][0];
const B = (id: Sid) => R[id][1];
const LN = (id: Sid, i: number, d = 0) => (L[`${id}#${i}`] ?? A(id)) + d;
const ck = (f: number, a: number, b: number) => Math.max(0, Math.min(1, (f - a) / Math.max(1, b - a)));
const io = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const sn = (f: number, p: number, ph = 0) => Math.sin(f / p + ph);
const inR = (f: number, r: readonly [number, number]) => f >= r[0] && f < r[1];

// ------------------------------------------------------------------ word frames (Urdu voice, Whisper)
const WD = WORDS as unknown as Record<string, [string, number][]>;
const wd = (id: Sid, i: number, k: number) => {
  const ws = WD[`${id}#${i}`];
  if (!ws || !ws.length) return LN(id, i);
  return LN(id, i) + Math.round(ws[Math.min(k, ws.length - 1)][1] * 30);
};
const W = {
  musafir: wd("s1-hook", 0, 4),
  dhakke: wd("s1-hook", 0, 8),
  lekin: wd("s1-hook", 0, 13),
  dua: wd("s1-hook", 0, 18),
  chill: wd("s2-masjid", 0, 1),
  niklo: wd("s2-masjid", 0, 8),
  saamne: LN("s3-naanbai", 0),
  tandoor: wd("s3-naanbai", 0, 5),
  pukara: wd("s3-naanbai", 0, 10),
  baba: wd("s3-naanbai", 0, 11),
  aata: LN("s3-naanbai", 1),
  zubaan: wd("s3-naanbai", 1, 4),
  astag: wd("s3-naanbai", 1, 10),
  bete: LN("s4-sawaal", 0),
  phal: wd("s4-sawaal", 0, 6),
  muskuraya: LN("s4-sawaal", 1),
  harDua: wd("s4-sawaal", 1, 6),
  sirf: wd("s4-sawaal", 1, 10),
  kaunsi: LN("s4-sawaal", 2),
  imam: LN("s4-sawaal", 3),
  hanbal4: wd("s4-sawaal", 3, 3),
  aankhen: LN("s5-raaz", 0),
  main: LN("s5-raaz", 1),
  allah5: wd("s5-raaz", 1, 5),
  dhakke5: wd("s5-raaz", 1, 8),
  darwaze: wd("s5-raaz", 1, 11),
  quran: LN("s6-quran", 0),
  maafi: wd("s6-quran", 0, 6),
  rahmat: wd("s6-quran", 0, 11),
  aurAap: LN("s7-end", 0),
  astag7: wd("s7-end", 0, 5),
};

// ------------------------------------------------------------------ people
/** Imam Ahmad as an old traveller: worn cream robe, brown travel shawl, white turban, long white beard, slight stoop. */
const IMAM: Partial<Look> = {
  ...LOOKS.buzurg, robe: "#ddd3be", robeShade: "#c2b69c", sash: "#6a5a44", shawl: "#7a644c", turban: "#f6f2e8", turbanShade: "#dcd6c8",
  beard: "#f0ede6", beardLength: 1.6, face: "long", nose: "small", eyes: 0.95, eyeShape: "heavy", browStyle: "soft", brows: 1.2, age: 0.95, stoop: 0.25, height: 0.98, build: 0.92, skin: "#dca880", skinShade: "#c08e68",
};
/** The baker: flour-pale kurta, white shoulder cloth, cap, short dark beard, broad and kind. */
const BAKER: Partial<Look> = {
  robe: "#e8dcc4", robeShade: "#cbbd9f", sash: "#8a5a36", shoulderCloth: "#fbf7ee", headwear: "cap", turban: "#f4efe2", turbanShade: "#ddd5c2",
  beard: "#2a1e16", beardLength: 0.7, skin: "#c98a58", skinShade: "#a8703f", face: "round", nose: "big", eyes: 1.08, eyeShape: "round", browStyle: "arched", build: 1.12, height: 1.02, age: 0.4,
};
const GUARD: Partial<Look> = { ...LOOKS.hammal, robe: "#3a4a6a", robeShade: "#2c3a54", vest: "#5a2a22", turban: "#c9962e", turbanShade: "#a07a20", sash: "#1e1a1e", browStyle: "angry", brows: 1.3 };

type Seg = { a: number; b: number; s0: Shot; s1: Shot };
const sh = (pos: V3, at: V3, fov = 42): Shot => ({ pos, at, fov });

// ------------------------------------------------------------------ positions (meters, Bazaar3D street)
const GUARD_AT: V3 = [-2.65, 0.54, -6.45]; // in the masjid door, on the top step
const FALLEN: V3 = [-1.25, 0, -5.55]; // where the old man lands in the street
const DOOR_OUT: V3 = [-2.1, 0.36, -5.45];
const BAKER_DOOR: V3 = [3.55, 0, -4.4]; // the baker at his shop front, calling across
const BAKER_KNEEL: V3 = [PARAT_AT[0] - 0.05, 0, PARAT_AT[2] + 0.05]; // kneeling at the dough trough
const IMAM_MAT: V3 = [GUEST_MAT[0] - 0.4, 0, GUEST_MAT[2] - 0.15];
/** The old man is pushed out of the door, stumbles down the steps and falls (s1). */
const PUSH: [number, number] = [W.dhakke - 8, W.dhakke + 22];
const imamS1 = (f: number): V3 => {
  const k = io(ck(f, PUSH[0], PUSH[1]));
  return [DOOR_OUT[0] + (FALLEN[0] - DOOR_OUT[0]) * k, DOOR_OUT[1] * (1 - k), DOOR_OUT[2] + (FALLEN[2] - DOOR_OUT[2]) * k];
};
/** He crosses the street to the shop (s3, after the baker calls). */
const CROSS: [number, number] = [W.baba + 6, W.aata];
const imamCross = (f: number): V3 => {
  const k = ck(f, CROSS[0], CROSS[1]);
  return [FALLEN[0] + (2.9 - FALLEN[0]) * k, 0, FALLEN[2] + (-4.9 - FALLEN[2]) * k];
};

// ------------------------------------------------------------------ shots
// 2D close-ups drawn over the blurred world
const IMAM_CU1: [number, number] = [W.niklo - 6, B("s2-masjid")];
const BAKER_CU: [number, number] = [W.zubaan + 8, B("s3-naanbai")];
const TEAR_CU: [number, number] = [A("s5-raaz"), W.main];
const CUS = { IMAM_CU1, BAKER_CU, TEAR_CU };
/** The macro insert of the dough (the baker's cut-out is left out: only the trough, the dough and the flour). */
const MACRO: [number, number] = [W.aata + 6, BAKER_CU[0]];
const isCU = (f: number) => Object.values(CUS).some((r) => inR(f, r));

const SEGS: Seg[] = [
  // s1: crane down out of the night sky over the bazaar to the glowing masjid door / low angle across the street: he
  //     is pushed out, falls on the stones, the guard fills the door
  { a: 0, b: W.dhakke - 14, s0: sh([10, 24, 22], [-4, 3, -8], 52), s1: sh([2.6, 2.3, -0.8], [-3.0, 1.6, -6], 44) },
  { a: W.dhakke - 14, b: B("s1-hook"), s0: sh([1.9, 0.42, -2.6], [-2.4, 1.3, -6.0], 44), s1: sh([1.5, 0.38, -3.3], [-2.4, 1.35, -6.0], 40) },
  // s2: from the street at the old man's height, up at the shouting guard in the glowing door (then his face CU)
  { a: A("s2-masjid"), b: IMAM_CU1[0], s0: sh([0.9, 0.6, -3.3], [-2.6, 1.6, -6.1], 44), s1: sh([0.6, 0.55, -3.6], [-2.6, 1.65, -6.1], 40) },
  // s3: one continuous pan across the street from the old man to the burning tandoor / from deep inside the shop, the
  //     tandoor glowing in the foreground, he crosses toward the baker / macro on the kneading hands (then face CU)
  { a: A("s3-naanbai"), b: W.baba + 4, s0: sh([-0.3, 1.5, -1.2], [-1.3, 0.8, -5.8], 42), s1: sh([0.2, 1.55, -1.0], [4.6, 1.3, -6.0], 42) },
  { a: W.baba + 4, b: W.aata + 6, s0: sh([7.1, 1.5, -5.6], [0.6, 1.1, -4.5], 44), s1: sh([6.9, 1.45, -5.4], [1.6, 1.1, -4.6], 42) },
  { a: W.aata + 6, b: BAKER_CU[0], s0: sh([5.75, 1.45, -5.05], [5.05, 0.3, -5.35], 34), s1: sh([5.6, 1.25, -5.1], [5.05, 0.3, -5.35], 30) },
  // s4: two-shot by the tandoor, slow orbit / over the old man's shoulder to the smiling baker / slow push into the
  //     baker as he says the name
  { a: A("s4-sawaal"), b: W.muskuraya, s0: sh([1.6, 1.45, -4.6], [5.2, 0.85, -5.0], 44), s1: sh([1.65, 1.4, -4.3], [5.2, 0.85, -5.0], 42) },
  { a: W.muskuraya, b: W.kaunsi, s0: sh([7.1, 1.45, -4.3], [4.45, 0.95, -5.35], 40), s1: sh([7.0, 1.4, -4.45], [4.45, 0.95, -5.35], 37) },
  { a: W.kaunsi, b: B("s4-sawaal"), s0: sh([4.8, 1.2, -3.5], [4.45, 0.95, -5.45], 36), s1: sh([4.75, 1.1, -4.15], [4.45, 1.0, -5.45], 30) },
  // s5: (tear CU) / over the baker's shoulder to the old man, who rises / the baker's shock, the camera pulls back to
  //     the whole shop as the tandoor flares
  { a: W.main, b: W.dhakke5, s0: sh([4.0, 1.15, -5.1], [6.0, 1.05, -4.45], 40), s1: sh([4.2, 1.15, -5.0], [6.0, 1.1, -4.45], 36) },
  { a: W.dhakke5, b: B("s5-raaz"), s0: sh([1.4, 1.6, -2.8], [5.0, 0.95, -4.9], 46), s1: sh([-1.2, 2.2, -1.0], [4.9, 1.0, -5.0], 48) },
  // s6: crane up out of the bazaar into the sky: rain of mercy over the city
  { a: A("s6-quran"), b: B("s6-quran"), s0: sh([-0.8, 2.4, 0.2], [3.0, 3.0, -7.0], 46), s1: sh([0.5, 24, 16], [0, 38, -110], 56) },
];
// s7 + the platform ending: from the kneading hands, the camera drifts back out into the street at first light
const END_SEG: Seg = { a: A("s7-end"), b: B("s7-end") + 260, s0: sh([2.2, 1.6, -3.6], [5.0, 0.75, -5.4], 42), s1: sh([-0.6, 2.0, 0.6], [4.4, 1.1, -5.6], 46) };
const segAt = (f: number) => (f >= END_SEG.a ? END_SEG : SEGS.find((s) => f >= s.a && f < s.b) ?? null);
const shotAt = (f: number): Shot => {
  let m: Shot;
  if (isCU(f)) {
    m = inR(f, IMAM_CU1) ? sh([-0.4, 1.0, -3.6], [-1.3, 0.9, -5.6], 40) : sh([3.3, 1.4, -3.4], [5.4, 1.0, -5.2], 40);
  } else {
    const s = segAt(f) ?? SEGS[SEGS.length - 1];
    m = f >= END_SEG.a ? moveShot(Math.min(f, END_SEG.b), END_SEG.a, END_SEG.b, END_SEG.s0, END_SEG.s1) : moveShot(f, s.a, s.b, s.s0, s.s1);
  }
  // breathing handheld drift; a jolt when he hits the ground and on the guard's shout
  const j1 = inR(f, [PUSH[1] - 6, PUSH[1] + 8]) ? 0.05 * (1 - ck(f, PUSH[1] - 6, PUSH[1] + 8)) : 0;
  const j2 = inR(f, [W.niklo, W.niklo + 10]) ? 0.03 * (1 - ck(f, W.niklo, W.niklo + 10)) : 0;
  const jolt = j1 + j2;
  return { ...m, pos: [m.pos[0] + sn(f, 29) * 0.014 + sn(f, 1.6) * jolt, m.pos[1] + sn(f, 37) * 0.012 + sn(f, 1.3) * jolt, m.pos[2] + sn(f, 43) * 0.01] };
};
/** Shot changes that need a soft dip (scene edges and the cuts between shots in different spots). */
const CUTS = [...SEGS.map((s) => s.a), END_SEG.a, ...Object.values(CUS).flatMap((r) => [r[0], r[1]])].filter((a, i, all) => a > 0 && all.indexOf(a) === i);

const focusAt = (f: number): [V3, number] => {
  if (isCU(f)) return [[0, 0, -60], 2];
  if (f < W.dhakke - 14 || f >= A("s6-quran") + 30 && f < B("s6-quran")) return [[0, 0, -10], 60];
  const s = shotAt(f);
  const d: V3 = [s.at[0] - s.pos[0], s.at[1] - s.pos[1], s.at[2] - s.pos[2]];
  const n = Math.hypot(...d);
  const k = Math.min(3.6, n) / n;
  return [[s.pos[0] + d[0] * k, s.pos[1] + d[1] * k, s.pos[2] + d[2] * k], 4];
};

// ------------------------------------------------------------------ actors
type Actor = { key: string; at: V3; h: number; face: V3; to?: string; sit?: boolean; draw: (s: number, flip: boolean) => React.ReactNode };
const pose = (f: number, p: Partial<MusafirPose>, seed = 0): MusafirPose => ({ ...BASE_POSE, time: f / 30, eyeOpen: blink(f, seed), ...p });
const man = (look: Partial<Look>, p: MusafirPose, back = false) => (s: number, flip: boolean) => <Musafir x={0} y={0} scale={s / 370} flip={flip} look={look} pose={p} light="r" noShadow back={back} />;
/** Kneading rhythm 0..1 (push down, roll back) while the baker works the dough. */
const knead = (f: number) => 0.5 + 0.5 * Math.sin(f / 4.2);

const actorsAt = (f: number, ctx: SceneCtx): Actor[] => {
  const out: Actor[] = [];
  const nT = ctx.talk("narrator");
  const iT = ctx.talk("imam");
  const id = sidAt(f);
  // the guard: in the door from the push until the end of his shout
  if (f < B("s2-masjid")) {
    const shout = id === "s2-masjid";
    out.push({ key: "guard", at: GUARD_AT, h: 1.86, face: [1, 0, 0.3], to: shout ? "imam" : undefined, draw: man(GUARD, pose(f, { lean: shout ? -6 + sn(f, 3) * 3 : 4, headTilt: shout ? -10 : 2, brow: -0.8, mouth: shout ? "open" : "neutral", talk: shout ? nT : 0, armF: f < PUSH[1] ? [70 + 30 * ck(f, PUSH[0], PUSH[0] + 8), 10] : shout ? [120 + sn(f, 2.6) * 10, 5] : [30, 30], armB: [10, 30], look: 0.5 }, 21)) });
  }
  // the old man
  if (f < A("s3-naanbai") + 0 || (id === "s3-naanbai" && f < CROSS[0])) {
    const at = f < PUSH[1] + 4 ? imamS1(f) : FALLEN;
    const fall = ck(f, PUSH[0] + 10, PUSH[1]);
    const rise = ck(f, A("s2-masjid") + 20, W.niklo); // pushes himself up to sit, looks up at the guard
    out.push({ key: "imam", at, h: 1.72, face: f < PUSH[0] ? [1, 0, 0.2] : [-0.7, 0, -0.4], to: id === "s2-masjid" ? "guard" : undefined, draw: man(IMAM, pose(f, { kneel: fall, lean: f < PUSH[1] ? 30 * fall + 10 : 18 - 14 * rise, headTilt: 20 - 30 * rise, brow: -0.4, mouth: "sad", armF: f < PUSH[1] ? [80 * fall + 20, 40] : [60 - 30 * rise, 60], armB: [40, 40], look: -0.2 }, 7)) });
  } else if (id === "s3-naanbai" && f < W.aata + 4) {
    const at = imamCross(f);
    const walking = f < CROSS[1];
    out.push({ key: "imam", at, h: 1.72, face: [1, 0, 0.1], draw: man(IMAM, pose(f, { walk: walking ? 0.8 : 0, step: f / 5.2, lean: 6, headTilt: 4, brow: 0.2, mouth: walking ? "neutral" : "smile", armF: [20, 30], armB: [10, 20] }, 7)) });
  } else if (id !== "s6-quran") {
    // sitting on the guest mat; asks (s4), weeps and rises to his knees, hand on his heart (s5), listens (s7)
    const reveal = id === "s5-raaz" ? ck(f, W.main, W.main + 20) : 0;
    const ask = id === "s4-sawaal";
    out.push({ key: "imam", at: IMAM_MAT, h: 1.72, face: [-1, 0, -0.5], to: "baker", sit: true, draw: man(IMAM, pose(f, { kneel: 1, lean: ask ? 8 + sn(f, 30) * 2 : -4 + 10 * reveal, headTilt: ask ? 6 : 2 - 10 * reveal, brow: reveal ? 0.6 : 0.1, mouth: reveal ? "open" : iT > 0.05 ? "open" : "smile", talk: iT, armF: reveal ? [72 + sn(f, 6) * 5, 105] : ask && iT > 0.05 ? [50 + sn(f, 4) * 10, 50] : [30, 70], armB: reveal ? [60, 80] : [20, 60], look: 0 }, 7)) });
  }
  // the baker
  if (id === "s3-naanbai" && f < W.aata) {
    const wave = ck(f, W.pukara - 6, W.pukara + 6);
    out.push({ key: "baker", at: BAKER_DOOR, h: 1.8, face: [-1, 0, -0.2], to: "imam", draw: man(BAKER, pose(f, { lean: -2, headTilt: -4, brow: 0.5, mouth: "smile", talk: f >= W.pukara ? nT : 0, armF: [40 + 110 * wave + sn(f, 2.4) * 18 * wave, 20], armB: [10, 30], look: 0.3 }, 11)) });
  } else if (id !== "s6-quran" && f >= A("s3-naanbai") && !inR(f, MACRO)) {
    const k = knead(f);
    const shock = id === "s5-raaz" ? ck(f, W.allah5, W.allah5 + 14) : 0;
    const kneading = id === "s3-naanbai" || id === "s7-end" || (id === "s4-sawaal" && f < W.muskuraya);
    const longing = id === "s4-sawaal" && f >= W.imam;
    out.push({
      key: "baker",
      at: BAKER_KNEEL,
      to: !kneading ? "imam" : undefined,
      sit: true,
      h: 1.8,
      face: [1, 0, 0.15],
      draw: man(
        BAKER,
        pose(
          f,
          shock
            ? { kneel: 1, lean: -10 * shock, headTilt: -10 * shock, brow: 1, mouth: "open", armF: [70 + 60 * shock, 40], armB: [60 + 40 * shock, 40], look: -0.6 }
            : kneading
              ? { kneel: 1, lean: 22 + 10 * k, headTilt: 18, brow: 0.3, mouth: "smile", talk: id === "s3-naanbai" && f >= W.astag ? nT * 0.5 : 0, armF: [60 + 22 * k, 40 - 20 * k], armB: [55 + 22 * k, 45 - 20 * k], grip: true, look: 0.6 }
              : { kneel: 1, lean: 6, headTilt: longing ? -12 : 0, brow: longing ? 0.8 : 0.4, mouth: "smile", talk: nT, armF: [30 + (nT > 0.1 ? sn(f, 5) * 15 : 0), 60], armB: [20, 60], look: longing ? -0.4 : -0.6 },
          11,
        ),
      ),
    });
  }
  // people who talk to someone face them (so the cut-out never turns its back on the person it speaks to)
for (const a of out) {
  const t = a.to && out.find((b) => b.key === a.to);
  if (t) {
    const d: V3 = [t.at[0] - a.at[0], 0, t.at[2] - a.at[2]];
    const n = Math.hypot(d[0], d[2]) || 1;
    a.face = [d[0] / n, 0, d[2] / n];
  }
}
  return out;
};

// ------------------------------------------------------------------ 3D world
const World: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  const t = f / 30;
  const shot = shotAt(f);
  const [focus, range] = focusAt(f);
  const actors = actorsAt(f, ctx);
  const id = sidAt(f);
  const dawn = f >= A("s7-end") ? 0.55 * ck(f, A("s7-end"), B("s7-end") + 120) : 0;
  // the door slams behind him after the shout; the tandoor flares at the reveal; the lamp brightens
  const door = f < PUSH[0] ? 0.7 : f < B("s2-masjid") ? 0.85 : 0.85 - 0.8 * ck(f, B("s2-masjid"), B("s2-masjid") + 14);
  const glow = f < B("s2-masjid") ? 1 : 0.4;
  const flare = id === "s5-raaz" ? 1 + 0.6 * Math.sin(Math.PI * ck(f, W.allah5, B("s5-raaz"))) : 1;
  const dough = id === "s3-naanbai" || id === "s7-end" || f < W.muskuraya ? knead(f) : 0.2;
  const rain = ck(f, W.maafi, W.rahmat) * (f < B("s6-quran") + 20 ? 1 : 0);
  return (
    <>
      <fog attach="fog" args={[dawn > 0 ? "#3a2a3a" : "#141a30", 14, 140]} />
      <NightSky dawn={dawn} moon={[-60, 110, -240]} />
      <CameraRig shot={shot} />
      <NightClouds t={t} />
      <NightLights at={[0, 0, -6]} dawn={dawn} level={0.7 - 0.25 * rain} />
      <hemisphereLight args={["#ffd8a8", "#1a1420", 0.18]} />
      <Street />
      <BazaarRows t={t} />
      <MasjidFront t={t} door={door} glow={glow} swing={1 + (inR(f, [PUSH[0], PUSH[1] + 20]) ? 2 : 0)} />
      <NaanShop t={t} fire={flare} dough={dough} lamp={id === "s5-raaz" ? 1 + 0.4 * ck(f, W.allah5, W.darwaze) : 1} />
      {actors.map((a) => (
        <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.26} opacity={a.at[1] > 0.3 ? 0 : 0.34} />
      ))}
      <PostFX focus={focus} range={range} bloom={0.75} saturation={0.22} contrast={0.13} brightness={0.05} />
    </>
  );
};

// ------------------------------------------------------------------ 2D layer
const CutOuts: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  if (isCU(f)) return null;
  const cam = shotCamera(shotAt(f), VW, VH);
  const inside = shotAt(f).pos[0] > 2.6;
  const tone = inside ? "brightness(1.0) sepia(0.12) saturate(1.05)" : "brightness(0.84) saturate(0.92) hue-rotate(-4deg)";
  const list = actorsAt(f, ctx)
    .map((a) => ({ a, p: project(cam, a.at, VW, VH), q: project(cam, [a.at[0] + a.face[0], a.at[1] + a.face[1], a.at[2] + a.face[2]], VW, VH) }))
    .filter(({ p }) => p.inFront && p.dist > 0.6 && p.x > -900 && p.x < VW + 900)
    .sort((x, y) => y.p.dist - x.p.dist);
  return (
    <>
      {list.map(({ a, p, q }) => (
        <g key={a.key} transform={`translate(${p.x} ${p.y})`} style={{ filter: tone }}>
          {a.draw(p.pxPerM * a.h, q.x < p.x)}
        </g>
      ))}
    </>
  );
};

const SideLight: React.FC<{ f: number; color: string; side?: "l" | "r"; o?: number; id: string }> = ({ f, color, side = "l", o = 0.35, id }) => (
  <>
    <defs>
      <radialGradient id={`in-${id}`} cx={side === "l" ? "0.05" : "0.95"} cy="0.6" r="0.9">
        <stop offset="0" stopColor={color} stopOpacity={o * (0.85 + 0.15 * sn(f, 2.3))} />
        <stop offset="1" stopColor={color} stopOpacity={0} />
      </radialGradient>
    </defs>
    <rect width={VW} height={VH} fill={`url(#in-${id})`} style={{ mixBlendMode: "screen" }} />
  </>
);

const FaceCU: React.FC<{ f: number; a: number; b: number; look: Partial<Look>; p: Partial<FrontPose>; light?: "l" | "r"; warm?: string; seed?: number; push?: number; id: string }> = ({ f, a, b, look, p, light = "l", warm = "#ffa850", seed = 5, push = 0.2, id }) => {
  const k = ck(f, a, b);
  const s = 1.7 + push * io(k);
  return (
    <>
      <g transform={`translate(${VW / 2 + sn(f, 46) * 12} ${1560 + sn(f, 53) * 6})`}>
        <MusafirFront x={0} y={0} s={s} look={look} pose={{ t: f / 30, eyeOpen: blink(f, seed), ...p }} light={light} />
      </g>
      <SideLight f={f} color={warm} side={light} o={0.36} id={id} />
    </>
  );
};

/** Flour puffs from the trough on each push of the dough (macro insert + baker CU). */
const Flour: React.FC<{ f: number; x: number; y: number; s?: number }> = ({ f, x, y, s = 1 }) => (
  <g style={{ mixBlendMode: "screen" }}>
    {Array.from({ length: 14 }, (_, i) => {
      const per = 26;
      const k = ((f + i * 7) % per) / per;
      const px = x + (((i * 97) % 300) - 150) * s * (0.4 + k);
      const py = y - k * 220 * s - ((i * 31) % 60);
      return <circle key={i} cx={px} cy={py} r={(4 + (i % 4) * 2) * s * (1 + k)} fill="#fff6e6" opacity={0.35 * (1 - k)} />;
    })}
  </g>
);

/** Rain of mercy over the city (s6): soft slanted streaks, lit gold near the lamps. */
const Rain: React.FC<{ f: number; o: number }> = ({ f, o }) => {
  if (o <= 0) return null;
  return (
    <g opacity={o}>
      {Array.from({ length: 70 }, (_, i) => {
        const x = ((i * 157) % (VW + 200)) - 100;
        const sp = 70 + (i % 5) * 12;
        const y = ((f * sp + i * 311) % (VH + 300)) - 150;
        return <line key={i} x1={x} y1={y} x2={x - 14} y2={y + 70} stroke={i % 4 ? "#cfe0ff" : "#ffe0a0"} strokeWidth={i % 3 ? 2 : 3} opacity={0.5} />;
      })}
    </g>
  );
};

/** Embers drifting past the lens inside the shop. */
const Embers: React.FC<{ f: number }> = ({ f }) => (
  <g style={{ mixBlendMode: "screen" }}>
    {Array.from({ length: 12 }, (_, i) => {
      const per = 90 + (i % 4) * 20;
      const k = ((f + i * 37) % per) / per;
      const x = 120 + ((i * 211) % 840) + sn(f, 8, i) * 30;
      const y = 1700 - k * 1500;
      return <circle key={i} cx={x} cy={y} r={3 + (i % 3)} fill="#ffb050" opacity={0.7 * Math.sin(Math.PI * k)} />;
    })}
  </g>
);

const Picture: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  const t = f / 30;
  const id = sidAt(f);
  const nT = ctx.talk("narrator");
  const s = shotAt(f);
  const inside = !isCU(f) && s.pos[0] > 2.6 && id !== "s6-quran";
  const low = !isCU(f) && s.pos[1] < 0.8;
  const rain = id === "s6-quran" ? ck(f, W.maafi - 10, W.rahmat) : 0;
  return (
    <>
      <defs>
        <filter id="in-blur">
          <feGaussianBlur stdDeviation={18} />
        </filter>
      </defs>
      <CutOuts f={f} ctx={ctx} />
      {isCU(f) && <rect width={VW} height={VH} fill="#0a0810" opacity={0.4} />}
      {/* his face after the shout: hurt, then calm, looking up at the door */}
      {inR(f, IMAM_CU1) && <FaceCU id="i1" f={f} a={IMAM_CU1[0]} b={IMAM_CU1[1]} look={IMAM} light="l" warm="#ffa040" push={0.25} p={{ brow: -0.5 + 0.4 * ck(f, IMAM_CU1[0], IMAM_CU1[1]), lookX: -0.4, lookY: -0.5, mouth: "neutral", tilt: -4, turn: -0.25 }} />}
      {/* the baker whispering istighfar over the dough, eyes half closed, tandoor light */}
      {inR(f, BAKER_CU) && (
        <>
          <FaceCU id="bk" f={f} a={BAKER_CU[0]} b={BAKER_CU[1]} look={BAKER} light="r" warm="#ff8a30" push={0.3} seed={11} p={{ brow: 0.2, eyeOpen: f > W.astag ? 0.35 : blink(f, 11), lookY: 0.5, lookX: 0.2, mouth: f > W.astag ? "neutral" : "smile", talk: f > W.astag ? nT * 0.6 : 0, tilt: 6 + sn(f, 30) * 2, turn: 0.2 }} />
          <Flour f={f} x={VW * 0.5} y={VH - 60} s={1.4} />
        </>
      )}
      {/* the old man's eyes fill: a tear rolls down */}
      {inR(f, TEAR_CU) && <FaceCU id="te" f={f} a={TEAR_CU[0]} b={TEAR_CU[1]} look={IMAM} light="r" warm="#ffa850" push={0.45} p={{ brow: 0.5, wide: 0.3, lookX: -0.3, lookY: -0.1, mouth: "sad", tilt: 3, turn: -0.15, tear: ck(f, TEAR_CU[0] + 10, TEAR_CU[1]) }} />}
      {/* air: moonlit dust in the street, embers and flour inside */}
      {!isCU(f) && (
        <g style={{ mixBlendMode: "screen" }}>
          <DustMotes t={t} x={0} y={200} w={VW} h={1500} n={inside ? 26 : 16} o={inside ? 0.4 : 0.22} />
        </g>
      )}
      {inside && <Embers f={f} />}
      {!isCU(f) && inR(f, [W.aata + 6, BAKER_CU[0]]) && <Flour f={f} x={VW * 0.55} y={VH * 0.62} s={1.2} />}
      {inside && <SideLight f={f} color="#ff8a30" side="r" o={0.2 + (id === "s5-raaz" ? 0.12 * ck(f, W.allah5, W.darwaze) : 0)} id="tan" />}
      {/* the masjid door glow on the street (s1-s2) */}
      {!inside && !isCU(f) && f < B("s2-masjid") && f >= W.dhakke - 14 && <SideLight f={f} color="#ffa040" side="l" o={0.24} id="door" />}
      <Rain f={f} o={rain} />
      {/* blurred foreground near the lens on low shots */}
      {low && (
        <g filter="url(#in-blur)" opacity={0.5}>
          <path d={`M ${VW - 300 + sn(f, 40) * 10} ${VH} Q ${VW - 240} ${VH - 180} ${VW - 110} ${VH - 160} Q ${VW + 40} ${VH - 140} ${VW + 60} ${VH} Z`} fill="#2a2420" />
          <path d="M -60 1920 Q -20 1800 110 1790 Q 210 1770 230 1920 Z" fill="#2a2018" />
        </g>
      )}
      {/* soft dark dip on every cut (0.5 s) */}
      {CUTS.map((c) => (f > c - 8 && f < c + 8 ? <rect key={c} width={VW} height={VH} fill="#06050a" opacity={0.6 * (1 - Math.abs(f - c) / 8)} /> : null))}
    </>
  );
};

// ------------------------------------------------------------------ overlay
const textStyle = (size: number, color = "#ffd25a"): React.CSSProperties => ({
  fontFamily: "Inter, 'DejaVu Sans', sans-serif",
  fontWeight: 900,
  fontSize: size,
  color,
  textAlign: "center",
  WebkitTextStroke: `${Math.round(size / 9)}px #1a1208`,
  paintOrder: "stroke fill",
  textShadow: "0 8px 18px rgba(0,0,0,0.45)",
});
const END = A("s7-end");
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const q0 = W.dhakke;
  const q1 = B("s1-hook");
  const r0 = W.quran + 20;
  const r1 = B("s6-quran");
  return (
    <AbsoluteFill>
      {f >= q0 && f < q1 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 140, opacity: interpolate(f, [q0, q0 + 8, q1 - 8, q1], [0, 1, 1, 0]) }}>
          <div style={textStyle(110)}>{tr(lang, { ur: "Kaun tha ye boodha?", en: "Who was this old man?" })}</div>
        </AbsoluteFill>
      )}
      {f >= r0 && f < r1 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 300, opacity: interpolate(f, [r0, r0 + 12, r1 - 10, r1], [0, 1, 1, 0]) }}>
          <div style={{ ...textStyle(46, "#fff2d0"), WebkitTextStroke: "5px #1a1208" }}>{tr(lang, { ur: "Quran, Surah Nuh 71:10-12", en: "Quran, Surah Nuh 71:10-12" })}</div>
        </AbsoluteFill>
      )}
      {f >= END && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 170, opacity: Math.min(1, (f - END) / 10) }}>
          <div style={{ ...textStyle(84), maxWidth: 1000, lineHeight: 1.06 }}>{tr(lang, { ur: "Ek lafz… har darwaza khol de.", en: "One word… opens every door." })}</div>
          <div style={{ ...textStyle(34, "#fff2d0"), WebkitTextStroke: "4px #1a1208", marginTop: 24, maxWidth: 900 }}>
            {tr(lang, { ur: "Imam Ahmad (rah) se mansoob mashhoor waqia · Surah Nuh 71:10-12", en: "A famous story told about Imam Ahmad · Surah Nuh 71:10-12" })}
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (nominal frames, real CC0 recordings)
const sfx = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const SFX: FilmVisuals["sfx"] = [
  sfx("breeze.mp3", 0, 0.25, A("s3-naanbai")),
  sfx("night-dogs.mp3", 10, 0.12, W.dhakke),
  sfx("owl.mp3", 30, 0.3),
  sfx("crickets.mp3", 0, 0.12, B("s7-end")),
  sfx("door.mp3", PUSH[0] - 4, 0.35),
  sfx("footsteps-stone.mp3", PUSH[0], 0.4, PUSH[1]),
  sfx("sand-thud.mp3", PUSH[1] - 2, 0.55),
  sfx("heartbeat-slow.mp3", W.lekin, 0.22, B("s1-hook")),
  sfx("boom.mp3", W.niklo, 0.22),
  sfx("door.mp3", B("s2-masjid") + 2, 0.3),
  sfx("fire-crackle.mp3", A("s3-naanbai"), 0.32, B("s5-raaz")),
  sfx("footsteps-stone.mp3", CROSS[0], 0.3, CROSS[1]),
  sfx("cloth.mp3", W.aata, 0.3, BAKER_CU[1]),
  sfx("whisper.mp3", W.astag, 0.18, B("s3-naanbai")),
  sfx("heartbeat.mp3", W.kaunsi, 0.25, W.main),
  sfx("gasp.mp3", W.allah5 - 4, 0.4),
  sfx("magic-shimmer.mp3", W.allah5, 0.3),
  sfx("rumble.mp3", W.quran, 0.2),
  sfx("rain.mp3", W.maafi - 10, 0.35, B("s6-quran") + 20),
  sfx("thunder.mp3", W.maafi, 0.18),
  sfx("fire-crackle.mp3", A("s7-end"), 0.25, B("s7-end") + 200),
  sfx("birds.mp3", A("s7-end") + 20, 0.16, B("s7-end") + 200),
];

// ------------------------------------------------------------------ scenes
const scene = (id: Sid): SceneVisual => ({
  nominal: [A(id), B(id)],
  beats: [0, 1, 2, 3].map((i) => L[`${id}#${i}`]).filter((x): x is number => x !== undefined),
  world: (f, ctx) => <World f={f} ctx={ctx} />,
  render: (f, ctx) => <Picture f={f} ctx={ctx} />,
});

/** Solid parts of the street the camera must stay out of: [x0, x1, y0, y1, z0, z1] (frame check). */
const SOLIDS: [number, number, number, number, number, number][] = [
  [-40, -3.25, 0, 6.2, -40, 20], // masjid + left houses
  [3.25, 40, 0, 6, -3.3, 20], // right houses in front of the shop
  [3.25, 40, 0, 6, -40, -8.7], // right houses behind the shop
  [7.6, 40, 0, 6, -8.7, -3.3], // the shop's back wall and beyond
  [3.25, 7.6, 3.3, 6.2, -8.7, -3.3], // shop ceiling + upper storey
];

export const istighfarNaanbaiVisuals: FilmVisuals = {
  inspect: (f, ctx) => ({ closeUp: isCU(f), shot: shotAt(f), actors: actorsAt(f, ctx).map(({ key, at, h, face, to, sit }) => ({ key, at, h: sit ? h * 0.62 : h, face, to })), solids: SOLIDS }),
  scenes: Object.fromEntries(SIDS.map((id) => [id, scene(id)])),
  sfx: SFX,
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
};
