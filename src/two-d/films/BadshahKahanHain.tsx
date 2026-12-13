// Badshah Kahan Hain? (badshah-kahan-hain): Sahih al-Bukhari 7382. Hybrid 3D, tasawwur (imagination):
//  - the hall of kings (KingsHall): black basalt, gold pillars, four thrones of four kingdoms on one dais.
//    Alive: fires lit, four kings standing proud before their thrones (2.5D cut-outs). Empty: cold, dust, crowns on the floor.
//  - a balcony over an endless army (ArmyField) under a red-gold dusk.
//  - the heavens (CosmosSky + Earth3D + SkyScroll): the earth drawn in (shrinks into the dark), the sky rolled up like a scroll.
// Signature: the hook's crown slamming into the dust before the empty thrones, replayed on "Phir farmayega", then the
// gold Arabic card أَنَا الْمَلِكُ أَيْنَ مُلُوكُ الأَرْضِ.
// Islamic rules: Allah is never shown in any form (no hand, no shape, no light-figure, no voice): only the earth, the sky,
// the kings' things; the narrator reports His words. "Rasoolullah ﷺ ne bataya" = a Hadith badge. The kings are unnamed
// and say no words (the Hadith gives them none): they act. Nominal frames = the Urdu voice (BadshahKahanHainClock.ts).

import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx, type SceneVisual } from "../film/types";
import { useAmiriQuran } from "../film/Tilawat";
import { blink, VH, VW } from "../kit";
import { BASE_POSE, Musafir, type Look, type MusafirPose } from "../Musafir";
import { MusafirFront, type FrontPose } from "../FrontFace";
import { makeFace } from "../faces";
import { Blob, CameraRig, moveShot, PostFX, project, shotCamera, World3D, type Shot, type V3 } from "../../three-d/library/World3D";
import { Crown3D } from "../../three-d/library/Palace3D";
import { ArmyField, BALCONY_Y, CosmosSky, CROWN_FLOOR, DAIS_H, DAIS_Z, DustBurst, Earth3D, KingsHall, SkyScroll, THRONE_X } from "../../three-d/library/Badshah3D";
import { HadithCard, type CardDef } from "./EkDubki";
import { L, R } from "./BadshahKahanHainClock";
import TIMING from "../../../public/voice/badshah-kahan-hain/timing.json";

type Sid = keyof typeof R;
const SIDS = Object.keys(R) as Sid[];
const A = (id: Sid) => R[id][0];
const B = (id: Sid) => R[id][1];
const LN = (id: Sid, i: number) => L[`${id}#${i}`] ?? A(id);
const LEN = (id: Sid, i: number) => Math.round(((TIMING.lines as Record<string, { seconds: number }>)[`${id}#${i}`]?.seconds ?? 2) * 30);
const P = (id: Sid, i: number, k: number) => LN(id, i) + Math.round(LEN(id, i) * k);
const ck = (f: number, a: number, b: number) => Math.max(0, Math.min(1, (f - a) / Math.max(1, b - a)));
const io = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const sn = (f: number, p: number, ph = 0) => Math.sin(f / p + ph);
const inR = (f: number, a: number, b: number) => f >= a && f < b;
const sh = (pos: V3, at: V3, fov = 42): Shot => ({ pos, at, fov });

// ------------------------------------------------------------------ the beats (Urdu word times)
const T = {
  slam: 12, // the hook's crown hits the floor
  lekin: P("s2-sawal", 0, 0.6), // "…lekin kaun poochega?"
  alive: A("s3-badshah"),
  lashkar: P("s3-badshah", 0, 0.7), // "…hazaaron ke lashkar"
  laga: LN("s3-badshah", 1), // "Har ek ko laga, yeh zameen uski hai…"
  mitti: P("s3-badshah", 1, 0.56), // "…phir sab mitti mein chale gaye"
  space: A("s4-qayamat"),
  badgeEnd: P("s4-qayamat", 0, 0.32),
  mutthi: P("s4-qayamat", 0, 0.7), // "…mutthi mein le lega"
  scroll: LN("s4-qayamat", 1), // "…aur aasman ko … lapet dega"
  replay: A("s5-malik"), // "Phir farmayega:" (the hook's shot again)
  card: P("s5-malik", 0, 0.27), // "Main hoon Badshah…"
  cardEnd: LN("s5-malik", 0) + LEN("s5-malik", 0) + 4,
  sawal: LN("s6-sawal", 0),
};
const SLAM2 = T.replay + T.slam;

// ------------------------------------------------------------------ the four kings (faceKeys in films/LOOKS-LOG.md)
const K1: Partial<Look> = {
  // desert king: deep red robe, gold vest, white turban, black boxed beard
  ...makeFace(7101, { age: 0.45 }),
  jaw: "heavy",
  beardStyle: "boxed",
  browStyle: "straight",
  lid: 0.3,
  robe: "#a8201c",
  robeShade: "#7a1612",
  vest: "#e0b03a",
  sash: "#1a1a1a",
  headwear: "turban",
  turban: "#f6f1e6",
  turbanShade: "#d8d0c0",
  crown: "#e8b830",
  build: 1.12,
  height: 1.03,
};
const K2: Partial<Look> = {
  // Persian-style king: turquoise silk, dark-blue turban, long grey beard
  ...makeFace(7102, { age: 0.72 }),
  beardStyle: "long",
  cheeks: "hollow",
  faceWidth: 0.92,
  robe: "#127a7a",
  robeShade: "#0c5a5a",
  vest: "#e8c860",
  sash: "#7a1a2a",
  headwear: "turban",
  turban: "#1a2a6a",
  turbanShade: "#121e4c",
  crown: "#e8c050",
  build: 0.95,
  height: 1.0,
};
const K3: Partial<Look> = {
  // Roman-style emperor: purple robe, bare head with short hair, short beard
  ...makeFace(7103, { age: 0.5 }),
  beardStyle: "short",
  jaw: "narrow",
  robe: "#5a1a6a",
  robeShade: "#40104c",
  vest: "#e0c070",
  sash: "#e0c070",
  headwear: "none",
  hair: 1,
  crown: "#e8b830",
  build: 1.0,
  height: 1.04,
};
const K4: Partial<Look> = {
  // Hindustani maharaja: saffron, pink turban, handlebar moustache
  ...makeFace(7104, { age: 0.4 }),
  beardStyle: "short",
  moustache: "handlebar",
  faceWidth: 1.08,
  cheeks: "high",
  robe: "#d8701a",
  robeShade: "#a85212",
  vest: "#2a6a3a",
  sash: "#f0d070",
  headwear: "turban",
  turban: "#e8508a",
  turbanShade: "#b83a6a",
  crown: "#f0d070",
  build: 1.18,
  height: 1.0,
};
const KINGS = [K1, K2, K3, K4];
const KING_Z = DAIS_Z - 0.9;
const kingAt = (i: number): V3 => [THRONE_X[i], DAIS_H, KING_Z];
/** Each king turns to dust in turn on "phir sab mitti mein chale gaye". */
const fadeK = (f: number, i: number) => ck(f, T.mitti + i * 9, T.mitti + i * 9 + 22);
const BAL_KING: V3 = [0.3, BALCONY_Y, 1.6];

// ------------------------------------------------------------------ the crowns
type CrownState = { at: V3; tilt: number; spin: number; dust: number };
/** A crown dropped from height h at frame f0 onto floor y: falls, bounces, tips onto its side, wobbles, rests. */
const dropCrown = (f: number, f0: number, x: number, y: number, z: number, h: number, side = 1, fall = 12): CrownState => {
  const d = f - f0;
  if (d < fall) {
    const k = Math.max(0, d) / fall;
    return { at: [x, y + h * (1 - k * k), z], tilt: 0.25 * k, spin: d * 0.03, dust: 0 };
  }
  const e = d - fall;
  const bounce = e < 8 ? 0.16 * Math.sin((e / 8) * Math.PI) : 0;
  const tip = Math.min(1, e / 14);
  const wob = Math.exp(-e / 18) * Math.sin(e / 2.2) * 0.25;
  return { at: [x + side * 0.08 * tip, y + bounce, z], tilt: side * (1.1 * tip + wob), spin: 0.36 + 0.12 * Math.exp(-e / 20) * Math.sin(e / 3), dust: ck(e, 0, 34) };
};
const hookCrown = (f: number) => dropCrown(f, f >= T.replay ? T.replay : 0, CROWN_FLOOR[0], 0, CROWN_FLOOR[2], 3.4);
const kingCrown = (f: number, i: number) => dropCrown(f, T.mitti + i * 9 + 10, THRONE_X[i] + 0.1, DAIS_H, KING_Z + 0.2, 1.9, i % 2 ? -1 : 1, 10);
const CrownAt: React.FC<{ c: CrownState; t: number; s?: number; glow?: number }> = ({ c, t, s = 0.25, glow = 0 }) => (
  <group position={c.at} rotation={[0, c.spin, c.tilt]}>
    <group position={[0, s * 0.35 * Math.min(1, Math.abs(c.tilt)), 0]}>
      <Crown3D at={[0, 0, 0]} t={0} s={s} glow={glow} />
    </group>
  </group>
);

// ------------------------------------------------------------------ places and shots
type Place = "hall" | "army" | "space" | "sky";
type Kind = "w" | "cu";
type Seg = { a: number; b: number; kind: Kind; place: Place; s0: Shot; s1: Shot; hero?: number; life?: number; cold?: number };
const HOOK0 = sh([1.15, 0.32, -6.1], [0.2, 0.95, -11.5], 40);
const HOOK1 = sh([0.85, 0.3, -6.9], [0.2, 0.75, -11.5], 37);
const CU_K4 = sh([THRONE_X[3] - 0.4, 2.8, -10.5], [THRONE_X[3], 2.6, -16], 38);
const SEGS: Seg[] = [
  // s1: the empty cold hall, low on the floor: a crown falls out of the dark and slams into the dust
  { a: 0, b: B("s1-hook"), kind: "w", place: "hall", life: 0, cold: 1, s0: HOOK0, s1: HOOK1 },
  // s2: crane up from the crown on the floor to the four empty thrones in the dust
  { a: A("s2-sawal"), b: T.lekin, kind: "w", place: "hall", life: 0, cold: 1, s0: sh([0.9, 0.45, -7.0], [0.2, 0.3, -9.6], 44), s1: sh([0.2, 3.4, -4.2], [0, 2.0, -15], 52) },
  // ... "lekin kaun poochega?": push in on the middle of the empty dais
  { a: T.lekin, b: B("s2-sawal"), kind: "w", place: "hall", life: 0, cold: 1, s0: sh([0.3, 2.6, -8.2], [0, 2.3, -16], 46), s1: sh([0.0, 2.4, -10.4], [0, 2.5, -16], 40) },
  // s3: the hall alive: track along the four kings standing before their thrones
  { a: T.alive, b: T.lashkar, kind: "w", place: "hall", life: 1, hero: 300, s0: sh([-6.4, 2.1, -7.6], [-4.4, 2.0, -14.5], 44), s1: sh([3.6, 2.2, -7.9], [5.6, 2.0, -14.5], 44) },
  // ... "hazaaron ke lashkar": over a king's shoulder on his balcony, the endless army below
  { a: T.lashkar, b: T.laga, kind: "w", place: "army", hero: 520, s0: sh([1.0, 5.7, 3.6], [-0.4, 3.2, -30], 50), s1: sh([1.6, 6.0, 3.2], [-1.6, 2.4, -34], 54) },
  // ... "yeh zameen uski hai": the maharaja's proud laughing face
  { a: T.laga, b: T.mitti, kind: "cu", place: "hall", life: 1, s0: CU_K4, s1: CU_K4 },
  // ... "phir sab mitti mein chale gaye": the whole dais; one by one the kings turn to dust, the crowns drop, the fires die
  { a: T.mitti, b: B("s3-badshah"), kind: "w", place: "hall", life: 1, hero: 210, s0: sh([0, 3.6, 0.5], [0, 2.1, -15], 52), s1: sh([0, 3.0, -2.5], [0, 1.8, -15], 50) },
  // s4: the earth in the dark; on "mutthi mein le lega" it is drawn in, smaller and smaller, into the dark
  { a: T.space, b: T.scroll, kind: "w", place: "space", s0: sh([0, 0.8, 9], [0, 0, -12], 46), s1: sh([0, 0.3, 4], [0, 0, -14], 44) },
  // ... "aasman ko … lapet dega": the sky of stars rolls up like a scroll
  { a: T.scroll, b: B("s4-qayamat"), kind: "w", place: "sky", s0: sh([0, 0, 8.6], [0, 0, 0], 52), s1: sh([0, 0, 9.4], [0, 0, 0], 54) },
  // s5: the hook replayed: the crown slams into the dust again; the card comes on "Main hoon Badshah"
  { a: T.replay, b: T.cardEnd, kind: "w", place: "hall", life: 0, cold: 1, s0: HOOK0, s1: HOOK1 },
  // ... the silence: the whole empty hall, the crown lying in the dust
  { a: T.cardEnd, b: B("s5-malik"), kind: "w", place: "hall", life: 0, cold: 1, s0: sh([0, 4.2, 2.0], [0, 1.4, -14], 54), s1: sh([0, 3.8, 0.6], [0, 1.4, -14], 52) },
  // s6: "Aur aap…": slow push down to the crown on the floor, a little warmth back in the light
  { a: A("s6-sawal"), b: B("s6-sawal") + 420, kind: "w", place: "hall", life: 0, cold: 0.6, s0: sh([1.2, 1.1, -5.4], [0.2, 0.2, -9.6], 44), s1: sh([0.7, 0.42, -7.6], [0.2, 0.2, -9.6], 38) },
];
const segAt = (f: number) => SEGS.find((s) => f >= s.a && f < s.b) ?? SEGS[SEGS.length - 1];
const kindAt = (f: number): Kind => segAt(f).kind;
const placeAt = (f: number): Place => segAt(f).place;
/** life of the hall: 1 alive, falling to 0 as the kings turn to dust. */
const lifeAt = (f: number) => {
  const s = segAt(f);
  if (inR(f, T.mitti, B("s3-badshah"))) return 1 - ck(f, T.mitti + 20, T.mitti + 70);
  return s.life ?? 0;
};
const quakeAt = (f: number) => 0.06 * Math.exp(-Math.max(0, f - T.slam) / 5) * (f >= T.slam && f < T.slam + 20 ? 1 : 0) + 0.06 * Math.exp(-Math.max(0, f - SLAM2) / 5) * (f >= SLAM2 && f < SLAM2 + 20 ? 1 : 0) + (inR(f, T.mutthi, T.scroll) ? 0.02 : 0);
const shotAt = (f: number): Shot => {
  const s = segAt(f);
  const m = moveShot(f, s.a, s.b, s.s0, s.s1);
  const k = quakeAt(f);
  return { ...m, pos: [m.pos[0] + sn(f, 29) * 0.016 + sn(f, 1.3) * k, m.pos[1] + sn(f, 37) * 0.012 + sn(f, 1.7, 1) * k, m.pos[2] + sn(f, 43) * 0.012] };
};
const CUTS = SEGS.map((s) => s.a).filter((a) => a > 0);

// ------------------------------------------------------------------ poses
const pose = (f: number, p: Partial<MusafirPose>, seed = 0): MusafirPose => ({ ...BASE_POSE, time: f / 30, eyeOpen: blink(f, seed), ...p });
const kingPose = (f: number, i: number): Partial<MusafirPose> => {
  const fd = fadeK(f, i);
  if (fd > 0)
    // the dust takes him: he sags, looks down at his hands
    return { lean: 10 * fd, headTilt: 14 * fd, armF: [30, 40], armB: [20, 30], brow: -0.8, mouth: "open", look: 0 };
  const g = [
    // desert king: sweeps his arm over "his" land
    { lean: -6, headTilt: -8, armF: [70 + 25 * sn(f, 13), 10], armB: [-10, 70], brow: 0.3, mouth: "smile" as const },
    // old Persian: chin up, both hands behind
    { lean: -4, headTilt: -12 + 2 * sn(f, 19), armF: [-24, 60], armB: [-30, 60], brow: 0.1, mouth: "neutral" as const },
    // emperor: points forward, commanding
    { lean: 3, headTilt: -4, armF: [96 + 6 * sn(f, 9), 4], armB: [-14, 40], brow: -0.4, mouth: "open" as const },
    // maharaja: hands on hips, laughing
    { lean: -10 + 3 * sn(f, 4), headTilt: -14 + 4 * sn(f, 3.4), armF: [-40, 110], armB: [-40, 110], brow: 0.5, mouth: (sn(f, 2.4) > 0 ? "open" : "smile") as "open" | "smile" },
  ][i];
  return { ...g, armF: g.armF as [number, number], armB: g.armB as [number, number], look: 0 };
};
const balconyPose = (f: number): Partial<MusafirPose> => ({ lean: -4, headTilt: -4, armF: [80 + 20 * io(ck(f, T.lashkar, T.lashkar + 30)), 6], armB: [-10, 40], brow: 0.3, mouth: "smile", look: 0 });

// ------------------------------------------------------------------ actors
type Actor = { key: string; at: V3; h: number; face: V3; hero?: boolean; o?: number; draw: (s: number, flip: boolean, back: boolean) => React.ReactNode };
const puppet = (f: number, look: Partial<Look>, p: Partial<MusafirPose>, seed: number, light: "l" | "r" = "r") => (s: number, flip: boolean, back: boolean) => (
  <Musafir x={0} y={0} scale={s / 370} flip={flip} look={look} pose={pose(f, p, seed)} light={light} noShadow back={back} />
);
const kingsVisible = (f: number) => f >= T.alive && f < B("s3-badshah");
const actorsAt = (f: number): Actor[] => {
  const place = placeAt(f);
  if (place === "army") return [{ key: "bal", at: BAL_KING, h: 1.8, face: [0.1, 0, -1], hero: true, draw: puppet(f, K1, balconyPose(f), 21, "l") }];
  if (place !== "hall" || !kingsVisible(f)) return [];
  return KINGS.map((look, i) => ({
    key: `k${i}`,
    at: kingAt(i),
    h: 1.78,
    face: [(i - 1.5) * -0.12, 0, 1] as V3,
    hero: true,
    o: 1 - fadeK(f, i),
    // without his crown once it has dropped
    draw: puppet(f, fadeK(f, i) > 0.4 ? { ...look, crown: undefined } : look, kingPose(f, i), 31 + i, i < 2 ? "l" : "r"),
  }));
};

// ------------------------------------------------------------------ 3D world
const World: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const shot = shotAt(f);
  const place = placeAt(f);
  const seg = segAt(f);
  if (place === "army")
    return (
      <>
        <CameraRig shot={shot} />
        <ArmyField t={t} />
        <PostFX focus={[0, 2, -20]} range={40} bloom={0.45} saturation={0.22} contrast={0.16} brightness={0} />
      </>
    );
  if (place === "space") {
    const k = io(ck(f, T.mutthi, T.scroll - 4));
    return (
      <>
        <CameraRig shot={shot} />
        <CosmosSky t={t} pull={k} />
        <Earth3D at={[0, 0, -12]} r={3.6} t={t} k={k} />
        <PostFX focus={[0, 0, -12]} range={60} bloom={0.7} saturation={0.15} contrast={0.2} brightness={0} />
      </>
    );
  }
  if (place === "sky") {
    const k = io(ck(f, T.scroll + 6, B("s4-qayamat") - 6));
    return (
      <>
        <CameraRig shot={shot} />
        <CosmosSky t={t} dim={1} />
        <SkyScroll at={[0, 0, 0]} w={7.4} h={11} k={k} t={t} />
        <PostFX focus={[0, 0, 0]} range={20} bloom={0.6} saturation={0.1} contrast={0.2} brightness={0} />
      </>
    );
  }
  const life = lifeAt(f);
  const cold = seg.cold ?? 0;
  const hc = hookCrown(f);
  const showHook = f < T.alive || f >= T.replay;
  return (
    <>
      <CameraRig shot={shot} />
      <fog attach="fog" args={[cold > 0.5 ? "#0a0c14" : "#1a0c08", 10, 44]} />
      <KingsHall t={t} life={life} cold={cold} />
      {showHook && <CrownAt c={hc} t={t} glow={0.15} />}
      {showHook && <DustBurst at={[hc.at[0], 0, hc.at[2]]} k={hc.dust} s={1.1} />}
      {kingsVisible(f) && f >= T.mitti &&
        [0, 1, 2, 3].map((i) => {
          const c = kingCrown(f, i);
          return (
            <React.Fragment key={i}>
              {f >= T.mitti + i * 9 + 10 && <CrownAt c={c} t={t} s={0.16} />}
              <DustBurst at={kingAt(i)} k={ck(f, T.mitti + i * 9, T.mitti + i * 9 + 40)} s={0.9} />
            </React.Fragment>
          );
        })}
      {kingsVisible(f) && [0, 1, 2, 3].map((i) => <Blob key={i} x={THRONE_X[i]} z={KING_Z} r={0.5} opacity={0.3 * (1 - fadeK(f, i))} />)}
      <PostFX focus={kindAt(f) === "cu" ? [THRONE_X[3], 2.6, KING_Z] : f < T.alive || f >= T.replay ? CROWN_FLOOR : [0, 2, KING_Z]} range={kindAt(f) === "cu" ? 1 : 6} bloom={0.55} saturation={cold > 0.5 ? -0.25 : 0.25} contrast={0.22} brightness={-0.02} />
    </>
  );
};

// ------------------------------------------------------------------ 2D layer
const CutOuts: React.FC<{ f: number }> = ({ f }) => {
  if (kindAt(f) !== "w") return null;
  const shot = shotAt(f);
  const cam = shotCamera(shot, VW, VH);
  const heroMin = segAt(f).hero ?? 230;
  const tone = placeAt(f) === "army" ? "brightness(0.92) sepia(0.25) saturate(1.1)" : "brightness(1.0) sepia(0.12) saturate(1.12)";
  return (
    <>
      {actorsAt(f).map((a) => {
        const p = project(cam, a.at, VW, VH);
        if (!p.inFront || p.dist < 0.6 || (a.o ?? 1) <= 0.01) return null;
        const s = a.hero ? Math.max(p.pxPerM * a.h, Math.min(heroMin, p.pxPerM * a.h * 1.6)) : p.pxPerM * a.h;
        const q = project(cam, [a.at[0] + a.face[0], a.at[1], a.at[2] + a.face[2]], VW, VH);
        const toCam = [shot.pos[0] - a.at[0], shot.pos[2] - a.at[2]];
        const back = toCam[0] * a.face[0] + toCam[1] * a.face[2] < 0;
        return (
          <g key={a.key} transform={`translate(${p.x} ${p.y})`} style={{ filter: tone }} opacity={a.o ?? 1}>
            {a.draw(s, q.x < p.x, back)}
          </g>
        );
      })}
    </>
  );
};

/** Dust rising off each king as he turns to dust (2D, over the cut-out). */
const KingDust: React.FC<{ f: number }> = ({ f }) => {
  if (!inR(f, T.mitti, B("s3-badshah")) || kindAt(f) !== "w") return null;
  const cam = shotCamera(shotAt(f), VW, VH);
  return (
    <g>
      {[0, 1, 2, 3].map((i) => {
        const k = ck(f, T.mitti + i * 9, T.mitti + i * 9 + 46);
        if (k <= 0 || k >= 1) return null;
        const p = project(cam, kingAt(i), VW, VH);
        const hp = p.pxPerM * 1.78;
        return Array.from({ length: 40 }, (_, j) => {
          const y0 = -((j * 37) % 100) / 100 * hp;
          const x0 = (((j * 61) % 100) / 100 - 0.5) * hp * 0.32;
          const drift = k * hp * 0.5;
          return (
            <circle
              key={`${i}-${j}`}
              cx={p.x + x0 + drift * (0.4 + ((j * 13) % 7) / 10) * (i < 2 ? -1 : 1) * 0.5}
              cy={p.y + y0 - drift * (0.3 + ((j * 17) % 5) / 10)}
              r={(3 + (j % 4) * 2) * (0.6 + k)}
              fill={j % 3 ? "#b8a488" : "#8a7a66"}
              opacity={Math.sin(Math.PI * k) * 0.8}
            />
          );
        });
      })}
    </g>
  );
};

const K4CU: React.FC<{ f: number; a: number; b: number }> = ({ f, a, b }) => {
  const s = 1.7 + 0.2 * io(ck(f, a, b));
  const laugh = 0.45 + 0.45 * Math.abs(Math.sin(f / 2.6));
  const p: Partial<FrontPose> = { brow: 0.5, wide: 0.2, lookY: -0.1, lookX: 0.1, mouth: "open", talk: laugh, tilt: -6 + 5 * sn(f, 3.1), turn: 0.15 * sn(f, 11) };
  return (
    <>
      <rect width={VW} height={VH} fill="#1a0c08" opacity={0.25} />
      <g transform={`translate(${VW / 2 + sn(f, 46) * 12} ${1560 + sn(f, 53) * 6 + 10 * Math.abs(Math.sin(f / 2.6))})`}>
        <MusafirFront x={0} y={0} s={s} look={K4} pose={{ t: f / 30, eyeOpen: Math.min(blink(f, 4), 0.75), ...p }} light="l" />
      </g>
      <rect width={VW} height={VH} fill="#ff9a40" opacity={0.1} style={{ mixBlendMode: "screen" }} />
    </>
  );
};

/** Gold dust specks drifting in the light (alive hall) or grey dust (empty hall). */
const Motes: React.FC<{ f: number; gold: boolean }> = ({ f, gold }) => (
  <g style={{ mixBlendMode: "screen" }} opacity={0.55}>
    {Array.from({ length: 30 }, (_, i) => {
      const y = ((i * 173 + f * (0.6 + (i % 5) * 0.2)) % (VH + 100)) - 50;
      const x = ((i * 271) % VW) + 24 * Math.sin(f / 23 + i);
      return <circle key={i} cx={x} cy={VH - y} r={2 + (i % 3)} fill={gold ? "#ffd890" : "#a8b0c0"} />;
    })}
  </g>
);

const Picture: React.FC<{ f: number; ctx: SceneCtx }> = ({ f }) => {
  useAmiriQuran();
  const seg = segAt(f);
  const place = placeAt(f);
  return (
    <>
      <CutOuts f={f} />
      <KingDust f={f} />
      {seg.kind === "cu" && <K4CU f={f} a={seg.a} b={seg.b} />}
      {place === "hall" && <Motes f={f} gold={lifeAt(f) > 0.5} />}
      {/* the slam: a hard white-gold hit (the film's one flash, in the hook and its replay) */}
      {[T.slam, SLAM2].map((c) => (f >= c && f < c + 7 ? <rect key={c} width={VW} height={VH} fill="#fff2d8" opacity={0.55 * (1 - (f - c) / 7)} /> : null))}
      {/* soft dissolve on every cut (0.5 s) */}
      {CUTS.map((c) => (f > c - 8 && f < c + 8 ? <rect key={c} width={VW} height={VH} fill="#06040a" opacity={0.55 * (1 - Math.abs(f - c) / 8)} /> : null))}
      {/* a vignette that keeps the eye in the middle */}
      <defs>
        <radialGradient id="bk-vig" cx="0.5" cy="0.5" r="0.75">
          <stop offset="0.55" stopColor="#000" stopOpacity={0} />
          <stop offset="1" stopColor="#000" stopOpacity={0.55} />
        </radialGradient>
      </defs>
      <rect width={VW} height={VH} fill="url(#bk-vig)" />
    </>
  );
};

// ------------------------------------------------------------------ the card (Sahih al-Bukhari 7382, Arabic from the hadith-api text)
const CARD: CardDef = {
  from: T.card - 4,
  to: T.cardEnd,
  arabic: ["أَنَا الْمَلِكُ", "أَيْنَ مُلُوكُ الأَرْضِ"],
  translit: "Anal-Malik… ayna mulookul-ard?",
  tarjuma: { ur: "Main hoon Badshah… kahan hain zameen ke badshah?", en: "I am the King… where are the kings of the earth?" },
};
const cardOn = (f: number) => f >= CARD.from && f < CARD.to;
const CardLayer: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  if (!cardOn(f)) return null;
  const k = Math.min(interpolate(f, [CARD.from, CARD.from + 12], [0, 1], { extrapolateRight: "clamp" }), interpolate(f, [CARD.to - 10, CARD.to], [1, 0], { extrapolateLeft: "clamp" }));
  const sweep = interpolate(f, [CARD.from + 8, CARD.to - 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return <HadithCard c={CARD} lang={lang} k={k} t={f / 30} sweep={sweep} source="Sahih al-Bukhari 7382" />;
};

// ------------------------------------------------------------------ overlay
const textStyle = (size: number, color = "#ffd25a"): React.CSSProperties => ({
  fontFamily: "Inter, 'DejaVu Sans', sans-serif",
  fontWeight: 900,
  fontSize: size,
  color,
  textAlign: "center",
  WebkitTextStroke: `${Math.round(size / 9)}px #140e14`,
  paintOrder: "stroke fill",
  textShadow: "0 8px 18px rgba(0,0,0,0.5)",
});
const Pbuh: React.FC = () => (
  <span style={{ fontFamily: "AmiriQuran, serif", fontWeight: 400, WebkitTextStroke: 0, color: "#ffe9a8", fontSize: "1.2em", textShadow: "0 0 6px #140e14, 0 0 6px #140e14" }}>{"ﷺ"}</span>
);
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const h0 = T.slam;
  const h1 = B("s1-hook");
  const b0 = LN("s4-qayamat", 0);
  const e0 = T.cardEnd + 2;
  return (
    <AbsoluteFill>
      <CardLayer f={f} lang={lang} />
      {f >= h0 && f < h1 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 240, opacity: interpolate(f, [h0, h0 + 5, h1 - 8, h1], [0, 1, 1, 0]) }}>
          <div style={{ ...textStyle(118), maxWidth: 980, lineHeight: 1.04, transform: `scale(${1.12 - 0.12 * ck(f, h0, h0 + 8)})` }}>
            {tr(lang, { ur: "Kahan hain badshah?", en: "Where are the kings?" })}
          </div>
        </AbsoluteFill>
      )}
      {f >= b0 && f < T.badgeEnd && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 260, opacity: interpolate(f, [b0, b0 + 8, T.badgeEnd - 8, T.badgeEnd], [0, 1, 1, 0]) }}>
          <div style={{ ...textStyle(54, "#fff2e8"), WebkitTextStroke: "6px #140e14", maxWidth: 960 }}>
            {lang === "en" ? "Hadith of the Prophet " : "Rasoolullah "}
            <Pbuh />
            {lang === "en" ? " · Sahih al-Bukhari 7382" : " ki Hadith · Sahih al-Bukhari 7382"}
          </div>
        </AbsoluteFill>
      )}
      {f >= e0 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 230, opacity: Math.min(1, (f - e0) / 10) }}>
          <div style={{ ...textStyle(110), maxWidth: 980, lineHeight: 1.04 }}>{tr(lang, { ur: "Badshah sirf Allah hai.", en: "Only Allah is King." })}</div>
          <div style={{ ...textStyle(36, "#fff2e8"), WebkitTextStroke: "4px #140e14", marginTop: 24 }}>Sahih al-Bukhari 7382</div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (nominal frames, real CC0 recordings)
const s = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const TAIL = B("s6-sawal") + 420;
const SFX: FilmVisuals["sfx"] = [
  // the hook: wind in an empty hall, the crown hits the stone
  s("storm-wind.mp3", 0, 0.16, T.alive),
  s("crown-clink.mp3", T.slam - 1, 0.6),
  s("boom.mp3", T.slam, 0.4),
  s("sand-thud.mp3", T.slam + 2, 0.3),
  s("crown-clink.mp3", T.slam + 26, 0.22),
  s("heartbeat-slow.mp3", 20, 0.25, B("s2-sawal")),
  s("rumble.mp3", A("s2-sawal"), 0.14, T.alive),
  // the court alive, the army
  s("war-drums.mp3", T.alive, 0.22, T.mitti + 30),
  s("crowd-cheer.mp3", T.alive + 4, 0.14, T.lashkar),
  s("fire-crackle.mp3", T.alive, 0.16, T.mitti + 60),
  s("army-march.mp3", T.lashkar, 0.3, T.laga + 10),
  s("elephant-trumpet.mp3", T.lashkar + 12, 0.18),
  s("horse.mp3", T.lashkar + 30, 0.14),
  s("crowd-laugh.mp3", T.laga, 0.16, T.mitti),
  // to dust
  s("storm-wind.mp3", T.mitti, 0.26, B("s3-badshah") + 10),
  s("crown-clink.mp3", T.mitti + 20, 0.3),
  s("crown-clink.mp3", T.mitti + 29, 0.28),
  s("crown-clink.mp3", T.mitti + 38, 0.26),
  s("crown-clink.mp3", T.mitti + 47, 0.24),
  // the heavens
  s("rumble.mp3", T.space, 0.26, B("s4-qayamat")),
  s("quake.mp3", T.mutthi, 0.34),
  s("thunder.mp3", T.mutthi + 20, 0.2),
  s("paper.mp3", T.scroll + 6, 0.4),
  s("storm-wind.mp3", T.scroll, 0.2, B("s4-qayamat")),
  // the replay, then silence under the card
  s("crown-clink.mp3", SLAM2 - 1, 0.6),
  s("boom.mp3", SLAM2, 0.42),
  s("sand-thud.mp3", SLAM2 + 2, 0.3),
  // the question to us
  s("heartbeat-slow.mp3", T.sawal, 0.26, TAIL),
  s("breeze.mp3", T.sawal, 0.12, TAIL),
];

// ------------------------------------------------------------------ thumbnails
/** 1: the card frame itself, as in the 340k video. */
const ThumbCard: React.FC<{ lang: Lang }> = ({ lang }) => {
  useAmiriQuran();
  return (
    <AbsoluteFill style={{ background: "#171230" }}>
      <HadithCard c={CARD} lang={lang} k={1} t={2} sweep={0.5} source="Sahih al-Bukhari 7382" />
    </AbsoluteFill>
  );
};
const thumbText = (size: number, color: string, stroke = 18): React.CSSProperties => ({
  fontFamily: "'DejaVu Sans', Inter, sans-serif",
  fontWeight: 900,
  fontSize: size,
  lineHeight: 1.0,
  color,
  textAlign: "center",
  textTransform: "uppercase",
  WebkitTextStroke: `${stroke}px #0c0608`,
  paintOrder: "stroke fill",
  textShadow: "0 12px 26px rgba(0,0,0,0.7)",
  letterSpacing: -1,
});
/** 2: a fallen gold crown in the dust before four empty thrones, a cold beam on it; the question in huge letters. */
const ThumbCrown: React.FC<{ lang: Lang }> = ({ lang }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <World3D w={VW} h={VH}>
      <CameraRig shot={sh([0.9, 0.5, -6.6], [0.15, 0.9, -12], 44)} />
      <fog attach="fog" args={["#0a0c14", 10, 44]} />
      <KingsHall t={1} life={0.15} cold={0.7} />
      <CrownAt c={{ at: CROWN_FLOOR, tilt: 1.0, spin: 0.5, dust: 0 }} t={0} glow={0.8} />
      <PostFX focus={CROWN_FLOOR} range={3} bloom={1.0} saturation={0.1} contrast={0.26} brightness={0.02} />
    </World3D>
    <svg width={VW} height={VH} viewBox={`0 0 ${VW} ${VH}`} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <linearGradient id="tb-top" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity={0.8} />
          <stop offset="0.36" stopColor="#000" stopOpacity={0} />
        </linearGradient>
        <radialGradient id="tb-glow" cx="0.5" cy="0.66" r="0.3">
          <stop offset="0" stopColor="#ffcf6a" stopOpacity={0.45} />
          <stop offset="1" stopColor="#ffcf6a" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect width={VW} height={VH} fill="url(#tb-glow)" style={{ mixBlendMode: "screen" }} />
      <rect width={VW} height={VH} fill="url(#tb-top)" />
    </svg>
    <div style={{ position: "absolute", top: 130, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", transform: "rotate(-2deg)" }}>
      <div style={{ ...thumbText(lang === "en" ? 150 : 170, "#ffffff", 18) }}>{lang === "en" ? "Where are" : "Kahan hain"}</div>
      <div style={{ ...thumbText(lang === "en" ? 190 : 200, "#ffd83a", 22), marginTop: 8 }}>{lang === "en" ? "the kings?" : "badshah?"}</div>
    </div>
  </AbsoluteFill>
);

// ------------------------------------------------------------------ scenes
const scene = (id: Sid): SceneVisual => ({
  nominal: [A(id), B(id)],
  beats: [0, 1, 2, 3].map((i) => L[`${id}#${i}`]).filter((x): x is number => x !== undefined),
  world: (f) => <World f={f} />,
  render: (f, ctx) => <Picture f={f} ctx={ctx} />,
});

export const badshahKahanHainVisuals: FilmVisuals = {
  inspect: (f) => ({
    closeUp: kindAt(f) !== "w",
    shot: shotAt(f),
    actors: actorsAt(f)
      .filter((a) => (a.o ?? 1) > 0.2)
      .map(({ key, at, h, face }) => ({ key, at, h, face })),
    solids: [],
  }),
  scenes: Object.fromEntries(SIDS.map((id) => [id, scene(id)])),
  sfx: SFX,
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
  thumbnails: [ThumbCard, ThumbCrown],
  noCaptions: (f) => cardOn(f),
};
