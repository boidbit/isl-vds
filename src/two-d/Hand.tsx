import React from "react";
import { LINE, OUT } from "./kit";

/**
 * One hand for every puppet view (owner 2026-12-16, khaali-ghar-ka-chor cover: "ye hath kaise dikh rahe hai kitni baar
 * bolu" — the old hands were a round disc with a smile line, glued flat on the chest).
 * Drawn in the hand's own frame: the wrist is at (0, 0) and the fingers point along +y (rotate the group to aim it
 * along the forearm). A hand is about 40 units long (wrist to fingertip) on the 370-unit puppet, ~11% of the height.
 *
 * - `open`: palm, four separate fingers (middle longest) and a thumb on the `thumb` side (+1 = +x, -1 = -x).
 * - `fist`: knuckles of the four curled fingers, each finger's fold, and the thumb laid over them.
 * - `endOn`: the forearm points at (or away from) the camera, so the hand is seen from its fingertips/knuckles:
 *   a fist shows its four knuckles in a row with the thumb on top, never a blank disc.
 */
/** Arm length factor: a `tall` (adult proportions) look gets arms that reach the hip (owner 2026-12-16). */
export const armScale = (c: { tall?: number }) => 1 + 0.28 * Math.max(0, Math.min(1, c.tall ?? 0));
/** Hands were drawn too small next to the big heads; every hand is drawn at this size. */
const HAND = 1.22;

export const Hand: React.FC<{
  mode: "open" | "fist";
  skin: string;
  shade: string;
  thumb: number;
  /** 1 = normal size; >1 nearer the camera */
  k?: number;
  endOn?: boolean;
  /** 0..1: how far the fingers curl in an open hand (0 straight, 1 almost a fist) */
  curl?: number;
}> = ({ mode, skin, shade, thumb, k = 1, endOn, curl = 0.15 }) => {
  const lw = LINE * 0.75;
  const fine = { stroke: OUT, strokeWidth: lw, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  const crease = { fill: "none", stroke: OUT, strokeWidth: 1.8, strokeLinecap: "round" as const, opacity: 0.75 };
  const t = thumb >= 0 ? 1 : -1;

  if (mode === "fist" && endOn) {
    // seen from the front of the fist: four knuckles in a row, the thumb across the top, wrist behind
    return (
      <g transform={`scale(${k * HAND})`}>
        <path d="M -16 -2 Q -18 14 -14 22 Q 0 28 14 22 Q 18 14 16 -2 Q 0 -8 -16 -2 Z" fill={skin} {...fine} />
        {[-9.5, -3.2, 3.2, 9.5].map((x) => (
          <path key={x} d={`M ${x - 3.4} 21 Q ${x} 25 ${x + 3.4} 21`} {...crease} />
        ))}
        {[-6.3, 0, 6.3].map((x) => (
          <path key={x} d={`M ${x} 10 L ${x} 21`} {...crease} opacity={0.5} />
        ))}
        {/* thumb over the curled fingers */}
        <path d={`M ${-t * 15} 4 Q ${-t * 4} 2 ${t * 8} 8 Q ${t * 10} 13 ${t * 4} 14 Q ${-t * 6} 12 ${-t * 15} 12 Z`} fill={skin} {...fine} strokeWidth={lw * 0.9} />
        <path d="M -12 -1 Q 0 -5 12 -1" fill="none" stroke={shade} strokeWidth={4} strokeLinecap="round" opacity={0.6} />
      </g>
    );
  }

  if (mode === "fist") {
    // side/back of a closed fist hanging from the wrist: back of the hand, a row of knuckles, the folded fingers under
    // them and the thumb along the thumb side
    return (
      <g transform={`scale(${k * HAND})`}>
        {/* wrist */}
        <path d="M -8 -4 L -9 8 L 9 8 L 8 -4 Z" fill={skin} {...fine} />
        {/* back of the hand + folded fingers */}
        <path d="M -12 6 Q -15 18 -13 28 Q -12 36 0 37 Q 12 36 13 28 Q 15 18 12 6 Q 0 2 -12 6 Z" fill={skin} {...fine} />
        {/* knuckle row and the fingers folding under */}
        <path d="M -11 24 Q -5.5 21 0 24 Q 5.5 21 11 24" {...crease} />
        {[-5.5, 0, 5.5].map((x) => (
          <path key={x} d={`M ${x} 25 L ${x} 35`} {...crease} opacity={0.6} />
        ))}
        {/* thumb */}
        <path d={`M ${t * 10} 10 Q ${t * 19} 16 ${t * 16} 26 Q ${t * 13} 31 ${t * 9} 27 Q ${t * 9} 18 ${t * 10} 10 Z`} fill={skin} {...fine} strokeWidth={lw * 0.9} />
        <path d={`M ${-t * 9} 9 Q ${-t * 10} 18 ${-t * 9} 27`} fill="none" stroke={shade} strokeWidth={4} strokeLinecap="round" opacity={0.5} />
      </g>
    );
  }

  // open hand: palm + four fingers (lengths ring/little shorter) + thumb
  const c = Math.max(0, Math.min(1, curl));
  const fingers = [
    { x: -7.8, len: 15, w: 5.4 },
    { x: -2.6, len: 18, w: 5.8 },
    { x: 2.6, len: 17, w: 5.8 },
    { x: 7.8, len: 13, w: 5.2 },
  ].map((f) => ({ ...f, x: f.x * -t })); // index finger next to the thumb
  return (
    <g transform={`scale(${k * HAND})`}>
      {/* wrist */}
      <path d="M -8 -4 L -9 8 L 9 8 L 8 -4 Z" fill={skin} {...fine} />
      {fingers.map((f) => {
        const L = f.len * (1 - 0.45 * c);
        const spread = f.x * 0.12;
        return <path key={f.x} d={`M ${f.x - f.w / 2} 22 L ${f.x - f.w / 2 + spread} ${22 + L - f.w / 2} Q ${f.x + spread} ${22 + L + f.w / 2} ${f.x + f.w / 2 + spread} ${22 + L - f.w / 2} L ${f.x + f.w / 2} 22 Z`} fill={skin} {...fine} strokeWidth={lw * 0.85} />;
      })}
      {/* palm */}
      <path d="M -11 5 Q -13 16 -11 25 Q 0 28 11 25 Q 13 16 11 5 Q 0 1 -11 5 Z" fill={skin} {...fine} />
      <path d="M -9 24 Q 0 26.5 9 24" fill="none" stroke={shade} strokeWidth={3} strokeLinecap="round" opacity={0.7} />
      {/* thumb */}
      <path d={`M ${t * 9} 8 Q ${t * 20} 14 ${t * 20} 24 Q ${t * 19} 29 ${t * 15} 27 Q ${t * 13} 19 ${t * 8} 17 Z`} fill={skin} {...fine} strokeWidth={lw * 0.9} />
      <path d={`M ${t * 18} 25 Q ${t * 16.5} 26.5 ${t * 15.5} 25`} {...crease} />
    </g>
  );
};
