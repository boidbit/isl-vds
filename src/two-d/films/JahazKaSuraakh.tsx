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
import { ARMS, type ArmPose, Axe, C, cam, FOLK, Glow, InkGrain, InkShots, io, k01, ManBack, ManFull, ManSide, Moon, outE, rnd, Stars, type FullMood, type InkShot, type ManLook } from "../library/Ink";
import { Pot, Sea, SHIP, ShipCutaway, ShipSide, type SeaTone } from "../library/InkSea";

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
/** Hook (and the start of the replay): night, the dark hold, the axe falls again and again. */
const hookShot = (t: number, len: number) => {
  const p = io(t / len);
  const { hit } = chop(t);
  return (
    <g transform={cam(730, 1260, 1.8 + 0.2 * p, t, hit ? 9 : 2, hit ? 0.6 : 0)}>
      <World t={t} tone="night" id="hk">
        <ShipCutaway t={t} id="hk-s" tone="night" lanternX={1010} crack={0.25 + 0.35 * p} crackX={845} hold={<Chopper t={t} />} />
      </World>
    </g>
  );
};

/** "Aur woh pagal nahi tha": he stands up calm, axe hanging from his hand, the crack beside him. */
const saneShot = (t: number, len: number) => {
  const p = io(t / len);
  return (
    <g transform={cam(800, 1250, 2.55 + 0.3 * p, t, 1.5)}>
      <World t={t} tone="night" id="sn">
        <ShipCutaway
          t={t}
          id="sn-s"
          lanternX={1080}
          tone="night"
          crack={0.62}
          crackX={960}
          hold={
            <g transform={at(800, SHIP.holdFloor, 0.38)}>
              <ManFull t={t} kind="folk" look={HERO} mood={mood({ eye: 0.85 * blink(t, 30), brow: 0.25, turn: 0.15 * Math.sin(t / 30), lookX: 0.2 })} r={ARMS.down} l={ARMS.down} holdR="axe" />
            </g>
          }
        />
      </World>
    </g>
  );
};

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
    { at: 50, x: 950, y: 1240, z: 1.5 },
  ], 22);
  const drawn = io(k01(t, 10, 30));
  const show = io(k01(t, 34, 44));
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

/** Evening in the hold: the friends listen, the camera pans to him: "suraakh kar lete hain…". */
const holdIdeaShot = (t: number, _len: number) => {
  const [x, y, z, v] = path(t, [
    { at: 0, x: 600, y: 1255, z: 2.25 },
    { at: 18, x: 900, y: 1255, z: 2.35 },
  ], 22);
  return (
    <g transform={cam(x, y, z, t, 1.5)}>
      <MoveBlur id="hi-b" v={v}>
        <World t={t} tone="gold" id="hi">
          <ShipCutaway
            t={t}
            id="hi-s"
          lanternX={800}
            tone="gold"
            hold={
              <g>
                <g transform={at(520, SHIP.holdFloor, 0.37)}>
                  <ManFull t={t + 4} kind="folk" look={LOW2} mood={mood({ turn: 0.6, lookX: 1, eye: 0.85 * blink(t, 26), smile: 0.3 * io(k01(t, 50, 70)) })} sway={Math.sin(t / 7) * 1.2} />
                </g>
                <g transform={at(670, SHIP.holdFloor, 0.37)}>
                  <ManFull t={t + 11} kind="folk" look={UP4} mood={mood({ turn: 0.6, lookX: 1, brow: 0.2 })} l={ARMS.chest} sway={Math.sin(t / 8 + 1) * 1.5} />
                </g>
                <g transform={at(930, SHIP.holdFloor, 0.38)}>
                  <ManFull t={t} kind="folk" look={HERO} mood={mood({ turn: -0.5, lookX: -1, lookY: t > 40 ? 0.8 : 0, mouth: talk(t, 9, 82), brow: 0.3 })} l={ARMS.ask} r={{ sh: 38, el: 25, open: 1 }} />
                </g>
              </g>
            }
          />
        </World>
      </MoveBlur>
    </g>
  );
};

/** "…upar walon ko takleef nahi denge": he looks up; the camera rises to the feet of the people above. */
const heroUpShot = (t: number, len: number) => {
  const p = io(k01(t, 10, len - 10));
  return (
    <g transform={cam(930, 1270 - 300 * p, 2.5 - 0.6 * p, t, 1.5)}>
      <World t={t} tone="gold" id="hu">
        <ShipCutaway
          t={t}
          id="hu-s"
          lanternX={720}
          tone="gold"
          deck={
            <g>
              <g transform={at(820, 1000, 0.3)}>
                <ManFull t={t} kind="folk" look={UP1} mood={mood({ turn: 0.4, lookX: 1 })} sway={Math.sin(t / 9)} />
              </g>
              <g transform={at(1040, 1000, 0.3)}>
                <ManFull t={t + 6} kind="folk" look={UP2} mood={mood({ turn: -0.4, lookX: -1, smile: 0.4 })} r={ARMS.ask} />
              </g>
            </g>
          }
          hold={
            <g transform={at(930, SHIP.holdFloor, 0.38)}>
              <ManFull t={t} kind="folk" look={HERO} mood={mood({ lookY: -1, brow: 0.6, eye: 0.9 * blink(t, 50), mouth: talk(t, 0, 50) * 0.7 })} l={ARMS.chest} />
            </g>
          }
        />
      </World>
    </g>
  );
};

/** "Ek ne kulhadi uthayi": low and close, the axe goes up. */
const axeLiftShot = (t: number, len: number) => {
  const p = io(t / len);
  const lift = io(k01(t, 4, 30));
  return (
    <g transform={cam(900, 1240 - 30 * lift, 2.6 + 0.35 * p, t, 2)}>
      <World t={t} tone="gold" id="al">
        <ShipCutaway
          t={t}
          id="al-s"
          lanternX={720}
          tone="gold"
          hold={
            <g transform={at(900, SHIP.holdFloor, 0.38)}>
              <ManFull t={t} kind="folk" look={HERO} mood={mood({ brow: -0.5 * lift, eye: 0.75, lookY: 0.6 * lift })} r={lerpArm(ARMS.down, ARMS.raise, lift)} l={lerpArm(ARMS.down, ARMS.fist, lift)} holdR="axe" />
            </g>
          }
        />
      </World>
    </g>
  );
};

/** THAK. The people on the deck jump, run to the hatch; the camera drops into the hold: "Tumhe kya ho gaya hai?". */
const runDownShot = (t: number, _len: number) => {
  const jump = Math.sin(Math.PI * k01(t, 1, 9)) * 22;
  const run = k01(t, 10, 34);
  const [x, y, z, v] = path(t, [
    { at: 0, x: 1150, y: 830, z: 1.55 },
    { at: 18, x: 950, y: 1250, z: 1.6 },
  ], 16);
  return (
    <g transform={cam(x, y, z, t, t < 10 ? 7 : 2)}>
      <MoveBlur id="rd-b" v={v}>
        <World t={t} tone="gold" id="rd">
          <ShipCutaway
            t={t}
            id="rd-s"
          lanternX={900}
            tone="gold"
            crack={0.35}
            crackX={845}
            deck={
              <g>
                {t < 10 ? (
                  <>
                    <g transform={at(900, 1000 - jump, 0.3)}>
                      <ManFull t={t} kind="folk" look={UP1} mood={mood({ eye: 1, brow: 1, mouth: 0.8, lookY: 1 })} l={ARMS.raise} r={ARMS.raise} />
                    </g>
                    <g transform={at(1080, 1000 - jump, 0.3)}>
                      <ManFull t={t} kind="folk" look={UP2} mood={mood({ eye: 1, brow: 1, mouth: 0.6, lookY: 1 })} l={ARMS.ask} r={ARMS.ask} />
                    </g>
                  </>
                ) : (
                  <>
                    <g transform={at(900 + 260 * run, 1000, 0.3)}>
                      <ManSide t={t * 2} look={UP1} walk={1.3} />
                    </g>
                    <g transform={at(1050 + 120 * run, 1000, 0.3)}>
                      <ManSide t={t * 2 + 5} look={UP2} walk={1.3} />
                    </g>
                  </>
                )}
              </g>
            }
            hold={
              <g>
                <Chopper t={t + 14} />
                {t > 14 && (
                  <g transform={at(1180, SHIP.holdFloor, 0.37)}>
                    <ManFull t={t} kind="folk" look={UP3} mood={mood({ eye: 1, brow: 1, turn: -0.7, lookX: -1, mouth: talk(t, 26, 52) + 0.15 })} l={ARMS.ask} r={ARMS.raise} />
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

/** His answer: the camera pans from the man from above to him, then drops to the crack where the sea comes in. */
const holdPairShot = (t: number, _len: number) => {
  const [x, y, z, v] = path(t, [
    { at: 0, x: 640, y: 1250, z: 2.3 },
    { at: 12, x: 1000, y: 1250, z: 2.35 },
    { at: 92, x: 1080, y: 1330, z: 2.7 },
  ], 18);
  const crack = 0.35 + 0.6 * io(k01(t, 70, 110));
  return (
    <g transform={cam(x, y, z, t, 1.5)}>
      <MoveBlur id="hp-b" v={v}>
        <World t={t} tone="gold" id="hp">
          <ShipCutaway
            t={t}
            id="hp-s"
            tone="gold"
            crack={crack}
            crackX={1150}
            hold={
              <g>
                <g transform={at(640, SHIP.holdFloor, 0.37)}>
                  <ManFull t={t + 3} kind="folk" look={UP3} mood={mood({ brow: -0.6, turn: 0.6, lookX: 1, eye: 0.9 * blink(t, 40) })} l={ARMS.ask} r={ARMS.down} />
                </g>
                <g transform={at(1000, SHIP.holdFloor, 0.38)}>
                  <ManFull t={t} kind="folk" look={HERO} mood={mood({ brow: 0.7, turn: -0.5, lookX: -1, mouth: talk(t, 9, 136), eye: 0.8 })} l={t < 60 ? ARMS.chest : ARMS.ask} r={ARMS.down} holdR="axe" />
                </g>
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
    { at: 18, x: 1000, y: 1000, z: 0.55 },
  ], 40);
  const flood = io(k01(t, 70, 135));
  const sink = io(k01(t, 100, 176));
  const ghost = io(k01(t, 60, 80));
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

/** "…agar uska haath rok liya": a hand on his raised arm; the arm comes down, the axe drops, faces soften. */
const stopShot = (t: number, len: number) => {
  const p = io(t / len);
  const down = io(k01(t, 18, 40));
  const dropped = t > 40;
  const fall = io(k01(t, 40, 48));
  return (
    <g transform={cam(980, 1250, 2.2 + 0.3 * p, t, t > 40 && t < 48 ? 5 : 1.5)}>
      <World t={t} tone="gold" id="st">
        <ShipCutaway
          t={t}
          id="st-s"
          lanternX={680}
          tone="gold"
          crack={0.4}
          crackX={1260}
          hold={
            <g>
              <g transform={at(880, SHIP.holdFloor, 0.38)}>
                <ManFull t={t} kind="folk" look={HERO} mood={mood({ brow: -0.5 + 1.1 * down, turn: 0.4, lookX: 1, smile: 0.5 * io(k01(t, 46, 60)) })} r={lerpArm(ARMS.raise, ARMS.down, down)} l={ARMS.down} holdR={dropped ? undefined : "axe"} />
              </g>
              <g transform={at(1090, SHIP.holdFloor, 0.38)}>
                <ManFull t={t + 5} kind="folk" look={UP1} mood={mood({ brow: 0.4, turn: -0.5, lookX: -1, smile: 0.4 * down })} l={lerpArm({ sh: 150, el: -35, open: 1 }, { sh: 60, el: -40, open: 1 }, down)} r={ARMS.down} />
              </g>
              {dropped && (
                <g transform={`translate(${1010 + 30 * fall} ${1330 + 100 * fall}) rotate(${-90 * fall}) scale(0.38)`}>
                  <Axe side={1} />
                </g>
              )}
            </g>
          }
        />
      </World>
      <Glow id="st-w" cx={1000} cy={1150} r={600} color={C.yelL} o={0.35 * io(k01(t, 40, len))} />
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

/** Far ship on the golden sea while the narrator names the Prophet ﷺ (nobody is shown for him). */
const shipFarShot = (t: number, len: number) => {
  const p = io(t / len);
  return (
    <g transform={cam(540, 1150 - 80 * p, 1.0 + 0.08 * p, t, 1)}>
      <linearGradient id="sf-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f4a35a" />
        <stop offset="1" stopColor={C.yelL} />
      </linearGradient>
      <rect x={-600} y={-600} width={2400} height={2400} fill="url(#sf-sky)" />
      <Glow id="sf-sun" cx={760} cy={1250} r={1000} color="#fff3c4" o={0.9} />
      <circle cx={760} cy={1250} r={190} fill={C.yelL} stroke={C.ink} strokeWidth={6} />
      <Sea t={t} y={1340} tone="gold" bands={2} h={50} x0={-600} w={2400} />
      <g transform={`translate(${160 + 120 * p} 1030) scale(0.27)`}>
        <ShipSide t={t} people={8} tone="gold" rock={0.6} />
      </g>
      <Sea t={t + 30} y={1440} tone="gold" bands={5} h={110} x0={-600} w={2400} />
      <Gulls t={t} n={3} y={600} />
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

const visualsScenes: Record<string, SceneVisual> = {
  "s1-hook": scene("s1", 132, [
    { at: 0, draw: hookShot },
    { at: 104, draw: saneShot },
  ]),
  "s2-kashti": scene("s2", 260, [
    { at: 175, draw: shipWideShot },
    { at: 256, draw: lotsShot },
  ]),
  "s3-paani": scene("s3", null, [{ at: 356, draw: climbShot }]),
  "s4-khayal": scene("s4", null, [
    { at: 479, draw: holdIdeaShot },
    { at: 562, draw: heroUpShot },
  ]),
  "s5-kulhadi": scene("s5", 689, [
    { at: 640, draw: axeLiftShot },
    { at: 686, draw: runDownShot },
  ]),
  "s6-jawab": scene("s6", null, [{ at: 753, draw: holdPairShot }]),
  "s7-chhod-do": scene("s7", 969, [{ at: 903, draw: replayShot }]),
  "s8-rok-lo": scene("s8", null, [
    { at: 1079, draw: stopShot },
    { at: 1142, draw: sunriseShot },
  ]),
  "s9-ending": scene("s9", 1416, [
    { at: 1198, draw: shipFarShot },
    { at: 1328, draw: togetherShot },
    { at: 1440, draw: heroEndShot },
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
    s("splash.wav", 838, 0.55),
    s("drip.wav", 860, 0.5),
    ...[913, 937, 961].map((a) => s("axe-chop.mp3", a, 0.8)),
    s("heartbeat.mp3", 903, 0.45, 969),
    s("splash.wav", 975, 0.6),
    s("rumble.mp3", 969, 0.5, 1079),
    s("desert-wind.mp3", 990, 0.4, 1079),
    s("sea-waves.mp3", 990, 0.5, 1079),
    s("impact.wav", 1120, 0.35),
    s("shimmer.wav", 1142, 0.4),
    s("seagulls.mp3", 1150, 0.35, 1320),
    s("shimmer.wav", 1416, 0.35),
    s("chime.wav", END, 0.5),
  ],
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
};
