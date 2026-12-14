// Main Bimaar Tha (main-bimaar-tha): Sahih Muslim 2569 (Hadith Qudsi), told around one declined phone call.
// Hybrid 3D, the channel's first film set in our own time (Bimaar3D): his flat at night, the Day as an endless
// pale-gold mist (tasawwur, nobody else), the Nani's hospital room, a city night street with a dhaba (AajStreet).
// 2D cut-outs stand in it (Puppets3D: the view follows the camera); faces in close-up with MusafirFront.
// Islamic rules: nothing depicts Allah (no light, symbol or voice); His words are told by the narrator over the man
// who is addressed, never laid over the sick Nani; the man answers in his own voice (aadmi, words of the Hadith).
// Nominal frames = the Urdu voice (MainBimaarThaClock.ts) + Whisper word times (films/main-bimaar-tha/words-ur.json).

import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type * as THREE from "three";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type FrameInfo, type SceneCtx, type SceneVisual } from "../film/types";
import { useAmiriQuran } from "../film/Tilawat";
import { HighCtrThumb } from "../film/HighCtrThumb";
import { blink, VH, VW } from "../kit";
import { DustMotes } from "../library/Courtyard";
import type { Look, MusafirPose } from "../Musafir";
import { MusafirFront, type FrontPose } from "../FrontFace";
import { makeFace } from "../faces";
import { Puppets3D, type Puppet3DActor } from "../library/Puppet3D";
import { Blob, CameraRig, moveShot, PostFX, project, shotCamera, World3D, type Shot, type V3 } from "../../three-d/library/World3D";
import { NightSky } from "../../three-d/library/NightTown";
import { AajStreet, Bike3D } from "../../three-d/library/Aaj3D";
import {
  BED,
  CHAIR_AT,
  DHABA_X,
  DHABA_Z,
  DhabaFront,
  FlatRoom,
  HospitalRoom,
  MistPlain,
  PassingCar,
  Phone3D,
  PHONE_AT,
  PHONE_L,
  PHONE_W,
  phoneJitter,
} from "../../three-d/library/Bimaar3D";
import { HadithCard, type CardDef } from "./EkDubki";
import { L, R } from "./MainBimaarThaClock";
import WORDS from "../../../films/main-bimaar-tha/words-ur.json";

type Sid = keyof typeof R;
const SIDS = Object.keys(R) as Sid[];
const A = (id: Sid) => R[id][0];
const B = (id: Sid) => R[id][1];
const LN = (id: Sid, i: number, d = 0) => (L[`${id}#${i}`] ?? A(id)) + d;
const ck = (f: number, a: number, b: number) => Math.max(0, Math.min(1, (f - a) / Math.max(1, b - a)));
const io = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const sn = (f: number, p: number, ph = 0) => Math.sin(f / p + ph);
const inR = (f: number, r: readonly [number, number]) => f >= r[0] && f < r[1];
const sh = (pos: V3, at: V3, fov = 42): Shot => ({ pos, at, fov });

// ------------------------------------------------------------------ word frames (Urdu voice, Whisper)
const WD = WORDS as unknown as Record<string, [string, number][]>;
const wd = (id: Sid, i: number, k: number) => {
  const ws = WD[`${id}#${i}`];
  if (!ws || !ws.length) return LN(id, i);
  return LN(id, i) + Math.round(ws[Math.min(k, ws.length - 1)][1] * 30);
};
const W = {
  ae: wd("s1-hook", 0, 8),
  bimaar1: wd("s1-hook", 0, 13),
  tum1: wd("s1-hook", 0, 15),
  kaise: wd("s2-hairat", 0, 5),
  aap2: wd("s2-hairat", 0, 8),
  kya: wd("s3-replay", 0, 2),
  tha3: wd("s3-replay", 0, 6),
  aur3: wd("s3-replay", 0, 12),
  mujhe: wd("s4-raaz", 0, 6),
  paate: wd("s4-raaz", 0, 9),
  bhooke: wd("s5-khana-paani", 0, 2),
  pyaase: wd("s5-khana-paani", 0, 4),
  aakhiri: wd("s6-end", 0, 2),
  bimaar6: wd("s6-end", 0, 5),
};

// ------------------------------------------------------------------ people (new faces, LOOKS-LOG 2026-12-14)
/** Young man of today (mid-20s): slate kurta, bare head, black hair, short trimmed beard. */
const AADMI: Partial<Look> = { ...makeFace(7201, { age: 0.3 }), headwear: "none", hair: 1, beardLength: 0.32, beardStyle: "short", moustache: "thin", robe: "#3a4658", robeShade: "#2b3546", sash: "#2b3546", height: 1.0, build: 0.97 };
/** His Nani: pale blue hospital gown, white dupatta, deep wrinkles. */
const NANI: Partial<Look> = { ...makeFace(7202, { woman: true, age: 0.95 }), headwear: "scarf", turban: "#f0ece4", turbanShade: "#d4cec0", robe: "#86aebf", robeShade: "#6d93a5", sash: "#86aebf", height: 0.9, build: 0.9 };
/** A thin boy (~10) in a faded red shirt at the dhaba's food case. */
const BOY: Partial<Look> = { ...makeFace(7203, { age: 0.05, beard: false }), cheeks: undefined, skin: "#a8724c", skinShade: "#8c5c3c", headwear: "none", hair: 1, robe: "#b24a3c", robeShade: "#8e392e", sash: "#5a3a2a", build: 0.82 };
/** A tired labourer, cement-dusted khaki, towel on the shoulder. */
const MAZDOOR: Partial<Look> = { ...makeFace(7204, { age: 0.6 }), headwear: "none", hair: 0.7, robe: "#8c8068", robeShade: "#6f6552", sash: "#4e4434", shoulderCloth: "#d8cdb4", build: 0.88 };
/** The dhaba cook: white vest-kurta, white cap. */
export const MAIN_BIMAAR_LOOKS = { AADMI, NANI, BOY, MAZDOOR };

// ------------------------------------------------------------------ shots (a new picture every 3-5 s, dissolves)
type Place = "flat" | "mist" | "ward" | "city";
type Seg = { id: string; a: number; b: number; place: Place; kind: "w" | "cu" | "card"; s0: Shot; s1: Shot; hold?: [number, number]; mid?: Shot; midAt?: number };
const PHONE0 = sh([0.39, 0.97, -1.12], [0.36, 0.44, -1.34], 36);
const PHONE1 = sh([0.385, 0.85, -1.17], [0.36, 0.44, -1.34], 34);
const J0 = B("s6-end");
const SEGS: Seg[] = [
  // s1: the phone rings on the table, the name blurred; his thumb declines and scrolls on
  { id: "A", a: 0, b: 64, place: "flat", kind: "w", s0: PHONE0, s1: PHONE1 },
  // his face in the blue light of the screen; the screen dies to black
  { id: "B", a: 64, b: W.ae, place: "flat", kind: "cu", s0: sh([0.7, 1.05, 0.4], [0.2, 0.95, -3.0], 52), s1: sh([0.6, 1.05, 0.3], [0.2, 0.95, -3.0], 52) },
  // the Day: straight down on one tiny man in endless mist, craning down to a low angle as he answers
  { id: "C", a: W.ae, b: A("s2-hairat") + 36, place: "mist", kind: "w", s0: sh([0.02, 9.5, 0.55], [0, 0, 0], 40), mid: sh([1.4, 0.95, 3.7], [0, 1.35, 0], 40), midAt: 0.45, s1: sh([1.1, 0.62, 3.0], [0, 1.45, 0], 38) },
  // his plea, close
  { id: "D", a: A("s2-hairat") + 36, b: B("s2-hairat"), place: "mist", kind: "cu", s0: sh([1.0, 1.3, 3.0], [0, 1.5, -20], 50), s1: sh([0.9, 1.3, 3.0], [0, 1.5, -20], 50) },
  // s3: the other end of the same call: the Nani in her hospital bed, phone at her ear, the empty chair
  { id: "E", a: A("s3-replay"), b: W.tha3, place: "ward", kind: "w", s0: sh([1.7, 1.5, 0.2], [0.3, 1.0, -2.4], 46), s1: sh([1.55, 1.38, -0.5], [0.38, 1.02, -2.5], 40) },
  { id: "F", a: W.tha3, b: W.aur3 - 15, place: "ward", kind: "cu", s0: sh([1.2, 1.2, -1.0], [0.4, 1.1, -3.2], 50), s1: sh([1.15, 1.2, -1.05], [0.4, 1.1, -3.2], 50) },
  // over the empty visitor's chair, the camera turns from her to the door: someone's shadow passes, nobody comes
  { id: "G", a: W.aur3 - 15, b: B("s3-replay"), place: "ward", kind: "w", s0: sh([-1.8, 1.0, 0.7], [-0.1, 0.68, -2.36], 42), s1: sh([-1.65, 1.05, 0.8], [3.0, 1.25, 0.35], 42), hold: [0.35, 0.62] },
  // s4: the gold Arabic card, then his face breaks in the mist
  { id: "CARD", a: A("s4-raaz"), b: W.paate + 11, place: "mist", kind: "card", s0: sh([1.0, 1.3, 3.0], [0, 1.5, -20], 50), s1: sh([1.0, 1.3, 3.0], [0, 1.5, -20], 50) },
  { id: "T", a: W.paate + 11, b: W.bhooke, place: "mist", kind: "cu", s0: sh([-1.0, 1.4, 3.0], [0, 1.6, -20], 50), s1: sh([-0.9, 1.4, 3.0], [0, 1.6, -20], 50) },
  // s5: one move along a night street: a hungry boy at a dhaba's food case, a labourer with an empty bottle
  { id: "K", a: W.bhooke, b: B("s5-khana-paani"), place: "city", kind: "w", s0: sh([5.45, 1.2, -2.3], [5.95, 1.0, -6.4], 42), s1: sh([5.25, 1.1, -3.6], [4.3, 0.7, -9.0], 38), hold: [0.22, 0.45] },
  // s6: match cut on the same phone, same framing: now it reads "Nani", and his thumb takes the call
  { id: "H", a: A("s6-end"), b: W.bimaar6 - 13, place: "flat", kind: "w", s0: PHONE0, s1: PHONE1 },
  { id: "I", a: W.bimaar6 - 13, b: J0, place: "flat", kind: "cu", s0: sh([0.7, 1.2, 0.9], [-0.6, 1.15, -3.0], 50), s1: sh([0.6, 1.2, 0.8], [-0.6, 1.15, -3.0], 50) },
  // end + platform ending: he takes his keys and opens the door into the warm light
  { id: "J", a: J0, b: J0 + 150, place: "flat", kind: "w", s0: sh([1.9, 1.5, 2.3], [-0.9, 1.62, -0.3], 48), s1: sh([1.2, 1.45, 1.7], [-3.0, 1.7, 0.75], 44), hold: [0, 0.35] },
];
const segAt = (f: number): Seg => SEGS.find((s) => f >= s.a && f < s.b) ?? (f < 0 ? SEGS[0] : SEGS[SEGS.length - 1]);
const shotAt = (f: number): Shot => {
  const s = segAt(f);
  const [h0, h1] = s.hold ?? [0, 1];
  const fm = s.a + (s.midAt ?? 0.5) * (s.b - s.a);
  const m0 = s.mid
    ? f < fm
      ? moveShot(f, s.a, fm, s.s0, s.mid)
      : moveShot(Math.min(f, s.b), fm, s.b, s.mid, s.s1)
    : moveShot(Math.min(f, s.b), s.a + h0 * (s.b - s.a), s.a + h1 * (s.b - s.a), s.s0, s.s1);
  // J: the camera follows him (a short lag, like an operator) from the table to the key hook and out of the door
  const pj = s.id === "J" ? aadmiJ(Math.max(s.a, f - 2)).at : null;
  const m: Shot = pj ? { ...m0, at: [pj[0] * 0.9 + m0.at[0] * 0.1, 1.6, pj[2] * 0.9 + m0.at[2] * 0.1] } : m0;
  // breathing handheld drift (stronger in the room, almost none on the macro)
  const k = s.id === "A" || s.id === "H" ? 0.004 : s.place === "mist" ? 0.02 : 0.012;
  return { ...m, pos: [m.pos[0] + sn(f, 29) * k, m.pos[1] + sn(f, 37) * k * 0.8, m.pos[2] + sn(f, 43) * k * 0.7] };
};
/** Cuts that get a soft dip (the mist crane flows straight from the phone's black, see Picture). */
const CUTS = SEGS.map((s) => s.a).filter((a) => a > 0 && a !== W.ae);
const focusAt = (f: number): [V3, number] => {
  const s = segAt(f);
  if (s.kind !== "w") return [[0, 0, -60], 2];
  if (s.id === "C" && f < s.a + 80) return [[0, 0, 0], 60];
  const sh0 = shotAt(f);
  const d: V3 = [sh0.at[0] - sh0.pos[0], sh0.at[1] - sh0.pos[1], sh0.at[2] - sh0.pos[2]];
  const n = Math.hypot(...d);
  const want = s.id === "A" || s.id === "H" ? 0.5 : s.id === "G" ? 2.4 + 2.2 * ck(f, s.a + 0.35 * (s.b - s.a), s.a + 0.62 * (s.b - s.a)) : s.id === "K" ? 2.9 + 1.8 * ck(f, s.a + 0.22 * (s.b - s.a), s.a + 0.45 * (s.b - s.a)) : 3.0;
  const kk = Math.min(want, n) / n;
  return [[sh0.pos[0] + d[0] * kk, sh0.pos[1] + d[1] * kk, sh0.pos[2] + d[2] * kk], s.id === "A" || s.id === "H" ? 0.35 : 2.4];
};

// ------------------------------------------------------------------ the phone (s1 + s6) and its screen
type PhoneMode = "ring" | "declined" | "feed" | "talk";
const RING2: [number, number] = [A("s6-end"), A("s6-end") + 34]; // the second ring, until his thumb takes it
const phoneAt = (f: number) => {
  if (f < A("s6-end")) {
    if (f < 40) return { mode: "ring" as PhoneMode, nani: false, glow: 0.8, buzz: 1, color: "#8a9cff" };
    if (f < 52) return { mode: "declined" as PhoneMode, nani: false, glow: 0.45, buzz: 0, color: "#ff9a9a" };
    return { mode: "feed" as PhoneMode, nani: false, glow: 0.9, buzz: 0, color: "#9ab8ff" };
  }
  if (f < RING2[1]) return { mode: "ring" as PhoneMode, nani: true, glow: 0.9, buzz: 1, color: "#ffd2a0" };
  return { mode: "talk" as PhoneMode, nani: true, glow: 0.8, buzz: 0, color: "#a8ffc8" };
};
const PHONE_YAW = 0.22;
const UW = 300;
const UH = 640;
/** SVG matrix that maps the phone screen's UI space (0..UW, 0..UH) onto its projected rectangle. */
const screenMatrix = (cam: THREE.PerspectiveCamera, f: number, buzz: number) => {
  const { dx, dyaw } = phoneJitter(f / 30, buzz);
  const yaw = PHONE_YAW + dyaw;
  const hw = (PHONE_W - 0.004) / 2;
  const hl = (PHONE_L - 0.006) / 2;
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const pt = (lx: number, lz: number): V3 => [PHONE_AT[0] + dx + lx * c + lz * s, PHONE_AT[1] + 0.0093, PHONE_AT[2] - lx * s + lz * c];
  const p0 = project(cam, pt(-hw, -hl), VW, VH);
  const p1 = project(cam, pt(hw, -hl), VW, VH);
  const p3 = project(cam, pt(-hw, hl), VW, VH);
  return `matrix(${(p1.x - p0.x) / UW} ${(p1.y - p0.y) / UW} ${(p3.x - p0.x) / UH} ${(p3.y - p0.y) / UH} ${p0.x} ${p0.y})`;
};
const Handset: React.FC<{ down?: boolean }> = ({ down }) => (
  <path
    d="M -16 -6 Q -18 -16 -10 -18 L -4 -12 Q -6 -6 -2 -2 L 2 2 Q 6 6 12 4 L 18 10 Q 16 18 6 16 Q -10 12 -16 -6 Z"
    fill="#ffffff"
    transform={down ? "rotate(135)" : "rotate(0)"}
  />
);
/** The Nani's photo in a round frame (the same face as in the film). */
const NaniAvatar: React.FC<{ cx: number; cy: number; r: number; id: string }> = ({ cx, cy, r, id }) => (
  <g>
    <defs>
      <clipPath id={`av-${id}`}>
        <circle cx={cx} cy={cy} r={r} />
      </clipPath>
    </defs>
    <circle cx={cx} cy={cy} r={r} fill="#d8c4a4" />
    <g clipPath={`url(#av-${id})`}>
      <MusafirFront x={cx} y={cy + 330 * (r / 120)} s={r / 120} look={NANI} pose={{ t: 1, eyeOpen: 1, mouth: "smile", brow: 0.4, lookX: 0, lookY: 0, tilt: -3, turn: 0.1 }} light="l" />
    </g>
    <circle cx={cx} cy={cy} r={r} fill="none" stroke="#ffffff" strokeWidth={4} opacity={0.8} />
  </g>
);
const PhoneUI: React.FC<{ f: number; mode: PhoneMode; nani: boolean }> = ({ f, mode, nani }) => {
  const ring = mode === "ring";
  return (
    <g>
      <defs>
        <linearGradient id="ph-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={nani ? "#3a2a1e" : "#1a2244"} />
          <stop offset="1" stopColor={nani ? "#6a4428" : "#3a2452"} />
        </linearGradient>
        <filter id="ph-hide" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation={9} />
        </filter>
        <clipPath id="ph-clip">
          <rect width={UW} height={UH} rx={26} />
        </clipPath>
      </defs>
      <g clipPath="url(#ph-clip)">
        {mode === "feed" ? (
          <>
            <rect width={UW} height={UH} fill="#0e0e12" />
            {[0, 1, 2].map((i) => {
              const y = 40 + i * 420 - ((f - 52) * 9) % 420;
              return (
                <g key={i} transform={`translate(0 ${y})`}>
                  <rect x={10} y={0} width={280} height={390} rx={16} fill={["#e0457a", "#3a8ad8", "#f0a030"][i % 3]} />
                  <circle cx={150} cy={170} r={44} fill="#ffffff" opacity={0.85} />
                  <path d="M 138 148 L 172 170 L 138 192 Z" fill={["#e0457a", "#3a8ad8", "#f0a030"][i % 3]} />
                  <path d="M 250 300 q -14 -16 -26 0 q -12 14 26 34 q 38 -20 26 -34 q -12 -16 -26 0 Z" fill="#ffffff" transform="translate(-4 0)" />
                </g>
              );
            })}
          </>
        ) : (
          <>
            <rect width={UW} height={UH} fill="url(#ph-bg)" />
            <text x={UW / 2} y={96} textAnchor="middle" fontFamily="'DejaVu Sans', sans-serif" fontSize={22} fill="#d8deff" opacity={0.85}>
              {mode === "talk" ? "On call" : mode === "declined" ? "" : "Incoming call"}
            </text>
            {ring &&
              [0, 1, 2].map((i) => {
                const k = ((f * 1.4 + i * 14) % 42) / 42;
                return <circle key={i} cx={UW / 2} cy={230} r={70 + k * 60} fill="none" stroke="#ffffff" strokeWidth={4} opacity={0.5 * (1 - k)} />;
              })}
            <g filter={nani ? undefined : "url(#ph-hide)"}>
              <NaniAvatar cx={UW / 2} cy={230} r={66} id={nani ? "on" : "off"} />
              <text x={UW / 2} y={352} textAnchor="middle" fontFamily="'DejaVu Sans', sans-serif" fontWeight={800} fontSize={46} fill="#ffffff">
                Nani
              </text>
              <path d="M 0 -6 q -8 -10 -16 0 q -8 10 16 22 q 24 -12 16 -22 q -8 -10 -16 0 Z" fill="#ff4a5a" transform={`translate(${UW / 2 + 74} 338)`} />
            </g>
            {mode === "declined" && (
              <text x={UW / 2} y={420} textAnchor="middle" fontFamily="'DejaVu Sans', sans-serif" fontWeight={800} fontSize={30} fill="#ff6a6a">
                Call declined
              </text>
            )}
            {mode === "talk" && (
              <text x={UW / 2} y={410} textAnchor="middle" fontFamily="'DejaVu Sans', sans-serif" fontWeight={700} fontSize={28} fill="#7dffa8">
                {`00:0${Math.min(9, Math.floor((f - RING2[1]) / 30) + 1)}`}
              </text>
            )}
            {mode !== "talk" ? (
              <>
                <g transform={`translate(70 545) scale(${mode === "declined" ? 1.15 : 1})`}>
                  <circle r={40} fill="#e8323a" />
                  <Handset down />
                </g>
                <g transform={`translate(230 545) scale(${ring ? 1 + 0.06 * Math.sin(f / 3) : 1})`} opacity={mode === "declined" ? 0.3 : 1}>
                  <circle r={40} fill="#2ac05a" />
                  <Handset />
                </g>
              </>
            ) : (
              <g transform="translate(150 545)">
                <circle r={40} fill="#e8323a" />
                <Handset down />
              </g>
            )}
          </>
        )}
      </g>
      <rect width={UW} height={UH} rx={26} fill="none" stroke="#000" strokeWidth={6} opacity={0.6} />
    </g>
  );
};
/** His thumb (UI space): to the red button in s1, to the green one in s6; in s1 it then scrolls the feed. */
const Thumb: React.FC<{ f: number; skin: string }> = ({ f, skin }) => {
  let x = 0;
  let y = 0;
  let o = 0;
  let press = 0;
  if (f < A("s6-end")) {
    if (f < 44) {
      const k = io(ck(f, 22, 38));
      x = 30 + 40 * k;
      y = 820 - 270 * k;
    } else if (f < 50) {
      const k = ck(f, 44, 50);
      x = 70 + 80 * k;
      y = 550 + 10 * k;
    } else {
      x = 150;
      y = 560 - 260 * io(ck(f, 50, 62));
    }
    o = f >= 20 && f < 64 ? 1 : 0;
    press = f >= 38 && f < 44 ? 1 : 0;
  } else {
    const k = io(ck(f, RING2[0] + 12, RING2[1] - 4));
    x = 270 - 40 * k;
    y = 820 - 275 * k;
    o = f >= RING2[0] + 10 && f < RING2[1] + 12 ? 1 - ck(f, RING2[1] + 2, RING2[1] + 12) : 0;
    press = f >= RING2[1] - 4 && f < RING2[1] + 2 ? 1 : 0;
  }
  if (o <= 0) return null;
  return (
    <g transform={`translate(${x} ${y}) rotate(-14) scale(${1 - press * 0.06})`} opacity={o}>
      <ellipse cx={8} cy={110} rx={58} ry={120} fill={skin} opacity={0.35} />
      <path d="M -44 260 L -46 40 Q -46 -28 0 -30 Q 46 -28 46 40 L 48 260 Z" fill={skin} />
      <path d="M -26 -6 Q -26 -22 0 -22 Q 26 -22 26 -6 L 24 26 Q 0 34 -24 26 Z" fill="#f0c8b0" opacity={0.85} />
      <path d="M -46 120 Q 0 132 46 120" stroke="#000" strokeOpacity={0.15} strokeWidth={4} fill="none" />
    </g>
  );
};

// ------------------------------------------------------------------ actors
type Actor = Puppet3DActor & { sit?: boolean };
const ACT = (f: number, p: Partial<MusafirPose>, seed: number): Partial<MusafirPose> => ({ time: f / 30, eyeOpen: blink(f, seed), ...p });
/** The Nani sits up in bed (drawn as a front bust, NaniBust); this point is for the frame check. */
const NANI_AT: V3 = [BED.x, BED.top, BED.hip - 0.12];
const NANI_HEAD: V3 = [BED.x, 1.3, BED.hip - 0.12];
// the boy in front of the lit food case; the labourer on the kerb further up the footpath (revealed by the pan)
const BOY_AT: V3 = [5.55, 0.16, DHABA_Z + 1.35];
const MAZDOOR_AT: V3 = [4.35, 0.16, -8.0];
/** J: he walks from the table to the key hook, takes the keys, opens the door and goes. */
const J = { keys: J0 + 26, door: [J0 + 34, J0 + 50] as [number, number], out: J0 + 52 };
const PJ: V3[] = [
  [-1.7, 0, 0.45],
  [-2.5, 0, 1.38],
  [-2.62, 0, 0.74],
  [-3.6, 0, 0.74],
];
const aadmiJ = (f: number): { at: V3; face: V3; walk: number } => {
  const lerp = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, 0, a[2] + (b[2] - a[2]) * k];
  if (f < J.keys) return { at: lerp(PJ[0], PJ[1], io(ck(f, J0, J.keys))), face: [-0.67, 0, 0.74], walk: 1 };
  if (f < J.door[0]) return { at: lerp(PJ[1], PJ[2], ck(f, J.keys + 4, J.door[0])), face: f < J.keys + 6 ? [-1, 0, 0.1] : [-0.2, 0, -1], walk: f < J.keys + 4 ? 0 : 0.6 };
  if (f < J.out) return { at: PJ[2], face: [-1, 0, 0], walk: 0 };
  return { at: lerp(PJ[2], PJ[3], ck(f, J.out, J.out + 60)), face: [-1, 0, 0], walk: 1 };
};

const actorsAt = (f: number, ctx: SceneCtx): Actor[] => {
  const s = segAt(f);
  if (s.kind !== "w") return [];
  const out: Actor[] = [];
  const aT = ctx.talk("aadmi");
  if (s.place === "mist") {
    // he stands alone; at "main bimaar tha" he looks up and around for the voice; then his hands open
    const look = ck(f, W.bimaar1 - 6, W.bimaar1 + 20);
    const turn = 0.55 * Math.sin((f - W.bimaar1) / 34) * look;
    const plea = ck(f, A("s2-hairat") - 4, A("s2-hairat") + 16);
    out.push({
      key: "aadmi",
      at: [0, 0, 0],
      face: [Math.sin(turn), 0, Math.cos(turn)],
      h: 1.74,
      look: AADMI,
      hero: true,
      pose: ACT(f, { lean: 2 - 4 * plea, headTilt: -16 * look - 6 * plea, brow: -0.6 * look - 0.3 * plea, mouth: aT > 0.05 ? "open" : look > 0.5 ? "sad" : "neutral", talk: aT, armF: [8 + 70 * plea + sn(f, 23) * 3, 12 + 30 * plea], armB: [-6 + 64 * plea, 10 + 30 * plea], look: 0.2 * Math.sin(f / 20) }, 3),
    });
  }
  if (s.place === "ward") {
    // phone at her ear, waiting; the call is cut (kya) and the hand sinks to her lap; then she looks at the door
    const drop = ck(f, W.kya + 4, W.kya + 26);
    const toDoor = s.id === "G" ? 1 : 0;
    out.push({
      key: "nani",
      at: NANI_AT,
      face: toDoor ? [0.75, 0, 0.66] : [0.2, 0, 1],
      h: 1.1,
      sit: true,
      look: NANI,
      pose: ACT(f, { kneel: 1, lean: -16, headTilt: toDoor ? -4 : 6 + 8 * drop, brow: -0.4 - 0.4 * drop, mouth: drop > 0.5 ? "sad" : "neutral", armF: s.id === "E" ? [30 - 10 * drop, 150 - 80 * drop] : [20, 70], armB: [14, 60], grip: true, look: toDoor ? 0.7 : 0 }, 9),
    });
  }
  if (s.place === "city") {
    const sway = sn(f, 21) * 2;
    out.push({ key: "boy", at: BOY_AT, face: [1, 0, -0.2], h: 1.22, look: BOY, pose: ACT(f, { lean: 4 + sway, headTilt: -8, brow: -0.6, mouth: "sad", armF: [12, 70], armB: [4, 14], look: 0.6 }, 17) });
    out.push({
      key: "mazdoor",
      at: MAZDOOR_AT,
      face: [-0.45, 0, 0.89],
      h: 1.7,
      sit: true,
      look: MAZDOOR,
      pose: ACT(f, { kneel: 1, lean: 10, headTilt: -14, brow: -0.7, mouth: "pant", sweat: 1, armF: [118 + 6 * Math.sin(f / 9), 18], armB: [20, 40], grip: true, look: -0.3 }, 23),
      holdF: <EmptyBottle f={f} />,
    });
  }
  if (s.id === "J") {
    const m = aadmiJ(f);
    out.push({ key: "aadmi", at: m.at, face: m.face, h: 1.74, look: AADMI, hero: true, pose: ACT(f, { walk: m.walk, step: f / 4.6, lean: 6, headTilt: 2, brow: 0.3, mouth: "neutral", armF: f >= J.keys - 6 && f < J.keys + 6 ? [120, 20] : f >= J.door[0] - 4 && f < J.door[1] ? [80, 10] : [12, 16], armB: [-8, 12], grip: f >= J.keys }, 3) });
  }
  return out;
};

/** The labourer's empty plastic bottle, turned up: not a drop. */
const EmptyBottle: React.FC<{ f: number }> = ({ f }) => (
  <g transform={`rotate(${160 + 8 * Math.sin(f / 9)})`}>
    <rect x={-13} y={-10} width={26} height={70} rx={9} fill="#d8eef8" opacity={0.55} stroke="#ffffff" strokeOpacity={0.7} strokeWidth={2} />
    <rect x={-7} y={-22} width={14} height={14} rx={3} fill="#2a6ad8" />
    <rect x={-12} y={14} width={24} height={16} fill="#f2ede0" opacity={0.9} />
    <rect x={-12} y={19} width={24} height={5} fill="#d83a3a" />
  </g>
);

// ------------------------------------------------------------------ 3D world
const World: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  const t = f / 30;
  const s = segAt(f);
  const shot = shotAt(f);
  const [focus, range] = focusAt(f);
  const actors = actorsAt(f, ctx);
  const blobs = actors.map((a) => <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.24} opacity={a.key === "nani" || a.at[1] > 0.3 ? 0 : 0.3} />);
  const fx = <PostFX focus={focus} range={range} bloom={0.75} saturation={0.2} contrast={0.14} brightness={0.03} />;
  if (s.place === "flat") {
    const ph = phoneAt(f);
    const late = f >= A("s6-end");
    return (
      <>
        <CameraRig shot={shot} />
        <FlatRoom t={t} lamp={late ? 1 : 0} door={s.id === "J" ? io(ck(f, J.door[0], J.door[1])) : 0} keys={s.id === "J" && f >= J.keys ? 0 : 1} city={late ? 0.7 : 1} />
        {(s.id === "A" || s.id === "H") && <Phone3D at={PHONE_AT} yaw={PHONE_YAW} glow={ph.glow} color={ph.color} buzz={ph.buzz} t={t} />}
        {blobs}
        {fx}
      </>
    );
  }
  if (s.place === "mist") {
    return (
      <>
        <fog attach="fog" args={["#e8c88e", 12, 70]} />
        <CameraRig shot={shot} />
        {/* seen from high up the drifting sheets would wash the plain white: thin them out */}
        <MistPlain t={t} sheets={Math.max(0.25, Math.min(1, 1 - ((shot.pos[1] - 1.5) / 8) * 0.75))} />
        {blobs}
        {fx}
      </>
    );
  }
  if (s.place === "ward") {
    return (
      <>
        <CameraRig shot={shot} />
        <HospitalRoom t={t} chair={s.id !== "G"} passer={s.id === "G" ? ck(f, s.b - 30, s.b - 2) : -1} />
        {blobs}
        {fx}
      </>
    );
  }
  // city night
  const carZ = -40 + ((f - W.bhooke) / 30) * 9;
  return (
    <>
      <fog attach="fog" args={["#141a30", 12, 90]} />
      <NightSky dawn={0} moon={[-60, 110, -240]} />
      <CameraRig shot={shot} />
      <hemisphereLight args={["#6a7aa8", "#1a1420", 0.35]} />
      <ambientLight intensity={0.18} color="#8a9ac8" />
      <AajStreet t={t} lamps={1} />
      <DhabaFront t={t} />
      <PassingCar x={-2.1} z={carZ} dir={1} color="#c8ccd4" />
      <PassingCar x={2.0} z={6 - ((f - W.bhooke) / 30) * 7} dir={-1} color="#8a2a2a" />
      <Bike3D at={[3.1, 0, -11]} yaw={0.15} color="#2a5ab0" />
      {blobs}
      {fx}
    </>
  );
};

// ------------------------------------------------------------------ 2D layer
const SideLight: React.FC<{ f: number; color: string; cx?: number; cy?: number; o?: number; id: string; r?: number }> = ({ f, color, cx = 0.05, cy = 0.6, o = 0.35, id, r = 0.9 }) => (
  <>
    <defs>
      <radialGradient id={`mb-${id}`} cx={cx} cy={cy} r={r}>
        <stop offset="0" stopColor={color} stopOpacity={o * (0.85 + 0.15 * sn(f, 2.3))} />
        <stop offset="1" stopColor={color} stopOpacity={0} />
      </radialGradient>
    </defs>
    <rect width={VW} height={VH} fill={`url(#mb-${id})`} style={{ mixBlendMode: "screen" }} />
  </>
);
/** A face in close-up over the blurred world; `extra` is drawn in the face's own coordinates (phone at the ear). */
const FaceCU: React.FC<{
  f: number;
  seg: Seg;
  look: Partial<Look>;
  p: Partial<FrontPose>;
  light?: "l" | "r";
  seed?: number;
  push?: number;
  dark?: number;
  y?: number;
  held?: React.ReactNode;
  extra?: React.ReactNode;
}> = ({ f, seg, look, p, light = "l", seed = 5, push = 0.2, dark = 0.4, y = 1560, held, extra }) => {
  const k = ck(f, seg.a, seg.b);
  const s = 1.7 + push * io(k);
  const x = VW / 2 + sn(f, 46) * 12;
  const yy = y + sn(f, 53) * 6;
  return (
    <>
      <rect width={VW} height={VH} fill="#0a0810" opacity={dark} />
      <g transform={`translate(${x} ${yy})`}>
        <MusafirFront x={0} y={0} s={s} look={look} pose={{ t: f / 30, eyeOpen: blink(f, seed), ...p }} light={light} held={held} />
      </g>
      {extra && <g transform={`translate(${x} ${yy}) scale(${s})`}>{extra}</g>}
    </>
  );
};
/** A phone held up to the right ear (screen right), with the hand and sleeve (MusafirFront local coordinates). */
const PhoneAtEar: React.FC<{ skin: string; sleeve: string; glow?: string }> = ({ skin, sleeve, glow }) => (
  <g>
    <path d="M 70 60 Q 120 -90 160 -210 L 205 -190 Q 175 -60 140 60 Z" fill={sleeve} />
    <g transform="translate(128 -300) rotate(-14)">
      <rect x={-24} y={-70} width={48} height={124} rx={10} fill="#16181e" />
      {glow && <rect x={-20} y={-66} width={40} height={116} rx={8} fill={glow} opacity={0.18} />}
    </g>
    <path d="M 118 -236 Q 106 -290 132 -312 Q 168 -318 182 -280 Q 196 -238 176 -206 Q 150 -196 128 -210 Z" fill={skin} />
    {[0, 1, 2].map((i) => (
      <path key={i} d={`M ${112 + i * 2} ${-300 + i * 22} q -14 4 -10 18 q 12 6 24 -2`} fill={skin} stroke="#000" strokeOpacity={0.12} strokeWidth={2} />
    ))}
  </g>
);
const PhoneBack: React.FC<{ glow?: string; o?: number }> = ({ glow = "#9ab8ff", o = 1 }) => (
  <g>
    {o > 0.02 && <ellipse cx={0} cy={-70} rx={120} ry={90} fill={glow} opacity={0.22 * o} />}
    <rect x={-42} y={-86} width={84} height={160} rx={14} fill="#1c1e26" stroke="#3a3e4a" strokeWidth={3} />
    <rect x={-30} y={-74} width={26} height={30} rx={8} fill="#2a2e38" />
    <circle cx={-17} cy={-66} r={6} fill="#0a0a0e" />
    <circle cx={-17} cy={-52} r={6} fill="#0a0a0e" />
  </g>
);

/** A 3D box drawn in 2D (for props that must be in front of a cut-out): the visible faces, shaded. */
const ProjBox: React.FC<{ cam: THREE.PerspectiveCamera; pos: V3; c: V3; s: V3; col: [string, string, string] }> = ({ cam, pos, c, s, col }) => {
  const [hx, hy, hz] = [s[0] / 2, s[1] / 2, s[2] / 2];
  const P = (x: number, y: number, z: number) => project(cam, [c[0] + x, c[1] + y, c[2] + z], VW, VH);
  const faces: { n: V3; pts: [number, number, number][]; tone: 0 | 1 | 2 }[] = [
    { n: [0, 1, 0], pts: [[-hx, hy, -hz], [hx, hy, -hz], [hx, hy, hz], [-hx, hy, hz]], tone: 0 },
    { n: [1, 0, 0], pts: [[hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz], [hx, -hy, hz]], tone: 1 },
    { n: [-1, 0, 0], pts: [[-hx, -hy, -hz], [-hx, hy, -hz], [-hx, hy, hz], [-hx, -hy, hz]], tone: 1 },
    { n: [0, 0, 1], pts: [[-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]], tone: 2 },
    { n: [0, 0, -1], pts: [[-hx, -hy, -hz], [hx, -hy, -hz], [hx, hy, -hz], [-hx, hy, -hz]], tone: 2 },
  ];
  return (
    <>
      {faces
        .filter(({ n, pts }) => {
          const fc = pts.reduce((a, p) => [a[0] + p[0] / 4, a[1] + p[1] / 4, a[2] + p[2] / 4], [0, 0, 0]);
          return n[0] * (pos[0] - c[0] - fc[0]) + n[1] * (pos[1] - c[1] - fc[1]) + n[2] * (pos[2] - c[2] - fc[2]) > 0;
        })
        .map(({ pts, tone }, i) => {
          const q = pts.map((p) => P(...p));
          if (q.some((p) => !p.inFront)) return null;
          return <path key={i} d={`M ${q.map((p) => `${p.x} ${p.y}`).join(" L ")} Z`} fill={col[tone]} stroke={col[2]} strokeWidth={1.5} strokeLinejoin="round" />;
        })}
    </>
  );
};

const Picture: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  const t = f / 30;
  const s = segAt(f);
  const shot = shotAt(f);
  const cam = shotCamera(shot, VW, VH);
  const aT = ctx.talk("aadmi");
  const actors = actorsAt(f, ctx);
  const tone = (p: { a: Actor }) => (s.place === "ward" ? "brightness(0.86) saturate(0.9)" : s.place === "city" ? (p.a.key === "boy" ? "brightness(1.0) sepia(0.15)" : "brightness(0.82) saturate(0.9)") : s.place === "flat" ? "brightness(0.95) sepia(0.12)" : "brightness(1.04) sepia(0.08)");
  const ph = phoneAt(f);
  return (
    <>
      <defs>
        <filter id="mb-blur" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation={16} />
        </filter>
      </defs>
      {/* the phone on the table: its screen drawn onto the 3D phone, his thumb over it */}
      {(s.id === "A" || s.id === "H") && (
        <g transform={screenMatrix(cam, f, ph.buzz)}>
          <PhoneUI f={f} mode={ph.mode} nani={ph.nani} />
          <Thumb f={f} skin={AADMI.skin ?? "#c08a5e"} />
        </g>
      )}
      {(s.id === "A" || s.id === "H") && <SideLight f={f} id="tbl" color={ph.color} cx={0.5} cy={0.55} r={0.5} o={0.18} />}
      {/* people standing in the 3D world */}
      {s.kind === "w" && s.place !== "city" && <Puppets3D shot={shot} actors={actors.filter((a) => a.key !== "nani")} heroMinPx={s.id === "C" ? 120 + 110 * ck(f, s.a + 40, s.b) : 230} filter={tone} />}
      {s.place === "city" && (
        <>
          <Puppets3D shot={shot} actors={actors} filter={tone} />
          <SideLight f={f} id="dh" color="#ffb050" cx={0.9} cy={0.45} o={0.22} />
        </>
      )}
      {/* the Nani's blanket over her legs, and in G the empty chair in front, out of focus */}
      {s.place === "ward" && s.kind === "w" && (
        <>
          <NaniBust f={f} cam={cam} seg={s} />
          <ProjBox cam={cam} pos={shot.pos} c={[BED.x, 0.71, (BED.hip - 0.04 + BED.foot + 0.03) / 2]} s={[0.98, 0.18, BED.foot + 0.03 - (BED.hip - 0.04)]} col={["#8ea6c2", "#6e86a2", "#566c86"]} />
          {s.id === "G" && (
            <g>
              <ProjBox cam={cam} pos={shot.pos} c={[CHAIR_AT[0], 0.45, CHAIR_AT[2]]} s={[0.44, 0.04, 0.46]} col={["#2a5aa0", "#1e4680", "#163664"]} />
              <ProjBox cam={cam} pos={shot.pos} c={[CHAIR_AT[0] - 0.21, 0.78, CHAIR_AT[2]]} s={[0.035, 0.36, 0.46]} col={["#2a5aa0", "#24508e", "#163664"]} />
              {[-1, 1].flatMap((a) => [-1, 1].map((b) => <ProjBox key={`${a}${b}`} cam={cam} pos={shot.pos} c={[CHAIR_AT[0] + a * 0.19, 0.22, CHAIR_AT[2] + b * 0.2]} s={[0.025, 0.44, 0.025]} col={["#b8bcc0", "#9a9ea2", "#7a7e82"]} />))}
            </g>
          )}
          <SideLight f={f} id="rd" color="#ffd8a0" cx={0.45} cy={0.25} o={0.16} />
        </>
      )}
      {s.id === "J" && <SideLight f={f} id="door" color="#ffc070" cx={0.1} cy={0.55} o={0.45 * io(ck(f, J.door[0], J.door[1]))} />}

      {/* close-ups */}
      {s.id === "B" && (
        <>
          <FaceCU
            f={f}
            seg={s}
            look={AADMI}
            dark={0.55}
            push={0.18}
            seed={3}
            held={<PhoneBack o={1 - ck(f, s.b - 20, s.b - 8)} />}
            p={{ hands: "hold", holdW: 70, handsUp: 0.9, brow: 0.1, eyeOpen: f > s.b - 18 ? blink(f, 3) : 0.78, lookY: 0.65, lookX: 0.1, mouth: "neutral", tilt: 5 + sn(f, 30) * 2, turn: 0.15 }}
          />
          <SideLight f={f} id="blue" color="#6a8cff" cx={0.5} cy={0.95} r={0.7} o={0.55 * (1 - ck(f, s.b - 20, s.b - 8)) * (0.9 + 0.1 * Math.sin(f / 2.1))} />
          {/* the screen dies: everything goes black just before the Day */}
          <rect width={VW} height={VH} fill="#000" opacity={ck(f, s.b - 16, s.b - 2)} />
        </>
      )}
      {s.id === "D" && (
        <>
          <FaceCU f={f} seg={s} look={AADMI} dark={0.12} push={0.22} seed={3} light="r" p={{ hands: "dua", handsUp: 0.75 + 0.1 * ck(f, s.a, s.a + 20), brow: -0.9, wide: 0.55, lookX: 0.25 * Math.sin(f / 24), lookY: -0.55, mouth: aT > 0.05 ? "open" : "sad", talk: aT, tilt: -4 + sn(f, 19) * 3, turn: 0.1 * Math.sin(f / 31) }} />
          <SideLight f={f} id="gold1" color="#ffe2a0" cx={0.9} cy={0.4} o={0.4} />
        </>
      )}
      {s.id === "F" && (
        <>
          <FaceCU
            f={f}
            seg={s}
            look={NANI}
            dark={0.42}
            push={0.25}
            seed={9}
            held={<PhoneBack glow="#ffd0d0" o={1 - ck(f, s.a + 14, s.a + 26)} />}
            p={{ hands: "hold", holdW: 60, handsUp: 0.55, brow: -0.7, lookX: interpolate(f, [s.a, s.a + 26, s.a + 40], [0, 0, 0.75], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }), lookY: interpolate(f, [s.a, s.a + 26, s.a + 40], [0.6, 0.6, -0.05], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }), mouth: "sad", tilt: 6, turn: 0.18 * ck(f, s.a + 26, s.a + 44), tear: ck(f, s.a + 30, s.b) * 0.8 }}
          />
          <SideLight f={f} id="lamp" color="#ffd0a0" cx={0.15} cy={0.3} o={0.3} />
        </>
      )}
      {s.id === "T" && (
        <>
          <FaceCU f={f} seg={s} look={AADMI} dark={0.1} push={0.45} seed={3} light="l" p={{ hands: "none", brow: -1, wide: 0.2, lookX: -0.1, lookY: 0.35, mouth: "sad", tilt: 7, turn: -0.12, tear: ck(f, s.a + 6, s.b - 6) }} />
          <SideLight f={f} id="gold2" color="#ffe2a0" cx={0.08} cy={0.4} o={0.42} />
        </>
      )}
      {s.id === "I" && (
        <>
          <FaceCU
            f={f}
            seg={s}
            look={AADMI}
            dark={0.3}
            push={0.15}
            seed={3}
            light="l"
            y={1600 - 50 * io(ck(f, s.a + 20, s.b))}
            extra={<PhoneAtEar skin={AADMI.skin ?? "#c08a5e"} sleeve={AADMI.robe ?? "#3a4658"} glow="#a8ffc8" />}
            p={{ hands: "none", brow: 0.35, lookX: -0.35, lookY: 0.15, mouth: "smile", tilt: -4 + 3 * Math.sin(f / 7) * ck(f, s.a + 10, s.a + 40), turn: -0.12, tear: 0.85 }}
          />
          <SideLight f={f} id="lamp2" color="#ffc890" cx={0.1} cy={0.45} o={0.42} />
        </>
      )}

      {/* air */}
      {s.place === "mist" && s.kind !== "card" && (
        <>
          <defs>
            <radialGradient id="mb-vig" cx={0.5} cy={0.45} r={0.75}>
              <stop offset="0.55" stopColor="#3a2810" stopOpacity={0} />
              <stop offset="1" stopColor="#3a2810" stopOpacity={0.42} />
            </radialGradient>
          </defs>
          <rect width={VW} height={VH} fill="url(#mb-vig)" />
        </>
      )}
      {s.place === "mist" && s.kind !== "card" && (
        <g style={{ mixBlendMode: "screen" }}>
          <DustMotes t={t} x={0} y={200} w={VW} h={1500} n={22} o={0.5} />
        </g>
      )}
      {(s.place === "flat" || s.place === "ward") && s.kind === "w" && (
        <g style={{ mixBlendMode: "screen" }}>
          <DustMotes t={t} x={0} y={300} w={VW} h={1300} n={12} o={0.22} />
        </g>
      )}
      {s.id === "C" && <rect width={VW} height={VH} fill="#000" opacity={1 - ck(f, s.a, s.a + 8)} />}
      {s.id === "C" && <rect width={VW} height={VH} fill="#fff6e0" opacity={0.85 * ck(f, s.a + 4, s.a + 8) * (1 - ck(f, s.a + 8, s.a + 26))} />}
      {/* soft dark dip on every cut (0.5 s) */}
      {CUTS.map((c) => (f > c - 8 && f < c + 8 ? <rect key={c} width={VW} height={VH} fill="#06050a" opacity={0.6 * (1 - Math.abs(f - c) / 8)} /> : null))}
    </>
  );
};
/** The Nani sitting up in bed (E, G): a front bust at her projected head, scaled to the distance; the blanket box is
 *  drawn over its lower edge. In E the phone is at her ear until the call is cut, then it sinks into her hands; in G she
 *  looks at the empty chair. */
const NaniBust: React.FC<{ f: number; cam: THREE.PerspectiveCamera; seg: Seg }> = ({ f, cam, seg }) => {
  const h = project(cam, NANI_HEAD, VW, VH);
  if (!h.inFront) return null;
  const s = (h.pxPerM * 0.115) / 126;
  const drop = io(ck(f, W.kya + 4, W.kya + 26));
  const g = seg.id === "G";
  const atEar = seg.id === "E" && drop < 0.5;
  const y = h.y + 330 * s;
  return (
    <g style={{ filter: "brightness(0.9) saturate(0.92)" }}>
      <MusafirFront
        x={h.x}
        y={y}
        s={s}
        look={NANI}
        light="r"
        held={atEar ? undefined : <PhoneBack glow="#ffd0d0" o={0} />}
        pose={{ t: f / 30, eyeOpen: blink(f, 9), hands: atEar ? "none" : "hold", holdW: 60, handsUp: 0.3, brow: -0.5 - 0.4 * drop, lookX: g ? -0.45 : 0.15, lookY: g ? 0.5 : 0.1 + 0.4 * drop, mouth: drop > 0.5 || g ? "sad" : "neutral", tilt: g ? -8 : 6 + 6 * drop, turn: g ? -0.18 : 0.14, tear: g ? 0.6 : 0 }}
      />
      {atEar && (
        <g transform={`translate(${h.x} ${y}) scale(${s})`}>
          <PhoneAtEar skin={NANI.skin ?? "#c08a64"} sleeve={NANI.robe ?? "#86aebf"} />
        </g>
      )}
    </g>
  );
};

// ------------------------------------------------------------------ Arabic card (s4): the Hadith's own words
const CARD: CardDef = {
  from: A("s4-raaz"),
  to: W.paate + 11,
  arabic: ["لَوْ عُدْتَهُ", "لَوَجَدْتَنِي عِنْدَهُ"],
  translit: "Law 'udtahu la-wajadtanee 'indahu",
  tarjuma: { ur: "Agar tum uske paas jaate… to mujhe uske paas paate.", en: "Had you visited him… you would have found Me with him." },
};
const cardOn = (f: number) => f >= CARD.from && f < CARD.to;
const CardLayer: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  if (!cardOn(f)) return null;
  const k = Math.min(interpolate(f, [CARD.from, CARD.from + 12], [0, 1], { extrapolateRight: "clamp" }), interpolate(f, [CARD.to - 10, CARD.to], [1, 0], { extrapolateLeft: "clamp" }));
  const sweep = interpolate(f, [LN("s4-raaz", 0), W.paate + 4], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return <HadithCard c={CARD} lang={lang} k={k} t={f / 30} sweep={sweep} source="Sahih Muslim 2569" arSize={148} srcGap={40} />;
};

// ------------------------------------------------------------------ overlay
const textStyle = (size: number, color = "#ffd25a"): React.CSSProperties => ({
  fontFamily: "Inter, 'DejaVu Sans', sans-serif",
  fontWeight: 900,
  fontSize: size,
  color,
  textAlign: "center",
  WebkitTextStroke: `${Math.round(size / 9)}px #1a1208`,
  paintOrder: "stroke fill",
  textShadow: "0 8px 18px rgba(0,0,0,0.45)",
});
const END = J0 - 8;
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  useAmiriQuran();
  const tag0 = W.ae + 6;
  const tag1 = W.ae + 70;
  return (
    <AbsoluteFill>
      <CardLayer f={f} lang={lang} />
      {f < 62 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 150, opacity: interpolate(f, [52, 62], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
          <div style={{ ...textStyle(112), maxWidth: 1000, lineHeight: 1.05 }}>{tr(lang, { ur: "Ye call kiski thi?", en: "Whose call was this?" })}</div>
        </AbsoluteFill>
      )}
      {f >= tag0 && f < tag1 && (
        <div style={{ position: "absolute", top: "11%", left: 0, right: 0, display: "flex", justifyContent: "center", opacity: Math.min(1, (f - tag0) / 8, (tag1 - f) / 8) }}>
          <div style={{ background: "rgba(20,14,8,0.72)", border: "3px solid rgba(255,214,120,0.85)", borderRadius: 18, padding: "10px 30px", fontFamily: "'DejaVu Sans', Inter, sans-serif", fontWeight: 800, fontSize: 44, color: "#fff4d6" }}>
            📍 {tr(lang, { ur: "Qayamat ka din", en: "Judgement Day" })}
          </div>
        </div>
      )}
      {f >= END && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 190, opacity: Math.min(1, (f - END) / 10) }}>
          <div style={{ ...textStyle(80), maxWidth: 980, lineHeight: 1.08 }}>{tr(lang, { ur: "“…to mujhe uske paas paate.”", en: "“…you would have found Me with him.”" })}</div>
          <div style={{ ...textStyle(36, "#fff2d0"), WebkitTextStroke: "4px #1a1208", marginTop: 22 }}>{tr(lang, { ur: "Hadees-e-Qudsi · Sahih Muslim 2569", en: "Hadith Qudsi · Sahih Muslim 2569" })}</div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (nominal frames, real CC0 recordings)
const sfx = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const SFX: FilmVisuals["sfx"] = [
  sfx("room-fan.mp3", 0, 0.2, W.ae),
  sfx("phone-vibrate.mp3", 0, 0.5, 40),
  sfx("phone-ring.mp3", 0, 0.32, 40),
  sfx("crickets.mp3", 10, 0.08, W.ae),
  sfx("phone-typing.mp3", 54, 0.25, W.ae - 14),
  sfx("breeze.mp3", W.ae, 0.22, B("s2-hairat")),
  sfx("heartbeat-slow.mp3", W.bimaar1, 0.22, A("s2-hairat") + 30),
  sfx("hospital-beep.mp3", A("s3-replay"), 0.28, B("s3-replay")),
  sfx("call-end.mp3", W.kya - 2, 0.4),
  sfx("footsteps-stone.mp3", B("s3-replay") - 40, 0.18, B("s3-replay")),
  sfx("magic-shimmer.mp3", A("s4-raaz"), 0.25),
  sfx("breeze.mp3", W.paate + 11, 0.2, W.bhooke),
  sfx("heartbeat.mp3", W.paate + 11, 0.2, W.bhooke),
  sfx("city-street.mp3", W.bhooke, 0.3, B("s5-khana-paani")),
  sfx("sizzle.mp3", W.bhooke, 0.24, B("s5-khana-paani")),
  sfx("room-fan.mp3", A("s6-end"), 0.16, J0 + 150),
  sfx("phone-vibrate.mp3", A("s6-end"), 0.5, RING2[1]),
  sfx("phone-ring.mp3", A("s6-end"), 0.32, RING2[1]),
  sfx("footsteps-stone.mp3", J0, 0.3, J.keys),
  sfx("keys.mp3", J.keys - 4, 0.5),
  sfx("latch.mp3", J.door[0] - 2, 0.4),
  sfx("door.mp3", J.door[0], 0.35),
];

// ------------------------------------------------------------------ thumbnail (owner's high-CTR model, new-film 3c)
const ThumbTop: React.FC = () => (
  <AbsoluteFill style={{ background: "#05060c" }}>
    <World3D w={VW} h={VH}>
      <CameraRig shot={SEGS[1].s0} />
      <FlatRoom t={1} lamp={0} />
      <PostFX focus={[0, 0, -60]} range={2} bloom={0.75} saturation={0.2} contrast={0.14} brightness={0.03} />
    </World3D>
    <svg width={VW} height={VH} viewBox={`0 0 ${VW} ${VH}`} style={{ position: "absolute", inset: 0 }}>
      <rect width={VW} height={VH} fill="#0a0810" opacity={0.5} />
      <g transform="translate(560 1250)">
        <MusafirFront x={0} y={0} s={1.55} look={AADMI} pose={{ t: 1, eyeOpen: 0.75, brow: 0.1, lookY: 0.6, lookX: 0.1, mouth: "neutral", tilt: 5, turn: 0.15, hands: "hold", holdW: 70, handsUp: 0.9 }} light="l" held={<PhoneBack />} />
      </g>
      <defs>
        <radialGradient id="tb-blue" cx="0.5" cy="0.62" r="0.5">
          <stop offset="0" stopColor="#6a8cff" stopOpacity={0.55} />
          <stop offset="1" stopColor="#6a8cff" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect width={VW} height={VH} fill="url(#tb-blue)" style={{ mixBlendMode: "screen" }} />
      {/* the call he declines: big, tilted, his thumb on the red button */}
      <g transform="translate(830 490) rotate(10) scale(0.78)">
        <rect x={-14} y={-14} width={UW + 28} height={UH + 28} rx={38} fill="#0c0c10" />
        <PhoneUI f={20} mode="ring" nani={false} />
        <Thumb f={36} skin={AADMI.skin ?? "#c08a5e"} />
      </g>
    </svg>
  </AbsoluteFill>
);
const ThumbBottom: React.FC = () => (
  <AbsoluteFill style={{ background: "#0a0c10" }}>
    <World3D w={VW} h={VH}>
      <CameraRig shot={SEGS[5].s0} />
      <HospitalRoom t={1} />
      <PostFX focus={[0, 0, -60]} range={2} bloom={0.75} saturation={0.2} contrast={0.14} brightness={0.03} />
    </World3D>
    <svg width={VW} height={VH} viewBox={`0 0 ${VW} ${VH}`} style={{ position: "absolute", inset: 0 }}>
      <rect width={VW} height={VH} fill="#0a0810" opacity={0.3} />
      <g transform="translate(540 1488)">
        <MusafirFront x={0} y={0} s={1.6} look={NANI} pose={{ t: 1, eyeOpen: 1, brow: -0.8, lookX: 0.7, lookY: -0.05, mouth: "sad", tilt: 6, turn: 0.18, hands: "hold", holdW: 60, handsUp: 0.55, tear: 0.8 }} light="l" held={<PhoneBack glow="#ffd0d0" o={0.6} />} />
      </g>
      <defs>
        <radialGradient id="tb-warm" cx="0.2" cy="0.4" r="0.8">
          <stop offset="0" stopColor="#ffc890" stopOpacity={0.45} />
          <stop offset="1" stopColor="#ffc890" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect width={VW} height={VH} fill="url(#tb-warm)" style={{ mixBlendMode: "screen" }} />
    </svg>
  </AbsoluteFill>
);
const ThumbSplit: React.FC<{ lang: Lang }> = ({ lang }) => (
  <HighCtrThumb
    top={<ThumbTop />}
    bottom={<ThumbBottom />}
    topShift={-190}
    bottomShift={-600}
    label={lang === "en" ? "JUDGEMENT DAY" : "QAYAMAT KA SAWAAL"}
    lines={lang === "en" ? ["YOU DIDN'T VISIT", "THE SICK?"] : ["BIMAAR KO DEKHNE", "NAHI GAYE?"]}
    ribbon="Sahih Muslim 2569"
  />
);

// ------------------------------------------------------------------ scenes
const scene = (id: Sid): SceneVisual => ({
  nominal: [A(id), B(id)],
  beats: [L[`${id}#0`] ?? null],
  world: (f, ctx) => <World f={f} ctx={ctx} />,
  render: (f, ctx) => <Picture f={f} ctx={ctx} />,
});

const TABLE_H = 0.46;
/** Solid parts the camera must stay out of, per place: [x0, x1, y0, y1, z0, z1] (frame check). */
const SOLIDS: Record<Place, [number, number, number, number, number, number][]> = {
  flat: [
    [-40, -3.0, 0, 9, -40, 40],
    [3.0, 40, 0, 9, -40, 40],
    [-40, 40, 0, 9, -40, -3.0],
    [-0.7, 1.5, 0, 0.9, -3.0, -2.1],
    [-0.13, 0.93, 0, TABLE_H, -1.64, -1.06],
  ],
  ward: [
    [-40, -3.0, 0, 9, -40, 40],
    [3.0, 40, 0, 9, -40, 40],
    [-40, 40, 0, 9, -40, -3.4],
    [BED.x - 0.48, BED.x + 0.48, 0, 0.72, BED.hip, BED.foot + 0.08],
  ],
  mist: [],
  city: [
    [DHABA_X - 0.2, 40, 0, 3, DHABA_Z - 1.7, DHABA_Z + 1.7],
    [7.3, 40, 0, 20, -60, 20],
  ],
};

export const mainBimaarThaVisuals: FilmVisuals = {
  inspect: (f, ctx): FrameInfo => {
    const s = segAt(f);
    return { closeUp: s.kind !== "w", shot: shotAt(f), actors: actorsAt(f, ctx).map(({ key, at, h, face, sit }) => ({ key, at, h: sit ? h * 0.62 : h, face })), solids: SOLIDS[s.place] };
  },
  scenes: Object.fromEntries(SIDS.map((id) => [id, scene(id)])),
  sfx: SFX,
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
  noCaptions: (f) => cardOn(f),
  thumbnails: [ThumbSplit],
};

