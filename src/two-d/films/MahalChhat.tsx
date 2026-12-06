// Mahal Ki Chhat Par Oont (mahal-ki-chhat-par-oont): the famous story of Ibrahim bin Adham (rah), King of Balkh
// (Attar, Tazkiratul Auliya; Rumi, Masnavi), not a Hadith; closing point Sahih al-Bukhari 6416. Hybrid 3D, no ink
// (owner 2026-12-06: "normal style, no ink, detailing in scene, handle the visual like a big director").
// Four three.js worlds, our 2D puppets as cut-outs projected by the same camera:
//  - ROOF: the palace roof high over Balkh at midnight (Palace3D PalaceRoof + BalkhCity): dome, kiosks, parapet,
//    swinging lantern, silk awnings, city lights far below, snowy mountains, moon.
//  - KHWAB: the king's bedchamber (Palace3D Khwabgah): canopy bed, silk drapes, oil lamps that burn down through the
//    sleepless night, beams that shed dust when someone walks above, window to the moon (dawn at the end).
//  - DARBAR at dawn (Darbar3D): the empty court, doors open to gold light, the crown left on the throne.
//  - TOWN at dawn (NightTown): Balkh's street waking up; the king walks out in a plain wool robe.
// Islamic rules: the voice on the roof is unnamed (some tellings call him Khizr), so NOBODY is shown on the roof: no
// figure, shadow or footprint; only the empty roof, the lantern, the startled pigeons and the king's reactions. Its
// words are only quoted by the narrator. Ibrahim bin Adham is neither a Prophet nor a Companion: shown, dignified.
// Nothing depicts Allah: the question "where do you look for Allah" is answered only with the sky and the open road.
// Nominal frames = the Urdu voice (MahalChhatClock.ts) + Whisper word times (films/<id>/words-ur.json).

import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx, type SceneVisual } from "../film/types";
import { blink, VH, VW } from "../kit";
import { DustMotes } from "../library/Courtyard";
import { BASE_POSE, LOOKS, Musafir, type Look, type MusafirPose } from "../Musafir";
import { MusafirFront, type FrontPose } from "../FrontFace";
import { Blob, CameraRig, moveShot, PostFX, project, shotCamera, type Shot, type V3 } from "../../three-d/library/World3D";
import { NightClouds, NightLights, NightSky, Street, TownRows } from "../../three-d/library/NightTown";
import { DarbarHall, Spear3D } from "../../three-d/library/Darbar3D";
import { BED_AT, CROWN_ON_THRONE, Crown3D, Dome3D, Khwabgah, PalaceRoof, STAIR_DOOR } from "../../three-d/library/Palace3D";
import { L, R } from "./MahalChhatClock";
import WORDS from "../../../films/mahal-ki-chhat-par-oont/words-ur.json";

type Sid = keyof typeof R;
const SIDS = Object.keys(R) as Sid[];
const sidAt = (f: number): Sid => SIDS.find((k) => f >= R[k][0] && f < R[k][1]) ?? SIDS[SIDS.length - 1];
const A = (id: Sid) => R[id][0];
const B = (id: Sid) => R[id][1];
const LN = (id: Sid, i: number, d = 0) => (L[`${id}#${i}`] ?? A(id)) + d;
const LE = (id: Sid, i: number) => L[`${id}#${i + 1}`] ?? B(id);
const ck = (f: number, a: number, b: number) => Math.max(0, Math.min(1, (f - a) / Math.max(1, b - a)));
const io = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const sn = (f: number, p: number, ph = 0) => Math.sin(f / p + ph);
const inR = (f: number, r: readonly [number, number]) => f >= r[0] && f < r[1];

// ------------------------------------------------------------------ word frames (Urdu voice, Whisper)
const WD = WORDS as unknown as Record<string, [string, number][]>;
/** Frame of word k (0-based, Whisper's split) of line i of a scene; clamped to the line. */
const wd = (id: Sid, i: number, k: number) => {
  const ws = WD[`${id}#${i}`];
  if (!ws || !ws.length) return LN(id, i);
  return LN(id, i) + Math.round(ws[Math.min(k, ws.length - 1)][1] * 30);
};
const W = {
  balkh: wd("s1-hook", 0, 2),
  chhat: wd("s1-hook", 0, 5),
  koi: wd("s1-hook", 0, 7),
  resham: wd("s2-jaag", 0, 7),
  maalik: wd("s2-jaag", 0, 11),
  chaunk: wd("s2-jaag", 0, 12),
  kaun: LN("s2-jaag", 1),
  andhere: LN("s3-awaaz", 0),
  usi: wd("s3-awaaz", 0, 5),
  nadaan: LN("s4-nadaan", 0),
  aurTum: LN("s5-sawaal", 0),
  resham5: wd("s5-sawaal", 0, 2),
  allah5: wd("s5-sawaal", 0, 6),
  usRaat: LN("s6-raat", 0),
  sawaal: wd("s6-raat", 0, 7),
  goonj: wd("s6-raat", 0, 10),
  kuch: LN("s7-taj", 0),
  taj: wd("s7-taj", 0, 8),
  musafir7: wd("s7-taj", 0, 11),
  rasool: LN("s8-hadith", 0),
  duniya: wd("s8-hadith", 0, 6),
  jaise: wd("s8-hadith", 0, 10),
  aurAap: LN("s9-end", 0),
  follow: LN("s9-end", 1),
};

// ------------------------------------------------------------------ people
/** Ibrahim bin Adham as the young King of Balkh at night: cream silk night robe, gold sash, small white cap. */
const KING_NIGHT: Partial<Look> = {
  robe: "#efe2c4", robeShade: "#d4c29c", sash: "#c9962e", vest: "#7a1a2a", headwear: "cap", turban: "#fbf6ea", turbanShade: "#e2d8c0",
  beard: "#1e1610", beardLength: 0.9, skin: "#dca476", skinShade: "#bf8a5c", face: "long", nose: "small", eyes: 1.0, eyeShape: "almond", lid: 0.15, browStyle: "soft", brows: 1.15, iris: "#3a2614", build: 1.02, height: 1.04, age: 0.3,
};
/** The same man after he left: rough brown wool, off-white turban, patched shawl. */
const DERVISH: Partial<Look> = { ...KING_NIGHT, robe: "#7a5e44", robeShade: "#5e4632", sash: "#4a3a2a", vest: undefined, shawl: "#b8a888", headwear: "turban", turban: "#e8e0cc", turbanShade: "#c8bea6" };
const GUARD: Partial<Look> = { ...LOOKS.hammal, robe: "#7a2a22", robeShade: "#5e1f19", vest: "#3a3a40", turban: "#c9962e", turbanShade: "#a07a20", sash: "#1e1a1e" };
const TOWNS: Partial<Look>[] = [LOOKS.mazdoor, LOOKS.machhera, LOOKS.raahgir, LOOKS.bachcha, LOOKS.sakhi, LOOKS.buzurg];

type Place = "roof" | "khwab" | "darbar" | "town";
type Seg = { a: number; b: number; place: Place; s0: Shot; s1: Shot };
const sh = (pos: V3, at: V3, fov = 42): Shot => ({ pos, at, fov });

// ------------------------------------------------------------------ sets (meters)
const SEAT: V3 = [BED_AT[0] + 0.2, 0.95, BED_AT[2] + 0.9]; // the king sitting up on the bed
const DOOR_KING: V3 = [STAIR_DOOR[0] - 0.3, 0, STAIR_DOOR[2]]; // the king in the roof stair door
const GUARD_ROOF: V3[] = [
  [STAIR_DOOR[0] + 0.6, 0, STAIR_DOOR[2] + 1.3],
  [STAIR_DOOR[0] + 0.9, 0, STAIR_DOOR[2] - 1.1],
];
const DARBAR_GUARDS: V3[] = [
  [-3.4, 0, -24.2],
  [3.4, 0, -24.2],
];
/** He walks out of the empty court: from the fountain to the open doors (frames WALK7). */
const WALK7: [number, number] = [W.musafir7 - 30, B("s7-taj") + 10];
const walk7At = (f: number): V3 => {
  const k = ck(f, WALK7[0], WALK7[1]);
  return [0.1, 0, -6.5 + 13 * k];
};
/** The street: he walks toward the camera, the palace dome far behind him. */
const WALK8: [number, number] = [A("s8-hadith"), B("s9-end")];
const walk8At = (f: number): V3 => {
  const k = ck(f, WALK8[0], WALK8[1]);
  return [-0.4, 0, -16 + 11 * k];
};

// ------------------------------------------------------------------ shots
// 2D close-ups drawn over the blurred world
const SLEEP_CU: [number, number] = [W.maalik - 12, W.kaun - 2];
const STUN_CU: [number, number] = [A("s5-sawaal"), W.allah5 - 8];
const NIGHT_CU: [number, number] = [W.sawaal - 4, B("s6-raat")];
const END_CU: [number, number] = [A("s9-end"), B("s9-end") + 400];
const CUS = { SLEEP_CU, STUN_CU, NIGHT_CU, END_CU };
const isCU = (f: number) => Object.values(CUS).some((r) => inR(f, r));
/** Which world sits (blurred) behind a close-up. */
const cuPlace = (f: number): Place => (inR(f, SLEEP_CU) || inR(f, NIGHT_CU) ? "khwab" : inR(f, END_CU) ? "town" : "roof");

const SEGS: Seg[] = [
  // s1: dive from the clouds over Balkh down to the palace roof / creep low over the roof tiles toward the lantern
  { a: 0, b: W.chhat - 4, place: "roof", s0: sh([40, 70, 80], [0, 0, -10], 50), s1: sh([9, 7.5, 15], [-1, 1.5, -6], 46) },
  { a: W.chhat - 4, b: B("s1-hook"), place: "roof", s0: sh([1.2, 0.28, 4.6], [-3, 1.6, -9], 44), s1: sh([0.4, 0.32, 2.2], [-3, 1.7, -9], 42) },
  // s2: the bedchamber: from the trembling beams down to the silk bed / (sleeping face CU) / low angle: he sits up and shouts
  { a: A("s2-jaag"), b: SLEEP_CU[0], place: "khwab", s0: sh([1.8, 4.5, 1.6], [0.8, 5.0, -3.4], 50), s1: sh([2.2, 2.3, -0.6], [0.1, 0.9, -5.6], 46) },
  { a: SLEEP_CU[1], b: B("s2-jaag"), place: "khwab", s0: sh([0.9, 0.45, -2.2], [SEAT[0], 2.1, SEAT[2]], 46), s1: sh([0.6, 0.5, -2.7], [SEAT[0], 2.2, SEAT[2]], 44) },
  // s3: from the stair door across the empty, misty roof (nobody there): the calm voice comes out of the dark
  { a: A("s3-awaaz"), b: B("s3-awaaz"), place: "roof", s0: sh([6.0, 1.65, 1.6], [-4, 1.3, -11], 44), s1: sh([4.2, 1.55, 0.3], [-4, 1.3, -11], 40) },
  // s4: he stands in the stair door, mocking: low orbit around him, the dome behind
  { a: A("s4-nadaan"), b: B("s4-nadaan"), place: "roof", s0: sh([2.2, 0.7, 3.6], [DOOR_KING[0], 1.5, DOOR_KING[2]], 42), s1: sh([2.0, 0.75, -1.2], [DOOR_KING[0], 1.55, DOOR_KING[2]], 40) },
  // s5: (his laugh dies: stunned CU) / on "Allah" the camera cranes up from the tiny king to the moon over Balkh
  { a: STUN_CU[1], b: B("s5-sawaal"), place: "roof", s0: sh([3.8, 2.4, 0.4], [DOOR_KING[0], 0.9, DOOR_KING[2]], 46), s1: sh([-3, 30, 18], [-50, 90, -240], 54) },
  // s6: the sleepless night: wide from the dark corner, the king on the edge of the bed, lamps burning down / (CU)
  { a: A("s6-raat"), b: NIGHT_CU[0], place: "khwab", s0: sh([-3.6, 1.5, -0.6], [SEAT[0], 1.1, SEAT[2] - 0.4], 44), s1: sh([-2.9, 1.35, -1.7], [SEAT[0], 1.1, SEAT[2] - 0.4], 42) },
  // s7: the empty court at dawn: glide up the runner to the crown left on the throne / reverse: the crown in the
  //     foreground, a small figure in wool walking out into the gold light
  { a: A("s7-taj"), b: W.musafir7 - 30, place: "darbar", s0: sh([0, 1.7, -8], [0, 2.0, -28.7], 40), s1: sh([0, 2.4, -26.4], [0, 2.25, CROWN_ON_THRONE[2]], 24) },
  { a: W.musafir7 - 30, b: B("s7-taj"), place: "darbar", s0: sh([0.42, 2.58, -29.1], [0, 1.25, 6], 46), s1: sh([0.3, 2.55, -29.0], [0, 1.3, 6], 44) },
];
const TRACK8: [number, number] = [A("s8-hadith"), END_CU[0]];
const segAt = (f: number) => SEGS.find((s) => f >= s.a && f < s.b) ?? null;
const placeOf = (f: number): Place => {
  if (isCU(f)) return cuPlace(f);
  if (inR(f, TRACK8)) return "town";
  return segAt(f)?.place ?? "roof";
};
const shotAt = (f: number): Shot => {
  let m: Shot;
  if (inR(f, TRACK8)) {
    // ahead of him, walking backward, looking back down the street to the palace dome
    const p = walk8At(f);
    const k = ck(f, TRACK8[0], TRACK8[1]);
    m = { pos: [p[0] - 1.0 + 0.6 * k, 1.45 + 0.5 * k, p[2] + 3.6 + 1.6 * k], at: [p[0], 1.35, p[2] - 4], fov: 42 };
  } else if (isCU(f)) {
    const p = cuPlace(f);
    m = p === "khwab" ? sh([-1.5, 1.6, -1.5], [SEAT[0], 1.6, SEAT[2]], 40) : p === "town" ? sh([0, 1.6, -2], [0, 1.6, -20], 40) : sh([3.6, 1.6, 0.5], [DOOR_KING[0], 1.6, DOOR_KING[2]], 40);
  } else {
    const s = segAt(f) ?? SEGS[SEGS.length - 1];
    m = moveShot(f, s.a, s.b, s.s0, s.s1);
  }
  // breathing handheld drift; a jolt on the shout
  const jolt = inR(f, [W.kaun, W.kaun + 12]) ? 0.04 * (1 - ck(f, W.kaun, W.kaun + 12)) : 0;
  return { ...m, pos: [m.pos[0] + sn(f, 29) * 0.014 + sn(f, 1.6) * jolt, m.pos[1] + sn(f, 37) * 0.012 + sn(f, 1.3) * jolt, m.pos[2] + sn(f, 43) * 0.01] };
};
const CUTS = [...SEGS.map((s) => s.a), TRACK8[0], ...Object.values(CUS).map((r) => r[0]), ...Object.values(CUS).map((r) => r[1])]
  .filter((a, i, all) => a > 0 && all.indexOf(a) === i)
  .filter((a) => !SEGS.some((s) => s.b === a && SEGS.some((t) => t.a === a && t.place === s.place && (s.s1.pos.join() === t.s0.pos.join()))));

const focusAt = (f: number): [V3, number] => {
  if (isCU(f)) return [[0, 0, -60], 2];
  const p = placeOf(f);
  if (f < W.chhat - 4 || inR(f, [STUN_CU[1] + 20, B("s5-sawaal")])) return [[0, 0, -10], 60];
  if (p === "town") return [walk8At(f), 5];
  if (p === "darbar") return f < W.musafir7 - 30 ? [CROWN_ON_THRONE, 6] : [walk7At(f), 10];
  const s = shotAt(f);
  const d: V3 = [s.at[0] - s.pos[0], s.at[1] - s.pos[1], s.at[2] - s.pos[2]];
  const n = Math.hypot(...d);
  const k = Math.min(4.2, n) / n;
  return [[s.pos[0] + d[0] * k, s.pos[1] + d[1] * k, s.pos[2] + d[2] * k], p === "roof" ? 7 : 4];
};

// ------------------------------------------------------------------ actors
type Actor = { key: string; at: V3; h: number; face: V3; draw: (s: number, flip: boolean) => React.ReactNode };
const pose = (f: number, p: Partial<MusafirPose>, seed = 0): MusafirPose => ({ ...BASE_POSE, time: f / 30, eyeOpen: blink(f, seed), ...p });
const man = (look: Partial<Look>, p: MusafirPose, back = false) => (s: number, flip: boolean) => <Musafir x={0} y={0} scale={s / 370} flip={flip} look={look} pose={p} light="r" noShadow back={back} />;

const actorsAt = (f: number, ctx: SceneCtx): Actor[] => {
  const out: Actor[] = [];
  const bT = ctx.talk("badshah");
  const place = placeOf(f);
  const id = sidAt(f);
  if (place === "khwab") {
    if (f >= SLEEP_CU[1] - 2 && id === "s2-jaag") {
      // sat up, looking up at the ceiling, arm raised, shouting
      out.push({ key: "king", at: SEAT, h: 1.8, face: [0.3, 0, 1], draw: man(KING_NIGHT, pose(f, { kneel: 1, lean: -10, headTilt: -22, brow: 0.6, mouth: "open", talk: bT, armF: [118 + sn(f, 4) * 8, 50], armB: [40, 60], look: -0.6 }, 5)) });
    } else if (id === "s6-raat") {
      // sleepless: sitting on the edge of the bed, elbows on knees, then looking up at the window
      const up = ck(f, W.sawaal - 30, W.sawaal);
      out.push({ key: "king", at: SEAT, h: 1.8, face: [0.2, 0, 1], draw: man(KING_NIGHT, pose(f, { kneel: 1, lean: 22 - 18 * up, headTilt: 26 - 30 * up, brow: -0.6, mouth: "sad", armF: [70 - 20 * up, 110], armB: [60, 110], grip: true, look: 0.4 - 0.8 * up, eyeOpen: 1 }, 5)) });
    }
  } else if (place === "roof") {
    if (id === "s4-nadaan" || id === "s5-sawaal") {
      const laugh = id === "s4-nadaan";
      const stun = id === "s5-sawaal" ? ck(f, A("s5-sawaal"), A("s5-sawaal") + 30) : 0;
      const p: Partial<MusafirPose> = laugh
        ? { mouth: "smile", brow: -0.4, headTilt: -14 + sn(f, 3.2) * 7, lean: -10 + sn(f, 4) * 5, talk: bT, armF: [80 + sn(f, 5) * 25, 60], armB: [100 + sn(f, 7) * 10, 40] }
        : { mouth: stun > 0.5 ? "open" : "smile", brow: -0.4 + 1.2 * stun, headTilt: -10 + 4 * stun, lean: -6 + 12 * stun, armF: [80 - 60 * stun, 60 - 30 * stun], armB: [100 - 80 * stun, 40], look: -0.2 };
      out.push({ key: "king", at: DOOR_KING, h: 1.8, face: [-1, 0, -0.35], draw: man(KING_NIGHT, pose(f, p, 5)) });
      // two palace guards hurried up behind him with spears
      GUARD_ROOF.forEach((at, i) =>
        out.push({ key: `g${i}`, at, h: 1.85, face: [-1, 0, i ? 0.4 : -0.4], draw: man(GUARD, pose(f, { armF: [70, 90], armB: [20, 20], grip: true, brow: 0.5, lean: laugh ? 4 : -4, headTilt: -6, mouth: laugh ? "smile" : "open" }, 30 + i)) }),
      );
    }
  } else if (place === "darbar") {
    // two guards at the dais stare at the crown on the empty throne
    DARBAR_GUARDS.forEach((at, i) =>
      out.push({ key: `dg${i}`, at, h: 1.85, face: [-Math.sign(at[0]) * 0.6, 0, -1], draw: man(GUARD, pose(f, { armF: [60, 90], armB: [10, 20], grip: true, brow: 0.8, mouth: "open", headTilt: -8, lean: -4 }, 40 + i)) }),
    );
    if (f >= WALK7[0]) out.push({ key: "derv", at: walk7At(f), h: 1.8, face: [0, 0, 1], draw: man(DERVISH, pose(f, { walk: 1, step: f / 4.4, lean: 3, armF: [20, 30], armB: [15, 30] }, 5), true) });
  } else {
    // the street waking up at dawn
    const p = walk8At(f);
    out.push({ key: "derv", at: p, h: 1.8, face: [0.1, 0, 1], draw: man(DERVISH, pose(f, { walk: 1, step: f / 4.6, lean: 3, armF: [25 + sn(f, 9) * 4, 35], armB: [15, 30], brow: 0.3, mouth: "smile", headTilt: -3 }, 5)) });
    // shopkeeper sweeping, a boy running past, a water carrier, an old man by a door, two men talking
    out.push({ key: "t0", at: [2.4, 0, -9.5], h: 1.74, face: [-1, 0, 0.2], draw: man(TOWNS[0], pose(f, { lean: 20, armF: [60 + sn(f, 5) * 25, 80], armB: [40 + sn(f, 5) * 25, 80], grip: true, headTilt: 10 }, 60)) });
    const kb = ((f - TRACK8[0]) % 180) / 180;
    out.push({ key: "t1", at: [1.2 - 2.4 * kb, 0, -6 - 10 * kb], h: 1.25, face: [-0.2, 0, -1], draw: man(TOWNS[3], pose(f, { walk: 1, step: f / 2.6, lean: 10, armF: [60, 60], armB: [60, 60], mouth: "smile" }, 61)) });
    out.push({ key: "t2", at: [-2.2, 0, -18 + 6 * ck(f, TRACK8[0], TRACK8[1])], h: 1.72, face: [0, 0, 1], draw: man(TOWNS[1], pose(f, { walk: 1, step: f / 4, armF: [150, 30], armB: [10, 30], grip: true }, 62)) });
    out.push({ key: "t3", at: [-2.6, 0, -4.5], h: 1.68, face: [1, 0, 0.3], draw: man(TOWNS[5], pose(f, { kneel: 1, lean: 6, headTilt: 4, armF: [30, 60], armB: [20, 50], brow: 0.3 }, 63)) });
    out.push({ key: "t4", at: [2.3, 0, -20], h: 1.72, face: [-0.6, 0, 0.5], draw: man(TOWNS[2], pose(f, { armF: [50 + sn(f, 7) * 20, 70], armB: [20, 40], talk: 0.3 * Math.abs(sn(f, 2.3)) }, 64)) });
    out.push({ key: "t5", at: [1.5, 0, -21], h: 1.7, face: [0.6, 0, 0.4], draw: man(TOWNS[4], pose(f, { armF: [30, 60], armB: [20, 40], headTilt: 6, mouth: "smile" }, 65)) });
  }
  return out;
};

// ------------------------------------------------------------------ 3D worlds
/** Footstep thumps on the roof (s1 to the start of s3): 0..1 pulses. */
const STEP_FRAMES: number[] = [];
for (let fr = W.chhat - 10; fr < W.andhere + 20; fr += 21) STEP_FRAMES.push(fr);
const stepPulse = (f: number) => STEP_FRAMES.reduce((m, s) => Math.max(m, f >= s && f < s + 10 ? 1 - (f - s) / 10 : 0), 0);

const RoofWorld: React.FC<{ f: number; t: number }> = ({ f, t }) => {
  const door = f >= A("s3-awaaz") ? 0.6 + 0.4 * ck(f, A("s3-awaaz"), A("s4-nadaan")) : 0.15;
  const swing = 1 + 2.5 * stepPulse(f) + (inR(f, [STUN_CU[1], B("s5-sawaal")]) ? -0.8 : 0);
  return (
    <>
      <NightLights at={[0, 0, -4]} level={0.75} />
      <PalaceRoof t={t} door={door} swing={swing} />
    </>
  );
};

const KhwabWorld: React.FC<{ f: number; t: number }> = ({ f, t }) => {
  const night = ck(f, A("s6-raat"), B("s6-raat"));
  const lamps = f < A("s6-raat") ? 1 : 1 - 0.7 * night;
  const dawn = ck(f, W.goonj, B("s6-raat")) * 0.9;
  const shake = f < W.kaun + 20 ? 0.4 + 0.6 * stepPulse(f) : 0;
  const sleeping = f < W.chaunk + 6;
  return (
    <>
      <ambientLight intensity={0.25} color="#ffe0c0" />
      <hemisphereLight args={["#ffd8a8", "#2a1810", 0.35]} />
      <Khwabgah t={t} lamps={lamps} shake={shake} dawn={dawn} />
      {sleeping && (
        <group position={[BED_AT[0] + 0.25, 1.08, BED_AT[2] + 0.3]} rotation={[Math.PI / 2, 0, 0.08]}>
          <mesh castShadow>
            <capsuleGeometry args={[0.3, 1.3, 8, 16]} />
            <meshStandardMaterial color="#8a1a2a" roughness={0.45} />
          </mesh>
        </group>
      )}
    </>
  );
};

const DarbarWorld: React.FC<{ f: number; t: number }> = ({ f, t }) => {
  const glow = 0.55 + 0.1 * sn(f, 40);
  const crownGlow = 0.4 + 0.6 * ck(f, W.taj - 20, W.taj + 10);
  return (
    <>
      <hemisphereLight args={["#ffd8a8", "#3a2418", 0.5]} />
      <ambientLight intensity={0.22} color="#ffe0c0" />
      <directionalLight position={[0, 8, 30]} target-position={[0, 0, -20]} color="#ffc078" intensity={1.5} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} shadow-camera-far={80} />
      <DarbarHall t={t} door={1} doorGlow={glow} lamps={0.25} />
      <Crown3D at={CROWN_ON_THRONE} t={t} glow={crownGlow} />
      <pointLight position={[CROWN_ON_THRONE[0] + 0.6, CROWN_ON_THRONE[1] + 0.8, CROWN_ON_THRONE[2] + 1]} color="#ffd890" intensity={2.5 * crownGlow} distance={4} />
      {DARBAR_GUARDS.map((p, i) => (
        <Spear3D key={i} at={[p[0] + (p[0] > 0 ? -0.32 : 0.32), 0, p[2] + 0.05]} />
      ))}
    </>
  );
};

const TownWorld: React.FC<{ t: number }> = ({ t }) => (
  <>
    <NightLights at={[0, 0, -10]} dawn={0.92} level={1.1} />
    <Street />
    <TownRows t={t} />
    <Dome3D at={[0, 0, -64]} r={7} />
    <Dome3D at={[-9, 0, -60]} r={3} tiles={false} />
    <Dome3D at={[9, 0, -60]} r={3} tiles={false} />
  </>
);

const World: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  const t = f / 30;
  const shot = shotAt(f);
  const [focus, range] = focusAt(f);
  const actors = actorsAt(f, ctx);
  const place = placeOf(f);
  const warm = place === "darbar" || place === "town";
  const fog = place === "roof" ? (["#1a2240", 18, 220] as const) : place === "khwab" ? (["#140c08", 10, 40] as const) : place === "darbar" ? (["#4a2a18", 20, 80] as const) : (["#d8a888", 25, 160] as const);
  return (
    <>
      <fog attach="fog" args={[fog[0], fog[1], fog[2]]} />
      <NightSky dawn={warm ? 0.9 : 0} moon={warm ? [80, 30, -300] : [-50, 90, -240]} />
      <CameraRig shot={shot} />
      {!warm && <NightClouds t={t} />}
      {place === "roof" && <RoofWorld f={f} t={t} />}
      {place === "khwab" && <KhwabWorld f={f} t={t} />}
      {place === "darbar" && <DarbarWorld f={f} t={t} />}
      {place === "town" && <TownWorld t={t} />}
      {actors.map((a) => (
        <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.26} opacity={a.at[1] > 0.3 ? 0 : 0.32} />
      ))}
      <PostFX focus={focus} range={range} bloom={warm ? 0.6 : 0.75} saturation={warm ? 0.24 : 0.2} contrast={0.13} brightness={place === "khwab" ? 0.06 : 0.04} />
    </>
  );
};

// ------------------------------------------------------------------ 2D layer
const CutOuts: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  if (isCU(f)) return null;
  const cam = shotCamera(shotAt(f), VW, VH);
  const place = placeOf(f);
  const tone = place === "roof" ? "brightness(0.82) saturate(0.9) hue-rotate(-4deg)" : place === "khwab" ? "brightness(0.92) sepia(0.12)" : "brightness(1.02) sepia(0.1)";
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

/** Coloured light falling on a close-up from one side (lamp, moon, dawn). */
const SideLight: React.FC<{ f: number; color: string; side?: "l" | "r"; o?: number; id: string }> = ({ f, color, side = "l", o = 0.35, id }) => (
  <>
    <defs>
      <radialGradient id={`mc-${id}`} cx={side === "l" ? "0.05" : "0.95"} cy="0.6" r="0.9">
        <stop offset="0" stopColor={color} stopOpacity={o * (0.88 + 0.12 * sn(f, 2.3))} />
        <stop offset="1" stopColor={color} stopOpacity={0} />
      </radialGradient>
    </defs>
    <rect width={VW} height={VH} fill={`url(#mc-${id})`} style={{ mixBlendMode: "screen" }} />
  </>
);

const FaceCU: React.FC<{ f: number; a: number; b: number; look: Partial<Look>; p: Partial<FrontPose>; light?: "l" | "r"; warm?: string; seed?: number; push?: number; rot?: number; dx?: number; dy?: number; id: string }> = ({
  f,
  a,
  b,
  look,
  p,
  light = "l",
  warm = "#ffa850",
  seed = 5,
  push = 0.2,
  rot = 0,
  dx = 0,
  dy = 0,
  id,
}) => {
  const k = ck(f, a, b);
  const s = 1.7 + push * io(k);
  return (
    <>
      <g transform={`translate(${VW / 2 + dx + sn(f, 46) * 12} ${1560 + dy + sn(f, 53) * 6}) rotate(${rot})`}>
        <MusafirFront x={0} y={0} s={s} look={look} pose={{ t: f / 30, eyeOpen: blink(f, seed), ...p }} light={light} />
      </g>
      <SideLight f={f} color={warm} side={light} o={0.34} id={id} />
    </>
  );
};

/** A silk pillow under the sleeping head (drawn before the rotated face). */
const Pillow: React.FC<{ o: number }> = ({ o }) => (
  <g opacity={o}>
    <path d={`M -80 ${VH * 0.62} Q ${VW * 0.5} ${VH * 0.5} ${VW + 80} ${VH * 0.6} L ${VW + 80} ${VH + 40} L -80 ${VH + 40} Z`} fill="#c9962e" />
    <path d={`M -80 ${VH * 0.66} Q ${VW * 0.5} ${VH * 0.56} ${VW + 80} ${VH * 0.64}`} stroke="#f0d070" strokeWidth={10} fill="none" />
    <path d={`M -80 ${VH * 0.8} Q ${VW * 0.5} ${VH * 0.74} ${VW + 80} ${VH * 0.82} L ${VW + 80} ${VH + 40} L -80 ${VH + 40} Z`} fill="#8a1a2a" />
  </g>
);

/** Dust trickling from the beams on each footstep (bedchamber, s2). */
const DustFall: React.FC<{ f: number }> = ({ f }) => (
  <g style={{ mixBlendMode: "screen" }}>
    {STEP_FRAMES.map((s, i) =>
      Array.from({ length: 7 }, (_, j) => {
        const k = (f - s) / 50;
        if (k < 0 || k > 1) return null;
        const x = 260 + ((i * 173 + j * 97) % 600) + sn(f, 9, j) * 8;
        const y = 120 + k * k * 1500 + j * 30;
        return <circle key={`${i}-${j}`} cx={x} cy={y} r={2.5 + (j % 3)} fill="#f4e2c0" opacity={0.6 * (1 - k)} />;
      }),
    )}
  </g>
);

/** Pigeons bursting off the parapet when the footsteps start (s1). */
const Pigeons: React.FC<{ f: number; at: number }> = ({ f, at }) => {
  const k = (f - at) / 70;
  if (k < 0 || k > 1) return null;
  return (
    <g>
      {Array.from({ length: 9 }, (_, i) => {
        const x = 300 + i * 70 + k * (300 + i * 40);
        const y = 1050 - i * 20 - k * (900 + i * 60) + sn(f, 4, i) * 10;
        const w = sn(f, 1.3, i) * 26;
        return <path key={i} d={`M ${x - 30} ${y - w} Q ${x - 12} ${y - 8} ${x} ${y} Q ${x + 12} ${y - 8} ${x + 30} ${y - w}`} stroke="#d8dce8" strokeWidth={7} fill="none" opacity={1 - k * 0.6} />;
      })}
    </g>
  );
};

/** The question echoing: soft rings of the words fading out (s6). */
const Echo: React.FC<{ f: number; lang: Lang; a: number; b: number }> = ({ f, lang, a, b }) => {
  const k = ck(f, a, b);
  if (k <= 0 || k >= 1) return null;
  const txt = tr(lang, { ur: "Allah ko kahan dhoondh rahe ho?", en: "Where are you looking for Allah?" });
  return (
    <>
      {[0, 1].map((i) => {
        const e = (k * 2.2 - i * 0.35) % 1;
        if (e < 0) return null;
        return (
          <div key={i} style={{ position: "absolute", left: 0, right: 0, top: 520, textAlign: "center", fontFamily: "Inter, 'DejaVu Sans', sans-serif", fontWeight: 800, fontSize: 64, color: "#cfe0ff", opacity: 0.55 * Math.sin(Math.PI * e), transform: `scale(${0.85 + e * 0.5})`, filter: `blur(${e * 4}px)` }}>
            {txt}
          </div>
        );
      })}
    </>
  );
};

const Picture: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  const t = f / 30;
  const place = placeOf(f);
  const bT = ctx.talk("badshah");
  const low = !isCU(f) && shotAt(f).pos[1] < 0.8;
  return (
    <>
      <defs>
        <filter id="mc-blur">
          <feGaussianBlur stdDeviation={18} />
        </filter>
      </defs>
      <CutOuts f={f} ctx={ctx} />
      {isCU(f) && <rect width={VW} height={VH} fill="#0a0810" opacity={0.42} />}
      {inR(f, SLEEP_CU) &&
        (() => {
          // asleep on the pillow (face on its side), the eyes snap open on "chaunk", he rises upright
          const rise = io(ck(f, W.chaunk + 4, SLEEP_CU[1]));
          const open = f < W.chaunk ? 0 : 1;
          return (
            <>
              <Pillow o={1 - rise} />
              <FaceCU id="sl" f={f} a={SLEEP_CU[0]} b={SLEEP_CU[1]} look={KING_NIGHT} rot={-78 * (1 - rise)} dx={900 * (1 - rise)} dy={-480 * (1 - rise)} light="r" warm="#ffb060" push={0.1} p={{ eyeOpen: open, wide: open * 0.6, brow: open ? 0.7 : 0, lookY: open ? -0.6 : 0, lookX: 0.2, mouth: open ? "open" : "neutral", tilt: 0, turn: 0.1 }} />
            </>
          );
        })()}
      {inR(f, STUN_CU) && <FaceCU id="st" f={f} a={STUN_CU[0]} b={STUN_CU[1]} look={KING_NIGHT} light="l" warm="#8aa0ff" push={0.4} p={{ brow: 0.2 + 0.7 * ck(f, STUN_CU[0], STUN_CU[0] + 30), wide: 0.7 * ck(f, STUN_CU[0], STUN_CU[0] + 30), lookX: -0.3, lookY: -0.1, mouth: f < STUN_CU[0] + 12 ? "smile" : "open", talk: 0, tilt: 2, turn: -0.2 }} />}
      {inR(f, NIGHT_CU) && <FaceCU id="ni" f={f} a={NIGHT_CU[0]} b={NIGHT_CU[1]} look={KING_NIGHT} light="r" warm={f > W.goonj ? "#ffb878" : "#7a90ff"} push={0.3} p={{ brow: -0.5, lookX: 0.4, lookY: -0.3, mouth: "sad", tilt: 4 + sn(f, 40) * 2, turn: 0.2, eyeOpen: blink(f, 9) * 0.9 }} />}
      {inR(f, END_CU) && <FaceCU id="en" f={f} a={END_CU[0]} b={END_CU[1]} look={DERVISH} light="l" warm="#ffd090" push={0.18} p={{ brow: 0.3, lookX: 0.05, lookY: -0.05, mouth: "smile", tilt: 3 + sn(f, 40) * 2, turn: 0.05, talk: 0 }} />}
      {/* air: moonlit dust on the roof, lamp dust indoors, gold motes at dawn */}
      {!isCU(f) && (
        <g style={{ mixBlendMode: "screen" }}>
          <DustMotes t={t} x={0} y={200} w={VW} h={1500} n={place === "roof" ? 18 : 28} o={place === "roof" ? 0.25 : 0.4} />
        </g>
      )}
      {place === "khwab" && !isCU(f) && sidAt(f) === "s2-jaag" && <DustFall f={f} />}
      <Pigeons f={f} at={W.chhat} />
      {/* door light spilling from the stair hut and lamp flicker on the king in the door */}
      {place === "roof" && !isCU(f) && (sidAt(f) === "s4-nadaan" || sidAt(f) === "s5-sawaal") && <SideLight f={f} color="#ff9a40" side="r" o={0.22 + 0.06 * Math.abs(bT)} id="door" />}
      {/* the empty court: god rays from the open doors */}
      {place === "darbar" && <path d={`M ${VW * 0.3} ${VH * 0.25} L ${VW * 0.7} ${VH * 0.25} L ${VW * 1.1} ${VH} L ${VW * -0.1} ${VH} Z`} fill="#ffd890" opacity={0.1 + 0.03 * sn(f, 20)} style={{ mixBlendMode: "screen" }} />}
      {/* blurred foreground near the lens on low shots */}
      {low && (
        <g filter="url(#mc-blur)" opacity={0.55}>
          <path d={`M ${VW - 300 + sn(f, 40) * 10} ${VH} Q ${VW - 240} ${VH - 180} ${VW - 110} ${VH - 160} Q ${VW + 40} ${VH - 140} ${VW + 60} ${VH} Z`} fill={place === "khwab" ? "#8a1a2a" : "#3a3020"} />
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
const END = A("s9-end");
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const q0 = W.chhat;
  const q1 = B("s1-hook");
  const fo = W.follow;
  const pop = io(ck(f, fo, fo + 12));
  return (
    <AbsoluteFill>
      {f >= q0 && f < q1 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 250, opacity: interpolate(f, [q0, q0 + 8, q1 - 8, q1], [0, 1, 1, 0]) }}>
          <div style={textStyle(116)}>{tr(lang, { ur: "Chhat par kaun?", en: "Who's on the roof?" })}</div>
        </AbsoluteFill>
      )}
      <Echo f={f} lang={lang} a={W.sawaal} b={B("s6-raat")} />
      {f >= W.rasool + 20 && f < B("s8-hadith") && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 300, opacity: interpolate(f, [W.rasool + 20, W.rasool + 32, B("s8-hadith") - 10, B("s8-hadith")], [0, 1, 1, 0]) }}>
          <div style={{ ...textStyle(46, "#fff2d0"), WebkitTextStroke: "5px #1a1208" }}>Sahih al-Bukhari 6416</div>
        </AbsoluteFill>
      )}
      {f >= END && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 230, opacity: Math.min(1, (f - END) / 10) }}>
          <div style={{ ...textStyle(104), maxWidth: 960, lineHeight: 1.08 }}>{tr(lang, { ur: "Chhat par oont nahi milta.", en: "No camel is found on a roof." })}</div>
          <div style={{ ...textStyle(34, "#fff2d0"), WebkitTextStroke: "4px #1a1208", marginTop: 24, maxWidth: 900 }}>
            {tr(lang, { ur: "Ibrahim bin Adham (rah) ka mashhoor waqia · Bukhari 6416", en: "A famous story of Ibrahim bin Adham · Bukhari 6416" })}
          </div>
        </AbsoluteFill>
      )}
      {f >= fo && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 560 }}>
          <div style={{ transform: `scale(${0.6 + 0.4 * pop + 0.04 * Math.sin(f / 5)})`, opacity: pop, background: "#e0302a", color: "#fff", fontFamily: "Inter, 'DejaVu Sans', sans-serif", fontWeight: 900, fontSize: 64, padding: "18px 54px", borderRadius: 60, boxShadow: "0 10px 30px rgba(0,0,0,0.4)" }}>
            {tr(lang, { ur: "🔔 Follow karein", en: "🔔 Follow" })}
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (nominal frames, real CC0 recordings)
const s = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const SFX: FilmVisuals["sfx"] = [
  s("breeze.mp3", 0, 0.28, B("s1-hook")),
  s("owl.mp3", 8, 0.4),
  s("night-dogs.mp3", 30, 0.12, W.chhat + 40),
  s("boom.mp3", 0, 0.3),
  s("wings.mp3", W.chhat, 0.4),
  s("footsteps-roof.mp3", W.chhat - 12, 0.6, W.andhere + 20),
  s("heartbeat-slow.mp3", W.chhat, 0.25, W.kaun),
  s("crickets.mp3", A("s2-jaag"), 0.12, B("s3-awaaz")),
  s("fire-crackle.mp3", A("s2-jaag"), 0.1, B("s2-jaag")),
  s("gasp.mp3", W.chaunk - 2, 0.5),
  s("boom.mp3", W.kaun, 0.25),
  s("breeze.mp3", A("s3-awaaz"), 0.3, B("s5-sawaal")),
  s("heartbeat.mp3", W.usi, 0.22, B("s3-awaaz")),
  s("door.mp3", A("s4-nadaan") - 10, 0.35),
  s("heartbeat-slow.mp3", W.aurTum, 0.3, W.allah5),
  s("rumble.mp3", W.resham5, 0.3),
  s("boom.mp3", W.allah5, 0.3),
  s("crickets.mp3", A("s6-raat"), 0.14, B("s6-raat")),
  s("owl.mp3", A("s6-raat") + 30, 0.25),
  s("whisper.mp3", W.sawaal, 0.25, B("s6-raat")),
  s("birds.mp3", W.goonj, 0.18, B("s6-raat")),
  s("door.mp3", A("s7-taj") + 4, 0.3),
  s("birds.mp3", A("s7-taj"), 0.2, B("s9-end") + 120),
  s("magic-shimmer.mp3", W.taj - 10, 0.3),
  s("crown-clink.mp3", W.taj, 0.3),
  s("step-sand.mp3", W.musafir7 - 20, 0.3, B("s7-taj")),
  s("children-play.mp3", A("s8-hadith"), 0.12, B("s8-hadith")),
  s("breeze.mp3", A("s9-end"), 0.2, B("s9-end") + 120),
];

// ------------------------------------------------------------------ scenes
const scene = (id: Sid): SceneVisual => ({
  nominal: [A(id), B(id)],
  beats: [0, 1, 2, 3].map((i) => L[`${id}#${i}`]).filter((x): x is number => x !== undefined),
  world: (f, ctx) => <World f={f} ctx={ctx} />,
  render: (f, ctx) => <Picture f={f} ctx={ctx} />,
});

export const mahalChhatVisuals: FilmVisuals = {
  scenes: Object.fromEntries(SIDS.map((id) => [id, scene(id)])),
  sfx: SFX,
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
};
