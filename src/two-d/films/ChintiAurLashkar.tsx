// "Chinti aur Lashkar" (Quran, An-Naml 27:17-19): 9:16 Short, ~58 s, all from an ant's eye.
// Nobody of the army is ever shown (no Prophet, no man, no jinn, no shadow of a man): only dust, shaking ground,
// pebbles, bird shadows and sound. Ants never speak: the narrator quotes the Quran.
// Structure: flash-forward hook -> calm dawn -> countdown of the shaking ground -> twist ("unhein pata bhi na chale").

import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { tr } from "../film/types";
import type { Lang } from "../film/schema";
import type { FilmVisuals, SfxCue } from "../film/types";
import { blink, camPath, clamp01, easeBack, kf, layerTransform, shake, VH, VW, type Cam } from "../kit";
import { FlashFx, IrisFx, LightLeak, RewindFx, WhipFx } from "../library/Fx";
import {
  Ant,
  AntEgg,
  AntFace,
  AntHill,
  Beetle,
  BirdShadows,
  Burrow,
  DewDrop,
  DustWall,
  GrassBand,
  GrassBlade,
  Grasshopper,
  Leaf,
  MeadowSky,
  Motes,
  Pebble,
  SoilGround,
  WheatGrain,
  type AntExpr,
  type AntKind,
} from "../library/Meadow";
import { Birds, LightRays } from "../library/Village";

const G = 1350; // ground line (world)
const HILL = 900; // ant hill entrance x (world)

const S1 = 0;
const S2 = 120;
const S3 = 330;
const S4 = 560;
const S5 = 720;
const S6 = 1000;
const S6B = 1130;
const S7 = 1270;
const S7B = 1420;
const S8 = 1600;
const END = 1740;

// ------------------------------------------------------------------ story curves (all from the frame number)
/** How near/thick the dust is 0..1. The hook is a flash-forward, so it already has dust. */
const dustK = (f: number) =>
  f < S2 ? 0.55 : kf(f, [[S2, 0], [S3, 0], [S3 + 140, 0.3], [S5, 0.55], [S6, 0.95], [S7 + 80, 1], [S7B, 0.35], [S7B + 90, 0]]);
/** Darkness under the dust 0..1. */
const darkK = (f: number) => (f < S2 ? 0.15 : kf(f, [[S5 + 160, 0], [S6 + 20, 0.75], [S7 + 90, 0.8], [S7B, 0.1], [S7B + 60, 0]]));
/** Ground shaking 0..1 (hushed at the twist). */
const quakeK = (f: number) =>
  f < S2
    ? 0.6
    : kf(f, [[S3 - 5, 0], [S3 + 10, 0.35], [S5, 0.7], [S6, 1], [S6 + 36, 1], [S6 + 50, 0.12], [S7, 0.12], [S7 + 20, 0.75], [S7 + 100, 0.6], [S7B - 20, 0]]);
const THUD = 22;
/** Camera shake from the marching thuds. */
const thud = (f: number) => {
  const q = quakeK(f);
  if (q < 0.05) return { x: 0, y: 0 };
  const at = f - (f % THUD);
  const s = shake(f, at, 3 + q * 7, 12);
  return { x: s.x, y: s.y };
};
const jumpOf = (f: number, i: number) => quakeK(f) * Math.max(0, Math.sin(((f % THUD) / THUD) * Math.PI * 2 + i)) * (8 + (i % 3) * 6);

const skyFor = (f: number) => {
  if (f >= S7B) return { mood: "dust" as const, to: "gold" as const, k: kf(f, [[S7B, 0.2], [S7B + 90, 1]]) };
  if (f >= S5 + 160) return { mood: "dust" as const, to: "dark" as const, k: darkK(f) };
  return { mood: "dawn" as const, to: "dust" as const, k: dustK(f) };
};
const tone = (f: number) => (f >= S7B + 40 ? "gold" : dustK(f) > 0.6 ? "dusty" : "fresh") as "gold" | "dusty" | "fresh";

// ------------------------------------------------------------------ helpers
// Depth without SVG blur filters: a full-screen feGaussianBlur on every layer (x5 motion-blur samples) made this
// film ~5x slower to render than the others. Far/near layers get softer opacity and paler tones instead.
const L: React.FC<{ cam: Cam; depth: number; blur?: number; children: React.ReactNode }> = ({ cam, depth, blur = 0, children }) => (
  <g transform={layerTransform(cam, depth, VW, VH)} data-depth={blur}>
    {children}
  </g>
);

const withShake = (cam: Cam, f: number, k = 1): Cam => {
  const s = thud(f);
  return { ...cam, x: cam.x + s.x * k, y: cam.y + s.y * k };
};

/** Grade over the whole frame: dust tint, darkness, vignette (screen space). */
const Grade: React.FC<{ f: number; warm?: number }> = ({ f, warm = 0 }) => {
  const d = dustK(f);
  const dk = darkK(f);
  return (
    <g>
      <defs>
        <radialGradient id="ch-vig" cx="50%" cy="46%" r="75%">
          <stop offset="0.5" stopColor="#000" stopOpacity={0} />
          <stop offset="1" stopColor="#1a0e04" stopOpacity={0.5 + dk * 0.3} />
        </radialGradient>
      </defs>
      <rect x={0} y={0} width={VW} height={VH} fill="#c48a4a" opacity={d * 0.22} style={{ mixBlendMode: "multiply" }} />
      <rect x={0} y={0} width={VW} height={VH} fill="#1a0f06" opacity={dk * 0.42} />
      {warm > 0 && <rect x={0} y={0} width={VW} height={VH} fill="#ffcf7a" opacity={warm * 0.16} style={{ mixBlendMode: "screen" }} />}
      <rect x={0} y={0} width={VW} height={VH} fill="url(#ch-vig)" />
    </g>
  );
};

/** The meadow at ant height: sky, dust wall, far grass, soil, action (children), foreground grass, motes, grade. */
const World: React.FC<{ cam: Cam; f: number; children?: React.ReactNode; front?: React.ReactNode; fg?: boolean; birds?: number; hill?: boolean; warm?: number }> = ({
  cam,
  f,
  children,
  front,
  fg = true,
  birds = -1,
  hill = true,
  warm = 0,
}) => {
  const t = f / 30;
  const sky = skyFor(f);
  const d = dustK(f);
  const q = quakeK(f);
  const sway = Math.sin(t * 9) * 14 * q;
  const tn = tone(f);
  return (
    <>
      <L cam={cam} depth={0}>
        <MeadowSky w={VW} h={VH} mood={sky.mood} to={sky.to} k={sky.k} t={t} sunX={f >= S7B ? 640 : 760} sunY={f >= S7B ? 640 : 560} />
      </L>
      {f >= S7B && (
        <L cam={cam} depth={0.05}>
          <LightRays x={640} y={500} t={t} o={0.22 * kf(f, [[S7B, 0], [S7B + 80, 1]])} />
        </L>
      )}
      {f < S3 + 40 && f >= S2 && (
        <L cam={cam} depth={0.1}>
          <Birds t={t} x={200 + t * 40} y={420} n={4} />
        </L>
      )}
      {d > 0.02 && (
        <L cam={cam} depth={0.15} blur={3}>
          <g transform="translate(-300 0)">
            <DustWall w={VW + 600} y={G - 280} k={d} t={t} />
          </g>
        </L>
      )}
      <L cam={cam} depth={0.4} blur={4}>
        <GrassBand x0={-1600} x1={2800} base={G - 120} n={46} seed={3} hMin={260} hMax={700} sway={sway * 0.4} t={t} tone={tn === "dusty" ? "dusty" : "far"} />
      </L>
      <L cam={cam} depth={0.7} blur={2}>
        <GrassBand x0={-1600} x1={2800} base={G - 40} n={30} seed={7} hMin={420} hMax={1100} sway={sway * 0.7} t={t} tone={tn === "dusty" ? "dusty" : "fresh"} />
      </L>
      <L cam={cam} depth={1}>
        <SoilGround w={VW + 1600} y={G} t={t} tremble={q} tone={tn === "gold" ? "gold" : tn === "dusty" ? "dusty" : "fresh"} />
        {hill && <AntHill x={HILL} y={G + 30} s={1} t={t} tremble={q} glow={0.4} />}
        <Pebble x={-160} y={G + 40} r={70} jump={jumpOf(f, 1)} seed={2} />
        <Pebble x={1500} y={G + 60} r={90} jump={jumpOf(f, 2)} seed={5} tone="#a8987e" />
        <Pebble x={260} y={G + 120} r={30} jump={jumpOf(f, 3)} seed={8} />
        {birds >= 0 && <BirdShadows w={VW} y={G + 120} p={birds} n={3} o={0.35} />}
        {children}
      </L>
      {fg && (
        <L cam={cam} depth={1.5} blur={6}>
          <GrassBand x0={-900} x1={2200} base={G + 700} n={7} seed={11} hMin={500} hMax={900} sway={sway} t={t} tone={tn === "dusty" ? "dusty" : "fresh"} />
        </L>
      )}
      {front}
      <Motes w={VW} h={VH} t={t} n={30} color={d > 0.5 ? "#e8c08a" : "#fff4c8"} o={0.55 + d * 0.3} />
      <Grade f={f} warm={warm} />
    </>
  );
};

/** A line of worker ants walking right towards the hill (loops). */
const AntLine: React.FC<{ f: number; x0: number; x1: number; n: number; y: number; s: number; speed: number; seed?: number; kinds?: AntKind[] }> = ({
  f,
  x0,
  x1,
  n,
  y,
  s,
  speed,
  seed = 0,
  kinds = ["dark", "red", "dark"],
}) => {
  const t = f / 30;
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const p = (i / n + t * speed + seed * 0.13) % 1;
        const x = x0 + p * (x1 - x0);
        const o = clamp01((x1 - x) / 80) * clamp01((x - x0) / 80);
        return (
          <g key={i} opacity={o}>
            <Ant x={x} y={y + (i % 2) * 14} s={s} t={t + i * 0.3} walk={1} speed={2 + speed * 20} kind={kinds[i % kinds.length]} carry={i % 3 === 1 ? <WheatGrain s={0.6} /> : undefined} />
          </g>
        );
      })}
    </>
  );
};

/** Front close-up of the guard ant over a blurred world (emotional beats). */
const Close: React.FC<{ f: number; cam: Cam; expr: AntExpr; look?: number; lookY?: number; turn?: number; s?: number; y?: number; warm?: number; light?: string }> = ({
  f,
  cam,
  expr,
  look = 0,
  lookY = 0,
  turn = 0,
  s = 1,
  y = 980,
  warm = 0,
  light,
}) => {
  const t = f / 30;
  const sky = skyFor(f);
  const d = dustK(f);
  return (
    <>
      <L cam={cam} depth={0}>
        <MeadowSky w={VW} h={VH} mood={sky.mood} to={sky.to} k={sky.k} t={t} />
      </L>
      {d > 0.02 && (
        <L cam={cam} depth={0.2} blur={3}>
          <g transform="translate(-300 0)">
            <DustWall w={VW + 600} y={G - 80} k={d} t={t} />
          </g>
        </L>
      )}
      <L cam={cam} depth={0.5} blur={7}>
        <GrassBand x0={-600} x1={1700} base={G + 200} n={18} seed={5} hMin={600} hMax={1300} t={t} sway={Math.sin(t * 9) * 10 * quakeK(f)} tone={tone(f) === "dusty" ? "dusty" : "fresh"} />
        <SoilGround w={VW + 600} y={G + 200} t={t} tremble={quakeK(f)} tone={tone(f)} />
      </L>
      <L cam={cam} depth={1}>
        <g transform="translate(-200 0)">
          <SoilGround w={VW + 400} y={y + 450 * s} t={t} tremble={quakeK(f)} tone={tone(f)} />
        </g>
        <AntFace x={540} y={y} s={s} t={t} expr={expr} eye={blink(f, 7)} look={look} lookY={lookY} turn={turn} dust={d * 0.6} light={light ?? (d > 0.5 ? "#ffc070" : "#ffe7a8")} />
      </L>
      <Motes w={VW} h={VH} t={t} n={36} color={d > 0.5 ? "#e8c08a" : "#fff4c8"} o={0.7} />
      <Grade f={f} warm={warm} />
    </>
  );
};

// ------------------------------------------------------------------ scenes
const Scene1: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  if (f < S1 + 66) {
    // flash-forward: the guard's face, eyes on the dust, ground thudding
    const cam = withShake({ x: 540, y: 960, zoom: kf(f, [[S1, 1.02], [S1 + 66, 1.12]]) }, f, 0.8);
    return <Close f={f} cam={cam} expr="fear" look={-0.8} lookY={-0.2} turn={-0.15} />;
  }
  // ground level: a pebble jumps in slow motion, the guard small behind it, the dust wall rising
  const cam = withShake({ x: kf(f, [[S1 + 66, 640], [S2, 700]]), y: G - 200, zoom: 2.0 }, f, 0.6);
  return (
    <World cam={cam} f={f} hill={false}>
      <Ant x={800} y={G + 10} s={0.8} t={t} kind="gold" flip expr="fear" eye={blink(f, 3)} head={-8} />
      <Pebble x={540} y={G + 90} r={60} jump={20 + Math.abs(Math.sin(t * 3)) * 60} seed={4} />
    </World>
  );
};

const Scene2: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  if (f < S2 + 95) {
    // calm dawn: the valley of the ants, lines of workers going home with grain and eggs
    const cam = camPath(f, [
      [S2, 300, G - 380, 1.05],
      [S2 + 95, 520, G - 360, 1.15],
    ]);
    return (
      <World cam={cam} f={f}>
        <AntLine f={f} x0={-700} x1={HILL - 40} n={9} y={G + 20} s={0.32} speed={0.06} />
        <AntLine f={f} x0={-500} x1={HILL - 60} n={6} y={G + 70} s={0.38} speed={0.05} seed={3} kinds={["red", "dark"]} />
        {/* the cast, introduced: ziddi with a big grain, the old one, the little one with an egg */}
        <Ant x={kf(f, [[S2, 120], [S2 + 95, 300]], (v) => v)} y={G + 120} s={0.7} t={t} walk={0.6} kind="dark" carry={<WheatGrain s={1.4} r={-6} />} />
        <Ant x={kf(f, [[S2, -60], [S2 + 95, 40]], (v) => v)} y={G + 110} s={0.62} t={t} walk={0.35} speed={1.4} kind="old" head={8} />
        <Ant x={kf(f, [[S2, 380], [S2 + 95, 600]], (v) => v)} y={G + 140} s={0.48} t={t} walk={1} speed={3.6} kind="red" carry={<AntEgg s={1.1} />} />
      </World>
    );
  }
  // the guard on her lookout: top of a bent grass blade, antennae sweeping; at the end she freezes and turns
  const bend = 40 + Math.sin(t * 1.3) * 10;
  const tipX = 620 + bend;
  const tipY = G + 40 - 840;
  const cam = camPath(f, [
    [S2 + 95, 600, tipY + 160, 1.5],
    [S3, 640, tipY + 120, 1.8],
  ]);
  const freeze = kf(f, [[S3 - 40, 0], [S3 - 28, 1]], easeBack);
  return (
    <World cam={cam} f={f} hill={false}>
      <GrassBlade x={620} base={G + 40} h={840} w={90} bend={bend} color="#7cc044" dark="#3f7a22" />
      <Ant x={tipX - 10} y={tipY + 60} s={0.8} t={t} kind="gold" flip={freeze > 0.5} expr={freeze > 0.5 ? "fear" : "calm"} eye={blink(f, 11)} head={-6 + Math.sin(t * 2) * 6 * (1 - freeze)} look={Math.sin(t * 1.5)} />
      <Leaf x={360} y={tipY + 330} w={420} r={-12} />
      <DewDrop x={380} y={tipY + 280} r={48} t={t} ripple={0} />
    </World>
  );
};

const Scene3: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  if (f < S3 + 30) {
    // insert: the dew drop shivers with every thud (rings), ≤1 s
    const cam = withShake({ x: 540, y: 960, zoom: kf(f, [[S3, 1.0], [S3 + 30, 1.06]]) }, f, 0.4);
    return (
      <>
        <L cam={cam} depth={0}>
          <MeadowSky w={VW} h={VH} mood="dawn" to="dust" k={0.1} t={t} />
        </L>
        <L cam={cam} depth={0.5} blur={8}>
          <GrassBand x0={-400} x1={1500} base={1700} n={14} seed={2} hMin={700} hMax={1400} t={t} />
        </L>
        <L cam={cam} depth={1}>
          <Leaf x={540} y={1200} w={1300} r={-4} />
          <DewDrop x={560} y={1040} r={190} t={t} ripple={0.4 + quakeK(f) * 1.6} />
        </L>
        <Grade f={f} />
      </>
    );
  }
  if (f < S3 + 70) {
    // her face: she hears it
    const cam = withShake({ x: 540, y: 960, zoom: kf(f, [[S3 + 30, 1.0], [S3 + 70, 1.1]], easeBack) }, f, 0.6);
    return <Close f={f} cam={cam} expr="fear" look={kf(f, [[S3 + 30, 0.4], [S3 + 40, -0.9]], easeBack)} />;
  }
  if (f < S3 + 140) {
    // the meadow panics: grasshopper leaps, beetle flies off, pebbles jump; handheld
    const cam = withShake(camPath(f, [[S3 + 70, 480, G - 240, 1.6], [S3 + 140, 540, G - 230, 1.7]]), f);
    return (
      <World cam={cam} f={f} hill={false}>
        <Grasshopper x={200} y={G + 60} s={0.9} t={t} jump={clamp01((f - S3 - 80) / 26)} />
        <Beetle x={820} y={G + 90} s={0.8} t={t} fly={clamp01((f - S3 - 100) / 30)} flip />
        <Ant x={560} y={G + 120} s={0.9} t={t} kind="gold" flip expr="fear" eye={blink(f, 5)} head={-10} walk={0} />
      </World>
    );
  }
  // wide, low: the dust wall rises over the horizon, huge bird shadows sweep over the ground
  const cam = withShake(camPath(f, [[S3 + 140, 360, G - 640, 0.8], [S4, 420, G - 700, 0.74]]), f);
  return (
    <World cam={cam} f={f} birds={clamp01((f - S3 - 150) / 80)} hill>
      <AntLine f={f} x0={-600} x1={HILL - 40} n={8} y={G + 30} s={0.3} speed={0.1} />
      <Ant x={760} y={G + 200} s={1.1} t={t} kind="gold" flip expr="fear" eye={blink(f, 9)} />
    </World>
  );
};

const Scene4: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  if (f < S4 + 50) {
    // she runs home; camera tracks with her
    const x = kf(f, [[S4, 300], [S4 + 50, HILL - 150]], (v) => v);
    const cam = withShake({ x: x + 60, y: G - 200, zoom: 2.0 }, f, 0.6);
    return (
      <World cam={cam} f={f}>
        <Ant x={x} y={G + 20} s={0.7} t={t} walk={1} speed={4.2} kind="gold" expr="fear" eye={blink(f, 2)} />
      </World>
    );
  }
  if (f < S4 + 90) {
    // at the door of safety: one step and she is in... she stops
    const stop = kf(f, [[S4 + 50, 1], [S4 + 64, 0]]);
    const cam = withShake(camPath(f, [[S4 + 50, HILL - 80, G - 200, 2.1], [S4 + 90, HILL - 60, G - 190, 2.3]]), f, 0.5);
    return (
      <World cam={cam} f={f}>
        <Ant x={HILL - 150 + (1 - stop) * 30} y={G - 40} s={0.6} t={t} walk={stop} speed={4} kind="gold" expr="calm" head={kf(f, [[S4 + 64, 0], [S4 + 80, -14]])} look={-1} eye={blink(f, 4)} />
      </World>
    );
  }
  // front close-up: she turns back. Brave.
  const cam = withShake({ x: 540, y: 960, zoom: kf(f, [[S4 + 90, 1.05], [S5, 1.16]]) }, f, 0.5);
  return <Close f={f} cam={cam} expr={f < S4 + 110 ? "fear" : "brave"} turn={kf(f, [[S4 + 90, 0.35], [S4 + 115, -0.3]], easeBack)} look={kf(f, [[S4 + 90, 0.6], [S4 + 115, -0.7]], easeBack)} />;
};

const Scene5: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  if (f < S5 + 70) {
    // low-angle hero shot: she climbs a pebble and rears up, antennae waving
    const climb = kf(f, [[S5, 0], [S5 + 34, 1]]);
    const rear = kf(f, [[S5 + 34, 0], [S5 + 44, 1]], easeBack);
    const cam = withShake(camPath(f, [[S5, 560, G - 200, 1.55], [S5 + 70, 560, G - 260, 1.75]]), f, 0.7);
    return (
      <World cam={cam} f={f}>
        <Pebble x={560} y={G + 40} r={170} jump={jumpOf(f, 4) * 0.4} seed={6} tone="#bcae96" />
        <Ant x={400 + climb * 160} y={G + 40 - climb * 165} s={0.8} t={t} walk={1 - rear} speed={3} kind="gold" flip={false} expr="brave" rear={rear} head={rear * -6} eye={blink(f, 6)} />
      </World>
    );
  }
  if (f < S5 + 130) {
    // the ziddi worker will not let go of his grain; she pushes him, he drops it and runs
    const drop = kf(f, [[S5 + 100, 0], [S5 + 108, 1]], easeBack);
    const run = clamp01((f - S5 - 104) / 20);
    const cam = withShake(camPath(f, [[S5 + 70, 520, G - 130, 2.1], [S5 + 130, 580, G - 130, 2.2]]), f, 0.6);
    const push = Math.max(0, Math.sin((f - S5 - 70) / 5)) * (1 - drop) * 12;
    return (
      <World cam={cam} f={f} hill={false}>
        {drop > 0.5 && <WheatGrain x={640} y={G + 20} s={1.2} r={20} />}
        <Ant x={640 + run * 400} y={G + 40} s={0.8} t={t} walk={run > 0 ? 1 : 0.2} speed={4.5} kind="dark" expr={drop > 0.5 ? "fear" : "calm"} head={drop > 0.5 ? 0 : 8} carry={drop < 0.5 ? <WheatGrain s={1.5} /> : undefined} eye={blink(f, 8)} />
        <Ant x={380 + push + run * 300} y={G + 60} s={0.8} t={t} walk={run > 0 ? 1 : 0.4} speed={4} kind="gold" expr="brave" head={-push} eye={blink(f, 3)} />
      </World>
    );
  }
  if (f < S5 + 190) {
    // she stays beside the old, slow one and walks him home
    const x = kf(f, [[S5 + 130, 360], [S5 + 190, 560]], (v) => v);
    const cam = withShake({ x: x + 100, y: G - 180, zoom: 2.0 }, f, 0.6);
    return (
      <World cam={cam} f={f}>
        <Ant x={x + 200} y={G + 30} s={0.78} t={t} walk={0.6} speed={1.6} kind="old" head={6} eye={blink(f, 12)} />
        <Ant x={x} y={G + 60} s={0.8} t={t} walk={0.6} speed={1.6} kind="gold" expr="soft" eye={blink(f, 1)} />
        <Ant x={x + 420} y={G + 10} s={0.34} t={t} walk={1} speed={4} kind="red" carry={<AntEgg s={1.1} />} />
      </World>
    );
  }
  // the door: the last ants pour in, she is the last outside; dust wall huge, birds' shadows
  const cam = withShake(camPath(f, [[S5 + 190, HILL - 280, G - 320, 1.35], [S6, HILL - 260, G - 340, 1.45]]), f);
  const ants = 6;
  return (
    <World cam={cam} f={f} birds={clamp01((f - S5 - 200) / 70)}>
      {Array.from({ length: ants }, (_, i) => {
        const p = clamp01((f - S5 - 190 - i * 11) / 34);
        const x = kf(p, [[0, HILL - 600 + i * 30], [1, HILL]]);
        return p < 1 ? (
          <g key={i} opacity={1 - clamp01((p - 0.85) / 0.15)}>
            <Ant x={x} y={G - 60 + (i % 2) * 20} s={0.36 * (1 - p * 0.35)} t={t + i} walk={1} speed={5} kind={(["dark", "red", "old"] as AntKind[])[i % 3]} />
          </g>
        ) : null;
      })}
      <Ant x={HILL - 220} y={G - 20} s={0.6} t={t} kind="gold" flip expr="brave" eye={blink(f, 2)} head={-6} />
    </World>
  );
};

const Scene6: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  if (f < S6B) {
    // over her shoulder at the door, facing the dust: the hush, and her last words
    const cam = withShake(camPath(f, [[S6, HILL - 160, G - 260, 1.7], [S6B, HILL - 180, G - 260, 1.85]]), f, 0.6);
    return (
      <World cam={cam} f={f} birds={clamp01((f - S6) / 120)}>
        <Ant x={HILL - 120} y={G - 30} s={1.05} t={t * 0.6} kind="gold" flip expr="soft" eye={blink(f, 5)} head={-4} />
      </World>
    );
  }
  // front close-up: no blame in her face, only calm; warm rim light against the dark dust
  const cam = { x: 540, y: 960, zoom: kf(f, [[S6B, 1.04], [S7, 1.14]]) };
  const down = kf(f, [[S7 - 22, 0], [S7, 1]]);
  return (
    <>
      <Close f={f} cam={cam} expr="soft" look={-0.3} y={980 + down * 500} light="#ffb860" />
      {down > 0 && <IrisFx x={540} y={1040} r={(1 - down) * 1400 + 1} w={VW} h={VH} color="#120a04" />}
    </>
  );
};

const Scene7: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  if (f < S7B) {
    // split: above, the dust storm passes; below, the colony huddles safe, crumbs falling
    const camTop = withShake({ x: 540, y: G - 380, zoom: 1.0 }, f);
    const q = quakeK(f);
    const light = kf(f, [[S7, 0.2], [S7B - 60, 0.2], [S7B, 0.9]]);
    return (
      <>
        <g clipPath="url(#ch-top)">
          <defs>
            <clipPath id="ch-top">
              <rect x={0} y={0} width={VW} height={VH * 0.46} />
            </clipPath>
            <clipPath id="ch-bot">
              <rect x={0} y={VH * 0.46} width={VW} height={VH * 0.54} />
            </clipPath>
          </defs>
          <g transform={`translate(0 ${-VH * 0.25})`}>
            <World cam={camTop} f={f} birds={(f - S7) / 140} fg={false} />
          </g>
        </g>
        <g clipPath="url(#ch-bot)">
          <g transform={`translate(0 ${VH * 0.46})`}>
            <Burrow w={VW} h={VH * 0.54} t={t} shake={q} light={light}>
              {[0, 1, 2, 3, 4].map((i) => (
                <Ant
                  key={i}
                  x={560 + i * 90 - (i % 2) * 40}
                  y={VH * 0.54 * 0.78 + (i % 2) * 30}
                  s={0.6}
                  t={t + i}
                  kind={(["dark", "old", "red", "dark", "red"] as AntKind[])[i]}
                  flip={i % 2 === 0}
                  expr={q > 0.3 ? "fear" : "calm"}
                  eye={blink(f, i * 9)}
                />
              ))}
              <Ant x={760} y={VH * 0.54 * 0.78 - 90} s={0.7} t={t} kind="gold" expr={light > 0.6 ? "soft" : "calm"} head={-18} look={0.6} eye={blink(f, 4)} />
            </Burrow>
          </g>
        </g>
        <rect x={0} y={VH * 0.46 - 6} width={VW} height={12} fill="#2a1a0e" />
      </>
    );
  }
  // the dust settles: golden light breaks, camera cranes up; she climbs out into the sun
  const cam = camPath(f, [
    [S7B, HILL - 120, G - 420, 1.25],
    [S8, HILL - 160, G - 420, 1.25],
  ]);
  const out = clamp01((f - S7B - 70) / 50);
  return (
    <>
      <World cam={cam} f={f} warm={kf(f, [[S7B, 0], [S7B + 90, 1]])}>
        <Ant x={HILL - 40 - out * 160} y={G - 90 + out * 70} s={0.75 * (0.6 + out * 0.4)} t={t} walk={out > 0 && out < 1 ? 1 : 0} kind="gold" flip expr="soft" eye={blink(f, 7)} />
        {out > 0.6 && <Ant x={HILL + 60} y={G - 80} s={0.32} t={t} kind="dark" eye={blink(f, 2)} />}
      </World>
      <LightLeak k={kf(f, [[S7B, 0], [S7B + 40, 0.5], [S8, 0.3]])} t={t} w={VW} h={VH} />
    </>
  );
};

const Scene8: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const cam = { x: 540, y: 960, zoom: kf(f, [[S8, 1.0], [END, 1.1]]) };
  return (
    <>
      <Close f={f} cam={cam} expr="soft" look={0} warm={1} light="#ffe08a" y={1160} />
      <LightLeak k={0.25} t={t} w={VW} h={VH} />
    </>
  );
};

// ------------------------------------------------------------------ sounds
const s = (file: string, at: number, volume = 0.8, until?: number): SfxCue => ({ file: `sfx/${file}`, at, volume, until });
const SFX: SfxCue[] = [
  s("quake.wav", S1, 0.5, S2 - 8),
  s("heartbeat.wav", S1, 0.5, S2 - 8),
  s("army-march.wav", S1 + 4, 0.35, S2 - 8),
  s("impact.wav", S1 + 14, 0.3),
  s("impact.wav", S1 + 40, 0.3),
  s("pebbles.wav", S1 + 70, 0.45),
  s("rewind.wav", S2 - 14, 0.5),
  s("birds.wav", S2 + 4, 0.35, S3),
  s("breeze.wav", S2 + 100, 0.3, S3),
  s("drip.wav", S3 - 30, 0.4),
  s("drip.wav", S3 + 2, 0.5),
  s("impact.wav", S3 + 4, 0.3),
  s("quake.wav", S3 + 10, 0.45, S4),
  s("whoosh.wav", S3 + 80, 0.4),
  s("wings.wav", S3 + 100, 0.35, S3 + 140),
  s("pebbles.wav", S3 + 110, 0.45),
  s("army-march.wav", S3 + 140, 0.45, S4 + 160),
  s("hooves.wav", S3 + 150, 0.4, S4 + 160),
  s("wings.wav", S3 + 160, 0.4),
  s("heartbeat.wav", S4, 0.55, S5),
  s("quake.wav", S4 + 40, 0.5, S5),
  s("riser.wav", S4 + 100, 0.4),
  s("whoosh.wav", S5 - 2, 0.4),
  s("impact.wav", S5 + 40, 0.45),
  s("quake.wav", S5 + 10, 0.6, S5 + 190),
  s("army-march.wav", S5 + 40, 0.55, S5 + 220),
  s("hooves.wav", S5 + 80, 0.5, S6),
  s("pebbles.wav", S5 + 100, 0.5),
  s("quake.wav", S5 + 190, 0.65, S6 + 40),
  s("army-march.wav", S5 + 220, 0.6, S6 + 40),
  s("wings.wav", S5 + 210, 0.45),
  s("pebbles.wav", S5 + 230, 0.45),
  s("riser.wav", S5 + 230, 0.5),
  s("rumble.wav", S6, 0.7, S6 + 44),
  s("shimmer.wav", S6 + 70, 0.35),
  s("heartbeat-slow.wav", S6B, 0.45, S7),
  s("quake.wav", S7 + 10, 0.5, S7B - 30),
  s("army-march.wav", S7 + 14, 0.4, S7B - 20),
  s("pebbles.wav", S7 + 30, 0.4),
  s("shimmer.wav", S7B, 0.4),
  s("breeze.wav", S7B + 10, 0.4, S8),
  s("birds.wav", S7B + 30, 0.4, S8),
  s("birds.wav", S8 + 4, 0.3, END),
  s("chime.wav", END - 100, 0.5),
];

// ------------------------------------------------------------------ overlay: hook, distance counter, twist line, end
const fade = (f: number, a: number, b: number, c: number, d: number) => interpolate(f, [a, b, c, d], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const big = { fontFamily: "'DejaVu Sans', Inter, sans-serif", fontWeight: 900, WebkitTextStroke: "10px #1e2a08", paintOrder: "stroke fill", textAlign: "center" as const };
  const hook = fade(f, S1 + 2, S1 + 8, S1 + 84, S1 + 96);
  const pop = (a: number) => interpolate(f, [a, a + 8], [0.6, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeBack });
  const counters: [number, number, string][] = [
    [S3 + 150, S4 - 4, "300"],
    [S4 + 92, S5 - 4, "100"],
    [S5 + 130, S5 + 186, "50"],
    [S5 + 192, S6 - 4, "20"],
  ];
  const twist = fade(f, S6 + 66, S6 + 76, S6B - 8, S6B + 4);
  const end1 = interpolate(f, [END - 120, END - 108], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const end2 = interpolate(f, [END - 100, END - 92], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const whip = Math.max(0, 1 - Math.abs(f - S5) / 6);
  return (
    <>
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 230, opacity: hook }}>
        <div style={{ ...big, fontSize: 96, color: "#fff3b0", transform: `scale(${pop(S1 + 2)}) rotate(-2deg)`, lineHeight: 1.08, padding: "0 40px" }}>
          {tr(lang, { ur: "EK CHINTI…", en: "ONE ANT…" })}
          <br />
          <span style={{ color: "#ffb347" }}>{tr(lang, { ur: "EK LASHKAR", en: "ONE ARMY" })}</span>
        </div>
      </AbsoluteFill>
      {counters.map(([a, b, n]) => {
        const o = fade(f, a, a + 6, b - 6, b);
        return o > 0 ? (
          <AbsoluteFill key={n} style={{ justifyContent: "flex-start", alignItems: "flex-end", paddingTop: 200, paddingRight: 50, opacity: o }}>
            <div
              style={{
                fontFamily: "'DejaVu Sans', sans-serif",
                fontWeight: 900,
                fontSize: 46,
                color: "#fff3b0",
                background: "rgba(40,20,6,.62)",
                border: "3px solid #ffb347",
                borderRadius: 18,
                padding: "10px 22px",
                transform: `scale(${pop(a)})`,
              }}
            >
              {tr(lang, { ur: `Lashkar: ${n} qadam`, en: `Army: ${n} steps` })}
            </div>
          </AbsoluteFill>
        ) : null;
      })}
      {twist > 0 && (
        <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 260, opacity: twist }}>
          <div style={{ ...big, fontSize: 76, color: "#fff3b0", lineHeight: 1.15, padding: "0 50px", transform: `scale(${pop(S6 + 66)})` }}>
            {tr(lang, { ur: "“…aur unhein pata bhi na chale.”", en: "“…while they do not even know it.”" })}
          </div>
          <div style={{ fontFamily: "'DejaVu Sans', sans-serif", fontWeight: 700, fontSize: 34, color: "#fff6e0", marginTop: 18, textShadow: "0 2px 8px #000" }}>Quran 27:18</div>
        </AbsoluteFill>
      )}
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 150 }}>
        <div style={{ ...big, fontSize: 76, color: "#fff3b0", opacity: end1, lineHeight: 1.15, padding: "0 60px", transform: `scale(${0.85 + end1 * 0.15})` }}>
          {tr(lang, { ur: "Hifazat bhi,", en: "Protect them," })}
          <br />
          {tr(lang, { ur: "husn-e-zann bhi.", en: "think well of others." })}
        </div>
        <div style={{ fontFamily: "'DejaVu Sans', sans-serif", fontWeight: 700, fontSize: 36, color: "#fff6e0", opacity: end2, marginTop: 24, textShadow: "0 2px 8px #000" }}>
          Quran, An-Naml 27:17-19
        </div>
      </AbsoluteFill>
      {whip > 0 && (
        <svg width={VW} height={VH} style={{ position: "absolute", inset: 0 }}>
          <WhipFx k={whip} t={f / 30} w={VW} h={VH} />
        </svg>
      )}
    </>
  );
};

/** Rewind from the flash-forward hook to the calm dawn (screen space, drawn by the hook scene). */
const HookOut: React.FC<{ f: number }> = ({ f }) => {
  const k = Math.max(0, 1 - Math.abs(f - S2) / 14);
  return k > 0 ? <RewindFx k={k} t={f / 30} w={VW} h={VH} /> : null;
};

/** The whole film as one function of the nominal frame (so a transition can draw the shot before a cut). */
const Any: React.FC<{ f: number }> = ({ f }) => (
  <>
    {f < S2 ? <Scene1 f={f} /> : f < S3 ? <Scene2 f={f} /> : f < S4 ? <Scene3 f={f} /> : f < S5 ? <Scene4 f={f} /> : f < S6 ? <Scene5 f={f} /> : f < S7 ? <Scene6 f={f} /> : f < S8 ? <Scene7 f={f} /> : <Scene8 f={f} />}
    {f < S3 && <HookOut f={f} />}
    {f >= S7B - 8 && f < S7B + 8 && <FlashFx k={Math.max(0, 1 - Math.abs(f - S7B) / 8) * 0.6} w={VW} h={VH} color="#fff3dc" />}
  </>
);

/** Every cut (shot changes inside scenes + scene changes). */
const CUTS = [S1 + 66, S2, S2 + 95, S3, S3 + 30, S3 + 70, S3 + 140, S4, S4 + 50, S4 + 90, S5, S5 + 70, S5 + 130, S5 + 190, S6, S6B, S7B, S8];
const BLEND = 12;

/** Smooth cut: the outgoing shot keeps pushing in (zoom + drift) while it dissolves into the new one. */
const Smooth: React.FC<{ f: number }> = ({ f }) => {
  const c = CUTS.find((x) => f >= x && f < x + BLEND);
  if (c === undefined) return <Any f={f} />;
  const k = (f - c) / BLEND;
  const e = k * k * (3 - 2 * k);
  const z = 1 + e * 0.08;
  const zi = 1.05 - e * 0.05;
  return (
    <>
      <g transform={`translate(${VW / 2} ${VH / 2}) scale(${zi}) translate(${-VW / 2} ${-VH / 2})`}>
        <Any f={f} />
      </g>
      <g opacity={1 - e} transform={`translate(${VW / 2} ${VH / 2}) scale(${z}) translate(${-VW / 2} ${-VH / 2})`}>
        <Any f={c - 1} />
      </g>
    </>
  );
};

export const chintiAurLashkarVisuals: FilmVisuals = {
  scenes: {
    "s1-hook": { nominal: [S1, S2], render: (f) => <Smooth f={f} /> },
    "s2-waadi": { nominal: [S2, S3], render: (f) => <Smooth f={f} /> },
    "s3-khatra": { nominal: [S3, S4], render: (f) => <Smooth f={f} /> },
    "s4-faisla": { nominal: [S4, S5], render: (f) => <Smooth f={f} /> },
    "s5-pukar": { nominal: [S5, S6], render: (f) => <Smooth f={f} /> },
    "s6-uzr": { nominal: [S6, S7], beats: [null, S6B], render: (f) => <Smooth f={f} /> },
    "s7-muskurahat": { nominal: [S7, S8], beats: [null, S7B], render: (f) => <Smooth f={f} /> },
    "s8-sawal": { nominal: [S8, END], render: (f) => <Smooth f={f} /> },
  },
  ambience: { file: "sfx/meadow.wav", volume: 0.14 },
  sfx: SFX,
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
};

