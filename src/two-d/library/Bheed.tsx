// Props for village crowd / family stories (built for jurayj-ki-gawahi, reusable):
// Kulhadi (axe) and Phawda (spade) held in a fist, MudBasket (carried on the shoulder/head), BabyBundle (a swaddled
// newborn held in the arm, side view) and BabyFace (front close-up of a swaddled newborn that can speak one word).
// Coordinates: held props are drawn in forearm space of Musafir's hand (+y = along the forearm, origin at the fist).

import React from "react";
import { LINE, OUT } from "../kit";

const st = { stroke: OUT, strokeWidth: LINE, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

/** Axe: wooden handle through the fist, iron head at the top end. `s` scale. */
export const Kulhadi: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <g transform={`scale(${s}) rotate(180)`}>
    <rect x={-6} y={-40} width={12} height={150} rx={5} fill="#8a5a32" {...st} />
    <path d="M -6 92 L -44 80 Q -54 100 -44 124 L -6 112 Z" fill="#9aa2a8" {...st} />
    <path d="M -44 82 Q -52 100 -44 122" fill="none" stroke="#e8eef2" strokeWidth={4} />
  </g>
);

/** Spade: long handle, flat iron blade. */
export const Phawda: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <g transform={`scale(${s}) rotate(180)`}>
    <rect x={-5} y={-50} width={10} height={170} rx={4} fill="#9a6a3a" {...st} />
    <path d="M -26 116 L 26 116 L 20 160 Q 0 172 -20 160 Z" fill="#8a9298" {...st} />
  </g>
);

/** Woven basket of wet mud (for rebuilding). */
export const MudBasket: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <g transform={`scale(${s})`}>
    <ellipse cx={0} cy={-10} rx={60} ry={18} fill="#6a4628" {...st} />
    <path d="M -60 -10 Q -52 40 0 46 Q 52 40 60 -10" fill="#c89a5a" {...st} />
    {[-40, -20, 0, 20, 40].map((x) => (
      <path key={x} d={`M ${x} -4 Q ${x * 0.9} 20 ${x * 0.8} 40`} stroke="#9a7038" strokeWidth={3} fill="none" />
    ))}
    <path d="M -50 -14 Q 0 -40 50 -14" fill="#7a5232" stroke="none" />
  </g>
);

/** Swaddled newborn in the arm (side view, head to the right). `cry` 0..1 opens the mouth a little. */
export const BabyBundle: React.FC<{ s?: number; t?: number; eyes?: number; talk?: number }> = ({ s = 1, t = 0, eyes = 1, talk = 0 }) => {
  const wig = Math.sin(t * 3) * 2;
  return (
    <g transform={`scale(${s})`}>
      <path d="M -70 -10 Q -76 -42 -30 -46 L 40 -40 Q 62 -34 60 -6 Q 56 22 20 26 L -40 28 Q -74 26 -70 -10 Z" fill="#fbf6ec" {...st} />
      <path d="M -50 -30 Q -10 -8 30 -32 M -56 6 Q -10 20 34 0" fill="none" stroke="#d8cdb8" strokeWidth={3} />
      <g transform={`translate(${52 + wig * 0.3} -12)`}>
        <circle cx={0} cy={0} r={26} fill="#f0c098" {...st} />
        <path d="M -24 -10 Q -4 -34 22 -12 Q 10 -26 -6 -24 Z" fill="#fbf6ec" {...st} />
        {eyes > 0.3 ? <circle cx={10} cy={-2} r={3.2} fill="#2a1a10" /> : <path d="M 5 -2 Q 10 1 15 -2" stroke="#2a1a10" strokeWidth={2.5} fill="none" />}
        <circle cx={6} cy={8} r={5} fill="#f4a088" opacity={0.6} />
        <ellipse cx={18} cy={10} rx={3.5} ry={1.5 + talk * 4} fill="#8a3a2a" />
      </g>
    </g>
  );
};

/** Front close-up of a swaddled newborn: big eyes, cheeks, a tiny mouth that opens with `talk`. */
export const BabyFace: React.FC<{ x: number; y: number; s?: number; t: number; eyeOpen?: number; lookX?: number; talk?: number; wide?: number; glow?: number }> = ({
  x,
  y,
  s = 1,
  t,
  eyeOpen = 1,
  lookX = 0,
  talk = 0,
  wide = 0,
  glow = 0,
}) => {
  const breathe = Math.sin(t * 2.2) * 4;
  const er = 22 + wide * 5;
  return (
    <g transform={`translate(${x} ${y + breathe}) scale(${s})`}>
      {glow > 0 && <circle cx={0} cy={-40} r={360} fill="#fff4c8" opacity={glow * 0.35} />}
      {/* swaddle */}
      <path d="M -330 420 Q -340 40 -250 -140 Q -150 -330 0 -336 Q 150 -330 250 -140 Q 340 40 330 420 Z" fill="#fbf6ec" {...st} />
      <path d="M -300 200 Q 0 330 300 200 M -260 60 Q -100 160 40 300" fill="none" stroke="#e0d6c2" strokeWidth={8} />
      {/* face */}
      <ellipse cx={0} cy={-40} rx={190} ry={200} fill="#f2c39c" {...st} />
      <path d="M -190 -60 Q -170 -250 0 -262 Q 170 -250 190 -60 Q 120 -190 0 -196 Q -120 -190 -190 -60 Z" fill="#fbf6ec" {...st} />
      {/* soft hair curl */}
      <path d="M -20 -190 Q 0 -214 20 -196" stroke="#6a4a30" strokeWidth={6} fill="none" />
      {/* eyes */}
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${side * 72} -40)`}>
          {eyeOpen > 0.25 ? (
            <>
              <ellipse cx={0} cy={0} rx={er + 8} ry={(er + 10) * eyeOpen} fill="#ffffff" {...st} />
              <circle cx={lookX * 8} cy={2} r={er * 0.75} fill="#3a2414" />
              <circle cx={lookX * 8 + 6} cy={-6} r={6} fill="#ffffff" />
            </>
          ) : (
            <path d="M -26 0 Q 0 16 26 0" stroke="#3a2414" strokeWidth={6} fill="none" strokeLinecap="round" />
          )}
        </g>
      ))}
      {/* cheeks, nose, mouth */}
      <ellipse cx={-120} cy={40} rx={38} ry={24} fill="#f49a84" opacity={0.55} />
      <ellipse cx={120} cy={40} rx={38} ry={24} fill="#f49a84" opacity={0.55} />
      <path d="M -10 20 Q 0 30 10 20" stroke="#c88a68" strokeWidth={5} fill="none" />
      <ellipse cx={0} cy={80} rx={16 + talk * 8} ry={6 + talk * 26} fill="#8a3428" {...st} />
    </g>
  );
};
