// Animals from every side (owner, 2026-12-08: "ghode kutte un sabke… alag alag side save kar"): one parametric
// four-legged animal drawn from the SIDE, FRONT, BACK and TOP in the same painted style as the people
// (MusafirViews), with species presets: horse, donkey, camel, cow, goat, sheep, dog, cat. A walk cycle (diagonal leg
// pairs), tail swish, ear flicks, head bob, blinking. viewFor() (MusafirViews) picks the view in a hybrid-3D film:
//   <Animals3D shot={shot} animals={[{ key: "ghoda", species: "horse", at, face, walk: 1, step: f / 6 }]} />
// Units: hooves at (0,0), y down, faces +x in the side view; the withers are SP.legL + SP.bodyH above the ground.

import React from "react";
import { blink, LINE, OUT, VH, VW } from "../kit";
import { project, shotCamera, type Shot, type V3 } from "../../three-d/library/World3D";
import { viewFor, type PuppetView, type ViewInfo } from "../MusafirViews";

const st = { stroke: OUT, strokeWidth: LINE, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

export type Coat = { base: string; shade: string; light: string; mane: string; hoof: string; nose: string; patch?: string };
export type Species = {
  /** metres at the withers (for 3D scale) */
  m: number;
  bodyL: number;
  bodyH: number;
  bodyW: number;
  legL: number;
  legW: number;
  neckL: number;
  neckW: number;
  /** degrees above horizontal */
  neckA: number;
  headL: number;
  headW: number;
  /** degrees the head points below horizontal */
  headA: number;
  face: "long" | "round";
  ears: "pointed" | "long" | "floppy" | "small" | "tall";
  tail: "hair" | "bushy" | "thin" | "tuft" | "stub" | "curl";
  feet: "hoof" | "paw" | "pad";
  mane?: boolean;
  hump?: boolean;
  horns?: "goat" | "cow";
  beard?: boolean;
  wool?: boolean;
  coat: Coat;
};

export const SPECIES: Record<string, Species> = {
  horse: { m: 1.6, bodyL: 300, bodyH: 120, bodyW: 120, legL: 170, legW: 26, neckL: 130, neckW: 70, neckA: 58, headL: 120, headW: 52, headA: 62, face: "long", ears: "pointed", tail: "hair", feet: "hoof", mane: true, coat: { base: "#8a4e2a", shade: "#6a3a1e", light: "#a8683e", mane: "#1e1410", hoof: "#2a2420", nose: "#3a2a22" } },
  donkey: { m: 1.15, bodyL: 250, bodyH: 116, bodyW: 110, legL: 140, legW: 24, neckL: 100, neckW: 66, neckA: 40, headL: 120, headW: 56, headA: 50, face: "long", ears: "long", tail: "tuft", feet: "hoof", mane: true, coat: { base: "#8a8478", shade: "#6e685e", light: "#b8b2a6", mane: "#3a3630", hoof: "#2a2622", nose: "#e8e2d6" } },
  camel: { m: 2.0, bodyL: 290, bodyH: 120, bodyW: 120, legL: 220, legW: 24, neckL: 170, neckW: 50, neckA: 20, headL: 100, headW: 44, headA: 10, face: "long", ears: "small", tail: "tuft", feet: "pad", hump: true, coat: { base: "#c8a070", shade: "#a8804e", light: "#e0bc8a", mane: "#8a6a44", hoof: "#5a4632", nose: "#8a6a4a" } },
  cow: { m: 1.4, bodyL: 300, bodyH: 140, bodyW: 150, legL: 130, legW: 28, neckL: 70, neckW: 90, neckA: 20, headL: 100, headW: 66, headA: 45, face: "long", ears: "small", tail: "tuft", feet: "hoof", horns: "cow", coat: { base: "#f2ede2", shade: "#d0c8b8", light: "#ffffff", mane: "#2a2420", hoof: "#2a2420", nose: "#e8a0a0", patch: "#2a2420" } },
  goat: { m: 0.75, bodyL: 220, bodyH: 100, bodyW: 90, legL: 140, legW: 18, neckL: 80, neckW: 44, neckA: 50, headL: 84, headW: 40, headA: 40, face: "long", ears: "floppy", tail: "stub", feet: "hoof", horns: "goat", beard: true, coat: { base: "#5a4232", shade: "#3e2e22", light: "#7a5e48", mane: "#2a1e16", hoof: "#1e1610", nose: "#2a1e16" } },
  sheep: { m: 0.8, bodyL: 230, bodyH: 130, bodyW: 120, legL: 110, legW: 16, neckL: 50, neckW: 50, neckA: 40, headL: 76, headW: 44, headA: 40, face: "long", ears: "floppy", tail: "stub", feet: "hoof", wool: true, coat: { base: "#f0ead8", shade: "#d0c8b0", light: "#ffffff", mane: "#3a3430", hoof: "#2a2420", nose: "#3a3430" } },
  dog: { m: 0.55, bodyL: 220, bodyH: 90, bodyW: 70, legL: 120, legW: 20, neckL: 60, neckW: 46, neckA: 45, headL: 80, headW: 54, headA: 5, face: "round", ears: "tall", tail: "bushy", feet: "paw", coat: { base: "#c8a070", shade: "#a07c50", light: "#e8c898", mane: "#8a6a44", hoof: "#5a4632", nose: "#1e1610" } },
  cat: { m: 0.28, bodyL: 190, bodyH: 70, bodyW: 56, legL: 90, legW: 16, neckL: 30, neckW: 40, neckA: 50, headL: 60, headW: 56, headA: 0, face: "round", ears: "pointed", tail: "thin", feet: "paw", coat: { base: "#d8884a", shade: "#b06a34", light: "#f0a868", mane: "#8a4a24", hoof: "#8a4a24", nose: "#e88a8a" } },
};

export type AnimalPose = { step: number; walk: number; t: number; graze?: number; seed?: number };

const rad = (d: number) => (d * Math.PI) / 180;
const LEG_PH = { fn: 0, hf: 0, ff: Math.PI, hn: Math.PI }; // diagonal pairs move together

/** A leg seen from the side: thigh + shin (+ knee bend on the swing), hoof/paw. */
const SideLeg: React.FC<{ x: number; y: number; sp: Species; ph: number; p: AnimalPose; far?: boolean; hind?: boolean }> = ({ x, y, sp, ph, p, far, hind }) => {
  const sw = Math.sin(p.step + ph) * 26 * p.walk;
  const lift = Math.max(0, Math.cos(p.step + ph)) * p.walk;
  const L = -y; // hip height above the ground
  const a1 = rad(sw);
  const kx = x + Math.sin(a1) * L * 0.5;
  const ky = y + Math.cos(a1) * L * 0.5;
  const bend = rad((hind ? -1 : 1) * lift * 40);
  const fx = kx + Math.sin(a1 + bend) * L * 0.5;
  const fy = Math.min(0, ky + Math.cos(a1 + bend) * L * 0.5);
  const c = sp.coat;
  const col = far ? c.shade : c.base;
  const d = `M ${x} ${y} L ${kx} ${ky} L ${fx} ${fy}`;
  return (
    <g>
      <path d={d} fill="none" stroke={OUT} strokeWidth={sp.legW + LINE * 2} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={col} strokeWidth={sp.legW} strokeLinecap="round" strokeLinejoin="round" />
      {sp.feet === "hoof" ? (
        <path d={`M ${fx - sp.legW * 0.6} ${fy - 12} L ${fx + sp.legW * 0.7} ${fy - 12} L ${fx + sp.legW * 0.9} ${fy} L ${fx - sp.legW * 0.6} ${fy} Z`} fill={c.hoof} {...st} strokeWidth={2.5} />
      ) : sp.feet === "pad" ? (
        <ellipse cx={fx + 4} cy={fy - 5} rx={sp.legW * 0.9} ry={7} fill={far ? c.shade : c.light} {...st} strokeWidth={2.5} />
      ) : (
        <ellipse cx={fx + 6} cy={fy - 6} rx={sp.legW * 0.75} ry={8} fill={col} {...st} strokeWidth={2.5} />
      )}
    </g>
  );
};

const Eye: React.FC<{ x: number; y: number; r: number; open: number }> = ({ x, y, r, open }) => (
  <g>
    <ellipse cx={x} cy={y} rx={r} ry={r * Math.max(0.1, open)} fill="#1a120c" />
    {open > 0.4 && <circle cx={x - r * 0.3} cy={y - r * 0.3} r={r * 0.35} fill="#fff" />}
  </g>
);

const Ear: React.FC<{ sp: Species; x: number; y: number; rot: number; col: string; inner: string }> = ({ sp, x, y, rot, col, inner }) => {
  const e = sp.ears;
  const [w, h] = e === "long" ? [14, 70] : e === "tall" ? [16, 38] : e === "pointed" ? [12, 28] : e === "floppy" ? [12, 30] : [9, 14];
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot + (e === "floppy" ? 130 : 0)})`}>
      <path d={`M ${-w} 0 Q ${-w * 0.8} ${-h * 0.7} 0 ${-h} Q ${w * 0.8} ${-h * 0.7} ${w} 0 Z`} fill={col} {...st} strokeWidth={2.5} />
      <path d={`M ${-w * 0.45} -3 Q ${-w * 0.35} ${-h * 0.55} 0 ${-h * 0.75} Q ${w * 0.35} ${-h * 0.55} ${w * 0.45} -3 Z`} fill={inner} opacity={0.8} />
    </g>
  );
};

const Horns: React.FC<{ sp: Species; x: number; y: number; flip?: number }> = ({ sp, x, y, flip = 1 }) =>
  sp.horns === "goat" ? (
    <path d={`M ${x} ${y} Q ${x - 10 * flip} ${y - 34} ${x - 34 * flip} ${y - 30} Q ${x - 16 * flip} ${y - 22} ${x + 8 * flip} ${y} Z`} fill="#c8b898" {...st} strokeWidth={2.5} />
  ) : sp.horns === "cow" ? (
    <path d={`M ${x} ${y} Q ${x + 16 * flip} ${y - 4} ${x + 22 * flip} ${y - 22} Q ${x + 8 * flip} ${y - 10} ${x - 4 * flip} ${y - 6} Z`} fill="#e8dcc0" {...st} strokeWidth={2.5} />
  ) : null;

/** Tail from (x, y) hanging/swishing; dir = -1 behind to the left in the side view. */
const Tail: React.FC<{ sp: Species; x: number; y: number; t: number; dir: number; view: "side" | "back" | "top" }> = ({ sp, x, y, t, dir, view }) => {
  const c = sp.coat;
  const sw = Math.sin(t * 2.6) * (view === "back" ? 14 : 8);
  if (sp.tail === "stub") return <ellipse cx={x + dir * 8} cy={y - 6} rx={10} ry={8} fill={c.base} {...st} strokeWidth={2.5} />;
  if (sp.tail === "hair")
    return view === "side" ? (
      <path d={`M ${x} ${y} Q ${x + dir * 40} ${y + 30} ${x + dir * (30 + sw)} ${y + 150} Q ${x + dir * 10} ${y + 150} ${x + dir * 6} ${y + 60} Z`} fill={c.mane} {...st} strokeWidth={2.5} />
    ) : (
      <path d={`M ${x - 10} ${y} Q ${x - 20 + sw} ${y + 80} ${x - 10 + sw} ${y + 150} L ${x + 14 + sw} ${y + 150} Q ${x + 20 + sw} ${y + 80} ${x + 10} ${y} Z`} fill={c.mane} {...st} strokeWidth={2.5} />
    );
  if (sp.tail === "bushy")
    return <path d={`M ${x} ${y} Q ${x + dir * 50} ${y - 50 + sw} ${x + dir * 40} ${y - 90 + sw} Q ${x + dir * 20} ${y - 60} ${x - dir * 4} ${y + 10} Z`} fill={c.base} {...st} strokeWidth={2.5} />;
  if (sp.tail === "thin") return <path d={`M ${x} ${y} Q ${x + dir * 50} ${y + 10} ${x + dir * (40 + sw)} ${y - 70}`} fill="none" stroke={OUT} strokeWidth={14} strokeLinecap="round" />;
  if (sp.tail === "curl") return <path d={`M ${x} ${y} q ${dir * 20} -20 ${dir * 6} -30 q ${-dir * 12} -6 ${-dir * 6} 8`} fill="none" stroke={c.base} strokeWidth={8} strokeLinecap="round" />;
  // tuft: thin tail with a hair tuft at the end
  return (
    <g>
      <path d={view === "side" ? `M ${x} ${y} Q ${x + dir * 14} ${y + 50} ${x + dir * (10 + sw * 0.6)} ${y + 100}` : `M ${x} ${y} Q ${x + sw * 0.5} ${y + 50} ${x + sw} ${y + 100}`} fill="none" stroke={OUT} strokeWidth={9} strokeLinecap="round" />
      <path d={view === "side" ? `M ${x} ${y} Q ${x + dir * 14} ${y + 50} ${x + dir * (10 + sw * 0.6)} ${y + 100}` : `M ${x} ${y} Q ${x + sw * 0.5} ${y + 50} ${x + sw} ${y + 100}`} fill="none" stroke={c.base} strokeWidth={5} strokeLinecap="round" />
      <ellipse cx={x + (view === "side" ? dir * (10 + sw * 0.6) : sw)} cy={y + 110} rx={9} ry={16} fill={c.mane} {...st} strokeWidth={2.5} />
    </g>
  );
};

/** Wool edge: scallops along an ellipse. */
const Wool: React.FC<{ cx: number; cy: number; rx: number; ry: number; col: string; n?: number }> = ({ cx, cy, rx, ry, col, n = 16 }) => (
  <g>
    {Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      return <circle key={i} cx={cx + Math.cos(a) * rx} cy={cy + Math.sin(a) * ry} r={Math.min(rx, ry) * 0.32} fill={col} {...st} strokeWidth={2.5} />;
    })}
    <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={col} />
  </g>
);

// ------------------------------------------------------------------ SIDE
const AnimalSide: React.FC<{ sp: Species; p: AnimalPose }> = ({ sp, p }) => {
  const c = sp.coat;
  const bob = -Math.abs(Math.sin(p.step)) * 5 * p.walk;
  const top = -(sp.legL + sp.bodyH) + bob;
  const bot = -sp.legL + bob;
  const bl = sp.bodyL / 2;
  const cy = (top + bot) / 2;
  const hipX = -bl + sp.bodyL * 0.2;
  const shX = bl - sp.bodyL * 0.2;
  const graze = p.graze ?? 0;
  const nA = rad(sp.neckA * (1 - graze * 1.6) + Math.sin(p.step * 2) * 3 * p.walk);
  const nx0 = bl - sp.bodyL * 0.08;
  const ny0 = top + sp.bodyH * 0.25;
  const nx1 = nx0 + Math.cos(nA) * sp.neckL;
  const ny1 = ny0 - Math.sin(nA) * sp.neckL;
  const hA = sp.headA + graze * 40;
  const open = blink(p.t * 30, p.seed ?? 3);
  const body = `M ${-bl} ${cy} Q ${-bl} ${top} ${-bl + 40} ${top} L ${bl - 30} ${top + 6} Q ${bl + 10} ${top + 10} ${bl + 6} ${cy} Q ${bl} ${bot + 4} ${bl - 40} ${bot} L ${-bl + 40} ${bot} Q ${-bl} ${bot} ${-bl} ${cy} Z`;
  const nw = sp.neckW / 2;
  const nperp = [Math.sin(nA), Math.cos(nA)];
  const neck = `M ${nx0 - nperp[0] * nw} ${ny0 - nperp[1] * nw} L ${nx1 - nperp[0] * nw * 0.7} ${ny1 - nperp[1] * nw * 0.7} L ${nx1 + nperp[0] * nw * 0.7} ${ny1 + nperp[1] * nw * 0.7} L ${nx0 + nperp[0] * nw * 1.4} ${ny0 + nperp[1] * nw * 1.4} Z`;
  const flick = Math.sin(p.t * 1.7 + (p.seed ?? 0)) > 0.92 ? 12 : 0;
  return (
    <g>
      <ellipse cx={0} cy={2} rx={bl + 20} ry={12} fill="#2a1a10" opacity={0.22} />
      {/* far legs */}
      <SideLeg x={hipX + 10} y={bot - 6} sp={sp} ph={LEG_PH.hf} p={p} far hind />
      <SideLeg x={shX + 10} y={bot - 6} sp={sp} ph={LEG_PH.ff} p={p} far />
      <Tail sp={sp} x={-bl + 4} y={top + 16} t={p.t} dir={-1} view="side" />
      {/* neck + head */}
      <path d={neck} fill={c.base} {...st} />
      {sp.mane && <path d={`M ${nx0 - nperp[0] * nw - 6} ${ny0 - nperp[1] * nw} L ${nx1 - nperp[0] * nw * 0.7 - 4} ${ny1 - nperp[1] * nw * 0.7 - 6}`} stroke={c.mane} strokeWidth={14} strokeLinecap="round" />}
      {/* body */}
      {sp.wool ? <Wool cx={0} cy={cy} rx={bl} ry={sp.bodyH / 2} col={c.base} n={22} /> : <path d={body} fill={c.base} {...st} />}
      {!sp.wool && <path d={`M ${-bl + 30} ${bot - 6} Q 0 ${bot + 4} ${bl - 40} ${bot - 6} L ${bl - 40} ${cy + 10} Q 0 ${cy + 22} ${-bl + 30} ${cy + 10} Z`} fill={c.shade} opacity={0.55} />}
      {!sp.wool && <path d={`M ${-bl + 40} ${top + 14} Q 0 ${top + 6} ${bl - 40} ${top + 18}`} fill="none" stroke={c.light} strokeWidth={10} strokeLinecap="round" opacity={0.6} />}
      {c.patch && (
        <g fill={c.patch} opacity={0.9}>
          <path d={`M ${-bl + 50} ${top + 20} q 40 -10 60 20 q -10 40 -50 30 q -20 -20 -10 -50 Z`} />
          <path d={`M ${30} ${cy - 10} q 40 -20 60 10 q 0 30 -40 30 q -30 -10 -20 -40 Z`} />
        </g>
      )}
      {sp.hump && <path d={`M ${-bl * 0.5} ${top + 10} Q ${-bl * 0.1} ${top - 90} ${bl * 0.35} ${top + 10} Z`} fill={c.base} {...st} />}
      {/* near legs */}
      <SideLeg x={hipX} y={bot - 10} sp={sp} ph={LEG_PH.hn} p={p} hind />
      <SideLeg x={shX} y={bot - 10} sp={sp} ph={LEG_PH.fn} p={p} />
      <g transform={`translate(${nx1} ${ny1}) rotate(${hA})`}>
        <Ear sp={sp} x={-sp.headL * 0.1} y={-sp.headW * 0.4} rot={-20 - flick} col={c.base} inner={c.light} />
        {sp.horns && <Horns sp={sp} x={0} y={-sp.headW * 0.45} />}
        {sp.face === "long" ? (
          <path d={`M ${-sp.headL * 0.2} ${-sp.headW * 0.5} Q ${sp.headL * 0.4} ${-sp.headW * 0.6} ${sp.headL * 0.9} ${-sp.headW * 0.25} Q ${sp.headL * 1.02} ${sp.headW * 0.05} ${sp.headL * 0.9} ${sp.headW * 0.32} Q ${sp.headL * 0.4} ${sp.headW * 0.5} ${-sp.headL * 0.2} ${sp.headW * 0.45} Z`} fill={c.base} {...st} />
        ) : (
          <>
            <circle cx={sp.headL * 0.15} cy={0} r={sp.headW * 0.52} fill={c.base} {...st} />
            <path d={`M ${sp.headL * 0.4} ${-sp.headW * 0.16} Q ${sp.headL * 0.95} ${-sp.headW * 0.18} ${sp.headL * 0.92} ${sp.headW * 0.12} Q ${sp.headL * 0.8} ${sp.headW * 0.34} ${sp.headL * 0.4} ${sp.headW * 0.3} Z`} fill={c.light} {...st} />
          </>
        )}
        <ellipse cx={sp.headL * 0.86} cy={sp.headW * 0.04} rx={7} ry={5} fill={c.nose} />
        <path d={`M ${sp.headL * 0.86} ${sp.headW * 0.2} Q ${sp.headL * 0.7} ${sp.headW * 0.3} ${sp.headL * 0.6} ${sp.headW * 0.24}`} fill="none" stroke={OUT} strokeWidth={2.5} strokeLinecap="round" />
        <Eye x={sp.headL * 0.28} y={-sp.headW * 0.16} r={Math.max(5, sp.headW * 0.1)} open={open} />
        {sp.beard && <path d={`M ${sp.headL * 0.66} ${sp.headW * 0.36} Q ${sp.headL * 0.62} ${sp.headW * 0.9} ${sp.headL * 0.5} ${sp.headW * 1.0} Q ${sp.headL * 0.52} ${sp.headW * 0.6} ${sp.headL * 0.5} ${sp.headW * 0.4} Z`} fill={c.mane} {...st} strokeWidth={2} />}
        {sp.wool && <circle cx={-sp.headL * 0.05} cy={-sp.headW * 0.35} r={sp.headW * 0.35} fill={c.light} {...st} strokeWidth={2.5} />}
      </g>
    </g>
  );
};

// ------------------------------------------------------------------ FRONT / BACK
const FaceFront: React.FC<{ sp: Species; p: AnimalPose; c: Coat }> = ({ sp, p, c }) => {
  const open = blink(p.t * 30, p.seed ?? 3);
  const hw = sp.headW * 0.55;
  const hl = sp.face === "long" ? sp.headL * 0.85 : sp.headW * 0.9;
  const flick = Math.sin(p.t * 1.7 + (p.seed ?? 0)) > 0.92 ? 14 : 0;
  return (
    <g>
      <Ear sp={sp} x={-hw * 0.8} y={-hl * 0.4} rot={-35 - flick} col={c.base} inner={c.light} />
      <Ear sp={sp} x={hw * 0.8} y={-hl * 0.4} rot={35} col={c.base} inner={c.light} />
      {sp.horns === "goat" && (
        <>
          <Horns sp={sp} x={-hw * 0.4} y={-hl * 0.42} flip={1} />
          <Horns sp={sp} x={hw * 0.4} y={-hl * 0.42} flip={-1} />
        </>
      )}
      {sp.horns === "cow" && (
        <>
          <Horns sp={sp} x={-hw * 0.7} y={-hl * 0.4} flip={-1} />
          <Horns sp={sp} x={hw * 0.7} y={-hl * 0.4} flip={1} />
        </>
      )}
      {sp.face === "long" ? (
        <path d={`M ${-hw} ${-hl * 0.45} Q 0 ${-hl * 0.62} ${hw} ${-hl * 0.45} Q ${hw * 1.02} ${hl * 0.1} ${hw * 0.72} ${hl * 0.5} Q 0 ${hl * 0.72} ${-hw * 0.72} ${hl * 0.5} Q ${-hw * 1.02} ${hl * 0.1} ${-hw} ${-hl * 0.45} Z`} fill={c.base} {...st} />
      ) : (
        <ellipse cx={0} cy={0} rx={hw * 1.05} ry={hl * 0.55} fill={c.base} {...st} />
      )}
      {sp.wool && <ellipse cx={0} cy={-hl * 0.42} rx={hw * 0.9} ry={hl * 0.22} fill={c.light} {...st} strokeWidth={2.5} />}
      {sp.mane && <path d={`M -10 ${-hl * 0.6} Q 0 ${-hl * 0.3} 12 ${-hl * 0.56}`} fill={c.mane} {...st} strokeWidth={2} />}
      <path d={`M ${-hw * 0.5} ${hl * 0.25} Q 0 ${hl * 0.2} ${hw * 0.5} ${hl * 0.25} Q ${hw * 0.6} ${hl * 0.58} 0 ${hl * 0.62} Q ${-hw * 0.6} ${hl * 0.58} ${-hw * 0.5} ${hl * 0.25} Z`} fill={sp.face === "round" ? c.light : c.shade} opacity={0.9} />
      <ellipse cx={-hw * 0.22} cy={hl * 0.42} rx={5} ry={4} fill={c.nose} />
      <ellipse cx={hw * 0.22} cy={hl * 0.42} rx={5} ry={4} fill={c.nose} />
      {sp.face === "round" && <ellipse cx={0} cy={hl * 0.3} rx={hw * 0.22} ry={hw * 0.15} fill={c.nose} />}
      <Eye x={-hw * 0.62} y={-hl * 0.12} r={Math.max(5, sp.headW * 0.09)} open={open} />
      <Eye x={hw * 0.62} y={-hl * 0.12} r={Math.max(5, sp.headW * 0.09)} open={open} />
      {sp.beard && <path d={`M -8 ${hl * 0.6} Q 0 ${hl * 1.1} 8 ${hl * 0.6} Z`} fill={c.mane} {...st} strokeWidth={2} />}
    </g>
  );
};

const FrontLeg: React.FC<{ x: number; y: number; sp: Species; ph: number; p: AnimalPose; col: string; towards: number }> = ({ x, y, sp, ph, p, col, towards }) => {
  const lift = Math.max(0, Math.cos(p.step + ph)) * p.walk;
  const z = Math.sin(p.step + ph) * p.walk * towards; // + nearer the camera
  const fy = Math.min(0, z * 6) - lift * 16;
  const w = sp.legW * (1 + 0.1 * z);
  const c = sp.coat;
  return (
    <g>
      <path d={`M ${x} ${y} L ${x} ${fy - 8}`} stroke={OUT} strokeWidth={w + LINE * 2} strokeLinecap="round" />
      <path d={`M ${x} ${y} L ${x} ${fy - 8}`} stroke={col} strokeWidth={w} strokeLinecap="round" />
      <path d={`M ${x - 6} ${(y + fy) / 2} q 6 4 12 0`} fill="none" stroke="#00000040" strokeWidth={2.5} />
      {sp.feet === "hoof" ? (
        <path d={`M ${x - w * 0.62} ${fy - 12} L ${x + w * 0.62} ${fy - 12} L ${x + w * 0.7} ${fy} L ${x - w * 0.7} ${fy} Z`} fill={c.hoof} {...st} strokeWidth={2.5} />
      ) : (
        <ellipse cx={x} cy={fy - 6} rx={w * 0.8} ry={8} fill={sp.feet === "pad" ? c.light : col} {...st} strokeWidth={2.5} />
      )}
    </g>
  );
};

const AnimalFrontBack: React.FC<{ sp: Species; p: AnimalPose; towards: 1 | -1; turn: number }> = ({ sp, p, towards, turn }) => {
  const c = sp.coat;
  const bob = -Math.abs(Math.sin(p.step)) * 5 * p.walk;
  const top = -(sp.legL + sp.bodyH) + bob;
  const bot = -sp.legL + bob;
  const cy = (top + bot) / 2;
  // seen end-on the chest/rump reads wider than the side drawing's depth (shoulders + muscles)
  const bw = sp.bodyW * 0.6;
  const graze = p.graze ?? 0;
  // head height = the side view's head height
  const nA = rad(sp.neckA * (1 - graze * 1.6));
  const headY = top + sp.bodyH * 0.25 - Math.sin(nA) * sp.neckL + (sp.face === "long" ? sp.headL * 0.25 : 0);
  const tx = turn * 30;
  const nearLegs = towards > 0 ? ["fn", "ff"] : ["hn", "hf"];
  const farLegs = towards > 0 ? ["hn", "hf"] : ["fn", "ff"];
  const legX = (i: number, far: boolean) => (i ? 1 : -1) * bw * (far ? 0.62 : 0.5);
  return (
    <g>
      <ellipse cx={0} cy={2} rx={bw + 30} ry={12} fill="#2a1a10" opacity={0.22} />
      {/* legs at the far end, peeking out */}
      {farLegs.map((k, i) => (
        <FrontLeg key={k} x={legX(i, true) - tx * 0.3} y={bot - 10} sp={sp} ph={LEG_PH[k as keyof typeof LEG_PH]} p={p} col={c.shade} towards={-towards} />
      ))}
      {towards < 0 && (
        // walking away: neck + head behind the rump, ears and head top show above it
        <g transform={`translate(${-tx * 0.6} 0)`}>
          <path d={`M ${-sp.neckW * 0.45} ${top + 20} L ${-sp.neckW * 0.35} ${headY} L ${sp.neckW * 0.35} ${headY} L ${sp.neckW * 0.45} ${top + 20} Z`} fill={c.shade} {...st} />
          <g transform={`translate(0 ${headY})`}>
            <Ear sp={sp} x={-sp.headW * 0.4} y={-sp.headW * 0.3} rot={-30} col={c.shade} inner={c.base} />
            <Ear sp={sp} x={sp.headW * 0.4} y={-sp.headW * 0.3} rot={30} col={c.shade} inner={c.base} />
            {sp.horns && <Horns sp={sp} x={-sp.headW * 0.3} y={-sp.headW * 0.4} flip={sp.horns === "cow" ? -1 : 1} />}
            {sp.horns && <Horns sp={sp} x={sp.headW * 0.3} y={-sp.headW * 0.4} flip={sp.horns === "cow" ? 1 : -1} />}
            <ellipse cx={0} cy={0} rx={sp.headW * 0.55} ry={sp.headW * 0.5} fill={c.shade} {...st} />
            {sp.mane && <path d={`M 0 ${-sp.headW * 0.5} L 0 ${top + 30 - headY}`} stroke={c.mane} strokeWidth={14} strokeLinecap="round" />}
          </g>
        </g>
      )}
      {/* body: chest (front) / rump (back) */}
      {sp.wool ? (
        <Wool cx={tx * 0.2} cy={cy} rx={bw} ry={sp.bodyH / 2} col={towards > 0 ? c.base : c.shade} n={14} />
      ) : (
        <>
          <ellipse cx={tx * 0.2} cy={cy} rx={bw} ry={sp.bodyH / 2 + 4} fill={c.base} {...st} />
          <ellipse cx={tx * 0.2 + bw * 0.45} cy={cy + 8} rx={bw * 0.5} ry={sp.bodyH / 2} fill={c.shade} opacity={0.5} />
          <ellipse cx={tx * 0.2 - bw * 0.4} cy={cy - sp.bodyH * 0.2} rx={bw * 0.3} ry={sp.bodyH * 0.18} fill={c.light} opacity={0.5} />
        </>
      )}
      {c.patch && <path d={`M ${-bw * 0.6} ${cy - 20} q 20 -20 40 0 q 0 30 -30 30 q -16 -10 -10 -30 Z`} fill={c.patch} />}
      {sp.hump && <path d={`M ${-bw * 0.5} ${top + 12} Q 0 ${top - 80} ${bw * 0.5} ${top + 12} Z`} fill={c.base} {...st} />}
      {towards < 0 && (
        <>
          <path d={`M ${tx * 0.2} ${top + 10} L ${tx * 0.2} ${bot - 4}`} stroke="#00000030" strokeWidth={4} />
          <Tail sp={sp} x={tx * 0.2} y={top + 18} t={p.t} dir={1} view="back" />
        </>
      )}
      {nearLegs.map((k, i) => (
        <FrontLeg key={k} x={legX(i, false) + tx * 0.3} y={bot - 14} sp={sp} ph={LEG_PH[k as keyof typeof LEG_PH]} p={p} col={c.base} towards={towards} />
      ))}
      {towards > 0 && (
        <g transform={`translate(${tx} 0)`}>
          {/* neck up from the chest, head facing the camera */}
          <path d={`M ${-sp.neckW * 0.55} ${top + 30} L ${-sp.neckW * 0.4} ${headY + 10} L ${sp.neckW * 0.4} ${headY + 10} L ${sp.neckW * 0.55} ${top + 30} Z`} fill={c.base} {...st} />
          {sp.mane && <path d={`M ${sp.neckW * 0.32} ${headY + 10} L ${sp.neckW * 0.5} ${top + 30}`} stroke={c.mane} strokeWidth={12} strokeLinecap="round" />}
          <path d={`M ${-sp.neckW * 0.2} ${top + 20} Q 0 ${(top + headY) / 2} ${sp.neckW * 0.2} ${top + 20}`} fill="none" stroke={c.shade} strokeWidth={6} strokeLinecap="round" />
          {/* chest muscles between the front legs */}
          <path d={`M ${-bw * 0.55} ${bot - 6} Q 0 ${bot + 14} ${bw * 0.55} ${bot - 6} M 0 ${cy} L 0 ${bot + 4}`} fill="none" stroke="#00000030" strokeWidth={4} strokeLinecap="round" />
          {/* the head is the nearest part to the camera: a little bigger */}
          <g transform={`translate(0 ${headY}) scale(1.25)`}>
            <FaceFront sp={sp} p={p} c={c} />
          </g>
        </g>
      )}
    </g>
  );
};

// ------------------------------------------------------------------ TOP
const AnimalTop: React.FC<{ sp: Species; p: AnimalPose }> = ({ sp, p }) => {
  const c = sp.coat;
  const bl = sp.bodyL / 2;
  const bw = sp.bodyW / 2;
  const legs: [string, number, number][] = [
    ["fn", bl * 0.6, bw],
    ["ff", bl * 0.6, -bw],
    ["hn", -bl * 0.6, bw],
    ["hf", -bl * 0.6, -bw],
  ];
  const sw = (ph: number) => Math.sin(p.step + ph) * 24 * p.walk;
  const headX = bl + sp.neckL * Math.cos(rad(sp.neckA)) * 0.9 + sp.headL * 0.3;
  return (
    <g>
      <ellipse cx={10} cy={12} rx={bl + 40} ry={bw + 20} fill="#1a1008" opacity={0.16} />
      {legs.map(([k, x, y]) => (
        <ellipse key={k} cx={x + sw(LEG_PH[k as keyof typeof LEG_PH])} cy={y * 1.05} rx={sp.legW * 0.9} ry={sp.legW * 0.7} fill={c.shade} {...st} strokeWidth={2.5} />
      ))}
      <g transform={`translate(${-bl - 10} 0) rotate(${180 + Math.sin(p.t * 2.6) * 12})`}>
        <path d={`M 0 0 Q 40 6 ${sp.tail === "stub" ? 14 : sp.tail === "hair" ? 120 : 70} ${Math.sin(p.t * 2.6) * 10}`} stroke={sp.tail === "hair" ? c.mane : OUT} strokeWidth={sp.tail === "hair" ? 18 : sp.tail === "bushy" ? 20 : 8} strokeLinecap="round" fill="none" />
      </g>
      {sp.wool ? <Wool cx={0} cy={0} rx={bl} ry={bw} col={c.base} n={20} /> : <ellipse cx={0} cy={0} rx={bl} ry={bw} fill={c.base} {...st} />}
      {!sp.wool && <ellipse cx={-6} cy={-bw * 0.35} rx={bl * 0.8} ry={bw * 0.35} fill={c.light} opacity={0.4} />}
      {c.patch && <path d={`M ${-bl * 0.4} ${-bw * 0.6} q 40 -10 50 30 q -20 30 -50 10 Z M ${bl * 0.2} ${bw * 0.1} q 30 -10 40 20 q -20 20 -40 0 Z`} fill={c.patch} />}
      {sp.hump && <ellipse cx={-bl * 0.05} cy={0} rx={bl * 0.35} ry={bw * 0.6} fill={c.light} {...st} />}
      {sp.mane && <path d={`M ${bl * 0.7} 0 L ${headX - sp.headL * 0.4} 0`} stroke={c.mane} strokeWidth={12} strokeLinecap="round" />}
      {/* neck + head */}
      <path d={`M ${bl * 0.7} ${-sp.neckW * 0.5} L ${headX - sp.headL * 0.3} ${-sp.neckW * 0.35} L ${headX - sp.headL * 0.3} ${sp.neckW * 0.35} L ${bl * 0.7} ${sp.neckW * 0.5} Z`} fill={c.base} {...st} />
      <Ear sp={sp} x={headX - sp.headL * 0.2} y={-sp.headW * 0.4} rot={-120} col={c.base} inner={c.light} />
      <Ear sp={sp} x={headX - sp.headL * 0.2} y={sp.headW * 0.4} rot={-60} col={c.base} inner={c.light} />
      <ellipse cx={headX} cy={0} rx={sp.headL * 0.5} ry={sp.headW * 0.45} fill={c.base} {...st} />
      <ellipse cx={headX + sp.headL * 0.38} cy={0} rx={sp.headL * 0.14} ry={sp.headW * 0.3} fill={sp.face === "round" ? c.nose : c.shade} />
      {sp.horns && <path d={`M ${headX - sp.headL * 0.2} ${-sp.headW * 0.3} q -20 -6 -26 -20 M ${headX - sp.headL * 0.2} ${sp.headW * 0.3} q -20 6 -26 20`} stroke="#c8b898" strokeWidth={7} strokeLinecap="round" fill="none" />}
    </g>
  );
};

/** An animal in any view. s = pixel height of the withers. */
export const AnimalAny: React.FC<{ species: keyof typeof SPECIES | Species; pose: Partial<AnimalPose>; v: ViewInfo; s: number; coat?: Partial<Coat>; topDx?: number; topDy?: number; sTop?: number; light?: "l" | "r" }> = ({
  species,
  pose,
  v,
  s,
  coat,
  topDx = 0,
  topDy = 0,
  sTop,
  light = "r",
}) => {
  const base = typeof species === "string" ? SPECIES[species] : species;
  const sp: Species = coat ? { ...base, coat: { ...base.coat, ...coat } } : base;
  const p: AnimalPose = { step: 0, walk: 0, t: 0, ...pose };
  const k = s / (sp.legL + sp.bodyH);
  const cel = `url(#cel${light === "l" ? "R" : "L"})`;
  const draw = (view: PuppetView) =>
    view === "side" ? (
      <g transform={`scale(${v.flip ? -k : k} ${k})`}>
        <AnimalSide sp={sp} p={p} />
      </g>
    ) : view === "top" ? null : (
      <g transform={`scale(${k})`}>
        <AnimalFrontBack sp={sp} p={p} towards={view === "front" ? 1 : -1} turn={v.turn} />
      </g>
    );
  return (
    <g filter={cel}>
      {v.topMix < 0.999 && (
        <g opacity={1 - v.topMix} transform={`scale(1 ${v.squashY})`}>
          {[v.view, v.next].map((view, i) => {
            if (i === 1 && view === v.view) return null;
            const o = i === 0 ? 1 - Math.max(0, Math.min(1, (v.mixK - 0.5) * 2)) : Math.max(0, Math.min(1, v.mixK * 2));
            return o > 0.001 ? (
              <g key={view} opacity={o}>
                {draw(view)}
              </g>
            ) : null;
          })}
        </g>
      )}
      {v.topMix > 0.001 && (
        <g opacity={v.topMix} transform={`translate(${topDx} ${topDy}) rotate(${v.topAngle}) scale(${(sTop ?? s) / (sp.legL + sp.bodyH)})`}>
          <AnimalTop sp={sp} p={p} />
        </g>
      )}
    </g>
  );
};

// ------------------------------------------------------------------ hybrid 3D
export type Animal3D = { key: string; species: keyof typeof SPECIES; at: V3; face: V3; walk?: number; step?: number; graze?: number; coat?: Partial<Coat>; seed?: number };

export const Animals3D: React.FC<{ shot: Shot; animals: Animal3D[]; t: number }> = ({ shot, animals, t }) => {
  const cam = shotCamera(shot, VW, VH);
  const placed = animals
    .map((a) => {
      const sp = SPECIES[a.species];
      const p = project(cam, a.at, VW, VH);
      const fl = Math.hypot(a.face[0], a.face[2]) || 1;
      const fx = (a.face[0] / fl) * 0.5;
      const fz = (a.face[2] / fl) * 0.5;
      const q = project(cam, [a.at[0] + fx, a.at[1], a.at[2] + fz], VW, VH);
      const sh: V3 = [a.at[0], a.at[1] + sp.m * 0.8, a.at[2]];
      const ps = project(cam, sh, VW, VH);
      const pq = project(cam, [sh[0] + fx, sh[1], sh[2] + fz], VW, VH);
      const v = viewFor(shot.pos, a.at, a.face, q.x - p.x, (Math.atan2(pq.y - ps.y, pq.x - ps.x) * 180) / Math.PI);
      return { a, p, ps, v, sp };
    })
    .filter(({ p }) => p.inFront && p.dist > 0.6)
    .sort((m, n) => n.p.dist - m.p.dist);
  return (
    <>
      {placed.map(({ a, p, ps, v, sp }) => (
        <g key={a.key} transform={`translate(${p.x} ${p.y})`}>
          <AnimalAny species={a.species} coat={a.coat} pose={{ step: a.step ?? 0, walk: a.walk ?? 0, t, graze: a.graze, seed: a.seed }} v={v} s={p.pxPerM * sp.m} topDx={ps.x - p.x} topDy={ps.y - p.y} sTop={ps.pxPerM * sp.m} />
        </g>
      ))}
    </>
  );
};

// ------------------------------------------------------------------ turnaround pages (Turnaround.tsx)
const VIEWS: { label: string; v: ViewInfo }[] = [
  { label: "saamne", v: { view: "front", flip: false, turn: 0, next: "front", mixK: 0, squashY: 1, topMix: 0, topAngle: 0 } },
  { label: "side", v: { view: "side", flip: false, turn: 0, next: "side", mixK: 0, squashY: 1, topMix: 0, topAngle: 0 } },
  { label: "peeche", v: { view: "back", flip: false, turn: 0, next: "back", mixK: 0, squashY: 1, topMix: 0, topAngle: 0 } },
  { label: "upar se", v: { view: "top", flip: false, turn: 0, next: "top", mixK: 0, squashY: 1, topMix: 1, topAngle: 0 } },
];
const NAMES = Object.keys(SPECIES);
const A_PER_PAGE = 4;
const AnimalPage: React.FC<{ page: number }> = ({ page }) => {
  const names = NAMES.slice(page * A_PER_PAGE, page * A_PER_PAGE + A_PER_PAGE);
  const rowH = 1080 / A_PER_PAGE;
  const colW = (1920 - 200) / VIEWS.length;
  return (
    <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ background: "#efe9dc" }}>
      {names.map((n, i) => {
        const sp = SPECIES[n];
        return (
          <g key={n} transform={`translate(0 ${i * rowH})`}>
            <rect x={0} y={0} width={1920} height={rowH} fill={i % 2 ? "#e6dfcf" : "#efe9dc"} />
            <text x={24} y={rowH / 2} fontSize={26} fontWeight={700} fill="#3a2a1e" fontFamily="sans-serif">
              {n}
            </text>
            {VIEWS.map((c, j) => (
              <g key={c.label} transform={`translate(${200 + colW * j + colW / 2} ${rowH - 16})`}>
                {i === 0 && (
                  <text x={0} y={-rowH + 36} textAnchor="middle" fontSize={20} fill="#6a5a48" fontFamily="sans-serif">
                    {c.label}
                  </text>
                )}
                <AnimalAny species={n} pose={{ t: 0.3, step: 0.6, walk: 0.5 }} v={c.v} s={rowH * 0.5 * Math.min(1, (sp.legL + sp.bodyH) / 240)} topDy={-rowH * 0.36} />
              </g>
            ))}
          </g>
        );
      })}
    </svg>
  );
};
export const ANIMAL_TURNAROUND = { pages: Math.ceil(NAMES.length / A_PER_PAGE), Page: AnimalPage };
