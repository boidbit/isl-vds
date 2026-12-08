// Haathi Jo Ruk Gaya (Quran, Surah Al-Fil 105; Sahih Muslim 1355a, Sahih al-Bukhari 2731; seerah of Ibn Ishaq):
// the first LONG 16:9 film (owner, 2026-12-08), hybrid 3D style "pehle se 30% behtar, zyada zinda". Three three.js
// worlds with 2D puppets as cut-outs: the Makkah valley (army plain -> Makkah + Kaaba, Abu Qubays hill), San'a (towers,
// gold hall outside + inside) and Abraha's war tent inside. Mahmood is a code-made 3D elephant (every view, kneels).
// Structure: flash-forward + replay (the bell / frozen foot opens the film and comes back in s7, finished). Transition
// object: a small dark pebble. Every Quran ayah is a qari line (tilawat) on screen at its moment.
// Islamic rules: no Prophet on screen (before his birth; the Hudaybiyah echo plays over an empty valley); birds are
// birds; no idols; soldiers fall in dust far away, no wounds. Abdul Muttalib (not a Companion) is shown, quoted by the
// narrator. Nominal frames = the Urdu voice (HaathiRukClock.ts); `beats` anchor every line for English.
// Shots 3-5 s, soft dark dip on cuts, the camera always moves (owner 2026-12-04); one whip (the panic, s8).

import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx, type SceneVisual } from "../film/types";
import { blink, H, W } from "../kit";
import { Camel } from "../library/Farm";
import { Puppets3D, type Puppet3DActor } from "../library/Puppet3D";
import { BASE_POSE, type Look, type MusafirPose } from "../Musafir";
import { MusafirFront, type FrontPose } from "../FrontFace";
import { makeFace } from "../faces";
import { CameraRig, moveShot, PostFX, project, shotCamera, type Shot, type V3 } from "../../three-d/library/World3D";
import {
  ABU_QUBAYS,
  Army3D,
  Atmosphere,
  Bird3D,
  Campfires3D,
  Chaff3D,
  ConeTents,
  Dust3D,
  DustTrail,
  Elephant3D,
  Flock3D,
  GoldHall,
  HallInside,
  Kaaba3D,
  LIGHTS,
  MakkahTown,
  MakkahValley,
  mixLight,
  Pebbles3D,
  SanaaTowers,
  Shafts3D,
  valleyH,
  WarTent,
  type ElephantPose,
  type Light,
  type LightName,
} from "../../three-d/library/Feel3D";
import { L, R } from "./HaathiRukClock";

type Sid = keyof typeof R;
const SIDS = Object.keys(R) as Sid[];
const sidAt = (f: number): Sid => SIDS.find((k) => f >= R[k][0] && f < R[k][1]) ?? SIDS[SIDS.length - 1];
const A = (id: Sid) => R[id][0];
const B = (id: Sid) => R[id][1];
const LN = (id: Sid, i: number, d = 0) => (L[`${id}#${i}`] ?? A(id)) + d;
const ck = (f: number, a: number, b: number) => Math.max(0, Math.min(1, (f - a) / Math.max(1, b - a)));
const io = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const sn = (f: number, p: number, ph = 0) => Math.sin(f / p + ph);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const gy = (x: number, z: number) => valleyH(x, z);
const on = (x: number, z: number): V3 => [x, gy(x, z), z];

// ------------------------------------------------------------------ people (new faces, makeFace seeds 4301+)
/** Abraha: Abyssinian ruler of Yemen, dark skin, black beard, black robe, gold vest and turban, red shawl. */
export const ABRAHA: Partial<Look> = {
  ...makeFace(4301, { age: 0.5 }),
  skin: "#6a4430",
  skinShade: "#523222",
  robe: "#1e1e26",
  robeShade: "#141418",
  vest: "#b8862e",
  sash: "#a01e1a",
  shawl: "#a01e1a",
  headwear: "turban",
  turban: "#e2b04a",
  turbanShade: "#b8862e",
  beard: "#120e0c",
  beardLength: 0.9,
  build: 1.2,
  height: 1.04,
  browStyle: "angry",
};
/** Abdul Muttalib: tall and upright, black-grey henna beard, cream robe, crimson Yemeni shawl, white turban. */
export const AM: Partial<Look> = {
  ...makeFace(4302, { age: 0.62 }),
  robe: "#efe6d2",
  robeShade: "#d4c8b0",
  shawl: "#9a1e22",
  sash: "#9a1e22",
  headwear: "turban",
  turban: "#f6f2ea",
  turbanShade: "#dcd6ca",
  beard: "#3a2a22",
  beardLength: 1.25,
  build: 1.05,
  height: 1.1,
};
export const SOLDIERS: Partial<Look>[] = [0, 1, 2, 3, 4, 5].map((i) => ({
  ...makeFace(4310 + i, { age: 0.3 + (i % 3) * 0.12 }),
  skin: ["#5a3a28", "#6e4a32", "#4a3020", "#7a5236", "#5e3e2a", "#684430"][i],
  skinShade: ["#46301e", "#583a26", "#3a2418", "#62422a", "#4a3020", "#523422"][i],
  robe: ["#efe6d4", "#d8c8a8", "#b8442e", "#e8d8b8", "#8a5a3a", "#d0bc94"][i],
  robeShade: ["#d4c8b0", "#bcac8c", "#9a3824", "#ccbc9c", "#6e4630", "#b4a07a"][i],
  vest: ["#a8783a", "#6a4a2a", "#a8783a", "#3a2a1a", "#a8783a", "#6a4a2a"][i],
  sash: ["#a01e1a", "#2a2a2a", "#e2b04a", "#a01e1a", "#2a2a2a", "#7a2a1a"][i],
  headwear: "turban",
  turban: ["#a8783a", "#efe6d4", "#3a2a1a", "#a8783a", "#efe6d4", "#7a2a1a"][i],
  turbanShade: ["#86602e", "#d4c8b0", "#24180f", "#86602e", "#d4c8b0", "#5a1e12"][i],
}));
export const MAKKANS: Partial<Look>[] = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
  const woman = i === 1 || i === 4 || i === 6;
  const child = i === 3 || i === 7;
  return {
    ...makeFace(4320 + i, { woman, age: child ? 0 : [0.4, 0.5, 0.8, 0, 0.35, 0.55, 0.7, 0][i], beard: !woman && !child }),
    robe: ["#c8a070", "#6a2a3a", "#e8e0cc", "#d8b860", "#2a4a6a", "#8a5a3a", "#3a5a4a", "#c86a3a"][i],
    robeShade: ["#aa8458", "#521e2c", "#ccc4b0", "#bc9c48", "#1e3854", "#6e4630", "#2c463a", "#a8552c"][i],
    sash: ["#7a2a2a", "#e8c070", "#7a5a3a", "#5a3a2a", "#e8d8b8", "#2a2a2a", "#e8c070", "#e8d8b8"][i],
    headwear: woman ? "scarf" : child ? "cap" : "turban",
    turban: ["#f0e8d8", "#3a2030", "#e8e0d0", "#e8e0d0", "#d8c8a8", "#2a2a2a", "#e8dcc0", "#f0e8d8"][i],
    turbanShade: ["#d8cdb8", "#24141e", "#cfc6b4", "#cfc6b4", "#bcac8c", "#1a1a1a", "#ccc0a4", "#d8cdb8"][i],
  };
});
const HT = { man: 1.78, am: 1.88, abraha: 1.84, woman: 1.62, child: 1.12 };
const mh = (i: number) => (i === 3 || i === 7 ? HT.child : i === 1 || i === 4 || i === 6 ? HT.woman : HT.man);

// ------------------------------------------------------------------ places
type Place = "valley" | "sanaa" | "hall" | "tent";
const ELE0: V3 = [0, 0, 150];
const CAMP: V3 = [-24, 0, 236];
const HILL = on(ABU_QUBAYS[0], ABU_QUBAYS[2]);
const PEBBLE: V3 = [0.4, 0.05, 172];
const AM_HOUSE: V3 = [15, 0, 30];
const sh = (pos: V3, at: V3, fov = 42): Shot => ({ pos, at, fov });

// ------------------------------------------------------------------ the elephant through the film
type Ele = { x: number; z: number; rot: number; pose: ElephantPose; show: boolean };
const FREEZE = -0.7; // stride phase with the left front foot up
/** The bell / frozen foot / kneel beat (hook and replay): f0 = bell start. */
const kneelBeat = (f: number, f0: number) => {
  const d = f - f0;
  const walk = d < 50 ? FREEZE : lerp(FREEZE, 0.9, io(ck(d, 50, 70)));
  const stride = 1 - ck(d, 66, 80);
  const kneel = 0.5 * io(ck(d, 72, 106));
  return { walk, stride, kneel };
};
const eleAt = (f: number): Ele => {
  const id = sidAt(f);
  const t = f / 30;
  const bl = blink(f, 3) < 0.5 ? 1 : 0;
  const nod = sn(f, 40) * 0.04;
  if (id === "s1-hook") {
    const kb = kneelBeat(f, 0);
    let rot = 0, kneel = kb.kneel, z = ELE0[2], walk = kb.walk, stride = kb.stride;
    if (f >= 200) {
      rot = Math.PI * io(ck(f, 200, 235)) + Math.PI * io(ck(f, 303, 360));
      kneel = 0.5 * (1 - io(ck(f, 235, 270)));
      walk = (f - 270) * 0.16;
      stride = f >= 270 && f < 303 ? 0.6 : 0;
      z = ELE0[2] + Math.max(0, Math.min(f, 303) - 270) * 0.03;
    }
    return { x: 0, z, rot, pose: { walk, stride, kneel, nod, blink: bl, look: f > 303 && f < 360 ? -0.25 : 0 }, show: true };
  }
  if (id === "s3-fauj") return { x: 0, z: 330 - (f - A("s3-fauj")) * 0.045, rot: 0, pose: { walk: (f - A("s3-fauj")) * 0.16, stride: 1, nod, blink: bl }, show: true };
  if (id === "s4-oont" || id === "s5-kheema") return { x: CAMP[0] + 18, z: CAMP[2] + 4, rot: 0.5, pose: { nod, blink: bl, look: sn(f, 70) * 0.2 }, show: true };
  if (id === "s7-replay" || id === "s8-parinde") {
    const r0 = R7;
    if (f < r0) return { x: 0, z: ELE0[2], rot: 0.6 * (1 - io(ck(f, A("s7-replay") + 20, A("s7-replay") + 110))), pose: { walk: f * 0.12, stride: f < A("s7-replay") + 110 ? 0.4 : 0, nod, blink: bl }, show: true };
    const kb = kneelBeat(f, r0);
    if (f < C7) return { x: 0, z: ELE0[2], rot: 0, pose: { ...kb, nod: nod + (f > r0 + 110 ? sn(f, 9) * 0.05 : 0), blink: bl }, show: true };
    const c0 = C7;
    if (f < LN("s7-replay", 3)) {
      const rot = Math.PI * io(ck(f, c0 + 5, c0 + 35)) + Math.PI * io(ck(f, c0 + 85, c0 + 130));
      const kneel = 0.5 * (1 - io(ck(f, c0 + 35, c0 + 65)));
      const walking = f >= c0 + 65 && f < c0 + 85;
      return { x: 0, z: ELE0[2] + Math.max(0, Math.min(f, c0 + 85) - (c0 + 65)) * 0.03, rot, pose: { walk: (f - c0) * 0.16, stride: walking ? 0.6 : 0, kneel, nod, blink: bl }, show: true };
    }
    const k2 = 0.5 * io(ck(f, LN("s7-replay", 3, 2), LN("s7-replay", 3, 40)));
    return { x: 0, z: ELE0[2] + 0.6, rot: 0, pose: { kneel: k2, nod: nod + 0.05, blink: bl }, show: true };
  }
  if (id === "s9-sannata") {
    const t1 = LN("s9-sannata", 1);
    const up = io(ck(f, t1 - 60, t1 - 10));
    return { x: 0, z: ELE0[2] + 0.6, rot: Math.PI * io(ck(f, t1, t1 + 70)), pose: { kneel: 0.5 * (1 - up), walk: f * 0.1, stride: f > t1 && f < t1 + 70 ? 0.3 : 0, nod, blink: bl }, show: true };
  }
  return { x: 0, z: ELE0[2], rot: 0, pose: { blink: bl }, show: false };
  void t;
};

// ------------------------------------------------------------------ shots
type Seg = { a: number; b: number; place: Place; light: LightName | ((f: number) => Light); s0: Shot; s1: Shot; cu?: string; whip?: boolean; noAct?: boolean };
const lightMontage = (f: number): Light => {
  const k = ck(f, LN("s3-fauj", 1), B("s3-fauj")) * 3;
  const seq = [LIGHTS.noon, LIGHTS.sunset, LIGHTS.night, LIGHTS.dawn];
  const i = Math.min(2, Math.floor(k));
  return mixLight(seq[i], seq[i + 1], io(k - i));
};
const eleShot = (f: number, off: V3, look: V3, fov = 42): Shot => {
  const e = eleAt(f);
  return sh(add([e.x, 0, e.z], off), add([e.x, 0, e.z], look), fov);
};
const orbit = (c: V3, r: number, y: number, a: number, fov = 42, lookY = 1.5): Shot => sh([c[0] + Math.sin(a) * r, c[1] + y, c[2] + Math.cos(a) * r], [c[0], c[1] + lookY, c[2]], fov);

const HOOK_BELL = sh([6.5, 2.2, 141.5], [0.4, 2.6, 148], 34);
const HOOK_BELL2 = sh([5.9, 2.1, 142.3], [0.4, 2.4, 148], 30);
const HOOK_FOOT = sh([-2.7, 0.55, 152.4], [-0.6, 1.3, 120], 42);
const HOOK_FOOT2 = sh([-2.45, 0.6, 151.8], [-0.6, 1.5, 120], 40);
const HILL_BACK = sh(add(HILL, [2.5, 3.2, -7]), [0, -22, 210], 44); // behind the people on the hill (they face +z, the valley)

const S3A = A("s3-fauj");
const R7 = LN("s7-replay", 1); // the bell again ("Aur phir… wahi pal")
const C7 = LN("s7-replay", 2, 140); // the compass: turned to Yemen he rises, back to Makkah
const ez = (f: number) => 330 - (f - S3A) * 0.045;
const SEGS: Seg[] = [
  // s1 hook: bell macro / the foot frozen, Makkah far / the army stops / turned to Yemen he rises / turned back (cut) / tilawat crane
  { a: 0, b: 62, place: "valley", light: "dawn", s0: HOOK_BELL, s1: HOOK_BELL2, noAct: true },
  { a: 62, b: LN("s1-hook", 1), place: "valley", light: "dawn", s0: HOOK_FOOT, s1: HOOK_FOOT2, noAct: true },
  { a: LN("s1-hook", 1), b: LN("s1-hook", 1, 80), place: "valley", light: "dawn", s0: sh([34, 11, 177], [0, 2, 160], 40), s1: sh([29, 9.5, 171], [0, 2, 158], 40) },
  { a: LN("s1-hook", 1, 80), b: LN("s1-hook", 1, 190), place: "valley", light: "dawn", s0: sh([9, 27, 160], [0, 0, 151], 42), s1: sh([6.5, 24, 157.5], [0, 0, 151.5], 42) },
  { a: LN("s1-hook", 1, 190), b: LN("s1-hook", 2), place: "valley", light: "dawn", s0: sh([1.8, 4.4, 157.5], [0, 2.6, 100], 40), s1: sh([1.5, 4.2, 156.6], [0, 2.4, 100], 38) },
  { a: LN("s1-hook", 2), b: B("s1-hook"), place: "valley", light: "dawn", s0: sh([0, 8, 180], [0, 1, 140], 46), s1: sh([30, 70, 262], [0, 0, 110], 50) },
  // s2 San'a: aerial dive / hall: crane down to the throne / (Abraha CU) / the empty square / pilgrims still go to Makkah / night: a shadow / (Abraha oath CU)
  { a: A("s2-sana"), b: A("s2-sana") + 133, place: "sanaa", light: "gold", s0: sh([80, 95, 160], [0, 12, -90], 50), s1: sh([14, 22, 30], [0, 15, -90], 46) },
  { a: A("s2-sana") + 133, b: A("s2-sana") + 253, place: "hall", light: "hall", s0: sh([0, 15, 4], [0, 9, -24], 50), s1: sh([3.2, 2.9, -13.5], [0, 2.6, -24], 42) },
  { a: A("s2-sana") + 253, b: LN("s2-sana", 1), place: "hall", light: "hall", s0: sh([2.4, 2.6, -18], [0, 2.6, -24], 40), s1: sh([2.2, 2.6, -18.6], [0, 2.6, -24], 40), cu: "abraha" },
  { a: LN("s2-sana", 1), b: LN("s2-sana", 1, 141), place: "sanaa", light: "gold", s0: sh([-30, 2.2, 12], [0, 8, -90], 44), s1: sh([-11, 2.0, 2], [0, 8, -90], 44) },
  { a: LN("s2-sana", 1, 141), b: LN("s2-sana", 2), place: "valley", light: "sunset", s0: sh([4.5, 1.6, 343.5], [0, 1.4, 350], 40), s1: sh([3.8, 1.55, 341.5], [0, 1.4, 347], 38) },
  { a: LN("s2-sana", 2), b: LN("s2-sana", 2, 131), place: "sanaa", light: "night", s0: sh([7, 1.8, -50], [0, 3, -66], 40), s1: sh([4.5, 1.8, -52.5], [0, 3, -66], 40) },
  { a: LN("s2-sana", 2, 131), b: B("s2-sana"), place: "sanaa", light: "night", s0: sh([4.5, 1.8, -52.5], [0, 3, -66], 40), s1: sh([4.5, 1.8, -52.5], [0, 3, -66], 40), cu: "abraha-oath" },
  // s3 march: tracking beside Mahmood / low under his belly / hawk's-eye montage noon -> sunset -> fires -> dawn
  { a: S3A, b: S3A + 168, place: "valley", light: "noon", s0: sh([8, 2.4, ez(S3A) + 1.5], [0, 2.4, ez(S3A) - 3], 42), s1: sh([8, 2.4, ez(S3A + 168) + 1.5], [0, 2.4, ez(S3A + 168) - 3], 42) },
  { a: S3A + 168, b: LN("s3-fauj", 1), place: "valley", light: "noon", s0: sh([1.6, 0.35, ez(S3A + 168) - 3.2], [0, 3.4, ez(S3A + 168) + 1], 52), s1: sh([1.6, 0.35, ez(S3A + 168) - 3.2], [0, 3.6, ez(LN("s3-fauj", 1)) + 1], 54) },
  { a: LN("s3-fauj", 1), b: B("s3-fauj"), place: "valley", light: lightMontage, s0: sh([26, 40, 352], [0, 0, 322], 46), s1: sh([18, 34, 336], [0, 0, 313], 46) },
  // s4 camels: wide over the hills / riders drive the herd past the lens / Abdul Muttalib at his door / (his CU) / fear in the town
  { a: A("s4-oont"), b: A("s4-oont") + 132, place: "valley", light: "noon", s0: sh([62, 18, 142], [16, 0, 70], 44), s1: sh([54, 15, 130], [16, 0, 70], 44) },
  { a: A("s4-oont") + 132, b: LN("s4-oont", 1), place: "valley", light: "noon", s0: sh([30, 1.2, 104], [18, 1.5, 88], 44), s1: sh([29, 1.25, 107], [18, 1.6, 96], 44) },
  { a: LN("s4-oont", 1), b: LN("s4-oont", 1, 88), place: "valley", light: "noon", s0: sh([19, 1.7, 37], [15, 1.6, 30], 38), s1: sh([17.8, 1.65, 34.6], [15, 1.65, 30], 36) },
  { a: LN("s4-oont", 1, 88), b: LN("s4-oont", 2), place: "valley", light: "noon", s0: sh([17.8, 1.65, 34.6], [15, 1.65, 30], 36), s1: sh([17.8, 1.65, 34.6], [15, 1.65, 30], 36), cu: "am-news" },
  { a: LN("s4-oont", 2), b: B("s4-oont"), place: "valley", light: "noon", s0: sh([5, 2.4, 47], [13, 1.4, 31], 42), s1: sh([8.5, 2.2, 45], [13, 1.4, 31], 42) },
  // s5 tent: follow him into the camp / inside, over his shoulder / (his CU) / Abraha steps down (low) / both sit / (CUs + the 2 s hold) / low on Abraha / OTS / (AM CU, push) / (reaction) / (sneer) / he walks out
  { a: A("s5-kheema"), b: A("s5-kheema") + 138, place: "valley", light: "gold", s0: sh([-22.6, 1.9, 270], [-24, 1.5, 234], 42), s1: sh([-23.2, 1.9, 252], [-24, 1.6, 234], 42) },
  { a: A("s5-kheema") + 138, b: LN("s5-kheema", 0, 210), place: "tent", light: "hall", s0: sh([1.3, 1.9, 1.8], [0, 1.4, -6.5], 44), s1: sh([1.05, 1.85, 1.0], [0, 1.4, -6.5], 42) },
  { a: LN("s5-kheema", 0, 210), b: LN("s5-kheema", 1), place: "tent", light: "hall", s0: sh([1.05, 1.85, 1.0], [0, 1.4, -6.5], 42), s1: sh([1.05, 1.85, 1.0], [0, 1.4, -6.5], 42), cu: "am-calm" },
  { a: LN("s5-kheema", 1), b: LN("s5-kheema", 1, 103), place: "tent", light: "hall", s0: sh([-2.8, 0.5, -1.4], [0, 1.8, -6], 44), s1: sh([-2.3, 0.55, -2.2], [-0.4, 1.4, -4.6], 44) },
  { a: LN("s5-kheema", 1, 103), b: LN("s5-kheema", 2), place: "tent", light: "hall", s0: sh([0.1, 1.25, 1.9], [0, 0.9, -3.3], 40), s1: sh([0.35, 1.15, 1.2], [0, 0.85, -3.3], 40) },
  { a: LN("s5-kheema", 2), b: LN("s5-kheema", 2, 64), place: "tent", light: "hall", s0: sh([0.1, 1.25, 1.9], [0, 0.9, -3.3], 40), s1: sh([0.1, 1.25, 1.9], [0, 0.9, -3.3], 40), cu: "abraha-ask" },
  { a: LN("s5-kheema", 2, 64), b: LN("s5-kheema", 3, -66), place: "tent", light: "hall", s0: sh([0.1, 1.25, 1.9], [0, 0.9, -3.3], 40), s1: sh([0.1, 1.25, 1.9], [0, 0.9, -3.3], 40), cu: "am-ask" },
  { a: LN("s5-kheema", 3, -66), b: LN("s5-kheema", 3), place: "tent", light: "hall", s0: sh([0.1, 1.25, 1.9], [0, 0.9, -3.3], 40), s1: sh([0.1, 1.25, 1.9], [0, 0.9, -3.3], 40), cu: "abraha-hold" },
  { a: LN("s5-kheema", 3), b: LN("s5-kheema", 3, 160), place: "tent", light: "hall", s0: sh([-0.1, 0.42, -1.5], [-0.9, 1.0, -3.4], 42), s1: sh([0.05, 0.48, -1.85], [-0.9, 1.05, -3.4], 42) },
  { a: LN("s5-kheema", 3, 160), b: LN("s5-kheema", 4), place: "tent", light: "hall", s0: sh([-1.75, 1.15, -4.05], [0.9, 0.9, -3.2], 40), s1: sh([-1.6, 1.1, -3.8], [0.9, 0.9, -3.2], 40) },
  { a: LN("s5-kheema", 4), b: LN("s5-kheema", 5, -48), place: "tent", light: "hall", s0: sh([-1.6, 1.1, -3.8], [0.9, 0.9, -3.2], 40), s1: sh([-1.6, 1.1, -3.8], [0.9, 0.9, -3.2], 40), cu: "am-reply" },
  { a: LN("s5-kheema", 5, -48), b: LN("s5-kheema", 5), place: "tent", light: "hall", s0: sh([-1.6, 1.1, -3.8], [0.9, 0.9, -3.2], 40), s1: sh([-1.6, 1.1, -3.8], [0.9, 0.9, -3.2], 40), cu: "abraha-stunned" },
  { a: LN("s5-kheema", 5), b: LN("s5-kheema", 5, 130), place: "tent", light: "hall", s0: sh([-1.6, 1.1, -3.8], [0.9, 0.9, -3.2], 40), s1: sh([-1.6, 1.1, -3.8], [0.9, 0.9, -3.2], 40), cu: "abraha-sneer" },
  { a: LN("s5-kheema", 5, 130), b: B("s5-kheema"), place: "tent", light: "hall", s0: sh([-3.6, 1.6, -6.1], [0.5, 1.2, 4], 44), s1: sh([-3.0, 1.6, -5.4], [0.5, 1.3, 5], 44) },
  // s6 Makkah: in the street with the camels back / families climb past the lens / crane back over the empty town / (hand on the ring) / (his dua) / the Kaaba at dusk / night from the hill
  { a: A("s6-makkah"), b: LN("s6-makkah", 1), place: "valley", light: "sunset", s0: sh([21, 2.0, 45], [13, 1.5, 32], 42), s1: sh([18.5, 1.9, 41.5], [13, 1.5, 31], 42) },
  { a: LN("s6-makkah", 1), b: LN("s6-makkah", 1, 106), place: "valley", light: "sunset", s0: sh(add(on(62, 2), [0, 1.3, 0]), add(on(52, 8), [0, 1.2, 0]), 44), s1: sh(add(on(64, 0), [0, 1.5, 0]), add(on(56, 4), [0, 1.6, 0]), 44) },
  { a: LN("s6-makkah", 1, 106), b: LN("s6-makkah", 2), place: "valley", light: "sunset", s0: sh([10, 4, 42], [0, 2, 0], 44), s1: sh([30, 40, 92], [0, 0, 0], 46) },
  { a: LN("s6-makkah", 2), b: LN("s6-makkah", 2, 90), place: "valley", light: "sunset", s0: sh([3.2, 4.0, 9.5], [2.2, 3.9, 6.1], 30), s1: sh([3.0, 4.0, 9.0], [2.2, 3.9, 6.1], 30), cu: "ring" },
  { a: LN("s6-makkah", 2, 90), b: LN("s6-makkah", 2, 290), place: "valley", light: "sunset", s0: sh([3.2, 4.0, 9.5], [2.2, 3.9, 6.1], 30), s1: sh([3.2, 4.0, 9.5], [2.2, 3.9, 6.1], 30), cu: "am-dua" },
  { a: LN("s6-makkah", 2, 290), b: LN("s6-makkah", 3), place: "valley", light: (f) => mixLight(LIGHTS.sunset, LIGHTS.night, 0.35 + 0.3 * ck(f, LN("s6-makkah", 2, 290), LN("s6-makkah", 3))), s0: sh([-3.5, 2.0, 16], [1.8, 2.8, 6.5], 40), s1: sh([-2.6, 1.9, 14.2], [1.9, 2.8, 6.5], 38) },
  { a: LN("s6-makkah", 3), b: B("s6-makkah"), place: "valley", light: "night", s0: HILL_BACK, s1: sh(add(HILL, [2, 3, -4.5]), [0, -22, 215], 42) },
  // s7 replay: dawn, the army forms up / soldiers beside him / (the bell again) / the foot, to the end / low orbit / top-down compass / ...he sits again / tilawat crane
  { a: A("s7-replay"), b: A("s7-replay") + 117, place: "valley", light: "dawn", s0: sh([-30, 14, 176], [0, 2, 152], 42), s1: sh([-26, 12, 170], [0, 2, 152], 42) },
  { a: A("s7-replay") + 117, b: R7, place: "valley", light: "dawn", s0: sh([5.5, 1.8, 156.5], [0, 2, 140], 42), s1: sh([5, 1.8, 155], [0, 2.2, 138], 42) },
  { a: R7, b: R7 + 62, place: "valley", light: "dawn", s0: HOOK_BELL, s1: HOOK_BELL2, noAct: true },
  { a: R7 + 62, b: R7 + 120, place: "valley", light: "dawn", s0: HOOK_FOOT, s1: HOOK_FOOT2, noAct: true },
  { a: R7 + 120, b: C7, place: "valley", light: "dawn", s0: orbit(ELE0, 8, 1.0, -0.9, 42, 1.6), s1: orbit(ELE0, 7.5, 1.1, 0.3, 42, 1.6) },
  { a: C7, b: LN("s7-replay", 3), place: "valley", light: "dawn", s0: sh([0.5, 30, 151.6], [0, 0, 150.5], 44), s1: sh([0.4, 28, 151.4], [0, 0, 150.5], 44) },
  { a: LN("s7-replay", 3), b: LN("s7-replay", 4), place: "valley", light: "dawn", s0: sh([0.4, 0.9, 141.5], [0, 2, 150], 44), s1: sh([0.3, 0.95, 142.2], [0, 1.9, 150], 44) },
  { a: LN("s7-replay", 4), b: B("s7-replay"), place: "valley", light: "dawn", s0: sh([6, 2, 142], [0, 2, 150], 42), s1: sh([16, 22, 132], [0, 0, 150], 46) },
  // s8 birds: (soldier looks up) / crane to the black sky / low angle from the army / tilawat: the flock / (hero bird) / tilawat: the rain of stones / the whip into the panic / the hill watches / (AM) / (Abraha) / dust road
  { a: A("s8-parinde"), b: A("s8-parinde") + 93, place: "valley", light: "dawn", s0: sh([6, 1.8, 160], [0, 3, 150], 42), s1: sh([6, 1.8, 160], [0, 3, 150], 42), cu: "soldier-up" },
  { a: A("s8-parinde") + 93, b: LN("s8-parinde", 1), place: "valley", light: (f) => mixLight(LIGHTS.dawn, LIGHTS.birds, 0.6 * ck(f, A("s8-parinde") + 93, LN("s8-parinde", 1))), s0: sh([8, 2, 161], [0, 3, 150], 44), s1: sh([8, 2.6, 163], [-60, 42, 118], 50) },
  { a: LN("s8-parinde", 1), b: LN("s8-parinde", 2), place: "valley", light: (f) => mixLight(LIGHTS.dawn, LIGHTS.birds, 0.6 + 0.4 * ck(f, LN("s8-parinde", 1), LN("s8-parinde", 2))), s0: sh([4, 1.3, 170], [-10, 30, 140], 52), s1: sh([4.5, 1.25, 171], [-14, 32, 138], 54) },
  { a: LN("s8-parinde", 2), b: LN("s8-parinde", 3), place: "valley", light: "birds", s0: sh([42, 24, 222], [0, 20, 152], 46), s1: sh([31, 21, 208], [-4, 22, 150], 46) },
  { a: LN("s8-parinde", 3), b: LN("s8-parinde", 4), place: "valley", light: "birds", s0: sh([-4.3, 18.15, 150.75], [-5, 18, 150], 34), s1: sh([-4.5, 18.1, 150.6], [-5, 18, 150], 32), cu: "bird" },
  { a: LN("s8-parinde", 4), b: LN("s8-parinde", 5), place: "valley", light: "birds", s0: sh([26, 14, 192], [0, 0, 162], 44), s1: sh([19, 10, 182], [0, 0, 162], 44) },
  { a: LN("s8-parinde", 5), b: LN("s8-parinde", 5, 110), place: "valley", light: "birds", s0: sh([3, 1.4, 172], [0, 1.5, 192], 46), s1: sh([2.4, 1.4, 176], [0, 1.6, 196], 46), whip: true },
  { a: LN("s8-parinde", 5, 110), b: LN("s8-parinde", 5, 170), place: "valley", light: "birds", s0: HILL_BACK, s1: sh(add(HILL, [2, 3, -4.5]), [0, -22, 190], 44) },
  { a: LN("s8-parinde", 5, 170), b: LN("s8-parinde", 6), place: "valley", light: "birds", s0: HILL_BACK, s1: HILL_BACK, cu: "am-awe" },
  { a: LN("s8-parinde", 6), b: LN("s8-parinde", 6, 68), place: "valley", light: "birds", s0: HILL_BACK, s1: HILL_BACK, cu: "abraha-fear" },
  { a: LN("s8-parinde", 6, 68), b: B("s8-parinde"), place: "valley", light: "birds", s0: sh([3, 1.8, 274], [0, 1.3, 300], 44), s1: sh([2.4, 1.7, 277.5], [0, 1.3, 303], 44) },
  // s9 silence: ground-level push over the chaff / (pebble macro) / tilawat: Mahmood alone in the empty plain / the town comes down, crane to the Kaaba
  { a: A("s9-sannata"), b: A("s9-sannata") + 143, place: "valley", light: (f) => mixLight(LIGHTS.birds, LIGHTS.noon, 0.4 + 0.3 * ck(f, A("s9-sannata"), A("s9-sannata") + 143)), s0: sh([2, 0.5, 186], [0, 0.4, 170], 44), s1: sh([1.5, 0.45, 179], [0, 0.4, 166], 44) },
  { a: A("s9-sannata") + 143, b: LN("s9-sannata", 1), place: "valley", light: (f) => mixLight(LIGHTS.birds, LIGHTS.noon, 0.7), s0: sh([0.62, 0.14, 172.4], [0.4, 0.05, 172], 30), s1: sh([0.56, 0.12, 172.3], [0.4, 0.05, 172], 28) },
  { a: LN("s9-sannata", 1), b: LN("s9-sannata", 2), place: "valley", light: "gold", s0: sh([-26, 6, 200], [0, 2, 162], 44), s1: sh([-20, 5, 194], [0, 2, 160], 44) },
  { a: LN("s9-sannata", 2), b: B("s9-sannata"), place: "valley", light: "gold", s0: sh([12, 2, 40], [0, 4, 0], 44), s1: sh([24, 30, 72], [0, 6, 0], 46) },
  // s10 end: golden Makkah, slow orbit / the empty Hudaybiyah valley / the Kaaba at sunset (end line) / the pebble in warm light (question)
  { a: A("s10-anjaam"), b: LN("s10-anjaam", 1), place: "valley", light: "gold", s0: orbit([0, 0, 0], 62, 18, 0.3, 42, 5), s1: orbit([0, 0, 0], 58, 16, 0.85, 42, 5) },
  { a: LN("s10-anjaam", 1), b: LN("s10-anjaam", 2), place: "valley", light: "gold", s0: sh([7, 1.5, 391], [0, 1.2, 391], 40), s1: sh([5.8, 1.3, 390.4], [0, 1.0, 390.4], 38) },
  { a: LN("s10-anjaam", 2), b: LN("s10-anjaam", 3), place: "valley", light: "gold", s0: sh([5, 1.4, 17], [0, 6, 0], 42), s1: sh([3, 2.2, 13], [0, 7, 0], 42) },
  { a: LN("s10-anjaam", 3), b: B("s10-anjaam") + 400, place: "valley", light: "gold", s0: sh([0.66, 0.16, 172.45], [0.4, 0.05, 172], 30), s1: sh([0.58, 0.13, 172.32], [0.4, 0.05, 172], 27) },
];
const segAt = (f: number) => SEGS.find((s) => f >= s.a && f < s.b) ?? SEGS[SEGS.length - 1];
const lightAt = (f: number): Light => {
  const s = segAt(f);
  return typeof s.light === "function" ? s.light(f) : LIGHTS[s.light];
};
const shotAt = (f: number): Shot => {
  const s = segAt(f);
  let m = moveShot(f, s.a, s.b, s.s0, s.s1);
  const sid = sidAt(f);
  // follow shots: the camera rides with the walking elephant
  if (sid === "s3-fauj" && f < LN("s3-fauj", 1) && f >= S3A + 168) m = eleShot(f, [1.6, 0.35, -3.2 + (f - S3A - 168) * 0.02], [0, 3.5, 1]);
  if (s.whip) {
    const k = ck(f, s.a, s.a + 9);
    const yaw = (1 - io(k)) * 1.4;
    const d: V3 = [m.at[0] - m.pos[0], m.at[1] - m.pos[1], m.at[2] - m.pos[2]];
    m = { ...m, at: [m.pos[0] + d[0] * Math.cos(yaw) - d[2] * Math.sin(yaw), m.at[1], m.pos[2] + d[0] * Math.sin(yaw) + d[2] * Math.cos(yaw)] };
  }
  // a living hand-held drift on every shot (less on macros)
  const amp = (s.s0.fov ?? 42) < 32 ? 0.004 : 0.016;
  return { ...m, pos: [m.pos[0] + sn(f, 29) * amp, m.pos[1] + sn(f, 37) * amp * 0.8, m.pos[2] + sn(f, 43) * amp * 0.7] };
};
const CUTS = SEGS.map((s) => s.a).filter((a) => a > 0);
const isCU = (f: number) => !!segAt(f).cu;
const placeAt = (f: number) => segAt(f).place;

// ------------------------------------------------------------------ the army, birds, stones
const armyAt = (f: number) => {
  const id = sidAt(f);
  if (id === "s1-hook") return { march: Math.min(f, 150) * 0.02, t: Math.min(f, 150) / 30, panic: 0 };
  if (id === "s7-replay") return { march: 3, t: 5, panic: 0 };
  if (id === "s8-parinde") return { march: 3, t: f / 30, panic: io(ck(f, LN("s8-parinde", 4, 60), LN("s8-parinde", 6))) };
  return null;
};
const flockAt = (f: number) => {
  if (sidAt(f) !== "s8-parinde" || f < A("s8-parinde") + 93) return null;
  return { arrive: ck(f, A("s8-parinde") + 93, LN("s8-parinde", 2)), dive: 0.6 * io(ck(f, LN("s8-parinde", 4), LN("s8-parinde", 4, 160))), dark: lerp(0, 0.72, ck(f, A("s8-parinde") + 93, LN("s8-parinde", 2))) };
};

// ------------------------------------------------------------------ 3D worlds
const ValleyWorld: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const camP = shotAt(f).pos;
  const id = sidAt(f);
  const e = eleAt(f);
  const ar = armyAt(f);
  const fl = flockAt(f);
  const night = id === "s6-makkah" && f >= LN("s6-makkah", 3);
  const montageNight = id === "s3-fauj" && f >= LN("s3-fauj", 1) && ck(f, LN("s3-fauj", 1), B("s3-fauj")) > 0.55 && ck(f, LN("s3-fauj", 1), B("s3-fauj")) < 0.85;
  const sh0 = shotAt(f);
  return (
    <>
      <MakkahValley />
      <Kaaba3D />
      <MakkahTown />
      {e.show && <Elephant3D x={e.x} z={e.z} rot={e.rot} s={1.12} t={t} pose={e.pose} />}
      {(id === "s4-oont" || id === "s5-kheema") && (
        <>
          <WarTent x={CAMP[0]} z={CAMP[2]} t={t} />
          <ConeTents c={[CAMP[0] + 8, 0, CAMP[2] + 14]} n={70} r={55} />
          <Elephant3D x={CAMP[0] - 16} z={CAMP[2] + 2} rot={-0.6} s={0.95} t={t + 3} pose={{ nod: sn(f, 50) * 0.05, blink: blink(f, 9) < 0.5 ? 1 : 0 }} />
          <Elephant3D x={CAMP[0] + 6} z={CAMP[2] + 22} rot={2.6} s={0.9} t={t + 7} pose={{ nod: sn(f, 60) * 0.05 }} />
        </>
      )}
      {ar && (
        <>
          <Army3D cam={camP} c={[0, 0, 160]} rows={12} cols={24} march={ar.march} t={ar.t} panic={ar.panic} />
          <Army3D cam={camP} c={[0, 0, 184]} rows={10} cols={30} gap={1.7} march={ar.march} t={ar.t + 1} panic={ar.panic * 0.9} />
        </>
      )}
      {id === "s3-fauj" && (
        <>
          <Army3D cam={camP} c={[0, 0, e.z + 9]} rows={12} cols={22} march={0} t={montageNight ? 0 : t} />
          <Army3D cam={camP} c={[0, 0, e.z + 32]} rows={14} cols={28} gap={1.7} march={0} t={montageNight ? 0 : t + 2} />
          <DustTrail c={[0, 0, e.z + 30]} t={t} w={30} amount={montageNight ? 0.2 : 1} />
          {montageNight && <Campfires3D c={[0, 0, e.z + 30]} t={t} n={160} spread={40} />}
          {[-1, 1].flatMap((sd) =>
            [0, 1, 2, 3, 4, 5].map((i) => (
              <mesh key={`${sd}${i}`} position={[sd * (10 + (i % 3) * 3), 0.6, 300 + i * 9]} rotation={[i, i * 2, 0]} scale={[1.4 + (i % 2), 1 + (i % 3) * 0.5, 1.3]} castShadow>
                <dodecahedronGeometry args={[1, 0]} />
                <meshStandardMaterial color="#4a3c34" roughness={0.95} flatShading />
              </mesh>
            )),
          )}
        </>
      )}
      {night && <Campfires3D c={[0, 0, 240]} t={t} n={320} spread={70} />}
      {fl && <Flock3D c={[-10, 32, 162]} t={t} spread={62} arrive={fl.arrive} dive={fl.dive} />}
      {segAt(f).cu === "bird" && (
        <>
          <Bird3D p={[-5 + (f - LN("s8-parinde", 3)) * 0.004, 18, 150]} t={t} rot={1.9} s={1.4} />
          {/* key light from the camera side so the macro is not a black silhouette */}
          <pointLight position={[-3.6, 18.7, 151.4]} intensity={9} distance={6} decay={1} color="#ffe2b0" />
        </>
      )}
      {id === "s8-parinde" && f >= LN("s8-parinde", 4) && <Pebbles3D c={[0, 0, 170]} t0={LN("s8-parinde", 4, 10) / 30} t={t} dur={12} n={650} spread={46} />}
      {(id === "s9-sannata" || (id === "s10-anjaam" && f >= LN("s10-anjaam", 3))) && (
        <>
          <Chaff3D c={[0, 0, 172]} t={t} spread={42} wind={id === "s10-anjaam" ? 0.4 : 1} />
          <mesh position={PEBBLE} castShadow>
            <dodecahedronGeometry args={[0.035, 1]} />
            <meshStandardMaterial color="#5a2e22" roughness={0.85} />
          </mesh>
        </>
      )}
      <Dust3D c={[sh0.at[0], Math.max(0, sh0.at[1] - 2), sh0.at[2]]} t={t} r={12} />
      {(id === "s1-hook" || id === "s7-replay") && <Shafts3D beams={[{ from: [40, 40, 120], to: [0, 0, 152], r: 9 }, { from: [52, 44, 132], to: [8, 0, 160], r: 6 }]} opacity={0.05} />}
    </>
  );
};

const World: React.FC<{ f: number; ctx: SceneCtx }> = ({ f }) => {
  const t = f / 30;
  const place = placeAt(f);
  const shot = shotAt(f);
  const Lt = lightAt(f);
  const fl = flockAt(f);
  const cu = isCU(f);
  const focus: V3 = cu ? [shot.pos[0] + (shot.at[0] - shot.pos[0]) * 40, shot.at[1], shot.pos[2] + (shot.at[2] - shot.pos[2]) * 40] : shot.at;
  const fov = shot.fov ?? 42;
  const range = cu ? 1 : fov < 32 ? 0.6 : place === "tent" || place === "hall" ? 5 : 28;
  return (
    <>
      <Atmosphere L={Lt} dark={place === "valley" ? (fl?.dark ?? 0) : 0} at={place === "valley" ? [shot.at[0], 0, shot.at[2]] : [0, 0, -40]} shadow={place === "valley" ? 70 : 50} />
      <CameraRig shot={shot} />
      {place === "valley" && <ValleyWorld f={f} />}
      {place === "sanaa" && (
        <>
          <SanaaTowers night={Lt === LIGHTS.night ? 1 : 0.15} />
          <GoldHall />
          <Dust3D c={[shot.at[0], 1, shot.at[2]]} t={t} r={14} />
          {Lt === LIGHTS.night && <pointLight position={[2, 3.5, -63]} color="#ffb060" intensity={30 + Math.sin(t * 11) * 6} distance={20} />}
        </>
      )}
      {place === "hall" && (
        <>
          <HallInside t={t} />
          <Shafts3D beams={[{ from: [-14, 16, -10], to: [-2, 0, -20], r: 3 }, { from: [14, 16, 4], to: [3, 0, -6], r: 3 }]} opacity={0.06} />
          <Dust3D c={[0, 1, -18]} t={t} r={8} />
        </>
      )}
      {place === "tent" && (
        <>
          <WarTent x={0} z={0} t={t} inside />
          <Shafts3D beams={[{ from: [0.5, 3, 12], to: [0, 0, -2], r: 3.2 }]} opacity={0.07} />
          <Dust3D c={[0, 1, -3]} t={t} r={6} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
            <planeGeometry args={[80, 80]} />
            <meshStandardMaterial color="#c8ac84" roughness={1} />
          </mesh>
        </>
      )}
      <PostFX focus={focus} range={range} bloom={place === "valley" && Lt.stars > 0.5 ? 0.9 : 0.55} saturation={0.2} contrast={0.12} brightness={0.02} />
    </>
  );
};

// ------------------------------------------------------------------ 2D actors
const pose = (f: number, p: Partial<MusafirPose>, seed = 0): Partial<MusafirPose> => ({ ...BASE_POSE, time: f / 30, eyeOpen: blink(f, seed), ...p });
const walkP = (f: number, seed = 0, speed = 0.25): Partial<MusafirPose> => ({ walk: 1, step: (f * speed + seed) % 1 });
const beat = (f: number, i: number): Partial<MusafirPose> => ({ armF: [140 + Math.abs(sn(f, 3, i)) * 30, 40], armB: [20, 30], lean: 8, mouth: "open", brow: -0.6 });
const fear = (f: number, i: number): Partial<MusafirPose> => ({ mouth: "open", brow: 0.9, lean: -10 + sn(f, 5, i) * 4, armF: [110 + sn(f, 4, i) * 15, 30], armB: [80, 40] });
const worry = (f: number, i: number, ctxTalk = 0): Partial<MusafirPose> => ({ brow: 0.6, mouth: "neutral", talk: ctxTalk, headTilt: sn(f, 40, i) * 6, armF: [20 + sn(f, 30, i) * 10, 30], look: sn(f, 50, i) * 0.4 });
const toward = (from: V3, to: V3): V3 => [to[0] - from[0], 0, to[2] - from[2]];
const P = (key: string, at: V3, face: V3, h: number, look: Partial<Look>, p: Partial<MusafirPose>, hero = false): Puppet3DActor => ({ key, at, face, h, look, pose: p as MusafirPose, hero });

const actorsAt = (f: number, ctx: SceneCtx): Puppet3DActor[] => {
  const id = sidAt(f);
  const nT = ctx.talk("narrator");
  const out: Puppet3DActor[] = [];
  const e = eleAt(f);
  if (id === "s1-hook" || id === "s7-replay") {
    const beating = id === "s7-replay" && f > R7 + 110 && f < C7;
    [[-2.8, 151.5], [2.9, 152.2], [-3.4, 155], [3.6, 156.4]].forEach(([x, z], i) =>
      out.push(P(`m${i}`, [x, 0, z], beating ? [-x, 0, e.z - z] : [0, 0, -1], HT.man, SOLDIERS[i], pose(f, beating ? beat(f, i) : { armF: [30, 40], look: sn(f, 40, i) * 0.3 }, i))),
    );
  }
  if (id === "s2-sana") {
    const pl = placeAt(f);
    if (pl === "hall") {
      out.push(P("abraha", [0, 1.8, -23.85], [0, 0, 1], HT.abraha, ABRAHA, pose(f, { kneel: 1, lean: -4, armF: [40, 60], armB: [30, 50], look: sn(f, 50) * 0.2, brow: -0.5 }, 1), true));
      out.push(P("g1", [-3.4, 1.2, -22.2], [0.3, 0, 1], HT.man, SOLDIERS[0], pose(f, { armF: [20, 30] }, 2)));
      out.push(P("g2", [3.4, 1.2, -22.2], [-0.3, 0, 1], HT.man, SOLDIERS[3], pose(f, { armF: [20, 30] }, 3)));
    } else if (pl === "sanaa" && f < LN("s2-sana", 2)) {
      out.push(P("g1", [-4, 0, -63], [0, 0, 1], HT.man, SOLDIERS[1], pose(f, { armF: [20, 30], look: sn(f, 40) * 0.5 }, 4)));
      out.push(P("g2", [4, 0, -63], [0, 0, 1], HT.man, SOLDIERS[2], pose(f, { armF: [20, 30] }, 5)));
      out.push(P("y1", [-14 + (f - LN("s2-sana", 1)) * 0.02, 0, -20], [1, 0, 0], HT.man, MAKKANS[5], pose(f, walkP(f, 0.2), 6)));
    } else if (pl === "sanaa") {
      const k = ck(f, LN("s2-sana", 2, 10), LN("s2-sana", 2, 120));
      out.push(P("shadow", [-5 + 10 * k, 0, -64.5], [1, 0, 0], HT.man, MAKKANS[2], pose(f, walkP(f, 0, 0.32), 7)));
    } else {
      // pilgrims still walk to Makkah at sunset
      [0, 1, 2, 3].forEach((i) => out.push(P(`p${i}`, [(i - 1.5) * 1.6, 0, 352 - (f - LN("s2-sana", 1, 141)) * 0.035 + (i % 2) * 2.2], [0, 0, -1], mh(i + 1), MAKKANS[i + 1], pose(f, walkP(f, i * 0.3), i))));
    }
  }
  if (id === "s3-fauj") {
    [[4.2, 2], [5.4, 7], [3.6, 12]].forEach(([x, dz], i) => out.push(P(`w${i}`, [x, 0, e.z + dz], [0, 0, -1], HT.man, SOLDIERS[i + 1], pose(f, walkP(f, i * 0.37, 0.2), i))));
  }
  if (id === "s4-oont") {
    if (f < LN("s4-oont", 1)) {
      const k = ck(f, A("s4-oont") + 132, LN("s4-oont", 1));
      [0, 1, 2].forEach((i) => out.push(P(`r${i}`, [14 + i * 3.5, 0, 82 + k * 26 + i * 1.5], [0, 0, 1], HT.man, SOLDIERS[i], pose(f, { ...walkP(f, i * 0.3, 0.34), armF: [120, 40] }, i))));
      out.push(P("boy", [24, 0, 92 - k * 2], [0.4, 0, 1], HT.child, MAKKANS[3], pose(f, fear(f, 3), 4)));
    } else if (f < LN("s4-oont", 2)) {
      out.push(P("am", AM_HOUSE, [0.3, 0, 1], HT.am, AM, pose(f, { look: -0.2, brow: 0.3, armF: [20, 30] }, 1), true));
    } else {
      [[10, 31], [12.5, 29], [15.5, 33], [17, 30.5], [11, 34], [14, 27.5]].forEach(([x, z], i) =>
        out.push(P(`k${i}`, [x, 0, z], toward([x, 0, z], [13.5, 0, 31]), mh(i), MAKKANS[i], pose(f, worry(f, i, i === 0 ? nT : 0), i))),
      );
    }
  }
  if (id === "s5-kheema") {
    const pl = placeAt(f);
    if (pl === "valley") {
      const k = ck(f, A("s5-kheema"), A("s5-kheema") + 138);
      out.push(P("am", [-24, 0, 262 - 18 * k], [0, 0, -1], HT.am, AM, pose(f, walkP(f, 0, 0.18), 1), true));
      out.push(P("g1", [-27, 0, 246], [0.5, 0, 1], HT.man, SOLDIERS[0], pose(f, { armF: [20, 30] }, 2)));
      out.push(P("g2", [-21, 0, 246], [-0.5, 0, 1], HT.man, SOLDIERS[2], pose(f, { armF: [20, 30] }, 3)));
    } else {
      const down = ck(f, LN("s5-kheema", 1, 10), LN("s5-kheema", 1, 70));
      const out1 = f >= LN("s5-kheema", 5, 130);
      const abr: V3 = down < 1 ? [lerp(0, -0.9, down), down < 0.15 ? 0.55 : 0, lerp(-6.4, -3.4, down)] : [-0.9, 0, -3.4];
      const sitting = f < LN("s5-kheema", 1, 10) || f >= LN("s5-kheema", 1, 90);
      out.push(P("abraha", abr, f < LN("s5-kheema", 1, 10) ? [0, 0, 1] : [1, 0, 0.1], HT.abraha, ABRAHA, pose(f, sitting ? { kneel: 1, lean: -4, armF: [40, 60], talk: f >= LN("s5-kheema", 3) && f < LN("s5-kheema", 4) ? nT : 0 } : walkP(f, 0, 0.2), 1), true));
      const amAt: V3 = out1 ? [lerp(0.9, 0.5, ck(f, LN("s5-kheema", 5, 140), B("s5-kheema"))), 0, lerp(-3.2, 6, ck(f, LN("s5-kheema", 5, 140), B("s5-kheema")))] : f < LN("s5-kheema", 1) ? [0.3, 0, -1] : [0.9, 0, -3.2];
      out.push(P("am", amAt, out1 ? [0, 0, 1] : f < LN("s5-kheema", 1) ? [0, 0, -1] : [-1, 0, 0], HT.am, AM, pose(f, out1 ? walkP(f, 0, 0.18) : f < LN("s5-kheema", 1) ? {} : { kneel: 1, lean: 2, armF: [30, 50] }, 2), true));
      out.push(P("g1", [-3.6, 0, -5.2], [0.6, 0, 1], HT.man, SOLDIERS[0], pose(f, { armF: [20, 30] }, 3)));
      out.push(P("g2", [3.6, 0, -5.2], [-0.6, 0, 1], HT.man, SOLDIERS[4], pose(f, { armF: [20, 30] }, 4)));
    }
  }
  if (id === "s6-makkah") {
    if (f < LN("s6-makkah", 1)) {
      out.push(P("am", [13, 0, 33], [0.4, 0, 1], HT.am, AM, pose(f, { armF: [80 + sn(f, 6) * 20, 40], talk: nT, brow: 0.2 }, 1), true));
      [[10, 37], [16, 37.5], [12, 39.5], [17.5, 35], [9, 34.5]].forEach(([x, z], i) => out.push(P(`k${i}`, [x, 0, z], toward([x, 0, z], [13, 0, 33]), mh(i), MAKKANS[i], pose(f, worry(f, i), i))));
    } else if (f < LN("s6-makkah", 1, 106)) {
      const k = ck(f, LN("s6-makkah", 1), LN("s6-makkah", 1, 106));
      [0, 1, 2, 3, 4, 5].forEach((i) => {
        const x = 50 + i * 1.8 + k * 9, z = 10 - i * 1.1 - k * 6;
        out.push(P(`c${i}`, on(x, z), [1, 0, -0.6], mh(i), MAKKANS[i], pose(f, walkP(f, i * 0.31, 0.24), i)));
      });
    } else if (f < LN("s6-makkah", 2)) {
      out.push(P("last", [8 + (f - LN("s6-makkah", 1, 106)) * 0.04, 0, 26], [1, 0, -0.4], HT.woman, MAKKANS[4], pose(f, walkP(f, 0, 0.24), 3)));
    } else if (f < LN("s6-makkah", 3)) {
      out.push(P("am", [2.2, 0.6, 7.0], [0, 0, -1], HT.am, AM, pose(f, { armF: [150, 20], armB: [140, 20], eyeOpen: 0.2 }, 1), true));
    } else {
      [0, 1, 2, 3, 4, 5, 6, 7].forEach((i) => {
        const x = HILL[0] + (i - 3.5) * 1.2, z = HILL[2] + 3 + (i % 3) * 0.8;
        out.push(P(`h${i}`, on(x, z), [-0.4, 0, 1], mh(i), MAKKANS[i], pose(f, { armF: [10, 20], look: sn(f, 70, i) * 0.3 }, i)));
      });
      out.push(P("am", on(HILL[0] + 0.2, HILL[2] + 1.6), [-0.3, 0, 1], HT.am, AM, pose(f, { armF: [10, 20] }, 9), true));
    }
  }
  if (id === "s8-parinde") {
    if (f >= LN("s8-parinde", 5) && f < LN("s8-parinde", 5, 110)) {
      [0, 1, 2, 3, 4, 5].forEach((i) => {
        const k = (f - LN("s8-parinde", 5)) * (0.09 + i * 0.01);
        out.push(P(`run${i}`, [(i - 2.5) * 1.5 + sn(f, 9, i) * 0.3, 0, 176 + k + (i % 2) * 3], [sn(f, 20, i) * 0.4, 0, 1], HT.man, SOLDIERS[i], pose(f, { ...walkP(f, i * 0.2, 0.45), ...fear(f, i) }, i)));
      });
    }
    if (f >= LN("s8-parinde", 5, 110) && f < LN("s8-parinde", 6)) {
      [0, 1, 2, 3, 4, 5, 6, 7].forEach((i) => {
        const x = HILL[0] + (i - 3.5) * 1.2, z = HILL[2] + 3 + (i % 3) * 0.8;
        out.push(P(`h${i}`, on(x, z), [-0.4, 0, 1], mh(i), MAKKANS[i], pose(f, { armF: i % 2 ? [120, 30] : [20, 30], mouth: "open", brow: 0.8 }, i)));
      });
    }
    if (f >= LN("s8-parinde", 6, 68)) {
      // Abraha flees towards Yemen with what is left of his guard (seen from behind)
      const k = (f - LN("s8-parinde", 6, 68)) * 0.07;
      out.push(P("abraha", [0.6 + sn(f, 11) * 0.2, 0, 282 + k], [0, 0, 1], HT.abraha, ABRAHA, pose(f, { ...walkP(f, 0, 0.4), ...fear(f, 9) }, 9)));
      [0, 1, 2].forEach((i) => out.push(P(`fl${i}`, [(i - 1) * 2.2, 0, 285 + i * 1.5 + k * (1.05 + i * 0.05)], [0, 0, 1], HT.man, SOLDIERS[i + 2], pose(f, { ...walkP(f, i * 0.3, 0.45), ...fear(f, i) }, i))));
    }
  }
  if (id === "s9-sannata" && f >= LN("s9-sannata", 2)) {
    [0, 1, 2, 3, 4, 5].forEach((i) => out.push(P(`back${i}`, [16 + i * 1.6, 0, 30 + (i % 2) * 2.5 - (f - LN("s9-sannata", 2)) * 0.03], [-0.5, 0, -1], mh(i), MAKKANS[i], pose(f, walkP(f, i * 0.3, 0.22), i))));
  }
  if (id === "s10-anjaam" && f < LN("s10-anjaam", 1)) {
    [0, 1, 2, 3, 4, 5, 6].forEach((i) => {
      const a = i * 0.9 + f * 0.0008, r = 26 + (i % 3) * 3;
      out.push(P(`town${i}`, [Math.sin(a) * r, 0, Math.cos(a) * r], [Math.cos(a), 0, -Math.sin(a)], mh(i), MAKKANS[i], pose(f, walkP(f, i * 0.4, 0.2), i)));
    });
  }
  return out;
};

/** Camels as 2D cut-outs (pasture, the herd driven off, the camels back in town). */
const camelsAt = (f: number): { key: string; at: V3; face: number; walk: number; kneel?: number; saddle?: boolean }[] => {
  const id = sidAt(f);
  if (id === "s4-oont" && f < LN("s4-oont", 1)) {
    const k = ck(f, A("s4-oont") + 132, LN("s4-oont", 1));
    return [0, 1, 2, 3, 4, 5, 6].map((i) => ({ key: `c${i}`, at: [12 + (i % 4) * 4.5, 0, 86 + Math.floor(i / 4) * 5 + k * 24 + (i % 2) * 1.5] as V3, face: k > 0 ? 1 : i % 2 ? 1 : -1, walk: k > 0 ? 1 : 0 }));
  }
  if (id === "s6-makkah" && f < LN("s6-makkah", 1)) return [0, 1, 2].map((i) => ({ key: `c${i}`, at: [19 + i * 3, 0, 26 + i] as V3, face: -1, walk: 0 }));
  if (id === "s10-anjaam" && f >= LN("s10-anjaam", 1) && f < LN("s10-anjaam", 2)) {
    // Hudaybiyah: the she-camel alone on the road (no rider shown), walks, then kneels like the elephant
    const h0 = LN("s10-anjaam", 1), k = ck(f, h0 + 55, h0 + 125);
    return [{ key: "qaswa", at: [0, 0, 393 - ck(f, h0, h0 + 60) * 4] as V3, face: 1, walk: k > 0 ? 0 : 1, kneel: k, saddle: false }];
  }
  return [];
};

const tone = (f: number) => {
  const Lt = lightAt(f);
  if (Lt.stars > 0.5) return "brightness(0.62) saturate(0.8) hue-rotate(-8deg)";
  if (placeAt(f) === "tent" || placeAt(f) === "hall") return "brightness(0.92) sepia(0.16)";
  const fl = flockAt(f);
  if (fl) return `brightness(${(1 - fl.dark * 0.35).toFixed(2)}) saturate(0.9)`;
  return "brightness(1) sepia(0.05)";
};

const CutOuts: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  if (isCU(f) || segAt(f).noAct) return null;
  const shot = shotAt(f);
  const cam = shotCamera(shot, W, H);
  const camels = camelsAt(f)
    .map((c) => ({ c, p: project(cam, c.at, W, H) }))
    .filter(({ p }) => p.inFront)
    .sort((a, b) => b.p.dist - a.p.dist);
  const shadowMan = sidAt(f) === "s2-sana" && placeAt(f) === "sanaa" && f >= LN("s2-sana", 2);
  return (
    <g style={{ filter: tone(f) }}>
      {camels.map(({ c, p }) => (
        <g key={c.key} transform={`translate(${p.x} ${p.y})`}>
          <Camel x={0} y={0} t={f / 30 + c.at[0]} s={(p.pxPerM * 2.2) / 480} flip={c.face < 0} walk={c.walk} kneel={c.kneel} saddle={c.saddle ?? true} />
        </g>
      ))}
      <g style={shadowMan ? { filter: "brightness(0) blur(1.5px)", opacity: 0.85 } : undefined}>
        <Puppets3D shot={shot} actors={actorsAt(f, ctx)} w={W} h={H} />
      </g>
    </g>
  );
};

// ------------------------------------------------------------------ close-ups (2D, over the blurred world)
type CuSpec = { look: Partial<Look>; p: (f: number, ctx: SceneCtx) => Partial<FrontPose>; warm: string; side: "l" | "r"; x: number; push?: number };
const narr = (ctx: SceneCtx) => ctx.talk("narrator");
const CUS: Record<string, CuSpec> = {
  abraha: { look: ABRAHA, p: () => ({ brow: -0.7, mouth: "neutral", lookX: 0.2 }), warm: "#ffc070", side: "l", x: 0.6 },
  "abraha-oath": { look: ABRAHA, p: (f, c) => ({ brow: -1, mouth: "open", talk: narr(c) * 0.6, lookX: sn(f, 20) * 0.2 }), warm: "#ff8a40", side: "l", x: 0.58, push: 0.3 },
  "am-news": { look: AM, p: (f) => ({ brow: 0.35, mouth: "neutral", lookX: -0.4 + sn(f, 30) * 0.1 }), warm: "#fff0d0", side: "r", x: 0.42 },
  "am-calm": { look: AM, p: () => ({ brow: 0.1, mouth: "smile", lookX: 0.3 }), warm: "#ffd08a", side: "r", x: 0.4 },
  "abraha-ask": { look: ABRAHA, p: (f, c) => ({ brow: -0.2, mouth: "neutral", talk: narr(c) * 0.5, lookX: 0.5 }), warm: "#ffb060", side: "l", x: 0.6 },
  "am-ask": { look: AM, p: (f, c) => ({ brow: 0.05, mouth: "neutral", talk: narr(c) * 0.5, lookX: -0.5 }), warm: "#ffd08a", side: "r", x: 0.4 },
  "abraha-hold": { look: ABRAHA, p: (f) => ({ brow: 0.75 * ck(f, LN("s5-kheema", 3, -66), LN("s5-kheema", 3, -40)), wide: 0.3, mouth: "neutral", lookX: 0.45, tilt: -4 * ck(f, LN("s5-kheema", 3, -60), LN("s5-kheema", 3, -20)) }), warm: "#ffb060", side: "l", x: 0.58, push: 0.06 },
  "am-reply": { look: AM, p: (f, c) => ({ brow: -0.1, mouth: "neutral", talk: narr(c) * 0.45, lookX: -0.35, eyeOpen: 1 }), warm: "#ffd890", side: "r", x: 0.42, push: 0.28 },
  "abraha-stunned": { look: ABRAHA, p: () => ({ brow: 0.6, wide: 0.6, mouth: "open", lookX: 0.4 }), warm: "#ffb060", side: "l", x: 0.6 },
  "abraha-sneer": { look: ABRAHA, p: (f, c) => ({ brow: -0.8, mouth: "smile", talk: narr(c) * 0.5, tilt: -6, lookX: 0.4 }), warm: "#ffb060", side: "l", x: 0.6 },
  "am-dua": { look: AM, p: () => ({ brow: 0.4, eyeOpen: 0.15, mouth: "neutral", hands: "dua", lookY: 0.4 }), warm: "#ffb070", side: "r", x: 0.45, push: 0.18 },
  "soldier-up": { look: SOLDIERS[1], p: (f) => ({ lookY: -0.9, wide: 0.5 + 0.5 * ck(f, A("s8-parinde"), A("s8-parinde") + 50), brow: 0.8, mouth: "open", tilt: -8 }), warm: "#ffe0b0", side: "l", x: 0.55, push: 0.15 },
  "am-awe": { look: AM, p: () => ({ lookY: -0.3, wide: 0.5, brow: 0.6, mouth: "open", lookX: 0.3 }), warm: "#d8c8b0", side: "r", x: 0.42 },
  "abraha-fear": { look: ABRAHA, p: (f) => ({ wide: 1, brow: 1, mouth: "open", lookX: -0.6 + sn(f, 4) * 0.3, tilt: sn(f, 6) * 5 }), warm: "#c8b8a0", side: "l", x: 0.58 },
};

const FaceCU: React.FC<{ f: number; ctx: SceneCtx; id: string; spec: CuSpec; a: number; b: number }> = ({ f, ctx, id, spec, a, b }) => {
  const k = ck(f, a, b);
  const s = 1.02 + (spec.push ?? 0.12) * io(k);
  const seed = id.length;
  return (
    <>
      <defs>
        <radialGradient id={`cu-${id}`} cx={spec.side === "l" ? "0.1" : "0.9"} cy="0.4" r="0.95">
          <stop offset="0" stopColor={spec.warm} stopOpacity={0.4} />
          <stop offset="1" stopColor={spec.warm} stopOpacity={0} />
        </radialGradient>
        <linearGradient id={`cuv-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity={0.1} />
          <stop offset="1" stopColor="#000" stopOpacity={0.45} />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#cuv-${id})`} />
      <g transform={`translate(${W * spec.x + sn(f, 46) * 10} ${1030 + sn(f, 53) * 5})`}>
        <MusafirFront x={0} y={0} s={s} look={spec.look} pose={{ t: f / 30, eyeOpen: blink(f, seed), ...spec.p(f, ctx) }} light={spec.side} />
      </g>
      <rect width={W} height={H} fill={`url(#cu-${id})`} style={{ mixBlendMode: "screen" }} />
    </>
  );
};

/** His hand on the gold ring of the Kaaba's door (macro). */
const RingCU: React.FC<{ f: number; a: number; b: number }> = ({ f, a, b }) => {
  const k = io(ck(f, a, b));
  const grip = ck(f, a + 10, a + 40);
  return (
    <g transform={`translate(${W / 2} ${H / 2}) scale(${1 + k * 0.08}) translate(${-W / 2} ${-H / 2})`}>
      <rect width={W} height={H} fill="#141012" />
      {Array.from({ length: 40 }, (_, i) => (
        <path key={i} d={`M ${i * 60 - 600} 0 L ${i * 60 + 480} ${H}`} stroke="rgba(255,255,255,0.035)" strokeWidth={3} />
      ))}
      <rect x={1180} y={0} width={420} height={H} fill="#b8862e" />
      <rect x={1180} y={0} width={420} height={H} fill="url(#ring-g)" opacity={0.6} />
      <defs>
        <linearGradient id="ring-g" x1="0" x2="1">
          <stop offset="0" stopColor="#5a3a10" />
          <stop offset="0.5" stopColor="#f2d27a" />
          <stop offset="1" stopColor="#5a3a10" />
        </linearGradient>
      </defs>
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={1200} y={60 + i * 210} width={380} height={160} rx={10} fill="none" stroke="#7a5418" strokeWidth={6} />
      ))}
      <circle cx={1390} cy={560} r={150} fill="none" stroke="#e8c060" strokeWidth={34} />
      <circle cx={1390} cy={560} r={150} fill="none" stroke="#7a5418" strokeWidth={6} />
      <circle cx={1390} cy={390} r={34} fill="#c8962e" />
      {/* the hand: fingers close round the ring */}
      <g transform={`translate(${1060 + grip * 120} ${700 - grip * 40}) rotate(${-25 + grip * 10})`}>
        <path d="M -420 120 C -300 60 -160 40 -40 30 L 160 10 C 200 8 210 50 170 60 L 40 80 L 190 70 C 230 70 235 112 195 118 L 40 128 L 180 128 C 220 130 220 170 180 172 L 30 176 L 150 182 C 185 186 182 222 148 222 L -20 226 C -160 236 -300 240 -420 260 Z" fill="#b07850" stroke="#5a3a24" strokeWidth={5} />
        <path d="M -420 120 C -300 60 -160 40 -40 30" fill="none" stroke="#efe6d2" strokeWidth={60} opacity={0.95} />
      </g>
      <rect width={W} height={H} fill="url(#ring-warm)" style={{ mixBlendMode: "screen" }} />
      <defs>
        <radialGradient id="ring-warm" cx="0.75" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#ffb070" stopOpacity={0.35} />
          <stop offset="1" stopColor="#ffb070" stopOpacity={0} />
        </radialGradient>
      </defs>
    </g>
  );
};

// ------------------------------------------------------------------ picture
const Picture: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  const s = segAt(f);
  // a soft dark dip on every cut (0.4 s), never a hard cut
  const near = CUTS.reduce((m, c) => Math.min(m, Math.abs(f - c)), 99);
  const dip = near < 6 ? (1 - near / 6) * 0.7 : 0;
  return (
    <>
      <CutOuts f={f} ctx={ctx} />
      {s.cu === "ring" && <RingCU f={f} a={s.a} b={s.b} />}
      {s.cu && CUS[s.cu] && <FaceCU f={f} ctx={ctx} id={s.cu} spec={CUS[s.cu]} a={s.a} b={s.b} />}
      <rect width={W} height={H} fill="url(#hr-vig)" />
      <defs>
        <radialGradient id="hr-vig" cx="0.5" cy="0.5" r="0.75">
          <stop offset="0.6" stopColor="#000" stopOpacity={0} />
          <stop offset="1" stopColor="#000" stopOpacity={0.38} />
        </radialGradient>
      </defs>
      {dip > 0 && <rect width={W} height={H} fill="#06040a" opacity={dip} />}
    </>
  );
};

// ------------------------------------------------------------------ overlay (title, place tag, end line)
const textStyle = (size: number): React.CSSProperties => ({
  fontFamily: "Inter, 'DejaVu Sans', sans-serif",
  fontWeight: 900,
  fontSize: size,
  color: "#ffd25a",
  textAlign: "center",
  WebkitTextStroke: `${Math.round(size / 9)}px #1a1208`,
  paintOrder: "stroke fill",
  textShadow: "0 8px 18px rgba(0,0,0,0.45)",
});
const END = LN("s10-anjaam", 2, 230);
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const t0 = A("s2-sana"), t1 = A("s2-sana") + 100;
  const h0 = LN("s10-anjaam", 1), h1 = h0 + 110;
  return (
    <AbsoluteFill>
      {f >= t0 && f < t1 && (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: interpolate(f, [t0, t0 + 10, t1 - 12, t1], [0, 1, 1, 0]) }}>
          <div style={textStyle(124)}>{tr(lang, { ur: "Haathi Jo Ruk Gaya", en: "The Elephant That Stopped" })}</div>
          <div style={{ ...textStyle(40), color: "#fff2d0", marginTop: 14 }}>{tr(lang, { ur: "Surah Al-Feel ki kahani", en: "The story of Surah Al-Fil" })}</div>
        </AbsoluteFill>
      )}
      {f >= h0 && f < h1 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 70, opacity: interpolate(f, [h0, h0 + 10, h1 - 10, h1], [0, 1, 1, 0]) }}>
          <div style={{ ...textStyle(52), color: "#fff2d0" }}>{tr(lang, { ur: "Hudaybiyah · saalon baad", en: "Hudaybiyah · years later" })}</div>
        </AbsoluteFill>
      )}
      {f >= END && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 110, opacity: Math.min(1, (f - END) / 12) }}>
          <div style={{ ...textStyle(96), maxWidth: 1500, lineHeight: 1.1, textAlign: "center" }}>{tr(lang, { ur: "Is Ghar ka bhi ek Maalik hai.", en: "This House has its own Lord." })}</div>
          <div style={{ fontFamily: "Inter, 'DejaVu Sans', sans-serif", fontWeight: 700, fontSize: 30, color: "rgba(255,240,210,0.92)", marginTop: 16, textShadow: "0 2px 8px rgba(0,0,0,0.7)" }}>
            Quran 105 · Sahih Muslim 1355 · Sahih al-Bukhari 2731
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (nominal frames, real CC0 recordings)
const sx = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const SFX: FilmVisuals["sfx"] = [
  sx("chain-jingle.mp3", 0, 0.45, 60),
  sx("war-drums.mp3", 0, 0.3, 58), // the drums stop with the frozen foot
  sx("elephant-trumpet.mp3", 70, 0.4),
  sx("army-march.mp3", 0, 0.35, LN("s1-hook", 1, 70)),
  sx("desert-bed.mp3", 0, 0.25, LN("s1-hook", 2)),
  sx("sand-thud.mp3", 66, 0.5),
  sx("rumble.mp3", 78, 0.3, 120),
  sx("crowd-murmur.mp3", LN("s1-hook", 1, 60), 0.18, LN("s1-hook", 2)),
  sx("breeze.mp3", A("s2-sana"), 0.25, LN("s2-sana", 1)),
  sx("city-street.mp3", LN("s2-sana", 1), 0.2, LN("s2-sana", 1, 141)),
  sx("camel.mp3", LN("s2-sana", 1, 160), 0.25),
  sx("step-sand.mp3", LN("s2-sana", 1, 141), 0.25, LN("s2-sana", 2)),
  sx("night-dogs.mp3", LN("s2-sana", 2), 0.18, B("s2-sana")),
  sx("footsteps-stone.mp3", LN("s2-sana", 2, 10), 0.3, LN("s2-sana", 2, 120)),
  sx("fire-crackle.mp3", LN("s2-sana", 2, 131), 0.3, B("s2-sana")),
  sx("army-march.mp3", A("s3-fauj"), 0.5, LN("s3-fauj", 1, 60)),
  sx("war-drums.mp3", A("s3-fauj"), 0.28, LN("s3-fauj", 1, 60)),
  sx("chain-jingle.mp3", A("s3-fauj"), 0.25, LN("s3-fauj", 1)),
  sx("sand-thud.mp3", A("s3-fauj") + 180, 0.55),
  sx("sand-thud.mp3", A("s3-fauj") + 222, 0.55),
  sx("desert-bed.mp3", LN("s3-fauj", 1), 0.3, B("s3-fauj")),
  sx("fire-crackle.mp3", LN("s3-fauj", 1, 95), 0.2, LN("s3-fauj", 1, 150)),
  sx("goat.mp3", A("s4-oont") + 20, 0.2),
  sx("camel.mp3", A("s4-oont") + 60, 0.35),
  sx("hooves.mp3", A("s4-oont") + 132, 0.45, LN("s4-oont", 1)),
  sx("camel.mp3", A("s4-oont") + 150, 0.4),
  sx("crowd-angry.mp3", A("s4-oont") + 140, 0.25, LN("s4-oont", 1)),
  sx("crowd-murmur.mp3", LN("s4-oont", 2), 0.35, B("s4-oont")),
  sx("step-sand.mp3", A("s5-kheema"), 0.35, A("s5-kheema") + 138),
  sx("tent-flap.mp3", A("s5-kheema") + 130, 0.45),
  sx("fire-crackle.mp3", A("s5-kheema") + 138, 0.22, B("s5-kheema")),
  sx("cloth.mp3", LN("s5-kheema", 1, 10), 0.35),
  sx("heartbeat-slow.mp3", LN("s5-kheema", 3, -66), 0.25, LN("s5-kheema", 3)),
  sx("crowd-laugh.mp3", LN("s5-kheema", 5, 20), 0.12, LN("s5-kheema", 5, 90)),
  sx("tent-flap.mp3", B("s5-kheema") - 40, 0.4),
  sx("crowd-murmur.mp3", A("s6-makkah"), 0.3, LN("s6-makkah", 1)),
  sx("camel.mp3", A("s6-makkah") + 30, 0.25),
  sx("goat.mp3", LN("s6-makkah", 1, 10), 0.3),
  sx("step-sand.mp3", LN("s6-makkah", 1), 0.3, LN("s6-makkah", 1, 106)),
  sx("breeze.mp3", LN("s6-makkah", 1, 106), 0.3, LN("s6-makkah", 3)),
  sx("chain-jingle.mp3", LN("s6-makkah", 2, 15), 0.2),
  sx("crickets.mp3", LN("s6-makkah", 3), 0.3, B("s6-makkah")),
  sx("owl.mp3", LN("s6-makkah", 3, 80), 0.2),
  sx("fire-crackle.mp3", LN("s6-makkah", 3), 0.12, B("s6-makkah")),
  sx("army-march.mp3", A("s7-replay"), 0.35, R7),
  sx("chain-jingle.mp3", R7, 0.5, R7 + 62),
  sx("war-drums.mp3", A("s7-replay"), 0.22, R7),
  sx("elephant-trumpet.mp3", R7 + 130, 0.45),
  sx("sand-thud.mp3", R7 + 66, 0.55),
  sx("rumble.mp3", R7 + 78, 0.3, R7 + 120),
  sx("stick-tap.mp3", R7 + 120, 0.4, C7),
  sx("crowd-angry.mp3", R7 + 110, 0.3, LN("s7-replay", 3)),
  sx("step-sand.mp3", C7 + 65, 0.4, C7 + 88),
  sx("sand-thud.mp3", LN("s7-replay", 3, 30), 0.5),
  sx("crowd-gasps.mp3", A("s8-parinde") + 20, 0.3),
  sx("flock.mp3", A("s8-parinde") + 93, 0.45, LN("s8-parinde", 2)),
  sx("wings.mp3", LN("s8-parinde", 1), 0.4, LN("s8-parinde", 2)),
  sx("wings.mp3", LN("s8-parinde", 3), 0.5, LN("s8-parinde", 4)),
  sx("pebbles.mp3", LN("s8-parinde", 5), 0.5, LN("s8-parinde", 6)),
  sx("crowd-angry.mp3", LN("s8-parinde", 5), 0.45, LN("s8-parinde", 6)),
  sx("rock-impact.mp3", LN("s8-parinde", 5, 20), 0.35),
  sx("flock.mp3", LN("s8-parinde", 5), 0.3, B("s8-parinde")),
  sx("hooves.mp3", LN("s8-parinde", 6), 0.35, B("s8-parinde")),
  sx("breeze.mp3", A("s9-sannata"), 0.35, LN("s9-sannata", 1)),
  sx("storm-wind.mp3", A("s9-sannata"), 0.12, LN("s9-sannata", 1)),
  sx("step-sand.mp3", LN("s9-sannata", 2), 0.3, B("s9-sannata")),
  sx("children-play.mp3", LN("s9-sannata", 2, 40), 0.12, B("s9-sannata")),
  sx("birds.mp3", A("s10-anjaam"), 0.25, LN("s10-anjaam", 1)),
  sx("city-street.mp3", A("s10-anjaam"), 0.12, LN("s10-anjaam", 1)),
  sx("breeze.mp3", LN("s10-anjaam", 1), 0.3, B("s10-anjaam")),
];

// ------------------------------------------------------------------ scenes
const scene = (id: Sid): SceneVisual => ({
  nominal: [A(id), B(id)],
  beats: [0, 1, 2, 3, 4, 5, 6].map((i) => L[`${id}#${i}`]).filter((x): x is number => x !== undefined),
  world: (f, ctx) => <World f={f} ctx={ctx} />,
  render: (f, ctx) => <Picture f={f} ctx={ctx} />,
});

export const haathiRukVisuals: FilmVisuals = {
  scenes: Object.fromEntries(SIDS.map((id) => [id, scene(id)])),
  sfx: SFX,
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
};

