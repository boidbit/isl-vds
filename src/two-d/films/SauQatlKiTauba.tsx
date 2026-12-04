// Sau Qatl Ki Tauba (Sahih Muslim 2766, Sahih al-Bukhari 3470): ink + 3 colour style (library/Ink.tsx, owner
// approved 2026-12-04). Every scene is a row of 1-2.5 s shots joined by whip-pans; the camera always moves.
// Nominal frames = the Urdu voice (lines start at +9 in each scene; `beats` anchor line 2), so cuts land on words.
// Islamic rules: angels only in the narration (no figure, light or shadow stands for them); Allah's command only
// narrated (the towns move by themselves); the killings are never shown (lamp falls and dies; the 100th scratch).

import React from "react";
import { AbsoluteFill } from "remotion";
import { tr, type FilmVisuals, type SceneVisual } from "../film/types";
import {
  AALIM,
  ARMS,
  InkShadow,
  ManFull,
  RAAHIB,
  type ManLook,
  Bricks,
  C,
  cam,
  Dust,
  Folk,
  FOLK,
  Glow,
  Ground,
  HandTop,
  Hut,
  InkFace,
  InkGrain,
  InkShots,
  io,
  k01,
  Lamp,
  ManBack,
  ManFront,
  ManSide,
  Moon,
  outE,
  rnd,
  Sky,
  Stars,
  Town,
  type FaceKind,
  type InkShot,
  type Mood,
} from "../library/Ink";

// ---------------------------------------------------------------- backgrounds
type Bg = "night" | "hut" | "day" | "dawn" | "dark" | "gold";

const Backdrop: React.FC<{ bg: Bg; t: number; id: string }> = ({ bg, t, id }) => {
  const fl = 0.8 + Math.sin(t * 0.9) * 0.1 + Math.sin(t * 2.3) * 0.08;
  if (bg === "night" || bg === "dark")
    return (
      <g>
        <rect x={-600} y={-600} width={2280} height={3120} fill={bg === "dark" ? C.night : C.blue} />
        <g transform="translate(-600 -600)">
          <Bricks w={2280} h={3120} seed={3} />
        </g>
        <Moon x={170} y={330} r={90} />
        <Glow id={`${id}-t`} cx={1000} cy={600} r={1000} color={bg === "dark" ? C.red : C.yel} o={0.5 * fl} />
      </g>
    );
  if (bg === "hut")
    return (
      <g>
        <rect x={-600} y={-600} width={2280} height={3120} fill={C.wallPink} />
        <g transform="translate(-600 -600)">
          <Bricks w={2280} h={3120} seed={8} tint={C.yel} />
        </g>
        <Glow id={`${id}-t`} cx={540} cy={1500} r={1100} color={C.yel} o={0.55 * fl} />
      </g>
    );
  if (bg === "day")
    return (
      <g>
        <Sky id={`${id}-s`} top={C.sky} bottom={C.blueL} />
        <rect x={-600} y={1150} width={2280} height={2000} fill={C.wallPink} stroke={C.ink} strokeWidth={6} />
        <g transform="translate(-600 1150)">
          <Bricks w={2280} h={2000} seed={14} tint={C.yel} />
        </g>
        <Glow id={`${id}-t`} cx={900} cy={300} r={700} color={C.yelL} o={0.5} />
      </g>
    );
  if (bg === "gold")
    return (
      <g>
        <Sky id={`${id}-s`} top="#f4a35a" bottom={C.yelL} />
        <Glow id={`${id}-t`} cx={540} cy={1300} r={1200} color="#fff6d0" o={0.8} />
      </g>
    );
  return (
    <g>
      <Sky id={`${id}-s`} top={C.blue} bottom="#f0a070" />
      <Glow id={`${id}-t`} cx={800} cy={1100} r={900} color={C.yel} o={0.6} />
    </g>
  );
};

// ---------------------------------------------------------------- shot builders
type FaceOpts = { bg: Bg; s: [number, number]; fy?: [number, number]; rot?: number; sh?: number; rim?: string; lie?: boolean };
const faceShot =
  (kind: FaceKind, id: string, mood: (t: number, len: number) => Mood, o: FaceOpts) =>
  (t: number, len: number) => {
    const p = io(t / len);
    const s = o.s[0] + (o.s[1] - o.s[0]) * p;
    const fy = o.fy ? o.fy[0] + (o.fy[1] - o.fy[0]) * p : 1000;
    return (
      <g>
        <g transform={cam(540, 960, 1.08 + 0.05 * p, t, 2)}>
          <Backdrop bg={o.bg} t={t} id={`${id}-bg`} />
        </g>
        <g transform={cam(540, fy, s * 0.5, t, o.sh ?? 3, o.rot ?? 0)}>
          <g transform={o.lie ? "translate(-460 -100) scale(2) rotate(-80 500 600)" : "translate(-460 -100) scale(2)"}>
            <InkFace kind={kind} m={mood(t, len)} id={id} breath={Math.sin(t / 9) * 4} rim={o.rim} />
          </g>
        </g>
      </g>
    );
  };

const blinkAt = (t: number, at: number) => (t > at && t < at + 4 ? 0.12 : 1);
const talk = (t: number, from: number, to: number) => (t >= from && t < to ? 0.35 + 0.4 * Math.abs(Math.sin(t * 0.85)) : 0);

/** The wall of scratches. count = marks shown (99 or 100), the last one drawn live from `drawAt`. */
const tallyShot =
  (count: number, o: { drawAt?: number; light?: "torch" | "red" | "gold"; fade?: boolean; focusLast?: boolean } = {}) =>
  (t: number, len: number) => {
    const rows = [560, 820, 1080, 1340];
    const drawAt = o.drawAt ?? 14;
    const lastDraw = o.drawAt === undefined ? 1 : io(k01(t, drawAt, drawAt + 10));
    let n = 0;
    let tip: [number, number] = [1800, 1380];
    const marks: React.ReactNode[] = [];
    for (let g = 0; g < 20; g++) {
      const gx = 220 + (g % 5) * 400 + (rnd(g) - 0.5) * 40;
      const gy = rows[Math.floor(g / 5)] + (rnd(g + 40) - 0.5) * 40;
      for (let k = 0; k < 5; k++) {
        n++;
        if (n > count) break;
        const last = n === count;
        let [x1, y1, x2, y2] = [gx + k * 46 + (rnd(n) - 0.5) * 10, gy, 0, gy + 180];
        x2 = x1 + (rnd(n + 7) - 0.5) * 18;
        if (k === 4) [x1, y1, x2, y2] = [gx - 30, gy + 150, gx + 200, gy + 30];
        const L = Math.hypot(x2 - x1, y2 - y1);
        const p = last ? lastDraw : 1;
        if (last) tip = [x1 + (x2 - x1) * p, y1 + (y2 - y1) * p];
        const fade = o.fade ? 1 - io(k01(t, 4 + rnd(n) * (len * 0.6), 14 + rnd(n) * (len * 0.6))) : 1;
        marks.push(
          <g key={n} opacity={fade}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={C.ink} strokeWidth={17} strokeLinecap="round" strokeDasharray={L} strokeDashoffset={L * (1 - p)} />
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={last && count === 100 ? C.red : C.cream} strokeWidth={8} strokeLinecap="round" strokeDasharray={L} strokeDashoffset={L * (1 - p)} />
          </g>,
        );
      }
    }
    const pan = o.focusLast === false ? 0.3 + 0.2 * io(t / len) : io(t / Math.min(len, 26));
    const fx = 700 + (1900 - 700) * pan;
    const fy = 820 + (1400 - 820) * pan;
    const s = o.focusLast === false ? 0.75 + 0.1 * io(t / len) : 0.9 + 0.75 * pan + 0.1 * k01(t, 26, 45);
    const fl = 0.75 + Math.sin(t * 1.3) * 0.12;
    const light = o.light ?? "torch";
    return (
      <g transform={cam(fx, fy, s, t, light === "red" ? 6 : 3)}>
        <rect x={-600} y={-600} width={3400} height={3100} fill={light === "gold" ? "#e9a35c" : light === "red" ? "#22195a" : C.blue} />
        <g transform="translate(-600 -600)">
          <Bricks w={3400} h={3100} seed={11} />
        </g>
        <Glow id={`tl${count}${light}`} cx={light === "gold" ? 1100 : 500} cy={700} r={1800} color={light === "red" ? C.red : light === "gold" ? "#fff2c0" : C.yel} o={(light === "gold" ? 0.8 : 0.55) * fl} />
        {marks}
        {o.drawAt !== undefined && lastDraw > 0 && lastDraw < 1 && [0, 1, 2, 3, 4].map((k) => <circle key={k} cx={tip[0] + (rnd(t * 5 + k) - 0.5) * 50} cy={tip[1] + rnd(t * 3 + k) * 40} r={4} fill={C.cream} />)}
        {o.drawAt !== undefined && t > drawAt - 6 && (
          <g transform={`translate(${tip[0]} ${tip[1]}) rotate(-28)`}>
            <path d="M0 0 L-14 -150 L14 -150 Z" fill={C.moon} stroke={C.ink} strokeWidth={5} />
            <rect x={-22} y={-160} width={44} height={14} fill={C.yel} stroke={C.ink} strokeWidth={4} />
            <rect x={-14} y={-250} width={28} height={92} fill="#4a2f2a" stroke={C.ink} strokeWidth={4} />
            <path d="M-46 -255 C-60 -205 -50 -170 -12 -168 L40 -170 C66 -190 62 -240 40 -262 Z" fill={C.pink} stroke={C.ink} strokeWidth={6} />
            <path d="M-40 -228 L30 -230 M-38 -200 L36 -202" stroke={C.ink} strokeWidth={3} />
            <path d="M40 -262 L120 -330 L160 -260 L52 -180" fill={C.teal} stroke={C.ink} strokeWidth={6} />
          </g>
        )}
      </g>
    );
  };

const hillShot = (t: number, len: number) => {
  const p = io(t / len);
  return (
    <g transform={cam(540, 1100 - 40 * p, 1.05 + 0.4 * p, t, 2)}>
      <Sky id="hill-s" top={C.night} bottom={C.blue} />
      <Stars t={t} />
      <Moon x={560} y={700} r={330} />
      <path d="M-300 1180 L-300 1080 L-100 1080 L-100 1040 L80 1040 L80 1090 L300 1090 L300 1000 C330 950 390 950 420 1000 L420 1090 L700 1090 L700 1050 L900 1050 L900 1100 L1380 1100 L1380 1180 Z" fill={C.blueD} stroke={C.ink} strokeWidth={5} />
      <path d="M-300 1350 C0 1260 300 1230 560 1240 C820 1250 1100 1290 1380 1360 L1380 2300 L-300 2300 Z" fill={C.pink} stroke={C.ink} strokeWidth={7} />
      <path d="M-300 1500 C100 1420 500 1400 1380 1480 L1380 2300 L-300 2300 Z" fill={C.pinkD} opacity={0.55} />
      <path d="M100 1600 C120 1540 200 1530 230 1580 L250 1620 L90 1625 Z M820 1640 C850 1580 940 1590 960 1650 Z" fill={C.blueD} stroke={C.ink} strokeWidth={6} />
      <g transform="translate(275 760) scale(0.53)">
        <ManFront t={t} sword />
      </g>
      <Dust t={t} y0={1100} h={700} />
    </g>
  );
};

const hutApproach = (t: number, len: number) => {
  const walk = io(t / len);
  const open = io(k01(t, len * 0.55, len * 0.9));
  const sc = 0.62 - 0.12 * walk;
  return (
    <g transform={cam(560, 1250 - 100 * walk, 0.95 + 0.3 * walk, t, 2)}>
      <rect x={-300} y={-300} width={1680} height={2620} fill={C.night} />
      <Stars t={t} n={25} h={700} />
      <Moon x={230} y={420} r={120} />
      <path d="M-300 1250 C200 1200 800 1200 1380 1240 L1380 2400 L-300 2400 Z" fill={C.blueD} stroke={C.ink} strokeWidth={6} />
      <path d="M440 1260 C430 1500 300 1800 100 2400 L1000 2400 C820 1800 680 1500 640 1260 Z" fill={C.pink} stroke={C.ink} strokeWidth={6} />
      <Hut open={open} t={t} />
      <g transform={`translate(${540 - 500 * sc} ${2000 - 220 * walk - 1000 * sc}) scale(${sc})`}>
        <ManBack t={t} />
      </g>
    </g>
  );
};

const lampShot = (t: number, len: number) => {
  const tip = io(k01(t, 4, 14));
  const dark = io(k01(t, 12, len - 2));
  return (
    <g>
      <g transform={cam(540, 1180, 1.15 + 0.2 * io(t / len), t, tip > 0 && tip < 1 ? 10 : 3, -3)}>
        <Backdrop bg="hut" t={t} id="lamp-bg" />
        <rect x={-600} y={1300} width={2280} height={1400} fill={C.pinkD} stroke={C.ink} strokeWidth={7} />
        {Array.from({ length: 14 }, (_, k) => (
          <line key={k} x1={rnd(k) * 1500 - 200} y1={1360 + rnd(k + 4) * 600} x2={rnd(k) * 1500 - 150} y2={1360 + rnd(k + 4) * 600} stroke={C.ink} strokeWidth={3} opacity={0.5} />
        ))}
        <Lamp x={430} y={1340} s={2.2} t={t} tip={tip} />
        {tip > 0.8 && <path d={`M640 1350 C760 ${1360 + 10 * Math.sin(t)} 860 1345 980 1360`} stroke="#c88a3a" strokeWidth={14} fill="none" opacity={0.8} />}
      </g>
      <rect x={0} y={0} width={1080} height={1920} fill="#0a0820" opacity={dark * 0.85} />
    </g>
  );
};

const feetShot =
  (ground: "road" | "town", speed = 1) =>
  (t: number, _len: number) => {
    const scroll = t * 22 * speed;
    const ph = (t / 4.2) * speed;
    const foot = (p: number, x: number) => {
      const lift = Math.max(0, Math.sin(p)) * 60;
      return (
        <g transform={`translate(${x} ${1370 - lift}) rotate(${-Math.cos(p) * 7} 0 -1100)`}>
          <path d="M-40 -1100 L40 -1100 L46 -60 L-46 -60 Z" fill={C.cream} stroke={C.ink} strokeWidth={7} />
          <path d="M-50 -60 L60 -60 L70 -30 L-56 -30 Z" fill={C.cream} stroke={C.ink} strokeWidth={6} />
          <path d="M-48 -34 C-60 0 -40 20 0 22 L150 24 C185 20 190 -10 160 -22 L60 -40 Z" fill={C.pink} stroke={C.ink} strokeWidth={7} />
          <path d="M-60 22 L195 28 L190 44 L-58 40 Z" fill="#4a2f2a" stroke={C.ink} strokeWidth={6} />
          <path d="M40 -30 L70 22 M100 -16 L110 24" stroke="#4a2f2a" strokeWidth={10} />
        </g>
      );
    };
    return (
      <g transform={cam(540, 1150, 1.55 + 0.15 * io(t / 45), t, 3, -2)}>
        <rect x={-300} y={-300} width={1680} height={1300} fill={ground === "town" ? C.sky : C.blue} />
        {ground === "town" ? (
          <g transform={`translate(${-(scroll * 0.3) % 560} 0)`}>
            {Array.from({ length: 6 }, (_, k) => (
              <rect key={k} x={-300 + k * 560} y={500 - (k % 2) * 120} width={420} height={600} fill={k % 2 ? C.cream : C.wallPink} stroke={C.ink} strokeWidth={6} />
            ))}
          </g>
        ) : (
          <>
            <Moon x={820} y={380} r={110} />
            <path d="M-300 900 C-100 820 100 860 300 840 C500 820 700 880 900 830 C1100 800 1300 860 1400 840 L1400 1050 L-300 1050 Z" fill={C.blueD} stroke={C.ink} strokeWidth={6} />
          </>
        )}
        <rect x={-300} y={1000} width={1700} height={1300} fill={ground === "town" ? C.cream : C.pink} stroke={C.ink} strokeWidth={7} />
        {Array.from({ length: 30 }, (_, k) => {
          const x = ((((rnd(k) * 1600 - scroll) % 1600) + 1600) % 1600) - 260;
          const y = 1050 + rnd(k + 50) * 800;
          return <ellipse key={k} cx={x} cy={y} rx={10 + rnd(k + 2) * 18} ry={6 + rnd(k + 3) * 8} fill={ground === "town" ? "#cdbd98" : C.pinkD} stroke={C.ink} strokeWidth={3} />;
        })}
        {foot(ph + Math.PI, 400)}
        {foot(ph, 600)}
        <path d={`M180 ${820 + Math.sin(t / 3) * 12} C400 ${870 + Math.sin(t / 4) * 16} 600 860 900 ${830 + Math.sin(t / 3 + 1) * 14} L900 0 L180 0 Z`} fill={C.blueD} stroke={C.ink} strokeWidth={7} />
        {[0, 1].map((leg) => {
          const p = ((ph + leg * Math.PI) / (2 * Math.PI)) % 1;
          const a = p > 0.5 && p < 0.8 ? (p - 0.5) / 0.3 : 0;
          if (!a) return null;
          return [0, 1, 2].map((k) => <circle key={`${leg}${k}`} cx={500 + (k - 1) * 60 + a * 40} cy={1390 - a * 50 - k * 10} r={18 + a * 30} fill={C.cream} opacity={0.5 * (1 - a)} />);
        })}
      </g>
    );
  };

const streetShot = (t: number, len: number) => {
  const walk = io(t / len);
  const sc = 0.75 - 0.2 * walk;
  return (
    <g transform={cam(540, 1150 - 60 * walk, 0.95 + 0.25 * walk, t, 2)}>
      <Sky id="st-s" top={C.sky} bottom={C.blueL} />
      <Glow id="st-g" cx={850} cy={400} r={600} color={C.yelL} o={0.5} />
      <path d="M-300 1300 L-300 600 L200 600 L200 1300 Z M880 1300 L880 560 L1400 560 L1400 1300 Z" fill={C.wallPink} stroke={C.ink} strokeWidth={6} />
      <path d="M300 1300 L300 760 C300 640 780 640 780 760 L780 1300 Z" fill={C.cream} stroke={C.ink} strokeWidth={6} />
      <path d="M470 1300 L470 1000 C470 930 610 930 610 1000 L610 1300 Z" fill={C.brown} stroke={C.ink} strokeWidth={6} />
      <Ground y={1300} seed={5} color={C.cream} shade="#cdbd98" />
      <g transform={`translate(${540 - 500 * 0.42 + 40} ${1330 - 1000 * 0.42}) scale(0.42)`}>
        <ManFront t={t} look={AALIM} />
      </g>
      <g transform={`translate(${430 - 500 * sc} ${2050 - 260 * walk - 1000 * sc}) scale(${sc})`}>
        <ManBack t={t} />
      </g>
    </g>
  );
};

const pointShot = (t: number, len: number) => {
  const p = io(t / len);
  const reach = outE(k01(t, 2, 12));
  return (
    <g transform={cam(540, 960, 1.05 + 0.12 * p, t, 2)}>
      <Sky id="pt-s" top={C.sky} bottom="#f0a070" />
      <Town x={250} y={1150} s={0.5 + 0.08 * p} good t={t} />
      <Ground y={1150} seed={9} />
      <g transform={`translate(${1300 - 520 * reach} ${1080}) rotate(-12) scale(1.7)`}>
        <path d="M0 -70 L700 -90 L700 110 L0 80 Z" fill={AALIM.tunic} stroke={C.ink} strokeWidth={7} />
        <path d="M30 -60 C10 -20 10 40 30 75" stroke={AALIM.tunicD} strokeWidth={7} fill="none" />
        <path d="M-20 -60 C-90 -70 -150 -40 -150 10 C-150 60 -90 80 -20 75 Z" fill={AALIM.skin} stroke={C.ink} strokeWidth={7} />
        <rect x={-330} y={-58} width={210} height={44} rx={22} fill={AALIM.skin} stroke={C.ink} strokeWidth={6} />
        <path d="M-150 -14 C-120 -10 -90 -10 -60 -16 M-140 30 C-110 34 -80 34 -50 28" stroke={C.ink} strokeWidth={4} fill="none" />
        <rect x={-130} y={-80} width={90} height={36} rx={18} fill={AALIM.skin} stroke={C.ink} strokeWidth={5} transform="rotate(-20 -90 -60)" />
      </g>
    </g>
  );
};

const worshipShot = (t: number, len: number) => {
  const p = io(t / len);
  return (
    <g transform={cam(540, 1050 - 60 * p, 1.0 + 0.2 * p, t, 2)}>
      <Sky id="ws-s" top={C.sky} bottom="#f3b07a" />
      <Town x={540} y={1080} s={0.95} good t={t} />
      <Ground y={1080} seed={2} />
      {Array.from({ length: 2 }, (_, r) =>
        Array.from({ length: 6 }, (_, c) => {
          const bow = 0.8 * Math.max(0, Math.sin(t / 12 - r * 0.4));
          return <Folk key={`${r}${c}`} x={150 + c * 156 + r * 40} y={1300 + r * 230} s={1.05 + r * 0.25} look={FOLK[(r + c) % 4]} bow={bow} />;
        }),
      )}
    </g>
  );
};

const badTownShot = (t: number, len: number) => {
  const p = io(t / len);
  const flash = t % 30 > 26 ? 0.5 : 0;
  return (
    <g transform={cam(540, 1100, 1.15 - 0.1 * p, t, 4, 2)}>
      <Sky id="bt-s" top="#0e1240" bottom={C.purple} />
      <rect x={-300} y={-300} width={1680} height={2620} fill="#fff" opacity={flash * 0.3} />
      <Town x={540} y={1150} s={1} good={false} t={t} />
      <Ground y={1150} seed={7} color={C.blueD} shade={C.night} />
      <g transform={at(540, 1700 + 120 * p, 0.62 + 0.1 * p)}>
        <ManFull t={t} walk={1} mood={{ eye: 0.8, brow: 0.6, mouth: 0 }} />
      </g>
    </g>
  );
};

const roadShot = (t: number, len: number) => {
  const p = t / len;
  const x = 180 + 380 * p;
  return (
    <g transform={cam(x + 80, 1150, 1.2, t, 2)}>
      <Sky id="rd-s" top={C.blue} bottom="#f0a070" />
      <Town x={1150} y={1180} s={0.45} good t={t} />
      <Town x={-120} y={1180} s={0.35} good={false} t={t} />
      <Ground y={1180} seed={4} />
      <path d="M-300 1300 L1400 1300" stroke={C.cream} strokeWidth={40} opacity={0.5} />
      <g transform={`translate(${x - 500 * 0.3} ${1310 - 300}) scale(0.3)`}>
        <ManSide t={t} />
      </g>
      <Dust t={t} y0={1150} h={400} n={8} />
    </g>
  );
};

const fallShot = (t: number, len: number) => {
  const fall = io(k01(t, 6, 22));
  const reach = io(k01(t, 22, len));
  const thud = k01(t, 20, 34);
  return (
    <g transform={cam(560, 1150, 1.35 + 0.1 * io(t / len), t, t > 18 && t < 26 ? 9 : 2, -2)}>
      <Sky id="fl-s" top={C.blue} bottom="#f0a070" />
      <Town x={1180} y={1180} s={0.4} good t={t} />
      <Ground y={1180} seed={4} />
      <g transform={`translate(${-60} ${1420 - 1000 * 0.55}) scale(0.55)`}>
        <ManSide t={t} walk={1 - fall} fall={fall} reach={reach} />
      </g>
      {thud > 0 && thud < 1 && [0, 1, 2, 3].map((k) => <circle key={k} cx={420 + k * 80} cy={1420 - thud * 60} r={30 + thud * 50} fill={C.cream} opacity={0.6 * (1 - thud)} />)}
    </g>
  );
};

const reachShot = (t: number, len: number) => {
  const p = io(t / len);
  return (
    <g transform={cam(540, 1050 - 80 * p, 1.0 + 0.25 * p, t, 2)}>
      <Sky id="rc-s" top={C.blue} bottom="#f3b07a" />
      <Town x={540} y={760} s={0.5} good t={t} />
      <Ground y={760} seed={6} />
      <path d="M540 760 L200 2200 L880 2200 Z" fill={C.cream} opacity={0.35} />
      <g transform={`translate(540 ${1600 - 40 * p})`}>
        <HandTop spread={0.6 + 0.4 * p} />
      </g>
      <Dust t={t} y0={900} h={800} n={10} />
    </g>
  );
};

/** Body lying, seen from above. */
const BodyTop: React.FC = () => (
  <g>
    <path d="M-90 -40 C-120 120 -110 330 -70 420 L70 420 C110 330 120 120 90 -40 Z" fill={C.blueD} stroke={C.ink} strokeWidth={6} />
    <path d="M-40 420 L-50 560 L-10 560 L-5 420 M40 420 L50 560 L10 560 L5 420" fill={C.cream} stroke={C.ink} strokeWidth={5} />
    <path d="M60 0 L240 -160 L270 -130 L95 40 Z" fill={C.teal} stroke={C.ink} strokeWidth={5} />
    <circle cx={265} cy={-160} r={28} fill={C.pink} stroke={C.ink} strokeWidth={5} />
    <path d="M-60 10 L-150 180 L-120 196 L-40 50 Z" fill={C.teal} stroke={C.ink} strokeWidth={5} />
    <ellipse cx={0} cy={-90} rx={70} ry={80} fill={C.wrap} stroke={C.ink} strokeWidth={6} />
    <path d="M-40 -120 C-10 -140 20 -140 45 -115" stroke={C.wrapL} strokeWidth={8} fill="none" />
  </g>
);

const topDownShot = (t: number, len: number) => {
  const p = io(t / len);
  return (
    <g transform={cam(540, 960, 1.15 + 0.2 * p, t, 1, -10 + 25 * p)}>
      <rect x={-800} y={-800} width={2680} height={3520} fill={C.pink} />
      <rect x={300} y={-800} width={480} height={3520} fill={C.cream} opacity={0.55} />
      {Array.from({ length: 50 }, (_, k) => (
        <ellipse key={k} cx={rnd(k) * 1900 - 400} cy={rnd(k + 9) * 2600 - 300} rx={8 + rnd(k + 1) * 16} ry={6 + rnd(k + 2) * 8} fill={C.pinkD} stroke={C.ink} strokeWidth={3} />
      ))}
      <g transform="translate(540 960) rotate(-30)">
        <BodyTop />
      </g>
      {Array.from({ length: 12 }, (_, k) => {
        const a = t / 12 + k * 0.52;
        const r = 260 + (k % 4) * 90;
        return <path key={k} d={`M${540 + Math.cos(a) * r} ${960 + Math.sin(a) * r} a${r} ${r} 0 0 1 ${-Math.sin(a) * 80} ${Math.cos(a) * 80}`} stroke={C.cream} strokeWidth={6} fill="none" opacity={0.7} />;
      })}
    </g>
  );
};

const skySplitShot = (t: number, len: number) => {
  const p = io(t / len);
  const flash = (t % 22) > 18 ? 1 : 0;
  return (
    <g transform={cam(540, 1150 - 350 * p, 1.05, t, 3)}>
      <rect x={-600} y={-600} width={1140} height={3200} fill="#141a50" />
      <rect x={540} y={-600} width={1140} height={3200} fill="#f0a070" />
      <Glow id="ss-g" cx={900} cy={1000} r={900} color={C.yel} o={0.7} />
      {[0, 1, 2, 3].map((k) => (
        <ellipse key={k} cx={100 + k * 120 + Math.sin(t / 10 + k) * 20} cy={300 + k * 140} rx={260} ry={90} fill="#262a6a" stroke={C.ink} strokeWidth={6} />
      ))}
      {flash > 0 && <path d="M260 200 L200 520 L280 520 L180 900" stroke={C.yelL} strokeWidth={14} fill="none" />}
      <Town x={150} y={1250} s={0.45} good={false} t={t} />
      <Town x={930} y={1250} s={0.45} good t={t} />
      <Ground y={1250} seed={3} />
      <g transform="translate(540 1330) scale(0.25)">
        <BodyTop />
      </g>
    </g>
  );
};

const lyingShot = (light: "warm" | "dark" | "gold") => (t: number, len: number) => {
  const p = io(t / len);
  const warm = light !== "dark";
  return (
    <g transform={cam(560, 1350 - (light === "gold" ? 250 * p : 0), 1.3 + 0.2 * p, t, 2, light === "dark" ? 3 : -2)}>
      <Sky id={`ly-${light}`} top={light === "gold" ? "#f4a35a" : warm ? "#f0a070" : "#141a50"} bottom={warm ? C.yelL : C.purple} />
      {warm && <Town x={1150} y={1400} s={0.4} good t={t} />}
      <Ground y={1400} seed={12} color={warm ? C.pink : C.blueD} shade={warm ? C.pinkD : C.night} />
      {warm && <Glow id={`ly-g-${light}`} cx={1000} cy={1300} r={900} color={light === "gold" ? "#fff6d0" : C.yel} o={0.5 + 0.3 * p} />}
      <ellipse cx={600} cy={1610} rx={330} ry={24} fill={C.ink} opacity={0.18} />
      <g transform={at(380, 1610, 0.7)}>
        <ManSide t={0} walk={0} fall={1} reach={1} />
      </g>
      <Dust t={t} y0={1200} h={500} n={12} color={warm ? C.yelL : C.cream} />
      {light === "gold" &&
        Array.from({ length: 24 }, (_, k) => {
          const y = 1900 - ((t * (5 + rnd(k) * 5) + rnd(k + 3) * 1500) % 1600);
          return <circle key={k} cx={rnd(k + 7) * 1080} cy={y} r={4 + rnd(k) * 6} fill={C.yelL} opacity={0.85} />;
        })}
    </g>
  );
};

const townMoveShot = (good: boolean) => (t: number, len: number) => {
  const p = io(t / len);
  const s = good ? 0.6 + 0.6 * p : 1.1 - 0.65 * p;
  return (
    <g transform={cam(540, 1100, 1.05, t, 5)}>
      <Sky id={`tm-${good}`} top={good ? C.sky : "#0e1240"} bottom={good ? "#f3b07a" : C.purple} />
      <Town x={540} y={1150 + (good ? 80 * p : -40 * p)} s={s} good={good} t={t} />
      <Ground y={1150} seed={good ? 1 : 2} color={good ? C.pink : C.blueD} shade={good ? C.pinkD : C.night} />
      {Array.from({ length: 16 }, (_, k) => {
        const a = (k / 16) * Math.PI + Math.PI;
        const u = ((t * (good ? 0.05 : -0.05) + rnd(k)) % 1 + 1) % 1;
        const r0 = 200 + u * 1200;
        return <line key={k} x1={540 + Math.cos(a + Math.PI) * r0} y1={1200 - Math.sin(a + Math.PI) * r0 * 0.3 + 100} x2={540 + Math.cos(a + Math.PI) * (r0 + 120)} y2={1200 - Math.sin(a + Math.PI) * (r0 + 120) * 0.3 + 100} stroke={good ? C.cream : C.blueL} strokeWidth={5} opacity={0.6} />;
      })}
    </g>
  );
};

const measureShot = (t: number, len: number) => {
  const up = io(k01(t, 6, len * 0.55));
  const down = io(k01(t, 6, len * 0.9));
  const dash = (x: number, y1: number, y2: number, color: string, p: number) => {
    const y = y1 + (y2 - y1) * p;
    const n = Math.floor(Math.abs(y - y1) / 50);
    return (
      <g>
        <line x1={x} y1={y1} x2={x} y2={y} stroke={color} strokeWidth={12} strokeDasharray="30 20" />
        {Array.from({ length: n }, (_, k) => (
          <line key={k} x1={x - 26} y1={y1 + Math.sign(y2 - y1) * k * 50} x2={x + 26} y2={y1 + Math.sign(y2 - y1) * k * 50} stroke={C.ink} strokeWidth={4} />
        ))}
      </g>
    );
  };
  return (
    <g transform={cam(540, 1000, 0.9 + 0.12 * io(t / len), t, 1, 3 * Math.sin(t / 30))}>
      <rect x={-800} y={-800} width={2680} height={3520} fill={C.pink} />
      <rect x={400} y={-800} width={280} height={3520} fill={C.cream} opacity={0.5} />
      <g transform="translate(540 200) scale(0.5)">
        <Town x={0} y={0} s={1} good t={t} />
      </g>
      <g transform="translate(540 1900) scale(0.5)">
        <Town x={0} y={0} s={1} good={false} t={t} />
      </g>
      {dash(680, 1060, 300, C.yel, up)}
      {dash(680, 1060, 1820, C.blueD, down)}
      <g transform="translate(540 1060) rotate(-90) scale(0.4)">
        <BodyTop />
      </g>
    </g>
  );
};

const alongLineShot = (t: number, len: number) => {
  const p = io(t / len);
  const off = -t * 8;
  return (
    <g transform={cam(540, 1000 - 120 * p, 1.0 + 0.35 * p, t, 2)}>
      <Sky id="al-s" top={C.blue} bottom="#f3b07a" />
      <Town x={540} y={820} s={0.45 + 0.15 * p} good t={t} />
      <Ground y={820} seed={10} />
      <path d="M540 820 L380 2100" stroke={C.yel} strokeWidth={22} strokeDasharray="60 40" strokeDashoffset={off} />
      <path d="M540 820 L700 2100" stroke={C.cream} strokeWidth={10} opacity={0.4} />
    </g>
  );
};

const spanShot = (t: number, len: number) => {
  const p = io(t / len);
  const br = io(k01(t, 8, 22));
  const pulse = 1 + 0.04 * Math.sin(t / 3);
  return (
    <g transform={cam(540, 1080 - 60 * p, 1.05 + 0.25 * p, t, 2)}>
      <rect x={-800} y={-800} width={2680} height={3520} fill={C.pink} />
      {Array.from({ length: 30 }, (_, k) => (
        <ellipse key={k} cx={rnd(k) * 1900 - 400} cy={rnd(k + 9) * 2600 - 300} rx={8 + rnd(k + 1) * 16} ry={6 + rnd(k + 2) * 8} fill={C.pinkD} stroke={C.ink} strokeWidth={3} />
      ))}
      <Glow id="sp-g" cx={540} cy={0} r={1100} color={C.yel} o={0.4 + 0.2 * p} />
      {/* the halfway line on the road */}
      <path d="M-300 900 L1400 900" stroke={C.cream} strokeWidth={14} strokeDasharray="50 30" />
      <path d="M-300 900 L1400 900" stroke={C.ink} strokeWidth={3} strokeDasharray="50 30" />
      <g transform="translate(540 1230)">
        <HandTop />
      </g>
      {br > 0 && (
        <g opacity={br} transform={`translate(760 0) scale(${pulse} 1)`}>
          <path d={`M0 ${905} L40 905 L40 ${905 - 230 * br} L0 ${905 - 230 * br}`} stroke={C.yel} strokeWidth={14} fill="none" />
          <path d={`M0 ${905} L40 905 L40 ${905 - 230 * br} L0 ${905 - 230 * br}`} stroke={C.ink} strokeWidth={4} fill="none" />
        </g>
      )}
    </g>
  );
};

const lightRiseShot = (t: number, len: number) => {
  const p = io(t / len);
  return (
    <g transform={cam(540, 1300 - 700 * p, 1.2 - 0.25 * p, t, 2)}>
      <Sky id="lr-s" top="#f4a35a" bottom={C.yelL} />
      <Glow id="lr-g" cx={540} cy={900} r={1000 + 400 * p} color="#fff6d0" o={0.5 + 0.4 * p} />
      <Town x={540} y={1100} s={0.7} good t={t} />
      <Ground y={1100} seed={13} color={C.pinkL} shade={C.pink} />
      <g transform="translate(540 1500) scale(0.45)">
        <BodyTop />
      </g>
      {Array.from({ length: 30 }, (_, k) => {
        const y = 1900 - (((t * (6 + rnd(k) * 6) + rnd(k + 3) * 1600) % 1700));
        return <circle key={k} cx={rnd(k + 7) * 1080} cy={y} r={4 + rnd(k) * 6} fill={C.yelL} opacity={0.8} />;
      })}
    </g>
  );
};

const dawnTownShot = (t: number, len: number) => {
  const p = io(t / len);
  return (
    <g transform={cam(540, 1050, 1.3 - 0.25 * p, t, 2)}>
      <Sky id="dt-s" top={C.sky} bottom="#f3b07a" />
      <Glow id="dt-g" cx={540} cy={1000} r={900} color={C.yel} o={0.6} />
      {Array.from({ length: 5 }, (_, k) => {
        const x = ((t * 4 + k * 230) % 1300) - 100;
        const y = 500 + k * 60 + Math.sin(t / 5 + k) * 10;
        return <path key={k} d={`M${x} ${y} q20 -18 40 0 q20 -18 40 0`} stroke={C.ink} strokeWidth={5} fill="none" />;
      })}
      <Town x={540} y={1150} s={1.05} good t={t} />
      <Ground y={1150} seed={15} />
      {Array.from({ length: 5 }, (_, c) => (
        <Folk key={c} x={300 + c * 120} y={1300} s={0.6} look={FOLK[c % 4]} bow={Math.max(0, Math.sin(t / 12 - c * 0.4))} />
      ))}
    </g>
  );
};

const openDoorShot = (t: number, len: number) => {
  const p = io(t / Math.min(len, 150));
  return (
    <g transform={cam(540, 1180 - 40 * p, 1.05 + 0.4 * p, t, 1.5)}>
      <rect x={-300} y={-300} width={1680} height={2620} fill={C.blue} />
      <Stars t={t} n={20} h={700} />
      <Glow id="od-s" cx={540} cy={600} r={700} color={C.yelL} o={0.25} />
      <path d="M-300 1250 C200 1200 800 1200 1380 1240 L1380 2400 L-300 2400 Z" fill={C.blueD} stroke={C.ink} strokeWidth={6} />
      <path d="M440 1260 C430 1500 300 1800 100 2400 L1000 2400 C820 1800 680 1500 640 1260 Z" fill={C.pink} stroke={C.ink} strokeWidth={6} />
      <g transform="translate(540 1150) scale(1.05) translate(-560 -1150)">
        <Hut open={1} t={t} seed={33} />
      </g>
      <Glow id="od-d" cx={540} cy={1150} r={500} color={C.yel} o={0.55} />
    </g>
  );
};

// ---------------------------------------------------------------- full-body shots (faces only when the script needs one)
/** Camera x that holds, then pans to each key over `dur` frames; returns [x, speed px/frame]. */
const panX = (t: number, keys: { at: number; x: number }[], dur = 11) => {
  const at = (u: number) => {
    let x = keys[0].x;
    for (let i = 1; i < keys.length; i++) x = x + (keys[i].x - x) * io((u - keys[i].at) / dur);
    return x;
  };
  return [at(t), Math.abs(at(t + 0.5) - at(t - 0.5))] as const;
};
const PanBlur: React.FC<{ id: string; v: number; children: React.ReactNode }> = ({ id, v, children }) => (
  <g>
    <filter id={id} x="-10%" y="-10%" width="120%" height="120%">
      <feGaussianBlur stdDeviation={`${Math.min(45, v * 0.5)} 0`} />
    </filter>
    <g filter={v > 1 ? `url(#${id})` : undefined}>{children}</g>
  </g>
);
const at = (x: number, feet: number, s: number) => `translate(${x - 500 * s} ${feet - 1000 * s}) scale(${s})`;

/** Killing shown only as shadows on a lamp-lit wall: blade rises, falls, the other shadow drops. */
const shadowStrikeShot = (victim: ManLook, wall: "night" | "hut") => (t: number, len: number) => {
  const raise = io(k01(t, 2, 9));
  const swing = io(k01(t, 10, 13));
  const drop = io(k01(t, 13, 24));
  const reach = 0.3 + 1.4 * raise - 1.3 * swing;
  const hit = t > 12 && t < 18;
  return (
    <g transform={cam(540, 960, 1.05 + 0.08 * io(t / len), t, hit ? 12 : 3, hit ? 2 : 0)}>
      <rect x={-600} y={-600} width={2280} height={3120} fill={wall === "hut" ? C.wallPink : C.blue} />
      <g transform="translate(-600 -600)">
        <Bricks w={2280} h={3120} seed={wall === "hut" ? 8 : 3} tint={wall === "hut" ? C.yel : C.wallPink} />
      </g>
      <Glow id={`ss-${wall}`} cx={540} cy={1850} r={1300} color={C.yel} o={0.6 + 0.1 * Math.sin(t * 1.9)} />
      <InkShadow id={`sh-k-${wall}`} transform="matrix(1 0 -0.18 1 0 0)">
        <g transform={at(330, 1700, 1.45)}>
          <ManSide t={t} walk={0} reach={reach} hold="knife" />
        </g>
      </InkShadow>
      <InkShadow id={`sh-v-${wall}`} transform="matrix(1 0 0.12 1 0 0)">
        <g transform={`rotate(${-drop * 78} 820 1700)`}>
          <g transform={`translate(1640 0) scale(-1 1) ${at(820, 1700, 1.4)}`}>
            <ManSide t={t} look={victim} walk={0} reach={1.1 - drop * 0.6} />
          </g>
        </g>
      </InkShadow>
      {hit && <rect x={-600} y={-600} width={2280} height={3120} fill={C.red} opacity={0.18} />}
      <Lamp x={500} y={1880} s={1.2} t={t} />
    </g>
  );
};

/** Hut interior, wide: the killer (left) and the monk (right); the camera pans between them, never cuts. */
const hutPairShot = (t: number, _len: number) => {
  const [fx, v] = panX(t, [{ at: 0, x: 560 }, { at: 12, x: 1560 }, { at: 52, x: 620 }]);
  const nahi = t > 26 && t < 50;
  const angry = io(k01(t, 54, 62));
  const fl = 0.85 + Math.sin(t * 1.3) * 0.1;
  return (
    <g transform={cam(fx, 1060, 1.0 + 0.04 * Math.sin(t / 20), t, 2)}>
      <PanBlur id="hp-b" v={v}>
        <rect x={-700} y={-600} width={3600} height={3200} fill={C.wallPink} />
        <g transform="translate(-700 -600)">
          <Bricks w={3600} h={3200} seed={8} tint={C.yel} />
        </g>
        <path d="M60 600 L60 420 C60 330 260 330 260 420 L260 600 Z" fill={C.night} stroke={C.ink} strokeWidth={7} />
        <circle cx={200} cy={440} r={24} fill={C.moon} />
        <path d="M900 640 L1240 640 L1240 660 L900 660 Z M920 560 C920 520 960 520 960 560 L960 640 L920 640 Z M1000 590 C1000 560 1040 560 1040 590 L1040 640 L1000 640 Z M1100 570 L1150 570 L1145 640 L1105 640 Z" fill={C.pinkD} stroke={C.ink} strokeWidth={5} />
        <rect x={-700} y={1740} width={3600} height={1000} fill={C.pinkD} stroke={C.ink} strokeWidth={7} />
        <path d="M1700 1760 L2300 1760 L2340 1800 L1660 1800 Z" fill={C.cream} stroke={C.ink} strokeWidth={5} />
        <Glow id="hp-g" cx={1060} cy={1700} r={1100} color={C.yel} o={0.5 * fl} />
        <Lamp x={1040} y={1760} s={0.9} t={t} />
        <g transform={at(560, 1760, 1.4)}>
          <ManFull
            t={t}
            mood={{ eye: 0.8, brow: angry ? -1 : 0.4, mouth: 0, turn: 0.6, lookX: 1 }}
            l={angry ? ARMS.fist : ARMS.down}
            r={angry ? ARMS.fist : t < 14 ? ARMS.ask : ARMS.down}
          />
        </g>
        <g transform={at(1560, 1760, 1.4)}>
          <ManFull
            t={t}
            kind="raahib"
            look={RAAHIB}
            mood={{ eye: 0.6, brow: -0.3, mouth: nahi ? 0.4 + 0.4 * Math.abs(Math.sin(t)) : 0, turn: nahi ? Math.sin((t - 26) / 2.2) : -0.6, lookX: -1 }}
            r={nahi ? ARMS.raise : ARMS.down}
            l={ARMS.chest}
          />
        </g>
      </PanBlur>
    </g>
  );
};

/** Night street: the killer walks towards us dragging his sword. */
const nightWalkShot = (t: number, len: number) => {
  const p = io(t / len);
  const s = 0.9 + 0.35 * p;
  return (
    <g transform={cam(540, 1150, 1.0 + 0.1 * p, t, 3)}>
      <Sky id="nw-s" top={C.night} bottom={C.blue} />
      <Moon x={820} y={330} r={100} />
      <g transform="translate(540 1250) scale(1.1)">
        <Town x={0} y={0} s={1} good={false} t={t} />
      </g>
      <Ground y={1250} seed={21} color={C.blueD} shade={C.night} />
      <g transform={at(540, 1500 + 260 * p, s * 0.75)}>
        <ManFull t={t} walk={1} holdR="sword" mood={{ eye: 0.45, brow: -1, mouth: 0 }} r={{ sh: 14, el: 0, open: 0 }} />
      </g>
      {[0, 1, 2].map((k) => (
        <circle key={k} cx={700 + Math.sin(t + k) * 20} cy={1500 + 260 * p + rnd(t + k) * 30} r={4} fill={C.yel} opacity={(t + k) % 3 === 0 ? 1 : 0} />
      ))}
    </g>
  );
};

/** On the hill the sword slips from his hand. */
const hillDropShot = (t: number, len: number) => {
  const p = io(t / len);
  const drop = io(k01(t, 8, 18));
  return (
    <g transform={cam(540, 1150 - 60 * p, 1.1 + 0.25 * p, t, 2)}>
      <Sky id="hd-s" top={C.night} bottom={C.blue} />
      <Stars t={t} />
      <Moon x={560} y={760} r={330} />
      <path d="M-300 1350 C0 1260 300 1230 560 1240 C820 1250 1100 1290 1380 1360 L1380 2400 L-300 2400 Z" fill={C.pink} stroke={C.ink} strokeWidth={7} />
      <path d="M-300 1500 C100 1420 500 1400 1380 1480 L1380 2400 L-300 2400 Z" fill={C.pinkD} opacity={0.55} />
      <g transform={at(540, 1560, 0.6)}>
        <ManFull t={t} mood={{ eye: 0.7, brow: 0.6, mouth: 0, lookY: 1 }} holdR={drop < 0.1 ? "sword" : undefined} r={{ sh: 14, el: -40 * drop, open: drop }} l={ARMS.down} />
      </g>
      {drop >= 0.1 && (
        <g transform={`translate(${650} ${1300 + 240 * drop}) rotate(${drop * 70})`}>
          <path d="M-8 0 L-4 200 L8 200 L8 0 Z" fill={C.moon} stroke={C.ink} strokeWidth={4} />
          <rect x={-30} y={-6} width={60} height={10} fill={C.yel} stroke={C.ink} strokeWidth={3} />
        </g>
      )}
      <Dust t={t} y0={1150} h={700} />
    </g>
  );
};

/** Low angle: he looks up at the sky, hands open: "can I still repent?" */
const askSkyShot = (t: number, len: number) => {
  const p = io(t / len);
  const up = io(k01(t, 2, 14));
  return (
    <g transform={cam(540, 1100 - 120 * p, 0.95 + 0.2 * p, t, 2, -2)}>
      <Sky id="as-s" top={C.night} bottom={C.blueL} />
      <Stars t={t} n={50} h={1400} />
      <Moon x={760} y={420} r={150} />
      <path d="M-300 1700 C200 1640 800 1640 1380 1700 L1380 2400 L-300 2400 Z" fill={C.pink} stroke={C.ink} strokeWidth={7} />
      <g transform={at(540, 1760, 1.05)}>
        <ManFull
          t={t}
          mood={{ eye: 0.9, brow: 0.9, mouth: 0.25 * up, lookY: -1 }}
          l={{ sh: 10 + 60 * up, el: -30 * up, open: 1 }}
          r={{ sh: 10 + 60 * up, el: -30 * up, open: 1 }}
        />
      </g>
    </g>
  );
};

/** Day street: people turn away as he passes (he keeps asking). */
const streetAskShot = (t: number, len: number) => {
  const x = 120 + 760 * (t / len);
  return (
    <g transform={cam(x + 60, 1150, 1.05, t, 2)}>
      <Sky id="sa-s" top={C.sky} bottom={C.blueL} />
      <g transform="translate(560 1300) scale(1.25)">
        <Town x={0} y={0} s={1} good t={t} />
      </g>
      <Ground y={1300} seed={5} color={C.cream} shade="#cdbd98" />
      {[300, 700, 1080].map((px, k) => {
        const away = io(k01(x, px - 260, px - 120));
        return (
          <g key={k} transform={at(px, 1520, 0.48)}>
            <ManFull t={t + k * 9} kind="folk" look={FOLK[k]} mood={{ eye: 0.7, brow: -0.4, mouth: 0, turn: (k % 2 ? 1 : -1) * away, lookX: (k % 2 ? 1 : -1) * away }} r={away > 0.5 ? ARMS.raise : ARMS.down} />
          </g>
        );
      })}
      <g transform={at(x, 1600, 0.5)}>
        <ManSide t={t} />
      </g>
    </g>
  );
};

/** Street: pan from the asking killer to the scholar at his door, who answers "Haan!" */
const streetPairShot = (t: number, _len: number) => {
  const [fx, v] = panX(t, [{ at: 0, x: 520 }, { at: 16, x: 1500 }]);
  const haan = t > 40 && t < 62;
  return (
    <g transform={cam(fx, 1080, 1.0, t, 2)}>
      <PanBlur id="sp-b" v={v}>
        <Sky id="sp-s" top={C.sky} bottom={C.blueL} />
        <Glow id="sp-g" cx={1500} cy={500} r={800} color={C.yelL} o={0.5} />
        <rect x={-700} y={600} width={3600} height={1200} fill={C.wallPink} stroke={C.ink} strokeWidth={6} />
        <g transform="translate(-700 600)">
          <Bricks w={3600} h={1200} seed={14} tint={C.yel} />
        </g>
        <path d="M1320 1780 L1320 1180 C1320 1050 1680 1050 1680 1180 L1680 1780 Z" fill={C.brown} stroke={C.ink} strokeWidth={7} />
        <path d="M1290 1780 L1290 1170 C1290 1010 1710 1010 1710 1170 L1710 1780" stroke={C.cream} strokeWidth={14} fill="none" />
        <Ground y={1780} seed={5} color={C.cream} shade="#cdbd98" />
        <g transform={at(520, 1800, 1.35)}>
          <ManFull t={t} mood={{ eye: 0.85, brow: 0.7, mouth: 0, turn: 0.6, lookX: 1 }} r={ARMS.ask} />
        </g>
        <g transform={at(1500, 1790, 1.35)}>
          <ManFull t={t} kind="aalim" look={AALIM} mood={{ eye: 0.85, brow: 0.4, mouth: haan ? 0.6 : 0, smile: 0.7, turn: -0.5, lookX: -1 }} r={haan ? ARMS.raise : ARMS.down} l={ARMS.chest} sway={haan ? Math.sin(t / 2) * 1.5 : 0} />
        </g>
      </PanBlur>
    </g>
  );
};

/** The scholar talks (open hands), the killer listens in the foreground. */
const scholarTalkShot = (t: number, len: number) => {
  const p = io(t / len);
  const g = Math.sin(t / 9) > 0;
  return (
    <g transform={cam(560, 1150, 1.0 + 0.15 * p, t, 2)}>
      <Sky id="st2-s" top={C.sky} bottom={C.blueL} />
      <rect x={-700} y={560} width={3600} height={1300} fill={C.wallPink} stroke={C.ink} strokeWidth={6} />
      <g transform="translate(-700 560)">
        <Bricks w={3600} h={1300} seed={15} tint={C.yel} />
      </g>
      <Ground y={1650} seed={5} color={C.cream} shade="#cdbd98" />
      <g transform={at(640, 1680, 1.05)}>
        <ManFull t={t} kind="aalim" look={AALIM} mood={{ eye: 0.85, brow: 0.3, mouth: 0.3 + 0.4 * Math.abs(Math.sin(t * 0.8)), smile: 0.3, turn: -0.3, lookX: -0.6 }} r={g ? ARMS.ask : ARMS.raise} l={g ? ARMS.chest : ARMS.ask} />
      </g>
      <g transform={at(220, 2150, 1.3)}>
        <ManBack t={t} walk={0} />
      </g>
    </g>
  );
};

/** The scholar points; the camera follows his arm to the good town far away. */
const pointPanShot = (t: number, _len: number) => {
  const [fx, v] = panX(t, [{ at: 0, x: 520 }, { at: 14, x: 1700 }], 16);
  return (
    <g transform={cam(fx, 1100, 1.0, t, 2)}>
      <PanBlur id="pp-b" v={v}>
        <Sky id="pp-s" top={C.sky} bottom="#f0a070" />
        <Town x={1800} y={1250} s={0.6} good t={t} />
        <Ground y={1250} seed={9} />
        <path d="M520 1700 C900 1500 1400 1330 1800 1260" stroke={C.cream} strokeWidth={40} opacity={0.4} fill="none" />
        <g transform={at(520, 1740, 1.25)}>
          <ManFull t={t} kind="aalim" look={AALIM} mood={{ eye: 0.85, brow: 0.3, mouth: 0.4, turn: 0.6, lookX: 1 }} r={ARMS.point} l={ARMS.down} />
        </g>
      </PanBlur>
    </g>
  );
};

/** At the start of the road: back view, the good town glowing far ahead. */
const roadStartShot = (t: number, len: number) => {
  const p = io(t / len);
  return (
    <g transform={cam(540, 1250 - 200 * p, 1.15 - 0.15 * p, t, 2)}>
      <Sky id="rs-s" top={C.blue} bottom="#f3b07a" />
      <Town x={540} y={1150} s={0.5} good t={t} />
      <Ground y={1150} seed={8} />
      <path d="M520 1150 L200 2300 L880 2300 L560 1150 Z" fill={C.cream} opacity={0.4} />
      <g transform={at(540, 2000, 0.8)}>
        <ManBack t={t} walk={0.3} />
      </g>
      <Dust t={t} y0={1200} h={800} n={10} />
    </g>
  );
};

/** Death catches him: he stops, hand on the chest, staggers. */
const clutchShot = (t: number, len: number) => {
  const p = io(t / len);
  const k = io(k01(t, 4, 18));
  return (
    <g transform={cam(540, 1150, 1.1 + 0.2 * p, t, 3 + 5 * k, 3 * k)}>
      <Sky id="cl-s" top={C.blue} bottom="#f0a070" />
      <Town x={980} y={1200} s={0.35} good t={t} />
      <Ground y={1200} seed={4} />
      <g transform={at(540, 1760, 1.05)}>
        <ManFull t={t} mood={{ eye: 1 - 0.7 * k, brow: 1, mouth: 0.6 * k }} l={k > 0.2 ? ARMS.chest : ARMS.down} r={{ sh: 20 + 30 * k, el: -20, open: 1 }} sway={Math.sin(t / 3) * 4 * k + 5 * k} />
      </g>
      <Dust t={t} y0={1200} h={600} n={8} />
    </g>
  );
};

/** The fall, side view: knees buckle, he falls forward towards the town; the arm reaches out. */
const fallSideShot = (t: number, len: number) => {
  const fall = io(k01(t, 2, len * 0.75));
  const reach = io(k01(t, len * 0.55, len));
  const thud = k01(t, len * 0.62, len * 0.9);
  return (
    <g transform={cam(560, 1300, 1.25 + 0.15 * io(t / len), t, thud > 0 && thud < 0.4 ? 10 : 2, -2)}>
      <Sky id="fs-s" top={C.blue} bottom="#f0a070" />
      <Town x={1250} y={1250} s={0.45} good t={t} />
      <Town x={-200} y={1250} s={0.3} good={false} t={t} />
      <Ground y={1250} seed={4} />
      <ellipse cx={560} cy={1720} rx={260} ry={26} fill={C.ink} opacity={0.18} />
      <g transform={at(380, 1720, 0.7)}>
        <ManSide t={t} walk={0.4 * (1 - fall)} fall={fall} reach={reach} />
      </g>
      {thud > 0 && thud < 1 && [0, 1, 2, 3, 4].map((j) => <circle key={j} cx={420 + j * 90} cy={1710 - thud * 80 - (j % 2) * 30} r={30 + thud * 60} fill={C.cream} opacity={0.6 * (1 - thud)} />)}
    </g>
  );
};

// ---------------------------------------------------------------- scenes (nominal = Urdu voice)
const R = {
  s1: [0, 150],
  s2: [150, 344],
  s3: [344, 737],
  s4: [737, 965],
  s5: [965, 1208],
  s6: [1208, 1420],
  s7: [1420, 1650],
  s8: [1650, 1942],
} as const;

// Shots and cues below are written on the first plan (R); every scene turned out 6 frames longer (last gap +
// tail), so N() moves an old frame into the final timeline.
const KEYS = Object.keys(R) as (keyof typeof R)[];
const N = (x: number) => {
  const i = Math.max(0, KEYS.findIndex((k) => x >= R[k][0] && x < R[k][1]));
  return x + (i < 0 ? 0 : i) * 6;
};
const RN = (id: keyof typeof R): [number, number] => {
  const i = KEYS.indexOf(id);
  return [R[id][0] + i * 6, R[id][1] + i * 6 + 6];
};
const scene = (id: keyof typeof R, beat: number, shots: InkShot[]): SceneVisual => {
  const range = RN(id);
  const moved = shots.map((sh) => ({ ...sh, at: N(sh.at) }));
  return { nominal: range, beats: [null, beat], render: (f) => <InkShots f={f} id={id} range={range} shots={moved} /> };
};

const HARD = (t: number): Mood => ({ eye: (0.55 - 0.12 * io(k01(t, 8, 30))) * blinkAt(t, 22), brow: -0.6 - 0.4 * io(k01(t, 5, 28)), lookX: 0.25, lookY: 0.1, mouth: 0 });
const SOFT = (t: number): Mood => ({ eye: (0.75 + 0.2 * k01(t, 0, 25)) * blinkAt(t, 18), brow: 0.2 + 0.8 * io(k01(t, 4, 25)), lookX: -0.4 + 0.5 * io(k01(t, 8, 30)), lookY: -0.6, mouth: 0.25 * io(k01(t, 14, 26)) });

const visualsScenes: Record<string, SceneVisual> = {
  "s1-hook": scene("s1", 85, [
    { at: 0, draw: shadowStrikeShot(FOLK[1], "night") },
    { at: 30, draw: nightWalkShot },
    { at: 56, draw: tallyShot(99, { drawAt: 14 }), dir: "v" },
    { at: 88, draw: hillDropShot },
    { at: 118, draw: askSkyShot, dir: "v" },
  ]),
  "s2-raahib": scene("s2", 102, [
    { at: 150, draw: hutApproach },
    { at: 196, draw: hutPairShot },
    { at: 262, draw: shadowStrikeShot(RAAHIB, "hut"), dir: "v" },
    { at: 292, draw: lampShot },
    { at: 312, draw: tallyShot(100, { drawAt: 6, light: "red" }), dir: "v" },
  ]),
  "s3-aalim": scene("s3", 152, [
    { at: 344, draw: feetShot("town") },
    { at: 376, draw: streetAskShot },
    { at: 430, draw: streetPairShot, dir: "v" },
    { at: 496, draw: scholarTalkShot },
    { at: 560, draw: pointPanShot },
    { at: 610, draw: worshipShot, dir: "v" },
    { at: 670, draw: badTownShot },
    { at: 705, draw: roadStartShot, dir: "v" },
  ]),
  "s4-safar": scene("s4", 128, [
    { at: 737, draw: feetShot("road", 1.4) },
    { at: 780, draw: roadShot, dir: "v" },
    { at: 822, draw: clutchShot },
    { at: 865, draw: fallSideShot },
    { at: 925, draw: reachShot, dir: "v" },
  ]),
  "s5-jhagda": scene("s5", 111, [
    { at: 965, draw: topDownShot },
    { at: 1025, draw: skySplitShot, dir: "v" },
    { at: 1076, draw: lyingShot("warm") },
    { at: 1140, draw: tallyShot(100, { light: "red", focusLast: false }), dir: "v" },
  ]),
  "s6-naap": scene("s6", 147, [
    { at: 1208, draw: townMoveShot(true) },
    { at: 1285, draw: townMoveShot(false) },
    { at: 1355, draw: measureShot, dir: "v" },
  ]),
  "s7-baalisht": scene("s7", 146, [
    { at: 1420, draw: alongLineShot },
    { at: 1478, draw: spanShot, dir: "v" },
    { at: 1566, draw: lightRiseShot },
    { at: 1615, draw: lyingShot("gold") },
  ]),
  "s8-ending": scene("s8", 118, [
    { at: 1650, draw: dawnTownShot },
    { at: 1712, draw: tallyShot(100, { light: "gold", fade: true, focusLast: false }), dir: "v" },
    { at: 1768, draw: openDoorShot },
  ]),
};

// ---------------------------------------------------------------- overlay: grain, hook, span label, end card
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

const Overlay: React.FC<{ f: number; lang: "ur" | "en" }> = ({ f, lang }) => (
  <AbsoluteFill>
    <InkGrain f={f} />
    {f < 80 && (
      <AbsoluteFill style={{ alignItems: "center", paddingTop: 230 }}>
        <div style={{ ...textStyle(120), transform: `scale(${pop(f, 0)})` }}>{tr(lang, { ur: "99 qatl…", en: "99 murders…" })}</div>
        {f > 38 && <div style={{ ...textStyle(96), marginTop: 10, transform: `scale(${pop(f, 38)})` }}>{tr(lang, { ur: "tauba?", en: "forgiven?" })}</div>}
      </AbsoluteFill>
    )}
    {f >= N(1490) && f < N(1566) && (
      <AbsoluteFill style={{ alignItems: "flex-end", paddingTop: 640, paddingRight: 60 }}>
        <div style={{ ...textStyle(64), transform: `scale(${pop(f, N(1490))})` }}>{tr(lang, { ur: "1 baalisht", en: "1 hand-span" })}</div>
      </AbsoluteFill>
    )}
    {f >= N(1790) && (
      <AbsoluteFill style={{ alignItems: "center", paddingTop: 300, opacity: Math.min(1, (f - N(1790)) / 10) }}>
        <div style={{ ...textStyle(92), maxWidth: 900, lineHeight: 1.1 }}>{tr(lang, { ur: "Tauba ka darwaza khula hai.", en: "The door of repentance is open." })}</div>
        <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 34, color: C.cream, marginTop: 24, textShadow: `0 2px 6px ${C.ink}` }}>
          Sahih Muslim 2766 · Sahih al-Bukhari 3470
        </div>
      </AbsoluteFill>
    )}
  </AbsoluteFill>
);

// ---------------------------------------------------------------- sounds (nominal frames)
const s = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/${file}`, at: N(at), volume, until: until === undefined ? undefined : N(until - 1) + 1 });
const WHOOSH = [30, 56, 88, 118, 150, 196, 262, 292, 312, 344, 376, 430, 496, 560, 610, 670, 705, 737, 780, 822, 865, 925, 965, 1025, 1076, 1140, 1208, 1285, 1355, 1420, 1478, 1566, 1615, 1650, 1712, 1768];

export const sauQatlKiTaubaVisuals: FilmVisuals = {
  scenes: visualsScenes,
  sfx: [
    ...WHOOSH.map((at) => ({ file: "sfx/whoosh.wav", at: N(at) - 4, volume: 0.35 })),
    s("heartbeat-slow.mp3", 0, 0.5, 150),
    s("whoosh.wav", 9, 0.6),
    s("impact.wav", 12, 0.55),
    s("boom.mp3", 82, 0.45),
    s("scrape.wav", 68, 0.7, 88),
    s("breeze.mp3", 85, 0.45, 150),
    s("crickets.mp3", 150, 0.35, 200),
    s("door.mp3", 180, 0.6, 200),
    s("fire-crackle.mp3", 200, 0.35, 252),
    s("heartbeat.mp3", 250, 0.5, 262),
    s("whoosh.wav", 271, 0.6),
    s("impact.wav", 274, 0.6),
    s("sand-thud.mp3", 297, 0.5),
    s("scrape.wav", 316, 0.7, 344),
    s("boom.mp3", 320, 0.55),
    s("step-sand.mp3", 344, 0.6, 385),
    s("village-ambience.mp3", 430, 0.35, 610),
    s("chime.wav", 470, 0.35),
    s("desert-wind.mp3", 670, 0.4, 705),
    s("step-sand.mp3", 737, 0.7, 785),
    s("breeze.mp3", 785, 0.4, 830),
    s("heartbeat.mp3", 830, 0.6, 865),
    s("sand-thud.mp3", 902, 0.8),
    s("desert-wind.mp3", 915, 0.4, 1025),
    s("thunder.mp3", 1030, 0.5),
    s("shimmer.wav", 1076, 0.35),
    s("thunder.mp3", 1150, 0.5),
    s("rumble.mp3", 1208, 0.45, 1355),
    s("shimmer.wav", 1360, 0.4),
    s("shimmer.wav", 1500, 0.45),
    s("chime.wav", 1570, 0.55),
    s("birds.mp3", 1650, 0.35, 1712),
    s("chime.wav", 1772, 0.5),
  ],
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
};
