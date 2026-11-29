// "Qarz Maaf Karne Wala Tajir" (Sahih al-Bukhari 2078 + 2077): 9:16 Short. Nominal timeline at 30 fps.
// Hadith: a merchant of earlier times lent to people; when a debtor was in hardship he told his servants "forgive
// him, perhaps Allah will forgive us", and Allah forgave him. 2077: the angels took his soul and asked "did you do
// any good?"; he said he told his servants to give the well-off time and forgive the needy; Allah said: forgive him.
// Angels and Allah are NEVER shown (no figure, light-being, hand or voice): at the question and the answer the screen
// shows only the closed ledger in the dark shop and golden light; the merchant's death is the shop going dark.
// Structure: mystery + replay. Hook = the quill hovering over a name (cut before it writes); at "Socho…" the same
// shot plays in full, slow: the name is struck through.
// Look: "lantern-night" (indigo night, saffron lanterns); the poor house is cold blue; the death is cold; the
// forgiveness is the warmest gold of the film; the end is dawn.

import React from "react";
import { AbsoluteFill, Easing, interpolate } from "remotion";
import { tr } from "../film/types";
import type { Lang } from "../film/schema";
import type { FilmVisuals } from "../film/types";
import { blink, easeBack, kf, layerTransform, mix, shake, VH, VW, type Cam } from "../kit";
import { BASE_POSE, foreAngle, LOOKS, Musafir, type Look, type MusafirPose } from "../Musafir";
import { MusafirFront, type FrontPose } from "../FrontFace";
import { DateStall, DryLeaf, DustMotes, FarHouses, StoneFloor, TimeSky, DirtGround, Chulha, PerchedBird } from "../library/Courtyard";
import { Chatai, MudRoom } from "../library/Interior";
import { Birds, LightRays, MudHouse, Sparkle } from "../library/Village";
import { HandReach, TableTop } from "../library/Closeups";
import { Dawat, GrainSack, LampString, Ledger, ledgerTip, MerchantShop, Quill } from "../library/Market";
import { FlashFx, HealGlow, LightLeak, MemoryFx, RewindFx, WhipFx, slowmo } from "../library/Fx";

// ------------------------------------------------------------------ cast
const TAJIR = LOOKS.tajir;
const NAUKAR = LOOKS.naukar;
const BADA = LOOKS["naukar-bada"];
const GAREEB = LOOKS.gareeb;

const S1 = 0;
const S2 = 190;
const S3 = 490;
const S4 = 880;
const S5 = 1150;
const S6 = 1450;
const S7 = 1600;
const S8 = 1990;
const S9 = 2320;
const END = 2650;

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
const talk = (f: number, on = 1) => on * (0.35 + 0.35 * Math.sin(f * 0.9) * Math.sin(f * 0.37));

const Grade: React.FC<{ tint: string; k?: number; vig?: number; cold?: boolean }> = ({ tint, k = 0.3, vig = 0.4, cold = false }) => (
  <g>
    <defs>
      <radialGradient id={`qg${cold ? "c" : "w"}`} cx="50%" cy="45%" r="75%">
        <stop offset="0.5" stopColor="#000" stopOpacity={0} />
        <stop offset="1" stopColor={cold ? "#050a20" : "#1e0e04"} stopOpacity={vig} />
      </radialGradient>
    </defs>
    <rect x={0} y={0} width={VW} height={VH} fill={tint} style={{ mixBlendMode: "multiply" }} opacity={k} />
    <rect x={0} y={0} width={VW} height={VH} fill={`url(#qg${cold ? "c" : "w"})`} />
  </g>
);

/** Ledger carried in the fist (forearm space), kept upright. */
const book = (p: MusafirPose, look: Partial<Look>) => (
  <g transform={`rotate(${-foreAngle(p, "F", look)})`}>
    <rect x={-44} y={-6} width={88} height={116} rx={8} fill="#8a1f2a" stroke="#3d2a1e" strokeWidth={4} />
    <rect x={-34} y={6} width={68} height={92} rx={4} fill="none" stroke="#e0b04a" strokeWidth={3} />
  </g>
);
/** Small grain sack carried in the fist. */
const sack = (p: MusafirPose, look: Partial<Look>) => (
  <g transform={`rotate(${-foreAngle(p, "F", look)})`}>
    <GrainSack x={0} y={96} s={0.42} />
  </g>
);

// ------------------------------------------------------------------ worlds
const G = 1560;
const SX = 1000; // shop centre
const PT = G - 170; // platform top (the merchant sits here)

/** Night bazaar street with the merchant's shop; time 0 day .. 1 sunset .. 2 night .. 3 dawn. */
const Bazaar: React.FC<{ cam: Cam; f: number; time?: number; lit?: number; shut?: number; tip?: number; blur?: number; people?: boolean; children?: React.ReactNode; front?: React.ReactNode }> = ({
  cam,
  f,
  time = 2,
  lit = 1,
  shut = 0,
  tip = 0,
  blur = 0,
  people = true,
  children,
  front,
}) => {
  const t = f / 30;
  const night = Math.max(0, 1 - Math.abs(time - 2));
  return (
    <>
      <L cam={cam} depth={0} blur={blur}>
        <TimeSky time={time} t={t} />
      </L>
      <L cam={cam} depth={0.35} blur={blur + 2}>
        <FarHouses y={G - 380} time={time} t={t} x0={-1400} n={16} />
      </L>
      <L cam={cam} depth={0.6} blur={blur + 1}>
        <DateStall x={-520} y={G - 30} t={t} s={0.95} time={Math.min(2.9, time)} />
        <DateStall x={2520} y={G - 30} t={t + 2} s={0.95} time={Math.min(2.9, time)} />
        {people &&
          [0, 1, 2].map((i) => {
            const px = ((t * 60 + i * 900) % 3600) - 900;
            const look = [LOOKS.raahgir, LOOKS.maa, LOOKS.kisan][i];
            const fl = i === 1;
            const x = fl ? 2700 - px : px;
            return <Musafir key={i} x={x} y={G - 20} flip={fl} scale={0.62} look={look} light="l" pose={pose(f, { walk: 1, step: x / 30 }, i * 9)} />;
          })}
      </L>
      <L cam={cam} depth={1} blur={blur}>
        <StoneFloor y={G} time={Math.min(2.9, time)} x0={-1400} x1={3400} />
        <MerchantShop x={SX} y={G} t={t} time={time} lit={lit} shut={shut} tip={tip} />
        {children}
      </L>
      <L cam={cam} depth={1.18} blur={blur}>
        <LampString x0={-900} x1={2900} y={60} sag={170} n={11} t={t} lit={night} />
        {front}
      </L>
      <g style={{ mixBlendMode: "screen" }}>
        <DustMotes t={t} x={0} y={0} w={VW} h={VH} n={22} o={0.25 + 0.2 * night} />
      </g>
      <Grade tint={night > 0.5 ? "#d6d2f4" : "#ffe6c4"} k={0.25} vig={0.4} />
    </>
  );
};

/** The poor man's room at night: cold stove, low diya, children on the mat, door to the left. */
const Room: React.FC<{ cam: Cam; f: number; door?: number; fire?: number; diya?: number; time?: number; blur?: number; children?: React.ReactNode; front?: React.ReactNode }> = ({
  cam,
  f,
  door = 0,
  fire = 0,
  diya = 0.45,
  time = 0,
  blur = 0,
  children,
  front,
}) => {
  const t = f / 30;
  return (
    <>
      <L cam={cam} depth={1} blur={blur}>
        <MudRoom g={G} t={t} time={time} door={door} doorX={200} winX={1380} diyaX={820} diyaBurn={diya} />
        <Chatai x={1000} y={G + 40} w={640} />
        <Chulha x={1580} y={G + 10} t={t} fire={fire} roti={false} />
        {children}
      </L>
      <L cam={cam} depth={1.2} blur={blur}>
        {front}
      </L>
      {time < 0.5 && <rect x={0} y={0} width={VW} height={VH} fill="#2a3470" opacity={0.45} style={{ mixBlendMode: "multiply" }} />}
      <Grade tint={time > 0.5 ? "#ffe6c4" : "#b8c4ec"} k={time > 0.5 ? 0.2 : 0.35} vig={0.55} cold={time < 0.5} />
    </>
  );
};

/** Night lane of mud houses (the poor man's door at x 1100). */
const Gali: React.FC<{ cam: Cam; f: number; door?: number; time?: number; children?: React.ReactNode; blur?: number }> = ({ cam, f, door = 0, time = 2, children, blur = 0 }) => {
  const t = f / 30;
  const night = Math.max(0, 1 - Math.abs(time - 2));
  return (
    <>
      <L cam={cam} depth={0} blur={blur}>
        <TimeSky time={time} t={t} />
      </L>
      <L cam={cam} depth={0.45} blur={blur + 2}>
        <FarHouses y={G - 330} time={time} t={t} x0={-1200} n={14} />
      </L>
      <L cam={cam} depth={1} blur={blur}>
        <MudHouse x={-150} y={G - 60} w={560} h={360} tone={0} t={t} />
        <MudHouse x={1100} y={G - 60} w={620} h={380} tone={2} t={t} door={door} />
        <MudHouse x={2250} y={G - 60} w={520} h={340} tone={1} t={t} />
        <DirtGround y={G - 40} t={t} x0={-1500} x1={3500} />
        {children}
      </L>
      <rect x={0} y={0} width={VW} height={VH} fill="#28346a" opacity={0.42 * night} style={{ mixBlendMode: "multiply" }} />
      <Grade tint={night > 0.5 ? "#c8d0f4" : "#ffe6c4"} k={0.25} vig={0.45} cold={night > 0.5} />
    </>
  );
};

/** Front close-up over a blurred world; the body runs out of the frame. tear 0..1 = tears on the cheeks. */
const Close: React.FC<{ f: number; a: number; b: number; bg: React.ReactNode; look: Partial<Look>; p: Partial<FrontPose>; push?: [number, number]; y?: number; fg?: React.ReactNode; light?: "l" | "r"; tint?: string; tear?: number; x?: number }> = ({
  f,
  a,
  b,
  bg,
  look,
  p,
  push = [1.85, 2.0],
  y = 1540,
  fg,
  light = "l",
  tint = "#ffe2b8",
  tear = 0,
  x = VW / 2,
}) => {
  const k = kf(f, [[a, 0], [b, 1]], lin);
  const s = mix(push[0], push[1], k);
  const cx = x + Math.sin(f / 40) * 10;
  const ex = (p.turn ?? 0) * 22;
  return (
    <>
      {bg}
      <g transform={`translate(${cx} ${y})`}>
        <MusafirFront x={0} y={0} s={s} look={look} pose={p} light={light} />
        {tear > 0.01 &&
          [-1, 1].map((side) => {
            const run = ((f / 50 + (side > 0 ? 0.4 : 0)) % 1) * tear;
            return (
              <g key={side} transform={`translate(${s * (side * 44 + ex)} ${s * (-330 + 6)})`} opacity={tear}>
                <path d={`M ${-4 * s} 0 Q ${-6 * s} ${60 * s * run} 0 ${70 * s * run} Q ${6 * s} ${60 * s * run} ${4 * s} 0 Z`} fill="#bfe4ff" opacity={0.7} />
                <circle cx={0} cy={70 * s * run} r={6 * s} fill="#e8f6ff" opacity={0.9} />
              </g>
            );
          })}
      </g>
      <Grade tint={tint} k={0.22} vig={0.32} />
      {fg}
    </>
  );
};

/** Ledger seen from above on the merchant's desk in lamplight. */
const LX = VW / 2;
const LY = VH * 0.5;
const LS = 1.18;
const Desk: React.FC<{ f: number; z?: number; rot?: number; cold?: number; gold?: number; children: React.ReactNode; dx?: number; dy?: number }> = ({ f, z = 1, rot = 0, cold = 0, gold = 0, children, dx = 0, dy = 0 }) => {
  const t = f / 30;
  const fl = 0.85 + Math.sin(t * 11) * 0.08 + Math.sin(t * 17) * 0.05;
  return (
    <g>
      <g transform={`translate(${VW / 2 + dx} ${VH / 2 + dy}) scale(${z}) rotate(${rot}) translate(${-VW / 2} ${-VH / 2})`}>
        <rect x={-500} y={-500} width={VW + 1000} height={VH + 1000} fill="#5e3a22" />
        <TableTop w={VW} h={VH} tone="#6e4428" />
        <Dawat x={LX + 420} y={LY - 430} s={1.1} />
        {children}
      </g>
      {/* lamp light pool (warm), or cold moonlight bands through the shutter */}
      <defs>
        <radialGradient id="deskLamp" cx="70%" cy="20%" r="80%">
          <stop offset="0" stopColor="#ffd890" stopOpacity={0.55 * fl * (1 - cold)} />
          <stop offset="1" stopColor="#1a0e06" stopOpacity={0.55 + 0.3 * cold} />
        </radialGradient>
      </defs>
      <rect x={0} y={0} width={VW} height={VH} fill="url(#deskLamp)" style={{ mixBlendMode: "multiply" }} />
      {cold > 0.01 && (
        <g opacity={cold}>
          <rect x={0} y={0} width={VW} height={VH} fill="#0a1030" opacity={0.55} />
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={-200 + i * 330} y={-200} width={70} height={VH + 400} fill="#9ab4ff" opacity={0.12} transform={`rotate(24 ${VW / 2} ${VH / 2})`} />
          ))}
        </g>
      )}
      {gold > 0.01 && <rect x={0} y={0} width={VW} height={VH} fill="#ffcf6a" opacity={0.1 * gold} style={{ mixBlendMode: "screen" }} />}
    </g>
  );
};

/** The merchant's hand writing with the quill: tip at (x, y), lift 0..1 above the paper. */
const WritingHand: React.FC<{ tip: [number, number]; lift?: number; t: number; k?: number }> = ({ tip, lift = 0, t, k = 1 }) => {
  const [x, y] = [tip[0] + lift * 30, tip[1] - lift * 60];
  const grip: [number, number] = [x + 70, y - 100];
  return (
    <g>
      {lift > 0.05 && <ellipse cx={tip[0] + 30} cy={tip[1] + 6} rx={50} ry={10} fill="#00000033" />}
      <Quill x={x} y={y} s={0.95} rot={35} t={t} />
      <HandReach from={[VW + 260, VH * 0.95]} to={grip} k={k} sleeve={TAJIR.robe} skin={TAJIR.skin} mode="grip" s={0.9} />
    </g>
  );
};

/** The ledger shot of the hook and its replay: quill over row 2, writes the strike when k > 0. */
const QuillShot: React.FC<{ f: number; l: number; strike: number; lift: number; z: number; gold?: number }> = ({ f, l, strike, lift, z, gold = 0 }) => {
  const t = f / 30;
  return (
    <Desk f={f} z={z} rot={-4 + l * 0.02} gold={gold}>
      <Ledger x={LX} y={LY} s={LS} strikes={[1, 1, strike]} oldStruck seed={3} glow={gold * 0.6} />
      <WritingHand tip={ledgerTip(LX, LY, LS, 2, strike)} lift={lift} t={t} />
    </Desk>
  );
};

const shopBg = (f: number, time = 2, x = SX - 120, y = PT - 380, zoom = 1.55, lit = 1) => <Bazaar cam={{ x, y, zoom }} f={f} time={time} lit={lit} blur={7} people={false} />;
const roomBg = (f: number, time = 0) => <Room cam={{ x: 900, y: G - 520, zoom: 1.5 }} f={f} blur={7} time={time} diya={0.5} />;

/** A memory (sepia, white edges, ripples). */
const Mem: React.FC<{ f: number; k: number; children: React.ReactNode }> = ({ f, k, children }) => (
  <>
    <g filter="url(#memory)">{children}</g>
    <MemoryFx k={k} t={f / 30} w={VW} h={VH} />
  </>
);

/** The merchant on his cushion (side view), facing right by default. */
const Tajir: React.FC<{ f: number; p?: Partial<MusafirPose>; flip?: boolean; x?: number }> = ({ f, p = {}, flip = false, x = SX - 120 }) => (
  <Musafir x={x} y={PT + 14} flip={flip} look={TAJIR} light="l" pose={pose(f, { kneel: 1, lean: 4, armF: [30, 50], armB: [10, 40], ...p }, 2)} />
);

// ------------------------------------------------------------------ scene 1: hook
const Scene1: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const l = f - S1;
  if (l < 56) {
    // the quill hovers over a name… and the cut comes before it writes
    const lift = kf(l, [[0, 1], [40, 0.8], [54, 0.35]]);
    return <QuillShot f={f} l={l} strike={0} lift={lift} z={kf(l, [[0, 1.0], [56, 1.14]])} />;
  }
  if (l < 120) {
    // the empty cushion in the shop at night, a lantern swinging, wind through the street
    const k = kf(l, [[56, 0], [120, 1]], lin);
    const cam: Cam = { x: mix(SX - 60, SX - 160, k), y: PT - 220, zoom: mix(1.35, 1.5, k) };
    return (
      <>
        <Bazaar cam={cam} f={f} lit={0.55 + Math.sin(t * 9) * 0.1} people={false}>
          <DryLeaf x={mix(-200, 1900, k)} y={G - 40 - Math.abs(Math.sin(l * 0.2)) * 80} rot={l * 9} s={1.2} />
        </Bazaar>
        <WhipFx k={kf(l, [[56, 0.7], [62, 0]], lin)} t={t} w={VW} h={VH} />
      </>
    );
  }
  // "Jaante ho woh kya thi?": the merchant, alive, in his lamplight, looks into the lens
  return (
    <Close
      f={f}
      a={S1 + 120}
      b={S2}
      bg={shopBg(f)}
      look={TAJIR}
      p={fp(f, { lookX: kf(l, [[120, -0.5], [136, 0]]), brow: 0.4, mouth: l > 150 ? "smile" : "neutral", turn: 0.3, tilt: -3 }, 2)}
      push={[1.9, 2.08]}
      light="l"
    />
  );
};

// ------------------------------------------------------------------ scene 2: the merchant who lends
const Scene2: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const l = f - S2;
  if (l < 100) {
    // crane down over the lantern bazaar onto the shop: the merchant hands a sack of grain on credit
    const k = kf(l, [[0, 0], [55, 1]], ease);
    const cam: Cam =
      l < 55
        ? { x: mix(SX, SX + 160, k), y: mix(G - 1200, G - 560, k), zoom: mix(0.62, 0.9, k) }
        : { x: kf(l, [[55, SX + 180], [100, SX + 220]], lin), y: PT - 250, zoom: kf(l, [[55, 1.18], [100, 1.25]], lin) };
    const give = kf(l, [[40, 0], [70, 1]]);
    const cp = pose(f, { armF: [mix(10, 70, give), 20], grip: give > 0.6, look: -0.2, headTilt: 4 }, 5);
    return (
      <Bazaar cam={cam} f={f}>
        <Tajir f={f} p={{ armF: [mix(40, 75, give), mix(50, 20, give)], talk: talk(f, l > 20 && l < 60 ? 1 : 0), brow: 0.3, mouth: "smile" }} />
        <Musafir x={1560} y={G + 30} flip look={LOOKS.raahgir} light="l" pose={cp} holdF={give > 0.6 ? sack(cp, LOOKS.raahgir) : undefined} />
      </Bazaar>
    );
  }
  if (l < 150) {
    // medium: the buyer lifts the sack, bows a thank-you; the scale swings
    const cam: Cam = { x: 1330 + (l - 100) * 1.2, y: PT - 260, zoom: 1.35 };
    const bow = kf(l, [[110, 0], [126, 1], [140, 0.3]], easeBack);
    const cp = pose(f, { armF: [60, 30], grip: true, lean: bow * 18, headTilt: bow * 14, brow: 0.4, mouth: "smile" }, 5);
    return (
      <Bazaar cam={cam} f={f} tip={Math.sin(t * 2) * 0.4}>
        <Tajir f={f} p={{ armF: [mix(70, 30, kf(l, [[100, 0], [120, 1]])), 30], brow: 0.5, mouth: "smile", headTilt: 6 }} />
        <Musafir x={1560} y={G + 30} flip look={LOOKS.raahgir} light="l" pose={cp} holdF={sack(cp, LOOKS.raahgir)} />
      </Bazaar>
    );
  }
  if (l < 210) {
    // beat (line 2): the ledger, his finger runs down the names; a page turns
    const flip = kf(l, [[176, 0], [194, 1]]);
    const row = Math.min(4.6, Math.max(0, (l - 150) / 6));
    return (
      <Desk f={f} z={kf(l, [[150, 1.08], [210, 1.0]])} rot={3}>
        <Ledger x={LX} y={LY} s={LS} strikes={[1, 0, 1, 0, 0, 0]} oldStruck seed={l < 185 ? 1 : 5} flip={flip} />
        {l < 176 && <HandReach from={[VW + 220, VH * 0.8]} to={ledgerTip(LX, LY, LS, Math.floor(row), 0.95)} k={kf(l, [[150, 0.4], [158, 1]])} sleeve={TAJIR.robe} skin={TAJIR.skin} mode="point" s={0.9} />}
      </Desk>
    );
  }
  // the two servants walk out into the bazaar with the ledger; whip into the lane
  const x = kf(l, [[210, 700], [300, 1500]], lin);
  const cam: Cam = { x: x + 100, y: G - 360, zoom: 1.3 };
  const p1 = pose(f, { walk: 1, step: x / 34, grip: true, armF: [20, 30], look: 0.1 }, 7);
  const p2 = pose(f, { walk: 1, step: x / 34 + 1.4, look: 0.3 }, 8);
  return (
    <>
      <Bazaar cam={cam} f={f}>
        <Musafir x={x} y={G + 40} look={NAUKAR} light="l" pose={p1} holdF={book(p1, NAUKAR)} />
        <Musafir x={x - 230} y={G + 60} look={BADA} light="l" pose={p2} />
      </Bazaar>
      <WhipFx k={kf(l, [[282, 0], [300, 0.9]], lin)} t={t} w={VW} h={VH} />
    </>
  );
};

// ------------------------------------------------------------------ scene 3: the poor man's house
const Scene3: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const l = f - S3;
  if (l < 90) {
    // night lane: the servants reach a door and knock; it opens
    const x = kf(l, [[0, 300], [52, 960]], Easing.out(Easing.quad));
    const walking = l < 52;
    const knock = l > 56 && l < 74 ? Math.max(0, Math.sin((l - 56) * 0.9)) : 0;
    const sh = shake(l, 60, 3, 5);
    const cam: Cam = { x: mix(700, 1020, kf(l, [[0, 0], [90, 1]])) + sh.x, y: G - 380 + sh.y, zoom: kf(l, [[0, 1.2], [90, 1.45]]) };
    const p1 = pose(f, { walk: walking ? 1 : 0, step: x / 34, grip: true, armF: walking ? [20, 30] : [10, 40], look: 0.2 }, 7);
    const p2 = pose(f, { walk: walking ? 1 : 0, step: x / 34 + 1.4, armF: walking ? [8, 10] : [60 + knock * 25, 60 - knock * 30], look: 0.3 }, 8);
    return (
      <Gali cam={cam} f={f} door={kf(l, [[72, 0], [88, 0.8]])}>
        <Musafir x={x - 200} y={G + 30} look={NAUKAR} light="r" pose={p1} holdF={book(p1, NAUKAR)} />
        <Musafir x={x} y={G + 20} look={BADA} light="r" pose={p2} />
      </Gali>
    );
  }
  if (l < 170) {
    // beat (line 2): inside, from the dark room: the poor man by the open door, two children on the mat
    const k = kf(l, [[90, 0], [170, 1]], lin);
    const cam: Cam = { x: mix(640, 700, k), y: G - 400, zoom: mix(1.3, 1.42, k) };
    const turn = kf(l, [[120, 0], [136, 1]]);
    return (
      <Room cam={cam} f={f} door={0.85}>
        <Musafir x={160} y={G + 10} look={BADA} light="r" pose={pose(f, { armF: [20, 30], look: 0.4 }, 8)} />
        <Musafir x={520} y={G + 20} flip={turn < 0.5} look={GAREEB} light="r" pose={pose(f, { headTilt: 10, brow: -0.7, mouth: "sad", armF: [mix(20, 45, turn), 50], lean: 4 }, 3)} />
        <Musafir x={940} y={G + 40} flip scale={0.6} look={LOOKS.bachcha} light="r" pose={pose(f, { kneel: 1, look: -0.6, brow: -0.4, headTilt: -6 }, 11)} />
        <Musafir x={1090} y={G + 46} flip scale={0.55} look={LOOKS.bachchi} light="r" pose={pose(f, { kneel: 1, look: -0.5, brow: -0.5, armF: [50, 80] }, 12)} />
      </Room>
    );
  }
  if (l < 200) {
    // insert (1 s): the cold stove, no fire, no bread
    const cam: Cam = { x: 1580, y: G - 160, zoom: kf(l, [[170, 2.0], [200, 2.2]]) };
    return <Room cam={cam} f={f} door={0.85} fire={0} />;
  }
  if (l < 300) {
    // the poor man: nothing to give (front close-up); the servant's open ledger blurred in the foreground
    return (
      <Close
        f={f}
        a={S3 + 200}
        b={S3 + 300}
        bg={roomBg(f)}
        look={GAREEB}
        p={fp(f, { lookY: kf(l, [[200, -0.2], [240, 0.6]]), lookX: -0.2, brow: -0.8, mouth: "sad", tilt: Math.sin(l * 0.12) * 4, turn: -0.3 }, 3)}
        push={l < 250 ? [1.9, 1.98] : [2.25, 2.4]}
        y={l < 250 ? 1540 : 1760}
        x={VW * 0.56}
        light="r"
        tint="#c8d0ec"
        fg={
          <g filter="url(#blur4)">
            <Ledger x={140} y={VH - 260} s={0.75} strikes={[1, 0, 0]} seed={7} />
          </g>
        }
      />
    );
  }
  // beat (line 3): the servants walk back through the bazaar, empty-handed, heads down
  const x = kf(l, [[300, 1700], [390, 900]], lin);
  const cam: Cam = { x: x - 60, y: G - 380, zoom: 1.32 };
  const p1 = pose(f, { walk: 0.8, step: x / 34, grip: true, armF: [10, 20], headTilt: 14, brow: -0.5 }, 7);
  const p2 = pose(f, { walk: 0.8, step: x / 34 + 1.4, armF: [40, 60], headTilt: 12, brow: -0.6, mouth: "sad" }, 8);
  return (
    <Bazaar cam={cam} f={f}>
      <Musafir x={x} y={G + 40} flip look={BADA} light="l" pose={p2} />
      <Musafir x={x + 220} y={G + 60} flip look={NAUKAR} light="l" pose={p1} holdF={book(p1, NAUKAR)} />
    </Bazaar>
  );
};

// ------------------------------------------------------------------ scene 4: "Isse maaf kar do"
const Scene4: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const l = f - S4;
  if (l < 100) {
    // over the servant's shoulder: the merchant listens, nods slowly
    const k = kf(l, [[0, 0], [100, 1]], lin);
    const cam: Cam = { x: mix(SX - 160, SX - 100, k), y: PT - 300, zoom: mix(1.4, 1.5, k) };
    const nod = Math.max(0, Math.sin(l * 0.11)) * 8;
    if (l >= 55) {
      const cam2: Cam = { x: kf(l, [[55, SX - 330], [100, SX - 290]], lin), y: PT - 230, zoom: 1.22 };
      return (
        <Bazaar cam={cam2} f={f}>
          <Tajir f={f} flip x={SX - 60} p={{ headTilt: nod + 4, brow: mix(-0.3, 0.3, k), look: -0.2, armF: [20, 60] }} />
          <Musafir x={SX - 520} y={G + 30} look={BADA} light="l" pose={pose(f, { armF: [40 + Math.sin(l * 0.3) * 15, 50], talk: talk(f, l < 90 ? 1 : 0), brow: -0.4, look: 0.3 }, 8)} />
          <Musafir x={SX - 720} y={G + 44} look={NAUKAR} light="l" pose={pose(f, { grip: true, armF: [10, 20], headTilt: 10, brow: -0.5 }, 7)} />
        </Bazaar>
      );
    }
    return (
      <Bazaar
        cam={cam}
        f={f}
        front={
          <g filter="url(#blur3)">
            <Musafir x={SX - 300} y={G + 40} back scale={1.6} look={BADA} light="l" pose={pose(f, { armF: [20, 40], headTilt: 6 }, 8)} />
          </g>
        }
      >
        <Tajir f={f} flip x={SX - 60} p={{ headTilt: nod + 4, brow: mix(-0.5, 0.2, k), mouth: "neutral", look: -0.2, armF: [20, 60] }} />
      </Bazaar>
    );
  }
  if (l < 175) {
    // beat (line 2): his words, front close-up, warm lamplight; a small open-hand gesture
    return (
      <Close
        f={f}
        a={S4 + 100}
        b={S4 + 175}
        bg={shopBg(f)}
        look={TAJIR}
        p={fp(f, { lookX: 0.35, brow: 0.5, mouth: "smile", talk: talk(f, l < 165 ? 1 : 0), turn: 0.35, tilt: 2 }, 2)}
        push={[1.95, 2.15]}
        light="l"
      />
    );
  }
  if (l < 215) {
    // insert: the quill strikes the poor man's name
    const k = kf(l, [[180, 0], [206, 1]], Easing.inOut(Easing.quad));
    return (
      <Desk f={f} z={kf(l, [[175, 1.15], [215, 1.25]])} rot={-3}>
        <Ledger x={LX} y={LY} s={LS} strikes={[1, 0, 1, k]} oldStruck seed={5} />
        <WritingHand tip={ledgerTip(LX, LY, LS, 3, k)} lift={k <= 0 ? kf(l, [[175, 0.6], [180, 0]]) : 0} t={t} />
      </Desk>
    );
  }
  // the poor man hears it at his door: tears, a breath of relief
  return (
    <>
      <Close
        f={f}
        a={S4 + 215}
        b={S5}
        bg={roomBg(f)}
        look={GAREEB}
        p={fp(f, { lookY: -0.3, lookX: 0.2, brow: 0.6, wide: kf(l, [[215, 0.6], [240, 0.1]]), mouth: l > 232 ? "smile" : "open", turn: 0.25, tilt: -4 }, 3)}
        push={[2.0, 2.12]}
        light="r"
        tint="#ffe2c0"
        tear={kf(l, [[222, 0], [250, 1]])}
      />
      <LightLeak k={kf(l, [[225, 0], [270, 0.5]])} t={t} w={VW} h={VH} />
    </>
  );
};

// ------------------------------------------------------------------ scene 5: it became his habit
const Scene5: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const l = f - S5;
  if (l < 80) {
    // page after page, name after name struck through (montage)
    const i = Math.floor(l / 16);
    const lk = (l % 16) / 16;
    const strikes = [0, 1, 2, 3, 4, 5].map((r) => (r < 2 + i ? 1 : r === 2 + i ? Math.min(1, lk * 1.6) : 0));
    return (
      <Desk f={f} z={1.05 + l * 0.001} rot={-2 + l * 0.05}>
        <Ledger x={LX} y={LY} s={LS} strikes={strikes} oldStruck seed={9 + i} flip={kf(lk, [[0.75, 0], [1, 1]], lin)} />
        <WritingHand tip={ledgerTip(LX, LY, LS, Math.min(5, 2 + i), Math.min(1, lk * 1.6))} t={t} />
      </Desk>
    );
  }
  if (l < 180) {
    // beat (line 2), daytime: a well-off customer asks for time; the merchant raises a calm palm: "later is fine"
    const k = kf(l, [[80, 0], [180, 1]], lin);
    const cam: Cam = { x: mix(SX + 140, SX + 220, k), y: PT - 240, zoom: 1.3 };
    const palm = kf(l, [[100, 0], [114, 1]], easeBack);
    const bow = kf(l, [[124, 0], [140, 1], [170, 0.6]]);
    return (
      <Bazaar cam={cam} f={f} time={0.2} lit={0}>
        <Tajir f={f} p={{ armF: [mix(30, 95, palm), mix(50, 10, palm)], brow: 0.5, mouth: "smile", headTilt: -4 }} />
        <Musafir x={1500} y={G + 30} flip look={LOOKS.malik} light="l" pose={pose(f, { armF: [mix(40, 70, 1 - bow), 70], armB: [bow * 60, 80], lean: bow * 14, headTilt: bow * 10, brow: mix(-0.3, 0.5, bow), mouth: bow > 0.5 ? "smile" : "neutral" }, 13)} />
      </Bazaar>
    );
  }
  if (l < 225) {
    // sunset: a poor mother with her child shows empty hands; the merchant shakes his head gently
    const cam: Cam = { x: kf(l, [[180, SX + 170], [225, SX + 230]], lin), y: PT - 220, zoom: kf(l, [[180, 1.42], [225, 1.5]], lin) };
    const shakeHead = Math.sin((l - 180) * 0.35) * kf(l, [[196, 0], [204, 1], [220, 0]]) * 8;
    return (
      <Bazaar cam={cam} f={f} time={1} lit={0.4}>
        <Tajir f={f} p={{ headTilt: shakeHead, brow: 0.4, mouth: "smile", armF: [40, 40] }} />
        <Musafir x={1420} y={G + 30} flip look={LOOKS.maa} light="l" pose={pose(f, { armF: [70, 10], armB: [60, 20], brow: -0.7, mouth: "sad", headTilt: 8 }, 14)} />
        <Musafir x={1620} y={G + 40} flip scale={0.58} look={LOOKS.bachcha} light="l" pose={pose(f, { armF: [30, 40], look: -0.4, brow: -0.3 }, 15)} />
      </Bazaar>
    );
  }
  if (l < 250) {
    // insert: struck
    const k = kf(l, [[226, 0], [246, 1]]);
    return (
      <Desk f={f} z={kf(l, [[225, 1.15], [250, 1.26]], lin)} rot={2}>
        <Ledger x={LX} y={LY} s={LS} strikes={[1, 1, 1, 1, k]} oldStruck seed={15} />
        <WritingHand tip={ledgerTip(LX, LY, LS, 4, k)} t={t} />
      </Desk>
    );
  }
  // her thankful dua (front close-up), warm sunset
  return (
    <>
      <Close f={f} a={S5 + 250} b={S6} bg={shopBg(f, 1, SX + 200, PT - 300, 1.5, 0.4)} look={LOOKS.maa} p={fp(f, { lookY: -0.5, brow: 0.6, mouth: "smile", hands: "dua", handsUp: kf(l, [[250, 0.2], [266, 1]], easeBack), turn: -0.2 }, 14)} push={[1.9, 2.0]} light="l" />
      <LightLeak k={kf(l, [[255, 0], [290, 0.45]])} t={t} w={VW} h={VH} />
    </>
  );
};

// ------------------------------------------------------------------ scene 6: the shop goes dark
const Scene6: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const l = f - S6;
  const k = kf(l, [[0, 0], [150, 1]], lin);
  const out = kf(l, [[46, 0], [62, 1]]);
  const lit = (1 - out) * (0.8 + Math.sin(t * 23) * 0.2 * kf(l, [[20, 0], [46, 1]]));
  const shut = kf(l, [[72, 0], [128, 1]], Easing.in(Easing.quad));
  const cam: Cam =
    l < 70
      ? { x: kf(l, [[0, SX - 420], [70, SX - 400]], lin), y: PT - 700, zoom: kf(l, [[0, 2.0], [70, 2.15]], lin) }
      : { x: SX - 120, y: kf(l, [[70, PT - 330], [150, PT - 420]], lin), zoom: kf(l, [[70, 1.2], [150, 0.92]], lin) };
  return (
    <>
      <Bazaar cam={cam} f={f} lit={lit} shut={shut} people={false}>
        <DryLeaf x={mix(1900, -300, k)} y={G - 30 - Math.abs(Math.sin(l * 0.18)) * 90} rot={-l * 8} s={1.2} tone={1} />
      </Bazaar>
      <rect x={0} y={0} width={VW} height={VH} fill="#101a44" opacity={0.15 + 0.35 * out} style={{ mixBlendMode: "multiply" }} />
    </>
  );
};

// ------------------------------------------------------------------ scene 7: the question (nothing shown but the ledger)
const DarkLedger: React.FC<{ f: number; l: number; z: number; glow?: number; rays?: number; rot?: number }> = ({ f, l, z, glow = 0, rays = 0, rot = 0 }) => {
  const t = f / 30;
  return (
    <>
      <Desk f={f} z={z} rot={rot + 1 - l * 0.004} cold={1 - rays * 0.7} gold={rays}>
        <Ledger x={LX} y={LY} s={LS * 0.92} closed glow={glow} />
      </Desk>
      <g style={{ mixBlendMode: "screen" }}>
        <DustMotes t={t} x={0} y={0} w={VW} h={VH} n={26} o={0.35 + rays * 0.3} />
      </g>
      {rays > 0.01 && (
        <g opacity={rays}>
          <LightRays x={VW * 0.5} y={-260} t={t} o={0.2} />
          <HealGlow x={LX} y={LY} k={glow * 0.55} t={t} r={360} color="#ffe6a0" />
          {[0, 1, 2, 3, 4].map((i) => (
            <Sparkle key={i} x={LX - 260 + i * 130} y={LY - 200 + Math.sin(t * 2 + i) * 60} s={0.6 + 0.3 * Math.sin(t * 3 + i)} a={(t * 40 + i * 30) % 360} />
          ))}
        </g>
      )}
    </>
  );
};

const Scene7: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const l = f - S7;
  if (l < 150) {
    // "Farishton ne usse poocha…": only the closed ledger in the dark, moonlight through the shutter planks
    return l < 75 ? <DarkLedger f={f} l={l} z={kf(l, [[0, 1.0], [75, 1.1]], lin)} /> : <DarkLedger f={f} l={l} z={kf(l, [[75, 1.8], [150, 1.95]], lin)} rot={-10} />;
  }
  if (l < 240) {
    // beat (line 2): his answer is his life; memory 1: telling his servants
    const k = kf(l, [[150, 1], [160, 0.6]]);
    return (
      <>
        <Mem f={f} k={k}>
          <Close f={f} a={S7 + 150} b={S7 + 240} bg={shopBg(f, 2, SX - 300)} look={TAJIR} p={fp(f, { lookX: 0.5, brow: 0.4, mouth: "smile", talk: talk(f), turn: 0.4 }, 2)} push={[1.9, 2.02]} />
        </Mem>
        <RewindFx k={kf(l, [[150, 0.9], [160, 0]], lin)} t={t} w={VW} h={VH} />
      </>
    );
  }
  if (l < 310) {
    // memory 2: the well-off man given time
    const cam: Cam = { x: SX + 260, y: PT - 240, zoom: 1.4 + (l - 240) * 0.001 };
    return (
      <Mem f={f} k={kf(l, [[240, 1], [250, 0.6]])}>
        <Bazaar cam={cam} f={f} time={0.2} lit={0}>
          <Tajir f={f} p={{ armF: [95, 10], brow: 0.5, mouth: "smile" }} />
          <Musafir x={1500} y={G + 30} flip look={LOOKS.malik} light="l" pose={pose(f, { armF: [30, 70], armB: [60, 80], lean: 12, headTilt: 10, brow: 0.5, mouth: "smile" }, 13)} />
        </Bazaar>
      </Mem>
    );
  }
  // memory 3: at the poor man's door the servant shows the struck name; he holds his children
  const cam3: Cam = { x: kf(l, [[310, 420], [390, 480]], lin), y: G - 400, zoom: 1.45 };
  const p3 = pose(f, { grip: true, armF: [75, 10], look: 0.3, brow: 0.4, mouth: "smile" }, 8);
  return (
    <Mem f={f} k={kf(l, [[310, 1], [320, 0.6]])}>
      <Room cam={cam3} f={f} door={0.85}>
        <Musafir x={190} y={G + 10} look={BADA} light="r" pose={p3} holdF={book(p3, BADA)} />
        <Musafir x={520} y={G + 20} flip look={GAREEB} light="r" pose={pose(f, { armF: [70, 100], armB: [60, 90], headTilt: -6, brow: 0.7, mouth: "smile", lean: -4 }, 3)} />
        <Musafir x={700} y={G + 40} flip scale={0.6} look={LOOKS.bachcha} light="r" pose={pose(f, { look: -0.5, brow: 0.5, mouth: "smile", armF: [60, 40] }, 11)} />
      </Room>
    </Mem>
  );
};

// ------------------------------------------------------------------ scene 8: "Isse maaf kar do" + the replay
const Scene8: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const l = f - S8;
  if (l < 120) {
    // golden light breaks into the dark shop and fills the closed ledger (no figure, no hand)
    const rays = kf(l, [[10, 0], [80, 1]]);
    return (
      <>
        <DarkLedger f={f} l={150 + l} z={l < 60 ? kf(l, [[0, 1.1], [60, 1.2]], lin) : kf(l, [[60, 1.7], [120, 1.85]], lin)} rot={l < 60 ? 0 : 8} glow={kf(l, [[50, 0], [100, 1]])} rays={rays} />
        <FlashFx k={kf(l, [[84, 0], [88, 0.6], [104, 0]], lin)} w={VW} h={VH} color="#fff2c8" />
      </>
    );
  }
  if (l < 230) {
    // beat (line 2) "Socho…": the hook shot again, in full and slow, his own words, his own strike
    const sl = slowmo(l, 120, 230, 0.6);
    const strike = kf(sl, [[150, 0], [184, 1]], Easing.inOut(Easing.quad));
    const lift = kf(sl, [[120, 0.8], [148, 0]]);
    const back = kf(l, [[120, 0.7], [140, 0.4]]);
    return (
      <>
        <Mem f={f} k={back}>
          <QuillShot f={f} l={sl} strike={strike} lift={lift} z={kf(l, [[120, 1.14], [230, 1.3]])} gold={kf(sl, [[160, 0], [186, 1]])} />
        </Mem>
        <FlashFx k={kf(l, [[120, 0.8], [128, 0]], lin)} w={VW} h={VH} color="#fff2c8" />
      </>
    );
  }
  // dawn over the closed shop; crane up into warm light
  const k = kf(l, [[230, 0], [330, 1]], ease);
  const cam: Cam = { x: SX - 100, y: mix(PT - 420, G - 1250, k), zoom: mix(1.0, 0.7, k) };
  return (
    <>
      <Bazaar cam={cam} f={f} time={3} lit={0} shut={1} people={false}>
        <PerchedBird x={SX + 520} y={PT - 1010} t={t} s={1.1} fly={kf(l, [[290, 0], [320, 1]])} />
      </Bazaar>
      <LightRays x={VW * 0.75} y={-200} t={t} o={0.16} />
      <LightLeak k={kf(l, [[230, 0.45], [330, 0.22]])} t={t} w={VW} h={VH} />
    </>
  );
};

// ------------------------------------------------------------------ scene 9: morning, the question to the viewer
const Scene9: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const l = f - S9;
  if (l < 170) {
    // morning in the lane: the family at their door, children play, smoke from the stove
    const k = kf(l, [[0, 0], [85, 1]], lin);
    const cam: Cam = l < 85 ? { x: mix(950, 1100, k), y: G - 420, zoom: mix(1.15, 1.25, k) } : { x: kf(l, [[85, 1040], [170, 1000]], lin), y: G - 330, zoom: kf(l, [[85, 1.75], [170, 1.85]], lin) };
    const run = (i: number) => 1300 + Math.sin(t * 1.6 + i * 2) * 260;
    return (
      <>
        <Gali cam={cam} f={f} time={3} door={0.85}>
          <Chulha x={1500} y={G - 20} t={t} s={0.6} fire={1} roti />
          <Musafir x={1000} y={G + 10} look={GAREEB} light="r" pose={pose(f, { brow: 0.6, mouth: "smile", armF: [30, 40], look: 0.4, headTilt: -4 }, 3)} />
          {[0, 1].map((i) => (
            <Musafir key={i} x={run(i)} y={G + 50 + i * 10} flip={Math.cos(t * 1.6 + i * 2) < 0} scale={i ? 0.55 : 0.6} look={i ? LOOKS.bachchi : LOOKS.bachcha} light="r" pose={pose(f, { walk: 1, step: t * 9 + i, mouth: "smile", brow: 0.6, armF: [40, 30] }, 11 + i)} />
          ))}
          <Birds t={t} x={300} y={500} n={5} />
        </Gali>
        <LightLeak k={0.2} t={t} w={VW} h={VH} />
      </>
    );
  }
  // beat (line 2): wide crane up over the waking bazaar; end card
  const k = kf(l, [[170, 0], [330, 1]], ease);
  const cam: Cam = { x: mix(SX + 100, SX, k), y: mix(G - 600, G - 900, k), zoom: mix(0.95, 0.62, k) };
  return (
    <>
      <Bazaar cam={cam} f={f} time={3} lit={0} shut={kf(l, [[170, 1], [230, 1]])}>
        <Birds t={t} x={200} y={300} n={6} />
      </Bazaar>
      <LightRays x={VW * 0.7} y={-200} t={t} o={0.16} />
      <LightLeak k={0.22} t={t} w={VW} h={VH} />
      <rect x={0} y={0} width={VW} height={VH} fill="#1a1030" opacity={kf(l, [[190, 0], [215, 0.35]])} />
    </>
  );
};

// ------------------------------------------------------------------ sounds
type Cue = FilmVisuals["sfx"][number];
const s = (file: string, at: number, volume = 0.8, until?: number): Cue => ({ file: `sfx/${file}`, at, volume, until });
const SFX: FilmVisuals["sfx"] = [
  // 1 hook
  s("pad.wav", S1, 0.25, S1 + 120),
  s("quill.wav", S1 + 30, 0.18, S1 + 55),
  s("whoosh.wav", S1 + 54, 0.3),
  s("desert-wind.mp3", S1 + 56, 0.3, S1 + 120),
  s("heartbeat.wav", S1 + 120, 0.35, S1 + 175),
  // 2 the merchant
  s("bazaar.wav", S2, 0.32, S2 + 150),
  s("tak.wav", S2 + 68, 0.35),
  s("bazaar.wav", S2 + 210, 0.3, S3),
  s("page-turn.wav", S2 + 175, 0.6),
  ...[214, 228, 242, 256, 270].map((d) => s("steps-mud.wav", S2 + d, 0.2, S2 + d + 6)),
  s("whoosh.wav", S2 + 284, 0.35),
  // 3 the poor house
  ...[4, 17, 30, 43].map((d) => s("steps-mud.wav", S3 + d, 0.22, S3 + d + 6)),
  s("knock.wav", S3 + 58, 0.42),
  s("door.wav", S3 + 72, 0.45),
  s("heartbeat.wav", S3 + 205, 0.4, S3 + 300),
  s("bazaar.wav", S3 + 300, 0.25, S4 + 100),
  ...[306, 320, 334, 348, 362].map((d) => s("steps-mud.wav", S3 + d, 0.18, S3 + d + 6)),
  // 4 the words
  s("pad.wav", S4 + 100, 0.22, S4 + 175),
  s("quill.wav", S4 + 178, 0.5, S4 + 212),
  s("chime.wav", S4 + 216, 0.35),
  s("pad.wav", S4 + 216, 0.25, S5),
  // 5 habit
  ...[12, 28, 44, 60, 76].map((d) => s("page-turn.wav", S5 + d, 0.45)),
  s("quill.wav", S5 + 2, 0.3, S5 + 78),
  s("bazaar.wav", S5 + 80, 0.25, S5 + 225),
  s("birds.wav", S5 + 80, 0.22, S5 + 180),
  s("quill.wav", S5 + 226, 0.45, S5 + 250),
  s("shimmer.wav", S5 + 256, 0.3),
  // 6 the shop goes dark
  s("desert-wind.mp3", S6, 0.35, S6 + 150),
  s("whoosh.wav", S6 + 48, 0.22),
  s("scrape.wav", S6 + 74, 0.3, S6 + 128),
  s("latch.wav", S6 + 126, 0.5),
  // 7 the question
  s("pad.wav", S7, 0.2, S7 + 150),
  s("heartbeat.wav", S7 + 20, 0.42, S7 + 140),
  s("rewind.wav", S7 + 146, 0.35),
  s("shimmer.wav", S7 + 242, 0.22),
  s("shimmer.wav", S7 + 312, 0.22),
  // 8 the forgiveness + replay
  s("pad.wav", S8, 0.3, S8 + 230),
  s("shimmer.wav", S8 + 40, 0.4),
  s("chime.wav", S8 + 86, 0.45),
  s("slowmo.wav", S8 + 120, 0.35),
  s("quill.wav", S8 + 150, 0.45, S8 + 220),
  s("birds.wav", S8 + 232, 0.3, S9),
  // 9 morning
  s("children-play.wav", S9, 0.25, S9 + 170),
  s("pigeon.wav", S9 + 40, 0.3),
  s("birds.wav", S9 + 170, 0.28, END),
  s("chime.wav", S9 + 206, 0.4),
];

// ------------------------------------------------------------------ overlays: hook, end card
const fade = (f: number, a: number, b: number, c: number, d: number) => interpolate(f, [a, b, c, d], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
const up = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const big = { fontFamily: "'DejaVu Sans', Inter, sans-serif", fontWeight: 900, WebkitTextStroke: "10px #141a3a", paintOrder: "stroke fill", textAlign: "center" as const };
  const hook = fade(f, S1 + 2, S1 + 8, S1 + 104, S1 + 114);
  const pop = interpolate(f, [S1 + 2, S1 + 10], [0.6, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeBack });
  const end1 = up(f, S9 + 206, S9 + 220);
  const end2 = up(f, S9 + 232, S9 + 244);
  return (
    <>
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 220, opacity: hook }}>
        <div style={{ ...big, fontSize: 98, color: "#ffd27a", transform: `scale(${pop}) rotate(-3deg)`, lineHeight: 1.08, padding: "0 40px" }}>
          {tr(lang, { ur: "SIRF EK NEKI…?", en: "ONLY ONE GOOD DEED…?" })}
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 260 }}>
        <div style={{ ...big, fontSize: 92, color: "#fff1c9", whiteSpace: "nowrap", opacity: end1, lineHeight: 1.12, padding: "0 60px", transform: `scale(${0.9 + 0.1 * end1})` }}>
          {tr(lang, { ur: "Isse Maaf Kar Do", en: "Forgive Him" })}
        </div>
        <div style={{ fontFamily: "'DejaVu Sans', sans-serif", fontWeight: 700, fontSize: 38, color: "#ffe6b0", opacity: end2, marginTop: 26, textShadow: "0 2px 8px #000" }}>Sahih al-Bukhari 2078 · 2077</div>
      </AbsoluteFill>
    </>
  );
};

export const qarzMaafTajirVisuals: FilmVisuals = {
  scenes: {
    "s1-hook": { nominal: [S1, S2], render: (f) => <Scene1 f={f} />, beats: [null, S1 + 120] },
    "s2-tajir": { nominal: [S2, S3], render: (f) => <Scene2 f={f} />, beats: [null, S2 + 150] },
    "s3-gareeb-ghar": { nominal: [S3, S4], render: (f) => <Scene3 f={f} />, beats: [null, S3 + 90, S3 + 300] },
    "s4-maaf-kar-do": { nominal: [S4, S5], render: (f) => <Scene4 f={f} />, beats: [null, S4 + 100] },
    "s5-aadat": { nominal: [S5, S6], render: (f) => <Scene5 f={f} />, beats: [null, S5 + 80] },
    "s6-maut": { nominal: [S6, S7], render: (f) => <Scene6 f={f} /> },
    "s7-sawaal": { nominal: [S7, S8], render: (f) => <Scene7 f={f} />, beats: [null, S7 + 150] },
    "s8-hukm": { nominal: [S8, S9], render: (f) => <Scene8 f={f} />, beats: [null, S8 + 120] },
    "s9-ant": { nominal: [S9, END], render: (f) => <Scene9 f={f} />, beats: [null, S9 + 170] },
  },
  ambience: { file: "sfx/crickets.wav", volume: 0.08 },
  sfx: SFX,
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
};
