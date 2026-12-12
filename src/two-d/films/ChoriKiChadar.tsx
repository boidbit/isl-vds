// Chori ki Chadar (chori-ki-chadar, Sahih al-Bukhari 4234), Short ≤ 50 s, owner-approved plan 2026-12-12.
// Style: Ink + hybrid 3D (three.js world in the ink palette with ink outlines, Khaibar3D) + Puppets3D cut-outs,
// Gol-Sir Toon camera ("follow the object": ride with the arrow), one-word captions, a picture for every word.
// Structure: mystery + replay. s1 shows the ring of backs and the chadar corner (one stripe glows); s4 replays the
// same macro and the stripes burn like fuses. Transition objects: the striped chadar, then the two shoe straps.
// Islamic rules (owner, 2026-12-12): every man of the caravan is a Sahabi → drawn only from the BACK or TOP (view
// lock below, frame-check verifies); Mid'am is never shown (no body, hand or shadow: the saddle falls, the arrow leaves
// the frame); Rasoolullah ﷺ is never shown: on his words the camera looks over the listeners' backs into the sunset.
// Only the people of Khaibar (farmers + a boy) show faces. No blood; the fire is the chadar's stripes and ink flames
// over an empty patch of sand. Tasawwur: the young man hiding the straps, the burning stripes, faces/clothes/places.
// Nominal frames = the Urdu voice (ChoriKiChadarClock.ts); word moments from ChoriKiChadarWords.ts.

import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type FrameInfo, type SceneCtx, type SceneVisual } from "../film/types";
import { VH, VW } from "../kit";
import { CameraRig, mixV, PostFX, project, shotCamera, Blob, type Shot, type V3 } from "../../three-d/library/World3D";
import { Atmosphere, Dust3D, mixLight } from "../../three-d/library/Feel3D";
import { Arrow3D, Chadar3D, CHADAR_ON_PILE, INKC, KHAIBAR_DAY, KhaibarSet, PILE, Rahl3D, Straps3D, WADI, WADI_SUNSET, WadiSet } from "../../three-d/library/Khaibar3D";
import { Puppets3D, type Puppet3DActor } from "../library/Puppet3D";
import { Animals3D, type Animal3D } from "../library/Animals";
import type { MusafirPose } from "../Musafir";
import { KHAIBARI, NAUJAWAN, SAHABA } from "./ChoriKiChadarLooks";
import { L, R } from "./ChoriKiChadarClock";
import { W } from "./ChoriKiChadarWords";

const FPS = 30;
type Sid = keyof typeof R;
const SIDS = Object.keys(R) as Sid[];
const A = (id: Sid) => R[id][0];
const B = (id: Sid) => R[id][1];
const sidAt = (f: number): Sid => SIDS.find((k) => f >= R[k][0] && f < R[k][1]) ?? SIDS[SIDS.length - 1];

const cl = (v: number) => Math.max(0, Math.min(1, v));
const ck = (f: number, a: number, b: number) => cl((f - a) / Math.max(1, b - a));
const io = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const ik = (f: number, a: number, b: number) => io(ck(f, a, b));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sn = (f: number, p: number, ph = 0) => Math.sin(f / p + ph);

/** Nominal frame of the first word in line `key` that contains `word` (Roman script words, case/punctuation free). */
const norm = (s: string) => s.toLowerCase().replace(/[^a-z']/g, "");
const w = (key: string, word: string, d = 0): number => {
  const arr = (W as Record<string, [string, number][]>)[key];
  const n = norm(word);
  const hit = arr?.find(([x]) => norm(x).startsWith(n));
  return (hit ? hit[1] : (L as Record<string, number>)[key] ?? 0) + d;
};
const K1 = "s1-hook#0";
const K2 = "s2-khaibar#0";
const K3 = "s3-teer#0";
const K4 = "s4-farmaya#0";
const K5 = "s5-tasme#0";
const K6 = "s5-tasme#1";
const K7 = "s5-tasme#2";

// ------------------------------------------------------------------ places
const inWadi = (f: number) => sidAt(f) !== "s2-khaibar";
/** The chadar patch in the valley (flat on the sand, nothing under it) and the ring of men south of it. */
const CH: V3 = [WADI[0], 0, -6];
const SAD_ON_CAMEL: V3 = add(CH, [2.4, 1.95, -1.6]);
const SAD_DOWN: V3 = add(CH, [1.5, 0, -1.0]);
const CAMEL_AT: V3 = add(CH, [2.4, 0, -1.6]);
const STRAP_DROP: V3 = add(CH, [0.12, 0, 1.2]);
const HERO_W0: V3 = add(CH, [1.35, 0, 4.3]); // second row in the valley
const HERO_W1: V3 = add(STRAP_DROP, [0.05, 0, 0.55]); // kneels by the straps
const HERO_K: V3 = [2.7, 0, 3.4]; // Khaibar, by the pile
const STRAP_PILE: V3 = [2.1, 0.92, 2.0]; // the straps on a sack at the pile's edge

// arrow: from high on the west ridge (the shooter is never seen) down towards the camel's far side
const ARROW_FROM: V3 = add(CH, [-26, 13, -14]);
const ARROW_TO: V3 = add(CAMEL_AT, [0.6, 1.5, -0.6]);

// ------------------------------------------------------------------ key moments (nominal)
const T = {
  shaheed: () => w(K1, "shaheed"),
  par: () => w(K1, "par"),
  chadar1: () => w(K1, "chadar"),
  kuch: () => w(K1, "kuch"),
  maal: () => w(K2, "maal"),
  bata: () => w(K2, "bata"),
  chadar2: () => w(K2, "chadar"),
  gaayab: () => w(K2, "gaayab"),
  naujawan: () => w(K2, "naujawan"),
  tasme2: () => w(K2, "tasme"),
  chhupa: () => w(K2, "chhupa"),
  teer: () => w(K3, "teer"),
  midam: () => w(K3, "mid"),
  laga: () => w(K3, "laga"),
  log: () => w(K3, "log"),
  shahadat: () => w(K3, "shahadat"),
  farmaya: () => w(K4, "farmaya"),
  nahi: () => w(K4, "nahi"),
  chadar4: () => w(K4, "chadar"),
  aag: () => w(K4, "aag"),
  jal: () => w(K4, "jal"),
  kaanp: () => w(K5, "kaanp"),
  rakh: () => w(K5, "rakh"),
  ye: () => w(K5, "ye"),
  farmaya2: () => w(K6, "farmaya"),
  aag2: () => w(K6, "aag"),
  aur: () => w(K7, "aur"),
};

// ------------------------------------------------------------------ arrow path (follow the object)
const arrowK = (f: number) => ck(f, T.teer() - 16, T.laga() + 2);
const arrowPos = (f: number): V3 => {
  const k = arrowK(f);
  const p = mixV(ARROW_FROM, ARROW_TO, k);
  return [p[0], p[1] + Math.sin(k * Math.PI) * 3.2, p[2]];
};
const ARROW_DIR: V3 = (() => {
  const d = [ARROW_TO[0] - ARROW_FROM[0], ARROW_TO[1] - ARROW_FROM[1], ARROW_TO[2] - ARROW_FROM[2]];
  const l = Math.hypot(d[0], d[1], d[2]);
  return [d[0] / l, d[1] / l, d[2] / l] as V3;
})();

// ------------------------------------------------------------------ camera: keys on the words, eased between them
type Key = { f: number; s: Shot; dip?: boolean };
const sh = (pos: V3, at: V3, fov = 40): Shot => ({ pos, at, fov });
const keys = (): Key[] => {
  const k: Key[] = [];
  // s1: top-down ring of turbans → down between the backs → macro on the chadar corner
  k.push({ f: A("s1-hook"), s: sh(add(CH, [0.2, 9.5, 2.4]), add(CH, [0, 0, 0.6]), 46) });
  k.push({ f: T.shaheed(), s: sh(add(CH, [0.6, 5.2, 4.6]), add(CH, [0.4, 0.4, 0.2]), 44) });
  k.push({ f: T.par(), s: sh(add(CH, [0.15, 1.15, 4.9]), add(CH, [0.2, 0.35, -1]), 40) });
  k.push({ f: T.chadar1(), s: sh(add(CH, [0.45, 0.62, 1.55]), add(CH, [0.35, 0, -0.1]), 34) });
  k.push({ f: B("s1-hook"), s: sh(add(CH, [0.4, 0.45, 1.05]), add(CH, [0.4, 0, -0.2]), 32) });
  // s2 Khaibar: aerial over the orchards and the fort → the pile → over the backs to the farmers → the chadar →
  // gone → OTS the young man → macro straps → pull back
  k.push({ f: A("s2-khaibar"), s: sh([14, 46, 78], [4, 6, -110], 48), dip: true });
  k.push({ f: T.maal(), s: sh([5, 8.5, 15], [0, 1.2, 0], 44) });
  k.push({ f: T.bata(), s: sh([-1.8, 2.1, 9.6], [-0.5, 1.4, -6], 40) });
  k.push({ f: T.chadar2() - 4, s: sh(add(CHADAR_ON_PILE, [0.9, 1.7, 2.2]), CHADAR_ON_PILE, 36) });
  k.push({ f: T.gaayab() + 6, s: sh(add(CHADAR_ON_PILE, [0.7, 1.5, 1.9]), CHADAR_ON_PILE, 34) });
  k.push({ f: T.naujawan(), s: sh(add(HERO_K, [0.9, 1.85, 2.3]), add(HERO_K, [-0.6, 1.2, -2.2]), 38) });
  k.push({ f: T.tasme2() - 2, s: sh(add(STRAP_PILE, [0.22, 0.32, 0.5]), add(STRAP_PILE, [0, 0, 0]), 30) });
  k.push({ f: T.chhupa(), s: sh(add(HERO_K, [0.5, 1.55, 2.2]), add(HERO_K, [0, 1.15, 0]), 36) });
  k.push({ f: B("s2-khaibar"), s: sh(add(HERO_K, [0.4, 1.6, 2.9]), add(HERO_K, [0, 1.3, -1]), 38) });
  // s3 Wadi: high wide over the caravan into the red valley → ride beside the arrow → the saddle falls → backs run in
  k.push({ f: A("s3-teer"), s: sh(add(CH, [5, 15, 44]), add(CH, [0, 2, -24]), 46), dip: true });
  k.push({ f: T.teer() - 24, s: sh(add(CH, [2.5, 6, 22]), add(CH, [-1, 1.5, -8]), 44) });
  k.push({ f: T.teer() - 16, s: sh(add(ARROW_FROM, [2.2, 0.8, 3.2]), add(ARROW_FROM, [ARROW_DIR[0] * 4, ARROW_DIR[1] * 4, ARROW_DIR[2] * 4]), 40) });
  k.push({ f: T.laga(), s: sh(add(SAD_DOWN, [3.2, 1.6, 4.2]), add(SAD_DOWN, [0.2, 0.9, 0]), 40), dip: true });
  k.push({ f: T.log(), s: sh(add(CH, [0.2, 1.35, 7.4]), add(CH, [0, 0.9, 0]), 42) });
  k.push({ f: T.shahadat(), s: sh(add(CH, [0.2, 0.95, 5.6]), add(CH, [0, 2.2, -6]), 42) });
  k.push({ f: B("s3-teer"), s: sh(add(CH, [0.1, 1.0, 6.0]), add(CH, [0, 2.4, -8]), 42) });
  // s4: over the listeners' backs into the sunset (nobody there) → replay macro → the fuses burn → rise over the flames
  k.push({ f: A("s4-farmaya"), s: sh(add(CH, [0.4, 1.45, 7.2]), add(CH, [0, 2.3, -22]), 42) });
  k.push({ f: T.nahi(), s: sh(add(CH, [0.3, 1.4, 6.4]), add(CH, [0, 2.2, -22]), 40) });
  k.push({ f: T.chadar4() - 3, s: sh(add(CH, [0.45, 0.62, 1.55]), add(CH, [0.35, 0, -0.1]), 34), dip: true });
  k.push({ f: T.aag(), s: sh(add(CH, [0.35, 0.8, 1.9]), add(CH, [0.2, 0.15, -0.2]), 36) });
  k.push({ f: T.jal(), s: sh(add(CH, [0.4, 2.4, 3.6]), add(CH, [0, 0.5, -0.4]), 42) });
  k.push({ f: B("s4-farmaya"), s: sh(add(CH, [0.3, 5.4, 4.2]), add(CH, [0, 0.4, -0.6]), 46) });
  // s5: close on his back, shaking → top-down: he lays the straps → bowed back → macro straps, embers → warm hold
  k.push({ f: A("s5-tasme"), s: sh(add(HERO_W0, [0.55, 1.55, 2.7]), add(HERO_W0, [-0.2, 1.15, -1.5]), 36), dip: true });
  k.push({ f: T.kaanp() + 10, s: sh(add(HERO_W0, [0.45, 1.5, 2.3]), add(HERO_W0, [-0.2, 1.15, -1.5]), 34) });
  k.push({ f: T.rakh(), s: sh(add(STRAP_DROP, [0.3, 5.0, 1.6]), add(STRAP_DROP, [0, 0, 0.2]), 44) });
  k.push({ f: T.ye(), s: sh(add(HERO_W1, [0.6, 1.3, 1.9]), add(HERO_W1, [-0.2, 0.6, -0.8]), 38) });
  k.push({ f: T.farmaya2(), s: sh(add(STRAP_DROP, [0.5, 0.7, 1.1]), add(STRAP_DROP, [0, 0.05, 0]), 34), dip: true });
  k.push({ f: T.aur(), s: sh(add(STRAP_DROP, [0.35, 0.5, 0.8]), add(STRAP_DROP, [0, 0.03, 0]), 32) });
  k.push({ f: B("s5-tasme") - 20, s: sh(add(STRAP_DROP, [0.15, 0.75, 1.6]), add(STRAP_DROP, [0, 0.12, -0.8]), 38) });
  k.push({ f: B("s5-tasme") + 150, s: sh(add(STRAP_DROP, [0.12, 0.8, 1.85]), add(STRAP_DROP, [0, 0.14, -0.9]), 38) });
  return k.sort((a, b) => a.f - b.f);
};
let KEYS: Key[] | null = null;
const getKeys = () => (KEYS ??= keys());
const easeIO = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const shotAt = (f: number): Shot => {
  const ks = getKeys();
  let i = ks.findIndex((k) => k.f > f);
  if (i < 0) i = ks.length;
  if (i === 0) return ks[0].s;
  const a = ks[i - 1];
  const b = ks[i] ?? a;
  // a key marked `dip` starts a new picture: hold the previous move until the dip, then jump
  let s: Shot;
  if (b.dip && f < b.f) {
    // a key marked `dip` starts a new picture: until the dip, keep pushing gently in from the previous key
    const k = easeIO(ck(f, a.f, b.f));
    const fwd: V3 = [(a.s.at[0] - a.s.pos[0]) * 0.08, (a.s.at[1] - a.s.pos[1]) * 0.08, (a.s.at[2] - a.s.pos[2]) * 0.08];
    s = { pos: mixV(a.s.pos, add(a.s.pos, fwd), k), at: a.s.at, fov: a.s.fov };
  } else {
    const k = easeIO(ck(f, a.f, b.f));
    s = { pos: mixV(a.s.pos, b.s.pos, k), at: mixV(a.s.at, b.s.at, k), fov: lerp(a.s.fov ?? 40, b.s.fov ?? 40, k) };
  }
  // the arrow ride: behind and beside the arrow from the bow's release until "Mid'am"; then the camera holds and the
  // arrow flies on out of the frame (the hit is never shown)
  const ride = (g: number): Shot => {
    // ride BESIDE the arrow (profile view), a little behind it, the ground streaming past below
    const p = arrowPos(g);
    const side: V3 = [ARROW_DIR[2] * 1.5, 0.35, -ARROW_DIR[0] * 1.5];
    return { pos: add(add(p, [-ARROW_DIR[0] * 0.35, -ARROW_DIR[1] * 0.35, -ARROW_DIR[2] * 0.35]), side), at: add(p, [ARROW_DIR[0] * 0.45, ARROW_DIR[1] * 0.45, ARROW_DIR[2] * 0.45]), fov: 44 };
  };
  const r0 = T.teer() - 16;
  const r1 = T.midam();
  if (f >= r0 && f < T.laga()) s = ride(Math.min(f, r1));
  // never still: a breathing drift
  return { ...s, pos: [s.pos[0] + sn(f, 41) * 0.025, s.pos[1] + sn(f, 29) * 0.018, s.pos[2] + sn(f, 53) * 0.02] };
};
/** 0..1 paper dip around the `dip` keys (6 frames each side). */
const dipAt = (f: number) => getKeys().filter((k) => k.dip).reduce((m, k) => Math.max(m, 1 - Math.min(1, Math.abs(f - k.f) / 6)), 0);

// ------------------------------------------------------------------ people
const base = (f: number, rate = 1.6): Partial<MusafirPose> => ({ time: f / FPS, step: (f / FPS) * Math.PI * 2 * rate });
/** Sahaba: back view, or top when the camera is high above them (owner 2026-12-12: never a face). */
const backOrTop = (shot: Shot, at: V3): Puppet3DActor["view"] => (shot.pos[1] - at[1] > 4.2 && Math.hypot(shot.pos[0] - at[0], shot.pos[2] - at[2]) < 6 ? "top" : "back");

/** The ring (an arc south of the chadar, open to the sunset), 7 men facing the patch. */
const ARC = [-62, -40, -18, 18, 40, 62, 72].map((deg, i) => {
  const r = i === 6 ? 3.5 : 2.3;
  const a = (deg * Math.PI) / 180;
  return { at: add(CH, [Math.sin(a) * r, 0, Math.cos(a) * r]), look: SAHABA[i] };
});
/** Caravan (s3 start): the same men walking away along the track, then they run to the ring on "log". */
const CARAVAN = (i: number): V3 => add(CH, [-3.6 + (i % 2) * 1.1 + (i % 3) * 0.3, 0, 7 + i * 2.6]);

const wadiPeople = (f: number, shot: Shot): Puppet3DActor[] => {
  const out: Puppet3DActor[] = [];
  const sid = sidAt(f);
  const inS3 = sid === "s3-teer";
  const runK = inS3 ? ik(f, T.log() - 4, T.log() + 40) : 1;
  ARC.forEach((m, i) => {
    let at = m.at;
    let walk = 0;
    let face: V3 = [CH[0] - at[0], 0, CH[2] - at[2]];
    if (inS3) {
      const c = CARAVAN(i);
      const walking = f < T.laga();
      const cz = c[2] - (walking ? (f - A("s3-teer")) / FPS * 1.1 : (T.laga() - A("s3-teer")) / FPS * 1.1);
      const cpos: V3 = [c[0], 0, cz];
      at = mixV(cpos, m.at, runK);
      walk = walking || (runK > 0.02 && runK < 0.98) ? 1 : 0;
      if (walking) face = [0, 0, -1];
    }
    const cheer = inS3 && f >= T.shahadat() - 4 ? ik(f, T.shahadat() - 4, T.shahadat() + 8) : 0;
    const s1cheer = sid === "s1-hook" && f < T.par() ? 1 : sid === "s1-hook" ? 1 - ik(f, T.par(), T.par() + 10) : 0;
    const up = Math.max(cheer * (sid === "s3-teer" ? 1 : 0), s1cheer);
    const freeze = sid === "s4-farmaya" && f >= T.nahi() ? ik(f, T.nahi(), T.nahi() + 6) : 0;
    const flinch = sid === "s4-farmaya" && f >= T.jal() ? ik(f, T.jal(), T.jal() + 12) : 0;
    const shake = sid === "s4-farmaya" && f >= T.aag() ? sn(f, 1.3, i) * 2 : 0;
    out.push({
      key: "sahabi" + i,
      at,
      face,
      h: 1.74,
      look: m.look,
      view: backOrTop(shot, at),
      pose: {
        ...base(f, walk ? 1.7 : 0.4),
        walk,
        armF: up > 0 ? [lerp(10, 150, up) + sn(f, 5, i) * 6, lerp(10, 160, up)] : [8 + sn(f, 31, i) * 3, 12 - flinch * 40],
        armB: up > 0 ? [lerp(-6, 140, up * (i % 2)), 150 * up * (i % 2)] : [-6 + flinch * 30, 8 + flinch * 60],
        lean: -flinch * 8 + freeze * 2,
        headTilt: freeze * 6 + shake * 0.5,
      },
    });
  });
  // the young man: second row (s1, s3 ring, s4), shaking in s5, walks to the patch and kneels to lay the straps
  if (sid !== "s3-teer" || f >= T.log()) {
    const go = sid === "s5-tasme" ? ik(f, T.rakh() - 22, T.rakh() + 10) * (1 - ik(f, T.farmaya2() - 14, T.farmaya2() + 6)) : 0;
    const at = mixV(HERO_W0, HERO_W1, go);
    const kneel = sid === "s5-tasme" ? ik(f, T.rakh() + 6, T.rakh() + 22) * (1 - ik(f, T.farmaya2() - 20, T.farmaya2() - 8)) : 0;
    const shake = sid === "s5-tasme" && f < T.rakh() ? sn(f, 0.9) * 3 : sid === "s4-farmaya" && f > T.jal() ? sn(f, 1.1) * 2 : 0;
    const bow = sid === "s5-tasme" ? ik(f, T.ye() - 4, T.ye() + 10) : 0;
    out.push({
      key: "naujawan",
      at,
      face: [CH[0] - at[0] + 0.001, 0, CH[2] - at[2] - 0.001],
      h: 1.72,
      look: NAUJAWAN,
      hero: true,
      view: backOrTop(shot, at),
      pose: {
        ...base(f, 1.6),
        walk: go > 0.02 && go < 0.98 ? 1 : 0,
        kneel: kneel * 0.85,
        lean: 4 + shake + bow * 18,
        headTilt: 6 + bow * 28 + Math.abs(shake) * 2,
        armF: sid === "s5-tasme" && f < T.rakh() ? [20 + shake * 3, 70] : kneel > 0 ? [lerp(10, 70, kneel) - bow * 30, lerp(12, 30, kneel)] : [8, 12],
        armB: sid === "s5-tasme" && f < T.rakh() ? [30, 90] : [-6, 8],
        grip: sid === "s5-tasme" && f < T.rakh() + 8,
      },
    });
  }
  return out;
};

const khaibarPeople = (f: number, shot: Shot): Puppet3DActor[] => {
  const out: Puppet3DActor[] = [];
  // two Sahaba guard the pile (back to us), one ties a rope round a bundle
  const guards: { at: V3; look: number }[] = [
    { at: [-1.6, 0, 4.2], look: 0 },
    { at: [0.6, 0, 4.9], look: 4 },
    { at: [-3.4, 0, 1.4], look: 2 },
  ];
  guards.forEach((g, i) =>
    out.push({
      key: "guard" + i,
      at: g.at,
      face: [PILE[0] - g.at[0], 0, PILE[2] - g.at[2] - 0.001],
      h: 1.74,
      look: SAHABA[g.look],
      view: backOrTop(shot, g.at),
      pose: { ...base(f), armF: i === 2 ? [60 + sn(f, 4) * 20, 90] : [8 + sn(f, 31, i) * 3, 12], armB: i === 2 ? [50 + sn(f, 4, 1) * 20, 80] : [-6, 8], lean: i === 2 ? 22 : 0 },
    }),
  );
  // the young man: looks around, takes the straps on "tasme", tucks them on "chhupa"
  const look = f > T.chhupa() ? sn(f, 6) : 0;
  const reach = ik(f, T.tasme2() - 10, T.tasme2() + 4) * (1 - ik(f, T.chhupa(), T.chhupa() + 10));
  out.push({
    key: "naujawan",
    at: HERO_K,
    face: [PILE[0] - HERO_K[0], 0, PILE[2] - HERO_K[2]],
    h: 1.72,
    look: NAUJAWAN,
    hero: true,
    view: backOrTop(shot, HERO_K),
    pose: { ...base(f), armF: [lerp(10, 70, reach), lerp(12, 40, reach)], armB: f > T.chhupa() ? [20, 100] : [-6, 8], headTilt: look * 10, lean: reach * 10, grip: reach > 0.5 },
  });
  // people of Khaibar (faces): two farmers and a boy under the palms north of the pile, watching
  const KH: V3[] = [
    [-2.4, 0, -6.4],
    [1.9, 0, -6.9],
    [-0.4, 0, -6.0],
  ];
  KH.forEach((at, i) =>
    out.push({
      key: "khaibari" + i,
      at,
      face: [0.15 * (i - 1), 0, 1],
      h: i === 2 ? 1.18 : 1.72,
      look: KHAIBARI[i],
      pose: { ...base(f), armF: i === 2 ? [40 + sn(f, 8) * 10, 60] : [8 + sn(f, 27, i) * 3, 12], armB: i === 0 ? [30, 60] : [-6, 8], brow: -0.2, eyeOpen: 1, look: 0, headTilt: i === 2 ? -6 : 2 },
    }),
  );
  return out;
};

const actorsAt = (f: number): Puppet3DActor[] => {
  const shot = shotAt(f);
  const all = inWadi(f) ? wadiPeople(f, shot) : khaibarPeople(f, shot);
  // the camera passes through the crowd: a man closer than 1.4 m to the lens is behind/beside it, not drawn
  return all.filter((a) => Math.hypot(a.at[0] - shot.pos[0], a.at[1] + a.h * 0.6 - shot.pos[1], a.at[2] - shot.pos[2]) > 1.4);
};

const animalsAt = (f: number): Animal3D[] => {
  if (!inWadi(f))
    return [
      { key: "cow1", species: "cow", at: [-5.2, 0, -1.6], face: [1, 0, 0.3], graze: 0.6 + 0.4 * sn(f, 20), step: f / 6 },
      { key: "cow2", species: "cow", at: [-6.6, 0, 1.2], face: [0.6, 0, 1], seed: 2, coat: { base: "#c9705a", shade: "#9c4c44", light: "#ee8676", patch: "#f2e5c6" } },
      { key: "camelk", species: "camel", at: [5.8, 0, -3.2], face: [-1, 0, 0.4], step: f / 7 },
      { key: "goat1", species: "goat", at: [3.6, 0, -5.4], face: [-1, 0, 0.6], graze: 1, step: f / 5 },
      { key: "goat2", species: "goat", at: [4.4, 0, -4.6], face: [-0.4, 0, 1], seed: 3, coat: { base: "#f2e5c6", shade: "#d8c8a4", light: "#ffffff" } },
    ];
  const sid = sidAt(f);
  const out: Animal3D[] = [];
  // Mid'am's camel (the saddle on it until "laga"); it startles on the hit
  const startle = sid === "s3-teer" ? ik(f, T.laga(), T.laga() + 8) * (1 - ik(f, T.laga() + 30, T.laga() + 60)) : 0;
  out.push({ key: "camel", species: "camel", at: add(CAMEL_AT, [startle * 0.6, 0, 0]), face: [-1, 0, -0.2], walk: startle, step: f / 3 });
  if (sid === "s3-teer") {
    for (let i = 0; i < 5; i++) {
      const z = CH[2] + 4 + i * 3.4 - (f - A("s3-teer")) / FPS * 1.1;
      out.push({ key: "cc" + i, species: "camel", at: [CH[0] - 2.8 - (i % 2) * 1.6, 0, z], face: [0, 0, -1], walk: f < T.laga() ? 1 : 0, step: f / 7 + i });
    }
  } else {
    out.push({ key: "cc1", species: "camel", at: add(CH, [-4.4, 0, -3]), face: [1, 0, 0.2], step: f / 8 });
    out.push({ key: "cc2", species: "camel", at: add(CH, [5.2, 0, 2.4]), face: [-1, 0, -0.4], step: f / 8 + 2 });
  }
  return out;
};

// ------------------------------------------------------------------ fire: chadar burn level and the straps' glow
const burnAt = (f: number) => {
  const sid = sidAt(f);
  if (sid === "s1-hook") return 0.08 * ik(f, T.kuch() - 2, T.kuch() + 14);
  if (sid === "s4-farmaya") return ik(f, T.aag() - 6, T.jal() + 10);
  if (sid === "s5-tasme") return 1;
  return 0;
};
const flameAt = (f: number) =>
  sidAt(f) === "s4-farmaya" ? ik(f, T.jal() - 8, T.jal() + 18) : sidAt(f) === "s5-tasme" ? 0.5 * (1 - ik(f, T.farmaya2() - 8, T.farmaya2())) + 0.35 * ik(f, B("s5-tasme") - 40, B("s5-tasme") - 10) : 0;
const strapGlow = (f: number) => (sidAt(f) === "s5-tasme" ? ik(f, T.aag2() - 4, T.aag2() + 8) * (1 - ik(f, T.aur() + 20, T.aur() + 70)) : 0);

// ------------------------------------------------------------------ 3D world
const World: React.FC<{ f: number }> = ({ f }) => {
  const t = f / FPS;
  const shot = shotAt(f);
  const wadi = inWadi(f);
  const sid = sidAt(f);
  const burn = burnAt(f);
  const fire = flameAt(f);
  const Lt = wadi ? mixLight(WADI_SUNSET, { ...WADI_SUNSET, sunI: 1.6, ambI: 0.75 }, sid === "s4-farmaya" ? ik(f, T.nahi(), T.nahi() + 20) : sid === "s5-tasme" ? 1 : 0) : KHAIBAR_DAY;
  const fall = sid === "s3-teer" ? ik(f, T.laga(), T.laga() + 12) : 1;
  const sad = mixV(SAD_ON_CAMEL, SAD_DOWN, fall);
  const actors = actorsAt(f);
  return (
    <>
      <CameraRig shot={shot} />
      <Atmosphere L={Lt} at={wadi ? CH : PILE} shadow={40} />
      {wadi ? <WadiSet t={t} /> : <KhaibarSet t={t} />}
      {!wadi && f < T.gaayab() + 2 && <Chadar3D at={CHADAR_ON_PILE} yaw={0.4} size={[1.3, 0.8]} t={t} tilt={0.05} />}
      {!wadi && f >= T.gaayab() + 2 && f < T.gaayab() + 14 && <Dust3D c={CHADAR_ON_PILE} t={t} r={0.8} n={60} />}
      {!wadi && f < T.tasme2() + 12 && <Straps3D at={add(STRAP_PILE, [0, 0.12 * ik(f, T.tasme2() + 2, T.tasme2() + 12), 0])} t={t} />}
      {wadi && (sid !== "s3-teer" || f >= T.laga()) && <Chadar3D at={CH} yaw={0.35} burn={burn} t={t} />}
      {wadi && <Rahl3D at={sad} yaw={0.3} fall={fall} />}
      {wadi && sid === "s3-teer" && f >= T.laga() && f < T.laga() + 50 && <Dust3D c={SAD_DOWN} t={t} r={1.8} n={140} />}
      {wadi && sid === "s3-teer" && arrowK(f) > 0 && arrowK(f) < 1 && <Arrow3D p={arrowPos(f)} dir={ARROW_DIR} s={1.4} />}
      {wadi && sid === "s5-tasme" && f >= T.rakh() + 8 && <Straps3D at={STRAP_DROP} glow={strapGlow(f)} t={t} yaw={0.5} />}
      {wadi && fire > 0 && <pointLight position={add(CH, [0, 0.8, 0])} color="#ff8a3a" intensity={fire * 14} distance={9} decay={1.6} />}
      {actors.map((a) => (
        <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.26} opacity={0.3} />
      ))}
      <PostFX focus={wadi ? (sid === "s5-tasme" ? STRAP_DROP : CH) : PILE} range={wadi ? 6 : 10} bloom={0.5} saturation={wadi ? 0.05 : 0.18} contrast={0.12} brightness={0.02} />
    </>
  );
};

// ------------------------------------------------------------------ ink fire (2D, drawn over the projected chadar)
const InkFire: React.FC<{ f: number; at: V3; wM: number; hM: number; k: number; seed?: number }> = ({ f, at, wM, hM, k, seed = 0 }) => {
  if (k <= 0.01) return null;
  const shot = shotAt(f);
  const cam = shotCamera(shot, VW, VH);
  const p = project(cam, at, VW, VH);
  if (!p.inFront) return null;
  const s = p.pxPerM;
  const n = 9;
  const tongues = Array.from({ length: n }, (_, i) => {
    const x = (i / (n - 1) - 0.5) * wM * s;
    const ph = i * 1.7 + seed;
    const h = hM * s * k * (0.55 + 0.45 * Math.abs(Math.sin(f / 4.3 + ph)) + 0.15 * Math.sin(f / 2.1 + ph * 2));
    const bw = (wM * s) / n * 1.4;
    const sway = Math.sin(f / 5 + ph) * bw * 0.6;
    return { x, h, bw, sway };
  });
  const path = (x: number, h: number, bw: number, sway: number) =>
    `M${x - bw / 2} 0 C${x - bw / 2} ${-h * 0.4} ${x + sway - bw * 0.3} ${-h * 0.7} ${x + sway} ${-h} C${x + sway + bw * 0.2} ${-h * 0.65} ${x + bw / 2} ${-h * 0.4} ${x + bw / 2} 0 Z`;
  const embers = Array.from({ length: 22 }, (_, i) => {
    const life = ((f * 0.9 + i * 13.7) % 60) / 60;
    const ex = (Math.sin(i * 12.9 + seed) * 0.5) * wM * s + Math.sin(f / 9 + i) * 18 * life;
    const ey = -life * hM * s * 2.6 * k;
    return { ex, ey, o: (1 - life) * k, r: 2 + (i % 3) * 1.6 };
  });
  return (
    <g transform={`translate(${p.x} ${p.y})`}>
      <ellipse cx={0} cy={-hM * s * 0.3 * k} rx={wM * s * 1.1} ry={hM * s * 0.9 * k} fill="#ff9a40" opacity={0.18 * k} />
      {tongues.map((t, i) => (
        <path key={"o" + i} d={path(t.x, t.h, t.bw, t.sway)} fill={INKC.pink} stroke={INKC.ink} strokeWidth={Math.min(5, Math.max(2, s * 0.03))} strokeLinejoin="round" />
      ))}
      {tongues.map((t, i) => (
        <path key={"i" + i} d={path(t.x, t.h * 0.62, t.bw * 0.6, t.sway * 0.8)} fill={INKC.yel} />
      ))}
      {tongues.map((t, i) => (
        <path key={"c" + i} d={path(t.x, t.h * 0.3, t.bw * 0.3, t.sway * 0.5)} fill={INKC.yelL} />
      ))}
      {embers.map((e, i) => (
        <circle key={"e" + i} cx={e.ex} cy={e.ey} r={e.r} fill={i % 2 ? INKC.yel : "#ffb070"} opacity={e.o} />
      ))}
    </g>
  );
};
/** One curl of smoke from the first glowing stripe (s1: "kuch aur kehti thi"). */
const Smoke: React.FC<{ f: number; at: V3; k: number }> = ({ f, at, k }) => {
  if (k <= 0.01) return null;
  const p = project(shotCamera(shotAt(f), VW, VH), at, VW, VH);
  if (!p.inFront) return null;
  const s = p.pxPerM;
  const d = Array.from({ length: 14 }, (_, i) => {
    const y = -i * 0.07 * s;
    const x = Math.sin(i * 0.7 - f / 9) * 0.06 * s * (i / 6);
    return `${i ? "L" : "M"}${x} ${y}`;
  }).join(" ");
  return (
    <g transform={`translate(${p.x} ${p.y})`} opacity={k * 0.8}>
      <path d={d} stroke={INKC.ink} strokeWidth={Math.max(3, s * 0.02)} fill="none" strokeLinecap="round" opacity={0.55} />
      <path d={d} stroke={INKC.cream} strokeWidth={Math.max(1.5, s * 0.01)} fill="none" strokeLinecap="round" />
    </g>
  );
};

// ------------------------------------------------------------------ 2D layer (over the world)
const Picture: React.FC<{ f: number }> = ({ f }) => {
  const shot = shotAt(f);
  const sid = sidAt(f);
  const fire = flameAt(f);
  const glow = strapGlow(f);
  const dip = dipAt(f);
  const animals = animalsAt(f);
  // warm flicker of the fire on everything in s4/s5
  const flick = fire * (0.16 + 0.06 * Math.sin(f / 2.3) + 0.04 * Math.sin(f / 1.1));
  return (
    <>
      <defs>
        <radialGradient id="cc-flick" cx="50%" cy="70%" r="60%">
          <stop offset="0%" stopColor="#ff8c3c" stopOpacity={0.55} />
          <stop offset="100%" stopColor="#ff7828" stopOpacity={0} />
        </radialGradient>
        <radialGradient id="cc-vig" cx="50%" cy="45%" r="75%">
          <stop offset="60%" stopColor={INKC.ink} stopOpacity={0} />
          <stop offset="100%" stopColor={INKC.ink} stopOpacity={0.45} />
        </radialGradient>
      </defs>
      <Animals3D shot={shot} animals={animals} t={f / FPS} />
      <Puppets3D shot={shot} actors={actorsAt(f)} />
      {inWadi(f) && <InkFire f={f} at={CH} wM={1.5} hM={sid === "s5-tasme" ? 0.35 : 0.9} k={fire} />}
      {inWadi(f) && glow > 0 && <InkFire f={f} at={add(STRAP_DROP, [0, 0.01, 0])} wM={0.2} hM={0.045} k={glow} seed={3} />}
      {sid === "s1-hook" && <Smoke f={f} at={add(CH, [-0.5, 0.03, 0.1])} k={ik(f, T.kuch(), T.kuch() + 16)} />}
      {flick > 0 && <rect width={VW} height={VH} fill="url(#cc-flick)" opacity={flick} style={{ mixBlendMode: "screen" }} />}
      <rect width={VW} height={VH} fill="url(#cc-vig)" />
      {sid === "s3-teer" && f >= T.laga() - 1 && f < T.laga() + 4 && <rect width={VW} height={VH} fill="#fff6dc" opacity={0.85 * (1 - (f - T.laga() + 1) / 5)} />}
      {dip > 0 && <rect width={VW} height={VH} fill={INKC.cream} opacity={dip * 0.92} />}
    </>
  );
};

// ------------------------------------------------------------------ overlay (hook, end line, reference)
const textStyle = (size: number, color = INKC.yelL): React.CSSProperties => ({
  fontFamily: "Inter, 'DejaVu Sans', sans-serif",
  fontWeight: 900,
  fontSize: size,
  color,
  textAlign: "center",
  WebkitTextStroke: `${Math.round(size / 8)}px ${INKC.ink}`,
  paintOrder: "stroke fill",
  textShadow: "0 8px 18px rgba(0,0,0,0.45)",
});
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const hook1 = Math.min(T.par(), 84);
  const end0 = T.aur() + 6;
  return (
    <AbsoluteFill>
      {f < hook1 + 8 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 170, opacity: interpolate(f, [0, 6, hook1, hook1 + 8], [0, 1, 1, 0], { extrapolateRight: "clamp" }) }}>
          <div style={{ ...textStyle(100), maxWidth: 980, lineHeight: 1.05 }}>{tr(lang, { ur: "Shaheed… ya nahi?", en: "A martyr… or not?" })}</div>
        </AbsoluteFill>
      )}
      {f >= end0 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 190, opacity: Math.min(1, (f - end0) / 12) }}>
          <div style={{ ...textStyle(92), maxWidth: 1000, lineHeight: 1.08 }}>{tr(lang, { ur: "Ek tasma bhi… aag ka.", en: "Even one strap… of fire." })}</div>
          <div style={{ ...textStyle(34, INKC.cream), WebkitTextStroke: `4px ${INKC.ink}`, marginTop: 18 }}>{tr(lang, { ur: "Sahih al-Bukhari 4234", en: "Sahih al-Bukhari 4234" })}</div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (real CC0 recordings, public/sfx/real)
const sfx = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const SFX: FilmVisuals["sfx"] = [
  sfx("desert-bed.mp3", 0, 0.18, B("s1-hook")),
  sfx("crowd-murmur.mp3", 0, 0.22, T.par()),
  sfx("fire-crackle.mp3", T.kuch(), 0.12, B("s1-hook")),
  sfx("birds.mp3", A("s2-khaibar"), 0.16, B("s2-khaibar")),
  sfx("cow.mp3", T.maal(), 0.3),
  sfx("goat.mp3", T.bata() + 10, 0.22),
  sfx("cloth.mp3", T.gaayab() - 2, 0.4),
  sfx("heartbeat.mp3", T.tasme2(), 0.18, B("s2-khaibar")),
  sfx("camel-bell.mp3", A("s3-teer"), 0.26, T.laga()),
  sfx("step-sand.mp3", A("s3-teer"), 0.2, T.laga()),
  sfx("bow-release.mp3", T.teer() - 10, 0.5),
  sfx("sand-thud.mp3", T.laga(), 0.6),
  sfx("camel.mp3", T.laga() + 4, 0.45),
  sfx("crowd-cheer.mp3", T.shahadat() - 6, 0.32, B("s3-teer")),
  sfx("crowd-gasps.mp3", T.nahi() + 2, 0.4),
  sfx("fire-crackle.mp3", T.aag() - 4, 0.42, B("s4-farmaya")),
  sfx("heartbeat-slow.mp3", A("s5-tasme"), 0.3, T.farmaya2()),
  sfx("fire-crackle.mp3", T.aag2() - 2, 0.25, T.aur() + 40),
  sfx("desert-bed.mp3", T.aur(), 0.14),
  { file: "sfx/chime.wav", at: T.aur() + 6, volume: 0.3 },
];

const beatsOf = (id: Sid) => Object.keys(L).filter((k) => k.startsWith(id + "#")).sort().map((k) => (L as Record<string, number>)[k]);
const scene = (id: Sid): SceneVisual => ({
  nominal: [A(id), B(id)],
  beats: beatsOf(id),
  world: (f) => <World f={f} />,
  render: (f) => <Picture f={f} />,
});

const inspect = (f: number, _ctx: SceneCtx): FrameInfo => ({
  shot: shotAt(f),
  closeUp: dipAt(f) > 0.5,
  actors: actorsAt(f).map((a) => ({ key: a.key, at: a.at, h: a.h, face: a.face })),
});

export const choriKiChadarVisuals: FilmVisuals = {
  scenes: Object.fromEntries(SIDS.map((id) => [id, scene(id)])),
  sfx: SFX,
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
  inspect,
};

/** For the frame check: which actors are Sahaba (must never show a face) and the view each gets at frame f. */
export const choriSahabaViews = (f: number) =>
  actorsAt(f)
    .filter((a) => a.key.startsWith("sahabi") || a.key.startsWith("guard") || a.key === "naujawan")
    .map((a) => ({ key: a.key, view: a.view }));
