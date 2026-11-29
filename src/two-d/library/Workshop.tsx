// Carpenter's workshop world (built for "do-khazane"): hourglass (ret-ghadi), workshop room, workbench, randa
// (wood plane), flying wood shavings, plank stack. Everything that can move moves by itself via `t` (seconds).

import React from "react";
import { LINE, OUT } from "../kit";

const st = { stroke: OUT, strokeWidth: LINE, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const rnd = (i: number) => {
  const v = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return v - Math.floor(v);
};

/**
 * Ret-ghadi (hourglass): turned wooden frame, glass bulbs, sand. `sand` 0..1 = how much is still in the top bulb,
 * `flow` 0..1 shows the falling stream, `rot` turns it (flip = 0 -> 180), `glow` warm rim light. ~300*s tall.
 */
export const Hourglass: React.FC<{ x: number; y: number; s?: number; t?: number; sand?: number; flow?: number; rot?: number; glow?: number; tone?: string }> = ({
  x,
  y,
  s = 1,
  t = 0,
  sand = 0.6,
  flow = 1,
  rot = 0,
  glow = 0,
  tone = "#e7c27a",
}) => {
  const id = React.useId().replace(/:/g, "");
  const top = Math.max(0, Math.min(1, sand));
  const bot = 1 - top;
  const bulb = "M -70 -112 Q -72 -40 -8 -6 L -8 6 Q -72 40 -70 112 L 70 112 Q 72 40 8 6 L 8 -6 Q 72 -40 70 -112 Z";
  // top sand sits on the neck: its surface height from the neck
  const topH = 100 * Math.sqrt(top);
  const botH = 96 * Math.sqrt(bot);
  const streaming = flow > 0.02 && top > 0.005;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <defs>
        <clipPath id={`hg${id}`}>
          <path d={bulb} />
        </clipPath>
        <linearGradient id={`hgl${id}`} x1="0" x2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0.55} />
          <stop offset="0.35" stopColor="#ffffff" stopOpacity={0.08} />
          <stop offset="1" stopColor="#bfe6ff" stopOpacity={0.25} />
        </linearGradient>
      </defs>
      {glow > 0 && <ellipse cx={0} cy={0} rx={150} ry={190} fill="#ffcf7a" opacity={0.25 * glow} />}
      {/* back posts */}
      <rect x={-86} y={-118} width={14} height={236} rx={6} fill="#6e4426" {...st} strokeWidth={3} />
      <path d={bulb} fill="#dff2fb" opacity={0.35} />
      <g clipPath={`url(#hg${id})`}>
        {/* sand in the top bulb (surface dips in the middle while it runs) */}
        {top > 0.003 && <path d={`M -80 ${-6 - topH} Q 0 ${-6 - topH + (streaming ? 14 : 0)} 80 ${-6 - topH} L 80 0 L -80 0 Z`} fill={tone} />}
        {/* pile in the bottom bulb */}
        {bot > 0.003 && <path d={`M -80 112 L -80 ${112 - botH * 0.55} Q 0 ${112 - botH * 1.25} 80 ${112 - botH * 0.55} L 80 112 Z`} fill={tone} />}
        {bot > 0.003 && <path d={`M -40 ${112 - botH * 0.75} Q 0 ${112 - botH * 1.18} 40 ${112 - botH * 0.75}`} stroke="#fff2c8" strokeWidth={4} fill="none" opacity={0.6} />}
        {/* stream + bouncing grains */}
        {streaming && (
          <g opacity={flow}>
            <rect x={-2.5} y={-4} width={5} height={116 - botH * 1.0} fill={tone} />
            {Array.from({ length: 6 }).map((_, i) => {
              const ph = (t * 2.2 + i / 6) % 1;
              return <circle key={i} cx={(rnd(i) - 0.5) * 30 * ph} cy={112 - botH * 1.05 - Math.sin(ph * Math.PI) * 14} r={2.5} fill={tone} />;
            })}
          </g>
        )}
      </g>
      <path d={bulb} fill={`url(#hgl${id})`} {...st} strokeWidth={4} />
      <path d="M -52 -96 Q -56 -50 -18 -18" stroke="#ffffff" strokeWidth={6} fill="none" opacity={0.6} />
      {/* front posts + caps */}
      <rect x={72} y={-118} width={14} height={236} rx={6} fill="#8a5a34" {...st} strokeWidth={3} />
      {[-1, 1].map((k) => (
        <g key={k}>
          <rect x={-100} y={k < 0 ? -140 : 116} width={200} height={24} rx={8} fill="#a8703f" {...st} />
          <rect x={-90} y={k < 0 ? -136 : 120} width={180} height={6} rx={3} fill="#d49a5e" opacity={0.7} />
          <circle cx={-80} cy={k < 0 ? -128 : 128} r={4} fill="#5a3a20" />
          <circle cx={80} cy={k < 0 ? -128 : 128} r={4} fill="#5a3a20" />
        </g>
      ))}
      {glow > 0 && <path d={bulb} fill="none" stroke="#ffe2a0" strokeWidth={6} opacity={0.5 * glow} />}
    </g>
  );
};

/**
 * Workshop room (back wall, depth ~1): plaster wall with bare bricks, beam ceiling, window with a light shaft,
 * tool board (saw, chisels, mallet, square), shelf with jars, planks leaning on the wall, sawdust floor, a doorway
 * to the bright street. `g` = floor line, `warm` 0..1 (0 = grey winter light), `t` seconds (dust, light shimmer).
 */
export const WorkshopRoom: React.FC<{ g: number; x0?: number; x1?: number; t: number; warm?: number; doorX?: number; winX?: number; shelfX?: number; outside?: string }> = ({
  g,
  x0 = -600,
  x1 = 2600,
  t,
  warm = 1,
  doorX = 1700,
  winX = 300,
  shelfX = 900,
  outside = "#fbe3a8",
}) => {
  const wall = warm > 0.5 ? "#c9955e" : "#9a8a7a";
  const wallShade = warm > 0.5 ? "#ad7a48" : "#7e7266";
  const top = g - 1100;
  return (
    <g>
      <rect x={x0} y={top - 300} width={x1 - x0} height={1400} fill={wall} />
      {/* plaster patches + bare bricks */}
      {Array.from({ length: 9 }).map((_, i) => {
        const bx = x0 + 200 + i * ((x1 - x0) / 9) + rnd(i) * 120;
        const by = top + 120 + rnd(i + 3) * 700;
        return (
          <g key={i} opacity={0.55}>
            {[0, 1, 2].map((r) => (
              <rect key={r} x={bx + (r % 2) * 24} y={by + r * 26} width={60} height={22} rx={3} fill={wallShade} stroke="#8a5e36" strokeWidth={2} />
            ))}
          </g>
        );
      })}
      <rect x={x0} y={g - 140} width={x1 - x0} height={140} fill={wallShade} opacity={0.6} />
      {/* ceiling beams */}
      <rect x={x0} y={top - 300} width={x1 - x0} height={70} fill="#5a3a22" {...st} />
      {Array.from({ length: Math.ceil((x1 - x0) / 260) }).map((_, i) => (
        <rect key={i} x={x0 + i * 260} y={top - 250} width={46} height={60} rx={6} fill="#6e4628" {...st} strokeWidth={3} />
      ))}
      {/* window + shaft */}
      <g>
        <rect x={winX - 110} y={top + 90} width={220} height={260} rx={10} fill={warm > 0.5 ? "#ffe8b0" : "#c8d4dc"} {...st} />
        <path d={`M ${winX} ${top + 90} L ${winX} ${top + 350} M ${winX - 110} ${top + 220} L ${winX + 110} ${top + 220}`} stroke="#5a3a22" strokeWidth={10} />
        <path
          d={`M ${winX - 110} ${top + 100} L ${winX + 110} ${top + 100} L ${winX + 700} ${g} L ${winX + 160} ${g} Z`}
          fill={warm > 0.5 ? "#fff0c0" : "#e0ecf4"}
          opacity={(warm > 0.5 ? 0.22 : 0.12) + Math.sin(t * 0.7) * 0.03}
        />
      </g>
      {/* tool board */}
      <g transform={`translate(${shelfX - 420} ${top + 160})`}>
        <rect x={0} y={0} width={360} height={300} rx={8} fill="#8a5a34" {...st} />
        <g transform="translate(30 70) scale(0.85)">
          <path d="M 0 -20 L 320 -34 L 320 10 L 0 20 Z" fill="#c9ccd0" {...st} />
          <path d="M 300 -50 Q 380 -60 390 -10 Q 392 30 320 26 Z" fill="#6e4426" {...st} />
        </g>
        {[0, 1, 2, 3].map((i) => (
          <g key={i} transform={`translate(${50 + i * 46} ${140}) rotate(${Math.sin(t * 0.8 + i) * 1.5})`}>
            <rect x={-8} y={0} width={16} height={60} rx={4} fill="#a8703f" {...st} strokeWidth={3} />
            <rect x={-5} y={58} width={10} height={60 - i * 8} fill="#b8bcc2" {...st} strokeWidth={3} />
          </g>
        ))}
        <g transform={`translate(270 150) rotate(${-10 + Math.sin(t * 0.6) * 2})`}>
          <rect x={-10} y={0} width={20} height={110} rx={6} fill="#a8703f" {...st} strokeWidth={3} />
          <rect x={-40} y={-30} width={80} height={44} rx={10} fill="#7a4b2c" {...st} />
        </g>
        <path d="M 230 30 L 330 30 L 330 50 L 250 50 L 250 120 L 230 120 Z" fill="#c9ccd0" {...st} strokeWidth={3} />
      </g>
      {/* shelf with jars (hourglass sits at shelfX, drawn by the film) */}
      <g>
        <rect x={shelfX - 40} y={top + 470} width={460} height={22} fill="#6e4426" {...st} />
        <path d={`M ${shelfX} ${top + 492} L ${shelfX + 30} ${top + 540} M ${shelfX + 380} ${top + 492} L ${shelfX + 350} ${top + 540}`} stroke="#5a3a22" strokeWidth={10} />
        <path d={`M ${shelfX + 200} ${top + 470} q -30 -10 -30 -50 q 0 -40 30 -45 q 30 5 30 45 q 0 40 -30 50 Z`} fill="#b45a34" {...st} />
        <path d={`M ${shelfX + 280} ${top + 470} l 0 -70 l 70 0 l 0 70 Z`} fill="#c9a86a" {...st} />
        <path d={`M ${shelfX + 360} ${top + 470} q -20 0 -20 -40 q 20 -20 40 0 q 0 40 -20 40 Z`} fill="#6a8a5a" {...st} />
      </g>
      {/* planks leaning on the wall */}
      {[0, 1, 2, 3].map((i) => (
        <g key={i} transform={`translate(${x1 - 700 + i * 70} ${g - 20}) rotate(${-8 + i * 2})`}>
          <rect x={-26} y={-720 + i * 40} width={52} height={720 - i * 40} rx={4} fill={["#c88a52", "#b07a4a", "#d49a5e", "#a8703f"][i]} {...st} />
          <path d={`M -8 ${-640 + i * 40} q 6 120 0 240 q -6 120 4 260`} stroke="#8a5a34" strokeWidth={3} fill="none" opacity={0.6} />
        </g>
      ))}
      {/* doorway to the bright street */}
      <g>
        <rect x={doorX - 160} y={g - 760} width={320} height={760} fill={outside} {...st} strokeWidth={6} />
        <rect x={doorX - 160} y={g - 760} width={320} height={760} fill="#fff6d8" opacity={0.25 + Math.sin(t * 0.9) * 0.05} />
        <rect x={doorX - 190} y={g - 800} width={380} height={48} fill="#6e4426" {...st} />
        <path d={`M ${doorX - 160} ${g} L ${doorX + 160} ${g} L ${doorX + 360} ${g + 260} L ${doorX - 320} ${g + 260} Z`} fill="#fff0c0" opacity={warm > 0.5 ? 0.18 : 0.08} />
      </g>
      {/* floor with sawdust */}
      <rect x={x0} y={g} width={x1 - x0} height={1200} fill={warm > 0.5 ? "#a7774a" : "#7e6a58"} />
      <rect x={x0} y={g} width={x1 - x0} height={18} fill="#5a3a22" opacity={0.5} />
      {Array.from({ length: 60 }).map((_, i) => (
        <ellipse key={i} cx={x0 + rnd(i + 10) * (x1 - x0)} cy={g + 30 + rnd(i + 40) * 600} rx={10 + rnd(i) * 26} ry={3 + rnd(i + 2) * 5} fill="#e8c890" opacity={0.55} />
      ))}
    </g>
  );
};

/** Wood plane (randa): block, wedge, blade, front knob. Local: sole on y = 0, ~150 wide; hold it at (0, -40). */
export const Randa: React.FC<{ x?: number; y?: number; s?: number; rot?: number }> = ({ x = 0, y = 0, s = 1, rot = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <path d="M -80 0 L -72 -38 L 76 -38 L 82 0 Z" fill="#b8794a" {...st} />
    <path d="M -70 -30 L 70 -30" stroke="#e0a870" strokeWidth={5} opacity={0.7} />
    <path d="M -6 -38 L 12 -38 L 2 0 L -10 0 Z" fill="#c9ccd0" {...st} strokeWidth={3} />
    <path d="M -22 -38 L -6 -38 L -16 -66 L -30 -66 Z" fill="#8a5a34" {...st} strokeWidth={3} />
    <ellipse cx={-56} cy={-50} rx={16} ry={14} fill="#6e4426" {...st} strokeWidth={3} />
    <path d="M 28 -38 Q 48 -92 70 -38" fill="#8a5a34" {...st} strokeWidth={3} />
  </g>
);

/** Curly wood shavings thrown from (x, y) while `on` > 0; they arc away (dir) and fall to `floor` (px below). */
export const Shavings: React.FC<{ x: number; y: number; t: number; on?: number; dir?: 1 | -1; floor?: number; n?: number; s?: number }> = ({ x, y, t, on = 1, dir = 1, floor = 160, n = 9, s = 1 }) => (
  <g opacity={on}>
    {Array.from({ length: n }).map((_, i) => {
      const ph = (t * 0.9 + i / n) % 1;
      const vx = (60 + rnd(i) * 140) * dir;
      const px = x + vx * ph * s;
      const py = y - Math.sin(Math.min(1, ph * 1.6) * Math.PI) * 70 * s + Math.max(0, ph - 0.4) * floor * 1.6 * s;
      const r = ph * 540 * (rnd(i + 5) > 0.5 ? 1 : -1);
      return (
        <g key={i} transform={`translate(${px} ${Math.min(y + floor * s, py)}) rotate(${r}) scale(${s * (0.7 + rnd(i + 1) * 0.6)})`}>
          <path d="M -12 0 q 0 -14 12 -12 q 12 2 8 12 q -4 8 -10 4" fill="none" stroke="#f2d09a" strokeWidth={6} />
          <path d="M -12 0 q 0 -14 12 -12 q 12 2 8 12" fill="none" stroke="#c8925a" strokeWidth={2} />
        </g>
      );
    })}
  </g>
);

/** Heavy workbench seen from the side/front: top, legs, vice, plank on top (`plank` length px), shavings pile. */
export const Workbench: React.FC<{ x: number; y: number; w?: number; s?: number; plank?: number; plankX?: number; pile?: number }> = ({ x, y, w = 760, s = 1, plank = 520, plankX = 0, pile = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {/* y = floor; top at -300 */}
    <ellipse cx={0} cy={6} rx={w * 0.55} ry={24} fill="#000" opacity={0.2} />
    {[-1, 1].map((k) => (
      <g key={k}>
        <rect x={k * (w / 2 - 70) - 24} y={-280} width={48} height={280} fill="#7a4b2c" {...st} />
      </g>
    ))}
    <rect x={-w / 2 + 50} y={-110} width={w - 100} height={26} fill="#6e4426" {...st} />
    <rect x={-w / 2} y={-320} width={w} height={56} rx={6} fill="#a8703f" {...st} />
    <path d={`M ${-w / 2 + 20} ${-306} L ${w / 2 - 20} ${-306}`} stroke="#d49a5e" strokeWidth={6} opacity={0.7} />
    <rect x={w / 2 - 30} y={-330} width={50} height={110} rx={6} fill="#6e4426" {...st} />
    <circle cx={w / 2 + 20} cy={-270} r={12} fill="#c9ccd0" {...st} strokeWidth={3} />
    {plank > 0 && (
      <g transform={`translate(${plankX} -320)`}>
        <rect x={-plank / 2} y={-34} width={plank} height={34} rx={3} fill="#e0aa6e" {...st} />
        <path d={`M ${-plank / 2 + 20} -20 q ${plank / 4} -8 ${plank / 2} 0 t ${plank / 2 - 40} 0`} stroke="#b07a4a" strokeWidth={3} fill="none" />
      </g>
    )}
    {pile > 0 &&
      Array.from({ length: 14 }).map((_, i) => (
        <path
          key={i}
          d={`M ${-w / 2 + 60 + rnd(i) * (w - 120)} ${-4 - rnd(i + 9) * 22} q -10 -14 4 -16 q 14 0 8 12`}
          fill="none"
          stroke="#f2d09a"
          strokeWidth={6}
          opacity={pile}
        />
      ))}
  </g>
);

/** Stack of finished planks (grows with `n`, 0..8) - shows the years of work. */
export const PlankStack: React.FC<{ x: number; y: number; n: number; w?: number }> = ({ x, y, n, w = 420 }) => (
  <g transform={`translate(${x} ${y})`}>
    {Array.from({ length: Math.max(0, Math.round(n)) }).map((_, i) => (
      <g key={i} transform={`translate(${(rnd(i) - 0.5) * 30} ${-i * 32})`}>
        <rect x={-w / 2} y={-30} width={w} height={30} rx={3} fill={["#d49a5e", "#c88a52", "#e0aa6e"][i % 3]} {...st} />
        <ellipse cx={-w / 2 + 2} cy={-15} rx={6} ry={12} fill="#b07a4a" {...st} strokeWidth={2} />
      </g>
    ))}
  </g>
);
