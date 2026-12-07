// Godi Ka Bachcha Bola (Sahih al-Bukhari 3436, Sahih Muslim 2550b): Blender world + 2D people (owner, 2026-12-07).
// A sunlit street of a Bani Israel town (blender/anim/godi-ka-bachcha-bola.py, frames from blender-anim.yml in
// public/anim/godi-ka-bachcha-bola/). One camera; inside a scene the shots join by 0.5 s dissolves (shots.json),
// scenes by soft dips. The people are 2D puppets on the per-frame anchors Blender writes: the young mother on her
// step with her shaved-head baby (library/Baby.tsx), the proud rider on his horse, the servant girl dragged and beaten
// by a crowd (violence on screen without blood, owner 2026-12-07), bystanders who bow and later shrink back.
// Close-ups (baby, mother, girl) are drawn as front faces over the blurred 3D street.
// Nominal frames = the Urdu voice (GodiKaBachchaBolaClock.ts, from scripts/clock-py.py).
// Islamic rules: the Prophet ﷺ who told the story is never depicted; the baby's and people's words are the Hadith's.

import React from "react";
import { AbsoluteFill } from "remotion";
import { tr, type FilmVisuals, type FrameInfo, type SceneCtx, type SceneVisual } from "../film/types";
import { BASE_POSE, LOOKS, Musafir, type Look, type MusafirPose } from "../Musafir";
import { MusafirFront } from "../FrontFace";
import { Horse } from "../library/Horse";
import { BabyBundle, BabyFront, BABY_LOOK } from "../library/Baby";
import { HandReach } from "../library/Closeups";
import { ContactShadow, PlateImage, puppetScale } from "../library/Plate";
import { worldFrame, type WorldAnchors, type WorldPt } from "../library/AnimWorld";
import { LINE, OUT } from "../kit";
import anchorsJson from "../../../public/anim/godi-ka-bachcha-bola/anchors.json";
import shotsJson from "../../../public/anim/godi-ka-bachcha-bola/shots.json";
import camJson from "../../../public/anim/godi-ka-bachcha-bola/cam.json";
import { R, TOTAL, W } from "./GodiKaBachchaBolaClock";

const FILM = "godi-ka-bachcha-bola";
const ANCH = anchorsJson as unknown as WorldAnchors;
const SHOTS = shotsJson as number[]; // Blender frames where a new shot starts (same order as SHOTS in the .py)
const CAM = camJson as unknown as Record<string, number[]>;
const N: Record<string, number> = { "s1#0": 17, "s1#1": 9, "s2#0": 13, "s3#0": 18, "s4#0": 12, "s4#1": 6, "s4#2": 14, "s5#0": 17, "s5#1": 12, "s6#0": 15, "s6#1": 12, "s6#2": 17, "s7#0": 17, "s7#1": 16, "s8#0": 22, "s8#1": 19, "s9#0": 16, "s9#1": 17, "s9#2": 8, "s10#0": 18, "s10#1": 9 };
/** nominal frame of word i (as written) of a line; robust to Whisper splitting words */
const wf = (key: string, i = 0) => {
  const ws = W[key];
  const n = N[key] ?? ws.length;
  return ws[Math.min(ws.length - 1, Math.max(0, Math.round((i * (ws.length - 1)) / Math.max(1, n - 1))))] - 1;
};
const lineEnd = (key: string) => W[key][W[key].length - 1] - 1 + 10;
const k01 = (f: number, a: number, b: number) => Math.max(0, Math.min(1, (f - a) / Math.max(1, b - a)));
const io = (x: number) => {
  const p = Math.max(0, Math.min(1, x));
  return p * p * (3 - 2 * p);
};
const mix = (a: number, b: number, p: number) => a + (b - a) * p;

// ---------------------------------------------------------------- shot kinds (index = order of SHOTS in the .py)
const KINDS = [
  "feet", "babyClose", "crowdHigh", "crane", "glide", "babyHand", "lowGate", "trackHorse", "otsMaa", "babyPov", "maaFace",
  "wideCrowd", "inCrowd", "girlFace", "maaMed", "replay", "topDown", "maaPush", "riderBack", "girlFace2", "babyClose2", "girlEnd", "girlHold",
] as const;
type Kind = (typeof KINDS)[number];
const shotIndex = (bf: number) => {
  let i = 0;
  while (i + 1 < SHOTS.length && SHOTS[i + 1] <= bf) i++;
  return i;
};
const kindAt = (f: number): { kind: Kind; s0: number; s1: number } => {
  const bf = worldFrame(f, TOTAL);
  const i = shotIndex(bf);
  return { kind: KINDS[Math.min(i, KINDS.length - 1)], s0: SHOTS[i] - 1, s1: (SHOTS[i + 1] ?? TOTAL + 1) - 2 };
};

// ---------------------------------------------------------------- people (new looks for this film, films/LOOKS-LOG.md)
const MAA: Partial<Look> = { robe: "#9c3d54", robeShade: "#7c2c42", sash: "#e0b04a", headwear: "scarf", turban: "#34449a", turbanShade: "#28367c", beardLength: 0, skin: "#d9a072", skinShade: "#bd8558", sandal: "#5a3a22", face: "round", eyeShape: "almond", iris: "#4a2c18", eyes: 1.08, brows: 0.85, browStyle: "soft", build: 0.9, height: 0.95 };
const RIDER: Partial<Look> = { robe: "#5b2370", robeShade: "#44195a", sash: "#d8a93a", vest: "#c8962e", headwear: "turban", turban: "#f4ead0", turbanShade: "#d8caa6", beard: "#1a120c", beardLength: 0.7, beardStyle: "goatee", skin: "#d49a68", skinShade: "#b47c4c", face: "long", nose: "hook", lid: 0.4, browStyle: "angry", eyeShape: "narrow", build: 1.08, height: 1.05 };
const GIRL: Partial<Look> = { robe: "#b7a585", robeShade: "#988766", sash: "#8a7656", headwear: "scarf", turban: "#e6d8bc", turbanShade: "#c8b898", beardLength: 0, skin: "#c08050", skinShade: "#a2683c", sandal: "#4a3020", face: "long", eyeShape: "wide", iris: "#3a2214", eyes: 1.12, brows: 0.8, browStyle: "soft", build: 0.84, height: 0.92 };
const CROWD: Partial<Look>[] = [
  { ...LOOKS.hammal, browStyle: "angry" },
  { ...LOOKS.mazdoor, robe: "#7a4a3a", robeShade: "#5e382a", browStyle: "angry", face: "square" },
  { ...LOOKS.qarzdar, robe: "#c9b48c", shoulderCloth: "#8a3a2a", browStyle: "angry" },
  { ...LOOKS.raahgir, turban: "#c8402e", turbanShade: "#a03222", browStyle: "angry", build: 1.15 },
  { ...LOOKS.ganja, robe: "#6a6a52", robeShade: "#545440", browStyle: "angry" },
  { ...LOOKS.mallah, robe: "#5a4a6a", robeShade: "#463a54", browStyle: "angry" },
];
const FOLK: Partial<Look>[] = [
  { ...LOOKS.machhera, robe: "#a8946c" },
  { ...LOOKS.khatoon, robe: "#6a7a52", robeShade: "#56643f" },
  { ...LOOKS.andha, blind: 0, robe: "#9a7a5a" },
  { ...LOOKS.raahgir, robe: "#d8c8a8", turban: "#3d6f8e", turbanShade: "#2f5a75" },
  { ...LOOKS["aurat-beige"], robe: "#3d6f8e", robeShade: "#2f5a75" },
  { ...LOOKS.kodhi, patches: 0, robe: "#b08a5a" },
];

type Pts = Record<string, WorldPt>;
const pts = (f: number): Pts => (ANCH.frames[String(worldFrame(f, TOTAL))]?.pts ?? {}) as Pts;
const on = (p?: WorldPt) => !!p && p[0] > -400 && p[0] < 1480 && p[1] > -200 && p[1] < 3400;
const pose = (o: Partial<MusafirPose>): MusafirPose => ({ ...BASE_POSE, ...o });

// who speaks (the narrator quotes them): nominal spans
const span = (a: number, b: number) => (f: number) => f >= a && f < b;
const SPEAK = {
  baby: [span(wf("s1#0", 7), lineEnd("s1#0")), span(wf("s5#0", 9), lineEnd("s5#0")), span(wf("s7#1", 9), lineEnd("s7#1")), span(wf("s9#0", 2), lineEnd("s9#2"))],
  maa: [span(wf("s4#2", 4), lineEnd("s4#2")), span(wf("s7#0", 6), lineEnd("s7#0")), span(wf("s8#0", 5), lineEnd("s8#1"))],
  crowd: [span(wf("s6#1", 3), lineEnd("s6#1"))],
  girl: [span(wf("s6#2", 8), lineEnd("s6#2")), span(wf("s10#0", 12), lineEnd("s10#0"))],
};
const says = (who: keyof typeof SPEAK, f: number, ctx: SceneCtx) => (SPEAK[who].some((s) => s(f)) ? ctx.talk("narrator") : 0);

// the baby turns to look out at the street when he speaks (and stays turned a moment after)
const babyTurn = (f: number) => {
  const turns: [number, number][] = [
    [wf("s1#0", 3), lineEnd("s1#0") + 30],
    [wf("s5#0", 2), wf("s5#1", 3)],
    [wf("s7#1", 2), lineEnd("s7#1") + 20],
  ];
  let v = 0;
  for (const [a, b] of turns) v = Math.max(v, Math.min(k01(f, a, a + 12), 1 - k01(f, b, b + 15)));
  return v;
};

// blows: the crowd's hands fall on the girl (s1 hook, s6, s7); impact frames every ~0.9 s, varied
const BLOW_RANGES: [number, number][] = [
  [0, R.s1[1]],
  [R.s6[0] + 20, R.s7[1]],
];
const blowPhase = (f: number, seed: number) => {
  if (!BLOW_RANGES.some(([a, b]) => f >= a && f < b)) return -1;
  const per = 26 + (seed % 3) * 5;
  return ((f + seed * 11) % per) / per; // 0..1: raise until 0.7, strike 0.7..0.82, recoil after
};
const hitNow = (f: number) => [2, 3, 4, 5].some((k) => {
  const p = blowPhase(f, k);
  return p > 0.74 && p < 0.86;
});

// ---------------------------------------------------------------- 3D world
const World: React.FC<{ f: number; blur?: number }> = ({ f, blur = 0 }) => {
  const src = `anim/${FILM}/f${String(worldFrame(f, TOTAL)).padStart(4, "0")}.jpg`;
  return <PlateImage key={src} src={src} w={1080} h={1920} blur={blur} />;
};

const st = { stroke: OUT, strokeWidth: LINE, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

/** Soft dust kicked up at the feet (2D, translucent): pt = ground point, n puffs drifting back and up. */
const Dust: React.FC<{ pt: WorldPt; f: number; n?: number; spread?: number; o?: number }> = ({ pt, f, n = 7, spread = 1.2, o = 0.32 }) => {
  const m = pt[2];
  return (
    <g>
      {Array.from({ length: n }).map((_, k) => {
        const age = ((f + k * 9) % 40) / 40;
        const x = pt[0] + Math.sin(k * 2.3) * spread * 0.5 * m + age * (k % 2 ? 1 : -1) * 0.3 * m;
        const y = pt[1] - age * 0.6 * m;
        const r = (0.12 + age * 0.35) * m;
        return <ellipse key={k} cx={x} cy={y} rx={r * 1.4} ry={r} fill="#e9d4aa" opacity={o * (1 - age)} />;
      })}
    </g>
  );
};

/** The mother on her step with the baby in her arms (side view on the anchor). */
const Mother: React.FC<{ f: number; P: Pts; ctx: SceneCtx; scared?: number }> = ({ f, P, ctx, scared = 0 }) => {
  const p = P.maa;
  const feet = P.maaFeet;
  if (!on(p) || !feet) return null;
  const right = feet[0] > p[0];
  const s = puppetScale({ x: p[0], y: p[1], pxPerM: p[2] }, 1.62);
  const t = f / 30;
  const talk = says("maa", f, ctx);
  const hug = scared;
  const turn = babyTurn(f);
  const look = f >= R.s4[0] && f < R.s5[1] ? 0.8 : 0.2;
  return (
    <g>
      <ContactShadow x={p[0] + (right ? 30 : -30) * s} y={p[1]} w={190 * s} o={0.35} />
      <Musafir
        x={p[0]}
        y={p[1]}
        scale={s}
        flip={!right}
        look={MAA}
        light="r"
        noShadow
        pose={pose({ kneel: 1, lean: 6 + hug * 10, headTilt: 8 - turn * 6 + hug * 8, armF: [62 + hug * 10, 92], armB: [40 + hug * 12, 80], brow: f >= R.s5[0] && f < R.s9[0] ? -0.4 : 0.3, mouth: talk > 0.05 ? "open" : f >= R.s4[0] && f < R.s5[0] ? "smile" : "neutral", talk, look, eyeOpen: (f % 97) < 3 ? 0.1 : 1, time: t })}
      />
      <g transform={`translate(${p[0]} ${p[1]}) scale(${right ? 1 : -1} 1)`}>
        <BabyBundle x={44 * s} y={-138 * s} s={s * 0.95} t={t} turn={turn} talk={says("baby", f, ctx)} />
        {/* her front hand over the bundle (holding him close) */}
        <ellipse cx={(30 + hug * 10) * s} cy={-122 * s} rx={16 * s} ry={12 * s} fill={MAA.skin} {...st} strokeWidth={3} />
      </g>
    </g>
  );
};

/** Horse + proud rider, facing the way he rides. */
const RiderOnHorse: React.FC<{ f: number; P: Pts; back?: boolean }> = ({ f, P, back }) => {
  const h = P.horse;
  const a = P.horseAhead;
  if (!on(h) || !a) return null;
  const right = a[0] > h[0];
  const s = (h[2] * 2.05) / 460;
  const t = f / 30;
  return (
    <g>
      <ContactShadow x={h[0]} y={h[1]} w={420 * s} o={0.4} />
      <Dust pt={h} f={f} n={8} spread={1.6} />
      <Horse
        x={h[0]}
        y={h[1]}
        t={t}
        s={s}
        flip={!right}
        gait={0.35}
        coat="black"
        cloth="#c8962e"
        seed={3}
        rider={<Musafir x={0} y={0} scale={0.8} look={RIDER} back={back} noShadow light="r" pose={pose({ kneel: 1, headTilt: -8, lean: -4, armF: [38, 70], armB: [20, 60], brow: -0.2, look: 0.6, time: t, grip: true })} />}
      />
    </g>
  );
};

/** The servant girl and the crowd that drags and beats her. */
const Crowd: React.FC<{ f: number; P: Pts; ctx: SceneCtx }> = ({ f, P, ctx }) => {
  const g = P.girl;
  const ga = P.girlAhead;
  if (!g || !ga) return null;
  const right = ga[0] > g[0];
  const t = f / 30;
  const shout = says("crowd", f, ctx);
  const hit = hitNow(f);
  const girlTalk = says("girl", f, ctx);
  const items: { pt?: WorldPt; node: (pt: WorldPt) => React.ReactNode }[] = [];
  CROWD.forEach((look, k) => {
    const pt = P[`c${k}`];
    items.push({
      pt,
      node: (q) => {
        const s = puppetScale({ x: q[0], y: q[1], pxPerM: q[2] }, 1.72);
        const toGirl = g[0] > q[0];
        const ph = blowPhase(f, k);
        const holder = k < 2;
        const armF: [number, number] = holder ? [78, 12] : ph < 0 ? [20, 30] : ph < 0.7 ? [mix(40, 165, io(ph / 0.7)), mix(30, 60, ph)] : ph < 0.82 ? [mix(165, 55, io((ph - 0.7) / 0.12)), 12] : [55, 15];
        return (
          <g key={`c${k}`}>
            <ContactShadow x={q[0]} y={q[1]} w={150 * s} o={0.35} />
            <Musafir x={q[0]} y={q[1]} scale={s} flip={!toGirl} look={look} noShadow light="r" pose={pose({ walk: 0.5, step: t * 6 + k, lean: holder ? 12 : 4, armF, armB: holder ? [60, 20] : [-10, 20], brow: -1, mouth: shout > 0.05 || k % 2 ? "open" : "neutral", talk: shout, look: toGirl ? 1 : -1, time: t, grip: holder })} />
          </g>
        );
      },
    });
  });
  items.push({
    pt: g,
    node: (q) => {
      const s = puppetScale({ x: q[0], y: q[1], pxPerM: q[2] }, 1.58);
      return (
        <g key="girl">
          <ContactShadow x={q[0]} y={q[1]} w={140 * s} o={0.4} />
          <Musafir x={q[0] + (hit ? 6 * s : 0)} y={q[1]} scale={s} flip={!right} look={GIRL} noShadow light="r" pose={pose({ walk: 0.45, step: t * 5, lean: hit ? -14 : 10, headTilt: hit ? 22 : 14, armF: [150, 110], armB: [100, 60], brow: -1, eyeOpen: hit ? 0.1 : 0.7, mouth: girlTalk > 0.05 ? "open" : "sad", talk: girlTalk, look: 0, time: t })} />
        </g>
      );
    },
  });
  return (
    <g>
      {on(g) && <Dust pt={g} f={f} n={10} spread={2.2} o={0.38} />}
      {items.filter((x) => on(x.pt)).sort((a, b) => b.pt![3] - a.pt![3]).map((x) => x.node(x.pt!))}
    </g>
  );
};

/** Bystanders along the street: they bow as the rider passes; in the replay they shrink back from him. */
const Folk: React.FC<{ f: number; P: Pts; replay?: boolean }> = ({ f, P, replay }) => {
  const h = P.horse;
  const t = f / 30;
  const items = FOLK.map((look, k) => ({ pt: P[`b${k}`], look, k })).filter((x) => on(x.pt));
  return (
    <g>
      {items
        .sort((a, b) => b.pt![3] - a.pt![3])
        .map(({ pt, look, k }) => {
          const q = pt!;
          const s = puppetScale({ x: q[0], y: q[1], pxPerM: q[2] }, k === 1 || k === 4 ? 1.6 : 1.72);
          const near = h ? Math.max(0, 1 - Math.abs(h[3] - q[3]) / 6) : 0;
          const bow = replay ? 0 : near;
          const cower = replay ? near : 0;
          const toCentre = q[0] < 540;
          return (
            <g key={k}>
              <ContactShadow x={q[0]} y={q[1]} w={150 * s} o={0.35} />
              <Musafir x={q[0]} y={q[1]} scale={s} flip={!toCentre} look={look} noShadow light="r" pose={pose({ lean: bow * 34 - cower * 12, headTilt: bow * 24 + cower * 10, armF: cower > 0.2 ? [120, 100] : [8 + bow * 30, 20], armB: [-6, 10], brow: cower > 0.2 ? -1 : 0, mouth: cower > 0.4 ? "open" : "neutral", eyeOpen: (f + k * 13) % 97 < 3 ? 0.1 : 1, look: toCentre ? 1 : -1, time: t + k })} />
            </g>
          );
        })}
    </g>
  );
};

const People: React.FC<{ f: number; ctx: SceneCtx; replay?: boolean; noMother?: boolean }> = ({ f, ctx, replay, noMother }) => {
  const P = pts(f);
  const scared = f >= R.s7[0] && f < R.s8[0] ? io(k01(f, R.s7[0], R.s7[0] + 30)) : 0;
  const layers: { d: number; n: React.ReactNode }[] = [];
  layers.push({ d: 50, n: <Folk key="folk" f={f} P={P} replay={replay} /> });
  if (P.horse) layers.push({ d: P.horse[3], n: <RiderOnHorse key="horse" f={f} P={P} back={replay} /> });
  if (P.girl && f < R.s10[0]) layers.push({ d: P.girl[3], n: <Crowd key="crowd" f={f} P={P} ctx={ctx} /> });
  if (!noMother && P.maa) layers.push({ d: P.maa[3], n: <Mother key="maa" f={f} P={P} ctx={ctx} scared={scared} /> });
  return <g>{layers.sort((a, b) => b.d - a.d).map((l) => l.n)}</g>;
};

// ---------------------------------------------------------------- close-ups over the blurred street
const MotherArmFrame: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <path d={`M -40 1920 L -40 900 Q 120 ${960 + Math.sin(t * 1.4) * 8} 210 1250 Q 260 1500 200 1920 Z`} fill={MAA.turban} {...st} />
    <path d="M 60 1000 Q 160 1150 150 1500" fill="none" stroke="#ffffff" strokeWidth={8} opacity={0.15} />
    <path d={`M 1120 1920 L 1120 1100 Q 960 ${1150 + Math.sin(t * 1.2) * 6} 900 1450 Q 880 1700 940 1920 Z`} fill={MAA.robe} {...st} />
  </g>
);

const BabyCloseUp: React.FC<{ f: number; ctx: SceneCtx; s0: number; pat?: boolean }> = ({ f, ctx, s0, pat }) => {
  const t = f / 30;
  const turn = babyTurn(f);
  const talk = says("baby", f, ctx);
  const zoom = 1.5 + k01(f, s0, s0 + 200) * 0.12;
  return (
    <g>
      <MotherArmFrame t={t} />
      <BabyFront x={560 + turn * 20} y={930} s={zoom} t={t} turn={mix(-0.35, 0.75, turn)} look={mix(-0.6, 0.9, turn)} suck={turn < 0.2 && talk < 0.05 ? 1 : 0} talk={talk} eyeOpen={pat ? 0.55 + 0.45 * Math.max(0, Math.sin(t * 0.4)) : (f % 113) < 3 ? 0.1 : 1} brow={turn * 0.2} tilt={mix(-6, 4, turn)} hand={1} dupatta={MAA.turban} />
      {pat && <HandReach from={[1180, 420]} to={[640, 560 + Math.sin(t * 2.2) * 14]} k={0.92} skin={MAA.skin} sleeve={MAA.robe} mode="flat" s={1.5} />}
    </g>
  );
};

const MotherCloseUp: React.FC<{ f: number; ctx: SceneCtx; s0: number; mood: "frozen" | "ask" | "hope" }> = ({ f, ctx, s0, mood }) => {
  const t = f / 30;
  const talk = says("maa", f, ctx);
  const zoom = 1.45 + k01(f, s0, s0 + 260) * 0.14;
  const frozen = mood === "frozen";
  return (
    <g transform={`translate(540 1180) scale(${zoom}) translate(-540 -1180)`}>
      <MusafirFront
        x={540}
        y={1240}
        s={1.15}
        look={MAA}
        light="r"
        pose={{ t, eyeOpen: frozen ? 1 : (f % 97) < 3 ? 0.1 : 1, wide: frozen ? 0.9 : mood === "ask" ? 0.35 : 0.2, brow: frozen ? 0.6 : mood === "ask" ? -0.6 : 0.5, mouth: talk > 0.05 ? "open" : frozen ? "open" : mood === "hope" ? "smile" : "sad", talk, lookX: frozen ? 0.15 : 0.35, lookY: mood === "ask" ? 0.55 : frozen ? 0.25 : 0, tilt: mood === "ask" ? 6 : 0, turn: 0.15, hands: "hold", handsUp: 1, holdW: 150 }}
        held={<BabyBundle x={0} y={-10} s={2.6} t={t} turn={mood === "ask" ? 0.5 : 0} flip />}
      />
    </g>
  );
};

/** The girl's face among the blows: hands fall into frame from above, she flinches, dust; no blood. */
const GirlCloseUp: React.FC<{ f: number; ctx: SceneCtx; s0: number; beaten: boolean; end?: boolean }> = ({ f, ctx, s0, beaten, end }) => {
  const t = f / 30;
  const talk = says("girl", f, ctx);
  const hit = beaten && hitNow(f);
  const shake = hit ? Math.sin(f * 2.3) * 10 : 0;
  const zoom = 1.4 + k01(f, s0, s0 + 300) * 0.12;
  const up = end ? io(k01(f, R.s10[0] + 10, wf("s10#0", 9))) : 0.4;
  return (
    <g transform={`translate(${shake} ${Math.abs(shake) * 0.4})`}>
      {end && (
        <>
          <defs>
            <radialGradient id="warmEnd" cx="0.85" cy="0.1" r="0.9">
              <stop offset="0" stopColor="#ffd28a" stopOpacity={0.45} />
              <stop offset="1" stopColor="#ffd28a" stopOpacity={0} />
            </radialGradient>
          </defs>
          <rect x={0} y={0} width={1080} height={1920} fill="url(#warmEnd)" />
        </>
      )}
      <g transform={`translate(540 1180) scale(${zoom}) translate(-540 -1180)`}>
        
        <MusafirFront
          x={540}
          y={1240}
          s={1.12}
          look={GIRL}
          light="r"
          pose={{ t, eyeOpen: hit ? 0.1 : end ? 0.9 : 0.75, wide: 0, brow: end ? -0.2 : -0.8, mouth: talk > 0.05 ? "open" : "sad", talk, lookX: 0, lookY: mix(0.4, -0.7, up), tilt: hit ? -12 : end ? -4 : 4, turn: hit ? -0.4 : 0.1, tear: beaten ? k01(f, s0 + 20, s0 + 160) : end ? 0.6 : 0.4, hands: beaten ? "dua" : "none", handsUp: beaten ? 0.25 : 0 }}
        />
        {/* dust on her face and scarf */}
        <g opacity={0.35}>
          <ellipse cx={470} cy={1210} rx={40} ry={18} fill="#c8a878" />
          <ellipse cx={640} cy={1080} rx={26} ry={12} fill="#c8a878" />
          <ellipse cx={420} cy={930} rx={60} ry={22} fill="#d8c09a" />
        </g>
      </g>
      {beaten &&
        [2, 3, 4].map((k) => {
          const ph = blowPhase(f, k);
          if (ph < 0.45) return null;
          const fromX = k === 3 ? 1180 : -100;
          const reach = ph < 0.7 ? mix(0.2, 0.45, (ph - 0.45) / 0.25) : ph < 0.82 ? mix(0.45, 0.95, io((ph - 0.7) / 0.12)) : mix(0.95, 0.5, (ph - 0.82) / 0.18);
          return <HandReach key={k} from={[fromX, -80]} to={[k === 3 ? 660 : 430, k === 4 ? 980 : 860]} k={reach} skin={CROWD[k].skin} sleeve={CROWD[k].robe} mode="flat" s={1.6} />;
        })}
      {hit && <circle cx={560} cy={880} r={140} fill="#f0dcb4" opacity={0.25} />}
    </g>
  );
};

/** Foregrounds for the over-the-shoulder shots. */
const OtsMother: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <path d={`M -60 1920 L -60 1180 Q 120 ${1040 + Math.sin(t * 1.3) * 6} 330 1180 Q 470 1300 520 1920 Z`} fill={MAA.turban} {...st} />
    <path d="M 40 1250 Q 200 1180 330 1300" fill="none" stroke="#fff" strokeWidth={9} opacity={0.14} />
  </g>
);
const BabyBackHead: React.FC<{ t: number }> = ({ t }) => (
  <g transform={`translate(170 ${1620 + Math.sin(t * 2.4) * 4})`}>
    <path d="M -300 400 Q -280 200 -60 210 Q 200 220 260 400 Z" fill={MAA.turban} {...st} />
    <ellipse cx={-20} cy={60} rx={210} ry={220} fill={BABY_LOOK.skin} {...st} />
    <ellipse cx={-20} cy={-40} rx={200} ry={120} fill={BABY_LOOK.stubble} opacity={0.18} />
    <ellipse cx={-90} cy={-60} rx={60} ry={28} fill="#fff6e6" opacity={0.4} transform="rotate(-20 -90 -60)" />
    <ellipse cx={190} cy={70} rx={28} ry={42} fill={BABY_LOOK.skinShade} {...st} />
  </g>
);

/** Straight down on mother and child (s8). */
const TopDownMother: React.FC<{ f: number; P: Pts; ctx: SceneCtx }> = ({ f, P, ctx }) => {
  const p = P.maa;
  if (!p) return null;
  const s = p[2] / 140;
  const t = f / 30;
  const talk = says("maa", f, ctx);
  const nod = Math.sin(t * 3) * talk * 6;
  return (
    <g transform={`translate(${p[0] + 40 * s} ${p[1] - 10 * s}) scale(${s}) rotate(${-90 + nod})`}>
      <ellipse cx={0} cy={60} rx={150} ry={120} fill={MAA.robe} {...st} />
      <ellipse cx={0} cy={-30} rx={120} ry={92} fill={MAA.turban} {...st} />
      <path d="M -110 -20 Q 0 40 110 -20" fill="none" stroke="#fff" strokeWidth={6} opacity={0.15} />
      <g transform={`translate(0 120)`}>
        <ellipse cx={0} cy={20} rx={70} ry={46} fill={BABY_LOOK.wrap} {...st} />
        <circle cx={0} cy={-28} r={34} fill={BABY_LOOK.skin} {...st} />
        <circle cx={0} cy={-34} r={26} fill={BABY_LOOK.stubble} opacity={0.2} />
      </g>
      <ellipse cx={-110} cy={110} rx={32} ry={22} fill={MAA.skin} {...st} />
      <ellipse cx={110} cy={110} rx={32} ry={22} fill={MAA.skin} {...st} />
    </g>
  );
};

// ---------------------------------------------------------------- one shot's picture
const flashback = (f: number) => f >= R.s9[0] && f < R.s10[0];

const ShotLayer: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  const { kind, s0, s1 } = kindAt(f);
  const t = f / 30;
  const P = pts(f);
  switch (kind) {
    case "babyClose":
    case "babyClose2":
      return <BabyCloseUp f={f} ctx={ctx} s0={s0} />;
    case "babyHand":
      return <BabyCloseUp f={f} ctx={ctx} s0={s0} pat />;
    case "maaFace":
      return <MotherCloseUp f={f} ctx={ctx} s0={s0} mood="frozen" />;
    case "maaPush":
      return <MotherCloseUp f={f} ctx={ctx} s0={s0} mood="ask" />;
    case "girlFace":
      return <GirlCloseUp f={f} ctx={ctx} s0={s0} beaten />;
    case "girlFace2":
      return <GirlCloseUp f={f} ctx={ctx} s0={s0} beaten={false} />;
    case "girlHold":
      return <GirlCloseUp f={f} ctx={ctx} s0={s0} beaten={false} end />;
    case "topDown":
      return <TopDownMother f={f} P={P} ctx={ctx} />;
    case "otsMaa":
      return (
        <g>
          <People f={f} ctx={ctx} noMother />
          <OtsMother t={t} />
        </g>
      );
    case "babyPov":
      return (
        <g>
          <People f={f} ctx={ctx} noMother />
          <BabyBackHead t={t} />
        </g>
      );
    case "replay": {
      // the hook's close-up comes back, then the camera swings behind the baby: he is looking at the girl
      const p = (f - s0) / Math.max(1, s1 - s0);
      if (p < 0.4) return <BabyCloseUp f={f} ctx={ctx} s0={s0} />;
      return (
        <g>
          <People f={f} ctx={ctx} noMother />
          <BabyBackHead t={t} />
        </g>
      );
    }
    case "riderBack":
      return <People f={f} ctx={ctx} replay noMother />;
    case "girlEnd": {
      const g = P.girl;
      if (!on(g)) return null;
      const s = puppetScale({ x: g![0], y: g![1], pxPerM: g![2] }, 1.58);
      const up = io(k01(f, R.s10[0] + 10, wf("s10#0", 9)));
      return (
        <g>
          <ContactShadow x={g![0]} y={g![1]} w={160 * s} o={0.4} />
          <Musafir x={g![0]} y={g![1]} scale={s} look={GIRL} noShadow light="r" pose={pose({ kneel: 1, lean: mix(18, 2, up), headTilt: mix(30, -16, up), armF: [30, 40], armB: [20, 30], brow: -0.3, mouth: says("girl", f, ctx) > 0.05 ? "open" : "neutral", talk: says("girl", f, ctx), look: 0.2, time: t })} />
        </g>
      );
    }
    default:
      return <People f={f} ctx={ctx} />;
  }
};

const SCENE_STARTS = new Set(Object.values(R).map((r) => r[0] + 1));
const XF = 15; // dissolve length (frames)
const E = 10; // scene-edge dip

const scene = (id: keyof typeof R): SceneVisual => {
  const range: [number, number] = [R[id][0], R[id][1]];
  return {
    nominal: range,
    render: (f, ctx) => {
      const isLast = id === "s10";
      const dip = Math.max(range[0] > 0 ? 1 - Math.min(1, (f - range[0]) / E) : 0, isLast ? 0 : Math.min(1, Math.max(0, (f - (range[1] - E)) / E)));
      const bf = worldFrame(f, TOTAL);
      const cut = SHOTS.filter((s) => !SCENE_STARTS.has(s) && s <= bf && bf < s + XF && s - 2 >= range[0]).pop();
      const held = cut !== undefined ? cut - 2 : null;
      return (
        <g>
          <World f={f} />
          <ShotLayer f={f} ctx={ctx} />
          {held !== null && (
            <g opacity={1 - io((bf - cut!) / XF)}>
              <World f={held} />
              <ShotLayer f={held} ctx={ctx} />
            </g>
          )}
          {flashback(f) && kindAt(f).kind === "riderBack" && <rect x={0} y={0} width={1080} height={1920} fill="#3a2440" opacity={0.22} />}
          {dip > 0 && <rect x={0} y={0} width={1080} height={1920} fill="#1a120c" opacity={0.85 * io(dip)} />}
        </g>
      );
    },
  };
};

const visualsScenes: Record<string, SceneVisual> = {
  "s1-hook": scene("s1"),
  "s2-frame": scene("s2"),
  "s3-maa": scene("s3"),
  "s4-sawar": scene("s4"),
  "s5-pehli": scene("s5"),
  "s6-kaneez": scene("s6"),
  "s7-doosri": scene("s7"),
  "s8-sawaal": scene("s8"),
  "s9-raaz": scene("s9"),
  "s10-end": scene("s10"),
};

// ---------------------------------------------------------------- overlay: hook words and the end line
const textStyle = (size: number): React.CSSProperties => ({
  fontFamily: "Inter, 'DejaVu Sans', sans-serif",
  fontWeight: 900,
  fontSize: size,
  color: "#ffd98a",
  textAlign: "center",
  WebkitTextStroke: `${Math.round(size / 9)}px #2a1a10`,
  paintOrder: "stroke fill",
  textShadow: "0 8px 18px rgba(0,0,0,0.45)",
});
const pop = (f: number, a: number) => Math.min(1, 0.8 + (f - a) * 0.05);
const END = W["s10#1"][0] - 1 - 20;

const Overlay: React.FC<{ f: number; lang: "ur" | "en" }> = ({ f, lang }) => (
  <AbsoluteFill>
    {f < 110 && (
      <AbsoluteFill style={{ alignItems: "center", paddingTop: 230, opacity: Math.min(1, (110 - f) / 8) }}>
        <div style={{ ...textStyle(104), transform: `scale(${pop(f, 0)})` }}>{tr(lang, { ur: "Godi ka bachcha…", en: "A baby in arms…" })}</div>
        {f > 40 && <div style={{ ...textStyle(110), marginTop: 10, transform: `scale(${pop(f, 40)})` }}>{tr(lang, { ur: "bol pada!", en: "spoke!" })}</div>}
      </AbsoluteFill>
    )}
    {f >= END && (
      <AbsoluteFill style={{ alignItems: "center", paddingTop: 260, opacity: Math.min(1, (f - END) / 10) }}>
        <div style={{ ...textStyle(96), maxWidth: 940, lineHeight: 1.1 }}>{tr(lang, { ur: "Chamak se nahi, sach se pehchano.", en: "Judge by truth, not by shine." })}</div>
        <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 34, color: "#fff4dc", marginTop: 22, textShadow: "0 2px 6px #2a1a10" }}>{tr(lang, { ur: "Sahih Bukhari 3436 · Sahih Muslim 2550", en: "Sahih al-Bukhari 3436 · Sahih Muslim 2550" })}</div>
      </AbsoluteFill>
    )}
  </AbsoluteFill>
);

// ---------------------------------------------------------------- frame check data (camera from Blender, people from the anchors' world spots)
const WORLD: Record<string, [number, number, number]> = { maa: [-2.28, 6.0, 0.56], baby: [-2.03, 5.95, 0.98] };
const inspect = (f: number): FrameInfo | null => {
  const c = CAM[String(worldFrame(f, TOTAL))];
  if (!c) return null;
  const { kind } = kindAt(f);
  const close = ["babyClose", "babyClose2", "babyHand", "maaFace", "maaPush", "girlFace", "girlFace2", "girlHold", "topDown"].includes(kind);
  return { closeUp: close, shot: { pos: [c[0], c[1], c[2]], at: [c[3], c[4], c[5]] }, actors: close ? [] : [{ key: "maa", at: WORLD.maa, h: 1.0, face: [1, 0, 0] }] };
};

const sfx = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/${file}`, at, volume, until });
const blowSfx = () => {
  const out: ReturnType<typeof sfx>[] = [];
  for (let f = R.s6[0] + 20; f < R.s7[1]; f += 31) out.push(sfx("sand-thud.mp3", f, 0.22));
  return out;
};

export const godiKaBachchaBolaVisuals: FilmVisuals = {
  scenes: visualsScenes,
  ambience: { file: "sfx/village-ambience.mp3", volume: 0.1 },
  sfx: [
    sfx("crowd-angry.mp3", 0, 0.3, R.s1[1]),
    sfx("breeze.mp3", R.s2[0], 0.3, R.s3[1]),
    sfx("birds.mp3", R.s2[0], 0.25, R.s3[1]),
    sfx("baby-coo.mp3", wf("s3#0", 10), 0.35),
    sfx("hooves.mp3", R.s4[0], 0.45, R.s5[1]),
    sfx("horse.mp3", wf("s4#1", 0), 0.3),
    sfx("gasp.mp3", wf("s5#0", 8), 0.3),
    sfx("magic-shimmer.mp3", wf("s5#0", 9), 0.15),
    sfx("heartbeat-slow.mp3", W["s5#1"][0] - 1, 0.35, lineEnd("s5#1")),
    sfx("crowd-angry.mp3", R.s6[0], 0.4, R.s7[1]),
    ...blowSfx(),
    sfx("cloth.mp3", R.s7[0] + 10, 0.4),
    sfx("magic-shimmer.mp3", wf("s7#1", 9), 0.15),
    sfx("whisper.mp3", R.s8[0], 0.12),
    sfx("hooves.mp3", R.s9[0], 0.3, W["s9#1"][0] - 1),
    sfx("heartbeat-slow.mp3", R.s9[0], 0.3, R.s9[1]),
    sfx("breeze.mp3", R.s10[0], 0.3, R.s10[1]),
    sfx("chime.wav", END, 0.5),
  ],
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
  inspect,
};
