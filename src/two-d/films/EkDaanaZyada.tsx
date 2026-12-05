// Ek Daana Zyada (original story with a lesson, tasawwur; ending ayah Quran 17:35): Ink + Blender (owner, 2026-12-05).
// The grain shop at the head of a narrow lane is a real 3D Blender world in the ink palette with outlines
// (blender/anim/ek-daana-zyada.py, frames from blender-anim.yml in public/anim/ek-daana-zyada/). One camera glides
// through shop and lane; inside a scene the shots join by 0.5 s dissolves (shots.json), scenes by soft dips.
// The people are ink SVG puppets (library/Ink.tsx) on the per-frame anchors Blender writes. People behind the counter
// are clipped by its projected box so they stand behind it. Grains, hands, the cloth and the note are drawn here.
// Nominal frames = the Urdu voice (EkDaanaZyadaClock.ts, from scripts/clock-py.py).
// Islamic rules: only ordinary people; nothing religious is depicted. The ayah is shown as text with its reference.

import React from "react";
import { AbsoluteFill } from "remotion";
import { tr, type FilmVisuals, type SceneVisual } from "../film/types";
import { ARMS, type ArmPose, C, FOLK, InkGrain, io, k01, ManBack, ManFull, ManSide, type FullMood, type ManLook } from "../library/Ink";
import { PlateImage } from "../library/Plate";
import { worldFrame, type WorldAnchors, type WorldPt } from "../library/AnimWorld";
import anchorsJson from "../../../public/anim/ek-daana-zyada/anchors.json";
import shotsJson from "../../../public/anim/ek-daana-zyada/shots.json";
import { R, TOTAL, W } from "./EkDaanaZyadaClock";

const FILM = "ek-daana-zyada";
const ANCH = anchorsJson as unknown as WorldAnchors;
const SHOTS = shotsJson as number[]; // Blender frames where a new shot starts
/** nominal frame of word i (of n words as written) in a line; robust to Whisper splitting words */
const wf = (key: string, i = 0, n = 1) => {
  const ws = W[key];
  return ws[Math.min(ws.length - 1, Math.max(0, Math.round((i * (ws.length - 1)) / Math.max(1, n - 1))))] - 1;
};

// ---------------------------------------------------------------- people
const ABBA: ManLook = { tunic: C.cream, tunicD: "#cdbd98", head: "#fbf6ea", headL: "#fff", skin: C.pinkL, beard: C.white, sash: C.teal, cap: "topi" };
const KID: ManLook = { tunic: C.teal, tunicD: C.tealD, head: C.brown, headL: C.brown, skin: C.pink, beard: "none", cap: "hair" };
const YUSUF: ManLook = { tunic: C.blue, tunicD: C.blueD, head: C.ink, headL: C.ink, skin: C.pink, beard: C.ink, cap: "hair" };
const CUST: ManLook = { tunic: C.pinkD, tunicD: "#a8434a", head: C.yel, headL: C.yelL, skin: "#e8907a", beard: "none", cap: "dupatta" };
const KHALA: ManLook = { tunic: C.purple, tunicD: "#2a1d4a", head: C.cream, headL: "#fff", skin: C.pinkL, beard: "none", cap: "dupatta" };
const MOCHI: ManLook = { ...FOLK[1] };
const OLD: ManLook = { ...FOLK[2] };
const CUST2: ManLook = { ...FOLK[3] };
const KID1: ManLook = { tunic: C.yel, tunicD: "#c4903c", head: C.ink, headL: C.ink, skin: "#e8907a", beard: "none", cap: "hair" };
const KID2: ManLook = { tunic: C.red, tunicD: "#8a2a30", head: C.brown, headL: C.brown, skin: C.pink, beard: "none", cap: "hair" };

const blink = (t: number, a: number, b = a + 70) => ((t > a && t < a + 4) || (t > b && t < b + 4) ? 0.1 : 1);
const talk = (t: number, from: number, to: number) => (t >= from && t < to ? 0.3 + 0.45 * Math.abs(Math.sin(t * 0.8)) : 0);
const lerpArm = (a: ArmPose, b: ArmPose, p: number): ArmPose => ({ sh: a.sh + (b.sh - a.sh) * p, el: a.el + (b.el - a.el) * p, open: (a.open ?? 0.6) + ((b.open ?? 0.6) - (a.open ?? 0.6)) * p });
const mood = (m: Partial<FullMood>): FullMood => ({ eye: 0.85, brow: 0, mouth: 0, ...m });

// ---------------------------------------------------------------- 3D world + puppets on its anchors
const pts = (f: number) => ANCH.frames[String(worldFrame(f, TOTAL))]?.pts ?? {};
const on = (p?: WorldPt) => !!p && p[0] > -500 && p[0] < 1580 && p[1] > -300 && p[1] < 4200;

const World: React.FC<{ f: number }> = ({ f }) => {
  const src = `anim/${FILM}/f${String(worldFrame(f, TOTAL)).padStart(4, "0")}.jpg`;
  return <PlateImage key={src} src={src} w={1080} h={1920} />;
};

/** convex hull of screen points */
const hull = (xy: [number, number][]) => {
  const s = [...xy].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo: number[][] = [];
  for (const q of s) {
    while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop();
    lo.push(q);
  }
  const up: number[][] = [];
  for (const q of [...s].reverse()) {
    while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop();
    up.push(q);
  }
  return [...lo.slice(0, -1), ...up.slice(0, -1)];
};

/** The counter's projected box as a clip "everything but the counter" (for people standing behind it). */
const CounterClip: React.FC<{ P: Record<string, WorldPt>; id: string }> = ({ P, id }) => {
  const ks = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => P[`c${k}`]);
  if (!ks.every(Boolean)) return null;
  const h = hull(ks.map((p) => [p[0], p[1]] as [number, number]));
  return (
    <clipPath id={id} clipPathUnits="userSpaceOnUse">
      <path clipRule="evenodd" d={`M-2000 -2000 L4000 -2000 L4000 6000 L-2000 6000 Z M${h.map((q) => `${q[0]} ${q[1]}`).join(" L")} Z`} />
    </clipPath>
  );
};

type Kind = { k: "full"; mood?: FullMood; l?: ArmPose; r?: ArmPose; walk?: number; sway?: number } | { k: "side"; walk?: number; reach?: number } | { k: "back"; walk?: number };

/** An ink puppet (1000-unit frame, feet at y=1000) on a world spot; `metres` tall; face -1 = mirrored. */
const Man: React.FC<{ p?: WorldPt; t: number; look: ManLook; kind: Kind; face?: 1 | -1; metres?: number; kid?: boolean; clip?: string; o?: number }> = ({ p, t, look, kind, face = 1, metres = 1.72, kid, clip, o = 1 }) => {
  if (!on(p)) return null;
  const s = (p![2] * metres) / 960;
  const x = p![0];
  const y = p![1];
  return (
    <g opacity={o} clipPath={clip ? `url(#${clip})` : undefined}>
      <ellipse cx={x} cy={y} rx={210 * s} ry={40 * s} fill={C.ink} opacity={0.3} />
      <g transform={`translate(${x - 500 * s * face} ${y - 1000 * s}) scale(${s * face} ${s})`}>
        {kind.k === "full" && <ManFull t={t} kind="folk" look={look} mood={kind.mood} l={kind.l} r={kind.r} walk={kind.walk} sway={kind.sway} kid={kid} />}
        {kind.k === "side" && <ManSide t={t} look={look} walk={kind.walk ?? 0} reach={kind.reach} />}
        {kind.k === "back" && <ManBack t={t} look={look} walk={kind.walk ?? 0} />}
      </g>
    </g>
  );
};
const faceTo = (a?: WorldPt, b?: WorldPt): 1 | -1 => (a && b && b[0] < a[0] ? -1 : 1);
const byDepth = (xs: { p?: WorldPt; el: React.ReactNode }[]) =>
  [...xs].sort((a, b) => (b.p?.[3] ?? 0) - (a.p?.[3] ?? 0)).map((x, i) => <React.Fragment key={i}>{x.el}</React.Fragment>);
/** clip id when the spot is further from the camera than the counter */
const behind = (P: Record<string, WorldPt>, k: string, id: string) => (P[k] && P.cnt && P[k][3] > P.cnt[3] ? id : undefined);

/** Sunlight through the side window: soft beam from the window to its patch on the floor, with dust. */
const WindowRays: React.FC<{ P: Record<string, WorldPt>; id: string; f: number; o?: number; color?: string }> = ({ P, id, f, o = 1, color = C.yelL }) => {
  const ks = ["wc0", "wc1", "wc2", "wc3", "wf0", "wf1", "wf2", "wf3"];
  if (!ks.every((k) => P[k])) return null;
  const h = hull(ks.map((k) => [P[k][0], P[k][1]] as [number, number]));
  const top = (P.wc2[1] + P.wc3[1]) / 2;
  const bot = (P.wf0[1] + P.wf1[1]) / 2;
  const fl = 0.85 + 0.15 * Math.sin(f / 13);
  return (
    <g style={{ mixBlendMode: "screen" }} opacity={o * fl}>
      <defs>
        <linearGradient id={`${id}-g`} gradientUnits="userSpaceOnUse" x1={P.wc0[0]} y1={top} x2={P.wf1[0]} y2={bot}>
          <stop offset="0" stopColor={color} stopOpacity={0.55} />
          <stop offset="1" stopColor={color} stopOpacity={0.1} />
        </linearGradient>
        <filter id={`${id}-b`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="16" />
        </filter>
      </defs>
      <path d={`M${h.map((q) => `${q[0]} ${q[1]}`).join(" L")} Z`} fill={`url(#${id}-g)`} filter={`url(#${id}-b)`} />
      {Array.from({ length: 22 }, (_, i) => {
        const u = (i * 0.137 + f * 0.0018 * (1 + (i % 3))) % 1;
        const v = (i * 0.311) % 1;
        const x = P.wc0[0] + (P.wf2[0] - P.wc0[0]) * u + Math.sin(f / 20 + i) * 10;
        const y = top + (bot - top) * u + (v - 0.5) * 160;
        return <circle key={i} cx={x} cy={y} r={2 + (i % 3)} fill="#fff6dc" opacity={0.75} />;
      })}
    </g>
  );
};

/** A grain of wheat (ink): local size ~ 1 = 1 cm at px/m scale s. */
const Grain: React.FC<{ x: number; y: number; s: number; rot?: number }> = ({ x, y, s, rot = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <ellipse cx={0} cy={0} rx={0.42} ry={0.75} fill={C.yel} stroke={C.ink} strokeWidth={0.12} />
    <path d="M0 -0.6 L0 0.6" stroke="#c4903c" strokeWidth={0.1} />
  </g>
);

/** A hand coming down from the top of the frame, pinching a grain; opens at `rel` (frame). Anchored at the fingertips. */
const PinchHand: React.FC<{ p?: WorldPt; f: number; rel: number; sleeve: string; skin: string; old?: boolean }> = ({ p, f, rel, sleeve, skin, old }) => {
  if (!on(p)) return null;
  const s = p![2] / 100; // 1 unit = 1 cm
  const inn = io(k01(f, rel - 40, rel - 22)); // comes in
  const out = io(k01(f, rel + 14, rel + 34)); // goes away
  const dy = (1 - inn + out) * -40;
  const open = io(k01(f, rel - 2, rel + 4));
  const fall = f >= rel ? Math.min(1, ((f - rel) / 10) ** 2) : 0;
  const g = (
    <g transform={`translate(${p![0]} ${p![1]}) scale(${s})`}>
      <g transform={`translate(0 ${dy})`}>
        <path d="M-7 -60 L9 -60 L8 -16 L-6 -16 Z" fill={sleeve} stroke={C.ink} strokeWidth={0.7} />
        <path d="M-6.5 -17 C-9 -10 -8 -4 -3 -1 L5 -1 C9 -5 9 -12 7.5 -17 Z" fill={skin} stroke={C.ink} strokeWidth={0.6} />
        {old && <path d="M-4 -12 q2 -1 4 0 M-3 -9 q2 -1 4 0 M1 -14 q2 -1 4 0" stroke={C.ink} strokeWidth={0.25} fill="none" opacity={0.7} />}
        {/* thumb and index pinch, opening */}
        <g transform={`rotate(${-18 * open} -2 -2)`}>
          <rect x={-4.4} y={-3} width={2.6} height={6} rx={1.3} fill={skin} stroke={C.ink} strokeWidth={0.45} />
        </g>
        <g transform={`rotate(${18 * open} 2 -2)`}>
          <rect x={1.6} y={-3} width={2.6} height={6.4} rx={1.3} fill={skin} stroke={C.ink} strokeWidth={0.45} />
        </g>
      </g>
      {f < rel + 12 && <Grain x={0} y={3.5 + fall * 26 + (f < rel ? dy : 0)} s={1.1} rot={fall * 140} />}
    </g>
  );
  return g;
};

/** Grains pouring from a screen point a to b (stream) while k > 0. */
const Pour: React.FC<{ a?: WorldPt; b?: WorldPt; f: number; k: number; n?: number }> = ({ a, b, f, k, n = 26 }) => {
  if (!on(a) || !on(b) || k <= 0) return null;
  const s = a![2] / 100;
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const u = ((f * 0.07 + i / n) % 1 + 1) % 1;
        const x = a![0] + (b![0] - a![0]) * u + Math.sin(i * 7.1) * 6 * s * u;
        const y = a![1] + (b![1] - a![1]) * u * u;
        return <Grain key={i} x={x} y={y} s={s * 0.9} rot={i * 37 + f * 9} />;
      })}
    </g>
  );
};

/** One grain falling from the top of the frame into a point (the jar mouth) at frame `land`. */
const DropInto: React.FC<{ p?: WorldPt; f: number; land: number }> = ({ p, f, land }) => {
  if (!on(p) || f < land - 16 || f > land + 2) return null;
  const u = io(k01(f, land - 16, land));
  const s = p![2] / 100;
  return <Grain x={p![0] + 4} y={p![1] - (1 - u) * 520} s={s * 1.2} rot={u * 300} />;
};

/** The red cloth flying off the jar at frame `at`. */
const ClothOff: React.FC<{ p?: WorldPt; f: number; at: number }> = ({ p, f, at }) => {
  if (!on(p) || f < at || f > at + 16) return null;
  const u = io(k01(f, at, at + 16));
  const s = p![2] / 100;
  return (
    <g transform={`translate(${p![0] + u * 60 * s} ${p![1] - u * 50 * s}) rotate(${u * 50}) scale(${s})`} opacity={1 - u}>
      <path d="M-20 -10 C-10 -24 12 -22 22 -8 C14 4 18 14 8 22 C-6 16 -18 18 -24 8 Z" fill={C.red} stroke={C.ink} strokeWidth={1} />
      <path d="M-10 -12 C-4 -2 0 8 -2 18 M6 -16 C10 -4 12 6 8 16" stroke="#8a2a30" strokeWidth={0.8} fill="none" />
    </g>
  );
};

/** Tear welling and running down from an eye of a face whose head-top anchor is the puppet spot (rough). */
const Tear: React.FC<{ p?: WorldPt; f: number; from: number; metres?: number }> = ({ p, f, from, metres = 1.72 }) => {
  if (!on(p) || f < from) return null;
  const s = (p![2] * metres) / 960;
  const u = k01(f, from + 10, from + 50);
  const x = p![0] + (532 - 500) * s;
  const y = p![1] - 1000 * s + (156 + u * 60) * s;
  return <path d={`M${x} ${y - 8 * s} C${x - 6 * s} ${y + 4 * s} ${x + 6 * s} ${y + 4 * s} ${x} ${y - 8 * s} Z`} transform={`scale(1)`} fill={C.moon} stroke={C.ink} strokeWidth={2} opacity={0.9 * k01(f, from, from + 10)} />;
};

/** The note: yellowed paper tied to the jar, Abba's handwriting appearing word by word. */
const Note: React.FC<{ f: number; lang: "ur" | "en"; from: number; to: number; o: number }> = ({ f, lang, from, to, o }) => {
  const text = tr(lang, { ur: "Ek daana, har us din ka, jab maine kisi ka haq nahi maara.", en: "One grain for every day I took no one's right." });
  const words = text.split(" ");
  const shown = Math.ceil(words.length * k01(f, from, to));
  const rise = io(k01(f, from - 30, from - 8));
  return (
    <g opacity={o} transform={`translate(540 ${1180 - rise * 120}) rotate(${-4 + Math.sin(f / 30) * 1.2})`}>
      <path d="M-370 -330 L360 -350 L380 300 L-360 330 Z" fill="#f2e0a8" stroke={C.ink} strokeWidth={8} />
      <path d="M-370 -330 L360 -350 L380 300 L-360 330 Z" fill="none" stroke="#c9a46a" strokeWidth={30} opacity={0.35} />
      {[0, 1, 2, 3, 4, 5].map((k) => (
        <path key={k} d={`M-320 ${-220 + k * 90} L330 ${-232 + k * 90}`} stroke="#c9a46a" strokeWidth={3} opacity={0.5} />
      ))}
      <path d="M-20 -350 C-30 -420 10 -470 0 -560" stroke={C.brown} strokeWidth={6} fill="none" />
      <foreignObject x={-320} y={-290} width={660} height={560}>
        <div style={{ fontFamily: "'Comic Neue', 'Segoe Print', 'DejaVu Sans', cursive", fontStyle: "italic", fontWeight: 700, fontSize: 64, lineHeight: "90px", color: "#2a1d4a" }}>
          {words.map((w, i) => (
            <span key={i} style={{ opacity: i < shown ? 1 : 0 }}>
              {w}{" "}
            </span>
          ))}
        </div>
      </foreignObject>
      <circle cx={0} cy={-340} r={14} fill={C.brown} stroke={C.ink} strokeWidth={4} />
    </g>
  );
};

/** Leaves drifting across the empty lane. */
const Leaves: React.FC<{ f: number }> = ({ f }) => (
  <g>
    {Array.from({ length: 9 }, (_, i) => {
      const u = ((f * (0.004 + (i % 3) * 0.0015) + i * 0.13) % 1 + 1) % 1;
      const x = -80 + u * 1240;
      const y = 1300 + (i % 4) * 140 + Math.sin(f / 14 + i) * 50;
      return (
        <g key={i} transform={`translate(${x} ${y}) rotate(${f * 4 + i * 40}) scale(${1 + (i % 3) * 0.4})`}>
          <path d="M0 -14 C10 -6 10 6 0 14 C-10 6 -10 -6 0 -14 Z" fill={i % 2 ? C.yel : "#c4903c"} stroke={C.ink} strokeWidth={3} />
        </g>
      );
    })}
  </g>
);

// ---------------------------------------------------------------- scenes
const E = 8; // soft dip at scene edges (frames)
const DROP1 = wf("s1#0", 9, 14) + 9;
const DROP2 = wf("s10#1", 7, 9) + 9;
const JARDROP = wf("s4#0", 8, 16) + 8;
const NEWDROP = wf("s10#2", 6, 7) + 4;
const CLOTH = wf("s7#0", 7, 14);
const POUR = wf("s7#0", 9, 14);
const OPEN = wf("s6#0", 6, 7);
const S8B = wf("s8#1");
const S9B = wf("s9#1");
const S10B = wf("s10#1");
const S10C = wf("s10#2");
const S11B = wf("s11#1");
const S2B = wf("s2#1");
const S4B = wf("s4#1");

const layer = (id: keyof typeof R, f: number): React.ReactNode => {
  const P = pts(f);
  const clip = `cc-${id}`;
  const defs = (
    <defs>
      <CounterClip P={P} id={clip} />
    </defs>
  );
  switch (id) {
    case "s1":
      return (
        <>
          <WindowRays P={P} id="w1" f={f} o={0.6} />
          <PinchHand p={P.panHand} f={f} rel={DROP1 - 9} sleeve={C.cream} skin={C.pinkL} old />
        </>
      );
    case "s2": {
      const ask = f >= S2B;
      return (
        <>
          {defs}
          <WindowRays P={P} id="w2" f={f} o={0.7} />
          {byDepth([
            { p: P.abba, el: <Man p={P.abba} t={f} look={ABBA} clip={behind(P, "abba", clip)} kind={{ k: "full", mood: mood({ eye: 0.8 * blink(f, R.s2[0] + 40), lookX: ask ? 1 : -0.6, smile: 0.3, turn: ask ? 0.3 : -0.2 }), r: lerpArm(ARMS.down, ARMS.ask, io(k01(f, R.s2[0] + 10, R.s2[0] + 24))) }} /> },
            { p: P.cust, el: <Man p={P.cust} t={f + 7} look={CUST} metres={1.6} clip={behind(P, "cust", clip)} kind={{ k: "full", mood: mood({ eye: 0.8, lookX: 0.6 }), l: ARMS.chest }} /> },
            {
              p: P.kid,
              el: <Man p={P.kid} t={f} look={KID} metres={1.15} kid kind={{ k: "full", sway: Math.sin(f / 6) * 2, mood: mood({ eye: 0.95 * blink(f, R.s2[0] + 60), brow: ask ? 0.6 : 0.2, mouth: talk(f, S2B + 20, S2B + 80), lookX: ask ? -1 : -0.8, turn: -0.3 }), r: ask ? lerpArm(ARMS.down, ARMS.point, io(k01(f, S2B + 4, S2B + 16))) : ARMS.down }} />,
            },
          ])}
        </>
      );
    }
    case "s3":
      return (
        <>
          {defs}
          <WindowRays P={P} id="w3" f={f} o={0.8} />
          {byDepth([
            { p: P.abba, el: <Man p={P.abba} t={f} look={ABBA} clip={behind(P, "abba", clip)} kind={{ k: "full", mood: mood({ eye: 0.75 * blink(f, R.s3[0] + 50), lookX: 1, smile: 0.4 + 0.4 * k01(f, R.s3[0] + 10, R.s3[0] + 30), mouth: talk(f, wf("s3#0", 2, 13), wf("s3#0", 12, 13) + 8), turn: 0.35 }), l: lerpArm(ARMS.down, ARMS.chest, io(k01(f, wf("s3#0", 2, 13), wf("s3#0", 2, 13) + 14))) }} /> },
            { p: P.kid, el: <Man p={P.kid} t={f} look={KID} metres={1.15} kind={{ k: "back" }} /> },
          ])}
        </>
      );
    case "s4": {
      const two = f >= S4B;
      return (
        <>
          {defs}
          {!two && <Man p={P.abba4} t={f} look={ABBA} kind={{ k: "full", mood: mood({ eye: 0.6, lookY: 1, smile: 0.3 }), r: lerpArm(ARMS.down, ARMS.ask, io(k01(f, R.s4[0] + 20, R.s4[0] + 40))) }} />}
          <DropInto p={P.jar} f={f} land={JARDROP} />
          {two && <Man p={P.kid4} t={f} look={KID} metres={1.15} kid kind={{ k: "full", mood: mood({ eye: 0.95 * blink(f, S4B + 30), brow: 0.8, lookX: -0.8, lookY: 0.4, turn: -0.3 }), l: ARMS.chest }} />}
          <rect x={0} y={0} width={1080} height={1920} fill={C.yel} opacity={0.1} style={{ mixBlendMode: "soft-light" }} />
        </>
      );
    }
    case "s5":
      return <Leaves f={f} />;
    case "s6": {
      const inside = f >= wf("s6#1");
      const y = P.yusuf;
      return (
        <>
          {inside && <WindowRays P={P} id="w6" f={f} />}
          {inside ? (
            <Man p={y} t={f} look={YUSUF} kind={{ k: "back", walk: f < wf("s6#1") + 70 ? 1 : 0 }} />
          ) : (
            <Man p={y} t={f} look={YUSUF} face={-1} kind={{ k: "side", reach: f < OPEN ? 0.4 + 0.1 * Math.sin(f / 3) : 0.2 }} />
          )}
        </>
      );
    }
    case "s7": {
      const top = f >= POUR - 4;
      return (
        <>
          {defs}
          <WindowRays P={P} id="w7" f={f} o={0.7} />
          {!top && <Man p={P.yusuf} t={f} look={YUSUF} kind={{ k: "back" }} />}
          <ClothOff p={P.jar} f={f} at={CLOTH} />
          <Pour a={P.jar} b={P.pile} f={f} k={f >= POUR && f < POUR + 34 ? 1 : 0} />
        </>
      );
    }
    case "s8": {
      const face = f >= S8B;
      return (
        <>
          {defs}
          {face && <WindowRays P={P} id="w8" f={f} o={0.6} />}
          {face && <Man p={P.yusuf} t={f} look={YUSUF} clip={behind(P, "yusuf", clip)} kind={{ k: "full", mood: mood({ eye: 0.7 * blink(f, S8B + 60), brow: 0.9, lookY: 0.6, smile: 0.25 * k01(f, S8B + 40, S8B + 80) }), l: ARMS.chest }} />}
          {face && <Tear p={P.yusuf} f={f} from={S8B + 20} />}
        </>
      );
    }
    case "s9": {
      const two = f >= S9B;
      const folk: [string, ManLook, number, number, boolean][] = [
        ["khala", KHALA, 0, 1.55, false],
        ["mochi", MOCHI, 4, 1.7, false],
        ["kid1", KID1, 8, 1.1, true],
        ["kid2", KID2, 11, 1.05, true],
        ["old", OLD, 6, 1.7, false],
      ];
      return (
        <>
          {defs}
          {byDepth([
            ...folk.map(([k, look, sd, m, isKid]) => ({
              p: P[k],
              el: <Man p={P[k]} t={f + sd} look={look} metres={m} kid={isKid} kind={{ k: "full", mood: mood({ eye: 0.85 * blink(f, R.s9[0] + sd * 13), lookX: Math.sin(f / 50 + sd) * 0.5, smile: k === "khala" ? 0 : 0.2, brow: k === "khala" ? 0.6 : 0, mouth: k === "khala" ? talk(f, wf("s9#1", 4, 11), wf("s9#1", 10, 11) + 8) : 0 }), l: k === "khala" ? ARMS.chest : k === "kid1" ? lerpArm(ARMS.down, ARMS.raise, 0.5 + 0.5 * Math.sin(f / 9)) : ARMS.down }} />,
            })),
            { p: P.yusuf, el: two ? <Man p={P.yusuf} t={f} look={YUSUF} kind={{ k: "full", mood: mood({ eye: 0.8 * blink(f, S9B + 40), brow: 0.7, lookX: -0.8 }) }} /> : <Man p={P.yusuf} t={f} look={YUSUF} kind={{ k: "back" }} /> },
          ])}
        </>
      );
    }
    case "s10": {
      if (f < S10B) return <Man p={P.yusuf} t={f} look={YUSUF} face={faceTo(P.yusuf, P.newjar)} kind={{ k: "side", reach: io(k01(f, R.s10[0] + 20, R.s10[0] + 50)) * 0.8 }} />;
      if (f < S10C) return <PinchHand p={P.panHand} f={f} rel={DROP2 - 9} sleeve={C.blue} skin={C.pink} />;
      return (
        <>
          <DropInto p={P.newjarIn} f={f} land={NEWDROP} />
          <rect x={0} y={0} width={1080} height={1920} fill={C.yel} opacity={0.12} style={{ mixBlendMode: "soft-light" }} />
        </>
      );
    }
    case "s11": {
      const face = f >= S11B;
      return (
        <>
          {defs}
          <WindowRays P={P} id="w11" f={f} o={0.9} color={C.yel} />
          {face && <Man p={P.yusuf} t={f} look={YUSUF} clip={behind(P, "yusuf", clip)} kind={{ k: "full", mood: mood({ eye: 0.8 * blink(f, S11B + 50), lookX: 0, smile: 0.5 }) }} />}
          <rect x={0} y={0} width={1080} height={1920} fill={C.yel} opacity={0.14} style={{ mixBlendMode: "soft-light" }} />
        </>
      );
    }
  }
  return null;
};

const SCENE_STARTS = new Set(Object.values(R).map((r) => r[0] + 1));
const XF = 15; // dissolve length (frames)

const scene = (id: keyof typeof R, beat: number | null): SceneVisual => {
  const range: [number, number] = [R[id][0], R[id][1]];
  return {
    nominal: range,
    beats: beat === null ? undefined : [null, beat],
    render: (f) => {
      const isLast = id === "s11";
      const dip = Math.max(range[0] > 0 ? 1 - Math.min(1, (f - range[0]) / E) : 0, isLast ? 0 : Math.min(1, Math.max(0, (f - (range[1] - E)) / E)));
      // a new shot inside the scene: the last frame of the previous shot fades out over the new one
      const bf = worldFrame(f, TOTAL);
      const cut = SHOTS.filter((s) => !SCENE_STARTS.has(s) && s <= bf && bf < s + XF && s - 2 >= range[0]).pop();
      const held = cut !== undefined ? cut - 2 : null; // nominal frame of the previous shot's last frame
      return (
        <g>
          <World f={f} />
          {layer(id, f)}
          {held !== null && (
            <g opacity={1 - io((bf - cut!) / XF)}>
              <World f={held} />
              {layer(id, held)}
            </g>
          )}
          {dip > 0 && <rect x={0} y={0} width={1080} height={1920} fill={C.ink} opacity={0.85 * io(dip)} />}
        </g>
      );
    },
  };
};

const visualsScenes: Record<string, SceneVisual> = {
  "s1-hook": scene("s1", DROP1),
  "s2-bachpan": scene("s2", null),
  "s3-jawab": scene("s3", null),
  "s4-jar": scene("s4", JARDROP),
  "s5-band": scene("s5", null),
  "s6-lauta": scene("s6", OPEN),
  "s7-jar-mila": scene("s7", POUR),
  "s8-parchi": scene("s8", null),
  "s9-mohalla": scene("s9", null),
  "s10-naya-jar": scene("s10", DROP2),
  "s11-ending": scene("s11", null),
};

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
const END = R.s11[1] - 100;
const LATER = R.s6[0];

const Overlay: React.FC<{ f: number; lang: "ur" | "en" }> = ({ f, lang }) => (
  <AbsoluteFill>
    <InkGrain f={f} />
    {f < 100 && (
      <AbsoluteFill style={{ alignItems: "center", paddingTop: 230, opacity: Math.min(1, (100 - f) / 8) }}>
        <div style={{ ...textStyle(110), transform: `scale(${pop(f, 0)})` }}>{tr(lang, { ur: "Ek daana zyada…", en: "One extra grain…" })}</div>
        {f > 40 && <div style={{ ...textStyle(110), marginTop: 10, transform: `scale(${pop(f, 40)})` }}>{tr(lang, { ur: "kyun?", en: "why?" })}</div>}
      </AbsoluteFill>
    )}
    {f >= LATER + 4 && f < LATER + 70 && (
      <AbsoluteFill style={{ alignItems: "center", paddingTop: 250, opacity: Math.min(1, (f - LATER - 4) / 8, (LATER + 70 - f) / 8) }}>
        <div style={{ ...textStyle(84) }}>{tr(lang, { ur: "Bees saal baad…", en: "Twenty years later…" })}</div>
      </AbsoluteFill>
    )}
    {f >= R.s8[0] && f < S8B && (
      <svg viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}>
        <Note f={f} lang={lang} from={wf("s8#0", 7, 18)} to={wf("s8#0", 17, 18) + 6} o={Math.min(k01(f, R.s8[0] + 4, R.s8[0] + 14), 1 - k01(f, S8B - 10, S8B))} />
      </svg>
    )}
    {f >= END && (
      <AbsoluteFill style={{ alignItems: "center", paddingTop: 280, opacity: Math.min(1, (f - END) / 10) }}>
        <div style={{ ...textStyle(110), maxWidth: 900, lineHeight: 1.1 }}>{tr(lang, { ur: "Poora tolo.", en: "Weigh it full." })}</div>
        <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 36, color: C.cream, marginTop: 24, textShadow: `0 2px 6px ${C.ink}` }}>Quran 17:35</div>
      </AbsoluteFill>
    )}
  </AbsoluteFill>
);

const s = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/${file}`, at, volume, until });

export const ekDaanaZyadaVisuals: FilmVisuals = {
  scenes: visualsScenes,
  ambience: { file: "sfx/village-ambience.mp3", volume: 0.12 },
  sfx: [
    s("chain-jingle.mp3", DROP1 - 30, 0.35),
    s("tak.wav", DROP1, 0.6),
    s("chain-jingle.mp3", DROP1 + 2, 0.4),
    s("children-play.mp3", R.s2[0], 0.18, R.s3[1]),
    s("bicycle-bell.mp3", R.s2[0] + 30, 0.35),
    s("tak.wav", JARDROP, 0.5),
    s("shutter.mp3", wf("s4#0", 14, 16), 0.3),
    s("breeze.mp3", R.s5[0], 0.4, R.s5[1]),
    s("pigeon.mp3", R.s5[0] + 20, 0.4),
    s("padlock.mp3", OPEN - 12, 0.7),
    s("shutter.mp3", OPEN, 0.6),
    s("cloth.mp3", CLOTH - 4, 0.6),
    s("grain-pour.mp3", POUR, 0.7, POUR + 60),
    s("paper.mp3", R.s8[0] + 6, 0.5),
    s("shimmer.wav", S8B, 0.25),
    s("crowd-murmur.mp3", R.s9[0], 0.3, R.s9[1]),
    s("birds.mp3", R.s10[0], 0.25, S10C),
    s("chain-jingle.mp3", DROP2 - 30, 0.35),
    s("tak.wav", DROP2, 0.6),
    s("tak.wav", NEWDROP, 0.55),
    s("chime.wav", END, 0.5),
  ],
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
};
