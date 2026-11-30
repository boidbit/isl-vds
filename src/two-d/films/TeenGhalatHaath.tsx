// "Teen Ghalat Haath" (Sahih al-Bukhari 1421; "your charity has been accepted" from Sahih Muslim 1022): 9:16 Short.
// Hadith: a man resolved to give charity; three nights he put it unknowingly into the hand of a thief, an adulteress
// and a rich man. Each morning people talked about it; each time he said "O Allah, all praise is Yours". Then he was
// told: perhaps the thief refrains from stealing, the woman from sin, and the rich man takes a lesson and spends.
// Never shown: Rasoolullah ﷺ, the one who came to him (only narration + his face at dawn), any sin. The town, faces
// and the three "shayad" pictures are tasawwur (labelled "shayad…" on screen).
// Structure: three tries + mystery of the hands: each night only hands in the dark, each morning the gossip reveals.
// Look "lantern-plum": moon-blue nights with warm lantern pools on the cobbles (owner: night must look good), peach
// mornings. Night = world drawn in day colours, then a blue multiply grade, then LampGlow (screen) on top.
// Cuts (rulebook in skill lively-motion; transition object = the pouch):
//   s1 inserts: the pouch stays at one screen spot, only the hand round it changes (thief, woman, rich man)
//   s2 close (pouch at his chest) -> street at night: pouch match
//   s3, s7 night -> morning: whip pan, then hard cut on the reveal (thief / rich man) - no smooth cut on a twist
//   s4 dua close -> s5 night: sky match (push up into the morning sky, start on the moon, crane down)
//   s5 woman's hand with the pouch -> morning, the same pouch in her hand: pouch match
//   s9 the three "shayad" pictures chained by the pouch: thief -> woman -> rich man (pouch matches)
//   s10 -> s1: loop seam (player blends the last frames into frame 0)

import React from "react";
import { AbsoluteFill, Easing, interpolate } from "remotion";
import { tr } from "../film/types";
import type { Lang } from "../film/schema";
import type { FilmVisuals } from "../film/types";
import { blink, easeBack, kf, layerTransform, mix, OUT, VH, VW, type Cam } from "../kit";
import { BASE_POSE, foreAngle, handPos, LOOKS, Musafir, type Look, type MusafirPose } from "../Musafir";
import { MusafirFront, type FrontPose } from "../FrontFace";
import { Palm } from "../Scenery";
import { DateStall, Donkey, DustMotes, FarHouses, Laalten, PerchedBird, TimeSky } from "../library/Courtyard";
import { Birds, LightRays, MudHouse } from "../library/Village";
import { MudRoom } from "../library/Interior";
import { WagePouch } from "../library/Farm";
import { HandReach } from "../library/Closeups";
import { DoorCurtain } from "../library/Sea";
import { CobbleStreet, HaveliGate, LampGlow, LaneArch } from "../library/Town";
import { FlashFx, LensFlare, LightLeak, MemoryFx, WhipFx } from "../library/Fx";

const SAKHI = LOOKS.sakhi;
const CHOR = LOOKS.chor;
const AURAT = LOOKS["gunahgaar-aurat"];
const AMEER = LOOKS.ameer;
const SHOP = LOOKS.kisan;
const RAAH = LOOKS.raahgir;
const HAMMAL = LOOKS.hammal;
const W1 = LOOKS["aurat-beige"];
const W2 = LOOKS.maa;
const KID = LOOKS.bachcha;

const S1 = 0;
const S2 = 150;
const S3 = 360;
const S4 = 640;
const S5 = 790;
const S6 = 1030;
const S7 = 1130;
const S8 = 1370;
const S9 = 1540;
const S10 = 1860;
const END = 2040;

const NIGHT = 2;
const MORN = 3;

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

// ------------------------------------------------------------------ connected cuts (match cut helpers)
type Pt = { x: number; y: number };
const MZ = 3.2; // zoom at the seam of a match cut
/** Screen position of a world point on a layer of the given depth (cam without rot). */
const toScreen = (cam: Cam, wx: number, wy: number, depth = 1): Pt => {
  const z = 1 + (cam.zoom - 1) * depth;
  return { x: VW / 2 + z * (wx - cam.x * depth - (VW / 2) * (1 - depth)), y: VH / 2 + z * (wy - cam.y * depth - (VH / 2) * (1 - depth)) };
};
/** Screen position of a pouch hanging from a puppet's front fist (Pouch below, scale s). */
const pouchAt = (cam: Cam, x: number, y: number, p: MusafirPose, look: Partial<Look>, flip = false, s = 0.42): Pt => {
  const h = handPos(x, y, p, flip, 1, look);
  return toScreen(cam, h.x, h.y + 54 - 48 * s);
};
const zoomAt = (pt: Pt, z: number) => `translate(${pt.x} ${pt.y}) scale(${z}) translate(${-pt.x} ${-pt.y})`;
/** End of shot A: zoom into the object at `pt` (k 0..1). */
const MatchOut: React.FC<{ pt: Pt; k: number; z?: number; children: React.ReactNode }> = ({ pt, k, z = MZ, children }) => <g transform={zoomAt(pt, mix(1, z, Easing.in(Easing.cubic)(k)))}>{children}</g>;
/** Start of shot B: its object starts at A's spot, big, and settles into place (k 0..1). */
const MatchIn: React.FC<{ from: Pt; obj: Pt; k: number; children: React.ReactNode }> = ({ from, obj, k, children }) => {
  const e = Easing.out(Easing.cubic)(k);
  return <g transform={`translate(${mix(from.x, obj.x, e)} ${mix(from.y, obj.y, e)}) scale(${mix(MZ, 1, e)}) translate(${-obj.x} ${-obj.y})`}>{children}</g>;
};

/** Pouch hanging from a fist (inside holdF). */
const Pouch: React.FC<{ p: MusafirPose; look: Partial<Look>; s?: number; open?: number; t?: number }> = ({ p, look, s = 0.42, open = 0, t = 0 }) => (
  <g transform={level(p, look)}>
    <WagePouch x={0} y={54} s={s} open={open} t={t} />
  </g>
);

// ------------------------------------------------------------------ the lane (one world for night and morning)
const G = 1580; // people's feet
const WALL = 1420; // house fronts stand here
const LAMPS = [
  { x: 330, y: 1000 },
  { x: 1250, y: 1010 },
  { x: 2560, y: 1000 },
];
const HAVELI = { x: 1720, s: 0.82 };
const camAt = (x: number, zoom: number, groundY = 1560, rot = 0): Cam => ({ x, y: G - (groundY - 960) / zoom, zoom, rot });
const nightOf = (time: number) => Math.max(0, Math.min(1, 1 - Math.abs(time - NIGHT) / 0.6));

/** Moon, glow and a few bright stars, drawn after the night grade so the sky keeps its sparkle. */
const MoonSky: React.FC<{ n: number; t: number }> = ({ n, t }) =>
  n < 0.02 ? null : (
    <g opacity={n}>
      <defs>
        <radialGradient id="tgMoon">
          <stop offset="0" stopColor="#dfe6ff" stopOpacity={0.55} />
          <stop offset="1" stopColor="#8a9aff" stopOpacity={0} />
        </radialGradient>
      </defs>
      <circle cx={350} cy={420} r={280} fill="url(#tgMoon)" />
      <path d="M 330 352 A 70 70 0 1 0 410 470 A 58 58 0 1 1 330 352 Z" fill="#fbf6dc" stroke="#e8dca8" strokeWidth={3} />
      {Array.from({ length: 22 }, (_, i) => {
        const sx = -300 + ((Math.sin(i * 12.9898) * 43758.5) % 1 + 1) % 1 * 2800;
        const sy = 60 + ((Math.sin(i * 78.233) * 12543.1) % 1 + 1) % 1 * 620;
        return <circle key={i} cx={sx} cy={sy} r={2.5 + (i % 3)} fill="#fffbe8" opacity={0.5 + 0.5 * Math.sin(t * 2.6 + i * 1.7)} />;
      })}
    </g>
  );

type StreetProps = {
  cam: Cam;
  f: number;
  time?: number;
  bgBlur?: number;
  nearBlur?: number;
  houseDoor?: number;
  gate?: number;
  curtain?: number;
  stallShut?: number;
  life?: boolean;
  children?: React.ReactNode;
  front?: React.ReactNode;
  glows?: { x: number; y: number; r?: number }[]; // extra lamps (a lantern carried by someone)
};
const Street: React.FC<StreetProps> = ({ cam, f, time = NIGHT, bgBlur = 0, nearBlur = 0, houseDoor = 0, gate = 0, curtain = 0, stallShut, life = true, children, front, glows = [] }) => {
  const t = f / 30;
  const n = nightOf(time);
  const day = 1 - n;
  return (
    <g>
      <L cam={cam} depth={0.04}>
        <TimeSky time={time} t={t} x0={-1400} x1={3400} y0={-400} y1={1500} />
      </L>
      <L cam={cam} depth={0.45} blur={bgBlur * 0.8 + 1}>
        <FarHouses y={1290} time={time} t={t} x0={-900} n={11} />
      </L>
      <L cam={cam} depth={0.72} blur={bgBlur * 0.8}>
        <Palm x={1260} y={1330} s={1.7} sway={Math.sin(t * 1.1) * 4} />
        <Palm x={-260} y={1340} s={1.4} lean={-0.7} sway={Math.sin(t * 0.9 + 1) * 4} />
        {day > 0.5 && <Birds t={t} x={300 + ((t * 40) % 900)} y={520} n={4} />}
      </L>
      <L cam={cam} depth={1} blur={nearBlur}>
        <CobbleStreet y={WALL} x0={-900} x1={3100} depth={760} />
        <MudHouse x={20} y={WALL} w={560} h={400} tone={0} t={t} />
        <MudHouse x={640} y={WALL} w={460} h={360} tone={1} t={t} />
        <DoorCurtain x={640} y={WALL} w={150} h={250} t={t} color="#6a3a6a" stripe="#d8b07a" lift={curtain} />
        <DateStall x={1150} y={WALL + 20} t={t} s={0.86} shut={stallShut ?? n} time={time} />
        <HaveliGate x={HAVELI.x} y={WALL} s={HAVELI.s} t={t} open={gate} lit={n} />
        <MudHouse x={2420} y={WALL} w={520} h={380} tone={2} t={t} door={houseDoor} />
        {LAMPS.map((lp, i) => (
          <Laalten key={i} x={lp.x} y={lp.y - 50} t={t + i} s={0.9} lit={n} rope={50} />
        ))}
        {life && day > 0.5 && (
          <>
            <Donkey x={2200} y={G - 10} t={t} s={0.7} flip walk={0} />
            <PerchedBird x={170} y={WALL - 405} t={t} s={0.8} />
          </>
        )}
        {children}
      </L>
      {front && <L cam={cam} depth={1.25}>{front}</L>}
      {/* night: everything moon-blue, then warm lamp pools on top */}
      {n > 0.01 && (
        <>
          <rect x={0} y={0} width={VW} height={VH} fill="#3e4290" style={{ mixBlendMode: "multiply" }} opacity={0.86 * n} />
          <rect x={0} y={0} width={VW} height={VH} fill="#0c0a26" opacity={0.18 * n} />
          <L cam={cam} depth={0.04}>
            <MoonSky n={n} t={t} />
          </L>
          <L cam={cam} depth={1}>
            {LAMPS.map((lp, i) => (
              <LampGlow key={i} id={`tgl${i}`} x={lp.x} y={lp.y + 60} groundY={G - 40} k={n} t={t + i} r={400} />
            ))}
            {[-1, 1].map((sd) => (
              <LampGlow key={`h${sd}`} id={`tgh${sd}`} x={HAVELI.x + sd * (150 + 110 - 40) * HAVELI.s} y={WALL - 480 * HAVELI.s} groundY={G - 40} k={n * 0.8} t={t + sd} r={300} />
            ))}
            {glows.map((g, i) => (
              <LampGlow key={`x${i}`} id={`tgx${i}`} x={g.x} y={g.y} groundY={G - 40} k={n} t={t + 3 + i} r={g.r ?? 360} />
            ))}
          </L>
        </>
      )}
    </g>
  );
};

/** Blurred lane behind a close-up. */
const laneBg = (f: number, x: number, time: number, extra: Partial<StreetProps> = {}) => <Street cam={camAt(x, 1.5, 1900)} f={f} time={time} bgBlur={6} nearBlur={5} {...extra} />;

/** Front close-up: body runs out of the frame, a soft tint of the set on top. */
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
  k?: number;
  light?: "l" | "r";
  dx?: number;
  rot?: number;
}> = ({ f, a, b, bg, look, p, push = [1.8, 1.95], y = 1520, held, fg, tint, k: tk = 0.3, light = "l", dx = 0, rot = 0 }) => {
  const k = kf(f, [[a, 0], [b, 1]], lin);
  const s = mix(push[0], push[1], k);
  const drift = Math.sin(f / 40) * 10;
  return (
    <>
      {bg}
      <g transform={`rotate(${rot} ${VW / 2} ${VH / 2}) translate(${VW / 2 + drift + dx} ${y})`}>
        <MusafirFront x={0} y={0} s={s} look={look} pose={p} held={held} light={light} />
      </g>
      <rect x={0} y={0} width={VW} height={VH} fill={tint} style={{ mixBlendMode: "multiply" }} opacity={tk} />
      {fg}
    </>
  );
};

/** Warm lamp light on one side of a night close-up + cool moon rim on the other. */
const NightFaceLight: React.FC<{ f: number; side?: "l" | "r" }> = ({ f, side = "l" }) => {
  const fl = 1 + Math.sin(f * 0.37) * 0.04;
  return (
    <g style={{ mixBlendMode: "screen" }}>
      <defs>
        <radialGradient id={`nfl${side}`} cx={side === "l" ? "10%" : "90%"} cy="45%" r="70%">
          <stop offset="0" stopColor="#ffb050" stopOpacity={0.55 * fl} />
          <stop offset="1" stopColor="#ffb050" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect x={0} y={0} width={VW} height={VH} fill={`url(#nfl${side})`} />
    </g>
  );
};

/** A pouch of coins for close-up hands. */
const PouchBig: React.FC<{ x: number; y: number; s?: number; open?: number; t?: number }> = (p) => <WagePouch {...p} />;

// ------------------------------------------------------------------ the handover in the dark (hook + each night)
type Who = "chor" | "aurat" | "ameer";
const SLEEVE: Record<Who, { sleeve: string; skin: string }> = {
  chor: { sleeve: "#2e2b30", skin: "#c58654" },
  aurat: { sleeve: "#5a2f5e", skin: "#e2a97c" },
  ameer: { sleeve: "#1f6a5a", skin: "#e4ad80" },
};
/** k: 0 hands apart .. 0.5 meet .. 1 the pouch is in the other hand and the giver's hand pulls back. */
const Handover: React.FC<{ f: number; who: Who; k: number; push?: number }> = ({ f, who, k, push = 0 }) => {
  const t = f / 30;
  const meet = Math.min(1, k * 2);
  const back = Math.max(0, k * 2 - 1);
  const give: [number, number] = [mix(330, 470, meet) - back * 220, 1040 + back * 40];
  const take: [number, number] = [mix(860, 640, meet) + back * 120, 1080 + back * 30];
  const pouchAt = back > 0.15 ? { x: take[0] - 40, y: take[1] + 120 } : { x: give[0] + 70, y: give[1] + 120 };
  const z = 1 + push * 0.12;
  return (
    <g transform={`translate(${VW / 2} ${VH / 2}) scale(${z}) translate(${-VW / 2} ${-VH / 2})`}>
      {/* dark doorway: wood, a stone jamb lit by a lamp at the left */}
      <rect x={-200} y={-200} width={VW + 400} height={VH + 400} fill="#14102a" />
      <rect x={520} y={300} width={760} height={1700} fill="#0a0818" />
      <rect x={480} y={300} width={60} height={1700} fill="#3a3050" />
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} x={-120} y={260 + i * 190} width={600} height={180} rx={10} fill={i % 2 ? "#2c2848" : "#26223e"} stroke="#120e22" strokeWidth={6} />
      ))}
      <LampGlow x={120} y={700} groundY={1600} k={0.85} t={t} r={700} id="hog" />
      <HandReach from={[-150, give[1] + 220]} to={give} k={1} skin={SAKHI.skin} sleeve="#4b5547" mode="grip" s={1.25} />
      <HandReach from={[1250, take[1] + 260]} to={take} k={1} skin={SLEEVE[who].skin} sleeve={SLEEVE[who].sleeve} mode={back > 0.15 ? "grip" : "flat"} s={1.25} />
      {who === "ameer" && <circle cx={take[0] + 70} cy={take[1] + 18} r={16} fill="#e2b04a" stroke={OUT} strokeWidth={4} />}
      {who === "aurat" && <path d={`M ${take[0] - 80} ${take[1] - 50} q 20 60 0 120`} fill="none" stroke="#e2b04a" strokeWidth={10} />}
      <g transform={`rotate(${Math.sin(t * 5) * 4} ${pouchAt.x} ${pouchAt.y - 120})`}>
        <PouchBig x={pouchAt.x} y={pouchAt.y} s={1.3} open={0.2} t={t} />
      </g>
      {who === "ameer" && <LensFlare x={take[0] + 70} y={take[1] + 18} k={0.6} t={t} w={VW} h={VH} />}
      <rect x={0} y={0} width={VW} height={VH} fill="#3e4290" style={{ mixBlendMode: "multiply" }} opacity={0.35} />
    </g>
  );
};

// ------------------------------------------------------------------ scene 1: hook (night lane, three hands, his face)
const Scene1: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const l = f - S1;
  if (l < 48) {
    const x = kf(l, [[0, 260], [48, 520]], lin);
    const p = pose(f, { walk: 1, step: x / 34, armF: [24, 40], grip: true, look: 0.4, headTilt: 4 }, 1);
    const k = kf(l, [[0, 0], [48, 1]], lin);
    return (
      <Street cam={camAt(mix(520, 600, k), mix(1.75, 1.95, k), 1600)} f={f} glows={[]} front={<LaneArch x={560} y={G + 180} w={1000} h={1500} s={1} />}>
        <Musafir x={x} y={G} look={SAKHI} pose={p} light="l" holdF={<Pouch p={p} look={SAKHI} t={t} />} />
      </Street>
    );
  }
  if (l < 126) {
    const who: Who = l < 74 ? "chor" : l < 100 ? "aurat" : "ameer";
    const a = who === "chor" ? 48 : who === "aurat" ? 74 : 100;
    // the pouch stays where it is; only the hand round it changes (hook inserts rule)
    const k = kf(l, [[a, 0.4], [a + 26, 0.5]], lin);
    return <Handover f={f} who={who} k={k} push={kf(l, [[48, 0], [126, 1]], lin)} />;
  }
  return (
    <Close
      f={f}
      a={S1 + 126}
      b={S2}
      bg={laneBg(f, 600, NIGHT)}
      look={SAKHI}
      p={fp(f, { lookY: -0.5, lookX: 0.2, brow: 0.2, tilt: -3, wide: 0.3 }, 2)}
      push={[1.85, 2]}
      tint="#3e4290"
      k={0.35}
      fg={<NightFaceLight f={f} side="l" />}
    />
  );
};

// ------------------------------------------------------------------ scene 2: his room, the pouch, out into the night
const Room: React.FC<{ cam: Cam; f: number; door?: number; children?: React.ReactNode }> = ({ cam, f, door = 0, children }) => (
  <L cam={cam} depth={1}>
    <MudRoom g={G} t={f / 30} time={0} door={door} doorX={1500} winX={300} diyaX={760} />
    {children}
  </L>
);
const S2_POUCH: Pt = { x: 540, y: 1470 }; // pouch held at his chest in the close-up
const Scene2: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const l = f - S2;
  if (l < 80) {
    // he kneels by the diya and ties the pouch (coins clink); camera pushes in
    const k = kf(l, [[0, 0], [80, 1]], lin);
    const tie = Math.sin(l / 5) * 10;
    const p = pose(f, { kneel: 1, lean: 12, armF: [40 + tie, 70], armB: [34 - tie, 66], headTilt: 16, look: 0.6, grip: true, brow: -0.1 }, 3);
    return (
      <>
        <Room cam={camAt(mix(930, 950, k), mix(2.5, 2.8, k), 1480)} f={f}>
          <Musafir x={900} y={G} look={SAKHI} pose={p} light="l" holdF={<Pouch p={p} look={SAKHI} open={kf(l, [[0, 1], [50, 0]])} t={t} />} />
        </Room>
        <DustMotes t={t} x={0} y={500} w={VW} h={1100} n={14} o={0.35} />
      </>
    );
  }
  if (l < 150) {
    // front close: the decision ("aaj raat…"), pouch held at the chest
    return (
      <MatchOut pt={S2_POUCH} k={kf(l, [[138, 0], [150, 1]], lin)}>
      <Close
        f={f}
        a={S2 + 80}
        b={S2 + 150}
        bg={<Room cam={camAt(1000, 1.5, 1900)} f={f} />}
        look={SAKHI}
        p={fp(f, { brow: kf(f - S2, [[80, -0.2], [120, 0.4]]), mouth: "neutral", lookY: 0.1, tilt: 2, turn: -0.3, hands: "hold", handsUp: kf(f - S2, [[80, 0.3], [100, 1]], easeBack), holdW: 70 }, 3)}
        held={<PouchBig x={0} y={60} s={0.9} t={t} />}
        push={[1.85, 2.0]}
        tint="#ffcf8a"
        k={0.25}
        light="r"
        fg={<LightLeak k={0.25} t={t} w={VW} h={VH} />}
      />
      </MatchOut>
    );
  }
  // the door opens: out into the moonlit lane (whip to the street)
  const k = kf(l, [[150, 0], [210, 1]], lin);
  const x = kf(l, [[150, 2300], [210, 2050]], lin);
  const p = pose(f, { walk: 1, step: x / 34, armF: [24, 40], grip: true, look: 0.3 }, 4);
  const cam = camAt(mix(2280, 2150, k), 1.8, 1580);
  return (
    <MatchIn from={S2_POUCH} obj={pouchAt(cam, x, G, p, SAKHI, true)} k={kf(l, [[150, 0], [162, 1]], lin)}>
      <Street cam={cam} f={f} houseDoor={kf(l, [[150, 0.4], [170, 1]])} glows={[]}>
        <Musafir x={x} y={G} flip look={SAKHI} pose={p} light="r" holdF={<Pouch p={p} look={SAKHI} t={t} />} />
      </Street>
    </MatchIn>
  );
};

// ------------------------------------------------------------------ morning crowd (gossip)
const Gossip: React.FC<{ f: number; x: number; point?: number; laugh?: number; women?: boolean; target?: number }> = ({ f, x, point = 0, laugh = 0, women, target = 1 }) => {
  const t = f / 30;
  const bob = (i: number) => Math.sin(t * 7 + i) * 6 * laugh;
  const a = women ? W1 : SHOP;
  const b = women ? W2 : RAAH;
  return (
    <g>
      <Musafir x={x} y={G + bob(0)} look={a} pose={pose(f, { lean: 10 - 14 * laugh, headTilt: 8 - 18 * laugh, armF: [mix(20, 80 * target, point), 20], armB: [10, 30], mouth: laugh > 0.4 ? "smile" : Math.sin(t * 9) > 0 ? "open" : "neutral", brow: 0.4, look: 0.8 }, 11)} light="l" />
      <Musafir x={x + 220} y={G + bob(1)} flip look={b} pose={pose(f, { lean: 12 - 14 * laugh, headTilt: 10 - 16 * laugh, armF: [30, 60 + Math.sin(t * 5) * 20], armB: [10, 20], mouth: laugh > 0.4 ? "smile" : Math.sin(t * 8 + 1) > 0.3 ? "open" : "neutral", brow: 0.6, look: -0.6 }, 12)} light="r" />
      {!women && <Musafir x={x + 440} y={G + bob(2)} flip look={HAMMAL} pose={pose(f, { lean: 6, headTilt: -6 * laugh, armF: [12, 12], armB: [10, 90], mouth: laugh > 0.4 ? "smile" : "neutral", brow: 0.5, look: -0.8 }, 13)} light="r" />}
    </g>
  );
};

// ------------------------------------------------------------------ scene 3: the thief
const Scene3: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const l = f - S3;
  if (l < 60) {
    // he walks the lane; a lean figure waits in the shadow by the wall (dutch tilt)
    const x = kf(l, [[0, 1620], [60, 1400]], lin);
    const p = pose(f, { walk: 1, step: x / 34, armF: [24, 40], grip: true, look: -0.2 }, 5);
    const k = kf(l, [[0, 0], [60, 1]], lin);
    const cam = { ...camAt(mix(1330, 1290, k), mix(1.55, 1.65, k), 1580), rot: 3 };
    return (
      <Street cam={cam} f={f}>
        <Musafir x={1090} y={G - 20} look={CHOR} pose={pose(f, { lean: -6, headTilt: -6, armF: [-10, 30], armB: [-14, 20], look: 0.9, brow: -0.5 }, 6)} light="r" />
        <Musafir x={x} y={G} flip look={SAKHI} pose={p} light="l" holdF={<Pouch p={p} look={SAKHI} t={t} />} />
      </Street>
    );
  }
  if (l < 120) {
    const k = kf(l, [[60, 0.05], [104, 1]], ease);
    return (
      <>
        <Handover f={f} who="chor" k={k} push={kf(l, [[60, 0], [120, 1]], lin)} />
        <WhipFx k={kf(l, [[110, 0], [120, 1]], lin)} t={t} w={VW} h={VH} />
      </>
    );
  }
  if (l < 200) {
    // beat (line 2): morning bazaar, everyone talking about it
    const k = kf(l, [[120, 0], [200, 1]], lin);
    return (
      <>
        <Street cam={camAt(mix(1000, 1080, k), mix(1.55, 1.7, k), 1600)} f={f} time={MORN} stallShut={0}>
          <Gossip f={f} x={860} point={kf(l, [[150, 0], [165, 1]], easeBack)} />
        </Street>
        <WhipFx k={kf(l, [[120, 1], [130, 0]], lin)} t={t} w={VW} h={VH} />
        <LightRays x={300} y={-100} t={t} o={0.14} />
      </>
    );
  }
  // the thief himself behind the stall: opens the pouch, coins glint, a sly grin (thumbnail moment)
  const coins = kf(l, [[206, 0], [230, 1]], easeBack);
  return (
    <Close
      f={f}
      a={S3 + 200}
      b={S4}
      bg={laneBg(f, 1150, MORN)}
      look={CHOR}
      p={fp(f, { lookY: 0.55, lookX: -0.2, brow: kf(l, [[200, -0.4], [235, 0.5]]), mouth: l > 232 ? "smile" : "neutral", wide: kf(l, [[220, 0], [232, 0.6]]), tilt: 4, turn: 0.35, hands: "hold", handsUp: 1, holdW: 70 }, 7)}
      held={
        <g>
          <PouchBig x={0} y={70} s={0.95} open={coins} t={t} />
          {coins > 0.3 && <path d="M 30 -60 l 6 22 l 22 6 l -22 6 l -6 22 l -6 -22 l -22 -6 l 22 -6 Z" fill="#fff6c0" opacity={0.6 + 0.4 * Math.sin(t * 8)} />}
        </g>
      }
      push={[1.85, 2.02]}
      tint="#ffd8a8"
      k={0.2}
      light="l"
    />
  );
};

// ------------------------------------------------------------------ scene 4: "Ya Allah, tareef Tere hi liye hai"
const OTSBack: React.FC<{ f: number; look: Partial<Look>; side: "l" | "r" }> = ({ f, look, side }) => (
  <g filter="url(#blur4)">
    <Musafir x={side === "r" ? VW - 110 : 110} y={VH + 620} scale={3.4} flip={side === "l"} back look={look} pose={pose(f, { armF: [10, 10], headTilt: -4 })} noShadow />
  </g>
);
const Scene4: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const l = f - S4;
  if (l < 55) {
    // over his shoulder: the crowd points and whispers
    const k = kf(l, [[0, 0], [55, 1]], lin);
    return (
      <>
        <Street cam={camAt(mix(1020, 1060, k), 1.8, 1640)} f={f} time={MORN} stallShut={0}>
          <Gossip f={f} x={880} point={1} target={-1} />
        </Street>
        <OTSBack f={f} look={SAKHI} side="r" />
      </>
    );
  }
  // his calm face; hands rise in dua, warm light
  const up = kf(l, [[70, 0], [110, 1]], ease);
  return (
    <MatchOut pt={SKY_PT} z={7} k={kf(l, [[132, 0], [150, 1]], lin)}>
    <Close
      f={f}
      a={S4 + 55}
      b={S5}
      bg={laneBg(f, 900, MORN)}
      look={SAKHI}
      p={fp(f, { brow: 0.35, mouth: "smile", lookY: kf(l, [[55, 0], [90, -0.5]]), tilt: -3, turn: 0.2, hands: "dua", handsUp: up }, 8)}
      push={[1.8, 1.98]}
      tint="#ffe0b8"
      k={0.25}
      fg={
        <>
          <LightRays x={700} y={-150} t={t} o={0.16} />
          <DustMotes t={t} x={0} y={300} w={VW} h={1300} n={18} o={0.5} />
        </>
      }
    />
    </MatchOut>
  );
};

// ------------------------------------------------------------------ scene 5: the woman
const SKY_PT: Pt = { x: 540, y: 90 }; // the sky above his raised eyes
// where the pouch ends in the woman's hand in the handover insert (Handover: pouch at the hand, push z = 1.12)
const W_POUCH: Pt = { x: VW / 2 + (720 - VW / 2) * 1.12, y: VH / 2 + (1168 - VH / 2) * 1.12 };
const Scene5: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const l = f - S5;
  if (l < 45) {
    // whip back to night; he walks to a doorway with a curtain, she waits half in it
    const x = kf(l, [[0, 300], [45, 480]], lin);
    const p = pose(f, { walk: 1, step: x / 34, armF: [24, 40], grip: true, look: 0.5 }, 9);
    // sky match: start on the moon, crane down into the lane
    const crane = kf(l, [[0, 1], [30, 0]], ease);
    const cam = { ...camAt(560, 1.85, 1580), y: camAt(560, 1.85, 1580).y - 520 * crane };
    return (
      <MatchIn from={SKY_PT} obj={toScreen(cam, 350, 420, 0.04)} k={kf(l, [[0, 0], [12, 1]], lin)}>
        <Street cam={cam} f={f} curtain={kf(l, [[20, 0], [45, 0.6]])}>
          <Musafir x={700} y={G - 30} flip scale={0.95} look={AURAT} pose={pose(f, { headTilt: 18, armF: [20, 30], armB: [10, 20], look: -0.3, brow: -0.4 }, 10)} light="l" />
          <Musafir x={x} y={G} look={SAKHI} pose={p} light="l" holdF={<Pouch p={p} look={SAKHI} t={t} />} />
        </Street>
      </MatchIn>
    );
  }
  if (l < 100) {
    const k = kf(l, [[45, 0.05], [84, 1]], ease);
    return (
      <MatchOut pt={W_POUCH} k={kf(l, [[90, 0], [100, 1]], lin)}>
        <Handover f={f} who="aurat" k={k} push={kf(l, [[45, 0], [100, 1]], lin)} />
      </MatchOut>
    );
  }
  if (l < 170) {
    // beat: morning, women whisper and point while she passes with her head down, the pouch in her hand
    const k = kf(l, [[100, 0], [170, 1]], lin);
    const x = kf(l, [[100, 1100], [170, 820]], lin);
    const p = pose(f, { walk: 0.6, step: x / 30, headTilt: 20, armF: [30, 70], grip: true, look: -0.4, brow: -0.6 }, 14);
    const cam = camAt(mix(780, 820, k), 1.7, 1600);
    return (
      <MatchIn from={W_POUCH} obj={pouchAt(cam, x, G + 10, p, AURAT, true, 0.36)} k={kf(l, [[100, 0], [112, 1]], lin)}>
        <Street cam={cam} f={f} time={MORN} stallShut={0}>
          <Gossip f={f} x={460} women point={kf(l, [[120, 0], [135, 1]], easeBack)} />
          <Musafir x={x} y={G + 10} flip look={AURAT} pose={p} light="l" holdF={<Pouch p={p} look={AURAT} s={0.36} t={t} />} />
        </Street>
      </MatchIn>
    );
  }
  // her face, eyes down on the pouch (modest, no sin shown)
  return (
    <Close
      f={f}
      a={S5 + 170}
      b={S6}
      bg={laneBg(f, 700, MORN)}
      look={AURAT}
      p={fp(f, { lookY: 0.6, brow: -0.6, mouth: "sad", tilt: 6, turn: -0.35, hands: "hold", handsUp: 0.8, holdW: 60, tear: kf(l, [[190, 0], [240, 0.7]], lin) }, 15)}
      held={<PouchBig x={0} y={60} s={0.8} t={t} />}
      push={[1.82, 1.96]}
      tint="#ffe0c0"
      k={0.25}
      light="r"
    />
  );
};

// ------------------------------------------------------------------ scene 6: again the same words
const Scene6: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const l = f - S6;
  return (
    <Close
      f={f}
      a={S6}
      b={S7}
      bg={laneBg(f, 260, MORN, { life: true })}
      look={SAKHI}
      p={fp(f, { brow: 0.4, mouth: "smile", lookY: kf(l, [[0, 0.2], [40, -0.5]]), lookX: 0.2, tilt: 3, turn: -0.35, hands: "dua", handsUp: kf(l, [[10, 0], [45, 1]], ease) }, 16)}
      push={[1.95, 2.08]}
      tint="#ffe4c0"
      k={0.22}
      light="r"
      dx={-20}
      fg={
        <>
          <PerchedBird x={900} y={520} t={t} s={1.2} fly={kf(l, [[40, 0], [90, 1]], lin)} dir={1} />
          <DustMotes t={t} x={0} y={300} w={VW} h={1300} n={16} o={0.45} />
        </>
      }
    />
  );
};

// ------------------------------------------------------------------ scene 7: the rich man
const Scene7: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const l = f - S7;
  if (l < 45) {
    // night at the haveli: the gate opens a crack, the rich man steps out with a lantern; low angle (power)
    const x = kf(l, [[0, 1350], [45, 1560]], lin);
    const p = pose(f, { walk: 1, step: x / 34, armF: [24, 40], grip: true, look: 0.4 }, 17);
    const ap = pose(f, { armF: [50, 40], armB: [10, 20], look: -0.6, brow: 0.2, headTilt: -4 }, 18);
    return (
      <>
        <Street cam={camAt(1680, 1.6, 1420)} f={f} gate={kf(l, [[0, 0], [30, 0.5]])} glows={[{ x: 1800, y: G - 260, r: 300 }]}>
          <Musafir x={1810} y={G - 20} flip look={AMEER} pose={ap} light="l" holdF={<g transform={level(ap, AMEER)}><Laalten x={0} y={0} t={t} s={0.55} lit={1} rope={20} /></g>} />
          <Musafir x={x} y={G} look={SAKHI} pose={p} light="l" holdF={<Pouch p={p} look={SAKHI} t={t} />} />
        </Street>
        <FlashFx k={kf(l, [[0, 1], [8, 0]], lin)} w={VW} h={VH} color="#fff1d8" />
      </>
    );
  }
  if (l < 110) {
    const k = kf(l, [[45, 0.05], [92, 1]], ease);
    return (
      <>
        <Handover f={f} who="ameer" k={k} push={kf(l, [[45, 0], [110, 1]], lin)} />
        <WhipFx k={kf(l, [[100, 0], [110, 1]], lin)} t={t} w={VW} h={VH} />
      </>
    );
  }
  if (l < 180) {
    // beat: morning, people laugh at the haveli gate; he stands with the tiny pouch in his big hand
    const k = kf(l, [[110, 0], [180, 1]], lin);
    const ap = pose(f, { armF: [40, 60], armB: [10, 20], look: 0.6, brow: kf(l, [[120, 0], [150, 0.8]]), headTilt: 10, grip: true }, 19);
    return (
      <>
        <Street cam={camAt(mix(1560, 1640, k), mix(1.55, 1.7, k), 1600)} f={f} time={MORN} gate={0.6} stallShut={0}>
          <Musafir x={1720} y={G - 10} look={AMEER} pose={ap} light="l" holdF={<Pouch p={ap} look={AMEER} s={0.32} t={t} />} />
          <Gossip f={f} x={1240} laugh={kf(l, [[125, 0], [140, 1]], easeBack)} point={0.6} />
        </Street>
        <WhipFx k={kf(l, [[110, 1], [120, 0]], lin)} t={t} w={VW} h={VH} />
      </>
    );
  }
  // his puzzled face, low and close: a rich man given charity?
  return (
    <Close
      f={f}
      a={S7 + 180}
      b={S8}
      bg={laneBg(f, 1720, MORN, { gate: 0.6 })}
      look={AMEER}
      p={fp(f, { lookY: 0.45, lookX: 0.3, brow: 0.9, wide: 0.4, mouth: "open", tilt: -5, turn: 0.3, hands: "hold", handsUp: 0.9, holdW: 60 }, 20)}
      held={<PouchBig x={0} y={50} s={0.6} t={t} />}
      push={[1.9, 2.05]}
      y={1560}
      tint="#ffe0b8"
      k={0.22}
      light="l"
    />
  );
};

// ------------------------------------------------------------------ scene 8: "…chor par, aurat par, aur ameer par!"
const Panel: React.FC<{ f: number; i: number; k: number; look: Partial<Look>; p: Partial<FrontPose>; x: number }> = ({ f, i, k, look, p, x }) => {
  const w = VW / 3;
  const y0 = (1 - k) * (i % 2 ? -VH : VH);
  return (
    <g>
      <defs>
        <clipPath id={`tgp${i}`}>
          <rect x={i * w + 6} y={300 + y0} width={w - 12} height={1100} rx={24} />
        </clipPath>
      </defs>
      <g clipPath={`url(#tgp${i})`}>
        <rect x={i * w} y={300 + y0} width={w} height={1100} fill="#f4d8b0" />
        <g transform={`translate(${i * w + w / 2 + x} ${1420 + y0})`}>
          <MusafirFront x={0} y={0} s={1.25} look={look} pose={fp(f, p, 30 + i)} light="l" />
        </g>
      </g>
      <rect x={i * w + 6} y={300 + y0} width={w - 12} height={1100} rx={24} fill="none" stroke="#fff1d6" strokeWidth={8} />
    </g>
  );
};
const Scene8: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const l = f - S8;
  if (l < 70) {
    return (
      <Close
        f={f}
        a={S8}
        b={S8 + 70}
        bg={laneBg(f, 1400, MORN)}
        look={SAKHI}
        p={fp(f, { brow: 0.45, mouth: "smile", lookY: -0.3, tilt: -2, turn: 0.1 }, 21)}
        push={[2.0, 2.15]}
        tint="#ffe4c0"
        k={0.22}
        fg={<LightLeak k={0.2} t={t} w={VW} h={VH} />}
      />
    );
  }
  // three panels slide in, one per word
  const k1 = kf(l, [[70, 0], [86, 1]], easeBack);
  const k2 = kf(l, [[98, 0], [114, 1]], easeBack);
  const k3 = kf(l, [[126, 0], [142, 1]], easeBack);
  return (
    <>
      <Street cam={camAt(1100, 1.4, 1900)} f={f} time={MORN} bgBlur={6} nearBlur={6} />
      <rect x={0} y={0} width={VW} height={VH} fill="#2a0a2e" opacity={0.35} />
      <Panel f={f} i={0} k={k1} look={CHOR} x={0} p={{ brow: -0.2, lookY: 0.3, turn: 0.3, tilt: 4 }} />
      <Panel f={f} i={1} k={k2} look={AURAT} x={0} p={{ brow: -0.5, lookY: 0.5, turn: -0.2, mouth: "sad", tilt: 5 }} />
      <Panel f={f} i={2} k={k3} look={AMEER} x={0} p={{ brow: 0.7, wide: 0.3, turn: -0.3, mouth: "open" }} />
      <LightLeak k={0.25} t={t} w={VW} h={VH} />
    </>
  );
};

// ------------------------------------------------------------------ scene 9: "tera sadqa qubool ho gaya" + three "shayad"
const Scene9: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const l = f - S9;
  if (l < 50) {
    // dawn: the lane empty and quiet, he alone on the step; the light comes in (nobody else shown)
    const k = kf(l, [[0, 0], [50, 1]], lin);
    const p = pose(f, { kneel: 1, lean: 4, armF: [30, 50], armB: [20, 40], headTilt: kf(l, [[0, 12], [40, -12]]), look: 0.2, brow: 0.2 }, 22);
    return (
      <>
        <Street cam={camAt(mix(400, 440, k), mix(1.6, 1.8, k), 1600)} f={f} time={2.75} life={false}>
          <Musafir x={420} y={G} look={SAKHI} pose={p} light="l" />
        </Street>
        <LightRays x={900} y={-200} t={t} o={0.1 + 0.12 * k} />
      </>
    );
  }
  if (l < 110) {
    const glow = kf(l, [[50, 0], [100, 1]], lin);
    return (
      <Close
        f={f}
        a={S9 + 50}
        b={S9 + 110}
        bg={laneBg(f, 600, 2.85, { life: false })}
        look={SAKHI}
        p={fp(f, { lookY: -0.55, wide: kf(l, [[55, 0], [70, 0.7]]), brow: 0.8, mouth: l > 75 ? "smile" : "open", tilt: -4, tear: kf(l, [[70, 0], [108, 0.8]], lin), hands: "dua", handsUp: kf(l, [[60, 0], [95, 1]], ease) }, 23)}
        push={[1.85, 2.05]}
        tint="#ffe0b0"
        k={0.25}
        fg={
          <>
            <LightRays x={800} y={-200} t={t} o={0.18 + 0.1 * glow} />
            <LightLeak k={0.25 + 0.3 * glow} t={t} w={VW} h={VH} />
            <DustMotes t={t} x={0} y={200} w={VW} h={1400} n={22} o={0.55} />
          </>
        }
      />
    );
  }
  // beat: "shayad…" three imagined pictures (memory look), chained by the pouch: thief -> woman -> rich man
  const mem = <MemoryFx k={0.8} t={t} w={VW} h={VH} />;
  const th = shayadThief(f);
  const wo = shayadWoman(f);
  const am = shayadAmeer(f);
  if (l < 180) {
    return (
      <>
        <MatchOut pt={shayadThief(S9 + 180).pouch} k={kf(l, [[170, 0], [180, 1]], lin)}>
          <Street cam={th.cam} f={f} time={MORN}>
            <Musafir x={th.x} y={G} look={CHOR} pose={th.p} light="l" holdF={<Pouch p={th.p} look={CHOR} t={t} />} />
          </Street>
        </MatchOut>
        {mem}
        <FlashFx k={kf(l, [[110, 0.8], [118, 0]], lin)} w={VW} h={VH} color="#fff4d8" />
      </>
    );
  }
  if (l < 250) {
    return (
      <>
        <MatchIn from={shayadThief(S9 + 180).pouch} obj={shayadWoman(S9 + 180).pouch} k={kf(l, [[180, 0], [192, 1]], lin)}>
          <MatchOut pt={shayadWoman(S9 + 250).pouch} k={kf(l, [[240, 0], [250, 1]], lin)}>
            <Street cam={wo.cam} f={f} time={MORN}>
              <Musafir x={wo.x} y={G} look={AURAT} pose={wo.p} light="l" holdF={<Pouch p={wo.p} look={AURAT} s={0.36} t={t} />} />
            </Street>
          </MatchOut>
        </MatchIn>
        <LightRays x={1000} y={-200} t={t} o={0.2} />
        {mem}
      </>
    );
  }
  // the rich man: gives from his own pouch to a poor child at his gate
  return (
    <>
      <MatchIn from={shayadWoman(S9 + 250).pouch} obj={shayadAmeer(S9 + 250).pouch} k={kf(l, [[250, 0], [262, 1]], lin)}>
        <Street cam={am.cam} f={f} time={MORN} gate={0.7}>
          <Musafir x={1600} y={G} look={AMEER} pose={am.p} light="l" holdF={<Pouch p={am.p} look={AMEER} s={0.36} open={am.give} t={t} />} />
          <Musafir x={1840} y={G} flip scale={0.6} look={KID} pose={pose(f, { armF: [mix(10, 70, am.give), 30], armB: [10, 20], headTilt: -14, look: -0.8, mouth: am.give > 0.8 ? "smile" : "neutral", brow: 0.6 }, 27)} light="r" />
        </Street>
      </MatchIn>
      {mem}
    </>
  );
};

// the three "shayad" shots as data, so a cut can ask where the pouch is at any frame
function shayadThief(f: number) {
  const l = f - S9;
  const k = kf(l, [[110, 0], [180, 1]], lin);
  const p = pose(f, { headTilt: mix(-4, 22, k), armF: [40, 70], grip: true, brow: -0.5, look: 0.6, mouth: "sad" }, 24);
  const cam = camAt(1000, 2.1, 1560);
  return { cam, x: 1000, p, pouch: pouchAt(cam, 1000, G, p, CHOR) };
}
function shayadWoman(f: number) {
  const l = f - S9;
  const x = kf(l, [[180, 760], [250, 1000]], lin);
  const p = pose(f, { walk: 0.8, step: x / 30, headTilt: kf(l, [[180, 16], [240, -10]]), armF: [30, 60], grip: true, look: 0.5, brow: 0.3, mouth: "smile" }, 25);
  const cam = camAt(mix(880, 1000, kf(l, [[180, 0], [250, 1]], lin)), 1.9, 1580);
  return { cam, x, p, pouch: pouchAt(cam, x, G, p, AURAT, false, 0.36) };
}
function shayadAmeer(f: number) {
  const l = f - S9;
  const give = kf(l, [[266, 0], [292, 1]], easeBack);
  const p = pose(f, { lean: 14 * give, armF: [mix(20, 70, give), mix(40, 10, give)], armB: [10, 30], headTilt: 14, look: 0.8, brow: 0.5, mouth: "smile", grip: true }, 26);
  const cam = camAt(1700, 2.0, 1580);
  return { cam, give, p, pouch: pouchAt(cam, 1600, G, p, AMEER, false, 0.36) };
}

// ------------------------------------------------------------------ scene 10: sunrise, his face held, end card
const Scene10: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const l = f - S10;
  if (l < 55) {
    // he walks away up the lane into the sunrise, hands empty (pull-out)
    const x = kf(l, [[0, 1100], [55, 1380]], lin);
    const k = kf(l, [[0, 0], [55, 1]], ease);
    const p = pose(f, { walk: 1, step: x / 34, armF: [16, 20], armB: [-12, 16], look: 0.2 }, 28);
    return (
      <>
        <Street cam={camAt(mix(1240, 1200, k), mix(1.9, 1.5, k), 1580)} f={f} time={2.9}>
          <Musafir x={x} y={G} look={SAKHI} pose={p} light="l" />
        </Street>
        <LightLeak k={0.3} t={t} w={VW} h={VH} />
      </>
    );
  }
  // the signature question: his face held in warm light, slow push; end card on top (overlay)
  return (
    <Close
      f={f}
      a={S10 + 55}
      b={END}
      bg={laneBg(f, 1300, 2.95)}
      look={SAKHI}
      p={fp(f, { brow: 0.35, mouth: "smile", lookY: kf(l, [[55, 0.2], [90, 0]]), lookX: 0, tilt: 2, turn: kf(l, [[55, -0.3], [120, 0]]) }, 29)}
      push={[1.75, 1.92]}
      y={1580}
      tint="#ffd8a8"
      k={0.25}
      fg={
        <>
          <rect x={0} y={0} width={VW} height={760} fill="#2a0a2e" opacity={kf(l, [[70, 0], [110, 0.35]])} />
          <LightLeak k={0.35} t={t} w={VW} h={VH} />
          <DustMotes t={t} x={0} y={300} w={VW} h={1300} n={16} o={0.45} />
          <Birds t={t} x={200 + l * 3} y={420} n={3} />
        </>
      }
    />
  );
};

// ------------------------------------------------------------------ sound (nominal frames)
type Cue = FilmVisuals["sfx"][number];
const s = (file: string, at: number, volume = 0.8, until?: number): Cue => ({ file: `sfx/${file}`, at, volume, until });
const steps = (a: number, n: number, gap = 15, v = 0.3) => Array.from({ length: n }, (_, i) => s("step.wav", a + i * gap, v));
const night = (a: number, b: number) => [s("night-dogs.wav", a, 0.35, b)];
const morning = (a: number, b: number) => [s("crowd-murmur.wav", a, 0.3, b), s("birds.wav", a + 4, 0.18, b)];
const handover = (a: number) => [s("cloth.wav", a, 0.45), s("coins.wav", a + 12, 0.6), s("heartbeat-slow.wav", a, 0.35, a + 55)];
const SFX: FilmVisuals["sfx"] = [
  // 1 hook
  ...night(S1, S1 + 126),
  ...steps(S1 + 2, 3),
  s("coins.wav", S1 + 52, 0.5),
  s("whoosh.wav", S1 + 74, 0.35),
  s("coins.wav", S1 + 78, 0.45),
  s("whoosh.wav", S1 + 100, 0.35),
  s("coins.wav", S1 + 104, 0.5),
  s("shimmer.wav", S1 + 108, 0.3),
  s("heartbeat-slow.wav", S1 + 126, 0.4, S2),
  // 2 room, decision, door
  s("crickets.wav", S2, 0.25, S2 + 150),
  s("coins.wav", S2 + 10, 0.55),
  s("cloth.wav", S2 + 40, 0.4),
  s("pad.wav", S2 + 84, 0.25, S2 + 150),
  s("door.wav", S2 + 150, 0.5),
  s("whoosh.wav", S2 + 150, 0.3),
  ...night(S2 + 152, S3 + 60),
  ...steps(S2 + 162, 3),
  // 3 thief: night walk, handover, whip to the gossip morning
  ...steps(S3 + 4, 4),
  ...handover(S3 + 64),
  s("whoosh.wav", S3 + 112, 0.5),
  ...morning(S3 + 118, S4),
  s("whisper.wav", S3 + 140, 0.45, S3 + 200),
  s("donkey.wav", S3 + 176, 0.25),
  s("coins.wav", S3 + 210, 0.6),
  s("shimmer.wav", S3 + 214, 0.35),
  // 4 his words
  s("whisper.wav", S4 + 2, 0.35, S4 + 55),
  s("chime.wav", S4 + 70, 0.3),
  // 5 woman
  s("whoosh.wav", S5, 0.45),
  ...night(S5 + 2, S5 + 100),
  ...steps(S5 + 4, 3),
  s("cloth.wav", S5 + 30, 0.35),
  ...handover(S5 + 50),
  ...morning(S5 + 100, S6),
  s("whisper.wav", S5 + 110, 0.5, S5 + 170),
  // 6 again his words
  s("pigeon.wav", S6 + 30, 0.3),
  s("chime.wav", S6 + 20, 0.25),
  // 7 rich man
  ...night(S7, S7 + 110),
  s("door.wav", S7 + 4, 0.5),
  ...steps(S7 + 8, 3),
  ...handover(S7 + 50),
  s("whoosh.wav", S7 + 102, 0.5),
  ...morning(S7 + 108, S8),
  s("gasp.wav", S7 + 124, 0.4),
  // 8 the three
  s("whoosh.wav", S8 + 68, 0.35),
  s("impact.wav", S8 + 84, 0.25),
  s("whoosh.wav", S8 + 96, 0.35),
  s("impact.wav", S8 + 112, 0.25),
  s("whoosh.wav", S8 + 124, 0.35),
  s("impact.wav", S8 + 140, 0.25),
  // 9 accepted + three "shayad"
  s("birds.wav", S9, 0.2, S9 + 110),
  s("shimmer.wav", S9 + 55, 0.45),
  s("pad.wav", S9 + 60, 0.3, S9 + 175),
  s("chime.wav", S9 + 110, 0.25),
  s("crowd-murmur.wav", S9 + 112, 0.12, S10),
  ...steps(S9 + 184, 4, 17, 0.22),
  s("coins.wav", S9 + 268, 0.5),
  // 10 sunrise, end
  s("birds.wav", S10, 0.25, END),
  ...steps(S10 + 4, 3, 17, 0.22),
  s("chime.wav", S10 + 70, 0.35),
];

// ------------------------------------------------------------------ overlays: hook, labels, end card
const fade = (f: number, a: number, b: number, c: number, d: number) => interpolate(f, [a, b, c, d], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
const up = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
const Label: React.FC<{ o: number; text: string }> = ({ o, text }) => (
  <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 200, opacity: o }}>
    <div style={{ fontFamily: "'DejaVu Sans', sans-serif", fontWeight: 800, fontSize: 44, color: "#ffe7a8", background: "rgba(42,10,46,0.72)", border: "3px solid #d9468a", borderRadius: 18, padding: "10px 28px", letterSpacing: 1 }}>{text}</div>
  </AbsoluteFill>
);
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const big = { fontFamily: "'DejaVu Sans', Inter, sans-serif", fontWeight: 900, WebkitTextStroke: "10px #2a0a2e", paintOrder: "stroke fill", textAlign: "center" as const };
  const hook = fade(f, S1 + 46, S1 + 52, S1 + 120, S1 + 128);
  const pop = interpolate(f, [S1 + 46, S1 + 54], [0.6, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeBack });
  const end1 = up(f, S10 + 80, S10 + 92);
  const end2 = up(f, S10 + 98, S10 + 108);
  const nights: [number, string, string][] = [
    [S3, "Pehli raat", "Night one"],
    [S5, "Doosri raat", "Night two"],
    [S7, "Teesri raat", "Night three"],
  ];
  return (
    <>
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 230, opacity: hook }}>
        <div style={{ ...big, fontSize: 100, color: "#ffe7a8", transform: `scale(${pop}) rotate(-3deg)`, lineHeight: 1.1, padding: "0 40px" }}>{tr(lang, { ur: "TEEN GHALAT HAATH?", en: "THREE WRONG HANDS?" })}</div>
      </AbsoluteFill>
      {nights.map(([a, u, e]) => (
        <Label key={a} o={fade(f, a + 4, a + 12, a + 44, a + 52)} text={tr(lang, { ur: u, en: e })} />
      ))}
      <Label o={fade(f, S9 + 114, S9 + 122, S10 - 14, S10 - 4)} text={tr(lang, { ur: "Shayad…", en: "Perhaps…" })} />
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 230 }}>
        <div style={{ ...big, fontSize: 88, color: "#ffe7a8", opacity: end1, lineHeight: 1.15, padding: "0 60px", transform: `scale(${0.9 + 0.1 * end1})` }}>
          {tr(lang, { ur: "Niyat Saaf… Baaki Allah Par", en: "Pure Intention… Leave the Rest to Allah" })}
        </div>
        <div style={{ fontFamily: "'DejaVu Sans', sans-serif", fontWeight: 700, fontSize: 36, color: "#ffd8e8", opacity: end2, marginTop: 26, textShadow: "0 2px 8px #000" }}>Sahih al-Bukhari 1421 · Sahih Muslim 1022</div>
      </AbsoluteFill>
    </>
  );
};

export const teenGhalatHaathVisuals: FilmVisuals = {
  scenes: {
    "s1-hook": { nominal: [S1, S2], render: (f) => <Scene1 f={f} /> },
    "s2-irada": { nominal: [S2, S3], render: (f) => <Scene2 f={f} /> },
    "s3-chor": { nominal: [S3, S4], render: (f) => <Scene3 f={f} />, beats: [null, S3 + 120] },
    "s4-hamd": { nominal: [S4, S5], render: (f) => <Scene4 f={f} /> },
    "s5-aurat": { nominal: [S5, S6], render: (f) => <Scene5 f={f} />, beats: [null, S5 + 100] },
    "s6-hamd": { nominal: [S6, S7], render: (f) => <Scene6 f={f} /> },
    "s7-ameer": { nominal: [S7, S8], render: (f) => <Scene7 f={f} />, beats: [null, S7 + 110] },
    "s8-hamd": { nominal: [S8, S9], render: (f) => <Scene8 f={f} /> },
    "s9-qubool": { nominal: [S9, S10], render: (f) => <Scene9 f={f} />, beats: [null, S9 + 110] },
    "s10-end": { nominal: [S10, END], render: (f) => <Scene10 f={f} /> },
  },
  ambience: { file: "sfx/crickets.wav", volume: 0.08 },
  sfx: SFX,
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
};

