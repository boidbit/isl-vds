// One big hand seen from the palm side, fingers up, for macro inserts (owner's hands gate: wrist, palm, four jointed
// fingers, a thumb; never a disc or a stub). Sleeve + cuff from the bottom, wrist, four fingers with two creases each,
// the palm with its lines, the thumb from the ball of the palm:
//  - mode "count": the thumb tip walks over the finger joints (tasbeeh on the fingers; `step` = count, `press` 0..1)
//  - mode "open": the thumb rests open beside the palm (an empty hand); `curl` 0..1 closes the fingers a little
// `onPalm` is drawn over the palm and under the thumb (something lying in the hand). One skin colour + its shade, one
// outline. Local units: palm centre (0, 120), fingertips near y = -290, sleeve down to y = 760.
// First drawn for ameer-se-aage-kaun (HandCount there), shared from das-ghulam-ek-kalima on.
import React from "react";
import type { Look } from "../Musafir";

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

const FINGERS: { x: number; len: number; w: number; tilt: number }[] = [
  { x: -108, len: 230, w: 66, tilt: -6 },
  { x: -36, len: 262, w: 70, tilt: -2 },
  { x: 36, len: 246, w: 68, tilt: 2 },
  { x: 104, len: 190, w: 60, tilt: 7 },
];
const fingerTop = (i: number): [number, number] => [FINGERS[i].x, -20];
/** centre of a finger segment (seg 0 = base phalanx, 2 = tip) */
export const jointAt = (i: number, seg: number): [number, number] => {
  const fn = FINGERS[i];
  const [x0, y0] = fingerTop(i);
  const d = fn.len * (0.18 + seg * 0.32);
  const a = (fn.tilt * Math.PI) / 180;
  return [x0 + Math.sin(a) * d, y0 - Math.cos(a) * d];
};

export const HandPalm: React.FC<{ look: Partial<Look>; mode: "count" | "open"; step?: number; press?: number; curl?: number; onPalm?: React.ReactNode }> = ({
  look,
  mode,
  step = 0,
  press = 0,
  curl = 0,
  onPalm,
}) => {
  const s = look.skin ?? "#c98a58";
  const d = look.skinShade ?? "#a86c40";
  const ol = "#3a2216";
  const robe = look.robe ?? "#6b5a3a";
  const cuff = look.robeShade ?? "#e8d9b0";
  const fi = [0, 1, 2, 1][step % 4];
  const [jx, jy] = jointAt(fi, 0);
  const bone = (pts: [number, number][], w: number) => {
    const path = `M ${pts[0][0]} ${pts[0][1]} ` + pts.slice(1).map((q) => `L ${q[0]} ${q[1]}`).join(" ");
    return (
      <g>
        <path d={path} fill="none" stroke={ol} strokeWidth={w + 12} strokeLinecap="round" strokeLinejoin="round" />
        <path d={path} fill="none" stroke={s} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
        <path d={path} fill="none" stroke={d} strokeWidth={w * 0.26} strokeLinecap="round" strokeLinejoin="round" opacity={0.3} transform="translate(9 6)" />
      </g>
    );
  };
  // the thumb: from the ball of the palm (lower left), one knuckle, then the tip
  const bx0 = -140;
  const by0 = 120;
  const tip: [number, number] = mode === "count" ? [jx - 10, jy + 22 - 6 * press] : [-252 + 30 * curl, -40 + 40 * curl];
  const knuckle: [number, number] = mode === "count" ? [lerp(bx0, jx, 0.5) - 58, lerp(by0, jy, 0.5) + 22] : [-222 + 18 * curl, 50 + 10 * curl];
  return (
    <g>
      {/* sleeve + cuff from the bottom */}
      <path d="M -170 330 Q -190 520 -220 760 L 200 760 Q 170 520 150 330 Z" fill={robe} stroke={ol} strokeWidth={9} strokeLinejoin="round" />
      <path d="M -168 340 Q -10 372 150 340" fill="none" stroke={cuff} strokeWidth={24} strokeLinecap="round" opacity={0.85} />
      {/* wrist */}
      <path d="M -120 250 Q -128 300 -132 345 L 120 345 Q 118 300 112 250 Z" fill={s} stroke={ol} strokeWidth={9} strokeLinejoin="round" />
      {/* four fingers (behind the palm's upper edge); curl shortens them towards the palm */}
      {FINGERS.map((fn, i) => {
        const [x0, y0] = fingerTop(i);
        const a = ((fn.tilt + curl * (i - 1.5) * 4) * Math.PI) / 180;
        const len = fn.len * (1 - 0.32 * curl);
        const end: [number, number] = [x0 + Math.sin(a) * len, y0 - Math.cos(a) * len];
        const lit = mode === "count" && i === fi;
        return (
          <g key={i}>
            {bone([[x0, y0 + 40], end], fn.w)}
            {[0.34, 0.66].map((q, j) => {
              const cx = x0 + Math.sin(a) * len * q;
              const cy = y0 - Math.cos(a) * len * q;
              return <path key={j} d={`M ${cx - fn.w * 0.34} ${cy} Q ${cx} ${cy + 7} ${cx + fn.w * 0.34} ${cy}`} fill="none" stroke={ol} strokeWidth={4} opacity={0.55} strokeLinecap="round" />;
            })}
            {/* the nail on the tip */}
            <ellipse cx={end[0]} cy={end[1] + fn.w * 0.12} rx={fn.w * 0.26} ry={fn.w * 0.2} fill="#f2d8c0" opacity={0.55} />
            {lit && <circle cx={jx} cy={jy} r={fn.w * 0.42} fill="#ffe08a" opacity={0.28 + 0.2 * press} />}
          </g>
        );
      })}
      {/* the palm */}
      <path d="M -156 10 Q -170 140 -138 262 Q -10 300 126 262 Q 160 140 146 0 Q 0 -28 -156 10 Z" fill={s} stroke={ol} strokeWidth={9} strokeLinejoin="round" />
      <path d="M -120 120 Q -10 160 110 96" fill="none" stroke={d} strokeWidth={5} opacity={0.45} strokeLinecap="round" />
      <path d="M -110 190 Q -20 210 60 170" fill="none" stroke={d} strokeWidth={4} opacity={0.4} strokeLinecap="round" />
      <path d="M -60 40 Q -70 140 -40 240" fill="none" stroke={d} strokeWidth={4} opacity={0.35} strokeLinecap="round" />
      {onPalm}
      {/* thumb mount + the thumb */}
      <path d="M -152 70 Q -214 150 -176 236 Q -136 268 -84 222 Q -96 140 -152 70 Z" fill={s} stroke={ol} strokeWidth={8} strokeLinejoin="round" />
      {bone([[bx0, by0], knuckle, tip], 58)}
      <path d={`M ${knuckle[0] - 20} ${knuckle[1] + 4} Q ${knuckle[0]} ${knuckle[1] - 10} ${knuckle[0] + 18} ${knuckle[1] + 2}`} fill="none" stroke={ol} strokeWidth={4} opacity={0.5} strokeLinecap="round" />
      <ellipse cx={tip[0] + 2} cy={tip[1] - 6} rx={19} ry={13} fill="#f2d8c0" opacity={0.8} transform={`rotate(-35 ${tip[0] + 2} ${tip[1] - 6})`} />
    </g>
  );
};
