// Jahaz Ka Suraakh v3 (Sahih al-Bukhari 2493, 2686): Ink + Blender (owner, 2026-12-04). The whole ship and sea are a
// real 3D Blender world in the ink palette with outlines (blender/anim/jahaz-ka-suraakh.py, frames from blender-anim.yml
// in public/anim/jahaz-ka-suraakh/); one camera flies through the ship in every scene (hold floor, up the ladder, out
// of the hatch, round the hull, up the mast). The people are our ink SVG puppets (library/Ink.tsx) standing on the
// per-frame anchors Blender writes, so they stay glued to the 3D floor while the camera moves. Scenes join by soft dips.
// Nominal frames = the Urdu voice (lines start at +9 in each scene); the English cut maps onto the same frames.
// Islamic rules: a parable told by the Prophet ﷺ: he is only named in the narration, never shown in any form. All
// people on the boat are ordinary, unnamed. Nobody is hurt: the man is stopped by a hand on his arm; in the "if"
// replay the ship goes down empty-framed (no people shown in the water).

import React from "react";
import { AbsoluteFill } from "remotion";
import { tr, type FilmVisuals, type SceneVisual } from "../film/types";
import { ARMS, type ArmPose, C, FOLK, Glow, InkGrain, io, k01, ManBack, ManFull, ManSide, type FullMood, type ManLook, type HoldProp } from "../library/Ink";
import { PlateImage } from "../library/Plate";
import { worldFrame, type WorldAnchors, type WorldPt } from "../library/AnimWorld";
import anchorsJson from "../../../public/anim/jahaz-ka-suraakh/anchors.json";

const FILM = "jahaz-ka-suraakh";
const TOTAL = 1598; // Blender frames (= nominal frames, s9 holds for the end card)
const ANCH = anchorsJson as unknown as WorldAnchors;

// ---------------------------------------------------------------- people
const HERO: ManLook = { tunic: C.teal, tunicD: C.tealD, head: C.yel, headL: C.yelL, skin: C.pink, beard: C.brown, sash: C.cream };
const LOW2: ManLook = { tunic: C.blueD, tunicD: C.night, head: C.cream, headL: "#fff", skin: "#e8907a", beard: C.ink, sash: C.yel };
const LOW3: ManLook = { ...FOLK[2] };
const [UP1, , UP2, UP3] = FOLK;
const UP4 = FOLK[1];

const blink = (t: number, a: number, b = a + 70) => ((t > a && t < a + 4) || (t > b && t < b + 4) ? 0.1 : 1);
const talk = (t: number, from: number, to: number) => (t >= from && t < to ? 0.3 + 0.45 * Math.abs(Math.sin(t * 0.8)) : 0);
const lerpArm = (a: ArmPose, b: ArmPose, p: number): ArmPose => ({ sh: a.sh + (b.sh - a.sh) * p, el: a.el + (b.el - a.el) * p, open: (a.open ?? 0.6) + ((b.open ?? 0.6) - (a.open ?? 0.6)) * p });
const mood = (m: Partial<FullMood>): FullMood => ({ eye: 0.85, brow: 0, mouth: 0, ...m });

/** Chop cycle (period 24): raise for 16 frames, strike in 4, rest 4. Hits at t = 10, 34, 58, 82, … */
const chop = (t: number) => {
  const p = (((t + 10) % 24) + 24) % 24;
  const r = p < 16 ? 0.29 + 1.11 * io(p / 16) : p < 20 ? 1.4 - 1.11 * io((p - 16) / 4) : 0.29;
  return { r, hit: p >= 19 && p < 23 };
};

// ---------------------------------------------------------------- 3D world + puppets on its anchors
const pts = (f: number) => ANCH.frames[String(worldFrame(f, TOTAL))]?.pts ?? {};

/** The Blender frame (remounted per frame so the render waits for each image). */
const World: React.FC<{ f: number }> = ({ f }) => {
  const src = `anim/${FILM}/f${String(worldFrame(f, TOTAL)).padStart(4, "0")}.jpg`;
  return <PlateImage key={src} src={src} w={1080} h={1920} />;
};

const on = (p?: WorldPt) => !!p && p[0] > -500 && p[0] < 1580 && p[1] > -300 && p[1] < 4200;

type Kind = { k: "full"; mood?: FullMood; l?: ArmPose; r?: ArmPose; holdR?: HoldProp; walk?: number } | { k: "side"; walk?: number; fall?: number; reach?: number; hold?: HoldProp } | { k: "back"; walk?: number };

/** An ink puppet (1000-unit frame, feet at y=1000) standing on a world spot; `metres` tall; face -1 = mirrored. */
const Man: React.FC<{ p?: WorldPt; t: number; look: ManLook; kind: Kind; face?: 1 | -1; metres?: number; dy?: number; o?: number }> = ({ p, t, look, kind, face = 1, metres = 1.72, dy = 0, o = 1 }) => {
  if (!on(p)) return null;
  const s = (p![2] * metres) / 960;
  const x = p![0];
  const y = p![1] + dy * p![2];
  return (
    <g opacity={o}>
      <ellipse cx={x} cy={y} rx={210 * s} ry={40 * s} fill={C.ink} opacity={0.32} />
      <g transform={`translate(${x - 500 * s * face} ${y - 1000 * s}) scale(${s * face} ${s})`}>
        {kind.k === "full" && <ManFull t={t} kind="folk" look={look} mood={kind.mood} l={kind.l} r={kind.r} holdR={kind.holdR} walk={kind.walk} />}
        {kind.k === "side" && <ManSide t={t} look={look} walk={kind.walk ?? 0} fall={kind.fall} reach={kind.reach} hold={kind.hold} />}
        {kind.k === "back" && <ManBack t={t} look={look} walk={kind.walk ?? 0} />}
      </g>
    </g>
  );
};

/** Which way a side-view man looks to face a target on screen. */
const faceTo = (a?: WorldPt, b?: WorldPt): 1 | -1 => (a && b && b[0] < a[0] ? -1 : 1);
const byDepth = (xs: { d: number; el: React.ReactNode }[]) => [...xs].sort((a, b) => b.d - a.d).map((x, i) => <React.Fragment key={i}>{x.el}</React.Fragment>);

/** Sun through the hatch: a soft 2D beam from the opening to the floor (convex hull of the 8 projected corners). */
const HatchRays: React.FC<{ P: Record<string, WorldPt>; id: string; o?: number; f: number }> = ({ P, id, o = 1, f }) => {
  const ks = ["hc0", "hc1", "hc2", "hc3", "hf0", "hf1", "hf2", "hf3"];
  if (!ks.every((k) => P[k])) return null;
  const xy = ks.map((k) => [P[k][0], P[k][1]] as [number, number]);
  const hull = (() => {
    const s = [...xy].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (o2: number[], a: number[], b: number[]) => (a[0] - o2[0]) * (b[1] - o2[1]) - (a[1] - o2[1]) * (b[0] - o2[0]);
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
  })();
  const top = (P.hc0[1] + P.hc2[1]) / 2;
  const bot = (P.hf0[1] + P.hf2[1]) / 2;
  const fl = 0.85 + 0.15 * Math.sin(f / 13);
  return (
    <g style={{ mixBlendMode: "screen" }} opacity={o * fl}>
      <defs>
        <linearGradient id={`${id}-g`} gradientUnits="userSpaceOnUse" x1="0" y1={top} x2="0" y2={bot}>
          <stop offset="0" stopColor={C.yelL} stopOpacity={0.55} />
          <stop offset="1" stopColor={C.yelL} stopOpacity={0.12} />
        </linearGradient>
        <filter id={`${id}-b`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
      </defs>
      <path d={`M${hull.map((q) => `${q[0]} ${q[1]}`).join(" L")} Z`} fill={`url(#${id}-g)`} filter={`url(#${id}-b)`} />
      {/* dust in the beam */}
      {Array.from({ length: 14 }, (_, i) => {
        const u = (i * 0.137 + f * 0.0021 * (1 + (i % 3))) % 1;
        const v = (i * 0.311) % 1;
        const x = P.hc0[0] + (P.hf2[0] - P.hc0[0]) * v + Math.sin(f / 20 + i) * 8;
        const y = top + (bot - top) * u;
        return <circle key={i} cx={x} cy={y} r={2.5 + (i % 3)} fill="#fff6dc" opacity={0.7} />;
      })}
    </g>
  );
};

/** Water pushing up through the hole (blue ink spurts). */
const Seep: React.FC<{ p?: WorldPt; f: number; k: number }> = ({ p, f, k }) => {
  if (!on(p) || k <= 0) return null;
  const s = p![2] / 300;
  return (
    <g transform={`translate(${p![0]} ${p![1]}) scale(${s})`}>
      <ellipse cx={0} cy={6} rx={160 * k} ry={34 * k} fill={C.blue} opacity={0.75} stroke={C.ink} strokeWidth={3} />
      {[0, 1, 2, 3, 4].map((i) => {
        const ph = ((f * 0.09 + i * 0.21) % 1 + 1) % 1;
        const h = 110 * k * Math.sin(ph * Math.PI);
        const x = (i - 2) * 26 * k;
        return <path key={i} d={`M${x - 8} 0 Q${x + Math.sin(f / 5 + i) * 10} ${-h} ${x + 8} 0 Z`} fill={i % 2 ? C.blueL : C.white} stroke={C.ink} strokeWidth={3} opacity={0.9} />;
      })}
    </g>
  );
};

/** Lantern glow in the hold. */
const Lamp: React.FC<{ p?: WorldPt; f: number; id: string }> = ({ p, f, id }) => (on(p) ? <Glow id={id} cx={p![0]} cy={p![1]} r={p![2] * 1.6} color="#ffd27a" o={0.4 + 0.06 * Math.sin(f / 4)} /> : null);

/** A hand closing on the hero's arm (s8 macro), drawn over the arm area. */
const Grip: React.FC<{ x: number; y: number; s: number; k: number }> = ({ x, y, s, k }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={k}>
    <path d={`M-420 ${60 + 40 * (1 - k)} L-40 20 L-40 90 L-420 ${150 + 40 * (1 - k)} Z`} fill={UP3.tunic} stroke={C.ink} strokeWidth={8} />
    <path d="M-60 0 C-40 -50 40 -60 70 -20 C95 15 80 90 30 110 C-20 125 -70 100 -70 60 Z" fill={UP3.skin} stroke={C.ink} strokeWidth={8} />
    {[0, 1, 2, 3].map((i) => (
      <path key={i} d={`M${-10 + i * 22} -30 C${0 + i * 22} -60 ${30 + i * 22} -50 ${26 + i * 18} -10`} fill="none" stroke={C.ink} strokeWidth={6} strokeLinecap="round" />
    ))}
  </g>
);

// ---------------------------------------------------------------- scenes: who stands where, frame by frame
const R = {
  s1: [0, 175],
  s2: [175, 356],
  s3: [356, 479],
  s4: [479, 640],
  s5: [640, 753],
  s6: [753, 903],
  s7: [903, 1079],
  s8: [1079, 1198],
  s9: [1198, 1598],
} as const;
const E = 8; // soft dip at scene edges (frames)

const layer = (id: keyof typeof R, f: number): React.ReactNode => {
  const P = pts(f);
  const hero = P.hero;
  switch (id) {
    case "s1": {
      // the hook: he chops the plank beside the hull; around him the others sit calm (he is not mad)
      const c = chop(f);
      return (
        <>
          <Lamp p={P.lantern} f={f} id="l1" />
          <HatchRays P={P} id="r1" f={f} o={0.8} />
          {byDepth([
            { d: P.low1?.[3] ?? 0, el: <Man p={P.low1} t={f} look={UP1} kind={{ k: "full", mood: mood({ eye: 0.8 * blink(f, 120), lookX: 0.8 }) }} /> },
            { d: P.low2?.[3] ?? 0, el: <Man p={P.low2} t={f + 9} look={LOW2} kind={{ k: "full", mood: mood({ eye: 0.8 * blink(f, 140), lookX: 1 }) }} /> },
            { d: P.low3?.[3] ?? 0, el: <Man p={P.low3} t={f + 4} look={LOW3} kind={{ k: "full", mood: mood({ eye: 0.8, lookX: 0.6 }) }} /> },
            { d: hero?.[3] ?? 0, el: <Man p={hero} t={f} look={HERO} face={faceTo(hero, P.hole)} kind={{ k: "side", fall: 0.4, reach: c.r, hold: "axe" }} /> },
          ])}
          {f > 60 && <Seep p={P.hole} f={f} k={0.25 * k01(f, 60, 90)} />}
        </>
      );
    }
    case "s2": {
      // outside: the upper passengers on deck, small against the sea
      const ups: [string, ManLook, number][] = [
        ["up1", UP1, 0],
        ["up2", UP2, 3],
        ["up3", UP3, 7],
        ["up4", UP4, 11],
      ];
      return byDepth(ups.map(([k, look, sd]) => ({ d: P[k]?.[3] ?? 0, el: <Man p={P[k]} t={f + sd} look={look} kind={{ k: "full", mood: mood({ eye: 0.85 * blink(f, 200 + sd * 9), lookX: Math.sin(f / 40 + sd) }), r: sd === 3 ? lerpArm(ARMS.down, ARMS.ask, io(k01(f, 300, 316))) : ARMS.down }} /> })));
    }
    case "s3": {
      // up the ladder with the bucket, then onto the deck where the upper men frown
      const deck = f >= 424;
      const cl = P.climber;
      const ups = byDepth(
        (
          [
            ["up1", UP1, 0],
            ["up2", UP2, 3],
            ["up4", UP4, 6],
          ] as [string, ManLook, number][]
        ).map(([k, look, sd]) => ({
          d: P[k]?.[3] ?? 0,
          el: <Man p={P[k]} t={f + sd} look={look} kind={{ k: "full", mood: mood({ eye: 0.7, brow: -0.8 * io(k01(f, 436, 446)), mouth: talk(f + sd, 440 + sd, 468), lookX: 0.6 }), r: lerpArm(ARMS.down, ARMS.ask, io(k01(f, 446 + sd, 458 + sd))) }} />,
        })),
      );
      return (
        <>
          {!deck && <HatchRays P={P} id="r3" f={f} />}
          {!deck && <Lamp p={P.lantern} f={f} id="l3" />}
          {deck && ups}
          {deck ? (
            <Man p={cl} t={f} look={LOW2} face={faceTo(cl, P.up1)} kind={{ k: "side", walk: f < 446 ? 1 : 0, hold: "bucket" }} />
          ) : (
            <Man p={cl} t={f} look={LOW2} kind={{ k: "back", walk: f > 372 ? 1 : 0 }} />
          )}
        </>
      );
    }
    case "s4": {
      // the lower men talk it over; the hero says it; then the plank, then up at the light of the upper deck
      const people: [string, ManLook, number][] = [
        ["low1", UP1, 0],
        ["low2", LOW2, 5],
        ["low3", LOW3, 9],
      ];
      return (
        <>
          <Lamp p={P.lantern} f={f} id="l4" />
          <HatchRays P={P} id="r4" f={f} o={f > 590 ? 1 : 0.8} />
          {byDepth([
            ...people.map(([k, look, sd]) => ({ d: P[k]?.[3] ?? 0, el: <Man p={P[k]} t={f + sd} look={look} kind={{ k: "full", mood: mood({ eye: 0.8 * blink(f, 500 + sd * 7), brow: 0.5, lookX: 0.7, mouth: talk(f, 490 + sd * 3, 528 - sd) }), l: sd === 5 ? lerpArm(ARMS.down, ARMS.ask, io(k01(f, 500, 512))) : ARMS.down }} /> })),
            {
              d: hero?.[3] ?? 0,
              el: <Man p={hero} t={f} look={HERO} kind={{ k: "full", mood: mood({ eye: 0.85 * blink(f, 545), brow: 0.4, mouth: talk(f, 530, 625), lookX: -0.6, lookY: f > 556 && f < 590 ? 1 : f > 592 ? -1 : 0 }), r: lerpArm(ARMS.down, ARMS.point, io(k01(f, 553, 566)) * (1 - io(k01(f, 588, 600)))), l: lerpArm(ARMS.down, ARMS.chest, io(k01(f, 600, 612))) }} />,
            },
          ])}
        </>
      );
    }
    case "s5": {
      // "Ek ne kulhadi uthayi": the axe goes up against the light; the upper men come down the ladder
      const up = io(k01(f, 652, 672));
      return (
        <>
          <Lamp p={P.lantern} f={f} id="l5" />
          <HatchRays P={P} id="r5" f={f} />
          {byDepth([
            { d: hero?.[3] ?? 0, el: <Man p={hero} t={f} look={HERO} kind={{ k: "full", mood: mood({ eye: 0.9, brow: -0.5 * up, mouth: 0, lookY: -0.5 * up, lookX: f > 690 ? -1 : 0 }), r: lerpArm(ARMS.down, ARMS.raise, up), holdR: "axe" }} /> },
            { d: P.desc1?.[3] ?? 0, el: <Man p={P.desc1} t={f} look={UP3} kind={{ k: "full", mood: mood({ eye: 1, brow: -0.6, mouth: talk(f, 720, 745) + (f > 700 ? 0.2 : 0), lookY: 1 }), l: ARMS.ask, r: lerpArm(ARMS.raise, ARMS.point, io(k01(f, 722, 732))) }} /> },
            { d: P.desc2?.[3] ?? 0, el: <Man p={P.desc2} t={f + 5} look={UP2} kind={{ k: "full", mood: mood({ eye: 1, brow: 1, mouth: 0.5, lookY: 1 }), l: ARMS.raise, r: ARMS.ask }} /> },
          ])}
        </>
      );
    }
    case "s6": {
      // over the upper man's shoulder: the hero answers; then down to the crack where water pushes up
      return (
        <>
          <Lamp p={P.lantern} f={f} id="l6" />
          <HatchRays P={P} id="r6" f={f} o={0.7} />
          {byDepth([
            { d: hero?.[3] ?? 0, el: <Man p={hero} t={f} look={HERO} kind={{ k: "full", mood: mood({ eye: 0.85 * blink(f, 800), brow: 0.9, mouth: talk(f, 762, 890), lookX: -0.7, turn: -0.2 }), l: lerpArm(ARMS.down, ARMS.chest, io(k01(f, 786, 798))), r: lerpArm(ARMS.ask, ARMS.down, io(k01(f, 850, 866))), holdR: "axe" }} /> },
            { d: P.desc2?.[3] ?? 0, el: <Man p={P.desc2} t={f + 5} look={UP2} kind={{ k: "full", mood: mood({ eye: 0.9, brow: -0.4, lookX: 1 }) }} /> },
            { d: (P.desc1?.[3] ?? 0) - 0.01, el: <Man p={P.desc1} t={f} look={UP3} kind={{ k: "back" }} /> },
          ])}
          <Seep p={P.hole} f={f} k={0.35 + 0.65 * io(k01(f, 858, 890))} />
        </>
      );
    }
    case "s7": {
      // decision in the hold; then (if) out through the hull: the hold floods and the ship goes down (no people shown)
      const out = io(k01(f, 975, 1000));
      const c = chop(f - 966);
      return (
        <>
          {f < 990 && <Lamp p={P.lantern} f={f} id="l7" />}
          <g opacity={1 - out}>
            {byDepth([
              { d: hero?.[3] ?? 0, el: <Man p={hero} t={f} look={HERO} face={faceTo(hero, P.hole)} kind={f > 966 ? { k: "side", fall: 0.4, reach: c.r, hold: "axe" } : { k: "full", mood: mood({ eye: 0.85, brow: 0.6, lookX: -0.8 }), holdR: "axe" }} /> },
              { d: P.desc1?.[3] ?? 0, el: <Man p={P.desc1} t={f} look={UP3} kind={{ k: "back" }} /> },
              { d: P.desc2?.[3] ?? 0, el: <Man p={P.desc2} t={f + 5} look={UP2} kind={{ k: "back" }} /> },
            ])}
          </g>
          {f > 960 && f < 1000 && <Seep p={P.hole} f={f} k={0.6 + 0.6 * k01(f, 966, 990)} />}
          {/* the "if" picture is washed: cold tint */}
          <rect x={0} y={0} width={1080} height={1920} fill={C.night} opacity={0.18 * io(k01(f, 970, 1000))} style={{ mixBlendMode: "multiply" }} />
        </>
      );
    }
    case "s8": {
      // a hand closes on his arm; the axe drops (3D, Blender frames 1146+); everyone stays together
      const grip = io(k01(f, 1100, 1110));
      const drop = f >= 1146;
      const fall = io(k01(f, 1146, 1162));
      const all = f > 1170;
      return (
        <>
          <Lamp p={P.lantern} f={f} id="l8" />
          <HatchRays P={P} id="r8" f={f} o={0.6 + 0.4 * k01(f, 1140, 1180)} />
          {byDepth([
            { d: hero?.[3] ?? 0, el: <Man p={hero} t={f} look={HERO} kind={{ k: "full", mood: mood({ eye: 0.85 * blink(f, 1150), brow: 0.6 * (1 - fall), mouth: 0, lookX: -0.6, smile: 0.3 * k01(f, 1165, 1185) }), r: drop ? lerpArm(ARMS.raise, ARMS.down, fall) : ARMS.raise, holdR: drop ? undefined : "axe" }} /> },
            { d: P.desc1?.[3] ?? 0, el: <Man p={P.desc1} t={f} look={UP3} kind={{ k: "full", mood: mood({ eye: 0.9, brow: 0.3, lookX: 1, smile: 0.3 * k01(f, 1165, 1185) }), r: lerpArm(ARMS.down, ARMS.raise, grip * (1 - fall)) }} /> },
            ...(all
              ? (
                  [
                    ["desc2", UP2, 5],
                    ["low1", UP1, 2],
                    ["low2", LOW2, 8],
                    ["low3", LOW3, 4],
                  ] as [string, ManLook, number][]
                ).map(([k, look, sd]) => ({ d: P[k]?.[3] ?? 0, el: <Man p={P[k]} t={f + sd} look={look} kind={{ k: "full", mood: mood({ eye: 0.85 * blink(f, 1180 + sd), smile: 0.4, lookX: 0.5 }) }} /> }))
              : []),
          ])}
          {f >= 1098 && f < 1140 && hero && on(hero) && <Grip x={hero[0] + hero[2] * 0.18} y={hero[1] - hero[2] * 1.72} s={hero[2] / 900} k={grip} />}
          <Seep p={P.hole} f={f} k={0.3 * (1 - k01(f, 1100, 1140))} />
        </>
      );
    }
    case "s9": {
      // everyone on deck together as the camera rises up the mast into the gold light
      const crew: [string, ManLook, number][] = [
        ["deck_hero", HERO, 0],
        ["deck_low1", LOW2, 4],
        ["deck_low2", LOW3, 8],
        ["up1", UP1, 2],
        ["up2", UP2, 6],
        ["up3", UP3, 10],
        ["up4", UP4, 12],
      ];
      return (
        <>
          {f < 1270 && <HatchRays P={P} id="r9" f={f} o={1 - k01(f, 1240, 1270)} />}
          {byDepth(crew.map(([k, look, sd]) => ({ d: P[k]?.[3] ?? 0, el: <Man p={P[k]} t={f + sd} look={look} kind={{ k: "full", mood: mood({ eye: 0.85 * blink(f, 1300 + sd * 11), smile: 0.4, lookY: -0.6 }), l: sd === 0 ? lerpArm(ARMS.down, ARMS.ask, io(k01(f, 1420, 1440))) : ARMS.down }} /> })))}
          <rect x={0} y={0} width={1080} height={1920} fill={C.yel} opacity={0.12 * k01(f, 1300, 1420)} style={{ mixBlendMode: "soft-light" }} />
        </>
      );
    }
  }
  return null;
};

const scene = (id: keyof typeof R, beat: number | null): SceneVisual => {
  const range: [number, number] = [R[id][0], R[id][1]];
  return {
    nominal: range,
    beats: beat === null ? undefined : [null, beat],
    render: (f) => {
      const dip = Math.max(range[0] > 0 ? 1 - Math.min(1, (f - range[0]) / E) : 0, id === "s9" ? 0 : Math.min(1, Math.max(0, (f - (range[1] - E)) / E)));
      return (
        <g>
          <World f={f} />
          {layer(id, f)}
          {dip > 0 && <rect x={0} y={0} width={1080} height={1920} fill={C.ink} opacity={0.85 * io(dip)} />}
        </g>
      );
    },
  };
};

const visualsScenes: Record<string, SceneVisual> = {
  "s1-hook": scene("s1", 132),
  "s2-kashti": scene("s2", 260),
  "s3-paani": scene("s3", null),
  "s4-khayal": scene("s4", null),
  "s5-kulhadi": scene("s5", 689),
  "s6-jawab": scene("s6", null),
  "s7-chhod-do": scene("s7", 969),
  "s8-rok-lo": scene("s8", null),
  "s9-ending": scene("s9", 1416),
};

// ---------------------------------------------------------------- overlay: grain, hook, end card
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
const END = 1492;

const Overlay: React.FC<{ f: number; lang: "ur" | "en" }> = ({ f, lang }) => (
  <AbsoluteFill>
    <InkGrain f={f} />
    {f < 96 && (
      <AbsoluteFill style={{ alignItems: "center", paddingTop: 230, opacity: Math.min(1, (96 - f) / 8) }}>
        <div style={{ ...textStyle(110), transform: `scale(${pop(f, 0)})` }}>{tr(lang, { ur: "Apni hi kashti…", en: "His own ship…" })}</div>
        {f > 36 && <div style={{ ...textStyle(110), marginTop: 10, transform: `scale(${pop(f, 36)})` }}>{tr(lang, { ur: "suraakh?!", en: "a hole?!" })}</div>}
      </AbsoluteFill>
    )}
    {f >= END && (
      <AbsoluteFill style={{ alignItems: "center", paddingTop: 280, opacity: Math.min(1, (f - END) / 10) }}>
        <div style={{ ...textStyle(100), maxWidth: 900, lineHeight: 1.1 }}>{tr(lang, { ur: "Kashti sab ki hai.", en: "We all share one boat." })}</div>
        <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 34, color: C.cream, marginTop: 24, textShadow: `0 2px 6px ${C.ink}` }}>
          Sahih al-Bukhari 2493 · 2686
        </div>
      </AbsoluteFill>
    )}
  </AbsoluteFill>
);

// ---------------------------------------------------------------- sounds (nominal frames)
const s = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/${file}`, at, volume, until });

export const jahazKaSuraakhVisuals: FilmVisuals = {
  scenes: visualsScenes,
  ambience: { file: "sfx/sea-bed.mp3", volume: 0.22 },
  sfx: [
    s("boat-creak.mp3", 0, 0.45, 175),
    ...[10, 34, 58, 82].map((a) => s("axe-chop.mp3", a, 0.8)),
    s("drip.wav", 66, 0.5),
    s("heartbeat.mp3", 104, 0.4, 175),
    s("sea-waves.mp3", 175, 0.4, 256),
    s("seagulls.mp3", 180, 0.4, 300),
    s("boat-creak.mp3", 300, 0.35, 356),
    s("step.wav", 400, 0.5, 470),
    s("boat-creak.mp3", 479, 0.3, 640),
    s("strain.wav", 648, 0.4),
    s("axe-chop.mp3", 688, 0.9),
    s("crowd-gasps.mp3", 690, 0.5, 730),
    s("step.wav", 698, 0.6, 722),
    s("axe-chop.mp3", 718, 0.5),
    s("splash.wav", 836, 0.6),
    s("drip.wav", 860, 0.5),
    ...[976].map((a) => s("axe-chop.mp3", a, 0.7)),
    s("heartbeat.mp3", 903, 0.45, 975),
    s("splash.wav", 975, 0.6),
    s("rumble.mp3", 969, 0.5, 1079),
    s("desert-wind.mp3", 990, 0.4, 1079),
    s("sea-waves.mp3", 990, 0.5, 1079),
    s("impact.wav", 1124, 0.35),
    s("shimmer.wav", 1142, 0.4),
    s("seagulls.mp3", 1150, 0.35, 1320),
    s("shimmer.wav", 1416, 0.35),
    s("chime.wav", END, 0.5),
  ],
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
};
