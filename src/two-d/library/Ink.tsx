// Ink kit (owner approved the style on 2026-12-04, test: src/two-d/samples/InkStyleTest.tsx): the "ink + 3 colours"
// look of the owner's reference Short. Cobalt blue / salmon pink / mustard, thick ink lines, extreme close-ups,
// a push-in on every shot, whip-pans instead of cuts, "line boil" (lines wobble every 3 frames like hand drawing),
// paper grain. Everything is SVG in a 1080x1920 frame.
//   InkShots    - a scene's shots with whip-pans between them (and half whips at the scene edges)
//   InkFace     - front extreme close-up head: kind qaatil | raahib | aalim, with a mood (eyes, brows, mouth, turn)
//   InkMan      - full body front / back / side (walk, fall), any look
//   Town, Hut, Lamp, Bricks, Moon, Stars, SpanHand, InkGrain, ...
// Islamic rules: never draw Allah, Prophets, angels or named Companions with this kit (no figure, light or shadow).

import React from "react";
import { AbsoluteFill, Easing } from "remotion";

export const C = {
  ink: "#1b1530",
  night: "#16236a",
  blue: "#2648b4",
  blueD: "#1c3289",
  blueL: "#4a6fd8",
  sky: "#3d66d6",
  pink: "#ee8676",
  pinkD: "#d4625c",
  pinkL: "#f7a896",
  wallPink: "#e9837f",
  yel: "#f5c64f",
  yelL: "#fde39a",
  cream: "#f2e5c6",
  teal: "#2f6f79",
  tealD: "#214f58",
  wrap: "#2c3c94",
  wrapL: "#4b5fc0",
  stub: "#8a76b8",
  moon: "#dfe8ff",
  brown: "#5a3a2c",
  white: "#ebe8f5",
  purple: "#3b2a66",
  red: "#c8434a",
};

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const k01 = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
export const io = (x: number) => Easing.inOut(Easing.cubic)(clamp01(x));
export const outE = (x: number) => Easing.out(Easing.cubic)(clamp01(x));
export const rnd = (i: number) => {
  const h = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
  return h - Math.floor(h);
};
const shake = (t: number, a: number) => [Math.sin(t / 3.1) * a + Math.sin(t / 1.7) * a * 0.4, Math.cos(t / 2.7) * a * 0.8];

/** Camera: look at (fx,fy) with zoom s, plus hand-held shake and a roll in degrees. */
export const cam = (fx: number, fy: number, s: number, t: number, sh = 3, rot = 0) => {
  const [dx, dy] = shake(t, sh);
  return `translate(${540 + dx} ${960 + dy}) rotate(${rot}) scale(${s}) translate(${-fx} ${-fy})`;
};

// ---------------------------------------------------------------- shots with whip-pans
export type InkShot = { at: number; draw: (t: number, len: number) => React.ReactNode; dir?: "h" | "v" };
const H = 5;

export const InkShots: React.FC<{ f: number; id: string; range: [number, number]; shots: InkShot[] }> = ({ f, id, range, shots }) => {
  const last = shots.length - 1;
  return (
    <g>
      {shots.map((sh, i) => {
        const s0 = sh.at;
        const s1 = i < last ? shots[i + 1].at : range[1];
        if (f < s0 - (i > 0 ? H : 0) || f >= s1 + (i < last ? H : 0)) return null;
        let x = 0;
        let y = 0;
        let blur = 0;
        let bdir = "h";
        let edge = false;
        const move = (dir: "h" | "v", off: number) => {
          bdir = dir;
          if (dir === "h") x = off * 1080;
          else y = off * 1920;
        };
        if (i > 0 && f < s0 + H) {
          const s = io((f - (s0 - H)) / (2 * H));
          move(sh.dir ?? "h", 1 - s);
          blur = Math.sin(Math.PI * s) * 70;
        } else if (i < last && f >= s1 - H) {
          const s = io((f - (s1 - H)) / (2 * H));
          move(shots[i + 1].dir ?? "h", -s);
          blur = Math.sin(Math.PI * s) * 70;
        } else if (i === 0 && range[0] > 0 && f < range[0] + H) {
          edge = true;
          const u = clamp01((f - range[0]) / H);
          x = (1 - u) * 260;
          blur = (1 - u) * 60;
        } else if (i === last && f >= range[1] - H) {
          edge = true;
          const u = clamp01((f - (range[1] - H)) / H);
          x = -u * 260;
          blur = u * 60;
        }
        const fid = `${id}-${i}`;
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            <defs>
              <clipPath id={`${fid}-c`}>
                {/* half whips at scene edges move only 260 px: let the oversized backdrop fill the gap */}
                <rect x={edge ? -600 : 0} y={0} width={edge ? 2280 : 1080} height={1920} />
              </clipPath>
              <filter id={`${fid}-f`} x="-5%" y="-5%" width="110%" height="110%">
                <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves={2} seed={Math.floor(f / 3)} result="n" />
                <feDisplacementMap in="SourceGraphic" in2="n" scale={5} xChannelSelector="R" yChannelSelector="G" result="d" />
                <feGaussianBlur in="d" stdDeviation={bdir === "h" ? `${blur} 0` : `0 ${blur}`} />
              </filter>
            </defs>
            <g clipPath={`url(#${fid}-c)`}>
              <g filter={`url(#${fid}-f)`}>{sh.draw(f - s0, s1 - s0)}</g>
            </g>
          </g>
        );
      })}
    </g>
  );
};

/** Paper grain (changes every 2 frames) and a soft vignette: put it in the film overlay. */
export const InkGrain: React.FC<{ f: number }> = ({ f }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <svg viewBox="0 0 1080 1920" width="100%" height="100%">
      <filter id="ink-grain">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={Math.floor(f / 2)} />
        <feColorMatrix values="0 0 0 0 0.1  0 0 0 0 0.08  0 0 0 0 0.15  0 0 0 0.55 0" />
      </filter>
      <rect width={1080} height={1920} filter="url(#ink-grain)" opacity={0.35} style={{ mixBlendMode: "multiply" }} />
      <radialGradient id="ink-vig" cx="0.5" cy="0.5" r="0.75">
        <stop offset="0.6" stopColor="#000" stopOpacity={0} />
        <stop offset="1" stopColor="#0a0820" stopOpacity={0.45} />
      </radialGradient>
      <rect width={1080} height={1920} fill="url(#ink-vig)" />
    </svg>
  </AbsoluteFill>
);

// ---------------------------------------------------------------- backgrounds
export const Bricks: React.FC<{ w: number; h: number; seed: number; tint?: string; line?: number }> = ({ w, h, seed, tint = C.wallPink, line = 0.55 }) => {
  const rows = Math.ceil(h / 118);
  const out: React.ReactNode[] = [];
  for (let r = 0; r < rows; r++) {
    const off = r % 2 ? 140 : 0;
    out.push(<line key={`r${r}`} x1={0} y1={r * 118} x2={w} y2={r * 118 + (rnd(r + seed) - 0.5) * 8} stroke={C.ink} strokeWidth={3} opacity={line} />);
    for (let c = -1; c < w / 280 + 1; c++) {
      const x = c * 280 + off + (rnd(r * 31 + c + seed) - 0.5) * 30;
      out.push(<line key={`v${r}-${c}`} x1={x} y1={r * 118} x2={x + 4} y2={r * 118 + 118} stroke={C.ink} strokeWidth={3} opacity={line * 0.9} />);
      if (rnd(r * 7 + c * 3 + seed) > 0.72) out.push(<rect key={`p${r}-${c}`} x={x + 10} y={r * 118 + 10} width={250} height={98} fill={tint} opacity={0.35} />);
      if (rnd(r * 13 + c * 5 + seed) > 0.8)
        out.push(<path key={`k${r}-${c}`} d={`M${x + 60} ${r * 118 + 30} l25 22 l-12 26 l30 18`} stroke={C.ink} strokeWidth={2.5} fill="none" opacity={0.6} />);
    }
  }
  return <g>{out}</g>;
};

export const Moon: React.FC<{ x: number; y: number; r: number; glow?: string }> = ({ x, y, r, glow = C.blueL }) => (
  <g>
    <circle cx={x} cy={y} r={r * 1.5} fill={glow} opacity={0.25} />
    <circle cx={x} cy={y} r={r} fill={C.moon} />
    <circle cx={x - r * 0.3} cy={y - r * 0.2} r={r * 0.18} fill="#c7d3f5" />
    <circle cx={x + r * 0.35} cy={y + r * 0.25} r={r * 0.12} fill="#c7d3f5" />
    <circle cx={x + r * 0.1} cy={y - r * 0.45} r={r * 0.08} fill="#c7d3f5" />
  </g>
);

export const Stars: React.FC<{ t: number; n?: number; h?: number }> = ({ t, n = 40, h = 1000 }) => (
  <g>
    {Array.from({ length: n }, (_, k) => (
      <circle key={k} cx={rnd(k) * 1500 - 210} cy={rnd(k + 70) * h - 200} r={2 + rnd(k + 9) * 3} fill={C.moon} opacity={0.45 + 0.5 * Math.sin(t / 4 + k)} />
    ))}
  </g>
);

export const Sky: React.FC<{ id: string; top: string; bottom: string }> = ({ id, top, bottom }) => (
  <g>
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor={top} />
      <stop offset="1" stopColor={bottom} />
    </linearGradient>
    <rect x={-800} y={-800} width={2680} height={3520} fill={`url(#${id})`} />
  </g>
);

/** Warm (or cold) light pool. */
export const Glow: React.FC<{ id: string; cx: number; cy: number; r: number; color?: string; o?: number }> = ({ id, cx, cy, r, color = C.yel, o = 0.5 }) => (
  <g>
    <radialGradient id={id}>
      <stop offset="0" stopColor={color} stopOpacity={o} />
      <stop offset="1" stopColor={color} stopOpacity={0} />
    </radialGradient>
    <circle cx={cx} cy={cy} r={r} fill={`url(#${id})`} />
  </g>
);

/** Dust streaks blowing to the right. */
export const Dust: React.FC<{ t: number; y0: number; h: number; n?: number; color?: string; speed?: number }> = ({ t, y0, h, n = 14, color = C.cream, speed = 1 }) => (
  <g>
    {Array.from({ length: n }, (_, k) => {
      const x = ((rnd(k) * 1400 + t * (14 + rnd(k + 5) * 10) * speed) % 1500) - 200;
      const y = y0 + rnd(k + 20) * h;
      return <line key={k} x1={x} y1={y} x2={x + 60} y2={y - 4} stroke={color} strokeWidth={3} opacity={0.6} />;
    })}
  </g>
);

// ---------------------------------------------------------------- the head (front, extreme close-up)
export type FaceKind = "qaatil" | "raahib" | "aalim";
export type Mood = { eye: number; brow: number; lookX: number; lookY: number; mouth: number; turn?: number; smile?: number };

const KIND = {
  qaatil: { skin: C.pink, skinD: C.pinkD, cloth: C.teal, clothD: C.tealD, collar: C.cream, brow: C.ink },
  raahib: { skin: "#f2a492", skinD: "#d9786c", cloth: "#7a5444", clothD: "#5a3a30", collar: "#a37a5c", brow: C.white },
  aalim: { skin: "#e8907a", skinD: "#cc6e60", cloth: "#c9963a", clothD: "#9c6e22", collar: C.cream, brow: C.ink },
};

const Eye: React.FC<{ cx: number; cy: number; side: -1 | 1; m: Mood; id: string; lid: string; browFill: string }> = ({ cx, cy, side, m, id, lid, browFill }) => {
  const o = m.eye;
  const almond = `M${cx - 52} ${cy} C${cx - 26} ${cy - 30 * o} ${cx + 26} ${cy - 30 * o} ${cx + 52} ${cy} C${cx + 26} ${cy + 20 * o} ${cx - 26} ${cy + 20 * o} ${cx - 52} ${cy} Z`;
  const inX = cx - side * 50;
  const outX = cx + side * 58;
  const inY = cy - 56 - 16 * m.brow;
  const outY = cy - 60 + 8 * m.brow;
  return (
    <g>
      <clipPath id={id}>
        <path d={almond} />
      </clipPath>
      {o > 0.08 && <path d={almond} fill={C.cream} />}
      {o > 0.08 && (
        <g clipPath={`url(#${id})`}>
          <circle cx={cx + m.lookX * 16} cy={cy - 2 + m.lookY * 6} r={12} fill={C.ink} />
          <circle cx={cx + m.lookX * 16 + 4} cy={cy - 6 + m.lookY * 6} r={3.5} fill="#fff" />
          <path d={`M${cx - 60} ${cy - 40} L${cx + 60} ${cy - 40} L${cx + 60} ${cy - 22 * o + 6} L${cx - 60} ${cy - 22 * o + 6} Z`} fill={lid} opacity={0.55} />
        </g>
      )}
      <path d={`M${cx - 54} ${cy + 1} C${cx - 26} ${cy - 31 * o} ${cx + 26} ${cy - 31 * o} ${cx + 54} ${cy + 1}`} stroke={C.ink} strokeWidth={8} fill="none" strokeLinecap="round" />
      <path d={`M${cx - 46} ${cy + 3} C${cx - 22} ${cy + 20 * o} ${cx + 22} ${cy + 20 * o} ${cx + 46} ${cy + 3}`} stroke={C.ink} strokeWidth={3.5} fill="none" />
      <path d={`M${cx - 44} ${cy - 30 * o - 6} C${cx - 10} ${cy - 44 * o - 8} ${cx + 20} ${cy - 42 * o - 8} ${cx + 48} ${cy - 24 * o - 6}`} stroke={C.ink} strokeWidth={3} fill="none" />
      <path d={`M${cx - 40} ${cy + 26} C${cx - 10} ${cy + 40} ${cx + 18} ${cy + 40} ${cx + 44} ${cy + 24}`} stroke={C.ink} strokeWidth={2.5} fill="none" />
      <path d={`M${cx - 30} ${cy + 42} C${cx - 4} ${cy + 52} ${cx + 16} ${cy + 52} ${cx + 36} ${cy + 40}`} stroke={C.ink} strokeWidth={2} fill="none" opacity={0.7} />
      {[0, 1, 2].map((k) => (
        <path key={k} d={`M${outX + side * 4} ${cy - 6 + k * 12} l${side * 26} ${-8 + k * 9}`} stroke={C.ink} strokeWidth={2.5} />
      ))}
      <path
        d={`M${outX} ${outY - 4} Q${(inX + outX) / 2} ${Math.min(inY, outY) - 22} ${inX} ${inY - 10} L${inX} ${inY + 14} Q${(inX + outX) / 2} ${Math.min(inY, outY) + 2} ${outX} ${outY + 8} Z`}
        fill={browFill}
        stroke={C.ink}
        strokeWidth={browFill === C.ink ? 0 : 4}
      />
      {[0, 1, 2, 3, 4, 5].map((k) => {
        const u = k / 5;
        const bx = outX + (inX - outX) * u;
        const by = outY + (inY - outY) * u - 14;
        return <line key={k} x1={bx} y1={by} x2={bx - side * 10} y2={by - 12} stroke={C.ink} strokeWidth={3} />;
      })}
    </g>
  );
};

const HEAD = "M300 390 C300 230 700 230 700 390 L716 560 C722 700 625 830 500 838 C375 830 278 700 284 560 Z";
const STUBBLE = "M288 585 C296 705 380 840 500 846 C620 840 704 705 712 585 C694 640 646 690 604 700 C562 690 438 690 396 700 C354 690 306 640 288 585 Z";
const LONG = "M286 560 C288 720 330 940 420 1070 C460 1110 540 1110 580 1070 C670 940 712 720 714 560 C694 640 646 690 604 700 C562 690 438 690 396 700 C354 690 306 640 286 560 Z";
const NEAT = "M288 580 C292 720 370 900 500 912 C630 900 708 720 712 580 C694 640 646 690 604 700 C562 690 438 690 396 700 C354 690 306 640 288 580 Z";

/** Front head for extreme close-ups. Local box ~1000x1300, face centre (500,540). */
export const InkFace: React.FC<{ kind: FaceKind; m: Mood; id: string; breath?: number; rim?: string }> = ({ kind, m, id, breath = 0, rim = C.yel }) => {
  const k = KIND[kind];
  const tx = (m.turn ?? 0) * 34;
  const sm = m.smile ?? 0;
  const mouthY = 690;
  const corner = 10 - m.mouth * 4 - sm * 22;
  const longBeard = kind === "raahib";
  return (
    <g>
      {/* hood behind the head */}
      {kind === "raahib" && <ellipse cx={500} cy={600} rx={330} ry={430} fill={k.cloth} stroke={C.ink} strokeWidth={7} />}
      <g transform={`translate(0 ${breath})`}>
        <path d="M40 1300 C80 1010 230 930 360 900 L640 900 C770 930 920 1010 960 1300 Z" fill={k.cloth} stroke={C.ink} strokeWidth={7} />
        <path d="M380 900 L500 1040 L620 900" fill={k.collar} stroke={C.ink} strokeWidth={6} />
        <path d="M200 1000 C240 1080 250 1180 240 1300 M800 1000 C760 1080 750 1180 760 1300" stroke={k.clothD} strokeWidth={6} fill="none" />
      </g>
      <path d="M400 760 L410 920 C450 960 550 960 590 920 L600 760 Z" fill={k.skinD} stroke={C.ink} strokeWidth={6} />
      <ellipse cx={290 - tx * 0.4} cy={560} rx={34} ry={58} fill={k.skin} stroke={C.ink} strokeWidth={6} />
      <ellipse cx={710 - tx * 0.4} cy={560} rx={34} ry={58} fill={k.skin} stroke={C.ink} strokeWidth={6} />
      <clipPath id={`${id}-rim`}>
        <rect x={620} y={240} width={200} height={250} />
      </clipPath>
      <path d={HEAD} fill="none" stroke={rim} strokeWidth={22} transform="translate(9 0)" clipPath={`url(#${id}-rim)`} />
      <path d={HEAD} fill={k.skin} stroke={C.ink} strokeWidth={7} />
      <clipPath id={`${id}-head`}>
        <path d={HEAD} />
      </clipPath>
      <g clipPath={`url(#${id}-head)`}>
        <path d={`M284 380 C${330 + tx} 470 ${350 + tx} 620 ${420 + tx} 830 L250 830 Z`} fill={k.skinD} opacity={0.45} />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((j) => (
          <line key={j} x1={300 + j * 9} y1={430 + j * 40} x2={330 + j * 9} y2={455 + j * 40} stroke={C.ink} strokeWidth={2.2} opacity={0.6} />
        ))}
        <path d="M640 520 C660 560 650 610 625 640" stroke={C.pinkL} strokeWidth={14} fill="none" opacity={0.7} />
      </g>
      <g transform={`translate(${tx} 0)`}>
        {/* beard */}
        {kind === "qaatil" && (
          <g>
            <clipPath id={`${id}-beard`}>
              <path d={STUBBLE} />
            </clipPath>
            <path d={STUBBLE} fill={C.stub} opacity={0.85} />
            <g clipPath={`url(#${id}-beard)`}>
              {Array.from({ length: 220 }, (_, j) => {
                const x = 290 + rnd(j) * 420;
                const y = 590 + rnd(j + 500) * 260;
                return <line key={j} x1={x} y1={y} x2={x + (rnd(j + 900) - 0.5) * 6} y2={y + 9} stroke={C.ink} strokeWidth={2.4} opacity={0.75} />;
              })}
            </g>
            <path d="M350 505 L425 610" stroke={C.pinkL} strokeWidth={9} strokeLinecap="round" />
            {[0, 1, 2, 3].map((j) => (
              <line key={j} x1={360 + j * 18} y1={530 + j * 24} x2={378 + j * 18} y2={518 + j * 24} stroke={C.ink} strokeWidth={2.5} />
            ))}
          </g>
        )}
        {kind === "aalim" && (
          <g>
            <path d={NEAT} fill={C.ink} />
            {[0, 1, 2, 3, 4, 5, 6].map((j) => (
              <path key={j} d={`M${360 + j * 46} ${740 + Math.abs(j - 3) * -10} q6 50 -4 100`} stroke={C.blueL} strokeWidth={4} fill="none" opacity={0.6} />
            ))}
          </g>
        )}
        {longBeard && (
          <g>
            <path d={LONG} fill={C.white} stroke={C.ink} strokeWidth={6} />
            {Array.from({ length: 24 }, (_, j) => {
              const x = 330 + (j % 12) * 30;
              const y = 740 + Math.floor(j / 12) * 150;
              return <path key={j} d={`M${x} ${y} q12 60 -2 120`} stroke="#8c94c4" strokeWidth={3.5} fill="none" />;
            })}
          </g>
        )}
        {/* forehead wrinkles, frown */}
        {[0, 1, 2, ...(kind === "raahib" ? [3] : [])].map((j) => (
          <path
            key={j}
            d={`M${395 + j * 6} ${372 + j * 20 - m.brow * 4} C450 ${360 + j * 20 - m.brow * 12} 550 ${360 + j * 20 - m.brow * 12} ${605 - j * 6} ${372 + j * 20 - m.brow * 4}`}
            stroke={C.ink}
            strokeWidth={3}
            fill="none"
            opacity={kind === "aalim" ? 0.4 : 0.75}
          />
        ))}
        {m.brow < 0 && <path d="M478 420 L486 462 M522 420 L514 462" stroke={C.ink} strokeWidth={3.5} opacity={-m.brow} />}
        <Eye cx={405} cy={478} side={-1} m={m} id={`${id}-el`} lid={k.skinD} browFill={k.brow} />
        <Eye cx={595} cy={478} side={1} m={m} id={`${id}-er`} lid={k.skinD} browFill={k.brow} />
        {/* nose */}
        <path d="M488 470 C482 535 448 572 466 598 C484 618 516 618 534 598 C552 572 518 535 512 470" fill={k.skin} stroke={C.ink} strokeWidth={6} />
        <path d="M466 598 C455 590 448 600 456 610 M534 598 C545 590 552 600 544 610" stroke={C.ink} strokeWidth={4} fill="none" />
        <path d="M470 520 C462 545 456 565 462 580" stroke={C.ink} strokeWidth={2.5} fill="none" />
        <ellipse cx={510} cy={560} rx={9} ry={20} fill={C.pinkL} opacity={0.8} />
        <path d="M440 590 C405 625 400 665 418 700 M560 590 C595 625 600 665 582 700" stroke={C.ink} strokeWidth={3.5} fill="none" />
        {/* mouth + moustache */}
        {m.mouth > 0.05 ? (
          <ellipse cx={500} cy={mouthY + 6} rx={38 + sm * 10} ry={6 + m.mouth * 18} fill="#3a1a2e" stroke={C.ink} strokeWidth={4} />
        ) : (
          <path d={`M455 ${mouthY + corner} C480 ${mouthY - 2 + sm * 10} 520 ${mouthY - 2 + sm * 10} 545 ${mouthY + corner}`} stroke={C.ink} strokeWidth={5} fill="none" />
        )}
        <path
          d="M408 652 C440 622 480 618 500 632 C520 618 560 622 592 652 C570 676 538 668 500 660 C462 668 430 676 408 652 Z"
          fill={longBeard ? C.white : C.ink}
          stroke={C.ink}
          strokeWidth={longBeard ? 5 : 0}
        />
      </g>
      {/* headwear */}
      {kind === "qaatil" && (
        <g>
          <path d="M286 440 C272 250 395 180 500 180 C605 180 728 250 714 440 C655 392 565 372 500 376 C435 372 345 392 286 440 Z" fill={C.wrap} stroke={C.ink} strokeWidth={7} />
          <path d="M310 380 C380 300 460 280 560 286 M330 330 C420 250 540 235 650 280 M300 420 C400 352 600 345 700 410" stroke={C.wrapL} strokeWidth={9} fill="none" />
          <path d="M310 380 C380 300 460 280 560 286 M330 330 C420 250 540 235 650 280" stroke={C.ink} strokeWidth={3} fill="none" />
          <path d="M700 300 C760 290 790 330 770 380 C800 420 790 470 760 500 C760 450 740 420 712 410 Z" fill={C.wrap} stroke={C.ink} strokeWidth={6} />
        </g>
      )}
      {kind === "raahib" && (
        <g>
          <path d="M262 520 C240 230 380 140 500 140 C620 140 760 230 738 520 C720 420 640 350 500 352 C360 350 280 420 262 520 Z" fill={k.cloth} stroke={C.ink} strokeWidth={7} />
          <path d="M300 420 C360 300 440 260 520 262 M640 300 C690 350 710 410 716 470" stroke={k.clothD} strokeWidth={8} fill="none" />
        </g>
      )}
      {kind === "aalim" && (
        <g>
          <path d="M276 430 C246 240 380 130 500 130 C620 130 754 240 724 430 C650 386 560 368 500 372 C440 368 350 386 276 430 Z" fill={C.cream} stroke={C.ink} strokeWidth={7} />
          {[0, 1, 2, 3].map((j) => (
            <path key={j} d={`M${300 + j * 10} ${400 - j * 60} C${420} ${330 - j * 70} ${560} ${300 - j * 60} ${700 - j * 20} ${360 - j * 55}`} stroke={C.ink} strokeWidth={3.5} fill="none" opacity={0.75} />
          ))}
          <path d="M300 410 C420 340 600 330 710 400" stroke={C.yel} strokeWidth={12} fill="none" opacity={0.8} />
        </g>
      )}
    </g>
  );
};

// ---------------------------------------------------------------- full body (local box: feet at y=1000)
export type ManLook = { tunic: string; tunicD: string; cloak?: string; head: string; headL: string; skin: string; beard: string; sash?: string };
export const QAATIL: ManLook = { tunic: C.teal, tunicD: C.tealD, cloak: C.blueD, head: C.wrap, headL: C.wrapL, skin: C.pink, beard: C.stub, sash: C.cream };
export const RAAHIB: ManLook = { tunic: "#7a5444", tunicD: "#5a3a30", cloak: "#5a3a30", head: "#7a5444", headL: "#a37a5c", skin: "#f2a492", beard: C.white };
export const AALIM: ManLook = { tunic: "#c9963a", tunicD: "#9c6e22", head: C.cream, headL: "#fff6dc", skin: "#e8907a", beard: C.ink, sash: C.teal };
export const FOLK: ManLook[] = [
  { tunic: C.cream, tunicD: "#cdbd98", head: C.white, headL: "#fff", skin: C.pink, beard: C.ink, sash: C.teal },
  { tunic: C.teal, tunicD: C.tealD, head: C.cream, headL: "#fff", skin: "#e8907a", beard: C.brown, sash: C.yel },
  { tunic: "#c9963a", tunicD: "#9c6e22", head: C.white, headL: "#fff", skin: C.pinkL, beard: C.white },
  { tunic: C.wallPink, tunicD: C.pinkD, head: C.cream, headL: "#fff", skin: "#e8907a", beard: C.ink, sash: C.cream },
];

export const ManFront: React.FC<{ t: number; look?: ManLook; sword?: boolean; walk?: number }> = ({ t, look = QAATIL, sword, walk = 0 }) => {
  const w = Math.sin(t / 5) * 30;
  const w2 = Math.sin(t / 4 + 1) * 20;
  const st = Math.sin(t / 4) * walk;
  return (
    <g>
      {look.cloak && (
        <>
          <path d={`M330 250 C250 400 ${210 - w} 700 ${180 - w} 960 L${330 - w2} ${930 + w2 * 0.3} L670 250 Z`} fill={look.cloak} stroke={C.ink} strokeWidth={7} />
          <path d={`M670 250 C750 400 ${800 - w * 0.5} 700 ${830 - w} 950 L640 920 Z`} fill={look.cloak} stroke={C.ink} strokeWidth={7} />
        </>
      )}
      <g transform={`translate(0 ${-Math.max(0, st) * 30})`}>
        <rect x={410} y={720} width={60} height={250} fill={C.cream} stroke={C.ink} strokeWidth={6} />
        <path d="M392 960 L478 960 L486 1000 L380 1000 Z" fill="#4a2f2a" stroke={C.ink} strokeWidth={6} />
      </g>
      <g transform={`translate(0 ${-Math.max(0, -st) * 30})`}>
        <rect x={530} y={720} width={60} height={250} fill={C.cream} stroke={C.ink} strokeWidth={6} />
        <path d="M522 960 L608 960 L620 1000 L514 1000 Z" fill="#4a2f2a" stroke={C.ink} strokeWidth={6} />
      </g>
      <path d="M340 250 L660 250 L710 790 L290 790 Z" fill={look.tunic} stroke={C.ink} strokeWidth={7} />
      <path d="M420 300 L440 780 M580 300 L560 780" stroke={look.tunicD} strokeWidth={6} />
      {look.sash && (
        <>
          <path d="M318 520 L682 520 L688 570 L312 570 Z" fill={look.sash} stroke={C.ink} strokeWidth={6} />
          <path d={`M520 570 L${540 + w2 * 0.5} 720 L${505 + w2 * 0.5} 715 L495 570 Z`} fill={look.sash} stroke={C.ink} strokeWidth={5} />
        </>
      )}
      <path d="M345 260 C300 380 290 500 300 620 L350 620 C350 500 365 400 390 300 Z" fill={look.tunic} stroke={C.ink} strokeWidth={7} />
      <circle cx={322} cy={640} r={34} fill={look.skin} stroke={C.ink} strokeWidth={6} />
      <path d="M655 260 C700 380 712 500 702 620 L652 620 C652 500 637 400 612 300 Z" fill={look.tunic} stroke={C.ink} strokeWidth={7} />
      {sword && (
        <>
          <path d="M690 660 L760 990 L740 994 L672 664 Z" fill={C.moon} stroke={C.ink} strokeWidth={5} />
          <path d="M640 650 L740 628" stroke={C.yel} strokeWidth={14} strokeLinecap="round" />
        </>
      )}
      <circle cx={680} cy={640} r={34} fill={look.skin} stroke={C.ink} strokeWidth={6} />
      <rect x={455} y={200} width={90} height={70} fill={look.skin} stroke={C.ink} strokeWidth={6} />
      <ellipse cx={500} cy={160} rx={82} ry={98} fill={look.skin} stroke={C.ink} strokeWidth={7} />
      <path d={`M420 170 C425 ${look.beard === C.white ? 300 : 240} 460 ${look.beard === C.white ? 320 : 262} 500 ${look.beard === C.white ? 320 : 262} C540 ${look.beard === C.white ? 320 : 262} 575 240 580 170 C560 200 530 205 500 205 C470 205 440 200 420 170 Z`} fill={look.beard} stroke={C.ink} strokeWidth={4} />
      <path d="M455 150 L485 158 M545 150 L515 158" stroke={C.ink} strokeWidth={9} strokeLinecap="round" />
      <path d="M462 170 L482 172 M518 172 L538 170" stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
      <path d="M416 150 C405 40 595 40 584 150 C550 125 450 125 416 150 Z" fill={look.head} stroke={C.ink} strokeWidth={6} />
      <path d={`M580 110 C620 120 ${640 + w} 160 ${630 + w * 1.3} 210 C610 180 600 150 578 140 Z`} fill={look.head} stroke={C.ink} strokeWidth={5} />
      <path d="M584 120 C596 170 590 220 560 250" stroke={C.yel} strokeWidth={6} fill="none" />
      <path d="M662 270 C705 380 714 500 705 610" stroke={C.yel} strokeWidth={6} fill="none" />
    </g>
  );
};

export const ManBack: React.FC<{ t: number; look?: ManLook; walk?: number }> = ({ t, look = QAATIL, walk = 1 }) => {
  const step = Math.sin(t / 4) * walk;
  const w = Math.sin(t / 5) * 18;
  return (
    <g transform={`translate(0 ${-Math.abs(step) * 10})`}>
      <g transform={`rotate(${step * 10} 440 720)`}>
        <rect x={410} y={720} width={60} height={250} fill={C.cream} stroke={C.ink} strokeWidth={6} />
        <path d="M392 960 L478 960 L486 1000 L380 1000 Z" fill="#4a2f2a" stroke={C.ink} strokeWidth={6} />
      </g>
      <g transform={`rotate(${-step * 10} 560 720)`}>
        <rect x={530} y={720} width={60} height={250} fill={C.cream} stroke={C.ink} strokeWidth={6} />
        <path d="M522 960 L608 960 L620 1000 L514 1000 Z" fill="#4a2f2a" stroke={C.ink} strokeWidth={6} />
      </g>
      <path d={`M320 250 L680 250 C720 500 ${740 + w} 750 ${760 + w} 900 L${240 + w} 900 C260 750 280 500 320 250 Z`} fill={look.cloak ?? look.tunic} stroke={C.ink} strokeWidth={7} />
      <path d={`M420 300 C410 500 ${400 + w} 700 ${390 + w} 890 M580 300 C590 500 ${600 + w} 700 ${610 + w} 890 M500 300 L${500 + w} 895`} stroke={C.ink} strokeWidth={3} opacity={0.6} fill="none" />
      <rect x={455} y={200} width={90} height={70} fill={look.skin} stroke={C.ink} strokeWidth={6} />
      <ellipse cx={500} cy={160} rx={82} ry={98} fill={look.head} stroke={C.ink} strokeWidth={7} />
      <path d="M430 120 C470 100 530 100 570 120 M425 165 C470 145 530 145 575 165" stroke={look.headL} strokeWidth={8} fill="none" />
      <path d={`M500 230 C${490 + w} 300 ${480 + w * 1.5} 360 ${470 + w * 2} 420 L${500 + w * 2} 425 C510 360 515 300 520 232 Z`} fill={look.head} stroke={C.ink} strokeWidth={5} />
      <path d="M320 250 C300 400 285 600 270 880" stroke={C.yel} strokeWidth={7} fill="none" opacity={0.85} />
    </g>
  );
};

/** Side view facing right. fall: 0 standing .. 1 lying face down towards the right; reach: arm forward 0..1. */
export const ManSide: React.FC<{ t: number; look?: ManLook; walk?: number; fall?: number; reach?: number }> = ({ t, look = QAATIL, walk = 1, fall = 0, reach = 0 }) => {
  const st = Math.sin(t / 3.6) * walk * (1 - fall);
  const w = Math.sin(t / 5) * 20;
  const armA = -10 + st * 25 + reach * 105 + fall * 40;
  return (
    <g transform={`rotate(${fall * 84} 600 1000) translate(0 ${-Math.abs(st) * 12})`}>
      {look.cloak && <path d={`M450 250 C380 400 ${330 - w} 700 ${280 - w * 1.5} 930 L520 900 L540 250 Z`} fill={look.cloak} stroke={C.ink} strokeWidth={7} />}
      <g transform={`rotate(${-st * 22} 500 720)`}>
        <rect x={470} y={720} width={60} height={250} fill="#d9caa6" stroke={C.ink} strokeWidth={6} />
        <path d="M462 960 L560 960 L574 1000 L456 1000 Z" fill="#4a2f2a" stroke={C.ink} strokeWidth={6} />
      </g>
      <g transform={`rotate(${st * 22} 500 720)`}>
        <rect x={470} y={720} width={60} height={250} fill={C.cream} stroke={C.ink} strokeWidth={6} />
        <path d="M462 960 L560 960 L574 1000 L456 1000 Z" fill="#4a2f2a" stroke={C.ink} strokeWidth={6} />
      </g>
      <path d="M420 260 L590 260 L620 790 L395 790 Z" fill={look.tunic} stroke={C.ink} strokeWidth={7} />
      {look.sash && <path d="M402 520 L612 520 L616 568 L398 568 Z" fill={look.sash} stroke={C.ink} strokeWidth={6} />}
      <rect x={490} y={200} width={70} height={70} fill={look.skin} stroke={C.ink} strokeWidth={6} />
      <ellipse cx={525} cy={160} rx={78} ry={95} fill={look.skin} stroke={C.ink} strokeWidth={7} />
      <path d="M598 150 C625 170 622 192 600 196" fill={look.skin} stroke={C.ink} strokeWidth={6} />
      <path d="M520 205 C540 250 580 262 600 230 C605 210 590 205 560 205 Z" fill={look.beard} stroke={C.ink} strokeWidth={4} />
      <path d="M560 140 L585 136" stroke={C.ink} strokeWidth={8} strokeLinecap="round" />
      <circle cx={572} cy={156} r={6} fill={C.ink} />
      <path d="M445 150 C440 40 610 40 602 140 C560 118 480 120 445 150 Z" fill={look.head} stroke={C.ink} strokeWidth={6} />
      <path d={`M450 120 C410 130 ${380 - w} 170 ${370 - w * 1.4} 220 C400 190 420 160 452 150 Z`} fill={look.head} stroke={C.ink} strokeWidth={5} />
      <g transform={`rotate(${-armA} 515 290)`}>
        <path d="M485 280 L545 280 L540 600 L490 600 Z" fill={look.tunic} stroke={C.ink} strokeWidth={7} />
        <circle cx={515} cy={625} r={33} fill={look.skin} stroke={C.ink} strokeWidth={6} />
      </g>
      <path d="M592 270 C610 420 620 600 622 780" stroke={C.yel} strokeWidth={6} fill="none" />
    </g>
  );
};

/** A small worshipper for far crowds (bows with phase). */
export const Folk: React.FC<{ x: number; y: number; s: number; look: ManLook; bow?: number }> = ({ x, y, s, look, bow = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-22} y={-70} width={18} height={70} fill={C.cream} stroke={C.ink} strokeWidth={4} />
    <rect x={4} y={-70} width={18} height={70} fill={C.cream} stroke={C.ink} strokeWidth={4} />
    <g transform={`rotate(${-bow * 45} 0 -70)`}>
      <path d="M-32 -60 L32 -60 L28 -165 L-28 -165 Z" fill={look.tunic} stroke={C.ink} strokeWidth={5} />
      <path d="M-30 -150 L-38 -80 M30 -150 L38 -80" stroke={look.tunicD} strokeWidth={12} strokeLinecap="round" />
      <rect x={-9} y={-185} width={18} height={22} fill={look.skin} stroke={C.ink} strokeWidth={4} />
      <circle cx={0} cy={-205} r={26} fill={look.skin} stroke={C.ink} strokeWidth={5} />
      <path d="M-27 -208 C-27 -240 27 -240 27 -208 Z" fill={look.head} stroke={C.ink} strokeWidth={4} />
      <path d="M-20 -195 C-14 -170 14 -170 20 -195" fill={look.beard} stroke={C.ink} strokeWidth={3} />
    </g>
  </g>
);

// ---------------------------------------------------------------- places and props
/** Town silhouette on a horizon. good = cream houses with warm windows and domes; bad = dark jagged towers. */
export const Town: React.FC<{ x: number; y: number; s: number; good: boolean; t: number }> = ({ x, y, s, good, t }) => {
  const n = 9;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {good ? <Glow id={`tg${x | 0}${y | 0}`} cx={0} cy={-120} r={520} color={C.yel} o={0.55} /> : <Glow id={`tb${x | 0}${y | 0}`} cx={0} cy={-120} r={460} color={C.red} o={0.25} />}
      {Array.from({ length: n }, (_, k) => {
        const bx = -400 + k * 90 + (rnd(k + (good ? 1 : 50)) - 0.5) * 30;
        const bh = good ? 90 + rnd(k + 3) * 110 : 140 + rnd(k + 9) * 220;
        const bw = 80 + rnd(k + 5) * 40;
        return (
          <g key={k}>
            {good ? (
              <>
                <rect x={bx} y={-bh} width={bw} height={bh} fill={k % 2 ? C.cream : C.pinkL} stroke={C.ink} strokeWidth={5} />
                {k % 3 === 1 && <path d={`M${bx + 5} ${-bh} C${bx + 5} ${-bh - 60} ${bx + bw - 5} ${-bh - 60} ${bx + bw - 5} ${-bh} Z`} fill={C.yel} stroke={C.ink} strokeWidth={5} />}
                <rect x={bx + bw / 2 - 12} y={-bh + 30} width={24} height={30} rx={10} fill={C.yel} opacity={0.75 + 0.25 * Math.sin(t / 6 + k)} />
              </>
            ) : (
              <>
                <path d={`M${bx} 0 L${bx} ${-bh} L${bx + bw / 2} ${-bh - 50} L${bx + bw} ${-bh} L${bx + bw} 0 Z`} fill={k % 2 ? C.purple : "#2a1f50"} stroke={C.ink} strokeWidth={5} />
                <rect x={bx + bw / 2 - 8} y={-bh + 40} width={16} height={22} fill={C.red} opacity={0.5 + 0.3 * Math.sin(t / 3 + k)} />
                <path d={`M${bx + bw / 2} ${-bh - 50} c-20 -40 30 -60 0 -110`} stroke="#3a3060" strokeWidth={14} fill="none" opacity={0.6} transform={`translate(${Math.sin(t / 8 + k) * 10} 0)`} />
              </>
            )}
          </g>
        );
      })}
      {good &&
        [-300, 330].map((px, k) => (
          <g key={k} transform={`translate(${px} 0) rotate(${Math.sin(t / 9 + k) * 2})`}>
            <path d="M-8 0 C-4 -80 4 -160 0 -220 L12 -220 C14 -160 10 -80 10 0 Z" fill={C.brown} stroke={C.ink} strokeWidth={4} />
            {[0, 1, 2, 3, 4].map((j) => (
              <path key={j} d={`M6 -220 q${-60 + j * 30} -40 ${-90 + j * 45} ${10 + Math.abs(j - 2) * 15}`} stroke={C.teal} strokeWidth={14} fill="none" strokeLinecap="round" />
            ))}
          </g>
        ))}
    </g>
  );
};

/** Hermit's hut: dome of bricks, glowing window, door that opens (0..1). */
export const Hut: React.FC<{ open: number; t: number; seed?: number }> = ({ open, t, seed = 21 }) => {
  const fl = 0.85 + Math.sin(t * 0.8) * 0.08;
  return (
    <g>
      <path d="M300 1270 L300 960 C300 760 820 760 820 960 L820 1270 Z" fill={C.blue} stroke={C.ink} strokeWidth={8} />
      <clipPath id={`hut${seed}`}>
        <path d="M300 1270 L300 960 C300 760 820 760 820 960 L820 1270 Z" />
      </clipPath>
      <g clipPath={`url(#hut${seed})`}>
        <g transform="translate(300 760)">
          <Bricks w={520} h={510} seed={seed} />
        </g>
      </g>
      <path d="M300 960 C300 760 820 760 820 960" stroke={C.wallPink} strokeWidth={12} fill="none" />
      <rect x={690} y={960} width={70} height={90} rx={30} fill={C.yel} stroke={C.ink} strokeWidth={6} opacity={fl} />
      <circle cx={725} cy={1005} r={110} fill={C.yel} opacity={0.18 * fl} />
      <path d="M470 1270 L470 1090 C470 1030 610 1030 610 1090 L610 1270 Z" fill={C.yelL} stroke={C.ink} strokeWidth={7} />
      <path d={`M470 1270 L470 1090 C470 1030 ${470 + 140 * (1 - open)} 1030 ${470 + 140 * (1 - open)} 1090 L${470 + 140 * (1 - open)} 1270 Z`} fill={C.brown} stroke={C.ink} strokeWidth={6} />
      {open > 0 && <path d={`M470 1270 L610 1270 L${760 + 300 * open} 2400 L${320 - 300 * open} 2400 Z`} fill={C.yel} opacity={0.35 * open} />}
    </g>
  );
};

/** Clay oil lamp; tip 0..1 knocks it over and the flame dies. */
export const Lamp: React.FC<{ x: number; y: number; s: number; t: number; tip?: number }> = ({ x, y, s, t, tip = 0 }) => {
  const fl = 1 + Math.sin(t * 1.7) * 0.12 + Math.sin(t * 3.1) * 0.06;
  const flame = Math.max(0, 1 - tip * 1.6);
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(${tip * 70} 120 0)`}>
      {flame > 0 && <Glow id={`lg${x | 0}`} cx={0} cy={-90} r={260 * fl} o={0.45 * flame} />}
      <path d="M-120 -20 C-110 30 110 30 120 -20 C80 -50 -80 -50 -120 -20 Z" fill={C.pinkD} stroke={C.ink} strokeWidth={6} />
      <path d="M100 -30 L170 -55 L160 -20 Z" fill={C.pinkD} stroke={C.ink} strokeWidth={6} />
      <path d="M-120 -20 C-80 0 80 0 120 -20" stroke={C.ink} strokeWidth={3} fill="none" />
      {flame > 0 && (
        <g transform={`translate(165 -60) scale(${flame * fl})`}>
          <path d="M0 0 C-30 -30 -10 -80 0 -110 C10 -80 30 -30 0 0 Z" fill={C.yel} stroke={C.ink} strokeWidth={4} />
          <path d="M0 -8 C-12 -25 -4 -50 0 -64 C4 -50 12 -25 0 -8 Z" fill={C.cream} />
        </g>
      )}
      {tip > 0.6 && <path d="M165 -60 c-10 -40 20 -60 0 -110 c-15 -30 10 -50 0 -80" stroke="#8a86a8" strokeWidth={8} fill="none" opacity={(1 - tip) * 2 + 0.3} />}
    </g>
  );
};

/** Outstretched hand from above, fingers pointing up (towards -y). Local: wrist at (0,0), fingertips ~ y -330. */
export const HandTop: React.FC<{ skin?: string; sleeve?: string; spread?: number }> = ({ skin = C.pink, sleeve = C.teal, spread = 1 }) => (
  <g>
    <path d="M-110 60 L110 60 L130 700 L-130 700 Z" fill={sleeve} stroke={C.ink} strokeWidth={7} />
    <path d="M-90 40 C-110 -60 -100 -150 -80 -170 L85 -170 C110 -140 112 -60 92 40 Z" fill={skin} stroke={C.ink} strokeWidth={7} />
    {[
      [-70, -150, -14],
      [-25, -160, -4],
      [22, -158, 4],
      [64, -142, 12],
    ].map(([fx, fy, a], k) => (
      <g key={k} transform={`rotate(${a * spread} ${fx} ${fy})`}>
        <rect x={fx - 20} y={fy - [130, 165, 155, 120][k]} width={40} height={[140, 175, 165, 130][k]} rx={20} fill={skin} stroke={C.ink} strokeWidth={6} />
        <path d={`M${fx - 12} ${fy - 50} q12 -6 24 0 M${fx - 12} ${fy - 100} q12 -6 24 0`} stroke={C.ink} strokeWidth={3} fill="none" />
        <rect x={fx - 12} y={fy - [130, 165, 155, 120][k] + 6} width={24} height={26} rx={10} fill={C.pinkL} stroke={C.ink} strokeWidth={3} />
      </g>
    ))}
    <g transform={`rotate(${-38 * spread} -88 -40)`}>
      <rect x={-108} y={-160} width={42} height={130} rx={21} fill={skin} stroke={C.ink} strokeWidth={6} />
    </g>
    {Array.from({ length: 10 }, (_, k) => (
      <line key={k} x1={-60 + k * 12} y1={-30 + (k % 3) * 18} x2={-54 + k * 12} y2={-44 + (k % 3) * 18} stroke={C.ink} strokeWidth={2.5} />
    ))}
  </g>
);

/** Pink rocky ground with ink specks from y down. */
export const Ground: React.FC<{ y: number; seed?: number; color?: string; shade?: string }> = ({ y, seed = 0, color = C.pink, shade = C.pinkD }) => (
  <g>
    <rect x={-800} y={y} width={2680} height={3000} fill={color} stroke={C.ink} strokeWidth={7} />
    <rect x={-800} y={y + 220} width={2680} height={3000} fill={shade} opacity={0.4} />
    {Array.from({ length: 40 }, (_, k) => (
      <line key={k} x1={rnd(k + seed) * 1700 - 300} y1={y + 30 + rnd(k + 33 + seed) * 1100} x2={rnd(k + seed) * 1700 - 262} y2={y + 22 + rnd(k + 33 + seed) * 1100} stroke={C.ink} strokeWidth={3} opacity={0.55} />
    ))}
  </g>
);
