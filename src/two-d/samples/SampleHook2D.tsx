// Silent style sample (owner, 2026-12-01): the hook of "Ladka, Jaadugar aur Badshah" with the whole world, bow, arrow
// and camera in animated 3D Blender (blender/anim/hook_sample.py --chars2d 1) and every person drawn as our 2D
// puppets on top. Blender writes per-frame screen positions of the puppets' spots (public/sample-hook/anchors.json:
// x, y, px per metre, depth) so the puppets stay glued to the 3D world while the camera flies.
// Frames: public/sample-hook/frames/fNNNN.png (rendered locally, not committed).
// Islamic rules: the boy is never shown; the arrow only flies into the sky.

import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { blink, easeBack } from "../kit";
import { BASE_POSE, foreAngle, LOOKS, Musafir, type Look, type MusafirPose } from "../Musafir";
import { MusafirFront } from "../FrontFace";
import { ContactShadow, puppetScale } from "../library/Plate";
import { Bhala } from "../library/Saltanat";
import anchorsJson from "../../../public/sample-hook/anchors.json";

export const SAMPLE_HOOK_FRAMES = 360;
type Pt = [number, number, number, number]; // x, y (1080x1920), px per metre, depth
const ANCH = anchorsJson as unknown as { frames: Record<string, { cam: string; pts: Record<string, Pt> }>; people: { x: number; y: number; h: number; c: number }[] };
const KING = LOOKS.badshah;
const SOL = [LOOKS.sipahi1, LOOKS.sipahi2];
const FOLK = [LOOKS.kisan, LOOKS.raahgir, LOOKS.mazdoor, LOOKS.hammal, LOOKS.mallah, LOOKS.qarzdar, LOOKS.charwaha, LOOKS.ganja, LOOKS.aurat, LOOKS.khatoon, LOOKS.sakhi, LOOKS.buzurg];

const k01 = (f: number, a: number, b: number) => Math.max(0, Math.min(1, (f - a) / (b - a)));
const pose = (f: number, p: Partial<MusafirPose>, seed = 0): MusafirPose => ({
  ...BASE_POSE,
  time: f / 30,
  eyeOpen: blink(f, seed),
  lean: Math.sin(f / 17 + seed) * 2,
  headTilt: Math.sin(f / 23 + seed * 2) * 3,
  ...p,
});
const rnd = (i: number) => {
  const h = Math.sin(i * 12.9898) * 43758.5453;
  return h - Math.floor(h);
};

const Puppet: React.FC<{ pt: Pt; metres: number; look: Partial<Look>; p: MusafirPose; flip?: boolean; back?: boolean; holdF?: React.ReactNode }> = ({ pt, metres, look, p, flip, back, holdF }) => {
  const a = { x: pt[0], y: pt[1], pxPerM: pt[2] };
  const s = puppetScale(a, metres);
  return (
    <g>
      <ContactShadow x={a.x} y={a.y} w={150 * s} o={0.45} />
      <Musafir x={a.x} y={a.y} scale={s} flip={flip} back={back} look={look} pose={p} light="l" noShadow holdF={holdF} />
    </g>
  );
};

/** The red-sunset light the 3D frame has, laid over the puppets so they sit in it (warm top, rim from behind). */
const SunGrade: React.FC<{ k?: number }> = ({ k = 1 }) => (
  <>
    <defs>
      <linearGradient id="sun-g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ff8a4a" stopOpacity={0.28 * k} />
        <stop offset="1" stopColor="#3a1a2a" stopOpacity={0.3 * k} />
      </linearGradient>
    </defs>
    <rect x={0} y={0} width={1080} height={1920} fill="url(#sun-g)" style={{ mixBlendMode: "soft-light" }} />
  </>
);

export const SampleHook2D: React.FC = () => {
  const f0 = useCurrentFrame();
  const fr = f0 + 1; // Blender frame
  const t = f0 / 30;
  const row = ANCH.frames[String(fr)];
  const P = row?.pts ?? {};
  const shot = fr <= 90 ? 1 : fr <= 135 ? 2 : fr <= 180 ? 3 : fr <= 240 ? 4 : 5;

  // the crowd's front rows (shots 1 and 5), far first
  const people = ANCH.people
    .map((pp, i) => ({ i, pp, pt: P[`p${i}`] }))
    .filter((e) => e.pt && e.pt[0] > -200 && e.pt[0] < 1280)
    .sort((a, b) => b.pt![3] - a.pt![3]);
  const crowd = people.map(({ i, pp, pt }) => {
    const delay = 245 + Math.round(Math.abs(pp.x) * 1.2) + Math.round(rnd(i) * 6);
    const up = shot === 5 ? easeBack(k01(fr, delay, delay + 8)) : 0;
    const pump = shot === 5 && fr > delay + 20 ? Math.sin((fr - delay) / 4) * 12 : 0;
    const look = FOLK[i % FOLK.length];
    return (
      <Puppet
        key={i}
        pt={pt!}
        metres={pp.h}
        look={look}
        flip={pp.x > 0}
        p={pose(f0, { armF: [20 + up * 150 + pump, 10 + up * 20], armB: [10 + up * 145 - pump, 10 + up * 20], mouth: up > 0.5 ? "open" : "neutral", brow: up > 0.5 ? 0.6 : 0, headTilt: -up * 15 }, i)}
      />
    );
  });

  let layer: React.ReactNode = null;
  if (shot === 1) {
    const sp = (look: Partial<Look>, seed: number) => {
      const p = pose(f0, { armF: [20, 80], grip: true }, seed);
      return { p, hold: <g transform={`rotate(${-foreAngle(p, "F", look) + 8})`}><Bhala s={0.7} /></g> };
    };
    const s1 = sp(SOL[0], 30);
    const s2 = sp(SOL[1], 31);
    const raise = easeBack(k01(fr, 62, 74));
    layer = (
      <>
        {crowd}
        {P.sol_l && <Puppet pt={P.sol_l} metres={1.85} look={SOL[0]} p={s1.p} holdF={s1.hold} />}
        {P.sol_r && <Puppet pt={P.sol_r} metres={1.85} look={SOL[1]} p={s2.p} holdF={s2.hold} flip />}
        {P.king && <Puppet pt={P.king} metres={1.8} look={KING} back p={pose(f0, { armF: [40 + raise * 60, 20 + raise * 30], armB: [30 + raise * 50, 30] }, 3)} />}
      </>
    );
  } else if (shot === 2) {
    // the king's face from below, red sky behind: eyes narrow as he takes aim
    const k = k01(fr, 91, 135);
    const narrow = k01(fr, 105, 118);
    const dart = Math.floor(fr / 20) % 3;
    layer = (
      <g transform={`translate(${540 + Math.sin(t * 1.3) * 10} ${1580 - k * 30}) scale(${(2.05 + k * 0.18) * (1 + Math.sin(t * 7) * 0.006)})`}>
        <MusafirFront
          x={0}
          y={0}
          s={1}
          look={KING}
          light="l"
          pose={{ t, eyeOpen: fr > 125 && fr < 129 ? 0.1 : 1 - narrow * 0.45, brow: -0.2 - narrow * 0.8, lookX: [0, 0.2, -0.1][dart] * (1 - narrow), lookY: -0.15, tilt: Math.sin(t * 1.7) * 3 - narrow * 4, turn: 0.15 + Math.sin(t) * 0.08, mouth: "neutral" }}
        />
      </g>
    );
  } else if (shot === 3) {
    // macro: 2D fists on the 3D bow (front hand on the grip, back hand on the string), sleeves out of frame left
    const g = P.grip;
    const n = P.nock;
    const fist = (x: number, y: number, r: number, rot: number) => (
      <g transform={`translate(${x} ${y}) rotate(${rot})`}>
        <path d={`M ${-r} ${-r * 0.8} Q ${r * 0.4} ${-r * 1.3} ${r * 1.05} ${-r * 0.3} L ${r * 1.05} ${r * 0.5} Q ${r * 0.4} ${r * 1.3} ${-r} ${r * 0.85} Q ${-r * 1.4} 0 ${-r} ${-r * 0.8} Z`} fill={KING.skin} stroke="#1d120a" strokeWidth={6} strokeLinejoin="round" />
        <path d={`M ${-r * 0.4} ${-r * 0.55} L ${r * 0.7} ${-r * 0.5} M ${-r * 0.4} 0 L ${r * 0.75} 0 M ${-r * 0.4} ${r * 0.5} L ${r * 0.7} ${r * 0.5}`} stroke="#1d120a" strokeWidth={3} opacity={0.45} />
      </g>
    );
    const sleeve = (x: number, y: number, w: number, dy: number) => (
      <>
        <path d={`M ${x - w * 0.2} ${y} L ${-200} ${y + dy}`} stroke="#1d120a" strokeWidth={w + 12} strokeLinecap="round" />
        <path d={`M ${x - w * 0.2} ${y} L ${-200} ${y + dy}`} stroke={KING.robe} strokeWidth={w} strokeLinecap="round" />
        <path d={`M ${x - w * 0.2} ${y - w * 0.25} L ${-200} ${y + dy - w * 0.25}`} stroke="#c0485a" strokeWidth={w * 0.18} strokeLinecap="round" opacity={0.6} />
      </>
    );
    if (g && n) {
      const r = Math.max(22, g[2] * 0.042);
      layer = (
        <>
          {sleeve(g[0], g[1] + r * 0.4, r * 1.7, r * 16)}
          {fist(g[0], g[1], r, -6)}
          {sleeve(n[0], n[1] + r * 0.3, r * 1.6, r * 2)}
          {fist(n[0], n[1], r * 0.95, 8)}
        </>
      );
    }
  } else if (shot === 5) {
    layer = crowd;
  }

  const hook = interpolate(f0, [3, 8, 80, 86], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const pop = interpolate(f0, [3, 11], [0.6, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeBack });
  const big = { fontFamily: "'DejaVu Sans', Inter, sans-serif", fontWeight: 900, WebkitTextStroke: "10px #06262c", paintOrder: "stroke fill", textAlign: "center" as const };
  return (
    <AbsoluteFill style={{ background: "#1a0c08" }}>
      <Img src={staticFile(`sample-hook/frames/f${String(fr).padStart(4, "0")}.png`)} style={{ width: 1080, height: 1920 }} />
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
        {layer}
        {shot !== 4 && <SunGrade k={shot === 3 ? 0.4 : 0.8} />}
      </svg>
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 240, opacity: hook }}>
        <div style={{ ...big, fontSize: 92, lineHeight: 1.12, color: "#ffd34a", padding: "0 50px", transform: `scale(${pop}) rotate(-2deg)` }}>1 LADKA vs POORI SALTANAT</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
