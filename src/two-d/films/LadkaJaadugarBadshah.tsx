// "Ladka, Jaadugar aur Badshah" (Sahih Muslim 3005): 9:16 Short told like a fast 3D explainer (owner: Blender, "every
// second something happens"). Structure: flash-forward hook (the plain, the crowd, the king draws the bow, CUT +
// rewind), then the story in three tries (beast, mountain, sea), then the hook replays in full and the crowd believes.
// Backgrounds: Blender plates (blender/plates/kingdom.py -> public/plates/ladka-jaadugar-badshah), 2D puppets on
// plate anchors. Pace (skill fast-and-alive): a new picture every ~1-2 s, whips, flashes, punch-ins, macro inserts.
// Islamic rules: Allah is only named. The boy, monk, magician, king and minister are not Prophets/Companions.
// Never shown: beatings, the saw, the boy tied to the trunk, the arrow hitting him (the arrow leaves the bow, cut to
// the sky, then the crowd). The monk and minister's deaths: an empty hut with the lamp gone out.
// Transition object: the arrow / the boy's quiver (stone -> quiver -> the arrow the king takes from it).

import React from "react";
import { AbsoluteFill, Easing, interpolate } from "remotion";
import { tr, type FilmVisuals, type SceneCtx } from "../film/types";
import type { Lang } from "../film/schema";
import { blink, easeBack, kf, layerTransform, mix, VH, VW, type Cam } from "../kit";
import { BASE_POSE, foreAngle, LOOKS, Musafir, type Look, type MusafirPose } from "../Musafir";
import { MusafirFront, type FrontPose } from "../FrontFace";
import { Birds } from "../library/Village";
import { DryLeaf, DustMotes } from "../library/Courtyard";
import { FlashFx, HealGlow, LensFlare, LightLeak, RewindFx, WhipFx } from "../library/Fx";
import { ContactShadow, PlateImage, puppetScale, type PlateAnchor, type PlateMeta } from "../library/Plate";
import { SandPuff } from "../library/Desert";
import { Lightning, Rain } from "../library/Mountain";
import { Boat } from "../library/Sea";
import { Bhala, BowInsert, CrowdRow, Darinda, JaaduSmoke, Patthar, Tarkash, Teer, TohfaSandooq, WaveFx } from "../library/Saltanat";
import throneJ from "../../../public/plates/ladka-jaadugar-badshah/throne.json";
import hallSideJ from "../../../public/plates/ladka-jaadugar-badshah/hall_side.json";
import roadJ from "../../../public/plates/ladka-jaadugar-badshah/road.json";
import hutJ from "../../../public/plates/ladka-jaadugar-badshah/hut.json";
import beastJ from "../../../public/plates/ladka-jaadugar-badshah/beast_road.json";
import peakJ from "../../../public/plates/ladka-jaadugar-badshah/peak.json";
import seaJ from "../../../public/plates/ladka-jaadugar-badshah/sea.json";
import plainWideJ from "../../../public/plates/ladka-jaadugar-badshah/plain_wide.json";
import plainKingJ from "../../../public/plates/ladka-jaadugar-badshah/plain_king.json";

// ------------------------------------------------------------------ cast
const KING = { ...LOOKS.badshah, age: 0.55 };
const MAGI = { ...LOOKS.jaadugar, age: 1 };
const MONK = { ...LOOKS.raahib, age: 1.1 };
const WAZ = { ...LOOKS.wazir, age: 0.6 };
const WAZ_BLIND = { ...WAZ, blind: 1 };
const BOY = LOOKS.ladka;
const SOL = [LOOKS.sipahi1, LOOKS.sipahi2, LOOKS.sipahi3];
const FOLK = [LOOKS.kisan, LOOKS.raahgir, LOOKS.mazdoor, LOOKS.hammal, LOOKS.aurat, LOOKS.mallah];

// ------------------------------------------------------------------ plates
const PW = 1350;
const PH = 2400;
const A = (j: unknown) => (j as PlateMeta).anchors;
const THR = A(throneJ);
const HALL = A(hallSideJ);
const ROAD = A(roadJ);
const HUT = A(hutJ);
const BEAST = A(beastJ);
const PEAK = A(peakJ);
const SEA = A(seaJ);
const PWIDE = A(plainWideJ);
const PKING = A(plainKingJ);
const P = (shot: string) => `plates/ladka-jaadugar-badshah/${shot}.jpg`;

// ------------------------------------------------------------------ timeline (nominal frames, 30 fps)
const S1 = 0;
const S2 = 225;
const S3 = 405;
const S4 = 735;
const S5 = 1005;
const S6 = 1245;
const S7 = 1530;
const S8 = 1815;
const S9 = 1980;
const END = 2235;

// ------------------------------------------------------------------ helpers
type Mood = "hall" | "noon" | "dusk" | "storm" | "red";
const pose = (f: number, p: Partial<MusafirPose>, seed = 0): MusafirPose => ({
  ...BASE_POSE,
  time: f / 30,
  eyeOpen: blink(f, seed),
  lean: Math.sin(f / 17 + seed) * 2,
  headTilt: Math.sin(f / 23 + seed * 2) * 3,
  ...p,
});
/** Front close-up pose with micro life: blinks, eye darts, head tilt, quick nods (skill fast-and-alive). */
const fp = (f: number, p: Partial<FrontPose>, seed = 0): Partial<FrontPose> => {
  const dart = Math.floor((f + seed * 7) / 22) % 3;
  return {
    t: f / 30,
    eyeOpen: blink(f, seed),
    lookX: [0, 0.25, -0.15][dart],
    lookY: [0, -0.05, 0.1][dart],
    tilt: Math.sin(f / 19 + seed) * 3 + (Math.floor(f / 14) % 5 === 0 ? 3 : 0),
    turn: Math.sin(f / 41 + seed) * 0.14,
    ...p,
  };
};
const lin = (v: number) => v;
const k01 = (f: number, a: number, b: number) => Math.max(0, Math.min(1, (f - a) / (b - a)));
const snap = (f: number, a: number, n = 8) => easeBack(k01(f, a, a + n));
const Z0 = VW / PW;
const pcam = (x: number, y: number, z = 1): Cam => {
  const hw = VW / 2 / (Z0 * z);
  const hh = VH / 2 / (Z0 * z);
  return { x: Math.max(hw, Math.min(PW - hw, x)), y: Math.max(hh, Math.min(PH - hh, y)), zoom: Z0 * z };
};
type C3 = [number, number, number];
const camAt = (f: number, a: number, b: number, c0: C3, c1: C3, shakeAt?: number, shakeAmp = 3): Cam => {
  const k = Easing.inOut(Easing.quad)(k01(f, a, b));
  const sh = shakeAt !== undefined && f >= shakeAt && f < shakeAt + 14 ? Math.sin((f - shakeAt) * 2.6) * (14 - (f - shakeAt)) * shakeAmp : 0;
  // owner 2026-12-04: no zoom in / zoom out; the camera travels sideways (a slow truck, direction by shot) with only a hint of zoom
  const dir = Math.floor(a / 7) % 2 ? 1 : -1;
  return pcam(mix(c0[0], c1[0], k) + sh + dir * (k - 0.5) * 150, mix(c0[1], c1[1], k) + sh * 0.6, c0[2] + (c1[2] - c0[2]) * k * 0.3);
};
/** Camera move framed on a plate anchor: [dx m, dy m (up = negative), zoom] at the start and end. */
const camOn = (f: number, a: number, b: number, an: PlateAnchor, c0: C3, c1: C3, shakeAt?: number, shakeAmp = 3): Cam =>
  camAt(f, a, b, [an.x + c0[0] * an.pxPerM, an.y + c0[1] * an.pxPerM, c0[2]], [an.x + c1[0] * an.pxPerM, an.y + c1[1] * an.pxPerM, c1[2]], shakeAt, shakeAmp);
const at = (a: PlateAnchor, dx = 0, dy = 0): PlateAnchor => ({ x: a.x + dx * a.pxPerM, y: a.y + dy * a.pxPerM, pxPerM: a.pxPerM });
const lerpA = (a: PlateAnchor, b: PlateAnchor, k: number): PlateAnchor => ({ x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), pxPerM: mix(a.pxPerM, b.pxPerM, k) });
const anc = (m: Record<string, PlateAnchor>, name: string, fb: PlateAnchor): PlateAnchor => m[name] ?? fb;
const FB: PlateAnchor = { x: 675, y: 1700, pxPerM: 150 };

/** Light of the plate laid over the puppets so they sit in it. */
const Grade: React.FC<{ mood: Mood; k?: number }> = ({ mood, k = 1 }) => {
  if (mood === "noon") return null;
  const c = {
    hall: ["#ffb060", "#3a2040", 0.22],
    dusk: ["#ff9a50", "#5a3a80", 0.32],
    storm: ["#8a98b8", "#2a3040", 0.32],
    red: ["#ff7a40", "#5a1a3a", 0.3],
  }[mood] as [string, string, number];
  return (
    <g>
      <defs>
        <linearGradient id={`gr-${mood}`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor={c[0]} stopOpacity={c[2] * k} />
          <stop offset="1" stopColor={c[1]} stopOpacity={c[2] * 0.7 * k} />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={VW} height={VH} fill={`url(#gr-${mood})`} style={{ mixBlendMode: "soft-light" }} />
    </g>
  );
};

/** A plate with things standing in it (children in plate px), under one camera. */
const Shot: React.FC<{ plate: string; cam: Cam; blur?: number; mood: Mood; children?: React.ReactNode; fg?: React.ReactNode; rot?: number }> = ({ plate, cam, blur = 0, mood, children, fg, rot = 0 }) => (
  <>
    <g transform={`rotate(${rot} ${VW / 2} ${VH / 2})`}>
      <g transform={layerTransform(cam, 1, VW, VH)}>
        <PlateImage src={P(plate)} w={PW} h={PH} blur={blur} />
        {children}
      </g>
    </g>
    <Grade mood={mood} />
    {fg}
  </>
);

/** A person standing on a plate anchor (metres tall). `behind` is drawn at the shoulders behind the body (quiver). */
const Person: React.FC<{ a: PlateAnchor; metres?: number; look: Partial<Look>; p: MusafirPose; flip?: boolean; back?: boolean; holdF?: React.ReactNode; holdB?: React.ReactNode; behind?: React.ReactNode; rot?: number }> = ({
  a,
  metres = 1.72,
  look,
  p,
  flip,
  back,
  holdF,
  holdB,
  behind,
  rot = 0,
}) => {
  const s = puppetScale(a, metres);
  return (
    <g transform={rot ? `rotate(${rot} ${a.x} ${a.y - 150 * s})` : undefined}>
      <ContactShadow x={a.x} y={a.y} w={150 * s} />
      {behind && <g transform={`translate(${a.x + (flip ? 22 : -22) * s} ${a.y - 250 * s}) scale(${s})`}>{behind}</g>}
      <Musafir x={a.x} y={a.y} scale={s} flip={flip} back={back} look={look} pose={p} light="l" noShadow holdF={holdF} holdB={holdB} />
    </g>
  );
};
const level = (p: MusafirPose, look: Partial<Look>) => `rotate(${-foreAngle(p, "F", look)})`;
const spear = (p: MusafirPose, look: Partial<Look>) => (
  <g transform={`rotate(${-foreAngle(p, "F", look) + 8})`}>
    <Bhala s={0.7} />
  </g>
);
const stone = (p: MusafirPose, look: Partial<Look>) => <g transform={`${level(p, look)} translate(0 6)`}><Patthar s={0.9} /></g>;
const quiver = <Tarkash x={0} y={0} s={0.85} rot={-18} />;

/** Front close-up over a soft plate: the body runs out of frame. */
const Close: React.FC<{ f: number; a: number; b: number; plate: string; mood: Mood; look: Partial<Look>; p: Partial<FrontPose>; push?: [number, number]; bg?: C3; x?: number; fg?: React.ReactNode; shake?: number; ots?: Partial<Look>; swing?: 1 | -1 }> = ({
  f,
  a,
  b,
  plate,
  mood,
  look,
  p,
  push = [1.8, 1.98],
  bg = [675, 1200, 1.1],
  x = VW / 2,
  fg,
  shake = 0,
  ots,
  swing: swingIn,
}) => {
  const swing = swingIn ?? (Math.floor(a / 5) % 2 ? 1 : -1);
  // Jack-D style close-up (owner 2026-12-04): the camera never rests. It swings in from the side while pushing in, rolls a few
  // degrees, sways like a hand-held camera, the background slides the other way (parallax) and a blurred fast foreground passes.
  // The face keeps living: blink, eye darts, brow flicker on top of the given pose.
  const k = kf(f, [[a, 0], [b, 1]], lin);
  const e = k * k * (3 - 2 * k);
  const punch = 1;
  const s = mix(push[0], push[0] * 1.04, e) * punch;
  const breath = 1 + Math.sin(f / 8) * 0.009;
  const sh = shake * Math.sin(f * 2.3) * 8;
  const seed = (a * 7) % 13;
  const sway = Math.sin(f / 17 + seed) * 7;
  const rollDeg = swing * (-1 + 2 * e) + Math.sin(f / 23 + seed) * 0.5;
  const slideX = swing * (1 - e) * 120 - swing * e * 40; // arrives from the side
  const blinkPhase = (f + seed * 11) % 66;
  const blink = blinkPhase < 4 ? 1 - Math.sin((blinkPhase / 4) * Math.PI) * 0.92 : 1;
  const dart = Math.sin(f / 9 + seed * 2) * Math.sin(f / 31 + seed) * 0.35;
  const flick = Math.sin(f / 13 + seed) * 0.12;
  const pose: Partial<FrontPose> = { ...p, eyeOpen: Math.min(p.eyeOpen ?? 1, blink), lookX: (p.lookX ?? 0) + dart, brow: (p.brow ?? 0) + flick, t: f / 30, turn: (p.turn ?? 0) + Math.sin(f / 29 + seed) * 0.18 };
  return (
    <>
      <g transform={`rotate(${rollDeg * 0.6} ${VW / 2} ${VH / 2})`}>
        <Shot plate={plate} mood={mood} cam={pcam(bg[0] - swing * (e - 0.5) * 380, bg[1], bg[2])} blur={plate.includes("cu") ? 0 : 5} />
        <g transform={`translate(${x + slideX + Math.sin(f / 40) * 8 + sh + sway} ${1560 + sh * 0.5}) scale(${breath})`}>
          <MusafirFront x={0} y={0} s={s} look={look} pose={pose} light="l" />
        </g>
      </g>
      {ots && (
        <g style={{ filter: "blur(9px)" }} opacity={0.9} transform={`translate(${swing > 0 ? -110 : VW + 110} 2050) scale(${swing > 0 ? 1 : -1} 1)`}>
          <MusafirFront x={0} y={0} s={3.1} look={ots} pose={{ t: f / 30, turn: swing * 0.6 }} light="l" />
        </g>
      )}
      <Grade mood={mood} k={0.6} />
      <g style={{ filter: "blur(3px)", mixBlendMode: "screen" }}>
        <DustMotes t={f / 30 * 2.2} x={0} y={0} w={VW} h={VH} n={14} o={0.5} />
      </g>
      {fg}
    </>
  );
};
/** Medium two-shot in the throne room (replaces a talking-head close-up): the camera slides along the carpet from one person to
 *  the other, parallax from the plate, nobody is cropped to a face. pan = camera x in metres (from, to) around carpet_mid. */
const Duo: React.FC<{ f: number; a: number; b: number; other: Partial<Look>; pan: [number, number]; kTalk?: number; oTalk?: number; brow?: number }> = ({ f, a, b, other, pan, kTalk = 0, oTalk = 0, brow = 0 }) => {
  const cam = camOn(f, a, b, anc(THR, "carpet_mid", FB), [pan[0], -0.8, 1.7], [pan[1], -0.8, 1.7], undefined, 3);
  return (
    <Shot plate="throne" mood="hall" cam={cam} fg={<Fg f={f} embers />}>
      <Person a={anc(THR, "dais_l", FB)} metres={1.75} look={KING} p={pose(f, { armF: [10 + kTalk * 30, 20], brow: -0.4 + brow * 0.2, mouth: kTalk > 0.1 ? "open" : "neutral", lean: kTalk * 3 }, 3)} />
      <Person a={anc(THR, "carpet_r", FB)} metres={1.75} look={other} flip p={pose(f, { armF: [10 + oTalk * 40, 10], brow, mouth: oTalk > 0.1 ? "open" : "neutral", lean: oTalk * 4 }, 21)} />
    </Shot>
  );
};
const Fg: React.FC<{ f: number; leaves?: boolean; dust?: boolean; birds?: boolean; embers?: boolean; rain?: boolean }> = ({ f, leaves, dust = true, birds, embers, rain }) => {
  const t = f / 30;
  return (
    <>
      {birds && <Birds t={t} x={100} y={300} n={5} />}
      {dust && (
        <g style={{ mixBlendMode: "screen" }}>
          <DustMotes t={t} x={0} y={300} w={VW} h={1500} n={20} o={0.45} />
        </g>
      )}
      {embers &&
        Array.from({ length: 12 }, (_, i) => {
          const k = ((t * 0.5 + i / 12) % 1 + 1) % 1;
          return <circle key={i} cx={80 + ((i * 197) % 920) + Math.sin(k * 8 + i) * 30} cy={1800 - k * 1500} r={3 + (i % 3)} fill="#ffb040" opacity={(1 - k) * 0.8} />;
        })}
      {rain && <Rain t={t} w={VW} h={VH} n={120} wind={0.35} o={0.45} />}
      {leaves &&
        [0, 1, 2, 3, 4].map((i) => {
          const k = ((t * 0.35 + i / 5) % 1 + 1) % 1;
          return <DryLeaf key={i} x={-60 + k * 1250} y={1500 + i * 70 - Math.sin(k * 6 + i) * 120} rot={k * 720 + i * 50} s={1.6} tone={i} />;
        })}
    </>
  );
};
const svgFx = (node: React.ReactNode) => (
  <svg width={VW} height={VH} style={{ position: "absolute", inset: 0 }}>
    {node}
  </svg>
);

/** Macro bow insert over the soft sunset sky (the hook and its replay). */
const BowShot: React.FC<{ f: number; a: number; b: number; draw: number; release?: number; push?: number }> = ({ f, a, b, draw, release = 0, push = 0 }) => {
  const t = f / 30;
  const k = k01(f, a, b);
  return (
    <>
      <Shot plate="plain_sky" mood="red" cam={pcam(675 + k * 30, 1300, 1.15 + push * k)} blur={6} />
      <g transform={`translate(${VW / 2 + 90} ${VH * 0.47}) rotate(-14) scale(${1.35 + k * 0.12 + push * k * 0.3})`}>
        <BowInsert x={0} y={0} s={1} t={t} draw={draw} release={release} skin={KING.skin} sleeve={KING.robe} tremble={draw > 0.6 && release <= 0 ? 1 : 0} />
      </g>
      <Grade mood="red" k={0.5} />
    </>
  );
};

// ------------------------------------------------------------------ the picture, shot by shot
const ShotAt: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  const t = f / 30;
  // narration only (one voice): the character on screen moves his lips while the narrator quotes him
  const tN = ctx.talk("narrator");
  const tBoy = tN;
  const tKing = tN;
  const tWaz = tN;

  // ===== bridge scenes (v2, nominal frames 2300+; the missing information of the story)
  if (f >= 2300) {
    if (f < 2345) {
      // s3b: the monk, close: "Son, today you are better than me. You will be tested; do not give my clue."
      return <Close f={f} a={2300} b={2345} plate="road_cu" mood="noon" look={MONK} ots={BOY} p={fp(f, { brow: 0.2, talk: tN, mouth: tN > 0.05 ? "open" : "neutral", lookX: 0.2, tilt: 3 }, 7)} push={[1.9, 2.1]} />;
    }
    if (f < 2380) return <Close f={f} a={2345} b={2380} plate="hall_cu" mood="dusk" look={BOY} ots={MONK} p={fp(f, { brow: -0.5, mouth: "neutral", lookX: -0.2, lookY: 0.1 }, 1)} push={[1.9, 2.08]} />;
    if (f < 2425) {
      // s4b: the healed minister sits by the king
      const cam = camOn(f, 2380, 2425, anc(THR, "carpet_mid", FB), [0.3, -0.9, 1.45], [0, -1.0, 1.75]);
      return (
        <Shot plate="throne" mood="hall" cam={cam} fg={<Fg f={f} embers />}>
          <Person a={anc(THR, "dais_l", FB)} metres={1.75} look={KING} p={pose(f, { armF: [10, 20], brow: -0.3 }, 3)} />
          <Person a={anc(THR, "carpet_r", FB)} metres={1.75} look={WAZ} p={pose(f, { kneel: snap(f, 2386, 10), armF: [10, 10], mouth: tWaz > 0.1 ? "open" : "smile" }, 21)} flip />
        </Shot>
      );
    }
    if (f < 2470) return <Duo f={f} a={2425} b={2470} other={WAZ} oTalk={tWaz} pan={[-0.3, 1.1]} brow={0.4} />;
    if (f < 2505) {
      // s5b: the king's guards take the minister (nothing more is shown)
      const cam = camOn(f, 2470, 2505, anc(HALL, "carpet_mid", FB), [0.6, -0.9, 1.3], [0.8, -1.0, 1.5]);
      const step = k01(f, 2472, 2500);
      const c = anc(HALL, "carpet_mid", FB);
      return (
        <Shot plate="hall_side" mood="red" cam={cam} fg={<Fg f={f} embers />}>
          <Person a={anc(HALL, "dais_front", FB)} metres={1.75} look={KING} flip p={pose(f, { armF: [90, 0], brow: -1, mouth: "open" }, 3)} />
          <Person a={c} metres={1.75} look={WAZ} p={pose(f, { armF: [10, 10], headTilt: 10 }, 21)} />
          <Person a={at(c, -1.8 + step * 0.9, 0.2)} metres={1.8} look={SOL[0]} p={pose(f, { walk: step < 1 ? 1 : 0, step: f / 3, armF: [60, 40] }, 30)} />
          <Person a={at(c, 1.8 - step * 0.9, 0.3)} metres={1.8} look={SOL[1]} flip p={pose(f, { walk: step < 1 ? 1 : 0, step: f / 3 + 1, armF: [60, 40] }, 31)} />
        </Shot>
      );
    }
    if (f < 2540) return <Close f={f} a={2505} b={2540} plate="hall_cu" mood="red" look={WAZ} p={fp(f, { brow: -1, tear: k01(f, 2508, 2535) * 0.5, mouth: "neutral", lookY: 0.2, tilt: 6 }, 21)} push={[1.95, 2.15]} />;
    return <Close f={f} a={2540} b={2570} plate="hall_cu" mood="red" look={BOY} p={fp(f, { brow: -1, tear: k01(f, 2542, 2568) * 0.6, mouth: "neutral", lookY: 0.2 }, 1)} push={[1.95, 2.15]} />;
  }

  // ===== s1: the hook (flash-forward): the plain, the crowd, the king, the bow… CUT, rewind
  if (f < 32) {
    const cam = camAt(f, 0, 32, [700, 900, 1.05], [640, 1180, 1.35]);
    return <Shot plate="plain_wide" mood="red" cam={cam} fg={<Fg f={f} birds />} />;
  }
  if (f < 62) {
    const cam = camAt(f, 32, 62, [560, 1250, 1.1], [700, 1250, 1.2]);
    return (
      <Shot plate="plain_crowd" mood="red" cam={cam} fg={<Fg f={f} />}>
        <CrowdRow x={-60} y={2400} w={1500} n={7} s={1.4} t={t} seed={2} />
      </Shot>
    );
  }
  if (f < 96) {
    // the king's back on the dais, the lone trunk far away across the plain
    const cam = camAt(f, 62, 96, [675, 1250, 1.0], [675, 1150, 1.18]);
    const d = anc(PKING, "dais", FB);
    return (
      <Shot plate="plain_king" mood="red" cam={cam} fg={<Fg f={f} />}>
        <Person a={at(d, -0.75, 0.25)} metres={1.75} look={KING} back p={pose(f, { armF: [70 + snap(f, 70, 10) * 20, 20], armB: [40, 30] }, 3)} />
      </Shot>
    );
  }
  if (f < 128) return <BowShot f={f} a={96} b={128} draw={0.2 + k01(f, 96, 124) * 0.5} />;
  if (f < 162) {
    return (
      <Close
        f={f}
        a={128}
        b={162}
        plate="plain_cu"
        mood="red"
        look={KING}
        p={fp(f, { brow: -0.8, eyeOpen: 0.55, lookX: 0.5, lookY: -0.1, mouth: "neutral", turn: 0.25 }, 3)}
        push={[1.95, 2.15]}
      />
    );
  }
  if (f < 200) return <BowShot f={f} a={162} b={200} draw={0.7 + k01(f, 162, 186) * 0.3} push={1} />;
  if (f < S2) {
    // freeze on the arrow tip, then rewind
    return (
      <>
        <BowShot f={186} a={162} b={200} draw={1} push={1} />
        {svgFx(<RewindFx k={k01(f, 200, 206)} t={t} w={VW} h={VH} />)}
      </>
    );
  }

  // ===== s2: the magician, the road, the monk
  if (f < 270) {
    // the throne hall: the king on the dais points; the boy is sent; the old magician waits
    const cam = camOn(f, S2, 270, anc(THR, "dais_front", FB), [0.3, -0.2, 1.4], [0.3, -0.4, 1.6]);
    const pt = snap(f, 232, 8);
    return (
      <Shot plate="throne" mood="hall" cam={cam} fg={<Fg f={f} embers />}>
        <Person a={anc(THR, "dais_l", FB)} metres={1.75} look={KING} p={pose(f, { armF: [40 + pt * 60, 10], armB: [10, 20], brow: -0.4, mouth: tKing > 0.1 ? "open" : "neutral" }, 3)} />
        <Person a={anc(THR, "dais_r", FB)} metres={1.68} look={MAGI} p={pose(f, { armF: [50 + Math.sin(t * 3) * 10, 70], armB: [30, 60], lean: 8 }, 6)} flip />
        <g transform={`translate(${anc(THR, "dais_r", FB).x + 40} ${anc(THR, "dais_r", FB).y - 120})`}>
          <JaaduSmoke x={0} y={0} s={0.35} t={t} o={0.7} />
        </g>
        <Person a={anc(THR, "carpet_r", FB)} metres={1.45} look={BOY} p={pose(f, { lean: 18 * snap(f, 248, 8), armF: [10, 10] }, 1)} back />
      </Shot>
    );
  }
  if (f < 315) {
    // on the road toward the magician's tower (green glow far away); he walks fast, the camera tracks
    const cam = camOn(f, 270, 315, anc(ROAD, "road_mid", FB), [0.6, -1.6, 1.15], [0.6, -1.6, 1.35]);
    const r0 = anc(ROAD, "road_near", FB);
    const r1 = anc(ROAD, "road_mid", FB);
    return (
      <Shot plate="road" mood="noon" cam={cam} fg={<Fg f={f} birds />}>
        <Person a={lerpA(r0, r1, k01(f, 270, 330) * 0.6)} metres={1.45} look={BOY} back behind={quiver} p={pose(f, { walk: 1, step: f / 2.6, armF: [30, 20] }, 1)} />
      </Shot>
    );
  }
  if (f < 360) {
    // the monk's hut: the old monk on his mat speaks gently; the boy stops and sits to listen
    const cam = camOn(f, 315, 360, lerpA(anc(HUT, "hut_mat", FB), anc(HUT, "hut_road", FB), 0.5), [0, -0.8, 1.5], [-0.2, -0.7, 1.75]);
    const sit = snap(f, 330, 10);
    return (
      <Shot plate="hut" mood="noon" cam={cam} fg={<Fg f={f} leaves />}>
        <Person a={anc(HUT, "hut_mat", FB)} metres={1.65} look={MONK} p={pose(f, { kneel: 1, armF: [50 + Math.sin(t * 4) * 18, 60], mouth: Math.sin(t * 8) > 0 ? "open" : "neutral" }, 7)} />
        <Person a={at(anc(HUT, "hut_road", FB), -0.4 * sit, 0)} metres={1.45} look={BOY} flip behind={quiver} p={pose(f, { kneel: sit, walk: sit < 0.5 ? 1 : 0, step: f / 3, armF: [20, 30], headTilt: -6 }, 1)} />
      </Shot>
    );
  }
  if (f < S3) {
    // the boy's face: he is caught by the words, a small smile grows
    return <Close f={f} a={360} b={S3} plate="road_cu" mood="noon" look={BOY} p={fp(f, { brow: 0.3 + k01(f, 370, 395) * 0.4, mouth: f > 382 ? "smile" : "neutral", wide: 0.3, lookX: -0.3, lookY: 0.05 }, 1)} push={[1.85, 2.05]} />;
  }

  // ===== s3: the beast on the road, the boy's prayer, the stone
  if (f < 450) {
    const cam = camAt(f, S3, 450, [675, 1300, 1.05], [675, 1250, 1.2], 410, 4);
    const b = anc(BEAST, "road_far", FB);
    const bs = (b.pxPerM * 2.3) / 380;
    return (
      <Shot plate="beast_road" mood="noon" cam={cam} fg={<Fg f={f} />}>
        <Darinda x={b.x} y={b.y} s={bs} t={t} roar={f > 412 && f < 440 ? 1 : 0.15} />
        <Person a={anc(BEAST, "cart_l", FB)} metres={1.7} look={FOLK[0]} p={pose(f, { kneel: 0.6, armF: [140, 60], armB: [130, 60], brow: -1, mouth: "open" }, 11)} flip />
        <Person a={anc(BEAST, "cart_r", FB)} metres={1.7} look={FOLK[4]} p={pose(f, { armF: [120, 90], armB: [110, 90], lean: -10, brow: -1, mouth: "open" }, 12)} />
      </Shot>
    );
  }
  if (f < 495) {
    // macro on the beast's roar (camera shake)
    const b = anc(BEAST, "road_far", FB);
    const cam = camAt(f, 450, 495, [b.x - 120, b.y - 200, 3.0], [b.x - 140, b.y - 220, 3.4], 452, 5);
    return (
      <Shot plate="beast_road" mood="noon" cam={cam} fg={<Fg f={f} />}>
        <Darinda x={b.x} y={b.y} s={(b.pxPerM * 2.3) / 380} t={t} roar={0.4 + Math.abs(Math.sin(t * 6)) * 0.6} />
      </Shot>
    );
  }
  if (f < 540) {
    // the boy, from behind, picks up a stone
    const cam = camAt(f, 495, 540, [675, 1500, 1.25], [675, 1420, 1.4]);
    const pick = k01(f, 500, 520);
    const bend = pick < 0.5 ? pick * 2 : 2 - pick * 2;
    const b = anc(BEAST, "road_far", FB);
    return (
      <Shot plate="beast_road" mood="noon" cam={cam} fg={<Fg f={f} />}>
        <Darinda x={b.x} y={b.y} s={(b.pxPerM * 2.3) / 380} t={t} roar={0.15} />
        <Person a={at(anc(BEAST, "road_near", FB), 0, 0)} metres={1.45} look={BOY} back behind={quiver} p={pose(f, { lean: bend * 60, armF: [-20 + bend * 60 + (pick > 0.5 ? 40 : 0), 20], grip: pick > 0.5 }, 1)} holdF={pick > 0.5 ? undefined : undefined} />
      </Shot>
    );
  }
  if (f < 630) {
    // his prayer, close: hands up, eyes up, then the stone in his fist
    const stoneIn = f > 590;
    return (
      <Close
        f={f}
        a={540}
        b={630}
        plate="road_cu"
        mood="noon"
        look={BOY}
        p={fp(f, { brow: -0.3, lookY: -0.5, lookX: 0, talk: tBoy, mouth: "open", hands: "dua", handsUp: snap(f, 544, 8), eyeOpen: f > 600 ? 0.9 : blink(f, 1) }, 1)}
        push={f < 590 ? [1.8, 1.95] : [2.1, 2.3]}
        fg={stoneIn ? svgFx(<Patthar x={VW / 2 + 230} y={1500 - snap(f, 590, 8) * 300} s={4} rot={f * 2} />) : undefined}
      />
    );
  }
  if (f < 665) {
    // the stone flies (slow-mo streak) toward the beast
    const b = anc(BEAST, "road_far", FB);
    const n = anc(BEAST, "road_near", FB);
    const k = Easing.out(Easing.quad)(k01(f, 630, 662));
    const sx = mix(n.x + 40, b.x - 60, k);
    const sy = mix(n.y - 260, b.y - 250, k) - Math.sin(k * Math.PI) * 220;
    const cam = camAt(f, 630, 665, [n.x, n.y - 500, 1.4], [b.x, b.y - 300, 1.9]);
    return (
      <Shot plate="beast_road" mood="noon" cam={cam} fg={<Fg f={f} />}>
        <Darinda x={b.x} y={b.y} s={(b.pxPerM * 2.3) / 380} t={t} roar={0.6} />
        {[0, 1, 2, 3].map((i) => (
          <circle key={i} cx={sx - i * 18} cy={sy + i * 6} r={10 - i * 2} fill="#ffffff" opacity={0.5 - i * 0.12} />
        ))}
        <Patthar x={sx} y={sy} s={1.1} rot={f * 25} />
      </Shot>
    );
  }
  if (f < 700) {
    // the beast falls on its side, dust
    const b = anc(BEAST, "road_far", FB);
    const fall = Easing.in(Easing.quad)(k01(f, 666, 684));
    const cam = camAt(f, 665, 700, [b.x, b.y - 300, 1.7], [b.x, b.y - 240, 1.5], 684, 4);
    return (
      <Shot plate="beast_road" mood="noon" cam={cam} fg={<Fg f={f} />}>
        <Darinda x={b.x} y={b.y} s={(b.pxPerM * 2.3) / 380} t={t} fall={fall} />
        <SandPuff x={b.x} y={b.y} age={f - 684} s={b.pxPerM / 60} />
        <SandPuff x={b.x - 120} y={b.y} age={f - 688} s={b.pxPerM / 80} />
      </Shot>
    );
  }
  if (f < S4) {
    // the people walk past again; one looks at the boy in wonder
    const cam = camAt(f, 700, S4, [675, 1350, 1.12], [675, 1300, 1.22]);
    const b = anc(BEAST, "road_far", FB);
    return (
      <Shot plate="beast_road" mood="noon" cam={cam} fg={<Fg f={f} birds />}>
        <Darinda x={b.x} y={b.y} s={(b.pxPerM * 2.3) / 380} t={t} fall={1} />
        {[0, 1, 2].map((i) => (
          <Person key={i} a={lerpA(anc(BEAST, i % 2 ? "cart_r" : "cart_l", FB), anc(BEAST, "road_mid", FB), ((t * 0.5 + i * 0.3) % 1))} metres={1.7} look={FOLK[i + 1]} p={pose(f, { walk: 1, step: f / 3 + i, armF: [30, 20] }, 13 + i)} back />
        ))}
        <Person a={anc(BEAST, "road_near", FB)} metres={1.45} look={BOY} back behind={quiver} p={pose(f, { armF: [10, 10] }, 1)} />
      </Shot>
    );
  }

  // ===== s4: the blind minister, the gifts, "Allah heals", his sight comes back
  if (f < 780) {
    const cam = camOn(f, S4, 780, lerpA(anc(HUT, "hut_door", FB), anc(HUT, "hut_road", FB), 0.6), [0.5, -0.9, 1.3], [0.4, -0.9, 1.45]);
    const d = anc(HUT, "hut_door", FB);
    const r = anc(HUT, "hut_road", FB);
    const walk = k01(f, S4, 770);
    return (
      <Shot plate="hut" mood="noon" cam={cam} fg={<Fg f={f} />}>
        <Person a={at(d, -0.5, 0)} metres={1.45} look={BOY} behind={quiver} p={pose(f, { armF: [15, 20] }, 1)} />
        <TohfaSandooq x={d.x + d.pxPerM * mix(1.6, 0.4, walk)} y={d.y + 10} s={d.pxPerM / 260} t={t} />
        <Person a={at(d, mix(1.9, 1.1, walk), 0.1)} metres={1.75} look={WAZ_BLIND} flip p={pose(f, { walk: walk < 1 ? 0.7 : 0, step: f / 4, armF: [70, 10], lean: 4, look: 0 }, 21)} />
        <Person a={at(d, mix(2.7, 1.9, walk), 0.2)} metres={1.68} look={FOLK[2]} flip p={pose(f, { walk: walk < 1 ? 0.7 : 0, step: f / 4 + 1, armF: [90, 40], armB: [90, 40] }, 22)} />
      </Shot>
    );
  }
  if (f < 825) {
    // the minister's blind face, gifts glittering below
    return (
      <Close
        f={f}
        a={780}
        b={825}
        plate="road_cu"
        mood="noon"
        look={WAZ_BLIND}
        p={fp(f, { brow: -0.5, mouth: "smile", lookX: 0, lookY: 0, hands: "hold", handsUp: 0.6 }, 21)}
        push={[1.85, 2.0]}
        fg={svgFx(<TohfaSandooq x={VW / 2} y={VH + 60} s={2.2} t={t} />)}
      />
    );
  }
  if (f < 870) {
    // the boy: "Main shifa nahi deta, shifa Allah deta hai" (a firm shake of the head)
    const shake = f > 832 && f < 846 ? Math.sin((f - 832) * 1.4) * 0.35 : 0;
    return <Close f={f} a={825} b={870} plate="road_cu" mood="noon" look={BOY} p={fp(f, { brow: 0.1, talk: tBoy, mouth: "open", turn: shake, lookY: f > 850 ? -0.4 : 0 }, 1)} push={[1.9, 2.05]} />;
  }
  if (f < 900) {
    // he pushes the chest back
    const cam = camOn(f, 870, 900, anc(HUT, "hut_door", FB), [0.5, -0.7, 1.6], [0.55, -0.7, 1.75]);
    const d = anc(HUT, "hut_door", FB);
    const push = snap(f, 874, 8);
    return (
      <Shot plate="hut" mood="noon" cam={cam} fg={<Fg f={f} />}>
        <Person a={at(d, -0.3, 0)} metres={1.45} look={BOY} behind={quiver} p={pose(f, { armF: [40 + push * 50, 10], armB: [30 + push * 40, 10], lean: push * 12 }, 1)} />
        <TohfaSandooq x={d.x + d.pxPerM * (0.35 + push * 0.4)} y={d.y + 6} s={d.pxPerM / 260} t={t} shine={0.3} />
        <Person a={at(d, 1.2, 0.1)} metres={1.75} look={WAZ_BLIND} flip p={pose(f, { armF: [60, 20], lean: 4 }, 21)} />
      </Shot>
    );
  }
  if (f < 950) {
    // light comes back to his eyes
    const heal = k01(f, 905, 935);
    return (
      <Close
        f={f}
        a={900}
        b={950}
        plate="road_cu"
        mood="noon"
        look={{ ...WAZ, blind: 1 - heal }}
        p={fp(f, { brow: heal > 0.5 ? 0.8 : -0.2, wide: heal, mouth: heal > 0.6 ? "smile" : "open", tear: heal > 0.4 ? k01(f, 920, 950) : 0, lookX: heal > 0.8 ? Math.sin(t * 6) * 0.5 : 0 }, 21)}
        push={[1.9, 2.15]}
        fg={svgFx(<HealGlow x={VW / 2} y={1100} k={Math.sin(heal * Math.PI) * 0.9 + (heal > 0.95 ? 0.15 : 0)} t={t} r={420} />)}
      />
    );
  }
  if (f < S5) {
    // he looks around at the world again, hands up in thanks; the boy smiles
    const cam = camOn(f, 950, S5, anc(HUT, "hut_door", FB), [0.4, -0.9, 1.55], [0.4, -0.9, 1.4]);
    const d = anc(HUT, "hut_door", FB);
    return (
      <Shot plate="hut" mood="noon" cam={cam} fg={<Fg f={f} birds />}>
        <Person a={at(d, -0.4, 0)} metres={1.45} look={BOY} behind={quiver} p={pose(f, { armF: [15, 20], mouth: "smile" }, 1)} />
        <Person a={at(d, 1.1, 0.1)} metres={1.75} look={WAZ} flip p={pose(f, { armF: [150 + Math.sin(t * 5) * 10, 20], armB: [140, 20], headTilt: -15, mouth: "smile", brow: 0.8 }, 21)} />
      </Shot>
    );
  }

  // ===== s5: the court: "Do you have a Lord other than me?" … "My Lord and your Lord is Allah."
  if (f < 1040) {
    const cam = camOn(f, S5, 1040, anc(THR, "carpet_mid", FB), [0, -0.9, 1.5], [0, -1.0, 1.75]);
    const rise = snap(f, 1012, 10);
    return (
      <Shot plate="throne" mood="hall" cam={cam} fg={<Fg f={f} embers />}>
        <Person a={anc(THR, "dais_l", FB)} metres={1.75} look={KING} p={pose(f, { lean: -6 + rise * 14, armF: [10 + rise * 40, 20], brow: -0.8 }, 3)} />
        <Person a={anc(THR, "carpet_r", FB)} metres={1.75} look={WAZ} back p={pose(f, { armF: [10, 10] }, 21)} />
        {[-1, 1].map((sd, i) => (
          <Person key={sd} a={at(anc(THR, sd < 0 ? "side_l" : "side_r", FB), 0, 0)} metres={1.8} look={SOL[i]} flip={sd > 0} p={pose(f, { armF: [20, 80], grip: true }, 30 + i)} holdF={spear(pose(f, { armF: [20, 80] }, 30 + i), SOL[i])} />
        ))}
      </Shot>
    );
  }
  if (f < 1075) {
    return <Duo f={f} a={1040} b={1075} other={WAZ} kTalk={tKing} pan={[0.9, -0.3]} brow={-0.9} />;
  }
  if (f < 1130) {
    return <Duo f={f} a={1075} b={1130} other={WAZ} oTalk={tWaz} pan={[-0.2, 1.1]} brow={0.3} />;
  }
  if (f < 1170) {
    // the king points: guards close in (nothing more is shown)
    const cam = camOn(f, 1130, 1170, anc(HALL, "carpet_mid", FB), [0.6, -0.9, 1.3], [0.8, -1.0, 1.45]);
    const step = k01(f, 1136, 1165);
    const c = anc(HALL, "carpet_mid", FB);
    return (
      <Shot plate="hall_side" mood="hall" cam={cam} fg={<Fg f={f} embers />}>
        <Person a={anc(HALL, "dais_front", FB)} metres={1.75} look={KING} flip p={pose(f, { armF: [80 + snap(f, 1132, 6) * 20, 0], brow: -1, mouth: "open" }, 3)} />
        <Person a={c} metres={1.75} look={WAZ} p={pose(f, { armF: [10, 10], headTilt: -6 }, 21)} />
        <Person a={at(c, -1.8 + step * 0.9, 0.2)} metres={1.8} look={SOL[0]} p={pose(f, { walk: step < 1 ? 1 : 0, step: f / 3, armF: [60, 40] }, 30)} />
        <Person a={at(c, 1.8 - step * 0.9, 0.3)} metres={1.8} look={SOL[1]} flip p={pose(f, { walk: step < 1 ? 1 : 0, step: f / 3 + 1, armF: [60, 40] }, 31)} />
      </Shot>
    );
  }
  if (f < 1210) {
    // the monk's hut at dusk: empty, the lamp gone out, leaves blowing past
    const cam = camOn(f, 1170, 1210, anc(HUT, "hut_door", FB), [-0.6, -1.0, 1.3], [-0.8, -1.0, 1.45]);
    return <Shot plate="hut_dusk" mood="dusk" cam={cam} fg={<Fg f={f} leaves dust={false} />} />;
  }
  if (f < S6) {
    // the boy: hurt, then the jaw sets
    return <Close f={f} a={1210} b={S6} plate="hall_cu" mood="hall" look={BOY} p={fp(f, { brow: f < 1226 ? -1 : -0.2, tear: k01(f, 1212, 1240) * 0.6, mouth: "neutral", lookY: 0.2 }, 1)} push={[1.95, 2.1]} />;
  }

  // ===== s6: the mountain shakes, the boat turns over, he walks back
  if (f < 1290) {
    // soldiers take him up to the summit edge in the storm; his prayer starts
    const cam = camOn(f, S6, 1290, anc(PEAK, "summit", FB), [0, -1.2, 2.3], [0.1, -1.2, 2.6]);
    const s0 = anc(PEAK, "summit", FB);
    return (
      <Shot plate="peak" mood="storm" cam={cam} fg={<Fg f={f} dust={false} rain />}>
        <Person a={at(s0, 0.2, 0)} metres={1.45} look={BOY} behind={quiver} p={pose(f, { armF: [130, 20], armB: [120, 20], headTilt: -18 }, 1)} />
        {SOL.map((l, i) => (
          <Person key={i} a={at(anc(PEAK, i === 1 ? "summit_r" : "summit_l", FB), (i - 1) * 0.5, 0.1 * i)} metres={1.8} look={l} flip={i === 1} p={pose(f, { armF: [30, 80] }, 30 + i)} holdF={spear(pose(f, { armF: [30, 80] }, 30 + i), l)} />
        ))}
      </Shot>
    );
  }
  if (f < 1335) {
    return (
      <Close
        f={f}
        a={1290}
        b={1335}
        plate="peak"
        mood="storm"
        look={BOY}
        p={fp(f, { brow: -0.2, lookY: -0.6, talk: tBoy, mouth: "open", hands: "dua", handsUp: 1 }, 1)}
        push={[1.85, 2.0]}
        bg={[700, 1000, 1.2]}
        fg={<Fg f={f} dust={false} rain />}
      />
    );
  }
  if (f < 1380) {
    // THE MOUNTAIN SHAKES: lightning, the soldiers stumble and fall away; the boy stands
    const cam = camOn(f, 1335, 1380, anc(PEAK, "summit", FB), [0, -1.2, 2.5], [0, -0.6, 1.8], 1337, 7);
    const s0 = anc(PEAK, "summit", FB);
    const fall = Easing.in(Easing.quad)(k01(f, 1346, 1372));
    return (
      <Shot plate="peak" mood="storm" cam={cam} rot={f < 1360 ? Math.sin(f * 1.7) * 2 : 0} fg={<>{svgFx(<Lightning x={760} y={0} len={1000} k={k01(f, 1336, 1346) < 1 ? 1 - k01(f, 1336, 1346) : 0} seed={3} />)}<Fg f={f} dust={false} rain /></>}>
        <Person a={at(s0, 0.2, 0)} metres={1.45} look={BOY} behind={quiver} p={pose(f, { armF: [130, 20], armB: [120, 20], headTilt: -18 }, 1)} />
        {SOL.map((l, i) => (
          <g key={i} opacity={1 - k01(f, 1366, 1376)}>
            <Person a={at(anc(PEAK, i === 1 ? "summit_r" : "summit_l", FB), (i - 1) * 0.5 + fall * (i === 1 ? 3 : -3), fall * 6)} rot={fall * (i === 1 ? 70 : -70)} metres={1.8} look={l} flip={i === 1} p={pose(f, { armF: [150, 40], armB: [150, 40], mouth: "open", brow: -1 }, 30 + i)} />
          </g>
        ))}
      </Shot>
    );
  }
  if (f < 1425) {
    // at sea: soldiers row him out in the storm
    const cam = camOn(f, 1380, 1425, anc(SEA, "boat", FB), [0, -1.4, 1.5], [0, -1.4, 1.75]);
    const b = anc(SEA, "boat", FB);
    const bs = (b.pxPerM * 6) / 660;
    return (
      <Shot plate="sea" mood="storm" cam={cam} fg={<Fg f={f} dust={false} rain />}>
        <Boat x={b.x} y={b.y} s={bs} t={t * 1.6} sail={false} layer="back" rock={2.4} />
        <Person a={at(b, 0, -0.5)} metres={1.45} look={BOY} behind={quiver} p={pose(f, { armF: [130, 20], armB: [120, 20], headTilt: -15 }, 1)} />
        <Person a={at(b, -1.6, -0.5)} metres={1.8} look={SOL[0]} p={pose(f, { armF: [60 + Math.sin(t * 5) * 30, 40], lean: 10 }, 30)} />
        <Person a={at(b, 1.6, -0.5)} metres={1.8} look={SOL[2]} flip p={pose(f, { armF: [60 + Math.sin(t * 5 + 1) * 30, 40], lean: 10 }, 32)} />
        <Boat x={b.x} y={b.y} s={bs} t={t * 1.6} sail={false} layer="front" rock={2.4} />
      </Shot>
    );
  }
  if (f < 1470) {
    // a wave: the boat turns over
    const cam = camOn(f, 1425, 1470, anc(SEA, "boat", FB), [0, -1.4, 1.7], [0, -1.2, 1.9], 1436, 5);
    const b = anc(SEA, "boat", FB);
    const bs = (b.pxPerM * 6) / 660;
    const flipK = Easing.inOut(Easing.cubic)(k01(f, 1434, 1452));
    return (
      <Shot plate="sea" mood="storm" cam={cam} fg={<><Fg f={f} dust={false} rain />{svgFx(<WaveFx x={VW / 2} y={1250} s={1.4} k={k01(f, 1430, 1462)} t={t} />)}</>}>
        <g transform={`rotate(${flipK * 165} ${b.x} ${b.y - 60})`} opacity={1 - k01(f, 1452, 1464)}>
          <Boat x={b.x} y={b.y} s={bs} t={t * 1.6} sail={false} layer="back" rock={2.4} />
          {f < 1446 && <Person a={at(b, -1.6, -0.5)} metres={1.8} look={SOL[0]} p={pose(f, { armF: [160, 40], armB: [150, 40], mouth: "open", brow: -1 }, 30)} />}
          {f < 1446 && <Person a={at(b, 1.6, -0.5)} metres={1.8} look={SOL[2]} flip p={pose(f, { armF: [160, 40], armB: [150, 40], mouth: "open", brow: -1 }, 32)} />}
          <Boat x={b.x} y={b.y} s={bs} t={t * 1.6} sail={false} layer="front" rock={2.4} />
        </g>
      </Shot>
    );
  }
  if (f < S7) {
    // he walks back into the throne hall alone; the king jumps up
    const cam = camOn(f, 1470, S7, anc(THR, "carpet_mid", FB), [0, -0.9, 1.35], [0, -1.1, 1.6]);
    const w = k01(f, 1470, 1525);
    const up2 = snap(f, 1496, 8);
    return (
      <Shot plate="throne" mood="hall" cam={cam} fg={<Fg f={f} embers />}>
        <Person a={anc(THR, "dais_l", FB)} metres={1.75} look={KING} p={pose(f, { lean: -12 * up2, armF: [20 + up2 * 70, 30], armB: [10 + up2 * 60, 30], mouth: up2 > 0.5 ? "open" : "neutral", brow: up2 > 0.5 ? 1 : -0.5 }, 3)} />
        <Person a={lerpA(at(anc(THR, "carpet_near", FB), 0.8, 0), anc(THR, "carpet_r", FB), w)} metres={1.45} look={BOY} back behind={quiver} p={pose(f, { walk: w < 1 ? 1 : 0, step: f / 3, armF: [25, 15] }, 1)} />
      </Shot>
    );
  }

  // ===== s7: "You cannot kill me… gather the people, take an arrow from my quiver, say: Bismillahi Rabbil ghulam"
  if (f < 1575) {
    return <Close f={f} a={S7} b={1575} plate="throne_cu" mood="hall" look={KING} p={fp(f, { brow: 1, wide: 0.9, mouth: "open", lookX: 0.1, eyeOpen: 1 }, 3)} push={[1.95, 2.2]} />;
  }
  if (f < 1650) {
    return <Duo f={f} a={1575} b={1650} other={BOY} oTalk={tBoy} pan={[-0.2, 1.1]} brow={0.1} />;
  }
  if (f < 1700) {
    // wide: the boy points out to the plain; the king listens, leaning in
    const cam = camOn(f, 1650, 1700, anc(THR, "dais_front", FB), [0, -0.2, 1.8], [0, -0.3, 2.05]);
    const pt = snap(f, 1658, 8);
    return (
      <Shot plate="throne" mood="hall" cam={cam} fg={<Fg f={f} embers />}>
        <Person a={anc(THR, "dais_l", FB)} metres={1.75} look={KING} p={pose(f, { lean: 14, armF: [10, 20], brow: -0.4 }, 3)} />
        <Person a={anc(THR, "carpet_r", FB)} metres={1.45} look={BOY} behind={quiver} p={pose(f, { armF: [20 + pt * 70, 0], mouth: tBoy > 0.1 ? "open" : "neutral" }, 1)} />
      </Shot>
    );
  }
  if (f < 1750) {
    // macro: the quiver on his back, arrows with red feathers (the transition object)
    const k = k01(f, 1700, 1750);
    return (
      <>
        <Shot plate="hall_cu" mood="hall" cam={pcam(675 + k * 40, 1200, 1.1)} />
        {svgFx(
          <g transform={`translate(${VW / 2 + 40 - k * 60} ${1150}) scale(${5.2 + k * 0.8})`}>
            <Tarkash x={0} y={0} rot={-14} n={6} strap />
          </g>,
        )}
        <Grade mood="hall" k={0.5} />
      </>
    );
  }
  if (f < S8) {
    // "…Bismillahi Rabbil ghulam" (gold words on screen)
    return <Close f={f} a={1750} b={S8} plate="hall_cu" mood="hall" look={BOY} p={fp(f, { brow: 0.4, talk: tBoy, mouth: "open", lookX: 0, lookY: -0.1, wide: 0.2 }, 1)} push={[2.0, 2.25]} fg={svgFx(<LightLeak k={0.25} t={t} w={VW} h={VH} color="#ffd08a" color2="#ffb060" />)} />;
  }

  // ===== s8: the replay: the plain, the bow, the release, the sky… the whole crowd believes
  if (f < 1845) {
    const cam = camAt(f, S8, 1845, [700, 900, 1.05], [640, 1180, 1.35]);
    return <Shot plate="plain_wide" mood="red" cam={cam} fg={<Fg f={f} birds />} />;
  }
  if (f < 1872) return <BowShot f={f} a={1845} b={1872} draw={0.6 + k01(f, 1845, 1862) * 0.4} push={1} />;
  if (f < 1890) {
    // release: the string snaps, then the arrow climbs into the red sky
    if (f < 1878) return <BowShot f={f} a={1845} b={1878} draw={1} release={k01(f, 1872, 1878)} push={1} />;
    const k = k01(f, 1878, 1890);
    return (
      <Shot plate="plain_sky" mood="red" cam={pcam(675, 1200 - k * 120, 1.2)} fg={svgFx(<LensFlare x={VW * 0.7} y={VH * 0.3} k={0.6} t={t} w={VW} h={VH} />)}>
        <Teer x={mix(300, 950, k)} y={mix(1700, 500, k)} len={260} rot={-38 + 180} s={2.4 - k * 1.2} />
      </Shot>
    );
  }
  if (f < 1935) {
    // the crowd rises, arms up, shouting together
    const raise = k01(f, 1890, 1912);
    const cam = camAt(f, 1890, 1935, [675, 1300, 1.12], [675, 1240, 1.22]);
    return (
      <Shot plate="plain_crowd" mood="red" cam={cam} fg={<Fg f={f} />}>
        <CrowdRow x={-40} y={1900} w={1450} n={9} s={1.0} t={t} raise={raise} front shout={raise} seed={5} />
        <CrowdRow x={-80} y={2420} w={1550} n={6} s={1.5} t={t} raise={raise * 0.9} front shout={raise} seed={1} />
      </Shot>
    );
  }
  if (f < S9) {
    // the camera rises fast over the whole plain
    const cam = camAt(f, 1935, S9, [640, 1180, 1.35], [700, 800, 1.0]);
    return <Shot plate="plain_wide" mood="red" cam={cam} fg={<Fg f={f} birds />} />;
  }

  // ===== s9: what the king feared had come; the question
  if (f < 2030) {
    return <Close f={f} a={S9} b={2030} plate="plain_cu" mood="red" look={KING} p={fp(f, { brow: -1, wide: 0.7, mouth: "open", lookX: 0.4, eyeOpen: 1, tear: 0 }, 3)} push={[2.0, 2.2]} />;
  }
  if (f < 2080) {
    // the king's back: the bow slips from his hand to the dais; the plain cheers beyond
    const cam = camAt(f, 2030, 2080, [675, 1200, 1.1], [675, 1150, 1.25]);
    const d = anc(PKING, "dais", FB);
    const drop = Easing.in(Easing.quad)(k01(f, 2044, 2060));
    return (
      <Shot plate="plain_king" mood="red" cam={cam} fg={<Fg f={f} />}>
        <Person a={at(d, -0.75, 0.25)} metres={1.75} look={KING} back p={pose(f, { armF: [20 - drop * 10, 10], armB: [10, 10], headTilt: 12 * drop }, 3)} />
        <g transform={`translate(${d.x - d.pxPerM * 0.2} ${mix(d.y - d.pxPerM * 0.9, d.y + d.pxPerM * 0.3, drop)}) rotate(${drop * 80}) scale(${d.pxPerM / 600})`}>
          <path d="M 0 -360 Q -90 -180 -40 0 Q -90 180 0 360" fill="none" stroke="#5a3218" strokeWidth={22} strokeLinecap="round" />
          <path d="M 2 -356 L 2 356" stroke="#f4ead6" strokeWidth={4} />
        </g>
      </Shot>
    );
  }
  // end: the quiver resting in warm light, lens flare; end line + question (overlay)
  const k = k01(f, 2080, END);
  return (
    <>
      <Shot plate="plain_cu" mood="red" cam={pcam(675 + k * 40, 1250, 1.1 + k * 0.08)} />
      {svgFx(
        <>
          <g transform={`translate(${VW / 2 + 20} ${1180}) rotate(${72}) scale(${3.6 + k * 0.4})`}>
            <Tarkash x={0} y={0} n={5} strap />
          </g>
          <LensFlare x={VW * 0.78} y={VH * 0.22} k={0.8} t={t} w={VW} h={VH} />
          <LightLeak k={0.45} t={t} w={VW} h={VH} color="#ffb060" color2="#ffe0a0" />
        </>,
      )}
      <Grade mood="red" k={0.5} />
    </>
  );
};

/** Random camera cuts (owner 2026-12-04): every cut is a camera move between the two shots, never a flash. The type, direction and
 *  length are picked per cut from a fixed seed: pan left / right / up / down (both shots slide as one belt, directional motion
 *  blur) or a dive into an object (zoom through). Only the cut frames are listed; the shots themselves are in ShotAt. */
const CUT_FRAMES = [32, 62, 128, 270, 315, 2300, 2380, 2425, 2470, 2505, 2540, S2, S3, 495, S4, 825, 900, S5, 1130, 1210, S6, 1380, 1470, 1575, 1700, S8, 1935, 2030];
const rnd = (c: number, n: number) => (((Math.imul(c + 17 * n, 2654435761) >>> 0) % 1000) / 1000);
const cutOf = (f: number) => {
  for (const c of CUT_FRAMES) {
    const len = 8 + Math.floor(rnd(c, 2) * 7);
    if (f >= c && f < c + len) {
      const h = rnd(c, 1);
      const type = h < 0.22 ? "push" : h < 0.5 ? "L" : h < 0.78 ? "R" : h < 0.9 ? "U" : "D";
      return { c, len, type, fx: 0.35 + rnd(c, 3) * 0.3, fy: 0.4 + rnd(c, 4) * 0.2 };
    }
  }
  return null;
};
const Picture: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  const w = cutOf(f);
  if (!w) return <ShotAt f={f} ctx={ctx} />;
  const { c, len, type } = w;
  const k = (f - c + 1) / len;
  const e = Easing.inOut(Easing.cubic)(k);
  const sp = Math.sin(Math.PI * k); // speed bump: blur is strongest mid-move
  if (type === "push") {
    const px = w.fx * VW;
    const py = w.fy * VH;
    const about = (s: number) => `translate(${px} ${py}) scale(${s}) translate(${-px} ${-py})`;
    return (
      <>
        <g transform={about(1 + Easing.in(Easing.cubic)(k) * 1.8)} style={{ filter: `blur(${(k * 12).toFixed(1)}px)` }}><ShotAt f={c - 1} ctx={ctx} /></g>
        <g transform={about(0.6 + Easing.out(Easing.cubic)(k) * 0.4)} opacity={Math.min(1, k * 1.7)} style={{ filter: `blur(${((1 - k) * 8).toFixed(1)}px)` }}><ShotAt f={f} ctx={ctx} /></g>
      </>
    );
  }
  const dx = type === "L" ? -1 : type === "R" ? 1 : 0; // camera moves this way, the picture slides the other way
  const dy = type === "U" ? -1 : type === "D" ? 1 : 0;
  const mb = `${Math.abs(dx) * sp * 22} ${Math.abs(dy) * sp * 22}`;
  return (
    <>
      <defs>
        <filter id="camblur" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation={mb} /></filter>
      </defs>
      <g filter="url(#camblur)">
        <g transform={`translate(${-dx * e * VW} ${-dy * e * VH})`}><ShotAt f={c - 1} ctx={ctx} /></g>
        <g transform={`translate(${dx * (1 - e) * VW} ${dy * (1 - e) * VH})`}><ShotAt f={f} ctx={ctx} /></g>
      </g>
    </>
  );
};

// ------------------------------------------------------------------ overlay (screen space)
const fade = (f: number, a: number, b: number, c: number, d: number) => interpolate(f, [a, b, c, d], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
const up = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
const WHIPS: number[] = []; // (old whip flashes are replaced by the random camera cuts above)
const FLASHES = [96, 162, 630, 684, 905, 1337, 1872, 1890, 2080];
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const t = f / 30;
  const big = { fontFamily: "'DejaVu Sans', Inter, sans-serif", fontWeight: 900, WebkitTextStroke: "10px #06262c", paintOrder: "stroke fill", textAlign: "center" as const };
  const hook = fade(f, 2, 6, 88, 94);
  const hookPop = interpolate(f, [2, 10], [0.6, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeBack });
  const bism = fade(f, 1768, 1774, S8 - 6, S8);
  const aam = fade(f, 1893, 1897, S9 - 4, S9);
  const aamPop = interpolate(f, [1893, 1902], [0.5, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeBack });
  const flash = Math.max(0, ...FLASHES.map((a) => (f >= a && f < a + 8 ? 0.75 - (f - a) / 11 : 0)));
  const bridge = f >= 2300 ? 0 : 1; // bridge scenes (2300+) are not the end card
  const end1 = up(f, 2088, 2100) * bridge;
  const end2 = up(f, 2104, 2114) * bridge;
  return (
    <>
      {WHIPS.map((w, i) => {
        const k = Math.max(0, 1 - Math.abs(f - w) / 5);
        return k > 0 ? <React.Fragment key={w}>{svgFx(<WhipFx k={k} t={t} w={VW} h={VH} dir={i % 2 ? -1 : 1} />)}</React.Fragment> : null;
      })}
      {flash > 0 && svgFx(<FlashFx k={flash} w={VW} h={VH} color={f >= 1880 ? "#ffe8c0" : "#ffffff"} />)}
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 230, opacity: hook }}>
        <div style={{ ...big, fontSize: 92, lineHeight: 1.1, color: "#ffd34a", padding: "0 50px", transform: `scale(${hookPop}) rotate(-2deg)` }}>{tr(lang, { ur: "1 LADKA vs POORI SALTANAT", en: "1 BOY vs A WHOLE KINGDOM" })}</div>
      </AbsoluteFill>
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 250, opacity: bism }}>
        <div style={{ ...big, fontSize: 84, color: "#ffe08a", lineHeight: 1.15, padding: "0 50px" }}>Bismillahi Rabbil Ghulam</div>
        <div style={{ ...big, fontSize: 40, color: "#fff1d0", marginTop: 14, WebkitTextStroke: "6px #06262c" }}>{tr(lang, { ur: "Allah ke naam se, jo is ladke ka Rab hai", en: "In the name of Allah, the Lord of the boy" })}</div>
      </AbsoluteFill>
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 240, opacity: aam }}>
        <div style={{ ...big, fontSize: 104, color: "#ffd34a", lineHeight: 1.05, padding: "0 40px", transform: `scale(${aamPop}) rotate(-2deg)` }}>{tr(lang, { ur: "AAMANNA BI RABBIL GHULAM!", en: "WE BELIEVE IN THE LORD OF THE BOY!" })}</div>
      </AbsoluteFill>
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 230 }}>
        <div style={{ ...big, fontSize: 84, color: "#fff1d0", opacity: end1, lineHeight: 1.15, padding: "0 60px", transform: `scale(${0.9 + 0.1 * end1})` }}>
          {tr(lang, { ur: "Sach ko teer nahi rok sakta.", en: "No arrow can stop the truth." })}
        </div>
        <div style={{ fontFamily: "'DejaVu Sans', sans-serif", fontWeight: 700, fontSize: 36, color: "#ffe8c8", opacity: end2, marginTop: 26, textShadow: "0 2px 8px #000" }}>Sahih Muslim 3005</div>
      </AbsoluteFill>
    </>
  );
};

// ------------------------------------------------------------------ sound (nominal frames)
const s = (file: string, at0: number, volume = 0.6, until?: number) => ({ file: `sfx/${file}`, at: at0, volume, ...(until !== undefined ? { until } : {}) });
const steps = (a: number, n: number, gap = 12, v = 0.3) => Array.from({ length: n }, (_, i) => s("step.wav", a + i * gap, v));
const SFX: FilmVisuals["sfx"] = [
  // s1 hook
  s("boom.wav", 0, 0.5),
  s("crowd-murmur.wav", 0, 0.35, 96),
  s("whoosh.wav", 30, 0.3),
  s("whoosh.wav", 60, 0.3),
  s("strain.wav", 96, 0.35, 128),
  s("heartbeat.wav", 128, 0.5, 200),
  s("strain.wav", 162, 0.4, 200),
  s("rewind.wav", 200, 0.5),
  // s2
  s("fire-crackle.wav", S2, 0.3, 270),
  s("shimmer.wav", 236, 0.3),
  ...steps(272, 4, 11, 0.3),
  s("birds.wav", 270, 0.25, 360),
  s("breeze.wav", 315, 0.25, S3),
  s("chime.wav", 384, 0.3),
  // s3 beast
  s("lion-roar.wav", 412, 0.7),
  s("crowd-gasps.wav", 418, 0.35),
  s("lion-roar.wav", 452, 0.8),
  s("pebbles.wav", 505, 0.4),
  s("riser.wav", 590, 0.3, 630),
  s("slowmo.wav", 630, 0.35),
  s("whoosh.wav", 632, 0.45),
  s("rock-impact.wav", 664, 0.6),
  s("sand-thud.wav", 684, 0.8),
  s("boom.wav", 684, 0.45),
  s("crowd-murmur.wav", 700, 0.3, S4),
  // s4 healing
  ...steps(S4 + 4, 4, 13, 0.28),
  s("coins.wav", 772, 0.4),
  s("coins.wav", 880, 0.35),
  s("shimmer.wav", 905, 0.55),
  s("chime.wav", 935, 0.4),
  s("birds.wav", 950, 0.3, S5),
  // s5 court
  s("fire-crackle.wav", S5, 0.3, 1075),
  s("boom.wav", S5 + 6, 0.35),
  s("heartbeat-slow.wav", 1075, 0.35, 1130),
  ...steps(1136, 3, 10, 0.35),
  s("desert-wind.mp3", 1170, 0.35, 1210),
  s("heartbeat-slow.wav", 1210, 0.3, S6),
  // s6 mountain + sea
  s("thunder.wav", S6, 0.5),
  s("rain.wav", S6, 0.3, 1380),
  s("quake.wav", 1335, 0.8),
  s("thunder.wav", 1336, 0.7),
  s("rock-impact.wav", 1350, 0.5),
  s("sea-waves.wav", 1380, 0.4, 1470),
  s("boat-creak.wav", 1382, 0.35, 1430),
  s("thunder.wav", 1420, 0.4),
  s("splash.wav", 1440, 0.7),
  s("splash.wav", 1454, 0.5),
  ...steps(1472, 4, 12, 0.35),
  s("crowd-gasps.wav", 1496, 0.35),
  // s7 the way
  s("heartbeat.wav", S7, 0.4, 1650),
  s("fire-crackle.wav", 1650, 0.25, 1700),
  s("cloth.wav", 1702, 0.35),
  s("riser.wav", 1760, 0.35, S8),
  // s8 replay
  s("boom.wav", S8, 0.5),
  s("crowd-murmur.wav", S8, 0.3, 1872),
  s("strain.wav", 1845, 0.45, 1872),
  s("bow-release.wav", 1872, 0.8),
  s("whoosh.wav", 1878, 0.45),
  s("crowd-cheer.wav", 1890, 0.55, S9),
  s("boom.wav", 1890, 0.4),
  // s9 end
  s("crowd-cheer.wav", S9, 0.3, 2080),
  s("sand-thud.wav", 2060, 0.35),
  s("chime.wav", 2090, 0.5),
];

// ------------------------------------------------------------------ scenes
const scene = (a: number, b: number, beats?: (number | null)[]) => ({
  nominal: [a, b] as [number, number],
  render: (f: number, ctx: SceneCtx) => <Picture f={f} ctx={ctx} />,
  ...(beats ? { beats } : {}),
});

export const ladkaJaadugarBadshahVisuals: FilmVisuals = {
  scenes: {
    "s1-hook": scene(S1, S2),
    "s2-raahib": scene(S2, S3, [S2, 315]),
    "s3-jaanwar": scene(S3, S4, [S3, 495, 630]),
    "s3b-raahib": scene(2300, 2380, [2300]),
    "s4-shifa": scene(S4, S5, [S4, 825, 900]),
    "s4b-nazar": scene(2380, 2470, [2380]),
    "s5-darbar": scene(S5, 1130, [S5, 1075]),
    "s5b-pata": scene(2470, 2570, [2470]),
    "s5c-jaan": scene(1130, S6, [1130]),
    "s6-pahaad": scene(S6, S7, [S6, 1335, 1470]),
    "s7-tareeqa": scene(S7, S8, [S7, 1650]),
    "s8-teer": scene(S8, S9, [S8, 1890]),
    "s9-end": scene(S9, END, [S9, 2080]),
  },
  ambience: { file: "sfx/crowd-murmur.mp3", volume: 0.08 },
  sfx: SFX,
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
};
