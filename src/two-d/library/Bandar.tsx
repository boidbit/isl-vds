// Bandar: an ape (macaque-like) cut-out in every view (front / side / back / top), painted like our people (double
// stroke, shade side, fur tufts), sitting hunched or walking on all fours, with a big face close-up that can weep.
// First used by hafte-ki-machhliyan (Quran 7:166). `Apes3D` places them in a hybrid 3D shot like Animals3D.
// Units: centimetres, origin at the ground under the hips; `s` = px per metre.

import React from "react";
import { VH, VW } from "../kit";
import { viewFor, type ViewInfo } from "../MusafirViews";
import { project, shotCamera, type Shot, type V3 } from "../../three-d/library/World3D";

export type Fur = { base: string; shade: string; light: string; face: string; faceShade: string };
export const FURS: Fur[] = [
  { base: "#8a6a4e", shade: "#6a4e38", light: "#a88a68", face: "#e0a890", faceShade: "#c08672" },
  { base: "#7a6a5a", shade: "#5a4c40", light: "#9a8a78", face: "#d89a86", faceShade: "#b87a68" },
  { base: "#9a7a52", shade: "#7a5c3a", light: "#b89870", face: "#e8b098", faceShade: "#c88e78" },
  { base: "#6a5644", shade: "#4c3c30", light: "#8a745e", face: "#d4948a", faceShade: "#b0746a" },
  { base: "#8a7458", shade: "#6c5640", light: "#a89272", face: "#e4a490", faceShade: "#c4846e" },
];
export type ApePose = { t: number; walk?: number; step?: number; head?: number; lookUp?: number; sad?: number; tear?: number; groom?: number; seed?: number };

const INK = "#2a1c14";
const sn = (t: number, p: number, ph = 0) => Math.sin(t * p + ph);

/** Fur edge: a closed path with small tufts (seeded). */
const tufts = (cx: number, cy: number, rx: number, ry: number, n: number, amp: number, seed: number) => {
  let d = "";
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = 1 + (i % 2 ? amp : -amp * 0.4) * (0.6 + 0.4 * Math.sin(seed + i * 1.7));
    const x = cx + Math.cos(a) * rx * r;
    const y = cy + Math.sin(a) * ry * r;
    d += `${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)} `;
  }
  return d + "Z";
};

const Eye: React.FC<{ x: number; y: number; r: number; open: number; look: [number, number]; sad: number; tear: number; t: number; side: 1 | -1 }> = ({ x, y, r, open, look, sad, tear, t, side }) => (
  <g>
    <ellipse cx={x} cy={y} rx={r} ry={r * 0.82 * Math.max(0.08, open)} fill="#3a2414" stroke={INK} strokeWidth={r * 0.18} />
    {open > 0.3 && (
      <>
        <circle cx={x + look[0] * r * 0.25} cy={y + look[1] * r * 0.2} r={r * 0.5} fill="#120a06" />
        <circle cx={x + look[0] * r * 0.25 - r * 0.22} cy={y + look[1] * r * 0.2 - r * 0.25} r={r * 0.2} fill="#ffffff" opacity={0.9} />
        {tear > 0.05 && <ellipse cx={x} cy={y + r * 0.55} rx={r * 0.8} ry={r * 0.22} fill="#d8f0ff" opacity={0.55 * tear} />}
      </>
    )}
    {/* heavy brow: the inner end rises when sad (never the angry V) */}
    <path d={`M ${x - r * 1.3 * side} ${y - r * 1.1 - sad * r * 0.6} Q ${x} ${y - r * 1.55 - sad * r * 0.15} ${x + r * 1.3 * side} ${y - r * 1.05 + sad * r * 0.35}`} stroke={INK} strokeWidth={r * 0.35} fill="none" strokeLinecap="round" />
    {tear > 0.05 && (
      <>
        <path d={`M ${x + r * 0.2} ${y + r * 0.7} q ${r * 0.1} ${r * 2.5 * tear} ${-r * 0.1} ${r * 4 * tear}`} stroke="#cfeaff" strokeWidth={r * 0.28} fill="none" opacity={0.8} strokeLinecap="round" />
        <ellipse cx={x + r * 0.1} cy={y + r * (0.9 + 4 * tear) + ((t * 40) % (r * 3))} rx={r * 0.22} ry={r * 0.32} fill="#e8f6ff" opacity={0.85 * tear} />
      </>
    )}
  </g>
);

/** Front view: sitting hunched (or standing on all fours, seen from the front). */
const ApeFront: React.FC<{ f: Fur; p: ApePose; back?: boolean; turn: number }> = ({ f, p, back, turn }) => {
  const t = p.t;
  const br = sn(t, 2.2, p.seed ?? 0) * 0.8;
  const hx = turn * 6 + (p.head ?? 0) * 5;
  const hy = -64 + br * 0.4 - (p.lookUp ?? 0) * 2;
  const g = p.groom ?? 0;
  const walk = p.walk ?? 0;
  const leg = Math.sin(p.step ?? 0) * 6 * walk;
  return (
    <g>
      {/* tail curling out to one side behind */}
      <path d={`M 8 -12 Q 34 ${-6 + sn(t, 1.4) * 3} 30 -30 Q 27 -44 ${36 + sn(t, 1.1) * 3} -50`} stroke={f.shade} strokeWidth={6} fill="none" strokeLinecap="round" />
      <path d={`M 8 -12 Q 34 ${-6 + sn(t, 1.4) * 3} 30 -30 Q 27 -44 ${36 + sn(t, 1.1) * 3} -50`} stroke={INK} strokeWidth={1.4} fill="none" opacity={0.5} />
      {/* haunches + feet */}
      {[-1, 1].map((s) => (
        <g key={s}>
          <path d={tufts(s * 14, -14 + (s > 0 ? leg : -leg) * 0.3, 13, 12, 14, 0.08, s)} fill={f.base} stroke={INK} strokeWidth={2.4} />
          <ellipse cx={s * 11} cy={-2} rx={8} ry={3.5} fill={f.faceShade} stroke={INK} strokeWidth={1.8} />
        </g>
      ))}
      {/* body: pear of fur, shade on the right */}
      <path d={tufts(0, -34 + br * 0.3, 19, 24, 22, 0.06, 3)} fill={f.base} stroke={INK} strokeWidth={2.8} />
      <path d={`M 4 -56 Q 22 -40 14 -12 L 19 -14 Q 26 -38 8 -58 Z`} fill={f.shade} opacity={0.6} />
      {!back && <ellipse cx={0} cy={-28} rx={9} ry={11} fill={f.light} opacity={0.55} />}
      {/* arms: hanging to the ground (or one hand grooming) */}
      {[-1, 1].map((s) => {
        const up = s < 0 ? g : 0;
        const hand: [number, number] = up > 0 ? [-6 + hx * 0.4, -58] : [s * 15 + (s > 0 ? leg : -leg) * 0.4, -3];
        return (
          <g key={`a${s}`}>
            <path d={`M ${s * 15} -50 Q ${s * (24 - up * 12)} ${-28 - up * 22} ${hand[0]} ${hand[1]}`} stroke={INK} strokeWidth={10.5} fill="none" strokeLinecap="round" />
            <path d={`M ${s * 15} -50 Q ${s * (24 - up * 12)} ${-28 - up * 22} ${hand[0]} ${hand[1]}`} stroke={s > 0 ? f.shade : f.base} strokeWidth={7.5} fill="none" strokeLinecap="round" />
            <ellipse cx={hand[0]} cy={hand[1]} rx={4.5} ry={3.4} fill={f.faceShade} stroke={INK} strokeWidth={1.6} />
          </g>
        );
      })}
      {/* head */}
      <g transform={`translate(${hx} ${hy}) rotate(${(p.head ?? 0) * 8 + (p.sad ?? 0) * 6})`}>
        {[-1, 1].map((s) => (
          <g key={`e${s}`}>
            <circle cx={s * 13} cy={-1} r={4.6} fill={back ? f.base : f.face} stroke={INK} strokeWidth={1.8} />
          </g>
        ))}
        <path d={tufts(0, -2, 13.5, 13, 20, 0.07, 5)} fill={f.base} stroke={INK} strokeWidth={2.6} />
        {back ? (
          <path d="M -8 -10 Q 0 -14 8 -10 M -9 -4 Q 0 -8 9 -4" stroke={f.shade} strokeWidth={2} fill="none" />
        ) : (
          <>
            {/* heart-shaped face mask */}
            <path d={`M ${turn * 3} -9 C ${-10 + turn * 3} -13 ${-12 + turn * 3} -2 ${-8 + turn * 3} 4 C ${-5 + turn * 3} 9 ${5 + turn * 3} 9 ${8 + turn * 3} 4 C ${12 + turn * 3} -2 ${10 + turn * 3} -13 ${turn * 3} -9 Z`} fill={f.face} stroke={INK} strokeWidth={1.8} />
            <path d={`M ${3 + turn * 3} -8 C ${9 + turn * 3} -10 ${11 + turn * 3} -2 ${7 + turn * 3} 4 L ${5 + turn * 3} 2 Z`} fill={f.faceShade} opacity={0.7} />
            <Eye x={-4 + turn * 4} y={-4} r={2.3} open={p.tear ? 0.75 : 1} look={[turn, (p.lookUp ?? 0) * -1]} sad={p.sad ?? 0} tear={p.tear ?? 0} t={t} side={-1} />
            <Eye x={4 + turn * 4} y={-4} r={2.3} open={p.tear ? 0.75 : 1} look={[turn, (p.lookUp ?? 0) * -1]} sad={p.sad ?? 0} tear={p.tear ?? 0} t={t} side={1} />
            {/* muzzle, nostrils, mouth */}
            <ellipse cx={turn * 5} cy={3.5} rx={5} ry={3.6} fill={f.faceShade} stroke={INK} strokeWidth={1.2} />
            <circle cx={-1.2 + turn * 5} cy={2.4} r={0.7} fill={INK} />
            <circle cx={1.2 + turn * 5} cy={2.4} r={0.7} fill={INK} />
            <path d={`M ${-2.4 + turn * 5} ${5.4 + (p.sad ?? 0) * 0.6} Q ${turn * 5} ${4.6 - (p.sad ?? 0) * 1.2} ${2.4 + turn * 5} ${5.4 + (p.sad ?? 0) * 0.6}`} stroke={INK} strokeWidth={1} fill="none" />
          </>
        )}
      </g>
    </g>
  );
};

/** Side view (faces screen-right): hunched sitting, or walking on all fours when walk > 0. */
const ApeSide: React.FC<{ f: Fur; p: ApePose }> = ({ f, p }) => {
  const t = p.t;
  const walk = p.walk ?? 0;
  const st = p.step ?? 0;
  const br = sn(t, 2.2, p.seed ?? 0) * 0.8;
  const sad = p.sad ?? 0;
  if (walk > 0.05) {
    // quadruped: body horizontal, head forward, tail up in an arc
    const legs = [
      [16, 0],
      [10, Math.PI],
      [-14, Math.PI],
      [-20, 0],
    ];
    return (
      <g>
        <path d={`M -24 -36 Q -40 -48 ${-34 + sn(t, 1.6) * 3} -66`} stroke={f.shade} strokeWidth={6} fill="none" strokeLinecap="round" />
        {legs.map(([x, ph], i) => {
          const a = Math.sin(st + ph) * 0.45 * walk;
          const far = i % 2 === 1;
          return (
            <g key={i} transform={`translate(${x} -30) rotate(${(a * 180) / Math.PI})`} opacity={far ? 0.85 : 1}>
              <path d="M 0 0 L 0 26" stroke={INK} strokeWidth={10} strokeLinecap="round" />
              <path d="M 0 0 L 0 26" stroke={far ? f.shade : f.base} strokeWidth={7} strokeLinecap="round" />
              <ellipse cx={3} cy={29} rx={5} ry={2.6} fill={f.faceShade} stroke={INK} strokeWidth={1.4} />
            </g>
          );
        })}
        <path d={tufts(-2, -38 + br * 0.3, 26, 13, 22, 0.07, 2)} fill={f.base} stroke={INK} strokeWidth={2.6} />
        <path d="M -24 -32 Q -2 -24 22 -32 L 22 -28 Q -2 -20 -24 -28 Z" fill={f.shade} opacity={0.55} />
        <g transform={`translate(${30} ${-46 + Math.sin(st * 2) * walk})`}>
          <path d={tufts(0, 0, 11, 11, 16, 0.07, 6)} fill={f.base} stroke={INK} strokeWidth={2.4} />
          <circle cx={-6} cy={-2} r={3.8} fill={f.face} stroke={INK} strokeWidth={1.4} />
          <path d="M 2 -7 Q 14 -6 14 2 Q 13 8 4 8 Q 0 4 2 -7 Z" fill={f.face} stroke={INK} strokeWidth={1.6} />
          <circle cx={6} cy={-3} r={1.5} fill="#120a06" />
          <path d="M 2 -6 L 10 -7" stroke={INK} strokeWidth={2} strokeLinecap="round" />
        </g>
      </g>
    );
  }
  const lu = p.lookUp ?? 0;
  return (
    <g>
      {/* tail behind, on the ground */}
      <path d={`M -14 -8 Q -38 -2 ${-44 + sn(t, 1.3) * 3} -16`} stroke={f.shade} strokeWidth={6} fill="none" strokeLinecap="round" />
      {/* far arm */}
      <path d="M 6 -48 Q 16 -26 15 -3" stroke={INK} strokeWidth={10} fill="none" strokeLinecap="round" />
      <path d="M 6 -48 Q 16 -26 15 -3" stroke={f.shade} strokeWidth={7} fill="none" strokeLinecap="round" />
      {/* haunch + foot */}
      <path d={tufts(-4, -14, 17, 13, 16, 0.07, 1)} fill={f.base} stroke={INK} strokeWidth={2.4} />
      <ellipse cx={10} cy={-2} rx={9} ry={3.2} fill={f.faceShade} stroke={INK} strokeWidth={1.6} />
      {/* hunched back */}
      <path d={`M -16 -12 Q -24 -44 ${-2} ${-58 + br * 0.4} Q 14 -62 14 -44 Q 14 -24 6 -10 Z`} fill={f.base} stroke={INK} strokeWidth={2.8} />
      <path d={`M -16 -12 Q -24 -44 -2 -58 L -6 -54 Q -18 -40 -12 -14 Z`} fill={f.shade} opacity={0.6} />
      {/* near arm */}
      <path d={`M 4 -48 Q ${14 - (p.groom ?? 0) * 6} ${-26 - (p.groom ?? 0) * 26} ${20 - (p.groom ?? 0) * 4} ${-3 - (p.groom ?? 0) * 56}`} stroke={INK} strokeWidth={10.5} fill="none" strokeLinecap="round" />
      <path d={`M 4 -48 Q ${14 - (p.groom ?? 0) * 6} ${-26 - (p.groom ?? 0) * 26} ${20 - (p.groom ?? 0) * 4} ${-3 - (p.groom ?? 0) * 56}`} stroke={f.base} strokeWidth={7.5} fill="none" strokeLinecap="round" />
      {/* head forward, muzzle out */}
      <g transform={`translate(${12} ${-60 + br * 0.4}) rotate(${-lu * 22 + sad * 12})`}>
        <path d={tufts(0, 0, 12, 12, 18, 0.07, 4)} fill={f.base} stroke={INK} strokeWidth={2.6} />
        <circle cx={-6} cy={-1} r={4} fill={f.face} stroke={INK} strokeWidth={1.4} />
        <path d="M 3 -8 Q 16 -7 16 2 Q 15 9 5 9 Q 1 4 3 -8 Z" fill={f.face} stroke={INK} strokeWidth={1.6} />
        <path d="M 8 -6 Q 15 -4 14 3 L 10 4 Z" fill={f.faceShade} opacity={0.6} />
        <circle cx={7} cy={-3.5} r={1.7} fill="#120a06" />
        <circle cx={6.5} cy={-4.2} r={0.55} fill="#fff" />
        <path d={`M 2 ${-7 + sad} L 12 ${-8 - sad * 1.5}`} stroke={INK} strokeWidth={2.2} strokeLinecap="round" />
        <path d={`M 9 ${6 + sad * 0.5} Q 12 ${5 - sad} 15 ${5.5}`} stroke={INK} strokeWidth={1} fill="none" />
        {(p.tear ?? 0) > 0.05 && <path d={`M 7 -1 q 0.5 ${6 * (p.tear ?? 0)} -0.5 ${9 * (p.tear ?? 0)}`} stroke="#cfeaff" strokeWidth={1.4} fill="none" />}
      </g>
    </g>
  );
};

/** Top view: back of the head, shoulders, curled tail. */
const ApeTop: React.FC<{ f: Fur; p: ApePose; angle: number }> = ({ f, p, angle }) => (
  <g transform={`rotate(${angle})`}>
    <path d={`M -4 18 Q -18 26 ${-12 + sn(p.t, 1.3) * 3} 34`} stroke={f.shade} strokeWidth={6} fill="none" strokeLinecap="round" />
    <path d={tufts(0, 4, 18, 20, 20, 0.07, 7)} fill={f.base} stroke={INK} strokeWidth={2.6} />
    <path d={tufts(0, -16, 11, 11, 16, 0.07, 8)} fill={f.shade} stroke={INK} strokeWidth={2.4} />
    {[-1, 1].map((s) => (
      <ellipse key={s} cx={s * 18} cy={-2} rx={4.5} ry={7} fill={f.base} stroke={INK} strokeWidth={2} />
    ))}
  </g>
);

/** One ape in the view picked for it (front / side / back / top, with the same cross-fade bands as people). */
export const ApeAny: React.FC<{ v: ViewInfo; s: number; fur: Fur; pose: ApePose }> = ({ v, s, fur, pose }) => {
  const k = s / 100;
  const draw = (view: string) =>
    view === "front" ? (
      <ApeFront f={fur} p={pose} turn={v.turn} />
    ) : view === "back" ? (
      <ApeFront f={fur} p={pose} back turn={-v.turn} />
    ) : view === "top" ? (
      <ApeTop f={fur} p={pose} angle={v.topAngle} />
    ) : (
      <g transform={v.flip ? "scale(-1 1)" : undefined}>
        <ApeSide f={fur} p={pose} />
      </g>
    );
  return (
    <g transform={`scale(${k})`}>
      <ellipse cx={0} cy={0} rx={30} ry={6} fill="#000" opacity={0.18} />
      {v.topMix > 0.5 ? (
        draw("top")
      ) : v.mixK > 0 && v.next !== v.view ? (
        <>
          <g opacity={1 - v.mixK}>{draw(v.view)}</g>
          <g opacity={v.mixK}>{draw(v.next)}</g>
        </>
      ) : (
        draw(v.view)
      )}
    </g>
  );
};

// ------------------------------------------------------------------ hybrid 3D
export type Ape3D = { key: string; at: V3; face: V3; fur: Fur; pose: Omit<ApePose, "t">; h?: number };
/** Apes in a 3D shot: projected from their ground point, scaled by distance, far ones hazier. */
export const Apes3D: React.FC<{ shot: Shot; apes: Ape3D[]; t: number; haze?: string }> = ({ shot, apes, t, haze = "#c8d4d8" }) => {
  const cam = shotCamera(shot, VW, VH);
  const placed = apes
    .map((a) => {
      const p = project(cam, a.at, VW, VH);
      const fl = Math.hypot(a.face[0], a.face[2]) || 1;
      const q = project(cam, [a.at[0] + (a.face[0] / fl) * 0.4, a.at[1], a.at[2] + (a.face[2] / fl) * 0.4], VW, VH);
      const sh: V3 = [a.at[0], a.at[1] + 0.6, a.at[2]];
      const ps = project(cam, sh, VW, VH);
      const pq = project(cam, [sh[0] + a.face[0] / fl, sh[1], sh[2] + a.face[2] / fl], VW, VH);
      const v = viewFor(shot.pos, a.at, a.face, q.x - p.x, (Math.atan2(pq.y - ps.y, pq.x - ps.x) * 180) / Math.PI);
      return { a, p, v };
    })
    .filter(({ p }) => p.inFront && p.dist > 0.5)
    .sort((m, n) => n.p.dist - m.p.dist);
  return (
    <>
      {placed.map(({ a, p, v }) => {
        const fog = Math.min(0.55, Math.max(0, (p.dist - 12) / 50));
        return (
          <g key={a.key} transform={`translate(${p.x} ${p.y})`} style={{ filter: fog > 0.02 ? `saturate(${1 - fog * 0.6}) brightness(${1 + fog * 0.35})` : undefined }}>
            <ApeAny v={v} s={p.pxPerM * (a.h ?? 1)} fur={a.fur} pose={{ ...a.pose, t }} />
          </g>
        );
      })}
    </>
  );
};

/** Big face close-up of an ape (the tears shot): fills the frame width at s = 1. */
export const ApeFaceCU: React.FC<{ fur: Fur; t: number; tear: number; sad: number; look?: [number, number]; blinkOpen?: number }> = ({ fur, t, tear, sad, look = [0, 0], blinkOpen = 1 }) => {
  const f = fur;
  const br = sn(t, 2.0) * 3;
  return (
    <g transform={`translate(0 ${br})`}>
      {/* shoulders */}
      <path d={tufts(0, 520, 470, 260, 40, 0.035, 2)} fill={f.base} stroke={INK} strokeWidth={10} />
      <path d={`M 120 330 Q 420 420 440 760 L 520 760 Q 500 360 160 300 Z`} fill={f.shade} opacity={0.5} />
      {/* ears */}
      {[-1, 1].map((s) => (
        <g key={s}>
          <ellipse cx={s * 300} cy={-10} rx={70} ry={90} fill={f.face} stroke={INK} strokeWidth={9} />
          <ellipse cx={s * 300} cy={-5} rx={36} ry={52} fill={f.faceShade} />
        </g>
      ))}
      {/* head fur */}
      <path d={tufts(0, -20, 300, 300, 44, 0.04, 9)} fill={f.base} stroke={INK} strokeWidth={10} />
      <path d={tufts(0, -150, 200, 110, 30, 0.05, 3)} fill={f.light} opacity={0.35} />
      {/* face mask */}
      <path d="M 0 -170 C -210 -230 -270 20 -170 140 C -100 220 100 220 170 140 C 270 20 210 -230 0 -170 Z" fill={f.face} stroke={INK} strokeWidth={8} />
      <path d="M 40 -165 C 200 -200 240 20 160 130 L 120 120 C 180 30 160 -120 40 -150 Z" fill={f.faceShade} opacity={0.6} />
      {/* wrinkles under the eyes */}
      {[-1, 1].map((s) => (
        <path key={`w${s}`} d={`M ${s * 140} -10 Q ${s * 95} 30 ${s * 45} 12`} stroke={f.faceShade} strokeWidth={7} fill="none" strokeLinecap="round" />
      ))}
      <Eye x={-92} y={-62} r={44} open={blinkOpen * (1 - tear * 0.25)} look={look} sad={sad} tear={tear} t={t} side={-1} />
      <Eye x={92} y={-62} r={44} open={blinkOpen * (1 - tear * 0.25)} look={look} sad={sad} tear={tear} t={t} side={1} />
      {/* muzzle */}
      <path d="M -62 18 C -30 4 30 4 62 18 C 128 56 122 172 0 178 C -122 172 -128 56 -62 18 Z" fill={f.faceShade} stroke={INK} strokeWidth={5} opacity={0.92} />
      <path d="M -36 30 C -20 22 20 22 36 30" stroke={f.shade} strokeWidth={5} fill="none" opacity={0.5} />
      <ellipse cx={-13} cy={52} rx={5} ry={10} transform="rotate(-18 -13 52)" fill={INK} />
      <ellipse cx={13} cy={52} rx={5} ry={10} transform="rotate(18 13 52)" fill={INK} />
      <path d="M 0 66 L 0 104" stroke={f.shade} strokeWidth={4} opacity={0.6} />
      <path d={`M -60 ${128 + sad * 10} Q 0 ${108 - sad * 26} 60 ${128 + sad * 10}`} stroke={INK} strokeWidth={8} fill="none" strokeLinecap="round" />
      {/* chin quiver */}
      <path d={`M -30 ${158 + Math.sin(t * 18) * 2 * sad} Q 0 ${170 + Math.sin(t * 18) * 3 * sad} 30 ${158 + Math.sin(t * 18) * 2 * sad}`} stroke={f.shade} strokeWidth={5} fill="none" opacity={0.6} />
    </g>
  );
};

// ------------------------------------------------------------------ turnaround page
const TV: { label: string; v: ViewInfo }[] = [
  { label: "saamne", v: { view: "front", flip: false, turn: 0, next: "front", mixK: 0, squashY: 1, topMix: 0, topAngle: 0 } },
  { label: "3/4", v: { view: "front", flip: false, turn: 0.6, next: "front", mixK: 0, squashY: 1, topMix: 0, topAngle: 0 } },
  { label: "side", v: { view: "side", flip: false, turn: 0, next: "side", mixK: 0, squashY: 1, topMix: 0, topAngle: 0 } },
  { label: "chalta", v: { view: "side", flip: false, turn: 0, next: "side", mixK: 0, squashY: 1, topMix: 0, topAngle: 0 } },
  { label: "peeche", v: { view: "back", flip: false, turn: 0, next: "back", mixK: 0, squashY: 1, topMix: 0, topAngle: 0 } },
  { label: "upar se", v: { view: "top", flip: false, turn: 0, next: "top", mixK: 0, squashY: 1, topMix: 1, topAngle: 0 } },
];
/** Ape turnaround page (docs/turnarounds, 1920x1080): every view, the 5 furs, the weeping close-up. */
export const ApeTurnaround: React.FC = () => (
  <svg width={1920} height={1080} viewBox="0 0 1920 1080">
    <rect width={1920} height={1080} fill="#efe9dc" />
    <rect y={600} width={1920} height={480} fill="#e6dfcf" />
    <text x={40} y={64} fontSize={40} fontWeight={900} fill="#2a1c14" fontFamily="Inter, sans-serif">
      Bandar (hafte-ki-machhliyan): har taraf se
    </text>
    {TV.map((c, i) => (
      <g key={c.label} transform={`translate(${180 + i * 300} ${c.v.view === "top" ? 380 : 520})`}>
        <ApeAny v={c.v} s={330} fur={FURS[0]} pose={{ t: 0.4, walk: c.label === "chalta" ? 1 : 0, step: 0.8 }} />
        <text x={0} y={c.v.view === "top" ? 190 : 56} textAnchor="middle" fontSize={26} fill="#4a3a2a" fontFamily="Inter, sans-serif">
          {c.label}
        </text>
      </g>
    ))}
    {FURS.map((fur, i) => (
      <g key={i} transform={`translate(${150 + i * 230} 1000)`}>
        <ApeAny v={TV[i === 2 ? 2 : i === 4 ? 1 : 0].v} s={270} fur={fur} pose={{ t: 0.3 + i * 0.2, head: (i - 2) * 0.3, groom: i === 3 ? 1 : 0, seed: i }} />
        <text x={0} y={50} textAnchor="middle" fontSize={22} fill="#4a3a2a" fontFamily="Inter, sans-serif">
          fur {i + 1}
        </text>
      </g>
    ))}
    <g transform="translate(1560 830) scale(0.5)">
      <ApeFaceCU fur={FURS[0]} t={0.5} tear={1} sad={1} look={[0.2, -0.2]} />
    </g>
    <text x={1560} y={1062} textAnchor="middle" fontSize={22} fill="#4a3a2a" fontFamily="Inter, sans-serif">
      close-up (aansu)
    </text>
  </svg>
);
