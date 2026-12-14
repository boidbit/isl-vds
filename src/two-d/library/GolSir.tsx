// Gol-sir puppet (owner test, 2026-12-08, from a viral 3D-explainer Short the owner liked): a big round head with
// large eyes and thick brows that act on every word, a flat outlined costume, black stick arms and legs. Cheap to
// animate and very readable on a phone. Views: front, 3q (three-quarter), side, back; `flip` faces left.
// Units: head radius = 1, feet at (0, 0), y up is negative; the whole figure is ~4.9 units tall (head centre at -3.8).
// Place it with `s` = screen px per unit (pxPerM * heightInMetres / GOL_UNITS).
import React from "react";

export const GOL_UNITS = 4.9;
export const GOL_HEAD_Y = 3.8;

export type GolView = "front" | "3q" | "side" | "back";
export type GolLook = {
  skin: string;
  tunic: string;
  trim: string;
  belt: string;
  gear: "helmet" | "turban" | "cap";
  gearCol: string;
  flap?: string;
  beard?: string;
  spear?: boolean;
  shield?: string;
};
export type GolPose = {
  view: GolView;
  flip?: boolean;
  lookX?: number;
  lookY?: number;
  /** -1 angry .. 0 .. 1 worried / raised */
  brow?: number;
  mouth?: "flat" | "o" | "frown" | "smile" | "grit";
  /** 0..1 open mouth size for "o" */
  open?: number;
  /** 0..1 eyes wide with fear (smaller pupils, higher brows) */
  wide?: number;
  blink?: number;
  /** head roll, degrees */
  tilt?: number;
  /** 0..1 head thrown back to look up */
  headUp?: number;
  /** body lean, degrees (forward = +) */
  lean?: number;
  /** walk / run phase (radians) and amplitude (0 stand, 1 walk, 1.7 run) */
  walk?: number;
  amp?: number;
  /** "lap" / "dua" / "tasbeeh" are for a seated puppet (`sit`), but work standing too. */
  arms?: "down" | "spear" | "shield-up" | "cover" | "pump" | "up" | "reach" | "lap" | "dua" | "tasbeeh";
  /** 0..1 sits down cross-legged on the ground (1 = seated; in between = sitting down / getting up). */
  sit?: number;
  /** tasbeeh bead phase (radians): the thumb clicks a bead each turn. */
  beads?: number;
  /** 0..1 knocked back (stumble) */
  recoil?: number;
};

const INK = "#1c1510";
const SW = 0.08;
const R2D = Math.PI / 180;

type Pt = [number, number];
const limb = (o: Pt, a1: number, l1: number, a2: number, l2: number): [Pt, Pt, Pt] => {
  const k: Pt = [o[0] + Math.sin(a1) * l1, o[1] + Math.cos(a1) * l1];
  return [o, k, [k[0] + Math.sin(a2) * l2, k[1] + Math.cos(a2) * l2]];
};
const Stick: React.FC<{ p: [Pt, Pt, Pt]; w?: number }> = ({ p, w = 0.13 }) => (
  <path d={`M${p[0][0]} ${p[0][1]} L${p[1][0]} ${p[1][1]} L${p[2][0]} ${p[2][1]}`} stroke={INK} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round" />
);
const Hand: React.FC<{ at: Pt; skin: string }> = ({ at, skin }) => <circle cx={at[0]} cy={at[1]} r={0.15} fill={skin} stroke={INK} strokeWidth={0.06} />;
const Foot: React.FC<{ at: Pt; dir: number }> = ({ at, dir }) => (
  <ellipse cx={at[0] + dir * 0.1} cy={at[1] - 0.06} rx={0.24} ry={0.12} fill="#4a3020" stroke={INK} strokeWidth={0.06} />
);

const Shield: React.FC<{ at: Pt; r: number; col: string; squash?: number; rot?: number }> = ({ at, r, col, squash = 1, rot = 0 }) => (
  <g transform={`translate(${at[0]} ${at[1]}) rotate(${rot}) scale(${squash} 1)`}>
    <circle r={r} fill={col} stroke={INK} strokeWidth={SW} />
    <circle r={r * 0.78} fill="none" stroke="#e8c070" strokeWidth={0.06} opacity={0.8} />
    <path d={`M${-r * 0.7} ${-r * 0.25} A ${r} ${r} 0 0 1 ${r * 0.2} ${-r * 0.75}`} stroke="#fff" strokeOpacity={0.25} strokeWidth={0.1} fill="none" strokeLinecap="round" />
    <circle r={r * 0.2} fill="#c8963c" stroke={INK} strokeWidth={0.05} />
  </g>
);

const Spear: React.FC<{ from: Pt; to: Pt }> = ({ from, to }) => {
  const a = Math.atan2(to[1] - from[1], to[0] - from[0]);
  return (
    <g>
      <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke={INK} strokeWidth={0.16} strokeLinecap="round" />
      <line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke="#8a5a30" strokeWidth={0.08} strokeLinecap="round" />
      <g transform={`translate(${to[0]} ${to[1]}) rotate(${a / R2D})`}>
        <path d="M0 -0.13 L0.55 0 L0 0.13 Z" fill="#d8dde0" stroke={INK} strokeWidth={0.05} strokeLinejoin="round" />
      </g>
    </g>
  );
};

/** Head: face for front/3q/side, back of the head for back. Drawn around (0,0) = head centre. */
const Head: React.FC<{ look: GolLook; pose: GolPose; faceless?: boolean }> = ({ look, pose, faceless = false }) => {
  const v = pose.view;
  const up = pose.headUp ?? 0;
  const wide = pose.wide ?? 0;
  const fy = -0.34 * up;
  const blink = pose.blink ?? 0;
  const eyes: { x: number; rx: number; inner: number }[] =
    v === "front" ? [{ x: -0.36, rx: 0.25, inner: 1 }, { x: 0.36, rx: 0.25, inner: -1 }] : v === "3q" ? [{ x: -0.04, rx: 0.23, inner: 1 }, { x: 0.5, rx: 0.2, inner: -1 }] : v === "side" ? [{ x: 0.56, rx: 0.17, inner: -1 }] : [];
  const mx = v === "front" ? 0 : v === "3q" ? 0.3 : 0.8;
  const my = 0.46 + fy * 0.8;
  const ry = 0.3 * (1 - 0.12 * up) * (1 + 0.15 * wide);
  const pr = 0.12 * (1 - 0.4 * wide);
  const b = pose.brow ?? 0;
  const lx = pose.lookX ?? 0, lyy = Math.max(-1, Math.min(1, (pose.lookY ?? 0) - 0.6 * up));
  const mouth = pose.mouth ?? "flat";
  const op = pose.open ?? 0.7;
  const gearY = -0.26 - 0.22 * up + (v === "back" ? 0.16 : 0);
  const xw = Math.sqrt(Math.max(0.01, 1.07 * 1.07 - gearY * gearY));
  const clip = `gol-head-${React.useId().replace(/:/g, "")}`;
  return (
    <g transform={`rotate(${pose.tilt ?? 0})`}>
      <defs>
        <clipPath id={clip}>
          <circle r={0.97} />
        </clipPath>
      </defs>
      {/* cloth flap behind the head */}
      {look.flap && look.gear === "helmet" && (
        <path
          d={v === "back" ? `M-0.95 ${gearY} C-1.12 0.35 -1.05 0.85 -0.8 1.12 L0.8 1.12 C1.05 0.85 1.12 0.35 0.95 ${gearY} Z` : v === "side" || v === "3q" ? `M-0.85 ${gearY} C-1.25 0.2 -1.2 0.7 -1.0 0.95 L-0.25 0.95 C-0.4 0.5 -0.5 0.1 -0.4 ${gearY} Z` : `M-1.0 ${gearY} C-1.2 0.3 -1.15 0.75 -0.95 0.95 L0.95 0.95 C1.15 0.75 1.2 0.3 1.0 ${gearY} Z`}
          fill={look.flap}
          stroke={INK}
          strokeWidth={SW}
          strokeLinejoin="round"
        />
      )}
      <circle r={1} fill={look.skin} stroke={INK} strokeWidth={SW} />
      {/* soft shade on the lower side */}
      <path d="M-0.96 0.28 A 1 1 0 0 0 0.96 0.28 A 1.25 1.25 0 0 1 -0.96 0.28 Z" fill="#3a1c0c" opacity={0.1} />
      {!faceless && look.beard && v !== "back" && (
        <g clipPath={`url(#${clip})`}>
          <path
            d={v === "side" ? "M-0.05 0.15 C0.15 0.72 0.6 0.78 1.3 0.3 L1.3 1.3 L-0.05 1.3 Z" : `M-1.3 ${0.2 + fy * 0.4} C-0.6 ${0.42 + fy * 0.4} -0.42 ${0.74 + fy * 0.5} 0 ${0.74 + fy * 0.5} C0.42 ${0.74 + fy * 0.5} 0.6 ${0.42 + fy * 0.4} 1.3 ${0.2 + fy * 0.4} L1.3 1.3 L-1.3 1.3 Z`}
            transform={v === "3q" ? "translate(0.22 0)" : undefined}
            fill={look.beard}
          />
          <path d={v === "side" ? "M0.3 0.62 Q0.55 0.8 0.85 0.62" : `M${-0.35 + (v === "3q" ? 0.22 : 0)} ${0.95 + fy * 0.5} Q${v === "3q" ? 0.22 : 0} ${1.05 + fy * 0.5} ${0.35 + (v === "3q" ? 0.22 : 0)} ${0.95 + fy * 0.5}`} stroke="#fff" strokeOpacity={0.18} strokeWidth={0.06} fill="none" />
        </g>
      )}
      {!faceless && eyes.map((e, i) => {
        const ery = Math.max(0.03, ry * (1 - blink));
        const ex = e.x, ey = -0.06 + fy;
        const by = ey - ry - 0.15 - 0.1 * wide;
        const inner = ex + e.inner * 0.2, outer = ex - e.inner * 0.22;
        return (
          <g key={i}>
            <ellipse cx={ex} cy={ey} rx={e.rx} ry={ery} fill="#fff" stroke={INK} strokeWidth={0.055} />
            {blink < 0.75 && (
              <>
                <circle cx={ex + lx * (e.rx - pr - 0.03)} cy={ey + lyy * (ery - pr - 0.03)} r={pr} fill={INK} />
                <circle cx={ex + lx * (e.rx - pr - 0.03) - 0.035} cy={ey + lyy * (ery - pr - 0.03) - 0.04} r={0.035} fill="#fff" />
              </>
            )}
            <path d={`M${outer} ${by + 0.03 * b - 0.04 * wide} Q${ex} ${by - 0.08 - 0.06 * b} ${inner} ${by - 0.17 * b + 0.06 * Math.max(0, -b)}`} stroke={INK} strokeWidth={0.12} fill="none" strokeLinecap="round" />
          </g>
        );
      })}
      {!faceless && v !== "back" &&
        (mouth === "o" ? (
          <ellipse cx={mx} cy={my + 0.04} rx={v === "side" ? 0.07 : 0.11 * (0.6 + 0.4 * op)} ry={0.16 * op} fill="#5a1a14" stroke={INK} strokeWidth={0.05} />
        ) : mouth === "grit" ? (
          <g>
            <rect x={mx - 0.2} y={my - 0.06} width={0.4} height={0.15} rx={0.05} fill="#fff" stroke={INK} strokeWidth={0.05} />
            <line x1={mx - 0.18} y1={my + 0.015} x2={mx + 0.18} y2={my + 0.015} stroke={INK} strokeWidth={0.03} />
          </g>
        ) : (
          <path
            d={`M${mx - (v === "side" ? 0.1 : 0.18)} ${my + (mouth === "frown" ? 0.07 : 0)} Q${mx} ${my + (mouth === "smile" ? 0.14 : mouth === "frown" ? -0.1 : 0)} ${mx + (v === "side" ? 0.08 : 0.18)} ${my + (mouth === "frown" ? 0.07 : 0)}`}
            stroke={INK}
            strokeWidth={0.07}
            fill="none"
            strokeLinecap="round"
          />
        ))}
      {/* head gear */}
      {look.gear === "helmet" && (
        <g>
          <path d={`M${-xw} ${gearY} A 1.07 1.07 0 0 1 ${xw} ${gearY} Z`} fill={look.gearCol} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          <path d={`M${-xw * 0.55} ${gearY - 0.55} Q${-xw * 0.1} ${gearY - 0.85} ${xw * 0.35} ${gearY - 0.72}`} stroke="#fff" strokeOpacity={0.35} strokeWidth={0.1} fill="none" strokeLinecap="round" />
          <rect x={-xw - 0.07} y={gearY - 0.05} width={2 * xw + 0.14} height={0.17} rx={0.08} fill="#7a4e20" stroke={INK} strokeWidth={0.06} />
          <line x1={v === "front" || v === "back" ? 0 : 0.2} y1={-1.05 - 0.2 * up} x2={v === "front" || v === "back" ? 0 : 0.26} y2={-1.32 - 0.2 * up} stroke={INK} strokeWidth={0.09} strokeLinecap="round" />
          <circle cx={v === "front" || v === "back" ? 0 : 0.27} cy={-1.36 - 0.2 * up} r={0.08} fill={look.gearCol} stroke={INK} strokeWidth={0.05} />
        </g>
      )}
      {look.gear === "turban" && (
        <g>
          <path d={`M-1.1 ${gearY + 0.05} C-1.2 -1.45 1.2 -1.45 1.1 ${gearY + 0.05} C0.6 ${gearY - 0.15} -0.6 ${gearY - 0.15} -1.1 ${gearY + 0.05} Z`} fill={look.gearCol} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          <path d={`M-0.95 ${gearY - 0.3} C-0.3 ${gearY - 0.65} 0.4 ${gearY - 0.75} 0.98 ${gearY - 0.55}`} stroke={INK} strokeOpacity={0.45} strokeWidth={0.05} fill="none" />
          <path d={`M-0.7 ${gearY - 0.68} C-0.1 ${gearY - 0.98} 0.5 ${gearY - 0.98} 0.8 ${gearY - 0.85}`} stroke={INK} strokeOpacity={0.45} strokeWidth={0.05} fill="none" />
          {(v === "side" || v === "back" || v === "3q") && <path d={`M-0.85 ${gearY} C-1.2 0.3 -1.15 0.8 -0.95 1.1 L-0.6 1.05 C-0.75 0.6 -0.7 0.2 -0.5 ${gearY}`} fill={look.gearCol} stroke={INK} strokeWidth={0.06} />}
        </g>
      )}
      {look.gear === "cap" && <path d={`M${-xw} ${gearY} C${-xw} -1.25 ${xw} -1.25 ${xw} ${gearY} Z`} fill={look.gearCol} stroke={INK} strokeWidth={SW} />}
    </g>
  );
};

/** The whole puppet; (x, y) = feet on screen, s = px per unit. */
/** `faceless`: no eyes, brows, mouth or beard (for viewers / films that avoid drawn faces); the body still acts. */
export const GolSir: React.FC<{ x: number; y: number; s: number; look: GolLook; pose: GolPose; opacity?: number; faceless?: boolean }> = ({ x, y, s, look, pose, opacity = 1, faceless = false }) => {
  const v = pose.view;
  const amp = pose.amp ?? 0;
  const ph = pose.walk ?? 0;
  const run = amp > 1.2;
  const bob = -Math.abs(Math.sin(ph)) * 0.1 * amp;
  const rec = pose.recoil ?? 0;
  const lean = (pose.lean ?? 0) + (run && v === "side" ? 14 : 0) - rec * 14;
  const hip: Pt = [0, -1.27 + bob];
  const sideish = v === "side";
  const tw = sideish ? 0.48 : v === "3q" ? 0.62 : 0.7;
  const tx = v === "3q" ? 0.06 : 0;

  // legs
  const sit = Math.max(0, Math.min(1, pose.sit ?? 0));
  const drop = sit * 1.08;
  const legs: { p: [Pt, Pt, Pt]; front: boolean; dir: number }[] = [];
  if (sit > 0) {
    const hy = hip[1] + drop;
    const mixP = (a: Pt, b: Pt): Pt => [a[0] + (b[0] - a[0]) * sit, a[1] + (b[1] - a[1]) * sit];
    if (sideish) {
      for (const [o, front] of [[-0.08, false], [0.08, true]] as const) {
        const hp: Pt = [0.05, hy];
        legs.push({ p: [hp, mixP([0.05, (hy + 0) / 2], [0.9 + o, -0.32 + o]), mixP([0.08, 0], [0.22 + o * 3, -0.05])], front, dir: 1 });
      }
    } else {
      for (const sd of [-1, 1]) {
        const hp: Pt = [sd * 0.3 + tx, hy];
        legs.push({ p: [hp, mixP([sd * 0.33 + tx, hy / 2], [sd * 1.0 + tx, -0.14]), mixP([sd * 0.36 + tx, 0], [-sd * 0.28 + tx, -0.04])], front: true, dir: v === "3q" ? 1 : -sd * 0.4 });
      }
    }
  } else if (sideish) {
    for (const [k, front] of [
      [0, false],
      [Math.PI, true],
    ] as const) {
      const a1 = amp * 0.5 * Math.sin(ph + k);
      const a2 = a1 - amp * 0.75 * Math.max(0, -Math.cos(ph + k));
      legs.push({ p: limb([0.05, hip[1]], a1, 0.66, a2, 0.62), front, dir: 1 });
    }
  } else {
    for (const sd of [-1, 1]) {
      const lift = 0.2 * amp * Math.max(0, Math.sin(ph + (sd > 0 ? Math.PI : 0)));
      const hx = sd * 0.3 + tx;
      const fx = sd * (0.36 + 0.12 * rec) + tx;
      legs.push({ p: [[hx, hip[1]], [(hx + fx) / 2, (hip[1] - lift) / 2], [fx, -lift]], front: true, dir: v === "3q" ? 1 : sd * 0.4 });
    }
  }

  // arms
  const sh = -2.72 + bob;
  const arms = pose.arms ?? "down";
  const swing = amp * 0.45;
  type Arm = { p: [Pt, Pt, Pt]; front: boolean };
  const armL: Arm[] = [];
  if (sideish) {
    for (const [k, front] of [
      [Math.PI, false],
      [0, true],
    ] as const) {
      if (arms === "shield-up" && front) {
        armL.push({ p: limb([0.05, sh], Math.PI * 0.92, 0.6, Math.PI * 1.05, 0.58), front });
        continue;
      }
      if (arms === "up") {
        armL.push({ p: limb([0.05, sh], Math.PI * (front ? 0.82 : 0.9), 0.6, Math.PI * (front ? 0.92 : 0.98), 0.56), front });
        continue;
      }
      if (arms === "reach" && front) {
        armL.push({ p: limb([0.05, sh], Math.PI * 0.42, 0.6, Math.PI * 0.5, 0.56), front });
        continue;
      }
      if (arms === "lap" || (arms === "tasbeeh" && !front)) {
        armL.push({ p: [[0.05, sh], [front ? 0.28 : 0.12, sh + 0.62], [front ? 0.72 : 0.6, sh + 1.12]], front });
        continue;
      }
      if (arms === "dua" || arms === "tasbeeh") {
        armL.push({ p: [[0.05, sh], [front ? 0.3 : 0.18, sh + 0.66], [front ? 0.78 : 0.7, sh + (arms === "dua" ? 0.38 : 0.62)]], front });
        continue;
      }
      const a1 = -swing * Math.sin(ph + k) * (run ? 1.3 : 1);
      armL.push({ p: limb([0.05, sh], a1, 0.6, a1 + (run ? 1.5 : 0.25), 0.56), front });
    }
  } else {
    for (const sd of [-1, 1]) {
      const sx = sd * (tw - 0.08) + tx;
      let p: [Pt, Pt, Pt];
      if (arms === "lap" || (arms === "tasbeeh" && sd < 0)) p = [[sx, sh], [sd * (tw + 0.3) + tx, sh + 0.6], [sd * (tw + 0.05) + tx, sh + 1.12]];
      else if (arms === "dua") p = [[sx, sh], [sd * (tw + 0.28) + tx, sh + 0.68], [sd * 0.4 + tx, sh + 0.36]];
      else if (arms === "tasbeeh") p = [[sx, sh], [sd * (tw + 0.25) + tx, sh + 0.7], [sd * 0.3 + tx, sh + 0.66]];
      else if (arms === "cover") p = [[sx, sh], [sd * 1.15 + tx, -3.45], [sd * 0.55 + tx, -4.45]];
      else if (arms === "up") p = [[sx, sh], [sd * 1.15 + tx, -3.85], [sd * 1.35 + tx, -4.95]];
      else if (arms === "reach" && sd > 0) p = [[sx, sh], [sd * 0.95 + tx, -2.85], [sd * 0.7 + tx, -2.55]];
      else if (arms === "shield-up" && sd < 0) p = [[sx, sh], [-1.2 + tx, -3.7], [-0.55 + tx, -5.0]];
      else if (arms === "spear" && sd > 0) p = [[sx, sh], [sd * 1.05 + tx, -2.25], [0.86 + tx, -2.02]];
      else {
        const a = sd * (0.18 + 0.1 * rec) + (v === "3q" ? 0.05 : 0);
        p = limb([sx, sh], a + sd * swing * 0.2 * Math.sin(ph), 0.6, a * 0.6, 0.56);
      }
      armL.push({ p, front: true });
    }
  }

  const torso = sideish
    ? `M${-tw * 0.85} ${sh - 0.2} Q${-tw} ${sh - 0.28} ${-tw} ${sh + 0.15} L${-tw - 0.08} -1.0 Q0 -0.88 ${tw + 0.12} -1.0 L${tw} ${sh + 0.2} Q${tw + 0.05} ${sh - 0.28} ${tw * 0.6} ${sh - 0.24} Z`
    : `M${-tw + 0.1 + tx} ${sh - 0.22} Q${-tw - 0.02 + tx} ${sh - 0.18} ${-tw + tx} ${sh + 0.2} L${-tw - 0.06 + tx} -1.0 Q${tx} -0.86 ${tw + 0.06 + tx} -1.0 L${tw + tx} ${sh + 0.2} Q${tw + 0.02 + tx} ${sh - 0.18} ${tw - 0.1 + tx} ${sh - 0.22} Z`;
  const head: Pt = [tx * 1.5 + (sideish ? 0.1 : 0), -GOL_HEAD_Y + bob];
  const shieldBack = look.shield && (arms === "pump" || arms === "down") && sideish;
  const shieldFront = look.shield && !sideish && (arms === "spear" || arms === "down");
  return (
    <g transform={`translate(${x} ${y}) scale(${s * ((v === "back" ? !pose.flip : pose.flip) ? -1 : 1)} ${s})`} opacity={opacity}>
      <ellipse cx={0} cy={0.02} rx={0.95} ry={0.2} fill="#140c06" opacity={0.25} />
      <g transform={`translate(0 ${drop}) rotate(${lean} 0 ${hip[1]})`}>
        {shieldBack && <Shield at={[-0.35, sh + 0.75]} r={0.66} col={look.shield!} squash={0.45} />}
        {armL.filter((a) => !a.front).map((a, i) => (
          <g key={`ab${i}`}>
            <Stick p={a.p} w={0.12} />
            <Hand at={a.p[2]} skin={look.skin} />
          </g>
        ))}
      </g>
      {legs.filter((l) => !l.front).map((l, i) => (
        <g key={`lb${i}`}>
          <Stick p={l.p} />
          <Foot at={l.p[2]} dir={l.dir} />
        </g>
      ))}
      {legs.filter((l) => l.front).map((l, i) => (
        <g key={`lf${i}`}>
          <Stick p={l.p} />
          <Foot at={l.p[2]} dir={l.dir} />
        </g>
      ))}
      <g transform={`translate(0 ${drop}) rotate(${lean} 0 ${hip[1]})`}>
        <path d={torso} fill={look.tunic} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
        <path d={`M${tx + (sideish ? -tw * 0.3 : tw * 0.25)} ${sh - 0.1} L${tx + (sideish ? -tw * 0.1 : tw * 0.55)} -1.0`} stroke="#3a1c0c" strokeOpacity={0.12} strokeWidth={0.5} />
        <path d={`M${-tw - 0.05 + tx} -1.12 Q${tx} -0.98 ${tw + 0.05 + tx} -1.12`} stroke={look.trim} strokeWidth={0.12} fill="none" />
        <rect x={-tw - 0.02 + tx} y={-1.85} width={2 * tw + 0.04} height={0.2} rx={0.05} fill={look.belt} stroke={INK} strokeWidth={0.05} />
        {v !== "back" && <rect x={tx + (sideish ? 0.25 : -0.11)} y={-1.88} width={0.22} height={0.26} rx={0.04} fill="#d8a848" stroke={INK} strokeWidth={0.04} />}
        {v !== "back" && !sideish && <path d={`M${-0.32 + tx} ${sh - 0.2} Q${tx} ${sh + 0.22} ${0.32 + tx} ${sh - 0.2}`} stroke={look.trim} strokeWidth={0.1} fill="none" />}
        {look.spear && arms === "spear" && !sideish && <Spear from={[0.86 + tx, -0.15]} to={[0.86 + tx, -5.6]} />}
        {look.spear && arms === "pump" && sideish && <Spear from={[-0.9, sh + 1.1]} to={[1.6, sh - 0.6]} />}
        {shieldFront && <Shield at={[-tw - 0.18 + tx, -2.05]} r={0.62} col={look.shield!} squash={v === "3q" ? 0.7 : 0.85} />}
        {armL.filter((a) => a.front).map((a, i) => (
          <g key={`af${i}`}>
            <Stick p={a.p} w={0.12} />
            <Hand at={a.p[2]} skin={look.skin} />
          </g>
        ))}
        <g transform={`translate(${head[0]} ${head[1]})`}>
          <Head look={look} pose={pose} faceless={faceless} />
        </g>
        {arms === "shield-up" && look.shield && !sideish && <Shield at={[-0.3 + tx, -5.35]} r={0.95} col={look.shield} squash={0.42} rot={82} />}
        {arms === "shield-up" && look.shield && sideish && <Shield at={[0.25, -4.85]} r={0.8} col={look.shield} squash={0.35} rot={80} />}
        {arms === "cover" && armL.map((a, i) => <Hand key={`hc${i}`} at={a.p[2]} skin={look.skin} />)}
        {arms === "tasbeeh" && (() => {
          const hnd = armL.filter((a) => a.front).map((a) => a.p[2]).sort((a, b) => (sideish ? b[0] - a[0] : b[0] - a[0]))[0];
          if (!hnd) return null;
          const n = 11;
          const tick = ((pose.beads ?? 0) / (Math.PI * 2)) % 1;
          return (
            <g>
              {Array.from({ length: n }, (_, i) => {
                const a = (i / n) * Math.PI * 2 + tick * (Math.PI * 2) / n;
                const bx = hnd[0] + Math.sin(a) * 0.16;
                const by = hnd[1] + 0.26 + Math.cos(a) * 0.24;
                return <circle key={`bd${i}`} cx={bx} cy={by} r={0.055} fill={i === 0 ? "#e8c070" : "#7a3a22"} stroke={INK} strokeWidth={0.025} />;
              })}
              <circle cx={hnd[0]} cy={hnd[1] + 0.56} r={0.06} fill="#3a6a4a" stroke={INK} strokeWidth={0.025} />
              <Hand at={hnd} skin={look.skin} />
            </g>
          );
        })()}
      </g>
    </g>
  );
};

/** Toon dust burst (cream puffs with ink outline) around (x, y), k = 0..1 life, r = radius px. */
export const ToonDust: React.FC<{ x: number; y: number; r: number; k: number; seed?: number }> = ({ x, y, r, k, seed = 1 }) => {
  if (k <= 0 || k >= 1) return null;
  const grow = 1 - Math.pow(1 - Math.min(1, k * 2.2), 3);
  const fade = k < 0.5 ? 1 : 1 - (k - 0.5) / 0.5;
  const thin = 1 - 0.55 * Math.max(0, k - 0.45) / 0.55;
  const puffs = Array.from({ length: 11 }, (_, i) => {
    const h = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453;
    const u = h - Math.floor(h);
    const a = (i / 11) * Math.PI * 2 + u;
    const d = (0.25 + 0.55 * u) * grow;
    return { cx: Math.cos(a) * d * r * 1.15, cy: -Math.abs(Math.sin(a)) * d * r * 0.9 - grow * r * 0.25 - k * r * 0.25, rr: r * (0.28 + 0.22 * u) * (0.5 + 0.6 * grow) * thin };
  });
  return (
    <g transform={`translate(${x} ${y})`} opacity={fade}>
      {puffs.map((p, i) => (
        <circle key={`s${i}`} cx={p.cx} cy={p.cy} r={p.rr} fill="#a8855a" stroke={INK} strokeWidth={Math.max(2, r * 0.025)} />
      ))}
      {puffs.map((p, i) => (
        <circle key={`l${i}`} cx={p.cx - p.rr * 0.12} cy={p.cy - p.rr * 0.16} r={p.rr * 0.8} fill="#e8cfa0" />
      ))}
      {Array.from({ length: 9 }, (_, i) => {
        const a = -Math.PI * (0.1 + 0.8 * (i / 8));
        const d = r * (0.4 + 1.3 * Math.min(1, k * 1.8));
        return <circle key={`b${i}`} cx={Math.cos(a) * d} cy={Math.sin(a) * d * 0.8 + k * k * r * 0.9} r={Math.max(2, r * 0.035)} fill="#5a3a22" stroke={INK} strokeWidth={1.5} />;
      })}
    </g>
  );
};

/**
 * Toon bird (side view, facing right; `flip` faces left), drawn in the GolSir style: blue-black swallow with a pale
 * belly, forked tail, long flapping wings, a round eye, a clay pebble in the beak and one in each claw.
 * Units: body ~2.4 long, centre (0, 0); `released` empties the near claw. `s` = px per unit.
 */
export const ToonBird: React.FC<{ x: number; y: number; s: number; t: number; flip?: boolean; released?: boolean; beakPebble?: boolean }> = ({ x, y, s, t, flip = false, released = false, beakPebble = true }) => {
  const flap = Math.sin(t * 16);
  const wing = (back: boolean) => {
    const a = (back ? -8 : 0) + flap * (back ? 34 : 42) - 10;
    return (
      <g transform={`translate(0.15 -0.32) rotate(${-a}) scale(1 ${0.55 + 0.45 * Math.abs(Math.cos(t * 16))})`}>
        <path d="M0 0 C-0.5 -0.55 -1.5 -0.85 -2.5 -0.75 C-1.6 -0.45 -0.8 -0.15 -0.15 0.25 Z" fill={back ? "#1c2430" : "#2c3a4e"} stroke={INK} strokeWidth={0.06} strokeLinejoin="round" />
        {!back && <path d="M-0.4 -0.12 C-1.0 -0.42 -1.6 -0.58 -2.2 -0.64" stroke="#6a86a8" strokeWidth={0.06} fill="none" strokeLinecap="round" />}
      </g>
    );
  };
  const peb = (cx: number, cy: number, r: number) => (
    <g>
      <ellipse cx={cx} cy={cy} rx={r} ry={r * 0.85} fill="#8c5636" stroke={INK} strokeWidth={0.05} />
      <circle cx={cx - r * 0.3} cy={cy - r * 0.35} r={r * 0.25} fill="#c8946a" />
    </g>
  );
  return (
    <g transform={`translate(${x} ${y}) scale(${s * (flip ? -1 : 1)} ${s})`}>
      {wing(true)}
      {/* tail */}
      <path d="M-0.9 -0.05 L-1.75 -0.35 L-1.3 -0.02 L-1.8 0.25 Z" fill="#1c2430" stroke={INK} strokeWidth={0.06} strokeLinejoin="round" />
      {/* legs + claw pebbles */}
      {[-0.05, 0.2].map((lx, i) => {
        const empty = i === 1 && released;
        return (
          <g key={i}>
            <path d={`M${lx} 0.3 L${lx + 0.04} ${empty ? 0.5 : 0.56}`} stroke={INK} strokeWidth={0.06} strokeLinecap="round" />
            {empty ? <path d={`M${lx - 0.04} 0.56 L${lx + 0.04} 0.5 L${lx + 0.13} 0.57`} stroke={INK} strokeWidth={0.05} fill="none" strokeLinecap="round" /> : peb(lx + 0.05, 0.66, 0.13)}
          </g>
        );
      })}
      {/* body */}
      <path d="M-1.0 -0.05 C-0.6 -0.45 0.5 -0.5 0.9 -0.28 C1.1 0.05 0.7 0.42 0.1 0.4 C-0.4 0.38 -0.8 0.2 -1.0 -0.05 Z" fill="#2c3a4e" stroke={INK} strokeWidth={0.07} strokeLinejoin="round" />
      <path d="M-0.6 0.12 C-0.2 0.38 0.5 0.4 0.85 0.12 C0.6 0.36 0.1 0.42 -0.3 0.33 Z" fill="#f0e6d2" />
      {/* head */}
      <circle cx={0.88} cy={-0.3} r={0.36} fill="#2c3a4e" stroke={INK} strokeWidth={0.07} />
      <path d="M0.62 -0.08 C0.8 0.06 1.05 0.04 1.18 -0.14" fill="#b8442e" stroke={INK} strokeWidth={0.04} />
      <circle cx={1.0} cy={-0.38} r={0.13} fill="#fff" stroke={INK} strokeWidth={0.04} />
      <circle cx={1.04} cy={-0.38} r={0.065} fill={INK} />
      <circle cx={1.02} cy={-0.41} r={0.022} fill="#fff" />
      {/* beak */}
      <path d="M1.18 -0.32 L1.52 -0.22 L1.17 -0.15 Z" fill="#3a3028" stroke={INK} strokeWidth={0.04} strokeLinejoin="round" />
      {beakPebble && peb(1.55, -0.2, 0.12)}
      {wing(false)}
    </g>
  );
};
