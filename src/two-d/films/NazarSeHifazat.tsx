// Nazar Se Hifazat (Sahih al-Bukhari 3371 + Sahih Muslim 2708): Ink style (library/Ink.tsx), a "dua reel".
// A mother, her crying child and the old dua that goes from hand to head. The Arabic dua is spoken first, then its
// tarjuma; on screen the Arabic letters rise like a golden arch over mother and child (Amiri font, harakat from the
// source text of Bukhari 3371), the roman meaning under each phrase, dark wisps (no shapes, no figures) dissolve in the
// light. Islamic rules: the Prophet ﷺ, Ibrahim, Hasan and Husain are never drawn: only the unnamed mother, child,
// grandmother and a traveller (tasawwur, said in the description). People come from the look pool (inkPoolLook).
// Nominal frames = the Urdu voice clock (NazarSeHifazatClock).

import React from "react";
import { AbsoluteFill } from "remotion";
import { tr, type FilmVisuals, type SceneVisual } from "../film/types";
import { useAmiriQuran } from "../film/Tilawat";
import { ARMS, Bricks, C, cam, Glow, Hut, InkGrain, InkShots, io, k01, ManBack, ManFull, ManSide, Moon, outE, rnd, Stars, type InkShot, type ArmPose } from "../library/Ink";
import { inkPoolLook, type InkPick } from "../library/InkPool";
import { L, R } from "./NazarSeHifazatClock";

// ---------------------------------------------------------------- the people (look pool, ink adapter; picks logged)
const MAA = inkPoolLook("maa", 9001, 0);
const LADKA = inkPoolLook("ladka", 9002, 1);
const NANI = inkPoolLook("nani", 9003, 2);
const NAUJ = inkPoolLook("naujawan", 9005, 2);

const f1 = (n: number) => Math.round(n * 10) / 10;
/** place a pick: feet at (x, feet), s = body scale, drawn about the feet (the Ink puppet's local feet are (500,1000)) */
const Pl: React.FC<{ x: number; feet: number; s: number; pick: InkPick; flip?: boolean; children: React.ReactNode }> = ({ x, feet, s, pick, flip, children }) => (
  <g transform={`translate(${f1(x)} ${f1(feet)}) scale(${Math.round(s * pick.sx * (flip ? -1 : 1) * 1000) / 1000} ${Math.round(s * pick.sy * 1000) / 1000}) translate(-500 -1000)`}>{children}</g>
);
const Shadow: React.FC<{ x: number; y: number; w: number }> = ({ x, y, w }) => <ellipse cx={x} cy={y + 6} rx={w} ry={w * 0.14} fill={C.ink} opacity={0.4} />;

// ---------------------------------------------------------------- the room, the window, the night
const Motes: React.FC<{ t: number; x0: number; y0: number; w: number; h: number; n?: number; color?: string }> = ({ t, x0, y0, w, h, n = 14, color = C.yelL }) => (
  <g>
    {Array.from({ length: n }, (_, k) => (
      <circle key={k} cx={x0 + rnd(k + 3) * w + Math.sin(t / 30 + k) * 18} cy={y0 + ((rnd(k + 40) * h - t * (0.5 + rnd(k) * 0.6) + h * 4) % h)} r={2 + rnd(k + 9) * 4} fill={color} opacity={0.25 + 0.4 * rnd(k + 5)} />
    ))}
  </g>
);

/** A night room: dusky wall, a window with the moon and stars, a warm lamp pool on the floor. Floor line at y=1560. */
const Room: React.FC<{ t: number; id: string; warm?: number }> = ({ t, id, warm = 0.5 }) => (
  <g>
    <rect x={-500} y={-500} width={2080} height={2060} fill="#2a2f78" />
    <g opacity={0.35}>
      <g transform="translate(-500 -300)">
        <Bricks w={2080} h={1860} seed={31} tint="#3b3f96" line={0.4} />
      </g>
    </g>
    <rect x={-500} y={1560} width={2080} height={900} fill="#3b2a66" stroke={C.ink} strokeWidth={7} />
    <rect x={-500} y={1700} width={2080} height={900} fill="#2a1d4e" opacity={0.5} />
    {/* the window */}
    <clipPath id={`${id}-w`}>
      <path d="M640 840 L640 520 C640 380 940 380 940 520 L940 840 Z" />
    </clipPath>
    <g clipPath={`url(#${id}-w)`}>
      <rect x={600} y={340} width={380} height={520} fill="#16236a" />
      <rect x={600} y={600} width={380} height={260} fill="#2648b4" opacity={0.6} />
      <g transform="translate(640 380) scale(0.35)">
        <Stars t={t} n={26} h={1000} />
      </g>
      <Moon x={820} y={560} r={58} />
    </g>
    <path d="M640 840 L640 520 C640 380 940 380 940 520 L940 840 Z" fill="none" stroke={C.ink} strokeWidth={10} />
    <path d="M790 400 L790 840 M640 640 L940 640" stroke={C.ink} strokeWidth={7} />
    <rect x={618} y={836} width={344} height={26} rx={6} fill="#3b2a66" stroke={C.ink} strokeWidth={7} />
    <Glow id={`${id}-m`} cx={800} cy={1180} r={520} color={C.blueL} o={0.2} />
    {/* the lamp pool */}
    <Glow id={`${id}-l`} cx={260} cy={1300} r={760} color={C.yel} o={0.3 * warm * 2} />
    <path d="M120 1560 L420 1560 L520 1700 L40 1700 Z" fill="#c8434a" stroke={C.ink} strokeWidth={6} opacity={0.65} />
  </g>
);

// ---------------------------------------------------------------- scene 1: the mother, the crying child (0-522)
/** Mother stands behind her child; her right hand rests on his head. */
const MotherChild: React.FC<{ t: number; x?: number; feet?: number; s?: number; cry?: number; calm?: number; hand?: number; smile?: number }> = ({ t, x = 430, feet = 1560, s = 1.12, cry = 1, calm = 0, hand = 1, smile = 0 }) => {
  const c = cry * (1 - calm);
  const rArm: ArmPose = { sh: 20 + 6 * (1 - hand), el: -42 * hand - 8, open: 1 };
  return (
    <g>
      <Shadow x={x} y={feet} w={190 * s} />
      <Pl x={x} feet={feet} s={s} pick={MAA}>
        <ManFull t={t} kind="folk" look={MAA.look} mood={{ eye: 0.9, brow: 0.4 * (1 - calm) + 0.2 * smile, mouth: 0, lookX: 0.3, lookY: 0.9, smile: smile * 0.7 }} l={ARMS.down} r={rArm} />
      </Pl>
      <Shadow x={x + 190 * s} y={feet + 40} w={120 * s} />
      <Pl x={x + 190 * s} feet={feet + 40} s={s * 1.02} pick={LADKA}>
        <ManFull t={t + 7} kind="folk" kid look={LADKA.look} mood={{ eye: calm < 0.5 ? 0.18 + 0.67 * calm * 2 : 0.85 - 0.73 * (calm - 0.5) * 2, brow: 0.7 * c, mouth: 0.85 * c, lookX: 0, lookY: 0.2, smile: 0.5 * calm * calm }} l={ARMS.down} r={ARMS.down} sway={c > 0.3 ? 1 : 0} />
      </Pl>
      {c > 0.3 &&
        [0, 1].map((k) => {
          const p = ((t * 0.045 + k * 0.5) % 1);
          return <ellipse key={k} cx={x + 190 * s + (k ? 30 : -30) * s} cy={feet + 40 - 700 * s * 0.76 + p * 140} rx={9} ry={15} fill={C.blueL} opacity={(1 - p) * 0.9} />;
        })}
    </g>
  );
};

const s1A = (t: number, len: number) => {
  const p = io(t / len);
  return (
    <g transform={cam(520 + 30 * p, 880 + 20 * p, 1.28 - 0.1 * p, t, 2.5, 0.8 - 1.2 * p)}>
      <Room t={t} id="s1a" />
      <MotherChild t={t} />
      <Motes t={t} x0={0} y0={400} w={1080} h={1100} n={10} />
    </g>
  );
};

const blink = (t: number, at: number) => (t > at && t < at + 4 ? 0.12 : 1);

/** close-up on the mother's face (the full puppet, zoomed): worried, her eyes go to the child */
const s1B = (t: number, len: number) => {
  const p = io(t / len);
  return (
    <g transform={cam(446 + 20 * p, 690 + 30 * p, 2.7 + 0.35 * p, t, 3, -1.5 + 3 * p)}>
      <Room t={t} id="s1b" warm={0.8} />
      <MotherChild t={t} cry={1} />
    </g>
  );
};

/** three generations: each hand on the next head / shoulder, a gold light that travels down the row */
const s1C = (t: number, len: number) => {
  const p = io(t / len);
  const feet = 1560;
  const xN = 250;
  const xM = 560;
  const xL = 830;
  const g1 = io(k01(t, 40, 90));
  const g2 = io(k01(t, 90, 140));
  return (
    <g transform={cam(540 + 40 * (1 - p), 900, 1.0 + 0.12 * p, t, 2.5, 1.0 - 1.4 * p)}>
      <Room t={t + 20} id="s1c" warm={0.7} />
      <Shadow x={xN} y={feet} w={170} />
      <Pl x={xN} feet={feet} s={1.0} pick={NANI}>
        <ManFull t={t} kind="folk" look={NANI.look} mood={{ eye: 0.9, brow: 0.15, mouth: 0, lookX: 0.5, lookY: 0, smile: 0.5 }} l={ARMS.down} r={{ sh: 70 * g1 + 8, el: -20 * g1, open: 1 }} />
      </Pl>
      <Shadow x={xM} y={feet} w={190} />
      <Pl x={xM} feet={feet} s={1.1} pick={MAA}>
        <ManFull t={t + 4} kind="folk" look={MAA.look} mood={{ eye: 0.9, brow: 0, mouth: 0, lookX: 0.4, lookY: 0.3, smile: 0.3 }} l={ARMS.down} r={{ sh: 40 * g2 + 8, el: -20 * g2, open: 1 }} />
      </Pl>
      <Shadow x={xL} y={feet} w={120} />
      <Pl x={xL} feet={feet} s={1.05} pick={LADKA}>
        <ManFull t={t + 9} kind="folk" kid look={LADKA.look} mood={{ eye: 0.5, brow: 0.2, mouth: 0, lookX: 0, lookY: 0.1, smile: 0.2 }} l={ARMS.down} r={ARMS.down} />
      </Pl>
      {/* the light: nani's hand → the mother's head → the child's head */}
      <Glow id="s1c-g1" cx={xM - 40} cy={840} r={260 * g1} color={C.yel} o={0.6 * g1 * (1 - 0.4 * g2)} />
      <Glow id="s1c-g2" cx={xL - 10} cy={1010} r={240 * g2} color={C.yel} o={0.65 * g2} />
      <Motes t={t} x0={100} y0={400} w={900} h={1100} n={16} />
    </g>
  );
};

/** close-up on the child: the crying stops, the eyes close, a small smile */
const s1D = (t: number, len: number) => {
  const p = io(t / len);
  const calm = io(k01(t, 15, 120));
  return (
    <g transform={cam(650 - 10 * p, 1125 - 20 * p, 3.0 + 0.3 * p, t, 3, 1.2 - 2.4 * p)}>
      <Room t={t + 40} id="s1d" warm={1} />
      <Glow id="s1d-g" cx={640} cy={1100} r={420} color={C.yel} o={0.25 * calm} />
      <MotherChild t={t} cry={1} calm={calm} />
    </g>
  );
};

// ---------------------------------------------------------------- scene 2: the dua, spoken in Arabic, then its meaning (522-1008)
const Night: React.FC<{ t: number; id: string }> = ({ t, id }) => (
  <g>
    <rect x={-500} y={-500} width={2080} height={2100} fill="#10164f" />
    <Stars t={t} n={46} h={1200} />
    <Moon x={960} y={120} r={56} glow={C.yel} />
    <rect x={-500} y={1790} width={2080} height={900} fill="#201a4a" stroke={C.ink} strokeWidth={7} />
    {/* the beam */}
    <linearGradient id={`${id}-b`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor={C.yelL} stopOpacity={0.1} />
      <stop offset="1" stopColor={C.yel} stopOpacity={0.34} />
    </linearGradient>
    <path d="M400 -200 L680 -200 L940 1800 L140 1800 Z" fill={`url(#${id}-b)`} />
    <ellipse cx={540} cy={1810} rx={430} ry={46} fill={C.yel} opacity={0.28} />
  </g>
);

/** dark wisps (no figures): they drift to the beam and dissolve at `at` (nominal local frame) */
const Wisp: React.FC<{ t: number; k: number; from: number; at: number }> = ({ t, k, from, at }) => {
  const arrive = io(k01(t, 0, at));
  const gone = k01(t, at, at + 26);
  if (gone >= 1) return null;
  const x = from + (560 - from) * arrive * 0.62;
  const y = 1200 + k * 160 - 30 * arrive + Math.sin(t / 14 + k) * 16;
  return (
    <g opacity={(1 - gone) * 0.85} transform={`translate(${f1(x)} ${f1(y)}) scale(${1 + gone * 0.7})`}>
      <path d="M-120 20 C-80 -70 -10 -40 20 -80 C70 -130 120 -60 90 -10 C140 20 60 80 0 60 C-50 90 -110 70 -120 20 Z" fill="#2b1f4d" stroke="#6b5aa8" strokeWidth={4} />
      <path d="M-60 10 C-30 -20 10 -10 40 -30" stroke="#6b5aa8" strokeWidth={4} fill="none" opacity={0.7} />
    </g>
  );
};

const s2A = (t: number, len: number) => {
  const p = io(t / len);
  const raise = io(k01(t, 10, 50));
  const rn = Math.sin(t / 12);
  return (
    <g transform={cam(540, 1000 + 10 * p, 1.0 + 0.04 * p, t, 2, 0.8 - 1.4 * p)}>
      <Night t={t} id="s2a" />
      <Shadow x={420} y={1790} w={150} />
      <Pl x={420} feet={1790} s={0.76} pick={MAA}>
        <ManFull t={t} kind="folk" look={MAA.look} mood={{ eye: 0.1 + 0.15 * (rn > 0.8 ? 1 : 0), brow: 0.2, mouth: 0.1 + 0.1 * Math.max(0, Math.sin(t / 3)), lookX: 0, lookY: 0.3 }} l={{ sh: ARMS.pray.sh * raise + 8, el: ARMS.pray.el * raise, open: 1 }} r={{ sh: ARMS.pray.sh * raise + 8, el: ARMS.pray.el * raise, open: 1 }} />
      </Pl>
      <Shadow x={610} y={1810} w={100} />
      <Pl x={610} feet={1810} s={0.78} pick={LADKA}>
        <ManFull t={t + 6} kind="folk" kid look={LADKA.look} mood={{ eye: 0.2, brow: 0.2, mouth: 0, lookX: 0, lookY: 0.2, smile: 0.25 }} l={ARMS.down} r={ARMS.down} />
      </Pl>
      <Wisp t={t} k={0} from={1250} at={T.w1 - 522} />
      <Wisp t={t} k={1} from={1320} at={T.w2 - 522} />
      <Wisp t={t} k={2} from={-260} at={T.w3 - 522} />
      <Glow id="s2a-g" cx={540} cy={1480} r={380 + 40 * Math.sin(t / 10)} color={C.yel} o={0.22 + 0.2 * io(k01(t, 150, 260))} />
      <Motes t={t} x0={200} y0={900} w={700} h={900} n={18} />
    </g>
  );
};

/** the same night from behind: mother and child face the light, the wisps break on it */
const s2B = (t: number, len: number) => {
  const p = io(t / len);
  return (
    <g transform={cam(540, 1000 + 10 * p, 1.0 - 0.04 * p, t, 2.5, -1.2 + 2 * p)}>
      <Night t={t + 50} id="s2b" />
      <Shadow x={460} y={1790} w={150} />
      <Pl x={460} feet={1790} s={0.76} pick={MAA}>
        <ManBack t={t} look={MAA.look} walk={0} />
      </Pl>
      <Shadow x={640} y={1810} w={100} />
      <Pl x={640} feet={1810} s={0.78} pick={LADKA}>
        <ManBack t={t + 5} look={LADKA.look} walk={0} />
      </Pl>
      <Wisp t={t + 220} k={0} from={1250} at={T.w1 - 522 - (743 - 522) + 220 + 30} />
      <Wisp t={t + 220} k={1} from={1320} at={T.w2 - 522 - (743 - 522) + 220 + 30} />
      <Wisp t={t + 220} k={2} from={-260} at={T.w3 - 522 - (743 - 522) + 220 + 30} />
      {Array.from({ length: 6 }, (_, k) => {
        const r = 150 + k * 130 + ((t * 1.6) % 130);
        return <circle key={k} cx={540} cy={1450} r={r} fill="none" stroke={C.yelL} strokeWidth={4} opacity={Math.max(0, 0.4 - r / 1100)} />;
      })}
      <Motes t={t} x0={150} y0={800} w={800} h={1000} n={20} />
    </g>
  );
};

// the key frames of the dua scene (nominal): Arabic phrases, tarjuma phrases, wisps dissolving
const T = {
  ar1: L["s2-dua#0"] + 8,
  ar2: L["s2-dua#0"] + 78,
  ar3: L["s2-dua#0"] + 142,
  tj1: L["s2-dua#1"] + 40,
  tj2: L["s2-dua#1"] + 112,
  tj3: L["s2-dua#1"] + 190,
  w1: L["s2-dua#1"] + 122,
  w2: L["s2-dua#1"] + 156,
  w3: L["s2-dua#1"] + 205,
};

// ---------------------------------------------------------------- scene 3: a new place (1008-1279)
const Dusk: React.FC<{ t: number; id: string }> = ({ t, id }) => (
  <g>
    <linearGradient id={`${id}-s`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor="#16236a" />
      <stop offset="0.7" stopColor="#d4625c" />
      <stop offset="1" stopColor="#f5c64f" />
    </linearGradient>
    <rect x={-800} y={-600} width={2680} height={2100} fill={`url(#${id}-s)`} />
    <Stars t={t} n={30} h={650} />
    <Moon x={880} y={380} r={52} />
    <path d="M-300 1360 C0 1260 250 1330 520 1290 C800 1250 1000 1340 1500 1280 L1500 1500 L-300 1500 Z" fill="#5a3a2c" stroke={C.ink} strokeWidth={6} />
    <rect x={-800} y={1480} width={2680} height={1200} fill="#c0766a" stroke={C.ink} strokeWidth={7} />
    <rect x={-800} y={1680} width={2680} height={1200} fill="#9b4f4d" opacity={0.5} />
  </g>
);

const s3A = (t: number, len: number) => {
  const p = t / len;
  const x = -120 + 780 * io(p);
  return (
    <g transform={cam(440 + 140 * p, 1300, 1.0 + 0.1 * p, t, 3, -0.8 + 1.2 * p)}>
      <Dusk t={t} id="s3a" />
      <g transform="translate(560 120) scale(0.78)">
        <Hut open={0} t={t} seed={44} />
      </g>
      <Shadow x={x} y={1690} w={200} />
      <Pl x={x} feet={1690} s={0.95} pick={NAUJ}>
        <ManSide t={t} look={NAUJ.look} walk={1} />
      </Pl>
      <Motes t={t} x0={0} y0={900} w={1080} h={700} n={10} color={C.cream} />
    </g>
  );
};

const s3B = (t: number, len: number) => {
  const p = io(t / len);
  const arms = io(k01(t, 10, 40));
  const ring = k01(t, 40, 100);
  return (
    <g transform={cam(540, 1180 - 30 * p, 1.02 + 0.14 * p, t, 2.5, 1.0 - 1.6 * p)}>
      <Dusk t={t + 30} id="s3b" />
      <g transform="translate(380 190) scale(0.7)">
        <Hut open={io(k01(t, 70, 130))} t={t} seed={44} />
      </g>
      {/* the dome of light that rises over him and the hut */}
      <Glow id="s3b-g" cx={540} cy={1250} r={620 * io(ring)} color={C.yel} o={0.4 * io(ring)} />
      {ring > 0 && ring < 1 && <ellipse cx={540} cy={1280} rx={700 * ring} ry={300 * ring} fill="none" stroke={C.yelL} strokeWidth={5} opacity={1 - ring} />}
      <Shadow x={330} y={1690} w={160} />
      <Pl x={330} feet={1690} s={0.92} pick={NAUJ}>
        <ManFull t={t} kind="folk" look={NAUJ.look} mood={{ eye: 0.1 + 0.15 * (Math.sin(t / 12) > 0.8 ? 1 : 0), brow: 0.2, mouth: 0.1 + 0.1 * Math.max(0, Math.sin(t / 3)), lookX: 0, lookY: 0.2 }} l={{ sh: ARMS.pray.sh * arms + 8, el: ARMS.pray.el * arms, open: 1 }} r={{ sh: ARMS.pray.sh * arms + 8, el: ARMS.pray.el * arms, open: 1 }} />
      </Pl>
      <Motes t={t} x0={100} y0={700} w={900} h={900} n={16} />
    </g>
  );
};

// ---------------------------------------------------------------- scene 4: tonight (1279-end)
const s4A = (t: number, len: number) => {
  const p = io(t / len);
  return (
    <g transform={cam(540, 980 + 30 * p, 1.02 - 0.08 * p, t, 2, -0.8 + 1.0 * p)}>
      <Room t={t + 60} id="s4a" warm={1} />
      <Shadow x={830} y={1560} w={150} />
      <Pl x={830} feet={1560} s={0.95} pick={NANI}>
        <ManFull t={t} kind="folk" look={NANI.look} mood={{ eye: 0.9, brow: 0.1, mouth: 0, lookX: -0.4, lookY: 0.2, smile: 0.5 }} l={ARMS.down} r={ARMS.down} />
      </Pl>
      <MotherChild t={t} x={360} feet={1560} s={0.98} cry={0} calm={1} hand={1} smile={1} />
      <Glow id="s4a-g" cx={430} cy={900} r={520} color={C.yel} o={0.28} />
      <Motes t={t} x0={0} y0={400} w={1080} h={1100} n={14} />
    </g>
  );
};

// ---------------------------------------------------------------- scene table
const scene = (id: keyof typeof R, shots: InkShot[], beats?: (number | null)[], extra = 0): SceneVisual => {
  const [a, b] = R[id] as readonly [number, number];
  const range: [number, number] = [a, b + extra];
  return { nominal: [a, b], beats, render: (f) => <InkShots f={f} id={id} range={range} shots={shots} /> };
};

const visualsScenes: Record<string, SceneVisual> = {
  "s1-maa": scene(
    "s1-maa",
    [
      { at: 0, draw: s1A },
      { at: 104, draw: s1B },
      { at: 188, draw: s1C },
      { at: 340, draw: s1D },
    ],
    [null, L["s1-maa#1"]],
  ),
  "s2-dua": scene("s2-dua", [
    { at: 522, draw: s2A },
    { at: 750, draw: s2B },
  ]),
  "s3-jagah": scene("s3-jagah", [
    { at: 1008, draw: s3A },
    { at: 1108, draw: s3B },
  ]),
  // the last scene keeps drawing under the ending, so its range is extended
  "s4-sawal": scene("s4-sawal", [{ at: 1279, draw: s4A }], undefined, 600),
};

// ---------------------------------------------------------------- overlay: hook, the Arabic dua + tarjuma, end card
const AR = ["أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّةِ", "مِنْ كُلِّ شَيْطَانٍ وَهَامَّةٍ", "وَمِنْ كُلِّ عَيْنٍ لَامَّةٍ"];
const MEAN = {
  ur: ["Allah ke mukammal kalimaat ki panah", "har shaitan se, har zehreeli cheez se", "aur har buri nazar se"],
  en: ["in Allah's perfect words I seek refuge", "from every devil, every poisonous pest", "and from every evil eye"],
};
const ROMAN = ["A'udhu bi kalimatillahit-tammati", "min kulli shaytanin wa hammatin", "wa min kulli aynin lammah"];

const textStyle = (size: number): React.CSSProperties => ({
  fontFamily: "Inter, 'DejaVu Sans', sans-serif",
  fontWeight: 900,
  fontSize: size,
  color: C.yel,
  textAlign: "center",
  WebkitTextStroke: `${Math.round(size / 9)}px ${C.ink}`,
  paintOrder: "stroke fill",
  textShadow: "0 8px 18px rgba(0,0,0,0.45)",
});

const END_CARD = L["s4-sawal#0"] + 88;
const DUA_A = R["s2-dua"][0] + 6;
const DUA_B = R["s2-dua"][1] - 4;

const Phrase: React.FC<{ f: number; at: number; ar: string; roman: string; mean: string; y: number; show: number }> = ({ f, at, ar, roman, mean, y, show }) => {
  const k = outE(k01(f, at, at + 18));
  const m = outE(k01(f, show, show + 16));
  const glow = 0.55 + 0.25 * Math.sin(f / 9);
  if (k <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, textAlign: "center", opacity: k, transform: `translateY(${(1 - k) * 22}px)` }}>
      <div style={{ fontFamily: "AmiriQuran, 'DejaVu Sans', serif", fontSize: 80, lineHeight: 1.2, direction: "rtl", color: "#ffe6a0", textShadow: `0 0 ${24 * glow}px rgba(245,198,79,${glow}), 0 4px 10px rgba(0,0,0,0.5)` }}>{ar}</div>
      <div style={{ fontFamily: "Inter, 'DejaVu Sans', sans-serif", fontWeight: 600, fontSize: 28, color: C.cream, opacity: 0.8, marginTop: 12, letterSpacing: 0.5 }}>{roman}</div>
      <div style={{ fontFamily: "Inter, 'DejaVu Sans', sans-serif", fontWeight: 800, fontSize: 40, color: C.yelL, marginTop: 8, opacity: m, transform: `translateY(${(1 - m) * 10}px)`, textShadow: `0 2px 8px ${C.ink}` }}>{mean}</div>
    </div>
  );
};

const Overlay: React.FC<{ f: number; lang: "ur" | "en" }> = ({ f, lang }) => {
  useAmiriQuran();
  const hook = f < 80 ? Math.min(1, f / 8) * (1 - k01(f, 66, 80)) : 0;
  return (
    <AbsoluteFill>
      <InkGrain f={f} />
      {hook > 0 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 330, opacity: hook }}>
          <div style={{ ...textStyle(76), lineHeight: 1.12, maxWidth: 940 }}>{tr(lang, { ur: "Bachcha ruwansa…\nkya nazar lag gayi?", en: "A child crying…\nthe evil eye?" })}</div>
        </AbsoluteFill>
      )}
      {f >= DUA_A && f < DUA_B && (
        <AbsoluteFill style={{ opacity: Math.min(1, (f - DUA_A) / 10) * (1 - k01(f, DUA_B - 14, DUA_B)) }}>
          {AR.map((a, i) => (
            <Phrase key={i} f={f} at={[T.ar1, T.ar2, T.ar3][i]} ar={a} roman={ROMAN[i]} mean={MEAN[lang][i]} y={[170, 385, 600][i]} show={[T.tj1, T.tj2, T.tj3][i]} />
          ))}
        </AbsoluteFill>
      )}
      {f >= END_CARD && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 170, opacity: Math.min(1, (f - END_CARD) / 10) }}>
          <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 32, color: C.cream, marginBottom: 18, textShadow: `0 2px 6px ${C.ink}` }}>Sahih al-Bukhari 3371</div>
          <div style={{ ...textStyle(92), maxWidth: 900, lineHeight: 1.1 }}>{tr(lang, { ur: "Dua baap se beton tak.", en: "A dua, parent to child." })}</div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- sounds (nominal frames)
const s = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const g = (file: string, at: number, volume: number) => ({ file: `sfx/${file}`, at, volume });

export const nazarSeHifazatVisuals: FilmVisuals = {
  scenes: visualsScenes,
  // the overlay draws the Arabic + its meaning itself: the word captions step aside there
  noCaptions: (f) => f >= DUA_A && f < DUA_B,
  sfx: [
    s("crickets.mp3", 0, 0.25, 1008),
    s("baby-cry.mp3", 6, 0.32, 150),
    s("breath-sigh.mp3", 150, 0.3),
    s("magic-shimmer.mp3", 232, 0.4),
    s("magic-shimmer.mp3", 282, 0.4),
    s("heartbeat-slow.mp3", 360, 0.3, 522),
    s("magic-shimmer.mp3", T.ar1, 0.35),
    s("breeze.mp3", 540, 0.25, 1008),
    s("magic-shimmer.mp3", T.w1, 0.4),
    s("magic-shimmer.mp3", T.w3, 0.45),
    s("step-sand.mp3", 1010, 0.35, 1100),
    s("breeze.mp3", 1010, 0.25, 1279),
    s("magic-shimmer.mp3", 1150, 0.4),
    s("crickets.mp3", 1279, 0.2, 1400),
    g("chime.wav", END_CARD, 0.45),
  ],
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
};
