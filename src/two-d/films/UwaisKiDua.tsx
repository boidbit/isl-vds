// Woh Jise Koi Nahi Jaanta Tha (Sahih Muslim 2542): hybrid 3D style (owner, 2026-12-06: "normal wala", no Blender):
// two three.js worlds with our 2D puppets as cut-outs projected by the same camera:
//  - KUFA: the night-town street (three-d/library/NightTown) at dusk / night: the hook, the rich man at the door, the end.
//  - DESERT: the dunes of the qabeela test (three-d/QabeelaTest3D): Uwais's mud house in Yemen, the caravan, the camp
//    of the Yemeni help, the roads.
// Structure: mystery + replay (the hook street shot returns at the end, the men no longer laugh). Transition object:
// Uwais's old patched shawl. Shots 3-5 s, soft dissolves (a dark dip on every cut), the camera always moves.
// Nominal frames = the Urdu voice (UwaisKiDuaClock.ts); `beats` anchor every line, so English lands on its words too.
// Islamic rules: Hazrat Umar (RA) is NEVER shown (no figure, back, shadow, hand, voice acting, and no camera POV for
// him): his questions are narrated over Uwais and the Yemeni men. The Prophet's ﷺ words play over an empty sky and
// Uwais's face. Uwais is a Tabi'i (not a Companion), so he and his mother are shown. The Kufa noble is unnamed.

import React from "react";
import * as THREE from "three";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx, type SceneVisual } from "../film/types";
import { blink, VH, VW } from "../kit";
import { DustMotes } from "../library/Courtyard";
import { Camel } from "../library/Farm";
import { Matka } from "../library/Village";
import { BASE_POSE, LOOKS, Musafir, type Look, type MusafirPose } from "../Musafir";
import { MusafirFront, type FrontPose } from "../FrontFace";
import { Blob, CameraRig, moveShot, PostFX, project, shotCamera, type Shot, type V3 } from "../../three-d/library/World3D";
import { Diya3D, HangingCloth, NightClouds, NightLights, NightSky, Porch, Street, STREET, TownRows, WallLamp } from "../../three-d/library/NightTown";
import { Banner, ClothLine3D, Clouds, Fire, Ground, Palm3D, Pot3D, Rocks, Sky, Smoke, SUN, Tent3D } from "../../three-d/QabeelaTest3D";
import { L, R } from "./UwaisKiDuaClock";

type Sid = keyof typeof R;
const SIDS = Object.keys(R) as Sid[];
const sidAt = (f: number): Sid => SIDS.find((k) => f >= R[k][0] && f < R[k][1]) ?? SIDS[SIDS.length - 1];
const A = (id: Sid) => R[id][0];
const B = (id: Sid) => R[id][1];
const Q = (id: Sid, q: number) => Math.round(A(id) + (B(id) - A(id)) * q);
const LN = (id: Sid, i: number, d = 0) => (L[`${id}#${i}`] ?? A(id)) + d;
const ck = (f: number, a: number, b: number) => Math.max(0, Math.min(1, (f - a) / Math.max(1, b - a)));
const io = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

// ------------------------------------------------------------------ people
const UWAIS = LOOKS.uwais;
const MAA = LOOKS.uwaisMaa;
const AMEER = LOOKS.ameer;
const MEN: Partial<Look>[] = [LOOKS.raahgir, LOOKS.charwaha, LOOKS.kisan, LOOKS.machhera, LOOKS.sakhi, LOOKS.mazdoor];

// ------------------------------------------------------------------ sets (meters)
const HOME: V3 = [-12, 0, -2]; // Yemen: the mud house (door faces +z)
const CHARPAI: V3 = [-10.6, 0, 0.6];
const MAA_AT: V3 = [-10.7, 0.42, 0.55];
const UW_HOME: V3 = [-9.0, 0, 0.55];
const LAMP_HOME: V3 = [-10.0, 0.02, 0.2];
const CAMP_U: V3 = [11, 0, -13.5]; // Uwais in the camp
const FIRE: [number, number] = [8.6, -8.4];
const DOOR_Z = -1.2; // Kufa: Uwais's porch
const MAT: V3 = [-2.45, 0.3, DOOR_Z];
const LAMP_K: V3 = [-2.2, 0.31, DOOR_Z + 0.9];

type Place = "kufa" | "desert";
type Light = "day" | "dusk" | "night";
const placeOf = (id: Sid): Place => (["s1-hook", "s2-raaz", "s12-darwaza", "s13-chala-gaya", "s14-end"].includes(id) ? "kufa" : "desert");
const lightOf = (id: Sid, f: number): Light => {
  if (id === "s1-hook" || id === "s2-raaz" || id === "s14-end") return "dusk";
  if (id === "s12-darwaza" || id === "s13-chala-gaya") return "night";
  if (id === "s3-maa" || id === "s10-kufa" || id === "s11-hajj") return "dusk";
  if (id === "s4-daag") return "night";
  if (id === "s7-haan" && f >= LN("s7-haan", 1)) return "dusk";
  return "day";
};

// ------------------------------------------------------------------ camera: per scene a list of moves [from, to, a, b]
type Seg = [number, number, Shot, Shot];
const sh = (pos: V3, at: V3, fov = 42): Shot => ({ pos, at, fov });
const HOOK_A = sh([1.7, 1.0, 5.2], [0.2, 1.3, -8], 40);
const HOOK_B = sh([1.3, 1.15, 3.4], [0.0, 1.3, -10], 40);
const HOME_WIDE = sh([-7.3, 1.3, 5.4], [-9.85, 0.8, 0.6], 40);
const SEGS: Seg[] = [
  // s1: low behind the laughing men, down the street to Uwais walking away; then a pan along the laughing men
  [A("s1-hook"), LN("s1-hook", 1), HOOK_A, HOOK_B],
  [LN("s1-hook", 1), B("s1-hook"), sh([-0.9, 1.5, 4.6], [2.3, 1.25, 1.2], 38), sh([-0.6, 1.45, 3.4], [2.3, 1.25, -0.6], 38)],
  // s2: crane up over the dusk roofs, lamps come on
  [A("s2-raaz"), B("s2-raaz"), sh([0.5, 3, 9], [0, 1.5, -6], 46), sh([2.5, 13, 9], [0, 0, -10], 50)],
  // s3: aerial dive into Yemen onto the mud house, then the charpai in depth (mother + Uwais)
  [A("s3-maa"), LN("s3-maa", 1), sh([-2, 16, 24], [-12, 1, -2], 48), sh([-7.5, 2.6, 8], [-11.5, 1.0, -1], 44)],
  [LN("s3-maa", 1), B("s3-maa"), HOME_WIDE, sh([-7.7, 1.15, 4.6], [-9.85, 0.8, 0.7], 38)],
  // s4: (hand close-up in 2D) / low angle under the night sky as he prays / (hand again)
  [A("s4-daag"), Q("s4-daag", 0.38), sh([-8.6, 1.0, 4.2], [-10.4, 1.2, 0.6], 40), sh([-8.8, 1.0, 3.8], [-10.4, 1.2, 0.6], 40)],
  [Q("s4-daag", 0.38), Q("s4-daag", 0.66), sh([-9.0, 0.35, 3.0], [-9.7, 1.9, 0.8], 46), sh([-9.3, 0.3, 2.7], [-9.7, 2.3, 0.5], 46)],
  [Q("s4-daag", 0.66), B("s4-daag"), sh([-9.3, 0.3, 2.7], [-9.7, 2.3, 0.5], 46), sh([-9.4, 0.3, 2.6], [-9.7, 2.3, 0.5], 46)],
  // s5: tracking beside the caravan
  [A("s5-qafila"), B("s5-qafila"), sh([-15, 1.7, 13], [-11, 1.4, 5.5], 42), sh([-6, 1.6, 12.5], [-2, 1.3, 5.5], 42)],
  // s6: dolly down the camp from group to group to the last man: Uwais
  [A("s6-sawaal"), B("s6-sawaal"), sh([2.4, 1.7, -1.5], [6, 1.2, -8], 42), sh([8.2, 1.55, -8.4], [11, 1.2, -13.5], 40)],
  // s7: (face close-up, hand) then the home in Yemen at dusk (memory)
  [A("s7-haan"), LN("s7-haan", 1), sh([13, 1.5, -10], [11, 1.4, -13.5], 34), sh([12.8, 1.5, -10.4], [11, 1.4, -13.5], 34)],
  [LN("s7-haan", 1), B("s7-haan"), HOME_WIDE, sh([-7.8, 1.15, 4.5], [-9.85, 0.8, 0.7], 38)],
  // s8: low orbit as the men step back, tilt to the empty sky, (face close-up)
  [A("s8-farmaan"), Q("s8-farmaan", 0.3), sh([13.5, 0.7, -10.5], [11, 1.3, -13.5], 42), sh([8.8, 0.7, -11.0], [11, 1.3, -13.5], 42)],
  [Q("s8-farmaan", 0.3), LN("s8-farmaan", 1, 20), sh([9.5, 1.4, -10.5], [11, 2, -14], 46), sh([9.5, 1.6, -10.5], [12, 40, -60], 52)],
  [LN("s8-farmaan", 1, 20), B("s8-farmaan"), sh([13, 1.5, -10], [11, 1.4, -13.5], 34), sh([12.8, 1.5, -10.4], [11, 1.4, -13.5], 34)],
  // s9: low angle on his raised hands, the men bowed behind, slow orbit
  [A("s9-dua"), B("s9-dua"), sh([12.6, 0.45, -11.2], [11, 1.9, -13.6], 46), sh([9.6, 0.45, -11.4], [11, 1.9, -13.6], 46)],
  // s10: behind him on the road at dusk, then his gentle "no"
  [A("s10-kufa"), LN("s10-kufa", 1), sh([-3, 1.6, 16], [-3, 1.2, 4], 42), sh([-3, 1.5, 13], [-3, 1.2, 0], 42)],
  [LN("s10-kufa", 1), B("s10-kufa"), sh([-1.2, 1.4, 5.6], [-3, 1.3, 9.5], 38), sh([-1.6, 1.4, 6.4], [-3, 1.3, 9.5], 36)],
  // s11: the rich man back from Hajj with his camel at sunset, tracking; he stops
  [A("s11-hajj"), B("s11-hajj"), sh([-12, 1.5, 17], [-8, 1.2, 11], 42), sh([-2.5, 1.4, 16], [0, 1.2, 11], 40)],
  // s12: over the rich man's shoulder to the porch, then both on the porch (pan between them)
  [A("s12-darwaza"), LN("s12-darwaza", 1), sh([0.9, 1.75, 2.6], [-2.4, 0.9, DOOR_Z], 40), sh([0.6, 1.7, 1.9], [-2.4, 0.9, DOOR_Z], 38)],
  [LN("s12-darwaza", 1), B("s12-darwaza"), sh([0.4, 1.0, 1.6], [-2.2, 0.8, DOOR_Z + 0.6], 40), sh([0.5, 1.0, 0.4], [-2.4, 0.8, DOOR_Z - 0.5], 40)],
  // s13: high on the street filling with people, then low behind him leaving into the dark lane
  [A("s13-chala-gaya"), Q("s13-chala-gaya", 0.6), sh([1.5, 6, 6], [-1, 0.5, -4], 46), sh([1.2, 4.6, 4], [-1, 0.5, -5], 46)],
  [Q("s13-chala-gaya", 0.6), B("s13-chala-gaya"), sh([0.6, 1.2, 2.2], [0, 1.1, -12], 40), sh([0.5, 1.2, 1.4], [0, 1.1, -14], 40)],
  // s14: the hook shot again (no one laughs), then the lamp and the shawl on the porch
  [A("s14-end"), LN("s14-end", 1), HOOK_A, HOOK_B],
  [LN("s14-end", 1), B("s14-end"), sh([-1.3, 0.75, DOOR_Z + 2.4], [-2.3, 0.4, DOOR_Z + 0.8], 40), sh([-1.6, 0.65, DOOR_Z + 1.9], [-2.3, 0.4, DOOR_Z + 0.8], 36)],
];
const segAt = (f: number) => SEGS.find(([a, b]) => f >= a && f < b) ?? SEGS[SEGS.length - 1];
const shotAt = (f: number): Shot => {
  const s = segAt(f);
  const m = moveShot(f, s[0], s[1], s[2], s[3]);
  return { ...m, pos: [m.pos[0] + Math.sin(f / 29) * 0.012, m.pos[1] + Math.sin(f / 37) * 0.01, m.pos[2]] };
};
const CUTS = SEGS.map((s) => s[0]).filter((a) => a > 0);

// close-ups and inserts drawn in 2D over the (blurred) world
const FACE1: [number, number] = [A("s7-haan"), Q("s7-haan", 0.55)];
const HAND0: [number, number] = [A("s4-daag"), Q("s4-daag", 0.38)];
const HAND1: [number, number] = [Q("s4-daag", 0.66), B("s4-daag")];
const HAND2: [number, number] = [Q("s7-haan", 0.55), LN("s7-haan", 1)];
const FACE2: [number, number] = [LN("s8-farmaan", 1, 20), B("s8-farmaan")];
const inR = (f: number, r: [number, number]) => f >= r[0] && f < r[1];
const isCU = (f: number) => inR(f, FACE1) || inR(f, FACE2) || inR(f, HAND0) || inR(f, HAND1) || inR(f, HAND2);

const focusAt = (f: number): [V3, number] => {
  const id = sidAt(f);
  if (id === "s2-raaz" || (id === "s3-maa" && f < LN("s3-maa", 1))) return [[0, 0, -8], 30];
  if (isCU(f)) return [[0, 0, -40], 2];
  if (id === "s5-qafila") return [[-5, 1, 6], 6];
  if (id === "s6-sawaal") return [[8, 1, -9], 8];
  if (placeOf(id) === "kufa") return [[0, 1, -4], 8];
  return [[0, 1, 0], 6];
};

// ------------------------------------------------------------------ actors
type Actor = { key: string; at: V3; h: number; face: V3; draw: (s: number, flip: boolean) => React.ReactNode };
const pose = (f: number, p: Partial<MusafirPose>, seed = 0): MusafirPose => ({ ...BASE_POSE, time: f / 30, eyeOpen: blink(f, seed), ...p });
const man = (look: Partial<Look>, p: MusafirPose, back = false) => (s: number, flip: boolean) => <Musafir x={0} y={0} scale={s / 370} flip={flip} look={look} pose={p} light="r" noShadow back={back} />;
const camel = (f: number, walk: number) => (s: number, flip: boolean) => <Camel x={0} y={0} t={f / 30} s={s / 480} flip={flip} walk={walk} />;
const laugh = (f: number, i: number): Partial<MusafirPose> => ({ mouth: "smile", brow: 0.6, headTilt: -6 + Math.sin(f / 4 + i) * 6, lean: -4 + Math.sin(f / 5 + i) * 4, talk: 0.3 + 0.3 * Math.abs(Math.sin(f / 3 + i)) });
const quiet = (f: number, i: number): Partial<MusafirPose> => ({ mouth: "neutral", brow: -0.2, headTilt: 16, lean: 6, look: Math.sin(f / 40 + i) * 0.3 });
const prayArms = (k: number): Partial<MusafirPose> => ({ armF: [20 + 80 * k, 40 - 30 * k], armB: [15 + 70 * k, 30 - 20 * k] });

const kufaMen = (f: number, out: Actor[], laughing: boolean) => {
  const spots: V3[] = [
    [2.3, 0, 1.2],
    [2.6, 0, 0.1],
    [2.15, 0, -0.9],
  ];
  spots.forEach((at, i) =>
    out.push({
      key: `km${i}`,
      at,
      h: 1.72,
      face: [-1, 0, 0.3],
      draw: man(MEN[i], pose(f, { ...(laughing ? laugh(f, i) : quiet(f, i)), armF: laughing && i === 1 ? [95, 5] : [20, 30], armB: laughing && i === 0 ? [60, 80] : [10, 20] }, i * 7)),
    }),
  );
};

const actorsAt = (f: number, ctx: SceneCtx): Actor[] => {
  const id = sidAt(f);
  const out: Actor[] = [];
  const t = (f - A(id)) / 30; // seconds into the scene
  const push = (key: string, look: Partial<Look>, at: V3, face: V3, p: MusafirPose, h = 1.74, back = false) => out.push({ key, at, h, face, draw: man(look, p, back) });
  switch (id) {
    case "s1-hook":
    case "s14-end": {
      if (id === "s14-end" && f >= LN("s14-end", 1)) break;
      const k = ck(f, A(id), B(id));
      push("uw", UWAIS, [0.1, 0, -2.5 - 9 * k], [0, 0, -1], pose(f, { walk: 1, step: f / 3.6, lean: 4 }, 3), 1.76, true);
      kufaMen(f, out, id === "s1-hook");
      break;
    }
    case "s3-maa":
    case "s7-haan": {
      if (id === "s3-maa" && f < LN("s3-maa", 1)) {
        // Uwais walks home with a water pot
        const k = ck(f, A(id), LN("s3-maa", 1));
        push("uw", UWAIS, [-4 - 5 * k, 0, 6 - 4.5 * k], [-1, 0, -0.8], pose(f, { walk: 1, step: f / 3.8, armF: [70, 80], grip: true }, 3));
        break;
      }
      if (id === "s7-haan" && f < LN("s7-haan", 1)) break;
      const s0 = id === "s3-maa" ? LN("s3-maa", 1) : LN("s7-haan", 1);
      const offer = ck(f, s0 + 15, s0 + 45);
      push("maa", MAA, MAA_AT, [1, 0, 0.4], pose(f, { kneel: 1, lean: 8, headTilt: 6, brow: 0.3 + 0.4 * offer, mouth: offer > 0.5 ? "smile" : "neutral", armF: [20 + 45 * offer, 50], armB: [10, 30], look: 0.4 }, 11), 1.58);
      push("uw", UWAIS, UW_HOME, [-1, 0, -0.3], pose(f, { kneel: 1, lean: 14, headTilt: 8, armF: [30 + 50 * offer, 30 - 10 * offer], armB: [20 + 30 * offer, 40], brow: 0.4, mouth: "smile", grip: true }, 3));
      break;
    }
    case "s4-daag": {
      const up = ck(f, Q(id, 0.38) + 6, Q(id, 0.38) + 30);
      const heal = ck(f, Q(id, 0.5), Q(id, 0.66));
      push("uw", { ...UWAIS, patches: 1 - heal }, [-9.7, 0, 0.6], [1, 0, 0.6], pose(f, { ...prayArms(up), headTilt: -14 * up, look: -0.3, brow: 0.5, eyeOpen: 0.4 }, 3));
      break;
    }
    case "s5-qafila": {
      for (let i = 0; i < 4; i++) {
        const x = -18 + i * 4.2 + t * 1.1;
        out.push({ key: `cm${i}`, at: [x, 0, 5.2 - (i % 2) * 0.8], h: 2.1, face: [1, 0, 0], draw: camel(f + i * 9, 1) });
      }
      const walkers: [number, number, number][] = [
        [-15.5, 6.6, 2],
        [-11.0, 6.4, -1],
        [-7.4, 6.8, 0],
        [-4.0, 6.5, 3],
      ];
      walkers.forEach(([x0, z, li], i) =>
        push(`wk${i}`, li < 0 ? UWAIS : MEN[li], [x0 + t * 1.1, 0, z], [1, 0, 0], pose(f + i * 11, { walk: 1, step: (f + i * 11) / 3.6 }, i * 5), li < 0 ? 1.76 : 1.7),
      );
      break;
    }
    case "s6-sawaal":
    case "s8-farmaan":
    case "s9-dua": {
      const groups: [number, number, number][] = [
        [4.2, -6.2, 0.05],
        [6.4, -8.6, 0.27],
        [8.1, -10.6, 0.5],
        [9.6, -12.4, 0.72],
      ];
      const p = ck(f, A(id), B(id));
      const back = id === "s8-farmaan" ? io(ck(f, A(id) + 4, A(id) + 40)) : id === "s9-dua" ? 1 : 0;
      groups.forEach(([x, z, when], gi) => {
        const ask = id === "s6-sawaal" ? ck(p, when, when + 0.12) : 1;
        [0, 1].forEach((j) => {
          const off = j ? [0.75, 0.25] : [-0.45, -0.2];
          const near = Math.hypot(x - CAMP_U[0], z - CAMP_U[2]) < 3;
          const away = near ? back * 1.2 : 0;
          const at: V3 = [x + off[0] + (near ? (j ? 1 : -1) * away : 0), 0, z + off[1] + (near ? away * 0.4 : 0)];
          const turnTo: V3 = ask > 0.5 ? [CAMP_U[0] - at[0], 0, CAMP_U[2] - at[2]] : j ? [-1, 0, 0.2] : [1, 0, -0.2];
          push(
            `g${gi}${j}`,
            MEN[(gi * 2 + j) % MEN.length],
            at,
            turnTo,
            pose(
              f + gi * 13 + j * 5,
              {
                brow: 0.2 + 0.6 * ask * (id === "s6-sawaal" ? 1 : back),
                talk: id === "s6-sawaal" && ask > 0 && ask < 1 ? 0.6 : 0,
                mouth: id === "s8-farmaan" && back > 0.5 ? "open" : "neutral",
                armF: id === "s9-dua" ? [60, 50] : j === 0 && ask > 0.3 && ask < 1 ? [70, 40] : [15, 25],
                armB: id === "s9-dua" ? [50, 40] : [10, 20],
                headTilt: id === "s9-dua" ? 18 : 0,
              },
              gi * 5 + j,
            ),
            1.66 + ((gi + j) % 3) * 0.05,
          );
        });
      });
      const turnU = id === "s6-sawaal" ? ck(p, 0.82, 0.95) : 1;
      const dua = id === "s9-dua" ? ck(f, A(id) + 6, A(id) + 30) : 0;
      push("uw", UWAIS, CAMP_U, turnU > 0.5 ? [-1, 0, 1] : [1, 0, -0.4], pose(f, { ...prayArms(dua), headTilt: dua ? -10 * dua : 4, brow: id === "s8-farmaan" ? 0.8 : 0.3, mouth: "neutral", eyeOpen: id === "s9-dua" ? 0.35 : blink(f, 3), look: turnU > 0.5 ? 0 : 0.4 }, 3), 1.76);
      break;
    }
    case "s10-kufa": {
      if (f < LN(id, 1)) {
        const k = ck(f, A(id), LN(id, 1));
        push("uw", UWAIS, [-3, 0, 9 - 8 * k], [0, 0, -1], pose(f, { walk: 1, step: f / 3.8 }, 3), 1.76, true);
      } else {
        const no = f > LN(id, 1) + 6 && f < LN(id, 1) + 40 ? Math.sin((f - LN(id, 1)) / 3) * 0.8 : 0;
        push("uw", UWAIS, [-3, 0, 9.5], [1, 0, 0.6], pose(f, { mouth: "smile", brow: 0.5, look: no, headTilt: 4, armF: [40, 90], talk: ctx.talk("narrator") * 0.3 }, 3), 1.76);
      }
      break;
    }
    case "s11-hajj": {
      const stop = ck(f, Q(id, 0.55), Q(id, 0.72));
      const x = -9 + (8 * Math.min(Q(id, 0.6) - A(id), f - A(id))) / Math.max(1, Q(id, 0.6) - A(id));
      out.push({ key: "cml", at: [x - 2.4, 0, 10.6], h: 2.1, face: [1, 0, 0], draw: camel(f, 1 - stop) });
      push("am", AMEER, [x, 0, 11.2], [1, 0, stop * 1.2], pose(f, { walk: 1 - stop, step: f / 3.6, brow: 0.9 * stop, mouth: stop > 0.5 ? "open" : "neutral", armF: stop > 0.5 ? [60, 100] : [20, 30] }, 7), 1.74);
      break;
    }
    case "s12-darwaza": {
      const both = f >= LN(id, 1);
      const dua = ck(f, Q(id, 0.85), Q(id, 0.92));
      push("uw", UWAIS, both ? [MAT[0], MAT[1], MAT[2] - 0.5] : MAT, [1, 0, 0.3], pose(f, { kneel: 1, lean: 10, headTilt: 6, ...prayArms(dua), brow: 0.4, mouth: "smile" }, 3));
      push(
        "am",
        AMEER,
        both ? [MAT[0] + 0.1, MAT[1], MAT[2] + 0.75] : [-0.6, 0, DOOR_Z + 0.6],
        [-1, 0, both ? -0.4 : 0],
        pose(f, both ? { kneel: 1, lean: 16, headTilt: 14, ...prayArms(dua * 0.8), brow: 0.6 } : { lean: 8, headTilt: 8, armF: [40, 70], brow: 0.6 }, 7),
        1.74,
      );
      break;
    }
    case "s13-chala-gaya": {
      if (f < Q(id, 0.6)) {
        for (let i = 0; i < 10; i++) {
          const k = ck(f, A(id) + i * 9, A(id) + i * 9 + 60);
          if (k <= 0) continue;
          const from: V3 = [((i * 37) % 5) - 2.2, 0, -12 - (i % 4) * 2];
          const to: V3 = [-1.4 + (i % 3) * 0.7, 0, DOOR_Z - 0.3 + (i % 4) * 0.5];
          push(`cr${i}`, MEN[i % MEN.length], [from[0] + (to[0] - from[0]) * k, 0, from[2] + (to[2] - from[2]) * k], [-0.4, 0, 1], pose(f + i * 7, { walk: k < 1 ? 1 : 0, step: (f + i * 7) / 3.6 }, i * 3), 1.64 + (i % 3) * 0.06);
        }
      } else {
        const k = ck(f, Q(id, 0.6), B(id));
        push("uw", UWAIS, [0.1, 0, -2 - 8 * k], [0, 0, -1], pose(f, { walk: 1, step: f / 3.8, lean: 4 }, 3), 1.76, true);
      }
      break;
    }
    default:
      break;
  }
  return out;
};

// ------------------------------------------------------------------ 3D sets made here
const MudHouse3D: React.FC<{ at: V3; t: number; lit: number }> = ({ at, t, lit }) => {
  const fl = 1 + Math.sin(t * 9) * 0.06;
  return (
    <group position={at}>
      <mesh position={[0, 1.3, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.4, 2.6, 3.4]} />
        <meshStandardMaterial color="#c98a5a" roughness={1} />
      </mesh>
      <mesh position={[0, 2.68, 0]} castShadow>
        <boxGeometry args={[4.7, 0.18, 3.7]} />
        <meshStandardMaterial color="#8a5a3a" roughness={1} />
      </mesh>
      {[-2, -1, 0, 1, 2].map((x) => (
        <mesh key={x} position={[x, 2.62, 1.86]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.07, 0.07, 0.4, 6]} />
          <meshStandardMaterial color="#5a3a24" />
        </mesh>
      ))}
      <mesh position={[0.4, 0.9, 1.71]}>
        <planeGeometry args={[0.95, 1.8]} />
        <meshStandardMaterial color="#2a1a12" />
      </mesh>
      <mesh position={[-1.3, 1.6, 1.71]}>
        <planeGeometry args={[0.55, 0.5]} />
        <meshStandardMaterial color="#ffc860" emissive="#ffb040" emissiveIntensity={lit * 1.6 * fl} />
      </mesh>
      <pointLight position={[-1.3, 1.6, 2.3]} color="#ffb060" intensity={lit * 3 * fl} distance={5} />
      <mesh position={[2.6, 0.35, 0.8]} castShadow>
        <boxGeometry args={[0.9, 0.7, 2.4]} />
        <meshStandardMaterial color="#b87a4c" roughness={1} />
      </mesh>
    </group>
  );
};
const Charpai3D: React.FC<{ at: V3 }> = ({ at }) => (
  <group position={at}>
    {[
      [-0.9, -0.45],
      [0.9, -0.45],
      [-0.9, 0.45],
      [0.9, 0.45],
    ].map(([x, z], i) => (
      <mesh key={i} position={[x, 0.2, z]} castShadow>
        <cylinderGeometry args={[0.05, 0.06, 0.4, 8]} />
        <meshStandardMaterial color="#6e4a2e" />
      </mesh>
    ))}
    <mesh position={[0, 0.4, 0]} castShadow receiveShadow>
      <boxGeometry args={[1.95, 0.06, 1.0]} />
      <meshStandardMaterial color="#d8b878" roughness={1} />
    </mesh>
    <mesh position={[0.2, 0.45, 0]} castShadow>
      <boxGeometry args={[1.1, 0.05, 0.9]} />
      <meshStandardMaterial color="#5a6a9a" roughness={1} />
    </mesh>
  </group>
);

const LightRig: React.FC<{ light: Light; at: V3 }> = ({ light, at }) => {
  if (light === "day") {
    const s = SUN.clone().multiplyScalar(60);
    return (
      <>
        <fog attach="fog" args={["#f6d6ad", 90, 650]} />
        <hemisphereLight args={["#9cc8ff", "#f0a868", 1.0]} />
        <directionalLight
          position={[s.x + at[0], s.y, s.z + at[2]]}
          target-position={[at[0], 0, at[2]]}
          color="#ffe2b4"
          intensity={3.2}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-25}
          shadow-camera-right={25}
          shadow-camera-top={25}
          shadow-camera-bottom={-25}
          shadow-bias={-0.0004}
        />
        <ambientLight intensity={0.12} />
        <Sky />
      </>
    );
  }
  const dawn = light === "dusk" ? 0.85 : 0.05;
  return (
    <>
      <fog attach="fog" args={[light === "dusk" ? new THREE.Color("#c88a78") : new THREE.Color("#1c1a32"), 30, 220]} />
      <NightLights at={[at[0], 0, at[2]]} dawn={dawn} />
      <NightSky dawn={dawn} />
    </>
  );
};

const World: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  const t = f / 30;
  const id = sidAt(f);
  const shot = shotAt(f);
  const [focus, range] = focusAt(f);
  const light = lightOf(id, f);
  const at: V3 = [shot.at[0], 0, Math.max(-30, Math.min(14, shot.at[2]))];
  const actors = actorsAt(f, ctx);
  if (placeOf(id) === "kufa") {
    const on = id === "s2-raaz" ? ck(f, A(id) + 20, B(id) - 20) : 1;
    return (
      <>
        <LightRig light={light} at={at} />
        <CameraRig shot={shot} />
        <NightClouds t={t} />
        <Street />
        <TownRows t={t} lights={{ L0: 0.9 * on, R1: 0.7 * on, L2: 0.6 * on, R3: 0.8 * on, L4: 0.5 * on }} />
        <Porch z={DOOR_Z} />
        <Diya3D pos={LAMP_K} flame={1} t={t} light={1.6} />
        {[-6, -14, -22].map((z, i) => (
          <WallLamp key={z} x={i % 2 ? STREET - 0.15 : -STREET + 0.15} z={z} t={t} i={i} />
        ))}
        <HangingCloth z={-4} color="#8a5a3a" t={t} />
        <HangingCloth z={-11} color="#2f6a72" t={t + 2} />
        {actors.map((a) => (
          <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.24} />
        ))}
        <PostFX focus={focus} range={range} bloom={0.5} saturation={0.14} contrast={0.08} brightness={0.04} />
      </>
    );
  }
  return (
    <>
      <LightRig light={light} at={at} />
      <CameraRig shot={shot} />
      {light === "day" ? <Clouds t={t} /> : <NightClouds t={t} />}
      <Ground />
      <Rocks />
      <MudHouse3D at={HOME} t={t} lit={light === "day" ? 0.2 : 1} />
      <Charpai3D at={CHARPAI} />
      <Diya3D pos={LAMP_HOME} flame={1} t={t} light={light === "night" ? 2.2 : 1.4} />
      <Pot3D x={-13.6} z={0.2} s={1.1} />
      <Pot3D x={-13.1} z={0.5} s={0.8} />
      <Palm3D x={-16} z={-4} s={1.1} lean={0.5} t={t} />
      <Palm3D x={-7} z={-6} s={0.9} lean={-0.4} t={t + 1} />
      <Tent3D x={6} z={-15} w={7} d={4.2} h={2.4} t={t} />
      <Tent3D x={13.5} z={-17} w={6.5} d={4} h={2.2} rot={-0.35} tone="brown" t={t + 2} />
      <Tent3D x={1} z={-21} w={6} d={4} h={2.2} rot={0.2} tone="brown" t={t + 3} />
      <Tent3D x={16} z={-9} w={5.5} d={3.8} h={2.1} rot={-0.9} t={t + 4} />
      <Fire x={FIRE[0]} z={FIRE[1]} t={t} />
      <Smoke x={FIRE[0]} z={FIRE[1]} t={t} />
      <Banner x={4.5} z={-12} h={2.6} color="#c8302a" t={t} />
      <Banner x={12.5} z={-11} h={2.4} color="#1f6aa8" t={t + 1} />
      <ClothLine3D a={[2.2, -11]} b={[4.8, -13.5]} t={t} />
      <Palm3D x={18} z={-14} s={1.2} lean={0.4} t={t + 2} />
      <Palm3D x={-2} z={-14} s={1.0} lean={-0.5} t={t + 3} />
      {actors.map((a) => (
        <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.24} />
      ))}
      <PostFX focus={focus} range={range} bloom={light === "day" ? 0.45 : 0.55} saturation={light === "day" ? 0.24 : 0.12} contrast={0.1} brightness={0.03} />
    </>
  );
};

// ------------------------------------------------------------------ 2D layer
const CutOuts: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  if (isCU(f)) return null;
  const id = sidAt(f);
  if (id === "s2-raaz" || (id === "s8-farmaan" && f >= Q(id, 0.3) + 50)) return null;
  const cam = shotCamera(shotAt(f), VW, VH);
  const lt = lightOf(id, f);
  const tone = lt === "night" ? "brightness(0.82)" : lt === "dusk" ? "brightness(0.95) sepia(0.12)" : "none";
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

/** Back of Uwais's hand: white patches fade (heal 0..1) and leave one coin-size mark. */
const HandCU: React.FC<{ f: number; heal: number; a: number }> = ({ f, heal, a }) => {
  const t = (f - a) / 30;
  const sk = UWAIS.skin ?? "#d9a074";
  const skD = UWAIS.skinShade ?? "#bd855c";
  const k = Math.min(1, (f - a) / 90);
  const fingers = [
    { x: 380, l: 330, r: -12 },
    { x: 500, l: 380, r: -3 },
    { x: 620, l: 360, r: 5 },
    { x: 730, l: 290, r: 14 },
  ];
  const patches: [number, number, number][] = [
    [450, 1180, 70],
    [640, 1080, 55],
    [560, 1360, 85],
    [420, 900, 40],
    [690, 1280, 45],
  ];
  return (
    <g transform={`translate(540 1150) scale(${1.0 + 0.12 * k}) rotate(${Math.sin(t) * 1.5}) translate(-560 -1250)`}>
      <path d="M300 1500 L780 1500 L840 2300 L240 2300 Z" fill={UWAIS.robe} stroke="#3a2a1e" strokeWidth={8} />
      <path d="M260 1560 L820 1560 L860 2300 L220 2300 Z" fill={UWAIS.shawl} opacity={0.9} />
      <path d="M330 1700 L360 2200 M520 1700 L520 2250 M700 1700 L680 2200" stroke="#6a4a2a" strokeWidth={6} />
      <rect x={380} y={1800} width={150} height={120} fill="#5f7a3a" stroke="#3a2a1e" strokeWidth={5} transform="rotate(-6 455 1860)" />
      <path d="M390 1810 L520 1810" stroke="#e8dcc0" strokeWidth={4} strokeDasharray="12 9" transform="rotate(-6 455 1860)" />
      {fingers.map((g, i) => (
        <g key={i} transform={`rotate(${g.r + Math.sin(t * 2 + i) * 1.5} ${g.x} 980)`}>
          <rect x={g.x - 52} y={980 - g.l} width={104} height={g.l + 60} rx={52} fill={sk} stroke="#3a2a1e" strokeWidth={8} />
          <path d={`M${g.x - 26} ${1000 - g.l * 0.55} Q${g.x} ${985 - g.l * 0.6} ${g.x + 26} ${1000 - g.l * 0.55}`} stroke={skD} strokeWidth={6} fill="none" />
          <rect x={g.x - 30} y={990 - g.l} width={60} height={64} rx={26} fill="#f2c8a8" stroke="#3a2a1e" strokeWidth={5} />
        </g>
      ))}
      <path d="M300 960 C290 1150 300 1400 330 1530 L760 1530 C800 1400 820 1180 790 960 Z" fill={sk} stroke="#3a2a1e" strokeWidth={9} />
      <path d="M300 1100 C220 1060 170 980 150 900 C140 850 190 830 220 870 C250 920 280 980 330 1010" fill={sk} stroke="#3a2a1e" strokeWidth={9} />
      <path d="M330 1350 C450 1420 640 1420 760 1340" stroke={skD} strokeWidth={30} fill="none" opacity={0.35} />
      {patches.map(([x, y, r], i) => (
        <ellipse key={i} cx={x} cy={y} rx={r} ry={r * 0.8} fill="#f6efe6" opacity={Math.max(0, 0.9 - heal * 1.2 + i * 0.04)} />
      ))}
      <circle cx={560} cy={1150} r={28} fill="#f6efe6" opacity={0.95} />
      {heal > 0.6 && <circle cx={560} cy={1150} r={28 + 22 * Math.abs(Math.sin(t * 2))} fill="none" stroke="#ffd070" strokeWidth={4} opacity={0.7} />}
    </g>
  );
};

const FaceCU: React.FC<{ f: number; a: number; b: number; p: Partial<FrontPose> }> = ({ f, a, b, p }) => {
  const k = ck(f, a, b);
  const s = 1.75 + 0.18 * k;
  return (
    <g transform={`translate(${VW / 2 + Math.sin(f / 46) * 10} 1540)`}>
      <MusafirFront x={0} y={0} s={s} look={UWAIS} pose={{ t: f / 30, eyeOpen: blink(f, 3), ...p }} light="l" />
    </g>
  );
};

const nod = (f: number, at: number[]) => at.reduce((s, n) => s + Math.max(0, Math.sin(Math.PI * ck(f, n, n + 14))), 0);

const Picture: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  const id = sidAt(f);
  const t = f / 30;
  const haans = [Q("s7-haan", 0.18), Q("s7-haan", 0.45)];
  return (
    <>
      <defs>
        <filter id="uw-blur8">
          <feGaussianBlur stdDeviation={8} />
        </filter>
      </defs>
      <CutOuts f={f} ctx={ctx} />
      {isCU(f) && <rect width={VW} height={VH} fill="#1a1410" opacity={0.35} />}
      {inR(f, HAND0) && <HandCU f={f} a={HAND0[0]} heal={0} />}
      {inR(f, HAND1) && <HandCU f={f} a={HAND1[0]} heal={ck(f, HAND1[0], HAND1[0] + 50)} />}
      {inR(f, HAND2) && <HandCU f={f} a={HAND2[0]} heal={1} />}
      {inR(f, FACE1) && <FaceCU f={f} a={FACE1[0]} b={FACE1[1]} p={{ brow: 0.2 + 0.2 * nod(f, haans), lookX: -0.4, lookY: 0.2 + 0.5 * nod(f, haans), tilt: 6 * nod(f, haans), turn: -0.25, mouth: "neutral" }} />}
      {inR(f, FACE2) && <FaceCU f={f} a={FACE2[0]} b={FACE2[1]} p={{ brow: 0.6, wide: 0.4, eyeOpen: 0.85, lookY: -0.2, tear: ck(f, FACE2[0] + 20, FACE2[1]), turn: 0.15, mouth: "neutral" }} />}
      <g style={{ mixBlendMode: "screen" }}>
        <DustMotes t={t} x={0} y={300} w={VW} h={1400} n={18} o={0.4} />
      </g>
      {/* soft foreground pot near the lens on low street shots */}
      {!isCU(f) && segAt(f)[3].pos[1] < 1.2 && placeOf(id) === "kufa" && (
        <g filter="url(#uw-blur8)" style={{ filter: "brightness(0.5)" }}>
          <Matka x={VW - 80 + Math.sin(t / 2) * 6} y={VH + 50} s={2.4} />
        </g>
      )}
      {/* soft dark dip on every cut (0.5 s) */}
      {CUTS.map((c) => (f > c - 8 && f < c + 8 ? <rect key={c} width={VW} height={VH} fill="#0a0818" opacity={0.55 * (1 - Math.abs(f - c) / 8)} /> : null))}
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
const END = LN("s14-end", 1);
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const raaz = A("s2-raaz") + 30;
  return (
    <AbsoluteFill>
      {f >= raaz && f < B("s2-raaz") && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 260, opacity: interpolate(f, [raaz, raaz + 8, B("s2-raaz") - 8, B("s2-raaz")], [0, 1, 1, 0]) }}>
          <div style={textStyle(118)}>{tr(lang, { ur: "Kaunsa raaz?", en: "What secret?" })}</div>
        </AbsoluteFill>
      )}
      {f >= END && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 300, opacity: Math.min(1, (f - END) / 10) }}>
          <div style={{ ...textStyle(92), maxWidth: 900, lineHeight: 1.1 }}>{tr(lang, { ur: "Maa ki khidmat ka darja", en: "The rank of serving a mother" })}</div>
          <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 34, color: "#f2e5c6", marginTop: 24, textShadow: "0 2px 6px #000" }}>Sahih Muslim 2542</div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (nominal frames, real CC0 recordings)
const s = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const SFX: FilmVisuals["sfx"] = [
  s("crowd-murmur.mp3", A("s1-hook"), 0.25, B("s1-hook")),
  s("breeze.mp3", A("s2-raaz"), 0.35, B("s2-raaz")),
  s("desert-bed.mp3", A("s3-maa"), 0.3, B("s3-maa")),
  s("step-sand.mp3", A("s3-maa") + 10, 0.4, LN("s3-maa", 1)),
  s("fire-crackle.mp3", LN("s3-maa", 1), 0.25, B("s3-maa")),
  s("crickets.mp3", A("s4-daag"), 0.3, B("s4-daag")),
  s("camel.mp3", A("s5-qafila") + 20, 0.35),
  s("step-sand.mp3", A("s5-qafila"), 0.4, B("s5-qafila")),
  s("desert-bed.mp3", A("s6-sawaal"), 0.25, B("s9-dua")),
  s("whisper.mp3", A("s6-sawaal") + 15, 0.35, B("s6-sawaal")),
  s("tent-flap.mp3", A("s6-sawaal") + 5, 0.3),
  s("heartbeat-slow.mp3", A("s7-haan"), 0.3, LN("s7-haan", 1)),
  s("crowd-gasps.mp3", A("s8-farmaan") + 8, 0.3),
  s("breeze.mp3", Q("s8-farmaan", 0.3), 0.3, B("s8-farmaan")),
  s("step-sand.mp3", A("s10-kufa"), 0.35, LN("s10-kufa", 1)),
  s("camel.mp3", A("s11-hajj") + 15, 0.3),
  s("hooves.mp3", A("s11-hajj"), 0.2, Q("s11-hajj", 0.6)),
  s("door.mp3", A("s12-darwaza") + 8, 0.45),
  s("crickets.mp3", A("s12-darwaza"), 0.2, B("s12-darwaza")),
  s("crowd-murmur.mp3", A("s13-chala-gaya"), 0.3, Q("s13-chala-gaya", 0.6)),
  s("night-dogs.mp3", Q("s13-chala-gaya", 0.6), 0.15, B("s13-chala-gaya")),
  s("breeze.mp3", A("s14-end"), 0.3, END),
];

// ------------------------------------------------------------------ scenes
const scene = (id: Sid): SceneVisual => ({
  nominal: [A(id), B(id)],
  beats: [0, 1, 2].map((i) => L[`${id}#${i}`]).filter((x): x is number => x !== undefined),
  world: (f, ctx) => <World f={f} ctx={ctx} />,
  render: (f, ctx) => <Picture f={f} ctx={ctx} />,
});

export const uwaisKiDuaVisuals: FilmVisuals = {
  scenes: Object.fromEntries(SIDS.map((id) => [id, scene(id)])),
  sfx: SFX,
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
};
