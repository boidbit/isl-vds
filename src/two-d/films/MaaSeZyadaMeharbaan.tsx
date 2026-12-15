// Maa se zyada meharbaan (Sahih al-Bukhari 5999): khamosh film (no narrator, no TTS) in Mughal-Persian miniature look
// (library/Miniature.tsx). One scene, nine shots joined by soft dissolves; every shot has its own camera move.
// Story is told with text cards (Cartouche) and real sounds only. Nominal frames = real frames (30 fps, no voice).
// Shots: 1 wide high (she runs, searching) / 2 medium (first baby) / 3 pan (two more children) / 4 macro hands /
//        5 face close-up (she hears her child) / 6 low follow (she runs) / 7 replay of shot 1 (the camp, calm) /
//        8 embrace close-up (cards: the Prophet's question) / 9 golden wide (his answer, end line, signature question).
// Islamic rules: Rasoolullah (SAW), Umar (RA) and the Sahaba are never drawn (cards only, no figure, shadow or hand);
// no fire in any picture (it is only in the card text); no nursing shown (shawl hug only); no chains, no whip.
// Tasawwur (told in the description): she runs through the camp, hears her own child's cry and finds him; the Arabic
// matn only says she took each child she found and nursed it.

import React from "react";
import { AbsoluteFill } from "remotion";
import { kf } from "../kit";
import type { FilmVisuals, SceneVisual } from "../film/types";
import { tr } from "../film/types";
import {
  Cartouche,
  clamp01,
  io,
  lerp,
  M,
  MBaby,
  MBorder,
  MCloud,
  MDefs,
  MDust,
  MGrain,
  MHead,
  MHills,
  MKidFace,
  MMotes,
  Mom,
  MOM0,
  momChest,
  MPalm,
  MRug,
  MSeated,
  MSky,
  MTent,
  MToddler,
  MTuft,
  MRibbon,
  outE,
  rnd,
  type MomPose,
} from "../library/Miniature";

const N = (s: number) => Math.round(s * 30);
// shot starts (frames)
const A = [0, 105, 240, 360, 480, 630, 780, 900, 1116];
const END = 1365;

// ------------------------------------------------------------------ the world
const FRAME0 = { cx: 920, cy: 1030, z: 1.0 }; // the opening wide shot; shot 7 ends on exactly this frame (the replay)
const Yof = (r: number, hz: number) => hz + (1920 - hz) * r;
const Sof = (r: number) => 0.4 + 0.8 * r;
const ROWS = [0.1, 0.22, 0.36, 0.52, 0.7, 0.9];
const COUNTS = [24, 21, 18, 15, 12, 10];
const B1 = { x: 760, r: 0.7 }; // first crying baby
const C2 = { x: 1000, r: 0.52 }; // second child
const C3 = { x: 1190, r: 0.36 }; // third child
const BOY = { x: 1300, r: 0.7 }; // her own child
const KEEP = [B1, C2, C3, BOY];
const SZ = 1.2; // seated captives are drawn a little larger than the row scale

type Cap = { x: number; r: number; seed: number; baby: boolean; child: boolean; face: 1 | -1 };
const CAPS: Cap[] = ROWS.flatMap((r, ri) =>
  Array.from({ length: COUNTS[ri] }, (_, i) => ({
    x: 130 + (2340 / COUNTS[ri]) * (i + 0.5) + (rnd(ri * 31 + i) - 0.5) * 50,
    r,
    seed: ri * 41 + i + 3,
    baby: rnd(ri * 17 + i + 1) > 0.72,
    child: rnd(ri * 13 + i + 9) > 0.8,
    face: (rnd(ri * 7 + i + 5) > 0.5 ? 1 : -1) as 1 | -1,
  })).filter((c) => !KEEP.some((k) => k.r === c.r && Math.abs(k.x - c.x) < 230 * Sof(c.r))),
);

const TENTS: [string, "dia" | "stripe" | "dots"][] = [
  [M.vermil, "dia"],
  [M.lapis, "stripe"],
  [M.mal, "dots"],
  [M.saffron, "dia"],
  [M.madder, "stripe"],
  [M.terra, "dots"],
];

const Layer: React.FC<{ cx: number; cy: number; p: number; children: React.ReactNode }> = ({ cx, cy, p, children }) => (
  <g transform={`translate(${(cx - 1000) * (1 - p)} ${(cy - 960) * (1 - p)})`}>{children}</g>
);

type Actor = { r: number; node: React.ReactNode };
/**
 * The camp, seen through a camera (cx, cy, z). hz = horizon height (560 = high bird's-eye view, 1000 = low view).
 * Actors are drawn between the tiers of seated captives by depth r. Layers move at different speeds (parallax).
 */
const World: React.FC<{ f: number; cx: number; cy: number; z: number; hz: number; warm?: number; actors?: Actor[]; fg?: boolean; blurFg?: boolean }> = ({ f, cx, cy, z, hz, warm = 0, actors = [], fg = true }) => {
  const vis = (x: number, pad: number) => Math.abs(540 + z * (x - cx) - 540) < 540 + pad * z;
  const g0 = (hz + 130 - hz) / (1920 - hz); // ground line as a depth value
  const bands = [g0, ...ROWS.slice(0, -1).map((r, i) => (r + ROWS[i + 1]) / 2), 1.02];
  const items: { r: number; node: React.ReactNode }[] = [
    ...CAPS.filter((c) => vis(c.x, 120)).map((c) => ({
      r: c.r,
      node: (
        <g key={`c${c.seed}`}>
          {c.seed % 3 === 0 && <MRug x={c.x} y={Yof(c.r, hz) - 6 * Sof(c.r)} s={Sof(c.r) * 0.95 * SZ} seed={c.seed} />}
          <MSeated x={c.x} y={Yof(c.r, hz)} s={Sof(c.r) * SZ} seed={c.seed} t={f} baby={c.baby} child={c.child} face={c.face} />
        </g>
      ),
    })),
    ...actors.map((a, i) => ({ r: a.r, node: <g key={`a${i}`}>{a.node}</g> })),
  ].sort((a, b) => a.r - b.r);
  return (
    <g transform={`translate(540 960) scale(${z}) translate(${-cx} ${-cy})`}>
      <Layer cx={cx} cy={cy} p={0.35}>
        <MSky horizon={hz} t={f} warm={warm} x0={-1400} x1={3800} />
        {warm > 0 && (
          <g transform={`translate(1080 ${hz - 70})`}>
            {Array.from({ length: 28 }, (_, i) => (
              <path key={`l${i}`} d={`M-16 -150 L0 ${i % 2 ? -560 : -760} L16 -150Z`} fill="#fff0b0" opacity={0.3 * warm} transform={`rotate(${(i - 7) * 12 + Math.sin(f / 80 + i) * 1.5})`} />
            ))}
            <circle r={230} fill="#fff1b8" opacity={0.5 * warm} />
            {Array.from({ length: 16 }, (_, i) => (
              <path key={i} d="M-10 -128 L0 -196 L10 -128Z" fill={M.goldL} stroke={M.goldD} strokeWidth={1.4} opacity={warm} transform={`rotate(${i * 22.5 + f / 20})`} />
            ))}
            <circle r={104} fill={M.goldL} stroke={M.goldD} strokeWidth={3} opacity={warm} />
            <circle r={78} fill="#fff4c2" opacity={0.8 * warm} />
          </g>
        )}
      </Layer>
      <Layer cx={cx} cy={cy} p={0.55}>
        <MHills y={hz + 20} x0={-1400} x1={3800} />
      </Layer>
      <Layer cx={cx} cy={cy} p={0.8}>
        {Array.from({ length: 11 }, (_, i) => {
          const x = -380 + i * 400 + rnd(i) * 80;
          if (!vis(x, 300)) return null;
          const [col, pat] = TENTS[i % TENTS.length];
          return i % 3 === 2 ? (
            <MPalm key={i} x={x} y={hz + 130} s={0.7 + rnd(i + 2) * 0.25} t={f} seed={i} />
          ) : (
            <MTent key={i} x={x} y={hz + 140} w={190 + rnd(i + 5) * 60} h={130 + rnd(i + 3) * 40} color={col} pat={pat} />
          );
        })}
      </Layer>
      <rect x={-1400} y={hz + 130} width={5200} height={2000} fill={M.sand} />
      {bands.slice(0, -1).map((b, i) => (
        <rect key={i} x={-1400} y={Yof(b, hz)} width={5200} height={Yof(bands[i + 1], hz) - Yof(b, hz)} fill={i % 2 ? "#e9c892" : M.sand} />
      ))}
      <path d={`M-1400 ${hz + 130} H3800`} stroke={M.ink} strokeWidth={3} />
      {ROWS.map((r, i) => (
        <path key={i} d={`M-1400 ${Yof(r, hz) + 10 * Sof(r)} H3800`} stroke={M.sandD} strokeWidth={2} opacity={0.6} />
      ))}
      {Array.from({ length: 34 }, (_, i) => {
        const x = -200 + i * 90 + rnd(i) * 60;
        const r = 0.05 + rnd(i + 8) * 0.95;
        return vis(x, 80) ? <ellipse key={i} cx={x} cy={Yof(r, hz) + 6} rx={7 + rnd(i + 3) * 9} ry={3 + rnd(i + 4) * 3} fill={M.sandD} opacity={0.7} /> : null;
      })}
      {items.map((it) => it.node)}
      {fg && (
        <Layer cx={cx} cy={cy} p={1.3}>
          {Array.from({ length: 8 }, (_, i) => {
            const x = -100 + i * 420 + rnd(i + 11) * 120;
            return vis(x * 1.3 - 300 * 0.3, 160) ? <MTuft key={i} x={x} y={Yof(1, hz) + 10} s={1.5 + rnd(i) * 0.6} seed={i} t={f} /> : null;
          })}
        </Layer>
      )}
      {warm > 0 && <rect x={-1400} y={-700} width={5200} height={3600} fill={M.saffron} opacity={0.3 * warm} style={{ mixBlendMode: "multiply" }} />}
    </g>
  );
};

// ------------------------------------------------------------------ poses
const P = (o: Partial<MomPose>): MomPose => ({ ...MOM0, ...o });
const mom = (f: number, o: Partial<MomPose>, t: number) => <Mom p={P({ phase: f * 0.55, ...o })} t={t} />;
const sw = (phase: number) => Math.sin(phase);
const runArms = (phase: number) => ({ armN: [38 + 38 * sw(phase), 70] as [number, number], armF: [38 - 38 * sw(phase), 70] as [number, number] });

// ------------------------------------------------------------------ shot 1: she runs, searching (wide, high)
const Shot1: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const u = clamp01(t / 105);
  const r = lerp(0.86, 0.76, io(u));
  const x = lerp(640, 830, u);
  const ph = f * 0.55;
  const look = Math.sin(t / 7) * 0.9;
  const pose = P({
    x,
    y: Yof(r, 560),
    s: Sof(r) * 1.12,
    lean: 7,
    run: 1,
    phase: ph,
    tilt: 3 * sw(t / 7),
    look,
    ...runArms(ph),
    expr: { turn: 0.55 * Math.sign(look || 1), eye: 1.2, brow: -1, mo: 0.3 },
  });
  const cx = kf(t, [[0, FRAME0.cx], [105, 1000]]);
  const cy = kf(t, [[0, FRAME0.cy], [105, 1010]]);
  const z = kf(t, [[0, FRAME0.z], [105, 1.14]], (x) => x);
  return (
    <World
      f={f}
      cx={cx}
      cy={cy}
      z={z}
      hz={560}
      actors={[
        { r: 0.7, node: <MBaby x={B1.x} y={Yof(B1.r, 560) - 18} s={0.7} mood="cry" t={f} wrap={M.rose} /> },
        { r: BOY.r, node: <MToddler x={BOY.x} y={Yof(BOY.r, 560)} s={Sof(BOY.r) * 1.15} face={-1} mood="cry" t={f} sit={1} robe={M.saffron} cap={M.vermil} /> },
        { r: r, node: <g><MDust x={x - 20} y={Yof(r, 560)} t={f} s={Sof(r)} /><Mom p={pose} t={f} /></g> },
      ]}
    />
  );
};

// ------------------------------------------------------------------ shot 2: the first baby (medium)
const Shot2: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const ph = f * 0.55;
  const run = kf(t, [[0, 1], [26, 0]]);
  const x = kf(t, [[0, 500], [30, 690]]);
  const crouch = kf(t, [[0, 0], [28, 0], [52, 1], [86, 1], [112, 0.5], [135, 0.45]]);
  const aN = kf(t, [[0, 40], [28, 30], [55, 56], [76, 48], [96, 36]]);
  const aE = kf(t, [[0, 70], [28, 44], [55, 22], [76, 60], [96, 100]]);
  const carry = kf(t, [[78, 0], [90, 1]]);
  const mood = t < 88 ? "cry" : "calm";
  const relief = clamp01((t - 90) / 20);
  const pose = P({
    x,
    y: Yof(0.7, 560),
    s: Sof(0.7),
    lean: kf(t, [[0, 6], [26, -3], [50, 5], [110, 3]]),
    crouch,
    run: run * (1 - clamp01((t - 20) / 8)),
    phase: ph,
    tilt: kf(t, [[0, 4], [40, 20], [90, 8], [135, 14]]),
    look: kf(t, [[0, 0.4], [40, -0.2], [100, 0]]),
    armN: [aN + 10 * run * sw(ph), aE],
    armF: [aN - 8 - 10 * run * sw(ph), aE + 6],
    carry,
    kid: mood,
    expr: { turn: 0.35, eye: kf(t, [[0, 1.15], [60, 1], [96, 0.7], [135, 0.3]]), brow: kf(t, [[0, -1], [80, -0.6], [110, 0.4]]), smile: relief * 0.8, mo: t < 88 ? 0.25 : 0, tear: relief > 0 ? clamp01((t - 100) / 35) : 0 },
  });
  const ground = { x: B1.x, y: Yof(B1.r, 560) - 18 };
  const ch = momChest(pose);
  const k = io((t - 58) / 24);
  const bx = lerp(ground.x, ch.x, k);
  const by = lerp(ground.y, ch.y, k) - Math.sin(Math.PI * k) * 34;
  const cx = kf(t, [[0, 700], [135, 760]]);
  const cy = kf(t, [[0, 1400], [135, 1370]]);
  const z = kf(t, [[0, 2.05], [135, 2.5]], (x) => x);
  return (
    <World
      f={f}
      cx={cx}
      cy={cy}
      z={z}
      hz={560}
      actors={[
        ...(t < 88 ? [{ r: 0.7, node: <MBaby x={bx} y={by} s={0.7 + 0.2 * k} rot={-14 * k} mood="cry" t={f} wrap={M.rose} /> }] : []),
        { r: 0.7, node: <g><MDust x={x - 10} y={Yof(0.7, 560)} t={f} s={Sof(0.7)} amount={run} /><Mom p={pose} t={f} /></g> },
      ]}
    />
  );
};

// ------------------------------------------------------------------ shot 3: two more children (pan)
const Shot3: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const ph = f * 0.5;
  const stage = t < 56 ? 0 : 1;
  const x = kf(t, [[0, 1000], [56, 1000], [104, 1150], [120, 1150]]);
  const r = kf(t, [[0, C2.r], [56, C2.r], [104, C3.r], [120, C3.r]]);
  const moving = clamp01(1 - Math.abs(t - 80) / 26);
  const crouch = kf(t, [[0, 0.6], [30, 0.5], [50, 0.2], [62, 0], [100, 0], [114, 0.8]]);
  const carry = kf(t, [[0, 1], [40, 1], [54, 0]]);
  const pose = P({
    x,
    y: Yof(r, 560),
    s: Sof(r),
    lean: 4 + 6 * moving,
    crouch,
    run: moving * 0.9,
    phase: ph,
    tilt: kf(t, [[0, 16], [56, 6], [80, 0], [118, 22]]),
    armN: t < 54 ? [36, 100] : moving > 0.1 ? [38 + 38 * sw(ph), 70] : [kf(t, [[104, 20], [118, 70]]), 40],
    armF: t < 54 ? [28, 96] : moving > 0.1 ? [38 - 38 * sw(ph), 70] : [kf(t, [[104, 20], [118, 60]]), 40],
    carry,
    kid: "calm",
    expr: { turn: 0.4, eye: kf(t, [[0, 0.3], [56, 0.8], [90, 1.1]]), brow: kf(t, [[0, 0.3], [90, -0.8]]), smile: kf(t, [[0, 0.7], [56, 0.1]]), tear: kf(t, [[0, 0.5], [30, 1]]) * (t < 40 ? 1 : 0) },
  });
  const cx = kf(t, [[0, 960], [60, 1030], [120, 1190]]);
  const cy = kf(t, [[0, 1290], [60, 1250], [120, 1100]]);
  const z = kf(t, [[0, 1.8], [120, 1.7]], (v) => v);
  return (
    <World
      f={f}
      cx={cx}
      cy={cy}
      z={z}
      hz={560}
      actors={[
        { r: C2.r + 0.01, node: stage === 1 || carry < 0.3 ? <MBaby x={C2.x + 70} y={Yof(C2.r, 560) - 10} s={0.55} mood="sleep" t={f} wrap={M.cream} /> : null },
        { r: C3.r + 0.01, node: <MBaby x={C3.x + 40} y={Yof(C3.r, 560) - 10} s={0.5} mood="cry" t={f} wrap={M.sage} /> },
        { r: BOY.r, node: <MToddler x={BOY.x} y={Yof(BOY.r, 560)} s={Sof(BOY.r) * 1.15} face={-1} mood="cry" t={f} sit={1} robe={M.saffron} cap={M.vermil} /> },
        { r, node: <g><MDust x={x - 10} y={Yof(r, 560)} t={f} s={Sof(r)} amount={moving} /><Mom p={pose} t={f} /></g> },
      ]}
    />
  );
};

// ------------------------------------------------------------------ shot 4: macro: a tiny fist on her finger
const Finger: React.FC<{ x1: number; y1: number; x2: number; y2: number; w: number; fill?: string }> = ({ x1, y1, x2, y2, w, fill = M.skin }) => (
  <g>
    <path d={`M${x1} ${y1} L${x2} ${y2}`} stroke={M.ink} strokeWidth={w + 8} strokeLinecap="round" />
    <path d={`M${x1} ${y1} L${x2} ${y2}`} stroke={fill} strokeWidth={w} strokeLinecap="round" />
  </g>
);
const Hands: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const z = kf(t, [[0, 1.0], [120, 1.2]], (v) => v);
  const rot = kf(t, [[0, -4], [120, 1]], (v) => v);
  const tear = clamp01((t - 20) / 72);
  const sq = 1 + 0.025 * Math.sin(t / 6);
  return (
    <g>
      <rect width={1080} height={1920} fill={M.madder} />
      <rect width={1080} height={1920} fill="url(#mn-dots)" opacity={0.7} />
      <path d="M0 1500 C300 1400 700 1620 1080 1480 V1920 H0Z" fill={M.madderD} opacity={0.5} />
      <MMotes t={f} n={20} />
      <g transform={`translate(540 940) rotate(${rot}) scale(${z}) translate(-540 -940)`}>
        {/* the baby's swaddled sleeve: wide at the bundle, narrow at a gold cuff, folds, the fist comes out of it */}
        <path d="M-30 568 C20 470 90 420 140 436 C230 560 310 700 372 800 C350 836 320 858 296 858 C200 760 90 660 -30 568Z" fill={M.cream} stroke={M.ink} strokeWidth={5} strokeLinejoin="round" />
        <path d="M-30 568 C20 470 90 420 140 436 C230 560 310 700 372 800 C350 836 320 858 296 858 C200 760 90 660 -30 568Z" fill="url(#mn-stripe)" opacity={0.55} />
        <path d="M70 520 C130 590 190 650 250 740 M30 560 C100 620 170 690 232 770" stroke={M.skinD} strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.7} />
        <path d="M262 826 L346 746" stroke={M.ink} strokeWidth={34} strokeLinecap="round" />
        <path d="M262 826 L346 746" stroke={M.goldL} strokeWidth={24} strokeLinecap="round" />
        <path d="M270 818 L338 754" stroke={M.madder} strokeWidth={5} strokeDasharray="8 10" strokeLinecap="round" />
        <path d="M1180 730 L1180 1160 L812 1116 C780 1010 780 880 812 768Z" fill={M.lapis} stroke={M.ink} strokeWidth={5} />
        <path d="M1180 730 L1180 1160 L812 1116 C780 1010 780 880 812 768Z" fill="url(#mn-dots)" opacity={0.6} />
        <path d="M812 768 C780 880 780 1010 812 1116" stroke={M.goldL} strokeWidth={28} fill="none" />
        <path d="M812 768 C780 880 780 1010 812 1116" stroke={M.madder} strokeWidth={9} strokeDasharray="12 14" fill="none" />
        <path d="M834 804 C764 782 692 812 666 872 L654 1052 C672 1114 772 1132 834 1110Z" fill={M.skin} stroke={M.ink} strokeWidth={5} strokeLinejoin="round" />
        <Finger x1={690} y1={878} x2={396} y2={886} w={68} />
        <Finger x1={676} y1={952} x2={480} y2={996} w={64} fill={M.skinD} />
        <Finger x1={676} y1={1020} x2={508} y2={1076} w={60} fill={M.skinD} />
        <Finger x1={680} y1={1084} x2={548} y2={1134} w={52} fill={M.skinD} />
        <Finger x1={722} y1={824} x2={596} y2={770} w={48} />
        <path d="M640 886 q20 -10 40 0 M650 960 q18 -8 36 0 M650 1028 q16 -8 32 0" stroke={M.skinD} strokeWidth={3} fill="none" strokeLinecap="round" />
        <g transform={`translate(376 884) scale(${sq})`}>
          <ellipse rx={98} ry={84} fill={M.skinL} stroke={M.ink} strokeWidth={5} />
          {[-48, -14, 20, 52].map((dy, i) => (
            <path key={i} d={`M${-72 + Math.abs(dy) * 0.12} ${dy} Q${-10} ${dy - 14} ${66 - Math.abs(dy) * 0.12} ${dy + 2}`} fill="none" stroke={M.ink} strokeWidth={3.6} strokeLinecap="round" opacity={0.8} />
          ))}
          <ellipse cx={-70} cy={-52} rx={34} ry={24} fill={M.skinL} stroke={M.ink} strokeWidth={5} transform="rotate(-28 -70 -52)" />
        </g>
        <g transform={`translate(${470} ${300 + tear * 560})`} opacity={clamp01(tear * 6) * (1 - clamp01((tear - 0.93) * 14))}>
          <path d="M0 -34 C26 8 30 34 0 42 C-30 34 -26 8 0 -34Z" fill="#d6edf6" stroke={M.lapisL} strokeWidth={4} />
          <ellipse cx={-8} cy={10} rx={5} ry={9} fill="#fff" opacity={0.8} />
        </g>
      </g>
    </g>
  );
};

// ------------------------------------------------------------------ shot 5: face close-up: one cry out of many
const FaceShot: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const heard = clamp01((t - 66) / 14); // 0 -> she hears it
  const scan = Math.sin(t / 11) * (1 - heard);
  const z = kf(t, [[0, 1.0], [66, 1.06], [150, 1.28]], (v) => v);
  return (
    <g>
      <rect width={1080} height={1920} fill="#edc977" />
      <rect y={1000} width={1080} height={920} fill="#e2b862" />
      <g filter="url(#mn-soft)" opacity={0.75}>
        <MTent x={170 - t * 0.3} y={1180} w={250} h={190} color={M.vermil} />
        <MTent x={880 + t * 0.2} y={1230} w={230} h={170} color={M.lapis} pat="stripe" />
        <MPalm x={540} y={1300} s={1.1} t={f} seed={3} />
        <MCloud x={120} y={340} s={1.4} t={f} />
        <MCloud x={700} y={520} s={1.1} t={f} />
      </g>
      <MMotes t={f} n={30} />
      <g transform={`translate(${540 + scan * -14 + heard * 22} ${960 + 20 - heard * 14}) scale(${z})`}>
        <path d="M-420 1100 C-330 760 -190 600 -40 590 L120 590 C300 600 420 780 480 1100Z" fill={M.lapis} stroke={M.ink} strokeWidth={5} />
        <path d="M-420 1100 C-330 760 -190 600 -40 590 L120 590 C300 600 420 780 480 1100Z" fill="url(#mn-dots)" opacity={0.5} />
        <path d="M-150 640 Q40 760 200 640" fill="none" stroke={M.goldL} strokeWidth={14} />
        <MHead
          size={4.3}
          tilt={kf(t, [[0, 6], [60, 9], [80, 0], [150, -3]])}
          scarf={M.madder}
          turn={0.35 - 0.45 * scan + 0.55 * heard}
          look={scan * 1.0 + heard * 1.0}
          eye={kf(t, [[0, 0.9], [60, 1.0], [74, 1.45], [150, 1.45]])}
          brow={kf(t, [[0, -0.9], [60, -0.7], [74, 1.0], [150, 0.6]])}
          mo={kf(t, [[0, 0.1], [70, 0.1], [84, 0.5], [150, 0.5]])}
          smile={0}
          tear={kf(t, [[0, 0.1], [40, 0.6], [60, 0.9]])}
        />
      </g>
    </g>
  );
};

// ------------------------------------------------------------------ shot 6: low follow, she runs to her child
const Shot6: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const hz = 1000;
  const r = 0.7;
  const x = kf(t, [[0, 820], [112, 1235], [150, 1245]], (v) => v);
  const run = kf(t, [[0, 1], [108, 1], [134, 0.1]]);
  const ph = f * 0.58;
  const near = clamp01((t - 118) / 20);
  const crouch = kf(t, [[0, 0], [116, 0], [150, 0.75]]);
  const stand = clamp01((t - 66) / 14);
  const reach = clamp01((t - 78) / 22);
  const pose = P({
    x,
    y: Yof(r, hz),
    s: Sof(r),
    lean: lerp(10, -3, near),
    crouch,
    run,
    phase: ph,
    tilt: 0,
    look: 0.9,
    armN: near > 0.05 ? [lerp(38, 110, near), lerp(70, 40, near)] : [38 + 38 * sw(ph), 70],
    armF: near > 0.05 ? [lerp(38, 105, near), lerp(70, 40, near)] : [38 - 38 * sw(ph), 70],
    expr: { turn: 0.6, eye: 1.3, brow: 0.4 + 0.5 * near, mo: 0.35, smile: near, look: 1 },
  });
  const cx = kf(t, [[0, 960], [112, 1290], [150, 1350]], (v) => v);
  const z = kf(t, [[0, 1.55], [150, 1.9]], (v) => v);
  return (
    <World
      f={f}
      cx={cx}
      cy={kf(t, [[0, 1290], [150, 1400]], (v) => v)}
      z={z}
      hz={hz}
      actors={[
        { r: BOY.r, node: <MToddler x={BOY.x} y={Yof(BOY.r, hz)} s={Sof(BOY.r) * 1.15} face={-1} mood={reach > 0.1 ? "joy" : "cry"} t={f} sit={1 - stand} reach={reach} robe={M.saffron} cap={M.vermil} /> },
        { r, node: <g><MDust x={x - 10} y={Yof(r, hz)} t={f} s={Sof(r)} amount={run} /><Mom p={pose} t={f} /></g> },
        { r: 0.97, node: <g opacity={0.9} filter="url(#mn-soft)"><MSeated x={x - 520} y={Yof(0.97, hz)} s={1.3} seed={91} t={f} baby /><MSeated x={x + 340} y={Yof(0.97, hz)} s={1.35} seed={95} t={f} face={-1} /></g> },
      ]}
    />
  );
};

// ------------------------------------------------------------------ shot 7 + 9: the wide camp again (replay), now calm
const Hug: React.FC<{ f: number; t: number }> = ({ f, t }) => {
  const hz = 560;
  const sway = Math.sin(t / 40) * 1.5;
  const pose = P({ x: BOY.x - 60, y: Yof(BOY.r, hz), s: Sof(BOY.r), crouch: 1, lean: 2 + sway, tilt: 20, armN: [72, 84], armF: [62, 80], expr: { turn: 0.5, eye: 0, smile: 0.8 } });
  return (
    <Mom
      p={pose}
      t={f}
      holdKid={<MToddler x={72} y={0} s={1.12} face={-1} mood="joy" t={f} reach={1} robe={M.saffron} cap={M.vermil} />}
    />
  );
};

const Shot7: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const k = io(t / 120);
  const cx = lerp(1300, FRAME0.cx, k);
  const cy = lerp(1330, FRAME0.cy, k);
  const z = lerp(2.3, FRAME0.z, k);
  return <World f={f} cx={cx} cy={cy} z={z} hz={560} actors={[{ r: BOY.r, node: <Hug f={f} t={t} /> }]} />;
};

const Shot9: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const cx = kf(t, [[0, 1250], [230, 1010]], (v) => v);
  const cy = kf(t, [[0, 1340], [230, 950]], (v) => v);
  const z = kf(t, [[0, 1.5], [230, 1.0]], (v) => v);
  const warm = kf(t, [[0, 0.6], [50, 1]]);
  return (
    <g>
      <World f={f} cx={cx} cy={cy} z={z} hz={560} warm={warm} actors={[{ r: BOY.r, node: <Hug f={f} t={t} /> }]} />
      {[0, 1, 2, 3, 4].map((i) => {
        const bx = ((f * (1.4 + rnd(i) * 0.8) + i * 260) % 1400) - 160;
        const by = 190 + i * 56 + Math.sin(f / 18 + i) * 14;
        const wing = Math.sin(f / 4 + i) * 7;
        return (
          <path key={i} d={`M${bx - 20} ${by + wing} Q${bx} ${by - 12} ${bx + 20} ${by + wing}`} fill="none" stroke={M.ink} strokeWidth={3.2} strokeLinecap="round" opacity={0.7 * clamp01(t / 40)} />
        );
      })}
    </g>
  );
};

// ------------------------------------------------------------------ shot 8: the embrace
const Embrace: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  const z = kf(t, [[0, 1.0], [216, 1.14]], (v) => v);
  const breathe = Math.sin(t / 26) * 4;
  return (
    <g>
      <rect width={1080} height={1920} fill="#eec36e" />
      <rect width={1080} height={1920} fill="url(#mn-dia)" opacity={0.18} />
      <circle cx={540} cy={960} r={560} fill="#fff1c0" opacity={0.55} filter="url(#mn-soft)" />
      <MMotes t={f} n={34} />
      <g transform={`translate(540 960) scale(${z}) translate(-540 -960)`}>
        <g transform={`translate(0 ${breathe})`}>
          <path d="M60 1760 C80 1360 200 1160 340 1110 L760 1110 C900 1160 1020 1360 1040 1760Z" fill={M.lapis} stroke={M.ink} strokeWidth={5} />
          <path d="M60 1760 C80 1360 200 1160 340 1110 L760 1110 C900 1160 1020 1360 1040 1760Z" fill="url(#mn-dots)" opacity={0.5} />
          <path d="M310 1130 Q540 1260 770 1130" fill="none" stroke={M.goldL} strokeWidth={14} />
          <path d="M330 1180 C440 1270 640 1270 760 1170" fill="none" stroke={M.madder} strokeWidth={8} strokeDasharray="12 12" />
          <g transform="translate(700 1290)">
            <path d="M-120 480 C-130 220 -80 60 0 40 C80 60 130 220 120 480Z" fill={M.saffron} stroke={M.ink} strokeWidth={4.5} />
            <path d="M-120 480 C-130 220 -80 60 0 40 C80 60 130 220 120 480Z" fill="url(#mn-dots)" opacity={0.6} />
          </g>
          <g transform={`translate(400 ${850 + 0}) rotate(-9)`}>
            <MHead size={2.55} scarf={M.madder} turn={0.2} eye={0} smile={0.9} tilt={0} tear={((t / 140) % 1) * 0.9} />
          </g>
          <g transform={`translate(692 ${1010 + Math.sin(t / 20) * 3}) rotate(8)`}>
            <g transform="scale(3.3)">
              <MKidFace mood="joy" t={f} cap={M.vermil} turn={-0.6} />
            </g>
          </g>
          <path d="M610 1140 C560 1110 520 1060 520 1010" fill="none" stroke={M.ink} strokeWidth={46} strokeLinecap="round" />
          <path d="M610 1140 C560 1110 520 1060 520 1010" fill="none" stroke={M.saffron} strokeWidth={38} strokeLinecap="round" />
          <circle cx={520} cy={992} r={25} fill={M.skinL} stroke={M.ink} strokeWidth={4} />
          <path d="M770 1160 C860 1100 900 1050 872 986" fill="none" stroke={M.ink} strokeWidth={46} strokeLinecap="round" />
          <path d="M770 1160 C860 1100 900 1050 872 986" fill="none" stroke={M.saffron} strokeWidth={38} strokeLinecap="round" />
          <path d="M110 1230 C300 1360 640 1370 940 1210 L1000 1330 C700 1500 300 1500 80 1360Z" fill={M.madder} stroke={M.ink} strokeWidth={5} strokeLinejoin="round" />
          <path d="M110 1230 C300 1360 640 1370 940 1210 L1000 1330 C700 1500 300 1500 80 1360Z" fill="url(#mn-dots)" opacity={0.7} />
          <path d="M110 1230 C300 1360 640 1370 940 1210" fill="none" stroke={M.goldL} strokeWidth={9} />
        </g>
      </g>
    </g>
  );
};

// ------------------------------------------------------------------ shot sequencer (soft dissolves, camera moves per shot)
const DIS = 14;
const SHOTS: { at: number; draw: (t: number, f: number) => React.ReactNode }[] = [
  { at: A[0], draw: (t, f) => <Shot1 t={t} f={f} /> },
  { at: A[1], draw: (t, f) => <Shot2 t={t} f={f} /> },
  { at: A[2], draw: (t, f) => <Shot3 t={t} f={f} /> },
  { at: A[3], draw: (t, f) => <Hands t={t} f={f} /> },
  { at: A[4], draw: (t, f) => <FaceShot t={t} f={f} /> },
  { at: A[5], draw: (t, f) => <Shot6 t={t} f={f} /> },
  { at: A[6], draw: (t, f) => <Shot7 t={t} f={f} /> },
  { at: A[7], draw: (t, f) => <Embrace t={t} f={f} /> },
  { at: A[8], draw: (t, f) => <Shot9 t={t} f={f} /> },
];

const Shots: React.FC<{ f: number }> = ({ f }) => {
  const last = SHOTS.length - 1;
  return (
    <g>
      {SHOTS.map((sh, i) => {
        const s0 = sh.at;
        const s1 = i < last ? SHOTS[i + 1].at : Infinity;
        if (f < s0 - DIS / 2 || f >= s1 + DIS / 2) return null;
        const opacity = i > 0 && f < s0 + DIS / 2 ? io((f - (s0 - DIS / 2)) / DIS) : 1;
        return (
          <g key={i} opacity={opacity}>
            {sh.draw(Math.max(0, f - s0), f)}
          </g>
        );
      })}
    </g>
  );
};

// ------------------------------------------------------------------ the cards (the whole story text)
type Card = { from: number; to: number; ur: { head?: string; text?: string; sub?: string }; en: { head?: string; text?: string; sub?: string }; gold?: boolean };
const CARDS: Card[] = [
  { from: 9, to: 100, ur: { text: "Wo kisi ko dhoondh rahi thi…" }, en: { text: "She was searching for someone…" } },
  { from: 384, to: 470, ur: { text: "Jo bachcha mila, seene se laga liya." }, en: { text: "Every child she found, she held close." } },
  { from: 909, to: 945, ur: { head: "Rasoolullah ﷺ ne poocha:" }, en: { head: "The Prophet ﷺ asked:" } },
  { from: 945, to: 1040, ur: { head: "Rasoolullah ﷺ ne poocha:", text: "Kya ye maa apne bachche ko aag mein daal sakti hai?" }, en: { head: "The Prophet ﷺ asked:", text: "Would this mother throw her child into the fire?" } },
  { from: 1046, to: 1126, ur: { head: "Sahaba ne kaha:", text: "Nahi, jab tak uske bas mein hai." }, en: { head: "They said:", text: "No, not while she has the power to stop it." } },
  { from: 1134, to: 1226, ur: { text: "Allah apne bandon par is maa se zyada meharbaan hai." }, en: { text: "Allah is more merciful to His servants than this mother to her child." }, gold: true },
  { from: 1234, to: 1300, ur: { text: "Maa se zyada meharbaan.", sub: "Sahih al-Bukhari 5999" }, en: { text: "More merciful than a mother.", sub: "Sahih al-Bukhari 5999" }, gold: true },
  { from: 1308, to: 1360, ur: { text: "Aur aap… Rab ki rahmat par kitna yaqeen hai?" }, en: { text: "And you… how much do you trust His mercy?" } },
];

const Overlay: React.FC<{ f: number; lang: "ur" | "en" }> = ({ f, lang }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <MBorder />
    {CARDS.map((c, i) => {
      if (f < c.from - 2 || f > c.to + 12) return null;
      const body = lang === "en" ? c.en : c.ur;
      return <Cartouche key={i} {...body} k={(f - c.from) / 9} out={(f - c.to) / 10} top="8.5%" gold={c.gold} />;
    })}
  </AbsoluteFill>
);

const scene: SceneVisual = {
  nominal: [0, END],
  render: (f) => (
    <g>
      <MDefs />
      <Shots f={f} />
      <MGrain />
    </g>
  ),
};

const s = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/${file}`, at, volume, until });

export const maaSeZyadaMeharbaanVisuals: FilmVisuals = {
  scenes: { kahani: scene },
  ambience: { file: "sfx/desert-bed.mp3", volume: 0.22 },
  sfx: [
    // the camp: a low crowd murmur under the first half, repeated (a cue plays 6 s)
    s("crowd-murmur.mp3", 0, 0.16, 170),
    s("crowd-murmur.mp3", 165, 0.16, 330),
    s("crowd-murmur.mp3", 325, 0.14, 480),
    s("crowd-murmur.mp3", 475, 0.18, 640),
    s("crowd-murmur.mp3", 630, 0.16, 780),
    // shot 1-2: running past crying babies (the hook is heard in frame 0), then kneeling at the first one
    s("baby-cry.mp3", 0, 0.24, 105),
    s("step-sand.mp3", 0, 0.5, 105),
    s("step-sand.mp3", 105, 0.5, 138),
    s("baby-cry-hard.mp3", 118, 0.3, 186),
    s("cloth.mp3", 150, 0.45, 190),
    s("baby-coo.mp3", 192, 0.35, 240),
    // shot 3: two more children, two more cries she cannot soothe
    s("baby-cry.mp3", 244, 0.26, 330),
    s("cloth.mp3", 250, 0.35, 280),
    s("baby-cry-hard.mp3", 285, 0.22, 360),
    s("step-sand.mp3", 305, 0.4, 345),
    // shot 4-5: tender hands, then the one cry she knows (a child's, far off), then her gasp
    s("baby-coo.mp3", 372, 0.25, 440),
    s("heartbeat-slow.mp3", 480, 0.35, 570),
    s("child-cry.mp3", 492, 0.5, 600),
    s("gasp.mp3", 548, 0.4),
    // shot 6: the run, the cry growing closer
    s("step-sand.mp3", 630, 0.6, 770),
    s("child-cry.mp3", 632, 0.4, 780),
    s("breeze.mp3", 640, 0.25, 780),
    // shot 7-8: the embrace, the sobbing eases into a soft breath
    s("cloth.mp3", 790, 0.5, 830),
    s("child-cry.mp3", 800, 0.3, 872),
    s("breath-sigh.mp3", 884, 0.55),
    s("baby-coo.mp3", 905, 0.3, 960),
    s("breeze.mp3", 900, 0.2, 1100),
    // shot 9: golden calm, end chimes
    s("birds.mp3", 1116, 0.3, 1365),
    s("chime.wav", 1234, 0.4),
    s("chime.wav", 1308, 0.35),
  ],
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
};
