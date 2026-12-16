// Langda Parinda (langda-parinda, Short 9:16, hybrid 3D): Shaqiq Balkhi sees a bird with broken wings fed by another
// bird, shuts his shop to sit in the masjid and wait for rizq; his friend Ibrahim bin Adham asks him why he chose to be
// the crippled bird and not the one that feeds; Shaqiq kisses his hand and opens the shop again, to feed others.
// Source: Tazkirat al-Awliya (a well-known waqia, not a Hadith); in harmony with Tirmidhi 2344 and Bukhari 1429
// (films/langda-parinda/script.md).
// Look (new, LOOKS-LOG): Parinda3D: a Balkh merchant's store-room at ROSE-VIOLET PRE-DAWN (silk bolts, ledger, coins,
// a lamp burned low), a grey-ochre stony steppe with caravanserai ruins under hard SILVER-BLUE late morning (the two
// sparrows close up), and the Balkh masjid courtyard in a GOLD MORNING (blue-tiled iwan, turquoise dome, his shop in
// the arcade with a shutter that comes down and goes up again, pigeons).
// Faces: the owner asked on 2026-12-16 ("Aesa karo dono ko dikha do") to show BOTH Shaqiq's and Ibrahim bin Adham's
// faces in this film, which overrides the back-only rule for famous auliya for THIS film only. Faces stay stylised
// look-pool puppets, never realistic.
// Nominal frames = the Urdu voice (LangdaParindaClock.ts).

import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import {
  tr,
  type FilmVisuals,
  type SceneCtx,
  type SceneVisual,
} from "../film/types";
import {
  CameraRig,
  moveShot,
  PostFX,
  Blob,
  World3D,
  type Shot,
  type V3,
} from "../../three-d/library/World3D";
import {
  Chowk,
  CHOWK,
  Kothri,
  KOTHRI,
  Sparrow3D,
  type SparrowPose,
  Veerana,
  VEERANA,
  veeranaBird,
} from "../../three-d/library/Parinda3D";
import { Puppets3D, type Puppet3DActor } from "../library/Puppet3D";
import { foreAngle, type MusafirPose } from "../Musafir";
import { poolLook, poolScale } from "../library/LookPool";
import { VH, VW } from "../kit";
import { L, R } from "./LangdaParindaClock";

// ------------------------------------------------------------------ clock
const F0 = L["fikr#0"],
  F1 = L["fikr#1"];
const V0 = L["veerana#0"],
  V1 = L["veerana#1"],
  V2 = L["veerana#2"],
  V3_ = L["veerana#3"];
const M0 = L["masjid#0"],
  M1 = L["masjid#1"],
  M2 = L["masjid#2"];
const D0 = L["dukaan#0"],
  D1 = L["dukaan#1"];
const SEES = V0 + 74; // he kneels by the stone and sees the bird
const FLY_IN = V2 + 22; // the second bird comes into the picture
const LAND = V2 + 66;
const GIVE = V2 + 96; // the seed goes into the crippled bird's beak
const FLY_OFF = V2 + 120;
const RISE = V3_ + 10; // he gets up
const SHUT0 = M0 + 8;
const SHUT1 = M0 + 42;
const SIT = M0 + 52; // dissolve: sitting in the iwan
const IB_IN = M1; // Ibrahim walks in
const IB_STOP = M1 + 66;
const GLIMPSE0 = M2 + 60; // "Khilane wala kyun nahi?": a glimpse of the feeding bird
const GLIMPSE1 = M2 + 92;
const KISS = D0 + 18;
const OPEN0 = D0 + 84; // the shutter goes up again
const OPEN1 = D0 + 110;
const GRAIN = D1 + 4;
const END_TXT = D1 + 54;
const cl = (v: number) => Math.max(0, Math.min(1, v));
const ck = (f: number, a: number, b: number) =>
  cl((f - a) / Math.max(1, b - a));
const io = (k: number) =>
  k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
const ik = (f: number, a: number, b: number) => io(ck(f, a, b));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const mix3 = (a: V3, b: V3, k: number): V3 => [
  lerp(a[0], b[0], k),
  lerp(a[1], b[1], k),
  lerp(a[2], b[2], k),
];
const sh = (pos: V3, at: V3, fov = 40, roll = 0): Shot => ({
  pos,
  at,
  fov,
  roll,
});
type Place = "kothri" | "veerana" | "chowk";
const placeAt = (f: number): Place =>
  f < R.fikr[1]
    ? "kothri"
    : f < R.veerana[1]
      ? "veerana"
      : f >= GLIMPSE0 && f < GLIMPSE1
        ? "veerana"
        : "chowk";
const talkAt = (f: number, a: number, b: number) =>
  f >= a && f < b ? 0.12 + 0.14 * Math.abs(Math.sin(f / 2.5)) : 0;

// ------------------------------------------------------------------ people (Look pool, films/look-pool-log.json)
// Shaqiq: a rich Balkh merchant in his late thirties (ameer, younger and lighter); Ibrahim: plain wool, full beard.
const SHAQIQ = {
  ...poolLook("ameer", 8604, 1),
  age: 0.3,
  build: 1.04,
  beardStyle: "short" as const,
  beardLength: 0.75,
  moustache: "full" as const,
};
const IBRAHIM = {
  ...poolLook("kisan", 8601, 0),
  headwear: "turban" as const,
  turban: "#ece4d2",
  turbanShade: "#d0c6ae",
  robe: "#8a7656",
  robeShade: "#6e5c40",
  sash: "#4a3a2a",
  beardLength: 1,
  beardStyle: "full" as const,
  moustache: "full" as const,
  beard: "#2a1e16",
};
const NANI = poolLook("nani", 8603, 0);
const LADKA = poolLook("ladka", 8602, 0);
const HS = 1.82 * poolScale("ameer");
const HI = 1.86 * poolScale("kisan");
const base = (f: number): Partial<MusafirPose> => ({
  time: f / 30,
  step: 0,
  walk: 0,
});
type Act = Puppet3DActor;
const act = (
  key: string,
  f: number,
  at: V3,
  face: V3,
  h: number,
  look: Act["look"],
  p: Partial<MusafirPose>,
  holdF?: React.ReactNode,
): Act => ({
  key,
  at,
  face,
  h,
  look,
  pose: { ...base(f), ...p } as MusafirPose,
  holdF,
});

/** a round naan in the front hand */
const naan = (p: Partial<MusafirPose>, look: Act["look"]) => (
  <g
    transform={`rotate(${-foreAngle({ ...(p as MusafirPose), armF: p.armF ?? [8, 10] }, "F", look as never)})`}
  >
    <ellipse
      cx={0}
      cy={20}
      rx={30}
      ry={22}
      fill="#d89a52"
      stroke="#5a3a1e"
      strokeWidth={5}
    />
    <ellipse cx={-6} cy={16} rx={14} ry={8} fill="#eab870" />
  </g>
);

// Shaqiq in the store-room: sitting at the desk, counting coins, the worry
const shaqiqKothri = (f: number): Act => {
  const count = f < F1 - 8;
  const up = ik(f, F1 - 10, F1 + 8);
  return act("shaqiq", f, KOTHRI.SEAT, [0, 0, 1], HS, SHAQIQ, {
    kneel: 1,
    lean: lerp(16, 4, up),
    headTilt: lerp(20, -10, up),
    armF: count
      ? [44 + Math.sin(f / 7) * 8, 70 + Math.sin(f / 7) * 10]
      : [lerp(44, 20, up), lerp(70, 40, up)],
    armB: [36, 60],
    grip: count,
    brow: -0.8,
    eyeOpen: count ? 0.8 : 0.95,
    mouth: "sad",
    look: count ? -0.2 : lerp(-0.2, 0.7, up),
    talk: talkAt(f, F1, F1 + 62),
  });
};

// Shaqiq in the steppe: walks up, kneels by the stone, watches, stands, decides
const WALK_A: V3 = [300.9, 0, 4.2];
const KNEEL_AT: V3 = [300.55, 0, 0.35];
const TO_BIRD: V3 = [-0.5, 0, -0.7];
const shaqiqVeerana = (f: number): Act => {
  if (f < SEES) {
    const k = ck(f, R.veerana[0], SEES - 6);
    return act(
      "shaqiq",
      f,
      mix3(WALK_A, KNEEL_AT, k),
      [-0.1, 0, -1],
      HS,
      SHAQIQ,
      {
        walk: k < 0.99 ? 0.7 : 0,
        step: f / 6.3,
        armF: [12, 18],
        armB: [-6, 14],
        headTilt: f > SEES - 30 ? 12 : 0,
        brow: -0.4,
        look: 0.1,
      },
    );
  }
  const kneel = ik(f, SEES - 6, SEES + 12) * (1 - ik(f, RISE, RISE + 34));
  const watching = f < RISE;
  const sky = f > FLY_OFF && f < RISE + 40 ? ik(f, FLY_OFF, FLY_OFF + 14) : 0; // he follows the bird up with his eyes
  const decided = ik(f, V3_ + 70, V3_ + 90);
  return act(
    "shaqiq",
    f,
    KNEEL_AT,
    watching ? TO_BIRD : [-0.25, 0, -0.8],
    HS,
    SHAQIQ,
    {
      kneel,
      lean: watching ? 22 : lerp(6, 2, decided),
      headTilt: watching ? 22 - sky * 30 : lerp(-14, 0, decided),
      armF: watching
        ? [30, 50]
        : [lerp(20, 34, decided), lerp(30, 70, decided)],
      armB: watching ? [24, 50] : [12, 30],
      brow: f < V1 + 40 ? -0.7 : f < GIVE ? -0.3 : f < V3_ + 70 ? 0.5 : 0.2,
      eyeOpen: f >= GIVE && f < V3_ + 40 ? 1.15 : 1,
      mouth:
        f >= GIVE + 4 && f < V3_ ? "open" : f >= V3_ + 90 ? "smile" : "neutral",
      look: watching ? -0.4 : 0.2,
      talk: talkAt(f, V1, V1 + 46) || talkAt(f, V3_, V3_ + 126),
    },
  );
};

// the masjid courtyard: the shutter, sitting in the iwan, Ibrahim's question, the hand kiss, the shop open again
const shaqiqChowk = (f: number): Act => {
  if (f < SIT) {
    const pull = ik(f, SHUT0, SHUT1);
    return act("shaqiq", f, CHOWK.SHOP_FRONT, [1, 0, 0.05], HS, SHAQIQ, {
      armF: [lerp(160, 70, pull), 20],
      armB: [lerp(150, 60, pull), 20],
      grip: true,
      lean: 2 + pull * 6,
      headTilt: -6 + pull * 14,
      brow: 0.1,
      mouth: "neutral",
    });
  }
  if (f < D0) {
    const asked = f >= M2;
    const sinks = ik(f, GLIMPSE1, R.masjid[1]);
    return act("shaqiq", f, CHOWK.SEAT, [0, 0, 1], HS, SHAQIQ, {
      kneel: 1,
      lean: 6 + sinks * 10,
      headTilt: f >= IB_IN + 30 ? lerp(-22, 10, sinks) : 8,
      armF: [30, 60],
      armB: [26, 60],
      brow: asked ? lerp(0.2, -0.6, sinks) : 0.3,
      eyeOpen: asked && f < GLIMPSE0 ? 1.1 : lerp(1, 0.6, sinks),
      look: f >= IB_IN + 30 ? 0.5 : 0,
      mouth: asked ? "open" : "neutral",
    });
  }
  if (f < OPEN0 - 10) {
    // he stands and kisses his friend's hand
    const up = ik(f, D0 - 4, D0 + 14);
    const kiss = ik(f, KISS, KISS + 14) * (1 - ik(f, KISS + 40, KISS + 52));
    return act(
      "shaqiq",
      f,
      [CHOWK.SEAT[0], CHOWK.SEAT[1], CHOWK.SEAT[2] + 0.15],
      [0.05, 0, 1],
      HS,
      SHAQIQ,
      {
        kneel: 1 - up,
        lean: 4 + kiss * 26,
        headTilt: 6 + kiss * 26,
        armF: [lerp(20, 76, kiss), 20],
        armB: [lerp(14, 70, kiss), 24],
        brow: -0.3,
        eyeOpen: lerp(0.9, 0.4, kiss),
        mouth: "neutral",
        look: 0.3,
      },
    );
  }
  if (f < D1) {
    // behind the counter, giving naan to the grandmother and the boy
    const give = ik(f, OPEN1 + 4, OPEN1 + 20);
    const p: Partial<MusafirPose> = {
      armF: [lerp(20, 72, give), lerp(40, 10, give)],
      armB: [16, 30],
      lean: 4 + give * 8,
      headTilt: 6,
      brow: 0.5,
      mouth: "smile",
      look: 0.3,
    };
    return act(
      "shaqiq",
      f,
      CHOWK.SHOP_COUNTER,
      [-1, 0, 0.05],
      HS,
      SHAQIQ,
      p,
      give > 0.05 && give < 0.98 ? naan(p, SHAQIQ) : undefined,
    );
  }
  // he scatters grain for the pigeons
  const sw = Math.sin((f - GRAIN) / 5);
  return act("shaqiq", f, [603.1, 0, 1.6], [-0.75, 0, -0.65], HS, SHAQIQ, {
    armF: [lerp(40, 85, ik(f, GRAIN, GRAIN + 10)) + sw * 18, 14],
    armB: [20, 30],
    grip: f < GRAIN + 6,
    lean: 8,
    headTilt: 12,
    brow: 0.5,
    mouth: "smile",
    look: -0.3,
  });
};

const IB_FROM: V3 = [599.1, 0, -1.6];
const IB_STAIR: V3 = [599.7, 0, -6.3];
const ibrahimAt = (f: number): Act | null => {
  if (f < IB_IN || f >= OPEN0 - 10) return null;
  if (f < IB_STOP) {
    const k1 = ck(f, IB_IN, IB_STOP - 14);
    const k2 = ck(f, IB_STOP - 14, IB_STOP);
    const at =
      k1 < 1
        ? mix3(IB_FROM, IB_STAIR, k1)
        : mix3(IB_STAIR, CHOWK.IBRAHIM_STOP, k2);
    return act("ibrahim", f, at, [0.1, 0, -1], HI, IBRAHIM, {
      walk: k2 < 0.99 ? 0.7 : 0,
      step: f / 6.4,
      armF: [12, 18],
      armB: [-6, 14],
      brow: 0.2,
      look: 0.2,
    });
  }
  const kiss = ik(f, KISS - 6, KISS + 10) * (1 - ik(f, KISS + 44, KISS + 56));
  return act("ibrahim", f, CHOWK.IBRAHIM_STOP, [-0.05, 0, -1], HI, IBRAHIM, {
    lean: 6,
    headTilt: 14,
    armF:
      f >= M2 && f < GLIMPSE0
        ? [lerp(10, 48, ik(f, M2, M2 + 14)), 30]
        : [lerp(10, 56, kiss), lerp(16, 6, kiss)],
    armB: [-4, 14],
    brow: f >= M2 && f < D0 ? 0.35 : 0.5,
    mouth: f >= D0 ? "smile" : "neutral",
    eyeOpen: 1,
    look: -0.3,
    talk: talkAt(f, M2 + 4, M2 + 108),
  });
};

// the grandmother and the boy at his counter, taking the naan
const customers = (f: number): Act[] => {
  if (f < OPEN0 - 10 || f >= D1 + 10) return [];
  const take = ik(f, OPEN1 + 14, OPEN1 + 26);
  return [
    act(
      "nani",
      f,
      [605.7, 0, -1.34],
      [1, 0, 0.2],
      1.66 * poolScale("nani"),
      NANI,
      {
        armF: [lerp(20, 64, take), 20],
        armB: [10, 30],
        lean: 6,
        headTilt: -4,
        brow: 0.4,
        mouth: "smile",
        look: 0.4,
      },
    ),
    act(
      "ladka",
      f,
      [605.6, 0, -0.6],
      [1, 0, -0.15],
      1.75 * poolScale("ladka"),
      LADKA,
      {
        armF: [lerp(14, 80, take), 10],
        armB: [-6, 14],
        headTilt: -12,
        brow: 0.6,
        eyeOpen: 1.1,
        mouth: take > 0.5 ? "smile" : "open",
        look: 0.6,
      },
    ),
  ];
};

const actorsAt = (f: number): Act[] => {
  const p = placeAt(f);
  if (p === "kothri") return [shaqiqKothri(f)];
  if (p === "veerana") return f >= R.veerana[1] ? [] : [shaqiqVeerana(f)];
  return [shaqiqChowk(f), ibrahimAt(f), ...customers(f)].filter(
    (a): a is Act => a !== null,
  );
};

// ------------------------------------------------------------------ the two sparrows
const B = veeranaBird();
const FEED_FROM: V3 = [B[0] + 1.6, 1.15, B[2] - 1.9];
const FEED_AT: V3 = [B[0] + 0.17, B[1], B[2] - 0.01]; // far enough that the two heads don't merge; beaks meet when it leans in
const FEED_OUT: V3 = [B[0] - 1.4, 1.9, B[2] - 2.6];
const yaw = (d: V3) => Math.atan2(-d[0], -d[2]);
type Bird = { p: V3; rot: number; pose: SparrowPose };
/** the crippled bird: one wing hangs, it tries to flap and tips over, then opens its beak for the seed */
const crippled = (f: number): Bird => {
  const tries =
    f >= V0 + 74 && f < V1 + 40 ? Math.max(0, Math.sin((f - V0) / 5)) : 0;
  const gets = f >= GIVE - 4 && f < GIVE + 30;
  return {
    p: [B[0], B[1], B[2]],
    rot: f >= FLY_IN ? -Math.PI / 2 + 0.25 : -0.4 + Math.sin(f / 23) * 0.2,
    pose: {
      broken: 1,
      flap: tries * 0.5,
      hop: tries * 0.3,
      ruffle: 0.8,
      beak: gets
        ? 0.9
        : f >= GIVE + 30 && f < GIVE + 60
          ? 0.3 * Math.abs(Math.sin(f / 3))
          : 0,
      seed: f >= GIVE && f < GIVE + 26 ? 1.8 : 0,
      head: gets ? -0.25 : 0,
      look: f >= FLY_IN && f < LAND ? 0.4 : 0,
    },
  };
};
/** the bird that feeds: flies in with a seed, lands, puts it in the other's beak, flies off */
const feeder = (f: number): Bird | null => {
  if (f < FLY_IN || f > FLY_OFF + 40) return null;
  if (f < LAND) {
    const k = io(ck(f, FLY_IN, LAND));
    const p = mix3(FEED_FROM, FEED_AT, k);
    p[1] += Math.sin(k * Math.PI) * 0.25;
    return {
      p,
      rot: yaw([FEED_AT[0] - FEED_FROM[0], 0, FEED_AT[2] - FEED_FROM[2]]),
      pose: { flap: 1 - ik(f, LAND - 6, LAND), seed: 1.8, beak: 0.15 },
    };
  }
  if (f < FLY_OFF) {
    const lean = ik(f, GIVE - 12, GIVE) * (1 - ik(f, GIVE + 10, GIVE + 20));
    const hop = f < LAND + 8 ? Math.sin(((f - LAND) / 8) * Math.PI) * 0.6 : 0;
    return {
      p: FEED_AT,
      rot: Math.PI / 2,
      pose: {
        seed: f < GIVE ? 1.8 : 0,
        peck: lean * 0.7,
        beak: lean > 0.5 && f < GIVE + 4 ? 0.5 : 0,
        hop,
      },
    };
  }
  const k = ck(f, FLY_OFF, FLY_OFF + 40);
  const p = mix3(FEED_AT, FEED_OUT, io(k));
  return {
    p,
    rot: yaw([FEED_OUT[0] - FEED_AT[0], 0, FEED_OUT[2] - FEED_AT[2]]),
    pose: { flap: 1, hop: 0 },
  };
};
// the glimpse during the question replays the moment of feeding
const birdFrame = (f: number) =>
  f >= GLIMPSE0 && f < GLIMPSE1 ? GIVE - 14 + (f - GLIMPSE0) * 0.8 : f;

// ------------------------------------------------------------------ camera (one continuous move per shot, dissolves between)
type Seg = {
  a: number;
  b: number;
  s0: Shot;
  s1: Shot;
  focus: V3;
  range: number;
};
const K = KOTHRI.SEAT;
const SEGS: Seg[] = [
  // frame 0: his worried face over the coins in lamp light, the violet window behind
  {
    a: 0,
    b: F1 - 4,
    s0: sh([0.55, 1.08, 1.75], [-0.33, 0.98, -0.5], 38),
    s1: sh([0.35, 1.04, 1.3], [-0.33, 1.0, -0.5], 36),
    focus: [K[0], 1.0, K[2]],
    range: 1.6,
  },
  // "Kal ka rizq kahan se aayega?": close, he looks up to the window
  {
    a: F1 - 4,
    b: R.fikr[1],
    // from far back on a long lens: a close camera above his feet drops a cut-out's head out of the frame
    s0: sh([0.05, 1.24, 2.3], [-0.35, 1.2, -0.55], 17),
    s1: sh([0.0, 1.26, 2.05], [-0.35, 1.22, -0.55], 15),
    focus: [K[0], 1.1, K[2]],
    range: 0.8,
  },
  // the steppe: he walks through the ruins toward the stone (from behind and above)
  {
    a: R.fikr[1],
    b: SEES - 2,
    s0: sh([302.2, 1.9, 6.6], [300.3, 0.9, 0.2], 44),
    s1: sh([301.8, 1.6, 4.6], [300.2, 0.5, -0.3], 42),
    focus: [300.6, 0.8, 1.2],
    range: 5,
  },
  // the crippled bird on the stone tries to fly and tips over, his knee at the edge of the picture
  {
    a: SEES - 2,
    b: V1 - 2,
    s0: sh([299.02, 0.38, -0.08], [300.0, 0.34, -0.4], 30),
    s1: sh([299.12, 0.37, -0.12], [300.0, 0.33, -0.4], 27),
    focus: B,
    range: 0.9,
  },
  // "Ye khayega kaise?": his face, over the bird's back
  {
    a: V1 - 2,
    b: V2 + 10,
    s0: sh([299.86, 0.5, -0.82], [300.52, 0.86, 0.33], 34),
    s1: sh([299.9, 0.52, -0.76], [300.52, 0.88, 0.33], 32),
    focus: [300.52, 0.88, 0.33],
    range: 0.8,
  },
  // the second bird comes in low over the stones and lands
  {
    a: V2 + 10,
    b: LAND + 8,
    // two-shot from his left: birds low on the left, he kneels on the right (puppets draw over the 3D birds, so they must not overlap on screen)
    s0: sh([297.8, 0.75, -0.9], [300.5, 1.0, -0.2], 52),
    s1: sh([297.95, 0.74, -0.86], [300.5, 1.0, -0.15], 50),
    focus: [B[0] + 0.1, 0.32, B[2]],
    range: 1.6,
  },
  // the seed goes into the beak, very close, then the bird flies off
  {
    a: LAND + 8,
    b: GIVE - 16,
    s0: sh([298.0, 0.7, -0.8], [300.5, 1.0, 0.0], 48),
    s1: sh([298.2, 0.7, -0.75], [300.5, 0.98, 0.0], 46),
    focus: [B[0] + 0.06, 0.32, B[2]],
    range: 1.6,
  },
  // the seed goes into the beak: side-on and close at beak height, the two heads facing each other (he is behind the camera)
  {
    a: GIVE - 16,
    b: FLY_OFF + 6,
    s0: sh([300.085, 0.52, 0.1], [300.085, 0.35, -0.405], 40),
    s1: sh([300.085, 0.5, 0.02], [300.085, 0.355, -0.405], 35),
    focus: [300.085, 0.35, -0.405],
    range: 0.5,
  },
  // he gets up and looks after the bird into the sky (low in front of him)
  {
    a: FLY_OFF + 6,
    b: V3_ + 60,
    s0: sh([299.85, 0.85, -2.1], [300.55, 1.15, 0.35], 30),
    s1: sh([299.8, 1.05, -2.35], [300.55, 1.55, 0.35], 28),
    focus: [300.55, 1.4, 0.35],
    range: 2,
  },
  // "Jo Rab ise khilata hai... ab main kamaunga nahi": close on his face as he decides
  {
    a: V3_ + 60,
    b: R.veerana[1],
    s0: sh([299.8, 1.62, -2.3], [300.55, 1.6, 0.35], 16),
    s1: sh([299.84, 1.63, -2.1], [300.55, 1.62, 0.35], 14),
    focus: [300.55, 1.65, 0.35],
    range: 0.8,
  },
  // the courtyard: he pulls his shop's shutter down
  {
    a: R.veerana[1],
    b: SIT,
    s0: sh([602.6, 1.7, 1.6], [605.7, 1.7, -1.1], 42),
    s1: sh([603.1, 1.6, 0.9], [605.8, 1.5, -1.0], 40),
    focus: [605.4, 1.4, -1],
    range: 3,
  },
  // he sits in the iwan of the masjid, small under the tiled arch
  {
    a: SIT,
    b: IB_IN - 2,
    s0: sh([600.9, 1.6, 3.6], [599.8, 4.6, -8], 46),
    s1: sh([600.6, 1.55, 1.8], [599.7, 3.6, -8], 44),
    focus: [599.6, 1.2, -8.6],
    range: 8,
  },
  // from behind him in the iwan: Ibrahim bin Adham walks in from the bright courtyard
  {
    a: IB_IN - 2,
    b: M2 - 2,
    s0: sh([599.25, 1.32, -10.7], [599.6, 1.3, -3.5], 44),
    s1: sh([599.2, 1.3, -11.3], [599.85, 1.7, -6.5], 46),
    focus: [599.6, 1.4, -6],
    range: 4,
  },
  // the question, low over Shaqiq's shoulder onto Ibrahim's face
  {
    a: M2 - 2,
    b: GLIMPSE0,
    s0: sh([599.3, 1.12, -9.55], [600.05, 1.98, -7.65], 36),
    s1: sh([599.34, 1.14, -9.35], [600.05, 2.0, -7.65], 34),
    focus: [600.05, 2.0, -7.65],
    range: 0.9,
  },
  // the glimpse: the bird that feeds
  {
    a: GLIMPSE0,
    b: GLIMPSE1,
    s0: sh([300.085, 0.5, 0.05], [300.085, 0.355, -0.405], 37),
    s1: sh([300.085, 0.49, 0.0], [300.085, 0.355, -0.405], 34),
    focus: [300.085, 0.35, -0.405],
    range: 0.5,
  },
  // back on Shaqiq: he understands, his head goes down (over Ibrahim's shoulder)
  {
    a: GLIMPSE1,
    b: D0 - 4,
    s0: sh([600.3, 2.0, -6.95], [599.6, 1.35, -8.6], 34),
    s1: sh([600.25, 1.92, -7.15], [599.6, 1.3, -8.6], 32),
    focus: [599.6, 1.35, -8.6],
    range: 0.9,
  },
  // he rises and kisses his friend's hand (both in profile)
  {
    a: D0 - 4,
    b: OPEN0 - 10,
    s0: sh([603.9, 1.5, -7.7], [599.8, 1.45, -8.1], 36),
    s1: sh([603.4, 1.52, -7.75], [599.8, 1.5, -8.1], 35),
    focus: [599.8, 1.7, -8.05],
    range: 2,
  },
  // the shutter goes up, the sun pours into the shop, naan for the grandmother and the boy
  {
    a: OPEN0 - 10,
    b: D1 - 2,
    // over the customers' heads onto his face behind the counter
    s0: sh([603.4, 2.25, -0.98], [606.9, 1.5, -0.98], 42),
    s1: sh([603.7, 2.15, -0.98], [606.9, 1.48, -0.98], 40),
    focus: [606.9, 1.5, -1.0],
    range: 4,
  },
  // "Aur aap... kaunsa parinda hain?": low by the pigeons, then up as he scatters the grain
  {
    a: D1 - 2,
    b: R.dukaan[1] + 200,
    s0: sh([600.4, 0.65, 4.7], [602.8, 0.95, 1.0], 42),
    s1: sh([599.4, 3.8, 8.2], [602.6, 1.2, 0.8], 46),
    focus: [602.8, 0.8, 1.0],
    range: 6,
  },
];
const segAt = (f: number): Seg =>
  SEGS.find((s) => f < s.b) ?? SEGS[SEGS.length - 1];
const breathe = (s: Shot, f: number, k = 1): Shot => ({
  ...s,
  pos: [
    s.pos[0] + Math.sin(f / 41) * 0.012 * k,
    s.pos[1] + Math.sin(f / 33) * 0.01 * k,
    s.pos[2],
  ],
});
const shotAt = (f: number) => {
  const s = segAt(f);
  const tiny = s.range < 0.5 ? 0.15 : 1; // the bird close-ups barely sway
  return {
    shot: breathe(moveShot(f, s.a, s.b, s.s0, s.s1), f, tiny),
    focus: s.focus,
    range: s.range,
  };
};

// ------------------------------------------------------------------ 3D world
const Birds: React.FC<{ f: number }> = ({ f }) => {
  const g = birdFrame(f);
  const c = crippled(g);
  const fe = feeder(g);
  return (
    <>
      <Sparrow3D p={c.p} rot={c.rot} t={g / 30} pose={c.pose} tint="#7a5432" />
      {fe && (
        <Sparrow3D
          p={fe.p}
          rot={fe.rot}
          t={g / 30}
          pose={fe.pose}
          tint="#946238"
        />
      )}
    </>
  );
};
const World: React.FC<{ f: number; so?: Shot; sharp?: boolean }> = ({
  f,
  so,
  sharp,
}) => {
  const t = f / 30;
  const s = shotAt(f);
  const shot = so ?? s.shot;
  const p = placeAt(f);
  const actors = actorsAt(f);
  const shut =
    f < SHUT0 ? 0 : f < OPEN0 ? ik(f, SHUT0, SHUT1) : 1 - ik(f, OPEN0, OPEN1);
  return (
    <>
      <CameraRig shot={shot} />
      {p === "kothri" && (
        <Kothri
          t={t}
          lamp={1 - ik(f, F1, R.fikr[1]) * 0.3}
          dawn={ik(f, F1, R.fikr[1])}
        />
      )}
      {p === "veerana" && (
        <>
          <Veerana t={t} />
          <Birds f={f} />
        </>
      )}
      {p === "chowk" && (
        <Chowk
          t={t}
          shut={f < R.veerana[1] ? 0 : shut}
          grain={ik(f, GRAIN + 4, GRAIN + 30)}
        />
      )}
      {actors
        .filter((a) => a.at[1] < 0.05)
        .map((a) => (
          <Blob
            key={a.key}
            x={a.at[0]}
            z={a.at[2]}
            r={a.h * 0.24}
            opacity={p === "kothri" ? 0.4 : 0.32}
          />
        ))}
      <PostFX
        focus={s.focus}
        range={sharp ? 80 : s.range}
        bloom={p === "kothri" ? 0.6 : 0.42}
        saturation={p === "veerana" ? 0.02 : 0.12}
        contrast={0.12}
        brightness={0.02}
      />
    </>
  );
};

const Picture: React.FC<{ f: number; so?: Shot }> = ({ f, so }) => {
  const s = so ?? shotAt(f).shot;
  const p = placeAt(f);
  const warm =
    p === "kothri"
      ? () => "sepia(0.08) saturate(0.95) hue-rotate(-6deg)"
      : f >= OPEN0
        ? () => "saturate(1.06) brightness(1.03)"
        : undefined;
  return (
    <Puppets3D
      shot={s}
      actors={actorsAt(f).map((a) => ({ ...a, look: { ...a.look, tall: 1 } }))}
      filter={warm}
    />
  );
};

// ------------------------------------------------------------------ overlay
const textStyle = (size: number, color = "#ffe27a"): React.CSSProperties => ({
  fontFamily: "Inter, 'DejaVu Sans', sans-serif",
  fontWeight: 900,
  fontSize: size,
  color,
  textAlign: "center",
  WebkitTextStroke: `${Math.round(size / 9)}px #0e0a10`,
  paintOrder: "stroke fill",
  textShadow: "0 8px 18px rgba(0,0,0,0.55)",
});
// soft dips between shots (a dissolve feel); the glimpse dips through warm white
const DIPS: { at: number; col: string; w: number }[] = [
  { at: F1 - 4, col: "#1a1024", w: 4 },
  { at: R.fikr[1], col: "#f2ecf4", w: 7 },
  { at: SEES - 2, col: "#2a241c", w: 4 },
  { at: V1 - 2, col: "#2a241c", w: 4 },
  { at: V2 + 10, col: "#2a241c", w: 4 },
  { at: LAND + 8, col: "#2a241c", w: 4 },
  { at: GIVE - 16, col: "#2a241c", w: 4 },
  { at: FLY_OFF + 6, col: "#f4f0e4", w: 5 },
  { at: V3_ + 60, col: "#2a241c", w: 4 },
  { at: R.veerana[1], col: "#fff0d4", w: 7 },
  { at: SIT, col: "#2a1a12", w: 5 },
  { at: IB_IN - 2, col: "#2a1a12", w: 4 },
  { at: M2 - 2, col: "#2a1a12", w: 4 },
  { at: GLIMPSE0, col: "#fff4dc", w: 6 },
  { at: GLIMPSE1, col: "#fff4dc", w: 6 },
  { at: D0 - 4, col: "#2a1a12", w: 4 },
  { at: OPEN0 - 10, col: "#fff0d4", w: 5 },
  { at: D1 - 2, col: "#fff0d4", w: 5 },
];
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const dipD = DIPS.reduce((b, d) =>
    Math.abs(f - d.at) < Math.abs(f - b.at) ? d : b,
  );
  const dip = Math.max(0, 1 - Math.abs(f - dipD.at) / dipD.w);
  const o = interpolate(f, [END_TXT, END_TXT + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const glimpse = f >= GLIMPSE0 && f < GLIMPSE1;
  return (
    <AbsoluteFill>
      {glimpse && (
        <AbsoluteFill
          style={{
            background:
              "radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(255,236,200,0.5) 100%)",
          }}
        />
      )}
      {f >= END_TXT && (
        <AbsoluteFill
          style={{ alignItems: "center", paddingTop: 200, opacity: o }}
        >
          <div style={{ ...textStyle(96), maxWidth: 1000, lineHeight: 1.05 }}>
            {tr(lang, {
              ur: "Langda nahi… khilane wala bano.",
              en: "Be the bird that feeds.",
            })}
          </div>
          <div
            style={{
              ...textStyle(34, "#fff2d0"),
              WebkitTextStroke: "4px #0e0a10",
              marginTop: 18,
              maxWidth: 940,
            }}
          >
            Shaqiq Balkhi (rahimahullah)
          </div>
        </AbsoluteFill>
      )}
      {dip > 0 && (
        <AbsoluteFill
          style={{ background: dipD.col, opacity: io(dip) * 0.85 }}
        />
      )}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (real CC0 recordings)
const sfx = (file: string, at: number, volume: number, until?: number) => ({
  file: `sfx/real/${file}`,
  at,
  volume,
  ...(until !== undefined ? { until } : {}),
});
const SFX: FilmVisuals["sfx"] = [
  sfx("coins.mp3", 2, 0.12),
  sfx("coins.mp3", 54, 0.08),
  sfx("heartbeat-slow.mp3", 20, 0.1, F1 + 60),
  sfx("breeze.mp3", R.fikr[1] - 6, 0.14, R.veerana[1]),
  sfx("step-sand.mp3", R.fikr[1] + 4, 0.12, SEES),
  sfx("wings.mp3", FLY_IN, 0.18),
  sfx("birds.mp3", V2, 0.07, R.veerana[1]),
  sfx("wings.mp3", FLY_OFF, 0.18),
  sfx("magic-shimmer.mp3", GIVE, 0.08),
  sfx("shutter.mp3", SHUT0, 0.22),
  sfx("pigeon.mp3", SIT, 0.08, R.masjid[1]),
  sfx("footsteps-stone.mp3", IB_IN, 0.12, IB_STOP),
  sfx("cloth.mp3", D0 - 2, 0.14),
  sfx("shutter.mp3", OPEN0, 0.18),
  sfx("crowd-murmur.mp3", OPEN0, 0.08, R.dukaan[1] + 120),
  sfx("pigeon.mp3", D1 - 4, 0.12),
  sfx("grain-pour.mp3", GRAIN + 4, 0.1),
  sfx("wings.mp3", GRAIN + 30, 0.14),
  sfx("magic-shimmer.mp3", END_TXT, 0.12),
];

// ------------------------------------------------------------------ cover: the seed going into the beak
const thumbText = (
  size: number,
  color: string,
  stroke = 18,
): React.CSSProperties => ({
  fontFamily: "'DejaVu Sans', Inter, sans-serif",
  fontWeight: 900,
  fontSize: size,
  lineHeight: 1.0,
  color,
  textAlign: "center",
  textTransform: "uppercase",
  WebkitTextStroke: `${stroke}px #0a0610`,
  paintOrder: "stroke fill",
  textShadow: "0 12px 26px rgba(0,0,0,0.7)",
  letterSpacing: -1,
});
export const THUMB_AT = GIVE + 2;
// both birds low on the left, he kneels on the right watching (no overlap: his cut-out would hide them)
const THUMB_SHOT = sh([298.0, 0.7, -0.8], [300.5, 1.0, 0.0], 48);
const ThumbCard: React.FC<{ lang: Lang }> = ({ lang }) => (
  <AbsoluteFill style={{ background: "#2a241c" }}>
    <World3D w={VW} h={VH}>
      <World f={THUMB_AT} so={THUMB_SHOT} sharp />
    </World3D>
    <svg
      width={VW}
      height={VH}
      viewBox={`0 0 ${VW} ${VH}`}
      style={{ position: "absolute", inset: 0 }}
    >
      <Picture f={THUMB_AT} so={THUMB_SHOT} />
    </svg>
    <div
      style={{
        position: "absolute",
        top: 160,
        left: 0,
        right: 0,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        transform: "rotate(-2deg)",
      }}
    >
      <div
        style={{
          ...thumbText(lang === "en" ? 108 : 112, "#ffffff", 14),
          whiteSpace: "nowrap",
        }}
      >
        {lang === "en" ? "Which bird" : "Aap kaunsa"}
      </div>
      <div
        style={{
          ...thumbText(lang === "en" ? 132 : 136, "#ffd83a", 18),
          marginTop: 12,
          whiteSpace: "nowrap",
        }}
      >
        {lang === "en" ? "are you?" : "parinda hain?"}
      </div>
    </div>
  </AbsoluteFill>
);

// ------------------------------------------------------------------ scenes
const scene = (
  id: "fikr" | "veerana" | "masjid" | "dukaan",
  beats: number[],
): SceneVisual => ({
  nominal: [R[id][0], R[id][1]],
  beats,
  world: (f) => <World f={f} />,
  render: (f) => <Picture f={f} />,
});

export const langdaParindaVisuals: FilmVisuals = {
  scenes: {
    fikr: scene("fikr", [F0, F1]),
    veerana: scene("veerana", [V0, V1, V2, V3_]),
    masjid: scene("masjid", [M0, M1, M2]),
    dukaan: scene("dukaan", [D0, D1]),
  },
  sfx: SFX,
  thumbnails: [ThumbCard],
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
  inspect: (f: number, _ctx: SceneCtx) => {
    const s = shotAt(f);
    const a = actorsAt(f);
    const birdShot = s.range < 0.7;
    return {
      closeUp: birdShot || s.range <= 1,
      shot: s.shot,
      actors: a.map((x) => ({
        key: x.key,
        at: x.at,
        h: x.pose.kneel ? x.h * (1 - 0.38 * (x.pose.kneel ?? 0)) : x.h,
        face: x.face,
      })),
      solids: [],
    };
  },
};
