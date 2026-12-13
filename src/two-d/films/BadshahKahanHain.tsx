// Badshah Kahan Hain? v3 (badshah-kahan-hain): Sahih al-Bukhari 7382, told through ONE proud king (owner 2026-12-13:
// "Badshah dobara likho", epic look from the 5 s crown sample). Hybrid 3D in the epic grade (backlit window, god rays,
// embers, muted colour, grain), slow motion on the key moments.
//  s1 the crown falls in the empty hall (the epic sample shot): "Yeh taaj… kiska tha?"
//  s2 flashback: the king climbs to his throne; the court bows to him in a slow wave.
//  s3 on his balcony over the endless army he slowly closes his fist: "duniya uski mutthi mein hai".
//  s4 the fires die, he turns to dust, the crown tumbles down the steps: "bas yeh taaj bacha".
//  s5 the Hadith: the earth drawn into the dark, the sky rolled up. s6 the crown falls again; the gold Arabic card.
//  s7 the answer: the crown in the beam. "Asli Badshah sirf Allah hai."
// Islamic rules: Allah is never shown in any form; the narrator reports His words. The king is an unnamed misaal (not from
// the Hadith), shown from behind or backlit with no face, and says nothing: he acts. Nominal frames = the Urdu voice.

import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx, type SceneVisual } from "../film/types";
import { useAmiriQuran } from "../film/Tilawat";
import { blink, VH, VW } from "../kit";
import { BASE_POSE, Musafir, type Look, type MusafirPose } from "../Musafir";
import { makeFace } from "../faces";
import { CameraRig, moveShot, PostFX, project, shotCamera, World3D, type Shot, type V3 } from "../../three-d/library/World3D";
import { ArmyField, BALCONY_Y, CosmosSky, DAIS_H, DAIS_Z, DustBurst, Earth3D, GoldCrown, KING_Z, KingsHall, SkyScroll } from "../../three-d/library/Badshah3D";
import { Beam, EpicCrownWorld, EpicFX, EpicGrade, Embers, HIT_FRAME, useSun } from "../../three-d/EpicCrownSample";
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
  hit: HIT_FRAME, // the hook's crown hits the floor (the sample's speed ramp)
  log: P("s2-badshah", 0, 0.42), // "Log uske aage sar jhukate the"
  balc: A("s3-mutthi"),
  fist: P("s3-mutthi", 0, 0.3), // "…duniya uski mutthi mein hai": cut to the fist
  close: P("s3-mutthi", 0, 0.62), // "mutthi": the fist closes
  zawal: A("s4-zawal"),
  bas: P("s4-zawal", 0, 0.58), // "…bas yeh taaj bacha"
  space: A("s5-qayamat"),
  badgeEnd: P("s5-qayamat", 0, 0.43),
  mutthi: P("s5-qayamat", 0, 0.8), // "…mutthi mein le lega"
  scroll: LN("s5-qayamat", 1), // "…aur aasman ko … lapet dega"
  replay: A("s6-malik"), // "Phir farmayega:" the crown falls again
  card: P("s6-malik", 0, 0.32), // "Main hoon Badshah…"
  cardEnd: LN("s6-malik", 0) + LEN("s6-malik", 0) + 4,
  jawab: A("s7-jawab"),
  asli: LN("s7-jawab", 0) + 6, // "Asli Badshah sirf Allah hai."
};

// ------------------------------------------------------------------ the king (faceKey 7301, in films/LOOKS-LOG.md) and his court
const KING: Partial<Look> = {
  ...makeFace(7301, { age: 0.45 }),
  silhouette: true, // never a face: seen from behind or backlit
  beardStyle: "boxed",
  robe: "#6a0e18",
  robeShade: "#480a10",
  vest: "#d0a840",
  sash: "#1a1210",
  headwear: "turban",
  turban: "#9a7430",
  turbanShade: "#6a4c1c",
  crown: "#e8b830",
  build: 1.16,
  height: 1.06,
};
const ROBES = ["#5a4a3a", "#3a4a5a", "#6a3a2a", "#4a5a3a", "#5a3a4a", "#7a6a4a", "#3a3a4a"];
const COURT = Array.from({ length: 15 }, (_, i) => {
  const row = Math.floor(i / 5);
  const col = i % 5;
  const look: Partial<Look> = {
    ...makeFace(7311 + i, { age: 0.3 + ((i * 37) % 50) / 100 }),
    robe: ROBES[i % ROBES.length],
    robeShade: "#2a2018",
    headwear: i % 3 === 2 ? "cap" : "turban",
    turban: ["#e8e0d0", "#c8a060", "#8a2a2a", "#2a3a6a"][i % 4],
    turbanShade: "#6a5a4a",
    build: 0.9 + ((i * 13) % 30) / 100,
    height: 0.94 + ((i * 7) % 12) / 100,
  };
  const at: V3 = [(col - 2) * 1.45 + (row % 2) * 0.7, 0, -10.4 - row * 1.25];
  return { look, at, row, col };
});
const KING_TOP: V3 = [0, DAIS_H, KING_Z];
const BAL_KING: V3 = [0.6, BALCONY_Y, 1.6];
/** The dais: three steps, fronts at DAIS_Z, -0.5, -1.0, each 0.3 high. */
const stepY = (z: number) => (z > DAIS_Z ? 0 : z > DAIS_Z - 0.5 ? 0.3 : z > DAIS_Z - 1 ? 0.6 : DAIS_H);
/** s2a: he walks up from the hall floor to the top of the dais. */
const walkK = (f: number) => io(ck(f, A("s2-badshah") - 6, T.log - 4));
const kingWalkAt = (f: number): V3 => {
  const z = -10.6 + (KING_Z + 10.6) * walkK(f);
  return [0, stepY(z) * 0.85 + stepY(z + 0.25) * 0.15, z];
};
/** s4: he turns to dust. */
const dustK = (f: number) => ck(f, P("s4-zawal", 0, 0.18), T.bas - 2);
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
const CrownAt: React.FC<{ c: CrownState; t: number; s?: number; glow?: number }> = ({ c, s = 0.26, glow = 0.3 }) => (
  <group position={c.at} rotation={[0, c.spin, c.tilt]}>
    <group position={[0, s * 0.45 * Math.min(1, Math.abs(c.tilt)), 0]} scale={s}>
      <GoldCrown glow={glow} />
    </group>
  </group>
);


/** s4b: the crown slips from his head, hits the dais and tumbles down the three steps (slow motion). */
const tumble = (f: number) => {
  const d = Math.max(0, (f - T.bas) / 30) * 0.62;
  const fallT = Math.sqrt((2 * 1.65) / 9.8);
  if (d < fallT) return { at: [0.05, DAIS_H + 1.65 - 4.9 * d * d, KING_Z] as V3, roll: d * 2, lay: 0.2 + d, hits: 0 };
  const e = d - fallT;
  const z = KING_Z + 2.9 * (1 - Math.exp(-1.15 * e));
  // a hop over each step edge
  const edge = [DAIS_Z - 1, DAIS_Z - 0.5, DAIS_Z].map((ez) => Math.max(0, 1 - Math.abs(z - (ez + 0.18)) / 0.25));
  const hop = Math.max(...edge) * 0.12;
  const y = stepY(z - 0.15) + hop;
  return { at: [0.05 + 0.25 * (1 - Math.exp(-e)), y, z] as V3, roll: 2 * fallT + (z - KING_Z) / 0.26, lay: 1.25, hits: z };
};
const TumbleCrown: React.FC<{ f: number }> = ({ f }) => {
  const c = tumble(f);
  return (
    <group position={c.at} rotation={[c.roll, 0.35, c.lay]}>
      <group scale={0.24}>
        <GoldCrown glow={0.45} />
      </group>
    </group>
  );
};

// ------------------------------------------------------------------ places and shots
type Place = "epic" | "hall" | "army" | "space" | "sky";
type Kind = "w" | "cu";
type Seg = { a: number; b: number; kind: Kind; place: Place; s0: Shot; s1: Shot; hero?: number; life?: number; cold?: number; epicF?: (f: number) => number };
const SEGS: Seg[] = [
  // s1: the epic sample shot: the crown falls out of the dark onto the floor of the empty hall (slow motion on the hit)
  { a: 0, b: B("s1-taaj"), kind: "w", place: "epic", s0: sh([0, 0, 0], [0, 0, -1]), s1: sh([0, 0, 0], [0, 0, -1]), epicF: (f) => f },
  // s2: flashback, warm: low behind the king as he climbs the dais to his throne
  { a: A("s2-badshah"), b: T.log, kind: "w", place: "hall", life: 1, cold: 0, hero: 380, s0: sh([0.5, 0.55, -6.6], [0, 2.0, -16], 48), s1: sh([0.35, 1.5, -11.2], [0, 2.4, -16.5], 44) },
  // ... "log uske aage sar jhukate the": over his shoulder (between the thrones), the court bows to him in a slow wave
  { a: T.log, b: B("s2-badshah"), kind: "w", place: "hall", life: 1, cold: 0, s0: sh([0.55, 3.7, -18.7], [-0.6, 0.8, -8], 50), s1: sh([0.45, 3.5, -18.3], [-0.5, 0.7, -8.6], 46) },
  // s3: on his balcony over the endless army
  { a: T.balc, b: T.fist, kind: "w", place: "army", hero: 320, s0: sh([1.4, 8.0, 7.5], [-0.6, 0.5, -34], 50), s1: sh([1.7, 8.2, 7.1], [-1.4, 0.3, -36], 53) },
  // ... "duniya uski mutthi mein hai": his fist closes over the army (slow motion)
  { a: T.fist, b: B("s3-mutthi"), kind: "cu", place: "army", s0: sh([1.2, 7.6, 4.6], [-0.4, 0.5, -30], 42), s1: sh([1.1, 7.5, 4.0], [-0.6, 0.5, -30], 38) },
  // s4: before the throne: the fires die and he turns to dust
  { a: T.zawal, b: T.bas, kind: "w", place: "hall", life: 1, cold: 0, hero: 470, s0: sh([0.3, 2.3, -10.0], [0, 2.1, -16], 44), s1: sh([0.2, 2.1, -8.4], [0, 1.9, -16], 50) },
  // ... "bas yeh taaj bacha": low on the floor, the crown tumbles down the steps
  { a: T.bas, b: B("s4-zawal"), kind: "w", place: "hall", life: 0, cold: 1, s0: sh([0.9, 0.34, -10.4], [0, 0.6, -14.6], 44), s1: sh([0.7, 0.3, -10.8], [0.05, 0.32, -13.2], 40) },
  // s5: the earth in the dark; on "mutthi mein le lega" it is drawn in, smaller and smaller
  { a: T.space, b: T.scroll, kind: "w", place: "space", s0: sh([0, 0.8, 9], [0, 0, -12], 46), s1: sh([0, 0.3, 4], [0, 0, -14], 44) },
  // ... "aasman ko … lapet dega": the sky rolls up like a scroll
  { a: T.scroll, b: B("s5-qayamat"), kind: "w", place: "sky", s0: sh([0.6, -0.4, 15.5], [0, 0, 0], 48), s1: sh([-1.9, 0.3, 14.2], [-2.5, 0, 0], 48) },
  // s6: "Phir farmayega": the crown falls again in the cold empty hall; the card on "Main hoon Badshah"
  { a: T.replay, b: B("s6-malik"), kind: "w", place: "epic", cold: 0.9, s0: sh([0, 0, 0], [0, 0, -1]), s1: sh([0, 0, 0], [0, 0, -1]), epicF: (f) => f - T.replay },
  // s7: the answer: slow push in to the crown lying in the beam
  { a: T.jawab, b: B("s7-jawab") + 420, kind: "w", place: "epic", cold: 0.7, s0: sh([1.3, 1.15, -5.2], [0.3, 0.45, -10.4], 46), s1: sh([0.72, 0.42, -6.8], [0.3, 0.5, -10.5], 40), epicF: () => 149 },
];
const segAt = (f: number) => SEGS.find((s) => f >= s.a && f < s.b) ?? SEGS[SEGS.length - 1];
const kindAt = (f: number): Kind => segAt(f).kind;
const placeAt = (f: number): Place => segAt(f).place;
const lifeAt = (f: number) => (inR(f, T.zawal, T.bas) ? 1 - ck(f, T.zawal + 6, T.bas - 6) : segAt(f).life ?? 0);
const coldAt = (f: number) => (inR(f, T.zawal, T.bas) ? ck(f, T.zawal + 10, T.bas) * 0.9 : segAt(f).cold ?? 0);
const shotAt = (f: number): Shot => {
  const s = segAt(f);
  const m = moveShot(f, s.a, s.b, s.s0, s.s1);
  return { ...m, pos: [m.pos[0] + sn(f, 29) * 0.016, m.pos[1] + sn(f, 37) * 0.012, m.pos[2] + sn(f, 43) * 0.012] };
};
const CUTS = SEGS.map((s) => s.a).filter((a) => a > 0);

// ------------------------------------------------------------------ poses
const pose = (f: number, p: Partial<MusafirPose>, seed = 0): MusafirPose => ({ ...BASE_POSE, time: f / 30, eyeOpen: blink(f, seed), ...p });
const kingPose = (f: number): Partial<MusafirPose> => {
  if (inR(f, A("s2-badshah"), T.log)) return { walk: 1 - ck(f, T.log - 10, T.log), step: f / 9, lean: -3, armF: [14 * sn(f, 4.5), 10], armB: [-14 * sn(f, 4.5), 10], look: 0 };
  if (inR(f, T.log, B("s2-badshah"))) return { lean: -6, headTilt: -10, armF: [-20, 60], armB: [40 + 30 * io(ck(f, T.log + 8, T.log + 30)), 10], look: 0 };
  if (placeAt(f) === "army") return { lean: -4, headTilt: -6, armF: [70 + 30 * io(ck(f, T.balc, T.balc + 30)), 6], armB: [-10, 40], look: 0 };
  // s4: proud, then sagging as the dust takes him
  const d = dustK(f);
  return { lean: -6 + 16 * d, headTilt: -10 + 24 * d, armF: [10 + 20 * d, 20 + 30 * d], armB: [-10, 20 + 30 * d], look: 0 };
};
/** The court's slow wave: the back row first, then towards the king, from the middle outwards. */
const bowK = (f: number, row: number, col: number) => io(ck(f, T.log + 6 + (2 - row) * 7 + Math.abs(col - 2) * 3, T.log + 34 + (2 - row) * 7 + Math.abs(col - 2) * 3));
const courtPose = (f: number, row: number, col: number): Partial<MusafirPose> => {
  const k = bowK(f, row, col);
  return { lean: 52 * k, headTilt: 22 * k, armF: [20 + 50 * k, 40 + 50 * k], armB: [10 + 20 * k, 30], look: 0, brow: 0 };
};

// ------------------------------------------------------------------ actors
type Actor = { key: string; at: V3; h: number; face: V3; hero?: boolean; o?: number; dark?: number; draw: (s: number, flip: boolean, back: boolean) => React.ReactNode };
const puppet = (f: number, look: Partial<Look>, p: Partial<MusafirPose>, seed: number, light: "l" | "r" = "r") => (s: number, flip: boolean, back: boolean) => (
  <Musafir x={0} y={0} scale={s / 370} flip={flip} look={look} pose={pose(f, p, seed)} light={light} noShadow back={back} />
);
const actorsAt = (f: number): Actor[] => {
  const place = placeAt(f);
  if (place === "army" && kindAt(f) === "w") return [{ key: "bal", at: BAL_KING, h: 1.85, face: [0.1, 0, -1], hero: true, dark: 0.55, draw: puppet(f, KING, kingPose(f), 21, "l") }];
  if (place !== "hall") return [];
  if (inR(f, A("s2-badshah"), T.log)) return [{ key: "king", at: kingWalkAt(f), h: 1.85, face: [0, 0, -1], hero: true, dark: 0.4, draw: puppet(f, KING, kingPose(f), 11) }];
  if (inR(f, T.log, B("s2-badshah")))
    return [
      { key: "king", at: KING_TOP, h: 1.85, face: [0, 0, 1], hero: true, dark: 0.55, draw: puppet(f, KING, kingPose(f), 11, "l") },
      ...COURT.map((c) => ({ key: `c${c.row}${c.col}`, at: c.at, h: 1.7, face: [0, 0, -1] as V3, dark: 0.15, draw: puppet(f, c.look, courtPose(f, c.row, c.col), 40 + c.row * 5 + c.col, c.col < 2 ? "l" : "r") })),
    ];
  if (inR(f, T.zawal, T.bas)) return [{ key: "king", at: KING_TOP, h: 1.85, face: [0, 0, 1], hero: true, o: 1 - ck(dustK(f), 0.35, 1), dark: 0.78, draw: puppet(f, dustK(f) > 0.7 ? { ...KING, crown: undefined } : KING, kingPose(f), 11) }];
  return [];
};

// ------------------------------------------------------------------ 3D world
const HallWorld: React.FC<{ f: number; shot: Shot; life: number; cold: number; focus: V3 }> = ({ f, shot, life, cold, focus }) => {
  const sun = useSun();
  const t = f / 30;
  return (
    <>
      <CameraRig shot={shot} />
      <KingsHall t={t} life={life} cold={cold} />
      <fog attach="fog" args={[cold > 0.5 ? "#07080c" : "#140a06", 15, 52]} />
      <primitive object={sun} />
      <Beam from={[0, 5.2, -19.3]} to={[0, 0, -11]} r0={0.35} r1={1.9} o={0.08 + 0.04 * cold} />
      <Beam from={[0, 5.2, -19.3]} to={[-3.2, 0, -8.5]} r0={0.3} r1={1.3} o={0.05} />
      <Beam from={[0, 5.2, -19.3]} to={[3.4, 0, -9.5]} r0={0.3} r1={1.2} o={0.05} />
      <directionalLight position={[0, 6, -19]} intensity={2.2} color="#ffe2b8" />
      <Embers tau={t * 0.6} />
      <EpicFX sun={sun} focus={focus} range={4} bokeh={3.2} />
    </>
  );
};
const World: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const shot = shotAt(f);
  const place = placeAt(f);
  const seg = segAt(f);
  if (place === "epic") return <EpicCrownWorld f={seg.epicF ? seg.epicF(f) : f} shot={seg.a === T.jawab ? shot : undefined} cold={seg.cold ?? 0.55} life={seg.cold && seg.cold > 0.6 ? 0.15 : 0.42} />;
  if (place === "army")
    return (
      <>
        <CameraRig shot={shot} />
        <ArmyField t={t * (kindAt(f) === "cu" ? 0.4 : 1)} />
        <PostFX focus={kindAt(f) === "cu" ? [0, 4, 3] : [0, 2, -20]} range={kindAt(f) === "cu" ? 1 : 40} bloom={0.5} saturation={-0.15} contrast={0.3} brightness={-0.03} />
      </>
    );
  if (place === "space") {
    const k = io(ck(f, T.mutthi, T.scroll - 4));
    return (
      <>
        <CameraRig shot={shot} />
        <CosmosSky t={t} pull={k} />
        <Earth3D at={[0, 0, -12]} r={3.6} t={t} k={k} />
        <PostFX focus={[0, 0, -12]} range={60} bloom={0.7} saturation={0.0} contrast={0.26} brightness={0} />
      </>
    );
  }
  if (place === "sky") {
    const k = io(ck(f, T.scroll + 6, B("s5-qayamat") - 6));
    return (
      <>
        <CameraRig shot={shot} />
        <CosmosSky t={t} dim={1} />
        <SkyScroll at={[0, 0, 0]} w={6.6} h={9.6} k={k} t={t} />
        <PostFX focus={[0, 0, 0]} range={20} bloom={0.6} saturation={0} contrast={0.26} brightness={0} />
      </>
    );
  }
  const tumbling = f >= T.bas && f < B("s4-zawal");
  const focus: V3 = tumbling ? tumble(f).at : inR(f, A("s2-badshah"), T.log) ? kingWalkAt(f) : inR(f, T.log, B("s2-badshah")) ? [0, 0.8, -11.6] : KING_TOP;
  return (
    <>
      <HallWorld f={f} shot={shot} life={lifeAt(f)} cold={coldAt(f)} focus={focus} />
      {tumbling && <TumbleCrown f={f} />}
      {tumbling && <DustBurst at={[0.05, DAIS_H, KING_Z]} k={ck(f, T.bas + 18, T.bas + 60)} s={0.8} />}
      {inR(f, T.zawal, T.bas) && <DustBurst at={KING_TOP} k={ck(f, P("s4-zawal", 0, 0.18), T.bas + 10)} s={1.0} />}
    </>
  );
};

// ------------------------------------------------------------------ 2D layer
const CutOuts: React.FC<{ f: number }> = ({ f }) => {
  if (kindAt(f) !== "w") return null;
  const shot = shotAt(f);
  const cam = shotCamera(shot, VW, VH);
  const heroMin = segAt(f).hero ?? 230;
  const warm = placeAt(f) === "army" ? "sepia(0.35) saturate(0.9)" : "sepia(0.3) saturate(0.85)";
  const list = actorsAt(f)
    .map((a) => ({ a, p: project(cam, a.at, VW, VH) }))
    .sort((x, y) => y.p.dist - x.p.dist);
  return (
    <>
      {list.map(({ a, p }) => {
        if (!p.inFront || p.dist < 0.6 || (a.o ?? 1) <= 0.01) return null;
        const s = a.hero ? Math.max(p.pxPerM * a.h, Math.min(heroMin, p.pxPerM * a.h * 1.6)) : p.pxPerM * a.h;
        const q = project(cam, [a.at[0] + a.face[0], a.at[1], a.at[2] + a.face[2]], VW, VH);
        const toCam = [shot.pos[0] - a.at[0], shot.pos[2] - a.at[2]];
        const back = toCam[0] * a.face[0] + toCam[1] * a.face[2] < 0;
        const dark = a.dark ?? 0;
        return (
          <g key={a.key} transform={`translate(${p.x} ${p.y})`} style={{ filter: `brightness(${1 - dark}) contrast(${1 + dark * 0.3}) ${warm}` }} opacity={a.o ?? 1}>
            {a.draw(s, q.x < p.x, back)}
          </g>
        );
      })}
    </>
  );
};

/** Dust rising off the king as he goes (2D, over the cut-out). */
const KingDust: React.FC<{ f: number }> = ({ f }) => {
  const k = dustK(f);
  if (!inR(f, T.zawal, T.bas) || k <= 0 || k >= 1) return null;
  const p = project(shotCamera(shotAt(f), VW, VH), KING_TOP, VW, VH);
  const hp = Math.max(470, p.pxPerM * 1.85);
  return (
    <g>
      {Array.from({ length: 70 }, (_, j) => {
        const y0 = -(((j * 37) % 100) / 100) * hp;
        const x0 = (((j * 61) % 100) / 100 - 0.5) * hp * 0.34;
        const drift = k * hp * 0.6;
        return (
          <circle
            key={j}
            cx={p.x + x0 + drift * (0.3 + ((j * 13) % 7) / 10) * (j % 2 ? -1 : 1) * 0.4}
            cy={p.y + y0 - drift * (0.3 + ((j * 17) % 5) / 10)}
            r={(3 + (j % 4) * 2) * (0.6 + k)}
            fill={j % 3 ? "#c8b090" : "#8a7a66"}
            opacity={Math.sin(Math.PI * k) * 0.85}
          />
        );
      })}
    </g>
  );
};

/** s3b: the king's hand over the army, backlit by the dusk, closing slowly into a fist. */
const Fist: React.FC<{ f: number }> = ({ f }) => {
  const c = io(ck(f, T.close - 10, T.close + 26));
  const push = ck(f, T.fist, B("s3-mutthi"));
  const tremble = c > 0.05 && c < 0.98 ? sn(f, 0.9) * 2 : 0;
  const squeeze = 1 + 0.03 * ck(f, T.close + 26, T.close + 34) - 0.015 * ck(f, T.close + 34, T.close + 50);
  const sc = (1.05 + 0.12 * push) * squeeze;
  const skin = "#3a2014";
  const rim = "#ff9a48";
  const fingers = [
    { x: -84, L: 140 },
    { x: -28, L: 170 },
    { x: 28, L: 160 },
    { x: 84, L: 124 },
  ];
  const knY = -250;
  return (
    <g transform={`translate(${600 + tremble} ${1520}) scale(${sc}) rotate(${-6 + 4 * c})`}>
      {/* shadow behind the hand */}
      <ellipse cx={20} cy={-120} rx={330} ry={420} fill="#000" opacity={0.35} />
      {/* sleeve with a gold cuff, out of frame bottom right */}
      <path d="M -140 40 L 150 40 L 520 600 L 120 640 Z" fill="#4a0a10" />
      <path d="M -140 40 L 150 40 L 175 88 L -112 92 Z" fill="#d0a040" />
      <path d="M 150 40 L 520 600" stroke={rim} strokeWidth={6} opacity={0.7} />
      {/* palm, back of the hand towards us */}
      <path d={`M -125 30 C -140 -80 -130 ${knY + 40} -110 ${knY + 10} L 110 ${knY + 10} C 130 ${knY + 40} 140 -80 125 30 Z`} fill={skin} />
      <path d={`M 110 ${knY + 10} C 130 ${knY + 40} 140 -80 125 30`} stroke={rim} strokeWidth={7} fill="none" opacity={0.9} />
      {/* fingers: open (tall) to folded (short), the tips folding down over the knuckles */}
      {fingers.map((fg, i) => {
        const up = fg.L * Math.max(0.12, 1 - c * 1.05);
        const fold = c > 0.45 ? (fg.L * 0.55 * (c - 0.45)) / 0.55 : 0;
        return (
          <g key={i}>
            <rect x={fg.x - 26} y={knY + 20 - up} width={52} height={up + 20} rx={26} fill={skin} />
            <rect x={fg.x + 18} y={knY + 28 - up} width={6} height={Math.max(0, up - 10)} rx={3} fill={rim} opacity={0.8} />
            {fold > 0 && <rect x={fg.x - 26} y={knY + 10} width={52} height={fold + 26} rx={24} fill="#2a160e" />}
            {i === 2 && <rect x={fg.x - 27} y={knY + 14 - up * 0.45} width={54} height={14} rx={6} fill="#e8b830" opacity={c > 0.6 ? 0 : 1} />}
          </g>
        );
      })}
      {/* thumb: spread out to the left, then across the folded fingers */}
      <g transform={`translate(-118 ${knY + 150}) rotate(${-38 + 108 * c})`}>
        <rect x={-30} y={-150} width={58} height={160} rx={29} fill="#341c10" />
      </g>
      {/* the knuckles catch the light when the fist is made */}
      {c > 0.7 && fingers.map((fg, i) => <circle key={`k${i}`} cx={fg.x + 14} cy={knY + 12} r={10} fill={rim} opacity={(c - 0.7) * 2.4} />)}
    </g>
  );
};

/** Gold motes (alive hall) or grey dust (empty) drifting slowly in the light. */
const Motes: React.FC<{ f: number; gold: boolean }> = ({ f, gold }) => (
  <g style={{ mixBlendMode: "screen" }} opacity={0.5}>
    {Array.from({ length: 26 }, (_, i) => {
      const y = ((i * 173 + f * (0.25 + (i % 5) * 0.08)) % (VH + 100)) - 50;
      const x = ((i * 271) % VW) + 24 * Math.sin(f / 40 + i);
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
      {seg.kind === "cu" && <Fist f={f} />}
      {place === "hall" && <Motes f={f} gold={lifeAt(f) > 0.5} />}
      {/* the hit: a short warm flash (the hook and its replay) */}
      {[T.hit, T.replay + T.hit].map((c) => (f >= c && f < c + 6 ? <rect key={c} width={VW} height={VH} fill="#fff2d8" opacity={0.4 * (1 - (f - c) / 6)} /> : null))}
      {/* soft dissolve on every cut (0.5 s) */}
      {CUTS.map((c) => (f > c - 8 && f < c + 8 ? <rect key={c} width={VW} height={VH} fill="#06040a" opacity={0.55 * (1 - Math.abs(f - c) / 8)} /> : null))}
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
  const h0 = T.hit + 2;
  const h1 = B("s1-taaj");
  const b0 = LN("s5-qayamat", 0);
  return (
    <AbsoluteFill>
      {!cardOn(f) && <EpicGrade f={f} />}
      <CardLayer f={f} lang={lang} />
      {f >= h0 && f < h1 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 240, opacity: interpolate(f, [h0, h0 + 6, h1 - 8, h1], [0, 1, 1, 0]) }}>
          <div style={{ ...textStyle(116), maxWidth: 980, lineHeight: 1.04, transform: `scale(${1.1 - 0.1 * ck(f, h0, h0 + 10)})` }}>
            {tr(lang, { ur: "Yeh taaj kiska tha?", en: "Whose crown was this?" })}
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
      {f >= T.asli && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 230, opacity: Math.min(1, (f - T.asli) / 10) }}>
          <div style={{ ...textStyle(110), maxWidth: 980, lineHeight: 1.04 }}>{tr(lang, { ur: "Badshah sirf Allah hai.", en: "Only Allah is King." })}</div>
          <div style={{ ...textStyle(36, "#fff2e8"), WebkitTextStroke: "4px #140e14", marginTop: 24 }}>Sahih al-Bukhari 7382</div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (nominal frames, real CC0 recordings; slow-motion whoosh generated)
const s = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const g = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const TAIL = B("s7-jawab") + 420;
const hookSfx = (o: number) => [g("whoosh.wav", o + 4, 0.45), g("slowmo.wav", o + 30, 0.5), s("crown-clink.mp3", o + T.hit, 0.85), s("boom.mp3", o + T.hit, 0.55)];
const SFX: FilmVisuals["sfx"] = [
  // s1: the empty hall, the crown falls
  s("rumble.mp3", 0, 0.3, A("s2-badshah")),
  ...hookSfx(0),
  // s2: the court alive: fire, murmur, his steps, the bow
  s("fire-crackle.mp3", A("s2-badshah"), 0.18, B("s2-badshah")),
  s("crowd-murmur.mp3", A("s2-badshah"), 0.12, T.log + 10),
  s("footsteps-stone.mp3", A("s2-badshah"), 0.3, T.log),
  s("war-drums.mp3", T.log, 0.2, B("s3-mutthi")),
  s("cloth.mp3", T.log + 8, 0.35),
  // s3: the army; the fist closes in slow motion
  s("army-march.mp3", T.balc, 0.3, T.fist + 20),
  s("elephant-trumpet.mp3", T.balc + 10, 0.16),
  g("slowmo.wav", T.close - 12, 0.45),
  s("heartbeat-slow.mp3", T.fist, 0.3, B("s3-mutthi")),
  s("boom.mp3", T.close + 26, 0.32),
  // s4: the fires die, the dust, the crown down the steps
  s("storm-wind.mp3", T.zawal, 0.26, B("s4-zawal") + 10),
  s("fire-crackle.mp3", T.zawal, 0.16, T.zawal + 30),
  s("crown-clink.mp3", T.bas + 18, 0.6),
  s("crown-clink.mp3", T.bas + 44, 0.42),
  s("crown-clink.mp3", T.bas + 60, 0.34),
  s("crown-clink.mp3", T.bas + 76, 0.26),
  // s5: the heavens
  s("rumble.mp3", T.space, 0.26, B("s5-qayamat")),
  s("quake.mp3", T.mutthi, 0.34),
  s("thunder.mp3", T.mutthi + 20, 0.2),
  s("paper.mp3", T.scroll + 6, 0.4),
  s("storm-wind.mp3", T.scroll, 0.2, B("s5-qayamat")),
  // s6: the crown falls again, then silence under the card
  ...hookSfx(T.replay),
  // s7: the answer
  s("heartbeat-slow.mp3", T.jawab, 0.22, TAIL),
  s("breeze.mp3", T.jawab, 0.12, TAIL),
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
/** 2: the fallen crown in the beam (the epic shot), the hook's question in huge letters. */
const ThumbCrown: React.FC<{ lang: Lang }> = ({ lang }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <World3D w={VW} h={VH}>
      <EpicCrownWorld f={149} shot={sh([0.72, 0.42, -6.8], [0.3, 0.5, -10.5], 40)} />
    </World3D>
    <EpicGrade f={7} />
    <div style={{ position: "absolute", top: 130, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", transform: "rotate(-2deg)" }}>
      <div style={{ ...thumbText(lang === "en" ? 120 : 140, "#ffffff", 16), whiteSpace: "nowrap" }}>{lang === "en" ? "Whose crown" : "Yeh taaj"}</div>
      <div style={{ ...thumbText(lang === "en" ? 132 : 140, "#ffd83a", 20), marginTop: 10, whiteSpace: "nowrap" }}>{lang === "en" ? "was this?" : "kiska tha?"}</div>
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
      .filter((a) => (a.o ?? 1) > 0.2 && a.dark !== 0.15)
      .map(({ key, at, h, face }) => ({ key, at, h, face })),
    solids: [],
  }),
  scenes: Object.fromEntries(SIDS.map((id) => [id, scene(id)])),
  sfx: SFX,
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
  thumbnails: [ThumbCard, ThumbCrown],
  noCaptions: (f) => cardOn(f),
};
