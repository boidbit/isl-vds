// Sheher ke kinare se daudta Aadmi (sheher-ke-kinare-daudta-aadmi, Surah Yaseen 36:20-27): a man runs out of the far
// gate of a walled old city shouting to his people, stands in the square and speaks, the crowd closes in, and only
// his shadow is left on the wall. Hybrid 3D (three.js city, Shehr3D) with our 2D cut-outs (Puppets3D). No tilawat on
// screen (owner, 2026-12-09): only the reference. No prophet or Allah is drawn: the messengers are never shown.
// Nominal frames = the Urdu voice (SheherKinareClock.ts, scripts/voice-clock.py).

import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx, type SceneVisual } from "../film/types";
import { CameraRig, Blob, moveShot, PostFX, type Shot, type V3 } from "../../three-d/library/World3D";
import { ShehrSet, WallShadow, SHEHR } from "../../three-d/library/Shehr3D";
import { Puppets3D, type Puppet3DActor } from "../library/Puppet3D";
import type { Look, MusafirPose } from "../Musafir";
import { HERO, LEADER, C1, C2, C3, C4, C5 } from "./SheherKinareLooks";
import { R, L } from "./SheherKinareClock";

type SId = keyof typeof R;
const SIDS = Object.keys(R) as SId[];
const sidAt = (f: number): SId => SIDS.find((k) => f >= R[k][0] && f < R[k][1]) ?? SIDS[SIDS.length - 1];
const A = (id: SId) => R[id][0];
const B = (id: SId) => R[id][1];
const ck = (f: number, a: number, b: number) => Math.max(0, Math.min(1, (f - a) / Math.max(1, b - a)));
const io = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const sn = (f: number, p: number, ph = 0) => Math.sin(f / p + ph);

// ------------------------------------------------------------------ key moments (nominal frames)
const RUN_END = 170; // the runner reaches the square and stops
const KNEEL0 = A("s5-parchhai") + 10; // the crowd closes in, he sinks behind them
const HIDE = A("s5-parchhai") + 110; // gone behind the crowd: only the shadow is left
const WALK_AWAY0 = A("s6-aakhri"); // the crowd turns and walks north, out of the square
const SQ_Z = -20; // where the man stands and the shadow falls (the square's north half)

// ------------------------------------------------------------------ camera (one world, moves in every scene)
const sh = (pos: V3, at: V3, fov = 40): Shot => ({ pos, at, fov });
const SEGS: { a: number; b: number; s0: Shot; s1: Shot }[] = [
  // s1: low on the square, the gate ahead: he comes out of the arch straight at us, the lens dollies in
  { a: A("s1-hook"), b: B("s1-hook"), s0: sh([0.6, 1.3, -11], [0, 1.5, -44], 38), s1: sh([0.2, 1.3, -16], [0, 1.7, -30], 40) },
  // s2: a crane from the roofs down into the square where the people gather
  { a: A("s2-shehr"), b: B("s2-shehr"), s0: sh([9, 20, -2], [0, 0, -34], 46), s1: sh([5, 8, -6], [0, 1.5, -22], 44) },
  // s3: over the backs of the crowd, a push-in on the man who speaks
  { a: A("s3-sach"), b: B("s3-sach"), s0: sh([0.1, 1.9, -1.2], [0, 1.7, -18], 40), s1: sh([0, 1.9, -2.0], [0, 1.7, -17.5], 36) },
  // s4: the crowd surges; the camera swings round to the side
  { a: A("s4-qaum"), b: B("s4-qaum"), s0: sh([-1.2, 2.1, -3.0], [0, 1.6, -13.5], 44), s1: sh([1.2, 2.3, -4.0], [0, 1.6, -14], 44) },
  // s5: the cry: the camera turns to the east wall where the shadow rises
  { a: A("s5-parchhai"), b: B("s5-parchhai"), s0: sh([-0.6, 1.9, -2.6], [0.4, 2.0, -14], 46), s1: sh([-1.6, 1.8, -8.0], [6.6, 2.9, -18.2], 38) },
  // s6: the crowd walks away north; the camera cranes up over the square
  { a: A("s6-aakhri"), b: B("s6-aakhri"), s0: sh([-0.4, 2.3, -1.6], [0, 2.4, -15], 46), s1: sh([-0.5, 9, -7], [1, 5, -21], 48) },
  // s7: the dawn comes through the gate; a slow push over the shadow
  { a: A("s7-sawaal"), b: B("s7-sawaal"), s0: sh([-3, 1.6, -9], [1, 2.0, -24], 40), s1: sh([0, 1.6, -10], [0, 3.5, -45], 40) },
];
const shotAt = (f: number): Shot => {
  const s = SEGS.find((x) => f >= x.a && f < x.b) ?? SEGS[SEGS.length - 1];
  const m = moveShot(Math.min(f, s.b), s.a, s.b, s.s0, s.s1);
  // a breathing drift so no shot is ever still
  return { ...m, pos: [m.pos[0] + sn(f, 38) * 0.03, m.pos[1] + sn(f, 27) * 0.02, m.pos[2]] };
};

// ------------------------------------------------------------------ people
const base = (f: number, rate: number): Partial<MusafirPose> => ({ time: f / 30, step: (f / 30) * Math.PI * 2 * rate });

/** The runner: out of the far gate, into the square, shouts, sinks behind the crowd. */
const heroAt = (f: number): V3 => {
  if (f < RUN_END) return [0, 0, lerp(SHEHR.GATE_Z + 3, -22, io(ck(f, 0, RUN_END)))];
  if (f < A("s2-shehr")) return [0, 0, -22];
  return [0, 0, lerp(-22, SQ_Z, io(ck(f, A("s2-shehr") + 20, A("s2-shehr") + 150)))];
};
const heroActor = (f: number, talk: number): Puppet3DActor | null => {
  if (f >= HIDE) return null;
  const running = f < RUN_END;
  const kneel = ck(f, KNEEL0, KNEEL0 + 50);
  const shout = f >= 127 && f < 250;
  return {
    key: "hero",
    at: heroAt(f),
    face: [0, 0, 1],
    h: 1.8,
    look: HERO,
    hero: true,
    pose: {
      ...base(f, running ? 2.8 : 1.4),
      walk: running ? 1 : 0,
      lean: running ? 12 : 2 - 10 * kneel,
      kneel: kneel * 0.9,
      headTilt: shout ? -10 : 4,
      armF: running ? [60 + sn(f, 4) * 30, 90] : shout ? [150, 150] : [8 + sn(f, 30) * 4, 10],
      armB: running ? [-50 + sn(f, 4, 2) * 30, 80] : [-6, 8],
      mouth: shout ? "open" : "neutral",
      talk,
      sweat: running ? 0.6 : 0.3,
      brow: shout ? 0.8 : -0.3,
    },
  };
};

type CrowdDef = { key: string; look: Partial<Look>; x: number; z: number; ex: number; leader?: boolean };
const CROWD: CrowdDef[] = [
  { key: "c1", look: C1, x: -1.5, z: -12.6, ex: -2.2 },
  { key: "c2", look: C2, x: -0.7, z: -11.6, ex: -1.0 },
  { key: "c3", look: C3, x: 0.6, z: -12.0, ex: 1.0 },
  { key: "c4", look: C4, x: 1.5, z: -13.1, ex: 2.0 },
  { key: "ld", look: LEADER, x: 0.0, z: -14.8, ex: 0.2, leader: true },
  { key: "c5", look: C5, x: -1.0, z: -15.1, ex: -1.8 },
];
const crowdActor = (f: number, c: CrowdDef, i: number): Puppet3DActor => {
  // they come in from the south street (s2), stagger a little
  const arrive = io(ck(f, A("s2-shehr") + 20 + i * 12, A("s2-shehr") + 170 + i * 12));
  const surge = -2.6 * io(ck(f, A("s4-qaum"), B("s4-qaum") - 10));
  const away = -1.6 * (Math.max(0, f - WALK_AWAY0) / 30);
  const z = lerp(6, c.z, arrive) + (f >= A("s4-qaum") ? surge : 0) + (f >= WALK_AWAY0 ? away : 0);
  const x = lerp(c.ex, c.x, arrive);
  const moving = (arrive > 0 && arrive < 1) || (f >= A("s4-qaum") && f < B("s4-qaum")) || f >= WALK_AWAY0;
  const raised = f >= KNEEL0 && f < B("s5-parchhai") + 40;
  return {
    key: c.key,
    at: [x, 0, z],
    face: [0, 0, -1],
    h: 1.76,
    look: c.look,
    pose: {
      ...base(f, 2.0),
      walk: moving ? 1 : 0,
      armF: raised ? (c.leader ? [150, 165] : [125 + sn(f, 6, i) * 8, 140]) : [6 + sn(f, 30, i) * 4, 10],
      armB: raised ? [120, 150] : [-6 + sn(f, 30, i + 2) * 3, 8],
      mouth: raised ? "open" : "neutral",
      brow: raised ? 0.6 : 0,
      sweat: moving ? 0.4 : 0,
    },
  };
};

const actorsAt = (f: number, ctx: SceneCtx): Puppet3DActor[] => {
  const out: Puppet3DActor[] = [];
  const h = heroActor(f, ctx.talk("shakhs"));
  if (h) out.push(h);
  CROWD.forEach((c, i) => out.push(crowdActor(f, c, i)));
  return out;
};

/** The shadow of the man and his raised arm on the square's east wall: it rises with the cry and stays. */
const shadowK = (f: number) => ck(f, A("s5-parchhai") + 30, A("s5-parchhai") + 100);

// ------------------------------------------------------------------ 3D world (under the picture)
const World: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  const t = f / 30;
  const shot = shotAt(f);
  const actors = actorsAt(f, ctx);
  return (
    <>
      <CameraRig shot={shot} />
      <ShehrSet t={t} />
      <WallShadow z={SQ_Z} k={shadowK(f)} s={1.5} />
      {actors.map((a) => (
        <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.26} opacity={0.34} />
      ))}
      <PostFX focus={[0, 1.6, SQ_Z]} range={5} bloom={0.4} saturation={0.1} contrast={0.08} brightness={0.04} />
    </>
  );
};

// ------------------------------------------------------------------ 2D cut-outs (over the world)
const Picture: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => <Puppets3D shot={shotAt(f)} actors={actorsAt(f, ctx)} />;

// ------------------------------------------------------------------ overlay (hook question, end line, reference)
const textStyle = (size: number, color = "#ffe27a"): React.CSSProperties => ({
  fontFamily: "Inter, 'DejaVu Sans', sans-serif",
  fontWeight: 900,
  fontSize: size,
  color,
  textAlign: "center",
  WebkitTextStroke: `${Math.round(size / 9)}px #2a1408`,
  paintOrder: "stroke fill",
  textShadow: "0 8px 18px rgba(0,0,0,0.45)",
});
const HOOK0 = 0;
const HOOK1 = 96;
const END0 = A("s7-sawaal") + 40;
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => (
  <AbsoluteFill>
    {f >= HOOK0 && f < HOOK1 && (
      <AbsoluteFill style={{ alignItems: "center", paddingTop: 150, opacity: interpolate(f, [HOOK0, HOOK0 + 8, HOOK1 - 10, HOOK1], [0, 1, 1, 0]) }}>
        <div style={{ ...textStyle(104), maxWidth: 980, lineHeight: 1.05 }}>{tr(lang, { ur: "Ye kaun daud raha hai?", en: "Who is running?" })}</div>
      </AbsoluteFill>
    )}
    {f >= END0 && (
      <AbsoluteFill style={{ alignItems: "center", paddingTop: 150, opacity: Math.min(1, (f - END0) / 12) }}>
        <div style={{ ...textStyle(86), maxWidth: 1000, lineHeight: 1.08 }}>{tr(lang, { ur: "Sach ke liye, akela khada tha.", en: "He stood alone for the truth." })}</div>
        <div style={{ ...textStyle(34, "#fff2d0"), WebkitTextStroke: "4px #2a1408", marginTop: 18, maxWidth: 900 }}>{tr(lang, { ur: "Quran, Surah Yaseen 36:20-27", en: "Quran, Surah Yaseen 36:20-27" })}</div>
      </AbsoluteFill>
    )}
  </AbsoluteFill>
);

// ------------------------------------------------------------------ scenes and sounds (real CC0 recordings)
const sfx = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const SFX: FilmVisuals["sfx"] = [
  sfx("breeze.mp3", 0, 0.2, B("s1-hook")),
  sfx("footsteps-stone.mp3", 0, 0.42, RUN_END + 10), // the run through the gate
  sfx("birds.mp3", A("s2-shehr") + 6, 0.16, B("s2-shehr")),
  sfx("footsteps-stone.mp3", A("s2-shehr") + 20, 0.22, A("s2-shehr") + 170),
  sfx("crowd-murmur.mp3", A("s2-shehr") + 60, 0.3, B("s4-qaum")),
  sfx("heartbeat-slow.mp3", A("s3-sach"), 0.22, B("s5-parchhai")),
  sfx("crowd-angry.mp3", A("s4-qaum"), 0.5, B("s4-qaum") + 40),
  sfx("crowd-gasps.mp3", A("s5-parchhai") + 40, 0.45, B("s5-parchhai")),
  sfx("breeze.mp3", A("s6-aakhri"), 0.22, B("s6-aakhri")),
  sfx("footsteps-stone.mp3", WALK_AWAY0 + 30, 0.25, B("s6-aakhri")),
  { file: "sfx/chime.wav", at: END0, volume: 0.3 },
];

const beatsOf = (id: SId) => Object.keys(L).filter((k) => k.startsWith(id + "#")).sort().map((k) => L[k]);
const scene = (id: SId): SceneVisual => ({
  nominal: [A(id), B(id)],
  beats: beatsOf(id),
  world: (f, ctx) => <World f={f} ctx={ctx} />,
  render: (f, ctx) => <Picture f={f} ctx={ctx} />,
});

export const sheherKinareVisuals: FilmVisuals = {
  scenes: Object.fromEntries(SIDS.map((id) => [id, scene(id)])),
  sfx: SFX,
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
  inspect: (f, ctx) => ({
    shot: shotAt(f),
    actors: actorsAt(f, ctx).map((a) => ({ key: a.key, at: a.at, h: a.h, face: a.face })),
    solids: [
      [SHEHR.SQ_X - 0.1, SHEHR.SQ_X + 1.4, 0, 6.4, SHEHR.SQ_Z0 - 0.8, SHEHR.SQ_Z1 + 0.8],
      [-SHEHR.SQ_X - 1.4, -SHEHR.SQ_X + 0.1, 0, 6.4, SHEHR.SQ_Z0 - 0.8, SHEHR.SQ_Z1 + 0.8],
    ],
  }),
};


