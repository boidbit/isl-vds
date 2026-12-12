// Jannat mein jaane wala aakhri aadmi (jannat-ka-aakhri-aadmi): Sahih al-Bukhari 6571, Sahih Muslim 186.
// Hybrid 3D, one three.js world (Jannat3D, tasawwur) along -z: the red glow of the chasm behind (the Fire is never
// shown, only red light, smoke and embers), a burnt path turning to grass, a pearl gate; through it Jannat "seems
// full" (tiers of palaces packed edge to edge); beyond it a garden as wide as the world. One ordinary unnamed man
// (faceKey 6301) crawls out, walks to the gate, comes back twice, and is shown his share; his robe turns white inside.
// v2 (owner 2026-12-12: "ek bar dekhega to samajh nahi aayegi"): every line shows its own idea: the Hadith badge on
// the first words, the packed city for "bhari hui", the walk away from the gate and back, the Earth x1 -> x10 for
// "duniya jitni… das guna", and the open Sahih al-Bukhari for "Rasoolullah ﷺ muskuraye".
// Islamic rules: Allah's words are reported by the narrator only (no light "speaking", no figure); the Prophet ﷺ is
// not shown in any form (his smile is told over the open book of the Hadith); no angels.
// Nominal frames = the Urdu voice (JannatAakhriClock.ts); `P(id, line, frac)` = a point inside a spoken line.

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
  Chasm,
  GardenWorld,
  HisPalace,
  JannatSky,
  PathGround,
  PearlGate,
} from "../../three-d/library/Jannat3D";
import { L, R } from "./JannatAakhriClock";
import TIMING from "../../../public/voice/jannat-ka-aakhri-aadmi/timing.json";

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
const P = (id: Sid, i: number, k: number) =>
  LN(id, i) + Math.round(LEN(id, i) * k);
const ck = (f: number, a: number, b: number) =>
  Math.max(0, Math.min(1, (f - a) / Math.max(1, b - a)));
const io = (k: number) =>
  k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
const oc = (k: number) => 1 - Math.pow(1 - k, 3);
const sn = (f: number, p: number, ph = 0) => Math.sin(f / p + ph);
const inR = (f: number, a: number, b: number) => f >= a && f < b;
const sh = (pos: V3, at: V3, fov = 42): Shot => ({ pos, at, fov });
const lerp3 = (a: V3, b: V3, k: number): V3 => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
  a[2] + (b[2] - a[2]) * k,
];

// ------------------------------------------------------------------ the beats (on the narrator's words, Urdu word times)
const T = {
  jahannam: P("s1-hook", 0, 0.38), // "Jahannam se sabse aakhir mein"
  crane: P("s1-hook", 0, 0.8), // "ghisat-ta hua niklega"
  utha: P("s2-hukm", 0, 0.1), // "Allah farmayega"
  jaao: P("s2-hukm", 0, 0.4), // "jaao, Jannat mein"
  lagega: P("s3-bhari", 0, 0.33), // "use lagega"
  bhari: P("s3-bhari", 0, 0.57), // "Jannat bhari hui hai"
  laut: P("s3-bhari", 0, 0.72), // "Laut kar kahega:"
  aadmi: LN("s3-bhari", 1), // the man: "Ae mere Rab! Wo to bhari hui hai."
  jaao3: P("s3-bhari", 2, 0.34), // "Allah phir farmayega: jaao."
  phirJa: P("s3-bhari", 2, 0.55), // "Wo phir jaakar"
  lautAa: P("s3-bhari", 2, 0.8), // "laut aayega"
  tumhare: P("s5-dasguna", 0, 0.29), // "tumhare liye"
  duniya: P("s5-dasguna", 0, 0.45), // "duniya jitni"
  das: P("s5-dasguna", 0, 0.74), // "aur uski das guna Jannat hai"
  cu6: P("s6-mazaak", 0, 0.38),
  book: LN("s7-muskaan", 0), // "Ye sunate hue Rasoolullah ﷺ khul kar muskuraye."
  darja: LN("s7-muskaan", 1), // "Ye Jannat waalon ka sabse chhota darja hoga."
};

// ------------------------------------------------------------------ the man (faceKey 6301 in LOOKS-LOG)
const FACE = makeFace(6301, { age: 0.36 });
const ASH: Partial<Look> = {
  ...FACE,
  robe: "#a8a196",
  robeShade: "#7a746a",
  sash: "#5a554e",
  headwear: "cap",
  turban: "#8c867c",
  turbanShade: "#6a655d",
  build: 0.9,
  height: 1,
};
const WHITE: Partial<Look> = {
  ...ASH,
  robe: "#f6f2e8",
  robeShade: "#d4cec0",
  sash: "#d8b860",
  turban: "#fbf8f0",
  turbanShade: "#ddd6c8",
};
const inGarden = (f: number) => f >= A("s6-mazaak");
const lookAt = (f: number) => (inGarden(f) ? WHITE : ASH);

// ------------------------------------------------------------------ staging (metres; the chasm at +z, the gate at z = -70)
const PALACE: V3 = [7, 0, -185];
const GARDEN_AT: V3 = [3, 0, -132];
/** z along the path at the gate (s3): comes in, stops before the full gate, turns and walks back; goes again, comes back */
const S3_KEYS = (): [number, number][] => [
  [A("s3-bhari"), -46],
  [T.lagega + 4, -57],
  [T.laut, -57],
  [T.aadmi, -53.5],
  [T.jaao3, -53.5],
  [T.phirJa + 12, -60],
  [T.lautAa, -60],
  [B("s3-bhari"), -51],
];
const keyZ = (f: number, keys: [number, number][]) => {
  for (let i = 0; i < keys.length - 1; i++) {
    const [a, za] = keys[i];
    const [b, zb] = keys[i + 1];
    if (f <= b) return za + (zb - za) * io(ck(f, a, b));
  }
  return keys[keys.length - 1][1];
};
const manAt = (f: number): V3 => {
  if (f < A("s2-hukm")) return [0, 0, 7.2 - 4.2 * ck(f, 0, B("s1-hook"))];
  if (f < A("s3-bhari"))
    return [0.2, 0, 3 - 9 * ck(f, T.jaao - 6, B("s2-hukm") + 20)];
  if (f < A("s5-dasguna")) return [0.3, 0, keyZ(f, S3_KEYS())];
  if (f < A("s6-mazaak")) return [0.3, 0, -57.5];
  if (f < T.darja - 4) return GARDEN_AT;
  const k = ck(f, T.darja - 4, B("s7-muskaan") + 330);
  return lerp3([3.5, 0, -133], [6, 0, -163], k);
};
const dzAt = (f: number) => manAt(f + 2)[2] - manAt(f - 2)[2];
const crawling = (f: number) => f < T.utha + 14;
const walking = (f: number) =>
  !crawling(f) &&
  ((f < A("s5-dasguna") && f >= T.jaao - 6 && Math.abs(dzAt(f)) > 0.05) ||
    f >= T.darja - 4);
/** which way he faces (x, z) */
const faceAt = (f: number): V3 => {
  if (f >= T.darja - 4) {
    const a = manAt(f);
    const d = [PALACE[0] - a[0], PALACE[2] - a[2]];
    const n = Math.hypot(d[0], d[1]) || 1;
    return [d[0] / n, 0, d[1] / n];
  }
  if (f >= A("s3-bhari") && f < A("s5-dasguna") && dzAt(f) > 0.05)
    return [0, 0, 1]; // walking back, away from the gate
  return [0, 0, -1];
};

const gloryAt = (f: number) =>
  f < A("s2-hukm")
    ? 0
    : f < A("s3-bhari")
      ? 0.35 * ck(f, A("s2-hukm"), B("s2-hukm"))
      : f < A("s5-dasguna")
        ? 0.45
        : 0.45 + 0.55 * io(ck(f, A("s5-dasguna") + 10, T.duniya + 20));
const fullAt = (f: number) =>
  f < A("s3-bhari")
    ? 0.25
    : f < A("s5-dasguna")
      ? Math.max(0.25, oc(ck(f, T.lagega - 6, T.bhari)))
      : 1 - io(ck(f, T.tumhare, T.duniya));

// ------------------------------------------------------------------ shots
type Kind = "w" | "cu" | "book";
type Seg = {
  a: number;
  b: number;
  kind: Kind;
  s0: Shot;
  s1: Shot;
  hero?: number;
  follow?: boolean; // s0/s1 positions are offsets from the man
  side?: boolean; // side tracking along z with the man
};
const CU_GATE = sh([-2.2, 1.6, -50], [0, 7, -80], 40);
const CU_GARDEN = sh([3, 1.7, -127], [-14, 6, -200], 42);
const SEGS: Seg[] = [
  // s1: the lens in the burnt dirt: he crawls towards us out of the red glow, smoke and embers
  {
    a: 0,
    b: T.crane,
    kind: "w",
    s0: sh([0.7, 0.32, 0.4], [0, 0.75, 9], 46),
    s1: sh([0.45, 0.36, -0.3], [0, 0.9, 7], 44),
  },
  // ... crane up and back: one small man before the red glow
  {
    a: T.crane,
    b: B("s1-hook"),
    kind: "w",
    s0: sh([0.6, 0.5, -0.6], [0, 0.9, 6], 46),
    s1: sh([2.6, 6.5, -7], [0, 0.8, 4], 50),
    hero: 150,
  },
  // s2: behind him as he gets up and walks; the gate of Jannat ahead
  {
    a: A("s2-hukm"),
    b: B("s2-hukm"),
    kind: "w",
    follow: true,
    s0: sh([0.5, 1.5, 3.6], [-0.6, 1.7, -12], 46),
    s1: sh([0.5, 1.7, 3.4], [-1.2, 2.6, -26], 44),
  },
  // s3: he reaches the gate (from behind)
  {
    a: A("s3-bhari"),
    b: T.lagega,
    kind: "w",
    s0: sh([0.6, 1.7, -38], [0, 7, -72], 54),
    s1: sh([0.5, 1.8, -47], [0, 7.5, -72], 52),
  },
  // ... over his shoulder INTO the gate: palaces packed edge to edge, no place left ("bhari hui hai"); push in
  {
    a: T.lagega,
    b: T.laut,
    kind: "w",
    s0: sh([1.0, 1.8, -53.6], [0, 8.5, -90], 52),
    s1: sh([0.75, 2.0, -55.2], [0, 10, -96], 42),
    hero: 300,
  },
  // ... from the front: he turns away from the gate and walks back towards us ("laut kar kahega")
  {
    a: T.laut,
    b: T.aadmi - 4,
    kind: "w",
    s0: sh([0.5, 1.5, -48.4], [0.3, 1.5, -58], 46),
    s1: sh([0.6, 1.5, -49.2], [0.3, 1.5, -58], 44),
  },
  // ... his face: "Ae mere Rab! Wo to bhari hui hai."
  { a: T.aadmi - 4, b: T.jaao3, kind: "cu", s0: CU_GATE, s1: CU_GATE },
  // ... from the side, tracking: he goes to the gate again, stops, and comes back
  {
    a: T.jaao3,
    b: B("s3-bhari"),
    kind: "w",
    side: true,
    s0: sh([1.6, 4.6, 9], [0.3, 3.2, -12], 46),
    s1: sh([1.2, 4.8, 9], [0.3, 3.4, -12], 46),
    hero: 240,
  },
  // s5: behind him, low, the full gate before him ...
  {
    a: A("s5-dasguna"),
    b: T.tumhare,
    kind: "w",
    s0: sh([1.0, 1.6, -53.8], [0, 5, -80], 46),
    s1: sh([0.9, 2.6, -54.4], [0, 5.5, -82], 46),
  },
  // ... the crane up over the gate to cloud height: the garden to the horizon (Earth x1 -> x10 in the sky)
  {
    a: T.tumhare,
    b: B("s5-dasguna"),
    kind: "w",
    s0: sh([0.9, 2.6, -54.4], [0, 5.5, -82], 46),
    s1: sh([-6, 78, -38], [0, 0, -380], 58),
    hero: 60,
  },
  // s6: inside, low angle from in front: he stands with arms out under the sky, robe now white
  {
    a: A("s6-mazaak"),
    b: T.cu6,
    kind: "w",
    s0: sh([1.8, 0.5, -137.8], [3, 1.9, -132], 50),
    s1: sh([2.5, 0.55, -137.0], [3, 2.1, -132], 46),
  },
  // ... his face, laughing and crying: "Kya aap mujhse mazaak karte hain…"
  { a: T.cu6, b: B("s6-mazaak"), kind: "cu", s0: CU_GARDEN, s1: CU_GARDEN },
  // s7: the open Sahih al-Bukhari, the Hadith number lit: "Ye sunate hue Rasoolullah ﷺ khul kar muskuraye"
  { a: A("s7-muskaan"), b: T.darja - 4, kind: "book", s0: CU_GARDEN, s1: CU_GARDEN },
  // ... behind him: he walks to his own palace (held through the platform ending)
  {
    a: T.darja - 4,
    b: B("s7-muskaan") + 420,
    kind: "w",
    follow: true,
    s0: sh([-1.2, 2.4, 7], [1.5, 2.2, -30], 48),
    s1: sh([-0.8, 2.2, 5.5], [1.5, 2.6, -30], 46),
    hero: 260,
  },
];
const segAt = (f: number) =>
  SEGS.find((s) => f >= s.a && f < s.b) ?? SEGS[SEGS.length - 1];
const kindAt = (f: number): Kind => segAt(f).kind;

const shotAt = (f: number): Shot => {
  const s = segAt(f);
  let m = moveShot(f, s.a, s.b, s.s0, s.s1);
  if (s.follow || s.side) {
    const me = manAt(f);
    const x = s.side ? 0 : me[0];
    m = {
      ...m,
      pos: [x + m.pos[0], m.pos[1], me[2] + m.pos[2]],
      at: [x + m.at[0], m.at[1], me[2] + m.at[2]],
    };
  }
  return {
    ...m,
    pos: [
      m.pos[0] + sn(f, 29) * 0.016,
      m.pos[1] + sn(f, 37) * 0.012,
      m.pos[2] + sn(f, 43) * 0.012,
    ],
  };
};
const CUTS = SEGS.map((s) => s.a).filter((a) => a > 0);

const focusAt = (f: number): [V3, number] => {
  const s = shotAt(f);
  if (inR(f, T.tumhare, B("s5-dasguna"))) return [s.at, 400];
  if (inR(f, T.lagega, T.laut)) return [[0, 8, -85], 40]; // the packed city sharp
  if (inR(f, A("s3-bhari"), T.lagega) || inR(f, A("s5-dasguna"), T.tumhare))
    return [[0, 6, -70], 40];
  const m = manAt(f);
  return [[m[0], 1.2, m[2]], f >= T.darja - 4 ? 40 : 6];
};

// ------------------------------------------------------------------ the man
const pose = (f: number, p: Partial<MusafirPose>, seed = 0): MusafirPose => ({
  ...BASE_POSE,
  time: f / 30,
  eyeOpen: blink(f, seed),
  ...p,
});
const manPose = (f: number, ctx: SceneCtx): Partial<MusafirPose> => {
  const id = sidAt(f);
  const talk = Math.abs(ctx.talk("aadmi"));
  if (crawling(f)) {
    // on hands and knees, dragging himself forward; on "Allah farmayega" he lifts his head
    const up = ck(f, T.utha - 6, T.utha + 14);
    const c = f / 7;
    return {
      kneel: 0.95 - 0.1 * up,
      lean: 42 - 30 * up + 4 * Math.sin(c),
      headTilt: -18 - 10 * up,
      armF: [78 + 26 * Math.sin(c), 14],
      armB: [78 + 26 * Math.sin(c + Math.PI), 14],
      brow: -0.9,
      mouth: "pant",
      sweat: 0.7,
      look: 0,
    };
  }
  if (walking(f)) {
    const inside = f >= A("s6-mazaak");
    const back = dzAt(f) > 0.05;
    return {
      walk: 1,
      step: f / (inside ? 4.6 : 5.2),
      lean: inside ? 2 : back ? 8 : 5,
      headTilt: inside ? -4 : back ? 12 : 2,
      armF: [20, 24],
      armB: [16, 22],
      brow: inside ? 0.6 : back ? -0.9 : -0.3,
      mouth: inside ? "smile" : "sad",
      look: 0,
    };
  }
  if (id === "s2-hukm")
    // getting up
    return {
      kneel: 0.9 * (1 - ck(f, T.utha + 14, T.jaao - 6)),
      lean: 10,
      headTilt: -14,
      armF: [40, 30],
      armB: [30, 20],
      brow: 0.3,
      mouth: "open",
      look: 0,
    };
  if (id === "s3-bhari") {
    // before the full gate: he stops, hands drop, his shoulders sink
    const sink = ck(f, T.lagega, T.bhari + 10);
    return {
      lean: -4 + 10 * sink,
      headTilt: -14 + 10 * sink + 3 * sn(f, 19),
      armF: [26 - 14 * sink + 20 * talk, 30],
      armB: [12, 14],
      brow: -0.3 - 0.6 * sink,
      mouth: "sad",
      talk,
      look: 0,
    };
  }
  if (id === "s5-dasguna") {
    const w = ck(f, T.duniya, T.das);
    return {
      lean: -6 * w,
      headTilt: -12 - 14 * w,
      armF: [20 + 60 * w, 30],
      armB: [10 + 50 * w, 30],
      brow: 0.9 * w,
      mouth: "open",
      look: 0,
    };
  }
  // s6: arms wide under the sky, laughing
  return {
    lean: -8,
    headTilt: -22 + 4 * sn(f, 11),
    armF: [120 + 10 * sn(f, 9), 10],
    armB: [110 + 10 * sn(f, 9, 1), 10],
    brow: 0.8,
    mouth: "smile",
    talk,
    look: 0,
  };
};

type Actor = {
  key: string;
  at: V3;
  h: number;
  face: V3;
  hero?: boolean;
  draw: (s: number, flip: boolean, back: boolean) => React.ReactNode;
};
const actorsAt = (f: number, ctx: SceneCtx): Actor[] => [
  {
    key: "man",
    at: manAt(f),
    h: 1.76,
    face: faceAt(f),
    hero: true,
    draw: (s, flip, back) => (
      <Musafir
        x={0}
        y={0}
        scale={s / 370}
        flip={flip}
        look={lookAt(f)}
        pose={pose(f, manPose(f, ctx), 7)}
        light="r"
        noShadow
        back={back}
      />
    ),
  },
];

// ------------------------------------------------------------------ 3D world
const World: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const shot = shotAt(f);
  const [focus, range] = focusAt(f);
  const g = gloryAt(f);
  const m = manAt(f);
  const fogC = g > 0.6 ? "#d8ecf4" : g > 0.2 ? "#6a4a3e" : "#2a1210";
  return (
    <>
      <CameraRig shot={shot} />
      <fog attach="fog" args={[fogC, 30 + 200 * g, 220 + 1500 * g]} />
      <JannatSky glory={g} />
      {f < A("s5-dasguna") && <Chasm t={t} k={1 - 0.6 * g} />}
      <PathGround />
      <PearlGate
        t={t}
        full={fullAt(f)}
        open={1}
        walls={1 - ck(f, A("s5-dasguna"), A("s5-dasguna") + 30)}
      />
      <GardenWorld t={t} />
      <HisPalace at={PALACE} t={t} />
      <Blob x={m[0]} z={m[2]} r={0.5} opacity={0.32} />
      <PostFX
        focus={focus}
        range={range}
        bloom={0.6 + 0.4 * g}
        saturation={0.15 + 0.1 * g}
        contrast={0.16}
        brightness={0.01 + 0.03 * g}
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
  const g = gloryAt(f);
  const tone =
    f < A("s3-bhari")
      ? `brightness(0.86) sepia(0.25) saturate(1.1) hue-rotate(-10deg)`
      : `brightness(${0.95 + 0.1 * g}) sepia(${0.04 + 0.1 * g})`;
  return (
    <>
      {actorsAt(f, ctx).map((a) => {
        const p = project(cam, a.at, VW, VH);
        if (!p.inFront || p.dist < 0.6) return null;
        const q = project(
          cam,
          [a.at[0] + a.face[0], 0, a.at[2] + a.face[2]],
          VW,
          VH,
        );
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
        id={`ja-${id}`}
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
      fill={`url(#ja-${id})`}
      style={{ mixBlendMode: "screen" }}
    />
  </>
);

const FaceCU: React.FC<{
  f: number;
  a: number;
  b: number;
  p: Partial<FrontPose>;
  look: Partial<Look>;
  warm: string;
  cool: string;
  dim: number;
  id: string;
}> = ({ f, a, b, p, look, warm, cool, dim, id }) => {
  const s = 1.75 + 0.2 * io(ck(f, a, b));
  return (
    <>
      <rect width={VW} height={VH} fill="#1a1420" opacity={dim} />
      <g
        transform={`translate(${VW / 2 + sn(f, 46) * 12} ${1560 + sn(f, 53) * 6})`}
      >
        <MusafirFront
          x={0}
          y={0}
          s={s}
          look={look}
          pose={{ t: f / 30, eyeOpen: blink(f, 7), ...p }}
          light="r"
        />
      </g>
      <SideLight f={f} color={warm} side="r" o={0.38} id={id} />
      <SideLight f={f} color={cool} side="l" o={0.18} id={`${id}c`} />
    </>
  );
};

/** embers rising from the chasm (2D, in the first shots) */
const Embers: React.FC<{ f: number; o: number }> = ({ f, o }) => (
  <g style={{ mixBlendMode: "screen" }} opacity={o}>
    {Array.from({ length: 34 }, (_, i) => {
      const sp = 3 + ((i * 37) % 11) * 0.5;
      const y = VH - ((f * sp + i * 173) % (VH + 200));
      const x = ((i * 271) % VW) + 30 * Math.sin(f / 17 + i);
      const r = 3 + (i % 4) * 1.6;
      return (
        <circle
          key={i}
          cx={x}
          cy={y}
          r={r}
          fill={i % 3 ? "#ff8a2a" : "#ffd060"}
          opacity={0.5 + 0.5 * Math.sin(f / 3 + i)}
        />
      );
    })}
  </g>
);

/** The earth as a small globe (2D): blue sea, green land, white clouds, a soft rim of light. */
const Globe: React.FC<{ r: number; f: number; id: string }> = ({ r, f, id }) => (
  <g>
    <defs>
      <radialGradient id={`gl-${id}`} cx="0.38" cy="0.35" r="0.75">
        <stop offset="0" stopColor="#7cc8ff" />
        <stop offset="0.6" stopColor="#2a78d0" />
        <stop offset="1" stopColor="#123a80" />
      </radialGradient>
      <clipPath id={`gc-${id}`}>
        <circle r={r} />
      </clipPath>
    </defs>
    <circle r={r * 1.18} fill="#bfe6ff" opacity={0.35} />
    <circle r={r} fill={`url(#gl-${id})`} />
    <g
      clipPath={`url(#gc-${id})`}
      transform={`translate(${((f * 0.6) % (r * 2)) - r} 0)`}
    >
      {[0, 2 * r].map((dx) => (
        <g key={dx} transform={`translate(${dx - r} 0) scale(${r / 100})`}>
          <path
            d="M 10 -60 q 30 -20 55 0 q 10 25 -10 40 q -5 30 -30 30 q -20 -20 -15 -45 q -15 -10 0 -25 Z"
            fill="#4caa4a"
          />
          <path
            d="M 110 -40 q 40 -10 50 20 q -5 30 -35 35 q -30 45 -45 10 q 10 -30 30 -65 Z"
            fill="#5cb85a"
          />
          <path
            d="M 60 50 q 25 -5 35 15 q -10 25 -35 20 q -10 -20 0 -35 Z"
            fill="#4caa4a"
          />
        </g>
      ))}
      <path
        d={`M ${-r} ${-r * 0.3} q ${r * 0.5} ${-r * 0.2} ${r} 0 t ${r} 0`}
        stroke="#ffffff"
        strokeWidth={r * 0.08}
        fill="none"
        opacity={0.7}
      />
    </g>
    <circle
      r={r}
      fill="none"
      stroke="#e8f6ff"
      strokeWidth={r * 0.05}
      opacity={0.8}
    />
    <circle cx={-r * 0.35} cy={-r * 0.4} r={r * 0.25} fill="#ffffff" opacity={0.25} />
  </g>
);

/** "duniya jitni… aur uski das guna": one earth in the sky, then ten of them, x10, fading into the garden below. */
const EarthTen: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  if (!inR(f, T.duniya - 6, B("s5-dasguna") + 8)) return null;
  const out = 1 - ck(f, B("s5-dasguna") - 14, B("s5-dasguna") + 8);
  const one = oc(ck(f, T.duniya - 6, T.duniya + 8));
  const ten = ck(f, T.das - 4, T.das + 26);
  const c: [number, number] = [VW / 2, 560];
  const spots: [number, number][] = Array.from({ length: 10 }, (_, i) => {
    const row = i < 5 ? 0 : 1;
    const k = (i % 5) / 4;
    return [120 + k * (VW - 240) + (row ? 60 : 0) - (row ? k * 120 : 0), 380 + row * 260];
  });
  return (
    <g opacity={out}>
      {ten < 0.05 ? (
        <g transform={`translate(${c[0]} ${c[1]}) scale(${one})`}>
          <Globe r={190} f={f} id="g1" />
        </g>
      ) : (
        spots.map(([x, y], i) => {
          const k = oc(ck(ten, i * 0.06, i * 0.06 + 0.4));
          const px = c[0] + (x - c[0]) * k;
          const py = c[1] + (y - c[1]) * k;
          return (
            <g
              key={i}
              transform={`translate(${px} ${py}) scale(${0.5 + 0.5 * (1 - k) + 0.0})`}
              opacity={i === 0 ? 1 : Math.min(1, k * 3)}
            >
              <Globe r={170} f={f + i * 20} id={`g${i + 2}`} />
            </g>
          );
        })
      )}
      {/* the label: "Duniya x1" then "x10" */}
      <g
        transform={`translate(${VW / 2} ${ten < 0.05 ? 860 : 1000}) scale(${ten < 0.05 ? one : 1 + 0.25 * oc(ck(ten, 0, 0.3)) - 0.25 * ck(ten, 0.3, 0.6)})`}
      >
        <text
          textAnchor="middle"
          fontFamily="Inter, 'DejaVu Sans', sans-serif"
          fontWeight={900}
          fontSize={ten < 0.05 ? 96 : 190}
          fill="#ffd23f"
          stroke="#1d120a"
          strokeWidth={ten < 0.05 ? 12 : 18}
          paintOrder="stroke"
        >
          {ten < 0.05
            ? tr(lang, { ur: "Duniya ×1", en: "The world ×1" })
            : "×10"}
        </text>
      </g>
    </g>
  );
};

/** The open Sahih al-Bukhari in warm light: the Hadith is being told ("Rasoolullah ﷺ muskuraye"). */
const BookInsert: React.FC<{ f: number }> = ({ f }) => {
  const a = A("s7-muskaan");
  const b = T.darja - 4;
  const k = ck(f, a, b);
  const open = oc(ck(f, a, a + 18));
  const glow = ck(f, a + 10, a + 40);
  const s = 1.0 + 0.08 * io(k);
  const W2 = 470;
  const H2 = 640;
  return (
    <>
      <defs>
        <radialGradient id="ja-bookbg" cx="0.5" cy="0.45" r="0.8">
          <stop offset="0" stopColor="#8a5a2a" />
          <stop offset="0.55" stopColor="#3a2414" />
          <stop offset="1" stopColor="#140c08" />
        </radialGradient>
        <linearGradient id="ja-page" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#f6e8c8" />
          <stop offset="0.85" stopColor="#fff6e0" />
          <stop offset="1" stopColor="#e8d4a8" />
        </linearGradient>
      </defs>
      <rect width={VW} height={VH} fill="url(#ja-bookbg)" />
      <g
        transform={`translate(${VW / 2} ${VH * 0.42}) rotate(${f * 0.2})`}
        style={{ mixBlendMode: "screen" }}
      >
        {Array.from({ length: 16 }, (_, i) => (
          <path
            key={i}
            d="M 0 0 L -70 -1400 L 70 -1400 Z"
            fill="#ffd27a"
            opacity={(0.05 + 0.03 * sn(f, 7, i)) * (0.4 + 0.6 * glow)}
            transform={`rotate(${(i * 360) / 16})`}
          />
        ))}
      </g>
      <g
        transform={`translate(${VW / 2} ${VH * 0.46}) scale(${s}) rotate(${-3 + 1.5 * sn(f, 40)})`}
      >
        <circle
          r={620}
          fill="#ffcf7a"
          opacity={0.14 + 0.1 * glow}
          style={{ mixBlendMode: "screen" }}
        />
        {/* leather cover */}
        <rect
          x={-W2 - 36}
          y={-H2 / 2 - 30}
          width={2 * W2 + 72}
          height={H2 + 60}
          rx={26}
          fill="#5a2a14"
          stroke="#c8972e"
          strokeWidth={8}
        />
        {/* left page */}
        <rect x={-W2} y={-H2 / 2} width={W2} height={H2} rx={8} fill="url(#ja-page)" />
        {/* right page opening */}
        <g transform={`scale(${open} 1)`}>
          <rect x={0} y={-H2 / 2} width={W2} height={H2} rx={8} fill="url(#ja-page)" />
        </g>
        <line x1={0} y1={-H2 / 2} x2={0} y2={H2 / 2} stroke="#b89a68" strokeWidth={6} />
        {/* left page: the title in Arabic + the number */}
        <text
          x={-W2 / 2}
          y={-170}
          textAnchor="middle"
          direction="rtl"
          fontFamily="AmiriQuran, 'DejaVu Sans'"
          fontSize={86}
          fill="#5a3a10"
        >
          صحيح البخاري
        </text>
        <path
          d={`M ${-W2 + 70} -110 L ${-70} -110`}
          stroke="#c8972e"
          strokeWidth={4}
        />
        <text
          x={-W2 / 2}
          y={70}
          textAnchor="middle"
          fontFamily="Inter, 'DejaVu Sans', sans-serif"
          fontWeight={900}
          fontSize={130}
          fill="#a8741a"
          style={{ filter: `drop-shadow(0 0 ${18 * glow}px rgba(255,200,90,0.95))` }}
        >
          6571
        </text>
        <text
          x={-W2 / 2}
          y={160}
          textAnchor="middle"
          fontFamily="Inter, 'DejaVu Sans', sans-serif"
          fontWeight={800}
          fontSize={40}
          fill="#7a5a2a"
        >
          Sahih al-Bukhari
        </text>
        {/* right page: lines of the text, lighting up gold */}
        <g opacity={open}>
          {Array.from({ length: 11 }, (_, i) => {
            const lit = ck(f, a + 14 + i * 5, a + 26 + i * 5);
            const w = W2 - 110 - ((i * 53) % 90);
            return (
              <g key={i}>
                <rect x={W2 - 55 - w} y={-250 + i * 48} width={w} height={14} rx={7} fill="#c8b48a" />
                <rect
                  x={W2 - 55 - w * lit}
                  y={-250 + i * 48}
                  width={w * lit}
                  height={14}
                  rx={7}
                  fill="#d89a1a"
                  style={{ filter: "drop-shadow(0 0 6px rgba(255,200,90,0.9))" }}
                />
              </g>
            );
          })}
        </g>
      </g>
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
  const g = gloryAt(f);
  return (
    <>
      <CutOuts f={f} ctx={ctx} />
      {kind === "cu" && id === "s3-bhari" && (
        <FaceCU
          id="c3"
          f={f}
          a={T.aadmi - 4}
          b={T.jaao3}
          look={ASH}
          warm="#ffe0a0"
          cool="#ff5a2a"
          dim={0.4}
          p={{
            brow: -0.9,
            wide: 0.3,
            lookY: -0.35,
            lookX: 0.15,
            mouth: "sad",
            talk: talkA,
            tilt: -4 + 3 * sn(f, 15),
            turn: 0.1,
            hands: "dua",
            handsUp: 0.5 + 0.3 * ck(f, T.aadmi, T.aadmi + 20),
          }}
        />
      )}
      {kind === "cu" && id === "s6-mazaak" && (
        <FaceCU
          id="c6"
          f={f}
          a={T.cu6}
          b={B("s6-mazaak")}
          look={WHITE}
          warm="#ffd080"
          cool="#8ad0ff"
          dim={0.22}
          p={{
            brow: 0.7 + 0.2 * sn(f, 6),
            wide: 0.6,
            lookY: -0.3,
            lookX: 0,
            mouth: "smile",
            talk: talkA,
            tilt: 4 * sn(f, 9),
            turn: -0.05,
            tear: ck(f, T.cu6, B("s6-mazaak")),
          }}
        />
      )}
      {kind === "book" && <BookInsert f={f} />}
      {/* embers near the chasm; gold motes at the gate and in the garden */}
      {kind === "w" && f < A("s3-bhari") && (
        <Embers f={f} o={1 - ck(f, T.jaao, B("s2-hukm"))} />
      )}
      {kind === "w" && f >= A("s3-bhari") && (
        <g style={{ mixBlendMode: "screen" }}>
          <DustMotes t={t} x={0} y={160} w={VW} h={1600} n={30} o={0.25 + 0.25 * g} />
        </g>
      )}
      {/* red heat from below in the first shots; golden light in the garden */}
      {f < A("s3-bhari") && (
        <rect
          width={VW}
          height={VH}
          fill="#ff3a10"
          opacity={(0.12 + 0.04 * sn(f, 3)) * (1 - ck(f, T.jaao, B("s2-hukm")))}
          style={{ mixBlendMode: "screen" }}
        />
      )}
      {kind === "w" && g > 0.6 && (
        <rect
          width={VW}
          height={VH}
          fill="#ffc060"
          opacity={0.07 * g}
          style={{ mixBlendMode: "screen" }}
        />
      )}
      {/* soft dissolve on every cut (0.5 s): white-gold into the garden and the book, dusk elsewhere */}
      {CUTS.map((c) =>
        f > c - 8 && f < c + 8 ? (
          <rect
            key={c}
            width={VW}
            height={VH}
            fill={c >= A("s6-mazaak") ? "#fff6e0" : "#120a10"}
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
  WebkitTextStroke: `${Math.round(size / 9)}px #140e14`,
  paintOrder: "stroke fill",
  textShadow: "0 8px 18px rgba(0,0,0,0.5)",
});
const Pbuh: React.FC = () => (
  <span
    style={{
      fontFamily: "AmiriQuran, serif",
      fontWeight: 400,
      WebkitTextStroke: 0,
      color: "#ffe9a8",
      fontSize: "1.2em",
      textShadow: "0 0 6px #140e14, 0 0 6px #140e14",
    }}
  >
    {"ﷺ"}
  </span>
);
const END = P("s7-muskaan", 1, 0.55);
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const q1 = T.crane;
  return (
    <AbsoluteFill>
      {sidAt(f) === "s5-dasguna" && (
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${VW} ${VH}`}
          style={{ position: "absolute", inset: 0 }}
        >
          <EarthTen f={f} lang={lang} />
        </svg>
      )}
      {f < q1 && (
        <AbsoluteFill
          style={{
            alignItems: "center",
            paddingTop: 230,
            opacity: interpolate(f, [0, 6, q1 - 8, q1], [0, 1, 1, 0]),
          }}
        >
          <div style={{ ...textStyle(100), maxWidth: 980, lineHeight: 1.08 }}>
            {tr(lang, {
              ur: "Jannat mein sabse aakhri aadmi",
              en: "The very last man into Paradise",
            })}
          </div>
          <div
            style={{
              ...textStyle(44, "#fff2e8"),
              WebkitTextStroke: "5px #140e14",
              marginTop: 22,
            }}
          >
            {lang === "en" ? "Hadith of the Prophet " : "Rasoolullah "}
            <Pbuh />
            {lang === "en" ? " · Sahih al-Bukhari 6571" : " ki Hadith · Sahih al-Bukhari 6571"}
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
          <div style={{ ...textStyle(96), maxWidth: 980, lineHeight: 1.08 }}>
            {tr(lang, {
              ur: "Sabse chhota darja… duniya ka das guna.",
              en: "The lowest rank… ten times the world.",
            })}
          </div>
          <div
            style={{
              ...textStyle(34, "#fff2e8"),
              WebkitTextStroke: "4px #140e14",
              marginTop: 24,
              maxWidth: 900,
            }}
          >
            Sahih al-Bukhari 6571 · Sahih Muslim 186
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
  s("rumble.mp3", 0, 0.3, B("s2-hukm")),
  s("storm-wind.mp3", 0, 0.18, A("s5-dasguna")),
  s("fire-crackle.mp3", 0, 0.16, B("s1-hook")),
  s("heartbeat-slow.mp3", T.jahannam, 0.3, T.utha),
  s("dig-sand.mp3", T.jahannam, 0.3, T.utha),
  s("breeze.mp3", T.utha, 0.16, B("s3-bhari")),
  s("step-sand.mp3", T.jaao, 0.35, B("s2-hukm")),
  s("magic-shimmer.mp3", T.lagega - 4, 0.3),
  s("crowd-murmur.mp3", T.lagega, 0.1, T.laut),
  s("step-sand.mp3", T.laut, 0.3, T.aadmi),
  s("heartbeat-slow.mp3", T.aadmi - 4, 0.26, T.jaao3),
  s("step-sand.mp3", T.jaao3, 0.3, B("s3-bhari")),
  s("magic-shimmer.mp3", T.duniya - 6, 0.35),
  s("boom.mp3", T.das, 0.3),
  s("magic-shimmer.mp3", T.das, 0.3),
  s("birds.mp3", T.das, 0.2, B("s7-muskaan") + 420),
  s("breeze.mp3", T.das, 0.18, B("s7-muskaan") + 420),
  s("paper.mp3", T.book, 0.4),
  s("magic-shimmer.mp3", T.book + 10, 0.22),
  s("river.mp3", T.darja - 4, 0.16, B("s7-muskaan") + 420),
];

// ------------------------------------------------------------------ scenes
const scene = (id: Sid): SceneVisual => ({
  nominal: [A(id), B(id)],
  beats: [0, 1, 2, 3]
    .map((i) => L[`${id}#${i}`])
    .filter((x): x is number => x !== undefined),
  world: (f) => <World f={f} />,
  render: (f, ctx) => <Picture f={f} ctx={ctx} />,
});

export const jannatAakhriVisuals: FilmVisuals = {
  inspect: (f, ctx) => ({
    closeUp: kindAt(f) !== "w",
    shot: shotAt(f),
    actors: actorsAt(f, ctx).map(({ key, at, h, face }) => ({
      key,
      at,
      h: crawling(f) ? h * 0.5 : h,
      face,
    })),
    solids: [],
  }),
  scenes: Object.fromEntries(SIDS.map((id) => [id, scene(id)])),
  sfx: SFX,
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
};
