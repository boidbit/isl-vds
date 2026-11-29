// "Do Khazane" (Sahih al-Bukhari 6412): 9:16 Short. Nominal timeline at 30 fps.
// Hadith: "There are two blessings in which many people are deceived (lose out): health and free time."
// The Hadith is a saying, not a story: Rehan, Imran, the old master and the town are tasawwur (said in the
// description). Never shown: Rasoolullah ﷺ or Ibn Abbas (RA); the Hadith is only narration over the hourglass.
// Structure: mystery + replay. Hook = an hourglass running out under a trembling hand ("two treasures... lost");
// the same shot replays at the reveal, then the two treasures are named: sehat (young strong Rehan, memory) and
// fursat (the empty hourglass). Ending: he turns the hourglass over (hope), signature question.
// Look: "sawdust-ochre"; warm morning workshop/bazaar vs cold grey winter sick room.

import React from "react";
import { AbsoluteFill, Easing, interpolate } from "remotion";
import { tr } from "../film/types";
import type { Lang } from "../film/schema";
import type { FilmVisuals } from "../film/types";
import { blink, easeBack, kf, layerTransform, mix, OUT, shake, VH, VW, type Cam } from "../kit";
import { BASE_POSE, foreAngle, handPos, LOOKS, Musafir, type Look, type MusafirPose } from "../Musafir";
import { MusafirFront, type FrontPose } from "../FrontFace";
import { Birds, LightRays, MudHouse, VillageTree } from "../library/Village";
import { DateStall, DirtGround, DustMotes, FarHouses, Laalten, PerchedBird, TimeSky } from "../library/Courtyard";
import { Chatai, MudRoom, Sleeper } from "../library/Interior";
import { HandReach } from "../library/Closeups";
import { FlashFx, LightLeak, MemoryFx, RewindFx, WhipFx } from "../library/Fx";
import { Hourglass, PlankStack, Randa, Shavings, Workbench, WorkshopRoom } from "../library/Workshop";

const R = LOOKS.rehan;
const RB = LOOKS["rehan-bimar"];
const IM = LOOKS.imran;
const IU = LOOKS["imran-ustaad"];
const NJ = LOOKS.najjar;
const SH = LOOKS.shagird;
const DOST = LOOKS.raahgir;

const S1 = 0;
const S2 = 150;
const S3 = 390;
const S4 = 620;
const S5 = 820;
const S6 = 1005;
const S7 = 1335;
const END = 1515;

// ------------------------------------------------------------------ helpers
const L: React.FC<{ cam: Cam; depth: number; blur?: number; children: React.ReactNode }> = ({ cam, depth, blur = 0, children }) => (
  <g transform={layerTransform(cam, depth, VW, VH)} filter={blur >= 0.5 ? `url(#blur${Math.min(10, Math.round(blur))})` : undefined}>
    {children}
  </g>
);
const pose = (f: number, p: Partial<MusafirPose>, seed = 0): MusafirPose => ({ ...BASE_POSE, time: f / 30, eyeOpen: blink(f, seed), ...p });
const fp = (f: number, p: Partial<FrontPose>, seed = 0): Partial<FrontPose> => ({ t: f / 30, eyeOpen: blink(f, seed), ...p });
const lin = (v: number) => v;
const ease = Easing.inOut(Easing.cubic);
const level = (p: MusafirPose, look: Partial<Look>) => `rotate(${-foreAngle(p, "F", look)})`;

/** Colour grade + vignette (screen space). cold = blue-grey winter. */
const Grade: React.FC<{ tint: string; k?: number; vig?: number; cold?: boolean }> = ({ tint, k = 1, vig = 0.45, cold }) => (
  <g>
    <defs>
      <radialGradient id={`dk${cold ? "c" : "w"}`} cx="50%" cy="45%" r="75%">
        <stop offset="0.55" stopColor="#000" stopOpacity={0} />
        <stop offset="1" stopColor={cold ? "#0a1424" : "#2a1606"} stopOpacity={vig} />
      </radialGradient>
    </defs>
    <rect x={0} y={0} width={VW} height={VH} fill={tint} style={{ mixBlendMode: "multiply" }} opacity={k} />
    <rect x={0} y={0} width={VW} height={VH} fill={`url(#dk${cold ? "c" : "w"})`} />
  </g>
);

/** Front close-up: the body runs out of the frame, the set's grade on top. */
const Close: React.FC<{
  f: number;
  a: number;
  b: number;
  bg: React.ReactNode;
  look: Partial<Look>;
  p: Partial<FrontPose>;
  push?: [number, number];
  y?: number;
  held?: React.ReactNode;
  fg?: React.ReactNode;
  tint: string;
  cold?: boolean;
  light?: "l" | "r";
  dx?: number;
  rot?: number;
  jitter?: number;
}> = ({ f, a, b, bg, look, p, push = [1.8, 1.95], y = 1500, held, fg, tint, cold, light = "l", dx = 0, rot = 0, jitter = 0 }) => {
  const k = kf(f, [[a, 0], [b, 1]], lin);
  const s = mix(push[0], push[1], k);
  const drift = Math.sin(f / 40) * 10 + Math.sin(f * 1.7) * jitter;
  return (
    <>
      {bg}
      <g transform={`rotate(${rot} ${VW / 2} ${VH / 2}) translate(${VW / 2 + drift + dx} ${y})`}>
        <MusafirFront x={0} y={0} s={s} look={look} pose={p} held={held} light={light} />
      </g>
      <Grade tint={tint} k={0.28} vig={0.34} cold={cold} />
      {fg}
    </>
  );
};

/** Elbow angle so the front hand reaches screen height `ty` (keeps a tool on the plank while the shoulder moves). */
const reach = (x: number, y: number, p: MusafirPose, ty: number, look: Partial<Look>, flip = false): MusafirPose => {
  let best = p;
  let err = 1e9;
  for (let e = -40; e <= 130; e += 2) {
    const q = { ...p, armF: [p.armF[0], e] as [number, number] };
    const h = handPos(x, y, q, flip, 1, look);
    const d = Math.abs(h.y - ty);
    if (d < err) {
      err = d;
      best = q;
    }
  }
  return best;
};

// ------------------------------------------------------------------ world 1: the bazaar street (time 0 day .. 1 dusk .. 2 night)
const G = 1560;
const TREE = { x: 520 };
const SHOP = { x: 1500, door: 1640 };
const camAt = (x: number, zoom: number, groundY = 1560, rot = 0): Cam => ({ x, y: G - (groundY - 960) / zoom, zoom, rot });

const Bazaar: React.FC<{ cam: Cam; f: number; time?: number; bgBlur?: number; nearBlur?: number; door?: number; pigeons?: number; lamp?: number; children?: React.ReactNode; front?: React.ReactNode }> = ({
  cam,
  f,
  time = 0.15,
  bgBlur = 0,
  nearBlur = 0,
  door = 1,
  pigeons = 1,
  lamp = 0,
  children,
  front,
}) => {
  const t = f / 30;
  const night = Math.max(0, Math.min(1, time - 1));
  return (
    <g>
      <L cam={cam} depth={0.04}>
        <TimeSky time={time} t={t} x0={-1400} x1={3400} y0={-400} y1={1500} />
        {time < 1.6 && <Birds t={t} x={200 + ((t * 50) % 900)} y={420} n={5} />}
        {time < 1.6 && <Birds t={t + 3} x={1400 - ((t * 35) % 900)} y={620} n={3} />}
      </L>
      <L cam={cam} depth={0.3} blur={bgBlur * 0.6}>
        <FarHouses y={1250} time={Math.min(2, time)} t={t} x0={-1100} n={13} />
      </L>
      <L cam={cam} depth={0.6} blur={bgBlur * 0.8}>
        <MudHouse x={-260} y={1370} w={520} h={360} tone={1} t={t} />
        <DateStall x={700} y={1380} t={t} s={0.8} shut={night} time={Math.min(2, time)} />
        <MudHouse x={2050} y={1370} w={560} h={380} tone={2} t={t} />
        <PerchedBird x={2120} y={1000} t={t} s={0.9} />
      </L>
      <L cam={cam} depth={1} blur={nearBlur}>
        <DirtGround y={G - 240} t={t} x0={-1600} x1={4600} depth={1900} />
        <MudHouse x={SHOP.x} y={G} w={700} h={560} tone={0} door={door} doorX={140} t={t} />
        <VillageTree x={TREE.x} y={G + 10} s={1.15} kind="neem" t={t} sway={Math.sin(t * 0.9) * 1.6} nest />
        {pigeons > 0 &&
          [0, 1, 2, 3].map((i) => (
            <PerchedBird key={i} x={TREE.x + 260 + i * 70} y={G + 30 + (i % 2) * 14} t={t + i * 0.7} s={0.85} flip={i % 2 === 1} fly={pigeons < 1 ? (1 - pigeons) * (1 + i * 0.2) : 0} dir={i % 2 ? -1 : 1} />
          ))}
        {lamp > 0 && <Laalten x={TREE.x + 180} y={G - 520} t={t} lit={lamp} rope={40} />}
        {children}
      </L>
      {front && <L cam={cam} depth={1.3}>{front}</L>}
      {night > 0 && <rect x={0} y={0} width={VW} height={VH} fill="#1a2440" opacity={night * 0.35} style={{ mixBlendMode: "multiply" }} />}
      {lamp > 0 && (
        <g transform={layerTransform(cam, 1, VW, VH)}>
          <circle cx={TREE.x + 180} cy={G - 420} r={520} fill="#ffb24a" opacity={0.12 * lamp} />
        </g>
      )}
    </g>
  );
};
const bazaarCloseBg = (f: number, x = 900, time = 0.15) => <Bazaar cam={{ x, y: 1150, zoom: 1.5 }} f={f} time={time} bgBlur={6} nearBlur={5} pigeons={0} />;

// ------------------------------------------------------------------ world 2: the workshop
const WX = { win: 200, shelf: 760, door: 1500 };
const BENCH = { x: 1080, s: 0.6 };
const PLANK_TOP = G - 354 * BENCH.s; // screen y of the plank's top face
const GLASS = { x: 900, y: G - 630 - 82, s: 0.52 }; // hourglass on the shelf

const Workshop: React.FC<{ cam: Cam; f: number; warm?: number; bgBlur?: number; nearBlur?: number; sand?: number; stack?: number; bench?: boolean; children?: React.ReactNode; front?: React.ReactNode }> = ({
  cam,
  f,
  warm = 1,
  bgBlur = 0,
  nearBlur = 0,
  sand = 0.55,
  stack = 2,
  bench = true,
  children,
  front,
}) => {
  const t = f / 30;
  return (
    <g>
      <L cam={cam} depth={0.96} blur={bgBlur}>
        <WorkshopRoom g={G} t={t} warm={warm} doorX={WX.door} winX={WX.win} shelfX={WX.shelf} x0={-900} x1={3000} />
        <Hourglass x={GLASS.x} y={GLASS.y} s={GLASS.s} t={t} sand={sand} flow={sand > 0.002 ? 1 : 0} />
        <PlankStack x={2350} y={G + 4} n={stack} w={380} />
      </L>
      <L cam={cam} depth={1} blur={nearBlur}>
        {bench && <Workbench x={BENCH.x} y={G + 10} s={BENCH.s} w={760} plank={540} pile={1} />}
        {children}
      </L>
      <DustMotes t={t} x={0} y={200} w={VW} h={1400} n={22} o={warm > 0.5 ? 0.55 : 0.3} />
      {front && <L cam={cam} depth={1.35}>{front}</L>}
    </g>
  );
};
const workshopCloseBg = (f: number, x = 900, warm = 1, sand = 0.55) => <Workshop cam={{ x, y: 1150, zoom: 1.5 }} f={f} warm={warm} bgBlur={6} nearBlur={6} sand={sand} />;

/** A carpenter planing at the bench (side view, facing right): shoulder swings, the elbow keeps the plane on the plank. */
const Planer: React.FC<{ f: number; x: number; look: Partial<Look>; speed?: number; seed?: number; extra?: Partial<MusafirPose> }> = ({ f, x, look, speed = 1, seed = 2, extra = {} }) => {
  const t = f / 30;
  const ph = Math.sin(t * 4.2 * speed);
  const base = pose(f, { armF: [mix(62, 92, (ph + 1) / 2), 20], armB: [mix(55, 82, (ph + 1) / 2), 24], lean: 14 + ph * 4, headTilt: 12, look: 0.8, grip: true, ...extra }, seed);
  const p = reach(x, G, base, PLANK_TOP - 34, look);
  const h = handPos(x, G, p, false, 1, look);
  return (
    <>
      <Musafir x={x} y={G} look={look} pose={p} light="l" holdF={<g transform={level(p, look)}><Randa x={14} y={34} s={0.55} /></g>} />
      <Shavings x={h.x + 40} y={PLANK_TOP - 20} t={t * speed} dir={1} floor={190} n={8} s={0.8} />
    </>
  );
};

// ------------------------------------------------------------------ the hook glass (also the replay)
const HookGlass: React.FC<{ f: number; l: number }> = ({ f, l }) => {
  const t = f / 30;
  const push = kf(l, [[0, 1], [78, 1.12]], lin);
  const sand = kf(l, [[0, 0.05], [66, 0]], lin);
  const tremble = Math.sin(f * 1.9) * 6 + Math.sin(f * 3.1) * 3;
  const k = kf(l, [[8, 0], [62, 1]], ease);
  return (
    <>
      {workshopCloseBg(f, 760, 0.6, 0)}
      <rect x={0} y={0} width={VW} height={VH} fill="#1a0e06" opacity={0.35} />
      <g transform={`translate(${VW / 2} ${880}) scale(${push}) translate(${-VW / 2} ${-880})`}>
        <Hourglass x={540} y={860} s={2.6} t={t} sand={sand} flow={sand > 0 ? 1 : 0} glow={0.6} />
        <HandReach from={[1180, 2000]} to={[mix(1180, 820, k) + tremble, mix(2000, 1260, k) + tremble * 0.6]} mode="flat" skin={RB.skin} sleeve={RB.robe} s={1.5} />
      </g>
      <DustMotes t={t} x={0} y={300} w={VW} h={1300} n={26} o={0.7} />
      <Grade tint="#ffd9a8" k={0.25} vig={0.6} />
    </>
  );
};

// ------------------------------------------------------------------ scene 1: hook
const Scene1: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const l = f - S1;
  if (l < 78) return <HookGlass f={f} l={l} />;
  // his face: wide eyes on the empty glass (foreground, soft)
  const wide = kf(l, [[78, 0.3], [86, 1]], easeBack);
  return (
    <>
      <Close
        f={f}
        a={S1 + 78}
        b={S2}
        bg={workshopCloseBg(f, 760, 0.6, 0)}
        look={RB}
        p={fp(f, { wide, brow: -0.8, mouth: "open", lookX: 0.55, lookY: 0.25, tilt: -3, turn: 0.25 }, 4)}
        push={[1.78, 1.94]}
        y={1520}
        tint="#f0d8c0"
        light="r"
        rot={-2}
        jitter={2}
        fg={
          <g filter="url(#blur3)">
            <Hourglass x={900} y={1330} s={1.25} t={t} sand={0} flow={0} glow={0.4} />
          </g>
        }
      />
      <RewindFx k={kf(l, [[130, 0], [150, 1]], lin)} t={t} w={VW} h={VH} />
    </>
  );
};

// ------------------------------------------------------------------ scene 2: young Rehan, "kal se!"
const RX = TREE.x + 140;
const Scene2: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const l = f - S2;
  if (l < 60) {
    // crane down from the pigeons into the street; he throws grain to the pigeons and laughs
    const k = kf(l, [[0, 0], [60, 1]], ease);
    const cam = camAt(mix(820, 700, k), mix(1.25, 1.62, k), mix(1300, 1640, k));
    const toss = Math.max(0, Math.sin(t * 5));
    const p = pose(f, { armF: [mix(20, 110, toss), 30], armB: [-10, 20], mouth: "smile", brow: 0.5, look: 0.6, headTilt: -4 + toss * 6 }, 1);
    return (
      <Bazaar cam={cam} f={f} time={0.15}>
        <Musafir x={RX} y={G} look={R} pose={p} light="l" />
        {[0, 1, 2, 3, 4].map((i) => {
          const ph = (t * 1.2 + i * 0.2) % 1;
          return <circle key={i} cx={RX + 80 + ph * 220} cy={G - 260 + ph * ph * 280} r={6} fill="#e8c06a" stroke={OUT} strokeWidth={2} opacity={1 - ph * 0.3} />;
        })}
      </Bazaar>
    );
  }
  if (l < 110) {
    return (
      <Close
        f={f}
        a={S2 + 60}
        b={S2 + 110}
        bg={bazaarCloseBg(f, 760)}
        look={R}
        p={fp(f, { mouth: "smile", brow: 0.6, wide: 0.2, tilt: kf(l, [[60, -4], [110, 4]]), turn: -0.3, lookX: -0.2 }, 2)}
        push={[1.82, 1.98]}
        y={1500}
        tint="#ffe6c0"
        light="l"
        fg={<LightLeak k={0.25} t={t} w={VW} h={VH} />}
      />
    );
  }
  if (l < 170) {
    // the old master calls from his shop door (low angle)
    const wave = Math.sin(t * 6) * 22;
    const cam = camAt(mix(SHOP.x + 120, SHOP.x + 90, kf(l, [[110, 0], [170, 1]], lin)), mix(1.85, 1.95, kf(l, [[110, 0], [170, 1]], lin)), 1720, 1);
    return (
      <Bazaar cam={cam} f={f} time={0.18}>
        <Musafir x={SHOP.door} y={G} flip look={NJ} pose={pose(f, { armF: [120 + wave, 40 + wave], armB: [10, 20], mouth: "open", brow: 0.3, look: 0.5, headTilt: -6 }, 3)} light="l" />
      </Bazaar>
    );
  }
  // "kal se!": lazy stretch, a wave of the hand, he turns away; punch-in on the words; whip to the workshop
  const punch = kf(l, [[196, 0], [204, 1]], easeBack);
  const cam = camAt(RX + 40, 1.7 + punch * 0.22, 1700);
  const stretch = kf(l, [[170, 0], [190, 1], [214, 0.4]], ease);
  const p = pose(f, { armF: [mix(10, 125, stretch), mix(10, -10, stretch) + Math.sin(t * 8) * 14], armB: [mix(-6, 40, stretch), 30], mouth: "smile", brow: 0.4, look: 0.2, headTilt: -10 * stretch, eyeOpen: stretch > 0.8 ? 0.2 : blink(f, 1) }, 1);
  const sh = shake(l, 200, 6, 8);
  return (
    <>
      <g transform={`translate(${sh.x} ${sh.y})`}>
        <Bazaar cam={cam} f={f} time={0.2}>
          <Musafir x={RX} y={G} look={R} pose={p} light="l" flip={l > 212} />
        </Bazaar>
      </g>
      <WhipFx k={kf(l, [[226, 0], [240, 1]], lin)} t={t} w={VW} h={VH} />
    </>
  );
};

// ------------------------------------------------------------------ scene 3: Imran every morning / Rehan's evenings and nights
const IX = 820;
const Scene3: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const l = f - S3;
  if (l < 62) {
    const k = kf(l, [[0, 0], [62, 1]], ease);
    const cam = camAt(mix(820, 940, k), 1.55, 1640);
    return (
      <>
        <Workshop cam={cam} f={f} warm={1} sand={0.7} stack={1}>
          <Planer f={f} x={IX} look={IM} />
        </Workshop>
        <LightRays x={300} y={-200} t={t} o={0.14} />
        <WhipFx k={kf(l, [[0, 1], [10, 0]], lin)} t={t} w={VW} h={VH} />
      </>
    );
  }
  if (l < 110) {
    // insert: the plane on the plank, shavings curl up
    const p0 = pose(f, { armF: [77, 20], lean: 14 });
    const h = handPos(IX, G, reach(IX, G, p0, PLANK_TOP - 34, IM), false, 1, IM);
    const cam: Cam = { x: h.x + 40, y: PLANK_TOP - 40, zoom: kf(l, [[62, 3.2], [110, 3.5]], lin), rot: -2 };
    return (
      <Workshop cam={cam} f={f} warm={1} sand={0.7} stack={1} bgBlur={4}>
        <Planer f={f} x={IX} look={IM} />
      </Workshop>
    );
  }
  if (l < 170) {
    // dusk: Rehan and a friend chatting and laughing on the street, pigeons fly home
    const cam = camAt(mix(TREE.x + 260, TREE.x + 200, kf(l, [[110, 0], [170, 1]], lin)), 1.6, 1660);
    const laugh = Math.max(0, Math.sin(t * 7));
    return (
      <Bazaar cam={cam} f={f} time={1.0} pigeons={kf(l, [[110, 1], [150, 0]], lin)}>
        <Musafir x={TREE.x + 120} y={G} look={R} pose={pose(f, { armF: [40 + laugh * 30, 50], armB: [10, 30], mouth: laugh > 0.5 ? "open" : "smile", brow: 0.6, headTilt: -6 - laugh * 6, look: 0.6, lean: -4 }, 1)} light="r" />
        <Musafir x={TREE.x + 400} y={G} flip look={DOST} pose={pose(f, { armF: [60 + Math.sin(t * 5) * 20, 40], armB: [5, 20], mouth: "smile", talk: Math.max(0, Math.sin(t * 9)) * 0.7, brow: 0.4, look: 0.5 }, 5)} light="r" />
      </Bazaar>
    );
  }
  // night: a game on the mat under the tree, the lantern lit, crickets
  const cam = camAt(mix(TREE.x + 280, TREE.x + 260, kf(l, [[170, 0], [230, 1]], lin)), kf(l, [[170, 1.7], [230, 1.85]], lin), 1680);
  const toss = Math.max(0, Math.sin(t * 4));
  return (
    <>
      <Bazaar cam={cam} f={f} time={2.0} pigeons={0} lamp={1}>
        <Chatai x={TREE.x + 270} y={G + 40} w={620} d={90} />
        <rect x={TREE.x + 200} y={G + 10} width={150} height={44} rx={4} fill="#a83a2a" stroke={OUT} strokeWidth={3} />
        <path d={`M ${TREE.x + 250} ${G + 10} l 0 44 M ${TREE.x + 300} ${G + 10} l 0 44 M ${TREE.x + 200} ${G + 32} l 150 0`} stroke="#f0d08a" strokeWidth={3} />
        {[0, 1, 2].map((i) => (
          <ellipse key={i} cx={TREE.x + 230 + i * 34 + toss * 8} cy={G + 28 - toss * 30 * (1 + i * 0.3)} rx={8} ry={6} fill="#fff6e0" stroke={OUT} strokeWidth={2} />
        ))}
        <Musafir x={TREE.x + 90} y={G + 30} look={R} pose={pose(f, { kneel: 1, lean: 10, armF: [40 + toss * 50, 30], armB: [20, 30], mouth: "smile", brow: 0.6, look: 0.7, headTilt: 6 }, 1)} light="r" />
        <Musafir x={TREE.x + 460} y={G + 30} flip look={DOST} pose={pose(f, { kneel: 1, lean: 8, armF: [30, 40], armB: [10, 30], mouth: toss > 0.6 ? "open" : "smile", brow: 0.5, look: 0.6, headTilt: -toss * 8 }, 5)} light="l" />
      </Bazaar>
      <WhipFx k={kf(l, [[216, 0], [230, 1]], lin)} t={t} w={VW} h={VH} dir={-1} />
    </>
  );
};

// ------------------------------------------------------------------ scene 4: years go by; the winter fever
const Scene4: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const l = f - S4;
  if (l < 80) {
    // the hourglass flips twice; behind it the plank stack grows and Imran becomes a master
    const rot = kf(l, [[8, 0], [20, 180], [42, 180], [54, 360]], easeBack);
    const seg = l < 20 ? kf(l, [[0, 0.6], [8, 0.5]], lin) : l < 54 ? kf(l, [[20, 1], [42, 0.1]], lin) : kf(l, [[54, 1], [80, 0.5]], lin);
    const stack = kf(l, [[0, 1], [80, 8]], lin);
    const cam: Cam = { x: 980, y: 1160, zoom: 1.5 };
    return (
      <>
        <Workshop cam={cam} f={f} warm={1} sand={0} stack={stack} bgBlur={5} nearBlur={5}>
          <Planer f={f} x={IX} look={l < 46 ? IM : IU} speed={2} />
        </Workshop>
        <rect x={0} y={0} width={VW} height={VH} fill="#1a0e06" opacity={0.25} />
        <Hourglass x={540 + Math.sin(t) * 10} y={900} s={2.2} t={t * 3} sand={seg} rot={rot} glow={0.5} />
        <WhipFx k={kf(l, [[8, 0], [14, 0.8], [20, 0]], lin)} t={t} w={VW} h={VH} />
        <WhipFx k={kf(l, [[42, 0], [48, 0.8], [54, 0]], lin)} t={t} w={VW} h={VH} dir={-1} />
        <Grade tint="#ffe0b8" k={0.2} vig={0.5} />
        <FlashFx k={kf(l, [[72, 0], [80, 0.8]], lin)} w={VW} h={VH} color="#dfe8f4" />
      </>
    );
  }
  if (l < 150) {
    // cold winter night, high angle on the sick bed, the diya flickers, he shivers
    const k = kf(l, [[80, 0], [150, 1]], lin);
    const cam: Cam = { x: mix(1150, 1110, k), y: mix(1380, 1430, k), zoom: mix(1.45, 1.6, k), rot: -2 };
    const shiver = Math.sin(f * 2.3) * 2;
    return (
      <>
        <L cam={cam} depth={1}>
          <MudRoom g={1500} t={t} time={mix(0.1, 0.9, k)} door={0} doorX={200} winX={1500} diyaX={820} />
          <Chatai x={1150} y={1610} w={900} d={110} />
          <g transform={`translate(${shiver} 0)`}>
            <Sleeper x={1150} y={1570} look={RB} t={t} blanket="#5a6a8a" />
          </g>
        </L>
        <FlashFx k={kf(l, [[80, 0.8], [90, 0]], lin)} w={VW} h={VH} color="#dfe8f4" />
        <rect x={0} y={0} width={VW} height={VH} fill="#3a5280" opacity={0.38} style={{ mixBlendMode: "multiply" }} />
        <Grade tint="#b8c8e0" k={0.55} vig={0.6} cold />
      </>
    );
  }
  return (
    <Close
      f={f}
      a={S4 + 150}
      b={S5}
      bg={
        <L cam={{ x: 1000, y: 1150, zoom: 1.5 }} depth={1} blur={6}>
          <MudRoom g={1500} t={t} time={0.2} door={0} doorX={200} winX={1300} diyaX={820} />
        </L>
      }
      look={RB}
      p={fp(f, { eyeOpen: 0.4 + Math.sin(t * 2) * 0.05, brow: -0.9, mouth: "sad", lookY: 0.3, tilt: kf(f, [[S4 + 150, 6], [S5, 9]]) }, 6)}
      push={[1.84, 1.96]}
      y={1530}
      tint="#c4d2e6"
      cold
      light="r"
      jitter={1.5}
      fg={<rect x={0} y={0} width={VW} height={VH} fill="#3a5280" opacity={0.3} style={{ mixBlendMode: "multiply" }} />}
    />
  );
};

// ------------------------------------------------------------------ scene 5: he comes to learn, the plane falls
const Scene5: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const l = f - S5;
  if (l < 60) {
    const k = kf(l, [[0, 0], [60, 1]], lin);
    const wx = mix(WX.door + 40, 1330, k);
    const cam = camAt(mix(1180, 1120, k), 1.5, 1640);
    return (
      <Workshop cam={cam} f={f} warm={0.7} sand={0.2} stack={8}>
        <Planer f={f} x={IX} look={IU} />
        <Musafir x={IX - 190} y={G} scale={0.68} look={SH} pose={pose(f, { armF: [30, 50], armB: [10, 30], look: 0.8, headTilt: 8, brow: 0.3 }, 7)} light="l" />
        <Musafir x={wx} y={G} flip look={RB} pose={pose(f, { walk: 0.5, step: wx / 30, armF: [14, 14], armB: [-8, 10], lean: 6, headTilt: 8, brow: -0.5, look: 0.5 }, 3)} light="l" />
      </Workshop>
    );
  }
  if (l < 120) {
    // insert: his trembling hand grips the plane... it lifts a little and drops (TAK)
    const reachK = kf(l, [[60, 0], [82, 1]], ease);
    const lift = kf(l, [[84, 0], [95, 1], [99, 0]], (v) => v);
    const dropped = l >= 99;
    const tremble = Math.sin(f * 2.1) * 4 + Math.sin(f * 3.7) * 2;
    const sh = shake(l, 99, 16, 12);
    const ry = 1240 - lift * 70 + (dropped ? 0 : tremble);
    return (
      <g transform={`translate(${sh.x} ${sh.y})`}>
        <Workshop cam={{ x: 1060, y: PLANK_TOP - 40, zoom: 2.6 }} f={f} warm={0.6} sand={0.2} stack={8} bgBlur={5} nearBlur={6} />
        <rect x={0} y={1180} width={VW} height={740} fill="#c88a52" stroke={OUT} strokeWidth={6} />
        <path d="M 0 1260 q 300 -14 540 0 t 540 0 M 0 1420 q 300 14 540 0 t 540 0 M 0 1600 q 280 -10 540 0 t 540 0" stroke="#a86a3a" strokeWidth={5} fill="none" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <path key={i} d={`M ${140 + i * 150} ${1300 + (i % 3) * 120} q -16 -22 6 -26 q 22 0 12 20`} stroke="#f2d09a" strokeWidth={9} fill="none" />
        ))}
        <Randa x={540 + (dropped ? 6 : 0)} y={ry} s={2.6} rot={dropped ? 4 : lift * -6} />
        <HandReach from={[1100, 2050]} to={[mix(1100, 700, reachK) + tremble, mix(2050, ry - 60, reachK) + tremble]} mode={reachK > 0.9 ? "grip" : "flat"} skin={RB.skin} sleeve={RB.robe} s={1.6} />
        <Grade tint="#e8d8c8" k={0.3} vig={0.5} />
      </g>
    );
  }
  if (l < 162) {
    return (
      <Close
        f={f}
        a={S5 + 120}
        b={S5 + 162}
        bg={workshopCloseBg(f, 1100, 0.7, 0.2)}
        look={RB}
        p={fp(f, { brow: -0.95, mouth: "sad", lookY: 0.6, tilt: 4, hands: "dua", handsUp: 0.55 + Math.sin(f * 2.2) * 0.02, tear: kf(l, [[126, 0], [162, 1]], lin) }, 6)}
        push={[1.8, 1.95]}
        y={1510}
        tint="#f0dcc8"
        light="l"
        jitter={1}
      />
    );
  }
  return (
    <Close
      f={f}
      a={S5 + 162}
      b={S6}
      bg={workshopCloseBg(f, 700, 0.7, 0.2)}
      look={IU}
      p={fp(f, { brow: -0.6, mouth: "sad", lookX: 0.4, lookY: 0.2, tilt: -4, turn: 0.3 }, 8)}
      push={[1.86, 1.94]}
      y={1500}
      tint="#f0dcc8"
      light="l"
    />
  );
};

// ------------------------------------------------------------------ scene 6: reveal - replay, then the two treasures
const Scene6: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const l = f - S6;
  if (l < 45) return <HookGlass f={f} l={l + 20} />;
  if (l < 80) {
    // pull out: it is the shelf of the workshop, Rehan stands before it, hand on the glass
    const k = kf(l, [[45, 0], [80, 1]], ease);
    const cam: Cam = { x: mix(GLASS.x, 850, k), y: mix(GLASS.y + 20, 1180, k), zoom: mix(3.0, 1.6, k) };
    const p = pose(f, { armF: [150, 20], armB: [-6, 10], lean: 2, headTilt: -14, brow: -0.6, mouth: "sad", look: 0.4 }, 3);
    return (
      <Workshop cam={cam} f={f} warm={0.7} sand={0} stack={8} bench={false}>
        <Musafir x={GLASS.x - 200} y={G} look={RB} pose={p} light="l" />
      </Workshop>
    );
  }
  if (l < 140) {
    // the glass glows; slow crane; light from above (no figure, only narration)
    const k = kf(l, [[80, 0], [140, 1]], lin);
    return (
      <>
        {workshopCloseBg(f, 760, 0.8, 0)}
        <rect x={0} y={0} width={VW} height={VH} fill="#1a0e06" opacity={0.3} />
        <LightRays x={700} y={-300} t={t} o={0.2 + k * 0.1} />
        <Hourglass x={540} y={mix(960, 900, k)} s={mix(2.0, 2.25, k)} t={t} sand={0} flow={0} glow={0.5 + k * 0.4} />
        <DustMotes t={t} x={0} y={200} w={VW} h={1500} n={30} o={0.75} />
        <LightLeak k={0.2 + k * 0.15} t={t} w={VW} h={VH} />
        <Grade tint="#ffe0b0" k={0.2} vig={0.5} />
      </>
    );
  }
  if (l < 200) {
    // Rehan at the shelf in the light, low angle, he looks up; crane up
    const k = kf(l, [[140, 0], [200, 1]], ease);
    const cam: Cam = { x: GLASS.x - 150, y: mix(1300, 1220, k), zoom: mix(2.4, 2.2, k), rot: 1.5 };
    const p = pose(f, { armF: [mix(60, 150, k), 20], armB: [-6, 10], lean: -2, headTilt: mix(-6, -18, k), brow: -0.4, mouth: "sad", look: 0.6 }, 3);
    return (
      <>
        <Workshop cam={cam} f={f} warm={0.9} sand={0} stack={8} bench={false}>
          <Musafir x={GLASS.x - 200} y={G} look={RB} pose={p} light="l" />
        </Workshop>
        <LightRays x={GLASS.x - 200} y={-300} t={t} o={0.2} />
        <LightLeak k={0.25} t={t} w={VW} h={VH} />
      </>
    );
  }
  if (l < 260) {
    // macro: the empty top bulb, tilted, the last grain resting; slow orbit
    const k = kf(l, [[200, 0], [260, 1]], lin);
    return (
      <>
        {workshopCloseBg(f, 900, 0.8, 0)}
        <rect x={0} y={0} width={VW} height={VH} fill="#1a0e06" opacity={0.35} />
        <Hourglass x={mix(500, 580, k)} y={1250} s={mix(4.6, 5.0, k)} t={t} sand={0} flow={0} rot={mix(-6, 4, k)} glow={0.8} />
        <DustMotes t={t} x={0} y={200} w={VW} h={1500} n={26} o={0.7} />
        <Grade tint="#ffe0b0" k={0.2} vig={0.6} />
      </>
    );
  }
  if (l < 295) {
    // "sehat": memory of young, strong Rehan laughing in the morning street
    return (
      <>
        <Close
          f={f}
          a={S6 + 260}
          b={S6 + 295}
          bg={bazaarCloseBg(f, 760)}
          look={R}
          p={fp(f, { mouth: "smile", brow: 0.6, tilt: 3, turn: 0.2 }, 2)}
          push={[1.86, 1.96]}
          tint="#ffe6c0"
          light="l"
        />
        <MemoryFx k={1} t={t} w={VW} h={VH} />
        <FlashFx k={kf(l, [[260, 0.7], [268, 0]], lin)} w={VW} h={VH} />
      </>
    );
  }
  // "fursat": the empty glass
  return (
    <>
      {workshopCloseBg(f, 760, 0.8, 0)}
      <rect x={0} y={0} width={VW} height={VH} fill="#1a0e06" opacity={0.3} />
      <Hourglass x={540} y={900} s={kf(l, [[295, 2.3], [330, 2.5]], lin)} t={t} sand={0} flow={0} glow={1} />
      <DustMotes t={t} x={0} y={200} w={VW} h={1500} n={24} o={0.7} />
      <FlashFx k={kf(l, [[295, 0.7], [303, 0]], lin)} w={VW} h={VH} />
      <Grade tint="#ffe0b0" k={0.2} vig={0.5} />
    </>
  );
};

// ------------------------------------------------------------------ scene 7: he turns the glass over; the question
const Scene7: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const l = f - S7;
  const flip = kf(l, [[16, 0], [46, 180]], easeBack);
  const sand = l < 46 ? 0 : kf(l, [[46, 1], [210, 0.8]], lin);
  return (
    <Close
      f={f}
      a={S7}
      b={END}
      bg={workshopCloseBg(f, 760, 1, 0.5)}
      look={RB}
      p={fp(f, { mouth: "smile", brow: kf(l, [[0, -0.3], [60, 0.25]]), lookY: kf(l, [[0, 0.5], [80, 0.5], [100, 0]]), tilt: kf(l, [[0, 3], [210, -3]]), hands: "hold", handsUp: 1, holdW: 90 }, 3)}
      held={<Hourglass x={0} y={-10} s={0.42} t={t} sand={l < 30 ? 0 : sand} flow={l > 46 ? 1 : 0} rot={flip} glow={0.6} />}
      push={[1.8, 1.98]}
      y={1600}
      tint="#ffe6c4"
      light="l"
      fg={
        <>
          <DustMotes t={t} x={0} y={300} w={VW} h={1300} n={22} o={0.6} />
          <LightLeak k={0.35} t={t} w={VW} h={VH} />
        </>
      }
    />
  );
};

// ------------------------------------------------------------------ sound (nominal frames); `until` stops a cue at its cut
type Cue = FilmVisuals["sfx"][number];
const s = (file: string, at: number, volume = 0.8, until?: number): Cue => ({ file: `sfx/${file}`, at, volume, until });
const SFX: FilmVisuals["sfx"] = [
  // 1 hook: heartbeat under the last grains, a soft tak when the last grain lands, rewind
  s("heartbeat-slow.wav", S1, 0.5, S1 + 78),
  s("shimmer.wav", S1 + 20, 0.2),
  s("tak.wav", S1 + 66, 0.25),
  s("impact.wav", S1 + 78, 0.22),
  s("pad.wav", S1 + 80, 0.25, S2),
  s("rewind.wav", S1 + 130, 0.45),
  // 2 the bazaar morning, pigeons, the master calls, "kal se!", whip
  s("pigeon.wav", S2 + 4, 0.4, S2 + 60),
  s("wings.wav", S2 + 30, 0.35),
  s("children-play.wav", S2 + 10, 0.14, S2 + 110),
  s("door.wav", S2 + 112, 0.35),
  s("cloth.wav", S2 + 176, 0.4),
  s("impact.wav", S2 + 200, 0.2),
  s("whoosh.wav", S2 + 226, 0.5),
  // 3 workshop: the plane's khar-khar; dusk; night crickets; whip
  s("chisel.wav", S3 + 6, 0.55, S3 + 62),
  s("saw.wav", S3 + 62, 0.45, S3 + 110),
  s("pigeon.wav", S3 + 112, 0.25, S3 + 170),
  s("wings.wav", S3 + 130, 0.35),
  s("crickets.wav", S3 + 168, 0.3, S3 + 230),
  s("cloth.wav", S3 + 190, 0.3),
  s("whoosh.wav", S3 + 216, 0.5),
  // 4 the glass flips (years), winter fever
  s("whoosh.wav", S4 + 6, 0.5),
  s("chisel.wav", S4 + 8, 0.25, S4 + 70),
  s("whoosh.wav", S4 + 40, 0.5),
  s("chime.wav", S4 + 56, 0.2),
  s("breeze.wav", S4 + 76, 0.4, S5),
  s("heartbeat-slow.wav", S4 + 150, 0.4, S5),
  // 5 he walks in, the plane falls
  ...[6, 26, 46].map((d) => s("step-sand.wav", S5 + d, 0.25)),
  s("chisel.wav", S5, 0.3, S5 + 58),
  s("cloth.wav", S5 + 62, 0.3),
  s("heartbeat-slow.wav", S5 + 70, 0.4, S5 + 120),
  s("tak.wav", S5 + 99, 0.7),
  s("impact.wav", S5 + 99, 0.25),
  s("pad.wav", S5 + 120, 0.25, S6),
  // 6 replay, the glow, sehat, fursat
  s("rewind.wav", S6, 0.3),
  s("heartbeat-slow.wav", S6, 0.35, S6 + 45),
  s("slowmo.wav", S6 + 45, 0.35, S6 + 80),
  s("shimmer.wav", S6 + 90, 0.3),
  s("pad.wav", S6 + 100, 0.3, S6 + 260),
  s("riser.wav", S6 + 200, 0.2, S6 + 260),
  s("impact.wav", S6 + 260, 0.25),
  s("shimmer.wav", S6 + 262, 0.3),
  s("impact.wav", S6 + 295, 0.25),
  // 7 the glass turned over: sand runs again; end chime
  s("cloth.wav", S7 + 14, 0.3),
  s("whoosh.wav", S7 + 20, 0.3),
  s("shimmer.wav", S7 + 46, 0.35),
  s("chime.wav", S7 + 70, 0.35),
  s("birds.wav", S7 + 60, 0.15, END),
];

// ------------------------------------------------------------------ overlays: hook, labels, the two words, end card
const fade = (f: number, a: number, b: number, c: number, d: number) => interpolate(f, [a, b, c, d], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
const up = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
const pop = (f: number, a: number) => interpolate(f, [a, a + 8], [0.6, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeBack });

const Label: React.FC<{ o: number; text: string }> = ({ o, text }) => (
  <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 200, opacity: o }}>
    <div style={{ fontFamily: "'DejaVu Sans', sans-serif", fontWeight: 800, fontSize: 44, color: "#fff3d6", background: "rgba(42,26,12,0.72)", border: "3px solid #e8a23a", borderRadius: 18, padding: "10px 28px", letterSpacing: 1 }}>{text}</div>
  </AbsoluteFill>
);

const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const big = { fontFamily: "'DejaVu Sans', Inter, sans-serif", fontWeight: 900, WebkitTextStroke: "10px #2a1a0c", paintOrder: "stroke fill", textAlign: "center" as const };
  const hook = fade(f, S1 + 10, S1 + 16, S2 - 14, S2 - 6);
  const word = (a: number, b: number, text: string) => (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 260, opacity: fade(f, a, a + 6, b - 6, b) }}>
      <div style={{ ...big, fontSize: 150, color: "#fff3d6", transform: `scale(${pop(f, a)}) rotate(-3deg)` }}>{text}</div>
    </AbsoluteFill>
  );
  const end1 = up(f, S7 + 70, S7 + 84);
  const end2 = up(f, S7 + 92, S7 + 104);
  return (
    <>
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 210, opacity: hook }}>
        <div style={{ ...big, fontSize: 100, color: "#fff3d6", transform: `scale(${pop(f, S1 + 10)}) rotate(-3deg)`, lineHeight: 1.1, padding: "0 40px" }}>{tr(lang, { ur: "2 KHAZANE… KHO DIYE!", en: "2 TREASURES… LOST!" })}</div>
      </AbsoluteFill>
      <Label o={fade(f, S2 + 6, S2 + 16, S2 + 50, S2 + 58)} text={tr(lang, { ur: "Kai saal pehle…", en: "Years earlier…" })} />
      <Label o={fade(f, S4 + 6, S4 + 14, S4 + 66, S4 + 74)} text={tr(lang, { ur: "Saal guzar gaye…", en: "Years went by…" })} />
      {word(S6 + 260, S6 + 295, tr(lang, { ur: "SEHAT", en: "HEALTH" }))}
      {word(S6 + 295, S6 + 330, tr(lang, { ur: "FURSAT", en: "FREE TIME" }))}
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 240 }}>
        <div style={{ ...big, fontSize: 92, color: "#fff3d6", opacity: end1, lineHeight: 1.15, padding: "0 60px", transform: `scale(${0.9 + 0.1 * end1})` }}>
          {tr(lang, { ur: "Kal Kabhi Nahi Aata", en: "Tomorrow Never Comes" })}
        </div>
        <div style={{ fontFamily: "'DejaVu Sans', sans-serif", fontWeight: 700, fontSize: 38, color: "#ffe2b0", opacity: end2, marginTop: 26, textShadow: "0 2px 8px #000" }}>Sahih al-Bukhari 6412</div>
      </AbsoluteFill>
    </>
  );
};

export const doKhazaneVisuals: FilmVisuals = {
  scenes: {
    "s1-hook": { nominal: [S1, S2], render: (f) => <Scene1 f={f} /> },
    "s2-rehan": { nominal: [S2, S3], render: (f) => <Scene2 f={f} />, beats: [null, S2 + 110] },
    "s3-imran": { nominal: [S3, S4], render: (f) => <Scene3 f={f} />, beats: [null, S3 + 110] },
    "s4-bukhaar": { nominal: [S4, S5], render: (f) => <Scene4 f={f} /> },
    "s5-randa": { nominal: [S5, S6], render: (f) => <Scene5 f={f} /> },
    "s6-reveal": { nominal: [S6, S7], render: (f) => <Scene6 f={f} />, beats: [null, S6 + 80] },
    "s7-end": { nominal: [S7, END], render: (f) => <Scene7 f={f} /> },
  },
  ambience: { file: "sfx/village-ambience.mp3", volume: 0.1 },
  sfx: SFX,
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
};
