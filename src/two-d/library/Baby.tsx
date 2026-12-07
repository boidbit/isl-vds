// Baby (doodh peeta bachcha) with a shaved head ("munde sir wala"), built for godi-ka-bachcha-bola, reusable.
// BabyFront: a close-up face (head ~300 px wide at s = 1, origin = centre of the head) in a swaddle, with a tiny hand
//   that can grip a fold of the mother's dupatta. `turn` -1..1 turns the head (features slide, the far ear hides),
//   `talk` opens the small mouth (he speaks in the story), `suck` = little sucking motion, `look` moves the pupils.
// BabyBundle: the small side-view bundle for wide shots, held in the mother's arms (origin = centre of the bundle,
//   ~0.55 m long at s = 1 pxPerM-scaled by the caller). `turn` 0 = face to the mother, 1 = face out to the street.
// Modesty: nursing is only suggested: the baby lies against the mother under her dupatta, nothing more is drawn.

import React from "react";
import { LINE, OUT } from "../kit";

const st = { stroke: OUT, strokeWidth: LINE, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

export type BabyLook = { skin: string; skinShade: string; wrap: string; wrapShade: string; stubble: string; blush: string };
export const BABY_LOOK: BabyLook = { skin: "#eab58c", skinShade: "#cf9670", wrap: "#f3ead8", wrapShade: "#d9cbb0", stubble: "#6b5444", blush: "#e8857a" };

export const BabyFront: React.FC<{
  x: number;
  y: number;
  s?: number;
  t: number;
  turn?: number;
  talk?: number;
  suck?: number;
  look?: number;
  lookY?: number;
  eyeOpen?: number;
  brow?: number;
  smile?: number;
  tilt?: number;
  /** 0..1 the small hand rises from the swaddle; grip closes it on the dupatta fold */
  hand?: number;
  dupatta?: string;
  look2?: Partial<BabyLook>;
}> = ({ x, y, s = 1, t, turn = 0, talk = 0, suck = 0, look = 0, lookY = 0, eyeOpen = 1, brow = 0, smile = 0, tilt = 0, hand = 1, dupatta = "#34449a", look2 }) => {
  const C = { ...BABY_LOOK, ...look2 };
  const fx = turn * 34;
  const breathe = 1 + Math.sin(t * 2.4) * 0.015;
  const sk = suck * Math.max(0, Math.sin(t * 9));
  const mo = talk > 0.05 ? 3 + talk * 15 : 0;
  const ey = (side: 1 | -1) => {
    const ex = fx + side * 50 - turn * side * 6;
    const rx = 23 * (1 - Math.abs(turn) * (side * turn > 0 ? 0.25 : 0));
    const ry = 22 * Math.max(0.08, eyeOpen);
    return (
      <g key={side}>
        <ellipse cx={ex} cy={-6} rx={rx} ry={ry} fill="#fffaf2" {...st} strokeWidth={3.5} />
        {eyeOpen > 0.3 && (
          <>
            <circle cx={ex + look * 9} cy={-6 + lookY * 6} r={15} fill="#3a2418" />
            <circle cx={ex + look * 9} cy={-6 + lookY * 6} r={8} fill="#140c08" />
            <circle cx={ex + look * 9 - 6} cy={-12 + lookY * 6} r={5.5} fill="#fff" />
            <circle cx={ex + look * 9 + 5} cy={-1 + lookY * 6} r={2.4} fill="#fff" opacity={0.8} />
          </>
        )}
        <path d={`M ${ex - rx - 2} ${-6 - ry * 0.2} Q ${ex} ${-6 - ry - 6} ${ex + rx + 2} ${-6 - ry * 0.2}`} fill="none" stroke={OUT} strokeWidth={3.5} />
        <path d={`M ${ex - 16} ${-42 - brow * 6 + (side * brow < 0 ? 2 : 0)} q 16 ${-6 - brow * 3} 32 0`} fill="none" stroke={C.stubble} strokeWidth={3.5} opacity={0.55} />
      </g>
    );
  };
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* swaddle body under the head */}
      <g transform={`scale(1 ${breathe})`}>
        <path d="M -180 120 Q -200 330 -120 420 L 150 420 Q 210 320 180 120 Q 0 70 -180 120 Z" fill={C.wrap} {...st} />
        <path d="M -150 150 Q -20 230 170 160 M -160 250 Q 0 320 175 240 M -120 340 Q 20 380 150 330" fill="none" stroke={C.wrapShade} strokeWidth={10} strokeLinecap="round" />
        <path d="M -180 120 Q -60 175 60 128 Q 130 100 180 120" fill="none" stroke={OUT} strokeWidth={3} />
      </g>
      {/* the mother's indigo dupatta fold the hand grips (lower left) */}
      <path d="M -260 260 Q -190 200 -150 300 Q -120 390 -200 470 L -320 470 Z" fill={dupatta} {...st} />
      <path d="M -230 280 Q -190 330 -210 420" fill="none" stroke="#ffffff" strokeWidth={5} opacity={0.18} />
      {/* head */}
      <g transform={`rotate(${tilt}) translate(0 ${sk * 2})`}>
        <ellipse cx={-128 + fx * 0.25} cy={14} rx={24} ry={32} fill={C.skinShade} {...st} opacity={turn > 0.6 ? 0 : 1} />
        <ellipse cx={128 + fx * 0.25} cy={14} rx={24} ry={32} fill={C.skinShade} {...st} opacity={turn < -0.6 ? 0 : 1} />
        <ellipse cx={0} cy={0} rx={140} ry={146} fill={C.skin} {...st} />
        {/* shaved head: a soft darker cap with fine stubble dots, and a shine */}
        <clipPath id="babyHead"><ellipse cx={0} cy={0} rx={138} ry={144} /></clipPath>
        <g clipPath="url(#babyHead)">
          <ellipse cx={fx * 0.3} cy={-112} rx={150} ry={86} fill={C.stubble} opacity={0.2} />
          {Array.from({ length: 46 }).map((_, i) => {
            const a = (i * 137.5 * Math.PI) / 180;
            const r = 30 + ((i * 53) % 100);
            return <circle key={i} cx={fx * 0.3 + Math.cos(a) * r} cy={-108 + Math.sin(a) * r * 0.45} r={2} fill={C.stubble} opacity={0.35} />;
          })}
          <ellipse cx={-46} cy={-96} rx={44} ry={20} fill="#fff6e6" opacity={0.45} transform="rotate(-18 -46 -96)" />
          <ellipse cx={94} cy={20} rx={50} ry={130} fill={C.skinShade} opacity={0.3} />
          <ellipse cx={fx - 74} cy={52} rx={30} ry={20} fill={C.blush} opacity={0.32} />
          <ellipse cx={fx + 74} cy={52} rx={30} ry={20} fill={C.blush} opacity={0.32} />
        </g>
        {ey(-1)}
        {ey(1)}
        {/* button nose */}
        <path d={`M ${fx - 12} 34 Q ${fx} 46 ${fx + 12} 34`} fill="none" stroke={C.skinShade} strokeWidth={5} strokeLinecap="round" />
        <ellipse cx={fx - 4} cy={30} rx={6} ry={4} fill="#fff4dc" opacity={0.5} />
        {/* mouth */}
        {mo > 0 ? (
          <ellipse cx={fx} cy={80} rx={14 + mo * 0.3} ry={mo * 0.6} fill="#7a2e2a" {...st} strokeWidth={3} />
        ) : suck > 0 ? (
          <ellipse cx={fx} cy={80} rx={9 - sk * 2} ry={7 + sk * 2} fill="#b8574c" {...st} strokeWidth={3} />
        ) : (
          <path d={`M ${fx - 18} 78 Q ${fx} ${86 + smile * 10} ${fx + 18} 78`} fill="none" stroke={OUT} strokeWidth={4} strokeLinecap="round" />
        )}
        <ellipse cx={fx} cy={118} rx={40} ry={12} fill={C.skinShade} opacity={0.25} />
      </g>
      {/* tiny hand gripping the dupatta fold */}
      {hand > 0 && (
        <g transform={`translate(${-170 + (1 - hand) * 40} ${300 + (1 - hand) * 120}) rotate(-20)`}>
          <ellipse cx={0} cy={0} rx={34} ry={28} fill={C.skin} {...st} />
          {[-18, -6, 6, 18].map((d, i) => (
            <ellipse key={i} cx={d} cy={-22 + Math.abs(d) * 0.2} rx={8} ry={12} fill={C.skin} {...st} strokeWidth={3} />
          ))}
          <ellipse cx={-30} cy={6} rx={10} ry={14} fill={C.skin} {...st} strokeWidth={3} />
          <path d="M -40 30 Q 0 50 40 30" fill={C.wrap} {...st} />
        </g>
      )}
    </g>
  );
};

/** Side-view bundle in the mother's arms (wide shots). Origin = centre; length ~110 units at s = 1. */
export const BabyBundle: React.FC<{ x: number; y: number; s?: number; t: number; turn?: number; flip?: boolean; talk?: number; look2?: Partial<BabyLook> }> = ({ x, y, s = 1, t, turn = 0, flip, talk = 0, look2 }) => {
  const C = { ...BABY_LOOK, ...look2 };
  const lift = turn * 14;
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <path d="M -60 -6 Q -62 26 -20 32 L 40 30 Q 66 20 62 -4 Q 30 -26 -60 -6 Z" fill={C.wrap} {...st} strokeWidth={3} />
      <path d="M -40 8 Q 0 20 50 6" fill="none" stroke={C.wrapShade} strokeWidth={4} />
      <g transform={`translate(52 ${-14 - lift}) rotate(${-turn * 40})`}>
        <circle cx={0} cy={0} r={22} fill={C.skin} {...st} strokeWidth={3} />
        <path d="M -18 -10 Q 0 -24 18 -10" fill="none" stroke={C.stubble} strokeWidth={5} opacity={0.3} />
        <circle cx={-4} cy={2} r={5} fill={C.skinShade} />
        {turn > 0.4 && <circle cx={12} cy={-3} r={3} fill="#1a0e08" />}
        {turn > 0.4 && <path d={`M 14 9 q 5 ${2 + talk * 6} 9 0`} fill={talk > 0.05 ? "#7a2e2a" : "none"} stroke={OUT} strokeWidth={2} />}
        <path d="M 20 0 q 6 2 2 6" fill={C.skin} stroke={OUT} strokeWidth={2} />
      </g>
    </g>
  );
};
