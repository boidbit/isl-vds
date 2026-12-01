// Props for kingdom stories (built for ladka-jaadugar-badshah, reusable):
// Darinda (a huge maned beast, side view, roars / falls on its side), BowInsert (macro insert: two hands draw a bow,
// release), Teer (a flying arrow), Tarkash (quiver full of arrows), Bhala (spear held in a fist), Patthar (stone held
// in a fist), TohfaSandooq (open chest of gifts), JaaduSmoke (green magic wisps), CrowdRow (a row of people, front or
// back, arms go up together), WaveFx (white water crash for the boat).
// Held props are drawn in forearm space of Musafir's hand (+y = along the forearm, origin at the fist), like Bheed.tsx.

import React from "react";
import { LINE, OUT } from "../kit";

const st = { stroke: OUT, strokeWidth: LINE, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

// ------------------------------------------------------------------ the beast
/** A huge maned beast (lion-like), side view, facing left, feet at (0,0), ~620 px long at s=1.
 *  `roar` 0..1 opens the jaw, `fall` 0..1 collapses it to the ground (legs fold, head drops, eyes shut), `t` seconds (breath, tail). */
export const Darinda: React.FC<{ x: number; y: number; s?: number; t: number; roar?: number; fall?: number; flip?: boolean }> = ({ x, y, s = 1, t, roar = 0, fall = 0, flip }) => {
  const breath = Math.sin(t * 3) * 4 * (1 - fall);
  const tail = Math.sin(t * 2.2) * 14 * (1 - fall);
  const jaw = roar * 26;
  const eyeShut = fall > 0.5;
  const leg = (lx: number, ph: number, back = false) => (
    <g transform={`translate(${lx} ${-110 + fall * 92}) rotate(${Math.sin(t * 2 + ph) * 3 * (1 - fall) + fall * (back ? -70 : 75)}) scale(1 ${1 - fall * 0.35})`}>
      <path d="M -20 0 Q -26 60 -22 104 L 14 108 Q 18 60 18 0 Z" fill={back ? "#a8722e" : "#c98a3a"} {...st} />
      <path d="M -26 100 Q -32 116 -10 116 L 22 116 Q 28 106 14 100 Z" fill={back ? "#8e5e24" : "#a8722e"} {...st} />
    </g>
  );
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <ellipse cx={0} cy={4} rx={300 * (1 + fall * 0.15)} ry={26} fill="#2a1408" opacity={0.3} />
      <g>
        {/* far legs */}
        {leg(150, 1.5, true)}
        {leg(-150, 0.5, true)}
        <g transform={`translate(0 ${fall * 92})`}>
        {/* tail */}
        <path d={`M 230 -190 Q 320 ${-200 + tail} 340 ${-120 + tail}`} fill="none" stroke="#a8722e" strokeWidth={18} strokeLinecap="round" />
        <path d={`M 230 -190 Q 320 ${-200 + tail} 340 ${-120 + tail}`} fill="none" stroke={OUT} strokeWidth={22} strokeLinecap="round" opacity={0.25} />
        <ellipse cx={342} cy={-112 + tail} rx={22} ry={28} fill="#5a3218" {...st} />
        {/* body */}
        <path d={`M -170 ${-250 - breath} Q 40 ${-290 - breath} 230 -230 Q 280 -170 240 -110 Q 60 -96 -150 -110 Q -220 -150 -170 ${-250 - breath} Z`} fill="#c98a3a" {...st} />
        <path d="M -120 -130 Q 40 -112 220 -126" fill="none" stroke="#e8b060" strokeWidth={10} strokeLinecap="round" opacity={0.6} />
        </g>
        {/* near legs */}
        {leg(170, 0)}
        {leg(-130, 2.2)}
        {/* mane */}
        <g transform={`translate(${-200 - fall * 20} ${-260 + fall * 150}) rotate(${fall * -24})`}>
          {Array.from({ length: 16 }, (_, i) => {
            const a = (i / 16) * Math.PI * 2;
            const r = 118 + (i % 2) * 22 + Math.sin(t * 4 + i) * 4 * (1 - fall);
            return <path key={i} d={`M 0 0 L ${Math.cos(a - 0.22) * 80} ${Math.sin(a - 0.22) * 80} L ${Math.cos(a) * r} ${Math.sin(a) * r} L ${Math.cos(a + 0.22) * 80} ${Math.sin(a + 0.22) * 80} Z`} fill={i % 2 ? "#5a3218" : "#6e3e1e"} {...st} />;
          })}
          <circle cx={0} cy={0} r={92} fill="#6e3e1e" />
          {/* head */}
          <g transform={`rotate(${-roar * 10})`}>
            <path d="M 40 -60 Q -40 -80 -100 -30 Q -120 10 -100 30 L -30 40 Q 30 30 50 0 Z" fill="#d89a48" {...st} />
            {/* jaw */}
            <path d={`M -100 28 Q -96 ${48 + jaw} -60 ${56 + jaw} Q -20 ${52 + jaw} 0 36 L -30 40 Z`} fill="#c98a3a" {...st} />
            {roar > 0.1 && <path d={`M -98 30 Q -70 ${34 + jaw * 0.9} -34 40 Q -64 ${40 + jaw * 0.4} -98 30 Z`} fill="#6a1010" />}
            {roar > 0.1 && <path d={`M -92 30 l 6 10 l 6 -10 M -60 34 l 5 10 l 5 -10 M -88 ${48 + jaw} l 6 -10 l 6 10`} fill="#fff6e0" stroke={OUT} strokeWidth={2} />}
            <ellipse cx={-104} cy={-8} rx={16} ry={12} fill="#2a1408" />
            {/* eye */}
            {eyeShut ? (
              <path d="M -50 -40 Q -36 -34 -24 -40" fill="none" stroke={OUT} strokeWidth={5} strokeLinecap="round" />
            ) : (
              <>
                <ellipse cx={-38} cy={-40} rx={15} ry={11} fill="#ffd040" {...st} />
                <ellipse cx={-42} cy={-40} rx={5} ry={9} fill="#1a0a04" />
                <path d="M -60 -56 L -16 -48" stroke={OUT} strokeWidth={7} strokeLinecap="round" />
              </>
            )}
            <path d="M 10 -60 Q 30 -100 50 -64 Z" fill="#c98a3a" {...st} />
          </g>
        </g>
      </g>
    </g>
  );
};

// ------------------------------------------------------------------ bow, arrow, quiver
/** Macro insert: a bow held upright by a front hand, the back hand draws the string to the cheek.
 *  `draw` 0..1 pull, `release` 0..1 after the shot (arrow gone, string vibrates, back hand flies open).
 *  Centred at (x,y), ~700 px tall at s=1, arrow points left (-x). */
export const BowInsert: React.FC<{ x: number; y: number; s?: number; t: number; draw: number; release?: number; skin?: string; sleeve?: string; tremble?: number }> = ({
  x,
  y,
  s = 1,
  t,
  draw,
  release = 0,
  skin = "#d99a66",
  sleeve = "#7a1a2a",
  tremble = 0,
}) => {
  const d = release > 0 ? 0 : draw;
  const pull = 60 + d * 300; // string x offset at the nock
  const vib = release > 0 ? Math.sin(release * 60) * 26 * (1 - release) : 0;
  const bend = 1 + d * 0.35;
  const sh = tremble * Math.sin(t * 40) * 3;
  return (
    <g transform={`translate(${x + sh} ${y + sh * 0.5}) scale(${s})`}>
      {/* bow limbs */}
      <path d={`M 0 -360 Q ${-90 * bend} -180 -40 0 Q ${-90 * bend} 180 0 360`} fill="none" stroke="#5a3218" strokeWidth={22} strokeLinecap="round" />
      <path d={`M 0 -360 Q ${-90 * bend} -180 -40 0 Q ${-90 * bend} 180 0 360`} fill="none" stroke="#a8722e" strokeWidth={12} strokeLinecap="round" />
      <path d="M -6 -340 L 8 -372 M -6 340 L 8 372" stroke="#e8b830" strokeWidth={10} strokeLinecap="round" />
      {/* string */}
      <path d={`M 2 -356 L ${pull + vib} 0 L 2 356`} fill="none" stroke="#f4ead6" strokeWidth={4} />
      {/* arrow */}
      {release <= 0 && (
        <g transform={`translate(${pull} 0)`}>
          <Teer x={-pull - 160} y={0} len={pull + 230} />
        </g>
      )}
      {/* front hand gripping the bow */}
      <path d="M 120 40 L 400 90 L 400 -10 L 120 -40 Z" fill={sleeve} {...st} transform="translate(-180 0)" />
      <g transform="translate(-50 0)">
        <path d="M -18 -44 Q 20 -52 40 -30 L 40 34 Q 20 54 -18 46 Z" fill={skin} {...st} />
        <path d="M -12 -26 L 30 -24 M -12 -6 L 32 -6 M -12 14 L 30 12" stroke={OUT} strokeWidth={3} opacity={0.5} />
      </g>
      {/* back hand on the string (opens on release) */}
      <g transform={`translate(${pull + vib * 0.2 + release * 60} ${release * -40})`}>
        <path d="M 40 -30 L 520 -60 L 520 70 L 40 40 Z" fill={sleeve} {...st} />
        <path d={release > 0 ? "M -10 -30 Q 30 -50 50 -20 L 50 30 Q 30 50 -10 30 L -40 40 M -10 -30 L -44 -46" : "M -16 -30 Q 26 -46 50 -20 L 50 30 Q 26 48 -16 30 Q -30 0 -16 -30 Z"} fill={skin} {...st} />
      </g>
    </g>
  );
};

/** An arrow along +x from (x,y): tip at the left end (x), fletching at the right. `len` px. */
export const Teer: React.FC<{ x: number; y: number; len?: number; rot?: number; s?: number }> = ({ x, y, len = 260, rot = 0, s = 1 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <rect x={20} y={-4} width={len - 20} height={8} rx={3} fill="#a8722e" {...st} strokeWidth={2.5} />
    <path d="M 0 0 L 30 -14 L 24 0 L 30 14 Z" fill="#9aa2a8" {...st} strokeWidth={2.5} />
    <path d={`M ${len - 50} -4 L ${len - 10} -22 L ${len + 6} -22 L ${len - 4} -4 Z M ${len - 50} 4 L ${len - 10} 22 L ${len + 6} 22 L ${len - 4} 4 Z`} fill="#c0242e" {...st} strokeWidth={2.5} />
  </g>
);

/** Quiver with arrows, drawn upright (opening at the top), strap optional. ~150 px tall at s=1. */
export const Tarkash: React.FC<{ x: number; y: number; s?: number; rot?: number; n?: number; strap?: boolean }> = ({ x, y, s = 1, rot = 0, n = 5, strap }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    {strap && <path d="M -10 -60 Q 60 -10 40 80" fill="none" stroke="#5a3218" strokeWidth={8} />}
    {Array.from({ length: n }, (_, i) => (
      <g key={i} transform={`translate(${-14 + i * 7} ${-70 - (i % 2) * 8}) rotate(${-8 + i * 4})`}>
        <rect x={-2} y={0} width={4} height={30} fill="#a8722e" />
        <path d="M -2 0 L -9 -22 L -2 -26 Z M 2 0 L 9 -22 L 2 -26 Z" fill={i % 2 ? "#c0242e" : "#f4ead6"} stroke={OUT} strokeWidth={2} />
      </g>
    ))}
    <path d="M -24 -64 L 24 -64 L 20 70 Q 0 80 -20 70 Z" fill="#7a4a24" {...st} />
    <path d="M -24 -64 L 24 -64 L 23 -48 L -23 -48 Z" fill="#e8b830" {...st} strokeWidth={2.5} />
    <path d="M -21 30 L 21 30" stroke="#e8b830" strokeWidth={5} />
    <path d="M -10 -30 Q -14 10 -10 50" stroke="#a8722e" strokeWidth={5} fill="none" opacity={0.6} />
  </g>
);

/** Spear held in the fist (forearm space), point up when the forearm hangs down (rotate like Kulhadi). */
export const Bhala: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <g transform={`scale(${s}) rotate(180)`}>
    <rect x={-5} y={-80} width={10} height={300} rx={4} fill="#7a4a24" {...st} />
    <path d="M 0 214 L -16 240 L 0 300 L 16 240 Z" fill="#b8c0c6" {...st} />
    <path d="M -12 212 L 12 212" stroke="#c0242e" strokeWidth={8} strokeLinecap="round" />
  </g>
);

/** A grey stone held in the fist (or thrown: draw at any point with rot). */
export const Patthar: React.FC<{ x?: number; y?: number; s?: number; rot?: number }> = ({ x = 0, y = 0, s = 1, rot = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <path d="M -18 -6 Q -14 -20 4 -20 Q 20 -18 20 -2 Q 18 16 0 18 Q -20 16 -18 -6 Z" fill="#8a8a90" {...st} strokeWidth={3} />
    <path d="M -8 -12 Q 2 -16 10 -10" stroke="#c8c8d0" strokeWidth={4} fill="none" strokeLinecap="round" />
  </g>
);

/** Open wooden chest of gifts: gold coins, a necklace, a jewelled cup. ~220 px wide at s=1, bottom at (0,0). */
export const TohfaSandooq: React.FC<{ x: number; y: number; s?: number; t: number; shine?: number }> = ({ x, y, s = 1, t, shine = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M -110 -90 L -100 -170 L 100 -170 L 110 -90 Z" fill="#6a3a1e" {...st} />
    <path d="M -100 -160 L 100 -160" stroke="#e8b830" strokeWidth={8} />
    {Array.from({ length: 12 }, (_, i) => (
      <ellipse key={i} cx={-80 + (i % 6) * 32} cy={-92 - Math.floor(i / 6) * 14 - (i % 3) * 3} rx={16} ry={7} fill="#f0c450" stroke="#a8761c" strokeWidth={2} />
    ))}
    <path d="M -60 -100 Q -20 -70 30 -102" fill="none" stroke="#c0242e" strokeWidth={6} strokeDasharray="2 10" strokeLinecap="round" />
    <path d="M 50 -96 L 46 -140 L 84 -140 L 80 -96 Z" fill="#e8b830" {...st} strokeWidth={3} />
    <circle cx={65} cy={-122} r={7} fill="#1f8a8e" />
    <path d="M -116 -90 L 116 -90 L 108 0 L -108 0 Z" fill="#8a5a32" {...st} />
    <path d="M -112 -60 L 112 -60 M -110 -26 L 110 -26" stroke="#e8b830" strokeWidth={8} />
    <rect x={-14} y={-76} width={28} height={30} rx={4} fill="#e8b830" {...st} strokeWidth={3} />
    {[0, 1, 2].map((i) => {
      const k = ((t * 0.9 + i / 3) % 1 + 1) % 1;
      return <path key={i} d="M 0 -14 L 3 -3 L 14 0 L 3 3 L 0 14 L -3 3 L -14 0 L -3 -3 Z" fill="#fff8d0" transform={`translate(${-70 + i * 60} ${-110 - i * 8}) scale(${Math.sin(k * Math.PI) * 1.4 * shine})`} />;
    })}
  </g>
);

/** Green magic wisps rising (the magician's tower / hands). */
export const JaaduSmoke: React.FC<{ x: number; y: number; s?: number; t: number; o?: number }> = ({ x, y, s = 1, t, o = 0.8 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} style={{ mixBlendMode: "screen" }} opacity={o}>
    {Array.from({ length: 7 }, (_, i) => {
      const k = ((t * 0.35 + i / 7) % 1 + 1) % 1;
      const yy = -k * 420;
      const xx = Math.sin(k * 7 + i * 1.7) * 60;
      return <circle key={i} cx={xx} cy={yy} r={30 + k * 50} fill="#60ff90" opacity={(1 - k) * 0.35} />;
    })}
    {Array.from({ length: 5 }, (_, i) => {
      const k = ((t * 0.6 + i / 5) % 1 + 1) % 1;
      return <path key={`s${i}`} d={`M ${Math.sin(i * 2) * 40} ${-k * 380} q 20 -30 0 -60 q -20 -30 0 -60`} fill="none" stroke="#b0ffc8" strokeWidth={6} opacity={(1 - k) * 0.7} strokeLinecap="round" />;
    })}
  </g>
);

const CROWD_C = ["#b83a2a", "#2f6aa8", "#d8a030", "#e8dcc0", "#5e8a3a", "#7a4a8c", "#8a6a4a", "#1f6f78"];
const SKINS = ["#c98a58", "#d99a66", "#b87a48", "#e2a674", "#a8703f"];

/** A row of people (head + shoulders + arms), seen from the back (default) or the front, ~n across `w` px.
 *  `raise` 0..1 throws arms up together (each a little late), `t` seconds bob, `shout` opens mouths (front). */
export const CrowdRow: React.FC<{ x: number; y: number; w: number; n: number; s?: number; t: number; raise?: number; front?: boolean; shout?: number; seed?: number }> = ({
  x,
  y,
  w,
  n,
  s = 1,
  t,
  raise = 0,
  front,
  shout = 0,
  seed = 0,
}) => (
  <g transform={`translate(${x} ${y})`}>
    {Array.from({ length: n }, (_, i) => {
      const r = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
      const rr = r - Math.floor(r);
      const px = (i + 0.5) * (w / n) + (rr - 0.5) * (w / n) * 0.5;
      const sc = s * (0.9 + rr * 0.25);
      const lift = Math.max(0, Math.min(1, raise * 1.4 - rr * 0.4));
      const bob = Math.sin(t * 5 + i) * 4 + lift * -10;
      const col = CROWD_C[(i + seed) % CROWD_C.length];
      const skin = SKINS[(i * 3 + seed) % SKINS.length];
      const turban = rr > 0.45;
      const arm = (side: 1 | -1) => {
        const a = side * (20 + lift * 140);
        return <path d="M 0 0 L 0 130" stroke={col} strokeWidth={34} strokeLinecap="round" transform={`translate(${side * 62} -150) rotate(${-a})`} />;
      };
      return (
        <g key={i} transform={`translate(${px} ${bob}) scale(${sc})`}>
          {lift > 0.05 && arm(-1)}
          {lift > 0.05 && arm(1)}
          {lift > 0.05 && (
            <>
              <circle cx={-62 + Math.sin(-(20 + lift * 140) * (Math.PI / 180)) * -130} cy={-150 - Math.cos((20 + lift * 140) * (Math.PI / 180)) * 130} r={18} fill={skin} {...st} strokeWidth={3} />
              <circle cx={62 + Math.sin((20 + lift * 140) * (Math.PI / 180)) * 130} cy={-150 - Math.cos((20 + lift * 140) * (Math.PI / 180)) * 130} r={18} fill={skin} {...st} strokeWidth={3} />
            </>
          )}
          <path d="M -80 0 Q -84 -150 -40 -170 L 40 -170 Q 84 -150 80 0 Z" fill={col} {...st} />
          <circle cx={0} cy={-215} r={52} fill={skin} {...st} />
          {front ? (
            <>
              <circle cx={-18} cy={-222} r={6} fill={OUT} />
              <circle cx={18} cy={-222} r={6} fill={OUT} />
              <ellipse cx={0} cy={-190} rx={14} ry={4 + shout * 14 * (0.7 + Math.abs(Math.sin(t * 9 + i)) * 0.3)} fill="#5a1010" />
            </>
          ) : null}
          {turban ? <path d="M -54 -222 Q -56 -280 0 -284 Q 56 -280 54 -222 Q 0 -246 -54 -222 Z" fill={CROWD_C[(i + 3 + seed) % CROWD_C.length]} {...st} /> : <path d="M -50 -236 Q -40 -272 0 -270 Q 40 -272 50 -236 Q 0 -250 -50 -236 Z" fill="#2a1e16" />}
        </g>
      );
    })}
  </g>
);

/** White water crash (a wave breaking over a boat). k 0..1. */
export const WaveFx: React.FC<{ x: number; y: number; s?: number; k: number; t: number }> = ({ x, y, s = 1, k, t }) => {
  if (k <= 0.001 || k >= 1) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={Math.sin(k * Math.PI)}>
      {Array.from({ length: 40 }, (_, i) => {
        const h = Math.sin(i * 91.7) * 43758.5;
        const rr = h - Math.floor(h);
        const a = -Math.PI * (0.05 + rr * 0.9);
        const r = (60 + k * 420) * (0.5 + ((i * 37) % 10) / 18) + Math.sin(i * 3 + t * 4) * 20;
        return <circle key={i} cx={Math.cos(a) * r} cy={Math.sin(a) * r * 1.3 + k * k * 160} r={(8 + (i % 5) * 9) * (1 - k * 0.5)} fill="#f4fbff" opacity={0.55 + rr * 0.45} />;
      })}
      <path d={`M -400 0 Q -200 ${-200 - k * 200} 0 ${-80 - k * 300} Q 200 ${-200 - k * 200} 400 0 Z`} fill="#e8f6fc" opacity={0.6} />
    </g>
  );
};
