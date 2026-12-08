// Mahmood, the war elephant, as a 2D toon puppet in the GolSir style (flat fills, one ink outline, big readable eye).
// Built after the owner's review of haathi-jo-ruk-gaya (2026-12-08: "hathi bahut hi kharab hai", the 3D one had no
// visible eyes and looked like balls): every view (front, 3q, side, back), walk, a foot frozen in the air, the kneel
// (front knees first, then the rear), ear flaps, a living trunk, blink, brows that act.
// Units are metres: feet at (0, 0), y up is negative, shoulder ~2.9 m, top of the head ~3.9 m. Place it with
// `s` = screen px per metre at the feet. Side view faces +x (right); `flip` faces left.
import React from "react";

const INK = "#1c1510";
const SKIN = "#9f9aa6";
const SHADE = "#86818e";
const LIGHT = "#bdb8c3";
const EAR_IN = "#c9a3ad";
const NAIL = "#efe6d2";
const CLOTH = "#b83a2e";
const GOLD = "#e8b84a";
const BRONZE = "#b8843a";

export type ElephantView = "front" | "3q" | "side" | "back";
export type ElephantPose = {
  view: ElephantView;
  flip?: boolean;
  /** walk phase (radians) and amplitude 0..1 */
  walk?: number;
  amp?: number;
  /** 0..1 the near front foot held up in the air (the hook) */
  freeze?: number;
  /** 0..1 kneel: front knees go down first, then the rear */
  kneel?: number;
  /** seconds, drives ears / trunk / tail */
  t?: number;
  blink?: number;
  /** -1 stubborn (brow down) .. 1 sad / gentle */
  brow?: number;
  /** -1..1 eye looks back..forward */
  look?: number;
  /** head nod, degrees (down = +) */
  nod?: number;
  /** 0..1 trunk raised (a trumpet) */
  trunkUp?: number;
};

const cl = (v: number) => Math.max(0, Math.min(1, v));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
type Pt = [number, number];

/** A thick outlined limb through hip -> knee -> foot, with a toenail foot pad. */
const Leg: React.FC<{ hip: Pt; knee: Pt; foot: Pt; w: number; col: string; padTilt?: number }> = ({ hip, knee, foot, w, col, padTilt = 0 }) => {
  const d = `M${hip[0]} ${hip[1]} L${knee[0]} ${knee[1]} L${foot[0]} ${foot[1]}`;
  return (
    <g>
      <path d={d} stroke={INK} strokeWidth={w + 0.1} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} stroke={col} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <g transform={`translate(${foot[0]} ${foot[1]}) rotate(${padTilt})`}>
        <ellipse cx={0} cy={-0.06} rx={w * 0.55} ry={0.1} fill={SHADE} stroke={INK} strokeWidth={0.05} />
        {[-0.18, 0, 0.18].map((nx) => (
          <ellipse key={nx} cx={nx * w * 1.6} cy={-0.1} rx={0.07} ry={0.055} fill={NAIL} stroke={INK} strokeWidth={0.03} />
        ))}
      </g>
    </g>
  );
};

/** Trunk as a chain of segments from the face down to the tip, swaying, curling, or raised. */
const trunkPath = (root: Pt, t: number, up: number, dir: number, lenK = 1, bend = 0): { pts: Pt[]; ws: number[] } => {
  const n = 9;
  const pts: Pt[] = [root];
  const ws: number[] = [];
  let a = 0.15 * dir; // radians from straight down, + = forward
  let p = root;
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1);
    const sway = Math.sin(t * 1.7 - i * 0.45) * 0.07 * (0.4 + k);
    const curl = k > 0.7 ? (k - 0.7) * 1.6 * dir : 0;
    const raise = up * (0.42 * dir) * (0.5 + k);
    a += sway + curl * 0.5 + raise * 0.5 + bend * dir * 0.16;
    const len = 0.26 * lenK;
    p = [p[0] + Math.sin(a) * len, p[1] + Math.cos(a) * len * (1 - up * 1.4 * k)];
    pts.push(p);
    ws.push(lerp(0.5, 0.2, k));
  }
  return { pts, ws };
};

const Trunk: React.FC<{ root: Pt; t: number; up: number; dir: number; lenK?: number; bend?: number }> = ({ root, t, up, dir, lenK = 1, bend = 0 }) => {
  const { pts, ws } = trunkPath(root, t, up, dir, lenK, bend);
  const segs = pts.slice(1).map((p, i) => ({ a: pts[i], b: p, w: ws[i] }));
  return (
    <g>
      {segs.map((s, i) => (
        <line key={`o${i}`} x1={s.a[0]} y1={s.a[1]} x2={s.b[0]} y2={s.b[1]} stroke={INK} strokeWidth={s.w + 0.1} strokeLinecap="round" />
      ))}
      {segs.map((s, i) => (
        <line key={`f${i}`} x1={s.a[0]} y1={s.a[1]} x2={s.b[0]} y2={s.b[1]} stroke={SKIN} strokeWidth={s.w} strokeLinecap="round" />
      ))}
      {/* wrinkles */}
      {segs.slice(1, 7).map((s, i) => {
        const mx = (s.a[0] + s.b[0]) / 2, my = (s.a[1] + s.b[1]) / 2;
        return <line key={`w${i}`} x1={mx - s.w * 0.3} y1={my - 0.02} x2={mx + s.w * 0.3} y2={my + 0.02} stroke={SHADE} strokeWidth={0.035} strokeLinecap="round" />;
      })}
      <circle cx={pts[n(pts)][0]} cy={pts[n(pts)][1]} r={0.1} fill={SHADE} stroke={INK} strokeWidth={0.04} />
    </g>
  );
};
const n = (a: unknown[]) => a.length - 1;

/** One eye: white, pupil (looks), highlight, lid (blink), a brow that acts. */
const Eye: React.FC<{ at: Pt; r: number; blink: number; brow: number; look: number; dir: number }> = ({ at, r, blink, brow, look, dir }) => {
  const lid = cl(blink);
  return (
    <g transform={`translate(${at[0]} ${at[1]})`}>
      <ellipse rx={r} ry={r * 1.12} fill="#fff" stroke={INK} strokeWidth={0.045} />
      <circle cx={look * r * 0.35 * dir} cy={r * 0.1} r={r * 0.55} fill="#2a1a10" />
      <circle cx={look * r * 0.35 * dir - r * 0.18} cy={-r * 0.12} r={r * 0.2} fill="#fff" />
      {lid > 0 && <path d={`M${-r * 1.05} ${-r * 1.15} L${r * 1.05} ${-r * 1.15} L${r * 1.05} ${-r * 1.15 + r * 2.3 * lid} L${-r * 1.05} ${-r * 1.15 + r * 2.3 * lid} Z`} fill={SKIN} stroke={INK} strokeWidth={0.04} />}
      {/* brow: inner end down when stubborn, up when sad */}
      <path d={`M${-r * 1.1 * dir} ${-r * 1.45 + brow * 0.08} Q 0 ${-r * 1.75} ${r * 1.1 * dir} ${-r * 1.45 - brow * 0.12}`} stroke={INK} strokeWidth={0.07} fill="none" strokeLinecap="round" />
    </g>
  );
};

const Bells: React.FC<{ from: Pt; to: Pt; sag: number; t: number; n: number }> = ({ from, to, sag, t, n: count }) => {
  const mid: Pt = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + sag];
  const at = (k: number): Pt => [
    (1 - k) * (1 - k) * from[0] + 2 * (1 - k) * k * mid[0] + k * k * to[0],
    (1 - k) * (1 - k) * from[1] + 2 * (1 - k) * k * mid[1] + k * k * to[1],
  ];
  return (
    <g>
      <path d={`M${from[0]} ${from[1]} Q${mid[0]} ${mid[1]} ${to[0]} ${to[1]}`} stroke={GOLD} strokeWidth={0.07} fill="none" />
      {Array.from({ length: count }, (_, i) => {
        const p = at((i + 0.5) / count);
        const sw = Math.sin(t * 6 + i) * 8;
        return (
          <g key={i} transform={`translate(${p[0]} ${p[1]}) rotate(${sw})`}>
            <path d="M-0.09 0.02 Q-0.1 0.2 -0.13 0.24 L0.13 0.24 Q0.1 0.2 0.09 0.02 Q0 -0.06 -0.09 0.02 Z" fill={GOLD} stroke={INK} strokeWidth={0.03} />
            <circle cy={0.27} r={0.035} fill={INK} />
          </g>
        );
      })}
    </g>
  );
};

/** Side view (also 3q, squeezed): body, far legs, near legs, head, ear, trunk, tusk, cloth, bells. */
const Side: React.FC<{ p: ElephantPose }> = ({ p }) => {
  const t = p.t ?? 0;
  const amp = p.amp ?? 0, ph = p.walk ?? 0;
  const k = p.kneel ?? 0;
  const df = 1.35 * cl(k / 0.55), dr = 1.35 * cl((k - 0.35) / 0.65);
  const tilt = (Math.atan2(df - dr, 2.6) * 180) / Math.PI;
  const drop = (df + dr) / 2;
  const C: Pt = [-0.3, -2.4]; // body centre (pivot)
  const rot = (q: Pt): Pt => {
    const a = (tilt * Math.PI) / 180;
    const x = q[0] - C[0], y = q[1] - C[1];
    return [C[0] + x * Math.cos(a) - y * Math.sin(a), C[1] + x * Math.sin(a) + y * Math.cos(a) + drop];
  };
  const leg = (x: number, front: boolean, near: boolean, phase: number) => {
    const hip = rot([x, -1.75]);
    const d = front ? df / 1.35 : dr / 1.35;
    const sw = Math.sin(ph + phase) * 0.32 * amp;
    const lift = Math.max(0, Math.cos(ph + phase)) * 0.22 * amp;
    let foot: Pt = [x + sw, -lift];
    let knee: Pt = [(hip[0] + foot[0]) / 2 + (front ? 0.04 : -0.06) - sw * 0.2, (hip[1] + foot[1]) / 2 - lift * 0.3];
    if (front && near && (p.freeze ?? 0) > 0) {
      const fz = cl(p.freeze ?? 0);
      foot = [lerp(foot[0], x + 0.45, fz), lerp(foot[1], -0.62, fz)];
      knee = [lerp(knee[0], x + 0.42, fz), lerp(knee[1], -1.12, fz)];
    }
    if (d > 0) {
      // kneel: knee to the ground (front: forward, rear: a little back), the lower leg lies flat behind it
      knee = [lerp(knee[0], x + (front ? 0.25 : -0.05), d), lerp(knee[1], -0.22, d)];
      foot = [lerp(foot[0], x - (front ? 0.55 : 0.75), d), lerp(foot[1], -0.14, d)];
    }
    return <Leg key={`${x}${near}`} hip={hip} knee={knee} foot={foot} w={0.62} col={near ? SKIN : SHADE} padTilt={d * 80} />;
  };
  const earFlap = 0.82 + Math.sin(t * 2.2) * 0.12 + Math.sin(t * 5.3) * 0.03;
  const nod = (p.nod ?? 0) + df * 9 + Math.sin(t * 1.3) * 1.5;
  const tailSw = Math.sin(t * 2.6) * 14;
  const tu = p.trunkUp ?? 0;
  return (
    <g>
      {/* ground shadow */}
      <ellipse cx={-0.1} cy={0} rx={2.4} ry={0.22} fill="#000" opacity={0.16} />
      {/* far legs */}
      {leg(-1.25, false, false, Math.PI)}
      {leg(0.95, true, false, 0)}
      <g transform={`translate(0 ${drop}) rotate(${tilt} ${C[0]} ${C[1]})`}>
        {/* tail */}
        <g transform={`translate(-2.05 -2.75) rotate(${tailSw})`}>
          <path d="M0 0 Q-0.25 0.5 -0.12 1.05" stroke={INK} strokeWidth={0.16} fill="none" strokeLinecap="round" />
          <path d="M0 0 Q-0.25 0.5 -0.12 1.05" stroke={SHADE} strokeWidth={0.09} fill="none" strokeLinecap="round" />
          <path d="M-0.12 1.0 l-0.1 0.22 M-0.12 1.0 l0.02 0.25 M-0.12 1.0 l0.12 0.2" stroke={INK} strokeWidth={0.05} strokeLinecap="round" />
        </g>
        {/* body */}
        <path d="M-2.15 -2.4 C-2.25 -3.4 -1.3 -3.75 -0.3 -3.7 C0.7 -3.7 1.45 -3.35 1.55 -2.6 C1.6 -1.95 1.1 -1.55 0.2 -1.5 C-0.7 -1.45 -1.6 -1.5 -1.95 -1.8 C-2.12 -1.95 -2.15 -2.15 -2.15 -2.4 Z" fill={SKIN} stroke={INK} strokeWidth={0.08} strokeLinejoin="round" />
        <path d="M-1.9 -1.85 C-1.2 -1.6 0.2 -1.55 1.2 -1.75 C0.6 -1.5 -0.9 -1.45 -1.9 -1.85 Z" fill={SHADE} />
        <path d="M-1.6 -3.35 C-0.9 -3.6 0.2 -3.62 0.9 -3.4" stroke={LIGHT} strokeWidth={0.1} fill="none" strokeLinecap="round" />
        {/* saddle cloth with gold border and fringe */}
        <path d="M-1.35 -3.62 C-0.6 -3.78 0.45 -3.75 0.9 -3.55 L1.0 -2.35 C0.2 -2.22 -0.75 -2.22 -1.45 -2.4 Z" fill={CLOTH} stroke={INK} strokeWidth={0.06} strokeLinejoin="round" />
        <path d="M-1.4 -2.55 C-0.7 -2.38 0.2 -2.38 0.98 -2.5" stroke={GOLD} strokeWidth={0.09} fill="none" />
        {[-1.25, -0.95, -0.65, -0.35, -0.05, 0.25, 0.55, 0.85].map((fx) => (
          <line key={fx} x1={fx} y1={-2.36} x2={fx} y2={-2.2} stroke={GOLD} strokeWidth={0.05} strokeLinecap="round" />
        ))}
        {/* head group (nods) */}
        <g transform={`rotate(${nod} 1.25 -2.9)`}>
          {/* far ear peeks over the head */}
          <path d="M1.55 -3.75 C1.4 -4.05 1.05 -4.05 0.95 -3.8" fill={SHADE} stroke={INK} strokeWidth={0.05} />
          {/* head */}
          <path d="M1.05 -3.55 C1.25 -4.15 2.25 -4.15 2.5 -3.5 C2.7 -3.0 2.6 -2.55 2.35 -2.3 C2.1 -2.05 1.55 -2.1 1.25 -2.35 C1.0 -2.6 0.9 -3.1 1.05 -3.55 Z" fill={SKIN} stroke={INK} strokeWidth={0.08} strokeLinejoin="round" />
          {/* bronze forehead plate */}
          <path d="M1.75 -4.0 C2.05 -4.05 2.3 -3.85 2.38 -3.6 L2.05 -3.38 C1.9 -3.55 1.8 -3.75 1.75 -4.0 Z" fill={BRONZE} stroke={INK} strokeWidth={0.04} />
          <circle cx={2.12} cy={-3.66} r={0.06} fill={GOLD} stroke={INK} strokeWidth={0.02} />
          {/* tusk */}
          <path d="M2.2 -2.45 C2.45 -2.2 2.7 -2.2 2.95 -2.45 C2.75 -2.3 2.5 -2.32 2.32 -2.55 Z" fill={NAIL} stroke={INK} strokeWidth={0.04} strokeLinejoin="round" />
          {/* mouth */}
          <path d="M2.0 -2.3 Q2.12 -2.18 2.26 -2.28" stroke={INK} strokeWidth={0.04} fill="none" strokeLinecap="round" />
          <Trunk root={[2.42, -2.75]} t={t} up={tu} dir={1} lenK={1 - 0.35 * (df / 1.35)} bend={df / 1.35} />
          {/* ear (near): hinges at its front edge, flaps open */}
          <g transform={`translate(1.25 -3.15) scale(${earFlap} 1)`}>
            <path d="M0 -0.55 C-0.45 -0.85 -1.05 -0.6 -1.05 0.05 C-1.05 0.6 -0.65 0.95 -0.25 0.85 C0.05 0.75 0.12 0.2 0 -0.55 Z" fill={SKIN} stroke={INK} strokeWidth={0.07} strokeLinejoin="round" />
            <path d="M-0.15 -0.4 C-0.5 -0.55 -0.88 -0.35 -0.88 0.05 C-0.88 0.45 -0.6 0.7 -0.32 0.65 C-0.12 0.6 -0.06 0.2 -0.15 -0.4 Z" fill={EAR_IN} opacity={0.75} />
          </g>
          <Eye at={[2.05, -3.22]} r={0.13} blink={p.blink ?? 0} brow={p.brow ?? 0} look={p.look ?? 0.4} dir={1} />
          {/* cheek wrinkle */}
          <path d="M1.75 -2.85 Q1.85 -2.7 2.0 -2.72" stroke={SHADE} strokeWidth={0.04} fill="none" strokeLinecap="round" />
          <Bells from={[1.15, -2.45]} to={[2.0, -2.25]} sag={0.25} t={t} n={4} />
        </g>
      </g>
      {/* near legs */}
      {leg(-1.45, false, true, 0)}
      {leg(0.75, true, true, Math.PI)}
    </g>
  );
};

/** Front view: face, both ears out, two eyes, trunk down the middle, two tusks; body behind. */
const Front: React.FC<{ p: ElephantPose }> = ({ p }) => {
  const t = p.t ?? 0;
  const k = p.kneel ?? 0;
  const drop = 1.35 * cl(k / 0.55) * 0.85 + 0.25 * cl((k - 0.35) / 0.65);
  const amp = p.amp ?? 0, ph = p.walk ?? 0;
  const earA = 0.85 + Math.sin(t * 2.2) * 0.13;
  const bob = Math.abs(Math.sin(ph)) * 0.06 * amp;
  const legY = (sd: number) => -Math.max(0, Math.sin(ph + (sd > 0 ? 0 : Math.PI))) * 0.2 * amp - (sd < 0 ? cl(p.freeze ?? 0) * 0.55 : 0);
  return (
    <g>
      <ellipse cx={0} cy={0} rx={1.5} ry={0.2} fill="#000" opacity={0.16} />
      {/* rear legs peek between the front legs */}
      {[-1, 1].map((sd) => (
        <rect key={`r${sd}`} x={sd * 0.55 - 0.25} y={-1.6 + drop} width={0.5} height={1.6 - drop * 0.9} rx={0.2} fill={SHADE} stroke={INK} strokeWidth={0.06} />
      ))}
      <g transform={`translate(0 ${drop - bob})`}>
        {/* body behind */}
        <ellipse cx={0} cy={-2.55} rx={1.55} ry={1.05} fill={SHADE} stroke={INK} strokeWidth={0.08} />
        <path d="M-1.35 -3.2 C-0.8 -3.6 0.8 -3.6 1.35 -3.2 L1.45 -2.6 C0.8 -2.75 -0.8 -2.75 -1.45 -2.6 Z" fill={CLOTH} stroke={INK} strokeWidth={0.05} />
        <path d="M-1.45 -2.65 C-0.8 -2.8 0.8 -2.8 1.45 -2.65" stroke={GOLD} strokeWidth={0.08} fill="none" />
      </g>
      {/* front legs (fold under at the kneel) */}
      {[-1, 1].map((sd) => {
        const top = -1.85 + drop;
        const yb = legY(sd);
        const h = Math.max(0.35, -top + yb);
        return (
          <g key={`f${sd}`}>
            <rect x={sd * 0.72 - 0.33} y={top} width={0.66} height={h} rx={0.26} fill={SKIN} stroke={INK} strokeWidth={0.07} />
            {[-0.17, 0, 0.17].map((nx) => (
              <ellipse key={nx} cx={sd * 0.72 + nx} cy={top + h - 0.09} rx={0.08} ry={0.06} fill={NAIL} stroke={INK} strokeWidth={0.03} />
            ))}
          </g>
        );
      })}
      <g transform={`translate(0 ${drop - bob}) rotate(${Math.sin(t * 1.2) * 1.5} 0 -3)`}>
        {/* ears */}
        {[-1, 1].map((sd) => (
          <g key={`e${sd}`} transform={`translate(${sd * 0.62} -3.15) scale(${earA * sd} 1)`}>
            <path d="M0 -0.65 C0.55 -0.95 1.15 -0.6 1.15 0.05 C1.15 0.65 0.7 1.0 0.25 0.85 C0 0.75 -0.05 0.2 0 -0.65 Z" fill={SKIN} stroke={INK} strokeWidth={0.07} strokeLinejoin="round" />
            <path d="M0.15 -0.48 C0.55 -0.65 0.95 -0.4 0.95 0.05 C0.95 0.5 0.62 0.72 0.3 0.62 C0.12 0.55 0.08 0.2 0.15 -0.48 Z" fill={EAR_IN} opacity={0.75} />
          </g>
        ))}
        {/* head */}
        <path d="M-0.78 -3.55 C-0.7 -4.15 0.7 -4.15 0.78 -3.55 C0.86 -2.95 0.62 -2.45 0.3 -2.3 L-0.3 -2.3 C-0.62 -2.45 -0.86 -2.95 -0.78 -3.55 Z" fill={SKIN} stroke={INK} strokeWidth={0.08} strokeLinejoin="round" />
        <path d="M-0.32 -4.02 C-0.1 -4.12 0.1 -4.12 0.32 -4.02 L0.22 -3.62 C0.08 -3.58 -0.08 -3.58 -0.22 -3.62 Z" fill={BRONZE} stroke={INK} strokeWidth={0.04} />
        {[-1, 1].map((sd) => (
          <path key={`t${sd}`} d={`M${sd * 0.28} -2.42 C${sd * 0.42} -2.05 ${sd * 0.55} -1.95 ${sd * 0.68} -2.1 C${sd * 0.52} -2.1 ${sd * 0.42} -2.25 ${sd * 0.36} -2.48 Z`} fill={NAIL} stroke={INK} strokeWidth={0.04} />
        ))}
        <Eye at={[-0.34, -3.22]} r={0.12} blink={p.blink ?? 0} brow={p.brow ?? 0} look={0} dir={-1} />
        <Eye at={[0.34, -3.22]} r={0.12} blink={p.blink ?? 0} brow={p.brow ?? 0} look={0} dir={1} />
        <Trunk root={[0, -2.75]} t={t} up={p.trunkUp ?? 0} dir={Math.sin(t * 0.9) > 0 ? 1 : -1} lenK={1 - 0.45 * cl(k / 0.55)} bend={cl(k / 0.55) * 0.6} />
        <Bells from={[-0.75, -2.5]} to={[0.75, -2.5]} sag={0.3} t={t} n={5} />
      </g>
    </g>
  );
};

/** Back view: round rump, tail, rear legs, saddle on top, ear edges at the sides. */
const Back: React.FC<{ p: ElephantPose }> = ({ p }) => {
  const t = p.t ?? 0;
  const k = p.kneel ?? 0;
  const drop = 1.35 * cl(k / 0.55) * 0.35 + 1.1 * cl((k - 0.35) / 0.65);
  const amp = p.amp ?? 0, ph = p.walk ?? 0;
  const earA = 0.85 + Math.sin(t * 2.2) * 0.13;
  return (
    <g>
      <ellipse cx={0} cy={0} rx={1.5} ry={0.2} fill="#000" opacity={0.16} />
      {[-1, 1].map((sd) => (
        <g key={`e${sd}`} transform={`translate(${sd * 0.9} ${-3.05 + drop * 0.7}) scale(${earA * sd} 1)`}>
          <path d="M0 -0.55 C0.5 -0.8 0.95 -0.45 0.9 0.1 C0.85 0.6 0.45 0.8 0.1 0.65 Z" fill={SHADE} stroke={INK} strokeWidth={0.06} />
        </g>
      ))}
      {[-1, 1].map((sd) => {
        const top = -1.8 + drop;
        const lift = Math.max(0, Math.sin(ph + (sd > 0 ? Math.PI : 0))) * 0.2 * amp;
        const h = Math.max(0.3, -top - lift);
        return <rect key={`l${sd}`} x={sd * 0.68 - 0.33} y={top} width={0.66} height={h} rx={0.26} fill={SKIN} stroke={INK} strokeWidth={0.07} />;
      })}
      <g transform={`translate(0 ${drop})`}>
        <path d="M-1.45 -2.4 C-1.5 -3.55 1.5 -3.55 1.45 -2.4 C1.4 -1.6 0.6 -1.45 0 -1.45 C-0.6 -1.45 -1.4 -1.6 -1.45 -2.4 Z" fill={SKIN} stroke={INK} strokeWidth={0.08} />
        <path d="M0 -3.3 L0 -1.6" stroke={SHADE} strokeWidth={0.05} />
        <path d="M-1.2 -3.25 C-0.6 -3.6 0.6 -3.6 1.2 -3.25 L1.3 -2.75 C0.6 -2.9 -0.6 -2.9 -1.3 -2.75 Z" fill={CLOTH} stroke={INK} strokeWidth={0.05} />
        <path d="M-1.3 -2.8 C-0.6 -2.95 0.6 -2.95 1.3 -2.8" stroke={GOLD} strokeWidth={0.08} fill="none" />
        <g transform={`translate(0 -2.6) rotate(${Math.sin(t * 2.6) * 18})`}>
          <path d="M0 0 Q0.12 0.5 0.02 1.0" stroke={INK} strokeWidth={0.16} fill="none" strokeLinecap="round" />
          <path d="M0 0 Q0.12 0.5 0.02 1.0" stroke={SHADE} strokeWidth={0.09} fill="none" strokeLinecap="round" />
          <path d="M0.02 0.95 l-0.1 0.22 M0.02 0.95 l0.02 0.25 M0.02 0.95 l0.12 0.2" stroke={INK} strokeWidth={0.05} strokeLinecap="round" />
        </g>
      </g>
    </g>
  );
};

export const ToonElephant: React.FC<{ x: number; y: number; s: number; pose: ElephantPose; opacity?: number }> = ({ x, y, s, pose, opacity = 1 }) => {
  const sx = (pose.flip ? -1 : 1) * (pose.view === "3q" ? 0.82 : 1);
  return (
    <g transform={`translate(${x} ${y}) scale(${s * sx} ${s})`} opacity={opacity}>
      {pose.view === "front" ? <Front p={pose} /> : pose.view === "back" ? <Back p={pose} /> : <Side p={pose} />}
    </g>
  );
};

/** The view a camera sees: the elephant faces yaw `face` (0 = towards -z); flip when its nose points screen-left. */
export const elephantView = (camPos: [number, number, number], at: [number, number, number], face: number, noseScreenDx: number): { view: ElephantView; flip: boolean } => {
  const fx = -Math.sin(face), fz = -Math.cos(face);
  const cx = camPos[0] - at[0], cz = camPos[2] - at[2];
  const cos = (fx * cx + fz * cz) / (Math.hypot(cx, cz) || 1);
  const view: ElephantView = cos > 0.82 ? "front" : cos < -0.82 ? "back" : cos > 0.35 ? "3q" : "side";
  return { view, flip: noseScreenDx < 0 };
};
