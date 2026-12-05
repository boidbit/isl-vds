// Ink kit (owner approved the style on 2026-12-04, test: src/two-d/samples/InkStyleTest.tsx): the "ink + 3 colours"
// look of the owner's reference Short. Cobalt blue / salmon pink / mustard, thick ink lines, extreme close-ups,
// a slow push-in on every shot, smooth dissolves (no flashy whips), "line boil" (lines wobble every 3 frames like hand drawing),
// paper grain. Everything is SVG in a 1080x1920 frame.
//   InkShots    - a scene's shots with smooth dissolves between them (soft dip at scene edges; whip only by request)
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
/**
 * A shot. Transitions (owner, 2026-12-04: "har second screen change, alag alag effect = sir dard"): the DEFAULT is a
 * smooth dissolve (the next shot fades in over ~0.5 s while both cameras keep drifting) and scene edges dip softly
 * through dark. `cut: "whip"` (direction `dir`) is allowed at most once per film, for a shock; never a chain of them.
 */
export type InkShot = { at: number; draw: (t: number, len: number) => React.ReactNode; cut?: "dissolve" | "whip"; dir?: "h" | "v" };
const H = 5; // half a whip
const D = 14; // dissolve length (frames)
const E = 8; // soft dip at scene edges (frames)

export const InkShots: React.FC<{ f: number; id: string; range: [number, number]; shots: InkShot[] }> = ({ f, id, range, shots }) => {
  const last = shots.length - 1;
  const half = (i: number) => (i <= 0 || i > last ? 0 : shots[i].cut === "whip" ? H : D / 2);
  const dip = Math.max(range[0] > 0 ? 1 - clamp01((f - range[0]) / E) : 0, clamp01((f - (range[1] - E)) / E));
  return (
    <g>
      {shots.map((sh, i) => {
        const s0 = sh.at;
        const s1 = i < last ? shots[i + 1].at : range[1];
        if (f < s0 - half(i) || f >= s1 + half(i + 1)) return null;
        let x = 0;
        let y = 0;
        let blur = 0;
        let opacity = 1;
        let bdir = "h";
        const move = (dir: "h" | "v", off: number) => {
          bdir = dir;
          if (dir === "h") x = off * 1080;
          else y = off * 1920;
        };
        if (i > 0 && f < s0 + half(i)) {
          if (sh.cut === "whip") {
            const s = io((f - (s0 - H)) / (2 * H));
            move(sh.dir ?? "h", 1 - s);
            blur = Math.sin(Math.PI * s) * 70;
          } else opacity = io((f - (s0 - D / 2)) / D);
        } else if (i < last && shots[i + 1].cut === "whip" && f >= s1 - H) {
          const s = io((f - (s1 - H)) / (2 * H));
          move(shots[i + 1].dir ?? "h", -s);
          blur = Math.sin(Math.PI * s) * 70;
        }
        const fid = `${id}-${i}`;
        return (
          <g key={i} transform={`translate(${x} ${y})`} opacity={opacity}>
            <defs>
              <clipPath id={`${fid}-c`}>
                <rect x={0} y={0} width={1080} height={1920} />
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
      {dip > 0 && <rect x={0} y={0} width={1080} height={1920} fill="#0a0820" opacity={dip * 0.55} />}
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
export type FaceKind = "qaatil" | "raahib" | "aalim" | "folk";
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

/** Front head for extreme close-ups. Local box ~1000x1300, face centre (500,540). kind "folk" takes its colours from
 * `look` (turban = look.head, beard = look.beard, clothes = look.tunic). */
export const InkFace: React.FC<{ kind: FaceKind; m: Mood; id: string; breath?: number; rim?: string; look?: ManLook }> = ({ kind, m, id, breath = 0, rim = C.yel, look }) => {
  const k =
    kind === "folk"
      ? { skin: look?.skin ?? C.pink, skinD: C.pinkD, cloth: look?.tunic ?? C.teal, clothD: look?.tunicD ?? C.tealD, collar: look?.sash ?? C.cream, brow: C.ink }
      : KIND[kind];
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
        {kind === "folk" && (
          <g>
            <path d={NEAT} fill={look?.beard ?? C.brown} stroke={C.ink} strokeWidth={4} />
            {Array.from({ length: 10 }, (_, j) => (
              <path key={j} d={`M${340 + j * 34} ${720 + Math.abs(j - 4.5) * -8} q5 46 -3 ${70 + (j % 3) * 12}`} stroke={C.ink} strokeWidth={3} fill="none" opacity={0.55} />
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
      {kind === "folk" && (
        <g>
          <path d="M276 430 C246 240 380 130 500 130 C620 130 754 240 724 430 C650 386 560 368 500 372 C440 368 350 386 276 430 Z" fill={look?.head ?? C.cream} stroke={C.ink} strokeWidth={7} />
          {[0, 1, 2, 3].map((j) => (
            <path key={j} d={`M${300 + j * 10} ${400 - j * 60} C${420} ${330 - j * 70} ${560} ${300 - j * 60} ${700 - j * 20} ${360 - j * 55}`} stroke={look?.headL ?? "#fff"} strokeWidth={10} fill="none" opacity={0.8} />
          ))}
          {[0, 1, 2, 3].map((j) => (
            <path key={j} d={`M${300 + j * 10} ${400 - j * 60} C${420} ${330 - j * 70} ${560} ${300 - j * 60} ${700 - j * 20} ${360 - j * 55}`} stroke={C.ink} strokeWidth={3} fill="none" opacity={0.7} />
          ))}
          <path d="M290 420 C250 380 230 470 262 520 C276 470 290 450 300 440 Z" fill={look?.head ?? C.cream} stroke={C.ink} strokeWidth={5} />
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

// ---------------------------------------------------------------- props held in a hand (origin = the fist)
export type HoldProp = "knife" | "sword" | "axe" | "bucket" | "bucket-empty";
/** Axe: handle runs down from the fist (+y), the head at the end; `side` = which way the blade faces (x). */
export const Axe: React.FC<{ side?: number; len?: number }> = ({ side = 1, len = 300 }) => (
  <g>
    <rect x={-10} y={-40} width={20} height={len + 40} rx={8} fill="#8a5a3a" stroke={C.ink} strokeWidth={5} />
    <path d={`M-6 ${-20} L-4 ${len - 20} M4 0 L5 ${len - 40}`} stroke="#5a3a2c" strokeWidth={2.5} />
    <g transform={`translate(0 ${len - 30}) scale(${side} 1)`}>
      <path d="M-14 -34 L40 -40 C78 -48 104 -20 108 10 C110 40 84 66 44 58 L-14 34 Z" fill={C.moon} stroke={C.ink} strokeWidth={6} />
      <path d="M92 -16 C104 4 104 30 90 48" stroke={C.white} strokeWidth={5} fill="none" />
      <rect x={-22} y={-38} width={30} height={76} rx={6} fill="#4a4a6a" stroke={C.ink} strokeWidth={5} />
    </g>
  </g>
);
/** Wooden bucket hanging from the fist by its rope handle; fill 0..1 shows water. */
export const Bucket: React.FC<{ fill?: number; t?: number }> = ({ fill = 0, t = 0 }) => {
  const top = 80;
  const wy = 210 - fill * 120;
  return (
    <g>
      <path d="M-62 92 C-60 0 60 0 62 92" stroke="#8a5a3a" strokeWidth={8} fill="none" />
      <path d={`M-74 ${top} L74 ${top} L58 220 L-58 220 Z`} fill="#c9963a" stroke={C.ink} strokeWidth={6} />
      {fill > 0.02 && <path d={`M${-74 + (wy - top) * 0.11} ${wy} Q0 ${wy - 6 + Math.sin(t / 4) * 4} ${74 - (wy - top) * 0.11} ${wy} L58 220 L-58 220 Z`} fill={C.blueL} stroke={C.ink} strokeWidth={4} />}
      <path d="M-72 112 L72 112 M-64 190 L64 190" stroke="#4a4a6a" strokeWidth={9} />
      <path d="M-30 86 L-24 216 M18 86 L16 216" stroke="#9c6e22" strokeWidth={3} />
    </g>
  );
};

// ---------------------------------------------------------------- full body (local box: feet at y=1000)
/** cap: "topi" white prayer cap, "hair" bare head with short hair, "dupatta" woman's head cover (+ drape), default turban.
 *  beard "none" = no beard (women, boys). */
export type ManLook = { tunic: string; tunicD: string; cloak?: string; head: string; headL: string; skin: string; beard: string; sash?: string; cap?: "topi" | "hair" | "dupatta" };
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

/** Side view facing right, detailed. fall 0..1: 0-0.4 knees buckle (kneel), 0.4-1 the body tips forward until he lies
 * face down towards the right. reach: arm forward 0..1. hold: "knife" in the hand. */
export const ManSide: React.FC<{ t: number; look?: ManLook; walk?: number; fall?: number; reach?: number; hold?: HoldProp }> = ({
  t,
  look = QAATIL,
  walk = 1,
  fall = 0,
  reach = 0,
  hold,
}) => {
  const a = clamp01(fall / 0.4);
  const b = clamp01((fall - 0.4) / 0.6);
  const st = Math.sin(t / 3.6) * walk * (1 - a);
  const w = Math.sin(t / 5) * 20;
  // legs: thigh angle (forward +), knee bend (back +); hip height above the ground
  const thF = 22 * st + 20 * a - 105 * b;
  const thB = -22 * st + 20 * a - 105 * b;
  const knF = Math.max(0, -st) * 25 + 110 * a * (1 - b);
  const knB = Math.max(0, st) * 25 + 110 * a * (1 - b);
  const hipH = 280 - 149 * a - 86 * b;
  const torso = 15 * a * (1 - b) + 86 * b;
  const dx = 60 * b;
  const dy = 280 - hipH - Math.abs(st) * 10;
  const armA = -10 + st * 25 + reach * 105 + a * 30;
  const leg = (th: number, kn: number, back: boolean) => (
    <g transform={`rotate(${-th} 505 720)`}>
      <rect x={478} y={712} width={56} height={152} rx={20} fill={back ? "#d9caa6" : C.cream} stroke={C.ink} strokeWidth={6} />
      <path d="M488 760 L494 840" stroke={C.ink} strokeWidth={2.5} opacity={0.5} />
      <g transform={`rotate(${kn} 506 860)`}>
        <rect x={480} y={852} width={52} height={140} rx={18} fill={back ? "#d9caa6" : C.cream} stroke={C.ink} strokeWidth={6} />
        <path d="M478 968 L534 968" stroke={C.ink} strokeWidth={4} />
        <path d="M470 970 C462 990 470 1004 490 1004 L585 1006 C604 1004 606 990 590 982 L530 972 Z" fill={look.skin} stroke={C.ink} strokeWidth={6} />
        <path d="M466 1004 L606 1008 L604 1018 L466 1016 Z" fill="#4a2f2a" stroke={C.ink} strokeWidth={5} />
        <path d="M512 976 L530 1006 M552 980 L560 1006" stroke="#4a2f2a" strokeWidth={8} />
      </g>
    </g>
  );
  return (
    <g transform={`translate(${dx} ${dy})`}>
      {leg(thB, knB, true)}
      <g transform={`rotate(${torso} 505 720)`}>
        {look.cloak && (
          <g>
            <path d={`M450 250 C380 400 ${330 - w} 700 ${280 - w * 1.5} 930 L520 900 L540 250 Z`} fill={look.cloak} stroke={C.ink} strokeWidth={7} />
            <path d={`M420 420 C390 560 ${360 - w} 720 ${330 - w * 1.2} 900 M470 400 C450 600 ${440 - w * 0.5} 760 ${430 - w} 905`} stroke={C.ink} strokeWidth={3} fill="none" opacity={0.6} />
          </g>
        )}
      </g>
      {leg(thF, knF, false)}
      <g transform={`rotate(${torso} 505 720)`}>
        <path d="M420 260 L590 260 L622 790 L392 790 Z" fill={look.tunic} stroke={C.ink} strokeWidth={7} />
        <path d="M455 300 L440 780 M560 300 L585 780 M505 580 L508 785" stroke={look.tunicD} strokeWidth={5} fill="none" />
        <path d="M398 760 C440 775 560 775 618 760" stroke={C.ink} strokeWidth={3} fill="none" opacity={0.6} />
        {look.sash && (
          <g>
            <path d="M402 520 L612 520 L616 568 L398 568 Z" fill={look.sash} stroke={C.ink} strokeWidth={6} />
            <path d={`M420 565 C${400 - w * 0.6} 620 ${390 - w} 660 ${380 - w * 1.2} 700 L${410 - w} 705 C430 650 440 610 445 568 Z`} fill={look.sash} stroke={C.ink} strokeWidth={5} />
          </g>
        )}
        {/* neck + head in profile */}
        <rect x={490} y={200} width={70} height={75} fill={look.skin} stroke={C.ink} strokeWidth={6} />
        <ellipse cx={525} cy={160} rx={78} ry={95} fill={look.skin} stroke={C.ink} strokeWidth={7} />
        <path d="M596 130 C618 150 628 172 604 196 C612 204 608 214 596 214" fill={look.skin} stroke={C.ink} strokeWidth={6} />
        <ellipse cx={500} cy={170} rx={20} ry={30} fill={look.skin} stroke={C.ink} strokeWidth={5} />
        <path d="M494 160 C504 166 504 178 496 184" stroke={C.ink} strokeWidth={3} fill="none" />
        <path d={`M520 196 C${530} ${look.beard === C.white ? 300 : 255} 580 ${look.beard === C.white ? 300 : 265} 602 226 C606 214 596 214 580 216 C560 214 540 205 520 196 Z`} fill={look.beard} stroke={C.ink} strokeWidth={4} />
        {Array.from({ length: 8 }, (_, k) => (
          <line key={k} x1={530 + k * 8} y1={215 + (k % 3) * 10} x2={532 + k * 8} y2={226 + (k % 3) * 10} stroke={C.ink} strokeWidth={2.5} opacity={0.7} />
        ))}
        <path d="M582 222 C590 226 598 226 604 222" stroke={C.ink} strokeWidth={4} fill="none" />
        <path d="M556 134 L590 128" stroke={C.ink} strokeWidth={9} strokeLinecap="round" />
        <path d="M562 152 C570 146 582 146 588 152 C582 160 570 160 562 152 Z" fill={C.cream} stroke={C.ink} strokeWidth={3} />
        <circle cx={578} cy={153} r={5} fill={C.ink} />
        <path d="M560 168 C570 174 582 174 590 168" stroke={C.ink} strokeWidth={2.5} fill="none" />
        <path d="M445 150 C440 40 610 40 602 140 C560 118 480 120 445 150 Z" fill={look.head} stroke={C.ink} strokeWidth={6} />
        <path d="M460 112 C500 92 560 92 596 114 M452 136 C500 118 560 116 600 132" stroke={look.headL} strokeWidth={7} fill="none" />
        <path d={`M450 120 C410 130 ${380 - w} 170 ${370 - w * 1.4} 220 C400 190 420 160 452 150 Z`} fill={look.head} stroke={C.ink} strokeWidth={5} />
        {/* arm */}
        <g transform={`rotate(${-armA} 515 290)`}>
          <path d="M482 280 L548 280 L542 590 L488 590 Z" fill={look.tunic} stroke={C.ink} strokeWidth={7} />
          <path d="M486 560 L544 560" stroke={look.tunicD} strokeWidth={8} />
          <path d="M490 590 C480 620 486 650 512 660 C540 664 552 640 546 610 L540 590 Z" fill={look.skin} stroke={C.ink} strokeWidth={6} />
          <path d="M500 640 L498 668 M514 646 L514 676 M528 642 L530 670" stroke={C.ink} strokeWidth={4} strokeLinecap="round" />
          {hold === "axe" && (
            <g transform="translate(515 650)">
              <Axe side={-1} />
            </g>
          )}
          {(hold === "bucket" || hold === "bucket-empty") && (
            <g transform={`translate(515 650) rotate(${armA})`}>
              <Bucket fill={hold === "bucket" ? 0.7 : 0} />
            </g>
          )}
          {hold === "knife" && (
            <g transform="translate(515 640)">
              <rect x={-12} y={-10} width={24} height={60} fill="#4a2f2a" stroke={C.ink} strokeWidth={4} />
              <rect x={-26} y={46} width={52} height={12} fill={C.yel} stroke={C.ink} strokeWidth={3} />
              <path d="M-12 58 L0 220 L12 58 Z" fill={C.moon} stroke={C.ink} strokeWidth={4} />
            </g>
          )}
        </g>
        <path d="M592 270 C610 420 620 600 622 780" stroke={C.yel} strokeWidth={6} fill="none" />
      </g>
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
/** One house with depth: front, shaded side, roof, parapet, beam ends, arched door, windows, brick marks. */
const House: React.FC<{ x: number; w: number; h: number; c: string; seed: number; t: number; dome?: boolean; awning?: boolean; stairs?: boolean }> = ({ x, w, h, c, seed, t, dome, awning, stairs }) => {
  const d = w * 0.28;
  const glow = 0.75 + 0.25 * Math.sin(t / 6 + seed);
  return (
    <g>
      <path d={`M${x + w} 0 L${x + w + d} ${-d * 0.6} L${x + w + d} ${-h - d * 0.6} L${x + w} ${-h} Z`} fill={C.pinkD} stroke={C.ink} strokeWidth={4} />
      <path d={`M${x} ${-h} L${x + w} ${-h} L${x + w + d} ${-h - d * 0.6} L${x + d} ${-h - d * 0.6} Z`} fill={C.yelL} stroke={C.ink} strokeWidth={4} />
      <rect x={x} y={-h} width={w} height={h} fill={c} stroke={C.ink} strokeWidth={5} />
      {Array.from({ length: Math.floor(w / 22) }, (_, k) => (k % 2 ? <rect key={k} x={x + k * 22} y={-h - 12} width={22} height={12} fill={c} stroke={C.ink} strokeWidth={3} /> : null))}
      {[0.2, 0.5, 0.8].map((u, k) => (
        <rect key={k} x={x + w * u - 5} y={-h + 18} width={10} height={14} fill={C.brown} stroke={C.ink} strokeWidth={2} />
      ))}
      {Array.from({ length: 6 }, (_, k) => (
        <path key={k} d={`M${x + 10 + rnd(seed + k) * (w - 30)} ${-h + 40 + rnd(seed + k + 9) * (h - 80)} l14 0 m-20 10 l14 0`} stroke={C.ink} strokeWidth={2} opacity={0.45} />
      ))}
      <path d={`M${x + w / 2 - 16} 0 L${x + w / 2 - 16} -44 C${x + w / 2 - 16} -64 ${x + w / 2 + 16} -64 ${x + w / 2 + 16} -44 L${x + w / 2 + 16} 0 Z`} fill={C.brown} stroke={C.ink} strokeWidth={4} />
      <path d={`M${x + w / 2 - 22} 0 L${x + w / 2 - 22} -46 C${x + w / 2 - 22} -72 ${x + w / 2 + 22} -72 ${x + w / 2 + 22} -46 L${x + w / 2 + 22} 0`} stroke={C.cream} strokeWidth={4} fill="none" />
      {h > 110 &&
        [0.25, 0.75].map((u, k) => (
          <g key={k}>
            <path d={`M${x + w * u - 10} ${-h + 70} L${x + w * u - 10} ${-h + 52} C${x + w * u - 10} ${-h + 40} ${x + w * u + 10} ${-h + 40} ${x + w * u + 10} ${-h + 52} L${x + w * u + 10} ${-h + 70} Z`} fill={C.yel} opacity={glow} stroke={C.ink} strokeWidth={3} />
            <rect x={x + w * u - 18} y={-h + 70} width={36} height={6} fill={C.brown} stroke={C.ink} strokeWidth={2} />
          </g>
        ))}
      {dome && (
        <g>
          <path d={`M${x + 8} ${-h} C${x + 8} ${-h - w * 0.7} ${x + w - 8} ${-h - w * 0.7} ${x + w - 8} ${-h} Z`} fill={C.yel} stroke={C.ink} strokeWidth={5} />
          <path d={`M${x + w * 0.3} ${-h - w * 0.35} C${x + w * 0.4} ${-h - w * 0.5} ${x + w * 0.6} ${-h - w * 0.52} ${x + w * 0.7} ${-h - w * 0.4}`} stroke={C.yelL} strokeWidth={6} fill="none" />
          <line x1={x + w / 2} y1={-h - w * 0.52} x2={x + w / 2} y2={-h - w * 0.52 - 30} stroke={C.ink} strokeWidth={4} />
          <circle cx={x + w / 2} cy={-h - w * 0.52 - 34} r={7} fill={C.yel} stroke={C.ink} strokeWidth={3} />
        </g>
      )}
      {awning && (
        <g transform={`translate(0 ${Math.sin(t / 7 + seed) * 2})`}>
          <path d={`M${x + w / 2 - 46} -80 L${x + w / 2 + 46} -80 L${x + w / 2 + 56} -56 L${x + w / 2 - 56} -56 Z`} fill={C.teal} stroke={C.ink} strokeWidth={4} />
          {[-36, -12, 12, 36].map((ox, k) => (
            <path key={k} d={`M${x + w / 2 + ox} -80 l4 24`} stroke={C.cream} strokeWidth={8} />
          ))}
        </g>
      )}
      {stairs && <path d={`M${x + w} 0 L${x + w + 60} 0 L${x + w + 60} -20 L${x + w + 40} -20 L${x + w + 40} -40 L${x + w + 20} -40 L${x + w + 20} -60 L${x + w} -60`} fill={C.cream} stroke={C.ink} strokeWidth={4} />}
    </g>
  );
};

/** A town on a horizon (ground at y=0, ~1000 wide at s=1). good = layered houses, domes, palms, lanterns, washing line,
 * people walking; bad = leaning broken towers, red slit windows, dead trees, crows, smoke, a spiked fence. */
export const Town: React.FC<{ x: number; y: number; s: number; good: boolean; t: number }> = ({ x, y, s, good, t }) => {
  const id = `${good ? "tg" : "tb"}${x | 0}${y | 0}`;
  if (good) {
    const mid = [
      { x: -470, w: 120, h: 150, c: C.cream },
      { x: -330, w: 100, h: 210, c: C.pinkL, dome: true },
      { x: -205, w: 140, h: 130, c: C.wallPink, awning: true },
      { x: -40, w: 110, h: 240, c: C.cream, dome: true },
      { x: 95, w: 130, h: 160, c: C.pinkL, stairs: true },
      { x: 270, w: 105, h: 200, c: C.cream },
      { x: 395, w: 120, h: 140, c: C.wallPink, awning: true },
    ];
    return (
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <Glow id={id} cx={0} cy={-160} r={620} color={C.yel} o={0.55} />
        {Array.from({ length: 13 }, (_, k) => (
          <rect key={k} x={-520 + k * 82} y={-(150 + rnd(k + 3) * 120) - 40} width={70} height={150 + rnd(k + 3) * 120} fill="#e7b9b4" stroke={C.ink} strokeWidth={2} opacity={0.7} />
        ))}
        {mid.map((m, k) => (
          <House key={k} {...m} seed={k * 7} t={t} />
        ))}
        <path d={`M-85 -150 Q-20 ${-120 + Math.sin(t / 8) * 6} 50 -170`} stroke={C.ink} strokeWidth={2} fill="none" />
        {[-60, -30, 0, 25].map((cx, k) => (
          <rect key={k} x={cx} y={-142 + Math.abs(cx + 20) * 0.1} width={18} height={26} fill={[C.teal, C.yel, C.cream, C.wallPink][k]} stroke={C.ink} strokeWidth={2} transform={`rotate(${Math.sin(t / 6 + k) * 6} ${cx + 9} -142)`} />
        ))}
        {[-140, 180].map((lx, k) => (
          <g key={k} transform={`rotate(${Math.sin(t / 9 + k) * 6} ${lx} -90)`}>
            <line x1={lx} y1={-90} x2={lx} y2={-70} stroke={C.ink} strokeWidth={3} />
            <rect x={lx - 9} y={-70} width={18} height={24} rx={4} fill={C.yel} stroke={C.ink} strokeWidth={3} />
          </g>
        ))}
        {[-430, 300, 520].map((px, k) => (
          <g key={k} transform={`translate(${px} 0) rotate(${Math.sin(t / 9 + k) * 2}) scale(${k === 2 ? 0.8 : 1})`}>
            <path d="M-8 0 C-4 -80 4 -160 0 -240 L12 -240 C14 -160 10 -80 10 0 Z" fill={C.brown} stroke={C.ink} strokeWidth={4} />
            {[0, 1, 2, 3, 4, 5].map((j) => (
              <path key={j} d={`M6 -240 q${-70 + j * 28} -44 ${-100 + j * 40} ${12 + Math.abs(j - 2.5) * 14}`} stroke={j % 2 ? C.teal : C.tealD} strokeWidth={14} fill="none" strokeLinecap="round" />
            ))}
          </g>
        ))}
        {Array.from({ length: 5 }, (_, k) => {
          const px = ((t * (1.5 + k * 0.4) + k * 230) % 1000) - 500;
          return <Folk key={k} x={px} y={6} s={0.32} look={FOLK[k % 4]} />;
        })}
        <path d="M-560 0 L560 0" stroke={C.ink} strokeWidth={5} />
      </g>
    );
  }
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <Glow id={id} cx={0} cy={-160} r={560} color={C.red} o={0.28} />
      {Array.from({ length: 12 }, (_, k) => (
        <path key={k} d={`M${-520 + k * 90} -40 L${-520 + k * 90} ${-160 - rnd(k) * 140} L${-490 + k * 90} ${-200 - rnd(k) * 140} L${-450 + k * 90} -40 Z`} fill="#2a2058" opacity={0.8} />
      ))}
      {Array.from({ length: 7 }, (_, k) => {
        const bx = -440 + k * 130 + (rnd(k + 50) - 0.5) * 30;
        const bh = 180 + rnd(k + 9) * 230;
        const bw = 80 + rnd(k + 5) * 40;
        const lean = (rnd(k + 2) - 0.5) * 10;
        return (
          <g key={k} transform={`skewX(${lean})`}>
            <path d={`M${bx + bw} 0 L${bx + bw + 24} -14 L${bx + bw + 24} ${-bh - 14} L${bx + bw} ${-bh} Z`} fill="#1d1640" stroke={C.ink} strokeWidth={4} />
            <path d={`M${bx} 0 L${bx} ${-bh} L${bx + bw * 0.2} ${-bh - 30} L${bx + bw * 0.4} ${-bh + 6} L${bx + bw * 0.6} ${-bh - 46} L${bx + bw * 0.8} ${-bh - 4} L${bx + bw} ${-bh - 20} L${bx + bw} 0 Z`} fill={k % 2 ? C.purple : "#2a1f50"} stroke={C.ink} strokeWidth={5} />
            {[0.3, 0.55, 0.8].map((u, j) => (
              <rect key={j} x={bx + bw / 2 - 5} y={-bh * u} width={10} height={26} fill={C.red} opacity={0.45 + 0.35 * Math.sin(t / 3 + k + j)} />
            ))}
            <path d={`M${bx + 12} ${-bh * 0.4} l18 20 l-10 18 l16 22`} stroke={C.ink} strokeWidth={3} fill="none" />
            <path d={`M${bx + bw / 2} ${-bh - 30} c-24 -40 34 -64 0 -120 c-20 -34 20 -50 0 -90`} stroke="#3a3060" strokeWidth={16} fill="none" opacity={0.55} transform={`translate(${Math.sin(t / 8 + k) * 12} ${-((t * 0.6) % 20)})`} />
          </g>
        );
      })}
      {[-480, 470].map((tx2, k) => (
        <g key={k} transform={`translate(${tx2} 0)`} stroke={C.ink} fill="none" strokeLinecap="round">
          <path d="M0 0 L4 -160 M3 -80 L-40 -130 M4 -120 L40 -170 M-20 -110 L-30 -150 M24 -150 L50 -150" strokeWidth={9} />
        </g>
      ))}
      {Array.from({ length: 4 }, (_, k) => {
        const a = t / 20 + k * 1.6;
        return <path key={k} d={`M${Math.cos(a) * 260} ${-420 + Math.sin(a) * 50} l-14 -10 l-14 10`} stroke={C.ink} strokeWidth={5} fill="none" />;
      })}
      {Array.from({ length: 24 }, (_, k) => (
        <path key={k} d={`M${-520 + k * 45} 0 L${-520 + k * 45} -60 L${-526 + k * 45} -72 M${-520 + k * 45} -60 L${-514 + k * 45} -72`} stroke={C.ink} strokeWidth={5} fill="none" />
      ))}
      <path d="M-540 -40 L540 -40" stroke={C.ink} strokeWidth={5} />
      <path d="M-560 0 L560 0" stroke={C.ink} strokeWidth={5} />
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

// ---------------------------------------------------------------- full-body front figure with poses + shadow
/** Arm pose for ManFull: sh = shoulder angle (deg, 0 hangs down, + swings outward), el = elbow bend (deg, - folds the
 * forearm inward/up), open = open palm (1) or fist (0). */
export type ArmPose = { sh: number; el: number; open?: number };
export const ARMS = {
  down: { sh: 8, el: 0, open: 0.6 },
  ask: { sh: 18, el: -95, open: 1 },
  raise: { sh: 35, el: -150, open: 1 },
  point: { sh: 88, el: -4, open: 0 },
  fist: { sh: 12, el: -20, open: 0 },
  chest: { sh: 6, el: -128, open: 1 },
  pray: { sh: 10, el: -112, open: 1 },
  up: { sh: 120, el: -30, open: 1 },
} satisfies Record<string, ArmPose>;
export type FullMood = { eye: number; brow: number; mouth: number; turn?: number; lookX?: number; lookY?: number; smile?: number };
const CALM: FullMood = { eye: 0.8, brow: 0, mouth: 0 };

const FullArm: React.FC<{ side: -1 | 1; p: ArmPose; look: ManLook; hold?: HoldProp }> = ({ side, p, look, hold }) => {
  const sx = side < 0 ? 352 : 648;
  const sh = side < 0 ? p.sh : -p.sh;
  const el = side < 0 ? p.el : -p.el;
  const open = p.open ?? 0.6;
  return (
    <g transform={`rotate(${sh} ${sx} 270)`}>
      <path d={`M${sx - 40} 262 L${sx + 40} 262 L${sx + 36} 470 L${sx - 36} 470 Z`} fill={look.tunic} stroke={C.ink} strokeWidth={7} />
      <path d={`M${sx - 10} 300 L${sx - 14} 460`} stroke={look.tunicD} strokeWidth={5} />
      <g transform={`rotate(${el} ${sx} 462)`}>
        <path d={`M${sx - 36} 458 L${sx + 36} 458 L${sx + 30} 640 L${sx - 30} 640 Z`} fill={look.tunic} stroke={C.ink} strokeWidth={7} />
        <path d={`M${sx - 32} 615 L${sx + 32} 615`} stroke={look.tunicD} strokeWidth={9} />
        {open > 0.5 ? (
          <g>
            <path d={`M${sx - 30} 640 C${sx - 40} 690 ${sx - 30} 720 ${sx} 724 C${sx + 30} 720 ${sx + 40} 690 ${sx + 30} 640 Z`} fill={look.skin} stroke={C.ink} strokeWidth={6} />
            {[-18, -6, 6, 18].map((fx, k) => (
              <rect key={k} x={sx + fx - 7} y={700} width={14} height={[38, 46, 44, 34][k]} rx={7} fill={look.skin} stroke={C.ink} strokeWidth={4} />
            ))}
            <rect x={sx - side * 34 - 8} y={650} width={16} height={44} rx={8} fill={look.skin} stroke={C.ink} strokeWidth={4} transform={`rotate(${side * 30} ${sx - side * 30} 660)`} />
          </g>
        ) : (
          <g>
            <circle cx={sx} cy={668} r={36} fill={look.skin} stroke={C.ink} strokeWidth={6} />
            <path d={`M${sx - 22} 660 L${sx + 22} 660 M${sx - 24} 676 L${sx + 24} 676`} stroke={C.ink} strokeWidth={3} />
          </g>
        )}
        {hold === "knife" && (
          <g transform={`translate(${sx} 668)`}>
            <path d="M-6 20 L0 190 L6 20 Z" fill={C.moon} stroke={C.ink} strokeWidth={4} />
            <rect x={-22} y={14} width={44} height={10} fill={C.yel} stroke={C.ink} strokeWidth={3} />
          </g>
        )}
        {hold === "axe" && (
          <g transform={`translate(${sx} 668)`}>
            <Axe side={side} />
          </g>
        )}
        {hold === "bucket" && (
          <g transform={`translate(${sx} 668)`}>
            <Bucket fill={0.7} />
          </g>
        )}
        {hold === "bucket-empty" && (
          <g transform={`translate(${sx} 668)`}>
            <Bucket fill={0} />
          </g>
        )}
        {hold === "sword" && (
          <g transform={`translate(${sx} 668)`}>
            <path d="M-12 20 L-4 340 L12 340 L12 20 Z" fill={C.moon} stroke={C.ink} strokeWidth={5} />
            <rect x={-46} y={12} width={92} height={14} rx={6} fill={C.yel} stroke={C.ink} strokeWidth={4} />
          </g>
        )}
      </g>
    </g>
  );
};

/** Full-body front figure with a readable face (kind sets head/beard), poseable arms and walk. Feet at y=1000. */
export const ManFull: React.FC<{
  t: number;
  kind?: FaceKind | "folk";
  look?: ManLook;
  mood?: FullMood;
  l?: ArmPose;
  r?: ArmPose;
  holdR?: HoldProp;
  walk?: number;
  sway?: number;
  /** a child: shorter body, bigger head (feet stay at y=1000) */
  kid?: boolean;
}> = ({ t, kind = "qaatil", look = QAATIL, mood = CALM, l = ARMS.down, r = ARMS.down, holdR, walk = 0, sway = 0, kid = false }) => {
  const w = Math.sin(t / 5) * 26;
  const w2 = Math.sin(t / 4 + 1) * 16;
  const st = Math.sin(t / 4) * walk;
  const tx = (mood.turn ?? 0) * 22;
  const lx = (mood.lookX ?? 0) * 5 + tx * 0.3;
  const ly = (mood.lookY ?? 0) * 3;
  const o = mood.eye;
  const sm = mood.smile ?? 0;
  const breath = Math.sin(t / 9) * 3;
  const eye = (cx: number, side: number) => (
    <g>
      <path d={`M${cx - 15} 150 C${cx - 7} ${150 - 10 * o} ${cx + 7} ${150 - 10 * o} ${cx + 15} 150 C${cx + 7} ${150 + 6 * o} ${cx - 7} ${150 + 6 * o} ${cx - 15} 150 Z`} fill={o > 0.1 ? C.cream : "none"} stroke={C.ink} strokeWidth={3} />
      {o > 0.1 && <circle cx={cx + lx} cy={149 + ly} r={4.5} fill={C.ink} />}
      <path d={`M${cx - 16} 150 C${cx - 7} ${149 - 11 * o} ${cx + 7} ${149 - 11 * o} ${cx + 16} 150`} stroke={C.ink} strokeWidth={5} fill="none" strokeLinecap="round" />
      <path
        d={`M${cx + side * 20} ${128 + mood.brow * -3} L${cx - side * 16} ${130 - mood.brow * 6 + (mood.brow < 0 ? -mood.brow * 10 : 0)}`}
        stroke={kind === "raahib" ? C.white : C.ink}
        strokeWidth={kind === "raahib" ? 10 : 8}
        strokeLinecap="round"
      />
    </g>
  );
  const longBeard = kind === "raahib";
  const cap = look.cap;
  const noBeard = look.beard === "none";
  // child: body squashed to 0.74 towards the feet; head moved down onto the neck and enlarged
  const bodyT = kid ? "translate(500 1000) scale(1 0.74) translate(-500 -1000)" : undefined;
  const headT = kid ? "translate(0 192) translate(500 262) scale(1.12) translate(-500 -262)" : undefined;
  return (
    <g transform={`rotate(${sway} 500 1000)`}>
      <g transform={bodyT}>
      {cap === "dupatta" && (
        <path d={`M410 150 C380 320 330 560 ${300 - w * 0.4} 840 L${700 - w * 0.4} 840 C670 560 620 320 590 150 Z`} fill={look.head} stroke={C.ink} strokeWidth={7} />
      )}
      {kind === "raahib" && <path d="M380 120 C360 300 330 600 300 900 L700 900 C670 600 640 300 620 120 Z" fill={look.cloak ?? look.tunic} stroke={C.ink} strokeWidth={7} />}
      {look.cloak && kind !== "raahib" && (
        <>
          <path d={`M330 250 C250 400 ${210 - w} 700 ${180 - w} 960 L${330 - w2} ${930 + w2 * 0.3} L670 250 Z`} fill={look.cloak} stroke={C.ink} strokeWidth={7} />
          <path d={`M670 250 C750 400 ${800 - w * 0.5} 700 ${830 - w} 950 L640 920 Z`} fill={look.cloak} stroke={C.ink} strokeWidth={7} />
          <path d={`M300 420 C270 600 ${240 - w} 760 ${220 - w} 930 M720 420 C750 600 ${770 - w * 0.5} 760 ${790 - w} 930`} stroke={C.ink} strokeWidth={3} opacity={0.6} fill="none" />
        </>
      )}
      {/* legs + sandals */}
      {[
        [410, Math.max(0, st)],
        [530, Math.max(0, -st)],
      ].map(([x, up], k) => (
        <g key={k} transform={`translate(0 ${-up * 34})`}>
          <path d={`M${x} 760 L${x + 60} 760 L${x + 58} 965 L${x + 2} 965 Z`} fill={C.cream} stroke={C.ink} strokeWidth={6} />
          <path d={`M${x + 18} 800 L${x + 20} 950`} stroke={C.ink} strokeWidth={2.5} opacity={0.45} />
          <path d={`M${x - 12} 975 C${x - 14} 955 ${x + 74} 955 ${x + 72} 975 L${x + 76} 998 L${x - 16} 998 Z`} fill={look.skin} stroke={C.ink} strokeWidth={5} />
          <path d={`M${x - 18} 996 L${x + 78} 996 L${x + 80} 1006 L${x - 20} 1006 Z`} fill="#4a2f2a" stroke={C.ink} strokeWidth={4} />
          <path d={`M${x + 4} 962 L${x + 30} 996 M${x + 56} 962 L${x + 30} 996`} stroke="#4a2f2a" strokeWidth={7} />
        </g>
      ))}
      {/* tunic */}
      <g transform={`translate(0 ${breath * 0.3})`}>
        <path d="M340 250 L660 250 L712 800 L288 800 Z" fill={look.tunic} stroke={C.ink} strokeWidth={7} />
        <path d="M420 300 L400 790 M580 300 L600 790 M500 600 L500 795 M350 640 C380 700 360 760 330 795 M650 640 C620 700 640 760 670 795" stroke={look.tunicD} strokeWidth={5} fill="none" />
        <path d="M292 780 C400 800 600 800 708 780" stroke={C.ink} strokeWidth={3} fill="none" opacity={0.5} />
        <path d="M430 250 L500 330 L570 250" fill={kind === "aalim" ? C.cream : look.tunicD} stroke={C.ink} strokeWidth={5} />
        {look.sash && (
          <>
            <path d="M318 520 L682 520 L688 570 L312 570 Z" fill={look.sash} stroke={C.ink} strokeWidth={6} />
            <path d={`M520 570 L${540 + w2 * 0.5} 720 L${505 + w2 * 0.5} 715 L495 570 Z`} fill={look.sash} stroke={C.ink} strokeWidth={5} />
            <path d={`M${520 + w2 * 0.5} 715 l-6 22 M${532 + w2 * 0.5} 717 l0 22`} stroke={C.ink} strokeWidth={3} />
          </>
        )}
      </g>
      <FullArm side={-1} p={l} look={look} />
      <FullArm side={1} p={r} look={look} hold={holdR} />
      </g>
      {/* head */}
      <g transform={headT}>
      <g transform={`translate(0 ${breath * 0.5})`}>
        <rect x={462} y={200} width={76} height={66} fill={look.skin} stroke={C.ink} strokeWidth={6} />
        <ellipse cx={418 - tx * 0.3} cy={160} rx={14} ry={24} fill={look.skin} stroke={C.ink} strokeWidth={5} />
        <ellipse cx={582 - tx * 0.3} cy={160} rx={14} ry={24} fill={look.skin} stroke={C.ink} strokeWidth={5} />
        <ellipse cx={500} cy={158} rx={80} ry={96} fill={look.skin} stroke={C.ink} strokeWidth={7} />
        <path d={`M424 120 C430 200 440 230 460 246`} stroke={C.pinkD} strokeWidth={14} fill="none" opacity={0.35} />
        <g transform={`translate(${tx} 0)`}>
          {kind === "qaatil" && <path d="M444 170 L462 200" stroke={C.pinkL} strokeWidth={5} strokeLinecap="round" />}
          {noBeard ? null : longBeard ? (
            <path d="M424 176 C426 260 456 320 500 326 C544 320 574 260 576 176 C560 200 530 204 500 204 C470 204 440 200 424 176 Z" fill={C.white} stroke={C.ink} strokeWidth={4} />
          ) : (
            <path d={`M422 172 C428 236 462 262 500 262 C538 262 572 236 578 172 C560 200 530 204 500 204 C470 204 440 200 422 172 Z`} fill={look.beard} stroke={C.ink} strokeWidth={4} opacity={kind === "qaatil" ? 0.85 : 1} />
          )}
          {kind === "qaatil" &&
            Array.from({ length: 22 }, (_, k) => (
              <line key={k} x1={432 + rnd(k) * 136} y1={190 + rnd(k + 9) * 60} x2={433 + rnd(k) * 136} y2={196 + rnd(k + 9) * 60} stroke={C.ink} strokeWidth={2.2} />
            ))}
          {longBeard && Array.from({ length: 8 }, (_, k) => <path key={k} d={`M${448 + k * 14} 230 q5 30 -1 60`} stroke="#8c94c4" strokeWidth={2.5} fill="none" />)}
          {eye(468, -1)}
          {eye(532, 1)}
          <path d="M496 156 C492 176 484 186 490 192 C496 198 506 198 512 192" fill={look.skin} stroke={C.ink} strokeWidth={4} />
          {kind === "raahib" && <path d="M440 108 C470 100 530 100 560 108 M446 122 C470 116 530 116 554 122" stroke={C.ink} strokeWidth={2.5} fill="none" />}
          {!noBeard && <path d="M470 205 C484 196 516 196 530 205 C520 212 480 212 470 205 Z" fill={longBeard ? C.white : C.ink} stroke={C.ink} strokeWidth={2} />}
          {mood.mouth > 0.05 ? (
            <ellipse cx={500} cy={220} rx={12 + sm * 4} ry={3 + mood.mouth * 9} fill="#3a1a2e" stroke={C.ink} strokeWidth={3} />
          ) : (
            <path d={`M484 ${220 - sm * 2} C494 ${224 + sm * 6} 506 ${224 + sm * 6} 516 ${220 - sm * 2}`} stroke={C.ink} strokeWidth={4} fill="none" />
          )}
        </g>
        {kind === "qaatil" && (
          <g>
            <path d="M416 150 C405 40 595 40 584 150 C550 125 450 125 416 150 Z" fill={look.head} stroke={C.ink} strokeWidth={6} />
            <path d="M430 104 C470 84 530 84 570 104 M422 130 C470 112 530 112 580 130" stroke={look.headL} strokeWidth={7} fill="none" />
            <path d={`M580 110 C620 120 ${640 + w} 160 ${630 + w * 1.3} 210 C610 180 600 150 578 140 Z`} fill={look.head} stroke={C.ink} strokeWidth={5} />
          </g>
        )}
        {kind === "raahib" && (
          <path d="M404 190 C386 40 614 40 596 190 C590 120 560 82 500 82 C440 82 410 120 404 190 Z" fill={look.cloak ?? look.tunic} stroke={C.ink} strokeWidth={6} />
        )}
        {cap === "topi" && (
          <g>
            <path d="M424 112 C426 58 574 58 576 112 C540 100 460 100 424 112 Z" fill={look.head} stroke={C.ink} strokeWidth={6} />
            <path d="M434 96 C470 86 530 86 566 96 M446 78 C480 70 520 70 554 78" stroke={look.headL} strokeWidth={4} fill="none" opacity={0.8} />
            <path d="M432 100 L568 100" stroke={C.ink} strokeWidth={2.5} strokeDasharray="6 7" opacity={0.6} />
          </g>
        )}
        {cap === "hair" && (
          <path d="M418 150 C404 70 440 54 500 54 C560 54 596 70 582 150 C572 116 556 100 540 108 C510 96 470 96 444 112 C432 120 424 132 418 150 Z" fill={look.head} stroke={C.ink} strokeWidth={6} />
        )}
        {cap === "dupatta" && (
          <g>
            <path d="M402 200 C380 30 620 30 598 200 C592 120 560 76 500 76 C440 76 408 120 402 200 Z" fill={look.head} stroke={C.ink} strokeWidth={6} />
            <path d="M412 170 C420 110 460 86 500 86" stroke={look.headL} strokeWidth={5} fill="none" opacity={0.8} />
            <path d="M402 200 C400 240 420 262 450 270 L550 270 C580 262 600 240 598 200" fill="none" stroke={look.head} strokeWidth={22} />
          </g>
        )}
        {!cap && (kind === "aalim" || kind === "folk") && (
          <g>
            <path d="M412 140 C396 50 450 20 500 20 C550 20 604 50 588 140 C560 118 440 118 412 140 Z" fill={look.head} stroke={C.ink} strokeWidth={6} />
            <path d="M420 112 C470 70 540 64 584 100 M418 132 C470 96 540 90 586 124" stroke={C.ink} strokeWidth={3} fill="none" opacity={0.7} />
          </g>
        )}
        <path d="M584 120 C596 170 590 220 560 250" stroke={C.yel} strokeWidth={6} fill="none" />
      </g>
      </g>
      <path d="M662 270 C705 380 714 500 712 790" stroke={C.yel} strokeWidth={6} fill="none" opacity={0.8} />
    </g>
  );
};

/** Turns anything drawn inside into a soft dark shadow (for violence shown only as shadow, and cast shadows). */
export const InkShadow: React.FC<{ id: string; children: React.ReactNode; color?: string; o?: number; transform?: string }> = ({ id, children, color = "#24163a", o = 0.85, transform }) => (
  <g transform={transform}>
    <filter id={id} x="-20%" y="-20%" width="140%" height="140%">
      <feFlood floodColor={color} floodOpacity={o} />
      <feComposite in2="SourceAlpha" operator="in" />
      <feGaussianBlur stdDeviation={4} />
    </filter>
    <g filter={`url(#${id})`}>{children}</g>
  </g>
);
