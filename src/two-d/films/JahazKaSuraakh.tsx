// Jahaz Ka Suraakh (Sahih al-Bukhari 2493, 2686): ink + 3 colour style (library/Ink.tsx + library/InkSea.tsx).
// Mystery and replay: frame 0 = a man chopping the floor of a dark hold; in s7 the same shot plays again and the camera
// pulls out to the whole ship going down ("if"). Transition object: the water bucket. Nominal frames = the Urdu voice
// (lines start at +9 in each scene; `beats` anchor line 2). Every scene = shots joined by smooth dissolves; inside a
// shot the camera pans between people (never a hard cut).
// Islamic rules: a parable told by the Prophet ﷺ: he is only named in the narration, never shown in any form. All
// people on the boat are ordinary, unnamed. Nobody is hurt: the man is stopped by a hand on his arm.

import React from "react";
import { AbsoluteFill } from "remotion";
import { tr, type FilmVisuals, type SceneVisual } from "../film/types";
import { ARMS, type ArmPose, Axe, C, cam, FOLK, Glow, HandTop, InkFace, InkGrain, InkShots, io, k01, ManBack, ManFull, ManSide, Moon, type Mood, outE, rnd, Stars, type FullMood, type InkShot, type ManLook } from "../library/Ink";
import { HoldView, holdAt, Pot, Sea, SHIP, ShipCutaway, ShipSide, type SeaTone } from "../library/InkSea";

// ---------------------------------------------------------------- people
const HERO: ManLook = { tunic: C.teal, tunicD: C.tealD, head: C.yel, headL: C.yelL, skin: C.pink, beard: C.brown, sash: C.cream };
const LOW2: ManLook = { tunic: C.blueD, tunicD: C.night, head: C.cream, headL: "#fff", skin: "#e8907a", beard: C.ink, sash: C.yel };
const [UP1, , UP2, UP3] = FOLK;
const UP4 = FOLK[1];

const at = (x: number, feet: number, s: number) => `translate(${x - 500 * s} ${feet - 1000 * s}) scale(${s})`;
const flip = (x: number, feet: number, s: number) => `translate(${x + 500 * s} ${feet - 1000 * s}) scale(${-s} ${s})`;
const blink = (t: number, a: number, b = a + 70) => ((t > a && t < a + 4) || (t > b && t < b + 4) ? 0.1 : 1);
const talk = (t: number, from: number, to: number) => (t >= from && t < to ? 0.3 + 0.45 * Math.abs(Math.sin(t * 0.8)) : 0);
const lerpArm = (a: ArmPose, b: ArmPose, p: number): ArmPose => ({ sh: a.sh + (b.sh - a.sh) * p, el: a.el + (b.el - a.el) * p, open: (a.open ?? 0.6) + ((b.open ?? 0.6) - (a.open ?? 0.6)) * p });
const mood = (m: Partial<FullMood>): FullMood => ({ eye: 0.85, brow: 0, mouth: 0, ...m });

/** Chop cycle (period 24): raise for 16 frames, strike in 4, rest 4. Hits at t = 10, 34, 58, 82, … */
const chop = (t: number) => {
  const p = (((t + 10) % 24) + 24) % 24;
  const r = p < 16 ? 0.29 + 1.11 * io(p / 16) : p < 20 ? 1.4 - 1.11 * io((p - 16) / 4) : 0.29;
  return { r, hit: p >= 19 && p < 23 };
};

/** Camera that eases through keyframes (x, y, zoom) over `dur` frames each; returns [x, y, z, speed]. */
const path = (t: number, keys: { at: number; x: number; y: number; z: number }[], dur = 14) => {
  const val = (u: number) => {
    let { x, y, z } = keys[0];
    for (let i = 1; i < keys.length; i++) {
      const p = io((u - keys[i].at) / dur);
      x += (keys[i].x - x) * p;
      y += (keys[i].y - y) * p;
      z += (keys[i].z - z) * p;
    }
    return [x, y, z] as const;
  };
  const [x, y, z] = val(t);
  const [x2, y2] = val(t + 0.5);
  const [x1, y1] = val(t - 0.5);
  return [x, y, z, Math.hypot(x2 - x1, y2 - y1) * z] as const;
};
const MoveBlur: React.FC<{ id: string; v: number; children: React.ReactNode }> = ({ id, v, children }) => (
  <g>
    <filter id={id} x="-10%" y="-10%" width="120%" height="120%">
      <feGaussianBlur stdDeviation={`${Math.min(9, v * 0.12)}`} />
    </filter>
    <g filter={v > 2 ? `url(#${id})` : undefined}>{children}</g>
  </g>
);

// ---------------------------------------------------------------- the world around the ship
const SKY: Record<SeaTone, [string, string]> = { day: [C.sky, C.blueL], night: ["#0d1446", C.blueD], gold: ["#f4a35a", C.yelL] };
const World: React.FC<{ t: number; tone: SeaTone; id: string; rough?: number; children: React.ReactNode; front?: boolean }> = ({ t, tone, id, rough = 1, children, front = true }) => (
  <g>
    <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stopColor={SKY[tone][0]} />
      <stop offset="1" stopColor={SKY[tone][1]} />
    </linearGradient>
    <rect x={-2500} y={-3000} width={7000} height={4600} fill={`url(#${id}-sky)`} />
    {tone === "night" && (
      <g>
        <g transform="translate(-600 -1600) scale(2.4)">
          <Stars t={t} n={60} h={900} />
        </g>
        <Moon x={1650} y={-300} r={110} />
      </g>
    )}
    {tone === "gold" && (
      <g>
        <Glow id={`${id}-sun`} cx={1500} cy={1250} r={1200} color="#fff3c4" o={0.85} />
        <circle cx={1500} cy={1300} r={170} fill={C.yelL} stroke={C.ink} strokeWidth={6} />
      </g>
    )}
    {tone === "day" &&
      [0, 1, 2].map((k) => (
        <path key={k} d={`M${-300 + k * 900 + ((t * 0.6) % 200)} ${-700 + k * 260} q80 -70 170 -20 q60 -60 140 0 q70 -10 80 50 Z`} fill={C.cream} stroke={C.ink} strokeWidth={6} opacity={0.9} />
      ))}
    <Sea t={t} y={1330} tone={tone} bands={3} h={70} rough={rough} />
    {children}
    {front && <Sea t={t + 40} y={1490} tone={tone} bands={3} h={120} rough={rough} />}
  </g>
);

const Gulls: React.FC<{ t: number; n?: number; y?: number }> = ({ t, n = 4, y = 300 }) => (
  <g>
    {Array.from({ length: n }, (_, i) => {
      const x = ((rnd(i) * 1400 + t * (2 + i * 0.4)) % 1600) - 200;
      const yy = y + rnd(i + 7) * 300 + Math.sin(t / 9 + i) * 20;
      const w = Math.sin(t / 3 + i * 2) * 18;
      return <path key={i} d={`M${x - 34} ${yy - w} Q${x - 14} ${yy - 14} ${x} ${yy} Q${x + 14} ${yy - 14} ${x + 34} ${yy - w}`} stroke={C.ink} strokeWidth={6} fill="none" strokeLinecap="round" />;
    })}
  </g>
);

/** Wood chips that fly from the axe on a hit. */
const Chips: React.FC<{ t: number; x: number; y: number }> = ({ t, x, y }) => {
  const p = ((((t + 10) % 24) + 24) % 24 - 20) / 6;
  if (p < 0 || p > 1) return null;
  return (
    <g opacity={1 - p}>
      {Array.from({ length: 7 }, (_, k) => {
        const a = -Math.PI * (0.15 + 0.7 * rnd(k + Math.floor(t / 24) * 9));
        const d = 40 + 90 * p * (0.6 + rnd(k) * 0.6);
        return <rect key={k} x={x + Math.cos(a) * d} y={y + Math.sin(a) * d + 60 * p * p} width={12} height={6} fill={C.yel} stroke={C.ink} strokeWidth={2} transform={`rotate(${k * 40 + t * 20} ${x + Math.cos(a) * d} ${y + Math.sin(a) * d})`} />;
      })}
    </g>
  );
};

/** The hero kneeling, chopping the hold floor (hit point ≈ x + 205). */
const Chopper: React.FC<{ t: number; x?: number; stop?: boolean }> = ({ t, x = 640, stop }) => {
  const { r } = chop(t);
  return (
    <g>
      <g transform={at(x, SHIP.holdFloor, 0.42)}>
        <ManSide t={t} look={HERO} walk={0} fall={0.4} reach={stop ? 0.35 : r} hold="axe" />
      </g>
      {!stop && <Chips t={t} x={x + 205} y={SHIP.holdFloor - 10} />}
    </g>
  );
};

// ---------------------------------------------------------------- shots
/** The whole ship on a bright sea, gulls. */
const shipWideShot = (t: number, len: number) => {
  const p = io(t / len);
  return (
    <g transform={cam(560 + 60 * p, 1120, 1.0 + 0.06 * p, t, 1.5)}>
      <linearGradient id="sw-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={C.sky} />
        <stop offset="1" stopColor={C.blueL} />
      </linearGradient>
      <rect x={-600} y={-600} width={2400} height={2400} fill="url(#sw-sky)" />
      {[0, 1].map((k) => (
        <path key={k} d={`M${80 + k * 600 + t * 0.5} ${420 + k * 140} q60 -50 130 -14 q50 -46 110 0 q50 -6 60 40 Z`} fill={C.cream} stroke={C.ink} strokeWidth={6} />
      ))}
      <Sea t={t} y={1360} tone="day" bands={2} h={60} x0={-600} w={2400} />
      <g transform="translate(60 760) scale(0.48)">
        <ShipSide t={t} people={7} />
      </g>
      <Sea t={t + 30} y={1440} tone="day" bands={4} h={110} x0={-600} w={2400} />
      <Gulls t={t} n={5} y={420} />
    </g>
  );
};

/** Lots drawn on the deck (sticks from a pot), then the camera tilts down: the others are in the hold. */
const lotsShot = (t: number, _len: number) => {
  const [x, y, z, v] = path(t, [
    { at: 0, x: 1050, y: 800, z: 1.45 },
    { at: 16, x: 950, y: 1240, z: 1.5 },
  ], 22);
  const drawn = 1;
  const show = io(k01(t, 0, 10));
  const stick = (sx: number, sy: number, long: boolean) => (
    <path d={`M${sx} ${sy} L${sx + 6} ${sy - (long ? 90 : 40)}`} stroke={C.yel} strokeWidth={9} strokeLinecap="round" opacity={show} />
  );
  return (
    <g transform={cam(x, y, z, t, 1.5)}>
      <MoveBlur id="lt-b" v={v}>
        <World t={t} tone="day" id="lt">
          <ShipCutaway
            t={t}
            id="lt-s"
          lanternX={840}
            deck={
              <g>
                <g transform="translate(0 0)">
                  <rect x={950} y={930} width={120} height={70} fill={C.pinkD} stroke={C.ink} strokeWidth={5} />
                  <Pot x={1010} y={930} s={0.7} sticks={Math.round(4 - 3 * drawn)} />
                </g>
                <g transform={at(800, 1000, 0.3)}>
                  <ManFull t={t} kind="folk" look={UP1} mood={mood({ turn: 0.5, lookX: 1, eye: 0.85 * blink(t, 20) })} r={lerpArm(ARMS.point, ARMS.raise, show)} l={ARMS.down} />
                </g>
                <g transform={at(1230, 1000, 0.3)}>
                  <ManFull t={t + 9} kind="folk" look={UP2} mood={mood({ turn: -0.5, lookX: -1, smile: show })} l={lerpArm(ARMS.point, ARMS.raise, show)} r={ARMS.down} />
                </g>
                <g transform={at(1420, 1000, 0.3)}>
                  <ManFull t={t + 17} kind="folk" look={UP3} mood={mood({ turn: -0.6, lookX: -1, smile: show * 0.6 })} l={lerpArm(ARMS.ask, ARMS.raise, show)} r={ARMS.down} />
                </g>
                {stick(845, 800, true)}
                {stick(1185, 800, true)}
                {stick(1375, 800, true)}
              </g>
            }
            hold={
              <g>
                <g transform={at(700, SHIP.holdFloor, 0.36)}>
                  <ManFull t={t} kind="folk" look={HERO} mood={mood({ turn: 0.3, lookY: -0.8, brow: 0.3 })} r={ARMS.ask} />
                </g>
                <g transform={at(980, SHIP.holdFloor, 0.36)}>
                  <ManFull t={t + 5} kind="folk" look={LOW2} mood={mood({ turn: -0.3, lookY: -0.6, brow: 0.2 })} l={ARMS.ask} />
                </g>
                <path d="M826 1240 L830 1200" stroke={C.yel} strokeWidth={9} strokeLinecap="round" />
                <path d="M854 1240 L856 1205" stroke={C.yel} strokeWidth={9} strokeLinecap="round" />
              </g>
            }
          />
        </World>
      </MoveBlur>
    </g>
  );
};

/** He climbs the ladder with the empty bucket and squeezes past the people on the deck, who frown. */
const climbShot = (t: number, len: number) => {
  const c = io(k01(t, 0, 42));
  const w = k01(t, 46, len);
  const [x, y, z, v] = path(t, [
    { at: 0, x: 1250, y: 1180, z: 1.75 },
    { at: 34, x: 1420, y: 860, z: 1.7 },
  ], 24);
  const hx = 1330 + 330 * w;
  const annoyed = io(k01(t, 50, 66));
  return (
    <g transform={cam(x, y, z, t, 1.5)}>
      <MoveBlur id="cl-b" v={v}>
        <World t={t} tone="day" id="cl">
          <ShipCutaway
            t={t}
            id="cl-s"
            deck={
              <g>
                <g transform={at(1450, 1000, 0.3)}>
                  <ManFull t={t} kind="folk" look={UP1} mood={mood({ brow: -0.7 * annoyed, turn: -0.3 + 0.8 * w, lookX: -1 + 2 * w, mouth: talk(t, 80, 110) * 0.6 })} l={annoyed > 0.5 ? ARMS.chest : ARMS.down} r={annoyed > 0.5 ? ARMS.chest : ARMS.down} />
                </g>
                <g transform={at(1590, 1000, 0.3)}>
                  <ManFull t={t + 7} kind="folk" look={UP2} mood={mood({ brow: -0.8 * annoyed, turn: annoyed > 0.5 ? Math.sin((t - 66) / 3) * 0.6 : -0.4, lookX: -1 })} l={annoyed > 0.5 ? ARMS.ask : ARMS.down} />
                </g>
                {t < 44 ? (
                  <g transform={at(1260 + 40 * c, 1440 - 440 * c, 0.34)}>
                    <ManBack t={t * 1.6} look={HERO} walk={1} />
                  </g>
                ) : (
                  <g transform={at(hx, 1000, 0.34)}>
                    <ManSide t={t * 1.4} look={HERO} walk={1} hold="bucket-empty" />
                  </g>
                )}
              </g>
            }
          />
        </World>
      </MoveBlur>
    </g>
  );
};

/** The replay: the hook shot again, then the camera pulls out: the whole ship, the people above frozen… and "if
 * they leave him" the hold fills and the ship goes down (shown faded, as an "if"). */
const replayShot = (t: number, _len: number) => {
  const [x, y, z, v] = path(t, [
    { at: 0, x: 730, y: 1260, z: 1.8 },
    { at: 8, x: 1000, y: 1000, z: 0.55 },
  ], 36);
  const flood = io(k01(t, 22, 80));
  const sink = io(k01(t, 45, 113));
  const ghost = io(k01(t, 6, 24));
  const stop = flood > 0.45;
  return (
    <g transform={cam(x, y, z, t, 2)}>
      <filter id="rp-g">
        <feColorMatrix type="saturate" values={`${1 - 0.65 * ghost}`} />
      </filter>
      <g filter={ghost > 0.01 ? "url(#rp-g)" : undefined}>
        <MoveBlur id="rp-b" v={v * 0.4}>
          <World t={t} tone="night" id="rp" rough={1 + 0.8 * ghost}>
            <ShipCutaway
              t={t}
              id="rp-s"
          lanternX={1010}
              tone="night"
              crack={Math.min(1, 0.6 + t / 100)}
              crackX={845}
              flood={flood}
              sink={sink * 0.7}
              tilt={-9 * sink}
              rock={1 + ghost}
              deck={
                <g>
                  {[
                    [1120, UP1, 0.3],
                    [1440, UP2, -0.3],
                    [1600, UP3, -0.5],
                  ].map(([px, lk, tn], i) => (
                    <g key={i} transform={at(px as number, 1000, 0.32)}>
                      <ManFull t={t + i * 5} kind="folk" look={lk as ManLook} mood={mood({ turn: tn as number, lookY: 1, brow: 0.6 + 0.4 * ghost, mouth: 0.4 * ghost })} l={ghost > 0.5 ? ARMS.raise : ARMS.down} r={ghost > 0.5 ? ARMS.raise : ARMS.down} />
                    </g>
                  ))}
                </g>
              }
              hold={<Chopper t={t} stop={stop} />}
            />
          </World>
        </MoveBlur>
      </g>
      <rect x={-3000} y={-3000} width={8000} height={8000} fill={C.night} opacity={0.3 * ghost} />
    </g>
  );
};

/** Sunrise: the ship sails on, everyone on deck. */
const sunriseShot = (t: number, len: number) => {
  const p = io(t / len);
  return (
    <g transform={cam(600, 1160 - 60 * p, 1.05 + 0.05 * p, t, 1.5)}>
      <linearGradient id="sr-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f08a6a" />
        <stop offset="1" stopColor={C.yelL} />
      </linearGradient>
      <rect x={-600} y={-600} width={2400} height={2400} fill="url(#sr-sky)" />
      <Glow id="sr-sun" cx={900} cy={1340} r={900} color="#fff3c4" o={0.9} />
      <circle cx={900} cy={1360} r={140 + 10 * p} fill={C.yelL} stroke={C.ink} strokeWidth={6} />
      <Sea t={t} y={1360} tone="gold" bands={2} h={60} x0={-600} w={2400} />
      <g transform={`translate(${-40 + 40 * p} 770) scale(0.48)`}>
        <ShipSide t={t} people={9} tone="gold" />
      </g>
      <Sea t={t + 30} y={1440} tone="gold" bands={4} h={110} x0={-600} w={2400} />
      <Gulls t={t} n={4} y={480} />
    </g>
  );
};

/** On the deck together: the man from above hands him a full bucket; the camera pans along the four of them. */
const togetherShot = (t: number, _len: number) => {
  const [x, y, z, v] = path(t, [
    { at: 0, x: 760, y: 830, z: 2.0 },
    { at: 14, x: 1180, y: 830, z: 2.1 },
  ], 50);
  const give = io(k01(t, 40, 70));
  return (
    <g transform={cam(x, y, z, t, 1.5)}>
      <MoveBlur id="tg-b" v={v}>
        <World t={t} tone="gold" id="tg">
          <ShipCutaway
            t={t}
            id="tg-s"
            tone="gold"
            rock={0.6}
            deck={
              <g>
                <g transform={at(700, 1000, 0.34)}>
                  <ManFull t={t} kind="folk" look={LOW2} mood={mood({ smile: 0.8, turn: 0.4, lookX: 1 })} l={ARMS.chest} />
                </g>
                <g transform={at(880, 1000, 0.34)}>
                  <ManFull t={t + 5} kind="folk" look={UP2} mood={mood({ smile: 0.7, turn: 0.3, lookX: 0.6 })} r={ARMS.ask} />
                </g>
                <g transform={at(1100, 1000, 0.34)}>
                  <ManFull t={t + 9} kind="folk" look={HERO} mood={mood({ smile: 0.4 + 0.5 * give, turn: 0.5, lookX: 1, eye: 0.85 * blink(t, 30) })} r={lerpArm(ARMS.down, ARMS.ask, give)} holdR={give > 0.95 ? "bucket" : undefined} />
                </g>
                <g transform={flip(1320, 1000, 0.34)}>
                  <ManFull t={t + 2} kind="folk" look={UP1} mood={mood({ smile: 0.8, turn: 0.5, lookX: 1 })} r={lerpArm(ARMS.ask, ARMS.point, give)} holdR={give <= 0.95 ? "bucket" : undefined} />
                </g>
              </g>
            }
          />
        </World>
      </MoveBlur>
    </g>
  );
};

/** End: he stands on the deck in warm light holding the full bucket. Held for the question and the end line. */
const heroEndShot = (t: number, len: number) => {
  const p = outE(k01(t, 0, 90));
  return (
    <g transform={cam(1100, 860 - 40 * p, 1.9 + 0.5 * p, t, 1)}>
      <World t={t} tone="gold" id="he">
        <ShipCutaway
          t={t}
          id="he-s"
          tone="gold"
          rock={0.4}
          deck={
            <g transform={at(1100, 1000, 0.34)}>
              <ManFull t={t} kind="folk" look={HERO} mood={mood({ smile: 0.6, eye: 0.85 * blink(t, 40, 120), brow: 0.3, lookY: -0.2 })} r={ARMS.down} l={ARMS.down} holdR="bucket" />
            </g>
          }
        />
      </World>
      <Glow id="he-w" cx={1100} cy={760} r={420} color={C.yelL} o={0.3 + 0.1 * Math.sin(t / 20) * io(k01(t, 0, len))} />
    </g>
  );
};


// ---------------------------------------------------------------- new angles: macro inserts, hold in depth, faces, hatch from below
const Blur: React.FC<{ id: string; r: number; children: React.ReactNode }> = ({ id, r, children }) => (
  <g>
    <filter id={id} x="-10%" y="-10%" width="120%" height="120%">
      <feGaussianBlur stdDeviation={r} />
    </filter>
    <g filter={`url(#${id})`}>{children}</g>
  </g>
);

/** Floor planks seen from 40 cm: grain, knots, nails, a crack (0..1) that spurts water, lantern light. */
const Planks: React.FC<{ t: number; crack: number; night?: boolean; pool?: number }> = ({ t, crack, night, pool = 0 }) => (
  <g>
    <rect x={-600} y={-600} width={2280} height={3120} fill={night ? "#6a4030" : "#a8643e"} />
    {Array.from({ length: 12 }, (_, i) => {
      const y = -300 + i * 230;
      return (
        <g key={i}>
          <rect x={-600} y={y} width={2280} height={222} fill={i % 2 ? (night ? "#7a4a36" : "#b87048") : night ? "#6a4030" : "#a8643e"} stroke={C.ink} strokeWidth={8} />
          {Array.from({ length: 6 }, (_, k) => (
            <path key={k} d={`M-600 ${y + 30 + k * 32} C${-100 + rnd(i * 9 + k) * 300} ${y + 20 + k * 32 + rnd(k + i) * 30} ${600 + rnd(i + k * 3) * 300} ${y + 45 + k * 30} 1680 ${y + 28 + k * 33}`} stroke={C.ink} strokeWidth={2.5} opacity={0.35} fill="none" />
          ))}
          <ellipse cx={100 + rnd(i * 7) * 900} cy={y + 110} rx={38} ry={18} fill="none" stroke={C.ink} strokeWidth={4} opacity={0.5} />
          <circle cx={60 + (i % 3) * 420} cy={y + 30} r={10} fill="#4a4a6a" stroke={C.ink} strokeWidth={3} />
          <circle cx={980 - (i % 2) * 380} cy={y + 190} r={10} fill="#4a4a6a" stroke={C.ink} strokeWidth={3} />
        </g>
      );
    })}
    {crack > 0 && (
      <g>
        <path d={`M${540 - 420 * crack} 1010 l90 -26 l60 34 l80 -40 l${60 + 140 * crack} 30 l${70 * crack} -18 l${90 * crack} 22`} stroke={C.ink} strokeWidth={14} fill="none" />
        <path d={`M560 1000 l-30 ${-120 * crack} M640 1010 l40 ${110 * crack}`} stroke={C.ink} strokeWidth={7} fill="none" />
        {crack > 0.45 && (
          <g>
            <ellipse cx={560} cy={1010} rx={200 + 500 * pool} ry={50 + 120 * pool} fill={C.blue} opacity={0.75} stroke={C.ink} strokeWidth={6} />
            {Array.from({ length: 18 }, (_, k) => {
              const ph = ((t * 0.8 + k * 4.3) % 22) / 22;
              const a = (k / 17 - 0.5) * 1.4;
              const hgt = 900 * (crack - 0.35);
              return <circle key={k} cx={560 + Math.sin(a) * 520 * ph} cy={1010 - Math.sin(Math.PI * ph) * hgt} r={30 - ph * 14} fill={C.blueL} stroke={C.ink} strokeWidth={5} />;
            })}
          </g>
        )}
      </g>
    )}
    <Glow id={`pk-l-${night ? "n" : "d"}`} cx={200} cy={300} r={1100} color={C.yel} o={night ? 0.45 : 0.35} />
  </g>
);

/** Hook: macro of the axe biting the floor planks, chips flying, the crack growing. The axe swings about the hands
 * (off frame, top right) and its blade lands on the crack at (560, 980). */
const insertAxeShot = (t: number, len: number) => {
  const p = io(t / len);
  const { r, hit } = chop(t);
  const ang = -22 * clamp((r - 0.29) / 1.11);
  const P = [1300, -260];
  const H = [560, 960];
  const L = Math.hypot(H[0] - P[0], H[1] - P[1]);
  const base = (Math.atan2(H[1] - P[1], H[0] - P[0]) * 180) / Math.PI;
  return (
    <g transform={cam(600, 900, 1.05 + 0.12 * p, t, hit ? 14 : 2, hit ? 1.2 : 0)}>
      <Planks t={t} crack={0.25 + 0.35 * p} night />
      <InkShadowAxe ang={ang + base} P={P} L={L} />
      <g transform={`translate(${P[0]} ${P[1]}) rotate(${ang + base})`}>
        <rect x={0} y={-26} width={L - 60} height={52} rx={20} fill="#8a5a3a" stroke={C.ink} strokeWidth={9} />
        <path d={`M40 -8 L${L - 80} -10 M60 12 L${L - 100} 10`} stroke="#5a3a2c" strokeWidth={5} />
        <g transform={`translate(${L - 40} 0)`}>
          <rect x={-60} y={-70} width={90} height={140} rx={12} fill="#4a4a6a" stroke={C.ink} strokeWidth={9} />
          <path d="M20 -60 L110 -110 C160 -60 160 60 110 110 L20 60 Z" transform="rotate(90 20 0)" fill={C.moon} stroke={C.ink} strokeWidth={10} />
        </g>
      </g>
      {hit && (
        <g>
          {Array.from({ length: 12 }, (_, k) => {
            const a = -Math.PI * (0.1 + 0.8 * rnd(k + Math.floor(t / 24) * 13));
            const d = 80 + 220 * rnd(k + 3);
            return <rect key={k} x={560 + Math.cos(a) * d} y={980 + Math.sin(a) * d} width={34} height={14} fill={C.yel} stroke={C.ink} strokeWidth={3} transform={`rotate(${k * 37} ${560 + Math.cos(a) * d} ${980 + Math.sin(a) * d})`} />;
          })}
        </g>
      )}
    </g>
  );
};
/** Soft shadow of the axe on the planks (offset down-left), so it sits in the light of the lantern. */
const InkShadowAxe: React.FC<{ ang: number; P: number[]; L: number }> = ({ ang, P, L }) => (
  <g transform={`translate(${P[0] - 60} ${P[1] + 90}) rotate(${ang})`} opacity={0.35}>
    <rect x={0} y={-30} width={L} height={60} rx={20} fill="#1b1020" />
  </g>
);
const clamp = (v: number) => Math.max(0, Math.min(1, v));

/** The hold in depth: he kneels in the beam of light from the hatch and chops; the lantern swings. */
const holdChopShot = (t: number, len: number) => {
  const p = io(t / len);
  return (
    <g transform={cam(540, 1080, 1.05 + 0.15 * p, t, chop(t).hit ? 6 : 1.5)}>
      <HoldView t={t} id="hc" tone="night" beam={0.55} crack={0.5} crackXZ={[190, 1.75]}>
        <g transform={holdAt(-60, 1.75, 1.25)}>
          <ManSide t={t} look={HERO} walk={0} fall={0.4} reach={chop(t).r} hold="axe" />
        </g>
      </HoldView>
    </g>
  );
};

type FaceOpts = { look: ManLook; bg: "hold" | "holdNight" | "deck" | "gold"; s0?: number; s1?: number; fx?: number; ots?: ManLook; otsSide?: 1 | -1; rim?: string };
/** Close-up of a face (ink, painted shading), background blurred, optional shoulder of the other man in front (OTS). */
const faceShot = (id: string, m: (t: number, len: number) => Mood, o: FaceOpts) => (t: number, len: number) => {
  const p = io(t / len);
  const s = (o.s0 ?? 1.35) + ((o.s1 ?? 1.5) - (o.s0 ?? 1.35)) * p;
  const sway = Math.sin(t / 23) * 10;
  return (
    <g>
      <g transform={cam(540 + sway, 960, 1.05 + 0.04 * p, t, 1)}>
        <Blur id={`${id}-bb`} r={9}>
          {o.bg === "hold" || o.bg === "holdNight" ? (
            <g transform="translate(-200 -150) scale(1.3)">
              <HoldView t={t} id={`${id}-hv`} tone={o.bg === "hold" ? "warm" : "night"} beam={0.8} />
            </g>
          ) : (
            <World t={t} tone={o.bg === "deck" ? "day" : "gold"} id={`${id}-w`}>
              <g transform="translate(-300 -600) scale(1.5)">
                <ShipCutaway t={t} id={`${id}-sc`} tone={o.bg === "deck" ? "day" : "gold"} />
              </g>
            </World>
          )}
        </Blur>
      </g>
      <g transform={`translate(${540 - 500 * s + sway * 1.4} ${900 - 540 * s}) scale(${s})`}>
        <InkFace kind="folk" look={o.look} m={m(t, len)} id={`${id}-f`} breath={Math.sin(t / 10) * 4} rim={o.rim ?? C.yel} />
      </g>
      {o.ots && (
        <Blur id={`${id}-ob`} r={7}>
          <g transform={`translate(${o.otsSide === -1 ? -380 : 520} 980) scale(1.25)`}>
            <ManBack t={t} look={o.ots} walk={0} />
          </g>
        </Blur>
      )}
    </g>
  );
};
const M = (m: Partial<Mood>): Mood => ({ eye: 0.85, brow: 0, lookX: 0, lookY: 0, mouth: 0, ...m });
const bl = (t: number, a: number) => (t > a && t < a + 4 ? 0.1 : 1);
const tk = (t: number, a: number, b: number) => (t >= a && t < b ? 0.25 + 0.45 * Math.abs(Math.sin(t * 0.8)) : 0);

/** Qur'a from above: a pot of sticks, hands reach in and pull them out (long = above, short = below). */
const lotsHandsShot = (t: number, len: number) => {
  const p = io(t / len);
  const pulls = [0, 1, 2, 3].map((i) => io(k01(t, 4 + i * 8, 16 + i * 8)));
  const looks = [UP1, HERO, UP2, LOW2];
  return (
    <g transform={cam(540, 960, 1.15 + 0.1 * p, t, 1.5, Math.sin(t / 30) * 2)}>
      <rect x={-600} y={-600} width={2280} height={3120} fill={C.yel} />
      {Array.from({ length: 14 }, (_, i) => (
        <path key={i} d={`M${-600 + i * 170} -600 L${-600 + i * 170} 2520`} stroke={C.ink} strokeWidth={5} opacity={0.5} />
      ))}
      <circle cx={540} cy={960} r={300} fill={C.wallPink} stroke={C.ink} strokeWidth={10} />
      <circle cx={540} cy={960} r={210} fill={C.pinkD} stroke={C.ink} strokeWidth={8} />
      <circle cx={540} cy={960} r={170} fill="#3a1a2e" />
      {pulls.map((u, i) => {
        const a = (i / 4) * Math.PI * 2 + 0.6;
        const dx = Math.cos(a);
        const dy = Math.sin(a);
        const reach = 520 - 330 * Math.sin(Math.PI * Math.min(1, u * 1.2));
        const x = 540 + dx * reach;
        const y = 960 + dy * reach;
        const ang = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
        return (
          <g key={i} transform={`translate(${x} ${y}) rotate(${ang}) scale(0.7)`}>
            <HandTop skin={looks[i].skin} sleeve={looks[i].tunic} spread={0.4} />
            {u > 0.5 && <path d={`M0 -150 L0 ${-150 - (i % 2 ? 90 : 260)}`} stroke={C.yel} strokeWidth={22} strokeLinecap="round" />}
          </g>
        );
      })}
      {Array.from({ length: 5 }, (_, i) => (
        <path key={i} d={`M${480 + i * 30} 960 L${470 + i * 36} ${820 - (i % 2) * 50}`} stroke={C.yel} strokeWidth={18} strokeLinecap="round" opacity={1 - pulls[Math.min(3, i)]} />
      ))}
    </g>
  );
};

/** OTS from behind a friend: he stands by the hull and taps the planks: "hum apne hi hisse mein suraakh kar lete hain…". */
const holdTalkShot = (t: number, len: number) => {
  const p = io(t / len);
  return (
    <g transform={cam(600 - 40 * p, 1000, 1.1 + 0.12 * p, t, 1.5)}>
      <HoldView t={t} id="ht" tone="warm" beam={0.6} lantern={[380, 1.9]}>
        <g transform={holdAt(260, 2.6, 1.25)}>
          <ManFull t={t + 8} kind="folk" look={UP4} mood={mood({ turn: -0.3, lookX: -0.5, brow: 0.2 })} l={ARMS.chest} sway={Math.sin(t / 8) * 1.5} />
        </g>
        <g transform={holdAt(-120, 1.9, 1.25)}>
          <ManFull t={t} kind="folk" look={HERO} mood={mood({ turn: 0.35, lookX: 0.7, brow: 0.4, mouth: talk(t, 6, len), eye: 0.85 * blink(t, 34) })} l={{ sh: 70, el: -10, open: 1 }} r={ARMS.ask} />
        </g>
      </HoldView>
      <Blur id="ht-ots" r={8}>
        <g transform="translate(560 820) scale(1.3)">
          <ManBack t={t} look={LOW2} walk={0} />
        </g>
      </Blur>
    </g>
  );
};

/** Looking up through the hatch from the hold: the people above crowd in, shocked: "Tumhe kya ho gaya hai?". */
const hatchUpShot = (faces: { look: ManLook; x: number; rot: number; m: (t: number) => Mood }[], tone: "day" | "night" | "gold", shake0 = 0) => (t: number, len: number) => {
  const p = io(t / len);
  const arrive = (i: number) => io(k01(t, 3 + i * 6, 14 + i * 6));
  const sky = tone === "night" ? [C.night, C.blueD] : tone === "gold" ? ["#f4a35a", C.yelL] : [C.sky, "#bcd0ff"];
  return (
    <g transform={cam(540, 900, 1.05 + 0.12 * p, t, t < shake0 ? 12 : 1.5, Math.sin(t / 25) * 2)}>
      <linearGradient id={`hu-${tone}-sky`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={sky[0]} />
        <stop offset="1" stopColor={sky[1]} />
      </linearGradient>
      <rect x={-600} y={-600} width={2280} height={3120} fill="#2a1622" />
      {/* ceiling beams converging up */}
      {Array.from({ length: 11 }, (_, i) => (
        <path key={i} d={`M${-600 + i * 230} 2520 L${300 + i * 48} 720`} stroke={i % 2 ? "#5a2a30" : C.brown} strokeWidth={90} />
      ))}
      {Array.from({ length: 11 }, (_, i) => (
        <path key={i} d={`M${-600 + i * 230} 2520 L${300 + i * 48} 720`} stroke={C.ink} strokeWidth={5} opacity={0.6} />
      ))}
      <clipPath id={`hu-${tone}-c`}>
        <rect x={250} y={180} width={580} height={560} />
      </clipPath>
      <rect x={250} y={180} width={580} height={560} fill={`url(#hu-${tone}-sky)`} />
      <g clipPath={`url(#hu-${tone}-c)`}>
        {tone !== "night" && <circle cx={720} cy={260} r={90} fill={C.yelL} opacity={0.9} />}
        <path d="M640 180 L700 -200" stroke={C.ink} strokeWidth={30} />
        {faces.map((f, i) => (
          <g key={i} transform={`translate(${f.x} ${180 - 420 + 420 * arrive(i)}) rotate(${f.rot}) scale(0.42) translate(-500 -300)`}>
            <InkFace kind="folk" look={f.look} m={f.m(t)} id={`hu-${tone}-f${i}`} />
          </g>
        ))}
      </g>
      <rect x={250} y={180} width={580} height={560} fill="none" stroke={C.ink} strokeWidth={30} />
      <rect x={250} y={180} width={580} height={560} fill="none" stroke={C.brown} strokeWidth={18} />
      {/* ladder rising to the hatch */}
      <path d="M120 2100 L360 740 M960 2100 L720 740" stroke={C.ink} strokeWidth={70} />
      <path d="M120 2100 L360 740 M960 2100 L720 740" stroke="#c9963a" strokeWidth={46} />
      {Array.from({ length: 6 }, (_, i) => {
        const u = Math.pow((i + 1) / 7, 1.4);
        const y = 2100 - (2100 - 740) * u;
        return <path key={i} d={`M${120 + 240 * u} ${y} L${960 - 240 * u} ${y}`} stroke={C.ink} strokeWidth={40 - u * 20} />;
      })}
      <g style={{ mixBlendMode: "screen" }}>
        <polygon points="250,740 830,740 1300,2520 -200,2520" fill="#fff3c4" opacity={tone === "night" ? 0.05 : 0.12} />
      </g>
    </g>
  );
};

/** Three faces of the people above, side by side; the camera pans across them (the decision is theirs). */
const decisionShot = (t: number, len: number) => {
  const x = 340 + 900 * io(k01(t, 4, len - 4));
  const looks = [UP1, UP2, UP3];
  return (
    <g transform={cam(x, 960, 0.92, t, 1.5)}>
      <Blur id="dc-b" r={10}>
        <g transform="translate(-200 0) scale(1.6 1)">
          <World t={t} tone="night" id="dc-w">
            <g transform="translate(0 -500) scale(1.2)">
              <ShipCutaway t={t} id="dc-sc" tone="night" />
            </g>
          </World>
        </g>
      </Blur>
      {looks.map((lk, i) => (
        <g key={i} transform={`translate(${i * 620 - 260} 380) scale(1.12)`}>
          <InkFace kind="folk" look={lk} m={M({ eye: 0.8 * bl(t, 20 + i * 15), brow: 0.5 + 0.3 * Math.sin(i), lookY: 0.8, lookX: (i - 1) * -0.3, turn: (1 - i) * 0.25 })} id={`dc-f${i}`} rim={C.blueL} breath={Math.sin(t / 9 + i) * 4} />
        </g>
      ))}
    </g>
  );
};

/** The axe hand raised; another hand closes on the wrist; the arm comes down and the axe slips away. */
const gripShot = (t: number, len: number) => {
  const p = io(t / len);
  const grab = io(k01(t, 4, 16));
  const down = io(k01(t, 18, 40));
  const drop = io(k01(t, 34, 48));
  const armRot = -6 + 8 * down;
  return (
    <g transform={cam(700, 1000, 1.0 + 0.1 * p, t, t > 40 && t < 46 ? 6 : 1.5)}>
      <Blur id="gp-b" r={10}>
        <g transform="translate(-200 -150) scale(1.3)">
          <HoldView t={t} id="gp-hv" tone="warm" beam={0.9} />
        </g>
      </Blur>
      <Glow id="gp-g" cx={540} cy={700} r={900} color={C.yelL} o={0.3 + 0.25 * down} />
      {/* his forearm from the bottom right, fist up holding the axe */}
      <g transform={`translate(0 ${260 * down}) rotate(${armRot} 980 2100)`}>
        <path d="M800 2200 L1160 2200 L880 760 L640 820 Z" fill={HERO.tunic} stroke={C.ink} strokeWidth={10} />
        <path d="M760 1300 L1040 1240" stroke={HERO.tunicD} strokeWidth={30} />
        <g transform={`translate(${760 - 200 * drop} ${700 + 600 * drop}) rotate(${-20 - 120 * drop}) scale(2.4)`}>
          <g transform="translate(0 -300)">
            <Axe side={1} />
          </g>
        </g>
        <circle cx={760} cy={760} r={130} fill={HERO.skin} stroke={C.ink} strokeWidth={10} />
        <path d="M660 720 L860 720 M650 770 L870 770 M670 820 L850 820" stroke={C.ink} strokeWidth={6} />
        {/* the other hand on his wrist */}
        <g transform={`translate(${-500 + 1300 * grab} ${980 - 40 * grab}) rotate(${-10})`}>
          <path d="M-900 -90 L-60 -110 L-50 110 L-900 120 Z" fill={UP1.tunic} stroke={C.ink} strokeWidth={10} />
          <path d="M-60 -120 C40 -150 140 -120 170 -40 C150 -10 120 0 80 0 L120 60 C150 120 100 150 40 130 C0 150 -40 130 -50 110 Z" fill={UP1.skin} stroke={C.ink} strokeWidth={10} />
          {[0, 1, 2].map((k) => (
            <path key={k} d={`M${40 + k * 40} -100 C${80 + k * 40} -40 ${80 + k * 40} 40 ${40 + k * 40} 100`} stroke={C.ink} strokeWidth={6} fill="none" />
          ))}
        </g>
      </g>
    </g>
  );
};

/** After: the man from above smiles; pan to him: he breathes out and smiles back. */
const twoFacesShot = (t: number, len: number) => {
  const x = 340 + 640 * io(k01(t, 18, 40));
  const soft = io(k01(t, 20, len));
  return (
    <g transform={cam(x, 960, 0.95, t, 1.2)}>
      <Blur id="tf-b" r={10}>
        <g transform="translate(-300 -150) scale(1.4)">
          <HoldView t={t} id="tf-hv" tone="warm" beam={1} />
        </g>
      </Blur>
      <g transform="translate(-170 400) scale(1.15)">
        <InkFace kind="folk" look={UP1} m={M({ smile: 0.8, lookX: 0.8, turn: 0.4, brow: 0.3, eye: 0.8 * bl(t, 12) })} id="tf-a" />
      </g>
      <g transform="translate(560 400) scale(1.15)">
        <InkFace kind="folk" look={HERO} m={M({ smile: 0.2 + 0.7 * soft, lookX: -0.8, turn: -0.4, brow: 0.5, eye: (0.7 + 0.2 * soft) * bl(t, 46) })} id="tf-b2" />
      </g>
      <Glow id="tf-g" cx={900} cy={700} r={700} color={C.yelL} o={0.25 * soft} />
    </g>
  );
};

/** "Ek ne kulhadi uthayi": low angle in the hold, the axe goes up against the beam of light. */
const axeLowShot = (t: number, len: number) => {
  const p = io(t / len);
  const lift = io(k01(t, 3, 28));
  return (
    <g transform={cam(540, 900 + 60 * p, 1.2 + 0.15 * p, t, 2, -4)}>
      <HoldView t={t} id="al" tone="warm" beam={0.9} lantern={[-520, 1.6]}>
        <g transform={holdAt(40, 1.25, 1.25)}>
          <ManFull t={t} kind="folk" look={HERO} mood={mood({ brow: -0.6 * lift, eye: 0.75, lookY: 0.5 * lift, turn: 0.2 })} r={lerpArm(ARMS.down, ARMS.raise, lift)} l={lerpArm(ARMS.down, ARMS.fist, lift)} holdR="axe" />
        </g>
      </HoldView>
    </g>
  );
};

/** The crack in the floor, water spurting up next to the axe (his "mujhe paani chahiye"). */
const crackShot = (t: number, len: number) => {
  const p = io(t / len);
  return (
    <g transform={cam(560, 960, 1.05 + 0.2 * p, t, 2)}>
      <Planks t={t} crack={0.55 + 0.4 * p} pool={p} />
      <g transform="translate(900 1180) rotate(-70) scale(2.6)">
        <Axe side={1} />
      </g>
    </g>
  );
};
// ---------------------------------------------------------------- scenes (nominal = Urdu voice)
const R = {
  s1: [0, 175],
  s2: [175, 356],
  s3: [356, 479],
  s4: [479, 640],
  s5: [640, 753],
  s6: [753, 903],
  s7: [903, 1079],
  s8: [1079, 1198],
  s9: [1198, 1598],
} as const;

const scene = (id: keyof typeof R, beat: number | null, shots: InkShot[]): SceneVisual => {
  const range: [number, number] = [R[id][0], R[id][1]];
  return { nominal: range, beats: beat === null ? undefined : [null, beat], render: (f) => <InkShots f={f} id={id} range={range} shots={shots} /> };
};

const heroCalm = faceShot("fc", (t) => M({ eye: 0.8 * bl(t, 24), brow: 0.15, lookX: 0.1, lookY: 0.1 }), { look: HERO, bg: "holdNight", rim: C.yel });
const upAnnoyed = faceShot("fa", (t) => M({ eye: 0.65, brow: -0.8, lookX: -1 + 1.6 * io(k01(t, 4, 30)), mouth: tk(t, 20, 44) * 0.5, turn: -0.3 + 0.5 * io(k01(t, 4, 30)) }), { look: UP2, bg: "deck", ots: HERO, otsSide: 1 });
const heroUp = faceShot("fu", (t) => M({ eye: 0.9 * bl(t, 40), brow: 0.7, lookY: -1, lookX: 0.2, mouth: tk(t, 0, 50) * 0.7 }), { look: HERO, bg: "hold", s0: 1.3, s1: 1.45 });
const heroPlead = faceShot("fp", (t) => M({ eye: 0.8 * bl(t, 50), brow: 0.9, lookX: 0.7, turn: 0.3, mouth: tk(t, 9, 79) }), { look: HERO, bg: "hold", ots: UP3, otsSide: 1 });
const shocked = (lx: number) => (t: number) => M({ eye: 1, brow: 1, lookY: 1, lookX: lx, mouth: 0.5 });
const shout = (t: number) => M({ eye: 1, brow: -0.6, lookY: 1, mouth: tk(t, 22, 52) + 0.2 });

const visualsScenes: Record<string, SceneVisual> = {
  "s1-hook": scene("s1", 132, [
    { at: 0, draw: insertAxeShot },
    { at: 52, draw: holdChopShot },
    { at: 128, draw: heroCalm },
  ]),
  "s2-kashti": scene("s2", 260, [
    { at: 175, draw: shipWideShot },
    { at: 256, draw: lotsHandsShot },
    { at: 306, draw: lotsShot },
  ]),
  "s3-paani": scene("s3", null, [
    { at: 356, draw: climbShot },
    { at: 428, draw: upAnnoyed },
  ]),
  "s4-khayal": scene("s4", null, [
    { at: 479, draw: holdTalkShot },
    { at: 562, draw: heroUp },
  ]),
  "s5-kulhadi": scene("s5", 689, [
    { at: 640, draw: axeLowShot },
    {
      at: 686,
      draw: hatchUpShot(
        [
          { look: UP1, x: 380, rot: 18, m: shocked(0.3) },
          { look: UP3, x: 560, rot: 0, m: shout },
          { look: UP2, x: 740, rot: -18, m: shocked(-0.3) },
        ],
        "gold",
        8,
      ),
    },
  ]),
  "s6-jawab": scene("s6", null, [
    { at: 753, draw: heroPlead },
    { at: 832, draw: crackShot },
  ]),
  "s7-chhod-do": scene("s7", 969, [
    { at: 903, draw: decisionShot },
    { at: 966, draw: replayShot },
  ]),
  "s8-rok-lo": scene("s8", null, [
    { at: 1079, draw: gripShot },
    { at: 1136, draw: twoFacesShot },
  ]),
  "s9-ending": scene("s9", 1416, [
    { at: 1198, draw: sunriseShot },
    { at: 1300, draw: togetherShot },
    { at: 1410, draw: heroEndShot },
  ]),
};

// ---------------------------------------------------------------- overlay: grain, hook, end card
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
const pop = (f: number, a: number) => Math.min(1, 0.8 + (f - a) * 0.05);
const END = 1492;

const Overlay: React.FC<{ f: number; lang: "ur" | "en" }> = ({ f, lang }) => (
  <AbsoluteFill>
    <InkGrain f={f} />
    {f < 96 && (
      <AbsoluteFill style={{ alignItems: "center", paddingTop: 230, opacity: Math.min(1, (96 - f) / 8) }}>
        <div style={{ ...textStyle(110), transform: `scale(${pop(f, 0)})` }}>{tr(lang, { ur: "Apni hi kashti…", en: "His own ship…" })}</div>
        {f > 36 && <div style={{ ...textStyle(110), marginTop: 10, transform: `scale(${pop(f, 36)})` }}>{tr(lang, { ur: "suraakh?!", en: "a hole?!" })}</div>}
      </AbsoluteFill>
    )}
    {f >= END && (
      <AbsoluteFill style={{ alignItems: "center", paddingTop: 280, opacity: Math.min(1, (f - END) / 10) }}>
        <div style={{ ...textStyle(100), maxWidth: 900, lineHeight: 1.1 }}>{tr(lang, { ur: "Kashti sab ki hai.", en: "We all share one boat." })}</div>
        <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 34, color: C.cream, marginTop: 24, textShadow: `0 2px 6px ${C.ink}` }}>
          Sahih al-Bukhari 2493 · 2686
        </div>
      </AbsoluteFill>
    )}
  </AbsoluteFill>
);

// ---------------------------------------------------------------- sounds (nominal frames)
const s = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/${file}`, at, volume, until });

export const jahazKaSuraakhVisuals: FilmVisuals = {
  scenes: visualsScenes,
  ambience: { file: "sfx/sea-bed.mp3", volume: 0.22 },
  sfx: [
    s("boat-creak.mp3", 0, 0.45, 175),
    ...[10, 34, 58, 82].map((a) => s("axe-chop.mp3", a, 0.8)),
    s("drip.wav", 66, 0.5),
    s("heartbeat.mp3", 104, 0.4, 175),
    s("sea-waves.mp3", 175, 0.4, 256),
    s("seagulls.mp3", 180, 0.4, 300),
    s("boat-creak.mp3", 300, 0.35, 356),
    s("step.wav", 400, 0.5, 470),
    s("boat-creak.mp3", 479, 0.3, 640),
    s("strain.wav", 648, 0.4),
    s("axe-chop.mp3", 688, 0.9),
    s("crowd-gasps.mp3", 690, 0.5, 730),
    s("step.wav", 698, 0.6, 722),
    s("axe-chop.mp3", 718, 0.5),
    s("splash.wav", 836, 0.6),
    s("drip.wav", 860, 0.5),
    ...[976].map((a) => s("axe-chop.mp3", a, 0.7)),
    s("heartbeat.mp3", 903, 0.45, 975),
    s("splash.wav", 975, 0.6),
    s("rumble.mp3", 969, 0.5, 1079),
    s("desert-wind.mp3", 990, 0.4, 1079),
    s("sea-waves.mp3", 990, 0.5, 1079),
    s("impact.wav", 1124, 0.35),
    s("shimmer.wav", 1142, 0.4),
    s("seagulls.mp3", 1150, 0.35, 1320),
    s("shimmer.wav", 1416, 0.35),
    s("chime.wav", END, 0.5),
  ],
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
};
