// "Jurayj ki Gawahi" (Sahih al-Bukhari 3436, Sahih Muslim 2550): 9:16 Short, no separate hook scene (owner): the
// story starts at once, the first wide shot already moves. Backgrounds: Blender plates (owner asked for Blender:
// blender/plates/hill_village.py -> public/plates/jurayj-ki-gawahi), 2D puppets standing on plate anchors.
// Pace (skill fast-and-alive): a new picture every ~1.5-2 s, quick gestures, front close-ups that never hold still.
// Look `hill-ochre`: noon on the knoll, orange dusk for the mother's prayer, storm grey for the mob, gold for the truth.
// Islamic rules: Jurayj is a pious man of Bani Israel (not a Prophet) and may be shown. No light from the sky "as" Allah:
// the gold is only the storm clearing. The sin is never shown: the woman walks off toward the shepherd, then a time jump.
// Lines: mother, Jurayj, the woman, the baby, the people only say what the Hadith says.

import React from "react";
import { AbsoluteFill, Easing, interpolate } from "remotion";
import { tr, type FilmVisuals, type SceneCtx } from "../film/types";
import type { Lang } from "../film/schema";
import { blink, easeBack, kf, layerTransform, mix, VH, VW, type Cam } from "../kit";
import { BASE_POSE, foreAngle, LOOKS, Musafir, type Look, type MusafirPose } from "../Musafir";
import { MusafirFront, type FrontPose } from "../FrontFace";
import { Birds, Goat, Sparkle } from "../library/Village";
import { DryLeaf, DustMotes } from "../library/Courtyard";
import { FlashFx, LightLeak, WhipFx } from "../library/Fx";
import { ContactShadow, PlateImage, puppetScale, type PlateAnchor, type PlateMeta } from "../library/Plate";
import { BabyBundle, BabyFace, Kulhadi, MudBasket } from "../library/Bheed";
import wideJ from "../../../public/plates/jurayj-ki-gawahi/wide.json";
import insideJ from "../../../public/plates/jurayj-ki-gawahi/inside.json";
import windowJ from "../../../public/plates/jurayj-ki-gawahi/window_down.json";
import footJ from "../../../public/plates/jurayj-ki-gawahi/foot.json";
import pathJ from "../../../public/plates/jurayj-ki-gawahi/path.json";
import squareJ from "../../../public/plates/jurayj-ki-gawahi/square_storm.json";
import knollJ from "../../../public/plates/jurayj-ki-gawahi/knoll_storm.json";
import rebuildJ from "../../../public/plates/jurayj-ki-gawahi/rebuild_gold.json";

// ------------------------------------------------------------------ cast
const JUR = LOOKS.jurayj;
const MAA = LOOKS.jurayjMaa;
const AUR = { ...LOOKS.aurat, robe: "#b0202a", robeShade: "#8a1820", turban: "#7a1420", turbanShade: "#5a0e18" };
const CHAR = LOOKS.charwaha;
const ELDER = LOOKS.sardar;
const MOB = [LOOKS.mazdoor, LOOKS.kisan, LOOKS.hammal, LOOKS.raahgir, LOOKS.ganja, LOOKS.mallah, LOOKS.qarzdar, LOOKS.malik];

// ------------------------------------------------------------------ plates
const PW = 1350;
const PH = 2400;
const A = (j: unknown) => (j as PlateMeta).anchors;
const WIDE = A(wideJ);
const INSIDE = A(insideJ);
const WIN = A(windowJ);
const FOOT = A(footJ);
const PATH = A(pathJ);
const SQ = A(squareJ);
const KNOLL = A(knollJ);
const REB = A(rebuildJ);
const P = (shot: string) => `plates/jurayj-ki-gawahi/${shot}.jpg`;

// ------------------------------------------------------------------ timeline (nominal frames, 30 fps)
const S1 = 0;
const S2 = 380;
const S3 = 600;
const S4 = 820;
const S5 = 1030;
const S6 = 1300;
const S7 = 1480;
const END = 1640;

// ------------------------------------------------------------------ helpers
type Mood = "noon" | "dusk" | "storm" | "gold";
const pose = (f: number, p: Partial<MusafirPose>, seed = 0): MusafirPose => ({
  ...BASE_POSE,
  time: f / 30,
  eyeOpen: blink(f, seed),
  // alive: small weight shift and head motion always
  lean: Math.sin(f / 17 + seed) * 2,
  headTilt: Math.sin(f / 23 + seed * 2) * 3,
  ...p,
});
/** Front close-up pose with micro life: blinks, eye darts, head tilt, quick nods (skill fast-and-alive). */
const fp = (f: number, p: Partial<FrontPose>, seed = 0): Partial<FrontPose> => {
  const dart = Math.floor((f + seed * 7) / 26) % 3;
  return {
    t: f / 30,
    eyeOpen: blink(f, seed),
    lookX: [0, 0.25, -0.15][dart],
    lookY: [0, -0.05, 0.1][dart],
    tilt: Math.sin(f / 19 + seed) * 3,
    turn: Math.sin(f / 41 + seed) * 0.12,
    ...p,
  };
};
const lin = (v: number) => v;
const k01 = (f: number, a: number, b: number) => Math.max(0, Math.min(1, (f - a) / (b - a)));
const snap = (f: number, a: number, n = 8) => easeBack(k01(f, a, a + n)); // quick gesture with overshoot
const Z0 = VW / PW;
const pcam = (x: number, y: number, z = 1): Cam => {
  const hw = VW / 2 / (Z0 * z);
  const hh = VH / 2 / (Z0 * z);
  return { x: Math.max(hw, Math.min(PW - hw, x)), y: Math.max(hh, Math.min(PH - hh, y)), zoom: Z0 * z };
};
type C3 = [number, number, number];
const camAt = (f: number, a: number, b: number, c0: C3, c1: C3, shakeAt?: number): Cam => {
  const k = Easing.inOut(Easing.quad)(k01(f, a, b));
  const sh = shakeAt !== undefined && f >= shakeAt && f < shakeAt + 12 ? Math.sin((f - shakeAt) * 2.6) * (12 - (f - shakeAt)) * 3 : 0;
  return pcam(mix(c0[0], c1[0], k) + sh, mix(c0[1], c1[1], k) + sh * 0.6, mix(c0[2], c1[2], k));
};
const at = (a: PlateAnchor, dx = 0, dy = 0): PlateAnchor => ({ x: a.x + dx * a.pxPerM, y: a.y + dy * a.pxPerM, pxPerM: a.pxPerM });
const lerpA = (a: PlateAnchor, b: PlateAnchor, k: number): PlateAnchor => ({ x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), pxPerM: mix(a.pxPerM, b.pxPerM, k) });

/** Light of the plate laid over the puppets so they sit in it. */
const Grade: React.FC<{ mood: Mood; k?: number }> = ({ mood, k = 1 }) => {
  if (mood === "noon") return null;
  const c = { dusk: ["#ff9a50", "#5a3a80", 0.32], storm: ["#8a98b8", "#2a3040", 0.3], gold: ["#ffc070", "#a06030", 0.26] }[mood] as [string, string, number];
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
const Shot: React.FC<{ plate: string; cam: Cam; blur?: number; mood: Mood; children?: React.ReactNode; fg?: React.ReactNode; opacity?: number }> = ({ plate, cam, blur = 0, mood, children, fg, opacity = 1 }) => (
  <>
    <g transform={layerTransform(cam, 1, VW, VH)} opacity={opacity}>
      <PlateImage src={P(plate)} w={PW} h={PH} blur={blur} />
      {children}
    </g>
    <Grade mood={mood} />
    {fg}
  </>
);

/** A person standing on a plate anchor (metres tall). */
const Person: React.FC<{ a: PlateAnchor; metres?: number; look: Partial<Look>; p: MusafirPose; flip?: boolean; back?: boolean; holdF?: React.ReactNode; holdB?: React.ReactNode; blur?: number }> = ({
  a,
  metres = 1.72,
  look,
  p,
  flip,
  back,
  holdF,
  holdB,
  blur = 0,
}) => {
  const s = puppetScale(a, metres);
  return (
    <g filter={blur ? `url(#blur${blur})` : undefined}>
      <ContactShadow x={a.x} y={a.y} w={150 * s} />
      <Musafir x={a.x} y={a.y} scale={s} flip={flip} back={back} look={look} pose={p} light="l" noShadow holdF={holdF} holdB={holdB} />
    </g>
  );
};
const level = (p: MusafirPose, look: Partial<Look>) => `rotate(${-foreAngle(p, "F", look)})`;
const axe = (p: MusafirPose, look: Partial<Look>) => (
  <g transform={`rotate(${-foreAngle(p, "F", look) + 70})`}>
    <Kulhadi s={0.62} />
  </g>
);
const baby = (f: number, p: MusafirPose, look: Partial<Look>, talk = 0) => (
  <g transform={`${level(p, look)} translate(6 -14) scale(0.8)`}>
    <BabyBundle t={f / 30} eyes={blink(f, 9)} talk={talk} />
  </g>
);

/** Front close-up over a soft plate: the body runs out of frame. */
const Close: React.FC<{ f: number; a: number; b: number; plate: string; mood: Mood; look: Partial<Look>; p: Partial<FrontPose>; push?: [number, number]; bg?: C3; x?: number; fg?: React.ReactNode }> = ({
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
}) => {
  const k = kf(f, [[a, 0], [b, 1]], lin);
  // punch-in at the start of the shot (cheap new picture) then a slow push
  const punch = 1 + (1 - easeBack(k01(f, a, a + 6))) * -0.06;
  const s = mix(push[0], push[1], k) * punch;
  const breath = 1 + Math.sin(f / 9) * 0.008;
  return (
    <>
      <Shot plate={plate} mood={mood} cam={pcam(bg[0] + k * 40, bg[1], bg[2])} blur={plate.includes("cu") ? 0 : 4} />
      <g transform={`translate(${x + Math.sin(f / 40) * 8} 1560) scale(${breath})`}>
        <MusafirFront x={0} y={0} s={s} look={look} pose={p} light="l" />
      </g>
      <Grade mood={mood} k={0.6} />
      {fg}
    </>
  );
};

const Fg: React.FC<{ f: number; leaves?: boolean; dust?: boolean; birds?: boolean }> = ({ f, leaves, dust = true, birds }) => {
  const t = f / 30;
  return (
    <>
      {birds && <Birds t={t} x={100} y={300} n={5} />}
      {dust && (
        <g style={{ mixBlendMode: "screen" }}>
          <DustMotes t={t} x={0} y={300} w={VW} h={1500} n={20} o={0.45} />
        </g>
      )}
      {leaves &&
        [0, 1, 2, 3, 4].map((i) => {
          const k = ((t * 0.35 + i / 5) % 1 + 1) % 1;
          return <DryLeaf key={i} x={-60 + k * 1250} y={1500 + i * 70 - Math.sin(k * 6 + i) * 120} rot={k * 720 + i * 50} s={1.6} tone={i} />;
        })}
    </>
  );
};

// ------------------------------------------------------------------ the picture, shot by shot
const Picture: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  const t = f / 30;
  const tMaa = ctx.talk("maa");
  const tJur = ctx.talk("jurayj");
  const tAur = ctx.talk("aurat");
  const tLog = ctx.talk("log");
  const tBab = ctx.talk("bachcha");

  // ===== s1: the hermitage, the prayer, the call
  if (f < 55) {
    // wide: crane down over the village to the knoll; goats and villagers below
    const cam = camAt(f, 0, 55, [700, 900, 1.25], [660, 1150, 1.5]);
    const sq = WIDE.sq ?? { x: 212, y: 1843, pxPerM: 135 };
    return (
      <Shot plate="wide" mood="noon" cam={cam} fg={<Fg f={f} birds />}>
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(${sq.x + 260 + i * 90 + Math.sin(t + i) * 10} ${sq.y - 30 + i * 12})`}>
            <Goat x={0} y={0} t={t + i} s={(sq.pxPerM * 0.8) / 160} flip={i % 2 === 1} coat={(["white", "brown", "black"] as const)[i]} graze={i === 1 ? 1 : 0} />
          </g>
        ))}
        <Person a={at(sq, 2.6, -0.4)} metres={1.7} look={MOB[1]} p={pose(f, { walk: 1, step: f / 3, armF: [30, 20] }, 4)} />
        <Person a={at(sq, 1.2, 0.8)} metres={1.65} look={MOB[3]} p={pose(f, { walk: 1, step: f / 3 + 1, armF: [30, 20] }, 5)} flip />
      </Shot>
    );
  }
  if (f < 110) {
    // inside: Jurayj stands in prayer on the mat, lamp flickers
    const cam = camAt(f, 55, 110, [640, 1250, 1.05], [600, 1200, 1.18]);
    return (
      <Shot plate="inside" mood="noon" cam={cam} fg={<Fg f={f} />}>
        <Person a={INSIDE.mat} metres={1.75} look={JUR} p={pose(f, { armF: [35, 115], armB: [35, 115], headTilt: 10, lean: 2, eyeOpen: 0.15 }, 1)} flip />
      </Shot>
    );
  }
  if (f < 155) {
    // his face in prayer, lips moving softly
    return <Close f={f} a={110} b={155} plate="inside_cu" mood="noon" look={JUR} p={fp(f, { eyeOpen: 0.1, talk: Math.abs(Math.sin(t * 7)) * 0.12, brow: 0.2, lookX: 0, lookY: 0.3 }, 1)} push={[1.9, 2.05]} />;
  }
  if (f < 200) {
    // the mother at the foot of the knoll, from behind: she cups her hands and calls up
    const cam = camAt(f, 155, 200, [600, 1100, 1.1], [620, 980, 1.18]);
    const up = snap(f, 165, 8);
    const a0 = at(FOOT.path_low, 1.1, 0.05);
    return (
      <Shot plate="foot" mood="noon" cam={cam} fg={<Fg f={f} birds />}>
        <Person a={a0} metres={1.58} look={MAA} p={pose(f, { armF: [40 + up * 90, 110], armB: [20 + up * 40, 60], headTilt: -20, mouth: "open", look: 0.9 }, 2)} flip />
      </Shot>
    );
  }
  if (f < 255) {
    // MAA: "Jurayj! Main teri maa hoon, baat kar!"
    return <Close f={f} a={200} b={255} plate="path" mood="noon" look={MAA} bg={[300, 1100, 1.6]} p={fp(f, { lookY: -0.6, lookX: 0.1, brow: f < 228 ? 0.3 : -0.4, talk: tMaa, mouth: "open", tilt: -6 }, 2)} push={[1.75, 1.92]} />;
  }
  if (f < 305) {
    // Jurayj torn: eyes dart to the window and back
    const toWin = Math.floor((f - 255) / 12) % 2 === 0;
    return <Close f={f} a={255} b={305} plate="inside_cu" mood="noon" look={JUR} p={fp(f, { lookX: toWin ? 0.7 : -0.1, lookY: toWin ? 0.2 : 0, brow: -0.8, turn: toWin ? 0.3 : -0.1, mouth: "neutral" }, 1)} push={[2.0, 2.2]} />;
  }
  if (f < 345) {
    // POV from the window: the mother small below, still calling
    const cam = camAt(f, 305, 345, [700, 1250, 1.0], [720, 1300, 1.12]);
    const wave = Math.sin(t * 9) * 25;
    return (
      <Shot plate="window_down" mood="noon" cam={cam} fg={<Fg f={f} />}>
        <Person a={WIN.foot} metres={1.58} look={MAA} p={pose(f, { armF: [150 + wave, 20], armB: [40, 60], headTilt: -25, look: 0.8 }, 2)} flip />
      </Shot>
    );
  }
  if (f < S2) {
    // he chose the prayer: bows down into ruku
    const cam = camAt(f, 345, S2, [600, 1200, 1.18], [560, 1300, 1.3]);
    const bow = snap(f, 352, 10);
    return (
      <Shot plate="inside" mood="noon" cam={cam} fg={<Fg f={f} />}>
        <Person a={INSIDE.mat} metres={1.75} look={JUR} p={pose(f, { lean: bow * 78, headTilt: bow * 10, armF: [35 - bow * 95, 20 - bow * 20], armB: [35 - bow * 95, 20 - bow * 20] }, 1)} flip />
      </Shot>
    );
  }

  // ===== s2: dusk, again and again, the prayer of a hurt mother
  if (f < 430) {
    const cam = camAt(f, S2, 430, [640, 1000, 1.15], [600, 1100, 1.05]);
    const up = 0.6 + Math.sin(t * 5) * 0.4;
    return (
      <Shot plate="foot_dusk" mood="dusk" cam={cam} fg={<Fg f={f} leaves />}>
        <Person a={at(FOOT.path_low, 1.1, 0.05)} metres={1.58} look={MAA} p={pose(f, { armF: [70 + up * 60, 110], armB: [30 + up * 30, 60], headTilt: -20, mouth: "open", brow: -0.6, look: 0.9 }, 2)} flip />
      </Shot>
    );
  }
  if (f < 490) {
    // her hands drop, she turns away, head low
    const cam = camAt(f, 430, 490, [700, 1150, 1.0], [650, 1250, 1.1]);
    const drop = snap(f, 438, 10);
    return (
      <Shot plate="foot_dusk" mood="dusk" cam={cam} fg={<Fg f={f} leaves />}>
        <Person a={at(FOOT.path_low, 1.3 - k01(f, 455, 490) * 0.3, 0.05)} metres={1.58} look={MAA} p={pose(f, { armF: [150 - drop * 140, 100 - drop * 80], armB: [140 - drop * 150, 80], headTilt: 22 * drop, brow: -1, walk: f > 455 ? 0.6 : 0, step: f / 4 }, 2)} flip={f <= 455} />
      </Shot>
    );
  }
  if (f < S3) {
    // MAA: "Aye Allah! Ise buri aurton ka chehra dikhaye bina maut na dena." (tears, hands up in dua)
    const tear = k01(f, 500, 590);
    return (
      <Close
        f={f}
        a={490}
        b={S3}
        plate="dusk_cu"
        mood="dusk"
        look={MAA}
        p={fp(f, { brow: -1, talk: tMaa, mouth: "open", tear, hands: "dua", handsUp: snap(f, 494, 10), lookY: -0.4, eyeOpen: f > 570 ? 0.25 : blink(f, 2) }, 2)}
        push={f < 545 ? [1.8, 1.9] : [2.05, 2.2]}
        fg={<Fg f={f} leaves />}
      />
    );
  }

  // ===== s3: the woman comes, he refuses, she goes to the shepherd; months later
  if (f < 660) {
    const k = Easing.inOut(Easing.quad)(k01(f, S3, 660));
    const cam = camAt(f, S3, 660, [500, 1250, 1.2], [600, 1250, 1.25]);
    const a0 = lerpA(at(PATH.path_top, -1.2, 0.15), at(PATH.path_top, 0.4, 0), k);
    return (
      <Shot plate="path" mood="noon" cam={cam} fg={<Fg f={f} birds />}>
        <Person a={a0} metres={1.62} look={AUR} p={pose(f, { walk: 1, step: f / 2.6, armF: [20, 30], armB: [-10, 30], look: 0.7, brow: -0.3, mouth: "smile" }, 6)} />
      </Shot>
    );
  }
  if (f < 690) {
    // Jurayj at his door: a firm "no" (head shakes, hand up)
    const shake = Math.sin((f - 660) * 0.9) * 0.35 * (1 - k01(f, 676, 690));
    return <Close f={f} a={660} b={690} plate="path" mood="noon" look={JUR} bg={[700, 1250, 1.5]} p={fp(f, { brow: -0.9, turn: shake, lookX: shake, mouth: "neutral", hands: "dua", handsUp: snap(f, 662, 6) * 0.5 }, 1)} push={[1.95, 2.1]} />;
  }
  if (f < 715) {
    // her face: offended, eyes narrow
    return <Close f={f} a={690} b={715} plate="path" mood="noon" look={AUR} bg={[400, 1250, 1.5]} p={fp(f, { brow: -1, eyeOpen: 0.55, lookX: 0.5, mouth: "sad", turn: 0.25 }, 6)} push={[1.9, 2.05]} />;
  }
  if (f < 775) {
    // she walks off across the village to the shepherd and his goats (the sin is never shown)
    const k = k01(f, 715, 775);
    const cam = camAt(f, 715, 775, [620, 1250, 1.2], [420, 1450, 1.35]);
    const from = WIDE.path_low ?? WIDE.foot;
    const shep = at(WIDE.foot_l, -1.6, 0.2);
    const a0 = lerpA(from, at(shep, 1.2, 0), k);
    return (
      <Shot plate="wide" mood="noon" cam={cam} fg={<Fg f={f} birds />}>
        {[0, 1, 2, 3].map((i) => (
          <g key={i} transform={`translate(${shep.x - 120 + i * 70} ${shep.y + 8 + (i % 2) * 10})`}>
            <Goat x={0} y={0} t={t + i} s={(shep.pxPerM * 0.75) / 160} flip={i % 2 === 0} coat={(["white", "black", "brown", "white"] as const)[i]} graze={i % 2} />
          </g>
        ))}
        <Person a={shep} metres={1.75} look={CHAR} p={pose(f, { armF: [70, 10], armB: [-10, 20], look: 0.6 }, 7)} flip={false} holdF={<rect x={-5} y={-170} width={10} height={260} rx={5} fill="#7a5232" />} />
        <Person a={a0} metres={1.62} look={AUR} p={pose(f, { walk: 1, step: f / 2.6, armF: [20, 30], look: -0.5 }, 6)} flip />
      </Shot>
    );
  }
  if (f < S4) {
    // months later: she holds a newborn, a sly look (time jump)
    const sq = WIDE.sq ?? { x: 212, y: 1843, pxPerM: 135 };
    const her = at(sq, 2.0, 0);
    const cam = camAt(f, 775, S4, [her.x, her.y - 0.9 * her.pxPerM, 2.6], [her.x, her.y - 1.0 * her.pxPerM, 2.9]);
    const p = pose(f, { armF: [18, 72], armB: [28, 78], look: 0.5, mouth: "smile", headTilt: 14 }, 6);
    return (
      <Shot plate="wide" mood="noon" cam={cam} fg={<Fg f={f} />}>
        <Person a={her} metres={1.62} look={AUR} p={p} holdF={baby(f, p, AUR)} />
      </Shot>
    );
  }

  // ===== s4: storm: the lie, the mob, the hermitage smashed, Jurayj dragged down
  const mob = (a0: PlateAnchor, n: number, swing: boolean, metres = 1.72, dir = 1) =>
    Array.from({ length: n }, (_, i) => {
      const look = MOB[i % MOB.length];
      const sw = swing ? Math.sin(t * 7 + i * 1.7) : 0;
      const p = pose(f, { armF: [swing ? 110 + sw * 60 : 30 + Math.sin(t * 3 + i) * 20, 30], armB: [swing ? -10 : 120, swing ? 30 : 10], brow: -1, mouth: "open", talk: 0.4 + 0.3 * Math.sin(t * 9 + i), walk: 0 }, 11 + i);
      const a1 = at(a0, ((i % 4) - 1.5) * 0.75 * dir, Math.floor(i / 4) * 0.7);
      return <Person key={i} a={a1} metres={metres - (i % 3) * 0.05} look={look} p={p} flip={(i % 2 === 0) === dir > 0} holdF={i % 3 !== 2 ? axe(p, look) : undefined} />;
    });
  if (f < 880) {
    // AURAT: "Ye Jurayj ka bachcha hai!" low angle in the square, pointing up at the knoll
    const cam = camAt(f, S4, 880, [520, 1350, 1.25], [460, 1400, 1.4], S4 + 2);
    const point = snap(f, S4 + 4, 7);
    const p = pose(f, { armF: [18, 72], armB: [40 + point * 120, 10], look: 0.9, brow: -0.6, mouth: "open", talk: tAur, headTilt: -8 }, 6);
    return (
      <Shot plate="square_storm" mood="storm" cam={cam} fg={<Fg f={f} leaves />}>
        {mob(at(SQ.sq_far, 0.4, 0), 5, false, 1.72)}
        <Person a={at(SQ.sq, 1.4, 0.3)} metres={1.62} look={AUR} p={p} flip holdF={baby(f, p, AUR)} />
      </Shot>
    );
  }
  if (f < 925) {
    // the mob storms the hermitage, axes up
    const cam = camAt(f, 880, 925, [520, 1300, 1.15], [480, 1280, 1.25]);
    return (
      <Shot plate="knoll_storm" mood="storm" cam={cam} fg={<Fg f={f} leaves />}>
        {mob(at(KNOLL.door_r, -0.2, 0.6), 7, true, 1.72)}
      </Shot>
    );
  }
  if (f < 960) {
    // smash: crossfade intact -> rubble with dust and a shake
    const k = k01(f, 930, 946);
    const cam = camAt(f, 925, 960, [480, 1280, 1.25], [470, 1300, 1.18], 932);
    return (
      <>
        <Shot plate="knoll_storm" mood="storm" cam={cam} />
        <Shot plate="rubble_storm" mood="storm" cam={cam} opacity={k} fg={<Fg f={f} />}>
          {mob(at(KNOLL.door_r, -0.2, 0.6), 7, true, 1.72)}
        </Shot>
        <DustCloud k={k01(f, 928, 960)} />
      </>
    );
  }
  if (f < S5) {
    // Jurayj dragged down the path by two men, the crowd shouting
    const cam = camAt(f, 960, S5, [380, 1350, 1.3], [440, 1380, 1.4]);
    const k = k01(f, 960, S5);
    const j0 = lerpA(at(KNOLL.door, -0.4, 0.6), at(KNOLL.path_top, 0.4, 0.4), k);
    const pj = pose(f, { walk: 0.7, step: f / 3, armF: [70, 10], armB: [70, 10], headTilt: 18, brow: -0.5, lean: 10 }, 1);
    return (
      <Shot plate="rubble_storm" mood="storm" cam={cam} fg={<Fg f={f} leaves />}>
        {mob(at(KNOLL.door_r, 0.2, 0.9), 5, false, 1.72)}
        <Person a={at(j0, -0.55, 0)} metres={1.74} look={MOB[2]} p={pose(f, { walk: 0.7, step: f / 3 + 1, armF: [80, 10], brow: -1, mouth: "open", talk: 0.6 }, 12)} />
        <Person a={j0} metres={1.75} look={JUR} p={pj} />
        <Person a={at(j0, 0.55, 0.05)} metres={1.7} look={MOB[0]} p={pose(f, { walk: 0.7, step: f / 3 + 2, armB: [80, 10], brow: -1, mouth: "open", talk: 0.5 }, 13)} flip />
      </Shot>
    );
  }

  // ===== s5: he prays, asks the baby; the baby speaks
  const ring = (a0: PlateAnchor, shocked = 0) =>
    Array.from({ length: 7 }, (_, i) => {
      const look = MOB[i % MOB.length];
      const p = pose(f, { armF: [30 + shocked * 60, 40 + shocked * 60], armB: [20, 30], brow: shocked ? 0.9 : -0.7, mouth: shocked ? "open" : "neutral", look: 0.3 * (i % 2 ? 1 : -1) }, 21 + i);
      return <Person key={i} a={at(a0, (i - 3) * 0.7, (i % 2) * 0.5 - 0.6)} metres={1.72} look={look} p={p} flip={i >= 3} holdF={!shocked && i % 3 === 0 ? axe(p, look) : undefined} />;
    });
  if (f < 1080) {
    // in the square, among the angry ring, Jurayj prays (sajda)
    const cam = camAt(f, S5, 1080, [420, 1450, 1.4], [500, 1500, 1.55]);
    const down = snap(f, S5 + 10, 10);
    return (
      <Shot plate="square_storm" mood="storm" cam={cam} fg={<Fg f={f} />}>
        {ring(at(SQ.sq, 0.6, -0.3))}
        <Person a={at(SQ.sq, 0.6, 0.3)} metres={1.75} look={JUR} p={pose(f, { kneel: down, lean: down * 85, headTilt: down * 30, armF: [60 - down * 40, 20], armB: [60 - down * 40, 20] }, 1)} />
      </Shot>
    );
  }
  if (f < 1130) {
    // he rises, a small smile
    return <Close f={f} a={1080} b={1130} plate="cu_storm" mood="storm" look={JUR} p={fp(f, { brow: 0.4, mouth: "smile", lookX: 0.4, lookY: 0.3, tilt: 6 }, 1)} push={[1.85, 2.0]} />;
  }
  if (f < 1185) {
    // JURAYJ: "Bachche, tera baap kaun hai?" two-shot: he bends to the baby in her arms
    const cam = camAt(f, 1130, 1185, [560, 1420, 1.9], [600, 1430, 2.05]);
    const p = pose(f, { armF: [18, 72], armB: [28, 78], look: -0.4, brow: -0.6, headTilt: 10, eyeOpen: blink(f, 6) }, 6);
    return (
      <Shot plate="square_storm" mood="storm" cam={cam} fg={<Fg f={f} />}>
        <Person a={at(SQ.sq, 2.2, 0.2)} metres={1.62} look={AUR} p={p} flip holdF={baby(f, p, AUR)} />
        <Person a={at(SQ.sq, 1.05, 0.25)} metres={1.75} look={JUR} p={pose(f, { lean: 14, headTilt: 16, armF: [60 + snap(f, 1140, 8) * 30, 30], talk: tJur, mouth: "smile" }, 1)} />
      </Shot>
    );
  }
  if (f < 1260) {
    // the baby, close: silence, eyes open slowly
    const k = k01(f, 1185, 1260);
    return (
      <>
        <Shot plate="cu_storm" mood="storm" cam={pcam(675, 1200, 1.1)} />
        <BabyFace x={540} y={1180} s={mix(1.25, 1.45, k)} t={t} eyeOpen={f < 1215 ? 0.1 : blink(f, 3)} lookX={Math.sin(t * 2) * 0.2} wide={k} />
        <Grade mood="storm" k={0.5} />
      </>
    );
  }
  if (f < S6) {
    // BACHCHA: "Charwaha!" light breaks through the clouds behind
    const k = k01(f, 1260, S6);
    return (
      <>
        <Shot plate="cu_gold" mood="gold" cam={pcam(675, 1200, 1.1)} />
        <BabyFace x={540} y={1180} s={mix(1.5, 1.6, k)} t={t} eyeOpen={blink(f, 3)} talk={tBab} wide={1} glow={0.6} />
        <svg width={VW} height={VH} style={{ position: "absolute" }}>
          <LightLeak k={0.5} t={t} w={VW} h={VH} color="#ffd890" color2="#ffb060" />
        </svg>
      </>
    );
  }

  // ===== s6: gold: the crowd frozen, gold offered, mud chosen
  if (f < 1345) {
    const cam = camAt(f, S6, 1345, [460, 1420, 1.35], [520, 1440, 1.5]);
    const p = pose(f, { armF: [18, 72], armB: [28, 78], headTilt: 26, brow: -1, eyeOpen: 0.4 }, 6);
    return (
      <Shot plate="square_gold" mood="gold" cam={cam} fg={<Fg f={f} birds />}>
        {ring(at(SQ.sq, 0.6, -0.3), 1)}
        <Person a={at(SQ.sq, 2.2, 0.2)} metres={1.62} look={AUR} p={p} flip holdF={baby(f, p, AUR)} />
        <Person a={at(SQ.sq, 0.9, 0.3)} metres={1.75} look={JUR} p={pose(f, { mouth: "smile", brow: 0.3 }, 1)} />
        <Person a={at(SQ.sq_r, 0.8, 0.4)} metres={1.75} look={CHAR} p={pose(f, { headTilt: 28, brow: -1, armF: [10, 20] }, 7)} flip />
      </Shot>
    );
  }
  if (f < 1420) {
    // LOG: "Hum aapka ibadat-khana sone ka bana denge!" an elder, ashamed and eager; gold sparkles
    return (
      <Close
        f={f}
        a={1345}
        b={1420}
        plate="cu_gold"
        mood="gold"
        look={ELDER}
        p={fp(f, { brow: -0.6, talk: tLog, mouth: "open", hands: "hold", handsUp: snap(f, 1350, 8), lookX: 0.3 }, 8)}
        push={[1.8, 1.95]}
        fg={<GoldSparks f={f} a={1360} />}
      />
    );
  }
  if (f < S7) {
    // JURAYJ: "Nahi… mitti ka, jaisa pehle tha." a gentle shake of the head, a smile
    const shake = f < 1440 ? Math.sin((f - 1420) * 0.7) * 0.25 : 0;
    return <Close f={f} a={1420} b={S7} plate="cu_gold" mood="gold" look={JUR} p={fp(f, { brow: 0.5, mouth: "smile", talk: tJur, turn: shake, lookX: shake * 0.5 }, 1)} push={[1.9, 2.05]} />;
  }

  // ===== s7: rebuilt in mud; the last question on his face
  if (f < 1530) {
    const cam = camAt(f, S7, 1530, [520, 1300, 1.15], [470, 1300, 1.28]);
    const workers = [0, 1, 2, 3].map((i) => {
      const look = MOB[(i + 2) % MOB.length];
      const k = ((t * 0.4 + i * 0.25) % 1 + 1) % 1;
      const a0 = lerpA(at(REB.path_top, 0.6 + i * 0.3, 0.6), at(REB.door_r, -0.4 - i * 0.5, 0.2), k);
      const p = pose(f, { walk: 1, step: f / 3 + i, armF: [165, 10], armB: [165, 10] }, 31 + i);
      return <Person key={i} a={a0} metres={1.7} look={look} p={p} holdF={<g transform={`${level(p, look)} translate(0 -40)`}><MudBasket s={0.5} /></g>} />;
    });
    return (
      <Shot plate="rebuild_gold" mood="gold" cam={cam} fg={<Fg f={f} birds />}>
        {workers}
        <Person a={at(REB.door, 0.5, 0.4)} metres={1.75} look={JUR} p={pose(f, { armF: [80 + Math.sin(t * 4) * 20, 40], kneel: 0.3, lean: 20, mouth: "smile" }, 1)} />
      </Shot>
    );
  }
  return <Close f={f} a={1530} b={END} plate="cu_gold" mood="gold" look={JUR} p={fp(f, { brow: 0.4, mouth: "smile", lookX: 0, lookY: 0, eyeOpen: blink(f, 1) }, 1)} push={[1.85, 1.98]} fg={<svg width={VW} height={VH}><LightLeak k={0.4} t={t} w={VW} h={VH} color="#ffc070" color2="#ffe0a0" /></svg>} />;
};

/** Screen-space dust burst when the walls come down. */
const DustCloud: React.FC<{ k: number }> = ({ k }) =>
  k <= 0 || k >= 1 ? null : (
    <g>
      {Array.from({ length: 14 }, (_, i) => {
        const a = (i / 14) * Math.PI * 2;
        const r = 120 + k * (300 + (i % 4) * 90);
        return <circle key={i} cx={500 + Math.cos(a) * r * 1.3} cy={1150 + Math.sin(a) * r * 0.6 - k * 120} r={90 + k * 200} fill="#c8a880" opacity={(1 - k) * 0.55} />;
      })}
    </g>
  );

const GoldSparks: React.FC<{ f: number; a: number }> = ({ f, a }) => (
  <g>
    {[0, 1, 2, 3, 4, 5, 6].map((i) => {
      const k = ((f - a) / 36 + i / 7) % 1;
      return f < a ? null : (
        <g key={i} opacity={Math.sin(k * Math.PI)}>
          <Sparkle x={200 + i * 120} y={1000 - k * 300 + (i % 3) * 50} s={1.2 + (i % 3) * 0.4} a={f * 4 + i * 30} />
        </g>
      );
    })}
  </g>
);

// ------------------------------------------------------------------ overlay (screen space)
const fade = (f: number, a: number, b: number, c: number, d: number) => interpolate(f, [a, b, c, d], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
const up = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
// cuts that get a whip (direction alternates) and flashes
const WHIPS = [55, 155, 305, S2, 490, S3, 715, 880, 960, S5, 1130, S6 + 2, S7];
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const t = f / 30;
  const big = { fontFamily: "'DejaVu Sans', Inter, sans-serif", fontWeight: 900, WebkitTextStroke: "10px #3a1408", paintOrder: "stroke fill", textAlign: "center" as const };
  const months = fade(f, 777, 783, S4 - 6, S4);
  const word = fade(f, 1262, 1266, S6 - 4, S6);
  const pop = interpolate(f, [1262, 1270], [0.5, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeBack });
  const flash = Math.max(f >= 1260 && f < 1272 ? 1 - (f - 1260) / 12 : 0, f >= 930 && f < 938 ? 0.6 - (f - 930) / 14 : 0, f >= S4 && f < S4 + 6 ? 0.7 - (f - S4) / 9 : 0);
  const end1 = up(f, 1570, 1582);
  const end2 = up(f, 1588, 1598);
  return (
    <>
      {WHIPS.map((w, i) => {
        const k = Math.max(0, 1 - Math.abs(f - w) / 5);
        return k > 0 ? (
          <svg key={w} width={VW} height={VH} style={{ position: "absolute", inset: 0 }}>
            <WhipFx k={k} t={t} w={VW} h={VH} dir={i % 2 ? -1 : 1} />
          </svg>
        ) : null;
      })}
      {flash > 0 && (
        <svg width={VW} height={VH} style={{ position: "absolute", inset: 0 }}>
          <FlashFx k={flash} w={VW} h={VH} color={f >= 1260 ? "#fff4d0" : "#e0e6ff"} />
        </svg>
      )}
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 230, opacity: months }}>
        <div style={{ ...big, fontSize: 70, color: "#fff1d0" }}>{tr(lang, { ur: "Kuch mahine baad…", en: "Months later…" })}</div>
      </AbsoluteFill>
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 260, opacity: word }}>
        <div style={{ ...big, fontSize: 120, color: "#ffe08a", transform: `scale(${pop}) rotate(-3deg)` }}>{tr(lang, { ur: "CHARWAHA!", en: "THE SHEPHERD!" })}</div>
      </AbsoluteFill>
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 230 }}>
        <div style={{ ...big, fontSize: 84, color: "#fff1d0", opacity: end1, lineHeight: 1.15, padding: "0 60px", transform: `scale(${0.9 + 0.1 * end1})` }}>
          {tr(lang, { ur: "Maa-baap ki pukaar sabse pehle.", en: "Your parents' call comes first." })}
        </div>
        <div style={{ fontFamily: "'DejaVu Sans', sans-serif", fontWeight: 700, fontSize: 36, color: "#ffe8c8", opacity: end2, marginTop: 26, textShadow: "0 2px 8px #000" }}>Sahih al-Bukhari 3436 · Sahih Muslim 2550</div>
      </AbsoluteFill>
    </>
  );
};

// ------------------------------------------------------------------ sound (nominal frames)
const s = (file: string, at0: number, volume = 0.6, until?: number) => ({ file: `sfx/${file}`, at: at0, volume, ...(until !== undefined ? { until } : {}) });
const steps = (a: number, n: number, gap = 14, v = 0.3) => Array.from({ length: n }, (_, i) => s("step.wav", a + i * gap, v));
const SFX: FilmVisuals["sfx"] = [
  s("birds.wav", 0, 0.3, 110),
  s("goat.wav", 20, 0.25),
  s("whoosh.wav", 52, 0.3),
  s("cloth.wav", 60, 0.25),
  s("breeze.wav", 155, 0.3, 255),
  s("whoosh.wav", 302, 0.3),
  s("cloth.wav", 352, 0.35),
  s("desert-wind.mp3", S2, 0.35, 490),
  s("heartbeat-slow.wav", 495, 0.35, S3),
  s("whoosh.wav", S3 - 3, 0.35),
  ...steps(S3 + 4, 4, 14, 0.3),
  s("door.wav", 662, 0.5),
  ...steps(720, 4, 14, 0.25),
  s("goat.wav", 740, 0.3),
  s("baby-coo.wav", 790, 0.3, S4),
  s("thunder.wav", S4, 0.8),
  s("crowd-angry.wav", S4 + 30, 0.45, 960),
  s("rumble.wav", 880, 0.4, 930),
  ...[892, 904, 916, 928].map((a) => s("axe-chop.wav", a, 0.55)),
  s("impact.wav", 932, 0.8),
  s("rumble.wav", 934, 0.55),
  s("crowd-angry.wav", 960, 0.35, S5),
  ...steps(962, 4, 14, 0.35),
  s("whoosh.wav", S5 - 3, 0.35),
  s("crowd-murmur.wav", S5, 0.3, 1185),
  s("cloth.wav", S5 + 10, 0.35),
  s("heartbeat-slow.wav", 1185, 0.5, 1258),
  s("riser.wav", 1220, 0.35, 1260),
  s("shimmer.wav", 1260, 0.5),
  s("crowd-gasps.wav", 1290, 0.5, S6 + 40),
  s("birds.wav", S6 + 10, 0.25, 1420),
  s("chime.wav", 1360, 0.35),
  s("breeze.wav", 1420, 0.25, S7),
  ...steps(S7 + 4, 4, 14, 0.25),
  s("birds.wav", S7, 0.25, 1530),
  s("chime.wav", 1570, 0.5),
];

// ------------------------------------------------------------------ scenes
const scene = (a: number, b: number, beats?: (number | null)[]) => ({
  nominal: [a, b] as [number, number],
  render: (f: number, ctx: SceneCtx) => <Picture f={f} ctx={ctx} />,
  ...(beats ? { beats } : {}),
});

export const jurayjKiGawahiVisuals: FilmVisuals = {
  scenes: {
    "s1-pukaar": scene(S1, S2, [S1, 200, 255]),
    "s2-baddua": scene(S2, S3, [S2, 490]),
    "s3-inkaar": scene(S3, S4),
    "s4-ilzam": scene(S4, S5, [S4, 880]),
    "s5-gawahi": scene(S5, S6, [S5, 1130, 1185, 1260]),
    "s6-mitti": scene(S6, S7, [S6, 1345, 1420]),
    "s7-end": scene(S7, END),
  },
  ambience: { file: "sfx/village-ambience.mp3", volume: 0.12 },
  sfx: SFX,
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
};
