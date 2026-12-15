// Daaku jo Deewar par Ruk Gaya (daaku-jo-deewar-par-ruk-gaya, Short 9:16, hybrid 3D): the tauba of Fuzail bin Iyaz
// (Dhahabi, Siyar A'lam an-Nubala 8/423; Quran 57:16). A highway robber climbs a house wall at night, hears 57:16 from
// inside, says "Haan, mere Rab… waqt aa gaya", climbs down, shelters in a ruined sarai where travellers say "wait
// till morning, Fuzail is on the road", repents there and walks at dawn towards the Haram.
// Look (new, LOOKS-LOG): Deewar3D: Qasba (frosty Khorasan lane, cold SILVER moon, a lit window), Khandar (roofless
// ruined caravanserai, red-orange campfire), Raah (gold dawn road to a far walled town in the hills).
// Islamic rules: Fuzail is a revered wali: shown ONLY FROM BEHIND (view "back") in every shot, never his face. The
// ayah is recited by a real qari (the player draws the gold card). Everyone else keeps a normal face.
// Nominal frames = the Urdu voice (DaakuDeewarClock.ts).

import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx, type SceneVisual } from "../film/types";
import { TilawatCard, useAmiriQuran } from "../film/Tilawat";
import { CameraRig, moveShot, PostFX, Blob, World3D, shotCamera, project, type Shot, type V3 } from "../../three-d/library/World3D";
import { Khandar, KHANDAR, Qasba, QASBA, qasbaWindow, Raah } from "../../three-d/library/Deewar3D";
import { Puppets3D, type Puppet3DActor } from "../library/Puppet3D";
import type { MusafirPose } from "../Musafir";
import { poolLook, poolScale } from "../library/LookPool";
import { VH, VW } from "../kit";
import { L, R } from "./DaakuDeewarClock";

// ------------------------------------------------------------------ clock
const D0 = L["deewar#0"], D1 = L["deewar#1"], TIL = L["deewar#2"], D3 = L["deewar#3"];
const K0 = L["khandar#0"], K1 = L["khandar#1"], K2 = L["khandar#2"];
const T0 = L["tauba#0"], T1 = L["tauba#1"];
const TIL_END = D3 - 6; // the recitation ends just before line 4
const ROAD = T1 - 9; // the dip from the ruin to the dawn road
const END_TXT = T1 + 50;
const cl = (v: number) => Math.max(0, Math.min(1, v));
const ck = (f: number, a: number, b: number) => cl((f - a) / Math.max(1, b - a));
const io = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const ik = (f: number, a: number, b: number) => io(ck(f, a, b));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const mix3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const sh = (pos: V3, at: V3, fov = 40, roll = 0): Shot => ({ pos, at, fov, roll });
type Place = "qasba" | "khandar" | "raah";
const placeAt = (f: number): Place => (f < R.khandar[0] ? "qasba" : f < ROAD ? "khandar" : "raah");

// ------------------------------------------------------------------ people (Look pool, films/look-pool-log.json)
const FUZAIL = poolLook("pardesi", 8301, 0); // the lead: ONLY from behind
const SETH = poolLook("ameer", 8304, 0);
const NANI = poolLook("nani", 8303, 0);
const JAWAN = poolLook("naujawan", 8302, 0);
const QARI = poolLook("dukaandaar", 8305, 2); // the man reading inside (an ordinary man, normal face)
const HF = 1.78 * poolScale("pardesi");
const base = (f: number): Partial<MusafirPose> => ({ time: f / 30, step: 0, walk: 0 });
type Act = Puppet3DActor;

/** Fuzail: every shot from behind (view "back") */
const fuzail = (f: number, at: V3, face: V3, p: Partial<MusafirPose>): Act => ({ key: "fuzail", at, face, h: HF, look: FUZAIL, view: "back", hero: true, pose: { ...base(f), ...p } });

// on the wall: climbing during line 1, holding still while he hears, climbing down after "waqt aa gaya"
const CLIMB_Y0 = 0.95;
const CLIMB_Y1 = 1.5;
const DOWN0 = D3 + 22;
const DOWN1 = R.deewar[1] - 4;
const wallY = (f: number) => (f < DOWN0 ? lerp(CLIMB_Y0, CLIMB_Y1, ik(f, D0, D1 - 10)) : lerp(CLIMB_Y1, 0, ik(f, DOWN0, DOWN1)));
const onWall = (f: number): Act => {
  const climbing = f < D1 - 10 || (f >= DOWN0 && f < DOWN1);
  const sw = Math.sin(f / 6.5);
  const still = f >= D1 - 10 && f < DOWN0;
  // he freezes, then his head sinks during the ayah
  const bow = ik(f, TIL + 120, TIL_END) * 14 + ik(f, D3, D3 + 20) * 6;
  const arms: Partial<MusafirPose> = still
    ? { armF: [166, 12], armB: [158, 16] }
    : f >= DOWN0
      ? { armF: [lerp(166, 70, ik(f, DOWN0, DOWN1)) + sw * 12, 30], armB: [lerp(158, 60, ik(f, DOWN0, DOWN1)) - sw * 12, 30] }
      : { armF: [160 + sw * 14, 16 + sw * 6], armB: [152 - sw * 14, 20 - sw * 6] };
  return fuzail(f, [QASBA.CLIMB_X, wallY(f), QASBA.CLIMB_Z], [0, 0, -1], {
    ...arms,
    walk: climbing ? 0.55 : 0,
    step: f / 6.5,
    lean: -2,
    headTilt: still ? -6 + bow : 4,
    grip: true,
  });
};
const reader = (f: number): Act => {
  const reading = f >= D1 - 20 && f < TIL_END + 10;
  return {
    key: "qari",
    at: QASBA.READER,
    face: [0.08, 0, 1],
    h: 1.74,
    look: QARI,
    pose: { ...base(f), kneel: 1, lean: 10 + Math.sin(f / 9) * 4, headTilt: 16, armF: [44, 40], armB: [38, 36], eyeOpen: 0.55, look: 0, brow: 0.15, talk: reading ? 0.25 + 0.2 * Math.abs(Math.sin(f / 3.1)) : 0, mouth: "neutral" },
  };
};

// the ruin: he walks in from the dark, stands in a corner, then kneels there
const ENTER: V3 = [-0.6, 0, 4.6];
const walkIn = (f: number) => ik(f, K0, K0 + 92);
const travellers = (f: number): Act[] => {
  const talking = f >= K1 && f < K2 - 8;
  const scared = f >= K1 - 6;
  const asleep = f >= T0 + 30;
  const z = asleep ? 1 : 0;
  const warm: Partial<MusafirPose> = { armF: [48, 62], armB: [44, 60] };
  const mk = (key: string, at: V3, face: V3, look: typeof SETH, h: number, p: Partial<MusafirPose>): Act => ({
    key,
    at,
    face,
    h,
    look,
    pose: asleep ? { ...base(f), kneel: 1, lean: 26, headTilt: 30, eyeOpen: 0, armF: [30, 50], armB: [26, 50] } : { ...base(f), kneel: 1, lean: 8, ...warm, ...p },
  });
  void z;
  return [
    mk("seth", KHANDAR.SETH, [0.25, 0, 1], SETH, 1.78 * poolScale("ameer"), {
      brow: scared ? -0.65 : 0,
      talk: talking ? 0.45 + 0.35 * Math.abs(Math.sin(f / 2.7)) : 0,
      armF: talking ? [lerp(48, 96, ik(f, K1 + 8, K1 + 20)), 12] : warm.armF,
      look: scared ? 0.9 : 0.2,
      headTilt: scared ? -4 : 6,
      mouth: "neutral",
      eyeOpen: scared ? 1.1 : 0.9,
    }),
    mk("nani", KHANDAR.NANI, [0, 0, 1], NANI, 1.62 * poolScale("nani"), {
      brow: scared ? -0.8 : 0.1,
      khuff: scared ? "hand" : "none",
      look: scared ? 0.7 : 0,
      headTilt: scared ? 8 : 10,
      lean: scared ? 14 : 8,
    }),
    mk("jawan", KHANDAR.JAWAN, [-0.2, 0, 1], JAWAN, 1.75 * poolScale("naujawan"), {
      brow: scared ? -0.55 : 0.1,
      look: scared ? 1 : 0.3,
      headTilt: scared ? -6 : 4,
      lean: scared ? 2 : 8,
      armF: scared ? [70, 40] : warm.armF,
    }),
  ];
};
const inRuin = (f: number): Act => {
  if (f < K0 + 96) {
    const k = walkIn(f);
    const at = mix3(ENTER, KHANDAR.CORNER, k);
    return fuzail(f, at, [KHANDAR.CORNER[0] - ENTER[0], 0, KHANDAR.CORNER[2] - ENTER[2]], { walk: k > 0.01 && k < 0.99 ? 1 : 0, step: f / 4.8, armF: [14, 18], armB: [-8, 14], headTilt: 6 });
  }
  if (f < T0) {
    // he stands in the dark corner and listens; at line 7 his head goes down
    const down = ik(f, K2 + 20, K2 + 60);
    return fuzail(f, KHANDAR.CORNER, [0.6, 0, -1], { armF: [10 + down * 6, 14], armB: [-6, 12], headTilt: 4 + down * 20, lean: down * 6 });
  }
  // the tauba: he kneels, raises both hands, then bows
  const kneel = ik(f, T0 - 4, T0 + 14);
  const raise = ik(f, T0 + 10, T0 + 36);
  const bow = ik(f, T0 + 100, ROAD);
  return fuzail(f, KHANDAR.CORNER, [0.15, 0, -1], {
    kneel,
    armF: [lerp(10, 118, raise), lerp(14, 58, raise)],
    armB: [lerp(-6, 112, raise), lerp(12, 56, raise)],
    headTilt: lerp(-10, 18, bow) * raise + 6 * (1 - raise),
    lean: 6 + bow * 8,
  });
};
const onRoad = (f: number): Act => {
  const k = ck(f, ROAD, ROAD + 420);
  return fuzail(f, [0, 0, lerp(0, -9, k)], [0, 0, -1], { walk: 1, step: f / 5.2, armF: [12, 16], armB: [-8, 14], headTilt: -2 });
};

const actorsAt = (f: number): Act[] => {
  const p = placeAt(f);
  if (p === "qasba") return [onWall(f)];
  if (p === "khandar") return [...travellers(f), inRuin(f)];
  return [onRoad(f)];
};

// ------------------------------------------------------------------ camera (one continuous move per shot, soft dips between)
type Seg = { a: number; b: number; s0: Shot; s1: Shot; focus: V3; range: number };
// wall: low behind him, rising with him, then over his shoulder into the window
const W_A = sh([2.2, 0.6, 5.2], [0.9, 2.2, 0], 44);
const W_B = sh([1.7, 2.1, 4.0], [0.5, 2.8, -0.4], 42);
const W_C = sh([0.3, 2.72, 1.3], [0.1, 2.5, -1.6], 40);
// the ayah: from behind-right and below, the moon and the lit window, slowly closer (he stays in the upper half)
const A_A = sh([3.6, 1.0, 5.5], [0.55, 1.75, 0], 44);
const A_B = sh([3.2, 1.15, 5.0], [0.6, 1.95, 0], 44);
// down from the wall
const DN_B = sh([2.4, 1.1, 4.6], [0.9, 1.4, 0], 44);
// the ruin
const R_A = sh([1.2, 2.3, 9.6], [-0.8, 1.0, 1.8], 46);
const R_B = sh([-2.4, 2.1, 5.7], [-0.9, 0.95, -2.3], 50);
const F_A = sh([-0.4, 1.1, 0.6], [-0.55, 0.95, -2.9], 42);
const F_B = sh([0.4, 1.1, 0.6], [0.6, 0.95, -2.9], 42);
const O_A = sh([-3.2, 1.85, 2.8], [-0.15, 0.95, -2.95], 40);
const O_B = sh([-3.05, 1.72, 2.3], [-0.05, 0.95, -2.95], 36);
const P_A = sh([-1.0, 1.25, 3.7], [-2.3, 0.85, -0.5], 44);
const P_B = sh([-1.35, 1.0, 3.0], [-2.35, 0.95, -0.6], 42);
// the dawn road: behind him, rising and pulling back to the far town
const G_A = sh([0.6, 1.6, 6.0], [0, 1.4, -14], 40);
const G_B = sh([1.2, 3.6, 11], [0, 2.4, -80], 40);
const SEGS: Seg[] = [
  { a: 0, b: D1 - 4, s0: W_A, s1: W_B, focus: [QASBA.CLIMB_X, 2.2, 0.4], range: 4 },
  { a: D1 - 4, b: TIL - 3, s0: W_B, s1: W_C, focus: [0.1, 2.6, -1.4], range: 3 },
  { a: TIL - 3, b: D3 - 2, s0: A_A, s1: A_B, focus: [QASBA.CLIMB_X, 2.3, 0.4], range: 5 },
  { a: D3 - 2, b: R.deewar[1], s0: A_B, s1: DN_B, focus: [QASBA.CLIMB_X, 1.3, 0.4], range: 5 },
  { a: R.khandar[0], b: K1 - 3, s0: R_A, s1: R_B, focus: [-1.2, 0.9, 0.2], range: 6 },
  { a: K1 - 3, b: K2 - 3, s0: F_A, s1: F_B, focus: [0, 0.95, -2.95], range: 2.5 },
  { a: K2 - 3, b: T0 - 3, s0: O_A, s1: O_B, focus: [-0.1, 0.95, -2.95], range: 5 },
  { a: T0 - 3, b: ROAD, s0: P_A, s1: P_B, focus: [-2.35, 1.1, 0.7], range: 3 },
  { a: ROAD, b: ROAD + 420, s0: G_A, s1: G_B, focus: [0, 1, -3], range: 10 },
];
const segAt = (f: number): Seg => SEGS.find((s) => f < s.b) ?? SEGS[SEGS.length - 1];
// a soft handheld breath on top of every move
const breathe = (s: Shot, f: number): Shot => ({ ...s, pos: [s.pos[0] + Math.sin(f / 41) * 0.012, s.pos[1] + Math.sin(f / 33) * 0.01, s.pos[2]] });
const shotAt = (f: number) => {
  const s = segAt(f);
  return { shot: breathe(moveShot(f, s.a, s.b, s.s0, s.s1), f), focus: s.focus, range: s.range };
};

// ------------------------------------------------------------------ 3D world
const World: React.FC<{ f: number; so?: Shot; sharp?: boolean }> = ({ f, so, sharp }) => {
  const t = f / 30;
  const s = shotAt(f);
  const shot = so ?? s.shot;
  const p = placeAt(f);
  const actors = actorsAt(f);
  return (
    <>
      <CameraRig shot={shot} />
      {p === "qasba" && <Qasba t={t} lamp={1} />}
      {p === "khandar" && <Khandar t={t} fire={f < T0 ? 1 : lerp(1, 0.35, ck(f, T0, ROAD))} dawn={ck(f, T0 + 20, ROAD) * 0.8} />}
      {p === "raah" && <Raah t={t} sun={ck(f, ROAD, ROAD + 420)} />}
      {actors
        .filter((a) => a.at[1] < 0.05)
        .map((a) => (
          <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.24} opacity={p === "khandar" ? 0.4 : 0.28} />
        ))}
      <PostFX focus={s.focus} range={sharp ? 80 : s.range} bloom={p === "raah" ? 0.55 : 0.7} saturation={p === "qasba" ? 0.02 : p === "khandar" ? 0.0 : -0.08} contrast={0.12} brightness={p === "qasba" ? 0.03 : 0.02} />
    </>
  );
};

/** The 2D people; the man inside the room is drawn only inside the window opening. */
const Picture: React.FC<{ f: number; so?: Shot }> = ({ f, so }) => {
  const s = so ?? shotAt(f).shot;
  const p = placeAt(f);
  const warmFire = p === "khandar" ? () => "sepia(0.12) saturate(1.1) brightness(0.96)" : p === "qasba" ? () => "saturate(0.85) brightness(0.92) hue-rotate(-4deg)" : undefined;
  if (p !== "qasba") return <Puppets3D shot={s} actors={actorsAt(f)} filter={warmFire} />;
  const cam = shotCamera(s, VW, VH);
  const pts = qasbaWindow().map((c) => project(cam, c, VW, VH));
  const showWin = pts.every((q) => q.inFront);
  return (
    <>
      {showWin && (
        <>
          <defs>
            <clipPath id="daaku-window">
              <polygon points={pts.map((q) => `${q.x},${q.y}`).join(" ")} />
            </clipPath>
          </defs>
          <g clipPath="url(#daaku-window)">
            <Puppets3D shot={s} actors={[reader(f)]} noShadow heroMinPx={0} filter={() => "sepia(0.25) brightness(1.08)"} />
          </g>
        </>
      )}
      <Puppets3D shot={s} actors={actorsAt(f)} filter={warmFire} />
    </>
  );
};

// ------------------------------------------------------------------ overlay
const textStyle = (size: number, color = "#ffe27a"): React.CSSProperties => ({
  fontFamily: "Inter, 'DejaVu Sans', sans-serif",
  fontWeight: 900,
  fontSize: size,
  color,
  textAlign: "center",
  WebkitTextStroke: `${Math.round(size / 9)}px #0e0a10`,
  paintOrder: "stroke fill",
  textShadow: "0 8px 18px rgba(0,0,0,0.55)",
});
const DIPS: { at: number; col: string; w: number }[] = [
  { at: TIL - 3, col: "#0a1020", w: 8 },
  { at: R.khandar[0], col: "#06060e", w: 9 },
  { at: K1 - 3, col: "#140a08", w: 6 },
  { at: K2 - 3, col: "#140a08", w: 6 },
  { at: T0 - 3, col: "#140a08", w: 6 },
  { at: ROAD, col: "#fff0d6", w: 10 },
];
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const dipD = DIPS.reduce((b, d) => (Math.abs(f - d.at) < Math.abs(f - b.at) ? d : b));
  const dip = Math.max(0, 1 - Math.abs(f - dipD.at) / dipD.w);
  const o = interpolate(f, [END_TXT, END_TXT + 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      {f >= END_TXT && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 190, opacity: o }}>
          <div style={{ ...textStyle(104), maxWidth: 1000, lineHeight: 1.05 }}>{tr(lang, { ur: "Waqt aa gaya.", en: "The time has come." })}</div>
          <div style={{ ...textStyle(30, "#fff2d0"), WebkitTextStroke: "4px #0e0a10", marginTop: 18, maxWidth: 940 }}>Siyar A'lam an-Nubala 8/423 · Quran 57:16</div>
        </AbsoluteFill>
      )}
      {dip > 0 && <AbsoluteFill style={{ background: dipD.col, opacity: io(dip) }} />}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (real CC0 recordings; the player mutes them under the tilawat)
const sfx = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const SFX: FilmVisuals["sfx"] = [
  sfx("breeze.mp3", 0, 0.16, TIL),
  sfx("night-dogs.mp3", 20, 0.07, TIL),
  sfx("cloth.mp3", 14, 0.16),
  sfx("cloth.mp3", 110, 0.14),
  sfx("owl.mp3", 160, 0.08),
  sfx("heartbeat-slow.mp3", D1 + 10, 0.2, TIL),
  sfx("breeze.mp3", TIL_END + 2, 0.12, R.deewar[1]),
  sfx("cloth.mp3", DOWN0 + 4, 0.16),
  sfx("sand-thud.mp3", DOWN1 - 6, 0.2),
  sfx("fire-crackle.mp3", R.khandar[0], 0.2, ROAD),
  sfx("steps-mud.mp3", K0 + 2, 0.15, K0 + 92),
  sfx("whisper.mp3", K1 + 4, 0.1, K2),
  sfx("night-dogs.mp3", K1 + 50, 0.06, K2 + 40),
  sfx("breath-sigh.mp3", K2 + 70, 0.16),
  sfx("cloth.mp3", T0, 0.16),
  sfx("birds.mp3", ROAD, 0.14, ROAD + 600),
  sfx("camel-bell.mp3", ROAD + 30, 0.07, ROAD + 300),
  sfx("desert-bed.mp3", ROAD, 0.1, ROAD + 600),
  sfx("magic-shimmer.mp3", END_TXT, 0.12),
];

// ------------------------------------------------------------------ cover: the gold 57:16 card over the frozen climber
const thumbText = (size: number, color: string, stroke = 18): React.CSSProperties => ({
  fontFamily: "'DejaVu Sans', Inter, sans-serif",
  fontWeight: 900,
  fontSize: size,
  lineHeight: 1.0,
  color,
  textAlign: "center",
  textTransform: "uppercase",
  WebkitTextStroke: `${stroke}px #0a0610`,
  paintOrder: "stroke fill",
  textShadow: "0 12px 26px rgba(0,0,0,0.7)",
  letterSpacing: -1,
});
export const THUMB_AT = TIL + 200;
const THUMB_SHOT = sh([3.4, 1.0, 6.2], [0.6, 2.5, 0], 44);
const ThumbCard: React.FC<{ lang: Lang }> = ({ lang }) => {
  useAmiriQuran();
  const frames = TIL_END - TIL;
  return (
    <AbsoluteFill style={{ background: "#05070e" }}>
      <World3D w={VW} h={VH}>
        <World f={THUMB_AT} so={THUMB_SHOT} sharp />
      </World3D>
      <svg width={VW} height={VH} viewBox={`0 0 ${VW} ${VH}`} style={{ position: "absolute", inset: 0 }}>
        <Picture f={THUMB_AT} so={THUMB_SHOT} />
      </svg>
      <TilawatCard
        arabic="أَلَمۡ يَأۡنِ لِلَّذِينَ ءَامَنُوٓاْ أَن تَخۡشَعَ قُلُوبُهُمۡ لِذِكۡرِ ٱللَّهِ"
        tarjuma={tr(lang, { ur: "Kya imaan walon ka waqt nahi aaya… ki unke dil Allah ki yaad se jhuk jaayein?", en: "Has the time not come for the believers… that their hearts humble at the remembrance of Allah?" })}
        refText="Quran 57:16"
        local={Math.round(frames * 0.96)}
        frames={frames}
        top="52%"
        maxWidth={980}
      />
      <div style={{ position: "absolute", top: 140, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", transform: "rotate(-2deg)" }}>
        <div style={{ ...thumbText(lang === "en" ? 92 : 104, "#ffffff", 14), whiteSpace: "nowrap" }}>{lang === "en" ? "One verse stopped" : "Ek ayat ne"}</div>
        <div style={{ ...thumbText(lang === "en" ? 108 : 112, "#ffd83a", 18), marginTop: 10, whiteSpace: "nowrap" }}>{lang === "en" ? "the robber" : "daaku rok diya"}</div>
      </div>
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ scenes
const scene = (id: "deewar" | "khandar" | "tauba", beats: number[]): SceneVisual => ({
  nominal: [R[id][0], R[id][1]],
  beats,
  world: (f) => <World f={f} />,
  render: (f) => <Picture f={f} />,
});

export const daakuDeewarVisuals: FilmVisuals = {
  scenes: {
    deewar: scene("deewar", [D0, D1, TIL, D3]),
    khandar: scene("khandar", [K0, K1, K2]),
    tauba: scene("tauba", [T0, T1]),
  },
  sfx: SFX,
  thumbnails: [ThumbCard],
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
  inspect: (f: number, _ctx: SceneCtx) => {
    const s = shotAt(f);
    const p = placeAt(f);
    const a = actorsAt(f);
    return {
      closeUp: false,
      shot: s.shot,
      actors: a.map((x) => ({ key: x.key, at: x.at, h: x.pose.kneel ? x.h * (1 - 0.38 * (x.pose.kneel ?? 0)) : x.h, face: x.face })),
      solids:
        p === "qasba"
          ? [[-6.5, 6.5, 0, QASBA.WALL_H, QASBA.WALL_BACK, QASBA.WALL_FRONT]]
          : p === "khandar"
            ? [
                [-4.85, -4.35, 0, 1.2, -4.9, 2.2],
                [-4.4, 4.4, 0, 2.2, -5.6, -5.2],
              ]
            : [],
    };
  },
};
