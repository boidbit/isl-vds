// Miniature kit (owner, 2026-12-15: "khamosh film ... with miniature look"): Mughal-Persian miniature painting in SVG.
// Flat gouache colour on cream paper, fine ink outlines, gold leaf, patterned cloth, a high horizon, tiers of figures.
// The illuminated gold border (`MBorder`) stays on every frame: it is the series' signature.
//   MDefs        patterns + paper grain (put once in every shot)
//   MGrain       paper texture over the whole picture (screen space)
//   MBorder      illuminated border (screen space, overlay)
//   MSky, MCloud, MHills, MPalm, MTent      the world
//   MSeated      a captive sitting on the ground (woman / child), cheap enough for 60 per shot
//   MHead, MFace the lead's head (any size), MKid a child (baby / toddler) with moods
//   Mom          the lead, a jointed paper puppet (run, kneel, carry) with a flying shawl ribbon
//   Cartouche    the text card (cream panel, gold frame): all story text is told with these
// Islamic rules: never draw Allah, Prophets, angels or named Companions with this kit (no figure, light beam or shadow).

import React from "react";
import { Easing } from "remotion";

export const M = {
  paper: "#f1e3bf",
  ink: "#3a2418",
  inkL: "#6b4a34",
  gold: "#d8a835",
  goldL: "#f3d57a",
  goldD: "#a8761c",
  lapis: "#274a8a",
  lapisD: "#1b3568",
  lapisL: "#4a72b8",
  vermil: "#c8402c",
  madder: "#b23a52",
  madderD: "#8b2a40",
  saffron: "#eaa92c",
  mal: "#2f7d62",
  malD: "#1f5a45",
  sand: "#e6c086",
  sandD: "#d3a566",
  ochre: "#c98f4f",
  terra: "#b25f3c",
  rose: "#d98c85",
  cream: "#f7eed7",
  skin: "#e9b98e",
  skinD: "#d29c70",
  skinL: "#f3cfa9",
  indigo: "#2a2d6a",
  sage: "#8aa07a",
  dust: "#d8b88a",
  white: "#fbf5e6",
};

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const io = (x: number) => Easing.inOut(Easing.cubic)(clamp01(x));
export const outE = (x: number) => Easing.out(Easing.cubic)(clamp01(x));
export const rnd = (i: number) => {
  const h = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
  return h - Math.floor(h);
};
const OL = M.ink;
const pick = <T,>(arr: T[], i: number) => arr[Math.floor(rnd(i) * arr.length) % arr.length];

// ------------------------------------------------------------------ defs, paper, border
export const MDefs: React.FC = () => (
  <defs>
    <pattern id="mn-dia" width="36" height="36" patternUnits="userSpaceOnUse">
      <path d="M18 1 L35 18 L18 35 L1 18Z" fill="none" stroke="#fff6dc" strokeWidth={2.2} opacity={0.5} />
      <circle cx={18} cy={18} r={3.2} fill={M.goldL} opacity={0.85} />
    </pattern>
    <pattern id="mn-stripe" width="34" height="34" patternUnits="userSpaceOnUse">
      <rect width={17} height={34} fill="#fff6dc" opacity={0.28} />
    </pattern>
    <pattern id="mn-dots" width="20" height="20" patternUnits="userSpaceOnUse">
      <circle cx={5} cy={5} r={2.2} fill="#fff1c8" opacity={0.7} />
      <circle cx={15} cy={15} r={2.2} fill={M.goldL} opacity={0.8} />
    </pattern>
    <pattern id="mn-flower" width="56" height="56" patternUnits="userSpaceOnUse">
      <g transform="translate(28 28)">
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <ellipse key={a} cx={0} cy={-9} rx={4.4} ry={8} fill={M.goldL} stroke={M.goldD} strokeWidth={0.8} transform={`rotate(${a})`} />
        ))}
        <circle r={4.2} fill={M.vermil} stroke={M.goldD} strokeWidth={0.8} />
      </g>
    </pattern>
    <filter id="mn-grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={4} result="n" />
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.30  0 0 0 0 0.20  0 0 0 0 0.10  0 0 0 0.22 0" />
    </filter>
    <filter id="mn-mottle" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.006 0.009" numOctaves={3} seed={11} result="n" />
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.42  0 0 0 0 0.26  0 0 0 0 0.1  0 0 0 0.95 -0.28" />
    </filter>
    <filter id="mn-soft" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation={9} />
    </filter>
  </defs>
);

/** Paper texture over the finished picture. */
export const MGrain: React.FC = () => (
  <g style={{ mixBlendMode: "multiply" }} pointerEvents="none">
    <rect width={1080} height={1920} filter="url(#mn-mottle)" opacity={0.55} />
    <rect width={1080} height={1920} filter="url(#mn-grain)" opacity={0.7} />
  </g>
);

/** The illuminated border, drawn in screen space over every frame (the series signature). */
export const MBorder: React.FC = () => {
  const band = "M0 0 H1080 V1920 H0Z M66 66 V1854 H1014 V66Z";
  const corner = (x: number, y: number) => (
    <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
      <circle r={46} fill={M.gold} stroke={OL} strokeWidth={2.5} />
      <circle r={36} fill={M.lapisD} stroke={M.goldL} strokeWidth={2} />
      {[0, 45, 90, 135].map((a) => (
        <path key={a} d="M0 -30 L7 0 L0 30 L-7 0Z" fill={M.goldL} stroke={M.goldD} strokeWidth={0.8} transform={`rotate(${a})`} />
      ))}
      <circle r={7} fill={M.vermil} stroke={M.goldD} strokeWidth={1} />
    </g>
  );
  return (
    <svg viewBox="0 0 1080 1920" width="100%" height="100%" style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
      <MDefs />
      <path d={band} fill={M.lapis} fillRule="evenodd" />
      <path d={band} fill="url(#mn-flower)" fillRule="evenodd" opacity={0.95} />
      <rect x={66} y={66} width={948} height={1788} fill="none" stroke={M.goldL} strokeWidth={7} />
      <rect x={72} y={72} width={936} height={1776} fill="none" stroke={OL} strokeWidth={2.5} />
      <rect x={10} y={10} width={1060} height={1900} fill="none" stroke={M.goldD} strokeWidth={3} />
      <rect x={3} y={3} width={1074} height={1914} fill="none" stroke={OL} strokeWidth={4} />
      {[
        [38, 38],
        [1042, 38],
        [38, 1882],
        [1042, 1882],
      ].map(([x, y]) => corner(x, y))}
      {[540].map((x) => (
        <g key={x}>
          <path transform={`translate(${x} 38)`} d="M-60 12 Q0 -26 60 12 Q0 -6 -60 12Z" fill={M.goldL} stroke={OL} strokeWidth={1.5} />
          <path transform={`translate(${x} 1882) scale(1 -1)`} d="M-60 12 Q0 -26 60 12 Q0 -6 -60 12Z" fill={M.goldL} stroke={OL} strokeWidth={1.5} />
        </g>
      ))}
    </svg>
  );
};

// ------------------------------------------------------------------ the world
const cloudPath = "M0 34 C-6 14 18 4 34 14 C42 -8 82 -6 90 16 C112 8 134 24 126 40 C100 52 20 52 0 34Z";
export const MCloud: React.FC<{ x: number; y: number; s?: number; t: number; tint?: string }> = ({ x, y, s = 1, t, tint = M.white }) => (
  <g transform={`translate(${x + Math.sin(t / 90 + x) * 14} ${y}) scale(${s})`}>
    <path d={cloudPath} fill={tint} stroke={OL} strokeWidth={2.2 / s} strokeLinejoin="round" />
    <path d="M30 26 C40 16 56 18 58 28 M66 30 C74 20 90 22 92 32" fill="none" stroke={OL} strokeWidth={1.6 / s} opacity={0.55} />
    <path d="M126 40 C140 44 146 56 134 62" fill="none" stroke={OL} strokeWidth={2 / s} strokeLinecap="round" />
  </g>
);

/** Flat gold sky down to the horizon, with scroll clouds. `warm` 0 = pale noon, 1 = deep gold. */
export const MSky: React.FC<{ horizon: number; t: number; warm?: number; x0?: number; x1?: number }> = ({ horizon, t, warm = 0, x0 = -200, x1 = 2800 }) => {
  const top = warm > 0.5 ? "#e2972f" : "#efd283";
  const low = warm > 0.5 ? "#f6cb68" : "#f7e6b2";
  const w = x1 - x0;
  return (
    <g>
      <rect x={x0} y={-600} width={w} height={horizon + 640} fill={top} />
      <rect x={x0} y={horizon * 0.46} width={w} height={horizon * 0.54 + 40} fill={low} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <MCloud key={i} x={x0 + 160 + i * 520 + rnd(i) * 160} y={horizon * (0.14 + 0.5 * rnd(i + 7)) - 40} s={0.9 + rnd(i + 3) * 0.7} t={t} />
      ))}
    </g>
  );
};

const hillPath = (x0: number, x1: number, y: number, amp: number, seed: number) => {
  let d = `M${x0} ${y + 400} L${x0} ${y}`;
  for (let x = x0; x <= x1; x += 40) d += ` L${x} ${y - amp * (0.5 + 0.5 * Math.sin(x / 210 + seed) * Math.cos(x / 370 + seed * 2.1))}`;
  return d + ` L${x1} ${y + 400}Z`;
};

/** Three tiers of rose / ochre hills with small round trees. */
export const MHills: React.FC<{ y: number; x0?: number; x1?: number }> = ({ y, x0 = -200, x1 = 2800 }) => (
  <g>
    <path d={hillPath(x0, x1, y - 80, 70, 1.3)} fill="#d9b49a" stroke={OL} strokeWidth={2} />
    <path d={hillPath(x0, x1, y - 20, 60, 4.1)} fill="#c99a6c" stroke={OL} strokeWidth={2} />
    {Array.from({ length: 22 }, (_, i) => {
      const x = x0 + 80 + i * 140 + rnd(i) * 70;
      const s = 0.7 + rnd(i + 4) * 0.6;
      return (
        <g key={i} transform={`translate(${x} ${y - 10 - rnd(i + 9) * 40}) scale(${s})`}>
          <rect x={-3} y={-34} width={6} height={36} fill={M.inkL} />
          <circle cx={0} cy={-52} r={24} fill={i % 3 === 0 ? M.malD : i % 3 === 1 ? M.mal : M.sage} stroke={OL} strokeWidth={2} />
          <circle cx={-8} cy={-58} r={5} fill={M.cream} opacity={0.5} />
        </g>
      );
    })}
  </g>
);

export const MPalm: React.FC<{ x: number; y: number; s?: number; t: number; seed?: number }> = ({ x, y, s = 1, t, seed = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-12 0 C-8 -110 -6 -200 -9 -300 L9 -300 C8 -200 10 -110 14 0Z" fill={M.ochre} stroke={OL} strokeWidth={2.5} />
    {Array.from({ length: 9 }, (_, i) => (
      <path key={i} d={`M-11 ${-i * 33} Q0 ${-i * 33 + 8} 12 ${-i * 33}`} fill="none" stroke={OL} strokeWidth={1.6} opacity={0.7} />
    ))}
    {[-70, -38, -8, 22, 52, 82, 112, 142].map((a, i) => {
      const sway = Math.sin(t / 40 + seed + i) * 3;
      return (
        <g key={a} transform={`translate(0 -300) rotate(${a - 90 + sway})`}>
          <path d="M0 0 C60 -26 130 -22 190 18 C130 -4 60 -2 0 8Z" fill={i % 2 ? M.mal : M.malD} stroke={OL} strokeWidth={2} />
          <path d="M20 -2 L170 14" stroke={M.goldL} strokeWidth={1.2} opacity={0.7} />
        </g>
      );
    })}
    <circle cx={-10} cy={-296} r={8} fill={M.terra} stroke={OL} strokeWidth={1.5} />
    <circle cx={10} cy={-292} r={8} fill={M.terra} stroke={OL} strokeWidth={1.5} />
  </g>
);

/** A tent with patterned cloth; (x,y) = centre of the ground line. */
export const MTent: React.FC<{ x: number; y: number; w: number; h: number; color: string; pat?: "dia" | "stripe" | "dots"; open?: boolean }> = ({ x, y, w, h, color, pat = "dia", open = false }) => {
  const rh = h * 0.45;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-w / 2} y={-h} width={w} height={h} fill={color} stroke={OL} strokeWidth={2.5} />
      <rect x={-w / 2} y={-h} width={w} height={h} fill={`url(#mn-${pat})`} />
      <path d={`M${-w / 2 - 14} ${-h} L0 ${-h - rh} L${w / 2 + 14} ${-h}Z`} fill={M.cream} stroke={OL} strokeWidth={2.5} strokeLinejoin="round" />
      <path d={`M${-w / 2 - 14} ${-h} L0 ${-h - rh} L${w / 2 + 14} ${-h}Z`} fill={`url(#mn-${pat === "dia" ? "stripe" : "dia"})`} opacity={0.7} />
      {Array.from({ length: 6 }, (_, i) => {
        const bx = -w / 2 - 14 + ((w + 28) / 6) * i;
        return <path key={i} d={`M${bx} ${-h} q${(w + 28) / 12} 16 ${(w + 28) / 6} 0`} fill={M.vermil} stroke={OL} strokeWidth={1.6} />;
      })}
      <circle cx={0} cy={-h - rh - 8} r={9} fill={M.gold} stroke={OL} strokeWidth={2} />
      <path d={`M${-w * 0.16} 0 L${-w * 0.16} ${-h * 0.5} Q0 ${-h * 0.72} ${w * 0.16} ${-h * 0.5} L${w * 0.16} 0Z`} fill={open ? "#2a1810" : M.lapisD} stroke={OL} strokeWidth={2} />
      <path d={`M${-w / 2 - 14} ${-h} L${-w / 2 - 40} 6 M${w / 2 + 14} ${-h} L${w / 2 + 40} 6`} stroke={OL} strokeWidth={1.6} />
    </g>
  );
};

// ------------------------------------------------------------------ captives sitting on the ground
const ROBES = ["#b8845a", "#8aa07a", "#c97f78", "#7d8fb0", "#b09a6c", "#9a6f8a", "#c9a25a", "#6f8f86"];
const SCARVES = ["#e8dcc0", "#d9a58c", "#a9b8c9", "#c9b27a", "#b98a9a", "#9db08a"];

/** A rug (kilim) under a group: flat, with a border and a lattice. (x,y) = middle of its back edge. */
export const MRug: React.FC<{ x: number; y: number; s: number; seed: number }> = ({ x, y, s, seed }) => {
  const c = pick([M.vermil, M.lapis, M.madder, M.mal, M.terra], seed);
  const c2 = pick([M.saffron, M.cream, M.goldL], seed + 3);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-130 -6 L130 -6 L160 40 L-160 40Z" fill={c} stroke={OL} strokeWidth={2.4} strokeLinejoin="round" />
      <path d="M-112 2 L112 2 L136 32 L-136 32Z" fill="none" stroke={c2} strokeWidth={3} />
      <path d="M-112 2 L112 2 L136 32 L-136 32Z" fill="url(#mn-dia)" opacity={0.8} />
    </g>
  );
};

const ROBE_PAT = ["dots", "stripe", "dia", "none"] as const;
/** One captive on the ground. (x,y) = where she sits, s = depth scale. baby = a swaddled baby in the lap, child = a child. */
export const MSeated: React.FC<{ x: number; y: number; s: number; seed: number; t: number; baby?: boolean; child?: boolean; face?: 1 | -1 }> = ({ x, y, s, seed, t, baby = false, child = false, face = 1 }) => {
  const robe = pick(ROBES, seed);
  const scarf = pick(SCARVES, seed + 5);
  const pat = pick([...ROBE_PAT], seed + 2);
  const k = child ? 0.64 : 1;
  const sway = Math.sin(t / 34 + seed * 1.7) * 2.2;
  const robePath = "M-70 3 C-68 -30 -52 -52 -30 -86 L28 -86 C50 -52 66 -30 70 3 Q0 17 -70 3Z";
  return (
    <g transform={`translate(${x} ${y}) scale(${s * k * face} ${s * k})`}>
      <ellipse cx={0} cy={5} rx={74} ry={11} fill="#8a5c34" opacity={0.3} />
      <path d={robePath} fill={robe} stroke={OL} strokeWidth={2.4} strokeLinejoin="round" />
      {pat !== "none" && <path d={robePath} fill={`url(#mn-${pat})`} opacity={0.6} />}
      <path d="M-46 -2 C-38 -26 -22 -34 -4 -32 M10 -32 C26 -34 42 -24 50 -2" fill="none" stroke={OL} strokeWidth={1.8} opacity={0.55} />
      <path d="M-64 -4 Q0 12 66 -4" fill="none" stroke={M.goldL} strokeWidth={4} />
      <path d="M-18 -84 C-6 -60 -4 -44 -8 -30 M20 -84 C8 -60 6 -44 10 -30" fill="none" stroke={OL} strokeWidth={1.6} opacity={0.5} />
      <g transform={`translate(${sway} 0)`}>
        <path d="M-17 -84 C-20 -128 -4 -150 12 -146 C30 -140 30 -108 24 -84Z" fill={M.skin} stroke={OL} strokeWidth={2} />
        <path d="M-26 -94 C-34 -152 12 -180 38 -148 C46 -126 36 -102 30 -88 C32 -116 24 -134 6 -134 C-8 -132 -16 -116 -16 -94Z" fill={scarf} stroke={OL} strokeWidth={2.2} strokeLinejoin="round" />
        <path d="M-26 -94 C-34 -152 12 -180 38 -148" fill="none" stroke={M.goldL} strokeWidth={2.4} />
        <path d="M10 -122 q4 -3 8 0 M-3 -120 q3 -3 7 0" fill="none" stroke={OL} strokeWidth={1.8} strokeLinecap="round" />
        <path d="M2 -112 q4 6 8 0" fill="none" stroke={M.madder} strokeWidth={1.6} strokeLinecap="round" />
        <circle cx={7} cy={-106} r={1.6} fill={M.vermil} />
      </g>
      <ellipse cx={-14} cy={-26} rx={11} ry={7} fill={M.skin} stroke={OL} strokeWidth={1.6} />
      <ellipse cx={14} cy={-28} rx={11} ry={7} fill={M.skin} stroke={OL} strokeWidth={1.6} />
      {baby && (
        <g transform="translate(14 -36) rotate(-12)">
          <ellipse rx={32} ry={23} fill={M.cream} stroke={OL} strokeWidth={2} />
          <ellipse rx={32} ry={23} fill="url(#mn-stripe)" />
          <circle cx={23} cy={-6} r={12} fill={M.skin} stroke={OL} strokeWidth={1.6} />
          <path d="M18 -8 q3 -3 6 0" fill="none" stroke={OL} strokeWidth={1.4} />
        </g>
      )}
    </g>
  );
};

// ------------------------------------------------------------------ faces
export type FaceP = { turn?: number; eye?: number; brow?: number; smile?: number; mo?: number; look?: number; tear?: number };

const Eye: React.FC<{ cx: number; cy: number; w: number; open: number; look: number; dir: number }> = ({ cx, cy, w, open, look, dir }) => {
  const h = 9.5 * open;
  if (open < 0.12)
    return <path d={`M${cx - w} ${cy} Q${cx} ${cy + 7} ${cx + w} ${cy}`} fill="none" stroke={OL} strokeWidth={3.2} strokeLinecap="round" />;
  return (
    <g>
      <path d={`M${cx - w} ${cy} Q${cx} ${cy - h * 1.7} ${cx + w} ${cy} Q${cx} ${cy + h * 1.15} ${cx - w} ${cy}Z`} fill="#fffaf0" stroke={OL} strokeWidth={1.6} />
      <circle cx={cx + look * w * 0.42 * dir} cy={cy - 0.5} r={Math.min(6.4, h * 0.82)} fill="#2a1a12" />
      <circle cx={cx + look * w * 0.42 * dir + 2} cy={cy - 2.5} r={1.8} fill="#fff" />
      <path d={`M${cx - w - 2} ${cy + 1} Q${cx} ${cy - h * 1.95} ${cx + w + 2} ${cy - 1}`} fill="none" stroke={OL} strokeWidth={3.2} strokeLinecap="round" />
    </g>
  );
};

/** A woman's face, about 110 wide, centred on the head. turn -1..1 (3/4 view), eye 0 closed .. 1.3 wide. */
export const MFace: React.FC<FaceP & { skin?: string }> = ({ turn = 0, eye = 1, brow = 0, smile = 0, mo = 0, look = 0, tear = 0, skin = M.skin }) => {
  const tx = turn * 15;
  const worry = Math.max(0, -brow) * 8;
  const lift = brow * 6;
  const eyeW = (side: number) => 17 * (side * turn > 0.15 ? 0.82 : 1);
  return (
    <g>
      <path d="M0 -74 C42 -74 60 -34 56 6 C52 46 24 78 0 80 C-24 78 -52 46 -56 6 C-60 -34 -42 -74 0 -74Z" fill={skin} stroke={OL} strokeWidth={2.4} />
      <ellipse cx={-30 + tx} cy={26} rx={13} ry={9} fill={M.madder} opacity={0.18} />
      <ellipse cx={30 + tx} cy={26} rx={13} ry={9} fill={M.madder} opacity={0.18} />
      <path d={`M${-36 + tx} ${-15 - lift + worry} Q${-20 + tx} ${-27 - lift} ${-3 + tx} ${-15 - lift - worry * 0.2} Q${tx} ${-17 - lift} ${3 + tx} ${-15 - lift - worry * 0.2} Q${20 + tx} ${-27 - lift} ${36 + tx} ${-15 - lift + worry}`} fill="none" stroke={OL} strokeWidth={3.4} strokeLinecap="round" />
      <Eye cx={-19 + tx} cy={-1} w={eyeW(-1)} open={eye} look={look} dir={1} />
      <Eye cx={19 + tx} cy={-1} w={eyeW(1)} open={eye} look={look} dir={1} />
      <path d={`M${tx * 1.3} 2 Q${6 + tx * 1.3} 22 ${-2 + tx * 1.3} 28 Q${-5 + tx * 1.3} 30 ${-8 + tx * 1.3} 27`} fill="none" stroke={M.skinD} strokeWidth={2.6} strokeLinecap="round" />
      {mo > 0.12 ? (
        <path d={`M${-12 + tx * 1.1} 44 Q${tx * 1.1} ${42 + mo * 20} ${12 + tx * 1.1} 44 Q${tx * 1.1} ${40 - smile * 2} ${-12 + tx * 1.1} 44Z`} fill="#7a2a30" stroke={OL} strokeWidth={1.6} />
      ) : (
        <path d={`M${-11 + tx * 1.1} 44 Q${tx * 1.1} ${44 + smile * 7} ${11 + tx * 1.1} 44`} fill="none" stroke={M.madder} strokeWidth={3.6} strokeLinecap="round" />
      )}
      {tear > 0 && (
        <g transform={`translate(${-19 + tx} ${8 + tear * 52})`} opacity={Math.min(1, tear * 4) * (1 - Math.max(0, tear - 0.85) * 6)}>
          <path d="M0 -8 C6 2 7 8 0 10 C-7 8 -6 2 0 -8Z" fill="#cfe8f2" stroke={M.lapisL} strokeWidth={1.2} />
        </g>
      )}
    </g>
  );
};

/** Head with scarf (veil behind, band in front). size = scale, tilt in degrees. (0,0) = middle of the face. */
export const MHead: React.FC<FaceP & { scarf?: string; trim?: string; size?: number; tilt?: number; skin?: string }> = ({ scarf = M.lapis, trim = M.goldL, size = 1, tilt = 0, skin, ...f }) => {
  const tx = (f.turn ?? 0) * 6;
  return (
    <g transform={`rotate(${tilt}) scale(${size})`}>
      <path d={`M${tx} -98 C${70 + tx} -98 86 -44 80 12 C76 62 74 112 90 160 L-90 160 C-74 112 -76 62 -80 12 C-86 -44 ${-70 + tx} -98 ${tx} -98Z`} fill={scarf} stroke={OL} strokeWidth={2.6} strokeLinejoin="round" />
      <path d={`M${tx} -98 C${70 + tx} -98 86 -44 80 12 C76 62 74 112 90 160 L-90 160 C-74 112 -76 62 -80 12 C-86 -44 ${-70 + tx} -98 ${tx} -98Z`} fill="url(#mn-dots)" opacity={0.45} />
      <rect x={-14} y={60} width={28} height={50} fill={skin ?? M.skin} stroke={OL} strokeWidth={2} />
      <MFace {...f} skin={skin} />
      <path d={`M-60 -6 C-56 -66 56 -66 60 -6 C44 -52 -44 -52 -60 -6Z`} fill={scarf} stroke={OL} strokeWidth={2.4} strokeLinejoin="round" />
      <path d={`M-60 -6 C-44 -52 44 -52 60 -6`} fill="none" stroke={trim} strokeWidth={4} strokeLinecap="round" />
      <circle cx={0} cy={-48} r={5} fill={M.vermil} stroke={M.goldD} strokeWidth={1.4} />
    </g>
  );
};

export type KidMood = "cry" | "calm" | "joy" | "sleep";
/** A child's head, ~60 wide, centred on the face. */
export const MKidFace: React.FC<{ mood: KidMood; t: number; turn?: number; cap?: string }> = ({ mood, t, turn = 0, cap = M.lapis }) => {
  const tx = turn * 7;
  const gape = mood === "cry" ? 0.6 + 0.4 * Math.abs(Math.sin(t / 3)) : 0;
  return (
    <g>
      <circle r={32} fill={M.skinL} stroke={OL} strokeWidth={2.2} />
      <path d="M-32 -6 C-32 -42 32 -42 32 -6 C20 -28 -20 -28 -32 -6Z" fill={cap} stroke={OL} strokeWidth={2} />
      <circle cx={0} cy={-26} r={3.4} fill={M.goldL} stroke={M.goldD} strokeWidth={1} />
      <ellipse cx={-17 + tx} cy={10} rx={7} ry={5} fill={M.madder} opacity={0.2} />
      <ellipse cx={17 + tx} cy={10} rx={7} ry={5} fill={M.madder} opacity={0.2} />
      {mood === "cry" || mood === "sleep" ? (
        <>
          <path d={`M${-17 + tx} 0 Q${-10 + tx} ${mood === "cry" ? -7 : 5} ${-3 + tx} 0`} fill="none" stroke={OL} strokeWidth={2.8} strokeLinecap="round" />
          <path d={`M${3 + tx} 0 Q${10 + tx} ${mood === "cry" ? -7 : 5} ${17 + tx} 0`} fill="none" stroke={OL} strokeWidth={2.8} strokeLinecap="round" />
        </>
      ) : (
        <>
          <ellipse cx={-10 + tx} cy={0} rx={4.6} ry={mood === "joy" ? 6.2 : 5.4} fill="#2a1a12" />
          <ellipse cx={10 + tx} cy={0} rx={4.6} ry={mood === "joy" ? 6.2 : 5.4} fill="#2a1a12" />
          <circle cx={-8.6 + tx} cy={-2} r={1.6} fill="#fff" />
          <circle cx={11.4 + tx} cy={-2} r={1.6} fill="#fff" />
        </>
      )}
      {mood === "cry" ? (
        <ellipse cx={tx} cy={19} rx={7 + gape * 2} ry={4 + gape * 8} fill="#7a2a30" stroke={OL} strokeWidth={1.6} />
      ) : mood === "joy" ? (
        <path d={`M${-8 + tx} 17 Q${tx} 28 ${8 + tx} 17Z`} fill="#7a2a30" stroke={OL} strokeWidth={1.6} />
      ) : (
        <path d={`M${-5 + tx} 19 Q${tx} ${mood === "sleep" ? 22 : 23} ${5 + tx} 19`} fill="none" stroke={M.madder} strokeWidth={2.6} strokeLinecap="round" />
      )}
      {mood === "cry" && (
        <>
          <path d={`M${-19 + tx} 6 q-2 ${8 + 6 * Math.abs(Math.sin(t / 5))} 0 14`} fill="none" stroke={M.lapisL} strokeWidth={2.4} strokeLinecap="round" />
          <path d={`M${19 + tx} 6 q2 ${8 + 6 * Math.abs(Math.cos(t / 5))} 0 14`} fill="none" stroke={M.lapisL} strokeWidth={2.4} strokeLinecap="round" />
        </>
      )}
    </g>
  );
};

/** A swaddled baby. (x,y) = middle of the bundle. */
export const MBaby: React.FC<{ x: number; y: number; s?: number; rot?: number; mood: KidMood; t: number; wrap?: string }> = ({ x, y, s = 1, rot = 0, mood, t, wrap = M.cream }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <path d="M-52 22 C-60 -14 -34 -34 -6 -30 L50 -22 C66 -10 64 20 48 30 C20 40 -30 40 -52 22Z" fill={wrap} stroke={OL} strokeWidth={2.4} />
    <path d="M-52 22 C-60 -14 -34 -34 -6 -30 L50 -22 C66 -10 64 20 48 30 C20 40 -30 40 -52 22Z" fill="url(#mn-stripe)" />
    <path d="M-30 -28 C-26 -8 -26 12 -34 36" fill="none" stroke={M.madder} strokeWidth={6} />
    <g transform="translate(-42 -8) scale(0.92)">
      <MKidFace mood={mood} t={t} />
    </g>
    <g transform={`translate(18 -22) rotate(${mood === "cry" ? -20 + 14 * Math.sin(t / 3) : -8})`}>
      <ellipse rx={13} ry={8} fill={M.skinL} stroke={OL} strokeWidth={1.8} />
    </g>
  </g>
);

/** A toddler (about 100 tall) standing or sitting. reach 0..1 lifts both arms up to be carried. */
export const MToddler: React.FC<{ x: number; y: number; s?: number; face?: 1 | -1; mood: KidMood; t: number; reach?: number; sit?: number; robe?: string; cap?: string }> = ({ x, y, s = 1, face = 1, mood, t, reach = 0, sit = 0, robe = M.saffron, cap = M.vermil }) => {
  const arm = (side: number) => {
    const a = lerp(20, 150, reach) * side;
    const ex = Math.sin((a * Math.PI) / 180) * 34;
    const ey = -Math.cos((a * Math.PI) / 180) * 34;
    return <path d={`M${side * 16} -74 L${side * 16 + ex} ${-74 + ey}`} stroke={robe} strokeWidth={14} strokeLinecap="round" />;
  };
  return (
    <g transform={`translate(${x} ${y}) scale(${s * face} ${s})`}>
      <ellipse cx={0} cy={4} rx={40} ry={7} fill="#8a5c34" opacity={0.28} />
      {!sit && (
        <>
          <rect x={-12} y={-12} width={8} height={14} fill={M.skin} stroke={OL} strokeWidth={1.4} />
          <rect x={5} y={-12} width={8} height={14} fill={M.skin} stroke={OL} strokeWidth={1.4} />
        </>
      )}
      {arm(-1)}
      {arm(1)}
      <path d={sit ? "M-34 2 C-34 -30 -22 -66 0 -68 C22 -66 34 -30 34 2Z" : "M-26 -8 C-24 -40 -20 -66 0 -68 C20 -66 24 -40 26 -8Z"} fill={robe} stroke={OL} strokeWidth={2.2} />
      <path d={sit ? "M-34 2 C-34 -30 -22 -66 0 -68 C22 -66 34 -30 34 2Z" : "M-26 -8 C-24 -40 -20 -66 0 -68 C20 -66 24 -40 26 -8Z"} fill="url(#mn-dots)" opacity={0.6} />
      {[-1, 1].map((sd) => {
        const a = lerp(20, 150, reach) * sd;
        const ex = Math.sin((a * Math.PI) / 180) * 34;
        const ey = -Math.cos((a * Math.PI) / 180) * 34;
        return <circle key={sd} cx={sd * 16 + ex} cy={-74 + ey} r={8} fill={M.skin} stroke={OL} strokeWidth={1.6} />;
      })}
      <g transform="translate(0 -94) scale(0.86)">
        <MKidFace mood={mood} t={t} cap={cap} />
      </g>
    </g>
  );
};

// ------------------------------------------------------------------ the lead: a jointed paper puppet
/** Flying cloth: a tapering ribbon from (x0,y0) along (dx,dy), waving. Used for the shawl (the film's transition object). */
export const MRibbon: React.FC<{ x0: number; y0: number; len: number; w: number; dx: number; dy: number; t: number; amp: number; color: string; trim?: string; n?: number }> = ({ x0, y0, len, w, dx, dy, t, amp, color, trim = M.goldL, n = 14 }) => {
  const nx = -dy;
  const ny = dx;
  const top: [number, number][] = [];
  const bot: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const wave = Math.sin(t * 0.32 - u * 6.2) * amp * u;
    const cx = x0 + dx * u * len + nx * wave;
    const cy = y0 + dy * u * len + ny * wave;
    const hw = (w * (1 - 0.45 * u)) / 2;
    top.push([cx + nx * hw, cy + ny * hw]);
    bot.push([cx - nx * hw, cy - ny * hw]);
  }
  const d = `M${top.map((p) => p.join(" ")).join(" L")} L${bot.reverse().map((p) => p.join(" ")).join(" L")}Z`;
  return (
    <g>
      <path d={d} fill={color} stroke={OL} strokeWidth={2.2} strokeLinejoin="round" />
      <path d={d} fill="url(#mn-dots)" opacity={0.6} />
      <path d={`M${top.map((p) => p.join(" ")).join(" L")}`} fill="none" stroke={trim} strokeWidth={3} />
    </g>
  );
};

export type MomPose = {
  x: number;
  y: number;
  s: number;
  face: 1 | -1;
  lean: number;
  crouch: number;
  run: number;
  phase: number;
  tilt: number;
  look: number;
  armN: [number, number];
  armF: [number, number];
  carry: number;
  kid: KidMood;
  expr: FaceP;
};

export const MOM0: MomPose = { x: 0, y: 0, s: 1, face: 1, lean: 0, crouch: 0, run: 0, phase: 0, tilt: 0, look: 0, armN: [8, 12], armF: [-6, 10], carry: 0, kid: "calm", expr: { turn: 0.5 } };

const limb = (ox: number, oy: number, a1: number, a2: number, l1 = 70, l2 = 64) => {
  const r1 = (a1 * Math.PI) / 180;
  const r2 = ((a1 + a2) * Math.PI) / 180;
  const ex = ox + Math.sin(r1) * l1;
  const ey = oy + Math.cos(r1) * l1;
  return { ex, ey, hx: ex + Math.sin(r2) * l2, hy: ey + Math.cos(r2) * l2 };
};

/**
 * The lead (indigo robe, madder shawl with a flying tail). Feet at (x,y), about 330 tall at s=1, facing right
 * (face -1 flips). Arm angles: [shoulder, elbow], 0 = hanging down, 90 = forward, 180 = up.
 */
export const Mom: React.FC<{ p: MomPose; t: number; holdKid?: React.ReactNode }> = ({ p, t, holdKid }) => {
  const c = p.crouch;
  const top = -(288 - 108 * c);
  const sw = Math.sin(p.phase);
  const spread = 66 + 46 * c + 14 * p.run * Math.abs(sw);
  const fx = 20 * p.run * sw + 4;
  const bx = -14 * p.run * sw;
  const hem = -6 + 4 * p.run * Math.cos(p.phase);
  const robe = `M${-24 + bx} ${top} C${-30 + bx} ${top + 70} ${-40 + bx} ${top + 150} ${-spread + bx} ${hem} Q0 ${hem + 12} ${spread + fx} ${hem} C${40 + fx} ${top + 150} ${30 + fx} ${top + 70} ${24 + fx * 0.5} ${top}Z`;
  const sh = { x: 4 + fx * 0.3, y: top + 14 };
  const near = limb(sh.x, sh.y, p.armN[0], p.armN[1]);
  const far = limb(sh.x - 6, sh.y + 2, p.armF[0], p.armF[1]);
  const arm = (a: ReturnType<typeof limb>, ox: number, oy: number, shade: number) => (
    <g>
      <path d={`M${ox} ${oy} L${a.ex} ${a.ey} L${a.hx} ${a.hy}`} fill="none" stroke={OL} strokeWidth={27} strokeLinecap="round" strokeLinejoin="round" />
      <path d={`M${ox} ${oy} L${a.ex} ${a.ey} L${a.hx} ${a.hy}`} fill="none" stroke={shade ? M.lapisD : M.lapis} strokeWidth={21} strokeLinecap="round" strokeLinejoin="round" />
      <path d={`M${a.ex} ${a.ey} L${a.hx} ${a.hy}`} fill="none" stroke={M.goldL} strokeWidth={4} strokeLinecap="round" strokeDasharray="1 11" />
      <circle cx={a.hx} cy={a.hy} r={13} fill={M.skin} stroke={OL} strokeWidth={2.2} />
    </g>
  );
  const headY = top - 38;
  const chest = { x: sh.x + 38, y: top + 74 + 30 * c };
  return (
    <g transform={`translate(${p.x} ${p.y}) scale(${p.s * p.face} ${p.s}) rotate(${p.lean})`}>
      <ellipse cx={0} cy={2} rx={90} ry={11} fill="#8a5c34" opacity={0.3} />
      {c < 0.7 && (
        <>
          <ellipse cx={-26 + 18 * p.run * Math.cos(p.phase)} cy={-3} rx={17} ry={8} fill={M.skin} stroke={OL} strokeWidth={2} />
          <ellipse cx={30 - 18 * p.run * Math.cos(p.phase)} cy={-3} rx={17} ry={8} fill={M.skin} stroke={OL} strokeWidth={2} />
        </>
      )}
      {arm(far, sh.x - 6, sh.y + 2, 1)}
      <MRibbon x0={sh.x - 18} y0={top + 30} len={190 + 110 * p.run} w={64} dx={-0.1 - 0.86 * p.run} dy={0.98 - 1.14 * p.run} t={t + 2} amp={10 + 42 * p.run} color={M.madder} />
      <path d={robe} fill={M.lapis} stroke={OL} strokeWidth={2.8} strokeLinejoin="round" />
      <path d={robe} fill="url(#mn-dots)" opacity={0.5} />
      <path d={`M${-spread + bx + 4} ${hem - 22} Q0 ${hem - 8} ${spread + fx - 4} ${hem - 22}`} fill="none" stroke={M.goldL} strokeWidth={9} />
      <path d={`M${-spread + bx + 4} ${hem - 22} Q0 ${hem - 8} ${spread + fx - 4} ${hem - 22}`} fill="none" stroke={M.madder} strokeWidth={4} strokeDasharray="6 8" />
      <path d={`M${-26} ${top + 100 + 30 * c} Q${sh.x} ${top + 112 + 30 * c} ${28 + fx * 0.4} ${top + 100 + 30 * c}`} fill="none" stroke={M.goldL} strokeWidth={6} />
      <path d={`M${sh.x - 18} ${top + 2} L${sh.x + 4} ${top + 52} L${sh.x + 26} ${top + 2}`} fill="none" stroke={M.goldL} strokeWidth={4} />
      <path d={`M${-30} ${top - 6} C${-6} ${top - 30} ${28} ${top - 30} ${34} ${top - 6} L${40} ${top + 30} C${14} ${top + 52} ${-24} ${top + 48} ${-36} ${top + 28}Z`} fill={M.madder} stroke={OL} strokeWidth={2.6} strokeLinejoin="round" />
      <path d={`M${-30} ${top - 6} C${-6} ${top - 30} ${28} ${top - 30} ${34} ${top - 6} L${40} ${top + 30} C${14} ${top + 52} ${-24} ${top + 48} ${-36} ${top + 28}Z`} fill="url(#mn-dots)" opacity={0.65} />
      <g transform={`translate(${sh.x + 4} ${headY}) rotate(${p.tilt})`}>
        <MHead size={0.48} scarf={M.madder} trim={M.goldL} look={p.look} {...p.expr} />
      </g>
      {p.carry > 0 && (
        <g transform={`translate(${chest.x + 8} ${chest.y}) rotate(${-24 + 6 * Math.sin(t / 14)}) scale(${0.5 + 0.5 * p.carry})`} opacity={clamp01(p.carry * 3)}>
          <MBaby x={0} y={0} s={0.78} mood={p.kid} t={t} wrap={M.cream} />
        </g>
      )}
      {holdKid}
      {arm(near, sh.x, sh.y, 0)}
    </g>
  );
};

/** Where the baby's bundle sits on the lead's chest, in screen/world space (to hand a baby from the ground to her arms). */
export const momChest = (p: MomPose) => {
  const top = -(288 - 108 * p.crouch);
  return { x: p.x + p.face * p.s * (4 + 38 + 8), y: p.y + p.s * (top + 74 + 30 * p.crouch) };
};

// ------------------------------------------------------------------ small things
/** Dust: gold-ochre puffs rising around (x,y). */
export const MDust: React.FC<{ x: number; y: number; t: number; amount?: number; s?: number }> = ({ x, y, t, amount = 1, s = 1 }) => (
  <g opacity={clamp01(amount)}>
    {Array.from({ length: 9 }, (_, i) => {
      const u = ((t * 0.035 + rnd(i) * 3) % 1 + 1) % 1;
      return <circle key={i} cx={x - 70 * s * (u + 0.3) + (rnd(i + 2) - 0.5) * 60 * s} cy={y - 14 * s - u * 70 * s} r={(10 + rnd(i + 5) * 12) * s * (0.6 + u)} fill={M.dust} opacity={(1 - u) * 0.6} />;
    })}
  </g>
);

/** Slow-drifting gold specks (gold leaf) in the air. */
export const MMotes: React.FC<{ t: number; n?: number; x0?: number; y0?: number; w?: number; h?: number }> = ({ t, n = 26, x0 = 0, y0 = 0, w = 1080, h = 1920 }) => (
  <g>
    {Array.from({ length: n }, (_, i) => {
      const x = x0 + ((rnd(i) * w + t * (0.4 + rnd(i + 1) * 0.6)) % w);
      const y = y0 + ((rnd(i + 3) * h - t * (0.3 + rnd(i + 2) * 0.5) + h * 3) % h);
      return <circle key={i} cx={x} cy={y} r={2 + rnd(i + 4) * 3.2} fill={M.goldL} opacity={0.35 + 0.4 * Math.abs(Math.sin(t / 22 + i))} />;
    })}
  </g>
);

/** A tuft of grass with a flower, Persian-miniature style. */
export const MTuft: React.FC<{ x: number; y: number; s?: number; seed?: number; t: number }> = ({ x, y, s = 1, seed = 0, t }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {[-14, -5, 5, 14].map((dx, i) => (
      <path key={dx} d={`M${dx} 0 Q${dx + Math.sin(t / 30 + seed + i) * 3} -22 ${dx * 1.6} -${30 + i * 5}`} fill="none" stroke={i % 2 ? M.mal : M.malD} strokeWidth={3} strokeLinecap="round" />
    ))}
    <circle cx={2} cy={-44} r={7} fill={seed % 2 ? M.vermil : M.cream} stroke={OL} strokeWidth={1.4} />
    <circle cx={2} cy={-44} r={2.6} fill={M.saffron} />
  </g>
);

// ------------------------------------------------------------------ cards
const withPbuh = (text: string) =>
  text.includes("ﷺ")
    ? text.split("ﷺ").map((part, i) => (
        <React.Fragment key={i}>
          {i > 0 && <span style={{ fontFamily: "AmiriQuran, serif", fontWeight: 400, color: M.madderD, fontSize: "1.18em" }}>{"ﷺ"}</span>}
          {part}
        </React.Fragment>
      ))
    : text;

/**
 * The text card: a cream panel with a gold double frame (as in a manuscript). `k` 0..1 fades it in, `out` 0..1 fades it out.
 * `head` is a small line above the big text (e.g. "Rasoolullah ﷺ ne poocha:"); `sub` a small line under it (reference).
 */
export const Cartouche: React.FC<{ text?: string; head?: string; sub?: string; k: number; out?: number; top?: string; size?: number; gold?: boolean }> = ({ text, head, sub, k, out = 0, top = "66%", size, gold = false }) => {
  const a = clamp01(k) * (1 - clamp01(out));
  const len = (text ?? "").length;
  const fs = size ?? (len <= 26 ? 74 : len <= 44 ? 66 : len <= 62 ? 58 : 52);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top, display: "flex", justifyContent: "center", opacity: a, transform: `translateY(${(1 - clamp01(k)) * 26}px) scale(${0.96 + 0.04 * clamp01(k)})` }}>
      <div style={{ width: 880, boxSizing: "border-box", padding: "30px 40px 32px", background: gold ? "#f6e3a8" : M.cream, border: `6px solid ${M.gold}`, outline: `3px solid ${OL}`, outlineOffset: 3, borderRadius: 26, boxShadow: `inset 0 0 0 5px ${M.cream}, inset 0 0 0 8px ${M.goldD}, 0 14px 30px rgba(58,36,24,0.45)`, textAlign: "center", color: OL, fontFamily: "'DejaVu Serif', Georgia, serif", fontWeight: 700 }}>
        {head && <div style={{ fontSize: 40, color: M.madderD, marginBottom: 10, lineHeight: 1.25 }}>{withPbuh(head)}</div>}
        {text && <div style={{ fontSize: fs, lineHeight: 1.22 }}>{withPbuh(text)}</div>}
        {sub && <div style={{ fontSize: 34, marginTop: 12, color: M.inkL, fontWeight: 400 }}>{sub}</div>}
      </div>
    </div>
  );
};
