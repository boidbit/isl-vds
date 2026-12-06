// Horse (ghoda), side view, faces right, hooves at y = 0, ~460 px to the ear tips at s = 1 (withers ~-300).
// `gait` 0 = standing (weight shifts, tail swish, head toss), 0.5 = trot, 1 = gallop (two-beat leg swing, body pitch,
// mane and tail fly). `rider` is drawn on the saddle (local origin = the seat, +y down) between the horse and the
// near-side saddle cloth, so a kneeling Musafir looks seated: the cloth and one hanging leg hide the folded legs.
// `rear` 0..1 lifts the front (stop / fear). Built for daakuon-ke-saamne-bachcha (bandits' horses), reusable.

import React from "react";
import { blink, LINE, OUT } from "../kit";

const stroke = { stroke: OUT, strokeWidth: LINE, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

export type HorseCoat = "bay" | "black" | "grey" | "chestnut";
const COATS: Record<HorseCoat, { base: string; shade: string; mane: string; light: string }> = {
  bay: { base: "#8a4e2a", shade: "#6a3a1e", mane: "#1e1410", light: "#a8683e" },
  black: { base: "#2e2622", shade: "#1e1814", mane: "#100c0a", light: "#4a3e36" },
  grey: { base: "#bdb6aa", shade: "#9a9286", mane: "#5a544c", light: "#dcd6cc" },
  chestnut: { base: "#a8582a", shade: "#86441e", mane: "#6a2e14", light: "#c8783e" },
};

/** One leg in two parts (upper + cannon) so the knee bends on the swing. */
const HLeg: React.FC<{ x: number; top: number; swing: number; bend: number; fill: string; front: boolean }> = ({ x, top, swing, bend, fill, front }) => {
  const up = 120;
  const low = 150;
  const kneeBend = front ? -bend : bend;
  return (
    <g transform={`rotate(${swing} ${x} ${top})`}>
      <path d={`M ${x - 22} ${top - 10} Q ${x} ${top + up * 0.6} ${x} ${top + up}`} fill="none" stroke={OUT} strokeWidth={46} strokeLinecap="round" />
      <path d={`M ${x - 22} ${top - 10} Q ${x} ${top + up * 0.6} ${x} ${top + up}`} fill="none" stroke={fill} strokeWidth={40} strokeLinecap="round" />
      <g transform={`rotate(${kneeBend} ${x} ${top + up})`}>
        <path d={`M ${x} ${top + up} L ${x + 2} ${top + up + low - 14}`} fill="none" stroke={OUT} strokeWidth={22} strokeLinecap="round" />
        <path d={`M ${x} ${top + up} L ${x + 2} ${top + up + low - 14}`} fill="none" stroke={fill} strokeWidth={16} strokeLinecap="round" />
        <path d={`M ${x - 14} ${top + up + low} L ${x - 11} ${top + up + low - 22} L ${x + 15} ${top + up + low - 22} L ${x + 18} ${top + up + low} Z`} fill="#2a201a" stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
        <path d={`M ${x - 10} ${top + up + low - 30} l 24 0`} stroke="#e8dcc8" strokeWidth={6} strokeLinecap="round" opacity={0.6} />
      </g>
    </g>
  );
};

export const Horse: React.FC<{
  x: number;
  y: number;
  t: number;
  s?: number;
  flip?: boolean;
  gait?: number;
  coat?: HorseCoat;
  rider?: React.ReactNode;
  /** colour of the saddle cloth */
  cloth?: string;
  rear?: number;
  seed?: number;
}> = ({ x, y, t, s = 1, flip, gait = 0, coat = "bay", rider, cloth = "#7a1e22", rear = 0, seed = 0 }) => {
  const C = COATS[coat];
  const ph = t * (gait > 0.6 ? 13 : 8) + seed;
  const g = gait;
  const sw = (o: number) => Math.sin(ph + o) * (6 + 30 * g);
  const bend = (o: number) => Math.max(0, Math.sin(ph + o + 0.8)) * 55 * g;
  const bob = -Math.abs(Math.sin(ph)) * 16 * g + Math.sin(t * 1.3 + seed) * 2 * (1 - g);
  const pitch = Math.sin(ph) * 3 * g - rear * 24;
  const head = Math.sin(t * 0.8 + seed) * 4 * (1 - g) + Math.sin(ph + 1) * 6 * g + (Math.sin(t * 0.37 + seed) > 0.93 ? -12 : 0);
  const fly = 0.3 + 0.7 * g;
  const eye = blink(Math.round(t * 30), seed * 7);
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <ellipse cx={0} cy={4} rx={190} ry={20} fill="#1a1008" opacity={0.25} />
      <g transform={`translate(0 ${bob}) rotate(${pitch} -120 -250)`}>
        {/* far legs */}
        <HLeg x={-120} top={-270} swing={sw(Math.PI) - rear * 10} bend={bend(Math.PI)} fill={C.shade} front={false} />
        <HLeg x={110} top={-270} swing={sw(0.6) + rear * 40} bend={bend(0.6) + rear * 60} fill={C.shade} front />
        {/* tail */}
        <g transform={`rotate(${Math.sin(t * 2.2 + seed) * 10 - 25 * fly} -170 -300)`}>
          <path d={`M -170 -300 Q ${-230 - 30 * fly} -250 ${-210 - 60 * fly} ${-150 + 40 * fly} Q -200 -230 -160 -280 Z`} fill={C.mane} {...stroke} strokeWidth={4} />
        </g>
        {/* body */}
        <path d="M -175 -300 Q -180 -350 -130 -360 Q -40 -376 60 -356 Q 130 -350 160 -320 Q 172 -270 150 -240 Q 60 -218 -40 -222 Q -150 -226 -170 -260 Z" fill={C.base} {...stroke} />
        <path d="M -150 -240 Q -40 -222 140 -244 Q 60 -252 -40 -250 Q -120 -250 -150 -240 Z" fill={C.shade} />
        <path d="M -120 -352 Q -20 -366 70 -350" fill="none" stroke={C.light} strokeWidth={10} strokeLinecap="round" opacity={0.7} />
        <path d="M -170 -300 Q -150 -250 -100 -246" fill="none" stroke={C.shade} strokeWidth={8} strokeLinecap="round" />
        {/* neck + head */}
        <g transform={`rotate(${head} 120 -330)`}>
          <path d="M 100 -350 Q 150 -420 200 -470 L 240 -450 Q 210 -380 180 -300 Q 150 -270 120 -290 Z" fill={C.base} {...stroke} />
          <g transform="translate(222 -462) rotate(28)">
            <path d="M -26 -16 Q 0 -34 50 -24 Q 104 -14 112 12 Q 114 34 92 38 Q 50 40 0 26 Q -30 14 -26 -16 Z" fill={C.base} {...stroke} />
            <path d="M -14 -26 L -8 -58 L 8 -30 Z" fill={C.base} stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
            <path d="M 6 -28 L 16 -56 L 24 -26 Z" fill={C.shade} stroke={OUT} strokeWidth={3} strokeLinejoin="round" />
            <ellipse cx={22} cy={-6} rx={8} ry={7 * eye} fill="#140c08" />
            <circle cx={25} cy={-9} r={2.2} fill="#fff" opacity={0.8 * eye} />
            <path d="M 10 -16 Q 22 -22 34 -15" fill="none" stroke={OUT} strokeWidth={3} strokeLinecap="round" />
            <ellipse cx={98} cy={14} rx={6} ry={4} fill="#140c08" opacity={0.8} />
            <path d={`M 70 ${30 + g * 4} Q 90 ${36 + g * 6} 108 ${30}`} fill="none" stroke={OUT} strokeWidth={3} strokeLinecap="round" />
            {/* bridle */}
            <path d="M 4 -24 L 30 30 M 30 30 L 92 26 M 18 -4 L 80 -6" fill="none" stroke="#3a2010" strokeWidth={5} strokeLinecap="round" />
            <circle cx={30} cy={30} r={6} fill="#c9a24a" stroke={OUT} strokeWidth={2} />
          </g>
          {/* mane */}
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const k = i / 5;
            const mx = 110 + 100 * k;
            const my = -330 - 130 * k;
            return (
              <path
                key={i}
                d={`M ${mx} ${my} q ${-30 - 20 * fly} ${10 + Math.sin(t * 6 + i) * 8 * fly} ${-40 - 30 * fly} ${30}`}
                fill="none"
                stroke={C.mane}
                strokeWidth={18}
                strokeLinecap="round"
              />
            );
          })}
        </g>
        {/* rider sits on the seat */}
        {rider && <g transform="translate(-10 -360)">{rider}</g>}
        {/* saddle cloth (near side) + reins */}
        <path d="M -80 -362 Q -10 -372 60 -360 L 70 -276 Q -10 -266 -88 -280 Z" fill={cloth} {...stroke} strokeWidth={5} />
        <path d="M -84 -292 Q -10 -280 66 -290" fill="none" stroke="#e2b04a" strokeWidth={7} />
        {[-70, -40, -10, 20, 50].map((tx) => (
          <path key={tx} d={`M ${tx} -278 l 0 18`} stroke="#e2b04a" strokeWidth={5} strokeLinecap="round" />
        ))}
        <path d="M -12 -364 L -12 -260" stroke="#3a2010" strokeWidth={6} />
        {/* near legs */}
        <HLeg x={-150} top={-270} swing={sw(0) - rear * 10} bend={bend(0)} fill={C.base} front={false} />
        <HLeg x={130} top={-270} swing={sw(Math.PI + 0.6) + rear * 50} bend={bend(Math.PI + 0.6) + rear * 70} fill={C.base} front />
      </g>
      {g > 0.5 && (
        <g opacity={0.35 * g}>
          {[0, 1, 2].map((i) => (
            <circle key={i} cx={-200 - i * 50 - ((t * 120 + i * 40) % 60)} cy={-10 - i * 8} r={18 + i * 10 + ((t * 40) % 10)} fill="#c8a878" />
          ))}
        </g>
      )}
    </g>
  );
};
