// 99 Register aur ek Parchi (register-aur-parchi): Jami` at-Tirmidhi 2639 (Sahih, Al-Albani), the Hadith of the Card.
// Hybrid 3D (no ink), one three.js world (Mizan3D, tasawwur): an endless dusk plain, indigo-violet sky, slate ground,
// all creation waiting in far rows; a man's 99 scrolls unroll from his feet to the horizon; a small glowing card
// comes down to his hands; the great scale of bronze and gold weighs them, and the card is heavier.
// Islamic rules: nothing depicts Allah or angels: no light from above "speaking", no figure, no throne. Allah's
// words are reported by the narrator only; the man (an ordinary unnamed believer) speaks only his words from the
// Hadith. The plain and the scale are imagination (said in the description).
// Nominal frames = the Urdu voice (RegisterParchiClock.ts); `P(id, line, frac)` = a point inside a spoken line.

import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import {
  tr,
  type FilmVisuals,
  type SceneCtx,
  type SceneVisual,
} from "../film/types";
import { useAmiriQuran } from "../film/Tilawat";
import { blink, VH, VW } from "../kit";
import { DustMotes } from "../library/Courtyard";
import { BASE_POSE, Musafir, type Look, type MusafirPose } from "../Musafir";
import { MusafirFront, type FrontPose } from "../FrontFace";
import { makeFace } from "../faces";
import {
  Blob,
  CameraRig,
  moveShot,
  PostFX,
  project,
  shotCamera,
  type Shot,
  type V3,
} from "../../three-d/library/World3D";
import {
  Bitaqa,
  FarCrowd,
  Mizan,
  MIZAN_AT,
  MizanPlain,
  panAt,
  RisingSparks,
  Scrolls99,
} from "../../three-d/library/Mizan3D";
import { L, R } from "./RegisterParchiClock";
import TIMING from "../../../public/voice/register-aur-parchi/timing.json";

type Sid = keyof typeof R;
const SIDS = Object.keys(R) as Sid[];
const sidAt = (f: number): Sid =>
  SIDS.find((k) => f >= R[k][0] && f < R[k][1]) ?? SIDS[SIDS.length - 1];
const A = (id: Sid) => R[id][0];
const B = (id: Sid) => R[id][1];
const LN = (id: Sid, i: number) => L[`${id}#${i}`] ?? A(id);
const LEN = (id: Sid, i: number) =>
  Math.round(
    ((TIMING.lines as Record<string, { seconds: number }>)[`${id}#${i}`]
      ?.seconds ?? 2) * 30,
  );
/** a point inside a spoken line: 0 = its first word, 1 = its last */
const P = (id: Sid, i: number, k: number) =>
  LN(id, i) + Math.round(LEN(id, i) * k);
const ck = (f: number, a: number, b: number) =>
  Math.max(0, Math.min(1, (f - a) / Math.max(1, b - a)));
const io = (k: number) =>
  k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
const oc = (k: number) => 1 - Math.pow(1 - k, 3);
const sn = (f: number, p: number, ph = 0) => Math.sin(f / p + ph);
const inR = (f: number, r: readonly [number, number]) => f >= r[0] && f < r[1];
const sh = (pos: V3, at: V3, fov = 42): Shot => ({ pos, at, fov });

// ------------------------------------------------------------------ the beats (on the narrator's words)
const T = {
  aadmi: P("s1-hook", 0, 0.36), // "ek aadmi ko"
  khulenge: P("s2-register", 0, 0.28), // "ninyanve register khulenge"
  har: P("s2-register", 0, 0.55), // "har ek, jitni door nazar jaaye"
  likhne: P("s3-sawaal", 0, 0.55), // "kya inkaar karte ho? koi uzr hai?"
  nahi1: LN("s3-sawaal", 1), // the man: "Nahi, mere Rab."
  nahi2: LN("s3-sawaal", 1),
  neki: P("s4-neki", 0, 0.62), // "ek neki hai"
  zulm: P("s4-neki", 0, 0.72), // close-up: hope on his face
  gawahi: P("s5-parchi", 0, 0.3), // "Ash-hadu an la ilaha illallah"
  muhammad: P("s5-parchi", 0, 0.62), // "wa ash-hadu anna Muhammadan"
  ots5: P("s5-parchi", 0, 0.88),
  ae: LN("s6-tarazu", 0), // the man: "Ae Rab!"
  palde: LN("s6-tarazu", 1), // "ek palde mein register"
  doosre: P("s6-tarazu", 1, 0.5), // "doosre mein parchi"
  halke: P("s7-bhaari", 0, 0.08), // "register halke pad gaye"
  bhaari: P("s7-bhaari", 0, 0.36), // "parchi bhaari"
  kyunki: P("s7-bhaari", 0, 0.5), // "Allah ke naam se"
  aurAap: LN("s8-end", 0),
};

// ------------------------------------------------------------------ the man (new face, faceKey 6201 in LOOKS-LOG)
const MAN: Partial<Look> = {
  ...makeFace(6201, { age: 0.42 }),
  robe: "#e6e1d6",
  robeShade: "#c4beb0",
  sash: "#a8a090",
  headwear: "cap",
  turban: "#f4f1ea",
  turbanShade: "#d6d0c4",
  build: 0.96,
  height: 1,
};

/** the front rows of the waiting crowd (ordinary people, normal faces), faceKeys 6210-6221 */
const CROWD: { look: Partial<Look>; at: V3; h: number }[] = Array.from(
  { length: 12 },
  (_, i) => {
    const woman = i % 4 === 2;
    const row = i < 7 ? 0 : 1;
    const k = row ? (i - 7) / 4 : i / 6;
    const a = (-0.32 + 0.64 * k) * Math.PI + (row ? 0.05 : 0);
    const rad = row ? 10.6 : 9.4;
    const look: Partial<Look> = {
      ...makeFace(6210 + i, { woman, age: 0.25 + ((i * 37) % 60) / 100 }),
      robe: ["#ece8df", "#e0dbd0", "#f2efe8", "#d8d2c6"][i % 4],
      robeShade: "#b8b2a6",
      sash: "#a8a090",
      headwear: woman ? "scarf" : i % 3 ? "cap" : "none",
      turban: woman ? "#d8d2c6" : "#f4f1ea",
      turbanShade: woman ? "#b8b2a6" : "#d6d0c4",
    };
    return {
      look,
      at: [Math.sin(a) * rad, 0, Math.cos(a) * rad] as V3,
      h: woman ? 1.64 : 1.72 + (i % 3) * 0.04,
    };
  },
);

// ------------------------------------------------------------------ staging (metres; the scrolls and the scale lie towards -z)
const ORIGIN: V3 = [0, 0, 0];
const SCROLL_O: V3 = [0, 0, -0.4];
const WALK0: V3 = [0.2, 0, 8.0];
const manAt = (f: number): V3 => {
  const k = io(ck(f, T.aadmi - 6, A("s2-register") + 30));
  return [WALK0[0] * (1 - k), 0, WALK0[2] * (1 - k) + ORIGIN[2] * k];
};
const walking = (f: number) => f > T.aadmi - 6 && f < A("s2-register") + 30;
const unroll = (f: number) => ck(f, T.khulenge - 4, T.khulenge + 110);
const scaleOn = (f: number) => f >= T.palde - 8;

// card: a star far in the dusk at "ek neki", then down into his hands; later onto the right pan
const CARD_HI: V3 = [0.4, 18, -34];
const CARD_HAND: V3 = [0.02, 1.3, -0.48];
const CARD_ARRIVE = P("s5-parchi", 0, 0.26);
const cardAt = (f: number): V3 | null => {
  if (f < T.neki - 4 || scaleOn(f)) return null;
  const k = ck(f, T.neki - 4, CARD_ARRIVE);
  const e = io(k);
  // a soft spiral on the way down
  const sw = (1 - e) * 1.6;
  return [
    CARD_HI[0] + (CARD_HAND[0] - CARD_HI[0]) * e + Math.sin(k * 9) * sw,
    CARD_HI[1] + (CARD_HAND[1] - CARD_HI[1]) * e,
    CARD_HI[2] + (CARD_HAND[2] - CARD_HI[2]) * e + Math.cos(k * 9) * sw * 0.5,
  ];
};

// the scale
const pileK = (f: number) => oc(ck(f, T.palde, T.palde + 44));
const cardK = (f: number) => oc(ck(f, T.doosre, T.doosre + 40));
const tiltAt = (f: number) => {
  const heavy = 16 * io(ck(f, T.palde + 10, T.palde + 50)) - 2 * cardK(f);
  // the swing: slow at "halke", then the card side drops on "bhaari" with a damped overshoot
  const k = ck(f, T.halke, T.bhaari + 6);
  const sw = io(k);
  const settle =
    f > T.bhaari + 6
      ? Math.exp(-(f - T.bhaari - 6) / 14) *
        Math.sin((f - T.bhaari - 6) / 3) *
        3
      : 0;
  return heavy + (-18 - heavy) * sw + settle + 0.4 * sn(f, 23);
};
const warmAt = (f: number) =>
  Math.max(
    0.25 * ck(f, T.neki, CARD_ARRIVE) * (scaleOn(f) ? 0 : 1),
    io(ck(f, T.bhaari - 4, T.kyunki + 20)),
  );

// ------------------------------------------------------------------ shots
type Kind = "w" | "cu" | "card";
type Seg = {
  a: number;
  b: number;
  kind: Kind;
  s0: Shot;
  s1: Shot;
  hero?: number;
};
const CU_BG = sh([0.3, 1.5, 3.2], [0, 2.2, -40], 40);
const SEGS: Seg[] = [
  // s1: skimming over the heads of the waiting crowd, rising to the open plain (the dusk horizon)
  {
    a: 0,
    b: T.aadmi,
    kind: "w",
    s0: sh([3, 14, 34], [0, 1.4, 0], 46),
    s1: sh([1.6, 4.4, 17], [0, 1.2, -8], 48),
  },
  // ... one man steps out of the front row, alone: low in front of him, the crowd behind
  {
    a: T.aadmi,
    b: T.khulenge - 8,
    kind: "w",
    s0: sh([1.5, 1.0, -4.8], [0, 1.3, 6], 44),
    s1: sh([1.0, 0.95, -4.2], [0, 1.2, 4], 42),
  },
  // s2: behind him, low: the scrolls race away from his feet to the horizon
  {
    a: T.khulenge - 8,
    b: T.har,
    kind: "w",
    s0: sh([1.0, 2.0, 4.2], [-0.3, 0.4, -16], 50),
    s1: sh([0.8, 1.85, 3.6], [-0.3, 0.5, -20], 48),
  },
  // ... follow one scroll along the ground towards the horizon (the drone)
  {
    a: T.har,
    b: B("s2-register"),
    kind: "w",
    s0: sh([-1.4, 0.9, -3.4], [-3.2, 0.4, -16], 52),
    s1: sh([-12, 2.2, -62], [-22, 1.0, -150], 56),
  },
  // s3: top-down, very high: one small man in the fan of 99 scrolls; slow turn
  {
    a: A("s3-sawaal"),
    b: T.likhne,
    kind: "w",
    s0: sh([0.6, 20, 3], [0, 0, -5], 46),
    s1: sh([-2.2, 24, 2.4], [0, 0, -6], 46),
    hero: 150,
  },
  // ... flat on the scroll: lines of writing in front, him standing behind (insert + face)
  {
    a: T.likhne,
    b: T.nahi1 - 6,
    kind: "w",
    s0: sh([0.6, 0.16, -6.2], [0, 0.85, 0], 46),
    s1: sh([0.4, 0.18, -5.4], [0, 0.95, 0], 44),
  },
  // ... his face: "Nahi, mere Rab" / "Koi uzr hai?" / "Nahi, mere Rab"
  { a: T.nahi1 - 6, b: B("s3-sawaal"), kind: "cu", s0: CU_BG, s1: CU_BG },
  // s4: low side angle, he kneels; the scrolls stretch away on the right; a star at "ek neki"
  {
    a: A("s4-neki"),
    b: T.zulm,
    kind: "w",
    s0: sh([3.4, 0.7, -2.4], [-1.0, 0.95, 0.5], 44),
    s1: sh([2.9, 0.7, -2.0], [-1.0, 1.05, 0.5], 42),
  },
  // ... his face, warm light finding it
  { a: T.zulm, b: A("s5-parchi"), kind: "cu", s0: CU_BG, s1: CU_BG },
  // s5: follow the card down through the dusk into his hands
  {
    a: A("s5-parchi"),
    b: T.gawahi,
    kind: "w",
    s0: sh([2.6, 6.5, -10], [0.6, 5.2, -18], 48),
    s1: sh([0.9, 1.9, 1.5], [0, 1.25, -0.6], 44),
  },
  // ... the card itself, the testimony lighting up (2D insert)
  { a: T.gawahi, b: T.ots5, kind: "card", s0: CU_BG, s1: CU_BG },
  // ... over his shoulder: the small card in his hands, the 99 scrolls to the horizon beyond
  {
    a: T.ots5,
    b: A("s6-tarazu"),
    kind: "w",
    s0: sh([1.1, 1.9, 3.0], [0, 0.2, -7], 46),
    s1: sh([0.9, 1.85, 2.6], [0, 0.2, -7], 44),
  },
  // s6: his face: "Ae mere Rab! … ye parchi kya hai?"
  { a: A("s6-tarazu"), b: T.palde, kind: "cu", s0: CU_BG, s1: CU_BG },
  // ... the scale (wide, low): the scrolls come down onto the left pan, it sinks
  {
    a: T.palde,
    b: T.doosre,
    kind: "w",
    s0: sh([-9, 1.4, 2], [-1.5, 6.5, -18], 52),
    s1: sh([-6.5, 1.2, 0], [-1.5, 6.8, -18], 50),
  },
  // ... the card comes down onto the right pan
  {
    a: T.doosre,
    b: B("s6-tarazu"),
    kind: "w",
    s0: sh([10.5, 8.6, -7], [7, 6.2, -18], 44),
    s1: sh([9.6, 8.0, -8.5], [7, 6.0, -18], 42),
  },
  // s7: wide from behind him: the beam swings, the card side goes down
  {
    a: A("s7-bhaari"),
    b: T.kyunki,
    kind: "w",
    s0: sh([2.2, 2.3, 6.4], [0.4, 3.4, -18], 52),
    s1: sh([1.8, 2.1, 5.6], [0.4, 3.6, -18], 50),
  },
  // ... crane up from the glowing pan into the warm sky
  {
    a: T.kyunki,
    b: B("s7-bhaari"),
    kind: "w",
    s0: sh([4.0, 4.2, -10.5], [7, 2.4, -18], 46),
    s1: sh([3.2, 8, -8], [6, 7, -24], 50),
  },
  // s8: his face in warm light, the question to the viewer (held through the platform ending)
  { a: A("s8-end"), b: B("s8-end") + 420, kind: "cu", s0: CU_BG, s1: CU_BG },
];
const segAt = (f: number) =>
  SEGS.find((s) => f >= s.a && f < s.b) ?? SEGS[SEGS.length - 1];
const kindAt = (f: number): Kind => segAt(f).kind;
/** s4 star -> s5: the camera rides beside the card on its way down into his hands */
const followCard = (f: number): Shot => {
  const c = cardAt(f) ?? CARD_HAND;
  const k = ck(f, A("s5-parchi"), T.gawahi);
  const off: V3 = [1.5 - 0.7 * k, 0.5 + 0.3 * k, 2.6 - 0.9 * k];
  return {
    pos: [c[0] + off[0], Math.max(0.9, c[1] + off[1]), c[2] + off[2]],
    at: [c[0] * 0.7, c[1] - 0.25 * k, c[2] - 0.6 * k],
    fov: 44,
  };
};
const shotAt = (f: number): Shot => {
  const s = segAt(f);
  let m = inR(f, [A("s5-parchi"), T.gawahi])
    ? followCard(f)
    : moveShot(f, s.a, s.b, s.s0, s.s1);
  if (inR(f, [T.khulenge - 8, T.har])) {
    // behind him while he finishes his walk: keep him in frame
    const me = manAt(f);
    m = { ...m, pos: [me[0] + m.pos[0], m.pos[1], me[2] + m.pos[2]] };
  }
  const jolt = inR(f, [T.bhaari, T.bhaari + 14])
    ? 0.06 * (1 - ck(f, T.bhaari, T.bhaari + 14))
    : 0;
  return {
    ...m,
    pos: [
      m.pos[0] + sn(f, 29) * 0.014 + sn(f, 1.5) * jolt,
      m.pos[1] + sn(f, 37) * 0.012 + sn(f, 1.2) * jolt,
      m.pos[2] + sn(f, 43) * 0.01,
    ],
  };
};
const CUTS = SEGS.map((s) => s.a).filter((a) => a > 0);

const focusAt = (f: number): [V3, number] => {
  const s = shotAt(f);
  if (inR(f, [T.har, B("s2-register")])) return [[-10, 0, -60], 60];
  if (scaleOn(f) && kindAt(f) === "w") return [s.at, 30];
  const c = cardAt(f);
  if (c && f < CARD_ARRIVE) return [c, 6];
  const m = manAt(f);
  return [[m[0], 1.4, m[2]], 4];
};

// ------------------------------------------------------------------ actors
type Actor = {
  key: string;
  at: V3;
  h: number;
  face: V3;
  to?: string;
  sit?: boolean;
  hero?: boolean;
  draw: (s: number, flip: boolean, back: boolean) => React.ReactNode;
};
const pose = (f: number, p: Partial<MusafirPose>, seed = 0): MusafirPose => ({
  ...BASE_POSE,
  time: f / 30,
  eyeOpen: blink(f, seed),
  ...p,
});

const manPose = (f: number, ctx: SceneCtx): Partial<MusafirPose> => {
  const id = sidAt(f);
  const talk = Math.abs(ctx.talk("aadmi"));
  if (walking(f))
    return {
      walk: 1,
      step: f / 5.2,
      lean: 4,
      headTilt: 6,
      armF: [18, 24],
      armB: [14, 22],
      brow: 0.7,
      mouth: "sad",
    };
  if (id === "s2-register") {
    const k = ck(f, T.khulenge, T.khulenge + 40);
    return {
      lean: -6 * k,
      headTilt: -6 + 26 * ck(f, T.har, B("s2-register")),
      armF: [20 + 30 * k, 40],
      armB: [14 + 20 * k, 30],
      brow: 0.9,
      mouth: "open",
      look: 0.1,
    };
  }
  if (id === "s3-sawaal")
    return {
      headTilt: 18 + 4 * sn(f, 17),
      lean: 6,
      armF: [10, 12],
      armB: [8, 10],
      brow: 1,
      mouth: "sad",
      talk: 0.6 * talk,
    };
  if (id === "s4-neki") {
    const kn = ck(f, A("s4-neki"), A("s4-neki") + 24);
    const up = ck(f, T.neki, T.neki + 24);
    return {
      kneel: 0.85 * kn,
      lean: 10 - 16 * up,
      headTilt: 22 - 40 * up,
      armF: [20 + 40 * up, 30],
      armB: [14 + 30 * up, 30],
      brow: 1,
      mouth: up > 0.4 ? "open" : "sad",
      look: -0.2,
    };
  }
  // s5+: kneeling, hands up to receive / hold the card; then he rises to watch the scale
  const rise = ck(f, T.palde - 8, T.palde + 30);
  const hold = ck(f, A("s5-parchi") + 10, CARD_ARRIVE);
  if (!scaleOn(f))
    return {
      kneel: 0.85,
      lean: -6 + 10 * hold,
      headTilt: -14 + 26 * hold,
      armF: [70 + 10 * hold, 50],
      armB: [64 + 10 * hold, 50],
      grip: hold > 0.9,
      brow: 0.8,
      mouth: "open",
      talk: 0.7 * talk,
      look: 0,
    };
  const after = ck(f, T.bhaari, T.bhaari + 30);
  return {
    kneel: 0.85 * (1 - rise),
    lean: 2,
    headTilt: -16 - 4 * after,
    armF: [30 + 90 * after, 30 - 20 * after],
    armB: [20 + 80 * after, 30],
    brow: 0.8 + 0.2 * after,
    mouth: after > 0.2 ? "smile" : "open",
    look: 0,
  };
};

const actorsAt = (f: number, ctx: SceneCtx): Actor[] => {
  const at = manAt(f);
  const face: V3 = [0, 0, -1];
  const crowd: Actor[] = CROWD.map((c, i) => {
    const toMan: V3 = [at[0] - c.at[0], 0, at[2] - c.at[2]];
    const n = Math.hypot(toMan[0], toMan[2]) || 1;
    const seeCard = f > T.bhaari ? ck(f, T.bhaari, T.bhaari + 20) : 0;
    return {
      key: `c${i}`,
      at: c.at,
      h: c.h,
      face: [toMan[0] / n, 0, toMan[2] / n],
      draw: (sz, flip, back) => (
        <Musafir
          x={0}
          y={0}
          scale={sz / 370}
          flip={flip}
          look={c.look}
          pose={pose(
            f,
            {
              headTilt: 4 + 3 * sn(f, 31, i) - 20 * seeCard,
              brow: 0.6 + 0.3 * seeCard,
              mouth: seeCard > 0.3 ? "open" : i % 3 ? "sad" : "neutral",
              armF: [10 + 5 * sn(f, 27, i) + 40 * seeCard, 14],
              armB: [8, 10],
              lean: 2,
              look: 0,
            },
            30 + i,
          )}
          light="r"
          noShadow
          back={back}
        />
      ),
    };
  });
  return [
    ...crowd,
    {
      key: "man",
      at,
      h: 1.78,
      face,
      hero: true,
      draw: (s, flip, back) => (
        <Musafir
          x={0}
          y={0}
          scale={s / 370}
          flip={flip}
          look={MAN}
          pose={pose(f, manPose(f, ctx), 7)}
          light="r"
          noShadow
          back={back}
        />
      ),
    },
  ];
};

// ------------------------------------------------------------------ 3D world
const World: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  const t = f / 30;
  const shot =
    kindAt(f) === "w"
      ? shotAt(f)
      : moveShot(f, segAt(f).a, segAt(f).b, CU_BG, CU_BG);
  const [focus, range] = focusAt(f);
  const warm = warmAt(f);
  const card = cardAt(f);
  const m = manAt(f);
  const sc = scaleOn(f);
  return (
    <>
      <CameraRig shot={shot} />
      <fog attach="fog" args={[warm > 0.5 ? "#a8788a" : "#5a4c78", 40, 260]} />
      <MizanPlain t={t} warm={warm} />
      <FarCrowd t={t} />
      {!sc && f >= T.khulenge - 4 && (
        <Scrolls99 origin={SCROLL_O} k={unroll(f)} t={t} />
      )}
      {card && (
        <Bitaqa
          at={card}
          t={t}
          glow={0.7 + 0.3 * ck(f, T.neki, T.neki + 30)}
          s={f < CARD_ARRIVE ? 1.6 - 0.6 * ck(f, T.neki, CARD_ARRIVE) : 1}
          ry={f >= CARD_ARRIVE ? 0 : t * 2}
        />
      )}
      {sc && (
        <Mizan
          t={t}
          tilt={tiltAt(f)}
          pile={pileK(f)}
          card={cardK(f)}
          cardGlow={0.8 + 0.6 * warm}
        />
      )}
      {sc && (
        <RisingSparks
          at={panAt(1, tiltAt(f))}
          t={t}
          k={ck(f, T.bhaari, T.bhaari + 30)}
        />
      )}
      <Blob x={m[0]} z={m[2]} r={0.48} opacity={0.3} />
      {CROWD.map((c, i) => (
        <Blob key={i} x={c.at[0]} z={c.at[2]} r={0.42} opacity={0.25} />
      ))}
      {sc && <Blob x={MIZAN_AT[0]} z={MIZAN_AT[2]} r={4.5} opacity={0.35} />}
      <PostFX
        focus={focus}
        range={range}
        bloom={0.75 + 0.5 * warm}
        saturation={0.2}
        contrast={0.14}
        brightness={0.02 + 0.03 * warm}
      />
    </>
  );
};

// ------------------------------------------------------------------ 2D layer
const CutOuts: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  if (kindAt(f) !== "w") return null;
  const shot = shotAt(f);
  const cam = shotCamera(shot, VW, VH);
  const heroMin = segAt(f).hero ?? 230;
  const warm = warmAt(f);
  const tone = `brightness(${0.9 + 0.14 * warm}) sepia(${0.05 + 0.12 * warm}) saturate(${0.95 + 0.1 * warm})`;
  return (
    <>
      {actorsAt(f, ctx)
        .map((a) => ({
          a,
          d: Math.hypot(a.at[0] - shot.pos[0], a.at[2] - shot.pos[2]),
        }))
        .sort((x, y) => y.d - x.d)
        .map(({ a }) => {
          const p = project(cam, a.at, VW, VH);
          if (!p.inFront || p.dist < 0.6) return null;
          const q = project(
            cam,
            [a.at[0] + a.face[0], 0, a.at[2] + a.face[2]],
            VW,
            VH,
          );
          // facing away from the camera = back view
          const toCam = [shot.pos[0] - a.at[0], shot.pos[2] - a.at[2]];
          const back = toCam[0] * a.face[0] + toCam[1] * a.face[2] < 0;
          let s = p.pxPerM * a.h;
          if (a.hero) s = Math.max(s, heroMin);
          return (
            <g
              key={a.key}
              transform={`translate(${p.x} ${p.y})`}
              style={{ filter: tone }}
            >
              {a.draw(s, q.x < p.x, back)}
            </g>
          );
        })}
    </>
  );
};

const SideLight: React.FC<{
  f: number;
  color: string;
  side?: "l" | "r";
  o?: number;
  id: string;
}> = ({ f, color, side = "l", o = 0.35, id }) => (
  <>
    <defs>
      <radialGradient
        id={`rp-${id}`}
        cx={side === "l" ? "0.08" : "0.92"}
        cy="0.45"
        r="0.9"
      >
        <stop
          offset="0"
          stopColor={color}
          stopOpacity={o * (0.88 + 0.12 * sn(f, 2.3))}
        />
        <stop offset="1" stopColor={color} stopOpacity={0} />
      </radialGradient>
    </defs>
    <rect
      width={VW}
      height={VH}
      fill={`url(#rp-${id})`}
      style={{ mixBlendMode: "screen" }}
    />
  </>
);

/** the card as he holds it in a close-up (held between his fists) */
const HeldCard: React.FC<{ f: number }> = ({ f }) => (
  <g>
    <rect
      x={-120}
      y={-80}
      width={240}
      height={150}
      rx={8}
      fill="#fff6e0"
      stroke="#c8972e"
      strokeWidth={8}
    />
    <rect
      x={-104}
      y={-64}
      width={208}
      height={118}
      rx={4}
      fill="none"
      stroke="#c8972e"
      strokeWidth={3}
    />
    <circle
      cx={0}
      cy={-5}
      r={150}
      fill="#ffd27a"
      opacity={0.22 + 0.06 * sn(f, 3)}
      style={{ mixBlendMode: "screen" }}
    />
    {[-28, 18].map((y, i) => (
      <path
        key={i}
        d={`M ${70 - i * 6} ${y} q -20 -12 -40 0 t -40 0 t -40 0`}
        fill="none"
        stroke="#a8741a"
        strokeWidth={6}
        strokeLinecap="round"
      />
    ))}
  </g>
);

const FaceCU: React.FC<{
  f: number;
  a: number;
  b: number;
  p: Partial<FrontPose>;
  warm?: string;
  o?: number;
  push?: number;
  s0?: number;
  held?: boolean;
  id: string;
}> = ({
  f,
  a,
  b,
  p,
  warm = "#ffb070",
  o = 0.3,
  push = 0.22,
  s0 = 1.75,
  held,
  id,
}) => {
  const k = ck(f, a, b);
  const s = s0 + push * io(k);
  return (
    <>
      <rect width={VW} height={VH} fill="#1a1430" opacity={0.42} />
      <g
        transform={`translate(${VW / 2 + sn(f, 46) * 12} ${1560 + sn(f, 53) * 6})`}
      >
        <MusafirFront
          x={0}
          y={0}
          s={s}
          look={MAN}
          pose={{ t: f / 30, eyeOpen: blink(f, 7), ...p }}
          light="r"
          held={held ? <HeldCard f={f} /> : undefined}
        />
      </g>
      <SideLight f={f} color={warm} side="r" o={o} id={id} />
      <SideLight f={f} color="#7a8cff" side="l" o={0.16} id={`${id}c`} />
    </>
  );
};

/** The card full screen with the testimony in Arabic lighting up right to left (2D insert). */
const SHAHADA = [
  "أَشْهَدُ أَنْ لَا إِلٰهَ إِلَّا ٱللّٰهُ",
  "وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ",
];
const CardInsert: React.FC<{ f: number }> = ({ f }) => {
  const a = T.gawahi;
  const b = T.ots5;
  const k = ck(f, a, b);
  const s = 1.0 + 0.1 * io(k);
  const l1 = ck(f, a + 4, T.muhammad - 4);
  const l2 = ck(f, T.muhammad - 2, b - 10);
  const W2 = 920;
  const H2 = 600;
  return (
    <>
      <defs>
        <radialGradient id="rp-cardbg" cx="0.5" cy="0.45" r="0.75">
          <stop offset="0" stopColor="#7a4a3a" />
          <stop offset="0.6" stopColor="#2a1c3a" />
          <stop offset="1" stopColor="#120c22" />
        </radialGradient>
        <linearGradient id="rp-paper" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fffaf0" />
          <stop offset="1" stopColor="#f0ddb0" />
        </linearGradient>
        <clipPath id="rp-l1">
          <rect
            x={VW / 2 + W2 / 2 - W2 * l1}
            y={-2000}
            width={W2 * l1 + 10}
            height={4000}
          />
        </clipPath>
        <clipPath id="rp-l2">
          <rect
            x={VW / 2 + W2 / 2 - W2 * l2}
            y={-2000}
            width={W2 * l2 + 10}
            height={4000}
          />
        </clipPath>
      </defs>
      <rect width={VW} height={VH} fill="url(#rp-cardbg)" />
      {/* slow light rays behind the card */}
      <g
        transform={`translate(${VW / 2} ${VH * 0.44}) rotate(${f * 0.25})`}
        style={{ mixBlendMode: "screen" }}
      >
        {Array.from({ length: 14 }, (_, i) => (
          <path
            key={i}
            d="M 0 0 L -60 -1300 L 60 -1300 Z"
            fill="#ffcf7a"
            opacity={0.07 + 0.03 * sn(f, 7, i)}
            transform={`rotate(${(i * 360) / 14})`}
          />
        ))}
      </g>
      <g
        transform={`translate(${VW / 2} ${VH * 0.44}) scale(${s}) rotate(${-2 + 2 * sn(f, 40)})`}
      >
        <circle
          r={560}
          fill="#ffcf7a"
          opacity={0.18 + 0.05 * sn(f, 4)}
          style={{ mixBlendMode: "screen" }}
        />
        <rect
          x={-W2 / 2}
          y={-H2 / 2}
          width={W2}
          height={H2}
          rx={18}
          fill="url(#rp-paper)"
          stroke="#c8972e"
          strokeWidth={16}
        />
        <rect
          x={-W2 / 2 + 30}
          y={-H2 / 2 + 30}
          width={W2 - 60}
          height={H2 - 60}
          rx={10}
          fill="none"
          stroke="#c8972e"
          strokeWidth={4}
        />
        {[
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ].map(([x, y], i) => (
          <g
            key={i}
            transform={`translate(${x * (W2 / 2 - 58)} ${y * (H2 / 2 - 58)})`}
          >
            <path d="M 0 -22 L 22 0 L 0 22 L -22 0 Z" fill="#c8972e" />
            <circle r={7} fill="#fff6e0" />
          </g>
        ))}
      </g>
      {/* the two lines: faint first, then lit in gold as the narrator says them */}
      {SHAHADA.map((line, i) => (
        <g
          key={i}
          transform={`translate(0 ${(VH * 0.44 - 1) * 1 + (i ? 120 : -70) * s})`}
        >
          <text
            x={VW / 2}
            y={0}
            textAnchor="middle"
            direction="rtl"
            fontFamily="AmiriQuran, 'DejaVu Sans'"
            fontSize={i ? 70 : 84}
            fill="#d9c7a0"
          >
            {line}
          </text>
          <g clipPath={`url(#rp-l${i + 1})`}>
            <text
              x={VW / 2}
              y={0}
              textAnchor="middle"
              direction="rtl"
              fontFamily="AmiriQuran, 'DejaVu Sans'"
              fontSize={i ? 70 : 84}
              fill="#7a4a08"
              style={{ filter: "drop-shadow(0 0 10px rgba(255,200,90,0.9))" }}
            >
              {line}
            </text>
          </g>
        </g>
      ))}
      <g style={{ mixBlendMode: "screen" }}>
        <DustMotes t={f / 30} x={0} y={200} w={VW} h={1500} n={30} o={0.55} />
      </g>
    </>
  );
};

const Picture: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
  useAmiriQuran();
  const t = f / 30;
  const kind = kindAt(f);
  const id = sidAt(f);
  const talkA = Math.abs(ctx.talk("aadmi"));
  return (
    <>
      <CutOuts f={f} ctx={ctx} />
      {kind === "cu" && id === "s3-sawaal" && (
        <FaceCU
          id="c3"
          f={f}
          a={T.nahi1 - 6}
          b={B("s3-sawaal")}
          warm="#8a7cff"
          o={0.2}
          p={{
            brow: -0.9,
            lookY: 0.5 + 0.2 * ck(f, T.nahi2, T.nahi2 + 20),
            lookX: -0.1,
            mouth: "sad",
            talk: talkA,
            tilt: 6 + 6 * ck(f, T.nahi2, T.nahi2 + 20),
            turn: -0.08,
            tear: ck(f, T.nahi2 - 4, B("s3-sawaal")),
            eyeOpen: f > T.nahi2 + 30 ? 0.35 : 1,
          }}
        />
      )}
      {kind === "cu" && id === "s4-neki" && (
        <FaceCU
          id="c4"
          f={f}
          a={T.zulm}
          b={A("s5-parchi")}
          warm="#ffc070"
          o={0.4}
          p={{
            brow: 0.8,
            wide: 0.7,
            lookY: -0.6,
            lookX: 0.05,
            mouth: "open",
            tilt: -4,
            turn: 0.06,
            tear: 0.4,
          }}
        />
      )}
      {kind === "card" && <CardInsert f={f} />}
      {kind === "cu" && id === "s6-tarazu" && (
        <FaceCU
          id="c6"
          f={f}
          a={A("s6-tarazu")}
          b={T.palde}
          warm="#ffc070"
          o={0.42}
          held
          p={{
            brow: 0.6,
            wide: 0.6,
            lookY: 0.45,
            lookX: 0,
            mouth: "open",
            talk: talkA,
            tilt: 3 + 3 * sn(f, 20),
            turn: 0.04,
            hands: "letter",
            handsUp: 1,
            holdW: 150,
          }}
        />
      )}
      {kind === "cu" && id === "s8-end" && (
        <FaceCU
          id="c8"
          f={f}
          a={A("s8-end")}
          b={B("s8-end") + 120}
          warm="#ffc070"
          o={0.5}
          s0={1.85}
          push={0.12}
          p={{
            brow: 0.5,
            lookY: -0.3,
            lookX: 0,
            mouth: "smile",
            tilt: 3 + sn(f, 40) * 2,
            turn: -0.05,
            tear: 0.7,
            eyeOpen:
              f > A("s8-end") + 50
                ? 0.25 + 0.75 * blink(f, 7) * 0
                : blink(f, 7),
          }}
        />
      )}
      {/* air: silver motes on the dusk plain, gold after the card wins */}
      {kind === "w" && (
        <g style={{ mixBlendMode: "screen" }}>
          <DustMotes
            t={t}
            x={0}
            y={160}
            w={VW}
            h={1600}
            n={34}
            o={0.35 + 0.25 * warmAt(f)}
          />
        </g>
      )}
      {/* a warm wash after "bhaari" */}
      {kind === "w" && warmAt(f) > 0.05 && (
        <rect
          width={VW}
          height={VH}
          fill="#ffb060"
          opacity={0.08 * warmAt(f)}
          style={{ mixBlendMode: "screen" }}
        />
      )}
      {/* soft dissolve on every cut (0.5 s): a gold flash into the card, dusk elsewhere */}
      {CUTS.map((c) =>
        f > c - 8 && f < c + 8 ? (
          <rect
            key={c}
            width={VW}
            height={VH}
            fill={c === T.gawahi || c === T.bhaari ? "#fff2d0" : "#0c0a1a"}
            opacity={0.55 * (1 - Math.abs(f - c) / 8)}
          />
        ) : null,
      )}
    </>
  );
};

// ------------------------------------------------------------------ overlay
const textStyle = (size: number, color = "#ffd25a"): React.CSSProperties => ({
  fontFamily: "Inter, 'DejaVu Sans', sans-serif",
  fontWeight: 900,
  fontSize: size,
  color,
  textAlign: "center",
  WebkitTextStroke: `${Math.round(size / 9)}px #140e20`,
  paintOrder: "stroke fill",
  textShadow: "0 8px 18px rgba(0,0,0,0.5)",
});
const END = A("s8-end") + 6;
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const q1 = T.aadmi + 20;
  return (
    <AbsoluteFill>
      {f < q1 && (
        <AbsoluteFill
          style={{
            alignItems: "center",
            paddingTop: 250,
            opacity: interpolate(f, [0, 6, q1 - 8, q1], [0, 1, 1, 0]),
          }}
        >
          <div style={textStyle(110)}>
            {tr(lang, {
              ur: "99 register… 1 parchi",
              en: "99 scrolls… 1 card",
            })}
          </div>
        </AbsoluteFill>
      )}
      {f >= A("s2-register") + 20 && f < B("s2-register") && (
        <AbsoluteFill
          style={{
            alignItems: "center",
            paddingTop: 300,
            opacity: interpolate(
              f,
              [
                A("s2-register") + 20,
                A("s2-register") + 30,
                B("s2-register") - 10,
                B("s2-register"),
              ],
              [0, 1, 1, 0],
            ),
          }}
        >
          <div
            style={{
              ...textStyle(46, "#f2eaff"),
              WebkitTextStroke: "5px #140e20",
            }}
          >
            Jami` at-Tirmidhi 2639
          </div>
        </AbsoluteFill>
      )}
      {f >= END && (
        <AbsoluteFill
          style={{
            alignItems: "center",
            paddingTop: 230,
            opacity: Math.min(1, (f - END) / 10),
          }}
        >
          <div style={{ ...textStyle(98), maxWidth: 960, lineHeight: 1.08 }}>
            {tr(lang, {
              ur: "Allah ke naam se bhaari kuch nahi.",
              en: "Nothing is heavier than the Name of Allah.",
            })}
          </div>
          <div
            style={{
              ...textStyle(34, "#f2eaff"),
              WebkitTextStroke: "4px #140e20",
              marginTop: 24,
              maxWidth: 900,
            }}
          >
            Jami` at-Tirmidhi 2639 (Sahih)
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (nominal frames, real CC0 recordings)
const s = (file: string, at: number, volume: number, until?: number) => ({
  file: `sfx/real/${file}`,
  at,
  volume,
  ...(until !== undefined ? { until } : {}),
});
const SFX: FilmVisuals["sfx"] = [
  s("storm-wind.mp3", 0, 0.14, B("s4-neki")),
  s("crowd-murmur.mp3", 0, 0.16, A("s2-register") + 20),
  s("heartbeat-slow.mp3", T.aadmi, 0.28, B("s1-hook") + 30),
  s("paper.mp3", T.khulenge - 2, 0.45),
  s("paper.mp3", T.khulenge + 14, 0.3),
  s("storm-wind.mp3", T.har, 0.22, B("s2-register")),
  s("rumble.mp3", A("s3-sawaal"), 0.28),
  s("heartbeat-slow.mp3", T.nahi1 - 6, 0.3, B("s3-sawaal")),
  s("magic-shimmer.mp3", T.neki - 4, 0.4),
  s("breeze.mp3", T.neki, 0.2, B("s5-parchi")),
  s("magic-shimmer.mp3", CARD_ARRIVE - 6, 0.3),
  s("magic-shimmer.mp3", T.gawahi, 0.22),
  s("rumble.mp3", T.palde, 0.35),
  s("chain-jingle.mp3", T.palde + 30, 0.35),
  s("magic-shimmer.mp3", T.doosre + 20, 0.3),
  s("chain-jingle.mp3", T.halke + 4, 0.3),
  s("boom.mp3", T.bhaari, 0.42),
  s("crowd-gasps.mp3", T.bhaari + 4, 0.22),
  s("magic-shimmer.mp3", T.kyunki, 0.3),
  s("breeze.mp3", T.kyunki, 0.18, B("s8-end") + 120),
];

// ------------------------------------------------------------------ scenes
const scene = (id: Sid): SceneVisual => ({
  nominal: [A(id), B(id)],
  beats: [0, 1, 2, 3]
    .map((i) => L[`${id}#${i}`])
    .filter((x): x is number => x !== undefined),
  world: (f, ctx) => <World f={f} ctx={ctx} />,
  render: (f, ctx) => <Picture f={f} ctx={ctx} />,
});

/** Solid parts the camera must stay out of: the scale's pillar and base [x0, x1, y0, y1, z0, z1] (frame check). */
const SOLIDS: [number, number, number, number, number, number][] = [
  [
    MIZAN_AT[0] - 3.4,
    MIZAN_AT[0] + 3.4,
    0,
    1.5,
    MIZAN_AT[2] - 3.4,
    MIZAN_AT[2] + 3.4,
  ],
];

export const registerParchiVisuals: FilmVisuals = {
  inspect: (f, ctx) => ({
    closeUp: kindAt(f) !== "w",
    shot: shotAt(f),
    actors: actorsAt(f, ctx).map(({ key, at, h, face, to }) => ({
      key,
      at,
      h: manPose(f, ctx).kneel ? h * 0.7 : h,
      face,
      to,
    })),
    solids: scaleOn(f) ? SOLIDS : [],
  }),
  scenes: Object.fromEntries(SIDS.map((id) => [id, scene(id)])),
  sfx: SFX,
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
};
