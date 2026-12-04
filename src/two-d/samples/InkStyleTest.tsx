// Style test (owner, 2026-12-04): 10 s hook in the "ink + 3 colours" look of the owner's reference Short
// (AI-made: cobalt blue / salmon pink / mustard, thick ink lines, extreme close-ups, a push-in on every shot,
// whip-pans instead of cuts, 2-3 word yellow captions). Everything here is code: SVG drawings, "line boil"
// (ink lines wobble a little every 3 frames like hand drawing), paper grain, camera moves and whips.
// Story: the man who killed 99 (Sahih Muslim 2766, https://sunnah.com/muslim:2766). Silent test: the voice comes
// with the real film; captions show the English narration. No Prophet, angel or Companion appears.

import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";

export const INK_TEST_FRAMES = 300;

// ---------- palette (from the reference) ----------
const C = {
  ink: "#1b1530",
  night: "#16236a",
  blue: "#2648b4",
  blueD: "#1c3289",
  blueL: "#4a6fd8",
  pink: "#ee8676",
  pinkD: "#d4625c",
  pinkL: "#f7a896",
  wallPink: "#e9837f",
  yel: "#f5c64f",
  yelL: "#fde39a",
  cream: "#f2e5c6",
  teal: "#2f6f79",
  tealD: "#214f58",
  wrap: "#2c3c94",
  wrapL: "#4b5fc0",
  stub: "#8a76b8",
  moon: "#dfe8ff",
};

const SHOTS = [0, 40, 85, 135, 180, 235, 300];
const WHIP_DIR: ("h" | "v")[] = ["h", "v", "h", "h", "v"];
const H = 5; // half length of a whip in frames

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const k01 = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const io = (x: number) => Easing.inOut(Easing.cubic)(clamp01(x));
const rnd = (i: number) => {
  const h = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
  return h - Math.floor(h);
};
const shake = (t: number, a: number, s = 0) => [Math.sin(t / 3.1 + s) * a + Math.sin(t / 1.7 + s * 2) * a * 0.4, Math.cos(t / 2.7 + s) * a * 0.8];

/** Camera: look at (fx,fy) with zoom s, plus hand-held shake. */
const cam = (fx: number, fy: number, s: number, t: number, sh = 3, rot = 0) => {
  const [dx, dy] = shake(t, sh);
  return `translate(${540 + dx} ${960 + dy}) rotate(${rot}) scale(${s}) translate(${-fx} ${-fy})`;
};

// ---------- shot wrapper: whip-pan in/out, line boil, motion blur ----------
const Shot: React.FC<{ i: number; f: number; render: (t: number) => React.ReactNode }> = ({ i, f, render }) => {
  const start = SHOTS[i];
  const end = SHOTS[i + 1];
  if (f < start - H || f >= end + H) return null;
  let x = 0;
  let y = 0;
  let blur = 0;
  const pan = (dir: "h" | "v", off: number) => (dir === "h" ? (x = off) : (y = off));
  if (i > 0 && f < start + H) {
    const s = io((f - (start - H)) / (2 * H));
    pan(WHIP_DIR[i - 1], (1 - s) * (WHIP_DIR[i - 1] === "h" ? 1080 : 1920));
    blur = Math.sin(Math.PI * s) * 70;
  }
  if (i < SHOTS.length - 2 && f >= end - H) {
    const s = io((f - (end - H)) / (2 * H));
    pan(WHIP_DIR[i], -s * (WHIP_DIR[i] === "h" ? 1080 : 1920));
    blur = Math.sin(Math.PI * s) * 70;
  }
  const dir = WHIP_DIR[Math.min(i, WHIP_DIR.length - 1)];
  const seed = Math.floor(f / 3);
  return (
    <AbsoluteFill style={{ transform: `translate(${x}px, ${y}px)`, overflow: "hidden" }}>
      <svg viewBox="0 0 1080 1920" width={1080} height={1920}>
        <defs>
          <filter id={`fx${i}`} x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves={2} seed={seed} result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale={5} xChannelSelector="R" yChannelSelector="G" result="d" />
            <feGaussianBlur in="d" stdDeviation={dir === "h" ? `${blur} 0` : `0 ${blur}`} />
          </filter>
        </defs>
        <g filter={`url(#fx${i})`}>{render(f - start)}</g>
      </svg>
    </AbsoluteFill>
  );
};

// ---------- backgrounds ----------
const Bricks: React.FC<{ w: number; h: number; seed: number }> = ({ w, h, seed }) => {
  const rows = Math.ceil(h / 118);
  const out: React.ReactNode[] = [];
  for (let r = 0; r < rows; r++) {
    const off = r % 2 ? 140 : 0;
    out.push(<line key={`r${r}`} x1={0} y1={r * 118} x2={w} y2={r * 118 + (rnd(r + seed) - 0.5) * 8} stroke={C.ink} strokeWidth={3} opacity={0.55} />);
    for (let c = -1; c < w / 280 + 1; c++) {
      const x = c * 280 + off + (rnd(r * 31 + c + seed) - 0.5) * 30;
      out.push(<line key={`v${r}-${c}`} x1={x} y1={r * 118} x2={x + 4} y2={r * 118 + 118} stroke={C.ink} strokeWidth={3} opacity={0.5} />);
      if (rnd(r * 7 + c * 3 + seed) > 0.72)
        out.push(<rect key={`p${r}-${c}`} x={x + 10} y={r * 118 + 10} width={250} height={98} fill={C.wallPink} opacity={0.35} />);
      if (rnd(r * 13 + c * 5 + seed) > 0.8)
        out.push(<path key={`k${r}-${c}`} d={`M${x + 60} ${r * 118 + 30} l25 22 l-12 26 l30 18`} stroke={C.ink} strokeWidth={2.5} fill="none" opacity={0.6} />);
    }
  }
  return <g>{out}</g>;
};

const Moon: React.FC<{ x: number; y: number; r: number }> = ({ x, y, r }) => (
  <g>
    <circle cx={x} cy={y} r={r * 1.5} fill={C.blueL} opacity={0.25} />
    <circle cx={x} cy={y} r={r} fill={C.moon} />
    <circle cx={x - r * 0.3} cy={y - r * 0.2} r={r * 0.18} fill="#c7d3f5" />
    <circle cx={x + r * 0.35} cy={y + r * 0.25} r={r * 0.12} fill="#c7d3f5" />
    <circle cx={x + r * 0.1} cy={y - r * 0.45} r={r * 0.08} fill="#c7d3f5" />
  </g>
);

const NightWall: React.FC<{ t: number; glow?: number }> = ({ t, glow = 1 }) => {
  const fl = 0.8 + Math.sin(t * 0.9) * 0.1 + Math.sin(t * 2.3) * 0.08;
  return (
    <g>
      <rect x={-400} y={-400} width={1880} height={2720} fill={C.blue} />
      <g transform="translate(-400 -400)">
        <Bricks w={1880} h={2720} seed={3} />
      </g>
      <Moon x={170} y={330} r={90} />
      <radialGradient id="torch" cx="0.9" cy="0.35" r="0.6">
        <stop offset="0" stopColor={C.yel} stopOpacity={0.55 * fl * glow} />
        <stop offset="1" stopColor={C.yel} stopOpacity={0} />
      </radialGradient>
      <rect x={-400} y={-400} width={1880} height={2720} fill="url(#torch)" />
    </g>
  );
};

// ---------- the man's face (front, extreme close-up). Local box 1000x1000, face centre ~ (500,540) ----------
type Mood = { eye: number; brow: number; lookX: number; lookY: number; mouth: number };

const Eye: React.FC<{ cx: number; cy: number; side: -1 | 1; m: Mood; id: string }> = ({ cx, cy, side, m, id }) => {
  const o = m.eye;
  const almond = `M${cx - 52} ${cy} C${cx - 26} ${cy - 30 * o} ${cx + 26} ${cy - 30 * o} ${cx + 52} ${cy} C${cx + 26} ${cy + 20 * o} ${cx - 26} ${cy + 20 * o} ${cx - 52} ${cy} Z`;
  const inX = cx - side * 50;
  const outX = cx + side * 58;
  const inY = cy - 56 - 16 * m.brow;
  const outY = cy - 60 + 8 * m.brow;
  return (
    <g>
      <clipPath id={id}>
        <path d={almond} />
      </clipPath>
      <path d={almond} fill={C.cream} />
      <g clipPath={`url(#${id})`}>
        <circle cx={cx + m.lookX * 16} cy={cy - 2 + m.lookY * 6} r={12} fill={C.ink} />
        <circle cx={cx + m.lookX * 16 + 4} cy={cy - 6 + m.lookY * 6} r={3.5} fill="#fff" />
        <path d={`M${cx - 60} ${cy - 40} L${cx + 60} ${cy - 40} L${cx + 60} ${cy - 22 * o + 6} L${cx - 60} ${cy - 22 * o + 6} Z`} fill={C.pinkD} opacity={0.55} />
      </g>
      <path d={`M${cx - 54} ${cy + 1} C${cx - 26} ${cy - 31 * o} ${cx + 26} ${cy - 31 * o} ${cx + 54} ${cy + 1}`} stroke={C.ink} strokeWidth={8} fill="none" strokeLinecap="round" />
      <path d={`M${cx - 46} ${cy + 3} C${cx - 22} ${cy + 20 * o} ${cx + 22} ${cy + 20 * o} ${cx + 46} ${cy + 3}`} stroke={C.ink} strokeWidth={3.5} fill="none" />
      {/* lid crease, bags, crow's feet */}
      <path d={`M${cx - 44} ${cy - 30 * o - 6} C${cx - 10} ${cy - 44 * o - 8} ${cx + 20} ${cy - 42 * o - 8} ${cx + 48} ${cy - 24 * o - 6}`} stroke={C.ink} strokeWidth={3} fill="none" />
      <path d={`M${cx - 40} ${cy + 26} C${cx - 10} ${cy + 40} ${cx + 18} ${cy + 40} ${cx + 44} ${cy + 24}`} stroke={C.ink} strokeWidth={2.5} fill="none" />
      <path d={`M${cx - 30} ${cy + 42} C${cx - 4} ${cy + 52} ${cx + 16} ${cy + 52} ${cx + 36} ${cy + 40}`} stroke={C.ink} strokeWidth={2} fill="none" opacity={0.7} />
      {[0, 1, 2].map((k) => (
        <path key={k} d={`M${outX + side * 4} ${cy - 6 + k * 12} l${side * 26} ${-8 + k * 9}`} stroke={C.ink} strokeWidth={2.5} />
      ))}
      {/* brow: a thick tapered slab with hair strokes */}
      <path
        d={`M${outX} ${outY - 4} Q${(inX + outX) / 2} ${Math.min(inY, outY) - 22} ${inX} ${inY - 10} L${inX} ${inY + 14} Q${(inX + outX) / 2} ${Math.min(inY, outY) + 2} ${outX} ${outY + 8} Z`}
        fill={C.ink}
      />
      {[0, 1, 2, 3, 4, 5].map((k) => {
        const u = k / 5;
        const bx = outX + (inX - outX) * u;
        const by = outY + (inY - outY) * u - 14;
        return <line key={k} x1={bx} y1={by} x2={bx - side * 10} y2={by - 12} stroke={C.ink} strokeWidth={3} />;
      })}
    </g>
  );
};

const Stubble: React.FC<{ clip: string }> = ({ clip }) => {
  const d: React.ReactNode[] = [];
  for (let k = 0; k < 220; k++) {
    const x = 290 + rnd(k) * 420;
    const y = 590 + rnd(k + 500) * 260;
    d.push(<line key={k} x1={x} y1={y} x2={x + (rnd(k + 900) - 0.5) * 6} y2={y + 9} stroke={C.ink} strokeWidth={2.4} opacity={0.75} />);
  }
  return <g clipPath={`url(#${clip})`}>{d}</g>;
};

const BIG_HEAD = "M300 390 C300 230 700 230 700 390 L716 560 C722 700 625 830 500 838 C375 830 278 700 284 560 Z";
const BEARD = "M288 585 C296 705 380 840 500 846 C620 840 704 705 712 585 C694 640 646 690 604 700 C562 690 438 690 396 700 C354 690 306 640 288 585 Z";

const InkFace: React.FC<{ m: Mood; id: string; breath?: number }> = ({ m, id, breath = 0 }) => {
  const mouthY = 690;
  const corner = 10 - m.mouth * 4;
  return (
    <g>
      {/* shoulders, tunic */}
      <path d={`M40 1300 C80 1010 230 930 360 900 L640 900 C770 930 920 1010 960 1300 Z`} fill={C.teal} stroke={C.ink} strokeWidth={7} transform={`translate(0 ${breath})`} />
      <path d="M380 900 L500 1040 L620 900" fill={C.cream} stroke={C.ink} strokeWidth={6} transform={`translate(0 ${breath})`} />
      <path d="M200 1000 C240 1080 250 1180 240 1300 M800 1000 C760 1080 750 1180 760 1300" stroke={C.tealD} strokeWidth={6} fill="none" />
      {/* neck */}
      <path d="M400 760 L410 920 C450 960 550 960 590 920 L600 760 Z" fill={C.pinkD} stroke={C.ink} strokeWidth={6} />
      {/* ears */}
      <ellipse cx={290} cy={560} rx={34} ry={58} fill={C.pink} stroke={C.ink} strokeWidth={6} />
      <ellipse cx={710} cy={560} rx={34} ry={58} fill={C.pink} stroke={C.ink} strokeWidth={6} />
      <path d="M282 535 C270 560 278 590 292 600 M718 535 C730 560 722 590 708 600" stroke={C.ink} strokeWidth={3} fill="none" />
      {/* yellow rim light (right side) then the head */}
      <clipPath id={`${id}-rim`}>
        <rect x={620} y={240} width={200} height={250} />
      </clipPath>
      <path d={BIG_HEAD} fill="none" stroke={C.yel} strokeWidth={22} transform="translate(9 0)" clipPath={`url(#${id}-rim)`} />
      <path d={BIG_HEAD} fill={C.pink} stroke={C.ink} strokeWidth={7} />
      {/* shade on the left cheek with hatching */}
      <clipPath id={`${id}-head`}>
        <path d={BIG_HEAD} />
      </clipPath>
      <g clipPath={`url(#${id}-head)`}>
        <path d="M284 380 C330 470 350 620 420 830 L250 830 Z" fill={C.pinkD} opacity={0.45} />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => (
          <line key={k} x1={300 + k * 9} y1={430 + k * 40} x2={330 + k * 9} y2={455 + k * 40} stroke={C.ink} strokeWidth={2.2} opacity={0.6} />
        ))}
        <path d="M640 520 C660 560 650 610 625 640" stroke={C.pinkL} strokeWidth={14} fill="none" opacity={0.7} />
      </g>
      {/* stubble beard */}
      <clipPath id={`${id}-beard`}>
        <path d={BEARD} />
      </clipPath>
      <path d={BEARD} fill={C.stub} opacity={0.85} />
      <Stubble clip={`${id}-beard`} />
      {/* scar */}
      <path d="M350 505 L425 610" stroke={C.pinkL} strokeWidth={9} strokeLinecap="round" />
      {[0, 1, 2, 3].map((k) => (
        <line key={k} x1={360 + k * 18} y1={530 + k * 24} x2={378 + k * 18} y2={518 + k * 24} stroke={C.ink} strokeWidth={2.5} />
      ))}
      {/* forehead wrinkles and frown lines */}
      {[0, 1, 2].map((k) => (
        <path key={k} d={`M${395 + k * 6} ${372 + k * 20 - m.brow * 4} C${450} ${360 + k * 20 - m.brow * 12} ${550} ${360 + k * 20 - m.brow * 12} ${605 - k * 6} ${372 + k * 20 - m.brow * 4}`} stroke={C.ink} strokeWidth={3} fill="none" opacity={0.75} />
      ))}
      {m.brow < 0 && (
        <g opacity={-m.brow}>
          <path d="M478 420 L486 462 M522 420 L514 462" stroke={C.ink} strokeWidth={3.5} />
        </g>
      )}
      <Eye cx={405} cy={478} side={-1} m={m} id={`${id}-el`} />
      <Eye cx={595} cy={478} side={1} m={m} id={`${id}-er`} />
      {/* nose */}
      <path d="M488 470 C482 535 448 572 466 598 C484 618 516 618 534 598 C552 572 518 535 512 470" fill={C.pink} stroke={C.ink} strokeWidth={6} />
      <path d="M466 598 C455 590 448 600 456 610 M534 598 C545 590 552 600 544 610" stroke={C.ink} strokeWidth={4} fill="none" />
      <path d="M470 520 C462 545 456 565 462 580" stroke={C.ink} strokeWidth={2.5} fill="none" />
      <ellipse cx={510} cy={560} rx={9} ry={20} fill={C.pinkL} opacity={0.8} />
      {/* cheek lines */}
      <path d="M440 590 C405 625 400 665 418 700 M560 590 C595 625 600 665 582 700" stroke={C.ink} strokeWidth={3.5} fill="none" />
      {/* mouth under the moustache */}
      {m.mouth > 0.05 ? (
        <ellipse cx={500} cy={mouthY + 6} rx={40} ry={8 + m.mouth * 16} fill="#3a1a2e" stroke={C.ink} strokeWidth={4} />
      ) : (
        <path d={`M455 ${mouthY + corner} C480 ${mouthY - 2} 520 ${mouthY - 2} 545 ${mouthY + corner}`} stroke={C.ink} strokeWidth={5} fill="none" />
      )}
      <path d="M408 652 C440 622 480 618 500 632 C520 618 560 622 592 652 C570 676 538 668 500 660 C462 668 430 676 408 652 Z" fill={C.ink} />
      {/* head wrap */}
      <path d="M286 440 C272 250 395 180 500 180 C605 180 728 250 714 440 C655 392 565 372 500 376 C435 372 345 392 286 440 Z" fill={C.wrap} stroke={C.ink} strokeWidth={7} />
      <path d="M310 380 C380 300 460 280 560 286 M330 330 C420 250 540 235 650 280 M300 420 C400 352 600 345 700 410" stroke={C.wrapL} strokeWidth={9} fill="none" />
      <path d="M310 380 C380 300 460 280 560 286 M330 330 C420 250 540 235 650 280" stroke={C.ink} strokeWidth={3} fill="none" />
      <path d="M700 300 C760 290 790 330 770 380 C800 420 790 470 760 500 C760 450 740 420 712 410 Z" fill={C.wrap} stroke={C.ink} strokeWidth={6} />
    </g>
  );
};

// ---------- full body (front and back), local box 1000 tall: feet at y=1000 ----------
const ManFront: React.FC<{ t: number }> = ({ t }) => {
  const w = Math.sin(t / 5) * 30;
  const w2 = Math.sin(t / 4 + 1) * 20;
  return (
    <g>
      <path d={`M330 250 C250 400 ${210 - w} 700 ${180 - w} 960 L${330 - w2} ${930 + w2 * 0.3} L670 250 Z`} fill={C.blueD} stroke={C.ink} strokeWidth={7} />
      <path d={`M670 250 C750 400 ${800 - w * 0.5} 700 ${830 - w} 950 L640 920 Z`} fill={C.blueD} stroke={C.ink} strokeWidth={7} />
      <rect x={410} y={720} width={60} height={250} fill={C.cream} stroke={C.ink} strokeWidth={6} />
      <rect x={530} y={720} width={60} height={250} fill={C.cream} stroke={C.ink} strokeWidth={6} />
      <path d="M392 960 L478 960 L486 1000 L380 1000 Z M522 960 L608 960 L620 1000 L514 1000 Z" fill="#4a2f2a" stroke={C.ink} strokeWidth={6} />
      <path d="M340 250 L660 250 L710 790 L290 790 Z" fill={C.teal} stroke={C.ink} strokeWidth={7} />
      <path d="M420 300 L440 780 M580 300 L560 780" stroke={C.tealD} strokeWidth={6} />
      <path d="M318 520 L682 520 L688 570 L312 570 Z" fill={C.cream} stroke={C.ink} strokeWidth={6} />
      <path d={`M520 570 L${540 + w2 * 0.5} 720 L${505 + w2 * 0.5} 715 L495 570 Z`} fill={C.cream} stroke={C.ink} strokeWidth={5} />
      {/* arms */}
      <path d="M345 260 C300 380 290 500 300 620 L350 620 C350 500 365 400 390 300 Z" fill={C.teal} stroke={C.ink} strokeWidth={7} />
      <circle cx={322} cy={640} r={34} fill={C.pink} stroke={C.ink} strokeWidth={6} />
      <path d="M655 260 C700 380 712 500 702 620 L652 620 C652 500 637 400 612 300 Z" fill={C.teal} stroke={C.ink} strokeWidth={7} />
      {/* sword hanging from the right hand */}
      <path d="M690 660 L760 990 L740 994 L672 664 Z" fill={C.moon} stroke={C.ink} strokeWidth={5} />
      <path d="M640 650 L740 628" stroke={C.yel} strokeWidth={14} strokeLinecap="round" />
      <path d="M640 650 L740 628" stroke={C.ink} strokeWidth={3} fill="none" />
      <circle cx={680} cy={640} r={34} fill={C.pink} stroke={C.ink} strokeWidth={6} />
      {/* head */}
      <rect x={455} y={200} width={90} height={70} fill={C.pinkD} stroke={C.ink} strokeWidth={6} />
      <ellipse cx={500} cy={160} rx={82} ry={98} fill={C.pink} stroke={C.ink} strokeWidth={7} />
      <path d="M420 170 C425 240 460 262 500 262 C540 262 575 240 580 170 C560 200 530 205 500 205 C470 205 440 200 420 170 Z" fill={C.stub} stroke={C.ink} strokeWidth={4} />
      <path d="M455 150 L485 158 M545 150 L515 158" stroke={C.ink} strokeWidth={9} strokeLinecap="round" />
      <path d="M462 170 L482 172 M518 172 L538 170" stroke={C.ink} strokeWidth={5} strokeLinecap="round" />
      <path d="M470 212 C490 204 510 204 530 212" stroke={C.ink} strokeWidth={8} fill="none" strokeLinecap="round" />
      <path d="M416 150 C405 40 595 40 584 150 C550 125 450 125 416 150 Z" fill={C.wrap} stroke={C.ink} strokeWidth={6} />
      <path d={`M580 110 C620 120 ${640 + w} 160 ${630 + w * 1.3} 210 C610 180 600 150 578 140 Z`} fill={C.wrap} stroke={C.ink} strokeWidth={5} />
      {/* yellow rim light */}
      <path d="M584 120 C596 170 590 220 560 250" stroke={C.yel} strokeWidth={6} fill="none" />
      <path d="M662 270 C705 380 714 500 705 610" stroke={C.yel} strokeWidth={6} fill="none" />
    </g>
  );
};

const ManBack: React.FC<{ t: number }> = ({ t }) => {
  const step = Math.sin(t / 4);
  const w = Math.sin(t / 5) * 18;
  return (
    <g>
      <g transform={`rotate(${step * 10} 440 720)`}>
        <rect x={410} y={720} width={60} height={250} fill={C.cream} stroke={C.ink} strokeWidth={6} />
        <path d="M392 960 L478 960 L486 1000 L380 1000 Z" fill="#4a2f2a" stroke={C.ink} strokeWidth={6} />
      </g>
      <g transform={`rotate(${-step * 10} 560 720)`}>
        <rect x={530} y={720} width={60} height={250} fill={C.cream} stroke={C.ink} strokeWidth={6} />
        <path d="M522 960 L608 960 L620 1000 L514 1000 Z" fill="#4a2f2a" stroke={C.ink} strokeWidth={6} />
      </g>
      <path d={`M320 250 L680 250 C720 500 ${740 + w} 750 ${760 + w} 900 L${240 + w} 900 C260 750 280 500 320 250 Z`} fill={C.blueD} stroke={C.ink} strokeWidth={7} />
      <path d={`M420 300 C410 500 ${400 + w} 700 ${390 + w} 890 M580 300 C590 500 ${600 + w} 700 ${610 + w} 890 M500 300 L${500 + w} 895`} stroke={C.ink} strokeWidth={3} opacity={0.6} fill="none" />
      <rect x={455} y={200} width={90} height={70} fill={C.pinkD} stroke={C.ink} strokeWidth={6} />
      <ellipse cx={500} cy={160} rx={82} ry={98} fill={C.wrap} stroke={C.ink} strokeWidth={7} />
      <path d="M430 120 C470 100 530 100 570 120 M425 165 C470 145 530 145 575 165" stroke={C.wrapL} strokeWidth={8} fill="none" />
      <path d={`M500 230 C${490 + w} 300 ${480 + w * 1.5} 360 ${470 + w * 2} 420 L${500 + w * 2} 425 C510 360 515 300 520 232 Z`} fill={C.wrap} stroke={C.ink} strokeWidth={5} />
      <path d="M320 250 C300 400 285 600 270 880" stroke={C.yel} strokeWidth={7} fill="none" opacity={0.85} />
    </g>
  );
};

// ---------- shot 1 + 5: extreme close-up of his face ----------
const FaceShot: React.FC<{ t: number; soft: boolean }> = ({ t, soft }) => {
  const blink = t > 22 && t < 26 ? 0.15 : 1;
  const m: Mood = soft
    ? { eye: (0.75 + 0.2 * k01(t, 0, 30)) * blink, brow: 0.2 + 0.8 * io(k01(t, 4, 30)), lookX: -0.4 + 0.5 * io(k01(t, 10, 35)), lookY: -0.6, mouth: 0.25 * io(k01(t, 30, 45)) }
    : { eye: (0.55 - 0.12 * io(k01(t, 8, 30))) * blink, brow: -0.6 - 0.4 * io(k01(t, 5, 28)), lookX: 0.25, lookY: 0.1, mouth: 0 };
  const s = soft ? 1.6 + 0.5 * io(t / 55) : 1.45 + 0.45 * io(t / 45);
  const fy = soft ? 1000 - 150 * io(t / 55) : 1000 - 80 * io(t / 45);
  return (
    <g>
      <g transform={cam(540, 960, 1.08 + 0.04 * (t / 50), t, 2)}>
        <NightWall t={t} glow={soft ? 0.5 : 1} />
      </g>
      <g transform={cam(540, fy, s * 0.5, t, soft ? 2 : 4, soft ? -1.5 : 1.5)}>
        <g transform="translate(-460 -100) scale(2)">
          <InkFace m={m} id={soft ? "fs" : "fh"} breath={Math.sin(t / 9) * 4} />
        </g>
      </g>
    </g>
  );
};

// ---------- shot 2: 99 scratches on the wall ----------
const TallyShot: React.FC<{ t: number }> = ({ t }) => {
  const marks: React.ReactNode[] = [];
  const rows = [560, 820, 1080, 1340];
  let n = 0;
  const lastDraw = io(k01(t, 18, 30));
  let tip: [number, number] = [0, 0];
  for (let g = 0; g < 20; g++) {
    const gx = 220 + (g % 5) * 400 + (rnd(g) - 0.5) * 40;
    const gy = rows[Math.floor(g / 5)] + (rnd(g + 40) - 0.5) * 40;
    const count = g === 19 ? 4 : 5;
    for (let k = 0; k < count; k++) {
      n++;
      const last = n === 99;
      let x1 = gx + k * 46 + (rnd(n) - 0.5) * 10;
      let y1 = gy;
      let x2 = x1 + (rnd(n + 7) - 0.5) * 18;
      let y2 = gy + 180;
      if (k === 4) {
        x1 = gx - 30;
        y1 = gy + 150;
        x2 = gx + 200;
        y2 = gy + 30;
      }
      const L = Math.hypot(x2 - x1, y2 - y1);
      const p = last ? lastDraw : 1;
      if (last) tip = [x1 + (x2 - x1) * p, y1 + (y2 - y1) * p];
      marks.push(
        <g key={n}>
          <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={C.ink} strokeWidth={17} strokeLinecap="round" strokeDasharray={L} strokeDashoffset={L * (1 - p)} />
          <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={C.cream} strokeWidth={8} strokeLinecap="round" strokeDasharray={L} strokeDashoffset={L * (1 - p)} />
        </g>,
      );
    }
  }
  const pan = io(t / 26);
  const fx = 700 + (1900 - 700) * pan;
  const fy = 820 + (1400 - 820) * pan;
  const s = 0.9 + 0.75 * pan + 0.1 * k01(t, 26, 45);
  const fl = 0.75 + Math.sin(t * 1.3) * 0.12;
  return (
    <g transform={cam(fx, fy, s, t, 3)}>
      <rect x={-600} y={-600} width={3400} height={3100} fill={C.blue} />
      <g transform="translate(-600 -600)">
        <Bricks w={3400} h={3100} seed={11} />
      </g>
      <radialGradient id="torch2" cx="0.25" cy="0.4" r="0.5">
        <stop offset="0" stopColor={C.yel} stopOpacity={0.5 * fl} />
        <stop offset="1" stopColor={C.yel} stopOpacity={0} />
      </radialGradient>
      <rect x={-600} y={-600} width={3400} height={3100} fill="url(#torch2)" />
      {marks}
      {/* dust from the scratch */}
      {lastDraw > 0 && lastDraw < 1 && [0, 1, 2, 3, 4].map((k) => <circle key={k} cx={tip[0] + (rnd(t * 5 + k) - 0.5) * 50} cy={tip[1] + rnd(t * 3 + k) * 40} r={4} fill={C.cream} />)}
      {/* knife + fist */}
      {t > 10 && (
        <g transform={`translate(${tip[0] || 1800} ${tip[1] || 1380}) rotate(-28)`}>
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

// ---------- shot 3: alone on the hill under the moon ----------
const HillShot: React.FC<{ t: number }> = ({ t }) => {
  const s = 1.05 + 0.4 * io(t / 50);
  const stars = Array.from({ length: 40 }, (_, k) => [rnd(k) * 1400 - 160, rnd(k + 70) * 1000 - 100, 2 + rnd(k + 9) * 3]);
  return (
    <g transform={cam(540, 1100 - 40 * io(t / 50), s, t, 2)}>
      <linearGradient id="sky3" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={C.night} />
        <stop offset="1" stopColor={C.blue} />
      </linearGradient>
      <rect x={-300} y={-300} width={1680} height={2520} fill="url(#sky3)" />
      {stars.map(([x, y, r], k) => (
        <circle key={k} cx={x} cy={y} r={r} fill={C.moon} opacity={0.5 + 0.5 * Math.sin(t / 4 + k)} />
      ))}
      <Moon x={560} y={700} r={330} />
      {/* far city wall, pink-lit tops */}
      <path d="M-300 1180 L-300 1080 L-100 1080 L-100 1040 L80 1040 L80 1090 L300 1090 L300 1000 C330 950 390 950 420 1000 L420 1090 L700 1090 L700 1050 L900 1050 L900 1100 L1380 1100 L1380 1180 Z" fill={C.blueD} stroke={C.ink} strokeWidth={5} />
      <path d="M-100 1040 L80 1040 M300 1000 C330 950 390 950 420 1000 M700 1050 L900 1050" stroke={C.wallPink} strokeWidth={10} fill="none" />
      {/* hill */}
      <path d="M-300 1350 C0 1260 300 1230 560 1240 C820 1250 1100 1290 1380 1360 L1380 2300 L-300 2300 Z" fill={C.pink} stroke={C.ink} strokeWidth={7} />
      <path d="M-300 1500 C100 1420 500 1400 1380 1480 L1380 2300 L-300 2300 Z" fill={C.pinkD} opacity={0.55} />
      {Array.from({ length: 26 }, (_, k) => (
        <line key={k} x1={rnd(k + 3) * 1300 - 100} y1={1320 + rnd(k + 33) * 500} x2={rnd(k + 3) * 1300 - 60} y2={1312 + rnd(k + 33) * 500} stroke={C.ink} strokeWidth={3} opacity={0.6} />
      ))}
      <path d="M100 1600 C120 1540 200 1530 230 1580 L250 1620 L90 1625 Z M820 1640 C850 1580 940 1590 960 1650 Z" fill={C.blueD} stroke={C.ink} strokeWidth={6} />
      <g transform="translate(275 760) scale(0.53)">
        <ManFront t={t} />
      </g>
      {/* blowing dust */}
      {Array.from({ length: 14 }, (_, k) => {
        const x = ((rnd(k) * 1400 + t * (14 + rnd(k + 5) * 10)) % 1500) - 200;
        const y = 1100 + rnd(k + 20) * 700;
        return <line key={k} x1={x} y1={y} x2={x + 60} y2={y - 4} stroke={C.cream} strokeWidth={3} opacity={0.6} />;
      })}
    </g>
  );
};

// ---------- shot 4: feet on the road (tracking) ----------
const Foot: React.FC<{ ph: number; x: number }> = ({ ph, x }) => {
  const lift = Math.max(0, Math.sin(ph)) * 60;
  return (
    <g transform={`translate(${x} ${1370 - lift}) rotate(${-Math.cos(ph) * 7} 0 -1100)`}>
      <path d="M-40 -1100 L40 -1100 L46 -60 L-46 -60 Z" fill={C.cream} stroke={C.ink} strokeWidth={7} />
      <path d="M-34 -400 L-30 -80 M20 -500 L24 -90" stroke={C.ink} strokeWidth={3} opacity={0.6} />
      <path d="M-50 -60 L60 -60 L70 -30 L-56 -30 Z" fill={C.cream} stroke={C.ink} strokeWidth={6} />
      <path d={`M-48 -34 C-60 0 -40 20 0 22 L150 24 C185 20 190 -10 160 -22 L60 -40 Z`} fill={C.pink} stroke={C.ink} strokeWidth={7} />
      <path d="M-60 22 L195 28 L190 44 L-58 40 Z" fill="#4a2f2a" stroke={C.ink} strokeWidth={6} />
      <path d="M40 -30 L70 22 M100 -16 L110 24" stroke="#4a2f2a" strokeWidth={10} />
      <path d="M120 -12 L130 4 M140 -14 L150 2" stroke={C.ink} strokeWidth={3} />
    </g>
  );
};

const FeetShot: React.FC<{ t: number }> = ({ t }) => {
  const scroll = t * 22;
  const ph = t / 4.2;
  return (
    <g transform={cam(540, 1150, 1.55 + 0.15 * io(t / 45), t, 3, -2)}>
      <rect x={-300} y={-300} width={1680} height={1300} fill={C.blue} />
      <Moon x={820} y={380} r={110} />
      <path d={`M-300 900 C-100 820 ${100} 860 300 840 C500 820 700 880 900 830 C1100 800 1300 860 1400 840 L1400 1050 L-300 1050 Z`} fill={C.blueD} stroke={C.ink} strokeWidth={6} transform={`translate(${-(scroll * 0.2) % 400} 0)`} />
      <rect x={-300} y={1000} width={1700} height={1300} fill={C.pink} stroke={C.ink} strokeWidth={7} />
      {Array.from({ length: 30 }, (_, k) => {
        const x = ((rnd(k) * 1600 - scroll) % 1600 + 1600) % 1600 - 260;
        const y = 1050 + rnd(k + 50) * 800;
        return <ellipse key={k} cx={x} cy={y} rx={10 + rnd(k + 2) * 18} ry={6 + rnd(k + 3) * 8} fill={C.pinkD} stroke={C.ink} strokeWidth={3} />;
      })}
      <path d={`M-300 1600 L1400 1600`} stroke={C.pinkD} strokeWidth={60} opacity={0.4} />
      <Foot ph={ph + Math.PI} x={400} />
      <Foot ph={ph} x={600} />
      <path d={`M180 ${820 + Math.sin(t / 3) * 12} C400 ${870 + Math.sin(t / 4) * 16} 600 ${860} 900 ${830 + Math.sin(t / 3 + 1) * 14} L900 0 L180 0 Z`} fill={C.blueD} stroke={C.ink} strokeWidth={7} />
      {/* dust on each step */}
      {[0, 1].map((leg) => {
        const p = ((ph + leg * Math.PI) / (2 * Math.PI)) % 1;
        const a = p > 0.5 && p < 0.8 ? (p - 0.5) / 0.3 : 0;
        if (!a) return null;
        return [0, 1, 2].map((k) => <circle key={`${leg}${k}`} cx={500 + (k - 1) * 60 + a * 40} cy={1390 - a * 50 - k * 10} r={18 + a * 30} fill={C.cream} opacity={0.5 * (1 - a)} />);
      })}
    </g>
  );
};

// ---------- shot 6: the monk's hut, the door opens ----------
const HutShot: React.FC<{ t: number }> = ({ t }) => {
  const open = io(k01(t, 40, 58));
  const walk = io(t / 65);
  const fl = 0.85 + Math.sin(t * 0.8) * 0.08;
  return (
    <g transform={cam(560, 1250 - 100 * walk, 0.95 + 0.3 * io(t / 65), t, 2)}>
      <rect x={-300} y={-300} width={1680} height={2520} fill={C.night} />
      <Moon x={230} y={420} r={120} />
      <path d="M-300 1250 C200 1200 800 1200 1380 1240 L1380 2300 L-300 2300 Z" fill={C.blueD} stroke={C.ink} strokeWidth={6} />
      <path d="M440 1260 C430 1500 300 1800 100 2300 L1000 2300 C820 1800 680 1500 640 1260 Z" fill={C.pink} stroke={C.ink} strokeWidth={6} />
      {/* hut */}
      <path d="M300 1270 L300 960 C300 760 820 760 820 960 L820 1270 Z" fill={C.blue} stroke={C.ink} strokeWidth={8} />
      <g clipPath="url(#hutclip)">
        <clipPath id="hutclip">
          <path d="M300 1270 L300 960 C300 760 820 760 820 960 L820 1270 Z" />
        </clipPath>
        <g transform="translate(300 760)">
          <Bricks w={520} h={510} seed={21} />
        </g>
      </g>
      <path d="M300 960 C300 760 820 760 820 960" stroke={C.wallPink} strokeWidth={12} fill="none" />
      {/* window glow */}
      <rect x={690} y={960} width={70} height={90} rx={30} fill={C.yel} stroke={C.ink} strokeWidth={6} opacity={fl} />
      <circle cx={725} cy={1005} r={110} fill={C.yel} opacity={0.18 * fl} />
      {/* door: dark, opens to light */}
      <path d="M470 1270 L470 1090 C470 1030 610 1030 610 1090 L610 1270 Z" fill={C.yelL} stroke={C.ink} strokeWidth={7} />
      <path d={`M470 1270 L470 1090 C470 1030 ${470 + 140 * (1 - open)} 1030 ${470 + 140 * (1 - open)} 1090 L${470 + 140 * (1 - open)} 1270 Z`} fill="#5a3a2c" stroke={C.ink} strokeWidth={6} />
      {open > 0 && <path d={`M470 1270 L610 1270 L${760 + 300 * open} 2300 L${320 - 300 * open} 2300 Z`} fill={C.yel} opacity={0.35 * open} />}
      {/* the man walks towards it, seen from behind */}
      <g transform={`translate(${540 - 500 * (0.62 - 0.12 * walk)} ${2000 - 220 * walk - 1000 * (0.62 - 0.12 * walk)}) scale(${0.62 - 0.12 * walk})`}>
        <ManBack t={t} />
      </g>
    </g>
  );
};

// ---------- captions (2-3 words, yellow, pop) ----------
const CAPS: [number, number, string][] = [
  [2, 40, "He had killed"],
  [40, 85, "99 people."],
  [85, 135, "Then one day"],
  [135, 180, "he went to a monk"],
  [180, 235, "and asked:"],
  [235, 262, "Is there any"],
  [262, 300, "repentance for me?"],
];

const Caption: React.FC<{ f: number }> = ({ f }) => {
  const c = CAPS.find(([a, b]) => f >= a && f < b);
  if (!c) return null;
  const pop = interpolate(f - c[0], [0, 3, 6], [0.8, 1.08, 1], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 1420 }}>
      <div
        style={{
          transform: `scale(${pop})`,
          fontFamily: "Inter, 'DejaVu Sans', sans-serif",
          fontWeight: 800,
          fontSize: 84,
          color: C.yel,
          letterSpacing: -1,
          textShadow: `0 0 4px ${C.ink}, 3px 3px 0 ${C.ink}, -3px 3px 0 ${C.ink}, 3px -3px 0 ${C.ink}, -3px -3px 0 ${C.ink}, 0 8px 18px rgba(0,0,0,0.5)`,
        }}
      >
        {c[2]}
      </div>
    </AbsoluteFill>
  );
};

/** Paper grain (changes every 2 frames) and a soft vignette over everything. */
const Grain: React.FC<{ f: number }> = ({ f }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <svg viewBox="0 0 1080 1920" width={1080} height={1920}>
      <filter id="grain">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={Math.floor(f / 2)} />
        <feColorMatrix values="0 0 0 0 0.1  0 0 0 0 0.08  0 0 0 0 0.15  0 0 0 0.55 0" />
      </filter>
      <rect width={1080} height={1920} filter="url(#grain)" opacity={0.35} style={{ mixBlendMode: "multiply" }} />
      <radialGradient id="vig" cx="0.5" cy="0.5" r="0.75">
        <stop offset="0.6" stopColor="#000" stopOpacity={0} />
        <stop offset="1" stopColor="#0a0820" stopOpacity={0.45} />
      </radialGradient>
      <rect width={1080} height={1920} fill="url(#vig)" />
    </svg>
  </AbsoluteFill>
);

const SFX: [string, number, number, number][] = [
  // file, from, frames, volume
  ["sfx/real/heartbeat-slow.mp3", 0, 300, 0.45],
  ["sfx/whoosh.wav", 35, 20, 0.6],
  ["sfx/real/boom.mp3", 41, 40, 0.45],
  ["sfx/scrape.wav", 58, 25, 0.7],
  ["sfx/whoosh.wav", 80, 20, 0.6],
  ["sfx/real/breeze.mp3", 85, 55, 0.5],
  ["sfx/whoosh.wav", 130, 20, 0.6],
  ["sfx/real/step-sand.mp3", 135, 48, 0.8],
  ["sfx/whoosh.wav", 175, 20, 0.6],
  ["sfx/whoosh.wav", 230, 20, 0.6],
  ["sfx/real/crickets.mp3", 235, 65, 0.35],
  ["sfx/real/door.mp3", 272, 28, 0.7],
];

export const InkStyleTest: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: C.night }}>
      <Shot i={0} f={f} render={(t) => <FaceShot t={t} soft={false} />} />
      <Shot i={1} f={f} render={(t) => <TallyShot t={t} />} />
      <Shot i={2} f={f} render={(t) => <HillShot t={t} />} />
      <Shot i={3} f={f} render={(t) => <FeetShot t={t} />} />
      <Shot i={4} f={f} render={(t) => <FaceShot t={t} soft />} />
      <Shot i={5} f={f} render={(t) => <HutShot t={t} />} />
      <Grain f={f} />
      <Caption f={f} />
      {SFX.map(([src, from, dur, vol], k) => (
        <Sequence key={k} from={from} durationInFrames={dur}>
          <Audio src={staticFile(src)} volume={vol} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
