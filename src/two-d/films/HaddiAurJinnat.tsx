// "Ek Haddi Ka Waqia" (Sahih Muslim 450): 9:16 Short. Night valley -> dawn. SVG world (library Mountain night/dawn) with a
// parallax camera that never rests, Jack-D style close-ups (swing, roll, sway, OTS, living eyes), word-timed captions by the player.
// Islamic rules: the Prophet, the narrator (a Companion) and the Jinn are NEVER shown: only the place, torches, traces, embers,
// wind and the unnamed Companions' reactions. Nominal frames at 30 fps; the player stretches each scene to its voice line.

import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { tr } from "../film/types";
import type { Lang } from "../film/schema";
import type { FilmVisuals, SceneCtx } from "../film/types";
import { blink, easeBack, kf, layerTransform, mix, VH, VW, type Cam } from "../kit";
import { MusafirFront, type FrontPose } from "../FrontFace";
import { BASE_POSE, LOOKS, Musafir, type Look, type MusafirPose } from "../Musafir";
import { Peaks, RockyGround, MountainSky, type SkyMood } from "../library/Mountain";
import { Bush } from "../library/Village";
import { ContactShadow, DustMotes, LightRays, WarmGlow } from "../library/Fx";

const G = 1500;

// ------------------------------------------------------------------ cast: four unnamed Companions, each with his own eyes
const SAH: Partial<Look>[] = [
  { ...LOOKS.musafir1, eyeShape: "almond", iris: "#3a2a1a", browStyle: "soft", eyeTilt: 4 },
  { ...LOOKS.musafir2, eyeShape: "wide", pupilSize: 1.15, iris: "#2a5a4a", browStyle: "arched" },
  { ...LOOKS.musafir3, eyeShape: "heavy", lid: 0.25, iris: "#2a1a10", browStyle: "straight", eyeTilt: -3 },
  { ...LOOKS.raahgir, eyeShape: "narrow", lid: 0.18, iris: "#5a6a7a", browStyle: "angry" },
];

// ------------------------------------------------------------------ helpers
const lin = (v: number) => v;
const k01 = (f: number, a: number, b: number) => Math.max(0, Math.min(1, (f - a) / (b - a)));
const L: React.FC<{ cam: Cam; depth: number; blur?: number; children: React.ReactNode }> = ({ cam, depth, blur = 0, children }) => (
  <g transform={layerTransform(cam, depth, VW, VH)} filter={blur >= 0.5 ? `url(#blur${Math.min(10, Math.round(blur))})` : undefined}>
    {children}
  </g>
);
const pose = (f: number, p: Partial<MusafirPose>, seed = 0): MusafirPose => ({ ...BASE_POSE, time: f / 30, eyeOpen: blink(f, seed), ...p });
const cam = (f: number, a: number, b: number, c0: [number, number, number], c1: [number, number, number], roll = 0): Cam => {
  const k = kf(f, [[a, 0], [b, 1]]);
  return { x: mix(c0[0], c1[0], k), y: mix(c0[1], c1[1], k), zoom: mix(c0[2], c1[2], k), rot: roll * (k - 0.5) };
};

/** Colour grade + vignette (screen space). Night = cool, dawn = warm. */
const Grade: React.FC<{ mood: SkyMood }> = ({ mood }) => (
  <g>
    <defs>
      <radialGradient id="hvig" cx="50%" cy="45%" r="75%">
        <stop offset="0.5" stopColor="#000" stopOpacity={0} />
        <stop offset="1" stopColor={mood === "night" ? "#02040e" : "#2a1208"} stopOpacity={0.6} />
      </radialGradient>
    </defs>
    <rect width={VW} height={VH} fill="url(#hvig)" />
  </g>
);

const Torch: React.FC<{ t: number }> = ({ t }) => (
  <g transform="translate(0 40) rotate(180)">
    <rect x={-6} y={-6} width={12} height={78} rx={5} fill="#5a3a1e" />
    <ellipse cx={0} cy={-18 - Math.sin(t * 14) * 3} rx={17 + Math.sin(t * 11) * 2} ry={34 + Math.sin(t * 13) * 4} fill="#ff9a2a" />
    <ellipse cx={0} cy={-14} rx={9} ry={21} fill="#ffe08a" />
  </g>
);
/** Flame light of a torch carried by someone at feet (x, y) with height `h` px. */
const TorchGlow: React.FC<{ x: number; y: number; h: number; t: number; r?: number }> = ({ x, y, h, t, r = 260 }) => <WarmGlow x={x} y={y - h} r={r} t={t} />;

const Bone: React.FC<{ x: number; y: number; s?: number; rot?: number; glow?: number; flesh?: number; t?: number }> = ({ x, y, s = 1, rot = 0, glow = 0, flesh = 0, t = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    {glow > 0 && <ellipse cx={0} cy={0} rx={190} ry={90} fill="#ffb455" opacity={0.35 * glow} style={{ filter: "blur(30px)" }} />}
    {flesh > 0 && (
      <g opacity={Math.min(1, flesh * 1.4)} transform={`scale(${0.5 + flesh * 0.5} ${0.3 + flesh * 0.7})`}>
        <path d="M -120 -40 Q -60 -78 0 -62 Q 70 -80 125 -34 Q 150 6 118 44 Q 50 80 -4 60 Q -80 78 -124 38 Q -150 0 -120 -40 Z" fill="#c4474a" stroke="#6e1f22" strokeWidth={6} />
        <path d="M -90 -20 Q -30 -44 30 -24 M -70 20 Q 0 40 80 18" fill="none" stroke="#e8858a" strokeWidth={7} strokeLinecap="round" opacity={0.8} />
      </g>
    )}
    <g stroke="#6b5a45" strokeWidth={6} strokeLinejoin="round">
      <path d="M -130 -10 Q -158 -40 -134 -62 Q -108 -70 -96 -44 L 96 -44 Q 108 -70 134 -62 Q 158 -40 130 -10 Q 158 16 134 40 Q 108 48 96 24 L -96 24 Q -108 48 -134 40 Q -158 16 -130 -10 Z" fill="#f0e6d2" />
      <path d="M -120 -34 Q -100 -48 -92 -34 M 120 -34 Q 100 -48 92 -34" fill="none" stroke="#c9b99a" strokeWidth={5} />
    </g>
    {glow > 0 && <circle cx={0} cy={-10} r={10 + Math.sin(t * 6) * 3} fill="#fff1c0" opacity={0.6 * glow} />}
  </g>
);

const Pellets: React.FC<{ x: number; y: number; s?: number; grow?: number; t?: number }> = ({ x, y, s = 1, grow = 0, t = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {grow > 0 &&
      Array.from({ length: 22 }, (_, i) => {
        const gx = -130 + i * 12 + (i % 3) * 3;
        const h = (28 + (i % 5) * 16) * Math.min(1, grow * 1.3) * (0.7 + 0.3 * Math.sin(t * 2 + i));
        return <path key={i} d={`M ${gx} 10 Q ${gx + 5 + Math.sin(t * 2 + i) * 4} ${10 - h * 0.6} ${gx + 12} ${10 - h}`} fill="none" stroke={i % 2 ? "#5aa83a" : "#8fd04a"} strokeWidth={7} strokeLinecap="round" />;
      })}
    {[[-90, 0, 1], [-30, 8, 1.15], [30, -2, 1], [85, 6, 1.1], [-5, -16, 0.9]].map(([px, py, r], i) => (
      <ellipse key={i} cx={px} cy={py} rx={34 * r} ry={24 * r} fill="#6b4a2a" stroke="#3e2a16" strokeWidth={5} />
    ))}
  </g>
);

const Footprints: React.FC<{ x: number; y: number; n: number; k: number }> = ({ x, y, n, k }) => (
  <g>
    {Array.from({ length: n }, (_, i) => {
      const on = k * n - i;
      if (on <= 0) return null;
      return (
        <g key={i} transform={`translate(${x + i * 150} ${y + (i % 2 ? 22 : -22)}) rotate(${-8 + (i % 2) * 16})`} opacity={Math.min(1, on)}>
          <ellipse cx={0} cy={0} rx={22} ry={44} fill="#17141f" opacity={0.55} />
          <ellipse cx={0} cy={-52} rx={14} ry={14} fill="#17141f" opacity={0.5} />
        </g>
      );
    })}
  </g>
);

const Embers: React.FC<{ t: number; n?: number; spread?: number; x?: number; y?: number; swirl?: number }> = ({ t, n = 28, spread = 1000, x = 540, y = 1500, swirl = 0 }) => (
  <g style={{ mixBlendMode: "screen" }} pointerEvents="none">
    {Array.from({ length: n }, (_, i) => {
      const k = (((t * (0.25 + (i % 5) * 0.06) + i / n) % 1) + 1) % 1;
      const ang = swirl * (k * 9 + i);
      return <circle key={i} cx={x + (((i * 211) % spread) - spread / 2) * (1 - swirl * 0.7 * k) + Math.sin(k * 7 + i) * 40 + Math.cos(ang) * swirl * 190 * k} cy={y - k * 900 + Math.sin(ang) * swirl * 90} r={3 + (i % 4)} fill={i % 3 ? "#ffb040" : "#ff7a2a"} opacity={(1 - k) * 0.9} />;
    })}
  </g>
);

// ------------------------------------------------------------------ the world (parallax layers)
const World: React.FC<{ cam: Cam; t: number; mood: SkyMood; moonX?: number; children?: React.ReactNode; front?: React.ReactNode; fire?: boolean }> = ({ cam: c, t, mood, moonX = 760, children, front }) => (
  <>
    <L cam={c} depth={0}>
      <MountainSky mood={mood} t={t} sunX={moonX} w={VW} h={VH} />
    </L>
    <L cam={c} depth={0.25} blur={1}>
      <Peaks mood={mood} y={1650} />
    </L>
    <L cam={c} depth={0.55}>
      <Bush x={-100} y={G - 60} s={1.5} />
      <Bush x={1500} y={G - 40} s={1.3} />
      <Bush x={2700} y={G - 70} s={1.7} />
    </L>
    <L cam={c} depth={1}>
      <RockyGround mood={mood} y={G} />
      {children}
    </L>
    <L cam={c} depth={1.45} blur={2}>
      <Bush x={300} y={G + 560} s={2.2} />
      <Bush x={2300} y={G + 600} s={2.4} />
      {front}
    </L>
    <Grade mood={mood} />
  </>
);

/** A Companion standing / walking / kneeling on the ground at (x, y). */
const Man: React.FC<{ i: number; x: number; y?: number; p: Partial<MusafirPose>; f: number; flip?: boolean; back?: boolean; torch?: boolean; t: number; scale?: number }> = ({ i, x, y = G + 10, p, f, flip, back, torch, t, scale = 1 }) => (
  <>
    <ContactShadow x={x} y={y} s={120 * scale} lx={-0.2} />
    <Musafir x={x} y={y} flip={flip} back={back} scale={scale} look={SAH[i]} pose={pose(f, p, i * 13)} light="l" holdF={torch ? <Torch t={t} /> : undefined} />
    {torch && <TorchGlow x={x + (flip ? -40 : 40) * scale} y={y} h={310 * scale} t={t + i} />}
  </>
);

// ------------------------------------------------------------------ Jack-D close-up: swing in, push, roll, sway, parallax, living eyes, over-the-shoulder
const Face: React.FC<{ f: number; a: number; b: number; mood: SkyMood; who: number; p?: Partial<FrontPose>; push?: [number, number]; ots?: number; swing?: 1 | -1; glow?: string }> = ({ f, a, b, mood, who, p = {}, push = [1.8, 2.0], ots, swing: swingIn, glow }) => {
  const swing = swingIn ?? (Math.floor(a / 5) % 2 ? 1 : -1);
  const t = f / 30;
  const k = kf(f, [[a, 0], [b, 1]], lin);
  const e = k * k * (3 - 2 * k);
  const punch = 1 + (1 - easeBack(k01(f, a, a + 6))) * -0.09;
  const s = mix(push[0] * 0.93, push[1] * 1.1, e) * punch;
  const seed = (a * 7) % 13;
  const sway = Math.sin(f / 17 + seed) * 7;
  const roll = swing * (-2.2 + 4.4 * e) + Math.sin(f / 23 + seed) * 0.5;
  const blinkPhase = (f + seed * 11) % 66;
  const bl = blinkPhase < 4 ? 1 - Math.sin((blinkPhase / 4) * Math.PI) * 0.92 : 1;
  const pp: Partial<FrontPose> = { ...p, eyeOpen: Math.min(p.eyeOpen ?? 1, bl), lookX: (p.lookX ?? 0) + Math.sin(f / 9 + seed * 2) * Math.sin(f / 31 + seed) * 0.35, brow: (p.brow ?? 0) + Math.sin(f / 13 + seed) * 0.12, t, turn: (p.turn ?? 0) + Math.sin(f / 29 + seed) * 0.18 };
  const c: Cam = { x: 1100 - swing * e * 130, y: 1000, zoom: 1.15 * (1 + e * 0.1) };
  return (
    <g>
      <g transform={`rotate(${roll * 0.6} ${VW / 2} ${VH / 2})`}>
        <g filter="url(#blur6)">
          <World cam={c} t={t} mood={mood} />
        </g>
        {glow && <rect width={VW} height={VH} fill={glow} opacity={0.18} style={{ mixBlendMode: "screen" }} />}
        <g transform={`translate(${VW / 2 + (1 - e) * swing * 150 + sway} 1560)`}>
          <MusafirFront x={0} y={0} s={s} look={SAH[who]} pose={pp} light="l" />
        </g>
      </g>
      {ots !== undefined && (
        <g style={{ filter: "blur(9px)" }} opacity={0.9} transform={`translate(${swing > 0 ? -110 : VW + 110} 2050) scale(${swing > 0 ? 1 : -1} 1)`}>
          <MusafirFront x={0} y={0} s={3.1} look={SAH[ots]} pose={{ t, turn: swing * 0.6 }} light="l" />
        </g>
      )}
      <g style={{ filter: "blur(3px)", mixBlendMode: "screen" }}>
        <DustMotes t={t * 2.2} w={VW} h={VH} n={14} />
      </g>
      <Grade mood={mood} />
    </g>
  );
};

// ------------------------------------------------------------------ timeline (nominal frames, 30 fps)
const S1 = 0;
const S2 = 170;
const S3 = 290;
const S4 = 470;
const S5 = 560;
const S6 = 675;
const S7 = 805;
const S8 = 970;
const S9 = 1100;
const S10 = 1175;
const S11 = 1395;
const S12 = 1525;
const END = 1690;

const Picture: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  const t = f / 30;
  const tn = ctx.talk("narrator");
  const talking = tn > 0.05 ? ("open" as const) : ("neutral" as const);

  // ===== s1: hook: a bone glows in the dark, the valley, a worried face
  if (f < 50) {
    const c = cam(f, 0, 50, [1000, 1500, 1.9], [1000, 1380, 2.3], 3);
    return (
      <>
        <World cam={c} t={t} mood="night" moonX={1300}>
          <Bone x={1000} y={G - 90} s={1.5} rot={-8} glow={1} t={t} />
        </World>
        <Embers t={t} n={24} y={1700} />
      </>
    );
  }
  if (f < 110) {
    const c = cam(f, 50, 110, [800, 500, 1.0], [1000, 1000, 1.35], -3);
    return (
      <World cam={c} t={t} mood="night" moonX={1100}>
        {[0, 1, 2].map((i) => (
          <TorchGlow key={i} x={1500 + i * 260} y={G + 40} h={20} t={t + i} r={150} />
        ))}
        <Man i={0} x={1500} p={{ walk: 1, step: f / 3, armF: [150, 10] }} f={f} torch t={t} scale={0.35} />
        <Man i={1} x={1760} p={{ walk: 1, step: f / 3 + 1, armF: [150, 10] }} f={f} torch t={t} scale={0.35} />
      </World>
    );
  }
  if (f < S2) return <Face f={f} a={110} b={S2} mood="night" who={0} p={{ brow: -0.6, mouth: "neutral", lookX: 0.5 }} ots={1} />;

  // ===== s2: the camp: an empty mat, the fire; a worried face
  if (f < 235) {
    const c = cam(f, S2, 235, [700, 1050, 1.0], [1250, 1250, 1.6], -2);
    return (
      <World cam={c} t={t} mood="night" moonX={500}>
        <WarmGlow x={1500} y={G - 30} r={420} t={t} />
        <path d="M 1450 1500 Q 1500 1420 1550 1500 L 1530 1510 L 1470 1510 Z" fill="#ff8a2a" />
        <ellipse cx={1500} cy={G + 8} rx={90} ry={16} fill="#2a1a10" />
        <Man i={1} x={1300} p={{ kneel: 1, armF: [20, 20] }} f={f} t={t} />
        <Man i={2} x={1720} p={{ kneel: 1, armF: [20, 20] }} f={f} flip t={t} />
        <rect x={380} y={G - 6} width={330} height={30} rx={10} fill="#5a4636" opacity={0.9} />
        <path d="M 395 1496 L 700 1496" stroke="#8a6e52" strokeWidth={6} />
        <Man i={3} x={900} p={{ lean: 6, armF: [20, 30], headTilt: 8 }} f={f} t={t} />
      </World>
    );
  }
  if (f < S3) return <Face f={f} a={235} b={S3} mood="night" who={3} p={{ brow: -0.8, mouth: "neutral", lookX: -0.7, tilt: -4 }} ots={2} glow="#ff8a2a" />;

  // ===== s3: the search: torches across the ridge, deep valley, a calling face
  if (f < 350) {
    const c = cam(f, S3, 350, [600, 1100, 1.15], [1500, 1150, 1.25], 3);
    const sx = (i: number) => 400 + (f - S3) * 26 + i * 360;
    return (
      <World cam={c} t={t} mood="night" moonX={1300}>
        {[0, 1, 2].map((i) => (
          <Man key={i} i={i} x={sx(i)} p={{ walk: 1, step: f / 2.4 + i, lean: 6, armF: [150, 10], armB: [-30, 20] }} f={f} torch t={t} />
        ))}
        <Embers t={t} n={16} y={G} />
      </World>
    );
  }
  if (f < 410) {
    const c = cam(f, 350, 410, [1100, 1000, 1.0], [1250, 1200, 1.6], -4);
    return (
      <World cam={c} t={t} mood="night" moonX={900} front={<WarmGlow x={400} y={G + 520} r={200} t={t} color="#ff8a2a" />}>
        <Man i={2} x={1500 + (f - 350) * 4} p={{ walk: 1, step: f / 2.6, armF: [150, 10] }} f={f} torch t={t} scale={0.6} />
        <Man i={0} x={2200 - (f - 350) * 3} y={G - 40} p={{ walk: 1, step: f / 3, armF: [150, 10] }} f={f} flip torch t={t} scale={0.45} />
      </World>
    );
  }
  if (f < S4) return <Face f={f} a={410} b={S4} mood="night" who={1} p={{ brow: -1, mouth: tn > 0.05 ? "open" : "neutral", talk: tn, wide: 0.5, lookX: 0.4 }} ots={0} glow="#ff9a3a" />;

  // ===== s4: the worst night: dying fire, huddled, a tear
  if (f < 525) {
    const c = cam(f, S4, 525, [900, 1250, 1.5], [1300, 900, 1.05], 2);
    return (
      <World cam={c} t={t} mood="night" moonX={1900}>
        <WarmGlow x={1500} y={G - 20} r={300 * (1 - k01(f, S4, 525) * 0.6)} t={t} />
        <Man i={0} x={1280} p={{ kneel: 1, headTilt: 14, armF: [40, 60] }} f={f} t={t} />
        <Man i={1} x={1700} p={{ kneel: 1, headTilt: 10, armF: [30, 70] }} f={f} flip t={t} />
        <Man i={2} x={1500} y={G + 70} p={{ kneel: 1, headTilt: 16 }} f={f} t={t} scale={1.08} />
        <Embers t={t} n={10} x={1500} y={G} />
        <rect width={4000} height={2600} x={-1500} y={-600} fill="#0a0e24" opacity={0.25 * k01(f, S4, 525)} />
      </World>
    );
  }
  if (f < S5) return <Face f={f} a={525} b={S5} mood="night" who={0} p={{ brow: -1, tear: k01(f, 528, 558) * 0.7, mouth: "sad", lookY: 0.3, tilt: 5 }} ots={3} glow="#ff8a2a" />;

  // ===== s5: dawn at Hira: the mountain, the light, the Companions look - no one is drawn arriving
  if (f < 620) {
    const c = cam(f, S5, 620, [1000, 1400, 1.0], [1100, 600, 1.25], -2);
    return (
      <World cam={c} t={t} mood="dawn" moonX={900}>
        <path d="M 1250 1500 L 1700 700 L 2050 1050 L 2500 1500 Z" fill="#3a3a52" opacity={0.0} />
        <LightRays w={VW} h={VH} t={t} opacity={0.18} />
      </World>
    );
  }
  if (f < S6) {
    const c = cam(f, 620, S6, [900, 1100, 1.2], [1100, 1180, 1.45], 3);
    const rise = k01(f, 625, 650);
    return (
      <World cam={c} t={t} mood="dawn" moonX={1300}>
        <Man i={0} x={1100} p={{ armF: [20 + rise * 100, 10], lean: -4 }} f={f} back t={t} />
        <Man i={1} x={1330} p={{ armF: [20, 10] }} f={f} back t={t} />
        <Man i={2} x={1560} p={{ armF: [30, 30], headTilt: -4 }} f={f} back t={t} />
        <Man i={3} x={1790} p={{ armF: [20, 10] }} f={f} back t={t} />
        <LightRays w={VW} h={VH} t={t} opacity={0.22} />
      </World>
    );
  }

  // ===== s6: "O Messenger of Allah, we searched for you": two faces, golden dawn on them
  if (f < 740) return <Face f={f} a={S6} b={740} mood="dawn" who={1} p={{ brow: 0.2, mouth: talking, talk: tn, lookX: -0.3 }} ots={0} glow="#ffcf80" />;
  if (f < S7) return <Face f={f} a={740} b={S7} mood="dawn" who={0} p={{ brow: 0.5, wide: 0.4, mouth: "smile", lookX: -0.2 }} ots={1} glow="#ffcf80" />;

  // ===== s7: the inviter of the Jinn: a trail of embers leads away into the valley (nobody drawn), the listening face
  if (f < 880) {
    const c = cam(f, S7, 880, [800, 1000, 1.1], [1700, 1150, 1.3], 4);
    return (
      <World cam={c} t={t} mood="night" moonX={1000}>
        <Embers t={t} n={30} x={1600} y={G + 20} spread={1700} />
        <WarmGlow x={2300} y={G - 80} r={380} t={t} color="#9fb4ff" />
        <Footprints x={1200} y={G + 60} n={9} k={k01(f, S7, 870)} />
      </World>
    );
  }
  if (f < S8) return <Face f={f} a={880} b={S8} mood="night" who={2} p={{ brow: 0.4, wide: 0.5, mouth: "neutral", lookX: 0.5, lookY: -0.2 }} ots={3} glow="#9fb4ff" />;

  // ===== s8: the traces and the traces of their fires
  if (f < 1035) {
    const c = cam(f, S8, 1035, [900, 1500, 1.9], [1800, 1500, 2.1], -3);
    return (
      <World cam={c} t={t} mood="night" moonX={700}>
        <Footprints x={1000} y={G + 70} n={12} k={k01(f, S8, 1020)} />
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <ellipse cx={1500 + i * 420} cy={G + 60} rx={110} ry={26} fill="#17141f" opacity={0.7} />
            <WarmGlow x={1500 + i * 420} y={G + 50} r={170} t={t + i} flicker={0.2} />
          </g>
        ))}
        <Embers t={t} n={22} y={G + 60} />
      </World>
    );
  }
  {
    if (f < S9) {
      const c = cam(f, 1035, S9, [900, 1050, 1.0], [1900, 1150, 1.3], 3);
      return (
        <World cam={c} t={t} mood="night" moonX={1200}>
          {[0, 1, 2, 3].map((i) => (
            <Man key={i} i={i} x={1100 + i * 330 + (f - 1035) * 5} p={{ walk: 1, step: f / 2.8 + i, lean: 4, armF: [150, 10] }} f={f} torch={i % 2 === 0} t={t} scale={0.55} />
          ))}
        </World>
      );
    }
  }

  // ===== s9: "the Jinn asked about their food": a whirl of embers over a dark clearing
  if (f < S10) {
    const k = k01(f, S9, S10);
    const c = cam(f, S9, S10, [1100, 1250, 1.2], [1500, 1150, 1.55], 6);
    return (
      <World cam={c} t={t} mood="night" moonX={1300}>
        <ellipse cx={1500} cy={G + 40} rx={420} ry={60} fill="#0a0814" opacity={0.7} />
        <Embers t={t * 1.5} n={44} x={1500} y={G + 20} spread={600} swirl={0.4 + k * 0.6} />
        <WarmGlow x={1500} y={G - 200} r={380} t={t} color="#9fb4ff" flicker={0.2} />
      </World>
    );
  }

  // ===== s10: the bone, covered with flesh; the dropping, green fodder
  if (f < 1235) {
    const c = cam(f, S10, 1235, [1000, 1500, 1.7], [1000, 1450, 2.5], -3);
    return (
      <World cam={c} t={t} mood="night" moonX={1400}>
        <Bone x={1000} y={G - 60} s={1.6} rot={-6} glow={0.6 + k01(f, S10, 1235) * 0.4} t={t} />
        <Embers t={t} n={22} y={1800} />
      </World>
    );
  }
  if (f < 1310) {
    const k = k01(f, 1240, 1300);
    const c = cam(f, 1235, 1310, [1000, 1480, 2.4], [1000, 1420, 2.0], 3);
    return (
      <World cam={c} t={t} mood="night" moonX={1400}>
        <Bone x={1000} y={G - 60} s={1.6} rot={-6} glow={1} flesh={k} t={t} />
        <WarmGlow x={1000} y={G + 60} r={460} t={t} color="#ffb455" />
        <Embers t={t * 1.4} n={34} y={1800} />
      </World>
    );
  }
  if (f < S11) {
    const k = k01(f, 1330, 1385);
    const c = cam(f, 1310, S11, [1400, 1520, 1.7], [1000, 1480, 2.3], -3);
    return (
      <World cam={c} t={t} mood="night" moonX={1400}>
        <Pellets x={1000} y={G - 40} s={1.5} grow={k} t={t} />
        <WarmGlow x={1000} y={G + 20} r={420} t={t} color="#9bd860" />
        <DustMotes t={t * 2} w={VW} h={VH} n={24} color="#d6ff9a" />
      </World>
    );
  }

  // ===== s11: "do not clean yourselves with these": the listener, then the sign over bone and dropping
  if (f < 1450) return <Face f={f} a={S11} b={1450} mood="night" who={3} p={{ brow: 0.3, mouth: "neutral", lookX: -0.4 }} ots={1} glow="#ffb455" />;
  if (f < S12) {
    const k = k01(f, 1458, 1480);
    const c = cam(f, 1450, S12, [1000, 1480, 1.6], [1000, 1460, 2.0], 2);
    return (
      <World cam={c} t={t} mood="night" moonX={1400}>
        <Bone x={800} y={G - 20} s={1.0} rot={-6} t={t} />
        <Pellets x={1250} y={G - 20} s={1.0} />
        <g transform={`translate(1030 ${G - 40}) scale(${0.6 + 0.4 * easeBack(k)})`} opacity={k}>
          <circle r={250} fill="none" stroke="#e0283a" strokeWidth={34} />
          <path d="M -176 -176 L 176 176" stroke="#e0283a" strokeWidth={34} strokeLinecap="round" />
        </g>
      </World>
    );
  }

  // ===== s12: the question, dawn over the valley, the Companions together; end line
  if (f < 1580) return <Face f={f} a={S12} b={1580} mood="dawn" who={0} p={{ brow: 0.2, mouth: "smile", lookX: 0.1 }} ots={2} glow="#ffcf80" />;
  const c = cam(f, 1580, END, [1100, 1250, 1.5], [1400, 700, 1.0], -2);
  return (
    <World cam={c} t={t} mood="dawn" moonX={1400}>
      {[0, 1, 2, 3].map((i) => (
        <Man key={i} i={i} x={1100 + i * 260} p={{ armF: [20, 10] }} f={f} back t={t} />
      ))}
      <LightRays w={VW} h={VH} t={t} opacity={0.24} />
      <DustMotes t={t * 2} w={VW} h={VH} n={22} />
    </World>
  );
};

// ------------------------------------------------------------------ overlay (screen space)
const fade = (f: number, a: number, b: number, c: number, d: number) => interpolate(f, [a, b, c, d], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
const up = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const big = { fontFamily: "'DejaVu Sans', Inter, sans-serif", fontWeight: 900, WebkitTextStroke: "10px #1a0a24", paintOrder: "stroke fill", textAlign: "center" as const };
  const hook = fade(f, 2, 8, 100, 112);
  const pop = interpolate(f, [2, 12], [0.6, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeBack });
  const e1 = up(f, 1600, 1614);
  const e2 = up(f, 1620, 1632);
  return (
    <>
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 230, opacity: hook }}>
        <div style={{ ...big, fontSize: 96, lineHeight: 1.08, color: "#ffd34a", padding: "0 50px", transform: `scale(${pop}) rotate(-2deg)` }}>{tr(lang, { ur: "JINNAT KA KHANA?", en: "FOOD OF THE JINN?" })}</div>
      </AbsoluteFill>
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 230 }}>
        <div style={{ ...big, fontSize: 82, color: "#fff1d0", opacity: e1, lineHeight: 1.15, padding: "0 60px", transform: `scale(${0.9 + 0.1 * e1})` }}>{tr(lang, { ur: "Unka bhi rizq tay hai.", en: "Even they have provision." })}</div>
        <div style={{ fontFamily: "'DejaVu Sans', sans-serif", fontWeight: 700, fontSize: 36, color: "#ffe8c8", opacity: e2, marginTop: 26, textShadow: "0 2px 8px #000" }}>Sahih Muslim 450</div>
      </AbsoluteFill>
    </>
  );
};

// ------------------------------------------------------------------ sound (nominal frames)
const s = (file: string, at0: number, volume = 0.6, until?: number) => ({ file: `sfx/${file}`, at: at0, volume, ...(until !== undefined ? { until } : {}) });
const SFX: FilmVisuals["sfx"] = [
  s("fire-crackle.mp3", S2, 0.35, S3),
  s("fire-crackle.mp3", S4, 0.3, S5),
  s("breeze.mp3", S5, 0.3, S6 + 60),
  s("step.wav", S3 + 6, 0.25),
  s("step.wav", S3 + 22, 0.25),
  s("step.wav", S3 + 38, 0.25),
  s("riser.wav", S10 - 25, 0.35),
  s("shimmer.wav", 1240, 0.45),
  s("impact.wav", 1470, 0.5),
  s("chime.wav", 1600, 0.5),
];

const scene = (a: number, b: number) => ({
  nominal: [a, b] as [number, number],
  render: (f: number, ctx: SceneCtx) => <Picture f={f} ctx={ctx} />,
  beats: [a],
});

export const haddiAurJinnatVisuals: FilmVisuals = {
  scenes: {
    "s1-hook": scene(S1, S2),
    "s2-raat": scene(S2, S3),
    "s3-dhoondha": scene(S3, S4),
    "s4-buri-raat": scene(S4, S5),
    "s5-subah": scene(S5, S6),
    "s6-poochha": scene(S6, S7),
    "s7-bulane": scene(S7, S8),
    "s8-nishaan": scene(S8, S9),
    "s9-khana": scene(S9, S10),
    "s10-haddi": scene(S10, S11),
    "s11-istinja": scene(S11, S12),
    "s12-end": scene(S12, END),
  },
  ambience: { file: "sfx/crickets.mp3", volume: 0.14 },
  sfx: SFX,
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
};
