// Market world: a merchant's raised shop (takht, shelves, grain sacks, swinging scale, awning, lanterns, shutter),
// the bahi-khata ledger seen from above (rows of names, ink strikes, page flip, quill), lamp strings over a street.
// Built for "Qarz maaf karne wala tajir"; reusable for any bazaar / trader story.
import React from "react";
import { OUT } from "../kit";
import { Laalten, timeColor } from "./Courtyard";

const st = { stroke: OUT, strokeWidth: 4, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const mixN = (a: number, b: number, k: number) => a + (b - a) * k;
const rnd = (i: number) => {
  const v = Math.sin(i * 12.9898 + 7.3) * 43758.5453;
  return v - Math.floor(v);
};

/** Grain sack with a rolled top and grain showing (gehun), a scoop stuck in it. */
export const GrainSack: React.FC<{ x: number; y: number; s?: number; grain?: string; cloth?: string }> = ({ x, y, s = 1, grain = "#e0b45a", cloth = "#c8a878" }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M -90 0 Q -112 -90 -84 -170 L 84 -170 Q 112 -90 90 0 Z" fill={cloth} {...st} />
    <path d="M -60 -10 Q -76 -90 -58 -160" stroke="#a88a5c" strokeWidth={5} fill="none" opacity={0.6} />
    <path d="M 40 -14 Q 56 -80 44 -150" stroke="#a88a5c" strokeWidth={4} fill="none" opacity={0.5} />
    <ellipse cx={0} cy={-170} rx={92} ry={26} fill="#a88a5c" {...st} />
    <ellipse cx={0} cy={-176} rx={74} ry={18} fill={grain} />
    {Array.from({ length: 16 }, (_, i) => (
      <ellipse key={i} cx={-60 + rnd(i) * 120} cy={-182 + rnd(i + 30) * 14} rx={4} ry={2.5} fill="#b8862e" />
    ))}
    <path d="M 20 -178 L 60 -236" stroke="#8a5a34" strokeWidth={10} strokeLinecap="round" />
    <path d="M 4 -170 Q 12 -196 34 -192 Q 30 -170 4 -170 Z" fill="#b08a50" {...st} strokeWidth={3} />
  </g>
);

/** Brass balance scale (tarazu) hanging from a cord; swings gently, pans tilt by `tip` (-1..1). */
export const Tarazu: React.FC<{ x: number; y: number; t: number; s?: number; tip?: number; swing?: number }> = ({ x, y, t, s = 1, tip = 0, swing = 1 }) => {
  const a = Math.sin(t * 1.3) * 3 * swing;
  const b = tip * 9 + Math.sin(t * 2.1) * 2 * swing;
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(${a})`}>
      <path d="M 0 0 L 0 90" stroke="#5a3a22" strokeWidth={4} />
      <g transform={`translate(0 90) rotate(${b})`}>
        <rect x={-130} y={-7} width={260} height={14} rx={7} fill="#d6a640" {...st} strokeWidth={3} />
        <circle cx={0} cy={0} r={12} fill="#e8c060" {...st} strokeWidth={3} />
        {[-1, 1].map((side) => (
          <g key={side} transform={`translate(${side * 120} 0) rotate(${-b})`}>
            <path d="M 0 0 L -44 110 M 0 0 L 44 110 M 0 0 L 0 110" stroke="#7a5a2e" strokeWidth={2.5} />
            <path d="M -58 110 Q 0 150 58 110 Z" fill="#d6a640" {...st} strokeWidth={3} />
            <path d="M -40 118 Q 0 136 40 118" stroke="#f4d68a" strokeWidth={3} fill="none" />
          </g>
        ))}
      </g>
    </g>
  );
};

/** String of small lamps across a street (catenary), each flickers. */
export const LampString: React.FC<{ x0: number; x1: number; y: number; sag?: number; n?: number; t: number; lit?: number }> = ({ x0, x1, y, sag = 120, n = 9, t, lit = 1 }) => {
  const pt = (k: number) => [mixN(x0, x1, k), y + Math.sin(Math.PI * k) * sag] as const;
  const d = Array.from({ length: 21 }, (_, i) => pt(i / 20)).map(([px, py], i) => `${i ? "L" : "M"} ${px} ${py}`).join(" ");
  return (
    <g>
      <path d={d} stroke="#2a1e18" strokeWidth={4} fill="none" />
      {Array.from({ length: n }, (_, i) => {
        const [px, py] = pt((i + 0.5) / n);
        const fl = 0.75 + Math.sin(t * 9 + i * 1.7) * 0.15 + Math.sin(t * 15 + i) * 0.1;
        return (
          <g key={i} transform={`translate(${px} ${py})`}>
            <path d="M 0 0 L 0 16" stroke="#2a1e18" strokeWidth={3} />
            <circle cx={0} cy={40} r={70} fill="#ffb24a" opacity={0.16 * lit * fl} />
            <path d="M -16 18 L 16 18 L 12 56 Q 0 66 -12 56 Z" fill={i % 2 ? "#e0702e" : "#e8a23a"} {...st} strokeWidth={3} />
            <ellipse cx={0} cy={40} rx={8} ry={12} fill="#fff2b0" opacity={lit * fl} />
          </g>
        );
      })}
    </g>
  );
};

/** A merchant's raised shop front. (x, y) = centre of the platform's front edge on the street.
 * time: 0 day .. 2 night .. 3 morning (wall tint); lit = lantern light inside; shut 0..1 = wooden shutter planks
 * come down over the opening; empty hides nothing (the cushion is always drawn: an empty seat when no one sits). */
export const MerchantShop: React.FC<{ x: number; y: number; t: number; w?: number; h?: number; time?: number; lit?: number; shut?: number; tip?: number }> = ({
  x,
  y,
  t,
  w = 1300,
  h = 980,
  time = 2,
  lit = 1,
  shut = 0,
  tip = 0,
}) => {
  const hw = w / 2;
  const plat = 170; // platform height
  const top = -plat - h;
  const wall = timeColor(["#c89a68", "#c88a58", "#3e3448", "#c8a888"], time);
  const wallShade = timeColor(["#a87a4e", "#a86a40", "#2c2638", "#a88a6a"], time);
  const wood = "#7a4a2a";
  const woodDark = "#5a321c";
  const fl = 0.85 + Math.sin(t * 11) * 0.08 + Math.sin(t * 17) * 0.05;
  const flutter = (i: number) => Math.sin(t * 2.6 + i * 0.9) * 7;
  return (
    <g transform={`translate(${x} ${y})`}>
      <defs>
        <radialGradient id="shopGlow" cx="50%" cy="40%" r="60%">
          <stop offset="0" stopColor="#ffcf7a" stopOpacity={0.75 * lit * fl} />
          <stop offset="0.6" stopColor="#ff9a3a" stopOpacity={0.25 * lit} />
          <stop offset="1" stopColor="#ff9a3a" stopOpacity={0} />
        </radialGradient>
      </defs>
      {/* outer wall */}
      <rect x={-hw - 260} y={top - 260} width={w + 520} height={h + plat + 260} fill={wall} {...st} />
      {Array.from({ length: 7 }, (_, i) => (
        <path key={i} d={`M ${-hw - 220 + (i % 2) * (w + 300)} ${top - 180 + i * 150} q 40 -10 80 0`} stroke={wallShade} strokeWidth={6} fill="none" />
      ))}
      {/* recess (inside of the shop) */}
      <rect x={-hw} y={top} width={w} height={h} fill="#4a2e20" {...st} />
      <rect x={-hw} y={top} width={w} height={h} fill="#6a3e24" opacity={0.35 + 0.4 * lit} />
      {/* shelves with cloth bolts (left) and brass pots / jars (right) */}
      {[0, 1, 2].map((r) => {
        const sy = top + 230 + r * 210;
        return (
          <g key={r}>
            <rect x={-hw + 30} y={sy} width={w - 60} height={16} fill={wood} {...st} strokeWidth={3} />
            {Array.from({ length: 6 }, (_, i) => {
              const bx = -hw + 70 + i * 92;
              const c = ["#b8323a", "#2f6f8a", "#e0a83a", "#6a8a3a", "#8a3a6a", "#e8e0cc"][(i + r * 2) % 6];
              return (
                <g key={i}>
                  <rect x={bx} y={sy - 120} width={78} height={120} rx={10} fill={c} {...st} strokeWidth={3} />
                  <path d={`M ${bx + 8} ${sy - 80} L ${bx + 70} ${sy - 80}`} stroke="#fff6dc" strokeWidth={4} opacity={0.5} />
                  <path d={`M ${bx + 8} ${sy - 40} L ${bx + 70} ${sy - 40}`} stroke="#00000033" strokeWidth={6} />
                </g>
              );
            })}
            {Array.from({ length: 3 }, (_, i) => {
              const px = hw - 130 - i * 120;
              return (
                <g key={`p${i}`}>
                  <path d={`M ${px - 40} ${sy} Q ${px - 52} ${sy - 70} ${px - 18} ${sy - 96} L ${px + 18} ${sy - 96} Q ${px + 52} ${sy - 70} ${px + 40} ${sy} Z`} fill={i === 1 ? "#c8783a" : "#d6a640"} {...st} strokeWidth={3} />
                  <path d={`M ${px - 22} ${sy - 70} Q ${px - 26} ${sy - 40} ${px - 18} ${sy - 18}`} stroke="#fff2c0" strokeWidth={4} opacity={0.6} fill="none" />
                </g>
              );
            })}
          </g>
        );
      })}
      {/* warm lantern glow inside */}
      <rect x={-hw} y={top} width={w} height={h} fill="url(#shopGlow)" style={{ mixBlendMode: "screen" }} />
      {/* scale hanging on the right */}
      <Tarazu x={hw - 250} y={top + 40} t={t} s={0.95} tip={tip} />
      {/* platform (takht) with cushion (gaddi) and round bolster (gol takiya) */}
      <rect x={-hw - 40} y={-plat} width={w + 80} height={plat} fill={wood} {...st} />
      {Array.from({ length: 9 }, (_, i) => (
        <path key={i} d={`M ${-hw - 40 + (i + 1) * ((w + 80) / 10)} ${-plat + 10} L ${-hw - 40 + (i + 1) * ((w + 80) / 10)} -6`} stroke={woodDark} strokeWidth={4} />
      ))}
      <rect x={-hw - 40} y={-plat} width={w + 80} height={22} fill="#8a5a34" {...st} strokeWidth={3} />
      <rect x={-260} y={-plat - 46} width={520} height={50} rx={18} fill="#f1e6cc" {...st} />
      <path d={`M -240 ${-plat - 20} L 240 ${-plat - 20}`} stroke="#c8402e" strokeWidth={5} strokeDasharray="20 14" />
      <rect x={-330} y={-plat - 150} width={110} height={150} rx={50} fill="#b8323a" {...st} />
      <path d={`M -310 ${-plat - 120} L -240 ${-plat - 120} M -310 ${-plat - 40} L -240 ${-plat - 40}`} stroke="#e0b04a" strokeWidth={6} />
      {/* low desk (for the ledger) */}
      <rect x={140} y={-plat - 70} width={230} height={26} rx={6} fill="#8a5a34" {...st} strokeWidth={3} />
      <rect x={160} y={-plat - 44} width={16} height={44} fill={woodDark} />
      <rect x={334} y={-plat - 44} width={16} height={44} fill={woodDark} />
      {/* grain sacks on the street in front */}
      <GrainSack x={-hw - 120} y={0} s={0.9} />
      <GrainSack x={-hw + 60} y={10} s={0.75} grain="#d8c8a0" cloth="#b8986a" />
      <GrainSack x={hw + 130} y={6} s={0.85} grain="#c86a3a" />
      {/* shutter planks come down */}
      {shut > 0.001 && (
        <g>
          <clipPath id="shutClip">
            <rect x={-hw} y={top} width={w} height={h} />
          </clipPath>
          <g clipPath="url(#shutClip)">
            <g transform={`translate(0 ${-h * (1 - shut)})`}>
              {Array.from({ length: 8 }, (_, i) => (
                <g key={i}>
                  <rect x={-hw + (i * w) / 8} y={top} width={w / 8 - 6} height={h} fill={i % 2 ? "#6a4028" : "#744830"} {...st} strokeWidth={3} />
                  <path d={`M ${-hw + (i * w) / 8 + 20} ${top + 60} L ${-hw + (i * w) / 8 + 20} ${top + h - 60}`} stroke="#4a2a18" strokeWidth={3} opacity={0.6} />
                </g>
              ))}
              <rect x={-hw} y={top + h * 0.48} width={w} height={34} fill="#3a2418" {...st} strokeWidth={3} />
              <circle cx={0} cy={top + h * 0.48 + 17} r={20} fill="#8a8a8a" {...st} strokeWidth={3} />
            </g>
          </g>
        </g>
      )}
      {/* frame + awning beam */}
      <rect x={-hw - 40} y={top - 40} width={w + 80} height={50} fill={woodDark} {...st} />
      <rect x={-hw - 40} y={top} width={40} height={h} fill={woodDark} {...st} />
      <rect x={hw} y={top} width={40} height={h} fill={woodDark} {...st} />
      {/* striped awning with a fluttering scalloped fringe */}
      <path d={`M ${-hw - 120} ${top - 30} L ${hw + 120} ${top - 30} L ${hw + 180} ${top + 130} L ${-hw - 180} ${top + 130} Z`} fill="#e8a23a" {...st} />
      {Array.from({ length: 10 }, (_, i) => {
        const a0 = -hw - 120 + (i * (w + 240)) / 10;
        const b0 = -hw - 180 + (i * (w + 360)) / 10;
        return i % 2 ? (
          <path key={i} d={`M ${a0} ${top - 30} L ${a0 + (w + 240) / 10} ${top - 30} L ${b0 + (w + 360) / 10} ${top + 130} L ${b0} ${top + 130} Z`} fill="#b8323a" />
        ) : null;
      })}
      {Array.from({ length: 14 }, (_, i) => {
        const fx = -hw - 180 + (i + 0.5) * ((w + 360) / 14);
        return <path key={`s${i}`} d={`M ${fx - 50} ${top + 128} Q ${fx + flutter(i) * 0.4} ${top + 196 + flutter(i)} ${fx + 50} ${top + 128}`} fill={i % 2 ? "#b8323a" : "#e8a23a"} {...st} strokeWidth={3} />;
      })}
      {/* lanterns on the beam */}
      <Laalten x={-hw + 170} y={top + 140} t={t} s={1.0} lit={lit} rope={60} />
      <Laalten x={hw - 470} y={top + 150} t={t + 1.3} s={0.9} lit={lit} rope={50} />
    </g>
  );
};

/** Squiggle that reads as a written word (headline + bumps, like Mahajani/Urdu script). */
const Word: React.FC<{ x: number; y: number; w: number; seed: number; color?: string; sw?: number }> = ({ x, y, w, seed, color = "#2a1e18", sw = 3.5 }) => {
  const n = Math.max(3, Math.round(w / 16));
  let d = `M ${x} ${y}`;
  for (let i = 0; i < n; i++) {
    const px = x + ((i + 1) * w) / n;
    const hy = 8 + rnd(seed * 31 + i) * 12;
    d += ` q ${-w / n / 2} ${hy * (i % 2 ? 1 : -0.4)} ${w / n} 0`;
    if (rnd(seed * 7 + i) > 0.72) d += ` M ${px} ${y} l 0 ${-10 - rnd(i + seed) * 6} M ${px} ${y}`;
  }
  return (
    <g>
      <path d={`M ${x - 2} ${y - 10} L ${x + w + 2} ${y - 10}`} stroke={color} strokeWidth={sw * 0.8} strokeLinecap="round" />
      <path d={d} stroke={color} strokeWidth={sw} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
};

/** Page geometry of the ledger (local units, before x/y/s): row r (0..rows-1) on the right page. */
export const LEDGER = { pageW: 380, pageH: 540, rowY0: -170, rowDy: 66, nameX0: 30, nameX1: 250, amtX0: 280, amtX1: 350 };
/** Where the quill tip is for a strike of row r at progress k (world coords). */
export const ledgerTip = (x: number, y: number, s: number, r: number, k: number): [number, number] => [
  x + s * mixN(LEDGER.nameX0 - 10, LEDGER.amtX1 + 6, k),
  y + s * (LEDGER.rowY0 + r * LEDGER.rowDy - 14),
];

/** Feather quill with a dark nib, tip at (0,0), pointing down-left. */
export const Quill: React.FC<{ x: number; y: number; s?: number; rot?: number; t?: number }> = ({ x, y, s = 1, rot = -35, t = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot + Math.sin(t * 7) * 1.5}) scale(${s})`}>
    <path d="M 0 0 L 6 -34 L -6 -34 Z" fill="#2a1e18" />
    <path d="M -4 -30 Q -40 -150 -6 -330 Q 30 -170 6 -30 Z" fill="#f6f1e4" {...st} strokeWidth={3} />
    <path d="M 0 -34 Q -6 -180 -6 -330" stroke="#b8ac98" strokeWidth={3} fill="none" />
    {Array.from({ length: 7 }, (_, i) => (
      <path key={i} d={`M -4 ${-90 - i * 32} l -18 -16 M 2 ${-90 - i * 32} l 16 -14`} stroke="#cfc6b4" strokeWidth={2.5} />
    ))}
  </g>
);

/** Ink pot (dawat). */
export const Dawat: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={0} cy={10} rx={64} ry={40} fill="#00000033" />
    <circle cx={0} cy={0} r={52} fill="#2a2440" {...st} />
    <circle cx={0} cy={0} r={26} fill="#0c0a18" {...st} strokeWidth={3} />
    <path d="M -30 -24 Q -10 -40 14 -36" stroke="#8a86b0" strokeWidth={5} fill="none" opacity={0.7} />
  </g>
);

/** Bahi-khata seen from above: red cloth-bound ledger, open, rows of names + amounts on both pages.
 * strikes[r] 0..1 = ink line through row r of the right page (left page rows are all struck when oldStruck).
 * flip 0..1 = the right page turns over to the left. glow = golden light on the pages. */
export const Ledger: React.FC<{
  x: number;
  y: number;
  s?: number;
  rows?: number;
  strikes?: number[];
  flip?: number;
  seed?: number;
  oldStruck?: boolean;
  glow?: number;
  closed?: boolean;
}> = ({ x, y, s = 1, rows = 6, strikes = [], flip = 0, seed = 1, oldStruck = true, glow = 0, closed = false }) => {
  const { pageW, pageH, rowY0, rowDy, nameX0, nameX1, amtX0, amtX1 } = LEDGER;
  const page = (side: 1 | -1, sd: number, struck: (r: number) => number) => (
    <g>
      <rect x={side > 0 ? 0 : -pageW} y={-pageH / 2} width={pageW} height={pageH} fill="#f3e6c4" {...st} strokeWidth={3} />
      <path d={`M ${side * 14} ${-pageH / 2 + 10} L ${side * 14} ${pageH / 2 - 10}`} stroke="#d8c49a" strokeWidth={8} />
      {/* red margin rule */}
      <path d={`M ${side > 0 ? amtX0 - 12 : -amtX0 + 12} ${-pageH / 2 + 60} L ${side > 0 ? amtX0 - 12 : -amtX0 + 12} ${pageH / 2 - 30}`} stroke="#c8402e" strokeWidth={2.5} opacity={0.7} />
      <Word x={side > 0 ? 90 : -290} y={-pageH / 2 + 50} w={200} seed={sd * 3} color="#8a1f2a" sw={4.5} />
      {Array.from({ length: rows }, (_, r) => {
        const ry = rowY0 + r * rowDy;
        const xa = side > 0 ? nameX0 : -nameX1;
        const xb = side > 0 ? amtX0 : -amtX1;
        const k = struck(r);
        return (
          <g key={r}>
            <path d={`M ${side > 0 ? 18 : -pageW + 18} ${ry + 14} L ${side > 0 ? pageW - 18 : -18} ${ry + 14}`} stroke="#d8c49a" strokeWidth={2} />
            <Word x={xa} y={ry} w={(nameX1 - nameX0) * (0.55 + rnd(sd * 13 + r) * 0.4)} seed={sd * 10 + r} />
            <Word x={xb} y={ry} w={(amtX1 - amtX0) * (0.6 + rnd(sd * 17 + r) * 0.4)} seed={sd * 20 + r} />
            {k > 0.001 && (
              <path
                d={`M ${(side > 0 ? nameX0 : -amtX1) - 10} ${ry - 14} L ${mixN((side > 0 ? nameX0 : -amtX1) - 10, (side > 0 ? amtX1 : -nameX0) + 6, k)} ${ry - 14 + Math.sin(r * 3.1) * 3}`}
                stroke="#1a1428"
                strokeWidth={7}
                strokeLinecap="round"
              />
            )}
          </g>
        );
      })}
    </g>
  );
  if (closed) {
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <ellipse cx={20} cy={pageH / 2 + 10} rx={pageW + 40} ry={40} fill="#00000040" />
        <rect x={-pageW + 30} y={-pageH / 2} width={pageW * 2 - 60} height={pageH} rx={18} fill="#8a1f2a" {...st} />
        <rect x={-pageW + 60} y={-pageH / 2 + 30} width={pageW * 2 - 120} height={pageH - 60} rx={10} fill="none" stroke="#e0b04a" strokeWidth={5} />
        <path d={`M ${-pageW + 30} -20 L ${pageW - 30} -20 M ${-pageW + 30} 20 L ${pageW - 30} 20`} stroke="#5e1420" strokeWidth={6} />
        <circle cx={0} cy={0} r={40} fill="#e0b04a" {...st} strokeWidth={3} />
        <path d="M -16 0 L 16 0 M 0 -16 L 0 16" stroke="#8a1f2a" strokeWidth={5} />
        {glow > 0.001 && <rect x={-pageW + 30} y={-pageH / 2} width={pageW * 2 - 60} height={pageH} rx={18} fill="#ffe08a" opacity={glow * 0.45} style={{ mixBlendMode: "screen" }} />}
      </g>
    );
  }
  const fk = Math.max(0, Math.min(1, flip));
  const sx = Math.cos(Math.PI * fk); // 1 -> -1
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={20} cy={pageH / 2 + 20} rx={pageW * 2 + 40} ry={50} fill="#00000040" />
      {/* red cloth cover peeking around the pages */}
      <rect x={-pageW - 26} y={-pageH / 2 - 22} width={pageW * 2 + 52} height={pageH + 44} rx={16} fill="#8a1f2a" {...st} />
      <path d={`M 0 ${-pageH / 2 - 22} L 0 ${pageH / 2 + 22}`} stroke="#5e1420" strokeWidth={10} />
      {page(-1, seed, () => (oldStruck ? 1 : 0))}
      {page(1, seed + 1, (r) => strikes[r] ?? 0)}
      {/* turning page */}
      {fk > 0.001 && fk < 0.999 && (
        <g transform={`scale(${sx} 1)`}>
          <rect x={0} y={-pageH / 2} width={pageW} height={pageH} fill={sx > 0 ? "#f7ecd0" : "#e8d8b0"} {...st} strokeWidth={3} />
          <rect x={0} y={-pageH / 2} width={pageW} height={pageH} fill="#000" opacity={0.18 * (1 - Math.abs(sx))} />
        </g>
      )}
      {/* center binding thread */}
      {[-180, -60, 60, 180].map((ty) => (
        <path key={ty} d={`M -6 ${ty} L 6 ${ty + 10}`} stroke="#c8402e" strokeWidth={4} />
      ))}
      {glow > 0.001 && <rect x={-pageW} y={-pageH / 2} width={pageW * 2} height={pageH} fill="#ffe08a" opacity={glow * 0.4} style={{ mixBlendMode: "screen" }} />}
    </g>
  );
};
