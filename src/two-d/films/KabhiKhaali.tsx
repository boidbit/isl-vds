// Kabhi Khaali Na Hone Wala Haath (kabhi-khaali-na-hone-wala-haath, Short 9:16, hybrid 3D): Sahih al-Bukhari 7419
// (Allah's Right Hand is full; spending day and night does not lessen it; see what He has spent since He created the
// heavens and the earth, it has not lessened what is in His Right Hand) + 4684 (Allah said: Anfiq, unfiq 'alayk).
// Hook: one river valley at the very beginning (black rock, the first storm, lightning) racing through time to today
// → a monsoon river-bank roti stall: the roti wala has one last roti, a soaked hungry man at the edge of the roof
// ("De di… to kal?") → the camera rises out of the rain and the same valley replays all of time: the first rains,
// the river filling, the forest, a sparrow pecking grain, huts and fields, a thousand chulha smokes at dusk;
// "…zara bhi kam nahi hua" big on screen; a full moon rises → match to the round roti puffing on the tava → he gives
// it (the hungry man's POV) → Arabic card "Anfiq, unfiq 'alayk" → the man with the warm roti; the stall in the rain.
// End line: "Aur aap… aaj kya denge?"
// Look (new, LOOKS-LOG): environment-first (Roti3D): grey-green monsoon rain with the orange chulha glow; the valley
// through time (rock → green → villages at dusk). Hero: the roti wala (long narrow face, hook nose, full moustache,
// short stubble beard, brick-red kurta, blue gamchha tied as a small turban; makeFace 7501). The hungry man: young,
// soaked, jute-coloured head cloth, grey kurta (makeFace 7502).
// Islamic rules: Allah is never shown in any form: no hand, no light or beam from above, no figure giving; His
// words are told by the narrator and shown as the Arabic card. The roti wala is a misaal (tasawwur) and is shown
// receiving nothing. Nominal frames = the Urdu voice (KabhiKhaaliClock.ts, scripts/voice-clock.py).

import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx, type SceneVisual } from "../film/types";
import { useAmiriQuran } from "../film/Tilawat";
import { blink, VH, VW } from "../kit";
import { CameraRig, moveShot, PostFX, Blob, World3D, type Shot, type V3 } from "../../three-d/library/World3D";
import { DUKAN, Dukan, meander, SPARROW, Wadi, wadiH, wadiMoonAt, type WadiState } from "../../three-d/library/Roti3D";
import { Puppets3D, type Puppet3DActor } from "../library/Puppet3D";
import type { Look, MusafirPose } from "../Musafir";
import { MusafirFront, type FrontPose } from "../FrontFace";
import { makeFace } from "../faces";
import { HadithCard, type CardDef } from "./EkDubki";
import { L, R } from "./KabhiKhaaliClock";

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
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

// ------------------------------------------------------------------ people (new looks, LOOKS-LOG)
const ROTIWALA: Partial<Look> = {
  ...makeFace(7501, { age: 0.45 }),
  jaw: "narrow",
  face: "long",
  faceWidth: 0.92,
  nose: "hook",
  moustache: "full",
  beardStyle: "short",
  beardLength: 0.42,
  robe: "#a8452e",
  robeShade: "#86351f",
  sash: "#2a5a8a",
  headwear: "turban",
  turban: "#3a74b0",
  turbanShade: "#2a5a8c",
  shoulderCloth: "#d8cdb4",
  build: 0.9,
  height: 1.0,
};
const MUSAFIR: Partial<Look> = {
  ...makeFace(7502, { age: 0.3 }),
  robe: "#7d8486",
  robeShade: "#5e6466",
  sash: "#4a4036",
  headwear: "turban",
  turban: "#b89a6a",
  turbanShade: "#967a4e",
  beardLength: 0.3,
  beardStyle: "short",
  build: 0.86,
  height: 1.02,
};

const base = (f: number, seed: number): Partial<MusafirPose> => ({ time: f / 30, step: 0, walk: 0, eyeOpen: blink(f, seed) });

// ------------------------------------------------------------------ key frames
const DUK0 = () => B("s1-hook") - 14; // the valley → the stall
const FLIP = () => T("s2-roti", 0, 0.3); // he turns the last roti
const TIN0 = () => T("s2-roti", 0, 0.6); // insert: the empty tin
const DOOR0 = () => LN("s2-roti", 1) - 3; // over his shoulder: the hungry man
const FACE0 = () => LN("s2-roti", 2) - 3; // "De di… to kal?"
const UP0 = () => A("s3-duniya") + 6; // the camera rises out of the stall
const WAD1 = () => T("s3-duniya", 0, 0.42); // the valley at the very beginning
const RAIN0 = () => LN("s3-duniya", 1) - 3; // har baarish
const NADI0 = () => T("s3-duniya", 1, 0.3); // har nadi
const BIRD0 = () => T("s3-duniya", 1, 0.62); // har chidiya ka daana
const RISE0 = () => LN("s3-duniya", 2) + 4; // villages, dusk, the smokes
const ZARA0 = () => T("s3-duniya", 2, 0.56); // "…zara bhi kam nahi hua" big
const MOON0 = () => B("s3-duniya") - 52; // the moon fills the frame
const TAVA0 = () => A("s4-di"); // match: the roti on the tava
const POV0 = () => T("s4-di", 0, 0.45); // he holds it out to us
const TAKE = () => LN("s4-di", 1) - 6; // it leaves his hands
const CARD0 = () => LN("s4-di", 1) - 4;
const CARD1 = () => T("s4-di", 2, 0.55); // the card holds through the Arabic and its meaning
const WIDE0 = () => LN("s4-di", 3) + 30; // the stall in the rain
const END0 = () => LN("s4-di", 3) - 4;

type Place = "wadi" | "dukan" | "faceRoti" | "faceMusafir" | "pov";
const placeAt = (f: number): Place => {
  if (f < DUK0()) return "wadi";
  if (f < FACE0()) return "dukan";
  if (f < UP0()) return "faceRoti";
  if (f < WAD1()) return "dukan";
  if (f < TAVA0()) return "wadi";
  if (f < POV0()) return "dukan";
  if (f < CARD1()) return "pov"; // the card covers the rest
  if (f < WIDE0()) return "faceMusafir";
  return "dukan";
};

// ------------------------------------------------------------------ the valley's state through time
const flashAt = (f: number, at: number[]) => Math.max(0, ...at.map((a) => (f >= a && f < a + 7 ? (1 - (f - a) / 7) * (f - a < 2 ? 1 : 0.6) : 0)));
const wadiState = (f: number): WadiState => {
  if (f < DUK0()) {
    // the hook: the first storm on bare rock, then all of time races to a grey monsoon today
    const l0 = T("s1-hook", 0, 0.42);
    const k = ik(f, l0, DUK0() - 4);
    return {
      era: f < l0 ? 0.03 * ck(f, 0, l0) : lerp(0.03, 1, k),
      storm: f < l0 ? 1 : lerp(1, 0.55, k) * (0.6 + 0.4 * Math.abs(Math.cos(k * Math.PI * 3))),
      sunA: f < l0 ? 1.3 : 1.3 + k * Math.PI * 2 * 2.5,
      dusk: 0,
      cloud: f * 2 + k * 2600,
      flash: flashAt(f, [10, 30, 52, 74, 96, l0 + 10]),
      bolt: f < 30 ? 1 : f < 52 ? 2 : f < 74 ? 3 : f < 96 ? 1 : 2,
      moon: 0,
    };
  }
  // scene 3: the slower replay of all of time
  const f0 = WAD1();
  const k1 = ik(f, f0, RAIN0()); // rock → rains, the river cuts and fills
  const k2 = ck(f, RAIN0(), RISE0()); // rivers, forest, birds
  const k3 = ik(f, RISE0(), ZARA0() + 10); // villages → dusk
  const era = f < RAIN0() ? lerp(0, 0.3, k1) : f < RISE0() ? lerp(0.3, 0.6, k2) : lerp(0.6, 1, k3);
  const storm = f < RAIN0() ? lerp(1, 0.6, k1) : f < NADI0() ? 0.5 : f < RISE0() ? 0.08 : lerp(0.08, 0.25, k3);
  const sunA = f < RISE0() ? 1.1 + ck(f, f0, RISE0()) * Math.PI * 2 * 3 : 1.1 + Math.PI * 6 + k3 * (Math.PI - 0.15 - 1.1);
  return {
    era,
    storm,
    sunA,
    dusk: f < RISE0() ? 0 : ik(f, ZARA0() - 30, ZARA0() + 20),
    cloud: (f - f0) * 3 + ck(f, f0, RISE0()) * 4200,
    flash: flashAt(f, [f0 + 8, f0 + 34, f0 + 66]),
    bolt: f < f0 + 34 ? 4 : f < f0 + 66 ? 5 : 6,
    moon: ik(f, MOON0() - 40, MOON0() + 10),
  };
};

// ------------------------------------------------------------------ cameras
type ShotOut = { place: Place; shot: Shot; focus: V3; range: number };
const drift = (f: number, s: Shot, a = 0.03): Shot => ({ ...s, pos: [s.pos[0] + sn(f, 37) * a, s.pos[1] + sn(f, 29) * a * 0.7, s.pos[2] + sn(f, 43) * a * 0.5] });
const W = (x: number, z: number, up: number): V3 => [x, wadiH(x, z) + up, z];
const RIVER = (z: number, up: number): V3 => [meander(z), Math.max(up, wadiH(meander(z), z) + up), z];
const { ROTI, HERO, TRAV_OUT, TRAV_IN, TIN } = DUKAN;
/** the hungry man at the end: sitting by the fire across from him, under the roof */
const TRAV_SIT: V3 = [0.62, 0, -0.5];

const wadiShot = (f: number): { shot: Shot; focus: V3; range: number } => {
  if (f < DUK0()) {
    // low over the dry channel, gliding downstream; rising as the ages race by
    const k = ck(f, 0, DUK0());
    const z = lerp(40, -40, io(k));
    const up = lerp(7, 34, ik(f, T("s1-hook", 0, 0.3), T("s1-hook", 0, 0.62))) + 10 * ik(f, T("s1-hook", 0, 0.62), DUK0());
    const pos = W(meander(z) + lerp(5, 18, k), z, up);
    const at: V3 = [meander(z - 90), lerp(-2, -6, k), z - 90];
    return { shot: drift(f, sh(pos, at, lerp(44, 50, k)), 0.15), focus: at, range: 400 };
  }
  if (f < RAIN0()) {
    // high over the bare valley at the very beginning, drifting down it
    const k = ck(f, WAD1(), RAIN0());
    const pos: V3 = [meander(90) + lerp(46, 30, k), lerp(130, 95, io(k)), lerp(90, 30, k)];
    return { shot: drift(f, sh(pos, [meander(-260), 0, -260], 50), 0.3), focus: [0, 0, -200], range: 600 };
  }
  if (f < NADI0()) {
    // har baarish: low over the river in the rain
    const k = ck(f, RAIN0(), NADI0());
    const z = lerp(-60, -92, k);
    const pos = RIVER(z, 0);
    pos[1] = -0.2 + 1.6;
    pos[0] += 2;
    return { shot: drift(f, sh(pos, [meander(z - 40), -0.6, z - 40], 46), 0.05), focus: [meander(z - 14), 0, z - 14], range: 30 };
  }
  if (f < BIRD0()) {
    // har nadi: a glide along the river between the growing trees
    const k = ck(f, NADI0(), BIRD0());
    const z = lerp(-92, -132, k);
    const pos: V3 = [meander(z) - 3, lerp(2.2, 7, k), z];
    return { shot: drift(f, sh(pos, [meander(z - 50), 1, z - 50], 48), 0.08), focus: [meander(z - 30), 0, z - 30], range: 60 };
  }
  if (f < RISE0()) {
    // har chidiya ka daana: close on the sparrows pecking grain on a river stone
    const k = ck(f, BIRD0(), RISE0());
    const a = lerp(0.9, 0.5, k);
    const r = lerp(1.9, 1.45, k);
    const pos: V3 = [SPARROW[0] + Math.sin(a) * r, SPARROW[1] + lerp(0.5, 0.4, k), SPARROW[2] + Math.cos(a) * r];
    return { shot: sh(pos, add(SPARROW, [0, 0.02, 0]), 34), focus: add(SPARROW, [0, 0.04, 0]), range: 0.6 };
  }
  // up and away over all of it: the villages come, the dusk, the smokes; then the moon fills the frame
  const k = ik(f, RISE0(), ZARA0() + 20);
  const p0: V3 = [SPARROW[0] + 1.2, SPARROW[1] + 0.6, SPARROW[2] + 1.6];
  const p1: V3 = [meander(80) + 70, 110, 80];
  const pos: V3 = [lerp(p0[0], p1[0], k), lerp(p0[1], p1[1], Math.pow(k, 0.7)), lerp(p0[2], p1[2], k)];
  pos[0] += Math.sin(f / 60) * 2 * k;
  const look: V3 = [meander(-320), 0, -320];
  const st = wadiState(f);
  const mk = ik(f, MOON0() - 6, B("s3-duniya") - 4);
  const moonAt = wadiMoonAt(pos, Math.max(st.moon, 0.01));
  const at: V3 = [lerp(look[0], moonAt[0], mk), lerp(look[1], moonAt[1], mk), lerp(look[2], moonAt[2], mk)];
  return { shot: sh(pos, at, lerp(lerp(30, 50, k), 12, Math.pow(mk, 1.6))), focus: k < 0.2 ? SPARROW : mk > 0 ? moonAt : look, range: k < 0.2 ? 3 : 2000 };
};

const dukanShot = (f: number): { shot: Shot; focus: V3; range: number } => {
  if (f < TIN0()) {
    // outside across the puddles in the rain, a slow push to him at his chulha
    const s = moveShot(f, DUK0(), TIN0(), sh([2.3, 1.35, 6.8], [-0.25, 0.65, -0.4], 40), sh([1.15, 0.95, 3.1], [-0.35, 0.55, -0.45], 36));
    return { shot: drift(f, s, 0.02), focus: [-0.4, 0.6, -0.5], range: 2.2 };
  }
  if (f < DOOR0()) {
    // insert: the empty flour tin, the empty paraat… to the one roti on the tava
    const s = moveShot(f, TIN0(), DOOR0(), sh([0.15, 1.6, 1.15], [-0.7, 0.15, -0.15], 46), sh([0.4, 1.3, 0.55], ROTI, 40));
    const kf = ck(f, TIN0(), DOOR0());
    return { shot: drift(f, s, 0.006), focus: kf < 0.5 ? add(TIN, [0, 0.1, 0]) : ROTI, range: 0.5 };
  }
  if (f < FACE0()) {
    // over his shoulder: the soaked man stops at the edge of the roof
    const s = moveShot(f, DOOR0(), FACE0() + 10, sh([-1.35, 1.28, -1.75], [1.25, 0.95, 1.9], 42), sh([-1.15, 1.22, -1.45], [1.35, 1.0, 1.95], 38));
    return { shot: drift(f, s, 0.01), focus: [TRAV_OUT[0], 1.2, TRAV_OUT[2]], range: 1.6 };
  }
  if (f < WAD1()) {
    // "Hadith mein hai…": the camera rises out from under the roof, up through the rain over the river
    const s = moveShot(f, UP0() - 6, WAD1() + 4, sh([1.9, 1.35, 4.4], [0.3, 0.8, 0.4], 46), sh([0.8, 11, 11], [0, 0, -40], 50));
    return { shot: s, focus: [0, 0, -20], range: 40 };
  }
  if (f < POV0()) {
    // the match: from the moon to the round roti on the tava, top-down, puffing
    const s = moveShot(f, TAVA0(), POV0() + 6, sh(add(ROTI, [0.3, 0.62, 0.42]), ROTI, 38), sh(add(ROTI, [0.22, 0.48, 0.34]), ROTI, 36));
    return { shot: { ...s, roll: lerp(0, 14, ck(f, TAVA0(), POV0())) }, focus: ROTI, range: 0.3 };
  }
  // the end: outside in the rain at dusk, slowly pulling back and up (it keeps moving through the ending)
  const k = ck(f, WIDE0(), WIDE0() + 140);
  const e = Math.max(0, f - (WIDE0() + 140)) / 30;
  const pos: V3 = [lerp(2.1, 3.0, io(k)) + e * 0.06, lerp(1.35, 1.9, io(k)) + e * 0.04, lerp(5.0, 8.4, io(k)) + e * 0.22];
  return { shot: drift(f, sh(pos, [lerp(-0.05, 0, k), lerp(0.6, 0.85, k), -0.5], lerp(34, 40, k)), 0.02), focus: [0, 0.6, -0.5], range: 3 };
};

const shotAt = (f: number): ShotOut => {
  const p = placeAt(f);
  if (p === "wadi") return { place: p, ...wadiShot(f) };
  if (p === "dukan") return { place: p, ...dukanShot(f) };
  // close-ups: the world behind is the stall, softly out of focus
  if (p === "faceRoti") return { place: p, shot: drift(f, sh([1.3, 1.05, 1.9], [-0.6, 0.85, -0.6], 34), 0.02), focus: [3, 1, 4], range: 0.2 };
  if (p === "faceMusafir") return { place: p, shot: drift(f, sh([-0.4, 1.2, -0.6], [1.2, 1.1, 2.2], 36), 0.02), focus: [-3, 1, -4], range: 0.2 };
  return { place: p, shot: drift(f, sh([1.0, 1.0, 1.4], [-0.6, 0.8, -0.6], 34), 0.02), focus: [3, 1, 4], range: 0.2 };
};

// ------------------------------------------------------------------ people in a frame
const ROTI2D: React.FC<{ rx?: number; ry?: number; torn?: number }> = ({ rx = 165, ry = 70, torn = 0 }) => {
  const spots = Array.from({ length: 16 }, (_, i) => [Math.cos(i * 2.4) * rx * 0.62 * ((i % 5) / 5 + 0.2), Math.sin(i * 2.4) * ry * 0.62 * ((i % 5) / 5 + 0.2), 6 + (i % 4) * 4]);
  const half = (sd: number) => (
    <g transform={`translate(${sd * torn * 34} ${-torn * 8}) rotate(${sd * torn * 10})`}>
      <path d={`M 0 ${-ry} A ${rx} ${ry} 0 0 ${sd > 0 ? 1 : 0} 0 ${ry} L ${sd * 8} ${ry * 0.5} L ${-sd * 6} ${ry * 0.1} L ${sd * 7} ${-ry * 0.4} Z`} fill="#e9cc92" stroke="#7a4a22" strokeWidth={5} strokeLinejoin="round" />
      {spots
        .filter(([x]) => x * sd > 0)
        .map(([x, y, r], i) => (
          <ellipse key={i} cx={x} cy={y} rx={r} ry={r * 0.6} fill="#9a6230" opacity={0.55} />
        ))}
    </g>
  );
  if (torn > 0.01)
    return (
      <g>
        {half(-1)}
        {half(1)}
      </g>
    );
  return (
    <g>
      <ellipse rx={rx} ry={ry} fill="#e9cc92" stroke="#7a4a22" strokeWidth={5} />
      <ellipse rx={rx * 0.86} ry={ry * 0.8} fill="none" stroke="#c89a5a" strokeWidth={4} opacity={0.6} />
      {spots.map(([x, y, r], i) => (
        <ellipse key={i} cx={x} cy={y} rx={r} ry={r * 0.6} fill="#9a6230" opacity={0.55} />
      ))}
    </g>
  );
};
/** A small roti in a puppet's hand (forearm space). */
const handRoti = (k = 1) => (
  <g transform="translate(0 18)" opacity={k}>
    <ellipse rx={30} ry={11} fill="#e9cc92" stroke="#7a4a22" strokeWidth={2.5} />
    <ellipse cx={-8} cy={-2} rx={5} ry={2.5} fill="#9a6230" opacity={0.6} />
    <ellipse cx={10} cy={3} rx={4} ry={2} fill="#9a6230" opacity={0.6} />
  </g>
);

const heroPose = (f: number): Partial<MusafirPose> => {
  const flip = ck(f, FLIP() - 6, FLIP() + 10);
  const reach = Math.sin(flip * Math.PI);
  const worry = f >= DOOR0() ? 1 : 0;
  const give = f >= WIDE0() ? 0 : 0;
  return {
    ...base(f, 3),
    kneel: 0.92,
    lean: 10 + reach * 8,
    headTilt: worry ? -4 : 10,
    armF: [lerp(34, 70, reach) + sn(f, 11) * 3 * (1 - worry), lerp(46, 20, reach)],
    armB: [22 + give, 38],
    brow: worry ? -0.7 : -0.2,
    mouth: "neutral",
    look: worry ? 0.6 : 0.2,
  } as Partial<MusafirPose>;
};
const travPose = (f: number, walking: number): Partial<MusafirPose> => ({
  ...base(f, 17),
  walk: walking,
  step: f / 8,
  lean: 7,
  headTilt: 9,
  armF: [12 + walking * 10 * sn(f, 4), 72],
  armB: [8 - walking * 10 * sn(f, 4), 80],
  brow: -0.6,
  mouth: "neutral",
  eyeOpen: Math.min(0.82, blink(f, 17)),
  look: 0.1,
});

const actorsAt = (f: number): Puppet3DActor[] => {
  const p = placeAt(f);
  if (f >= TIN0() && f < DOOR0()) return []; // the insert on the tin and the roti: no one in frame
  if (p !== "dukan" || f < DUK0() || (f >= UP0() && f < TAVA0()) || (f >= TAVA0() && f < POV0())) {
    if (p === "dukan" && f >= UP0() && f < WAD1()) {
      // still there under the roof as the camera rises away
      return [
        { key: "rotiwala", at: HERO, face: [0.55, 0, 1], h: 1.7, look: ROTIWALA, pose: { ...heroPose(f), headTilt: -6, look: 0.7 } as Partial<MusafirPose>, hero: true, light: "r" },
        { key: "musafir", at: TRAV_OUT, face: [-0.6, 0, -1], h: 1.74, look: MUSAFIR, pose: travPose(f, 0), light: "l" },
      ];
    }
    return [];
  }
  const out: Puppet3DActor[] = [];
  if (f < WIDE0()) {
    out.push({ key: "rotiwala", at: HERO, face: [0.55, 0, 1], h: 1.7, look: ROTIWALA, pose: heroPose(f), hero: true, light: "r" });
    if (f >= DOOR0()) {
      const wk = ik(f, DOOR0() - 10, DOOR0() + 38);
      const at: V3 = [lerp(3.1, TRAV_OUT[0], wk), 0, lerp(2.7, TRAV_OUT[2], wk)];
      out.push({ key: "musafir", at, face: wk < 1 ? [-1, 0, -0.4] : [-0.6, 0, -1], h: 1.74, look: MUSAFIR, pose: travPose(f, wk < 0.98 ? 1 : 0), light: "l" });
    }
    return out;
  }
  // the end: both under the roof; the hungry man eats; the tava is empty
  const eat = 0.5 + 0.5 * Math.sin(f / 9);
  out.push({ key: "rotiwala", at: HERO, face: [0.75, 0, 0.8], h: 1.7, look: ROTIWALA, pose: { ...base(f, 3), kneel: 0.92, lean: 4, headTilt: 2, armF: [18, 30], armB: [14, 26], brow: 0.2, mouth: "smile", look: 0.7 } as Partial<MusafirPose>, hero: true, light: "r" });
  out.push({
    key: "musafir",
    at: TRAV_SIT,
    face: [-1, 0, 0.35],
    h: 1.74,
    look: MUSAFIR,
    pose: { ...base(f, 17), kneel: 0.9, lean: 6, headTilt: 6 + eat * 4, armF: [40 + eat * 18, 100], armB: [30, 90], brow: 0.3, mouth: "smile", look: -0.3 } as Partial<MusafirPose>,
    holdF: handRoti(),
    light: "l",
  });
  return out;
};

// ------------------------------------------------------------------ 3D world
const World: React.FC<{ f: number; ov?: Shot; focusRange?: number }> = ({ f, ov, focusRange }) => {
  const t = f / 30;
  const so = shotAt(f);
  const shot = ov ?? so.shot;
  const place = so.place === "wadi" ? "wadi" : "dukan";
  const actors = actorsAt(f);
  const zara = f >= ZARA0() && f < B("s3-duniya") - 30;
  const zk = zara ? Math.min(ik(f, ZARA0(), ZARA0() + 12), 1 - ik(f, B("s3-duniya") - 44, B("s3-duniya") - 30)) : 0;
  // the stall's light and roti through the film
  const s4 = f >= TAVA0();
  const rotiOn = f < TAVA0() ? true : f < POV0() + 2;
  const flipK = ik(f, FLIP() - 4, FLIP() + 8);
  const puff = s4 ? ik(f, TAVA0() + 2, POV0() - 4) : 0.15 + 0.1 * ck(f, FLIP(), FLIP() + 30);
  const rotiAt: V3 = [ROTI[0], ROTI[1] + Math.sin(flipK * Math.PI) * 0.12, ROTI[2]];
  const focus = so.focus;
  const range = focusRange ?? so.range;
  return (
    <>
      <CameraRig shot={shot} />
      {place === "wadi" && <Wadi t={t} cam={shot.pos} s={wadiState(f)} rings={f >= RAIN0() && f < BIRD0() ? 1 : 0} rainNear={f >= RAIN0() && f < NADI0() ? 1 : f < DUK0() ? 0.4 : undefined} />}
      {place === "dukan" && (
        <Dukan
          t={t}
          cam={shot.pos}
          dusk={s4 ? 0.62 : 0}
          moon={s4 ? 1 : 0}
          rain={s4 ? 0.7 : 1}
          roti={rotiOn ? { at: rotiAt, puff, flip: f < TAVA0() ? flipK : 0 } : null}
          steam={rotiOn ? (s4 ? 0.4 : 1) : 0.35}
          travSteam={f >= WIDE0() ? [TRAV_SIT[0] - 0.2, 0.85, TRAV_SIT[2] + 0.05] : null}
        />
      )}
      {place === "dukan" &&
        actors.map((a) => (
          <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.24} opacity={0.3} />
        ))}
      <PostFX
        focus={zk > 0 ? shot.pos : focus}
        range={zk > 0 ? lerp(range, 0.05, zk) : range}
        bloom={place === "wadi" ? 0.55 : 0.45}
        saturation={place === "wadi" ? 0.22 : 0.2}
        contrast={0.13}
        brightness={place === "dukan" ? 0.02 : 0.01}
      />
    </>
  );
};

// ------------------------------------------------------------------ the 2D layer: puppets, close-ups
const SideLight: React.FC<{ f: number; color: string; cx?: number; cy?: number; o?: number; id: string; r?: number }> = ({ f, color, cx = 0.05, cy = 0.6, o = 0.35, id, r = 0.9 }) => (
  <>
    <defs>
      <radialGradient id={`kk-${id}`} cx={cx} cy={cy} r={r}>
        <stop offset="0" stopColor={color} stopOpacity={o * (0.85 + 0.15 * sn(f, 2.3))} />
        <stop offset="1" stopColor={color} stopOpacity={0} />
      </radialGradient>
    </defs>
    <rect width={VW} height={VH} fill={`url(#kk-${id})`} style={{ mixBlendMode: "screen" }} />
  </>
);
/** Rain streaks drawn over a close-up (in front of the face, soft). */
const RainFront: React.FC<{ f: number; n?: number; o?: number }> = ({ f, n = 70, o = 0.35 }) => (
  <g opacity={o}>
    {Array.from({ length: n }, (_, i) => {
      const x = ((i * 157.3) % VW) + ((f * 2.2) % 40);
      const y = (((i * 389.7 + f * (58 + (i % 5) * 9)) % (VH + 200)) + VH + 200) % (VH + 200) - 100;
      return <line key={i} x1={x} y1={y} x2={x + 6} y2={y + 70 + (i % 4) * 20} stroke="#dfe8e6" strokeWidth={2 + (i % 3)} strokeLinecap="round" />;
    })}
  </g>
);
/** 2D steam wisps rising from a point (local coordinates). */
const SteamWisps: React.FC<{ f: number; x: number; y: number; s?: number; o?: number }> = ({ f, x, y, s = 1, o = 0.5 }) => (
  <g opacity={o}>
    {Array.from({ length: 5 }, (_, i) => {
      const k = ((f / 40 + i / 5) % 1 + 1) % 1;
      const yy = y - k * 260 * s;
      const xx = x + (i - 2) * 34 * s + Math.sin(f / 13 + i) * 18 * s;
      return (
        <path
          key={i}
          d={`M ${xx} ${yy + 60 * s} q ${-22 * s} ${-30 * s} 0 ${-60 * s} q ${22 * s} ${-30 * s} 0 ${-60 * s}`}
          fill="none"
          stroke="#ffffff"
          strokeWidth={10 * s}
          strokeLinecap="round"
          opacity={Math.sin(k * Math.PI) * 0.8}
        />
      );
    })}
  </g>
);

const FaceCU: React.FC<{ f: number; a: number; b: number; look: Partial<Look>; p: Partial<FrontPose>; light?: "l" | "r"; seed?: number; push?: number; dark?: number; y?: number; held?: React.ReactNode }> = ({
  f,
  a,
  b,
  look,
  p,
  light = "l",
  seed = 5,
  push = 0.2,
  dark = 0.3,
  y = 1580,
  held,
}) => {
  const k = ck(f, a, b);
  const s = 1.7 + push * io(k);
  const x = VW / 2 + sn(f, 46) * 12 + (1 - io(k)) * 18;
  const yy = y + sn(f, 53) * 6;
  return (
    <>
      <rect width={VW} height={VH} fill="#0a0c0c" opacity={dark} />
      <g transform={`translate(${x} ${yy})`}>
        <MusafirFront x={0} y={0} s={s} look={look} pose={{ t: f / 30, eyeOpen: blink(f, seed), ...p }} light={light} held={held} />
      </g>
    </>
  );
};

const Picture: React.FC<{ f: number; ctx?: SceneCtx }> = ({ f }) => {
  const p = placeAt(f);
  if (p === "faceRoti") {
    // "De di… to kal?": he holds the last roti at his chest, looks at it, then up at the man
    const up = ik(f, T("s2-roti", 2, 0.45), T("s2-roti", 2, 0.75));
    return (
      <>
        <FaceCU
          f={f}
          a={FACE0()}
          b={UP0()}
          look={ROTIWALA}
          seed={3}
          light="l"
          push={0.25}
          dark={0.28}
          p={{ hands: "hold", handsUp: 0.92, holdW: 150, brow: -0.9, wide: 0.15, lookX: lerp(0.0, 0.55, up), lookY: lerp(0.65, 0.0, up), mouth: "sad", tilt: lerp(6, -2, up), turn: lerp(-0.05, 0.12, up) }}
          held={<ROTI2D rx={150} ry={64} />}
        />
        <SideLight f={f} id="chulha" color="#ff9a48" cx={0.15} cy={0.95} r={0.75} o={0.42} />
        <RainFront f={f} n={40} o={0.18} />
      </>
    );
  }
  if (p === "pov") {
    // his POV of the gift: the roti wala holds it out to us, it leaves his hands
    const take = ik(f, TAKE() - 6, TAKE() + 8);
    const reach = ik(f, POV0(), POV0() + 14);
    return (
      <>
        <FaceCU
          f={f}
          a={POV0()}
          b={CARD0()}
          look={ROTIWALA}
          seed={3}
          light="l"
          push={0.3}
          dark={0.25}
          p={{ hands: "hold", handsUp: lerp(0.7, 1, reach) * (1 - take * 0.5), holdW: 160, brow: 0.35, wide: 0.1, lookX: 0, lookY: 0.05, mouth: take > 0.5 ? "smile" : "neutral", tilt: 3, turn: 0.04 }}
          held={
            <g transform={`translate(${take * 60} ${-40 + take * 420})`} opacity={1 - take * 0.9}>
              <ROTI2D rx={160} ry={lerp(70, 150, reach)} />
              <SteamWisps f={f} x={0} y={-70} s={1} o={0.55} />
            </g>
          }
        />
        <SideLight f={f} id="pov" color="#ff9a48" cx={0.2} cy={0.9} r={0.8} o={0.45} />
        <RainFront f={f} n={40} o={0.16} />
      </>
    );
  }
  if (p === "faceMusafir") {
    // the hungry man with the warm roti, torn in two, steam rising
    const torn = ik(f, CARD1(), CARD1() + 14);
    return (
      <>
        <FaceCU
          f={f}
          a={CARD1()}
          b={WIDE0()}
          look={MUSAFIR}
          seed={17}
          light="r"
          push={0.22}
          dark={0.3}
          p={{ hands: "hold", handsUp: 0.95, holdW: 170, brow: 0.5, wide: 0, lookX: -0.05, lookY: 0.55, mouth: "smile", tilt: -4, turn: -0.06, eyeOpen: lerp(1, 0.55, ik(f, CARD1() + 10, CARD1() + 28)) }}
          held={
            <g>
              <ROTI2D rx={150} ry={64} torn={torn} />
              <SteamWisps f={f} x={0} y={-60} s={1.1} o={0.6} />
            </g>
          }
        />
        <SideLight f={f} id="m-chulha" color="#ff9a48" cx={0.85} cy={0.95} r={0.75} o={0.4} />
        <RainFront f={f} n={40} o={0.16} />
      </>
    );
  }
  const actors = actorsAt(f);
  if (!actors.length) return null;
  const dusk = f >= TAVA0();
  return <Puppets3D shot={shotAt(f).shot} actors={actors} heroMinPx={0} filter={() => (dusk ? "brightness(0.8) saturate(0.95)" : "brightness(0.9) saturate(0.92)")} />;
};

// ------------------------------------------------------------------ Hadith card (Arabic from films/kabhi-khaali-na-hone-wala-haath/source.md)
const CARDS = (): CardDef[] => [
  {
    from: CARD0(),
    to: CARD1(),
    arabic: ["أَنْفِقْ أُنْفِقْ عَلَيْكَ"],
    translit: "Anfiq, unfiq 'alayk.",
    tarjuma: { ur: "Kharch karo, Main tum par kharch karunga.", en: "Spend, and I will spend on you." },
  },
];
const cardAt = (f: number) => CARDS().find((c) => f >= c.from && f < c.to);
const CardLayer: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  useAmiriQuran();
  const c = cardAt(f);
  if (!c) return null;
  const k = Math.min(interpolate(f, [c.from, c.from + 12], [0, 1], { extrapolateRight: "clamp" }), interpolate(f, [c.to - 10, c.to], [1, 0], { extrapolateLeft: "clamp" }));
  const sweep = interpolate(f, [c.from + 6, LN("s4-di", 2) - 4], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return <HadithCard c={c} lang={lang} k={k} t={f / 30} sweep={sweep} source="Sahih al-Bukhari 4684 · 7419" arSize={112} trSize={56} />;
};

// ------------------------------------------------------------------ overlay
const textStyle = (size: number, color = "#ffd25a"): React.CSSProperties => ({
  fontFamily: "Inter, 'DejaVu Sans', sans-serif",
  fontWeight: 900,
  fontSize: size,
  color,
  textAlign: "center",
  WebkitTextStroke: `${Math.round(size / 9)}px #14100a`,
  paintOrder: "stroke fill",
  textShadow: "0 8px 18px rgba(0,0,0,0.5)",
});
/** Soft dips where the place changes (~0.5 s). */
const DIPS = (): { at: number; col: string; w: number }[] => [
  { at: DUK0(), col: "#c8d0c8", w: 8 },
  { at: FACE0(), col: "#2c2620", w: 6 },
  { at: UP0(), col: "#2c2620", w: 6 },
  { at: WAD1(), col: "#2a3030", w: 9 },
  { at: TAVA0(), col: "#fff4d8", w: 9 },
  { at: POV0(), col: "#3a2618", w: 6 },
  { at: CARD1(), col: "#3a2618", w: 6 },
  { at: WIDE0(), col: "#2c2620", w: 7 },
];
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  useAmiriQuran();
  const dip = Math.max(0, ...DIPS().map((d) => 1 - Math.abs(f - d.at) / d.w));
  const dipCol = DIPS().reduce((b, d) => (Math.abs(f - d.at) < Math.abs(f - b.at) ? d : b)).col;
  const zEnd = B("s3-duniya") - 30;
  return (
    <AbsoluteFill>
      {f >= DUK0() && f < TIN0() && (
        <AbsoluteFill style={{ alignItems: "flex-start", justifyContent: "flex-start", padding: "120px 0 0 70px", opacity: interpolate(f, [DUK0() + 6, DUK0() + 16, TIN0() - 10, TIN0()], [0, 0.9, 0.9, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
          <div style={{ ...textStyle(40, "#f2f0e2"), WebkitTextStroke: "5px #14100a", letterSpacing: 2 }}>{tr(lang, { ur: "EK MISAAL", en: "AN EXAMPLE" })}</div>
        </AbsoluteFill>
      )}
      {f >= FACE0() + 4 && f < UP0() && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 200, opacity: interpolate(f, [FACE0() + 4, FACE0() + 14, UP0() - 8, UP0()], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
          <div style={{ ...textStyle(84, "#fff4d8"), maxWidth: 940, lineHeight: 1.08, fontStyle: "italic" }}>{tr(lang, { ur: "“De di… to kal?”", en: "“If I give it… tomorrow?”" })}</div>
        </AbsoluteFill>
      )}
      {f >= ZARA0() && f < zEnd && (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: interpolate(f, [ZARA0(), ZARA0() + 10, zEnd - 12, zEnd], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
          <div style={{ ...textStyle(124, "#ffe28a"), maxWidth: 1000, lineHeight: 1.02, letterSpacing: 1, transform: `scale(${1 + (f - ZARA0()) * 0.0015})`, textShadow: "0 0 34px rgba(255,200,110,0.55), 0 8px 18px rgba(0,0,0,0.5)" }}>
            {tr(lang, { ur: "ZARA BHI KAM NAHI HUA", en: "NOT LESSENED AT ALL" })}
          </div>
        </AbsoluteFill>
      )}
      <CardLayer f={f} lang={lang} />
      {f >= END0() && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 170, opacity: Math.min(1, (f - END0()) / 12) }}>
          <div style={{ ...textStyle(88), maxWidth: 1000, lineHeight: 1.08 }}>{tr(lang, { ur: "Aur aap… aaj kya denge?", en: "And you… what will you give today?" })}</div>
          <div style={{ ...textStyle(34, "#f2f0e2"), WebkitTextStroke: "4px #14100a", marginTop: 18, maxWidth: 900 }}>Sahih al-Bukhari 7419 · 4684</div>
        </AbsoluteFill>
      )}
      {dip > 0 && <AbsoluteFill style={{ background: dipCol, opacity: io(dip) }} />}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ cover (a real frame + the gold Arabic card)
const FilmCover: React.FC<{ lang: Lang }> = ({ lang }) => {
  useAmiriQuran();
  const f = T("s2-roti", 2, 0.3);
  const shot = shotAt(f).shot;
  const c = CARDS()[0];
  return (
    <AbsoluteFill style={{ background: "#141a18" }}>
      <World3D w={VW} h={VH}>
        <World f={f} ov={shot} focusRange={0.2} />
      </World3D>
      <AbsoluteFill>
        <svg width={VW} height={VH}>
          <g transform={`translate(${VW / 2} 1640)`}>
            <MusafirFront x={0} y={0} s={1.95} look={ROTIWALA} pose={{ t: 1, eyeOpen: 1, hands: "hold", handsUp: 0.92, holdW: 150, brow: -0.95, wide: 0.25, lookX: 0.35, lookY: 0.25, mouth: "sad", tilt: 4, turn: 0.08 }} light="l" held={<ROTI2D rx={150} ry={64} />} />
          </g>
          <SideLight f={0} id="cover" color="#ff9a48" cx={0.15} cy={0.95} r={0.75} o={0.45} />
          <RainFront f={7} n={50} o={0.2} />
        </svg>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(rgba(10,14,12,0.72) 0%, rgba(10,14,12,0) 24%, rgba(10,14,12,0) 70%, rgba(10,14,12,0.55) 100%)" }} />
      <AbsoluteFill style={{ alignItems: "center", paddingTop: 90 }}>
        <div style={{ ...textStyle(100, "#ffe28a"), maxWidth: 1000, lineHeight: 1.06 }}>{tr(lang, { ur: "Aakhri roti…", en: "My last roti…" })}<br />{tr(lang, { ur: "de doon?", en: "give it away?" })}</div>
      </AbsoluteFill>
      <div style={{ position: "absolute", left: 70, right: 70, top: 360, height: 300, borderRadius: 30, background: "#d8a032", padding: 14, boxShadow: "0 30px 60px rgba(0,0,0,0.55), 0 0 90px rgba(255,200,120,0.4)" }}>
        <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: 20, background: "radial-gradient(circle at 50% 50%, #fffaf0 0%, #fbefd4 70%, #f3dfb6 100%)" }}>
          <div style={{ position: "absolute", inset: 18, borderRadius: 12, border: "4px solid #d8a032" }} />
          <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
            {c.arabic.map((x, i) => (
              <div key={i} style={{ fontFamily: "AmiriQuran, serif", fontSize: 84, lineHeight: 1.3, marginTop: -64, direction: "rtl", color: "#8a5206", textShadow: "0 2px 0 #fff6dc, 0 0 18px rgba(255,190,90,0.5)" }}>
                {x}
              </div>
            ))}
            <div style={{ position: "absolute", bottom: 22, fontFamily: "Inter, 'DejaVu Sans', sans-serif", fontWeight: 800, fontSize: 28, color: "#a87420", letterSpacing: 1 }}>Sahih al-Bukhari 4684</div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (real CC0 recordings in public/sfx/real)
const sfx = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const sfxList = (): FilmVisuals["sfx"] => [
  sfx("storm-wind.mp3", 0, 0.28, DUK0()),
  sfx("rain.mp3", 0, 0.22, DUK0()),
  sfx("thunder.mp3", 14, 0.35),
  sfx("thunder.mp3", 90, 0.25),
  sfx("magic-shimmer.mp3", T("s1-hook", 0, 0.45), 0.2),
  sfx("rain.mp3", DUK0(), 0.34, WAD1()),
  sfx("fire-crackle.mp3", DUK0(), 0.16, WAD1()),
  sfx("footsteps-mud.mp3", DOOR0() - 8, 0.25, DOOR0() + 40),
  sfx("heartbeat-slow.mp3", FACE0(), 0.22, UP0()),
  sfx("storm-wind.mp3", WAD1(), 0.2, RAIN0()),
  sfx("thunder.mp3", WAD1() + 8, 0.3),
  sfx("rain.mp3", RAIN0(), 0.3, NADI0()),
  sfx("river.mp3", NADI0(), 0.3, BIRD0()),
  sfx("birds.mp3", BIRD0() - 6, 0.26, RISE0() + 20),
  sfx("flock.mp3", RISE0() - 10, 0.18, RISE0() + 40),
  sfx("crickets.mp3", ZARA0() - 30, 0.14, B("s3-duniya")),
  sfx("magic-shimmer.mp3", ZARA0() - 4, 0.28),
  sfx("fire-crackle.mp3", TAVA0(), 0.2, CARD0()),
  sfx("rain.mp3", TAVA0(), 0.22, CARD0()),
  sfx("rain.mp3", CARD1(), 0.26, B("s4-di") + 300),
  sfx("fire-crackle.mp3", CARD1(), 0.1, B("s4-di") + 300),
  { file: "sfx/chime.wav", at: END0(), volume: 0.3 },
];

const beatsOf = (id: SId) => Object.keys(L).filter((k) => k.startsWith(id + "#")).sort().map((k) => L[k]);
const scene = (id: SId): SceneVisual => ({
  nominal: [A(id), B(id)],
  beats: beatsOf(id),
  world: (f) => <World f={f} />,
  render: (f, ctx) => <Picture f={f} ctx={ctx} />,
});

export const kabhiKhaaliVisuals: FilmVisuals = {
  scenes: Object.fromEntries(SIDS.map((id) => [id, scene(id)])),
  sfx: sfxList(),
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
  thumbnails: [FilmCover],
  noCaptions: (f) => !!cardAt(f) || (f >= ZARA0() && f < B("s3-duniya") - 30) || (f >= FACE0() + 4 && f < UP0()),
  inspect: (f: number) => {
    const p = placeAt(f);
    if (cardAt(f)) return null;
    const a = actorsAt(f);
    return {
      closeUp: p === "faceRoti" || p === "pov" || p === "faceMusafir",
      shot: shotAt(f).shot,
      actors: a.map((x) => ({ key: x.key, at: x.at, h: x.pose.kneel ? x.h * 0.62 : x.h, face: x.face })),
      solids: [],
    };
  },
};

// ------------------------------------------------------------------ turnaround sheet (docs/turnarounds/kabhi-khaali-1.jpg)
export const KabhiKhaaliSheet: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(#dfe6de, #a8b4a6)" }}>
    <svg width={1920} height={1080}>
      {[ROTIWALA, MUSAFIR].map((lk, r) =>
        [
          { brow: 0, mouth: "neutral", lookX: 0, turn: 0 },
          { brow: -0.9, mouth: "sad", lookX: 0.4, turn: 0.15 },
          { brow: 0.4, mouth: "smile", lookX: -0.2, turn: -0.12 },
        ].map((pp, c) => (
          <g key={`${r}-${c}`} transform={`translate(${180 + c * 300 + r * 960} 860)`}>
            <MusafirFront x={0} y={0} s={0.56} look={lk} pose={{ t: 0, eyeOpen: 1, ...(pp as Partial<FrontPose>) }} light="l" />
          </g>
        )),
      )}
    </svg>
  </AbsoluteFill>
);
