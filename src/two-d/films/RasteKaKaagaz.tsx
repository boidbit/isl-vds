// Raste Ka Kaagaz (Bishr al-Hafi, Tazkirat al-Awliya / Attar): Ink style (library/Ink.tsx). Every scene is a row of
// shots joined by smooth dissolves; the camera always moves. Nominal frames = the Urdu voice clock (RasteKaKaagazClock).
// Islamic rules: Bishr (a revered wali) is shown ONLY from behind (back, hands, feet); never falls or is pushed; the
// paper is lifted by hand and never stepped on. Allah only in the narration: the dream is a glowing niche + perfume
// mist, no figure, no light from the sky. The people (Bishr, the dreamer, the woman, the perfumer) come from the
// look pool (inkPoolLook, picks logged in films/look-pool-log.json). The paper's marks are decoration, not letters.

import React from "react";
import { AbsoluteFill } from "remotion";
import { tr, type FilmVisuals, type SceneVisual } from "../film/types";
import {
  ARMS,
  Bricks,
  C,
  cam,
  Folk,
  Glow,
  HandTop,
  InkFace,
  InkGrain,
  InkShots,
  io,
  k01,
  type ManLook,
  ManFull,
  ManSide,
  Moon,
  outE,
  rnd,
  Sky,
  Stars,
  Town,
  type InkShot,
  type Mood,
} from "../library/Ink";
import { inkPoolLook, type InkPick } from "../library/InkPool";
import { R } from "./RasteKaKaagazClock";

// ---------------------------------------------------------------- the people (look pool, ink adapter)
const BISHR = inkPoolLook("mazdoor", 8201, 0);
const NEK = inkPoolLook("kisan", 8202, 1);
const AURAT = inkPoolLook("maa", 8203, 2);
const ITR = inkPoolLook("ameer", 8204, 1);

const f1 = (n: number) => Math.round(n * 10) / 10;
/** body scale at a given feet y in the lane (vanishing point y = vy; the lane is 1320 wide at the bottom edge) */
const ds = (feet: number, vy = 780) => (0.95 * (feet - vy)) / (1950 - vy);
/** x of the lane's left (side -1) or right (side 1) wall at a floor y */
const edgeX = (y: number, vy: number, side: -1 | 1) => 540 + (side * 660 * (y - vy)) / (1950 - vy);

/** place a pick: feet at (x, feet), s = body scale, drawn about the feet; the Ink puppet's local feet are (500,1000) */
const Pl: React.FC<{ x: number; feet: number; s: number; pick: InkPick; flip?: boolean; children: React.ReactNode }> = ({ x, feet, s, pick, flip, children }) => (
  <g transform={`translate(${f1(x)} ${f1(feet)}) scale(${f1(s * pick.sx * (flip ? -1 : 1) * 1000) / 1000} ${f1(s * pick.sy * 1000) / 1000}) translate(-500 -1000)`}>{children}</g>
);

const Blur: React.FC<{ id: string; v: number; children: React.ReactNode }> = ({ id, v, children }) => (
  <g>
    <filter id={id} x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation={v} />
    </filter>
    <g filter={`url(#${id})`}>{children}</g>
  </g>
);

// ---------------------------------------------------------------- small props
/** The paper: cream sheet with decorative marks (not letters) and a small gold seal. Centered on (0,0). */
const Paper: React.FC<{ w?: number; h?: number; glow?: number; id: string }> = ({ w = 220, h = 150, glow = 0, id }) => (
  <g>
    {glow > 0 && (
      <g opacity={glow}>
        <Glow id={id} cx={0} cy={0} r={w * 1.5} color={C.yel} o={0.6} />
      </g>
    )}
    <path d={`M${-w / 2} ${-h / 2} L${w / 2 - 20} ${-h / 2} L${w / 2} ${-h / 2 + 20} L${w / 2} ${h / 2} L${-w / 2} ${h / 2} Z`} fill={C.cream} stroke={C.ink} strokeWidth={6} strokeLinejoin="round" />
    <path d={`M${w / 2 - 20} ${-h / 2} L${w / 2 - 20} ${-h / 2 + 20} L${w / 2} ${-h / 2 + 20}`} fill={C.yelL} stroke={C.ink} strokeWidth={4} strokeLinejoin="round" />
    {[-0.26, -0.04, 0.18].map((u, k) => (
      <path key={k} d={`M${-w * 0.36} ${h * u} q${w * 0.09} ${-h * 0.14} ${w * 0.18} 0 t${w * 0.18} 0 t${w * 0.18} 0 t${w * 0.12} 0`} stroke={C.ink} strokeWidth={5} fill="none" strokeLinecap="round" opacity={0.75} />
    ))}
    <circle cx={0} cy={h * 0.36} r={h * 0.085} fill={C.yel} stroke={C.ink} strokeWidth={3} />
  </g>
);

/** Perfume mist: slow golden curls rising from (x,y). */
const Mist: React.FC<{ t: number; x: number; y: number; h?: number; n?: number; color?: string; w?: number; o?: number }> = ({ t, x, y, h = 380, n = 5, color = C.yelL, w = 40, o = 0.7 }) => (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    {Array.from({ length: n }, (_, k) => {
      const p = (t / (64 + k * 9) + k * 0.23) % 1;
      const pt = (j: number) => `${f1(x + (k - n / 2) * 24 + Math.sin(t / 11 + k * 1.7 + j * 0.8) * (w * 0.3 + j * 5))} ${f1(y - p * h * 0.5 - (j * h) / 12)}`;
      const d = `M${pt(0)} Q${pt(1)} ${pt(2)}` + [3, 4, 5, 6, 7, 8].map((j) => ` T${pt(j)}`).join("");
      return <path key={k} d={d} stroke={color} strokeWidth={9 - k * 0.6} opacity={Math.sin(Math.PI * p) * o} />;
    })}
  </g>
);

/** Drifting light specks (moths, dust in a light beam). */
const Motes: React.FC<{ t: number; x0: number; y0: number; w: number; h: number; n?: number; color?: string }> = ({ t, x0, y0, w, h, n = 14, color = C.yelL }) => (
  <g>
    {Array.from({ length: n }, (_, k) => {
      const x = x0 + ((rnd(k) * w + Math.sin(t / 17 + k) * 30 + t * (0.6 + rnd(k + 3))) % w);
      const y = y0 + ((rnd(k + 40) * h - t * (0.5 + rnd(k + 8) * 0.8) + h * 4) % h);
      return <circle key={k} cx={f1(x)} cy={f1(y)} r={2.5 + rnd(k + 9) * 3.5} fill={color} opacity={0.35 + 0.4 * Math.abs(Math.sin(t / 8 + k))} />;
    })}
  </g>
);

/** A clay jug, base centre at (0,0), height ~150. */
const Jug: React.FC<{ s?: number }> = ({ s = 1 }) => (
  <g transform={`scale(${s})`}>
    <path d="M-48 -10 C-70 -70 -50 -120 -20 -134 L-16 -164 L16 -164 L20 -134 C50 -120 70 -70 48 -10 C30 8 -30 8 -48 -10 Z" fill="#b0602f" stroke={C.ink} strokeWidth={6} strokeLinejoin="round" />
    <path d="M-52 -80 C-10 -62 10 -62 52 -80" stroke={C.ink} strokeWidth={4} fill="none" />
    <path d="M-34 -100 C-40 -70 -34 -40 -26 -26" stroke="#d48a52" strokeWidth={9} fill="none" strokeLinecap="round" opacity={0.8} />
    <path d="M48 -110 C80 -100 80 -60 52 -50" stroke={C.ink} strokeWidth={9} fill="none" strokeLinecap="round" />
  </g>
);

/** Bishr's left arm stretched to a wall (points to -x from the shoulder pivot (330,270) of ManBack). */
const ArmL: React.FC<{ look: ManLook; len?: number }> = ({ look, len = 250 }) => (
  <g>
    <path d={`M0 -38 L${-len} -30 L${-len} 32 L0 40 Z`} fill={look.tunic} stroke={C.ink} strokeWidth={7} strokeLinejoin="round" />
    <path d={`M${-len * 0.5} -34 L${-len * 0.5} 36`} stroke={look.tunicD} strokeWidth={5} />
    <rect x={-len - 26} y={-28} width={40} height={60} rx={10} fill={look.tunicD} stroke={C.ink} strokeWidth={6} />
    <g transform={`translate(${-len - 24} 2)`}>
      <ellipse cx={-26} cy={0} rx={40} ry={32} fill={look.skin} stroke={C.ink} strokeWidth={6} />
      {[-20, -7, 6, 19].map((fy, k) => (
        <rect key={k} x={-96} y={fy - 6} width={52} height={13} rx={6} fill={look.skin} stroke={C.ink} strokeWidth={4} />
      ))}
    </g>
  </g>
);

/** A raised arm (points to +x from the right-shoulder pivot (670,270) of ManBack) with an open hand holding up `children`. */
const ArmR: React.FC<{ look: ManLook; len?: number; children?: React.ReactNode }> = ({ look, len = 250, children }) => (
  <g>
    <path d={`M0 -38 L${len} -32 L${len} 34 L0 40 Z`} fill={look.tunic} stroke={C.ink} strokeWidth={7} strokeLinejoin="round" />
    <path d={`M${len * 0.5} -34 L${len * 0.5} 36`} stroke={look.tunicD} strokeWidth={5} />
    <rect x={len - 12} y={-30} width={40} height={64} rx={10} fill={look.tunicD} stroke={C.ink} strokeWidth={6} />
    <g transform={`translate(${len + 20} 0)`}>
      <ellipse cx={26} cy={0} rx={40} ry={32} fill={look.skin} stroke={C.ink} strokeWidth={6} />
      {[-20, -7, 6, 19].map((fy, k) => (
        <rect key={k} x={36} y={fy - 6} width={52} height={13} rx={6} fill={look.skin} stroke={C.ink} strokeWidth={4} />
      ))}
      {children}
    </g>
  </g>
);

/** One arm raised in dua, seen from behind (side -1 = screen-left, 1 = screen-right; pivot at the shoulder):
 * upper arm out + down, forearm folded up (el 0 hangs, ~195 raised), the back of the open hand towards us. */
const ArmDua: React.FC<{ look: ManLook; side: -1 | 1; out: number; el: number }> = ({ look, side, out, el }) => (
  <g transform={`rotate(${-side * out})`}>
    <path d="M-38 0 L38 0 L34 190 L-34 190 Z" fill={look.tunic} stroke={C.ink} strokeWidth={7} strokeLinejoin="round" />
    <path d="M0 24 L0 176" stroke={look.tunicD} strokeWidth={5} />
    <g transform={`translate(0 190) rotate(${-side * el})`}>
      <path d="M-32 -6 L32 -6 L28 170 L-28 170 Z" fill={look.tunic} stroke={C.ink} strokeWidth={7} strokeLinejoin="round" />
      <rect x={-34} y={150} width={68} height={24} rx={6} fill={look.tunicD} stroke={C.ink} strokeWidth={6} />
      <ellipse cx={0} cy={206} rx={36} ry={44} fill={look.skin} stroke={C.ink} strokeWidth={6} />
      {[-27, -9, 9, 27].map((fx, k) => (
        <rect key={k} x={fx - 8} y={226 + (k === 0 || k === 3 ? 0 : 8)} width={16} height={[46, 56, 54, 42][k]} rx={8} fill={look.skin} stroke={C.ink} strokeWidth={4} />
      ))}
    </g>
  </g>
);

/** Bishr from behind (own version of ManBack: turban wrapped on the head, hair + ears + neck visible, robe hem, bare feet
 * when `bare`). Same local frame as ManBack: feet at y=1000, centre x=500; walk = step size, 0 = standing. */
const BishrBack: React.FC<{ t: number; look: ManLook; walk?: number; bare?: boolean }> = ({ t, look, walk = 1, bare = false }) => {
  const step = Math.sin(t / 4) * walk;
  const w = Math.sin(t / 5) * 18;
  const hair = "#2a1e16";
  const leg = (rot: number, px: number) => (
    <g transform={`rotate(${f1(rot)} ${px} 720)`}>
      <rect x={px - 30} y={720} width={60} height={250} fill={C.cream} stroke={C.ink} strokeWidth={6} />
      {bare ? (
        <g>
          <path d={`M${px - 38} 944 L${px + 30} 944 L${px + 38} 1000 L${px - 52} 1000 Z`} fill={look.skin} stroke={C.ink} strokeWidth={6} strokeLinejoin="round" />
          {[0, 1, 2, 3].map((k) => (
            <circle key={k} cx={px - 38 + k * 22} cy={998} r={9} fill={look.skin} stroke={C.ink} strokeWidth={3} />
          ))}
        </g>
      ) : (
        <path d={`M${px - 48} 960 L${px + 38} 960 L${px + 46} 1000 L${px - 60} 1000 Z`} fill="#4a2f2a" stroke={C.ink} strokeWidth={6} />
      )}
    </g>
  );
  return (
    <g transform={`translate(0 ${f1(-Math.abs(step) * 10)})`}>
      {leg(step * 10, 440)}
      {leg(-step * 10, 560)}
      {/* robe hem below the cloak */}
      <path d={`M296 880 L704 880 L716 935 L284 935 Z`} fill={look.tunic} stroke={C.ink} strokeWidth={6} strokeLinejoin="round" />
      <path d={`M330 890 L322 930 M420 890 L416 930 M500 890 L500 930 M580 890 L584 930 M670 890 L678 930`} stroke={look.tunicD} strokeWidth={4} />
      <path d={`M320 250 L680 250 C720 500 ${740 + w} 750 ${760 + w} 900 L${240 + w} 900 C260 750 280 500 320 250 Z`} fill={look.cloak ?? look.tunic} stroke={C.ink} strokeWidth={7} />
      <path d={`M420 300 C410 500 ${400 + w} 700 ${390 + w} 890 M580 300 C590 500 ${600 + w} 700 ${610 + w} 890 M500 300 L${500 + w} 895`} stroke={C.ink} strokeWidth={3} opacity={0.6} fill="none" />
      <path d="M320 250 C300 400 285 600 270 880" stroke={C.yel} strokeWidth={7} fill="none" opacity={0.85} />
      {/* neck, ears, hair, then the turban wrapped on top */}
      <rect x={458} y={196} width={84} height={72} fill={look.skin} stroke={C.ink} strokeWidth={6} />
      <ellipse cx={417} cy={178} rx={15} ry={26} fill={look.skin} stroke={C.ink} strokeWidth={5} />
      <ellipse cx={583} cy={178} rx={15} ry={26} fill={look.skin} stroke={C.ink} strokeWidth={5} />
      <ellipse cx={500} cy={162} rx={82} ry={98} fill={hair} stroke={C.ink} strokeWidth={7} />
      <path d="M452 205 C476 222 524 222 548 205 M440 180 C470 200 530 200 560 180" stroke={C.ink} strokeWidth={3} fill="none" opacity={0.35} />
      <path d="M416 158 C402 90 442 46 500 44 C558 46 598 90 584 158 C560 182 440 182 416 158 Z" fill={look.head} stroke={C.ink} strokeWidth={7} strokeLinejoin="round" />
      <path d="M426 116 C470 96 530 96 574 116 M422 146 C468 126 532 126 578 146" stroke={look.headL} strokeWidth={8} fill="none" strokeLinecap="round" />
      <path d="M470 60 C490 80 500 100 496 128" stroke={look.tunicD} strokeWidth={4} fill="none" opacity={0.5} />
      <path d="M580 140 C614 160 618 208 600 232 C592 210 586 192 572 176 Z" fill={look.head} stroke={C.ink} strokeWidth={5} strokeLinejoin="round" />
    </g>
  );
};

// ---------------------------------------------------------------- the lane: one-point perspective
type Tone = "night" | "dawn" | "gold" | "dusk";
const TONES: Record<Tone, { s0: string; s1: string; wall: string; wallL: string; brick: string; floor: string; floorL: string; glow: string; door: string }> = {
  night: { s0: C.night, s1: C.blue, wall: C.blueD, wallL: "#3556c4", brick: "#101b55", floor: "#16236a", floorL: C.blueD, glow: C.yel, door: C.yel },
  dawn: { s0: C.pinkL, s1: C.yelL, wall: "#e9837f", wallL: C.pinkL, brick: "#b84f58", floor: "#d4625c", floorL: C.pink, glow: C.yelL, door: C.yelL },
  gold: { s0: C.pink, s1: C.yelL, wall: "#d4625c", wallL: C.pink, brick: "#a8454f", floor: "#b84f58", floorL: "#d4625c", glow: C.yelL, door: C.yelL },
  dusk: { s0: C.purple, s1: C.pink, wall: C.blueD, wallL: "#3556c4", brick: "#101b55", floor: C.night, floorL: C.blueD, glow: C.yel, door: C.yel },
};
const K = 60 / 660; // far-end factor of the lane
const geo = (vy: number) => {
  const ft = vy + (-600 - vy) * K;
  const fb = vy + (1950 - vy) * K;
  const wp = (side: -1 | 1, u: number, h: number): [number, number] => {
    const x = side < 0 ? -120 + 600 * u : 1200 - 600 * u;
    const top = -600 + (ft + 600) * u;
    const bot = 1950 + (fb - 1950) * u;
    return [x, bot - h * (bot - top)];
  };
  const quad = (side: -1 | 1, u0: number, u1: number, h0: number, h1: number) =>
    [wp(side, u0, h0), wp(side, u0, h1), wp(side, u1, h1), wp(side, u1, h0)].map(([x, y]) => `${f1(x)},${f1(y)}`).join(" ");
  return { ft, fb, wp, quad };
};

const Lane: React.FC<{ t: number; tone: Tone; id: string; vy?: number; door?: boolean; rays?: boolean; lantern?: boolean }> = ({ t, tone, id, vy = 780, door = true, rays = false, lantern = true }) => {
  const P = TONES[tone];
  const g = geo(vy);
  const fl = 0.85 + Math.sin(t * 0.9) * 0.08 + Math.sin(t * 2.3) * 0.06;
  const night = tone === "night" || tone === "dusk";
  const m = (2700 - vy) / (1950 - vy);
  const xN = 540 - 660 * m;
  const xNr = 1080 - xN;
  const topN = vy + (-600 - vy) * m;
  const lamp = g.wp(-1, 0.62, 0.52);
  const win = g.wp(1, 0.5, 0.55);
  return (
    <g>
      <Sky id={`${id}-sky`} top={P.s0} bottom={P.s1} />
      {night && <Stars t={t} n={34} h={700} />}
      {night && <Moon x={640} y={260} r={58} />}
      {rays && (
        <g opacity={0.4} transform={`rotate(${t * 0.15} 540 ${vy})`}>
          {Array.from({ length: 12 }, (_, k) => (
            <path key={k} d={`M540 ${vy} L${540 + Math.cos(k * 0.52) * 1600} ${vy + Math.sin(k * 0.52) * 1600} L${540 + Math.cos(k * 0.52 + 0.14) * 1600} ${vy + Math.sin(k * 0.52 + 0.14) * 1600} Z`} fill={C.yelL} opacity={0.5} />
          ))}
        </g>
      )}
      {/* far end wall + door */}
      <rect x={480} y={g.ft} width={120} height={g.fb - g.ft} fill={P.wall} stroke={C.ink} strokeWidth={4} />
      {door && (
        <g>
          <path d={`M512 ${g.fb} L512 ${g.fb - 54} C512 ${g.fb - 92} 568 ${g.fb - 92} 568 ${g.fb - 54} L568 ${g.fb} Z`} fill={P.door} stroke={C.ink} strokeWidth={3} opacity={0.95} />
          <g opacity={fl}>
            <Glow id={`${id}-door`} cx={540} cy={g.fb - 30} r={260} color={P.glow} o={0.7} />
          </g>
        </g>
      )}
      {/* walls */}
      {([-1, 1] as const).map((side) => {
        const pts = side < 0 ? `${f1(xN)},${f1(topN)} 480,${f1(g.ft)} 480,${f1(g.fb)} ${f1(xN)},2700` : `${f1(xNr)},${f1(topN)} 600,${f1(g.ft)} 600,${f1(g.fb)} ${f1(xNr)},2700`;
        return (
          <g key={side}>
            <clipPath id={`${id}-wc${side}`}>
              <polygon points={pts} />
            </clipPath>
            <polygon points={pts} fill={P.wall} stroke={C.ink} strokeWidth={6} />
            <g clipPath={`url(#${id}-wc${side})`}>
              {Array.from({ length: 30 }, (_, k) => {
                const y0 = -1500 + k * 140;
                const x1 = side < 0 ? -120 : 1200;
                const x2 = side < 0 ? 480 : 600;
                return <line key={k} x1={x1} y1={y0} x2={x2} y2={f1(vy + (y0 - vy) * K)} stroke={P.brick} strokeWidth={4} opacity={0.55} />;
              })}
            </g>
            {/* plaster patches */}
            {[0.3, 0.58, 0.82].map((u, k) => (
              <polygon key={k} points={g.quad(side, u, u + 0.09, 0.2 + k * 0.17, 0.42 + k * 0.17)} fill={P.wallL} opacity={0.5} />
            ))}
          </g>
        );
      })}
      {/* doorway (left), shutter window (right) */}
      <polygon points={g.quad(-1, 0.36, 0.5, 0, 0.5)} fill={P.brick} stroke={C.ink} strokeWidth={5} />
      <polygon points={g.quad(-1, 0.36, 0.5, 0.5, 0.56)} fill={P.wallL} stroke={C.ink} strokeWidth={4} />
      <polygon points={g.quad(1, 0.44, 0.58, 0.5, 0.7)} fill={night ? C.yel : P.wallL} stroke={C.ink} strokeWidth={5} opacity={night ? 0.55 + 0.25 * fl : 1} />
      <polygon points={g.quad(1, 0.72, 0.84, 0, 0.46)} fill={P.brick} stroke={C.ink} strokeWidth={5} />
      <polygon points={g.quad(1, 0.72, 0.84, 0.46, 0.5)} fill={P.wallL} stroke={C.ink} strokeWidth={4} />
      {night && <Glow id={`${id}-win`} cx={win[0]} cy={win[1]} r={300} color={C.yel} o={0.4} />}
      {/* floor */}
      <polygon points={`${f1(xN)},2700 480,${f1(g.fb)} 600,${f1(g.fb)} ${f1(xNr)},2700`} fill={P.floor} stroke={C.ink} strokeWidth={5} />
      {Array.from({ length: 19 }, (_, k) => {
        const x0 = xN + (k / 18) * (xNr - xN);
        return <line key={k} x1={f1(x0)} y1={2700} x2={f1(480 + (k / 18) * 120)} y2={f1(g.fb)} stroke={C.ink} strokeWidth={4} opacity={0.4} />;
      })}
      {(() => {
        let prev = 3000;
        const out: React.ReactNode[] = [];
        for (let k = 0; k < 90; k++) {
          const y = vy + (2700 - vy) / (1 + 0.22 * k);
          if (y < g.fb + 2) break;
          if (prev - y < 9) continue;
          prev = y;
          out.push(<line key={k} x1={f1(edgeX(y, vy, -1))} y1={f1(y)} x2={f1(edgeX(y, vy, 1))} y2={f1(y)} stroke={C.ink} strokeWidth={3 + (y > vy + 500 ? 1 : 0)} opacity={0.38} />);
        }
        return out;
      })()}
      {Array.from({ length: 44 }, (_, k) => {
        const y = vy + (2700 - vy) * (0.1 + 0.9 * rnd(k + 70));
        const hw = (660 * (y - vy)) / (1950 - vy);
        const w = (46 * (y - vy)) / (1950 - vy);
        return <ellipse key={k} cx={f1(540 + (rnd(k) - 0.5) * 1.9 * hw)} cy={f1(y)} rx={f1(w)} ry={f1(w * 0.26)} fill={P.floorL} stroke={C.ink} strokeWidth={3} opacity={0.6} />;
      })}
      {/* lantern on the left wall + its light pool */}
      {lantern && (
        <g>
          <g opacity={fl}>
            <Glow id={`${id}-lan`} cx={lamp[0] + 26} cy={lamp[1]} r={420} color={P.glow} o={0.55} />
          </g>
          <ellipse cx={lamp[0] + 300} cy={g.wp(-1, 0.62, 0)[1] + 16} rx={300} ry={70} fill={P.glow} opacity={0.22 * fl} />
          <path d={`M${lamp[0]} ${lamp[1] - 10} L${lamp[0] + 36} ${lamp[1] - 10}`} stroke={C.ink} strokeWidth={8} />
          <path d={`M${lamp[0] + 24} ${lamp[1] - 4} L${lamp[0] + 24} ${lamp[1] + 6}`} stroke={C.ink} strokeWidth={5} />
          <path d={`M${lamp[0] + 6} ${lamp[1] + 6} L${lamp[0] + 42} ${lamp[1] + 6} L${lamp[0] + 36} ${lamp[1] + 56} L${lamp[0] + 12} ${lamp[1] + 56} Z`} fill={C.yel} stroke={C.ink} strokeWidth={5} />
          <path d={`M${lamp[0] + 24} ${lamp[1] + 52} C${lamp[0] + 14} ${lamp[1] + 36} ${lamp[0] + 22} ${lamp[1] + 24} ${lamp[0] + 24} ${lamp[1] + 14} C${lamp[0] + 28} ${lamp[1] + 26} ${lamp[0] + 36} ${lamp[1] + 38} ${lamp[0] + 24} ${lamp[1] + 52} Z`} fill={C.cream} />
        </g>
      )}
      {/* haze at the far end */}
      <g opacity={0.35}>
        <Glow id={`${id}-haze`} cx={540} cy={vy + 20} r={380} color={night ? C.blueL : C.yelL} o={0.7} />
      </g>
    </g>
  );
};

/** A small room in one-point perspective (shop, bedroom): back wall, two side walls, floor, ceiling beams. */
const Room: React.FC<{ id: string; wall: string; wallD: string; floor: string; ceil: string; brick: string }> = ({ id, wall, wallD, floor, ceil, brick }) => (
  <g>
    <polygon points="-257,-450 1337,-450 840,480 240,480" fill={ceil} stroke={C.ink} strokeWidth={6} />
    {[0, 1, 2, 3].map((k) => {
      const u = 0.15 + k * 0.23;
      return <line key={k} x1={f1(-150 + (240 + 150) * u)} y1={f1(-250 + (480 + 250) * u)} x2={f1(1230 - (1230 - 840) * u)} y2={f1(-250 + (480 + 250) * u)} stroke={C.ink} strokeWidth={10 - k * 2} opacity={0.7} />;
    })}
    <rect x={240} y={480} width={600} height={800} fill={wall} stroke={C.ink} strokeWidth={6} />
    <g transform="translate(240 480)" opacity={0.5}>
      <Bricks w={600} h={800} seed={5} tint={brick} line={0.4} />
    </g>
    <polygon points="-257,-450 240,480 240,1280 -402,2300" fill={wallD} stroke={C.ink} strokeWidth={6} />
    <polygon points="1337,-450 840,480 840,1280 1482,2300" fill={wallD} stroke={C.ink} strokeWidth={6} />
    <polygon points="-402,2300 240,1280 840,1280 1482,2300" fill={floor} stroke={C.ink} strokeWidth={6} />
    {Array.from({ length: 9 }, (_, k) => (
      <line key={k} x1={-402 + k * 235} y1={2300} x2={f1(240 + k * 75)} y2={1280} stroke={C.ink} strokeWidth={4} opacity={0.4} />
    ))}
    {[-0.3, 0.3, 0.6, 0.85].map((u, k) => (
      <line key={k} x1={f1(-150 + 390 * u)} y1={f1(1900 - 620 * u)} x2={f1(1230 - 390 * u)} y2={f1(1900 - 620 * u)} stroke={C.ink} strokeWidth={3} opacity={0.3} />
    ))}
    <Glow id={`${id}-amb`} cx={540} cy={820} r={700} color={C.yel} o={0.22} />
  </g>
);

/** Top-down cobbles. */
const CobbleTop: React.FC<{ base: string; stone: string; stoneL: string }> = ({ base, stone, stoneL }) => (
  <g>
    <rect x={-300} y={-300} width={1680} height={2520} fill={base} />
    {Array.from({ length: 15 }, (_, r) =>
      Array.from({ length: 10 }, (_, c) => {
        const x = -150 + c * 150 + (r % 2) * 75 + (rnd(r * 9 + c) - 0.5) * 16;
        const y = -150 + r * 165 + (rnd(r * 5 + c + 40) - 0.5) * 12;
        return <rect key={`${r}-${c}`} x={f1(x)} y={f1(y)} width={f1(130 + rnd(r + c * 3) * 14)} height={148} rx={30} fill={rnd(r * 3 + c * 7) > 0.5 ? stone : stoneL} stroke={C.ink} strokeWidth={5} />;
      }),
    )}
  </g>
);

/** A wall with a high niche; the paper rests in it (paper 0..1 how far it has been placed), glow + perfume mist. */
const NicheWall: React.FC<{ t: number; id: string; paper: number; glow: number; warm?: boolean }> = ({ t, id, paper, glow, warm }) => (
  <g>
    <rect x={-300} y={-300} width={1680} height={2520} fill={warm ? "#d4625c" : C.blueD} />
    <g transform="translate(-300 -300)" opacity={0.6}>
      <Bricks w={1680} h={2520} seed={11} tint={warm ? C.pinkL : C.blueL} line={0.5} />
    </g>
    {/* the niche: arch cut into the wall, deep and dark */}
    <path d="M300 1100 L300 640 C300 380 780 380 780 640 L780 1100 Z" fill={C.ink} stroke={C.ink} strokeWidth={14} />
    <path d="M330 1100 L330 650 C330 430 750 430 750 650 L750 1100 Z" fill={warm ? "#8a3f46" : C.night} />
    <g opacity={glow}>
      <Glow id={`${id}-ng`} cx={540} cy={820} r={520} color={C.yel} o={0.85} />
    </g>
    <rect x={270} y={1096} width={540} height={44} fill={warm ? "#e9837f" : C.blueL} stroke={C.ink} strokeWidth={7} />
    <g transform={`translate(540 ${f1(1060 - 70 * paper + (1 - paper) * 160)}) rotate(${f1(-6 * paper)})`} opacity={clampN(paper * 4)}>
      <Paper w={250} h={170} glow={glow} id={`${id}-pg`} />
    </g>
    <Mist t={t} x={540} y={1020} h={620} n={6} o={0.75 * glow} />
  </g>
);
const clampN = (v: number) => Math.max(0, Math.min(1, v));

// ---------------------------------------------------------------- scene 1: the drunk man in the lane (0-92)
const s1A = (t: number, len: number) => {
  const p = t / len;
  const feet = 1560 - 200 * p;
  const s = ds(feet);
  const sway = Math.sin(t / 9) * 3.4;
  const x = edgeX(feet, 780, -1) + 440 * s * BISHR.sx + 6 + Math.sin(t / 9) * 9;
  const ang = -22 + Math.sin(t / 7) * 6;
  return (
    <g transform={cam(500 - 40 * p, 1020, 1.04 + 0.13 * p, t, 3, 1.4 - 2.6 * p)}>
      <Lane t={t} tone="night" id="l1a" />
      <ellipse cx={x} cy={feet + 6} rx={150 * s} ry={22 * s} fill={C.ink} opacity={0.4} />
      <Pl x={x} feet={feet} s={s} pick={BISHR}>
        <g transform={`rotate(${sway} 500 800)`}>
          <BishrBack t={t} look={BISHR.look} walk={0.8} />
          <g transform={`translate(330 270) rotate(${ang})`}>
            <ArmL look={BISHR.look} />
          </g>
        </g>
      </Pl>
      <Motes t={t} x0={120} y0={500} w={800} h={900} n={12} />
      <g transform="translate(70 1840) rotate(-24)">
        <Blur id="l1a-b" v={16}>
          <Jug s={2.1} />
        </Blur>
      </g>
    </g>
  );
};

const s1B = (t: number, len: number) => {
  const p = t / len;
  const vy = 1180;
  const feet = 1900 - 130 * p;
  const s = ds(feet, vy);
  const sway = Math.sin(t / 9) * 3;
  const x = 470 + 20 * Math.sin(t / 12) + 40 * p;
  const mf = 1650;
  const ms = ds(mf, vy);
  return (
    <g transform={cam(540, 1500, 1.0 + 0.16 * p, t, 3, -1.2 + 2.2 * p)}>
      <Lane t={t + 30} tone="night" id="l1b" vy={vy} />
      {/* the woman steps aside, jug on her hip */}
      <g>
        <ellipse cx={850} cy={mf + 6} rx={120 * ms} ry={20 * ms} fill={C.ink} opacity={0.4} />
        <Pl x={850 - 40 * p} feet={mf} s={ms} pick={AURAT}>
          <ManSide t={t} look={AURAT.look} walk={0.4} />
        </Pl>
        <g transform={`translate(${f1(850 - 40 * p + 70 * ms)} ${f1(mf - 330 * ms)}) scale(${f1(ms * 0.9 * 100) / 100})`}>
          <Jug />
        </g>
      </g>
      <ellipse cx={x} cy={feet + 6} rx={170 * s} ry={24 * s} fill={C.ink} opacity={0.4} />
      <Pl x={x} feet={feet} s={s} pick={BISHR}>
        <g transform={`rotate(${sway} 500 800)`}>
          <BishrBack t={t} look={BISHR.look} walk={0.8} />
          <g transform={`translate(330 270) rotate(${-14 + Math.sin(t / 6) * 8})`}>
            <ArmL look={BISHR.look} len={190} />
          </g>
        </g>
      </Pl>
      <Motes t={t} x0={0} y0={900} w={1080} h={800} n={10} />
    </g>
  );
};

// ---------------------------------------------------------------- scene 2: the paper on the ground (92-308)
const s2A = (t: number, len: number) => {
  const p = t / len;
  const stop = io(k01(t, 14, 34));
  const lean = io(k01(t, 28, 56)) * 5;
  const sway = Math.sin(t / 9) * 3 * (1 - stop);
  return (
    <g transform={cam(600 - 30 * p, 1300, 1.0 + 0.3 * io(p), t, 3, 1.5 - 2.5 * p)}>
      <Lane t={t} tone="night" id="l2a" vy={860} />
      <ellipse cx={700} cy={1470} rx={260} ry={46} fill={C.yel} opacity={0.3} />
      <g transform="translate(700 1440) rotate(-12) scale(1 0.62)">
        <Paper w={190} h={130} glow={0.9} id="p2a" />
      </g>
      <Pl x={320} feet={2330} s={1.45} pick={BISHR}>
        <g transform={`rotate(${f1(sway + lean)} 500 900)`}>
          <BishrBack t={t} look={BISHR.look} walk={0} />
        </g>
      </Pl>
      <Motes t={t} x0={300} y0={900} w={700} h={700} n={10} />
    </g>
  );
};

const s2B = (t: number, len: number) => {
  const p = t / len;
  const rise = outE(k01(t, 0, 24));
  const grab = io(k01(t, 24, 34));
  const lift = io(k01(t, 36, 62));
  const handY = 2400 - 1080 * rise - 90 * lift;
  const px = 560 + 20 * lift;
  const py = 980 - 90 * lift;
  const sc = 1 + 0.14 * lift;
  return (
    <g transform={cam(540, 1000, 1.05 + 0.14 * p, t, 2, -2 + 4 * p)}>
      <CobbleTop base={C.night} stone={C.blueD} stoneL="#3556c4" />
      <g opacity={0.55}>
        <Glow id="p2b-g" cx={560} cy={1000} r={620} color={C.yel} o={0.7} />
      </g>
      <g transform={`translate(${f1(px + 30 * lift)} ${f1(py + 40 * lift)}) rotate(${f1(-10 + 6 * lift)}) scale(${f1(sc * 100) / 100})`} opacity={0.35}>
        <rect x={-150} y={-105} width={300} height={210} fill={C.ink} />
      </g>
      <g transform={`translate(${f1(px)} ${f1(py)}) rotate(${f1(-10 + 6 * lift)}) scale(${f1(sc * 100) / 100})`}>
        <Paper w={300} h={210} glow={1} id="p2b-p" />
      </g>
      <g transform={`translate(${f1(610)} ${f1(handY)}) scale(1.1) rotate(${f1(-6 + 6 * rise)})`}>
        <HandTop skin={BISHR.look.skin} sleeve={BISHR.look.tunic} spread={1 - 0.7 * grab} />
      </g>
    </g>
  );
};

const s2C = (t: number, len: number) => {
  const p = t / len;
  const raise = outE(k01(t, 0, 30));
  const bow = io(k01(t, 50, 90)) * 6;
  const ang = 80 - 140 * raise; // the arm swings up from hanging to raised (points to +x, negative = up)
  return (
    <g transform={cam(640 - 40 * p, 1090 - 70 * p, 1.0 + 0.22 * io(p), t, 3, 1.5 - 3 * p)}>
      <Lane t={t} tone="night" id="l2c" vy={820} />
      <g opacity={0.75 + 0.25 * Math.sin(t / 5)}>
        <Glow id="p2c-g" cx={860} cy={640} r={520} color={C.yelL} o={0.65} />
      </g>
      <Pl x={430} feet={2330} s={1.5} pick={BISHR}>
        <g transform={`rotate(${f1(bow)} 500 900)`}>
          <BishrBack t={t} look={BISHR.look} walk={0} />
          <g transform={`translate(670 270) rotate(${f1(ang)})`}>
            <ArmR look={BISHR.look}>
              <g transform={`translate(70 -30) rotate(${f1(-ang + 4)}) scale(0.9)`}>
                <Paper w={260} h={180} glow={0.8} id="p2c-p" />
              </g>
            </ArmR>
          </g>
        </g>
      </Pl>
      <Motes t={t} x0={500} y0={300} w={500} h={800} n={12} />
    </g>
  );
};

// ---------------------------------------------------------------- scene 3: the perfume (308-467)
const s3A = (t: number, len: number) => {
  const p = t / len;
  const coins = Math.floor(k01(t, 8, 40) * 12);
  return (
    <g transform={cam(540, 1050, 1.0 + 0.22 * io(p), t, 3, -1.2 + 2 * p)}>
      <Room id="s3a" wall="#6a4a3a" wallD="#4d3328" floor="#3a2620" ceil="#2e1d1a" brick="#8a6a54" />
      {/* shelves of phials on the back wall */}
      {[640, 800, 960].map((y, r) => (
        <g key={r}>
          <rect x={290} y={y + 56} width={500} height={16} fill={C.brown} stroke={C.ink} strokeWidth={5} />
          {Array.from({ length: 8 }, (_, k) => {
            const col = [C.pink, C.yel, C.teal, C.blueL, C.pinkL][(k + r * 2) % 5];
            const hh = 40 + rnd(k + r * 9) * 34;
            return (
              <g key={k}>
                <rect x={300 + k * 62} y={y + 56 - hh} width={40} height={hh} rx={12} fill={col} stroke={C.ink} strokeWidth={4} />
                <rect x={312 + k * 62} y={y + 56 - hh - 18} width={16} height={20} fill={C.cream} stroke={C.ink} strokeWidth={3} />
              </g>
            );
          })}
        </g>
      ))}
      <Glow id="s3a-lamp" cx={540} cy={420} r={520} color={C.yel} o={0.6} />
      <path d="M540 -250 L540 330" stroke={C.ink} strokeWidth={5} />
      <path d="M490 340 C500 400 580 400 590 340 Z" fill={C.yel} stroke={C.ink} strokeWidth={6} />
      {/* the perfumer behind the counter */}
      <Pl x={620} feet={1290} s={0.62} pick={ITR}>
        <ManFull t={t} kind="folk" look={ITR.look} mood={{ eye: 0.85, brow: 0.3, mouth: 0.2 + 0.3 * Math.abs(Math.sin(t / 6)), smile: 0.4 }} l={ARMS.ask} r={ARMS.down} sway={0.3} />
      </Pl>
      {/* counter */}
      <polygon points="230,1250 850,1250 940,1330 150,1330" fill="#8a5a3c" stroke={C.ink} strokeWidth={7} />
      <rect x={150} y={1330} width={790} height={420} fill="#6a4026" stroke={C.ink} strokeWidth={7} />
      <rect x={190} y={1370} width={330} height={300} fill="#7a4e30" stroke={C.ink} strokeWidth={5} />
      <rect x={570} y={1370} width={330} height={300} fill="#7a4e30" stroke={C.ink} strokeWidth={5} />
      {/* coins heap + falling coins */}
      {Array.from({ length: coins }, (_, k) => (
        <ellipse key={k} cx={f1(640 + (k % 4) * 34 - Math.floor(k / 4) * 8)} cy={1296 - Math.floor(k / 4) * 16} rx={26} ry={12} fill={C.yel} stroke={C.ink} strokeWidth={4} />
      ))}
      {[0, 1, 2, 3].map((k) => {
        const u = ((t - 8 - k * 7) / 22) % 1;
        if (t < 8 || t > 46) return null;
        return <circle key={k} cx={f1(670 + k * 16)} cy={f1(1090 + u * 200)} r={13} fill={C.yel} stroke={C.ink} strokeWidth={4} />;
      })}
      {/* Bishr, back to us, at the counter */}
      <Pl x={250} feet={2050} s={1.12} pick={BISHR}>
        <g transform={`rotate(${f1(Math.sin(t / 10) * 1.2)} 500 900)`}>
          <BishrBack t={t} look={BISHR.look} walk={0} />
          <g transform={`translate(670 270) rotate(${f1(-24 - 5 * Math.sin(t / 5))})`}>
            <ArmR look={BISHR.look} len={290} />
          </g>
        </g>
      </Pl>
    </g>
  );
};

const s3B = (t: number, len: number) => {
  const p = t / len;
  const drops = [6, 18, 30, 40];
  return (
    <g transform={cam(540, 1000, 1.05 + 0.2 * io(p), t, 2, 2 - 3 * p)}>
      <rect x={-300} y={-300} width={1680} height={2520} fill="#3a2620" />
      {[[160, 300, 150], [880, 520, 110], [700, 180, 90], [240, 760, 70]].map(([x, y, r], k) => (
        <circle key={k} cx={x} cy={y} r={r} fill={C.yel} opacity={0.16 + 0.05 * Math.sin(t / 7 + k)} />
      ))}
      <g transform="translate(540 1080) rotate(-5)">
        <Paper w={420} h={300} glow={0.5 + 0.5 * k01(t, 10, 50)} id="s3b-p" />
        {drops.map((d, k) => (
          <ellipse key={k} cx={(k - 1.5) * 52} cy={(k % 2 ? 22 : -26) + 4} rx={10 + 70 * k01(t, d + 12, d + 40) * k01(t, d + 12, d + 14)} ry={4 + 30 * k01(t, d + 12, d + 40) * k01(t, d + 12, d + 14)} fill="none" stroke={C.yel} strokeWidth={5} opacity={(1 - k01(t, d + 12, d + 42)) * 0.9} />
        ))}
        {drops.map((d, k) => (
          <circle key={k} cx={(k - 1.5) * 52} cy={k % 2 ? 22 : -26} r={30 * k01(t, d + 12, d + 50)} fill={C.yel} opacity={0.4 * k01(t, d + 12, d + 22)} />
        ))}
      </g>
      {/* the phial pours from above */}
      <g transform={`translate(640 ${f1(390 + 14 * Math.sin(t / 10))}) rotate(142)`}>
        <path d="M-60 0 C-80 80 -70 220 -40 250 L40 250 C70 220 80 80 60 0 L30 -50 L-30 -50 Z" fill={C.teal} stroke={C.ink} strokeWidth={7} strokeLinejoin="round" />
        <rect x={-34} y={-98} width={68} height={52} fill={C.cream} stroke={C.ink} strokeWidth={6} />
        <path d="M-40 60 C-44 120 -38 190 -26 220" stroke={C.cream} strokeWidth={10} fill="none" strokeLinecap="round" opacity={0.7} />
      </g>
      {drops.map((d, k) => {
        const u = k01(t, d, d + 12);
        const lx = 540 + (k - 1.5) * 52;
        const ly = 1080 + (k % 2 ? 22 : -26);
        return u > 0 && u < 1 ? <ellipse key={k} cx={f1(690 + (lx - 690) * u)} cy={f1(480 + (ly - 480) * u * u)} rx={13} ry={21} fill={C.yel} stroke={C.ink} strokeWidth={4} /> : null;
      })}
      <Mist t={t} x={540} y={1000} h={700} n={6} o={0.6 * k01(t, 20, 50)} />
      <g transform="translate(560 1660) scale(1.15)">
        <HandTop skin={BISHR.look.skin} sleeve={BISHR.look.tunic} spread={0.5} />
      </g>
    </g>
  );
};

const s3C = (t: number, len: number) => {
  const p = t / len;
  const up = io(k01(t, 0, 26));
  const place = io(k01(t, 22, 40));
  const down = io(k01(t, 36, 52));
  const handY = 2300 - 1350 * up + 700 * down;
  return (
    <g transform={cam(540, 1500 - 480 * io(p), 1.0 + 0.15 * p, t, 3, 2 - 3.5 * p)}>
      <NicheWall t={t} id="s3c" paper={place} glow={0.2 + 0.8 * place} />
      <g transform={`translate(540 ${f1(handY)})`} opacity={1 - clampN(place * 1.2) * 0 }>
        <g transform="scale(1.25)">
          <HandTop skin={BISHR.look.skin} sleeve={BISHR.look.tunic} spread={0.8} />
        </g>
        {place < 0.2 && (
          <g transform="translate(0 -420) rotate(-4)">
            <Paper w={250} h={170} glow={0.4} id="s3c-hp" />
          </g>
        )}
      </g>
    </g>
  );
};

// ---------------------------------------------------------------- scene 4: the dreamer (467-738)
const DreamBg = (t: number, id: string, warm?: boolean) => (
  <g>
    <rect x={-300} y={-300} width={1680} height={2520} fill={warm ? "#d4625c" : C.night} />
    <Glow id={`${id}-g`} cx={540} cy={900} r={1000} color={C.yel} o={warm ? 0.6 : 0.4} />
    {Array.from({ length: 6 }, (_, k) => {
      const r = 180 + k * 150 + ((t * 2.2) % 150);
      return <circle key={k} cx={540} cy={900} r={r} fill="none" stroke={warm ? C.yelL : C.yel} strokeWidth={6} opacity={Math.max(0, 0.5 - r / 1500)} />;
    })}
  </g>
);

const s4A = (t: number, len: number) => {
  const p = t / len;
  const br = Math.sin(t / 14) * 5;
  return (
    <g transform={cam(540, 1150 + 40 * p, 1.0 + 0.2 * io(p), t, 2, 2 - 3 * p)}>
      <Room id="s4a" wall="#2a3d92" wallD="#1c2a73" floor="#16236a" ceil="#101b55" brick={C.blueL} />
      {/* arched window with the moon */}
      <path d="M430 1000 L430 700 C430 560 650 560 650 700 L650 1000 Z" fill={C.night} stroke={C.ink} strokeWidth={8} />
      <Moon x={560} y={730} r={52} />
      <path d="M540 580 L540 1000 M430 800 L650 800" stroke={C.ink} strokeWidth={6} />
      {/* moonbeam falling across the room */}
      <polygon points="430,980 650,980 1000,1900 380,1900" fill={C.moon} opacity={0.12 + 0.03 * Math.sin(t / 9)} />
      <Motes t={t} x0={380} y0={1000} w={620} h={800} n={14} color={C.moon} />
      {/* the sleeping man: mat, blanket (breathing), head with cap */}
      <polygon points="120,1700 960,1700 1060,1880 20,1880" fill={C.cream} stroke={C.ink} strokeWidth={7} />
      <path d={`M190 ${1640 - br * 0.4} C190 ${1560 - br} 760 ${1560 - br} 800 ${1650 - br * 0.4} L860 1780 L140 1780 Z`} fill={C.teal} stroke={C.ink} strokeWidth={7} strokeLinejoin="round" />
      <path d="M260 1650 C300 1700 300 1740 280 1776 M440 1630 C480 1690 480 1740 460 1776 M620 1630 C660 1690 660 1740 640 1776" stroke={C.tealD} strokeWidth={9} fill="none" strokeLinecap="round" />
      <ellipse cx={900} cy={1690} rx={74} ry={66} fill={NEK.look.skin} stroke={C.ink} strokeWidth={7} />
      <path d="M830 1675 C835 1610 960 1610 972 1675 C930 1650 880 1648 830 1675 Z" fill={NEK.look.head} stroke={C.ink} strokeWidth={6} />
      <path d="M868 1705 q14 -10 28 0 M916 1705 q14 -10 28 0" stroke={C.ink} strokeWidth={5} fill="none" strokeLinecap="round" />
      <path d="M886 1738 q14 8 28 0" stroke={C.ink} strokeWidth={5} fill="none" strokeLinecap="round" />
    </g>
  );
};

const faceShot =
  (id: string, mood: (t: number, len: number) => Mood, o: { warm?: boolean; s: [number, number]; fy?: [number, number]; rot?: [number, number] }) =>
  (t: number, len: number) => {
    const p = io(t / len);
    const s = o.s[0] + (o.s[1] - o.s[0]) * p;
    const fy = o.fy ? o.fy[0] + (o.fy[1] - o.fy[0]) * p : 1000;
    const rot = o.rot ? o.rot[0] + (o.rot[1] - o.rot[0]) * p : 0;
    return (
      <g>
        <g transform={cam(540, 960, 1.08 + 0.05 * p, t, 2)}>{DreamBg(t, id, o.warm)}</g>
        <g transform={cam(540, fy, s * 0.5, t, 3, rot)}>
          <g transform="translate(-460 -100) scale(2)">
            <InkFace kind="folk" look={NEK.look} m={mood(t, len)} id={id} breath={Math.sin(t / 9) * 4} rim={o.warm ? C.yelL : C.yel} />
          </g>
        </g>
      </g>
    );
  };
const blinkAt = (t: number, at: number) => (t > at && t < at + 4 ? 0.12 : 1);
const s4B = faceShot(
  "s4b",
  (t) => ({ eye: 0.07, brow: 0.2 + 0.4 * io(k01(t, 30, 70)), lookX: 0, lookY: 0, mouth: 0 }),
  { s: [2.05, 2.35], fy: [1000, 960], rot: [-2, 2] },
);
const s4C = (t: number, len: number) => {
  const p = t / len;
  return (
    <g transform={cam(540, 1000 - 60 * p, 1.0 + 0.16 * io(p), t, 3, -1.5 + 3 * p)}>
      <NicheWall t={t} id="s4c" paper={1} glow={0.55 + 0.35 * Math.sin(t / 10)} />
      {Array.from({ length: 7 }, (_, k) => {
        const r = 120 + k * 120 + ((t * 1.8) % 120);
        return <circle key={k} cx={540} cy={820} r={r} fill="none" stroke={C.yelL} strokeWidth={5} opacity={Math.max(0, 0.45 - r / 1300)} />;
      })}
      <Motes t={t} x0={200} y0={300} w={700} h={1200} n={18} />
    </g>
  );
};
const s4D = faceShot(
  "s4d",
  (t) => ({ eye: (0.15 + 0.85 * io(k01(t, 2, 16))) * blinkAt(t, 30), brow: 0.4 + 0.8 * io(k01(t, 4, 18)), lookX: -0.3, lookY: -0.2, mouth: 0.35 * io(k01(t, 10, 22)) }),
  { warm: true, s: [2.2, 2.0], fy: [960, 1000], rot: [3, -1] },
);

// ---------------------------------------------------------------- scene 5: the message, the jug, the repentance (738-985)
const s5A = (t: number, len: number) => {
  const p = t / len;
  const sx = -520 * p; // world scrolls left as he walks right
  const awn = [C.pink, C.blueL, C.yel, C.teal, C.pink];
  return (
    <g transform={cam(540, 1000, 1.03 + 0.06 * p, t, 3, 0.8 - 1.4 * p)}>
      <Sky id="s5a-sky" top={C.pinkL} bottom={C.yelL} />
      <Glow id="s5a-sun" cx={780} cy={520} r={520} color={C.yelL} o={0.9} />
      <g transform={`translate(${f1(sx * 0.2)} 0)`}>
        <Town x={520} y={1150} s={2.1} good={true} t={t} />
      </g>
      <rect x={-600} y={1130} width={2400} height={1100} fill="#e9a07c" stroke={C.ink} strokeWidth={5} />
      {[1260, 1420, 1640, 1860].map((y, k) => (
        <line key={k} x1={-600} y1={y} x2={1800} y2={y} stroke={C.ink} strokeWidth={4} opacity={0.2} />
      ))}
      {/* stalls: big, two rows deep */}
      <g transform={`translate(${f1(sx * 0.55)} 0)`}>
        {Array.from({ length: 5 }, (_, k) => (
          <g key={k} transform={`translate(${-240 + k * 640} 1540) scale(1.5)`}>
            <rect x={0} y={-260} width={300} height={260} fill={C.cream} stroke={C.ink} strokeWidth={6} />
            <path d="M-30 -260 L330 -260 L300 -350 L0 -350 Z" fill={awn[k]} stroke={C.ink} strokeWidth={6} />
            <path d="M20 -350 L40 -262 M90 -350 L100 -262 M160 -350 L170 -262 M230 -350 L240 -262" stroke={C.ink} strokeWidth={3} opacity={0.5} />
            <rect x={30} y={-140} width={240} height={30} fill={C.brown} stroke={C.ink} strokeWidth={5} />
            {[0, 1, 2, 3].map((j) => (
              <circle key={j} cx={60 + j * 60} cy={-160} r={22} fill={[C.red, C.yel, C.teal, C.pinkL][j]} stroke={C.ink} strokeWidth={4} />
            ))}
            <ellipse cx={80} cy={-12} rx={50} ry={22} fill="#b0602f" stroke={C.ink} strokeWidth={5} />
            <ellipse cx={220} cy={-12} rx={50} ry={22} fill={C.yel} stroke={C.ink} strokeWidth={5} />
          </g>
        ))}
      </g>
      {/* people of the market, near human size */}
      <g transform={`translate(${f1(sx * 0.8)} 0)`}>
        {[0, 1, 2, 3, 4].map((k) => (
          <Folk key={k} x={120 + k * 400} y={1585 + (k % 2) * 30 + Math.sin(t / 6 + k) * 3} s={1.75} look={[BISHR.look, ITR.look, AURAT.look, NEK.look, ITR.look][k]} bow={0} />
        ))}
      </g>
      {/* a woman with a jug walks the other way */}
      <ellipse cx={f1(1150 + sx * 0.7 - 120 * p)} cy={1566} rx={80} ry={14} fill={C.ink} opacity={0.3} />
      <Pl x={1150 + sx * 0.7 - 120 * p} feet={1560} s={0.62} pick={AURAT} flip>
        <ManSide t={t} look={AURAT.look} walk={0.8} />
      </Pl>
      {/* the dreamer walks right, in a hurry */}
      <ellipse cx={400} cy={1656} rx={110} ry={18} fill={C.ink} opacity={0.35} />
      <Pl x={400} feet={1650} s={0.74} pick={NEK}>
        <ManSide t={t} look={NEK.look} walk={1.1} />
      </Pl>
      <Dust2 t={t} />
    </g>
  );
};
const Dust2: React.FC<{ t: number }> = ({ t }) => <Motes t={t} x0={0} y0={600} w={1100} h={900} n={14} color={C.cream} />;

const s5B = (t: number, len: number) => {
  const p = t / len;
  const drop = io(k01(t, 14, len)); // his shoulders sink while he hears the words
  const nekTalk = t < 14 ? 0 : 0.35 + 0.4 * Math.abs(Math.sin(t * 0.8));
  return (
    <g transform={cam(540, 1130, 1.0 + 0.12 * io(p), t, 3, -1.5 + 2.5 * p)}>
      <Lane t={t} tone="dawn" id="l5b" vy={760} />
      <ellipse cx={540} cy={1486} rx={92} ry={16} fill={C.ink} opacity={0.35} />
      <Pl x={540} feet={1480} s={0.58} pick={NEK}>
        <ManFull t={t} kind="folk" look={NEK.look} mood={{ eye: 0.85, brow: 0.5, mouth: nekTalk, lookX: 0.2 }} l={ARMS.ask} r={ARMS.down} sway={0.4} />
      </Pl>
      {/* Bishr, back large and soft in the foreground */}
      <Blur id="l5b-b" v={3}>
        <Pl x={330} feet={2420} s={1.55} pick={BISHR}>
          <g transform={`translate(0 ${f1(drop * 26)}) rotate(${f1(drop * 4)} 500 900)`}>
            <BishrBack t={t} look={BISHR.look} walk={0} />
          </g>
        </Pl>
      </Blur>
    </g>
  );
};

const rotP = (x: number, y: number, deg: number): [number, number] => {
  const a = (deg * Math.PI) / 180;
  return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
};
const s5C = (t: number, len: number) => {
  const p = t / len;
  const tilt = io(k01(t, 6, 30));
  const pour = k01(t, 20, 44);
  const vy = 1200;
  const PX = 170;
  const FEET = 2250;
  const S = 1.35;
  // where the jug's mouth is on the screen (same transform chain as the drawing below)
  const aDeg = -8 - 4 * tilt;
  const [mx, my] = rotP(0, -213.2, 70 + 110 * tilt);
  const [ax, ay] = rotP(290 + mx, 20 + my, aDeg);
  const mouthX = PX + S * BISHR.sx * (670 + ax - 500);
  const mouthY = FEET + S * BISHR.sy * (280 + ay - 1000);
  const floorY = 1790;
  const streamLen = Math.min(1, pour * 2.2) * (floorY - mouthY);
  return (
    <g transform={cam(520, 1500, 1.0 + 0.12 * p, t, 3, 2.2 - 3 * p)}>
      <Lane t={t} tone="dawn" id="l5c" vy={vy} />
      {/* wet patch spreading on the cobbles */}
      <ellipse cx={mouthX} cy={floorY} rx={20 + 230 * pour} ry={4 + 44 * pour} fill="#7a2a3a" opacity={0.8} stroke={C.ink} strokeWidth={3} />
      {pour > 0.05 && <path d={`M${f1(mouthX)} ${f1(mouthY)} L${f1(mouthX + 4)} ${f1(mouthY + streamLen)}`} stroke="#7a2a3a" strokeWidth={24} strokeLinecap="round" />}
      {pour > 0.05 && <path d={`M${f1(mouthX)} ${f1(mouthY)} L${f1(mouthX + 4)} ${f1(mouthY + streamLen)}`} stroke={C.pinkL} strokeWidth={6} strokeLinecap="round" opacity={0.6} />}
      <Pl x={PX} feet={FEET} s={S} pick={BISHR}>
        <g>
          <BishrBack t={t} look={BISHR.look} walk={0} />
          <g transform={`translate(670 280) rotate(${f1(aDeg)})`}>
            <ArmR look={BISHR.look} len={230}>
              <g transform={`translate(40 20) rotate(${f1(70 + 110 * tilt)})`}>
                <Jug s={1.3} />
              </g>
            </ArmR>
          </g>
        </g>
      </Pl>
    </g>
  );
};

const s5D = (t: number, len: number) => {
  const p = t / len;
  const raise = outE(k01(t, 6, 34));
  const bow = io(k01(t, 0, 24)) * 7;
  const sway = Math.sin(t / 16) * 0.8;
  return (
    <g transform={cam(540, 1000 - 40 * p, 1.0 + 0.2 * io(p), t, 3, -1.5 + 2.5 * p)}>
      <Lane t={t} tone="gold" id="l5d" vy={900} door={false} rays lantern={false} />
      <g opacity={0.7 + 0.2 * Math.sin(t / 8)}>
        <Glow id="s5d-sun" cx={540} cy={900} r={700} color={C.yelL} o={0.9} />
      </g>
      <Pl x={540} feet={2320} s={1.5} pick={BISHR}>
        <g transform={`rotate(${f1(bow + sway)} 500 900)`}>
          <BishrBack t={t} look={BISHR.look} walk={0} />
          {/* both arms rise into dua: seen from behind, backs of the hands */}
          <g transform="translate(330 270)">
            <ArmDua look={BISHR.look} side={-1} out={6 + 20 * raise} el={195 * raise} />
          </g>
          <g transform="translate(670 270)">
            <ArmDua look={BISHR.look} side={1} out={6 + 20 * raise} el={195 * raise} />
          </g>
        </g>
      </Pl>
      <Motes t={t} x0={200} y0={300} w={700} h={900} n={14} color={C.yelL} />
    </g>
  );
};

// ---------------------------------------------------------------- scene 6: the name (985-1157)
const s6A = (t: number, len: number) => {
  const p = t / len;
  const feet = 1760 - 150 * p;
  const s = ds(feet, 900);
  const x = 540 + 40 * Math.sin(t / 30) - 20 * p;
  return (
    <g transform={cam(540, 1500, 1.05 + 0.1 * p, t, 3, 1.2 - 2 * p)}>
      <Lane t={t} tone="gold" id="l6a" vy={900} rays lantern={false} />
      {/* long shadow on the cobbles */}
      <polygon points={`${f1(x - 60 * s)},${f1(feet)} ${f1(x + 60 * s)},${f1(feet)} ${f1(x + 360 * s)},${f1(feet + 160 * s)} ${f1(x + 240 * s)},${f1(feet + 160 * s)}`} fill={C.ink} opacity={0.3} />
      <Pl x={x} feet={feet} s={s} pick={BISHR}>
        <g>
          <BishrBack t={t} look={BISHR.look} walk={0.9} bare />
        </g>
      </Pl>
      <Motes t={t} x0={100} y0={800} w={900} h={900} n={14} color={C.yelL} />
    </g>
  );
};

const s6B = (t: number, len: number) => {
  const p = t / len;
  const bow = 0.5 + 0.5 * Math.sin(t / 14);
  return (
    <g transform={cam(540 + 20 * (p - 0.5), 1180, 1.0 + 0.1 * p, t, 3, -1.2 + 2 * p)}>
      <Lane t={t} tone="gold" id="l6b" vy={820} rays lantern={false} />
      {/* people on both sides bow as he passes */}
      {[0, 1, 2, 3].map((k) => (
        <Folk key={`l${k}`} x={edgeX(1100 + k * 70, 820, -1) + 80} y={1100 + k * 70} s={0.5 + k * 0.1} look={[ITR.look, NEK.look, AURAT.look, BISHR.look][k]} bow={Math.max(0, bow * 0.8 - k * 0.1)} />
      ))}
      {[0, 1, 2].map((k) => (
        <Folk key={`r${k}`} x={edgeX(1120 + k * 90, 820, 1) - 80} y={1120 + k * 90} s={0.55 + k * 0.12} look={[AURAT.look, ITR.look, NEK.look][k]} bow={Math.max(0, bow * 0.8 - k * 0.12)} />
      ))}
      <Pl x={400} feet={1520} s={0.62} pick={AURAT}>
        <ManFull t={t} kind="folk" look={AURAT.look} mood={{ eye: 0.8, brow: 0.5, mouth: 0, smile: 0.7 }} l={ARMS.chest} r={ARMS.chest} />
      </Pl>
      <Pl x={700} feet={1500} s={0.6} pick={ITR}>
        <ManFull t={t + 5} kind="folk" look={ITR.look} mood={{ eye: 0.8, brow: 0.5, mouth: 0, smile: 0.6 }} l={ARMS.chest} r={ARMS.chest} />
      </Pl>
      <Blur id="l6b-b" v={4}>
        <Pl x={900} feet={2400} s={1.5} pick={BISHR}>
          <BishrBack t={t} look={BISHR.look} walk={0.5} />
        </Pl>
      </Blur>
    </g>
  );
};

const s6C = (t: number, len: number) => {
  const p = t / len;
  const lit = (k: number) => clampN((t - 6 - k * 4) / 10);
  return (
    <g transform={cam(540, 1500 - 520 * io(p), 1.5 - 0.5 * io(p), t, 2, 0)}>
      <Sky id="s6c-sky" top={C.purple} bottom={C.pink} />
      <Stars t={t} n={30} h={600} />
      <Town x={540} y={1380} s={1.7} good={true} t={t} />
      <rect x={-300} y={760} width={1680} height={640} fill={C.purple} opacity={0.3} />
      {Array.from({ length: 16 }, (_, k) => (
        <g key={k} opacity={lit(k)}>
          <Glow id={`s6c-w${k}`} cx={f1(60 + rnd(k) * 960)} cy={f1(1100 + rnd(k + 30) * 260)} r={46} color={C.yel} o={0.9} />
        </g>
      ))}
      <rect x={-300} y={1380} width={1680} height={1000} fill={C.night} stroke={C.ink} strokeWidth={5} />
      <polygon points="-260,2400 1340,2400 690,1380 390,1380" fill={C.purple} stroke={C.ink} strokeWidth={6} />
      {Array.from({ length: 9 }, (_, k) => (
        <line key={k} x1={-260 + k * 200} y1={2400} x2={f1(390 + k * 37.5)} y2={1380} stroke={C.ink} strokeWidth={4} opacity={0.4} />
      ))}
      {[1450, 1530, 1650, 1820, 2060].map((y, k) => (
        <line key={k} x1={f1(390 - ((y - 1380) / 1020) * 650)} y1={y} x2={f1(690 + ((y - 1380) / 1020) * 650)} y2={y} stroke={C.ink} strokeWidth={4} opacity={0.35} />
      ))}
      {[[230, 1470, 0.7], [850, 1470, 0.7], [120, 1740, 1], [960, 1740, 1]].map(([lx, ly, ls], k) => (
        <g key={k}>
          <Glow id={`s6c-l${k}`} cx={lx} cy={ly - 60 * ls} r={190 * ls} color={C.yel} o={0.7} />
          <rect x={lx - 3} y={ly - 40 * ls} width={6} height={110 * ls} fill={C.ink} />
          <rect x={lx - 16 * ls} y={ly - 80 * ls} width={32 * ls} height={44 * ls} rx={6} fill={C.yel} stroke={C.ink} strokeWidth={4} />
        </g>
      ))}
      <Mist t={t} x={540} y={1650} h={800} n={6} o={0.6} />
      <Pl x={540} feet={2000 - 160 * p} s={0.62 - 0.06 * p} pick={BISHR}>
        <BishrBack t={t} look={BISHR.look} walk={0.9} />
      </Pl>
    </g>
  );
};

// ---------------------------------------------------------------- scene 7: the question (1157-1260)
const s7A = (t: number, len: number) => {
  const p = t / len;
  const rise = outE(k01(t, 4, 26));
  const lift = io(k01(t, 30, 54));
  const handY = 2400 - 1060 * rise - 80 * lift;
  return (
    <g transform={cam(540, 1000, 1.05 + 0.12 * p, t, 2, -1.5 + 3 * p)}>
      <CobbleTop base="#a8454f" stone="#d4625c" stoneL="#e9837f" />
      <g opacity={0.5}>
        <Glow id="s7a-g" cx={560} cy={1000} r={700} color={C.yelL} o={0.8} />
      </g>
      <g transform={`translate(${f1(560 + 14 * lift)} ${f1(1000 - 80 * lift)}) rotate(${f1(8 - 6 * lift)}) scale(${f1((1 + 0.12 * lift) * 100) / 100})`}>
        <Paper w={300} h={210} glow={0.9} id="s7a-p" />
      </g>
      <g transform={`translate(610 ${f1(handY)}) scale(1.1)`}>
        <HandTop skin={NEK.look.skin} sleeve={NEK.look.tunic} spread={1 - 0.7 * io(k01(t, 24, 32))} />
      </g>
    </g>
  );
};

const s7B = (t: number) => {
  const p = k01(t, 0, 140);
  return (
    <g transform={cam(540, 1000 - 60 * io(p) + 10 * Math.sin(t / 40), 1.0 + 0.1 * io(p), t, 2, 0.6 * Math.sin(t / 50))}>
      <rect x={-300} y={-800} width={1680} height={1000} fill="#d4625c" />
      <g transform="translate(0 360)">
        <NicheWall t={t} id="s7b" paper={1} glow={0.8 + 0.15 * Math.sin(t / 12)} warm />
      </g>
      <Motes t={t} x0={200} y0={500} w={700} h={1100} n={18} />
    </g>
  );
};

// ---------------------------------------------------------------- scene table
const scene = (id: keyof typeof R, shots: InkShot[], beats?: (number | null)[], extra = 0): SceneVisual => {
  const [a, b] = R[id] as readonly [number, number];
  const range: [number, number] = [a, b + extra];
  return { nominal: [a, b], beats, render: (f) => <InkShots f={f} id={id} range={range} shots={shots} /> };
};

const visualsScenes: Record<string, SceneVisual> = {
  "s1-gali": scene("s1-gali", [
    { at: 0, draw: s1A },
    { at: 50, draw: s1B },
  ]),
  "s2-kaagaz": scene(
    "s2-kaagaz",
    [
      { at: 92, draw: s2A },
      { at: 152, draw: s2B },
      { at: 218, draw: s2C },
    ],
    [null, 153],
  ),
  "s3-itr": scene("s3-itr", [
    { at: 308, draw: s3A },
    { at: 364, draw: s3B },
    { at: 414, draw: s3C },
  ]),
  "s4-khwab": scene("s4-khwab", [
    { at: 467, draw: s4A },
    { at: 546, draw: s4B },
    { at: 626, draw: s4C },
    { at: 702, draw: s4D },
  ]),
  "s5-tauba": scene(
    "s5-tauba",
    [
      { at: 738, draw: s5A },
      { at: 796, draw: s5B },
      { at: 872, draw: s5C },
      { at: 918, draw: s5D },
    ],
    [null, 810, 918],
  ),
  "s6-naam": scene("s6-naam", [
    { at: 985, draw: s6A },
    { at: 1030, draw: s6B },
    { at: 1086, draw: s6C },
  ]),
  // the last scene keeps drawing under the platform ending, so its range is extended
  "s7-sawal": scene(
    "s7-sawal",
    [
      { at: 1157, draw: s7A },
      { at: 1214, draw: s7B },
    ],
    undefined,
    600,
  ),
};

// ---------------------------------------------------------------- overlay: grain + end card
const textStyle = (size: number): React.CSSProperties => ({
  fontFamily: "Inter, 'DejaVu Sans', sans-serif",
  fontWeight: 900,
  fontSize: size,
  color: C.yel,
  textAlign: "center",
  WebkitTextStroke: `${Math.round(size / 9)}px ${C.ink}`,
  paintOrder: "stroke fill",
  textShadow: "0 8px 18px rgba(0,0,0,0.45)",
});

const Overlay: React.FC<{ f: number; lang: "ur" | "en" }> = ({ f, lang }) => (
  <AbsoluteFill>
    <InkGrain f={f} />
    {f >= 1236 && (
      <AbsoluteFill style={{ alignItems: "center", paddingTop: 170, opacity: Math.min(1, (f - 1236) / 10) }}>
        <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 32, color: C.cream, marginBottom: 18, textShadow: `0 2px 6px ${C.ink}` }}>
          Tazkirat al-Awliya · Attar
        </div>
        <div style={{ ...textStyle(92), maxWidth: 900, lineHeight: 1.1 }}>{tr(lang, { ur: "Ek kaagaz, ek tauba.", en: "One paper, one repentance." })}</div>
      </AbsoluteFill>
    )}
  </AbsoluteFill>
);

// ---------------------------------------------------------------- sounds (nominal frames)
const s = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const g = (file: string, at: number, volume: number) => ({ file: `sfx/${file}`, at, volume });

export const rasteKaKaagazVisuals: FilmVisuals = {
  scenes: visualsScenes,
  sfx: [
    s("night-dogs.mp3", 0, 0.3, 310),
    s("footsteps-stone.mp3", 0, 0.5, 100),
    s("paper.mp3", 156, 0.6),
    g("shimmer.wav", 212, 0.3),
    s("coins.mp3", 326, 0.6),
    s("dishes.mp3", 372, 0.35, 420),
    s("magic-shimmer.mp3", 396, 0.45),
    s("crickets.mp3", 470, 0.3, 700),
    s("heartbeat-slow.mp3", 560, 0.45, 700),
    s("whisper.mp3", 596, 0.25, 700),
    s("magic-shimmer.mp3", 640, 0.4),
    s("birds.mp3", 738, 0.4, 985),
    s("crowd-murmur.mp3", 738, 0.3, 800),
    s("footsteps-stone.mp3", 740, 0.4, 800),
    s("splash.mp3", 884, 0.5),
    s("magic-shimmer.mp3", 925, 0.4),
    s("footsteps-stone.mp3", 985, 0.4, 1040),
    s("city-street.mp3", 1030, 0.3, 1090),
    g("chime.wav", 1100, 0.4),
    s("breeze.mp3", 1090, 0.3, 1250),
    s("magic-shimmer.mp3", 1214, 0.4),
    g("chime.wav", 1236, 0.45),
  ],
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
};
