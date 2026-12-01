// Old town lane (library). Built for "teen-ghalat-haath", reusable for any street / bazaar / night story.
// CobbleStreet: stone-paved lane in perspective (3 tones per stone, worn middle path, gutter).
// LampGlow: warm light pool for night scenes; draw it AFTER the night grade with screen blend so stones, walls and
// faces near a lamp turn warm while the rest stays moon-blue (owner: night must look good, not flat grey).
// HaveliGate: rich man's house front (carved arch, studded double door that opens, two wall lamps, steps).
// LaneArch: stone arch over the lane for foreground framing.

import React from "react";
import { LINE, OUT, mix } from "../kit";
import { mixC } from "./Courtyard";

const st = { stroke: OUT, strokeWidth: LINE, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const rnd = (i: number) => ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1;

/** Stone-paved lane from y down (perspective rows). tone 0 = warm sandstone, 1 = grey basalt. */
export const CobbleStreet: React.FC<{ y: number; x0?: number; x1?: number; depth?: number; tone?: 0 | 1; wet?: number }> = ({ y, x0 = -700, x1 = 2900, depth = 700, tone = 0, wet = 0 }) => {
  const pal = tone === 0 ? ["#cfae84", "#bf9a70", "#dcbe96", "#8a6a4a", "#f0dcbc"] : ["#9a948c", "#87817a", "#aaa49b", "#5a5650", "#cfc9bf"];
  const [base, dark, light, joint, hi] = pal;
  const els: React.ReactNode[] = [];
  let yy = y;
  for (let r = 0; yy < y + depth; r++) {
    const h = 20 + r * 11;
    const w = 46 + r * 26;
    let i = 0;
    for (let x = x0 - rnd(r * 7) * w; x < x1; i++) {
      const ww = w * (0.75 + rnd(r * 131 + i) * 0.5);
      const v = rnd(r * 977 + i * 3);
      const mid = Math.abs(x + ww / 2 - (x0 + x1) / 2) < (x1 - x0) * 0.12; // worn path in the middle
      const fill = mid ? light : v < 0.33 ? dark : v > 0.75 ? light : base;
      const p = 3 + r * 0.6;
      els.push(
        <path
          key={`${r}-${i}`}
          d={`M ${x + p} ${yy + 2} L ${x + ww - p} ${yy + 2} Q ${x + ww} ${yy + 2} ${x + ww} ${yy + p} L ${x + ww - 1} ${yy + h - p} Q ${x + ww - 1} ${yy + h - 1} ${x + ww - p} ${yy + h - 1} L ${x + p} ${yy + h - 1} Q ${x + 1} ${yy + h - 1} ${x + 1} ${yy + h - p} L ${x} ${yy + p} Q ${x} ${yy + 2} ${x + p} ${yy + 2} Z`}
          fill={fill}
          stroke={joint}
          strokeWidth={2 + r * 0.25}
        />,
      );
      // top-edge highlight (light from the sky / a lamp) and a shade line at the bottom
      els.push(<path key={`h${r}-${i}`} d={`M ${x + p + 2} ${yy + 4 + r * 0.3} L ${x + ww - p - 2} ${yy + 4 + r * 0.3}`} stroke={hi} strokeWidth={1.5 + r * 0.35} opacity={0.55 + wet * 0.35} strokeLinecap="round" />);
      if (v > 0.86) els.push(<path key={`c${r}-${i}`} d={`M ${x + ww * 0.35} ${yy + 4} l ${ww * 0.08} ${h * 0.45} l ${-ww * 0.03} ${h * 0.4}`} fill="none" stroke={joint} strokeWidth={1.5 + r * 0.2} opacity={0.6} />);
      x += ww;
    }
    yy += h;
  }
  return (
    <g>
      <rect x={x0} y={y} width={x1 - x0} height={depth + 600} fill={joint} />
      {els}
      {/* gutter along the wall foot */}
      <rect x={x0} y={y - 6} width={x1 - x0} height={14} fill={mixC(joint, "#000000", 0.25)} />
      <defs>
        <linearGradient id="cobFade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff4e0" stopOpacity={0.3} />
          <stop offset="0.45" stopColor="#fff4e0" stopOpacity={0} />
        </linearGradient>
      </defs>
      <rect x={x0} y={y} width={x1 - x0} height={depth} fill="url(#cobFade)" />
    </g>
  );
};

/** Warm lamp light: a glow round the lamp + a flattened pool on the ground under it. Screen blend (after the night
 * grade). k = 0..1 strength (night amount), t = seconds (flicker). groundY = where the pool lies. */
export const LampGlow: React.FC<{ x: number; y: number; groundY: number; k: number; t: number; r?: number; id?: string; color?: string }> = ({ x, y, groundY, k, t, r = 420, id = "lg", color = "#ffb050" }) => {
  if (k < 0.02) return null;
  const fl = 1 + Math.sin(t * 11 + x) * 0.04 + Math.sin(t * 23 + x * 0.3) * 0.03;
  return (
    <g style={{ mixBlendMode: "screen" }}>
      <defs>
        <radialGradient id={`${id}a`}>
          <stop offset="0" stopColor="#ffe2a0" stopOpacity={0.85} />
          <stop offset="0.35" stopColor={color} stopOpacity={0.35} />
          <stop offset="1" stopColor={color} stopOpacity={0} />
        </radialGradient>
        <radialGradient id={`${id}b`}>
          <stop offset="0" stopColor={color} stopOpacity={0.7} />
          <stop offset="0.6" stopColor={color} stopOpacity={0.18} />
          <stop offset="1" stopColor={color} stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle cx={x} cy={y} r={r * fl} fill={`url(#${id}a)`} opacity={k} />
      <ellipse cx={x} cy={groundY + 60} rx={r * 1.35 * fl} ry={r * 0.42 * fl} fill={`url(#${id}b)`} opacity={k * 0.9} />
    </g>
  );
};

/** Rich man's house front. Origin = ground at the centre of the door. open 0..1 swings the two leaves in. lit 0..1
 * lights the two wall lamps (pair it with LampGlow after a night grade). */
export const HaveliGate: React.FC<{ x: number; y: number; s?: number; t: number; open?: number; lit?: number; w?: number; h?: number }> = ({ x, y, s = 1, t, open = 0, lit = 0, w = 760, h = 700 }) => {
  const hw = w / 2;
  const dw = 150; // half door width
  const dh = 430;
  const arch = `M ${-dw} 0 L ${-dw} ${-dh + 90} Q ${-dw} ${-dh - 40} 0 ${-dh - 70} Q ${dw} ${-dh - 40} ${dw} ${-dh + 90} L ${dw} 0 Z`;
  const leaf = (side: 1 | -1) => {
    const sx = 1 - open * 0.8;
    return (
      <g transform={`translate(${side * dw} 0) scale(${sx} 1) translate(${-side * dw} 0)`}>
        <path d={side < 0 ? `M ${-dw} 0 L ${-dw} ${-dh + 90} Q ${-dw} ${-dh - 40} 0 ${-dh - 70} L 0 0 Z` : `M 0 0 L 0 ${-dh - 70} Q ${dw} ${-dh - 40} ${dw} ${-dh + 90} L ${dw} 0 Z`} fill="#7a4424" {...st} />
        {[0.25, 0.5, 0.75].map((k) => (
          <path key={k} d={`M ${side * dw * 0.08} ${-dh * k} L ${side * dw * 0.94} ${-dh * k}`} stroke="#5a2e16" strokeWidth={8} />
        ))}
        {Array.from({ length: 12 }, (_, i) => (
          <circle key={i} cx={side * dw * (0.28 + (i % 3) * 0.28)} cy={-dh * (0.12 + Math.floor(i / 3) * 0.25)} r={7} fill="#e2b04a" stroke={OUT} strokeWidth={2} />
        ))}
        <circle cx={side * 22} cy={-dh * 0.5} r={14} fill="none" stroke="#e2b04a" strokeWidth={5} />
      </g>
    );
  };
  const Lamp: React.FC<{ lx: number }> = ({ lx }) => {
    const fl = 1 + Math.sin(t * 12 + lx) * 0.12;
    return (
      <g transform={`translate(${lx} ${-dh - 10})`}>
        <path d="M 0 0 L 0 -30 L 40 -30" fill="none" stroke="#3a2a1e" strokeWidth={6} />
        <g transform={`translate(40 -30) rotate(${Math.sin(t * 1.4 + lx) * 4})`}>
          <path d="M 0 0 L 0 18" stroke="#3a2a1e" strokeWidth={3} />
          <path d="M -18 18 L 18 18 L 22 70 L -22 70 Z" fill={mixC("#c8c0a8", "#ffe7a0", lit)} {...st} strokeWidth={3} />
          {lit > 0.02 && (
            <g transform={`translate(0 60) scale(${lit} ${fl * lit})`}>
              <path d="M -7 0 Q -8 -16 0 -30 Q 8 -16 7 0 Z" fill="#ff9a2a" />
              <path d="M -3 0 Q -4 -9 0 -18 Q 4 -9 3 0 Z" fill="#fff2a0" />
            </g>
          )}
          <path d="M -26 70 L 26 70 L 18 82 L -18 82 Z" fill="#8a6a3a" {...st} strokeWidth={3} />
          <path d="M -14 18 L 0 4 L 14 18" fill="#8a6a3a" {...st} strokeWidth={3} />
        </g>
      </g>
    );
  };
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* cut-stone wall with courses */}
      <rect x={-hw} y={-h} width={w} height={h} fill="#e2cca4" {...st} />
      {Array.from({ length: 9 }, (_, r) => (
        <g key={r}>
          <path d={`M ${-hw} ${-h + (r + 1) * (h / 9)} L ${hw} ${-h + (r + 1) * (h / 9)}`} stroke="#bfa27a" strokeWidth={3} />
          {Array.from({ length: 6 }, (_, c) => (
            <path key={c} d={`M ${-hw + ((c + (r % 2) * 0.5) * w) / 6} ${-h + r * (h / 9)} l 0 ${h / 9}`} stroke="#bfa27a" strokeWidth={3} />
          ))}
        </g>
      ))}
      {/* parapet with merlons */}
      <rect x={-hw - 14} y={-h - 26} width={w + 28} height={30} fill="#cdb48a" {...st} />
      {Array.from({ length: 8 }, (_, i) => (
        <path key={i} d={`M ${-hw + 10 + i * (w / 8)} ${-h - 26} l 20 -34 l 20 34 Z`} fill="#d8c096" {...st} strokeWidth={3} />
      ))}
      {/* carved frame round the arch */}
      <path d={`M ${-dw - 46} 0 L ${-dw - 46} ${-dh + 70} Q ${-dw - 46} ${-dh - 90} 0 ${-dh - 130} Q ${dw + 46} ${-dh - 90} ${dw + 46} ${-dh + 70} L ${dw + 46} 0 Z`} fill="#c99a5a" {...st} />
      {Array.from({ length: 14 }, (_, i) => {
        const a = Math.PI * (i / 13);
        return <circle key={i} cx={-Math.cos(a) * (dw + 24)} cy={-dh + 50 - Math.sin(a) * 140} r={8} fill="#2f6f7a" stroke={OUT} strokeWidth={2} />;
      })}
      {/* doorway: warm inside when open */}
      <path d={arch} fill={mixC("#2a1a14", "#ffcf7a", open * 0.7)} {...st} />
      {leaf(-1)}
      {leaf(1)}
      <path d={arch} fill="none" {...st} strokeWidth={6} />
      {/* steps */}
      <rect x={-dw - 70} y={-8} width={2 * dw + 140} height={26} fill="#d4bc94" {...st} />
      <rect x={-dw - 110} y={16} width={2 * dw + 220} height={26} fill="#c9ae84" {...st} />
      {/* blue tile band */}
      <rect x={-hw} y={-h + 60} width={w} height={26} fill="#2f6f7a" {...st} strokeWidth={3} />
      {Array.from({ length: 16 }, (_, i) => (
        <path key={i} d={`M ${-hw + 12 + i * (w / 16)} ${-h + 73} l 10 -9 l 10 9 l -10 9 Z`} fill="#e8d6a0" />
      ))}
      <Lamp lx={-dw - 110} />
      <g transform="scale(-1 1)">
        <Lamp lx={-dw - 110} />
      </g>
    </g>
  );
};

/** Stone arch over the lane (foreground framing). Origin = ground at the arch centre. */
export const LaneArch: React.FC<{ x: number; y: number; w?: number; h?: number; s?: number }> = ({ x, y, w = 900, h = 1400, s = 1 }) => {
  const hw = w / 2;
  const pw = 150;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path
        d={`M ${-hw - pw} 0 L ${-hw - pw} ${-h - 200} L ${hw + pw} ${-h - 200} L ${hw + pw} 0 L ${hw} 0 L ${hw} ${-h + hw * 0.6} Q ${hw} ${-h - hw * 0.2} 0 ${-h - hw * 0.35} Q ${-hw} ${-h - hw * 0.2} ${-hw} ${-h + hw * 0.6} L ${-hw} 0 Z`}
        fill="#b8946a"
        {...st}
        strokeWidth={6}
      />
      {Array.from({ length: 11 }, (_, i) => (
        <g key={i}>
          <path d={`M ${-hw - pw} ${-i * (h / 10)} L ${-hw} ${-i * (h / 10)}`} stroke="#8a6a48" strokeWidth={4} />
          <path d={`M ${hw} ${-i * (h / 10)} L ${hw + pw} ${-i * (h / 10)}`} stroke="#8a6a48" strokeWidth={4} />
        </g>
      ))}
      {Array.from({ length: 9 }, (_, i) => {
        const a = Math.PI * (0.1 + (0.8 * i) / 8);
        const r0 = hw;
        return <path key={`v${i}`} d={`M ${-Math.cos(a) * r0} ${-h + hw * 0.6 - Math.sin(a) * hw * 0.95} l ${-Math.cos(a) * 80} ${-Math.sin(a) * 80}`} stroke="#8a6a48" strokeWidth={4} />;
      })}
      <path d={`M ${-hw + 12} 0 L ${-hw + 12} ${-h + hw * 0.6}`} stroke="#7a5a3c" strokeWidth={26} opacity={0.5} />
      <path d={`M ${hw - 12} 0 L ${hw - 12} ${-h + hw * 0.6}`} stroke="#d8b88a" strokeWidth={14} opacity={0.5} />
      {[0, 1].map((i) => (
        <circle key={i} cx={mix(-hw - pw * 0.5, hw + pw * 0.5, i)} cy={-h * 0.4} r={10} fill="#6a4a30" opacity={0.6} />
      ))}
    </g>
  );
};
