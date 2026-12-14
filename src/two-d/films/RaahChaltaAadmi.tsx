// Raah Chalta Aadmi Bhi Maaf (Short, 9:16, Gol-Sir Toon style): Sahih al-Bukhari 6408. A young dyer (rangrez) drops
// his day's coin in a morning bazaar; a bump, a bounce, and it rolls away down the street, through an old wooden gate
// into a quiet courtyard, and stops in the MIDDLE of a ring of men doing dhikr under a neem tree. He cannot reach it
// without walking through them, so he chooses to sit at the edge and wait. The Messenger ﷺ told: angels look for such
// gatherings; Allah asks what His servants say; He forgives them all; one angel says "one of them was not one of them,
// he only came for a need"; Allah says "they are the people whose companion is never left in misery" (the Hadith's own
// Arabic on the gold card, spoken first). At the end the old man hands him the coin, and he stays.
// Look (new, LOOKS-LOG): morning-gold old bazaar (low eastern sun, long warm shadows, striped cloths overhead) and a
// cool walled courtyard (Aangan3D) with a big neem tree, straw mats in a ring, a clay water pot. Hero: the rangrez in a
// rust tunic with an indigo trim, green sash, brown cap. Ring: an old man with a tasbeeh, a porter, a young man, a
// father and his son, a shopkeeper; each sways and counts on his own.
// Hook (8 s): macro of a spinning coin on cobbles, the hero's lunge misses it, FOLLOW THE OBJECT down the street; the
// noise cuts at the gate; it rolls into the ring and dies flat in the middle.
// Islamic rules: Allah, the Prophet ﷺ and the angels are never shown or voiced (no light, wings, birds or figures);
// the narrator tells the dialogue. Dhikr words (Arabic from Sahih Muslim 2137) as big gold cards over a blurred frame.
// Shots 3-5 s, a short soft dip between shots, the camera always moves (owner 2026-12-04).

import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type FrameInfo, type SceneVisual } from "../film/types";
import { useAmiriQuran } from "../film/Tilawat";
import { VH, VW } from "../kit";
import { GOL_HEAD_Y, GOL_UNITS, GolSir, type GolLook, type GolPose } from "../library/GolSir";
import { CameraRig, mixV, PostFX, project, shotCamera, World3D, type Shot, type V3 } from "../../three-d/library/World3D";
import { Dust3D, Shafts3D } from "../../three-d/library/Feel3D";
import { AANGAN_GATE, AANGAN_RING, AANGAN_TREE, AanganSet } from "../../three-d/library/Aangan3D";
import { HadithCard, type CardDef } from "./EkDubki";
import { L, R } from "./RaahChaltaAadmiClock";

const W = VW;
const HH = VH;
const FPS = 30;
type Sid = keyof typeof R;
const SIDS = Object.keys(R) as Sid[];
const A = (id: Sid) => R[id][0];
const B = (id: Sid) => R[id][1];
const LN = (id: Sid, i: number, d = 0) => (L[`${id}#${i}`] ?? A(id)) + d;
const LEN = (id: Sid, i: number) => (L[`${id}#${i + 1}`] ?? B(id)) - LN(id, i);
/** frame at fraction k of line i */
const T = (id: Sid, i: number, k: number) => Math.round(LN(id, i) + k * LEN(id, i));

const cl = (v: number) => Math.max(0, Math.min(1, v));
const ck = (f: number, a: number, b: number) => cl((f - a) / Math.max(1, b - a));
const io = (k: number) => k * k * (3 - 2 * k);
const ik = (f: number, a: number, b: number) => io(ck(f, a, b));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const scl = (v: V3, k: number): V3 => [v[0] * k, v[1] * k, v[2] * k];
const len3 = (v: V3) => Math.hypot(v[0], v[1], v[2]);
const nrm = (v: V3): V3 => scl(v, 1 / (len3(v) || 1));
const sn = (f: number, p: number, ph = 0) => Math.sin(f / p + ph);
const blinkAt = (f: number, every: number, ph = 0) => cl(1 - Math.abs(((f + ph) % every) - 3) / 3);
const PI = Math.PI;
/** yaw that faces from a to b (0 = towards -z) */
const yawTo = (a: V3, b: V3) => Math.atan2(-(b[0] - a[0]), -(b[2] - a[2]));
const fwd = (yaw: number): V3 => [-Math.sin(yaw), 0, -Math.cos(yaw)];

// ------------------------------------------------------------------ people (new looks, LOOKS-LOG)
const LK: Record<string, GolLook> = {
  rangrez: { skin: "#b07a52", tunic: "#c0582a", trim: "#2a3a8a", belt: "#2f7a4a", gear: "cap", gearCol: "#6a4428" },
  buzurg: { skin: "#d4a47c", tunic: "#efe8d8", trim: "#b09a6a", belt: "#7a6040", gear: "turban", gearCol: "#ffffff", flap: "#ffffff", beard: "#ecebe4" },
  hammal: { skin: "#8e5a38", tunic: "#8a7048", trim: "#d8c8a0", belt: "#4a3220", gear: "cap", gearCol: "#d8d0bc", beard: "#1e1610" },
  jawan: { skin: "#c08a5e", tunic: "#3a7a4e", trim: "#f0d890", belt: "#5a3a1c", gear: "turban", gearCol: "#e0b040", flap: "#e0b040", beard: "#3a2414" },
  baap: { skin: "#a8744e", tunic: "#34508a", trim: "#e8dcc0", belt: "#2a2a3a", gear: "turban", gearCol: "#f0e8d8", flap: "#f0e8d8", beard: "#2a1c12" },
  beta: { skin: "#b8845a", tunic: "#e0a030", trim: "#8a4a1a", belt: "#6a3a1a", gear: "cap", gearCol: "#ffffff" },
  dukandar: { skin: "#9a6a44", tunic: "#8a2f4a", trim: "#f0d090", belt: "#3a2a1a", gear: "cap", gearCol: "#2a5a4a", beard: "#4a3424" },
  phalwala: { skin: "#a06a40", tunic: "#6a8a3a", trim: "#f4e8c8", belt: "#4a3018", gear: "turban", gearCol: "#c8402a", flap: "#c8402a", beard: "#2a1c12" },
  mashki: { skin: "#7e5032", tunic: "#5a6a7a", trim: "#d8ccb0", belt: "#3a2a1a", gear: "cap", gearCol: "#e8e0d0", beard: "#1a1410" },
  bachcha: { skin: "#b07850", tunic: "#c83a3a", trim: "#f4e8c8", belt: "#6a2a1a", gear: "cap", gearCol: "#2a6aa8" },
  // the morning street, each busy with his own day (owner 2026-12-14: the hook bazaar was empty)
  saudagar: { skin: "#c49068", tunic: "#d8b46a", trim: "#7a2a1a", belt: "#5a3a1a", gear: "turban", gearCol: "#7a2a4a", flap: "#7a2a4a", beard: "#5a5048" },
  grahak: { skin: "#94603c", tunic: "#e8e0cc", trim: "#3a6a8a", belt: "#3a3a3a", gear: "cap", gearCol: "#8a3a2a", beard: "#2a1c12" },
  bojhwala: { skin: "#7a4a2e", tunic: "#a85a3a", trim: "#e8d8b0", belt: "#3a2414", gear: "turban", gearCol: "#e8dcc4", flap: "#e8dcc4" },
  jhaduwala: { skin: "#b8845e", tunic: "#6a5a8a", trim: "#e8dcc0", belt: "#3a2a1a", gear: "cap", gearCol: "#f0e8d8", beard: "#d8d4cc" },
};
const HGT: Record<string, number> = { rangrez: 1.74, buzurg: 1.64, hammal: 1.78, jawan: 1.72, baap: 1.76, beta: 1.18, dukandar: 1.68, phalwala: 1.7, mashki: 1.72, bachcha: 1.08, saudagar: 1.7, grahak: 1.74, bojhwala: 1.78, jhaduwala: 1.62 };

type PPose = Omit<GolPose, "view" | "flip"> & { view?: GolPose["view"] };
type Act = { id: string; at: V3; yaw: number; pose: PPose; hop?: number };
const P = (id: string, at: V3, yaw: number, pose: PPose, more: Partial<Act> = {}): Act => ({ id, at, yaw, pose, ...more });
/** world point of the head (seated puppets sink by 1.08 units) */
const headY = (pose: PPose) => GOL_HEAD_Y - 1.08 * cl(pose.sit ?? 0);
const HEAD = (a: Act, h: number): V3 => add(a.at, [0, (h * headY(a.pose)) / GOL_UNITS + (a.hop ?? 0), 0]);

// ------------------------------------------------------------------ the ring
const C: V3 = [AANGAN_RING[0], 0, AANGAN_RING[2]];
const SEAT_R = 1.62;
const seatA = (i: number) => (i / 7) * PI * 2 + 0.2;
const SEAT = (i: number): V3 => [C[0] + Math.cos(seatA(i)) * SEAT_R, 0.03, C[2] + Math.sin(seatA(i)) * SEAT_R];
const RING_IDS = ["", "buzurg", "hammal", "jawan", "baap", "beta", "dukandar"];
const GATE: V3 = [AANGAN_GATE[0], 0, AANGAN_GATE[2]];

// ------------------------------------------------------------------ the coin (hero prop, a 2D toon gold disc in the 3D world)
const COIN_R = 0.075;
const P0: V3 = [-0.2, 0, 3.2];
const PATH: V3[] = [P0, [-1.0, 0, 0.6], [-2.4, 0, -2.2], [-3.6, 0, -3.0], [-5.6, 0, -2.8], C];
const SEGS = PATH.slice(1).map((p, i) => len3(sub(p, PATH[i])));
const S_GATE = SEGS.slice(0, 3).reduce((a, b) => a + b, 0);
const S_ALL = SEGS.reduce((a, b) => a + b, 0);
const pathAt = (s: number): { p: V3; t: V3 } => {
  let d = Math.max(0, s);
  for (let i = 0; i < SEGS.length; i++) {
    if (d <= SEGS[i] || i === SEGS.length - 1) {
      const k = Math.min(1, d / SEGS[i]);
      const t = nrm(sub(PATH[i + 1], PATH[i]));
      return { p: mixV(PATH[i], PATH[i + 1], k), t };
    }
    d -= SEGS[i];
  }
  return { p: C, t: [-1, 0, 0] };
};
// beats of the hook
const DROP = 6; // the coin lands and spins on its edge
const LUNGE = () => Math.min(44, LN("s1-sikka", 0) + 34); // his hand comes down on it
const ROLL0 = () => LUNGE() + 12; // it squirts out and rolls away
const GATE_F = () => LN("s1-sikka", 1, 36); // "…ne Allah": through the gate
const CEN_F = () => LN("s1-sikka", 1, 72); // "zikr": into the middle of the ring
const SETTLE = () => Math.min(CEN_F() + 22, A("s2-majlis") - 6);
const coinS = (f: number) => {
  if (f < ROLL0()) return 0;
  if (f < GATE_F()) return S_GATE * Math.pow(ck(f, ROLL0(), GATE_F()), 0.92);
  return lerp(S_GATE, S_ALL, 1 - Math.pow(1 - ck(f, GATE_F(), CEN_F()), 2));
};
// hand-over at the end (s3#2): picked by the old man, passed to the rangrez, then pocketed
const PICK = () => T("s3-ghair", 2, 0.25);
const PASS = () => T("s3-ghair", 2, 0.55);
const TAKEN = () => T("s3-ghair", 2, 0.66);
const POCKET = () => T("s3-ghair", 3, 0.25);
const handNear = (seat: V3, to: V3, d: number, h: number): V3 => add(add(seat, scl(nrm(sub(to, seat)), d)), [0, h, 0]);
type CoinState = { c: V3; n: V3; spin: number; hide?: boolean };
const coinAt = (f: number): CoinState => {
  if (f < ROLL0()) {
    // dropped: two bounces, then spinning on its edge, slowing, a wobble just before the hand comes
    const b = f < DROP + 14 ? Math.abs(Math.sin((PI * Math.max(0, f)) / 10)) * 0.35 * Math.pow(0.45, Math.floor(Math.max(0, f) / 10)) : 0;
    const w = 0.55 + 0.25 * cl(1 - f / 60);
    const a = f * w;
    const wob = 0.18 * Math.sin(f * 0.7) * ck(f, 20, ROLL0());
    const n: V3 = nrm([Math.cos(a), wob, Math.sin(a)]);
    return { c: add(P0, [0, COIN_R + b, 0]), n, spin: a * 3 };
  }
  if (f < PICK()) {
    const s = coinS(f);
    const { p, t } = pathAt(s);
    const side: V3 = [-t[2], 0, t[0]];
    const set = ck(f, CEN_F() - 6, SETTLE());
    if (set <= 0) return { c: add(p, [0, COIN_R, 0]), n: side, spin: s / COIN_R };
    // the dying spin: the disc tilts down, precessing faster and faster, and lies flat
    const tilt = io(set) * (PI / 2 - 0.04);
    const pre = Math.atan2(side[2], side[0]) + 22 * set * set;
    const n: V3 = [Math.cos(pre) * Math.cos(tilt), Math.sin(tilt), Math.sin(pre) * Math.cos(tilt)];
    return { c: add(p, [0, COIN_R * Math.cos(tilt) + 0.006, 0]), n: nrm(n), spin: s / COIN_R };
  }
  const flat: V3 = [0, 1, 0];
  const bz = SEAT(1), rz = SEAT(0);
  const inOld = handNear(bz, C, 0.62, 0.62);
  const inHis = handNear(rz, bz, 0.42, 0.66);
  const lap = handNear(rz, C, 0.3, 0.42);
  if (f < PASS()) {
    const up = ik(f, PICK(), PICK() + 12);
    return { c: mixV(add(C, [0, 0.01, 0]), inOld, up), n: nrm(mixV(flat, [0.3, 0.2, 1], up)), spin: f * 0.05 };
  }
  if (f < TAKEN()) return { c: mixV(inOld, inHis, ik(f, PASS(), TAKEN())), n: nrm([0.3, 0.3, 1]), spin: f * 0.05 };
  return { c: mixV(inHis, lap, ik(f, TAKEN(), TAKEN() + 14)), n: nrm([0.2, 0.8, 0.5]), spin: 0, hide: f > POCKET() };
};

/** The coin drawn by projecting its rim (exact ellipse in any pose) with a thickness edge, a stamped face and a glint. */
const ToonCoin: React.FC<{ s: CoinState; P2: (v: V3) => { x: number; y: number; inFront: boolean; pxPerM: number }; glint: number }> = ({ s, P2, glint }) => {
  if (s.hide) return null;
  const n = s.n;
  const ref: V3 = Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const u = nrm([n[1] * ref[2] - n[2] * ref[1], n[2] * ref[0] - n[0] * ref[2], n[0] * ref[1] - n[1] * ref[0]]);
  const v = nrm([n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]]);
  const rim = (r: number, off: number, a0 = 0) =>
    Array.from({ length: 28 }, (_, i) => {
      const a = (i / 28) * PI * 2 + a0;
      return P2(add(add(s.c, scl(n, off)), add(scl(u, Math.cos(a) * r), scl(v, Math.sin(a) * r))));
    });
  const back = rim(COIN_R, -0.012);
  const front = rim(COIN_R, 0.012);
  if (!front.every((p) => p.inFront)) return null;
  const path = (ps: { x: number; y: number }[]) => `M${ps.map((p) => `${p.x} ${p.y}`).join(" L")} Z`;
  const inner = rim(COIN_R * 0.74, 0.0125, s.spin);
  const mark = rim(COIN_R * 0.38, 0.013, s.spin);
  const c = P2(add(s.c, scl(n, 0.013)));
  const pxR = c.pxPerM * COIN_R;
  const gR = Math.min(pxR, 70);
  const INKC = "#1c1510";
  return (
    <g>
      <path d={path(back)} fill="#8a5a12" stroke={INKC} strokeWidth={Math.max(1.5, pxR * 0.06)} strokeLinejoin="round" />
      {back.map((p, i) => (i % 2 === 0 ? <line key={i} x1={p.x} y1={p.y} x2={front[i].x} y2={front[i].y} stroke="#6a400a" strokeWidth={Math.max(1, pxR * 0.05)} /> : null))}
      <path d={path(front)} fill="#e8b23a" stroke={INKC} strokeWidth={Math.max(1.5, pxR * 0.07)} strokeLinejoin="round" />
      <path d={path(inner)} fill="none" stroke="#b07a18" strokeWidth={Math.max(1, pxR * 0.05)} strokeDasharray={`${Math.max(1, pxR * 0.08)} ${Math.max(1, pxR * 0.06)}`} />
      <path d={path(mark)} fill="#f6d266" stroke="#a06a10" strokeWidth={Math.max(1, pxR * 0.04)} />
      <ellipse cx={c.x - pxR * 0.25} cy={c.y - pxR * 0.3} rx={pxR * 0.22} ry={pxR * 0.1} fill="#fff6d0" opacity={0.75} transform={`rotate(-30 ${c.x - pxR * 0.25} ${c.y - pxR * 0.3})`} />
      {glint > 0 && (
        <g opacity={glint}>
          <path transform={`translate(${c.x + pxR * 0.4 - gR * 0.4} ${c.y - pxR * 0.4})`} d={`M${gR * 0.4} ${-gR * 1.5} L${gR * 0.55} ${-gR * 0.15} L${gR * 1.9} 0 L${gR * 0.55} ${gR * 0.15} L${gR * 0.4} ${gR * 1.5} L${gR * 0.25} ${gR * 0.15} L${-gR * 1.1} 0 L${gR * 0.25} ${-gR * 0.15} Z`} fill="#fffbe6" />
        </g>
      )}
    </g>
  );
};

// ------------------------------------------------------------------ the rangrez (hero): chase → gateway → sits
const STALL: V3 = [1.0, 0, 6.4];
const HERO_STOP: V3 = [-3.1, 0, -3.02]; // on the threshold
const STEP_IN = (): [number, number] => [T("s2-majlis", 0, 0.08), T("s2-majlis", 0, 0.34)];
const HESIT = (): [number, number] => [T("s2-majlis", 0, 0.34), T("s2-majlis", 0, 0.56)];
const TO_SEAT = (): [number, number] => [T("s2-majlis", 0, 0.56), T("s2-majlis", 0, 0.74)];
const SIT = (): [number, number] => [T("s2-majlis", 0, 0.74), T("s2-majlis", 0, 0.92)];
const EDGE: V3 = [-5.25, 0, -2.88];
const hero = (f: number): Act => {
  const h = "rangrez";
  if (f < LUNGE()) {
    // runs in from his stall towards the spinning coin, hand out
    const k = ck(f, 0, LUNGE());
    const at = mixV(add(P0, [0.55, 0, 2.6]), add(P0, [0.3, 0, 0.62]), 1 - Math.pow(1 - k, 1.6));
    return P(h, at, yawTo(at, P0), { walk: (f / FPS) * 9, amp: 1.6 * (1 - ik(f, LUNGE() - 8, LUNGE())), arms: f > LUNGE() - 14 ? "reach" : "down", lean: 18 + 20 * ik(f, LUNGE() - 12, LUNGE()), brow: 0.7, mouth: "o", open: 0.6, wide: 0.6, lookY: 0.7 });
  }
  if (f < ROLL0() + 8) {
    // the lunge: the coin squirts out from under his fingers
    const at = add(P0, [0.3, 0, 0.62]);
    return P(h, at, yawTo(at, P0), { arms: "reach", lean: 40 - 12 * ik(f, ROLL0(), ROLL0() + 8), brow: 0.8, mouth: "o", open: 0.9, wide: 0.9, lookY: 0.8, recoil: 0.3 * ik(f, ROLL0(), ROLL0() + 6) });
  }
  const s = coinS(f - 14) - 1.0;
  if (s < S_GATE - 0.55) {
    const { p, t } = pathAt(Math.max(0, s));
    const at = add(p, [t[2] * 0.25, 0, -t[0] * 0.25]);
    return P(h, at, yawTo(at, add(at, t)), { walk: (f / FPS) * 10, amp: 1.75, arms: "reach", lean: 10, brow: 0.8, mouth: f % 40 < 20 ? "o" : "grit", open: 0.5, wide: 0.5, lookY: 0.55 });
  }
  if (f < STEP_IN()[0]) {
    // stops dead on the threshold; the street noise is behind him; panting, staring at the coin in the ring
    const k = ik(f, GATE_F() - 4, GATE_F() + 10);
    const at = mixV(pathAt(S_GATE - 0.55).p, HERO_STOP, k);
    return P(h, at, yawTo(at, C), { walk: (f / FPS) * 9, amp: 1.6 * (1 - k), arms: "down", lean: lerp(12, 4, k) + 3 * sn(f, 4), brow: 0.6, mouth: "o", open: 0.35 + 0.15 * sn(f, 3), wide: 0.4 * k, lookY: 0.35, blink: blinkAt(f, 48) });
  }
  if (f < HESIT()[0]) {
    const k = ik(f, ...STEP_IN());
    const at = mixV(HERO_STOP, EDGE, k);
    return P(h, at, yawTo(at, C), { walk: (f / FPS) * 4.6, amp: 0.8 * (1 - ik(f, HESIT()[0] - 6, HESIT()[0])), arms: "down", lean: 6, brow: 0.4, mouth: "flat", lookY: 0.5 });
  }
  if (f < TO_SEAT()[0]) {
    // the choice: one more step would walk through them; he glances back at the street, then at them
    const k = ck(f, ...HESIT());
    const back = Math.sin(PI * cl(k * 1.6));
    return P(h, EDGE, yawTo(EDGE, C), { arms: "down", lean: -4 * back, brow: 0.7, mouth: "flat", lookX: 0.9 * back - 0.2 * (1 - back), lookY: 0.3 * (1 - back), tilt: -6 * back, blink: blinkAt(f, 40) });
  }
  const seat = SEAT(0);
  if (f < SIT()[0]) {
    const k = ik(f, ...TO_SEAT());
    const at = mixV(EDGE, seat, k);
    return P(h, at, k < 0.85 ? yawTo(at, seat) : yawTo(seat, C), { walk: (f / FPS) * 4.2, amp: 0.7 * (1 - k), arms: "down", lean: 8, brow: 0.3, mouth: "flat", lookY: 0.3 });
  }
  const sit = ik(f, ...SIT());
  const pose: PPose = { sit, arms: "lap", lean: 6 * (1 - sit), brow: 0.25, mouth: "flat", lookY: 0.45, blink: blinkAt(f, 70, 11) };
  // he watches the ring; during the dhikr his eyes go round the faces
  if (f >= LN("s2-majlis", 2) && f < A("s3-ghair")) Object.assign(pose, { lookX: 0.6 * sn(f, 16), lookY: 0.15, brow: 0.45 });
  if (f >= PICK() - 6 && f < TAKEN() + 6) Object.assign(pose, { lookX: 0.7, lookY: 0.35, brow: 0.8, mouth: f > PASS() ? "smile" : "o", open: 0.3, arms: f > PASS() - 4 && f < TAKEN() + 4 ? "reach" : "lap" });
  if (f >= TAKEN() + 6) Object.assign(pose, { mouth: "smile", brow: 0.35, lookX: 0.1, lookY: 0.2 });
  // the last line: he stays, and his lips move with theirs
  if (f >= LN("s3-ghair", 3, 6)) Object.assign(pose, { mouth: f % 22 < 11 ? "o" : "flat", open: 0.22, blink: 0.45, tilt: 4 * sn(f, 9, 1), lookY: 0.35 });
  return P(h, seat, yawTo(seat, C), pose);
};

// ------------------------------------------------------------------ the ring: each man in his own rhythm
const ringAct = (f: number, i: number): Act => {
  const id = RING_IDS[i];
  const at = SEAT(i);
  const rate = [0, 9.5, 8.2, 7.4, 10.5, 6.6, 8.8][i];
  const beads = (f / rate) * 2;
  const say = Math.sin(f / (rate * 0.55) + i) > 0;
  const pose: PPose = {
    sit: 1,
    arms: i === 1 || i === 3 || i === 6 ? "tasbeeh" : i === 5 ? "lap" : "dua",
    beads,
    tilt: 4 * sn(f, rate, i),
    lean: 4 + 2 * sn(f, rate * 1.3, i),
    mouth: say ? "o" : "flat",
    open: 0.2,
    blink: 0.42 + 0.55 * blinkAt(f, 60 + i * 9, i * 7),
    lookY: 0.35,
  };
  // the boy looks round at the newcomer when he sits, and the father puts him back to it
  if (i === 5 && f > SIT()[0] && f < SIT()[1] + 30) Object.assign(pose, { lookX: 0.8, blink: 0, mouth: "flat", brow: 0.5 });
  // the old man: picks the coin from the middle, turns and gives it, smiling
  if (i === 1 && f >= PICK() - 14 && f < TAKEN() + 10) {
    const reach = ik(f, PICK() - 14, PICK()) * (1 - ik(f, PICK() + 4, PICK() + 14));
    const give = ik(f, PASS() - 10, PASS()) * (1 - ik(f, TAKEN(), TAKEN() + 10));
    Object.assign(pose, { arms: reach > 0.1 || give > 0.1 ? "reach" : "lap", lean: 30 * reach + 12 * give, mouth: "smile", blink: 0, lookY: 0.6 * reach, lookX: give > 0.2 ? 0.7 : 0 });
    if (give > 0.1) return P(id, at, yawTo(at, SEAT(0)) * give + yawTo(at, C) * (1 - give), pose);
  }
  return P(id, at, yawTo(at, C), pose);
};
const ring = (f: number) => [1, 2, 3, 4, 5, 6].map((i) => ringAct(f, i));

// ------------------------------------------------------------------ the bazaar (only seen in the chase and through the gate)
const street = (f: number): Act[] => {
  const near = (at: V3) => Math.exp(-Math.pow(len3(sub(at, coinAt(f).c)) / 1.6, 2));
  const fruit: V3 = [2.0, 0, 1.4];
  const m0: V3 = [1.5, 0, -2.4 + ((f - 60) / FPS) * 0.9];
  const kid: V3 = [0.6 - Math.min(2.2, Math.max(0, (f - 70) / FPS) * 1.6), 0, -1.6 - Math.min(2.6, Math.max(0, (f - 70) / FPS) * 1.4)];
  const nm = near(m0);
  return [
    P("phalwala", fruit, yawTo(fruit, [3.4, 0, 1.4]) + 0.9 * near(fruit), { arms: "reach", brow: 0.3, mouth: near(fruit) > 0.3 ? "o" : "smile", open: 0.4, lookX: -0.6 * near(fruit), blink: blinkAt(f, 66) }),
    P("mashki", m0, PI, { walk: (f / FPS) * 4, amp: 0.9, arms: "down", brow: 0.4 * nm, mouth: nm > 0.4 ? "o" : "flat", open: 0.4, lookY: 0.6 * nm }, {}),
    P("bachcha", kid, yawTo(kid, [-3.4, 0, -3.0]), { walk: (f / FPS) * 9, amp: f > 70 ? 1.5 : 0, arms: "up", mouth: "smile", brow: 0.4, blink: blinkAt(f, 50, 3) }),
    ...crowd(f),
  ];
};
/** the street behind the hook: a merchant haggling with a buyer, a porter crossing, an old man sweeping his step */
const CROWD_IDS = ["saudagar", "grahak", "bojhwala", "jhaduwala"];
const crowd = (f: number): Act[] => {
  const sd: V3 = [-3.05, 0, 8.7], gk: V3 = [-2.7, 0, 9.5];
  const haggle = sn(f, 9) > 0.2;
  const bj: V3 = [-2.1 - Math.min(f / FPS, 4) * 0.6, 0, 13.4];
  const jh: V3 = [1.95, 0, 7.4];
  return [
    P("saudagar", sd, yawTo(sd, gk), { arms: haggle ? "up" : "down", mouth: f % 18 < 9 ? "o" : "smile", open: 0.4, brow: 0.3, lean: 4 * sn(f, 11), blink: blinkAt(f, 58, 5) }),
    P("grahak", gk, yawTo(gk, sd), { arms: haggle ? "down" : "reach", mouth: haggle ? "frown" : "o", open: 0.3, brow: -0.2, tilt: 6 * sn(f, 13), blink: blinkAt(f, 63, 9) }),
    P("bojhwala", bj, PI / 2, { walk: (f / FPS) * 3.6, amp: 0.8, arms: "up", lean: 10, mouth: "grit", brow: 0.2 }),
    P("jhaduwala", jh, yawTo(jh, [-1.2, 0, 9]), { arms: "reach", lean: 22 + 10 * sn(f, 5), mouth: "flat", brow: 0.2, lookY: 0.8, blink: blinkAt(f, 72, 2) }),
  ];
};

// ------------------------------------------------------------------ shots
type Def = { a: number; cam: (f: number, k: number) => Shot; cast: (f: number) => Act[]; blur?: boolean; gold?: boolean; noDip?: boolean };
const orbit = (c: V3, r: number, h: number, a: number): V3 => [c[0] + Math.cos(a) * r, h, c[2] + Math.sin(a) * r];
const all = (f: number) => [hero(f), ...ring(f)];

const OTS_OUT = 3.2, OTS_AIM = 3.6; // hand-over shot: how far in from the two mats, how high
const SHOTS: () => Def[] = () => [
  // 1. HOOK: macro on the cobbles. The coin lands, spins on its edge in the low sun; behind it the rangrez rushes in
  //    and slaps his hand down: it squirts out and rolls straight at the lens; the camera backs away with it.
  {
    a: 0,
    cam: (f, k) => {
      const c = coinAt(f).c;
      const o = mixV([0.36, 0.1, -0.52], [0.34, 0.2, -1.0], ik(f, ROLL0() - 4, ROLL0() + 16));
      const sw = 0.25 * k;
      return { pos: add(c, [o[0] * Math.cos(sw) - o[2] * Math.sin(sw), o[1], o[2] * Math.cos(sw) + o[0] * Math.sin(sw)]), at: add(c, mixV([0, 0.05, 0.15], [0, 0.22, 0.7], ik(f, LUNGE() - 20, ROLL0() + 10))), fov: lerp(30, 36, k) };
    },
    cast: (f) => [hero(f), ...crowd(f)],
  },
  // 2. FOLLOW THE OBJECT down the street: the camera runs ahead of the coin, low, looking back at it and at him
  //    chasing; the water carrier hops over it, the boy runs after it laughing; it turns left into the dark gateway.
  {
    a: ROLL0() + 16,
    cam: (f) => {
      const s = coinS(f);
      const cs = Math.min(s + 2.3, S_GATE - 0.4);
      const { p, t } = pathAt(cs);
      const c = coinAt(f).c;
      const hh = HEAD(hero(f), HGT.rangrez);
      return { pos: add(p, [t[2] * 0.35, 0.7, -t[0] * 0.35]), at: mixV(add(c, [0, 0.2, 0]), add(hh, [0, -0.35, 0]), 0.5), fov: 48 };
    },
    cast: (f) => [hero(f), ...street(f)],
  },
  // 3. INSIDE: silence. Low on the yard floor between the gate and the ring; the coin rolls past the lens into the
  //    middle of the seated men and dies flat; the camera rises and swings round the ring to find him in the bright gateway.
  {
    a: GATE_F() - 4,
    cam: (f, k) => {
      const rise = ik(f, SETTLE() - 8, A("s2-majlis"));
      const a0 = 0.12, a1 = PI - 0.15;
      const ang = lerp(a0, a1, io(rise));
      const r = lerp(2.75, 3.9, rise);
      const p = orbit(C, r, lerp(0.42, 2.6, rise), ang);
      const lookC = add(coinAt(f).c, [0, 0.12, 0]);
      const lookG = add(HERO_STOP, [0, 1.1, 0]);
      return { pos: add(p, [0, 0, -0.25 * (1 - rise)]), at: mixV(mixV(add(GATE, [0, 0.4, 0]), lookC, ik(f, GATE_F() + 6, GATE_F() + 22)), lookG, io(rise)), fov: lerp(46, 40, k) };
    },
    cast: (f) => [hero(f), ...ring(f)],
  },
  // 4. Over his shoulder at the edge of the ring: the coin lies in the middle, every man busy with Allah's name.
  //    He steps in, stops: one more step would walk through them. He looks back at the street.
  {
    a: A("s2-majlis"),
    cam: (f, k) => {
      const h = hero(f).at;
      return { pos: add(h, [lerp(3.05, 2.85, k), lerp(3.2, 3.1, k), lerp(-1.6, -1.5, k)]), at: mixV(add(C, [0.5, 0.1, 0.4]), add(h, [-1.2, 0.6, 0.1]), ik(f, HESIT()[0], HESIT()[0] + 16) * 0.18), fov: 45 };
    },
    cast: (f) => all(f),
  },
  // 5. His choice, from inside the ring's far side: he walks round to the empty mat and quietly sits down to wait.
  {
    a: HESIT()[1] - 4,
    cam: (f, k) => ({ pos: orbit(C, lerp(1.0, 0.75, k), lerp(1.05, 0.85, k), PI + 0.05 + 0.25 * k), at: add(mixV(EDGE, SEAT(0), ik(f, TO_SEAT()[0], SIT()[1])), [0, lerp(1.25, 0.75, ik(f, ...SIT())), 0]), fov: 38 }),
    cast: (f) => all(f),
  },
  // 6. High over the yard from the street side (the ring under the edge of the neem, the coin a gold dot in the middle),
  //    turning slowly: "what do My servants say?" (the source ribbon here)
  {
    a: LN("s2-majlis", 1),
    cam: (f, k) => ({ pos: orbit(C, lerp(5.6, 5.0, k), lerp(5.8, 5.2, k), lerp(-0.3, 0.22, k)), at: add(C, [-0.2, 0.3, 0]), fov: 50 }),
    cast: (f) => all(f),
  },
  // 7. THE DHIKR: a slow eye-level orbit of the ring, blurred behind three big gold words.
  {
    a: LN("s2-majlis", 2),
    cam: (f, k) => ({ pos: orbit(C, 3.0, 1.05, lerp(1.4, 2.6, k)), at: add(C, [0, 0.62, 0]), fov: 40 }),
    cast: (f) => all(f),
    blur: true,
  },
  // 8. "forgave them all": the camera cranes up out of the ring into the neem leaves, the light turning to gold.
  {
    a: LN("s2-majlis", 3),
    cam: (f, k) => ({ pos: orbit(C, lerp(3.7, 3.1, io(k)), lerp(2.3, 4.1, io(k)), 0.755 + lerp(-0.35, 0.3, k)), at: add(C, [0, lerp(0.55, 0.2, k), 0]), fov: lerp(44, 48, k) }),
    cast: (f) => all(f),
    gold: true,
  },
  // 9. "one of them was not one of them": round the outside of the ring, slowly closing in across it on HIM, the only
  //    one sitting with empty hands, watching the coin.
  {
    a: A("s3-ghair"),
    cam: (f, k) => ({ pos: orbit(C, lerp(3.6, 1.15, io(k)), lerp(2.3, 1.25, io(k)), lerp(PI - 0.6, PI + 0.2, io(k))), at: mixV(add(C, [0, 0.5, 0]), HEAD(hero(f), HGT.rangrez), io(k)), fov: lerp(42, 32, io(k)) }),
    cast: (f) => all(f),
    gold: true,
  },
  // 10. (the gold card covers the frame) same framing held, drifting
  {
    a: LN("s3-ghair", 1),
    cam: (f, k) => ({ pos: orbit(C, 1.15, 1.25, PI + 0.2 + 0.08 * k), at: HEAD(hero(f), HGT.rangrez), fov: 32 }),
    cast: (f) => all(f),
    gold: true,
    noDip: true,
  },
  // 11. From above the middle of the ring, looking down on the two of them: the old man reaches into the middle, picks the coin up and, smiling,
  //     puts it in the rangrez's hand. He smiles back.
  {
    a: LN("s3-ghair", 2),
    cam: (f, k) => {
      const m = mixV(SEAT(0), SEAT(1), 0.5);
      const dir = nrm(sub(C, m));
      return { pos: add(m, add(scl(dir, lerp(OTS_OUT, OTS_OUT - 0.2, k)), [0, lerp(OTS_AIM, OTS_AIM - 0.3, k), 0])), at: add(m, add(scl(dir, 0.35), [0, 0.62, 0])), fov: 46 };
    },
    cast: (f) => all(f),
    gold: true,
  },
  // 12. Reverse of the hook: from behind the ring, out through the open gate at the bright street (people passing the
  //     gate, nobody looking in); he stays, swaying with them. The camera rises over the wall and the flat roofs.
  {
    a: LN("s3-ghair", 3),
    cam: (f, k) => {
      const up = ik(f, LN("s3-ghair", 3, 50), B("s3-ghair") + 150);
      return { pos: add(orbit(C, lerp(2.9, 3.3, k), lerp(1.2, 1.3, k), PI + 0.02), [lerp(0, 2.5, up), lerp(0, 9.5, up), lerp(0, 5.5, up)]), at: mixV(add(GATE, [0.2, 1.0, 0]), [8, 2.5, -14], io(up) * 0.85), fov: lerp(36, 46, up) };
    },
    cast: (f) => [...all(f), ...gatePass(f)],
    gold: true,
  },
];
/** people passing the open gate in the bright street (the last shot) */
const gatePass = (f: number): Act[] => {
  const f0 = LN("s3-ghair", 3);
  const a: V3 = [-1.6, 0, 3 - ((f - f0) / FPS) * 1.1];
  const b: V3 = [-0.8, 0, -8 + ((f - f0) / FPS) * 1.3];
  return [P("mashki", a, PI, { walk: (f / FPS) * 4.2, amp: 0.9, arms: "down", mouth: "flat" }), P("phalwala", b, 0, { walk: (f / FPS) * 4.6, amp: 1, arms: "down", mouth: "flat" })];
};

const shotList = SHOTS();
const CUTS = shotList.filter((s) => !s.noDip).slice(1).map((s) => s.a);
const shotIdx = (f: number) => {
  let i = 0;
  while (i + 1 < shotList.length && f >= shotList[i + 1].a) i++;
  return i;
};
const END_F = B("s3-ghair") + 420;
const shotAt = (f: number): { def: Def; shot: Shot } => {
  const i = shotIdx(f);
  const def = shotList[i];
  const b = i + 1 < shotList.length ? shotList[i + 1].a : END_F;
  const s = def.cam(f, io(ck(f, def.a, b)));
  const hand = i <= 2 ? 0.02 : 0.012;
  return { def, shot: { ...s, pos: add(s.pos, [sn(f, 47) * hand, sn(f, 61) * hand * 0.8, 0]) } };
};

// ------------------------------------------------------------------ dhikr words (Arabic as in Sahih Muslim 2137)
const DHIKR = [
  { ar: "سُبْحَانَ اللَّهِ", ro: "SubhanAllah", m: { ur: "Allah har aib se paak hai", en: "Glory be to Allah" } },
  { ar: "اللَّهُ أَكْبَرُ", ro: "Allahu Akbar", m: { ur: "Allah sabse bada hai", en: "Allah is the Greatest" } },
  { ar: "الْحَمْدُ لِلَّهِ", ro: "Alhamdulillah", m: { ur: "Saari taareef Allah ki hai", en: "All praise is for Allah" } },
];
// word starts inside s2-majlis#2 in seconds (public/voice/<id>/timing.json words): SubhanAllah, Allahu Akbar,
// Alhamdulillah, end. English: its own word times mapped onto the Urdu clock (stretched linearly between line starts).
const DK: Record<Lang, number[]> = { ur: [1.31, 2.46, 3.77, 4.85], en: [1.42, 2.69, 3.99, 4.87] };
const dhikrAt = (f: number, lang: Lang = "ur") => {
  const a = LN("s2-majlis", 2), n = LEN("s2-majlis", 2), d = DK[lang] ?? DK.ur;
  for (let i = 0; i < 3; i++) {
    const f0 = a + Math.min(d[i] * FPS, n) - 5, f1 = i === 2 ? LN("s2-majlis", 3) - 2 : a + d[i + 1] * FPS - 5;
    if (f >= f0 && f < f1) return { i, k: ck(f, f0, f1), f0, f1 };
  }
  return null;
};
const DhikrLayer: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  useAmiriQuran();
  const a = LN("s2-majlis", 2) - 6, b = LN("s2-majlis", 3) + 2;
  if (f < a || f >= b) return null;
  const veil = Math.min(ck(f, a, a + 6), 1 - ck(f, b - 8, b));
  const d = dhikrAt(f, lang);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ backdropFilter: `blur(${24 * veil}px)`, WebkitBackdropFilter: `blur(${24 * veil}px)`, background: `radial-gradient(circle at 50% 46%, rgba(40,24,8,${0.55 * veil}) 0%, rgba(12,7,2,${0.82 * veil}) 100%)` }} />
      {d && (() => {
        const w = DHIKR[d.i];
        const inK = io(ck(d.k, 0, 0.12));
        const outK = 1 - io(ck(d.k, 0.9, 1));
        const op = inK * outK * veil;
        const sc = lerp(0.9, 1, inK) + 0.03 * d.k;
        return (
          <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: op }}>
            {Array.from({ length: 14 }, (_, j) => {
              const ang = (j / 14) * PI * 2 + d.k * 0.6;
              const r = 380 + 110 * d.k + (j % 3) * 34;
              return <div key={j} style={{ position: "absolute", left: W / 2 + Math.cos(ang) * r - 5, top: HH * 0.45 + Math.sin(ang) * r * 0.7 - 5, width: 10, height: 10, borderRadius: 10, background: "#ffe6a0", boxShadow: "0 0 14px #ffc860", opacity: 0.4 + 0.4 * Math.sin(j + f / 6) }} />;
            })}
            <div style={{ transform: `scale(${sc})`, textAlign: "center", marginTop: -80, width: W - 40, padding: "30px 0 60px", borderRadius: 60, background: "radial-gradient(ellipse at 50% 50%, rgba(16,9,2,0.7) 0%, rgba(16,9,2,0.45) 65%, rgba(16,9,2,0) 100%)" }}>
              <div style={{ fontFamily: "AmiriQuran, serif", fontSize: 260, lineHeight: 1.45, direction: "rtl", whiteSpace: "nowrap", color: "#ffe9a8", textShadow: "0 6px 0 #6a3a08, 0 0 46px rgba(255,190,80,0.85), 0 0 110px rgba(255,160,40,0.5)" }}>{w.ar}</div>
              <div style={{ ...textStyle(Math.min(150, Math.round(1000 / (w.ro.length * 0.64)))), color: "#ffd84a", marginTop: -10 }}>{w.ro}</div>
              <div style={{ fontFamily: "Inter, 'DejaVu Sans', sans-serif", fontWeight: 800, fontSize: 60, color: "#fff6e2", marginTop: 22, textShadow: "0 3px 12px rgba(0,0,0,0.9)" }}>{tr(lang, w.m)}</div>
            </div>
          </AbsoluteFill>
        );
      })()}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ Hadith card (owner 2026-12-13: Arabic spoken + shown)
// Arabic from the hadith-api text of Sahih al-Bukhari 6408 (films/raah-chalta-aadmi/source.md), harakat as there.
const CARDS = (): CardDef[] => [
  {
    from: LN("s3-ghair", 1) - 4,
    to: LN("s3-ghair", 2) - 2,
    arabic: ["هُمُ الْجُلَسَاءُ", "لاَ يَشْقَى بِهِمْ جَلِيسُهُمْ"],
    translit: "Humul-julasaa'u, laa yashqaa bihim jaleesuhum.",
    tarjuma: { ur: "Ye aise log hain ki inke saath baithne wala bhi mehroom nahi rehta.", en: "They are such people that whoever sits with them is never left in misery." },
  },
];
const cardAt = (f: number) => CARDS().find((c) => f >= c.from && f < c.to);
const CardLayer: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  useAmiriQuran();
  const c = cardAt(f);
  if (!c) return null;
  const k = Math.min(interpolate(f, [c.from, c.from + 14], [0, 1], { extrapolateRight: "clamp" }), interpolate(f, [c.to - 12, c.to], [1, 0], { extrapolateLeft: "clamp" }));
  const sweep = interpolate(f, [c.from + 8, c.to - 16], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return <HadithCard c={c} lang={lang} k={k} t={f / 30} sweep={sweep} source="Sahih al-Bukhari 6408" arSize={96} trSize={50} />;
};

// ------------------------------------------------------------------ 3D world
const gateOpen = 1;
const goldK = (f: number) => ik(f, LN("s2-majlis", 3), LN("s2-majlis", 3, 40));
const World: React.FC<{ f: number; ov?: Shot; focusRange?: number }> = ({ f, ov, focusRange }) => {
  const t = f / FPS;
  const { def, shot: sh } = shotAt(f);
  const shot = ov ?? sh;
  const g = def.gold ? goldK(f) : 0;
  const inside = shotIdx(f) >= 2;
  const blur = def.blur ? ik(f, LN("s2-majlis", 2) - 6, LN("s2-majlis", 2) + 6) : 0;
  return (
    <>
      <CameraRig shot={shot} />
      <fog attach="fog" args={["#f6dcb0", 34, 170]} />
      <AanganSet t={t} gate={gateOpen} sun={1 + 0.15 * g} />
      {inside && (
        <Shafts3D
          beams={[0, 1, 2, 3].map((i) => ({ from: add(AANGAN_TREE, [2.2 + i * 0.7, 7.5, 1.2 + i * 0.5]), to: add(C, [0.8 - i * 0.6, 0, 0.6 - i * 0.4]), r: 0.35 + 0.12 * i }))}
          color="#ffe2a0"
          opacity={0.035 + 0.02 * g}
        />
      )}
      <Dust3D c={[shot.at[0], 1.2, shot.at[2]]} t={t} r={inside ? 5 : 8} n={inside ? 90 : 60} size={0.02} color="#fff0c8" />
      <PostFX focus={shot.at} range={focusRange ?? lerp(shotIdx(f) === 0 ? 1.8 : 16, 0.6, blur)} bloom={0.3 + 0.12 * g} saturation={0.2} contrast={0.1} brightness={0.02 + 0.04 * g} />
    </>
  );
};

// ------------------------------------------------------------------ 2D layer
const SHADOW = "#2a1e0c";
const Cut: React.FC<{ f: number; ov?: Shot; cast?: Act[]; soft?: string[]; poses?: Record<string, Partial<PPose>>; noCoin?: boolean }> = ({ f, ov, cast, soft = [], poses = {}, noCoin }) => {
  const { def, shot: sh } = shotAt(f);
  const shot = ov ?? sh;
  const cam = shotCamera(shot, W, HH);
  const P2 = (v: V3) => project(cam, v, W, HH);
  const acts = (cast ?? def.cast(f))
    .map((a) => ({ a, p: P2(a.at) }))
    .filter(({ a, p }) => p.inFront && Math.hypot(a.at[0] - shot.pos[0], a.at[2] - shot.pos[2]) > 0.55);
  const people = acts.map(({ a, p }) => {
    const h = HGT[a.id] ?? 1.7;
    const head = P2(HEAD(a, h));
    const s = (head.pxPerM * h) / GOL_UNITS;
    if (s < 1 || !head.inFront) return { dist: p.dist, el: null as React.ReactNode };
    const fx = -Math.sin(a.yaw), fz = -Math.cos(a.yaw);
    const cx = shot.pos[0] - a.at[0], cz = shot.pos[2] - a.at[2];
    const c = (fx * cx + fz * cz) / (Math.hypot(cx, cz) || 1);
    const ahead = P2(add(a.at, [fx, 0, fz]));
    const view = a.pose.view ?? (c > 0.8 ? "front" : c > 0.3 ? "3q" : c > -0.75 ? "side" : "back");
    const flip = ahead.x < p.x;
    const pose: GolPose = { ...a.pose, ...poses[a.id], view, flip };
    const ground = P2(a.at);
    return {
      dist: p.dist,
      el: (
        <g key={a.id} filter={soft.includes(a.id) || (!ov && shotIdx(f) === 0 && CROWD_IDS.includes(a.id)) ? "url(#rc-soft)" : undefined}>
          <ellipse cx={ground.x} cy={ground.y} rx={s * (a.pose.sit ? 1.05 : 0.75)} ry={s * 0.18} fill={SHADOW} opacity={0.24 * (1 - Math.min(1, (a.hop ?? 0) * 2))} />
          <GolSir x={head.x} y={head.y + headY(a.pose) * s} s={s} look={LK[a.id]} pose={pose} />
        </g>
      ),
    };
  });
  const cs = coinAt(f);
  const cp = P2(cs.c);
  const glint = shotIdx(f) === 0 ? 0.5 + 0.5 * Math.sin(f * 0.9) : shotIdx(f) === 2 ? ik(f, SETTLE() - 4, SETTLE() + 6) * (1 - ik(f, SETTLE() + 10, SETTLE() + 26)) : 0;
  const coin = cp.inFront && !noCoin ? { dist: cp.dist - 0.05, el: <ToonCoin key="coin" s={cs} P2={P2} glint={glint} /> } : null;
  const layers = [...people, ...(coin ? [coin] : [])].sort((x, y) => y.dist - x.dist);
  return (
    <svg width={W} height={HH} viewBox={`0 0 ${W} ${HH}`} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <filter id="rc-soft" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation={9} />
        </filter>
        <radialGradient id="rc-vig" cx="0.5" cy="0.5" r="0.78">
          <stop offset="0.6" stopColor="#000" stopOpacity={0} />
          <stop offset="1" stopColor="#2a1606" stopOpacity={0.26} />
        </radialGradient>
      </defs>
      {layers.map((l) => l.el)}
      <rect width={W} height={HH} fill="url(#rc-vig)" />
    </svg>
  );
};

const Picture: React.FC<{ f: number }> = ({ f }) => {
  const near = CUTS.reduce((m, c) => Math.min(m, Math.abs(f - c)), 99);
  const dip = near < 6 ? (1 - near / 6) * 0.4 : 0;
  return (
    <>
      <Cut f={f} />
      {dip > 0 && <AbsoluteFill style={{ background: "#1a1006", opacity: dip }} />}
    </>
  );
};

// ------------------------------------------------------------------ overlay: source ribbon, dhikr words, card, end line
const textStyle = (size: number): React.CSSProperties => ({
  fontFamily: "Inter, 'DejaVu Sans', sans-serif",
  fontWeight: 900,
  fontSize: size,
  color: "#ffd25a",
  textAlign: "center",
  WebkitTextStroke: `${Math.round(size / 9)}px #1a1208`,
  paintOrder: "stroke fill",
  textShadow: "0 8px 18px rgba(0,0,0,0.45)",
});
const END = () => T("s3-ghair", 3, 0.85);
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const r0 = LN("s2-majlis", 1) + 4, r1 = LN("s2-majlis", 2) - 8;
  return (
    <AbsoluteFill>
      {f >= r0 && f < r1 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 250, opacity: interpolate(f, [r0, r0 + 10, r1 - 10, r1], [0, 1, 1, 0]) }}>
          <div style={{ padding: "14px 44px", borderRadius: 12, background: "linear-gradient(90deg, #8a5a10, #e8b23a 30%, #ffe08a 50%, #e8b23a 70%, #8a5a10)", boxShadow: "0 10px 30px rgba(0,0,0,0.35)", transform: `scaleX(${io(ck(f, r0, r0 + 12))})` }}>
            <div style={{ fontFamily: "Inter, 'DejaVu Sans', sans-serif", fontWeight: 900, fontSize: 46, color: "#2a1606", letterSpacing: 1 }}>{tr(lang, { ur: "Sahih Bukhari 6408", en: "Sahih al-Bukhari 6408" })}</div>
          </div>
        </AbsoluteFill>
      )}
      <DhikrLayer f={f} lang={lang} />
      <CardLayer f={f} lang={lang} />
      {f >= END() && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 230, opacity: Math.min(1, (f - END()) / 12) }}>
          <div style={{ ...textStyle(96), maxWidth: 960, lineHeight: 1.1 }}>{tr(lang, { ur: "Saath baithne wala bhi mehroom nahi.", en: "Whoever sits with them is never left out." })}</div>
          <div style={{ fontFamily: "Inter, 'DejaVu Sans', sans-serif", fontWeight: 700, fontSize: 32, color: "rgba(255,248,230,0.95)", marginTop: 18, textShadow: "0 2px 8px rgba(0,0,0,0.75)" }}>Sahih al-Bukhari 6408</div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

/** Cover (owner 2026-12-14, like the 340k video): a real film frame. The rangrez's face in front, the ring of men
 * blurred behind him, the gold Hadith card above with the Arabic, and one line of hook. */
const COVER_F = () => HESIT()[0] + 10;
/** He stands at the edge of the ring and looks back at us; behind him the men sit in dhikr round the coin. */
export const coverScene = (d = 2.6, side = 0.0, up = 0.15, aim = 0.3, fov = 34): { f: number; shot: Shot; cast: Act[] } => {
  const f = COVER_F();
  const dirR = nrm(sub(C, EDGE));
  const sd: V3 = [-dirR[2], 0, dirR[0]];
  const cam = add(EDGE, add(scl(dirR, -d), add(scl(sd, side), [0, 0, 0])));
  const me = P("rangrez", EDGE, yawTo(EDGE, cam), { arms: "down", brow: 0.75, mouth: "o", open: 0.35, wide: 0.6, lookY: 0.1, blink: 0 });
  const h = HEAD(me, HGT.rangrez);
  const shot: Shot = { pos: [cam[0], h[1] + up, cam[2]], at: add(h, add(scl(sd, side * 0.3), [0, aim, 0])), fov };
  return { f, shot, cast: [me, ...ring(f)] };
};
const FilmCover: React.FC<{ lang: Lang }> = ({ lang }) => {
  useAmiriQuran();
  const { f, shot, cast } = coverScene(2.9, 0.8, 1.0, -0.2, 38);
  const c = CARDS()[0];
  return (
    <AbsoluteFill style={{ background: "#1a1006" }}>
      <World3D w={W} h={HH}>
        <World f={f} ov={shot} focusRange={1.1} />
      </World3D>
      <Cut f={f} ov={shot} cast={cast} soft={RING_IDS.filter(Boolean)} noCoin />
      <AbsoluteFill style={{ background: "linear-gradient(rgba(20,10,2,0.7) 0%, rgba(20,10,2,0) 22%, rgba(20,10,2,0) 52%, rgba(20,10,2,0.78) 100%)" }} />
      <AbsoluteFill style={{ alignItems: "center", paddingTop: 90 }}>
        <div style={{ ...textStyle(108), maxWidth: 1000, lineHeight: 1.05 }}>{tr(lang, { ur: "Sirf sikke ke liye aaya tha…", en: "He only came for a coin…" })}</div>
      </AbsoluteFill>
      <div style={{ position: "absolute", left: 50, right: 50, top: 1190, height: 520, borderRadius: 34, background: "#d8a032", padding: 16, boxShadow: "0 30px 60px rgba(0,0,0,0.55), 0 0 90px rgba(255,200,120,0.45)" }}>
        <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: 22, background: "radial-gradient(circle at 50% 50%, #fffaf0 0%, #fbefd4 70%, #f3dfb6 100%)" }}>
          <div style={{ position: "absolute", inset: 24, borderRadius: 14, border: "4px solid #d8a032" }} />
          <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 0 }}>
            {c.arabic.map((x, i) => (
              <div key={i} style={{ fontFamily: "AmiriQuran, serif", fontSize: 82, lineHeight: 1.55, direction: "rtl", color: "#8a5206", textShadow: "0 2px 0 #fff6dc, 0 0 18px rgba(255,190,90,0.5)" }}>{x}</div>
            ))}
            <div style={{ fontFamily: "Inter, 'DejaVu Sans', sans-serif", fontWeight: 800, fontSize: 30, color: "#a87420", letterSpacing: 1, marginTop: 34 }}>Sahih al-Bukhari 6408</div>
          </div>
        </div>
      </div>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-end", paddingBottom: 70 }}>
        <div style={{ ...textStyle(64), color: "#fff2c8", maxWidth: 980 }}>{tr(lang, { ur: "…aur Allah ne kya farmaya?", en: "…and what did Allah say?" })}</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (real CC0 recordings)
const sx = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const SFX: () => FilmVisuals["sfx"] = () => [
  sx("city-street.mp3", 0, 0.26, GATE_F() + 6),
  sx("crowd-murmur.mp3", 0, 0.12, GATE_F() + 6),
  sx("coins.mp3", DROP, 0.45),
  sx("footsteps-stone.mp3", 4, 0.3, LUNGE()),
  sx("wood-knock.mp3", LUNGE(), 0.25),
  sx("pebbles.mp3", ROLL0(), 0.18, GATE_F()),
  sx("footsteps-stone.mp3", ROLL0() + 8, 0.3, GATE_F()),
  sx("children-play.mp3", ROLL0() + 20, 0.1, GATE_F()),
  sx("birds.mp3", GATE_F() + 4, 0.16, B("s3-ghair") + 300),
  sx("breeze.mp3", GATE_F() + 4, 0.14, A("s3-ghair")),
  sx("coins.mp3", SETTLE() - 10, 0.22),
  sx("whisper.mp3", A("s2-majlis") + 10, 0.07, LN("s2-majlis", 2)),
  sx("cloth.mp3", SIT()[0], 0.3),
  sx("magic-shimmer.mp3", LN("s2-majlis", 2) - 4, 0.12),
  sx("breeze.mp3", LN("s2-majlis", 3), 0.22, LN("s3-ghair", 1)),
  sx("coins.mp3", PICK(), 0.18),
  sx("city-street.mp3", LN("s3-ghair", 3), 0.08, B("s3-ghair") + 300),
];

// ------------------------------------------------------------------ frame check info
const inspect = (f: number): FrameInfo | null => {
  const { def, shot } = shotAt(f);
  if (cardAt(f) || dhikrAt(f)) return null;
  const acts = def.cast(f);
  return {
    closeUp: (shot.fov ?? 42) < 39,
    shot: { pos: shot.pos, at: shot.at, fov: shot.fov },
    actors: acts.map((a) => ({ key: a.id, at: a.at, h: (HGT[a.id] ?? 1.7) * (a.pose.sit ? headY(a.pose) / GOL_HEAD_Y : 1), face: fwd(a.yaw) })),
  };
};

// ------------------------------------------------------------------ scenes
const scene = (id: Sid): SceneVisual => ({
  nominal: [A(id), B(id)],
  beats: [0, 1, 2, 3].map((i) => L[`${id}#${i}`]).filter((x): x is number => x !== undefined),
  world: (f) => <World f={f} />,
  render: (f) => <Picture f={f} />,
});

export const raahChaltaAadmiVisuals: FilmVisuals = {
  scenes: Object.fromEntries(SIDS.map((id) => [id, scene(id)])),
  sfx: SFX(),
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
  inspect: (f) => inspect(f),
  thumbnails: [FilmCover],
  noCaptions: (f) => !!cardAt(f) || !!dhikrAt(f),
};

// ------------------------------------------------------------------ turnaround sheet (docs/turnarounds/raah-chalta-aadmi-1.jpg)
export const RaahChaltaSheet: React.FC = () => {
  const views: GolPose[] = [
    { view: "front", arms: "down", mouth: "flat" },
    { view: "3q", arms: "reach", mouth: "o", open: 0.6 },
    { view: "side", arms: "reach", lean: 30, walk: 1, amp: 1.6, mouth: "grit" },
    { view: "3q", sit: 1, arms: "lap", mouth: "smile" },
  ];
  const ids = ["buzurg", "hammal", "jawan", "baap", "beta", "dukandar"];
  return (
    <AbsoluteFill style={{ background: "linear-gradient(#fbe8c4, #e8c890)" }}>
      <svg width={1920} height={1080}>
        {views.map((p, c) => <GolSir key={c} x={200 + c * 300} y={520} s={78} look={LK.rangrez} pose={p} />)}
        {ids.map((id, c) => (
          <GolSir key={id} x={180 + c * 300} y={1040} s={78 * (HGT[id] / 1.74)} look={LK[id]} pose={{ view: "3q", sit: 1, arms: c % 2 ? "dua" : "tasbeeh", beads: c, mouth: "o", open: 0.2, blink: 0.45 }} />
        ))}
      </svg>
    </AbsoluteFill>
  );
};
