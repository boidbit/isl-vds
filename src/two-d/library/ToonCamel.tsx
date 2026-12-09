// A camel as a 2D toon puppet in the GolSir / ToonElephant style (owner review 2026-12-08: the old Farm camel walked
// with crossed, slanted legs). Straight legs that swing from the hip and bend at the knee, the camel's pace gait
// (both legs of one side together), a hump, a long neck, a sleepy-lidded eye that blinks, a chewing mouth.
// Units are metres: feet at (0, 0), y up is negative; hump top ~2.3 m. Side view faces +x; `flip` faces left.
import React from "react";

const INK = "#1c1510";

export type CamelView = "front" | "3q" | "side" | "back";
export type CamelPose = { view: CamelView; flip?: boolean; walk?: number; amp?: number; t?: number; blink?: number; graze?: number; coat?: string; blanket?: string; load?: boolean; rope?: string; ropeDown?: boolean };

/** Darker shade of a coat colour (legs on the far side, belly line). */
const shadeOf = (c: string) => {
  const n = parseInt(c.slice(1), 16);
  const f = (v: number) => Math.round(v * 0.84).toString(16).padStart(2, "0");
  return `#${f(n >> 16)}${f((n >> 8) & 255)}${f(n & 255)}`;
};
/** Side view (facing +x, not flipped): the nose point in camel units, where a nose-rope (nakel) is tied. */
export const camelNose = (p: Pick<CamelPose, "graze" | "t">): [number, number] => {
  const a = (((p.graze ?? 0) * 1.1 * 40) * Math.PI) / 180;
  const hx = 1.32 + 0.48, hy = -2.55 + 0.11;
  const dx = hx - 0.85, dy = hy + 1.7;
  return [0.85 + dx * Math.cos(a) - dy * Math.sin(a), -1.7 + dx * Math.sin(a) + dy * Math.cos(a)];
};

type Pt = [number, number];
const Leg: React.FC<{ hip: Pt; knee: Pt; foot: Pt; col: string }> = ({ hip, knee, foot, col }) => {
  const d = `M${hip[0]} ${hip[1]} L${knee[0]} ${knee[1]} L${foot[0]} ${foot[1]}`;
  return (
    <g>
      <path d={d} stroke={INK} strokeWidth={0.24} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} stroke={col} strokeWidth={0.15} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={knee[0]} cy={knee[1]} r={0.1} fill={col} stroke={INK} strokeWidth={0.04} />
      <ellipse cx={foot[0] + 0.05} cy={foot[1] - 0.04} rx={0.16} ry={0.07} fill="#6a4a30" stroke={INK} strokeWidth={0.04} />
    </g>
  );
};

const Side: React.FC<{ p: CamelPose }> = ({ p }) => {
  const t = p.t ?? 0, amp = p.amp ?? 0, ph = p.walk ?? 0;
  const coat = p.coat ?? "#d9ad6c";
  const shade = p.coat ? shadeOf(p.coat) : "#b98d52";
  const g = p.graze ?? 0;
  const bob = Math.abs(Math.cos(ph)) * 0.05 * amp;
  const leg = (x: number, near: boolean, side: number) => {
    // pace: the two legs of one side move together
    const s = Math.sin(ph + (side > 0 ? 0 : Math.PI));
    const sw = s * 0.3 * amp;
    const lift = Math.max(0, Math.cos(ph + (side > 0 ? 0 : Math.PI))) * 0.18 * amp;
    const hip: Pt = [x, -1.35 + bob];
    const foot: Pt = [x + sw, -lift];
    const knee: Pt = [(hip[0] + foot[0]) / 2 + (x > 0 ? 0.04 : -0.04), -0.75 - lift * 0.5];
    return <Leg key={`${x}${near}`} hip={hip} knee={knee} foot={foot} col={near ? coat : shade} />;
  };
  const blink = p.blink ?? 0;
  const chew = Math.sin(t * 5) * 0.025;
  const neckDip = g * 1.1;
  return (
    <g>
      <ellipse cx={0} cy={0} rx={1.25} ry={0.14} fill="#000" opacity={0.15} />
      {leg(-0.75, false, -1)}
      {leg(0.7, false, -1)}
      <g transform={`translate(0 ${bob})`}>
        {/* tail */}
        <path d={`M-1.05 -1.6 Q-1.2 -1.25 -1.12 ${-0.95 + Math.sin(t * 2.4) * 0.05}`} stroke={INK} strokeWidth={0.09} fill="none" strokeLinecap="round" />
        {/* body + hump */}
        <path d="M-1.1 -1.55 C-1.15 -1.95 -0.75 -2.0 -0.55 -2.05 C-0.35 -2.5 0.25 -2.5 0.42 -2.05 C0.8 -1.98 1.0 -1.8 0.98 -1.5 C0.95 -1.2 0.6 -1.15 0 -1.15 C-0.6 -1.15 -1.05 -1.2 -1.1 -1.55 Z" fill={coat} stroke={INK} strokeWidth={0.06} strokeLinejoin="round" />
        <path d="M-0.4 -2.2 C-0.2 -2.38 0.15 -2.38 0.3 -2.22" stroke="#f0cf96" strokeWidth={0.07} fill="none" strokeLinecap="round" />
        {p.blanket && <path d="M-0.75 -1.95 C-0.3 -2.0 0.4 -1.98 0.75 -1.9 L0.7 -1.4 C0.2 -1.35 -0.4 -1.35 -0.8 -1.42 Z" fill={p.blanket} stroke={INK} strokeWidth={0.04} opacity={0.95} />}
        {p.load && (
          <g>
            {/* water skin (mashk) behind the hump, swinging */}
            <g transform={`rotate(${Math.sin(t * 3 + 1) * 6 * (0.3 + amp)} -0.75 -1.85)`}>
              <path d="M-0.75 -1.85 C-0.55 -1.8 -0.5 -1.45 -0.62 -1.3 C-0.78 -1.15 -1.02 -1.2 -1.05 -1.42 C-1.08 -1.62 -0.95 -1.8 -0.75 -1.85 Z" fill="#8a5a34" stroke={INK} strokeWidth={0.04} />
              <path d="M-0.95 -1.5 C-0.85 -1.44 -0.72 -1.45 -0.62 -1.52" stroke="#b07a48" strokeWidth={0.04} fill="none" />
            </g>
            {/* saddle bag with stripes */}
            <g transform={`rotate(${Math.sin(t * 3) * 4 * (0.3 + amp)} 0.15 -1.95)`}>
              <path d="M-0.15 -1.95 L0.5 -1.92 L0.46 -1.42 C0.3 -1.36 0.0 -1.36 -0.12 -1.42 Z" fill="#e8d2a0" stroke={INK} strokeWidth={0.04} />
              <path d="M-0.14 -1.75 L0.48 -1.72 M-0.13 -1.58 L0.47 -1.56" stroke={p.blanket ?? "#c8302a"} strokeWidth={0.06} />
            </g>
          </g>
        )}
        <path d="M-0.9 -1.25 C-0.3 -1.12 0.4 -1.12 0.85 -1.3" stroke={shade} strokeWidth={0.06} fill="none" />
        {/* neck + head (dips to graze) */}
        <g transform={`rotate(${neckDip * 40} 0.85 -1.7)`}>
          <path d="M0.7 -1.85 C0.95 -1.9 1.15 -2.1 1.22 -2.5 L1.45 -2.45 C1.42 -2.05 1.25 -1.6 0.9 -1.45 Z" fill={coat} stroke={INK} strokeWidth={0.06} strokeLinejoin="round" />
          {p.load && (
            <g transform={`rotate(${Math.sin(t * 4) * 12 * (0.3 + amp)} 1.3 -1.9)`}>
              <path d="M1.05 -2.0 Q1.3 -1.86 1.45 -2.05" stroke={p.rope ?? "#c8302a"} strokeWidth={0.05} fill="none" />
              <path d="M1.22 -1.92 C1.18 -1.8 1.16 -1.72 1.13 -1.66 L1.37 -1.66 C1.34 -1.72 1.32 -1.8 1.28 -1.92 Z" fill="#e0b040" stroke={INK} strokeWidth={0.03} />
              <circle cx={1.25} cy={-1.64} r={0.025} fill={INK} />
            </g>
          )}
          <g transform={`translate(1.32 -2.55) rotate(${Math.sin(t * 0.8) * 4 + 8})`}>
            <path d="M-0.18 -0.12 C-0.1 -0.24 0.3 -0.22 0.5 -0.1 C0.62 -0.02 0.6 0.1 0.48 0.13 C0.3 0.16 0.0 0.15 -0.15 0.08 C-0.25 0.03 -0.24 -0.06 -0.18 -0.12 Z" fill={coat} stroke={INK} strokeWidth={0.05} strokeLinejoin="round" />
            <path d="M-0.08 -0.18 L-0.14 -0.32 L-0.01 -0.2 Z" fill={shade} stroke={INK} strokeWidth={0.03} />
            <ellipse cx={0.1} cy={-0.07} rx={0.06} ry={0.055} fill="#fff" stroke={INK} strokeWidth={0.025} />
            <circle cx={0.115} cy={-0.06} r={0.032} fill={INK} />
            {/* heavy, sleepy lid */}
            <path d={`M0.035 -0.12 L0.165 -0.12 L0.165 ${-0.12 + 0.04 + blink * 0.09} L0.035 ${-0.12 + 0.04 + blink * 0.09} Z`} fill={coat} stroke={INK} strokeWidth={0.02} />
            <circle cx={0.5} cy={-0.04} r={0.015} fill={INK} />
            {p.rope !== undefined && (
              <g>
                <path d="M0.42 -0.14 L0.38 0.13 M-0.05 -0.15 L0.42 -0.14" stroke={p.rope} strokeWidth={0.05} fill="none" strokeLinecap="round" />
                <circle cx={0.47} cy={0.04} r={0.035} fill="#e8c048" stroke={INK} strokeWidth={0.02} />
                {p.ropeDown && <path d={`M0.47 0.06 C0.5 0.5 ${0.3 + Math.sin(t * 2) * 0.05} 0.9 ${0.1 + Math.sin(t * 2) * 0.08} 1.25`} stroke={p.rope} strokeWidth={0.045} fill="none" strokeLinecap="round" />}
              </g>
            )}
            <path d={`M0.32 ${0.1 + chew} Q0.42 ${0.13 + chew} 0.55 0.08`} stroke={INK} strokeWidth={0.025} fill="none" strokeLinecap="round" />
          </g>
        </g>
      </g>
      {leg(-0.95, true, 1)}
      {leg(0.55, true, 1)}
    </g>
  );
};

const Front: React.FC<{ p: CamelPose; back?: boolean }> = ({ p, back }) => {
  const t = p.t ?? 0, amp = p.amp ?? 0, ph = p.walk ?? 0;
  const coat = p.coat ?? "#d9ad6c";
  const shade = p.coat ? shadeOf(p.coat) : "#b98d52";
  const rope = p.rope ?? "#c8302a";
  return (
    <g>
      <ellipse cx={0} cy={0} rx={0.7} ry={0.12} fill="#000" opacity={0.15} />
      {[-1, 1].map((sd) => {
        const lift = Math.max(0, Math.sin(ph + (sd > 0 ? 0 : Math.PI))) * 0.16 * amp;
        return <Leg key={sd} hip={[sd * 0.28, -1.3]} knee={[sd * 0.3, -0.72 - lift * 0.5]} foot={[sd * 0.3 - 0.05, -lift]} col={coat} />;
      })}
      <path d="M-0.55 -1.6 C-0.6 -2.0 -0.35 -2.05 -0.25 -2.1 C-0.15 -2.45 0.15 -2.45 0.25 -2.1 C0.35 -2.05 0.6 -2.0 0.55 -1.6 C0.5 -1.25 0.3 -1.2 0 -1.2 C-0.3 -1.2 -0.5 -1.25 -0.55 -1.6 Z" fill={back ? coat : shade} stroke={INK} strokeWidth={0.06} />
      {back ? (
        <path d={`M0 -1.55 Q${Math.sin(t * 2.4) * 0.06} -1.3 0 -1.05`} stroke={INK} strokeWidth={0.09} fill="none" strokeLinecap="round" />
      ) : (
        <g>
          <path d="M-0.16 -1.6 L-0.13 -2.55 L0.13 -2.55 L0.16 -1.6 Z" fill={coat} stroke={INK} strokeWidth={0.05} />
          <ellipse cx={0} cy={-2.62} rx={0.22} ry={0.2} fill={coat} stroke={INK} strokeWidth={0.05} />
          {[-1, 1].map((sd) => (
            <g key={sd}>
              <ellipse cx={sd * 0.1} cy={-2.68} rx={0.05} ry={0.045} fill="#fff" stroke={INK} strokeWidth={0.02} />
              <circle cx={sd * 0.1} cy={-2.67} r={0.025} fill={INK} />
              <path d={`M${sd * 0.2} -2.75 L${sd * 0.3} -2.86 L${sd * 0.24} -2.72 Z`} fill={shade} stroke={INK} strokeWidth={0.02} />
            </g>
          ))}
          <path d="M-0.08 -2.5 Q0 -2.46 0.08 -2.5" stroke={INK} strokeWidth={0.02} fill="none" />
          {p.load && (
            <g>
              {[-1, 1].map((sd) => <path key={sd} d={`M${sd * 0.42} -1.95 L${sd * 0.68} -1.9 L${sd * 0.64} -1.42 L${sd * 0.4} -1.45 Z`} fill="#e8d2a0" stroke={INK} strokeWidth={0.04} />)}
              <path d="M-0.15 -2.0 Q0 -1.9 0.15 -2.0" stroke={rope} strokeWidth={0.05} fill="none" />
              <path d={`M-0.06 -1.94 L-0.09 -1.76 L0.09 -1.76 L0.06 -1.94 Z`} transform={`rotate(${Math.sin(t * 4) * 10 * (0.3 + amp)} 0 -1.94)`} fill="#e0b040" stroke={INK} strokeWidth={0.03} />
            </g>
          )}
          {p.rope !== undefined && (
            <g>
              <path d="M-0.2 -2.66 L0.2 -2.66 M-0.17 -2.52 L0.17 -2.52" stroke={rope} strokeWidth={0.05} />
              {p.ropeDown && <path d={`M0.04 -2.48 C0.1 -2.1 ${0.05 + Math.sin(t * 2) * 0.05} -1.8 ${0.12 + Math.sin(t * 2) * 0.06} -1.5`} stroke={rope} strokeWidth={0.045} fill="none" strokeLinecap="round" />}
            </g>
          )}
        </g>
      )}
    </g>
  );
};

export const ToonCamel: React.FC<{ x: number; y: number; s: number; pose: CamelPose; opacity?: number }> = ({ x, y, s, pose, opacity = 1 }) => {
  const sx = (pose.flip ? -1 : 1) * (pose.view === "3q" ? 0.8 : 1);
  return (
    <g transform={`translate(${x} ${y}) scale(${s * sx} ${s})`} opacity={opacity}>
      {pose.view === "front" ? <Front p={pose} /> : pose.view === "back" ? <Front p={pose} back /> : <Side p={pose} />}
    </g>
  );
};
