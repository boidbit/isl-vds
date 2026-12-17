// Ameer Se Aage Kaun? (ameer-se-aage-kaun, Short 9:16, hybrid 3D in the aadha-seb-real format: real photo-texture world
// + our 2D puppets). Source: Sahih Muslim 595 (the poor emigrants, the wealthy who give charity, 33 x SubhanAllah /
// Alhamdulillah / Allahu Akbar after every prayer, the wealthy did the same: "This is Allah's grace, He gives it to whom He wills").
// Hook: a labourer with empty hands watches a rich man hand out gold → "phir bhi, ye ameeron se aage nikalne wala tha.
// Kaise?" → the saf (prayer the same, charity not) → in the shade of the palm hall the poor listen (the Prophet ﷺ is
// NEVER shown: only the listeners' faces, the camera never takes his place) → "sirf ungliyan": the finger-count macro
// with the 33 · 33 · 33 counter → the twist: the rich man counts too → Allah's grace, everyone in one row → "Aur aap… aaj ginenge?".
// Look (new, LOOKS-LOG): a morning Madinah bazaar (plastered mud houses, striped awnings, date palms, gold on a brass tray)
// and the early masjid (mud-brick wall, palm-trunk pillars, frond roof with sun stripes): RealMadinah.tsx.
// People (random look pool): the labourer = kisan (8801, pal 1), a poor old man = buzurg-ganja (8802, pal 2), the rich man =
// ameer (8803, pal 0), a poor traveller = pardesi (8804, pal 1). All unnamed ordinary men, normal faces, no names.
// Nominal frames = the Urdu voice (AmeerSeAageClock.ts, scripts/voice-clock.py).

import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx, type SceneVisual } from "../film/types";
import { blink, VH, VW } from "../kit";
import { CameraRig, moveShot, PostFX, Blob, World3D, type Shot, type V3 } from "../../three-d/library/World3D";
import { SebSky } from "../../three-d/library/Orchard3D";
import { RealSebLights } from "../../three-d/library/RealOrchard";
import { FarHills } from "../../three-d/library/RealWorld";
import { Dust3D, Shafts3D } from "../../three-d/library/Feel3D";
import { MDN, RealMadinah } from "../../three-d/library/RealMadinah";
import { Puppets3D, type Puppet3DActor } from "../library/Puppet3D";
import type { Look, MusafirPose } from "../Musafir";
import { MusafirFront, type FrontPose } from "../FrontFace";
import { poolLook, poolScale } from "../library/LookPool";
import { HighCtrThumb } from "../film/HighCtrThumb";
import { R, L } from "./AmeerSeAageClock";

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
/** 0..1 ramp for fractions (ck is for frames: it keeps the span >= 1) */
const rk = (v: number, a: number, b: number) => cl((v - a) / (b - a));
const sh = (pos: V3, at: V3, fov = 40, roll = 0): Shot => ({ pos, at, fov, roll });
const drift = (f: number, s: Shot, a = 0.03): Shot => ({ ...s, pos: [s.pos[0] + sn(f, 37) * a, s.pos[1] + sn(f, 29) * a * 0.7, s.pos[2] + sn(f, 43) * a * 0.5] });

// ------------------------------------------------------------------ people (random look pool, new face seeds)
const MAZDOOR: Partial<Look> = poolLook("kisan", 8801, 1);
const BUZURG: Partial<Look> = poolLook("buzurg-ganja", 8802, 2);
const AMEER: Partial<Look> = poolLook("ameer", 8803, 0);
const PARDESI: Partial<Look> = poolLook("pardesi", 8804, 1);
const H_M = 1.74 * poolScale("kisan");
const H_B = 1.62 * poolScale("buzurg-ganja");
const H_A = 1.72 * poolScale("ameer");
const H_P = 1.82 * poolScale("pardesi");
const base = (f: number, seed: number): Partial<MusafirPose> => ({ time: f / 30, step: 0, walk: 0, eyeOpen: blink(f, seed) });

// ------------------------------------------------------------------ key frames (the Urdu voice: L = line starts)
const L1 = L["s1-bazaar#0"];
const L2 = L["s1-bazaar#1"];
const L3 = L["s2-shikayat#0"];
const L4 = L["s2-shikayat#1"];
const L5 = L["s3-ungliyan#0"];
const L6 = L["s3-ungliyan#1"];
const L7 = L["s4-twist#0"];
const L8 = L["s5-fazl#0"];
const L9 = L["s6-sawal#0"];
const K = {
  PALMS: 64, // "aur is mazdoor ke haath khaali the"
  PUSH: L2 - 1,
  KAISE: L2 + 76, // "Kaise?"
  SAF: A("s2-shikayat"),
  SADQA: L3 + 48, // "bas sadqa nahi"
  SIT: L4 - 3,
  HOPE: L4 + 60, // "Ek cheez sikhaun…"
  LIFT: A("s3-ungliyan"),
  FINGERS: L5 + 60, // "sirf ungliyan"
  ROW: 0,
  COUNT_CU: 0,
  TWIST: A("s4-twist"),
  SHOCK: L7 + 55, // "aur padhne lage"
  FAZL: A("s5-fazl"),
  SMILE: L8 + 60,
  ASK: A("s6-sawal"),
  END_CARD: L9 + 64,
};
// the three phrases of line 6 (share of the line; refined from words-ur.json after word-times)
const C0 = L6 + 36;
const C1 = L6 + 90;
const C2 = L6 + 153;
const C3 = L6 + 208;
K.ROW = C1 - 4; // Alhamdulillah: the whole row
K.COUNT_CU = C2 - 4; // Allahu Akbar: his face

type Kind = "face" | "world" | "macro";
type FaceSpec = { who: "mazdoor" | "ameer"; pose: Partial<FrontPose>; s0?: number; push?: number; x?: number; y?: number; light?: "l" | "r"; motes?: boolean; a: number; b: number };
type Plan = { kind: Kind; shot: Shot; focus: V3; range: number; actors: Puppet3DActor[]; face?: FaceSpec; tone?: string; bloom?: number; shafts?: boolean; dust?: boolean; macro?: "mazdoor" | "ameer" };

const TONE = {
  sun: "brightness(1.02) saturate(1.05) sepia(0.1)",
  shade: "brightness(0.9) saturate(0.98) sepia(0.14) hue-rotate(-4deg)",
  warm: "brightness(1.0) saturate(1.08) sepia(0.2)",
};
const MX = MDN.MASJID[0];

// ------------------------------------------------------------------ things in the fist
/** two or three gold coins between the fingers (front/back view: drawn on the fist) */
const coinsHeld = (o = 1): React.ReactNode => (
  <g opacity={o}>
    {[[-9, -4], [3, 2], [11, -6]].map(([x, y], i) => (
      <g key={i} transform={`translate(${x} ${y + 8})`}>
        <ellipse rx={9} ry={9} fill="#f2c14a" stroke="#7a5212" strokeWidth={2.5} />
        <ellipse rx={5} ry={5} fill="none" stroke="#c9902e" strokeWidth={1.6} />
      </g>
    ))}
  </g>
);
/** a small jute money pouch tied with a cord */
const pouchHeld = (): React.ReactNode => (
  <g transform="translate(0 14)">
    <path d="M -15 2 Q -20 26 0 30 Q 20 26 15 2 Q 8 -4 0 -2 Q -8 -4 -15 2 Z" fill="#b08a52" stroke="#4a3418" strokeWidth={2.5} />
    <path d="M -8 0 Q 0 6 8 0" fill="none" stroke="#7a3a1a" strokeWidth={3} />
  </g>
);

// ------------------------------------------------------------------ actors
const empty: Puppet3DActor[] = [];
const P = (key: string, look: Partial<Look>, h: number, at: V3, face: V3, pose: Partial<MusafirPose>, extra: Partial<Puppet3DActor> = {}): Puppet3DActor => ({ key, at, face, h, look, pose, light: "r", ...extra });

/** prayer standing: both hands folded on the chest */
const QIYAM: Partial<MusafirPose> = { armF: [30, 100], armB: [30, 100], headTilt: 10, mouth: "neutral", look: 0 };
/** sitting on the mat after the prayer, the right hand raised, counting on the fingers */
const counting = (f: number, seed: number): Partial<MusafirPose> => ({ ...base(f, seed), kneel: 1, lean: 4, headTilt: 8 + 2 * sn(f, 11, seed), armF: [36, 78 + 5 * Math.sin(f / 4 + seed)], armB: [8, 30], mouth: "neutral", talk: 0.18 + 0.18 * Math.abs(Math.sin(f / 3 + seed)), look: 0.2 });
const listening = (f: number, seed: number, brow = 0): Partial<MusafirPose> => ({ ...base(f, seed), kneel: 1, lean: 6, headTilt: -4 + 2 * sn(f, 23, seed), armF: [14, 30], armB: [10, 26], brow, mouth: "neutral", look: -0.3 });

const bazaarCast = (f: number, give = 1): Puppet3DActor[] => {
  const reach = 0.5 + 0.5 * Math.sin(f / 18);
  return [
    P("ameer", AMEER, H_A, MDN.AMEER, [0.45, 0, 1], { ...base(f, 3), lean: 6, headTilt: 6, armF: [lerp(30, 64, give * reach), lerp(20, 8, give)], armB: [-4, 16], brow: 0.2, mouth: "smile", look: 0.4 }, { holdF: coinsHeld(give) }),
    P("buzurg", BUZURG, H_B, [1.05, 0, -1.25], [-0.55, 0, -1], { ...base(f, 7), lean: 14, headTilt: 10, armF: [58, 30], armB: [54, 34], brow: 0.3, mouth: "neutral", look: 0 }),
    P("pardesi", PARDESI, H_P, [-1.35, 0, -1.0], [0.6, 0, -1], { ...base(f, 11), lean: 6, headTilt: 4, armF: [40, 40], armB: [-4, 12], brow: 0.1, mouth: "neutral", look: 0.3 }),
  ];
};
const mazdoorStand = (f: number, pose: Partial<MusafirPose> = {}): Puppet3DActor =>
  P("mazdoor", MAZDOOR, H_M, MDN.MAZDOOR, [-0.8, 0, 0.6], { ...base(f, 5), lean: 3, headTilt: 6, armF: [10, 18], armB: [-6, 12], brow: -0.55, mouth: "neutral", look: -0.6, ...pose }, { hero: true, light: "l" });

const safRow = (f: number, k: number): Puppet3DActor[] => [
  P("ameer", AMEER, H_A, [MX - 1.4, 0, MDN.SAF_Z], [0, 0, -1], { ...base(f, 3), ...QIYAM }),
  P("mazdoor", MAZDOOR, H_M, [MX - 0.45, 0, MDN.SAF_Z], [0, 0, -1], { ...base(f, 5), ...QIYAM }, { hero: true }),
  P("buzurg", BUZURG, H_B, [MX + 0.5, 0, MDN.SAF_Z], [0, 0, -1], { ...base(f, 7), ...QIYAM, lean: 8 }),
  P("pardesi", PARDESI, H_P, [MX + 1.5, 0, MDN.SAF_Z], [0, 0, -1], { ...base(f, 11), ...QIYAM }),
].map((a) => ({ ...a, pose: { ...a.pose, headTilt: (a.pose.headTilt ?? 0) + 4 * k } }));

/** the three poor men sitting in the shade of the hall; they look a little past the camera (towards the one who speaks) */
const hallPoor = (f: number, arrive: number, brow = 0): Puppet3DActor[] => {
  const seat: [string, Partial<Look>, number, number, number][] = [
    ["buzurg", BUZURG, H_B, MX - 1.25, 7],
    ["mazdoor", MAZDOOR, H_M, MX, 5],
    ["pardesi", PARDESI, H_P, MX + 1.25, 11],
  ];
  return seat.map(([key, look, h, x, seed], i) => {
    const k = rk(arrive, i * 0.12, 0.6 + i * 0.12);
    const sit = rk(arrive, 0.55 + i * 0.12, 0.85 + i * 0.12);
    const z = lerp(MDN.HALL_Z + 1.4, MDN.HALL_Z, io(k));
    const pose: Partial<MusafirPose> =
      sit < 1 && k < 1
        ? { ...base(f, seed), walk: 1, step: f / 5 + i, lean: 4, headTilt: 4, armF: [12, 20], armB: [-8, 16], mouth: "neutral", look: 0 }
        : { ...listening(f, seed, brow), kneel: io(sit) };
    return P(key, look, h, [x, 0, z], k < 1 && sit < 1 ? [0, 0, -1] : [-0.35, 0, 1], pose, key === "mazdoor" ? { hero: true } : {});
  });
};
const ameerCounting = (f: number): Puppet3DActor => P("ameer", AMEER, H_A, [MX + 3.6, 0, MDN.HALL_Z - 0.3], [-0.55, 0, 1], { ...counting(f, 3), armF: [62, 112 + 6 * Math.sin(f / 4)], brow: 0.4, mouth: "smile" });
const allSitting = (f: number): Puppet3DActor[] => [
  P("ameer", AMEER, H_A, [MX - 1.9, 0, MDN.HALL_Z], [0.15, 0, 1], { ...counting(f, 3), brow: 0.3 }),
  P("buzurg", BUZURG, H_B, [MX - 0.65, 0, MDN.HALL_Z], [0.05, 0, 1], { ...counting(f, 7), brow: 0.3 }),
  P("mazdoor", MAZDOOR, H_M, [MX + 0.6, 0, MDN.HALL_Z], [-0.05, 0, 1], { ...counting(f, 5), brow: 0.4, mouth: "smile" }, { hero: true }),
  P("pardesi", PARDESI, H_P, [MX + 1.85, 0, MDN.HALL_Z], [-0.15, 0, 1], { ...counting(f, 11), brow: 0.3 }),
];

// ------------------------------------------------------------------ the shot plan (every frame of the film)
const faceBg = (f: number, pos: V3, at: V3, extra: Partial<Plan>): Plan => ({ kind: "face", shot: drift(f, sh(pos, at, 40), 0.015), focus: pos, range: 0.3, actors: empty, ...extra });

const planAt = (f: number): Plan => {
  // ---------------------------------------------------------------- s1: the bazaar
  if (f < K.PALMS) {
    // frame 0: the labourer's face (right) watches the rich man hand out gold at his stall (behind him, left)
    const k = ck(f, 0, K.PALMS);
    const s = moveShot(f, 0, K.PALMS, sh([2.2, 1.55, 4.4], [0.9, 1.25, -2.2], 38), sh([2.0, 1.5, 3.8], [0.7, 1.25, -2.2], 36));
    return {
      kind: "face",
      shot: drift(f, s, 0.015),
      focus: [0.5, 1.2, -2.0],
      range: 3,
      actors: bazaarCast(f),
      face: { who: "mazdoor", a: 0, b: K.PALMS, s0: 1.3, push: 0.12, x: VW * 0.66, y: 1700, light: "l", pose: { brow: -0.7, lookX: -0.75, lookY: 0.1, mouth: "neutral", tilt: -3, turn: lerp(-0.45, -0.3, k) } },
      tone: TONE.sun,
      dust: true,
    };
  }
  if (f < K.PUSH) {
    const k = ck(f, K.PALMS, K.PUSH);
    return faceBg(f, [3.2, 1.6, 3.2], [0.4, 1.4, -2.4], {
      face: { who: "mazdoor", a: K.PALMS, b: K.PUSH, s0: 1.6, push: 0.2, y: 1440, light: "l", pose: { hands: "dua", handsUp: lerp(0.55, 0.9, ik(f, K.PALMS, K.PALMS + 20)), brow: -0.75, lookX: lerp(-0.45, 0, k), lookY: lerp(0.1, 0.85, ik(f, K.PALMS, K.PALMS + 18)), mouth: "neutral", tilt: lerp(-3, 4, k), turn: lerp(-0.35, -0.1, k) } },
      tone: TONE.sun,
    });
  }
  if (f < K.KAISE) {
    // low behind him: the rich man walks off down the street, the labourer stays, the camera rises over his shoulder
    const k = ck(f, K.PUSH, K.KAISE);
    const s = moveShot(f, K.PUSH, K.KAISE, sh([-0.6, 1.3, 4.0], [2.0, 1.35, -0.8], 42), sh([1.4, 1.55, 2.4], [2.6, 1.5, -0.3], 36));
    const am = P("ameer", AMEER, H_A, [lerp(0.4, -3.6, k), 0, lerp(-2.0, -1.2, k)], [-1, 0, 0.1], { ...base(f, 3), walk: 1, step: f / 6, lean: 2, armF: [16, 14], armB: [-10, 16], mouth: "smile", look: 0.2 });
    const cast = bazaarCast(f, 0).filter((a) => a.key !== "ameer");
    return { kind: "world", shot: drift(f, s, 0.02), focus: [2.7, 1.3, 1.5], range: 2.5, actors: [am, ...cast, mazdoorStand(f, { look: -0.8, headTilt: lerp(6, -4, k), brow: lerp(-0.55, 0.1, k) })], tone: TONE.sun, dust: true };
  }
  if (f < K.SAF) {
    const k = ck(f, K.KAISE, K.SAF);
    return faceBg(f, [3.5, 1.65, 3.6], [-0.5, 1.6, -4], {
      face: { who: "mazdoor", a: K.KAISE, b: K.SAF, s0: 1.75, push: 0.35, y: 1640, light: "l", pose: { brow: lerp(0.1, 0.75, ik(f, K.KAISE, K.KAISE + 16)), wide: 0.35 * ik(f, K.KAISE, K.KAISE + 16), lookX: -0.3, lookY: -0.35, mouth: "neutral", tilt: lerp(0, -5, k), turn: lerp(-0.3, -0.05, k) } },
      tone: TONE.sun,
    });
  }
  // ---------------------------------------------------------------- s2: the masjid
  if (f < K.SADQA) {
    // tracking along the saf at chest height: rich and poor shoulder to shoulder
    const k = ck(f, K.SAF, K.SADQA);
    const s = moveShot(f, K.SAF, K.SADQA, sh([MX - 2.6, 1.55, MDN.SAF_Z + 4.6], [MX - 0.3, 1.1, MDN.SAF_Z - 1.2], 44), sh([MX + 2.4, 1.6, MDN.SAF_Z + 4.4], [MX + 0.3, 1.1, MDN.SAF_Z - 1.2], 42));
    return { kind: "world", shot: drift(f, s, 0.015), focus: [lerp(MX - 1, MX + 1, k), 1.2, MDN.SAF_Z], range: 2.4, actors: safRow(f, k), tone: TONE.sun, shafts: true };
  }
  if (f < K.SIT) {
    // at the gate the rich man gives a pouch to the old man; the labourer's fist stays empty
    const k = ck(f, K.SADQA, K.SIT);
    const s = moveShot(f, K.SADQA, K.SIT, sh([MX - 3.2, 1.3, 3.6], [MX - 6.4, 1.2, -0.6], 42), sh([MX - 3.8, 1.35, 3.2], [MX - 6.6, 1.2, -0.7], 40));
    const give = ik(f, K.SADQA + 4, K.SADQA + 20);
    return {
      kind: "world",
      shot: drift(f, s, 0.015),
      focus: [MX - 5.8, 1.2, -0.6],
      range: 2.6,
      actors: [
        P("ameer", AMEER, H_A, [MX - 6.74, 0, -0.57], [0.8, 0, -0.6], { ...base(f, 3), lean: 8, headTilt: 8, armF: [lerp(20, 58, give), 18], armB: [-4, 14], mouth: "smile", brow: 0.2, look: 0.3 }, { holdF: give < 0.9 ? pouchHeld() : undefined }),
        P("buzurg", BUZURG, H_B, [MX - 5.86, 0, -1.23], [-0.8, 0, 0.6], { ...base(f, 7), lean: 12, headTilt: 8, armF: [lerp(30, 56, give), 32], armB: [lerp(30, 50, give), 34], mouth: "smile", brow: 0.3, look: 0 }, { holdF: give >= 0.9 ? pouchHeld() : undefined }),
        P("mazdoor", MAZDOOR, H_M, [MX - 4.6, 0, 0.6], [-0.8, 0, -0.5], { ...base(f, 5), lean: 2, headTilt: 10, armF: [4 + 6 * k, 12], armB: [-6, 10], brow: -0.7, mouth: "sad", look: -0.3, grip: true }, { hero: true }),
      ],
      tone: TONE.sun,
    };
  }
  if (f < K.HOPE) {
    // the poor walk into the shade of the palm hall and sit down to listen
    const k = ck(f, K.SIT, K.HOPE);
    const s = moveShot(f, K.SIT, K.HOPE, sh([MX - 2.6, 1.55, MDN.HALL_Z + 6.4], [MX - 0.2, 1.0, MDN.HALL_Z], 44), sh([MX - 1.6, 1.15, MDN.HALL_Z + 4.4], [MX + 0.1, 0.85, MDN.HALL_Z], 38));
    return { kind: "world", shot: drift(f, s, 0.012), focus: [MX, 0.9, MDN.HALL_Z], range: 2.2, actors: hallPoor(f, ck(f, K.SIT - 12, K.SIT + 30), 0.1 * k), tone: TONE.shade, shafts: true, bloom: 0.5 };
  }
  if (f < K.LIFT) {
    const k = ck(f, K.HOPE, K.LIFT);
    return faceBg(f, [MX - 0.9, 1.0, MDN.HALL_Z + 1.6], [MX + 2.5, 1.3, MDN.HALL_Z - 2], {
      face: { who: "mazdoor", a: K.HOPE, b: K.LIFT, s0: 1.7, push: 0.3, y: 1660, light: "r", pose: { brow: lerp(-0.2, 0.7, ik(f, K.HOPE + 30, K.LIFT - 10)), wide: 0.4 * ik(f, K.HOPE + 40, K.LIFT - 6), lookX: -0.4, lookY: 0.05, mouth: "neutral", tilt: lerp(3, -2, k), turn: -0.3 } },
      tone: TONE.shade,
      shafts: true,
    });
  }
  // ---------------------------------------------------------------- s3: the fingers
  if (f < K.FINGERS) {
    const k = ck(f, K.LIFT, K.FINGERS);
    return faceBg(f, [MX - 0.4, 1.0, MDN.HALL_Z + 1.5], [MX + 2.8, 1.25, MDN.HALL_Z - 2], {
      face: { who: "mazdoor", a: K.LIFT, b: K.FINGERS, s0: 1.6, push: 0.2, y: 1440, light: "r", pose: { hands: "dua", handsUp: lerp(0.55, 1, ik(f, K.LIFT + 6, K.FINGERS - 10)), brow: 0.2, lookX: 0, lookY: lerp(0.3, 0.75, k), mouth: "neutral", tilt: 2, turn: lerp(-0.2, 0, k) } },
      tone: TONE.shade,
    });
  }
  if (f < K.ROW) return { kind: "macro", macro: "mazdoor", shot: sh([MX, 1.0, MDN.HALL_Z + 1.5], [MX, 1, MDN.HALL_Z], 40), focus: [MX, 1, MDN.HALL_Z], range: 0.3, actors: empty, tone: TONE.shade };
  if (f < K.COUNT_CU) {
    // after the prayer: the whole row sits and counts, the camera slides along it
    const s = moveShot(f, K.ROW, K.COUNT_CU, sh([MX - 2.8, 1.1, MDN.HALL_Z + 3.0], [MX - 0.6, 0.9, MDN.HALL_Z], 40), sh([MX + 2.4, 1.0, MDN.HALL_Z + 2.8], [MX + 0.6, 0.85, MDN.HALL_Z], 38));
    return { kind: "world", shot: drift(f, s, 0.012), focus: [MX, 0.9, MDN.HALL_Z], range: 2.2, actors: hallPoor(f, 1, 0.3).map((a) => ({ ...a, pose: { ...a.pose, ...counting(f, a.key.length) }, face: [0, 0, 1] as V3 })), tone: TONE.shade, shafts: true, bloom: 0.5 };
  }
  if (f < K.TWIST)
    return faceBg(f, [MX + 0.4, 1.0, MDN.HALL_Z + 1.5], [MX - 2.8, 1.25, MDN.HALL_Z - 2], {
      face: { who: "mazdoor", a: K.COUNT_CU, b: K.TWIST, s0: 1.7, push: 0.25, y: 1660, light: "r", motes: true, pose: { brow: 0.5, lookX: 0, lookY: 0.55, mouth: "smile", talk: 0.15 + 0.2 * Math.abs(Math.sin(f / 3)), tilt: -2 + 2 * sn(f, 13), turn: 0.1 } },
      tone: TONE.shade,
    });
  // ---------------------------------------------------------------- s4: the twist
  if (f < K.SHOCK) {
    // past the pillars: the rich man sits at another pillar, counting on his fingers too
    const s = moveShot(f, K.TWIST, K.SHOCK, sh([MX + 0.2, 1.05, MDN.HALL_Z + 1.4], [MX + 3.2, 0.95, MDN.HALL_Z - 0.6], 40), sh([MX + 1.2, 0.95, MDN.HALL_Z + 2.2], [MX + 3.6, 0.85, MDN.HALL_Z - 0.3], 34));
    return { kind: "world", shot: drift(f, s, 0.01), focus: [MX + 3.6, 0.85, MDN.HALL_Z - 0.3], range: 1.6, actors: [ameerCounting(f)], tone: TONE.shade, shafts: true, bloom: 0.5 };
  }
  if (f < K.FAZL) return { kind: "macro", macro: "ameer", shot: sh([MX + 3, 1.0, MDN.HALL_Z + 1.5], [MX + 3.6, 1, MDN.HALL_Z], 40), focus: [MX + 3.6, 1, MDN.HALL_Z], range: 0.3, actors: empty, tone: TONE.shade };
  // ---------------------------------------------------------------- s5: Allah's grace
  if (f < K.SMILE) {
    const k = ck(f, K.FAZL, K.SMILE);
    const s = moveShot(f, K.FAZL, K.SMILE, sh([MX, 1.0, MDN.HALL_Z + 4.2], [MX, 0.9, MDN.HALL_Z], 40), sh([MX, 3.6, MDN.HALL_Z + 6.6], [MX, 0.7, MDN.HALL_Z - 0.4], 42));
    return { kind: "world", shot: drift(f, s, 0.012), focus: [MX, 0.9, MDN.HALL_Z], range: lerp(2, 5, k), actors: allSitting(f), tone: TONE.warm, shafts: true, bloom: 0.6 };
  }
  if (f < K.ASK)
    return faceBg(f, [MX + 0.6, 1.0, MDN.HALL_Z + 1.5], [MX - 2.8, 1.25, MDN.HALL_Z - 2], {
      face: { who: "mazdoor", a: K.SMILE, b: K.ASK, s0: 1.7, push: 0.2, y: 1660, light: "r", motes: true, pose: { brow: 0.5, lookX: 0.1, lookY: -0.15, mouth: "smile", eyeOpen: f > K.SMILE + 20 && f < K.SMILE + 32 ? 0.1 : 1, tilt: 3, turn: 0.05 } },
      tone: TONE.warm,
      shafts: true,
    });
  // ---------------------------------------------------------------- s6: the question
  return faceBg(f, [MX + 0.6, 1.0, MDN.HALL_Z + 1.5], [MX - 2.8, 1.25, MDN.HALL_Z - 2], {
    face: { who: "mazdoor", a: K.ASK, b: B("s6-sawal"), s0: 1.6, push: 0.15, y: 1440, light: "r", pose: { hands: "dua", handsUp: lerp(0.6, 0.95, ik(f, K.ASK, K.ASK + 20)), brow: 0.35, lookX: 0, lookY: 0, mouth: "smile", tilt: 0, turn: lerp(0.1, 0, ik(f, K.ASK, K.ASK + 30)) } },
    tone: TONE.warm,
  });
};

// ------------------------------------------------------------------ 3D world
const SHAFTS = [0, 1, 2, 3, 4].map((i) => ({ from: [MX - 5 + i * 2.6, MDN.ROOF_Y + 0.2, MDN.HALL_Z - 1.4] as V3, to: [MX - 5.6 + i * 2.6, 0, MDN.HALL_Z + 0.6] as V3, r: 0.32 }));
const World: React.FC<{ f: number; plan?: Plan }> = ({ f, plan }) => {
  const t = f / 30;
  const p = plan ?? planAt(f);
  const at: V3 = [p.focus[0], 0, p.focus[2]];
  const near = p.shot.pos[0];
  return (
    <>
      <CameraRig shot={p.shot} />
      <SebSky u={0.03} />
      <RealSebLights u={0.03} at={at} shadow={20} ambBoost={1.15} />
      <FarHills />
      <RealMadinah t={t} near={near} />
      {p.shafts && <Shafts3D beams={SHAFTS} opacity={0.05} />}
      {p.dust && <Dust3D c={[1.5, 1.2, 0]} t={t} r={6} n={160} />}
      {p.actors
        .filter((a) => a.at[1] < 0.1)
        .map((a) => (
          <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.24} opacity={0.3} />
        ))}
      <PostFX focus={p.focus} range={p.range} bloom={p.bloom ?? 0.4} saturation={0.12} contrast={0.12} brightness={0.0} />
    </>
  );
};

// ------------------------------------------------------------------ 2D layer
const LOOKOF = { mazdoor: MAZDOOR, ameer: AMEER } as const;

const Motes: React.FC<{ f: number; a: number }> = ({ f, a }) => (
  <g>
    {Array.from({ length: 22 }, (_, i) => {
      const t0 = a + (i % 11) * 4;
      const k = ck(f, t0, t0 + 56);
      const x = VW / 2 + (((i * 97) % 520) - 260) + Math.sin(f / 9 + i) * 24;
      const y = 1380 - k * 560;
      return <circle key={i} cx={x} cy={y} r={6 + (i % 4) * 3} fill="#ffe08a" opacity={0.75 * Math.sin(Math.PI * k) * (f >= t0 ? 1 : 0)} />;
    })}
  </g>
);

const FaceCU: React.FC<{ f: number; spec: FaceSpec; tone?: string; ctx?: SceneCtx }> = ({ f, spec, tone, ctx }) => {
  const k = ck(f, spec.a, spec.b);
  const s = (spec.s0 ?? 1.7) + (spec.push ?? 0.2) * io(k);
  const x = (spec.x ?? VW / 2) + sn(f, 46) * 10 + (1 - io(k)) * 14;
  const y = (spec.y ?? 1650) + sn(f, 53) * 5;
  // he never speaks: lips move only when the pose says so (counting under his breath)
  const talk = spec.pose.talk ?? 0;
  void ctx;
  return (
    <>
      <rect width={VW} height={VH} fill="#1a120a" opacity={0.2} />
      <g transform={`translate(${x} ${y})`} style={tone ? { filter: tone } : undefined}>
        <MusafirFront x={0} y={0} s={s} look={LOOKOF[spec.who]} pose={{ t: f / 30, eyeOpen: blink(f, 5), ...spec.pose, talk }} light={spec.light} />
      </g>
      {spec.motes && <Motes f={f} a={spec.a} />}
    </>
  );
};

// ------------------------------------------------------------------ macro: one hand counting on the finger joints
/** The right hand seen from the palm side, fingers up: sleeve + cuff, wrist, palm, four jointed fingers (three
 * creases each), the thumb from the palm's lower left whose tip walks from joint to joint (`step` = count). One skin
 * colour, one outline. Local units: palm centre (0, 120), fingertips near y = -330. */
const FINGERS: { x: number; len: number; w: number; tilt: number }[] = [
  { x: -108, len: 230, w: 66, tilt: -6 },
  { x: -36, len: 262, w: 70, tilt: -2 },
  { x: 36, len: 246, w: 68, tilt: 2 },
  { x: 104, len: 190, w: 60, tilt: 7 },
];
const fingerTop = (i: number): [number, number] => [FINGERS[i].x, -20];
const jointAt = (i: number, seg: number): [number, number] => {
  // seg 0 = base phalanx, 2 = tip phalanx; centre of that segment
  const fn = FINGERS[i];
  const [x0, y0] = fingerTop(i);
  const d = fn.len * (0.18 + seg * 0.32);
  const a = (fn.tilt * Math.PI) / 180;
  return [x0 + Math.sin(a) * d, y0 - Math.cos(a) * d];
};
const HandCount: React.FC<{ look: Partial<Look>; step: number; press: number; ring?: boolean }> = ({ look, step, press, ring }) => {
  const s = look.skin ?? "#c98a58";
  const d = look.skinShade ?? "#a86c40";
  const ol = "#3a2216";
  const robe = look.robe ?? "#6b5a3a";
  const fi = [0, 1, 2, 1][step % 4];
  const seg = 0;
  const [tx, ty] = jointAt(fi, seg);
  // the thumb: from the ball of the palm (lower left), one knuckle, the tip pressed on the joint
  const bx0 = -140;
  const by0 = 120;
  const mx = lerp(bx0, tx, 0.5) - 58;
  const my = lerp(by0, ty, 0.5) + 22;
  const bone = (pts: [number, number][], w: number) => {
    const path = `M ${pts[0][0]} ${pts[0][1]} ` + pts.slice(1).map((q) => `L ${q[0]} ${q[1]}`).join(" ");
    return (
      <g>
        <path d={path} fill="none" stroke={ol} strokeWidth={w + 12} strokeLinecap="round" strokeLinejoin="round" />
        <path d={path} fill="none" stroke={s} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
        <path d={path} fill="none" stroke={d} strokeWidth={w * 0.26} strokeLinecap="round" strokeLinejoin="round" opacity={0.3} transform="translate(9 6)" />
      </g>
    );
  };
  return (
    <g>
      {/* sleeve + cuff from the bottom */}
      <path d="M -170 330 Q -190 520 -220 760 L 200 760 Q 170 520 150 330 Z" fill={robe} stroke={ol} strokeWidth={9} strokeLinejoin="round" />
      <path d="M -168 340 Q -10 372 150 340" fill="none" stroke="#e8d9b0" strokeWidth={24} strokeLinecap="round" opacity={0.85} />
      {/* wrist */}
      <path d="M -120 250 Q -128 300 -132 345 L 120 345 Q 118 300 112 250 Z" fill={s} stroke={ol} strokeWidth={9} strokeLinejoin="round" />
      {/* four fingers (behind the palm's upper edge) */}
      {FINGERS.map((fn, i) => {
        const [x0, y0] = fingerTop(i);
        const a = (fn.tilt * Math.PI) / 180;
        const tip: [number, number] = [x0 + Math.sin(a) * fn.len, y0 - Math.cos(a) * fn.len];
        const lit = i === fi;
        return (
          <g key={i}>
            {bone([[x0, y0 + 40], tip], fn.w)}
            {/* creases between the phalanges */}
            {[0.34, 0.66].map((q, j) => {
              const cx = x0 + Math.sin(a) * fn.len * q;
              const cy = y0 - Math.cos(a) * fn.len * q;
              return <path key={j} d={`M ${cx - fn.w * 0.34} ${cy} Q ${cx} ${cy + 7} ${cx + fn.w * 0.34} ${cy}`} fill="none" stroke={ol} strokeWidth={4} opacity={0.55} strokeLinecap="round" />;
            })}
            {lit && <circle cx={jointAt(i, seg)[0]} cy={jointAt(i, seg)[1]} r={fn.w * 0.42} fill="#ffe08a" opacity={0.28 + 0.2 * press} />}
          </g>
        );
      })}
      {ring && (
        <g>
          <rect x={-36 - 40} y={-60} width={80} height={22} rx={10} fill="#f2c14a" stroke="#6a4610" strokeWidth={5} />
          <circle cx={-36} cy={-49} r={14} fill="#c8261c" stroke="#6a4610" strokeWidth={4} />
        </g>
      )}
      {/* the palm */}
      <path d="M -156 10 Q -170 140 -138 262 Q -10 300 126 262 Q 160 140 146 0 Q 0 -28 -156 10 Z" fill={s} stroke={ol} strokeWidth={9} strokeLinejoin="round" />
      <path d="M -120 120 Q -10 160 110 96" fill="none" stroke={d} strokeWidth={5} opacity={0.45} strokeLinecap="round" />
      <path d="M -110 190 Q -20 210 60 170" fill="none" stroke={d} strokeWidth={4} opacity={0.4} strokeLinecap="round" />
      {/* thumb mount + the thumb reaching the joint */}
      <path d="M -152 70 Q -214 150 -176 236 Q -136 268 -84 222 Q -96 140 -152 70 Z" fill={s} stroke={ol} strokeWidth={8} strokeLinejoin="round" />
      {bone([[bx0, by0], [mx, my], [tx - 10, ty + 22 - 6 * press]], 58)}
      <path d={`M ${mx - 20} ${my + 4} Q ${mx} ${my - 10} ${mx + 18} ${my + 2}`} fill="none" stroke={ol} strokeWidth={4} opacity={0.5} strokeLinecap="round" />
      <ellipse cx={tx - 8} cy={ty + 14 - 6 * press} rx={19} ry={13} fill="#f2d8c0" opacity={0.8} transform={`rotate(-35 ${tx - 8} ${ty + 14})`} />
    </g>
  );
};

const PHRASES = [
  { a: C0, b: C1, ur: "SubhanAllah", en: "SubhanAllah" },
  { a: C1, b: C2, ur: "Alhamdulillah", en: "Alhamdulillah" },
  { a: C2, b: C3, ur: "Allahu Akbar", en: "Allahu Akbar" },
];
const countAt = (f: number) => {
  const i = f < C1 ? 0 : f < C2 ? 1 : 2;
  const ph = PHRASES[i];
  return { i, n: f < ph.a ? 0 : Math.min(33, Math.round(33 * io(ck(f, ph.a, ph.b - 6)))) };
};

const Macro: React.FC<{ f: number; who: "mazdoor" | "ameer" }> = ({ f, who }) => {
  const rich = who === "ameer";
  const t0 = rich ? K.SHOCK : C0 - 8;
  const open = rich ? 1 : ik(f, K.FINGERS, K.FINGERS + 16);
  const counting = f >= t0;
  const step = counting ? Math.floor((f - t0) / 5) : 0;
  const press = counting ? Math.abs(Math.sin(((f - t0) / 5) * Math.PI)) : 0;
  const sc = rich ? lerp(1.45, 1.6, ik(f, K.SHOCK, K.FAZL)) : lerp(1.35, 1.6, ik(f, K.FINGERS, K.ROW));
  return (
    <>
      <rect width={VW} height={VH} fill="#1c140c" opacity={0.55} />
      <g transform={`translate(${VW / 2 + 10 * sn(f, 17)} ${lerp(1460, 1240, open) + 6 * sn(f, 23)}) scale(${sc}) rotate(${lerp(-10, -4, open)})`} style={{ filter: TONE.shade }}>
        <HandCount look={rich ? AMEER : MAZDOOR} step={step} press={press} ring={rich} />
      </g>
      <defs>
        <radialGradient id="ask-v" cx="0.5" cy="0.45" r="0.75">
          <stop offset="0.45" stopColor="#000" stopOpacity={0} />
          <stop offset="1" stopColor="#000" stopOpacity={0.7} />
        </radialGradient>
      </defs>
      <rect width={VW} height={VH} fill="url(#ask-v)" />
    </>
  );
};

const Picture: React.FC<{ f: number; ctx?: SceneCtx }> = ({ f, ctx }) => {
  const p = planAt(f);
  if (p.kind === "macro") return <Macro f={f} who={p.macro ?? "mazdoor"} />;
  if (p.kind === "face" && p.face)
    return (
      <>
        {p.actors.length > 0 && <Puppets3D shot={p.shot} actors={p.actors} heroMinPx={0} filter={() => `${p.tone ?? ""} blur(1.5px)`} />}
        <FaceCU f={f} spec={p.face} tone={p.tone} ctx={ctx} />
      </>
    );
  if (!p.actors.length) return null;
  return <Puppets3D shot={p.shot} actors={p.actors} heroMinPx={0} filter={() => p.tone} />;
};

// ------------------------------------------------------------------ overlay: hook, the 33 counter, end line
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
  { at: K.PALMS, col: "#2a1c10", w: 5 },
  { at: K.PUSH, col: "#2a1c10", w: 5 },
  { at: K.KAISE, col: "#2a1c10", w: 4 },
  { at: K.SAF, col: "#2a1c10", w: 8 },
  { at: K.SADQA, col: "#2a1c10", w: 5 },
  { at: K.SIT, col: "#2c2014", w: 6 },
  { at: K.HOPE, col: "#2c2014", w: 5 },
  { at: K.LIFT, col: "#2c2014", w: 6 },
  { at: K.FINGERS, col: "#1c140c", w: 6 },
  { at: K.ROW, col: "#2c2014", w: 6 },
  { at: K.COUNT_CU, col: "#2c2014", w: 5 },
  { at: K.TWIST, col: "#2c2014", w: 7 },
  { at: K.SHOCK, col: "#2c2014", w: 4 },
  { at: K.FAZL, col: "#2a1c10", w: 8 },
  { at: K.SMILE, col: "#2a1c10", w: 6 },
  { at: K.ASK, col: "#2a1c10", w: 6 },
];

const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const dip = Math.max(0, ...DIPS().map((d) => 1 - Math.abs(f - d.at) / d.w));
  const dipCol = DIPS().reduce((b, d) => (Math.abs(f - d.at) < Math.abs(f - b.at) ? d : b)).col;
  const c = countAt(f);
  const showCount = f >= C0 - 4 && f < C3 + 12;
  return (
    <AbsoluteFill>
      {f < 60 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 400, opacity: interpolate(f, [0, 3, 48, 60], [0.9, 1, 1, 0], { extrapolateRight: "clamp" }) }}>
          <div style={{ ...textStyle(104, "#ffe28a"), maxWidth: 1000, lineHeight: 1.04 }}>{tr(lang, { ur: "Khaali haath…", en: "Empty hands…" })}</div>
          <div style={{ ...textStyle(112, "#ffffff"), maxWidth: 1000, lineHeight: 1.04, marginTop: 4 }}>{tr(lang, { ur: "phir bhi aage?", en: "still ahead?" })}</div>
        </AbsoluteFill>
      )}
      {showCount && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 250, opacity: interpolate(f, [C0 - 4, C0 + 4, C3, C3 + 12], [0, 1, 1, 0], { extrapolateRight: "clamp" }) }}>
          <div style={{ ...textStyle(150, "#ffd25a"), lineHeight: 1 }}>{c.n}</div>
          <div style={{ ...textStyle(66, "#fff4d8"), marginTop: 4 }}>{PHRASES[c.i].ur}</div>
          <div style={{ display: "flex", gap: 18, marginTop: 14 }}>
            {PHRASES.map((_, i) => (
              <div key={i} style={{ width: 22, height: 22, borderRadius: 11, background: i < c.i ? "#ffd25a" : i === c.i ? "#fff4d8" : "rgba(255,255,255,0.25)", border: "3px solid #14100a" }} />
            ))}
          </div>
        </AbsoluteFill>
      )}
      {f >= K.END_CARD && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 190, opacity: Math.min(1, (f - K.END_CARD) / 12) }}>
          <div style={{ ...textStyle(96), maxWidth: 940, lineHeight: 1.1 }}>{tr(lang, { ur: "Ungliyan bhi khazana hain.", en: "Your fingers are a treasure too." })}</div>
          <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 34, color: "#f4ecd8", marginTop: 18, textShadow: "0 2px 6px #14100a" }}>Sahih Muslim 595</div>
        </AbsoluteFill>
      )}
      {dip > 0 && <AbsoluteFill style={{ background: dipCol, opacity: io(dip) * 0.6 }} />}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ cover (skill new-film 3c3: split, cold doubt above, warm gold below)
const CoverPic: React.FC<{ f: number; plan?: Plan; filter: string }> = ({ f, plan, filter }) => {
  const p = plan ?? planAt(f);
  return (
    <AbsoluteFill style={{ filter }}>
      <World3D w={VW} h={VH}>
        <World f={f} plan={p} />
      </World3D>
      <svg width={VW} height={VH} viewBox={`0 0 ${VW} ${VH}`} style={{ position: "absolute", inset: 0 }}>
        {p.kind === "face" && p.face ? <FaceCU f={f} spec={p.face} tone={p.tone} /> : <Puppets3D shot={p.shot} actors={p.actors} heroMinPx={0} filter={() => p.tone} />}
      </svg>
    </AbsoluteFill>
  );
};
const COVER_FACE = K.PALMS + 30; // the labourer looks at his empty palms
const goldPlan = (): Plan => ({ kind: "world", shot: sh([1.0, 1.3, 1.5], [0.0, 1.05, -2.8], 36), focus: [0.1, 1.1, -2.4], range: 2.4, actors: bazaarCast(30), tone: TONE.sun });
type CoverText = { label: [string, string]; lines: [string[], string[]] };
const mkCover = (t: CoverText): React.FC<{ lang: Lang }> => ({ lang }) => {
  const i = lang === "en" ? 1 : 0;
  return (
    <HighCtrThumb
      top={<CoverPic f={COVER_FACE} filter="brightness(1.12) saturate(1.05) hue-rotate(10deg)" />}
      bottom={<CoverPic f={30} plan={goldPlan()} filter="brightness(1.08) saturate(1.2)" />}
      topShift={-330}
      bottomShift={-420}
      label={t.label[i]}
      lines={t.lines[i]}
      colors={["#ffd83a", "#ffffff"]}
      ribbon="Sahih Muslim 595"
      charW={0.7}
    />
  );
};
/** [0] chosen: the reel's own hook (empty hands vs the rich), the shock "still ahead"; [1] the key; [2] the number. */
const COVERS = [
  mkCover({ label: ["AMEER SONA BAANT RAHE THE\u2026", "THE RICH GAVE AWAY GOLD\u2026"], lines: [["KHAALI HAATH,", "PHIR BHI AAGE?!"], ["EMPTY HANDS,", "STILL AHEAD?!"]] }),
  mkCover({ label: ["NA PAISA, NA MEHNAT", "NO MONEY, NO LABOUR"], lines: [["SIRF UNGLIYON SE", "AMEER SE AAGE?!"], ["JUST FINGERS,", "AHEAD OF THE RICH?!"]] }),
  mkCover({ label: ["GAREEB KA EK RAAZ", "A POOR MAN'S SECRET"], lines: [["33 \u00d7 3 =", "AMEER SE AAGE?!"], ["33 \u00d7 3 =", "AHEAD OF THE RICH?!"]] }),
];

// ------------------------------------------------------------------ sounds (real CC0 recordings)
const sfx = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const sfxList = (): FilmVisuals["sfx"] => [
  sfx("crowd-murmur.mp3", 0, 0.16, K.SAF),
  { file: "sfx/village-ambience.mp3", at: 0, volume: 0.12, until: K.SAF },
  sfx("coins.mp3", 10, 0.3),
  sfx("camel-bell.mp3", 90, 0.12, K.SAF),
  sfx("step-sand.mp3", K.PUSH + 4, 0.22, K.KAISE),
  sfx("heartbeat-slow.mp3", K.KAISE, 0.28, K.SAF),
  sfx("breeze.mp3", K.SAF, 0.16, K.ASK),
  sfx("pigeon.mp3", K.SAF + 10, 0.14, K.SIT),
  sfx("cloth.mp3", K.SADQA + 6, 0.22),
  sfx("coins.mp3", K.SADQA + 14, 0.18),
  sfx("step-sand.mp3", K.SIT, 0.2, K.SIT + 60),
  sfx("cloth.mp3", K.SIT + 50, 0.18),
  sfx("magic-shimmer.mp3", K.FINGERS + 4, 0.26),
  sfx("birds.mp3", K.ROW, 0.12, K.ASK),
  sfx("heartbeat-slow.mp3", K.TWIST, 0.3, K.FAZL),
  sfx("magic-shimmer.mp3", K.FAZL + 6, 0.3),
  { file: "sfx/chime.wav", at: K.END_CARD, volume: 0.3 },
];

const scene = (id: SId): SceneVisual => ({
  nominal: [A(id), B(id)],
  world: (f) => <World f={f} />,
  render: (f, ctx) => <Picture f={f} ctx={ctx} />,
});

export const ameerSeAageVisuals: FilmVisuals = {
  scenes: Object.fromEntries(SIDS.map((id) => [id, scene(id)])),
  sfx: sfxList(),
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
  thumbnails: COVERS,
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
void L3;
void L5;
void L7;
void L8;
void L9;
