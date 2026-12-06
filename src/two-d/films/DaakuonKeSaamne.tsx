// Daakuon Ke Saamne Bachcha (waqia: Bahjat-ul-Asrar; lesson: Sahih al-Bukhari 6094): hybrid 3D style (owner,
// 2026-12-06: "hybrid, bina ink aur blender ke, screen zinda aur objects se bhari"). Two three.js worlds, our 2D puppets
// as cut-outs projected by the same camera:
//  - CAMP: a caravan resting by its fire on the moonlit dunes near Hamadan (camels, cargo, tents, torches on poles).
//    Bandits come down the ridge on horses with torches; the chief sits on a chest by his own fire.
//  - JILAN: the mud house courtyard at night (diya, charpai): the mother sews forty dinars into the kurta.
// Structure: flash-forward + three tries (bandit 1, bandit 2, the chief ask the same question). Transition object:
// the sewn seam under the arm: the hook macro of the hidden coins comes back when the chief's men tear it open.
// Voice: narrator + the boy in ONE Gemini call per language (voice.oneCall); the narrator acts the mother, bandits and
// chief. Nominal frames = the Urdu voice (DaakuonKeSaamneClock.ts); `beats` anchor every line for English.
// Shots 3-5 s, soft dark dip on every cut, the camera always moves (owner 2026-12-04 transitions rule).
// Islamic rules: Shaikh Abdul Qadir Jilani is neither a Prophet nor a Companion, so he is shown (as a young man of
// about 18, as in the report). The robbery is fear and torches only, no weapon used, no blood. The Prophet's ﷺ words
// play over the dawn sky.

import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx, type SceneVisual } from "../film/types";
import { blink, VH, VW } from "../kit";
import { DustMotes } from "../library/Courtyard";
import { Camel } from "../library/Farm";
import { Horse, type HorseCoat } from "../library/Horse";
import { BASE_POSE, LOOKS, Musafir, type Look, type MusafirPose } from "../Musafir";
import { MusafirFront, type FrontPose } from "../FrontFace";
import { Blob, CameraRig, moveShot, PostFX, project, shotCamera, type Shot, type V3 } from "../../three-d/library/World3D";
import { Diya3D, NightClouds, NightLights, NightSky } from "../../three-d/library/NightTown";
import { Bundles3D, Charpai3D, Chest3D, MudHouse3D, Torch3D } from "../../three-d/library/Village3D";
import { Fire, Ground, Palm3D, Pot3D, Rocks, Smoke, Tent3D } from "../../three-d/QabeelaTest3D";
import { L, R } from "./DaakuonKeSaamneClock";

type Sid = keyof typeof R;
const SIDS = Object.keys(R) as Sid[];
const sidAt = (f: number): Sid => SIDS.find((k) => f >= R[k][0] && f < R[k][1]) ?? SIDS[SIDS.length - 1];
const A = (id: Sid) => R[id][0];
const B = (id: Sid) => R[id][1];
const Q = (id: Sid, q: number) => Math.round(A(id) + (B(id) - A(id)) * q);
const LN = (id: Sid, i: number, d = 0) => (L[`${id}#${i}`] ?? A(id)) + d;
const ck = (f: number, a: number, b: number) => Math.max(0, Math.min(1, (f - a) / Math.max(1, b - a)));
const io = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const sn = (f: number, p: number, ph = 0) => Math.sin(f / p + ph);

// ------------------------------------------------------------------ people
/** Abdul Qadir at ~18: slim, beardless, a plain cream kurta, small blue cap (child-like face, near adult height). */
const BOY: Partial<Look> = { ...LOOKS.ladka, robe: "#efe4cc", robeShade: "#d2c4a4", sash: "#2f6aa8", turban: "#2f6aa8", turbanShade: "#24548a", build: 0.84, height: 0.97, face: "long", eyes: 1.12 };
const MAA: Partial<Look> = { ...LOOKS.uwaisMaa, robe: "#3a5a6a", robeShade: "#2c4652", sash: "#2c4652", turban: "#e8e0d0", turbanShade: "#cfc6b4", age: 0.75, stoop: 6 };
const CHIEF: Partial<Look> = {
  robe: "#2a2a30", robeShade: "#1e1e24", sash: "#8a2a22", shawl: "#5a3a24", vest: "#4a2a1e", headwear: "turban", turban: "#1e1a1a", turbanShade: "#8a2a22",
  beard: "#1a1410", beardLength: 1.4, skin: "#b87a48", skinShade: "#9a6236", face: "square", nose: "hook", eyes: 0.95, brows: 1.5, browStyle: "angry", eyeShape: "heavy", lid: 0.25, build: 1.25, height: 1.06, age: 0.5,
};
const BANDITS: Partial<Look>[] = [
  { ...LOOKS.chor },
  { ...LOOKS.chor, robe: "#4a3a2a", robeShade: "#3a2c20", turban: "#3a2a20", turbanShade: "#24180f", sash: "#8a6a2a", beardLength: 0.9, face: "square", build: 1.1 },
  { ...LOOKS.chor, robe: "#3a4248", robeShade: "#2c3236", turban: "#5a1e1e", turbanShade: "#3e1414", sash: "#2a2a2a", beardLength: 1.1, beardStyle: undefined, nose: "big", build: 1.05 },
  { ...LOOKS.chor, robe: "#5a4a3a", robeShade: "#46382a", turban: "#2a2628", turbanShade: "#1a1718", sash: "#7a2a2a", beardLength: 0.6, face: "round" },
];
const TRAVELLERS: Partial<Look>[] = [LOOKS.kisan, LOOKS.raahgir, LOOKS.buzurg, LOOKS.khatoon, LOOKS.machhera, LOOKS.mazdoor];

// ------------------------------------------------------------------ sets (meters)
// CAMP (near Hamadan)
const BOY_AT: V3 = [1.2, 0, -2.2];
const FIRE_C: [number, number] = [-0.4, -4.6];
const CHIEF_AT: V3 = [5.2, 0.45, -9.4]; // seated on the chest
const CHEST: V3 = [5.2, 0, -9.5];
const FIRE_K: [number, number] = [3.7, -8.0];
const TORCH_POLES: V3[] = [
  [-3.6, 0, -1.2],
  [3.4, 0, -3.4],
  [6.8, 0, -7.6],
  [2.6, 0, -10.8],
  [7.8, 0, -11.2],
];
const TRAV_AT: V3[] = [
  [-1.8, 0, -2.8],
  [-2.8, 0, -5.4],
  [2.6, 0, -5.6],
  [-0.9, 0, -6.6],
  [-3.4, 0, -2.0],
  [0.2, 0, -0.6],
];
// JILAN (own world, own coordinates)
const HOUSE: V3 = [0, 0, -3.2];
const CHARPAI: V3 = [1.3, 0, 0.3];
const MAA_AT: V3 = [1.0, 0.42, 0.4];
const BOY_HOME: V3 = [2.75, 0, 0.75];
const DIYA: V3 = [2.05, 0.02, 0.05];

type Place = "camp" | "jilan";
const placeOf = (id: Sid): Place => (id === "s2-jilan" ? "jilan" : "camp");
/** 0 = night, rising to dawn at the end */
const dawnAt = (f: number) => (f < LN("s9-tauba", 2) ? 0 : f < A("s10-end") ? 0.3 * ck(f, LN("s9-tauba", 2), A("s10-end")) : 0.3 + 0.55 * ck(f, A("s10-end"), A("s10-end") + 120));

// ------------------------------------------------------------------ camera: per scene a list of moves [from, to, a, b]
type Seg = [number, number, Shot, Shot];
const sh = (pos: V3, at: V3, fov = 42): Shot => ({ pos, at, fov });
// close-ups and inserts drawn in 2D over the (blurred) world
const HOOK_CU: [number, number] = [0, 105];
const SEW_CU: [number, number] = [LN("s2-jilan", 1), LN("s2-jilan", 2)];
const MAA_CU: [number, number] = [LN("s2-jilan", 2), LN("s2-jilan", 3, -18)];
const BOY_CU1: [number, number] = [LN("s2-jilan", 3, -18), B("s2-jilan")];
const BOY_CU2: [number, number] = [LN("s4-pehla", 2, -10), LN("s4-pehla", 3, 40)];
const BOY_CU3: [number, number] = [LN("s6-sardar", 1), LN("s6-sardar", 2)];
const TEAR_CU: [number, number] = [LN("s6-sardar", 2), B("s6-sardar")];
const BOY_CU4: [number, number] = [LN("s7-kyun", 1), B("s7-kyun")];
const CHIEF_CU: [number, number] = [A("s8-aansoo"), LN("s8-aansoo", 1, 80)];
const HANDS_CU: [number, number] = [A("s9-tauba"), LN("s9-tauba", 1)];
const BOY_CU5: [number, number] = [LN("s10-end", 2), B("s10-end")];
const CUS = { HOOK_CU, SEW_CU, MAA_CU, BOY_CU1, BOY_CU2, BOY_CU3, TEAR_CU, BOY_CU4, CHIEF_CU, HANDS_CU, BOY_CU5 };
const inR = (f: number, r: [number, number]) => f >= r[0] && f < r[1];
const isCU = (f: number) => Object.values(CUS).some((r) => inR(f, r));

const SEGS: Seg[] = [
  // s1: (seam macro) / aerial: riders with torches pour down the ridge onto the camp / push-in on the boy
  [HOOK_CU[0], HOOK_CU[1], sh([0.6, 1.2, 3], [-0.4, 0.8, -4.6], 40), sh([0.5, 1.2, 2.6], [-0.4, 0.8, -4.6], 40)],
  [HOOK_CU[1], LN("s1-hook", 1), sh([9, 9.5, 12], [0, 0.5, -12], 46), sh([5.5, 5.2, 7.5], [0, 0.8, -8], 44)],
  [LN("s1-hook", 1), B("s1-hook"), sh([2.9, 1.55, 2.8], [1.2, 1.3, -2.2], 40), sh([2.1, 1.45, 0.4], [1.2, 1.35, -2.2], 36)],
  // s2 JILAN: crane down from the stars into the courtyard / dolly along the charpai / (sew macro, mother, boy)
  [A("s2-jilan"), Q("s2-jilan", 0.24), sh([7, 13, 17], [1, 0.6, -1.5], 50), sh([5.5, 3.4, 8.5], [1.2, 0.8, -0.6], 44)],
  [Q("s2-jilan", 0.24), SEW_CU[0], sh([4.6, 1.25, 3.9], [1.7, 0.75, 0.3], 40), sh([3.7, 1.1, 2.9], [1.5, 0.7, 0.35], 38)],
  [SEW_CU[0], B("s2-jilan"), sh([3.2, 1.0, 2.4], [0, 1.2, -3], 40), sh([3.0, 1.0, 2.1], [0, 1.2, -3], 40)],
  // s3: low tracking past the sleeping camp and its fire / ground-level: horses thunder past, people run
  [A("s3-hamla"), Q("s3-hamla", 0.5), sh([-7, 1.2, 3.5], [-1.5, 0.9, -5], 42), sh([-2.2, 1.2, 3.2], [1.5, 0.9, -6], 42)],
  [Q("s3-hamla", 0.5), B("s3-hamla"), sh([0.6, 0.5, 4.6], [0, 1.3, -6], 46), sh([0.2, 0.45, 3.4], [0, 1.4, -6], 48)],
  // s4: over the boy's shoulder, low, up at the rider who looms / (boy CU) / the bandit laughs and rides off (pan)
  [A("s4-pehla"), BOY_CU2[0], sh([-0.75, 1.5, -0.3], [3.3, 1.9, -3.5], 44), sh([-0.5, 1.45, -0.65], [3.3, 2.0, -3.5], 42)],
  [BOY_CU2[0], BOY_CU2[1], sh([3.0, 1.4, 0], [0, 1.5, -8], 40), sh([2.8, 1.4, -0.2], [0, 1.5, -8], 40)],
  [BOY_CU2[1], B("s4-pehla"), sh([4.6, 1.6, 1.6], [2.4, 1.4, -3.4], 42), sh([4.4, 1.7, 0.6], [6.4, 1.4, -8.6], 44)],
  // s5: two-shot from the side, bandit 2 and the boy / tracking as he walks the boy to the chief's fire
  [A("s5-doosra"), Q("s5-doosra", 0.52), sh([3.6, 1.4, 0.6], [1.8, 1.2, -2.6], 40), sh([3.3, 1.35, -0.1], [1.8, 1.2, -2.7], 38)],
  [Q("s5-doosra", 0.52), B("s5-doosra"), sh([-1.6, 1.5, -2.4], [1.7, 1.2, -3.1], 42), sh([0.4, 1.5, -6.2], [3.7, 1.2, -6.8], 42)],
  // s6: low angle on the chief on his chest by the fire / (boy CU, tear macro)
  [A("s6-sardar"), BOY_CU3[0], sh([3.6, 0.55, -4.6], [5.0, 1.5, -9.4], 46), sh([3.9, 0.5, -5.2], [5.0, 1.6, -9.4], 44)],
  [BOY_CU3[0], B("s6-sardar"), sh([4.0, 1.4, -6.4], [6, 1.5, -12], 40), sh([4.1, 1.4, -6.6], [6, 1.5, -12], 40)],
  // s7: over the boy's shoulder to the puzzled chief / (boy CU)
  [A("s7-kyun"), BOY_CU4[0], sh([3.0, 1.6, -4.8], [5.2, 1.2, -9.4], 40), sh([3.25, 1.6, -5.1], [5.2, 1.2, -9.4], 37)],
  [BOY_CU4[0], B("s7-kyun"), sh([4.6, 1.4, -6.2], [2, 1.5, -12], 40), sh([4.5, 1.4, -6.4], [2, 1.5, -12], 40)],
  // s8: (chief CU) / low orbit: the chief on his knees before the boy, his men lower their torches
  [A("s8-aansoo"), CHIEF_CU[1], sh([4.2, 1.4, -6.0], [3, 1.5, -2], 40), sh([4.2, 1.4, -6.2], [3, 1.5, -2], 40)],
  [CHIEF_CU[1], B("s8-aansoo"), sh([7.4, 0.8, -6.2], [4.4, 1.0, -8.4], 42), sh([5.0, 0.8, -5.2], [4.4, 1.0, -8.4], 42)],
  // s9: (hands insert) / crane up over the kneeling bandits / tracking: the loot goes back, first light
  [A("s9-tauba"), HANDS_CU[1], sh([4.2, 1.4, -6.0], [3, 1.5, -2], 40), sh([4.2, 1.4, -6.2], [3, 1.5, -2], 40)],
  [HANDS_CU[1], LN("s9-tauba", 2), sh([4.6, 2.0, -4.2], [4.4, 0.6, -8.4], 46), sh([4.2, 10.5, -4.6], [4.4, 0, -8.6], 52)],
  [LN("s9-tauba", 2), B("s9-tauba"), sh([-3.4, 1.5, 1.6], [-1, 1.0, -4], 42), sh([0.6, 1.5, 2.0], [1.4, 1.0, -4.4], 42)],
  // s10: dawn: behind the boy walking on with the caravan / crane to the dawn sky / (boy CU, end line, question)
  [A("s10-end"), LN("s10-end", 1), sh([1.6, 1.7, 4.0], [0.6, 1.2, -14], 42), sh([1.3, 1.6, 0.2], [0.6, 1.3, -16], 42)],
  [LN("s10-end", 1), BOY_CU5[0], sh([1.2, 1.4, -1.0], [0.4, 2.4, -30], 44), sh([1.2, 1.2, -1.4], [0.6, 30, -60], 54)],
  [BOY_CU5[0], B("s10-end"), sh([1.4, 1.4, -2.0], [-2, 1.6, -30], 40), sh([1.3, 1.4, -2.3], [-2, 1.6, -30], 40)],
];
const segAt = (f: number) => SEGS.find(([a, b]) => f >= a && f < b) ?? SEGS[SEGS.length - 1];
const shotAt = (f: number): Shot => {
  const s = segAt(f);
  const m = moveShot(f, s[0], s[1], s[2], s[3]);
  // a living hand-held drift on every shot
  return { ...m, pos: [m.pos[0] + sn(f, 29) * 0.014, m.pos[1] + sn(f, 37) * 0.012, m.pos[2] + sn(f, 43) * 0.01] };
};
const CUTS = SEGS.map((s) => s[0]).filter((a) => a > 0);

const focusAt = (f: number): [V3, number] => {
  const id = sidAt(f);
  if (isCU(f)) return [[0, 0, -40], 2];
  const s = shotAt(f);
  if (id === "s2-jilan") return [[1.6, 0.8, 0.4], 6];
  if (f < LN("s1-hook", 1) || id === "s3-hamla") return [[0, 1, -8], 14];
  if (id === "s9-tauba" && f < LN("s9-tauba", 2)) return [[4.4, 0.6, -8.4], 12];
  if (id === "s10-end") return [[0.6, 1, -6], 14];
  return [[s.at[0] * 0.5 + 2.2 * 0.5, 1, s.at[2] * 0.5 - 5 * 0.5], 7];
};

// ------------------------------------------------------------------ actors
type Actor = { key: string; at: V3; h: number; face: V3; draw: (s: number, flip: boolean) => React.ReactNode };
const pose = (f: number, p: Partial<MusafirPose>, seed = 0): MusafirPose => ({ ...BASE_POSE, time: f / 30, eyeOpen: blink(f, seed), ...p });
const man = (look: Partial<Look>, p: MusafirPose, back = false) => (s: number, flip: boolean) => <Musafir x={0} y={0} scale={s / 370} flip={flip} look={look} pose={p} light="r" noShadow back={back} />;
const camel = (f: number, walk: number, seed: number) => (s: number, flip: boolean) => <Camel x={0} y={0} t={f / 30 + seed} s={s / 480} flip={flip} walk={walk} />;
/** A rider: the horse cut-out with a kneeling Musafir on the saddle (the cloth hides the folded legs). */
const rider =
  (f: number, look: Partial<Look>, coat: HorseCoat, gait: number, p: Partial<MusafirPose>, seed: number, cloth = "#7a1e22", rear = 0) =>
  (s: number, flip: boolean) => (
    <Horse x={0} y={0} t={f / 30} s={s / 460} flip={flip} gait={gait} coat={coat} cloth={cloth} rear={rear} seed={seed} rider={<Musafir x={0} y={0} scale={0.86} look={look} pose={pose(f, { kneel: 1, lean: 6 + gait * 10, armF: [70, 50], armB: [40, 60], grip: true, ...p }, seed)} light="r" noShadow />} />
  );
const fear = (f: number, i: number): Partial<MusafirPose> => ({ mouth: "open", brow: 0.9, lean: -10 + sn(f, 5, i) * 4, headTilt: -8 + sn(f, 7, i) * 5, armF: [110 + sn(f, 4, i) * 15, 30], armB: [80, 40] });
const sleepy = (f: number, i: number): Partial<MusafirPose> => ({ kneel: 1, lean: 14, headTilt: 18, eyeOpen: 0.15, armF: [30, 60], armB: [20, 50], mouth: "neutral", look: sn(f, 60, i) * 0.2 });
const laugh = (f: number, i: number): Partial<MusafirPose> => ({ mouth: "smile", brow: 0.6, headTilt: -10 + sn(f, 4, i) * 7, lean: -6 + sn(f, 5, i) * 4, talk: 0.4 + 0.3 * Math.abs(sn(f, 3, i)) });

/** where rider i is at frame f while they pour down the ridge into the camp (s1 aerial, s3 attack) */
const RIDERS = [
  { x: -3.5, coat: "black" as HorseCoat, look: BANDITS[0], cloth: "#7a1e22" },
  { x: 0.6, coat: "bay" as HorseCoat, look: BANDITS[1], cloth: "#2a3a5a" },
  { x: 4.2, coat: "grey" as HorseCoat, look: BANDITS[2], cloth: "#5a2a1a" },
  { x: -6.5, coat: "chestnut" as HorseCoat, look: BANDITS[3], cloth: "#3a2a2a" },
  { x: 7.4, coat: "bay" as HorseCoat, look: BANDITS[0], cloth: "#6a4a1a" },
];
const riderAt = (i: number, f: number, f0: number, f1: number): V3 => {
  const k = ck(f, f0 + i * 6, f1);
  const r = RIDERS[i];
  return [r.x + Math.sin(k * 3 + i) * 0.8, 0, -30 + 24 * k + (i % 2) * 2];
};
// the rider of s4 (bandit 1) and bandit 2 on foot
const R1_STOP: V3 = [2.7, 0, -3.6];
const B2_AT: V3 = [2.4, 0, -3.0];

const travellers = (f: number, out: Actor[], mode: "sleep" | "fear" | "calm" | "glad") => {
  TRAV_AT.forEach((at, i) => {
    const look = TRAVELLERS[i];
    const p = mode === "sleep" ? sleepy(f, i) : mode === "fear" ? fear(f, i) : mode === "glad" ? { mouth: "smile" as const, brow: 0.5, armF: [60 + sn(f, 9, i) * 20, 30] as [number, number], lean: 4 } : { brow: 0.3, armF: [20, 40] as [number, number], lean: 8, headTilt: 10 };
    out.push({ key: `tr${i}`, at, h: i === 3 ? 1.6 : 1.72, face: [at[0] > 0 ? -1 : 1, 0, 0.3], draw: man(look, pose(f, p, i * 5)) });
  });
};
const camels = (f: number, out: Actor[], walk = 0, dz = 0) => {
  const spots: [V3, V3][] = [
    [[-5.4, 0, -7.4], [1, 0, 0.2]],
    [[-6.8, 0, -4.0], [1, 0, -0.4]],
    [[4.6, 0, -1.4], [-1, 0, -0.2]],
  ];
  spots.forEach(([at, face], i) => out.push({ key: `cm${i}`, at: [at[0], 0, at[2] + dz], h: 2.15, face, draw: camel(f, walk, i * 3) }));
};
const chiefMen = (f: number, out: Actor[], mood: "hard" | "laugh" | "still" | "kneel") => {
  const spots: V3[] = [
    [6.9, 0, -8.6],
    [3.3, 0, -10.2],
    [6.6, 0, -10.6],
    [6.2, 0, -7.2],
  ];
  spots.forEach((at, i) => {
    const p: Partial<MusafirPose> =
      mood === "kneel"
        ? { kneel: 1, lean: 22, headTilt: 22, brow: 0.7, armF: [30, 70], armB: [20, 60], mouth: "sad" }
        : mood === "laugh"
          ? laugh(f, i)
          : mood === "still"
            ? { brow: 0.6, mouth: "neutral", armF: [20, 40], lean: 4, headTilt: 6 }
            : { brow: -0.4, armF: [40 + sn(f, 11, i) * 8, 70], armB: [30, 60], lean: -2, grip: true };
    out.push({ key: `cmn${i}`, at, h: 1.76, face: [CHIEF_AT[0] - at[0] > 0 ? 1 : -1, 0, 0.2], draw: man(BANDITS[i], pose(f, p, 20 + i * 3)) });
  });
};

const actorsAt = (f: number, ctx: SceneCtx): Actor[] => {
  const id = sidAt(f);
  const out: Actor[] = [];
  const push = (key: string, look: Partial<Look>, at: V3, face: V3, p: MusafirPose, h = 1.74, back = false) => out.push({ key, at, h, face, draw: man(look, p, back) });
  const boyTalk = ctx.talk("ladka");
  const nTalk = ctx.talk("narrator");
  const boyStand = (p: Partial<MusafirPose> = {}) => push("boy", BOY, BOY_AT, [1, 0, -0.5], pose(f, { armF: [20, 120], armB: [15, 30], grip: true, brow: 0.4, lean: -2, talk: boyTalk, ...p }, 3), 1.7);
  switch (id) {
    case "s1-hook": {
      if (f < LN("s1-hook", 1)) {
        RIDERS.forEach((r, i) => out.push({ key: `rd${i}`, at: riderAt(i, f, HOOK_CU[1] - 20, LN("s1-hook", 1) + 30), h: 2.35, face: [0.15, 0, 1], draw: rider(f, r.look, r.coat, 1, { armF: [150, 10] }, i * 2, r.cloth) }));
        travellers(f, out, f < HOOK_CU[1] + 40 ? "sleep" : "fear");
        camels(f, out);
        boyStand({ mouth: "open", brow: 0.9 });
      } else {
        travellers(f, out, "fear");
        camels(f, out);
        boyStand({ mouth: "neutral", brow: 0.8, look: sn(f, 18) * 0.5, lean: -4 });
        out.push({ key: "rdA", at: [3.2 + 0.6 * sn(f, 20), 0, -5.4], h: 2.35, face: [-1, 0, 0.6], draw: rider(f, BANDITS[2], "grey", 0.6, { armF: [150, 10] }, 4, "#5a2a1a") });
      }
      break;
    }
    case "s2-jilan": {
      const k = ck(f, A(id), SEW_CU[0]);
      const sewArm = 50 + 30 * Math.abs(sn(f, 6));
      push("maa", MAA, MAA_AT, [1, 0, 0.3], pose(f, { kneel: 1, lean: 16, headTilt: 14, brow: 0.3, armF: [sewArm, 70], armB: [40, 80], grip: true, look: 0.4, talk: nTalk * 0.6 }, 11), 1.56);
      // the boy packs his bundle by the door, then sits by his mother
      if (k < 0.55) push("boy", BOY, [3.6 - 1.2 * io(ck(k, 0, 0.55)), 0, 1.6 - 0.8 * io(ck(k, 0, 0.55))], [-1, 0, -0.3], pose(f, { walk: k < 0.5 ? 1 : 0, step: f / 3.8, armF: [70, 80], grip: true }, 3), 1.7);
      else push("boy", BOY, BOY_HOME, [-1, 0, -0.3], pose(f, { kneel: 1, lean: 10, headTilt: 8, brow: 0.4, mouth: "smile", armF: [30, 40], armB: [20, 40], talk: boyTalk }, 3), 1.7);
      break;
    }
    case "s3-hamla": {
      const half = Q(id, 0.5);
      RIDERS.forEach((r, i) => {
        const dir = i % 2 ? 1 : -1;
        const at = f < half ? riderAt(i, f, A(id) + 30, half + 60) : ([dir * (-7 + (((f - half) * (0.11 + i * 0.01) + i * 3.1) % 14)), 0, -3.6 - i * 0.9] as V3);
        out.push({ key: `rd${i}`, at, h: 2.35, face: f < half ? [0.1, 0, 1] : [dir, 0, 0.2], draw: rider(f, r.look, r.coat, 1, { armF: [150, 10], mouth: "open" }, i * 2, r.cloth) });
      });
      travellers(f, out, f < half ? "sleep" : "fear");
      camels(f, out);
      if (f >= half) boyStand({ mouth: "open", brow: 0.9, lean: -8, armF: [20, 130] });
      break;
    }
    case "s4-pehla": {
      const ots = f < BOY_CU2[0];
      const leave = ck(f, LN("s4-pehla", 3, 20), B(id));
      const arrive = ck(f, A(id), A(id) + 40);
      const at: V3 = leave > 0 ? [R1_STOP[0] + 4.2 * io(leave), 0, R1_STOP[2] - 5.4 * io(leave)] : [R1_STOP[0] + 2.4 * (1 - io(arrive)), 0, R1_STOP[2] - 3 * (1 - io(arrive))];
      const laughing = f > LN("s4-pehla", 3) && leave < 0.4;
      out.push({ key: "r1", at, h: 2.35, face: leave > 0 ? [1, 0, -1] : [-1, 0, 0.5], draw: rider(f, BANDITS[0], "black", leave > 0 ? 0.9 : arrive < 1 ? 0.6 : 0, laughing ? laugh(f, 0) : { brow: -0.5, armF: [90, 20], headTilt: 10, talk: f < LN("s4-pehla", 2) && f > LN("s4-pehla", 1) ? nTalk : 0 }, 1, "#7a1e22", arrive < 1 ? 0.3 * Math.sin(Math.PI * arrive) : 0) });
      if (ots) push("boy", BOY, BOY_AT, [1, 0, -0.5], pose(f, { armF: [20, 120], armB: [15, 30], grip: true, lean: -4, headTilt: -10 }, 3), 1.7, true);
      else boyStand({ brow: 0.6, look: -0.3 });
      travellers(f, out, "fear");
      camels(f, out);
      break;
    }
    case "s5-doosra": {
      const walk = ck(f, Q(id, 0.52), B(id));
      const bAt: V3 = [B2_AT[0] + 2.2 * walk, 0, B2_AT[2] - 4.4 * walk];
      const kAt: V3 = [BOY_AT[0] + 2.4 * walk, 0, BOY_AT[2] - 4.4 * walk];
      push("b2", BANDITS[1], bAt, walk > 0 ? [0.5, 0, -1] : [-1, 0, 0.6], pose(f, walk > 0 ? { walk: 1, step: f / 3.6, armF: [80, 10], grip: true } : { brow: -0.6, armF: [70 + sn(f, 6) * 8, 30], talk: nTalk * 0.5, headTilt: 8 }, 7), 1.8);
      push("boy", BOY, kAt, walk > 0 ? [0.5, 0, -1] : [1, 0, -0.5], pose(f, walk > 0 ? { walk: 1, step: f / 3.6, armF: [20, 120], grip: true, brow: 0.5 } : { armF: [20, 120], grip: true, brow: 0.5, talk: boyTalk }, 3), 1.7);
      chiefMen(f, out, "hard");
      travellers(f, out, "fear");
      camels(f, out);
      break;
    }
    case "s6-sardar":
    case "s7-kyun": {
      const puzzled = id === "s7-kyun";
      push("chief", CHIEF, CHIEF_AT, [-1, 0, 0.6], pose(f, { kneel: 1, lean: puzzled ? 16 : 4, headTilt: puzzled ? 12 : -4, brow: puzzled ? 0.4 : -0.7, armF: puzzled ? [60, 50] : [40, 80], armB: [30, 70], grip: !puzzled, talk: nTalk * 0.8 }, 9), 1.82);
      push("boy", BOY, [4.0, 0, -7.0], [1, 0, -0.8], pose(f, { armF: [20, 120], grip: true, brow: 0.5, talk: boyTalk, lean: 2 }, 3), 1.7, true);
      push("b2", BANDITS[1], [2.7, 0, -8.0], [1, 0, -0.3], pose(f, { armF: [60, 20], grip: true, brow: -0.4 }, 7), 1.8);
      chiefMen(f, out, puzzled ? "still" : "hard");
      break;
    }
    case "s8-aansoo":
    case "s9-tauba": {
      const back = id === "s9-tauba" && f >= LN("s9-tauba", 2);
      if (!back) {
        const kn = id === "s9-tauba" ? 1 : ck(f, CHIEF_CU[1], CHIEF_CU[1] + 25);
        push("chief", CHIEF, [4.6, 0, -8.4 + 0.3 * kn], [-1, 0, 1], pose(f, { kneel: kn > 0.3 ? 1 : 0, lean: 10 + 18 * kn, headTilt: 10 + 16 * kn, brow: 0.8, mouth: "sad", eyeOpen: 0.4, armF: [40 + 40 * kn, 40], armB: [30, 60] }, 9), 1.82);
        push("boy", BOY, [3.7, 0, -7.4], [1, 0, -0.6], pose(f, { armF: [50 + 20 * kn, 30], armB: [15, 30], brow: 0.5, headTilt: 12, mouth: "neutral" }, 3), 1.7);
        chiefMen(f, out, id === "s9-tauba" || kn > 0.5 ? "kneel" : "still");
      } else {
        // the loot goes back to the caravan at first light
        const k = ck(f, LN("s9-tauba", 2), B(id));
        BANDITS.forEach((lk, i) => push(`gb${i}`, lk, [3.8 - 3.4 * k - i * 0.7, 0, -6.4 + i * 0.9], [-1, 0, 0.3], pose(f, { walk: 1, step: f / 4 + i, armF: [80, 70], armB: [70, 70], grip: true, brow: 0.5, headTilt: 10 }, 30 + i)));
        travellers(f, out, "glad");
        camels(f, out);
        boyStand({ mouth: "smile", brow: 0.4, grip: false, armF: [20, 30] });
      }
      break;
    }
    case "s10-end": {
      const k = ck(f, A(id), LN("s10-end", 1) + 60);
      push("boy", BOY, [0.8, 0, -1.6 - 7 * k], [0, 0, -1], pose(f, { walk: 1, step: f / 3.8, lean: 4, armF: [30, 30], armB: [20, 30] }, 3), 1.7, true);
      out.push({ key: "cmW", at: [-0.6, 0, -3.4 - 7 * k], h: 2.15, face: [0.1, 0, -1], draw: camel(f, 1, 1) });
      out.push({ key: "cmW2", at: [-1.6, 0, -6.4 - 7 * k], h: 2.15, face: [0.1, 0, -1], draw: camel(f, 1, 2) });
      [0, 1, 2].forEach((i) => push(`tw${i}`, TRAVELLERS[i], [-1.0 + i * 1.3, 0, -4.6 - i * 1.5 - 7 * k], [0, 0, -1], pose(f, { walk: 1, step: f / 3.9 + i, lean: 4 }, 40 + i), 1.72, true));
      break;
    }
  }
  return out;
};

// ------------------------------------------------------------------ 3D worlds
const CampSet: React.FC<{ f: number; t: number }> = ({ f, t }) => {
  const id = sidAt(f);
  const fireUp = id === "s1-hook" || id === "s3-hamla" ? 1 : 0.8;
  return (
    <>
      <Ground />
      <Rocks />
      <Tent3D x={-8.5} z={-11} w={6} d={4} h={2.3} rot={0.3} t={t} />
      <Tent3D x={10} z={-15} w={6.5} d={4} h={2.2} rot={-0.4} tone="brown" t={t + 2} />
      <Tent3D x={-2} z={-16} w={5.5} d={3.6} h={2.1} rot={0.1} tone="brown" t={t + 3} />
      <Fire x={FIRE_C[0]} z={FIRE_C[1]} t={t * fireUp} />
      <Smoke x={FIRE_C[0]} z={FIRE_C[1]} t={t} />
      <Fire x={FIRE_K[0]} z={FIRE_K[1]} t={t + 1.3} />
      <Smoke x={FIRE_K[0]} z={FIRE_K[1]} t={t + 2} />
      <Chest3D at={CHEST} rot={-0.4} open={f >= LN("s6-sardar", 2) ? 1 : 0.2} />
      {TORCH_POLES.map((p, i) => (
        <Torch3D key={i} pos={p} t={t} seed={i * 1.7} light={id === "s8-aansoo" || id === "s9-tauba" ? 3 : 4} />
      ))}
      <Bundles3D at={[-2.2, 0, -7.2]} rot={0.4} tone={0} />
      <Bundles3D at={[1.6, 0, -6.8]} rot={-0.8} tone={1} />
      <Bundles3D at={[-4.6, 0, -1.6]} rot={1.2} tone={2} />
      <Bundles3D at={[6.4, 0, -10.2]} rot={-0.2} tone={3} />
      <Bundles3D at={[4.1, 0, -10.4]} rot={0.9} tone={1} />
      <Pot3D x={-1.4} z={-3.6} s={0.8} />
      <Pot3D x={0.8} z={-4.1} s={0.6} />
      <Pot3D x={-6.0} z={-2.2} s={1.0} />
      <Palm3D x={-12} z={-6} s={1.1} lean={0.5} t={t} />
      <Palm3D x={12} z={-8} s={1.0} lean={-0.4} t={t + 1} />
      <Palm3D x={-9} z={-19} s={1.2} lean={0.3} t={t + 2} />
      {/* torches carried by the riders (3D light that moves with them) */}
      {(id === "s1-hook" && f >= HOOK_CU[1] && f < LN("s1-hook", 1)) || id === "s3-hamla"
        ? RIDERS.map((_, i) => {
            const at = id === "s1-hook" ? riderAt(i, f, HOOK_CU[1] - 20, LN("s1-hook", 1) + 30) : f < Q("s3-hamla", 0.5) ? riderAt(i, f, A("s3-hamla") + 30, Q("s3-hamla", 0.5) + 60) : null;
            return at ? <Torch3D key={`rt${i}`} pos={[at[0] + 0.4, 1.7, at[2]]} h={0.9} t={t} seed={i} light={3} /> : null;
          })
        : null}
    </>
  );
};

const JilanSet: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Ground />
    <MudHouse3D at={HOUSE} t={t} lit={1} />
    <MudHouse3D at={[-7, 0, -6]} t={t + 1} lit={0.5} />
    <MudHouse3D at={[7.5, 0, -7]} t={t + 2} lit={0.3} />
    <Charpai3D at={CHARPAI} />
    <Diya3D pos={DIYA} flame={1} t={t} light={2.6} />
    <Bundles3D at={[3.3, 0, 1.7]} rot={0.6} tone={1} />
    <Pot3D x={-1.8} z={-0.8} s={1.1} />
    <Pot3D x={-1.3} z={-0.5} s={0.8} />
    <Pot3D x={3.6} z={-1.0} s={0.9} />
    <Palm3D x={-4.5} z={-3} s={1.0} lean={0.4} t={t} />
    <Palm3D x={5.5} z={-3.5} s={0.9} lean={-0.5} t={t + 1} />
    <Palm3D x={-9} z={-9} s={1.2} lean={0.3} t={t + 2} />
  </>
);

const World: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  const t = f / 30;
  const id = sidAt(f);
  const shot = shotAt(f);
  const [focus, range] = focusAt(f);
  const dawn = dawnAt(f);
  const at: V3 = [shot.at[0], 0, Math.max(-20, Math.min(8, shot.at[2]))];
  const actors = actorsAt(f, ctx);
  return (
    <>
      <fog attach="fog" args={[dawn > 0.4 ? "#c8907a" : "#141a34", 22, 170]} />
      <NightLights at={[at[0], 0, at[2]]} dawn={dawn} level={placeOf(id) === "jilan" ? 0.5 : 0.42 + 0.58 * Math.min(1, dawn / 0.85)} />
      <NightSky dawn={dawn} moon={[-50, 90, -240]} />
      <CameraRig shot={shot} />
      <NightClouds t={t} />
      {placeOf(id) === "jilan" ? <JilanSet t={t} /> : <CampSet f={f} t={t} />}
      {actors.map((a) => (
        <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.26} />
      ))}
      <PostFX focus={focus} range={range} bloom={0.6} saturation={0.16} contrast={0.1} brightness={0.04} />
    </>
  );
};

// ------------------------------------------------------------------ 2D layer
const CutOuts: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  if (isCU(f)) return null;
  const cam = shotCamera(shotAt(f), VW, VH);
  const dawn = dawnAt(f);
  const tone = dawn > 0.4 ? "brightness(0.98) sepia(0.14)" : sidAt(f) === "s2-jilan" ? "brightness(0.85) sepia(0.12)" : "brightness(0.8) saturate(0.92)";
  const list = actorsAt(f, ctx)
    .map((a) => ({ a, p: project(cam, a.at, VW, VH), q: project(cam, [a.at[0] + a.face[0], a.at[1] + a.face[1], a.at[2] + a.face[2]], VW, VH) }))
    .filter(({ p }) => p.inFront && p.x > -900 && p.x < VW + 900)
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

/** Warm flicker of fire / diya light on the close-ups. */
const Flicker: React.FC<{ f: number; color: string; side?: "l" | "r"; o?: number }> = ({ f, color, side = "l", o = 0.35 }) => (
  <>
    <defs>
      <radialGradient id={`fl-${side}`} cx={side === "l" ? "0.05" : "0.95"} cy="0.75" r="0.9">
        <stop offset="0" stopColor={color} stopOpacity={o * (0.85 + 0.15 * sn(f, 2.3) + 0.08 * sn(f, 1.1))} />
        <stop offset="1" stopColor={color} stopOpacity={0} />
      </radialGradient>
    </defs>
    <rect width={VW} height={VH} fill={`url(#fl-${side})`} style={{ mixBlendMode: "screen" }} />
  </>
);

const coinPos = (i: number): [number, number] => {
  const row = Math.floor(i / 5);
  const col = i % 5;
  return [300 + col * 118 + (row % 2) * 46 + Math.sin(i * 2.7) * 16, 740 + row * 104 + Math.cos(i * 1.9) * 14];
};

/**
 * The kurta seam under the arm, macro (1080x1920). mode hook: the coins are hidden in a stitched pocket, a glint runs
 * along; sew: the mother's hand stitches while coins appear one by one; tear: two rough hands rip the seam and the coins
 * pour onto the sand.
 */
const SeamCU: React.FC<{ f: number; a: number; b: number; mode: "hook" | "sew" | "tear" }> = ({ f, a, b, mode }) => {
  const k = ck(f, a, b);
  const t = (f - a) / 30;
  const zoom = 1 + 0.12 * k;
  const coins = mode === "sew" ? Math.min(40, Math.floor(6 + 34 * ck(f, a + 10, b - 20))) : 40;
  const rip = mode === "tear" ? io(ck(f, a + 25, a + 70)) : 0;
  const fall = mode === "tear" ? ck(f, a + 55, b) : 0;
  const warm = mode === "sew" ? "#ffb060" : "#ff8a3a";
  const stitches = Array.from({ length: 22 }, (_, i) => i);
  const sewn = mode === "sew" ? Math.floor(22 * ck(f, a, b)) : 22;
  return (
    <g>
      <rect width={VW} height={VH} fill={mode === "sew" ? "#2a1a10" : "#140e0c"} />
      <g transform={`translate(540 960) scale(${zoom}) rotate(${-8 + sn(f, 40) * 1.2}) translate(-540 -960)`}>
        {/* cloth: soft cotton with folds, light from one side, fine slub texture (no ruled lines) */}
        <defs>
          <linearGradient id="dk-cloth" x1="0" y1="0" x2="1" y2="0.3">
            <stop offset="0" stopColor="#cdbd98" />
            <stop offset="0.45" stopColor="#efe4ca" />
            <stop offset="1" stopColor="#bba985" />
          </linearGradient>
        </defs>
        <rect x={-500} y={-300} width={2100} height={2600} fill="url(#dk-cloth)" />
        {Array.from({ length: 220 }, (_, i) => (
          <path key={i} d={`M ${(i * 137) % 1500 - 220} ${((i * 251) % 2200) - 150} l ${18 + (i % 4) * 6} ${-2 + (i % 3)}`} stroke={i % 2 ? "#d8cab0" : "#f8f0de"} strokeWidth={2.5} opacity={0.7} />
        ))}
        <path d="M 60 -200 Q 140 900 40 2200" stroke="#a8966e" strokeWidth={70} opacity={0.32} fill="none" />
        <path d="M -300 1900 Q 540 1720 1400 1880" stroke="#8a7650" strokeWidth={90} opacity={0.3} fill="none" />
        <path d="M 1010 -200 Q 960 1000 1030 2200" stroke="#a8966e" strokeWidth={56} opacity={0.3} fill="none" />
        <path d="M 150 1500 Q 540 1420 960 1520" stroke="#a8966e" strokeWidth={40} opacity={0.25} fill="none" />
        {/* the sleeve seam running across the top (under the arm) */}
        <path d="M -260 470 Q 540 400 1340 500" stroke="#b8a680" strokeWidth={14} fill="none" />
        {Array.from({ length: 34 }, (_, i) => (
          <path key={`sm${i}`} d={`M ${-240 + i * 46} ${478 - Math.sin(i / 6) * 6} l 22 -6`} stroke="#8a6a44" strokeWidth={4} strokeLinecap="round" />
        ))}
        {/* the pocket (lining patch) */}
        <g transform={`translate(0 ${-rip * 40})`}>
          <path d="M 220 640 Q 380 620 540 616 Q 700 620 860 650 Q 900 980 880 1300 Q 540 1350 200 1290 Q 180 960 220 640 Z" fill="#e6d8b8" stroke="#a8977a" strokeWidth={5} />
          <path d="M 240 1270 Q 540 1320 860 1280" stroke="#a8966e" strokeWidth={22} opacity={0.35} fill="none" />
          {/* coins under the cloth (bulges) or visible when sewing */}
          {Array.from({ length: Math.min(coins, 25) }, (_, i) => {
            const [x, y] = coinPos(i);
            const glint = mode === "hook" ? Math.max(0, 1 - Math.abs(((t * 260) % 1300) - x - y * 0.2) / 90) : 0;
            return mode === "sew" ? (
              <g key={i}>
                <ellipse cx={x} cy={y} rx={46} ry={40} fill="#d9a520" stroke="#7a5a10" strokeWidth={4} />
                <ellipse cx={x - 6} cy={y - 6} rx={30} ry={24} fill="#ffd34d" opacity={0.6 + 0.3 * sn(f, 6, i)} />
              </g>
            ) : rip < 0.6 ? (
              <g key={i}>
                <ellipse cx={x + 8} cy={y + 10} rx={50} ry={42} fill="#a8966e" opacity={0.45} />
                <ellipse cx={x} cy={y} rx={46} ry={40} fill="#ece0c4" />
                <ellipse cx={x - 14} cy={y - 14} rx={20} ry={14} fill="#fbf6ea" opacity={0.85} />
                <ellipse cx={x} cy={y} rx={46} ry={40} fill="#ffc040" opacity={0.06 + glint * 0.55} />
              </g>
            ) : null;
          })}
          {mode === "hook" && (
            <g>
              <path d="M 500 618 Q 560 640 610 620 Q 560 610 500 618 Z" fill="#1a1208" />
              <ellipse cx={556} cy={624} rx={40} ry={9} fill="#e8b02a" stroke="#6a4a10" strokeWidth={2} />
              <circle cx={540 + 20 * sn(f, 9)} cy={622} r={8 + 10 * Math.abs(sn(f, 5))} fill="#fff4b0" opacity={0.75} />
            </g>
          )}
          {/* the stitches */}
          {stitches.slice(0, sewn).map((i) => (
            <path key={i} d={`M ${230 + i * 30} ${634 - Math.sin(i / 3) * 4} l 16 12`} stroke="#6a3a1e" strokeWidth={7} strokeLinecap="round" />
          ))}
          {stitches.slice(0, sewn).map((i) => (
            <path key={`r${i}`} d={`M ${872} ${660 + i * 29} l 12 14`} stroke="#6a3a1e" strokeWidth={7} strokeLinecap="round" />
          ))}
        </g>
        {/* tear: the seam opens to a dark gap and the coins tumble out */}
        {mode === "tear" && rip > 0 && (
          <g>
            <path d={`M 200 ${1290} Q 540 ${1330 + 160 * rip} 880 ${1300}`} fill="#140e0c" stroke="#6a5a40" strokeWidth={6} />
            {Array.from({ length: 22 }, (_, i) => (
              <path key={i} d={`M ${220 + i * 30} ${1300 + Math.sin(i) * 6} l ${6 - (i % 3) * 4} ${14 + rip * 20}`} stroke="#d8ccb0" strokeWidth={3} />
            ))}
          </g>
        )}
      </g>
      {mode === "tear" && fall > 0 && (
        <g>
          {/* sand at the bottom */}
          <path d={`M 0 ${1700 - 40 * fall} Q 540 ${1640 - 40 * fall} 1080 ${1700 - 40 * fall} L 1080 1920 L 0 1920 Z`} fill="#8a6a44" opacity={Math.min(1, fall * 3)} />
          {Array.from({ length: 40 }, (_, i) => {
            const d = ck(fall, (i % 13) * 0.04, (i % 13) * 0.04 + 0.35);
            const x = 300 + ((i * 97) % 520) + Math.sin(i) * 40 * d;
            const y = 1260 + d * (420 + (i % 5) * 30) - 120 * Math.sin(Math.PI * Math.min(1, d * 1.1)) * 0.3;
            const spin = Math.abs(Math.cos(t * 9 + i));
            return d > 0 ? (
              <g key={i} transform={`translate(${x} ${y})`}>
                <ellipse rx={30} ry={30 * (d < 1 ? 0.25 + 0.75 * spin : 0.35)} fill="#d9a520" stroke="#6a4a10" strokeWidth={3} />
                <ellipse rx={18} ry={14 * (d < 1 ? spin : 0.35)} fill="#ffe27a" opacity={0.7} />
                {d >= 1 && <circle r={10 + 8 * Math.abs(sn(f, 3, i))} fill="#fff4b0" opacity={0.25 + 0.25 * sn(f, 4, i)} />}
              </g>
            ) : null;
          })}
        </g>
      )}
      {/* hands */}
      {mode === "sew" && <SewHand f={f} t={t} />}
      {mode === "tear" && rip < 1 && (
        <>
          <RoughHand x={300 - 60 * rip} y={1250} rot={-20 - 10 * rip} />
          <RoughHand x={780 + 60 * rip} y={1260} rot={200 + 10 * rip} />
        </>
      )}
      <defs>
        <radialGradient id="dk-vig" cx="0.5" cy="0.45" r="0.75">
          <stop offset="0.55" stopColor="#000" stopOpacity={0} />
          <stop offset="1" stopColor="#000" stopOpacity={0.7} />
        </radialGradient>
      </defs>
      <rect width={VW} height={VH} fill="url(#dk-vig)" />
      <Flicker f={f} color={warm} side="l" o={0.42} />
      {mode !== "sew" && <rect width={VW} height={VH} fill="#0a0c24" opacity={0.22} />}
    </g>
  );
};

/** The mother's hand with needle and thread, stitching (frame-driven). */
const SewHand: React.FC<{ f: number; t: number }> = ({ f, t }) => {
  const pull = Math.abs(Math.sin(t * 2.4));
  const x = 700 + pull * 160;
  const y = 600 - pull * 220;
  const skin = MAA.skin ?? "#dca880";
  return (
    <g>
      <path d={`M 860 ${640} Q ${(860 + x) / 2} ${(640 + y) / 2 + 60} ${x} ${y}`} stroke="#6a3a1e" strokeWidth={4} fill="none" />
      <g transform={`translate(${x} ${y}) rotate(${-30 + pull * 20}) scale(0.8)`}>
        <path d="M -10 -10 L 60 -150" stroke="#cfd6dc" strokeWidth={6} strokeLinecap="round" />
        <path d="M -150 40 Q -170 -40 -100 -60 Q -20 -80 30 -30 Q 50 10 20 40 Q -40 90 -150 40 Z" fill={skin} stroke="#3a2a1e" strokeWidth={7} />
        <path d="M -40 -60 Q 0 -100 30 -60 M -70 -55 Q -40 -110 -10 -70" stroke="#3a2a1e" strokeWidth={6} fill={skin} />
        <path d="M -150 40 Q -260 90 -360 200 L -300 300 Q -200 170 -110 130 Z" fill={MAA.robe} stroke="#1a1410" strokeWidth={6} />
        <path d="M -120 60 Q -60 70 -10 30" stroke={MAA.skinShade ?? "#c08e68"} strokeWidth={8} fill="none" opacity={0.5} />
      </g>
      <circle cx={x + 30} cy={y - 120} r={6 + 4 * Math.abs(sn(f, 2))} fill="#fff" opacity={0.5} />
    </g>
  );
};

const RoughHand: React.FC<{ x: number; y: number; rot: number }> = ({ x, y, rot }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <path d="M -40 -60 L -360 -120 L -380 60 L -40 70 Z" fill="#2a2a30" stroke="#0e0c0c" strokeWidth={7} />
    <path d="M -50 -70 Q 60 -100 120 -50 Q 150 0 110 50 Q 40 90 -50 70 Z" fill="#b87a48" stroke="#2a1a10" strokeWidth={8} />
    {[0, 1, 2, 3].map((i) => (
      <path key={i} d={`M ${90 + i * 4} ${-40 + i * 26} q 60 -10 70 14`} stroke="#2a1a10" strokeWidth={30} strokeLinecap="round" fill="none" />
    ))}
    {[0, 1, 2, 3].map((i) => (
      <path key={`f${i}`} d={`M ${90 + i * 4} ${-40 + i * 26} q 60 -10 70 14`} stroke="#b87a48" strokeWidth={20} strokeLinecap="round" fill="none" />
    ))}
  </g>
);

/** The boy's young hand holds the chief's big rough hand (tauba); a tear drops onto them. */
const HandsCU: React.FC<{ f: number; a: number; b: number }> = ({ f, a, b }) => {
  const k = ck(f, a, b);
  const t = (f - a) / 30;
  const drop = ck(f, a + 30, a + 52);
  const BS = BOY.skin ?? "#e2a674";
  return (
    <g>
      <rect width={VW} height={VH} fill="#1a100c" />
      <defs>
        <radialGradient id="dk-hglow" cx="0.5" cy="0.52" r="0.55">
          <stop offset="0" stopColor="#ff9a48" stopOpacity={0.55 + 0.08 * sn(f, 2)} />
          <stop offset="1" stopColor="#ff9a48" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect width={VW} height={VH} fill="url(#dk-hglow)" />
      <g transform={`translate(540 1000) scale(${1.05 + 0.1 * k}) rotate(${sn(f, 30) * 1.5}) translate(-540 -1000)`}>
        {/* chief's sleeve + hand from the right */}
        <path d="M 1200 760 L 760 860 L 780 1180 L 1200 1240 Z" fill="#2a2a30" stroke="#0e0c0c" strokeWidth={8} />
        <path d="M 780 860 Q 520 820 400 900 Q 330 960 380 1040 Q 470 1140 780 1180 Z" fill="#b87a48" stroke="#2a1a10" strokeWidth={9} />
        <path d="M 600 900 q -30 60 10 120 M 520 920 q -20 50 10 100" stroke="#8a5a30" strokeWidth={6} fill="none" opacity={0.6} />
        <circle cx={640} cy={1010} r={20} fill="#c9a24a" stroke="#4a3010" strokeWidth={5} />
        {/* boy's sleeve + hand from the left, on top */}
        <path d="M -120 900 L 360 960 L 350 1180 L -120 1200 Z" fill={BOY.robe} stroke="#3a2a1e" strokeWidth={8} />
        <path d={`M 340 960 Q 520 ${930 + Math.sin(t * 3) * 3} 640 980 Q 700 1010 680 1060 Q 600 1120 350 1170 Z`} fill={BS} stroke="#3a2a1e" strokeWidth={8} />
        {[0, 1, 2].map((i) => (
          <path key={i} d={`M ${560 + i * 30} ${975 + i * 10} q 40 30 20 80`} stroke="#3a2a1e" strokeWidth={5} fill="none" />
        ))}
        {/* the chief's thumb closes over the boy's hand */}
        <path d={`M 700 ${900 - 10 * k} Q 600 ${880 - 14 * k} 540 ${930} Q 520 960 560 970 Q 620 950 720 960 Z`} fill="#b87a48" stroke="#2a1a10" strokeWidth={8} />
        <path d="M 560 940 q 14 -8 26 0" stroke="#e8c8a0" strokeWidth={6} fill="none" />
      </g>
      {/* tear drop */}
      {drop > 0 && drop < 1 && <ellipse cx={600} cy={300 + drop * 640} rx={10} ry={16} fill="#cfe4ff" opacity={0.85} />}
      {drop >= 1 && <circle cx={600} cy={950} r={12 + 30 * ck(f, a + 52, a + 70)} fill="none" stroke="#cfe4ff" strokeWidth={3} opacity={1 - ck(f, a + 52, a + 70)} />}
      <Flicker f={f} color="#ff8a3a" side="r" o={0.45} />
    </g>
  );
};

const FaceCU: React.FC<{ f: number; a: number; b: number; look: Partial<Look>; p: Partial<FrontPose>; light?: "l" | "r"; warm?: string; seed?: number }> = ({ f, a, b, look, p, light = "l", warm = "#ff8a3a", seed = 3 }) => {
  const k = ck(f, a, b);
  const s = 1.7 + 0.2 * io(k);
  return (
    <>
      <g transform={`translate(${VW / 2 + sn(f, 46) * 12} ${1560 + sn(f, 53) * 6})`}>
        <MusafirFront x={0} y={0} s={s} look={look} pose={{ t: f / 30, eyeOpen: blink(f, seed), ...p }} light={light} />
      </g>
      <Flicker f={f} color={warm} side={light} o={0.32} />
    </>
  );
};

const nod = (f: number, at: number[]) => at.reduce((s, n) => s + Math.max(0, Math.sin(Math.PI * ck(f, n, n + 14))), 0);

const Picture: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  const id = sidAt(f);
  const t = f / 30;
  const boyT = ctx.talk("ladka");
  const nT = ctx.talk("narrator");
  const dawn = dawnAt(f);
  const low = !isCU(f) && segAt(f)[3].pos[1] < 1.3;
  return (
    <>
      <defs>
        <filter id="dk-blur10">
          <feGaussianBlur stdDeviation={16} />
        </filter>
      </defs>
      <CutOuts f={f} ctx={ctx} />
      {isCU(f) && <rect width={VW} height={VH} fill="#0e0a14" opacity={0.42} />}
      {inR(f, HOOK_CU) && <SeamCU f={f} a={HOOK_CU[0]} b={HOOK_CU[1]} mode="hook" />}
      {inR(f, SEW_CU) && <SeamCU f={f} a={SEW_CU[0]} b={SEW_CU[1]} mode="sew" />}
      {inR(f, TEAR_CU) && <SeamCU f={f} a={TEAR_CU[0]} b={TEAR_CU[1]} mode="tear" />}
      {inR(f, HANDS_CU) && <HandsCU f={f} a={HANDS_CU[0]} b={HANDS_CU[1]} />}
      {inR(f, MAA_CU) && <FaceCU f={f} a={MAA_CU[0]} b={MAA_CU[1]} look={MAA} seed={11} warm="#ffb060" p={{ brow: 0.5, lookX: 0.3, lookY: 0.1, tilt: 6 + sn(f, 30) * 3, turn: 0.2, mouth: "smile", talk: nT }} />}
      {inR(f, BOY_CU1) && <FaceCU f={f} a={BOY_CU1[0]} b={BOY_CU1[1]} look={BOY} warm="#ffb060" light="r" p={{ brow: 0.4, lookX: -0.35, tilt: 4 + 8 * nod(f, [LN("s2-jilan", 3, 4)]), turn: -0.2, mouth: "smile", talk: boyT }} />}
      {inR(f, BOY_CU2) && <FaceCU f={f} a={BOY_CU2[0]} b={BOY_CU2[1]} look={BOY} light="r" p={{ brow: 0.7, wide: 0.2, lookX: 0.4, lookY: -0.3, tilt: -3, turn: 0.15, mouth: "neutral", talk: boyT }} />}
      {inR(f, BOY_CU3) && <FaceCU f={f} a={BOY_CU3[0]} b={BOY_CU3[1]} look={BOY} light="l" p={{ brow: 0.5, lookX: 0.35, lookY: -0.25, tilt: 3, turn: 0.2, mouth: "neutral", talk: boyT }} />}
      {inR(f, BOY_CU4) && <FaceCU f={f} a={BOY_CU4[0]} b={BOY_CU4[1]} look={BOY} light="l" p={{ brow: 0.3 + 0.2 * Math.abs(sn(f, 20)), lookX: 0.3 + 0.2 * Math.max(0, sn(f, 50)), lookY: -0.2, tilt: 5 * nod(f, [LN("s7-kyun", 1, 70)]), turn: 0.15, mouth: "neutral", talk: boyT, tear: 0.2 * ck(f, BOY_CU4[0] + 60, BOY_CU4[1]) }} />}
      {inR(f, CHIEF_CU) && <FaceCU f={f} a={CHIEF_CU[0]} b={CHIEF_CU[1]} look={CHIEF} seed={9} light="r" p={{ brow: 0.2 + 0.6 * ck(f, CHIEF_CU[0], CHIEF_CU[0] + 40), lookX: -0.3, lookY: 0.15 + 0.35 * ck(f, LN("s8-aansoo", 1, 40), CHIEF_CU[1]), tilt: 4 + 6 * ck(f, LN("s8-aansoo", 1), CHIEF_CU[1]), turn: -0.2, mouth: "sad", eyeOpen: f > LN("s8-aansoo", 1, 60) ? 0.55 : blink(f, 9), talk: f > LN("s8-aansoo", 1) ? nT : 0, tear: ck(f, CHIEF_CU[0] + 20, CHIEF_CU[0] + 90) }} />}
      {inR(f, BOY_CU5) && <FaceCU f={f} a={BOY_CU5[0]} b={BOY_CU5[1]} look={BOY} warm="#ffc880" light="l" p={{ brow: 0.35, lookX: 0.1, lookY: -0.05, tilt: 3 + sn(f, 40) * 2, turn: 0.05, mouth: "smile" }} />}
      {/* air: embers near the fires, dust in the dawn */}
      {!isCU(f) && (
        <g style={{ mixBlendMode: "screen" }}>
          <DustMotes t={t} x={0} y={300} w={VW} h={1400} n={id === "s2-jilan" ? 12 : 22} o={dawn > 0.4 ? 0.45 : 0.35} />
          {placeOf(id) === "camp" &&
            Array.from({ length: 14 }, (_, i) => {
              const life = (t * (0.25 + (i % 4) * 0.06) + i * 0.13) % 1;
              return <circle key={i} cx={((i * 263) % VW) + sn(f, 13, i) * 30} cy={1500 - life * 1100} r={3 + (i % 3)} fill="#ffb050" opacity={0.6 * (1 - life)} />;
            })}
        </g>
      )}
      {/* a soft dark bundle / rock near the lens on low shots */}
      {low && (
        <g filter="url(#dk-blur10)" opacity={0.55}>
          <path d={`M ${VW - 330 + sn(f, 40) * 10} ${VH} Q ${VW - 260} ${VH - 190} ${VW - 120} ${VH - 170} Q ${VW + 40} ${VH - 150} ${VW + 60} ${VH} Z`} fill="#4a3426" />
          <path d={`M -60 ${VH} Q -20 ${VH - 120} 120 ${VH - 110} Q 220 ${VH - 90} 240 ${VH} Z`} fill="#3a2a20" />
        </g>
      )}
      {/* soft dark dip on every cut (0.5 s) */}
      {CUTS.map((c) => (f > c - 8 && f < c + 8 ? <rect key={c} width={VW} height={VH} fill="#0a0818" opacity={0.6 * (1 - Math.abs(f - c) / 8)} /> : null))}
    </>
  );
};

// ------------------------------------------------------------------ overlay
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
const END = LN("s10-end", 2);
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const q0 = LN("s1-hook", 1);
  const q1 = B("s1-hook");
  return (
    <AbsoluteFill>
      {f >= q0 && f < q1 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 250, opacity: interpolate(f, [q0, q0 + 8, q1 - 8, q1], [0, 1, 1, 0]) }}>
          <div style={textStyle(116)}>{tr(lang, { ur: "Sach… ya jhooth?", en: "Truth… or lie?" })}</div>
        </AbsoluteFill>
      )}
      {f >= END && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 260, opacity: Math.min(1, (f - END) / 10) }}>
          <div style={{ ...textStyle(100), maxWidth: 940, lineHeight: 1.1 }}>{tr(lang, { ur: "Ek sach… saath taubah.", en: "One truth… sixty repentances." })}</div>
          <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 32, color: "#f2e5c6", marginTop: 24, textShadow: "0 2px 6px #000" }}>
            {tr(lang, { ur: "Bahjat-ul-Asrar (waqia) · Sahih al-Bukhari 6094", en: "Bahjat al-Asrar (story) · Sahih al-Bukhari 6094" })}
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (nominal frames, real CC0 recordings)
const s = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const SFX: FilmVisuals["sfx"] = [
  s("heartbeat-slow.mp3", 0, 0.3, HOOK_CU[1]),
  s("fire-crackle.mp3", 0, 0.25, B("s1-hook")),
  s("hooves.mp3", HOOK_CU[1] - 10, 0.5, LN("s1-hook", 1) + 20),
  s("horse.mp3", HOOK_CU[1] + 30, 0.35),
  s("crowd-angry.mp3", HOOK_CU[1] + 40, 0.25, B("s1-hook")),
  s("heartbeat.mp3", LN("s1-hook", 1), 0.3, B("s1-hook")),
  s("crickets.mp3", A("s2-jilan"), 0.3, B("s2-jilan")),
  s("cloth.mp3", SEW_CU[0] + 10, 0.35),
  s("coins.mp3", SEW_CU[0] + 30, 0.3),
  s("desert-bed.mp3", A("s3-hamla"), 0.3, B("s5-doosra")),
  s("fire-crackle.mp3", A("s3-hamla"), 0.25, Q("s3-hamla", 0.5)),
  s("hooves.mp3", Q("s3-hamla", 0.35), 0.55, B("s3-hamla")),
  s("crowd-angry.mp3", Q("s3-hamla", 0.5), 0.35, B("s3-hamla")),
  s("horse.mp3", Q("s3-hamla", 0.55), 0.4),
  s("camel.mp3", Q("s3-hamla", 0.7), 0.3),
  s("hooves.mp3", A("s4-pehla"), 0.35, A("s4-pehla") + 45),
  s("horse.mp3", A("s4-pehla") + 30, 0.3),
  s("heartbeat.mp3", LN("s4-pehla", 1), 0.25, LN("s4-pehla", 3)),
  s("hooves.mp3", LN("s4-pehla", 3, 20), 0.35, B("s4-pehla")),
  s("step-sand.mp3", Q("s5-doosra", 0.52), 0.4, B("s5-doosra")),
  s("fire-crackle.mp3", A("s6-sardar"), 0.35, B("s9-tauba")),
  s("whisper.mp3", A("s6-sardar") + 10, 0.2, LN("s6-sardar", 1)),
  s("cloth.mp3", TEAR_CU[0] + 25, 0.55),
  s("coins.mp3", TEAR_CU[0] + 58, 0.55),
  s("crowd-gasps.mp3", TEAR_CU[0] + 80, 0.3),
  s("heartbeat-slow.mp3", A("s8-aansoo"), 0.3, CHIEF_CU[1]),
  s("sand-thud.mp3", CHIEF_CU[1] + 18, 0.4),
  s("breeze.mp3", A("s9-tauba"), 0.3, B("s9-tauba")),
  s("step-sand.mp3", LN("s9-tauba", 2), 0.35, B("s9-tauba")),
  s("camel.mp3", LN("s9-tauba", 2, 30), 0.3),
  s("birds.mp3", A("s10-end"), 0.3, B("s10-end")),
  s("step-sand.mp3", A("s10-end"), 0.3, LN("s10-end", 1)),
  s("breeze.mp3", LN("s10-end", 1), 0.3, B("s10-end")),
];

// ------------------------------------------------------------------ scenes
const scene = (id: Sid): SceneVisual => ({
  nominal: [A(id), B(id)],
  beats: [0, 1, 2, 3].map((i) => L[`${id}#${i}`]).filter((x): x is number => x !== undefined),
  world: (f, ctx) => <World f={f} ctx={ctx} />,
  render: (f, ctx) => <Picture f={f} ctx={ctx} />,
});

export const daakuonKeSaamneVisuals: FilmVisuals = {
  scenes: Object.fromEntries(SIDS.map((id) => [id, scene(id)])),
  sfx: SFX,
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
};
