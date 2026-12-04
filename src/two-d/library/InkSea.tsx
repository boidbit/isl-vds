// Ink sea kit (built for jahaz-ka-suraakh, reusable): the sea, a wooden ship seen from the side, and the same ship as a
// cut-away (upper deck + lower hold + ladder) so the camera can pan between the people above and below.
// Ink + 3 colours like library/Ink.tsx. Ship-local box: x 0..2000, upper deck floor y=1000, hold floor y=1450.
//   Sea          - layered animated waves with foam (tone day | night | gold), any width
//   ShipSide     - outside view: planks, portholes, mast, sail, flag, tiny people on deck, rocking
//   ShipCutaway  - cut-away: `deck` and `hold` slots for people, flood 0..1 (water in the hold), crack 0..1 in the
//                  floor, sink/tilt for the "if" ending, lantern that swings; SHIP gives the useful coordinates
//   Barrel, Pot  - props

import React from "react";
import { C, rnd } from "./Ink";

export type SeaTone = "day" | "night" | "gold";
const SEA: Record<SeaTone, string[]> = {
  day: [C.blueL, C.blue, C.blueD, C.night],
  night: [C.blue, C.blueD, C.night, "#0d1446"],
  gold: ["#f0a070", C.wallPink, C.blue, C.blueD],
};

const wave = (x0: number, w: number, y: number, amp: number, len: number, ph: number, bottom: number) => {
  let d = `M${x0} ${bottom} L${x0} ${y}`;
  for (let x = x0; x <= x0 + w; x += 24) d += ` L${x} ${(y + Math.sin((x / len) * Math.PI * 2 + ph) * amp).toFixed(1)}`;
  return `${d} L${x0 + w} ${bottom} Z`;
};

/** Sea from y downwards: `bands` layers of waves, each moving, with foam strokes on the crests. */
export const Sea: React.FC<{ t: number; y: number; x0?: number; w?: number; tone?: SeaTone; bands?: number; h?: number; o?: number; rough?: number }> = ({
  t,
  y,
  x0 = -1200,
  w = 4400,
  tone = "day",
  bands = 4,
  h = 120,
  o = 1,
  rough = 1,
}) => {
  const cols = SEA[tone];
  return (
    <g opacity={o}>
      {Array.from({ length: bands }, (_, i) => {
        const yy = y + i * h;
        const ph = (t / (26 - i * 3)) * (i % 2 ? -1 : 1) + i * 1.7;
        const amp = (10 + i * 6) * rough;
        const len = 260 + i * 90;
        return (
          <g key={i}>
            <path d={wave(x0, w, yy, amp, len, ph, yy + 3000)} fill={cols[Math.min(i, cols.length - 1)]} stroke={C.ink} strokeWidth={5} />
            {Array.from({ length: Math.ceil(w / 320) }, (_, k) => {
              const fx = x0 + k * 320 + rnd(k + i * 31) * 160 + ((t * (i % 2 ? -1.2 : 1.2)) % 320);
              const fy = yy + 30 + rnd(k * 3 + i) * (h - 40);
              return <path key={k} d={`M${fx} ${fy} q30 -14 60 0 q20 8 40 0`} stroke={C.cream} strokeWidth={4} fill="none" opacity={0.75} />;
            })}
          </g>
        );
      })}
    </g>
  );
};

export const SHIP = { deckY: 1000, holdTop: 1030, holdFloor: 1450, holdL: 300, holdR: 1700, hatchX: 1275, waterY: 1430, lanternX: 820 };

const Mast: React.FC<{ t: number; wind: number; tone: SeaTone }> = ({ t, wind, tone }) => {
  const b = Math.sin(t / 14) * 18 * wind;
  const sail = tone === "night" ? "#b9b4d6" : C.cream;
  return (
    <g>
      <path d="M1000 -520 L1000 1000" stroke={C.ink} strokeWidth={34} />
      <path d="M1000 -520 L1000 1000" stroke="#8a5a3a" strokeWidth={22} />
      <path d="M1000 -500 L180 880 M1000 -500 L1880 820" stroke={C.ink} strokeWidth={4} opacity={0.8} />
      <path d="M620 -400 L1380 -400 M700 620 L1300 620" stroke={C.ink} strokeWidth={22} strokeLinecap="round" />
      <path d={`M640 -390 C${560 - b} -100 ${560 - b} 300 720 610 L1290 610 C${1440 - b} 300 ${1440 - b} -100 1360 -390 Z`} fill={sail} stroke={C.ink} strokeWidth={8} />
      {[0, 1, 2].map((k) => (
        <path key={k} d={`M${690 + k * 210 - b * 0.4} -380 C${640 + k * 230 - b} 0 ${650 + k * 230 - b} 300 ${780 + k * 190} 605`} stroke={C.pinkL} strokeWidth={10} fill="none" opacity={0.9} />
      ))}
      <path d={`M640 -60 C800 ${-40 - b * 0.4} 1200 ${-40 - b * 0.4} 1350 -60`} stroke={C.wallPink} strokeWidth={26} fill="none" opacity={0.85} />
      <path d={`M1000 -520 L${1150 + Math.sin(t / 5) * 16} ${-490 + Math.sin(t / 4) * 10} L1000 -450 Z`} fill={C.yel} stroke={C.ink} strokeWidth={5} />
    </g>
  );
};

const hullOuter = "M120 860 C150 1000 230 1300 420 1560 L1600 1560 C1760 1340 1860 1060 1900 800 L1960 760 L1950 830 C1930 900 1900 960 1880 1000 L150 1000 Z";
const HullPlanks: React.FC<{ from: number; to: number }> = ({ from, to }) => (
  <g>
    {Array.from({ length: 9 }, (_, i) => {
      const y = from + ((to - from) * (i + 0.5)) / 9;
      return <path key={i} d={`M100 ${y} C700 ${y + 24} 1300 ${y + 24} 1960 ${y - 30}`} stroke={C.ink} strokeWidth={3.5} opacity={0.55} fill="none" />;
    })}
    {Array.from({ length: 14 }, (_, i) => (
      <circle key={i} cx={240 + i * 120} cy={from + 40 + (i % 3) * 140} r={5} fill={C.ink} opacity={0.5} />
    ))}
  </g>
);

/** Ship from outside. rock = rocking strength; people = tiny figures standing at the rail. */
export const ShipSide: React.FC<{ t: number; tone?: SeaTone; rock?: number; people?: number; lit?: boolean }> = ({ t, tone = "day", rock = 1, people = 6, lit = true }) => (
  <g transform={`rotate(${Math.sin(t / 22) * 2.2 * rock} 1000 1300) translate(0 ${Math.sin(t / 15) * 10 * rock})`}>
    <Mast t={t} wind={1} tone={tone} />
    {Array.from({ length: people }, (_, i) => {
      const x = 330 + i * (1300 / Math.max(1, people - 1));
      const cols = [C.cream, C.teal, "#c9963a", C.wallPink, C.blueD, C.yel];
      const bob = Math.sin(t / 6 + i) * 3;
      return (
        <g key={i} transform={`translate(${x} ${905 + bob})`}>
          <rect x={-26} y={-80} width={52} height={90} rx={10} fill={cols[i % cols.length]} stroke={C.ink} strokeWidth={5} />
          <circle cx={0} cy={-104} r={24} fill={C.pink} stroke={C.ink} strokeWidth={5} />
          <path d="M-25 -108 C-25 -140 25 -140 25 -108 Z" fill={i % 2 ? C.cream : C.white} stroke={C.ink} strokeWidth={4} />
        </g>
      );
    })}
    <path d="M150 900 L1890 880" stroke={C.ink} strokeWidth={14} />
    {Array.from({ length: 16 }, (_, i) => (
      <path key={i} d={`M${200 + i * 108} 900 L${200 + i * 108} 1000`} stroke={C.ink} strokeWidth={8} />
    ))}
    <path d={hullOuter} fill={C.wallPink} stroke={C.ink} strokeWidth={9} />
    <HullPlanks from={1010} to={1540} />
    <path d="M160 1000 L1880 1000" stroke={C.yel} strokeWidth={22} />
    <path d="M160 1000 L1880 1000" stroke={C.ink} strokeWidth={5} />
    <path d="M300 1420 C800 1450 1300 1450 1680 1400 L1600 1560 L420 1560 Z" fill={C.pinkD} stroke={C.ink} strokeWidth={6} />
    {Array.from({ length: 8 }, (_, i) => (
      <g key={i}>
        <circle cx={420 + i * 160} cy={1200} r={30} fill={lit ? C.yel : C.night} stroke={C.ink} strokeWidth={7} />
        {lit && <circle cx={420 + i * 160} cy={1200} r={50} fill={C.yel} opacity={0.18 + 0.06 * Math.sin(t / 7 + i)} />}
      </g>
    ))}
    <path d="M1880 820 C1940 760 2000 700 2040 640" stroke={C.ink} strokeWidth={16} strokeLinecap="round" />
  </g>
);

export const Barrel: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-70 -200 C-95 -150 -95 -50 -70 0 L70 0 C95 -50 95 -150 70 -200 Z" fill="#c9963a" stroke={C.ink} strokeWidth={6} />
    <path d="M-84 -160 L84 -160 M-86 -40 L86 -40" stroke="#4a4a6a" strokeWidth={10} />
    <path d="M-30 -198 L-34 -2 M28 -198 L30 -2" stroke="#9c6e22" strokeWidth={3} />
    <ellipse cx={0} cy={-200} rx={70} ry={16} fill="#9c6e22" stroke={C.ink} strokeWidth={5} />
  </g>
);

export const Pot: React.FC<{ x: number; y: number; s?: number; sticks?: number }> = ({ x, y, s = 1, sticks = 4 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {Array.from({ length: sticks }, (_, i) => (
      <path key={i} d={`M${-24 + i * 16} -60 L${-34 + i * 22} -150`} stroke="#c9963a" strokeWidth={9} strokeLinecap="round" />
    ))}
    <path d="M-60 -70 C-90 -40 -80 0 -40 10 L40 10 C80 0 90 -40 60 -70 Z" fill={C.wallPink} stroke={C.ink} strokeWidth={6} />
    <ellipse cx={0} cy={-70} rx={58} ry={14} fill={C.pinkD} stroke={C.ink} strokeWidth={5} />
    <path d="M-70 -30 C-30 -18 30 -18 70 -30" stroke={C.yel} strokeWidth={6} fill="none" />
  </g>
);

/**
 * The ship cut open: sky/sea are NOT drawn (draw Sea behind and pass `front` for the water in front). `deck` people
 * stand on y=1000, `hold` people on y=1450 (both in ship-local units). flood 0..1 fills the hold, crack 0..1 opens
 * a crack at `crackX` in the hold floor (water spurts above 0.5), sink 0..1 / tilt (deg) take the whole ship down.
 */
export const ShipCutaway: React.FC<{
  t: number;
  tone?: SeaTone;
  deck?: React.ReactNode;
  hold?: React.ReactNode;
  flood?: number;
  crack?: number;
  crackX?: number;
  sink?: number;
  tilt?: number;
  rock?: number;
  /** x of the hanging lantern: keep it away from faces. */
  lanternX?: number;
  id: string;
}> = ({ t, tone = "day", deck, hold, flood = 0, crack = 0, crackX = 760, sink = 0, tilt = 0, rock = 1, lanternX = SHIP.lanternX, id }) => {
  const sw = Math.sin(t / 16) * (9 + tilt * 1.5);
  const fy = SHIP.holdFloor - flood * 400;
  const dark = tone === "night";
  return (
    <g transform={`translate(0 ${sink * 900 + Math.sin(t / 15) * 8 * rock}) rotate(${tilt + Math.sin(t / 22) * 1.6 * rock} 1000 1300)`}>
      <defs>
        <clipPath id={`${id}-hold`}>
          <rect x={SHIP.holdL} y={SHIP.holdTop} width={SHIP.holdR - SHIP.holdL} height={SHIP.holdFloor - SHIP.holdTop} />
        </clipPath>
        <linearGradient id={`${id}-hg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={dark ? "#3a2440" : "#6b3a3e"} />
          <stop offset="1" stopColor={dark ? "#24163a" : C.pinkD} />
        </linearGradient>
        <radialGradient id={`${id}-lamp`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor={C.yelL} stopOpacity={0.75} />
          <stop offset="1" stopColor={C.yel} stopOpacity={0} />
        </radialGradient>
      </defs>
      <Mast t={t} wind={1} tone={tone} />
      {/* rail behind the deck people */}
      <path d="M150 880 L1890 860" stroke={C.ink} strokeWidth={12} />
      {Array.from({ length: 16 }, (_, i) => (
        <path key={i} d={`M${200 + i * 108} 878 L${200 + i * 108} 1000`} stroke={C.ink} strokeWidth={7} />
      ))}
      <g transform="translate(1720 1000)">
        <Barrel x={0} y={0} s={0.8} />
      </g>
      {/* hold interior: back wall with ribs, barrels, sacks */}
      <rect x={SHIP.holdL} y={SHIP.holdTop} width={SHIP.holdR - SHIP.holdL} height={SHIP.holdFloor - SHIP.holdTop} fill={`url(#${id}-hg)`} />
      <g clipPath={`url(#${id}-hold)`}>
        {Array.from({ length: 8 }, (_, i) => (
          <path key={i} d={`M${SHIP.holdL} ${1080 + i * 52} L${SHIP.holdR} ${1086 + i * 52}`} stroke={C.ink} strokeWidth={3} opacity={0.45} />
        ))}
        {Array.from({ length: 8 }, (_, i) => {
          const x = 380 + i * 180;
          return <path key={i} d={`M${x} ${SHIP.holdTop} C${x - 20} 1200 ${x - 10} 1350 ${x + 10} ${SHIP.holdFloor}`} stroke={C.brown} strokeWidth={26} fill="none" />;
        })}
        <Barrel x={1520} y={SHIP.holdFloor} s={0.7} />
        <Barrel x={1630} y={SHIP.holdFloor} s={0.62} />
        <path d="M380 1450 C370 1390 420 1370 470 1380 C520 1370 540 1420 530 1450 Z" fill={C.cream} stroke={C.ink} strokeWidth={5} />
        <path d="M1380 1450 C1376 1400 1420 1384 1460 1392 C1500 1390 1506 1430 1500 1450 Z" fill={C.cream} stroke={C.ink} strokeWidth={5} />
      </g>
      {/* ladder through the hatch */}
      <g>
        <path d={`M${SHIP.hatchX - 50} ${SHIP.holdFloor} L${SHIP.hatchX - 20} ${SHIP.deckY - 20} M${SHIP.hatchX + 40} ${SHIP.holdFloor} L${SHIP.hatchX + 70} ${SHIP.deckY - 20}`} stroke={C.ink} strokeWidth={22} />
        <path d={`M${SHIP.hatchX - 50} ${SHIP.holdFloor} L${SHIP.hatchX - 20} ${SHIP.deckY - 20} M${SHIP.hatchX + 40} ${SHIP.holdFloor} L${SHIP.hatchX + 70} ${SHIP.deckY - 20}`} stroke="#c9963a" strokeWidth={12} />
        {Array.from({ length: 7 }, (_, i) => {
          const y = SHIP.holdFloor - 50 - i * 62;
          const dx = ((SHIP.holdFloor - y) / (SHIP.holdFloor - SHIP.deckY)) * 30;
          return <path key={i} d={`M${SHIP.hatchX - 50 + dx} ${y} L${SHIP.hatchX + 40 + dx} ${y}`} stroke={C.ink} strokeWidth={10} />;
        })}
      </g>
      <g clipPath={`url(#${id}-hold)`}>
        {hold}
        {/* lantern swinging from the ceiling */}
        <g transform={`rotate(${sw} ${lanternX} ${SHIP.holdTop})`}>
          <circle cx={lanternX} cy={SHIP.holdTop + 130} r={300} fill={`url(#${id}-lamp)`} opacity={0.42 + 0.08 * Math.sin(t * 0.9)} />
          <path d={`M${lanternX} ${SHIP.holdTop} L${lanternX} ${SHIP.holdTop + 90}`} stroke={C.ink} strokeWidth={4} />
          <path d={`M${lanternX - 26} ${SHIP.holdTop + 96} L${lanternX + 26} ${SHIP.holdTop + 96} L${lanternX + 20} ${SHIP.holdTop + 160} L${lanternX - 20} ${SHIP.holdTop + 160} Z`} fill={C.yelL} stroke={C.ink} strokeWidth={5} />
          <path d={`M${lanternX - 32} ${SHIP.holdTop + 92} L${lanternX + 32} ${SHIP.holdTop + 92} M${lanternX - 26} ${SHIP.holdTop + 164} L${lanternX + 26} ${SHIP.holdTop + 164}`} stroke={C.ink} strokeWidth={8} />
        </g>
        {/* crack + spurting water */}
        {crack > 0 && (
          <g>
            <path
              d={`M${crackX - 90 * crack} ${SHIP.holdFloor + 4} l30 -8 l24 10 l30 -12 l${12 + 40 * crack} 8 l${20 * crack} -6 l${30 * crack} 10`}
              stroke={C.ink}
              strokeWidth={7}
              fill="none"
            />
            {crack > 0.5 &&
              Array.from({ length: 9 }, (_, k) => {
                const ph = ((t * 0.9 + k * 7) % 22) / 22;
                const a = (k / 8 - 0.5) * 1.2;
                const hgt = 260 * (crack - 0.4);
                return <circle key={k} cx={crackX + Math.sin(a) * 200 * ph} cy={SHIP.holdFloor - Math.sin(Math.PI * ph) * hgt} r={12 - ph * 6} fill={C.blueL} stroke={C.ink} strokeWidth={3} />;
              })}
          </g>
        )}
        {/* water in the hold */}
        {flood > 0 && (
          <g>
            <path d={wave(SHIP.holdL, SHIP.holdR - SHIP.holdL, fy, 10, 220, t / 6, SHIP.holdFloor + 40)} fill={C.blue} opacity={0.82} stroke={C.ink} strokeWidth={5} />
            <path d={wave(SHIP.holdL, SHIP.holdR - SHIP.holdL, fy + 10, 6, 160, -t / 5, fy + 14)} fill="none" stroke={C.cream} strokeWidth={4} opacity={0.8} />
          </g>
        )}
      </g>
      {/* hull with the cut-away hole (evenodd) */}
      <path
        d={`${hullOuter} M${SHIP.holdL} ${SHIP.holdTop} L${SHIP.holdL} ${SHIP.holdFloor + 30} L${SHIP.holdR} ${SHIP.holdFloor + 30} L${SHIP.holdR} ${SHIP.holdTop} Z`}
        fill={C.wallPink}
        fillRule="evenodd"
        stroke={C.ink}
        strokeWidth={9}
      />
      <path d={`M${SHIP.holdL} ${SHIP.holdFloor} L${SHIP.holdR} ${SHIP.holdFloor}`} stroke="#9c6e22" strokeWidth={30} />
      <path d={`M${SHIP.holdL} ${SHIP.holdFloor - 15} L${SHIP.holdR} ${SHIP.holdFloor - 15} M${SHIP.holdL} ${SHIP.holdFloor + 15} L${SHIP.holdR} ${SHIP.holdFloor + 15}`} stroke={C.ink} strokeWidth={5} />
      <path d="M300 1500 C800 1520 1300 1520 1640 1480 L1600 1560 L420 1560 Z" fill={C.pinkD} stroke={C.ink} strokeWidth={6} />
      {/* deck floor with the hatch gap */}
      <path d={`M150 ${SHIP.deckY} L${SHIP.hatchX - 70} ${SHIP.deckY} L${SHIP.hatchX - 70} ${SHIP.holdTop} L150 ${SHIP.holdTop} Z M${SHIP.hatchX + 90} ${SHIP.deckY} L1885 ${SHIP.deckY} L1880 ${SHIP.holdTop} L${SHIP.hatchX + 90} ${SHIP.holdTop} Z`} fill={C.yel} stroke={C.ink} strokeWidth={6} />
      {Array.from({ length: 18 }, (_, i) => (
        <path key={i} d={`M${200 + i * 96} ${SHIP.deckY + 2} L${200 + i * 96} ${SHIP.holdTop - 2}`} stroke={C.ink} strokeWidth={3} opacity={0.6} />
      ))}
      {deck}
    </g>
  );
};

// ---------------------------------------------------------------- inside the hold, one-point perspective
/** Vanishing point and the depth mapping of HoldView (screen units of a 1080x1920 frame). */
export const HOLD_VP = { x: 540, y: 900 };
const HW = 940; // half width at z=1
const HT = 1300; // ceiling height above VP at z=1
const HB = 1400; // floor below VP at z=1
/** Transform for a figure (feet at local y=1000, centre x=500) standing on the hold floor at side offset X, depth z. */
export const holdAt = (X: number, z: number, s = 1.25) => {
  const k = s / z;
  return `translate(${HOLD_VP.x + X / z - 500 * k} ${HOLD_VP.y + HB / z - 1000 * k}) scale(${k})`;
};
const box = (z: number) => ({ l: HOLD_VP.x - HW / z, r: HOLD_VP.x + HW / z, t: HOLD_VP.y - HT / z, b: HOLD_VP.y + HB / z });

/**
 * The hold seen from inside: planks converging to the far wall, curved ribs at several depths, the open hatch in the
 * ceiling with a beam of daylight (and dust) falling to the floor, a hanging lantern, water rising (flood 0..1) and a
 * crack in the floor at (crackXZ) that spurts water. Children are drawn after the room and before the beam.
 */
export const HoldView: React.FC<{
  t: number;
  id: string;
  tone?: "warm" | "night";
  beam?: number;
  hatchZ?: number;
  lantern?: [number, number];
  flood?: number;
  crack?: number;
  crackXZ?: [number, number];
  children?: React.ReactNode;
  front?: React.ReactNode;
}> = ({ t, id, tone = "warm", beam = 1, hatchZ = 2.6, lantern = [-420, 2.2], flood = 0, crack = 0, crackXZ = [120, 1.6], children, front }) => {
  const far = box(7);
  const near = box(0.9);
  const night = tone === "night";
  const wall = night ? "#3a2440" : "#7a3f3a";
  const wallD = night ? "#24163a" : "#5a2a30";
  const floor = night ? "#5a3a3a" : "#a8643e";
  const sw = Math.sin(t / 16) * 8;
  // hatch: an opening in the ceiling between depth hatchZ and hatchZ+0.9
  const h1 = box(hatchZ);
  const h2 = box(hatchZ + 0.9);
  const hx = (b: ReturnType<typeof box>, u: number) => b.l + (b.r - b.l) * u;
  const hatch = `${hx(h1, 0.4)},${h1.t} ${hx(h1, 0.62)},${h1.t} ${hx(h2, 0.62)},${h2.t} ${hx(h2, 0.4)},${h2.t}`;
  const f1 = box(hatchZ - 0.2);
  const f2 = box(hatchZ + 1.1);
  const spot = `${hx(f1, 0.36)},${f1.b} ${hx(f1, 0.66)},${f1.b} ${hx(f2, 0.66)},${f2.b} ${hx(f2, 0.36)},${f2.b}`;
  const [lx, lz] = lantern;
  const lb = box(lz);
  const lX = HOLD_VP.x + lx / lz;
  const lS = 1 / lz;
  const fy = near.b - flood * (near.b - far.t) * 0.55;
  const [cX, cZ] = crackXZ;
  const cx = HOLD_VP.x + cX / cZ;
  const cy = HOLD_VP.y + HB / cZ;
  const cs = 1 / cZ;
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-beam`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff6d0" stopOpacity={0.75 * beam} />
          <stop offset="1" stopColor={C.yel} stopOpacity={0.12 * beam} />
        </linearGradient>
        <radialGradient id={`${id}-lamp`}>
          <stop offset="0" stopColor={C.yelL} stopOpacity={0.7} />
          <stop offset="1" stopColor={C.yel} stopOpacity={0} />
        </radialGradient>
        <linearGradient id={`${id}-side`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#000" stopOpacity={0.55} />
          <stop offset="1" stopColor="#000" stopOpacity={0} />
        </linearGradient>
      </defs>
      {/* walls, ceiling, floor */}
      <rect x={-800} y={-800} width={2680} height={3520} fill={wallD} />
      <polygon points={`${near.l},${near.t} ${far.l},${far.t} ${far.l},${far.b} ${near.l},${near.b}`} fill={wall} stroke={C.ink} strokeWidth={6} />
      <polygon points={`${near.r},${near.t} ${far.r},${far.t} ${far.r},${far.b} ${near.r},${near.b}`} fill={wall} stroke={C.ink} strokeWidth={6} />
      <polygon points={`${near.l},${near.t} ${near.r},${near.t} ${far.r},${far.t} ${far.l},${far.t}`} fill={wallD} stroke={C.ink} strokeWidth={6} />
      <polygon points={`${near.l},${near.b} ${near.r},${near.b} ${far.r},${far.b} ${far.l},${far.b}`} fill={floor} stroke={C.ink} strokeWidth={6} />
      <rect x={far.l} y={far.t} width={far.r - far.l} height={far.b - far.t} fill={night ? "#1a1030" : "#4a2228"} stroke={C.ink} strokeWidth={6} />
      {/* plank lines converging */}
      {Array.from({ length: 15 }, (_, i) => {
        const u = (i + 0.5) / 15;
        return (
          <g key={i} stroke={C.ink} strokeWidth={3} opacity={0.5}>
            <line x1={near.l + (near.r - near.l) * u} y1={near.b} x2={far.l + (far.r - far.l) * u} y2={far.b} />
            <line x1={near.l} y1={near.t + (near.b - near.t) * u} x2={far.l} y2={far.t + (far.b - far.t) * u} />
            <line x1={near.r} y1={near.t + (near.b - near.t) * u} x2={far.r} y2={far.t + (far.b - far.t) * u} />
          </g>
        );
      })}
      {/* floor cross joints */}
      {[1.2, 1.6, 2.1, 2.8, 3.8, 5.2].map((z, i) => {
        const b = box(z);
        return <line key={i} x1={b.l} y1={b.b} x2={b.r} y2={b.b} stroke={C.ink} strokeWidth={4 / Math.sqrt(z)} opacity={0.45} />;
      })}
      {/* ribs: brown arches at several depths */}
      {[1.15, 1.7, 2.5, 3.6, 5.2].map((z, i) => {
        const b = box(z);
        const w = 70 / z;
        return (
          <path
            key={i}
            d={`M${b.l + w / 2} ${b.b} L${b.l + w / 2} ${b.t + 120 / z} Q${b.l + w / 2} ${b.t + w / 2} ${b.l + 140 / z} ${b.t + w / 2} L${b.r - 140 / z} ${b.t + w / 2} Q${b.r - w / 2} ${b.t + w / 2} ${b.r - w / 2} ${b.t + 120 / z} L${b.r - w / 2} ${b.b}`}
            stroke={C.ink}
            strokeWidth={w + 10 / z}
            fill="none"
          />
        );
      })}
      {[1.15, 1.7, 2.5, 3.6, 5.2].map((z, i) => {
        const b = box(z);
        const w = 70 / z;
        return (
          <path
            key={i}
            d={`M${b.l + w / 2} ${b.b} L${b.l + w / 2} ${b.t + 120 / z} Q${b.l + w / 2} ${b.t + w / 2} ${b.l + 140 / z} ${b.t + w / 2} L${b.r - 140 / z} ${b.t + w / 2} Q${b.r - w / 2} ${b.t + w / 2} ${b.r - w / 2} ${b.t + 120 / z} L${b.r - w / 2} ${b.b}`}
            stroke={night ? "#4a2f2a" : C.brown}
            strokeWidth={w}
            fill="none"
          />
        );
      })}
      {/* side shading */}
      <polygon points={`${near.l},${near.t} ${far.l},${far.t} ${far.l},${far.b} ${near.l},${near.b}`} fill={`url(#${id}-side)`} />
      {/* barrels and sacks along the walls */}
      {[
        [-640, 2.2],
        [-560, 3.4],
        [650, 3.0],
      ].map(([X, z], i) => (
        <g key={i} transform={holdAt(X, z, 1.25)}>
          <Barrel x={500} y={1000} s={1.6} />
        </g>
      ))}
      <g transform={holdAt(620, 1.9, 1.25)}>
        <path d="M330 1000 C320 880 400 840 480 860 C560 840 620 900 610 1000 Z" fill={C.cream} stroke={C.ink} strokeWidth={8} />
        <path d="M400 880 C430 920 440 960 430 1000" stroke={C.ink} strokeWidth={4} fill="none" />
      </g>
      {/* hatch in the ceiling */}
      <polygon points={hatch} fill={night ? C.blueD : "#fff3c4"} stroke={C.ink} strokeWidth={6} />
      {/* crack + water */}
      {crack > 0 && (
        <g transform={`translate(${cx} ${cy}) scale(${cs})`}>
          <path d={`M${-260 * crack} 0 l70 -14 l50 18 l60 -20 l${40 + 120 * crack} 14 l${60 * crack} -10 l${70 * crack} 16`} stroke={C.ink} strokeWidth={12} fill="none" />
          {crack > 0.45 &&
            Array.from({ length: 14 }, (_, k) => {
              const ph = ((t * 0.9 + k * 5) % 24) / 24;
              const a = (k / 13 - 0.5) * 1.3;
              const hgt = 700 * (crack - 0.35);
              return <circle key={k} cx={Math.sin(a) * 420 * ph} cy={-Math.sin(Math.PI * ph) * hgt} r={26 - ph * 12} fill={C.blueL} stroke={C.ink} strokeWidth={5} />;
            })}
          {crack > 0.45 && <ellipse cx={0} cy={6} rx={260 * crack} ry={40 * crack} fill={C.blue} opacity={0.75} stroke={C.ink} strokeWidth={5} />}
        </g>
      )}
      {children}
      {/* water rising */}
      {flood > 0 && (
        <g>
          <path d={wave(-800, 2680, fy, 14, 260, t / 6, 2800)} fill={C.blue} opacity={0.8} stroke={C.ink} strokeWidth={6} />
          <path d={wave(-800, 2680, fy + 18, 8, 180, -t / 5, fy + 22)} fill="none" stroke={C.cream} strokeWidth={5} opacity={0.8} />
        </g>
      )}
      {/* lantern */}
      <g transform={`rotate(${sw} ${lX} ${lb.t})`}>
        <circle cx={lX} cy={lb.t + 300 * lS} r={900 * lS} fill={`url(#${id}-lamp)`} opacity={0.6 + 0.1 * Math.sin(t * 0.9)} />
        <line x1={lX} y1={lb.t} x2={lX} y2={lb.t + 220 * lS} stroke={C.ink} strokeWidth={8 * lS} />
        <path d={`M${lX - 70 * lS} ${lb.t + 230 * lS} L${lX + 70 * lS} ${lb.t + 230 * lS} L${lX + 55 * lS} ${lb.t + 400 * lS} L${lX - 55 * lS} ${lb.t + 400 * lS} Z`} fill={C.yelL} stroke={C.ink} strokeWidth={12 * lS} />
        <path d={`M${lX - 90 * lS} ${lb.t + 222 * lS} L${lX + 90 * lS} ${lb.t + 222 * lS} M${lX - 70 * lS} ${lb.t + 410 * lS} L${lX + 70 * lS} ${lb.t + 410 * lS}`} stroke={C.ink} strokeWidth={22 * lS} />
      </g>
      {/* beam of daylight from the hatch, with dust */}
      {beam > 0 && (
        <g style={{ mixBlendMode: "screen" }}>
          <polygon points={`${hx(h1, 0.4)},${h1.t} ${hx(h1, 0.62)},${h1.t} ${hx(f1, 0.66)},${f1.b} ${hx(f2, 0.66)},${f2.b} ${hx(f2, 0.36)},${f2.b} ${hx(h2, 0.4)},${h2.t}`} fill={`url(#${id}-beam)`} />
          <polygon points={spot} fill="#fff3c4" opacity={0.28 * beam} />
          {Array.from({ length: 26 }, (_, i) => {
            const u = ((i * 0.137 + t * (0.004 + (i % 5) * 0.001)) % 1 + 1) % 1;
            const b = box(hatchZ + 0.45);
            const x = hx(b, 0.42 + rnd(i) * 0.2) + Math.sin(t / 20 + i) * 20;
            const y = b.t + (b.b - b.t) * u;
            return <circle key={i} cx={x} cy={y} r={2 + (i % 4) * 1.5} fill="#fff6d0" opacity={0.5 * beam} />;
          })}
        </g>
      )}
      {front}
    </g>
  );
};
