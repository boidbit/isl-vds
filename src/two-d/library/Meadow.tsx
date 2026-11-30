// Macro meadow world (ant's-eye view): ants (side + front close-up), giant grass, dew drops, pebbles, ant hill,
// underground burrow, grasshopper, beetle, wheat grain, dust wall, bird shadows, pollen motes.
// Built for "chinti-aur-lashkar"; reusable for any small-creature story.
import React from "react";
import { OUT } from "../kit";

const rnd = (i: number) => {
  const v = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return v - Math.floor(v);
};

// ------------------------------------------------------------------ ants
export type AntKind = "gold" | "dark" | "old" | "red";
const ANT: Record<AntKind, { body: string; hi: string; dark: string }> = {
  gold: { body: "#c8812a", hi: "#f5c463", dark: "#7a4512" },
  dark: { body: "#3b2618", hi: "#7a5236", dark: "#1e130b" },
  old: { body: "#6e6052", hi: "#a8998a", dark: "#3e342b" },
  red: { body: "#a8401e", hi: "#e27a4a", dark: "#5e1f0c" },
};
export type AntExpr = "calm" | "fear" | "brave" | "soft";

/**
 * Side-view ant, facing right (flip for left). Origin = ground under the thorax; body ~230 px long at s=1.
 * t = seconds (legs/antennae), walk 0..1 (gait), head = head tilt deg, rear = 0..1 rears up on the back legs
 * (front legs lifted, a signal), carry = node held in the mandibles (drawn at the jaw, local coords).
 */
export const Ant: React.FC<{
  x: number;
  y: number;
  s?: number;
  t: number;
  walk?: number;
  speed?: number;
  kind?: AntKind;
  flip?: boolean;
  expr?: AntExpr;
  eye?: number;
  head?: number;
  rear?: number;
  carry?: React.ReactNode;
  look?: number;
}> = ({ x, y, s = 1, t, walk = 0, speed = 2.4, kind = "gold", flip, expr = "calm", eye = 1, head = 0, rear = 0, carry, look = 0 }) => {
  const c = ANT[kind];
  const ph = t * speed * Math.PI * 2;
  const by = -58 - Math.abs(Math.sin(ph)) * 3 * walk; // body height bob
  const legs = (far: boolean) =>
    [-1, 0, 1].map((dir, i) => {
      const p = ph + (i % 2 === (far ? 1 : 0) ? 0 : Math.PI);
      const sw = Math.sin(p) * 22 * walk;
      const lift = Math.max(0, Math.cos(p)) * 12 * walk;
      const hx = 8 + dir * 16;
      const front = dir === 1;
      const raise = front ? rear * 60 : 0;
      const fx = hx + dir * 46 + sw + (front ? rear * 30 : 0);
      const fy = -lift - raise + (far ? -6 : 0);
      const kx = hx + dir * 24 + sw * 0.5;
      const ky = by - 34 - raise * 0.6;
      return (
        <path
          key={`${far}${i}`}
          d={`M${hx} ${by + 6} Q${kx - dir * 6} ${ky - 8} ${kx} ${ky} L${fx} ${fy}`}
          fill="none"
          stroke={far ? c.dark : OUT}
          strokeWidth={far ? 7 : 8}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    });
  const aw = Math.sin(t * 5.3) * 8;
  const aw2 = Math.sin(t * 4.1 + 1) * 8;
  const pupil = expr === "fear" ? 5 : 8;
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <ellipse cx={0} cy={2} rx={110} ry={10} fill="#000" opacity={0.18} />
      <g transform={`rotate(${-rear * 28} -60 ${by})`}>
        {legs(true)}
        {/* gaster */}
        <ellipse cx={-78} cy={by - 8} rx={56} ry={42} fill={c.body} stroke={OUT} strokeWidth={5} transform={`rotate(-14 -78 ${by - 8})`} />
        <ellipse cx={-70} cy={by - 26} rx={26} ry={12} fill={c.hi} opacity={0.6} transform={`rotate(-14 -70 ${by - 26})`} />
        {[0, 1, 2].map((i) => (
          <path key={i} d={`M${-112 + i * 22} ${by - 40 + i * 2} q 8 30 0 62`} fill="none" stroke={c.dark} strokeWidth={3} opacity={0.5} />
        ))}
        {/* petiole */}
        <circle cx={-24} cy={by - 4} r={13} fill={c.body} stroke={OUT} strokeWidth={4} />
        {/* thorax */}
        <ellipse cx={14} cy={by - 6} rx={34} ry={20} fill={c.body} stroke={OUT} strokeWidth={5} transform={`rotate(-12 14 ${by - 6})`} />
        <ellipse cx={18} cy={by - 16} rx={16} ry={6} fill={c.hi} opacity={0.6} />
        {/* head */}
        <g transform={`rotate(${head} 52 ${by - 16})`}>
          {/* antennae (elbowed) */}
          <path d={`M78 ${by - 46} l 14 -48 l ${34 + aw} ${-12 + aw * 0.4}`} fill="none" stroke={c.dark} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
          <path d={`M86 ${by - 44} l 22 -42 l ${36 + aw2} ${-2 + aw2 * 0.4}`} fill="none" stroke={OUT} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={126 + aw2} cy={by - 88 + aw2 * 0.4} r={5} fill={OUT} />
          <ellipse cx={80} cy={by - 20} rx={38} ry={34} fill={c.body} stroke={OUT} strokeWidth={5} />
          <ellipse cx={74} cy={by - 38} rx={18} ry={9} fill={c.hi} opacity={0.7} />
          {/* mandibles */}
          <path d={`M108 ${by - 6} q 22 4 24 18 q -12 -4 -26 -6 z`} fill={c.dark} stroke={OUT} strokeWidth={3} />
          {carry && <g transform={`translate(128 ${by + 8})`}>{carry}</g>}
          {/* eye */}
          <ellipse cx={92} cy={by - 26} rx={15} ry={17 * eye + 0.5} fill="#fff" stroke={OUT} strokeWidth={3} />
          {eye > 0.3 && <circle cx={96 + look * 4} cy={by - 25} r={pupil} fill="#1b0f08" />}
          {eye > 0.3 && <circle cx={99 + look * 4} cy={by - 29} r={2.6} fill="#fff" />}
          {expr === "brave" && <path d={`M76 ${by - 48} L106 ${by - 40}`} stroke={OUT} strokeWidth={5} strokeLinecap="round" />}
          {expr === "fear" && <path d={`M78 ${by - 50} Q92 ${by - 58} 106 ${by - 50}`} fill="none" stroke={OUT} strokeWidth={4} strokeLinecap="round" />}
          {expr === "soft" && <path d={`M80 ${by - 46} Q92 ${by - 50} 104 ${by - 46}`} fill="none" stroke={OUT} strokeWidth={4} strokeLinecap="round" />}
          <path
            d={expr === "fear" ? `M96 ${by - 2} q 6 6 12 0` : expr === "soft" ? `M94 ${by - 4} q 8 7 16 0` : `M96 ${by - 2} l 12 0`}
            fill="none"
            stroke={OUT}
            strokeWidth={3}
            strokeLinecap="round"
          />
        </g>
        {legs(false)}
      </g>
    </g>
  );
};

/**
 * Front close-up of an ant's head (for emotional beats and thumbnails). Origin = head centre; head ~520 px wide at
 * s=1, the thorax runs out below. look = pupils -1..1, eye = 0..1 (blink), t = seconds (antennae).
 */
export const AntFace: React.FC<{
  x: number;
  y: number;
  s?: number;
  t: number;
  kind?: AntKind;
  expr?: AntExpr;
  eye?: number;
  look?: number;
  lookY?: number;
  turn?: number;
  light?: string;
  dust?: number;
}> = ({ x, y, s = 1, t, kind = "gold", expr = "calm", eye = 1, look = 0, lookY = 0, turn = 0, light = "#ffe2a0", dust = 0 }) => {
  const c = ANT[kind];
  const a1 = Math.sin(t * 2.6) * 6;
  const a2 = Math.sin(t * 2.2 + 1.3) * 6;
  const fear = expr === "fear";
  const brave = expr === "brave";
  const soft = expr === "soft";
  const ey = 18 * eye;
  const pr = fear ? 26 : 38;
  const eyeEl = (cx: number, side: 1 | -1) => {
    const browY = fear ? -150 : brave ? -112 : -128;
    const browTilt = brave ? 16 * side * -1 : fear ? -10 * side * -1 : 0;
    return (
      <g>
        <ellipse cx={cx} cy={-40} rx={92} ry={Math.max(2, 5.4 * ey)} fill="#fffaf0" stroke={OUT} strokeWidth={7} />
        {eye > 0.25 && !soft && (
          <>
            <circle cx={cx + look * 34 + turn * 30} cy={-34 + lookY * 26} r={pr + 12} fill="#3b2412" />
            <circle cx={cx + look * 34 + turn * 30} cy={-34 + lookY * 26} r={pr} fill="#0e0704" />
            <circle cx={cx + look * 34 + turn * 30 + 16} cy={-54 + lookY * 26} r={13} fill="#fff" />
            <circle cx={cx + look * 34 + turn * 30 - 14} cy={-18 + lookY * 26} r={6} fill="#fff" opacity={0.8} />
          </>
        )}
        {soft && eye > 0.25 && (
          <>
            <circle cx={cx + look * 30} cy={-26} r={36} fill="#0e0704" />
            <circle cx={cx + look * 30 + 12} cy={-40} r={11} fill="#fff" />
            <path d={`M${cx - 96} -58 Q ${cx} -110 ${cx + 96} -58 L ${cx + 96} -130 L ${cx - 96} -130 z`} fill={c.body} />
            <path d={`M${cx - 92} -60 Q ${cx} -104 ${cx + 92} -60`} fill="none" stroke={OUT} strokeWidth={7} strokeLinecap="round" />
          </>
        )}
        <path d={`M${cx - 70} ${browY + browTilt} Q ${cx} ${browY - 22} ${cx + 70} ${browY - browTilt}`} fill="none" stroke={c.dark} strokeWidth={16} strokeLinecap="round" />
      </g>
    );
  };
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {/* seen head-on at ground level: body hidden behind the head, six legs arched out to both sides */}
      <ellipse cx={0} cy={470} rx={470} ry={46} fill="#000" opacity={0.22} />
      <ellipse cx={0} cy={300} rx={170} ry={95} fill={c.dark} stroke={OUT} strokeWidth={7} />
      {[2, 1, 0].map((i) =>
        [-1, 1].map((sg) => {
          const w = Math.sin(t * 3 + i + sg) * 6;
          const hx = sg * (110 + i * 20);
          const hy = 250 + i * 18;
          const kx = sg * (255 + i * 70);
          const ky = 150 - i * 30 + w;
          const fx = sg * (320 + i * 105);
          const fy = 468 - i * 14;
          const d = `M${hx} ${hy} Q ${sg * (200 + i * 60)} ${ky - 30} ${kx} ${ky} Q ${kx + sg * 40} ${ky + 40} ${fx} ${fy}`;
          return (
            <g key={`${i}${sg}`} opacity={i === 2 ? 0.85 : 1}>
              <path d={d} fill="none" stroke={OUT} strokeWidth={38 - i * 5} strokeLinecap="round" strokeLinejoin="round" />
              <path d={d} fill="none" stroke={i === 0 ? c.body : c.dark} strokeWidth={22 - i * 4} strokeLinecap="round" strokeLinejoin="round" />
              <circle cx={kx} cy={ky} r={13 - i * 2} fill={c.hi} opacity={0.5} />
            </g>
          );
        }),
      )}
      {/* mandible tips under the chin */}
      <path d="M-60 240 Q -90 320 -20 330 Q -40 300 -30 260 Z" fill={c.dark} stroke={OUT} strokeWidth={6} />
      <path d="M60 240 Q 90 320 20 330 Q 40 300 30 260 Z" fill={c.dark} stroke={OUT} strokeWidth={6} />
      {/* antennae */}
      <g transform={`rotate(${turn * 6})`}>
        <path d={`M-110 -210 L -190 -420 L ${-330 + a1} ${-470 + a1 * 2}`} fill="none" stroke={OUT} strokeWidth={22} strokeLinecap="round" strokeLinejoin="round" />
        <path d={`M110 -210 L 190 -420 L ${330 + a2} ${-470 + a2 * 2}`} fill="none" stroke={OUT} strokeWidth={22} strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={-330 + a1} cy={-470 + a1 * 2} r={20} fill={c.dark} stroke={OUT} strokeWidth={6} />
        <circle cx={330 + a2} cy={-470 + a2 * 2} r={20} fill={c.dark} stroke={OUT} strokeWidth={6} />
      </g>
      {/* head */}
      <g transform={`translate(${turn * 24} 0)`}>
        <path d="M0 -270 C 210 -270 280 -120 270 20 C 260 170 150 280 0 285 C -150 280 -260 170 -270 20 C -280 -120 -210 -270 0 -270 Z" fill={c.body} stroke={OUT} strokeWidth={9} />
        <ellipse cx={-90 + turn * 40} cy={-190} rx={110} ry={44} fill={c.hi} opacity={0.55} transform="rotate(-14)" />
        <path d="M-250 60 Q -220 200 -110 260" fill="none" stroke={c.dark} strokeWidth={20} opacity={0.35} strokeLinecap="round" />
        {/* tiny hairs / texture */}
        {Array.from({ length: 22 }, (_, i) => {
          const a = rnd(i) * Math.PI * 2;
          const r = 150 + rnd(i + 40) * 100;
          return <circle key={i} cx={Math.cos(a) * r} cy={Math.sin(a) * r * 0.92 + 10} r={3} fill={c.dark} opacity={0.45} />;
        })}
        {eyeEl(-118, -1)}
        {eyeEl(118, 1)}
        {/* cheeks + mouth */}
        <ellipse cx={-185} cy={90} rx={40} ry={22} fill="#ff8a6a" opacity={0.28} />
        <ellipse cx={185} cy={90} rx={40} ry={22} fill="#ff8a6a" opacity={0.28} />
        {fear ? (
          <ellipse cx={0} cy={120} rx={26} ry={30} fill="#3a1208" stroke={OUT} strokeWidth={6} />
        ) : brave ? (
          <path d="M-46 118 L 46 112" stroke={OUT} strokeWidth={9} strokeLinecap="round" />
        ) : (
          <path d={soft ? "M-56 104 Q 0 150 56 104" : "M-40 112 Q 0 130 40 112"} fill="none" stroke={OUT} strokeWidth={9} strokeLinecap="round" />
        )}
        {/* rim light */}
        <path d="M150 -230 C 250 -170 290 -40 270 40" fill="none" stroke={light} strokeWidth={14} opacity={0.75} strokeLinecap="round" />
        {dust > 0 && <circle cx={0} cy={0} r={300} fill="#8a5a2a" opacity={dust * 0.35} />}
      </g>
    </g>
  );
};

/** Wheat grain (the "ziddi" worker's load). */
export const WheatGrain: React.FC<{ x?: number; y?: number; s?: number; r?: number }> = ({ x = 0, y = 0, s = 1, r = -10 }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
    <ellipse cx={0} cy={0} rx={48} ry={28} fill="#e2a948" stroke={OUT} strokeWidth={4} />
    <path d="M-40 0 Q 0 6 40 0" fill="none" stroke="#a06a22" strokeWidth={4} />
    <ellipse cx={-10} cy={-12} rx={22} ry={7} fill="#fbe0a0" opacity={0.8} />
  </g>
);

/** Ant egg / larva (white, carried by a small ant). */
export const AntEgg: React.FC<{ x?: number; y?: number; s?: number }> = ({ x = 0, y = 0, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={0} cy={0} rx={26} ry={17} fill="#fffaf0" stroke={OUT} strokeWidth={3} />
    <ellipse cx={-6} cy={-6} rx={10} ry={4} fill="#fff" />
  </g>
);

// ------------------------------------------------------------------ world
export type MeadowMood = "dawn" | "dust" | "dark" | "gold";
const SKYC: Record<MeadowMood, [string, string, string]> = {
  dawn: ["#9fd0e8", "#ffe3b0", "#ffc98a"],
  dust: ["#b07a48", "#d9a466", "#c4813e"],
  dark: ["#3e2a1c", "#5e4026", "#6e4a2a"],
  gold: ["#ffd98c", "#ffecc2", "#ffc46a"],
};
const mixC = (a: string, b: string, k: number) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const A = p(a);
  const B = p(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * Math.max(0, Math.min(1, k)))).join(",")})`;
};

/** Sky gradient with sun bokeh; `dust` 0..1 blends dawn -> dust -> dark when `to` is given. */
export const MeadowSky: React.FC<{ w: number; h: number; mood: MeadowMood; to?: MeadowMood; k?: number; t: number; sunX?: number; sunY?: number }> = ({
  w,
  h,
  mood,
  to,
  k = 0,
  t,
  sunX = 760,
  sunY = 520,
}) => {
  const A = SKYC[mood];
  const B = SKYC[to ?? mood];
  const col = (i: number) => mixC(A[i], B[i], k);
  const id = `msky-${mood}-${to ?? "x"}`;
  const sunO = (mood === "dark" ? 0.1 : 1) * (1 - (to === "dark" || to === "dust" ? k * 0.8 : 0));
  return (
    <g>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={col(0)} />
          <stop offset="0.6" stopColor={col(1)} />
          <stop offset="1" stopColor={col(2)} />
        </linearGradient>
        <radialGradient id={`${id}-sun`}>
          <stop offset="0" stopColor="#fffbe8" stopOpacity={1} />
          <stop offset="0.25" stopColor="#ffe9a8" stopOpacity={0.8} />
          <stop offset="1" stopColor="#ffd27a" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect x={-200} y={-200} width={w + 400} height={h + 400} fill={`url(#${id})`} />
      <circle cx={sunX} cy={sunY} r={420} fill={`url(#${id}-sun)`} opacity={sunO} />
      {Array.from({ length: 9 }, (_, i) => (
        <circle
          key={i}
          cx={(rnd(i) * w + Math.sin(t * 0.3 + i) * 30) % w}
          cy={200 + rnd(i + 9) * 900}
          r={30 + rnd(i + 3) * 70}
          fill="#fff6d8"
          opacity={0.1 * sunO}
        />
      ))}
    </g>
  );
};

/** One giant grass blade from (x, base) up `h` px; bend = lean px at the tip. */
export const GrassBlade: React.FC<{ x: number; base: number; h: number; w?: number; bend?: number; color?: string; dark?: string }> = ({
  x,
  base,
  h,
  w = 40,
  bend = 0,
  color = "#6fae3c",
  dark = "#3f7a22",
}) => {
  const tx = x + bend;
  const ty = base - h;
  return (
    <g>
      <path
        d={`M${x - w / 2} ${base} C ${x - w / 2} ${base - h * 0.5}, ${tx - w * 0.3 + bend * 0.2} ${ty + h * 0.25}, ${tx} ${ty} C ${tx + w * 0.3 + bend * 0.2} ${ty + h * 0.25}, ${x + w / 2} ${base - h * 0.5}, ${x + w / 2} ${base} Z`}
        fill={color}
        stroke={OUT}
        strokeWidth={3}
      />
      <path d={`M${x} ${base} C ${x} ${base - h * 0.5}, ${tx + bend * 0.1} ${ty + h * 0.3}, ${tx} ${ty + 8}`} fill="none" stroke={dark} strokeWidth={4} opacity={0.6} />
    </g>
  );
};

/** A band of grass blades between x0..x1 (seeded). sway = wind/shake offset, scale = blade size. */
export const GrassBand: React.FC<{ x0: number; x1: number; base: number; n: number; seed?: number; hMin?: number; hMax?: number; sway?: number; t: number; tone?: "fresh" | "far" | "dusty" | "night" }> = ({
  x0,
  x1,
  base,
  n,
  seed = 1,
  hMin = 300,
  hMax = 900,
  sway = 0,
  t,
  tone = "fresh",
}) => {
  const pal = {
    fresh: [["#76b640", "#3f7a22"], ["#8cc850", "#4f8a2c"], ["#5f9c34", "#346a1c"]],
    far: [["#a9cf86", "#7fa862"], ["#b9d896", "#8db470"], ["#98c27a", "#6f9a56"]],
    dusty: [["#9a9a4e", "#6a6630"], ["#a8a258", "#76703a"], ["#8a8844", "#5c5a2a"]],
    night: [["#3e5a2c", "#24361a"], ["#4a6634", "#2c4020"], ["#34502a", "#1e3016"]],
  }[tone];
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const r = rnd(i * 3 + seed * 101);
        const x = x0 + ((i + rnd(i + seed) * 0.8) / n) * (x1 - x0);
        const h = hMin + r * (hMax - hMin);
        const [c, d] = pal[i % 3];
        const bend = (rnd(i + 7 + seed) - 0.5) * h * 0.25 + Math.sin(t * 1.3 + i * 1.7) * h * 0.02 + sway * (h / hMax);
        return <GrassBlade key={i} x={x} base={base} h={h} w={18 + r * 30} bend={bend} color={c} dark={d} />;
      })}
    </g>
  );
};

/** Ground of soil seen from ant height, with grains and small pebbles (seeded). tremble = 0..1 shake of grains. */
export const SoilGround: React.FC<{ w: number; y: number; t: number; tremble?: number; tone?: "fresh" | "dusty" | "dark" | "gold" }> = ({ w, y, t, tremble = 0, tone = "fresh" }) => {
  const top = { fresh: "#b98a56", dusty: "#a87a4a", dark: "#5a3e26", gold: "#d4a060" }[tone];
  const bot = { fresh: "#7a5232", dusty: "#6e4a2a", dark: "#2e1e12", gold: "#94643a" }[tone];
  return (
    <g>
      <defs>
        <linearGradient id={`soil-${tone}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bot} />
        </linearGradient>
      </defs>
      <path d={`M-300 ${y} Q ${w * 0.3} ${y - 18} ${w * 0.6} ${y + 6} T ${w + 300} ${y} L ${w + 300} ${y + 1400} L -300 ${y + 1400} Z`} fill={`url(#soil-${tone})`} />
      {Array.from({ length: 70 }, (_, i) => {
        const gx = -100 + rnd(i) * (w + 200);
        const gy = y + 10 + Math.pow(rnd(i + 70), 1.6) * 900;
        const sz = 3 + (gy - y) * 0.02 + rnd(i + 5) * 6;
        const jump = tremble * Math.max(0, Math.sin(t * 22 + i * 2.1)) * (6 + rnd(i) * 10);
        return <ellipse key={i} cx={gx} cy={gy - jump} rx={sz} ry={sz * 0.7} fill={rnd(i + 2) > 0.5 ? "#e8c48e" : "#5e3c22"} opacity={0.7} />;
      })}
    </g>
  );
};

/** Pebble / small stone (a boulder for an ant). jump = px it is lifted (ground shake). */
export const Pebble: React.FC<{ x: number; y: number; r: number; jump?: number; tone?: string; seed?: number }> = ({ x, y, r, jump = 0, tone = "#b5a58e", seed = 1 }) => {
  const k = rnd(seed);
  return (
    <g transform={`translate(${x} ${y - jump}) rotate(${(k - 0.5) * 20 + jump * 0.6})`}>
      <ellipse cx={0} cy={r * 0.15 + jump} rx={r * 1.05} ry={r * 0.22} fill="#000" opacity={0.2} />
      <path
        d={`M${-r} 0 C ${-r} ${-r * 0.8}, ${-r * 0.4} ${-r * (0.9 + k * 0.2)}, ${r * 0.1} ${-r * 0.95} C ${r * 0.7} ${-r}, ${r} ${-r * 0.5}, ${r} 0 Z`}
        fill={tone}
        stroke={OUT}
        strokeWidth={4}
      />
      <path d={`M${-r * 0.6} ${-r * 0.5} Q ${-r * 0.2} ${-r * 0.85} ${r * 0.3} ${-r * 0.78}`} fill="none" stroke="#fff" strokeWidth={r * 0.08} opacity={0.35} strokeLinecap="round" />
      <circle cx={r * 0.3} cy={-r * 0.35} r={r * 0.06} fill="#000" opacity={0.15} />
    </g>
  );
};

/** Dew drop on a leaf with ripples (Jurassic-cup shake): ripple 0..1 strength, t seconds, fall 0..1 = drop falls. */
export const DewDrop: React.FC<{ x: number; y: number; r: number; t: number; ripple?: number; fall?: number; tint?: string }> = ({ x, y, r, t, ripple = 0, fall = 0, tint = "#bfe6ff" }) => {
  const wob = ripple * Math.sin(t * 30) * 0.06;
  return (
    <g transform={`translate(${x} ${y + fall * fall * 900})`}>
      <defs>
        <radialGradient id="dew-g" cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#ffffff" stopOpacity={0.95} />
          <stop offset="0.35" stopColor={tint} stopOpacity={0.55} />
          <stop offset="1" stopColor="#4a8ab8" stopOpacity={0.55} />
        </radialGradient>
      </defs>
      <ellipse cx={0} cy={r * 0.92} rx={r * 0.9} ry={r * 0.16} fill="#000" opacity={0.12 * (1 - fall)} />
      <ellipse cx={0} cy={0} rx={r * (1 + wob)} ry={r * (0.92 - wob)} fill="url(#dew-g)" stroke="#2f6a92" strokeWidth={3} strokeOpacity={0.5} />
      {[0, 1, 2].map((i) => {
        const ph = (t * 1.8 + i / 3) % 1;
        return ripple > 0.05 ? (
          <ellipse key={i} cx={0} cy={r * 0.25} rx={r * 0.85 * ph} ry={r * 0.22 * ph} fill="none" stroke="#fff" strokeWidth={3} opacity={ripple * (1 - ph) * 0.9} />
        ) : null;
      })}
      <ellipse cx={-r * 0.35} cy={-r * 0.4} rx={r * 0.22} ry={r * 0.14} fill="#fff" opacity={0.9} transform={`rotate(-30 ${-r * 0.35} ${-r * 0.4})`} />
      <circle cx={r * 0.4} cy={r * 0.35} r={r * 0.07} fill="#fff" opacity={0.7} />
    </g>
  );
};

/** Leaf lying across the frame (for the dew drop). */
export const Leaf: React.FC<{ x: number; y: number; w: number; r?: number; color?: string }> = ({ x, y, w, r = 0, color = "#5fa236" }) => (
  <g transform={`translate(${x} ${y}) rotate(${r})`}>
    <path d={`M${-w / 2} 0 Q 0 ${-w * 0.18} ${w / 2} 0 Q 0 ${w * 0.16} ${-w / 2} 0 Z`} fill={color} stroke={OUT} strokeWidth={4} />
    <path d={`M${-w / 2} 0 Q 0 -6 ${w / 2} 0`} fill="none" stroke="#3a6e1e" strokeWidth={4} />
    {[-0.3, -0.1, 0.1, 0.3].map((k) => (
      <path key={k} d={`M${w * k} -3 q ${w * 0.08} ${-w * 0.07} ${w * 0.16} ${-w * 0.09}`} fill="none" stroke="#3a6e1e" strokeWidth={3} opacity={0.6} />
    ))}
  </g>
);

/** Ant hill: soil mound with a dark entrance at (x, y) = ground line under the entrance. glow = warm light inside. */
export const AntHill: React.FC<{ x: number; y: number; s?: number; t: number; tremble?: number; glow?: number }> = ({ x, y, s = 1, t, tremble = 0, glow = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-520 20 Q -300 -40 -170 -150 Q -60 -230 0 -232 Q 60 -230 170 -150 Q 300 -40 520 20 Z" fill="#a8774a" stroke={OUT} strokeWidth={5} />
    <path d="M-400 0 Q -250 -60 -150 -140" fill="none" stroke="#c89866" strokeWidth={18} opacity={0.6} strokeLinecap="round" />
    {Array.from({ length: 40 }, (_, i) => {
      const a = rnd(i + 300);
      const gx = (a - 0.5) * 900;
      const gy = -Math.max(0, 230 - Math.abs(gx) * 0.45) * rnd(i + 301) - 4 - tremble * Math.max(0, Math.sin(t * 20 + i)) * 8;
      return <circle key={i} cx={gx} cy={gy} r={4 + rnd(i + 302) * 7} fill={rnd(i) > 0.5 ? "#d6aa76" : "#6e4626"} opacity={0.8} />;
    })}
    <ellipse cx={0} cy={-120} rx={92} ry={70} fill="#1c1008" stroke={OUT} strokeWidth={6} />
    <ellipse cx={0} cy={-104} rx={70} ry={46} fill="#ffb45a" opacity={glow * 0.5} />
    <path d="M-92 -120 Q 0 -200 92 -120" fill="none" stroke="#6e4626" strokeWidth={14} strokeLinecap="round" />
  </g>
);

/** Underground cross-section: tunnels and chambers, light shaft from the hole, falling crumbs (shake 0..1). */
export const Burrow: React.FC<{ w: number; h: number; t: number; shake?: number; light?: number; children?: React.ReactNode }> = ({ w, h, t, shake = 0, light = 0.5, children }) => (
  <g>
    <rect x={-100} y={-100} width={w + 200} height={h + 200} fill="#5a3a22" />
    {Array.from({ length: 60 }, (_, i) => (
      <circle key={i} cx={rnd(i + 500) * w} cy={rnd(i + 560) * h} r={3 + rnd(i + 620) * 9} fill={rnd(i) > 0.5 ? "#6e4a2c" : "#46301c"} />
    ))}
    {/* tunnels */}
    <path d={`M${w * 0.5} -50 C ${w * 0.5} ${h * 0.2}, ${w * 0.3} ${h * 0.3}, ${w * 0.25} ${h * 0.5} S ${w * 0.4} ${h * 0.8}, ${w * 0.7} ${h * 0.75}`} fill="none" stroke="#2a1a0e" strokeWidth={130} strokeLinecap="round" />
    <path d={`M${w * 0.25} ${h * 0.5} C ${w * 0.1} ${h * 0.6}, ${w * 0.05} ${h * 0.7}, -40 ${h * 0.72}`} fill="none" stroke="#2a1a0e" strokeWidth={110} strokeLinecap="round" />
    <ellipse cx={w * 0.72} cy={h * 0.74} rx={260} ry={130} fill="#2a1a0e" />
    <ellipse cx={w * 0.72} cy={h * 0.74} rx={230} ry={105} fill="#3a2414" />
    {/* light shaft */}
    <path d={`M${w * 0.44} -60 L ${w * 0.56} -60 L ${w * 0.7} ${h * 0.4} L ${w * 0.3} ${h * 0.4} Z`} fill="#ffd890" opacity={light * 0.35} />
    {children}
    {/* falling crumbs */}
    {shake > 0.02 &&
      Array.from({ length: 14 }, (_, i) => {
        const ph = (t * (0.9 + rnd(i) * 0.6) + rnd(i + 9)) % 1;
        return <circle key={i} cx={w * (0.2 + rnd(i + 40) * 0.6)} cy={ph * h} r={3 + rnd(i + 3) * 5} fill="#a07a50" opacity={shake * (1 - ph)} />;
      })}
  </g>
);

/** Grasshopper, side view facing right. jump 0..1 = leap (body flies up/forward along an arc). */
export const Grasshopper: React.FC<{ x: number; y: number; s?: number; t: number; jump?: number; flip?: boolean }> = ({ x, y, s = 1, t, jump = 0, flip }) => {
  const jx = jump * 600;
  const jy = -Math.sin(jump * Math.PI) * 500;
  const leg = jump > 0 && jump < 0.6 ? 1 : 0;
  return (
    <g transform={`translate(${x + (flip ? -jx : jx) * s} ${y + jy * s}) scale(${flip ? -s : s} ${s}) rotate(${-jump * 20})`}>
      <ellipse cx={0} cy={4} rx={90} ry={10} fill="#000" opacity={0.15 * (1 - jump)} />
      <path d={`M-40 -40 L ${-90 - leg * 40} ${-110 + leg * 90} L ${-60 - leg * 80} ${0 + leg * 40}`} fill="none" stroke="#3f7a22" strokeWidth={14} strokeLinejoin="round" strokeLinecap="round" />
      <path d="M-120 -50 Q -40 -95 70 -62 Q 90 -40 60 -30 Q -40 -20 -120 -50 Z" fill="#7cbf4a" stroke={OUT} strokeWidth={4} />
      <path d="M-100 -56 Q -20 -90 60 -64" fill="none" stroke="#a8e070" strokeWidth={6} opacity={0.7} />
      <ellipse cx={80} cy={-58} rx={30} ry={26} fill="#86c850" stroke={OUT} strokeWidth={4} />
      <circle cx={92} cy={-64} r={9} fill="#1b0f08" />
      <circle cx={95} cy={-67} r={3} fill="#fff" />
      <path d={`M92 -80 q 50 -80 ${120 + Math.sin(t * 6) * 10} -90`} fill="none" stroke={OUT} strokeWidth={3} />
      <path d="M40 -40 L 50 0 M 10 -38 L 0 0" stroke="#3f7a22" strokeWidth={6} strokeLinecap="round" />
    </g>
  );
};

/** Beetle (shiny green), side view facing right. fly 0..1 = shell opens, wings blur, lifts off. */
export const Beetle: React.FC<{ x: number; y: number; s?: number; t: number; fly?: number; flip?: boolean }> = ({ x, y, s = 1, t, fly = 0, flip }) => (
  <g transform={`translate(${x + (flip ? -1 : 1) * fly * fly * 500 * s} ${y - fly * fly * 900 * s}) scale(${flip ? -s : s} ${s})`}>
    {fly > 0.05 &&
      [0, 1].map((i) => (
        <ellipse key={i} cx={-20} cy={-90} rx={110} ry={30} fill="#e8f4ff" opacity={0.45} transform={`rotate(${-30 + Math.sin(t * 90 + i) * 25} 0 -60)`} />
      ))}
    {[-30, 0, 30].map((lx) => (
      <path key={lx} d={`M${lx} -30 l ${12 + Math.sin(t * 14 + lx) * 6} 30`} stroke={OUT} strokeWidth={6} strokeLinecap="round" />
    ))}
    <g transform={`rotate(${-fly * 25} 10 -50)`}>
      <ellipse cx={0} cy={-52} rx={78} ry={46} fill="#1f6a4a" stroke={OUT} strokeWidth={5} />
      <ellipse cx={-14} cy={-74} rx={40} ry={12} fill="#7fe0b0" opacity={0.7} />
      <path d="M-70 -52 L 70 -52" stroke="#0e3a28" strokeWidth={3} />
    </g>
    <circle cx={78} cy={-44} r={24} fill="#123a2a" stroke={OUT} strokeWidth={4} />
    <circle cx={88} cy={-50} r={6} fill="#fff" />
  </g>
);

/** Wall of dust rolling in on the horizon. k 0..1 = how near (height + darkness), t seconds. */
export const DustWall: React.FC<{ w: number; y: number; k: number; t: number }> = ({ w, y, k, t }) => {
  const hgt = 140 + k * 1100;
  return (
    <g>
      <rect x={-300} y={y - hgt * 0.55} width={w + 600} height={hgt * 0.6 + 400} fill="#b88654" opacity={0.25 + k * 0.4} />
      {Array.from({ length: 22 }, (_, i) => {
        const cx = -200 + ((i / 21) * (w + 400) + t * (20 + rnd(i) * 30)) % (w + 400);
        const cy = y - rnd(i + 30) * hgt * 0.75;
        const r = (80 + rnd(i + 60) * 160) * (0.5 + k);
        return <circle key={i} cx={cx} cy={cy} r={r} fill={rnd(i + 90) > 0.5 ? "#c8955e" : "#9a6a3e"} opacity={0.35 + k * 0.35} />;
      })}
    </g>
  );
};

/** Soft shadows of big birds sweeping over the ground (screen-space x from progress p 0..1). */
export const BirdShadows: React.FC<{ w: number; y: number; p: number; n?: number; o?: number }> = ({ w, y, p, n = 3, o = 0.4 }) => (
  <g opacity={o}>
    {Array.from({ length: n }, (_, i) => {
      const x = -900 + (p * 1.2 + i * 0.22) * (w + 1800) * 0.75;
      const yy = y + i * 120 - 60;
      const sc = 1 + rnd(i) * 0.5;
      return (
        <path
          key={i}
          d="M-420 0 Q -200 -70 0 -10 Q 200 -70 420 0 Q 200 30 0 40 Q -200 30 -420 0 Z"
          transform={`translate(${x} ${yy}) scale(${sc} ${sc * 0.6})`}
          fill="#1a120a"
          filter="url(#blur6)"
        />
      );
    })}
  </g>
);

/** Floating pollen / dust motes (screen space), lit by the sun. */
export const Motes: React.FC<{ w: number; h: number; t: number; n?: number; color?: string; o?: number }> = ({ w, h, t, n = 28, color = "#fff4c8", o = 0.7 }) => (
  <g>
    {Array.from({ length: n }, (_, i) => {
      const x = (rnd(i) * w + t * (10 + rnd(i + 1) * 30) + Math.sin(t + i) * 30) % w;
      const y = (rnd(i + 2) * h - t * (8 + rnd(i + 3) * 20) + h * 10) % h;
      return <circle key={i} cx={x} cy={y} r={2 + rnd(i + 4) * 6} fill={color} opacity={o * (0.4 + rnd(i + 5) * 0.6)} />;
    })}
  </g>
);
