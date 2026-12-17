// Ek Alhamdulillah ki Maafi (ek-alhamdulillah-ki-maafi, Short 9:16, toon set): Baghdad's bazaar is on fire; a man
// shouts that Sari Saqati's shop was spared; he says "Alhamdulillah!", then turns and sees his neighbours' shops
// burning. For thirty years he asked forgiveness for that one Alhamdulillah: "the sin was that my brothers were
// burning and my heart was glad only for myself". Ends on Bukhari 13 (no one of you believes until he wants for his
// brother what he wants for himself). Mashhoor waqia (Tarikh Baghdad / Sifat al-Safwa); story stays with Sari.
// Look: toon set from the start (owner 2026-12-17: "character 1080p and background 240 hi rakho"): 2D puppets
// (Puppets3D, 1080p) over Blender Cycles plates (blender/anim/ek-alhamdulillah-ki-maafi.py, 240p) rendered from the
// exact per-frame camera exported by ekAlhamdulillahPlateState (cams.ts). One set, four states: the bazaar on fire at
// night; Sari's shop thirty years later by lamplight (tees, sawaal); the rebuilt bazaar at dawn (hadith).
// Islamic rules: no Prophet or Companion is drawn; Sari Saqati is not on the back-only list (face shown, owner told).
// Nominal frames = the Urdu voice (EkAlhamdulillahKiMaafiClock.ts).

import { HighCtrThumb } from "../film/HighCtrThumb";
import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx, type SceneVisual } from "../film/types";
import { moveShot, type Shot, type V3 } from "../../three-d/library/World3D";
import { Puppets3D, type Puppet3DActor } from "../library/Puppet3D";
import { PlateImage } from "../library/Plate";
import { worldFrame } from "../library/AnimWorld";
import type { MusafirPose } from "../Musafir";
import { poolLook, poolScale } from "../library/LookPool";
import { L, R, TOTAL } from "./EkAlhamdulillahKiMaafiClock";

// ------------------------------------------------------------------ clock
const A0 = L["aag#0"];
const K0 = L["khabar#0"], K1 = L["khabar#1"];
const M0 = L["mudkar#0"];
const T0 = L["tees#0"];
const S0 = L["sawaal#0"], S1 = L["sawaal#1"];
const H0 = L["hadith#0"];
const AAG_CUT = A0 + 92; // "…Sari Saqati ki dukaan bhi wahin thi": the wide of the burning bazaar
const RUN1 = K0 + 62; // the man has reached Sari
const TURN0 = M0 + 4, TURN1 = M0 + 22; // Sari turns towards the fire
const FALL = M0 + 58; // his face falls
const TEES_CLOSE = T0 + 74;
const ANSWER2 = S1 + 96; // "…aur mera dil sirf apne liye khush hua"
const DAWN_WIDE = H0 + 142;
const END_TXT = H0 + 186;
const SHARE_TXT = TOTAL - 16;
const cl = (v: number) => Math.max(0, Math.min(1, v));
const ck = (f: number, a: number, b: number) => cl((f - a) / Math.max(1, b - a));
const io = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const ik = (f: number, a: number, b: number) => io(ck(f, a, b));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const mix3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const norm = (v: V3): V3 => {
  const n = Math.hypot(v[0], v[2]) || 1;
  return [v[0] / n, 0, v[2] / n];
};
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const sh = (pos: V3, at: V3, fov = 40, roll = 0): Shot => ({ pos, at, fov, roll });
type Mood = "fire" | "lamp" | "dawn";
const moodAt = (f: number): Mood => (f < R.tees[0] ? "fire" : f < R.hadith[0] ? "lamp" : "dawn");

// ------------------------------------------------------------------ people (Look pool, films/look-pool-log.json)
const SARI = { ...poolLook("dukaandaar", 9101, 2), tall: 1 }; // Sari Saqati, the trader (~45 at the fire)
// thirty years later: the same face, white in the beard, slower
const SARI_OLD = { ...SARI, beardGrey: true, beard: "#d6d1c6", hairColor: "#c4beb2", age: 0.95, stoop: 6, beardStyle: "full" as const, beardLength: 0.95 };
const CRIER = { ...poolLook("naujawan", 9102, 1), tall: 1 }; // the man who runs up shouting
const PADOSI = { ...poolLook("kisan", 9103, 0), tall: 1 }; // the neighbour on his knees before his burning shop
const BHISHTI = { ...poolLook("mazdoor", 9104, 2), tall: 1 }; // throwing water
const RUNNER = { ...poolLook("pardesi", 9105, 1), tall: 1 };
const SAAIL = { ...poolLook("naujawan", 9106, 0), tall: 1 }; // the young man who asks, thirty years later
const DOST = { ...poolLook("mazdoor", 9107, 0), tall: 1 }; // the neighbour Sari helps at dawn
const HS = 1.72 * poolScale("dukaandaar");
const HN = 1.78 * poolScale("naujawan");
const HK = 1.76 * poolScale("kisan");
const HM = 1.75 * poolScale("mazdoor");
const HP = 1.77 * poolScale("pardesi");
const base = (f: number): Partial<MusafirPose> => ({ time: f / 30, step: 0, walk: 0 });
type Act = Puppet3DActor;
const walkPose = (f: number, k: number, rate = 4.6): Partial<MusafirPose> => ({ walk: k > 0.01 && k < 0.99 ? 1 : 0, step: f / rate, armF: [16, 18], armB: [-10, 14] });

// ------------------------------------------------------------------ the set (same numbers as the Blender script)
// The lane runs along z (x -2..2). Left row of shops x -5..-2, right row x 2..5. Sari's shop: left, z -1.3..1.3.
// Burning (fire mood): left z -3, -6, -9; right z 1.5, -1.5, -4.5, -7.5. Sari's shop and its left neighbour z 3 stand.
const SARI_FRONT: V3 = [-1.55, 0, 0.35]; // in the lane before his own shop
const CRY_FROM: V3 = [1.1, 0, -6.4];
const CRY_TO: V3 = [-0.45, 0, -0.95];
const PADOSI_AT: V3 = [1.3, 0, -1.9];
const BHISHTI_AT: V3 = [0.9, 0, -4.4];
const FIRE_LOOK: V3 = [1.6, 0, -2.6]; // what he turns to see
const toCrier = norm(sub(CRY_TO, SARI_FRONT));
const toFire = norm(sub(FIRE_LOOK, SARI_FRONT));
// inside his shop, thirty years later
const FL = 0.22; // the raised floor (chabutra) of Sari's shop
const SARI_IN: V3 = [-3.55, FL, -0.15];
const SAAIL_AT: V3 = [-2.6, FL, 0.62];
const toSaail = norm(sub(SAAIL_AT, SARI_IN));
const toSari = norm(sub(SARI_IN, SAAIL_AT));
const SARI_IN_FACE = norm([1, 0, 0.35]);
// dawn: at the neighbour's shop across the lane (right row, z -1.5)
const DOST_AT: V3 = [1.45, 0, -1.55];
const SARI_DAWN0: V3 = [-0.6, 0, 0.6];
const SARI_DAWN1: V3 = [0.78, 0, -1.2];

const sari = (f: number, at: V3, face: V3, p: Partial<MusafirPose>, old = false): Act => ({ key: "sari", at, face, h: old ? HS * 0.97 : HS, look: old ? SARI_OLD : SARI, hero: true, pose: { ...base(f), ...p } });
const talkAt = (f: number, a: number, b: number, k = 0.45) => (f >= a && f < b ? 0.25 + k * Math.abs(Math.sin(f / 2.3)) : 0);

const fireActors = (f: number): Act[] => {
  const list: Act[] = [];
  // Sari
  if (f < K1 - 2) {
    // in the lane before his shop, staring at the fire up the bazaar, then at the man running towards him
    const k = ik(f, K0 + 10, K0 + 30);
    const face = norm(mix3(norm([0.4, 0, 0.92]), toCrier, k));
    list.push(sari(f, SARI_FRONT, face, { brow: -0.8, sweat: 0.7, eyeOpen: 1.15, look: f < K0 ? -0.6 : 0.2, mouth: "open", armF: [22, 34], armB: [18, 30], lean: 4 }));
  } else if (f < M0 + 2) {
    // "Alhamdulillah!": relief, both hands come up, palms open, eyes close
    const up = ik(f, K1 - 2, K1 + 12);
    list.push(sari(f, SARI_FRONT, toCrier, { brow: 0.9, eyeOpen: lerp(1, 0.25, up), mouth: "smile", talk: talkAt(f, K1, K1 + 40, 0.5), armF: [lerp(22, 62, up), lerp(34, 28, up)], armB: [lerp(18, 56, up), lerp(30, 30, up)], headTilt: -6 * up }));
  } else {
    // he turns and sees the neighbours' shops burning; the smile goes
    const turn = ik(f, TURN0, TURN1);
    const fall = ik(f, FALL - 16, FALL + 10);
    list.push(sari(f, SARI_FRONT, norm(mix3(toCrier, toFire, turn)), {
      brow: lerp(0.9, -0.95, ik(f, TURN0, TURN1 + 14)),
      eyeOpen: lerp(0.9, 1.12, turn) - fall * 0.35,
      mouth: f < TURN1 + 6 ? "smile" : "sad",
      armF: [lerp(62, 18, ik(f, M0 + 2, M0 + 20)), lerp(28, 30, ik(f, M0 + 2, M0 + 20))],
      armB: [lerp(56, 14, ik(f, M0 + 2, M0 + 20)), lerp(30, 28, ik(f, M0 + 2, M0 + 20))],
      headTilt: fall * 14,
      look: 0,
    }));
  }
  // the man who shouts: runs up the lane from the fire, then points back at Sari's shop
  if (f >= K0 - 30) {
    const k = ik(f, K0 - 30, RUN1);
    const at = mix3(CRY_FROM, CRY_TO, k);
    const there = k >= 0.99;
    const point = ik(f, RUN1, RUN1 + 10);
    list.push({
      key: "crier",
      at,
      face: there ? ([-toCrier[0], 0, -toCrier[2]] as V3) : norm(sub(CRY_TO, CRY_FROM)),
      h: HN,
      look: CRIER,
      pose: there
        ? { ...base(f), brow: 0.6, eyeOpen: 1.15, mouth: "open", talk: talkAt(f, K0, K1 - 4, 0.55), armF: [lerp(20, 50, point), lerp(30, 12, point)], armB: [-8, 20], lean: 6 }
        : { ...base(f), ...walkPose(f, k, 2.6), lean: 14, brow: 0.6, mouth: "open", talk: talkAt(f, K0, K1 - 4, 0.55), armF: [40, 40], armB: [-30, 40] },
    });
  }
  // the neighbour on his knees before his burning shop; a man throwing water; people running across far up the lane
  list.push({ key: "padosi", at: PADOSI_AT, face: norm([0.85, 0, -0.5]), h: HK, look: PADOSI, light: "r", pose: { ...base(f), kneel: 1, lean: 26 + Math.sin(f / 9) * 4, headTilt: 20, brow: -1, eyeOpen: 0.4, mouth: "sad", armF: [34, 56], armB: [30, 58] } });
  const swing = 0.5 + 0.5 * Math.sin(f / 11);
  list.push({ key: "bhishti", at: BHISHTI_AT, face: norm([1, 0, -0.15]), h: HM, look: BHISHTI, light: "r", pose: { ...base(f), lean: 10 + swing * 14, armF: [lerp(30, 118, swing), lerp(40, 10, swing)], armB: [lerp(24, 108, swing), lerp(44, 14, swing)], brow: -0.6, mouth: "open", sweat: 0.8 } });
  for (let i = 0; i < 2; i++) {
    const ph = ((f + i * 70) % 140) / 140;
    const dir = i === 0 ? 1 : -1;
    const x = dir * lerp(-1.6, 1.6, ph);
    list.push({ key: `runner${i}`, at: [x, 0, -8.6 - i * 1.4], face: [dir, 0, 0], h: HP, look: i === 0 ? RUNNER : { ...RUNNER, ...poolLook("pardesi", 9108, 2) }, pose: { ...base(f), walk: 1, step: f / 2.4, lean: 12, armF: [40, 40], armB: [-30, 40], mouth: "open" } });
  }
  return list;
};

const lampActors = (f: number): Act[] => {
  if (f < R.sawaal[0]) {
    // thirty years: alone in his shop at night, kneeling by the lamp, hands raised in dua
    const up = ik(f, T0 + 6, T0 + 30);
    return [sari(f, SARI_IN, SARI_IN_FACE, { kneel: 1, lean: 8, headTilt: 12, brow: -0.9, eyeOpen: 0.35, mouth: "sad", armF: [lerp(26, 36, up), lerp(40, 88, up)], armB: [lerp(24, 32, up), lerp(42, 90, up)], look: 0 }, true)];
  }
  // the young man asks; Sari answers
  const listen = f < S1 - 4;
  const low = ik(f, ANSWER2 - 10, ANSWER2 + 16);
  return [
    sari(f, SARI_IN, toSaail, { kneel: 1, lean: 6 + low * 10, headTilt: lerp(listen ? 4 : 2, 20, low), brow: listen ? -0.3 : -0.85, eyeOpen: listen ? 0.9 : lerp(0.85, 0.45, low), mouth: listen ? "neutral" : "sad", talk: talkAt(f, S1, R.sawaal[1] - 12, 0.4), armF: [lerp(26, 40, low), lerp(44, 70, low)], armB: [24, 44], look: 0 }, true),
    { key: "saail", at: SAAIL_AT, face: toSari, h: HN, look: SAAIL, pose: { ...base(f), kneel: 1, lean: 8, headTilt: f > S1 ? 6 : 2, brow: f > S1 + 60 ? 0.6 : 0.2, eyeOpen: f > S1 + 60 ? 1.1 : 1, mouth: "neutral", talk: talkAt(f, S0 + 30, S1 - 8, 0.4), armF: [30, 50], armB: [28, 52], look: 0 } },
  ];
};

const dawnActors = (f: number): Act[] => {
  // the rebuilt bazaar at dawn: old Sari crosses the lane to his neighbour and greets him, both smiling
  const k = ik(f, H0 - 4, H0 + 80);
  const there = k >= 0.99;
  const help = ik(f, H0 + 86, H0 + 104);
  const sariAt = mix3(SARI_DAWN0, SARI_DAWN1, k);
  const toDost = norm(sub(DOST_AT, sariAt));
  return [
    sari(f, sariAt, there ? toDost : norm(sub(SARI_DAWN1, SARI_DAWN0)), there ? { armF: [lerp(16, 44, help), lerp(18, 34, help)], armB: [lerp(-8, 14, help), lerp(14, 22, help)], brow: 0.5, mouth: "smile", headTilt: -4, lean: 4 } : { ...walkPose(f, k, 5.4), brow: 0.4, mouth: "smile", lean: 6 }, true),
    { key: "dost", at: DOST_AT, face: norm(sub(sariAt, DOST_AT)), h: HM, look: DOST, pose: { ...base(f), armF: [lerp(20, 40, help), lerp(28, 36, help)], armB: [18, 30], brow: f > H0 + 100 ? 0.8 : 0.2, mouth: f > H0 + 100 ? "smile" : "neutral", eyeOpen: 1.05 } },
  ];
};

// ------------------------------------------------------------------ camera (one move per shot)
type Seg = { a: number; b: number; s0: Shot; s1: Shot; focus: V3; range: number; close?: boolean; track?: number };
const head = (p: V3, y: number): V3 => [p[0], y, p[2]];
const SH = head(SARI_FRONT, 1.56);
const front = (p: V3, d: V3, dist: number, y: number, side = 0): V3 => [p[0] + d[0] * dist - d[2] * side, y, p[2] + d[2] * dist + d[0] * side];
// frame 0: Sari's frightened face in the lane, the next-door shop burning behind him
const F_A = sh([-1.0, 1.5, 3.1], [-1.6, 1.5, -0.3], 32);
const F_B = sh([-1.05, 1.48, 2.6], [-1.6, 1.5, -0.3], 29);
// the burning bazaar from high up the lane, Sari small before his shop
const W_A = sh([0.6, 4.6, 8.6], [-0.7, 1.3, -4.0], 46);
const W_B = sh([0.4, 3.7, 7.1], [-0.8, 1.2, -3.2], 44);
// over Sari's shoulder: the man runs up out of the smoke shouting
const C_A = sh([-0.95, 1.55, 2.0], [0.2, 1.45, -3.0], 36);
const C_B = sh([-0.9, 1.55, 1.85], [-0.3, 1.45, -1.6], 38);
// Sari's face: "Alhamdulillah!"
// (from across the lane, so his own shop stands whole behind him)
const SH_C = head(SARI_FRONT, 1.34); // where the cut-out head sits in a close shot
const R_A = sh([0.6, 1.38, -0.05], SH_C, 22);
const R_B = sh([0.45, 1.37, 0.0], SH_C, 20);
// over his back towards the burning shops, the neighbour on his knees
const B_A = sh([-1.8, 1.9, 4.2], [-0.22, 1.25, -1.58], 50);
const B_B = sh([-1.72, 1.8, 3.75], [-0.2, 1.22, -1.6], 47);
// his face falls (3/4, fire light on it)
const D_A = sh([0.7, 1.38, -0.3], SH_C, 23);
const D_B = sh([0.55, 1.37, -0.25], SH_C, 20);
// thirty years later: his shop at night from the lane, the lamp, old Sari kneeling
const SI_H: V3 = head(SARI_IN, FL + 1.0);
const T_A = sh([-1.05, 1.55, -0.85], [-3.45, FL + 0.8, 0.05], 40);
const T_B = sh([-1.4, 1.45, -0.7], [-3.5, FL + 0.82, 0.0], 36);
const SI_C: V3 = head(SARI_IN, FL + 0.88);
const TC_A = sh(front(SARI_IN, SARI_IN_FACE, 2.05, FL + 0.94, -0.2), SI_C, 24);
const TC_B = sh(front(SARI_IN, SARI_IN_FACE, 1.9, FL + 0.93, -0.18), SI_C, 22);
// the question: over Sari's shoulder to the young man
const QS_H: V3 = head(SAAIL_AT, FL + 1.06);
// (from where Sari kneels, so he himself is not in the picture)
const Q_A = sh([-3.62, FL + 0.98, -0.2], [-2.6, FL + 0.9, 0.62], 38);
const Q_B = sh([-3.56, FL + 0.97, -0.16], [-2.6, FL + 0.9, 0.62], 34);
// the answer: his face, from the young man's side
const AN_A = sh([-1.45, FL + 0.94, 0.3], SI_C, 22);
const AN_B = sh([-1.6, FL + 0.93, 0.26], SI_C, 20);
// "…mera dil sirf apne liye khush hua": both in profile, the shelves behind
const MID = mix3(SARI_IN, SAAIL_AT, 0.5);
// (from the lane into the shop: both of them, the shelves behind)
const P_A = sh([-0.4, 1.3, -0.7], head(MID, FL + 0.72), 48);
const P_B = sh([-0.6, 1.28, -0.62], head(MID, FL + 0.74), 45);
// dawn: the rebuilt lane, Sari crossing to his neighbour
const N_A = sh([-0.9, 1.5, 3.6], [0.7, 1.2, -1.4], 40);
const N_B = sh([-0.55, 1.48, 2.7], [0.95, 1.2, -1.45], 36);
// the crane up over the bazaar at dawn (end text)
const U_A = sh([-0.2, 2.0, 3.6], [0.6, 1.2, -2.6], 44);
const U_B = sh([0.4, 4.6, 5.6], [0.2, 0.6, -5.2], 48);
const SEGS: Seg[] = [
  { a: 0, b: AAG_CUT, s0: F_A, s1: F_B, focus: SH, range: 2.5 },
  { a: AAG_CUT, b: R.aag[1], s0: W_A, s1: W_B, focus: [-0.8, 1, -2], range: 10 },
  { a: R.aag[1], b: K1 - 3, s0: C_A, s1: C_B, focus: CRY_TO, range: 5, track: 1.45 },
  { a: K1 - 3, b: M0, s0: R_A, s1: R_B, focus: SH, range: 1.5, close: true },
  { a: M0, b: FALL - 14, s0: B_A, s1: B_B, focus: PADOSI_AT, range: 5 },
  { a: FALL - 14, b: R.mudkar[1], s0: D_A, s1: D_B, focus: SH, range: 1.5, close: true },
  { a: R.tees[0], b: TEES_CLOSE, s0: T_A, s1: T_B, focus: SARI_IN, range: 3 },
  { a: TEES_CLOSE, b: R.tees[1], s0: TC_A, s1: TC_B, focus: SI_H, range: 1.4, close: true },
  { a: R.sawaal[0], b: S1 - 3, s0: Q_A, s1: Q_B, focus: QS_H, range: 2 },
  { a: S1 - 3, b: ANSWER2, s0: AN_A, s1: AN_B, focus: SI_H, range: 1.4, close: true },
  { a: ANSWER2, b: R.sawaal[1], s0: P_A, s1: P_B, focus: MID, range: 2 },
  { a: R.hadith[0], b: DAWN_WIDE, s0: N_A, s1: N_B, focus: SARI_DAWN1, range: 6 },
  { a: DAWN_WIDE, b: R.hadith[1] + 120, s0: U_A, s1: U_B, focus: [0.5, 1, -2], range: 10 },
];
const segAt = (f: number): Seg => SEGS.find((s) => f < s.b) ?? SEGS[SEGS.length - 1];
const breathe = (s: Shot, f: number): Shot => ({ ...s, pos: [s.pos[0] + Math.sin(f / 41) * 0.012, s.pos[1] + Math.sin(f / 33) * 0.01, s.pos[2]] });
const actorsRaw = (f: number): Act[] => (moodAt(f) === "fire" ? fireActors(f) : moodAt(f) === "lamp" ? lampActors(f) : dawnActors(f));
const shotAt = (f: number) => {
  const s = segAt(f);
  let shot = moveShot(f, s.a, s.b, s.s0, s.s1);
  if (s.track !== undefined) {
    // a hand-held follow on the man running up the lane
    const c = actorsRaw(f).find((a) => a.key === "crier")?.at ?? CRY_TO;
    shot = { ...shot, at: [lerp(shot.at[0], c[0], 0.6), s.track, lerp(shot.at[2], c[2], 0.6)] };
  }
  return { shot: breathe(shot, f), focus: s.focus, range: s.range, close: !!s.close };
};

/** People only in front of the camera and not right on top of it (cut-outs are not hidden by the 3D set). */
const inView = (shot: Shot, a: Act) => {
  const d = norm(sub(shot.at, shot.pos));
  const v = sub(a.at, shot.pos);
  return v[0] * d[0] + v[2] * d[2] > 0.6;
};
const actorsAt = (f: number, shot: Shot): Act[] => actorsRaw(f).filter((a) => inView(shot, a));

const Picture: React.FC<{ f: number; so?: Shot; hide?: string[] }> = ({ f, so, hide }) => {
  const s = so ?? shotAt(f).shot;
  const m = moodAt(f);
  const lit = (x: { a: Act }) => {
    if (m === "fire") {
      const fl = 1 + Math.sin(f / 3.1 + x.a.key.length) * 0.04 + Math.sin(f / 1.7) * 0.03;
      return `sepia(0.22) saturate(1.12) brightness(${(0.92 * fl).toFixed(3)}) hue-rotate(-8deg)`;
    }
    if (m === "lamp") return "sepia(0.3) saturate(0.95) brightness(0.86)";
    return "saturate(0.96) brightness(1.03)";
  };
  return <Puppets3D shot={s} actors={actorsAt(f, s).filter((a) => !hide?.includes(a.key))} filter={lit} />;
};

// ------------------------------------------------------------------ overlay (end text, the written ask, dips)
const textStyle = (size: number, color = "#fff7e6"): React.CSSProperties => ({
  fontFamily: "Inter, 'DejaVu Sans', sans-serif",
  fontWeight: 900,
  fontSize: size,
  color,
  textAlign: "center",
  WebkitTextStroke: `${Math.round(size / 9)}px #140a04`,
  paintOrder: "stroke fill",
  textShadow: "0 8px 18px rgba(0,0,0,0.55)",
});
const DIPS: { at: number; col: string; w: number }[] = [
  { at: R.tees[0], col: "#050302", w: 10 },
  { at: R.sawaal[0], col: "#050302", w: 6 },
  { at: R.hadith[0], col: "#f6e6d0", w: 10 },
];
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const dipD = DIPS.reduce((b, d) => (Math.abs(f - d.at) < Math.abs(f - b.at) ? d : b));
  const dip = Math.max(0, 1 - Math.abs(f - dipD.at) / dipD.w);
  const o = interpolate(f, [END_TXT, END_TXT + 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const o2 = interpolate(f, [SHARE_TXT, SHARE_TXT + 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const pop = interpolate(f, [SHARE_TXT, SHARE_TXT + 8, SHARE_TXT + 14], [0.8, 1.06, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      {f >= END_TXT && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 190, opacity: o }}>
          <div style={{ ...textStyle(84, "#fff3c4"), maxWidth: 980, lineHeight: 1.08 }}>{tr(lang, { ur: "Bhai ke liye wahi chaho…", en: "Want for your brother…" })}</div>
          <div style={{ ...textStyle(92, "#ffd84a"), maxWidth: 980, lineHeight: 1.08, marginTop: 10 }}>{tr(lang, { ur: "jo apne liye chahte ho.", en: "what you want for yourself." })}</div>
          <div style={{ ...textStyle(30, "#fff6ea"), WebkitTextStroke: "4px #140a04", marginTop: 20, maxWidth: 940 }}>Sahih Bukhari 13 · Sahih Muslim 45</div>
        </AbsoluteFill>
      )}
      {f >= SHARE_TXT && (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-end", paddingBottom: 430, opacity: o2 }}>
          <div style={{ ...textStyle(80, "#ffffff"), transform: `scale(${pop.toFixed(3)})`, background: "rgba(140,40,10,0.82)", borderRadius: 26, padding: "16px 40px", WebkitTextStroke: "7px #3a0e02" }}>
            {tr(lang, { ur: "Sawab ke liye share karo", en: "Share it for the reward" })}
          </div>
        </AbsoluteFill>
      )}
      {dip > 0 && <AbsoluteFill style={{ background: dipD.col, opacity: io(dip) }} />}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (real CC0 recordings)
const sfx = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const SFX: FilmVisuals["sfx"] = [
  sfx("fire-crackle.mp3", 0, 0.32, R.mudkar[1]),
  sfx("crowd-angry.mp3", 0, 0.08, R.mudkar[1]),
  sfx("heartbeat.mp3", 2, 0.14, AAG_CUT),
  sfx("rumble.mp3", AAG_CUT, 0.12, R.aag[1] + 20),
  sfx("steps-mud.mp3", K0 - 30, 0.14, RUN1),
  sfx("breath-sigh.mp3", K1 + 30, 0.12),
  sfx("water-pour.mp3", M0 + 10, 0.1),
  sfx("child-cry.mp3", M0 + 20, 0.05, R.mudkar[1]),
  sfx("heartbeat-slow.mp3", FALL - 10, 0.2, R.mudkar[1] + 10),
  sfx("crickets.mp3", R.tees[0], 0.1, R.sawaal[1]),
  sfx("old-cough.mp3", R.sawaal[0] + 6, 0.06),
  sfx("cloth.mp3", R.sawaal[0] + 18, 0.12),
  sfx("breath-sigh.mp3", ANSWER2 + 40, 0.12),
  sfx("rooster-dawn.mp3", R.hadith[0] + 4, 0.1),
  sfx("birds.mp3", R.hadith[0], 0.12, R.hadith[1] + 120),
  sfx("city-street.mp3", R.hadith[0], 0.06, R.hadith[1] + 120),
  sfx("magic-shimmer.mp3", END_TXT, 0.12),
];

// ------------------------------------------------------------------ cover: Sari's face in the firelight, the bazaar burning behind
const thumbText = (size: number, color: string, stroke = 18): React.CSSProperties => ({
  fontFamily: "'DejaVu Sans', Inter, sans-serif",
  fontWeight: 900,
  fontSize: size,
  lineHeight: 1.0,
  color,
  textAlign: "center",
  textTransform: "uppercase",
  WebkitTextStroke: `${stroke}px #140a04`,
  paintOrder: "stroke fill",
  textShadow: "0 12px 26px rgba(0,0,0,0.7)",
  letterSpacing: -1,
});
export const THUMB_AT = 40;
const THUMB_SHOT = sh([-1.0, 1.46, 2.8], [-1.6, 1.48, -0.4], 30);

// ------------------------------------------------------------------ plates (Blender, blender/anim/ek-alhamdulillah-ki-maafi.py)
export const PLATE_FILM = "ek-alhamdulillah-ki-maafi";
export const PLATE_FRAMES = 1320; // = FRAMES in the Blender script (nominal 0..1319: story + platform ending)
const r4 = (v: number) => Math.round(v * 1e4) / 1e4;
const r4v = (v: V3): V3 => [r4(v[0]), r4(v[1]), r4(v[2])];
/** Everything the Blender plate of nominal frame f needs (camera, set state, puppet spots for shadow proxies). */
export const ekAlhamdulillahPlateState = (f: number, so?: Shot) => {
  const s = shotAt(f);
  const shot = so ?? s.shot;
  const m = moodAt(f);
  return {
    f,
    mood: m,
    t: r4(f / 30),
    // fire grows through the opening, the next-door shop is fully alight by the wide
    fire: m === "fire" ? r4(0.7 + 0.3 * ck(f, 0, AAG_CUT)) : 0,
    dawn: m === "dawn" ? r4(ck(f, R.hadith[0], R.hadith[1])) : 0,
    cam: { pos: r4v(shot.pos), at: r4v(shot.at), fov: r4(shot.fov ?? 40), roll: r4(shot.roll ?? 0) },
    focus: r4v(so ? shot.at : s.focus),
    range: so ? 80 : s.range,
    actors: actorsAt(f, shot).map((a) => ({ key: a.key, at: r4v(a.at), h: r4(a.pose.kneel ? a.h * (1 - 0.38 * (a.pose.kneel ?? 0)) : a.h) })),
  };
};
export const THUMB_PLATE_SHOT = THUMB_SHOT;
const plateSrc = (f: number) => `anim/${PLATE_FILM}/f${String(worldFrame(f, PLATE_FRAMES)).padStart(4, "0")}.jpg`;

const ThumbCard: React.FC<{ lang: Lang }> = ({ lang }) => (
  <AbsoluteFill style={{ background: "#140a04" }}>
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
      <PlateImage src={`anim/${PLATE_FILM}/thumb.jpg`} w={1080} h={1920} />
      <Picture f={THUMB_AT} so={THUMB_SHOT} />
    </svg>
    <div style={{ position: "absolute", top: 1250, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", transform: "rotate(-2deg)" }}>
      <div style={{ ...thumbText(lang === "en" ? 84 : 84, "#ffffff", 13), whiteSpace: "nowrap" }}>{lang === "en" ? "30 years of sorry" : "Ek Alhamdulillah"}</div>
      <div style={{ ...thumbText(lang === "en" ? 84 : 96, "#ffd83a", 16), marginTop: 12, whiteSpace: "nowrap" }}>{lang === "en" ? "for one word" : "ki 30 saal maafi?"}</div>
    </div>
  </AbsoluteFill>
);

// The split cover (skill new-film 3c3): top, cold = the young man who asks; bottom, warm = the bazaar on fire.
// No face of Sari on the cover (a revered wali): the other side of the story carries it.
const COVER_Q = R.sawaal[0] + 46; // the young man's face, asking
const COVER_FIRE = 360; // over Sari's back to the burning shops
// `fit` draws the people smaller than the plate (scale k about frame point [cx, cy], moved to [cx, ty]): the close
// shot of the young man is too big for the top half, whose red label and question would sit on his face.
const CoverPic: React.FC<{ f: number; filter: string; hide?: string[]; fit?: { k: number; cy: number; ty: number } }> = ({ f, filter, hide, fit }) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0, filter }}>
    <PlateImage src={plateSrc(f)} w={1080} h={1920} />
    <g transform={fit ? `translate(540 ${fit.ty}) scale(${fit.k}) translate(-540 ${-fit.cy})` : undefined}>
      <Picture f={f} hide={hide} />
    </g>
  </svg>
);
type CoverText = { label: [string, string]; lines: [string[], string[]] };
const mkCover = (t: CoverText): React.FC<{ lang: Lang }> => ({ lang }) => {
  const i = lang === "en" ? 1 : 0;
  return (
    <HighCtrThumb
      top={<CoverPic f={COVER_Q} filter="brightness(1.18) saturate(1.12) hue-rotate(12deg)" fit={{ k: 0.64, cy: 380, ty: 780 }} />}
      bottom={<CoverPic f={COVER_FIRE} filter="brightness(1.08) saturate(1.2)" hide={["padosi"]} />}
      topShift={-400}
      bottomShift={-470}
      label={t.label[i]}
      lines={t.lines[i]}
      colors={["#ffd83a", "#ffffff"]}
      ribbon={i ? "Famous story" : "Mashhoor waqia"}
      charW={0.7}
    />
  );
};
/** [0] chosen: the stake (one word) and the shock (30 years); [1] the reversal; [2] the same stake, said plainer. */
const COVERS = [
  mkCover({ label: ["BAGHDAD MEIN AAG LAGI\u2026", "BAGHDAD'S BAZAAR ON FIRE\u2026"], lines: [["1 ALHAMDULILLAH,", "30 SAAL MAAFI?!"], ["ONE ALHAMDULILLAH,", "30 YEARS SORRY?!"]] }),
  mkCover({ label: ["SIRF USKI DUKAAN BACHI", "ONLY HIS SHOP SURVIVED"], lines: [["DUKAAN BACH GAYI\u2026", "PHIR ROYE?!"], ["HIS SHOP WAS SAVED\u2026", "THEN HE WEPT?!"]] }),
  mkCover({ label: ["30 SAAL BAAD EK SAWAAL", "A QUESTION, 30 YEARS ON"], lines: [["EK LAFZ KI", "30 SAAL TAUBA?!"], ["ONE WORD,", "30 YEARS OF TAUBA?!"]] }),
];

type SceneId = "aag" | "khabar" | "mudkar" | "tees" | "sawaal" | "hadith";
const scene = (id: SceneId, beats: number[]): SceneVisual => ({
  nominal: [R[id][0], R[id][1]],
  beats,
  render: (f) => (
    <>
      <PlateImage src={plateSrc(f)} w={1080} h={1920} />
      <Picture f={f} />
    </>
  ),
});

// shop walls (x0, x1, y0, y1, z0, z1) for the stage checks: Sari's shop and the two rows' fronts
const SOLIDS: [number, number, number, number, number, number][] = [
  [-5.2, -5.0, 0, 3.0, -1.5, 1.5],
  [-5.2, -2.0, 0, 3.0, -1.5, -1.3],
  [-5.2, -2.0, 0, 3.0, 1.3, 1.5],
];

export const ekAlhamdulillahVisuals: FilmVisuals = {
  scenes: {
    aag: scene("aag", [A0, AAG_CUT]),
    khabar: scene("khabar", [K0, K1]),
    mudkar: scene("mudkar", [M0, FALL]),
    tees: scene("tees", [T0, TEES_CLOSE]),
    sawaal: scene("sawaal", [S0, S1, ANSWER2]),
    hadith: scene("hadith", [H0, DAWN_WIDE]),
  },
  sfx: SFX,
  // thumbnails[0] = thumb-<id> (the split cover); the old frame cover stays as a later variant
  thumbnails: [...COVERS, ThumbCard],
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
  inspect: (f: number, _ctx: SceneCtx) => {
    const s = shotAt(f);
    const a = actorsAt(f, s.shot);
    return {
      closeUp: s.close,
      shot: s.shot,
      actors: a.map((x) => ({ key: x.key, at: x.at, h: x.pose.kneel ? x.h * (1 - 0.38 * (x.pose.kneel ?? 0)) : x.h, face: x.face })),
      solids: SOLIDS,
    };
  },
};
