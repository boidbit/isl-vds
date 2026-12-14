// Do Halke Kalime (do-halke-kalime, Short 9:16, hybrid 3D): Sahih al-Bukhari 7563 / 6406 ("Two phrases, light on
// the tongue, heavy on the scale, beloved to the Most Merciful: SubhanAllahi wa bihamdihi, SubhanAllahil Azeem").
// Hook: Hamid, a mandi porter (hammal), strains under a sack in the noon dust: "the heaviest thing he ever carried
// weighed nothing?" → he drops the sack in the mandi's big balance, the pan slams down; the other pan swings empty →
// the masjid verandah, men sitting in dhikr for hours → Hamid has no time, walks past with a sack on his head → macro:
// his lips move as he lifts → the gold Hadith card (Arabic read, then the meaning) → the two phrases big over blur on a
// replay of his lips → signature: a giant balance in a copper sky, a lifetime of sacks heaped in one pan, a small gold
// glow in the other; the gold pan sinks → dusk: Hamid on the ground by the balance, smiling, lips moving.
// End line: "Aur aap… aaj kitni baar kahenge?"
// Look (new, LOOKS-LOG): old-era grain mandi, hot bleached-ochre noon to copper dusk; jute sack pyramids, whitewashed
// godown arches, a small white masjid with a green door (Mandi3D). Hero: Hamid (lean wiry porter, white rolled head
// pad, grey-flecked short beard, faded saffron vest, red gamchha on the shoulder; makeFace 7601). Men at the masjid:
// white kurtas and caps (makeFace 7602-7604), all tasawwur (a misaal).
// Islamic rules: Allah is never shown in any form; the scale of deeds is never drawn as His; the giant balance is a
// misaal in the sky with no hand and no figure; the Hadith is the narrator and the Arabic card.
// Nominal frames = the Urdu voice (DoHalkeKalimeClock.ts, scripts/voice-clock.py).

import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx, type SceneVisual } from "../film/types";
import { useAmiriQuran } from "../film/Tilawat";
import { blink, VH, VW } from "../kit";
import { CameraRig, moveShot, PostFX, Blob, World3D, project, shotCamera, type Shot, type V3 } from "../../three-d/library/World3D";
import { MANDI, Mandi, panAt, type MandiState } from "../../three-d/library/Mandi3D";
import { Puppets3D, type Puppet3DActor } from "../library/Puppet3D";
import type { Look, MusafirPose } from "../Musafir";
import { MusafirFront, type FrontPose } from "../FrontFace";
import { makeFace } from "../faces";
import { HadithCard, type CardDef } from "./EkDubki";
import { L, R } from "./DoHalkeKalimeClock";

type SId = keyof typeof R;
const SIDS = Object.keys(R) as SId[];
const FPS = 30;
const A = (id: SId) => R[id][0];
const B = (id: SId) => R[id][1];
const LN = (id: SId, i: number, d = 0) => (L[`${id}#${i}`] ?? A(id)) + d;
const LEN = (id: SId, i: number) => (L[`${id}#${i + 1}`] ?? B(id)) - LN(id, i);
/** frame at fraction k of line i */
const T = (id: SId, i: number, k: number) => Math.round(LN(id, i) + k * LEN(id, i));
const cl = (v: number) => Math.max(0, Math.min(1, v));
const ck = (f: number, a: number, b: number) => cl((f - a) / Math.max(1, b - a));
const io = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const ik = (f: number, a: number, b: number) => io(ck(f, a, b));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const sn = (f: number, p: number, ph = 0) => Math.sin(f / p + ph);
const sh = (pos: V3, at: V3, fov = 40, roll = 0): Shot => ({ pos, at, fov, roll });
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

// ------------------------------------------------------------------ people (new looks, LOOKS-LOG)
const HAMID: Partial<Look> = {
  ...makeFace(7601, { age: 0.55 }),
  face: "long",
  faceWidth: 0.9,
  jaw: "narrow",
  nose: "hook",
  beardStyle: "short",
  beardLength: 0.36,
  beardGrey: true,
  moustache: "full",
  robe: "#e2d8c2",
  robeShade: "#c4b89c",
  vest: "#c9822e",
  sash: "#3c5a7a",
  shoulderCloth: "#b0402e",
  headwear: "turban",
  turban: "#f0e9d8",
  turbanShade: "#d2c8b2",
  build: 0.8,
  height: 1.0,
};
const ZAKIR = (seed: number, robe: string, age: number): Partial<Look> => ({
  ...makeFace(seed, { age }),
  robe,
  robeShade: "#cfc6b2",
  sash: "#8a8070",
  headwear: "cap",
  turban: "#ffffff",
  turbanShade: "#e2ddd2",
  beardLength: 0.55 + age * 0.3,
  beardStyle: "full",
  beardGrey: age > 0.6,
  build: 0.95,
});
const ZAKIRS = [ZAKIR(7602, "#f4efe4", 0.7), ZAKIR(7603, "#ece6d6", 0.45), ZAKIR(7604, "#f2ecdc", 0.8)];

const base = (f: number, seed: number): Partial<MusafirPose> => ({ time: f / 30, step: 0, walk: 0, eyeOpen: blink(f, seed) });

// ------------------------------------------------------------------ key frames (Urdu clock)
const WIDE0 = () => T("s1-bojh", 0, 0.62); // the hook close-up → the mandi wide
const DROPF = () => LN("s1-bojh", 1) + 2; // the sack lands in the pan, the pan slams down
const PAN0 = () => T("s1-bojh", 1, 0.35); // close: the other pan swings up, empty
const MASJ0 = () => A("s2-masjid"); // the masjid verandah, men in dhikr
const LANE0 = () => LN("s2-masjid", 1) - 4; // Hamid walks past with a sack
const LIPS0 = () => LN("s2-masjid", 2) - 4; // macro: his lips move
const CARD0 = () => LN("s3-hadith", 0) - 2;
const CARD1 = () => T("s3-hadith", 1, 0.1); // then the real balance under the big meaning words
const DHK0 = () => A("s4-tarazu"); // the two phrases big over his lips
const GIANT0 = () => LN("s4-tarazu", 1) - 6; // the giant balance in the copper sky
const GLOW0 = () => T("s4-tarazu", 1, 0.5); // "…ye do kalime doosre mein": the gold glow
const SINK0 = () => T("s4-tarazu", 1, 0.58); // the gold pan sinks (slow)
const DUSK0 = () => B("s4-tarazu") - 8; // dusk in the mandi (the ending), Hamid smiling, lips moving
const END0 = () => LN("s4-tarazu", 2) - 4;

type Place = "faceHook" | "mandi" | "faceLips" | "giant";
const placeAt = (f: number): Place => {
  if (f < WIDE0()) return "faceHook";
  if (f < LIPS0()) return "mandi";
  if (f < CARD0()) return "faceLips";
  if (f < DHK0()) return "mandi"; // behind the card: the balance at noon, blurred
  if (f < GIANT0()) return "faceLips";
  if (f < DUSK0()) return "giant";
  return "mandi";
};

// ------------------------------------------------------------------ the mandi's state
const { TARAZU, DROP, LANE, HEAP } = MANDI;
/** the balance after the drop: a heavy slam with a damped bounce, settling at +0.3 */
const mandiTilt = (f: number) => {
  if (f < DROPF()) return 0.02 * Math.sin(f / 11);
  const e = (f - DROPF()) / FPS;
  return 0.3 * (1 - Math.exp(-e * 4) * Math.cos(e * 10));
};
/** the giant balance: the heap pulls its pan down, then the gold glow sinks the other pan (slow motion) */
const giantTilt = (f: number) => {
  const down = 0.36 * ik(f, GIANT0() + 4, GLOW0() - 6);
  // slow motion: the gold pan takes the whole question line to go all the way down, a small settle at the end
  const sink = ik(f, SINK0(), LN("s4-tarazu", 2) + 26);
  const settle = f > LN("s4-tarazu", 2) + 26 ? 0.02 * Math.exp(-(f - LN("s4-tarazu", 2) - 26) / 12) * Math.sin((f - LN("s4-tarazu", 2)) / 3) : 0;
  return lerp(down, -0.42, sink) + settle + 0.008 * Math.sin(f / 13);
};
const headSackOf = (at: V3, h: number, k = 0): V3 => [at[0], h * 1.0 + 0.04 - k * 0.05, at[2]];

const mandiState = (f: number): MandiState => {
  const giant = f >= GIANT0() && f < DUSK0();
  const end = f >= DUSK0();
  const hs = hamidWorld(f);
  return {
    dusk: end ? 0.72 : giant ? lerp(0.5, 0.78, ck(f, GIANT0(), DUSK0())) : 0,
    tilt: end ? 0.3 + 0.01 * Math.sin(f / 17) : mandiTilt(f),
    left: f >= DROPF() ? 1 : 0,
    giant: giant ? ik(f, GIANT0() - 4, GIANT0() + 18) : 0,
    giantTilt: giantTilt(f),
    giantHeap: giant ? ik(f, GIANT0(), GLOW0() - 10) : 0,
    giantGlow: giant ? ik(f, GLOW0() - 4, GLOW0() + 14) : 0,
    headSack: hs?.sack ?? null,
    headSackRot: hs?.sackRot ?? 0,
  };
};

// ------------------------------------------------------------------ Hamid in the world
const HAMID_H = 1.72;
/** the sack he carries (null = none) */
type HamidW = { at: V3; face: V3; walk: number; carry: number; sack: V3 | null; sackRot: number };
const hamidWorld = (f: number): HamidW | null => {
  if (f >= WIDE0() && f < PAN0()) {
    // in from the heap to the balance with a sack on his head, then he swings it into the left pan
    const wk = ik(f, WIDE0() - 20, DROPF() - 12);
    const at: V3 = [lerp(-0.1, DROP[0] + 0.25, wk), 0, lerp(0.9, DROP[2] + 0.1, wk)];
    const low = ck(f, DROPF() - 12, DROPF());
    const head = headSackOf(at, HAMID_H, 0);
    const pan = panAt(TARAZU, 1, 0, -1);
    const sack: V3 | null = f < DROPF() ? [lerp(head[0], pan[0], io(low)), lerp(head[1], pan[1] + 0.05, io(low)) + Math.sin(low * Math.PI) * 0.18, lerp(head[2], pan[2], io(low))] : null;
    return { at, face: wk < 0.98 ? [-0.6, 0, -1] : [-0.2, 0, -1], walk: wk < 0.98 ? 1 : 0, carry: f < DROPF() - 12 ? 1 : 1 - low, sack, sackRot: 0.3 };
  }
  if (f >= LANE0() && f < LIPS0()) {
    // the lane past the masjid: he walks on with a sack, glances at the verandah
    const k = ck(f, LANE0() - 30, LIPS0() + 10);
    const at: V3 = [LANE[0], 0, lerp(LANE[2] + 2.6, LANE[2] - 1.4, k)];
    return { at, face: [0, 0, -1], walk: 1, carry: 1, sack: headSackOf(at, HAMID_H), sackRot: Math.PI / 2 };
  }
  if (f >= DUSK0()) {
    // dusk: he sits on the ground by the balance, the day's work done
    return { at: [0.9, 0, -0.6], face: [-0.25, 0, 1], walk: 0, carry: 0, sack: null, sackRot: 0 };
  }
  return null;
};
const hamidPose = (f: number, w: HamidW): Partial<MusafirPose> => {
  if (f >= DUSK0())
    return { ...base(f, 5), kneel: 0.92, lean: 4, headTilt: 3, armF: [24, 40], armB: [16, 30], brow: 0.25, mouth: "smile", talk: 0.35 + 0.35 * Math.abs(Math.sin(f / 3.2)), look: 0.3 } as Partial<MusafirPose>;
  const c = w.carry;
  const lips = f >= LANE0() ? 0.3 + 0.3 * Math.abs(Math.sin(f / 3)) : 0;
  return {
    ...base(f, 5),
    walk: w.walk,
    step: f / 7,
    lean: 6 + c * 4,
    headTilt: f >= LANE0() && f < LANE0() + 26 ? -10 : 4,
    armF: [lerp(14, 158, c), lerp(20, 62, c)],
    armB: [lerp(-8, 150, c), lerp(14, 70, c)],
    brow: -0.5,
    mouth: "neutral",
    talk: lips,
    sweat: 0.6,
    look: f >= LANE0() && f < LANE0() + 26 ? -0.8 : 0.1,
  } as Partial<MusafirPose>;
};

// a tasbeeh in a seated man's hand (forearm space)
const tasbeeh = (f: number, ph: number) => (
  <g transform="translate(0 16)">
    {Array.from({ length: 11 }, (_, i) => {
      const a = (i / 11) * Math.PI * 2 + (f / 20 + ph);
      return <circle key={i} cx={Math.cos(a) * 12} cy={22 + Math.sin(a) * 16} r={3.6} fill={i === 0 ? "#2f7a52" : "#7a4a2a"} stroke="#3a2210" strokeWidth={1} />;
    })}
  </g>
);

const actorsAt = (f: number): Puppet3DActor[] => {
  const p = placeAt(f);
  if (p !== "mandi") return [];
  if (f >= CARD0() && f < DHK0()) return []; // behind the card: the empty balance
  if (f >= PAN0() && f < MASJ0()) return []; // close on the empty pan
  const out: Puppet3DActor[] = [];
  if (f >= MASJ0() && f < LIPS0()) {
    // the men on the masjid verandah, sitting in dhikr with their tasbeeh
    [2.55, 3.2, 3.85].forEach((z, i) =>
      out.push({
        key: `zakir${i}`,
        at: [-8.45 - (i === 1 ? 0.3 : 0), 0.5, z],
        face: [1, 0, i === 0 ? 0.25 : i === 2 ? -0.25 : 0],
        h: 1.7,
        look: ZAKIRS[i],
        pose: { ...base(f, 21 + i), kneel: 0.92, lean: 4 + 3 * Math.sin(f / 24 + i), headTilt: 10 + 4 * Math.sin(f / 30 + i * 2), armF: [36, 74], armB: [24, 66], brow: 0.15, mouth: "neutral", talk: 0.2 + 0.2 * Math.abs(Math.sin(f / 4 + i)), eyeOpen: 0.25 } as Partial<MusafirPose>,
        holdF: tasbeeh(f, i),
        light: "l",
      }),
    );
  }
  const w = hamidWorld(f);
  if (w) out.push({ key: "hamid", at: w.at, face: w.face, h: HAMID_H, look: HAMID, pose: hamidPose(f, w), hero: true, light: f >= DUSK0() ? "l" : "r" });
  return out;
};

// ------------------------------------------------------------------ cameras
type ShotOut = { place: Place; shot: Shot; focus: V3; range: number };
const drift = (f: number, s: Shot, a = 0.03): Shot => ({ ...s, pos: [s.pos[0] + sn(f, 37) * a, s.pos[1] + sn(f, 29) * a * 0.7, s.pos[2] + sn(f, 43) * a * 0.5] });
/** a hit of camera shake when the sack lands */
const slam = (f: number) => {
  if (f < DROPF() || f > DROPF() + 14) return 0;
  const e = (f - DROPF()) / 14;
  return (1 - e) * 0.05 * Math.sin((f - DROPF()) * 2.4);
};

const mandiShot = (f: number): { shot: Shot; focus: V3; range: number } => {
  if (f < PAN0()) {
    // a low wide crane: the balance in the dust, he swings the sack into the left pan; slam
    const s = moveShot(f, WIDE0() - 6, PAN0(), sh([2.9, 1.1, 3.6], [-0.6, 1.5, -2.0], 46), sh([2.2, 2.3, 2.9], [-0.7, 1.2, -2.0], 42));
    const k = slam(f);
    return { shot: { ...drift(f, s, 0.02), pos: add(s.pos, [0, k, k * 0.5]) }, focus: [-0.9, 1.2, -1.8], range: 3 };
  }
  if (f < MASJ0()) {
    // close on the empty right pan as it rides up and sways
    const pan = panAt(TARAZU, 1, mandiTilt(f), 1);
    const s = moveShot(f, PAN0(), MASJ0(), sh(add(pan, [0.55, 0.95, 1.5]), add(pan, [-0.35, -0.1, -0.1]), 40), sh(add(pan, [0.4, 0.75, 1.1]), add(pan, [-0.2, -0.05, 0]), 36));
    return { shot: drift(f, s, 0.01), focus: pan, range: 1.2 };
  }
  if (f < LANE0()) {
    // the masjid verandah from the lane: men sitting in dhikr, a slow push in
    const s = moveShot(f, MASJ0(), LANE0(), sh([-1.4, 1.75, 3.6], [-8.8, 1.35, 3.2], 44), sh([-2.9, 1.55, 3.4], [-8.8, 1.25, 3.2], 42));
    return { shot: drift(f, s, 0.015), focus: [-8.6, 1.0, 3.2], range: 2.4 };
  }
  if (f < LIPS0()) {
    // over his shoulder as he walks past the masjid with the sack
    const w = hamidWorld(f);
    const at: V3 = w ? w.at : LANE;
    const s = sh(add(at, [0.8, 1.62, 3.1]), add(at, [-1.3, 1.45, -3.2]), 42);
    return { shot: drift(f, s, 0.02), focus: add(at, [-2, 1, -1]), range: 3 };
  }
  if (f < DHK0()) {
    // behind the Hadith card: a slow orbit round the balance at noon
    const k = ck(f, CARD0(), DHK0());
    const a = lerp(0.65, -0.3, k);
    const r = lerp(5.6, 4.6, io(ck(f, CARD1(), DHK0())));
    const pos: V3 = [TARAZU[0] + Math.sin(a) * r, lerp(1.4, 1.2, k), TARAZU[2] + Math.cos(a) * r];
    return { shot: sh(pos, add(TARAZU, [0, 1.7, 0]), 44), focus: add(TARAZU, [0, 1.7, 0]), range: f < CARD1() ? 0.25 : 3 };
  }
  // dusk: Hamid by the balance, a slow pull back and up through the ending
  const k = ck(f, DUSK0(), DUSK0() + 150);
  const e = Math.max(0, f - (DUSK0() + 150)) / 30;
  const pos: V3 = [lerp(1.9, 3.4, io(k)) + e * 0.05, lerp(1.15, 2.4, io(k)) + e * 0.05, lerp(2.6, 6.4, io(k)) + e * 0.2];
  return { shot: drift(f, sh(pos, [lerp(0.6, 0.1, k), lerp(0.85, 1.4, k), -1.2], lerp(38, 44, k)), 0.02), focus: [0.9, 0.8, -0.6], range: 3 };
};

const GIANT_CAM = (f: number): Shot => {
  const k = ck(f, GIANT0(), DUSK0());
  return sh([lerp(-1.5, 2.5, k), lerp(1.2, 1.7, k), lerp(9, 6.5, io(k))], [lerp(0, 3.5, io(k)), lerp(25, 27, k), MANDI.GIANT[2]], 60, lerp(-2, 1, k));
};

const shotAt = (f: number): ShotOut => {
  const p = placeAt(f);
  if (p === "mandi") return { place: p, ...mandiShot(f) };
  if (p === "giant") return { place: p, shot: GIANT_CAM(f), focus: [0, 26, MANDI.GIANT[2]], range: 200 };
  // close-ups: the mandi behind, softly out of focus
  return { place: p, shot: drift(f, sh([2.4, 0.9, 2.6], [-1.2, 1.6, -2.6], 36), 0.02), focus: [5, 1, 6], range: 0.2 };
};

// ------------------------------------------------------------------ 3D world
const World: React.FC<{ f: number; ov?: Shot; focusRange?: number }> = ({ f, ov, focusRange }) => {
  const t = f / 30;
  const so = shotAt(f);
  const shot = ov ?? so.shot;
  const actors = actorsAt(f);
  const dhikr = f >= DHK0() && f < GIANT0();
  const range = focusRange ?? so.range;
  return (
    <>
      <CameraRig shot={shot} />
      <Mandi t={t} cam={shot.pos} s={mandiState(f)} />
      {actors
        .filter((a) => a.at[1] < 0.1)
        .map((a) => (
          <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.24} opacity={0.3} />
        ))}
      <PostFX focus={dhikr ? shot.pos : so.focus} range={dhikr ? 0.05 : range} bloom={so.place === "giant" ? 0.6 : 0.45} saturation={0.2} contrast={0.14} brightness={0.01} />
    </>
  );
};

// ------------------------------------------------------------------ the 2D layer: puppets, close-ups
const SideLight: React.FC<{ f: number; color: string; cx?: number; cy?: number; o?: number; id: string; r?: number }> = ({ f, color, cx = 0.05, cy = 0.6, o = 0.35, id, r = 0.9 }) => (
  <>
    <defs>
      <radialGradient id={`dk-${id}`} cx={cx} cy={cy} r={r}>
        <stop offset="0" stopColor={color} stopOpacity={o * (0.9 + 0.1 * sn(f, 2.3))} />
        <stop offset="1" stopColor={color} stopOpacity={0} />
      </radialGradient>
    </defs>
    <rect width={VW} height={VH} fill={`url(#dk-${id})`} style={{ mixBlendMode: "screen" }} />
  </>
);
/** Noon dust in front of a close-up. */
const DustFront: React.FC<{ f: number; n?: number; o?: number }> = ({ f, n = 60, o = 0.5 }) => (
  <g opacity={o}>
    {Array.from({ length: n }, (_, i) => {
      const x = (((i * 211.7 + f * (0.6 + (i % 4) * 0.3)) % VW) + VW) % VW;
      const y = (((i * 389.3 - f * (0.4 + (i % 3) * 0.25)) % VH) + VH) % VH;
      const r = 2 + (i % 5) * 1.4;
      return <circle key={i} cx={x} cy={y} r={r} fill="#fff0cc" opacity={0.3 + 0.4 * Math.abs(Math.sin(i + f / 20))} />;
    })}
  </g>
);
/** The jute sack on his head in a close-up (face-local coordinates; the head centre is at about (0, -330), the top of
 * the head cloth at about -420). A lumpy sack with a tied ear, sitting on the head cloth. */
const Sack2D: React.FC<{ press?: number }> = ({ press = 0 }) => (
  <g transform={`translate(0 ${-505 + press * 8})`}>
    <path d="M -270 70 Q -300 -20 -250 -120 Q -170 -215 -10 -222 Q 170 -226 250 -140 Q 300 -50 275 60 Q 150 100 0 98 Q -150 100 -270 70 Z" fill="#c4a066" stroke="#5a3e1e" strokeWidth={7} strokeLinejoin="round" />
    <path d="M -262 -4 Q 0 34 268 -6" fill="none" stroke="#a8302a" strokeWidth={18} opacity={0.55} />
    <path d="M -258 24 Q 0 58 266 22" fill="none" stroke="#a8302a" strokeWidth={8} opacity={0.5} />
    {Array.from({ length: 20 }, (_, i) => (
      <line key={i} x1={-240 + i * 25} y1={-200 + Math.abs(i - 10) * 6} x2={-248 + i * 25} y2={84} stroke="#8a6a3a" strokeWidth={2} opacity={0.35} />
    ))}
    <path d="M -120 -150 q 60 30 130 -6" fill="none" stroke="#9a7a46" strokeWidth={5} opacity={0.6} />
    <path d="M 255 -120 q 62 -18 92 8 q -10 36 -70 36" fill="#b89458" stroke="#5a3e1e" strokeWidth={6} strokeLinejoin="round" />
    <path d="M 262 -96 l 22 -10" stroke="#5a3e1e" strokeWidth={6} strokeLinecap="round" />
    <ellipse cx={0} cy={88} rx={240} ry={18} fill="#3a2410" opacity={0.3} />
  </g>
);
/** Both arms raised, fists gripping the sack's lower corners (drawn over the body, under the sack). */
const ArmsUp: React.FC<{ press?: number }> = ({ press = 0 }) => {
  const skin = (HAMID as { skin?: string }).skin ?? "#b27a52";
  const arm = (sd: number) => {
    const sx = sd * 205,
      sy = -175;
    const ex = sd * (318 + press * 6),
      ey = -300;
    const hx = sd * 262,
      hy = -428 + press * 8;
    return (
      <g key={sd}>
        <path d={`M ${sx} ${sy} Q ${sd * 300} ${-230} ${ex} ${ey} Q ${sd * 300} ${-380} ${hx} ${hy}`} fill="none" stroke="#3a2a1a" strokeWidth={86} strokeLinecap="round" strokeLinejoin="round" />
        <path d={`M ${sx} ${sy} Q ${sd * 300} ${-230} ${ex} ${ey}`} fill="none" stroke={HAMID.robe} strokeWidth={74} strokeLinecap="round" />
        <path d={`M ${ex} ${ey} Q ${sd * 300} ${-380} ${hx} ${hy}`} fill="none" stroke={skin} strokeWidth={60} strokeLinecap="round" />
        <path d={`M ${sd * 300} ${-330} q ${-sd * 14} -20 ${-sd * 6} -44`} fill="none" stroke="#5a3a22" strokeWidth={4} opacity={0.5} />
        <ellipse cx={hx} cy={hy - 6} rx={42} ry={36} fill={skin} stroke="#3a2a1a" strokeWidth={6} />
        {[0, 1, 2].map((k) => (
          <path key={k} d={`M ${hx - sd * 30} ${hy - 30 + k * 18} q ${sd * 22} -6 ${sd * 40} 2`} fill="none" stroke="#3a2a1a" strokeWidth={4} opacity={0.6} />
        ))}
      </g>
    );
  };
  return <g>{[-1, 1].map(arm)}</g>;
};
/** Sweat beads on the temples, slipping down. */
const Sweat: React.FC<{ f: number }> = ({ f }) => (
  <g>
    {[
      [-118, -360, 0],
      [104, -372, 7],
      [-70, -410, 15],
      [128, -300, 22],
    ].map(([x, y, ph], i) => {
      const k = (((f + ph * 3) / 45) % 1 + 1) % 1;
      return <path key={i} d={`M ${x} ${y + k * 60} q -8 14 0 20 q 8 -6 0 -20 Z`} fill="#eaf4ff" stroke="#6a8aa0" strokeWidth={2} opacity={0.85 * Math.sin(k * Math.PI)} />;
    })}
  </g>
);

const FaceCU: React.FC<{ f: number; a: number; b: number; p: Partial<FrontPose>; push?: number; dark?: number; y?: number; s0?: number; sack?: number; light?: "l" | "r"; arms?: boolean }> = ({
  f,
  a,
  b,
  p,
  push = 0.2,
  dark = 0.25,
  y = 1580,
  s0 = 1.7,
  sack = 0,
  light = "r",
  arms = false,
}) => {
  const k = ck(f, a, b);
  const s = s0 + push * io(k);
  const x = VW / 2 + sn(f, 46) * 12 + (1 - io(k)) * 18;
  const yy = y + sn(f, 53) * 6;
  return (
    <>
      <rect width={VW} height={VH} fill="#1a120a" opacity={dark} />
      <g transform={`translate(${x} ${yy})`}>
        <MusafirFront x={0} y={0} s={s} look={HAMID} pose={{ t: f / 30, eyeOpen: blink(f, 5), ...p }} light={light} />
        {sack > 0 && (
          <g transform={`scale(${s})`}>
            {arms && <ArmsUp press={sack} />}
            {arms && <Sweat f={f} />}
            <g transform={`rotate(${p.tilt ?? 0} 0 -330)`}>
              <Sack2D press={sack} />
            </g>
          </g>
        )}
      </g>
    </>
  );
};

/** His lips in macro: the face pushed in so the mouth sits near the middle of the frame. */
const LipsCU: React.FC<{ f: number; a: number; b: number; replay?: boolean }> = ({ f, a, b, replay }) => {
  const talk = Math.sin(f / 2.2) > 0.1 ? 0.12 + 0.18 * Math.abs(Math.sin(f / 3.7)) : 0;
  return (
    <>
      <FaceCU f={f} a={a} b={b} s0={4.4} push={0.35} y={2120} dark={0.2} sack={1} arms p={{ brow: -0.45, wide: 0, lookX: 0.05, lookY: 0.1, mouth: "neutral", talk, tilt: 3, turn: 0.06, eyeOpen: replay ? 0.55 : blink(f, 5) }} />
      <SideLight f={f} id="lips" color="#ffcf7a" cx={0.85} cy={0.15} r={0.9} o={0.4} />
      <DustFront f={f} n={50} o={0.45} />
    </>
  );
};

const Picture: React.FC<{ f: number; ctx?: SceneCtx }> = ({ f }) => {
  const p = placeAt(f);
  if (p === "faceHook") {
    // low and close: the sack pressing down on his head, the strain, sweat in the noon dust
    const strain = 0.5 + 0.5 * Math.sin(f / 5);
    return (
      <>
        <FaceCU f={f} a={0} b={WIDE0()} s0={1.7} push={0.3} y={1720} dark={0.18} sack={strain} arms p={{ brow: -1, wide: 0, eyeOpen: lerp(0.7, 0.4, strain), lookX: -0.1, lookY: -0.5, mouth: "pant", tilt: -3 + strain * 2, turn: -0.06 }} />
        <SideLight f={f} id="sun" color="#fff0c0" cx={0.9} cy={0.05} r={0.95} o={0.5} />
        <DustFront f={f} n={70} o={0.55} />
      </>
    );
  }
  if (p === "faceLips") return <LipsCU f={f} a={f < CARD0() ? LIPS0() : DHK0()} b={f < CARD0() ? CARD0() : GIANT0()} replay={f >= DHK0()} />;
  const actors = actorsAt(f);
  if (!actors.length) return null;
  const dusk = f >= DUSK0();
  return <Puppets3D shot={shotAt(f).shot} actors={actors} heroMinPx={0} filter={() => (dusk ? "brightness(0.82) saturate(1.0)" : "brightness(0.96) saturate(0.95)")} />;
};

// ------------------------------------------------------------------ Hadith card (Arabic from films/do-halke-kalime/source.md, Bukhari 7563)
const CARDS = (): CardDef[] => [
  {
    from: CARD0(),
    to: CARD1(),
    arabic: ["كَلِمَتَانِ حَبِيبَتَانِ إِلَى الرَّحْمَنِ", "خَفِيفَتَانِ عَلَى اللِّسَانِ", "ثَقِيلَتَانِ فِي الْمِيزَانِ"],
    translit: "Kalimataani habeebataani ilar-Rahmaan, khafeefataani alal-lisaan, thaqeelataani fil-meezaan.",
    tarjuma: { ur: "Do kalime Rahman ko pyare hain, zubaan par halke, tarazu mein bhaari.", en: "Two phrases beloved to the Most Merciful, light on the tongue, heavy on the scale." },
  },
];
const cardAt = (f: number) => CARDS().find((c) => f >= c.from && f < c.to);
const CardLayer: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  useAmiriQuran();
  const c = cardAt(f);
  if (!c) return null;
  const k = Math.min(interpolate(f, [c.from, c.from + 12], [0, 1], { extrapolateRight: "clamp" }), interpolate(f, [c.to - 10, c.to], [1, 0], { extrapolateLeft: "clamp" }));
  const sweep = interpolate(f, [c.from + 6, LN("s3-hadith", 1) - 4], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const push = 1 + 0.07 * interpolate(f, [c.from, c.to], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", inset: 0, transform: `scale(${push})`, transformOrigin: "50% 42%" }}>
      <HadithCard c={c} lang={lang} k={k} t={f / 30} sweep={sweep} source="Sahih al-Bukhari 7563 · 6406" arSize={86} trSize={54} />
    </div>
  );
};

/** After the card: the meaning in three big beats over the real balance. */
const MEANING = [
  { k: 0.0, t: { ur: "Do kalime…", en: "Two phrases…" }, c: "#ffffff", size: 96 },
  { k: 0.2, t: { ur: "zubaan par HALKE", en: "LIGHT on the tongue" }, c: "#fff4d8", size: 104 },
  { k: 0.45, t: { ur: "tarazu mein BHAARI", en: "HEAVY on the scale" }, c: "#ffd25a", size: 116 },
  { k: 0.72, t: { ur: "Rahman ko pyare", en: "beloved to the Most Merciful" }, c: "#ffe9a8", size: 88 },
];
const MeaningLayer: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const a = CARD1(),
    b = DHK0() - 6;
  if (f < a || f >= b) return null;
  const n = LEN("s3-hadith", 1);
  const l0 = LN("s3-hadith", 1);
  const out = 1 - ck(f, b - 8, b);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-start", paddingTop: 230, opacity: out }}>
      {MEANING.map((m, i) => {
        const at = l0 + m.k * n;
        if (f < at - 2) return null;
        const kk = ik(f, at - 2, at + 8);
        return (
          <div key={i} style={{ ...textStyle(m.size, m.c), maxWidth: 1000, lineHeight: 1.08, marginTop: i ? 18 : 0, opacity: kk, transform: `translateY(${(1 - kk) * 30}px) scale(${lerp(0.92, 1, kk)})` }}>
            {tr(lang, m.t)}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ the two phrases, big over blur
const DHIKR = [
  { ar: ["سُبْحَانَ اللَّهِ", "وَبِحَمْدِهِ"], ro: "SubhanAllahi wa bihamdihi", m: { ur: "Allah paak hai, apni taareef ke saath", en: "Glory be to Allah, and praise be to Him" } },
  { ar: ["سُبْحَانَ اللَّهِ", "الْعَظِيمِ"], ro: "SubhanAllahil Azeem", m: { ur: "Allah paak hai, sabse azeem", en: "Glory be to Allah, the Most Great" } },
];
// second phrase start inside s4-tarazu#0 in seconds (public/voice/<id>/timing.json words); the first starts with the line
const DK: Record<Lang, number> = { ur: 2.4, en: 1.92 };
const dhikrAt = (f: number, lang: Lang = "ur") => {
  const a = LN("s4-tarazu", 0) - 5;
  const m = LN("s4-tarazu", 0) + Math.round((DK[lang] ?? DK.ur) * FPS) - 5;
  const b = GIANT0() - 2;
  if (f >= a && f < m) return { i: 0, k: ck(f, a, m) };
  if (f >= m && f < b) return { i: 1, k: ck(f, m, b) };
  return null;
};
const textStyle = (size: number, color = "#ffd25a"): React.CSSProperties => ({
  fontFamily: "Inter, 'DejaVu Sans', sans-serif",
  fontWeight: 900,
  fontSize: size,
  color,
  textAlign: "center",
  WebkitTextStroke: `${Math.round(size / 9)}px #14100a`,
  paintOrder: "stroke fill",
  textShadow: "0 8px 18px rgba(0,0,0,0.5)",
});
const DhikrLayer: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  useAmiriQuran();
  const a = DHK0() - 6,
    b = GIANT0();
  if (f < a || f >= b) return null;
  const veil = Math.min(ck(f, a, a + 6), 1 - ck(f, b - 6, b));
  const d = dhikrAt(f, lang);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ backdropFilter: `blur(${24 * veil}px)`, WebkitBackdropFilter: `blur(${24 * veil}px)`, background: `radial-gradient(circle at 50% 46%, rgba(40,24,8,${0.5 * veil}) 0%, rgba(12,7,2,${0.8 * veil}) 100%)` }} />
      {d &&
        (() => {
          const w = DHIKR[d.i];
          const inK = io(ck(d.k, 0, 0.14));
          const outK = 1 - io(ck(d.k, 0.9, 1));
          const op = inK * outK * veil;
          const sc = lerp(0.9, 1, inK) + 0.03 * d.k;
          return (
            <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: op }}>
              {Array.from({ length: 14 }, (_, j) => {
                const ang = (j / 14) * Math.PI * 2 + d.k * 0.6;
                const r = 400 + 110 * d.k + (j % 3) * 34;
                return <div key={j} style={{ position: "absolute", left: VW / 2 + Math.cos(ang) * r - 5, top: VH * 0.45 + Math.sin(ang) * r * 0.7 - 5, width: 10, height: 10, borderRadius: 10, background: "#ffe6a0", boxShadow: "0 0 14px #ffc860", opacity: 0.4 + 0.4 * Math.sin(j + f / 6) }} />;
              })}
              <div style={{ transform: `scale(${sc})`, textAlign: "center", marginTop: -80, width: VW - 40, padding: "30px 0 60px", borderRadius: 60, background: "radial-gradient(ellipse at 50% 50%, rgba(16,9,2,0.7) 0%, rgba(16,9,2,0.45) 65%, rgba(16,9,2,0) 100%)" }}>
                {w.ar.map((x, i) => (
                  <div key={i} style={{ fontFamily: "AmiriQuran, serif", fontSize: 170, lineHeight: 1.75, direction: "rtl", whiteSpace: "nowrap", color: "#ffe9a8", textShadow: "0 6px 0 #6a3a08, 0 0 46px rgba(255,190,80,0.85), 0 0 110px rgba(255,160,40,0.5)" }}>
                    {x}
                  </div>
                ))}
                <div style={{ ...textStyle(Math.min(110, Math.round(1000 / (w.ro.length * 0.6)))), color: "#ffd84a", marginTop: 34 }}>{w.ro}</div>
                <div style={{ fontFamily: "Inter, 'DejaVu Sans', sans-serif", fontWeight: 800, fontSize: 54, color: "#fff6e2", marginTop: 20, textShadow: "0 3px 12px rgba(0,0,0,0.9)" }}>{tr(lang, w.m)}</div>
              </div>
            </AbsoluteFill>
          );
        })()}
    </AbsoluteFill>
  );
};

/** The two phrases glowing on the giant balance's gold pan (projected from the 3D pan). */
const GiantLabel: React.FC<{ f: number }> = ({ f }) => {
  useAmiriQuran();
  if (f < GLOW0() - 4 || f >= DUSK0()) return null;
  const shot = GIANT_CAM(f);
  const pan = panAt(MANDI.GIANT, MANDI.GIANT_S, giantTilt(f), 1);
  const pp = project(shotCamera(shot, VW, VH), add(pan, [0, 3.2, 0]), VW, VH);
  const k = Math.min(ik(f, GLOW0() - 4, GLOW0() + 12), 1 - ck(f, DUSK0() - 8, DUSK0()));
  return (
    <div style={{ position: "absolute", left: pp.x - 300, top: pp.y - 210, width: 600, textAlign: "center", opacity: k, transform: `scale(${lerp(0.85, 1, k)})` }}>
      {["سُبْحَانَ اللَّهِ وَبِحَمْدِهِ", "سُبْحَانَ اللَّهِ الْعَظِيمِ"].map((x, i) => (
        <div key={i} style={{ fontFamily: "AmiriQuran, serif", fontSize: 74, lineHeight: 1.5, direction: "rtl", whiteSpace: "nowrap", color: "#fff1c0", textShadow: "0 0 18px rgba(255,200,90,0.95), 0 0 46px rgba(255,170,60,0.7), 0 3px 0 #6a3a08" }}>
          {x}
        </div>
      ))}
    </div>
  );
};

// ------------------------------------------------------------------ overlay
/** Soft dips where the place changes (~0.4 s). */
const DIPS = (): { at: number; col: string; w: number }[] => [
  { at: WIDE0(), col: "#f4e6c8", w: 6 },
  { at: MASJ0(), col: "#f4e6c8", w: 7 },
  { at: LIPS0(), col: "#2c2014", w: 6 },
  { at: CARD0(), col: "#2c2014", w: 6 },
  { at: GIANT0(), col: "#ffd8a0", w: 8 },
  { at: DUSK0(), col: "#3a2414", w: 8 },
];
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  useAmiriQuran();
  const dip = Math.max(0, ...DIPS().map((d) => 1 - Math.abs(f - d.at) / d.w));
  const dipCol = DIPS().reduce((b, d) => (Math.abs(f - d.at) < Math.abs(f - b.at) ? d : b)).col;
  const hookEnd = MASJ0() - 6;
  const hookOn = f < WIDE0() || (f >= PAN0() && f < hookEnd);
  return (
    <AbsoluteFill>
      {hookOn && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 150, opacity: f < WIDE0() ? interpolate(f, [0, 3, WIDE0() - 4, WIDE0()], [0.9, 1, 1, 0], { extrapolateRight: "clamp" }) : interpolate(f, [PAN0(), PAN0() + 8, hookEnd - 8, hookEnd], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
          <div style={{ ...textStyle(104, "#ffe28a"), maxWidth: 1000, lineHeight: 1.04 }}>{tr(lang, { ur: "Sabse bhaari cheez…", en: "The heaviest thing…" })}</div>
          <div style={{ ...textStyle(118, "#ffffff"), maxWidth: 1000, lineHeight: 1.04, marginTop: 6 }}>{tr(lang, { ur: "wazan ZERO?", en: "weighed ZERO?" })}</div>
          {f < WIDE0() && <div style={{ ...textStyle(40, "#f2f0e2"), WebkitTextStroke: "5px #14100a", marginTop: 26, maxWidth: 900 }}>{tr(lang, { ur: "(Jo kehte hain “waqt nahi”… ye unke liye)", en: "(For everyone who says “I have no time”)" })}</div>}
        </AbsoluteFill>
      )}
      {f >= WIDE0() && f < PAN0() && (
        <AbsoluteFill style={{ alignItems: "flex-start", justifyContent: "flex-start", padding: "120px 0 0 70px", opacity: interpolate(f, [WIDE0() + 4, WIDE0() + 14, PAN0() - 10, PAN0()], [0, 0.9, 0.9, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
          <div style={{ ...textStyle(40, "#f2f0e2"), WebkitTextStroke: "5px #14100a", letterSpacing: 2 }}>{tr(lang, { ur: "EK MISAAL", en: "AN EXAMPLE" })}</div>
        </AbsoluteFill>
      )}
      <CardLayer f={f} lang={lang} />
      <MeaningLayer f={f} lang={lang} />
      <DhikrLayer f={f} lang={lang} />
      <GiantLabel f={f} />
      {f >= END0() && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 170, opacity: Math.min(1, (f - END0()) / 12) }}>
          <div style={{ ...textStyle(88), maxWidth: 1000, lineHeight: 1.08 }}>{tr(lang, { ur: "Aur aap… aaj kitni baar kahenge?", en: "And you… how many times will you say them today?" })}</div>
          <div style={{ ...textStyle(34, "#f2f0e2"), WebkitTextStroke: "4px #14100a", marginTop: 18, maxWidth: 900 }}>Sahih al-Bukhari 7563 · 6406</div>
        </AbsoluteFill>
      )}
      {dip > 0 && <AbsoluteFill style={{ background: dipCol, opacity: io(dip) * 0.85 }} />}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ cover (a real frame + the gold Arabic card)
const FilmCover: React.FC<{ lang: Lang }> = ({ lang }) => {
  useAmiriQuran();
  const f = Math.round(WIDE0() * 0.5);
  const shot = shotAt(f).shot;
  return (
    <AbsoluteFill style={{ background: "#1a140c" }}>
      <World3D w={VW} h={VH}>
        <World f={f} ov={shot} focusRange={0.2} />
      </World3D>
      <AbsoluteFill>
        <svg width={VW} height={VH}>
          <FaceCU f={f} a={0} b={WIDE0()} s0={1.75} push={0} y={1800} dark={0.15} sack={0.6} arms p={{ brow: -1, wide: 0, lookX: 0.1, lookY: -0.5, mouth: "pant", tilt: -2, turn: -0.05, eyeOpen: 0.55 }} />
          <SideLight f={0} id="cover" color="#fff0c0" cx={0.9} cy={0.05} r={0.95} o={0.5} />
          <DustFront f={9} n={70} o={0.5} />
        </svg>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(rgba(16,10,4,0.75) 0%, rgba(16,10,4,0) 26%, rgba(16,10,4,0) 72%, rgba(16,10,4,0.5) 100%)" }} />
      <AbsoluteFill style={{ alignItems: "center", paddingTop: 80 }}>
        <div style={{ ...textStyle(96, "#ffe28a"), maxWidth: 1000, lineHeight: 1.04 }}>{tr(lang, { ur: "Sabse bhaari…", en: "The heaviest…" })}</div>
        <div style={{ ...textStyle(112, "#ffffff"), maxWidth: 1000, lineHeight: 1.04 }}>{tr(lang, { ur: "wazan ZERO?", en: "weighed ZERO?" })}</div>
      </AbsoluteFill>
      <div style={{ position: "absolute", left: 70, right: 70, top: 330, height: 380, borderRadius: 30, background: "#d8a032", padding: 14, boxShadow: "0 30px 60px rgba(0,0,0,0.55), 0 0 90px rgba(255,200,120,0.4)" }}>
        <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: 20, background: "radial-gradient(circle at 50% 50%, #fffaf0 0%, #fbefd4 70%, #f3dfb6 100%)" }}>
          <div style={{ position: "absolute", inset: 18, borderRadius: 12, border: "4px solid #d8a032" }} />
          <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", paddingBottom: 56 }}>
            {["سُبْحَانَ اللَّهِ وَبِحَمْدِهِ", "سُبْحَانَ اللَّهِ الْعَظِيمِ"].map((x, i) => (
              <div key={i} style={{ fontFamily: "AmiriQuran, serif", fontSize: 72, lineHeight: 1.5, direction: "rtl", color: "#8a5206", textShadow: "0 2px 0 #fff6dc, 0 0 18px rgba(255,190,90,0.5)" }}>
                {x}
              </div>
            ))}
            <div style={{ position: "absolute", bottom: 26, fontFamily: "Inter, 'DejaVu Sans', sans-serif", fontWeight: 800, fontSize: 28, color: "#a87420", letterSpacing: 1 }}>Sahih al-Bukhari 7563</div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (real CC0 recordings in public/sfx/real)
const sfx = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const sfxList = (): FilmVisuals["sfx"] => [
  sfx("strain.mp3", 0, 0.3, WIDE0()),
  sfx("heartbeat-slow.mp3", 0, 0.18, WIDE0()),
  sfx("crowd-murmur.mp3", 0, 0.12, LIPS0()),
  sfx("crows.mp3", WIDE0(), 0.1, MASJ0()),
  sfx("step-sand.mp3", WIDE0(), 0.22, DROPF() - 10),
  sfx("sand-thud.mp3", DROPF() - 2, 0.55),
  sfx("chain-jingle.mp3", DROPF(), 0.35),
  sfx("chain-jingle.mp3", PAN0() + 4, 0.18),
  sfx("pigeon.mp3", MASJ0(), 0.16, LANE0() + 20),
  sfx("whisper.mp3", MASJ0() + 6, 0.14, LANE0()),
  sfx("step-sand.mp3", LANE0(), 0.2, LIPS0()),
  sfx("whisper.mp3", LIPS0(), 0.2, CARD0()),
  sfx("breeze.mp3", CARD0(), 0.14, DHK0()),
  sfx("magic-shimmer.mp3", DHK0(), 0.24),
  sfx("rumble.mp3", GIANT0(), 0.22, GLOW0()),
  sfx("grain-pour.mp3", GIANT0() + 4, 0.26, GLOW0()),
  sfx("magic-shimmer.mp3", GLOW0() - 4, 0.3),
  sfx("chain-jingle.mp3", SINK0(), 0.3),
  sfx("rock-impact.mp3", SINK0() + 40, 0.3),
  sfx("crickets.mp3", DUSK0(), 0.14, B("s4-tarazu") + 300),
  sfx("breeze.mp3", DUSK0(), 0.12, B("s4-tarazu") + 300),
  { file: "sfx/chime.wav", at: END0(), volume: 0.3 },
];

const beatsOf = (id: SId) => Object.keys(L).filter((k) => k.startsWith(id + "#")).sort().map((k) => L[k]);
const scene = (id: SId): SceneVisual => ({
  nominal: [A(id), B(id)],
  beats: beatsOf(id),
  world: (f) => <World f={f} />,
  render: (f, ctx) => <Picture f={f} ctx={ctx} />,
});

export const doHalkeKalimeVisuals: FilmVisuals = {
  scenes: Object.fromEntries(SIDS.map((id) => [id, scene(id)])),
  sfx: sfxList(),
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
  thumbnails: [FilmCover],
  noCaptions: (f) => !!cardAt(f) || (f >= CARD1() && f < DHK0()) || (f >= DHK0() - 6 && f < GIANT0()) || f < WIDE0() || (f >= PAN0() && f < MASJ0()),
  inspect: (f: number) => {
    const p = placeAt(f);
    if (cardAt(f) || p === "giant") return null;
    const a = actorsAt(f);
    return {
      closeUp: p === "faceHook" || p === "faceLips",
      shot: shotAt(f).shot,
      actors: a.map((x) => ({ key: x.key, at: x.at, h: x.pose.kneel ? x.h * 0.62 : x.h, face: x.face })),
      solids: [],
    };
  },
};

// ------------------------------------------------------------------ turnaround sheet (docs/turnarounds/do-halke-kalime-1.jpg)
export const DoHalkeKalimeSheet: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(#efe2c4, #c8a676)" }}>
    <svg width={1920} height={1080}>
      {[
        { brow: 0, mouth: "neutral", lookX: 0, turn: 0 },
        { brow: -1, mouth: "pant", lookX: -0.2, turn: -0.1 },
        { brow: 0.3, mouth: "smile", lookX: 0.2, turn: 0.12 },
      ].map((pp, c) => (
        <g key={c} transform={`translate(${220 + c * 340} 880)`}>
          <MusafirFront x={0} y={0} s={0.6} look={HAMID} pose={{ t: 0, eyeOpen: 1, ...(pp as Partial<FrontPose>) }} light="r" />
        </g>
      ))}
      {ZAKIRS.map((lk, c) => (
        <g key={`z${c}`} transform={`translate(${1180 + c * 260} 880)`}>
          <MusafirFront x={0} y={0} s={0.5} look={lk} pose={{ t: 0, eyeOpen: 0.3, brow: 0.15, mouth: "neutral" }} light="l" />
        </g>
      ))}
    </svg>
  </AbsoluteFill>
);
