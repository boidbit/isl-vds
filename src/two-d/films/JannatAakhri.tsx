// Jannat mein jaane wala aakhri aadmi (jannat-ka-aakhri-aadmi): Sahih al-Bukhari 6571, Sahih Muslim 186.
// Hybrid 3D, one three.js world (Jannat3D, tasawwur) along -z: the red glow of the chasm behind (the Fire is never
// shown, only red light and smoke), a burnt path turning to grass, a pearl gate that "looks full", and beyond it a
// garden as wide as the world. One ordinary unnamed man (new face, faceKey 6301) crawls out, walks, comes back, and
// is shown his share; his robe turns from ash-grey to white once he is inside.
// Islamic rules: Allah's words are reported by the narrator only (no light "speaking", no figure); the Prophet ﷺ is
// not shown in any form (his smile is told over an empty river of light); no angels.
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
const sn = (f: number, p: number, ph = 0) => Math.sin(f / p + ph);
const inR = (f: number, a: number, b: number) => f >= a && f < b;
const sh = (pos: V3, at: V3, fov = 42): Shot => ({ pos, at, fov });
const lerp3 = (a: V3, b: V3, k: number): V3 => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
  a[2] + (b[2] - a[2]) * k,
];

// ------------------------------------------------------------------ the beats (on the narrator's words)
const T = {
  crane: P("s1-hook", 0, 0.62), // "ghisat-ta hua bahar aayega"
  utha: P("s2-hukm", 0, 0.1), // "Allah farmayega"
  jaao: P("s2-hukm", 0, 0.4), // "jaao, Jannat mein"
  bhari: P("s3-bhari", 0, 0.55), // "use laga, Jannat bhari hui hai"
  aadmi: LN("s3-bhari", 1), // the man: "Ae mere Rab! Wo to bhari hui hai."
  phir: LN("s3-bhari", 2), // "Wo phir gaya… phir laut aaya."
  duniya: P("s5-dasguna", 0, 0.4), // "tumhare liye duniya jaisi"
  dasguna: P("s5-dasguna", 0, 0.72), // "aur uski das guna Jannat"
  mazaak: LN("s6-mazaak", 0),
  cu6: P("s6-mazaak", 0, 0.42),
  muskuraye: LN("s7-muskaan", 0),
  wide7: P("s7-muskaan", 0, 0.78),
  darja: LN("s7-muskaan", 1),
};

// ------------------------------------------------------------------ the man (new face, faceKey 6301 in LOOKS-LOG)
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
const PALACE: V3 = [7, 0, -160];
const GATE_STAND = -58;
const manAt = (f: number): V3 => {
  if (f < A("s2-hukm")) return [0, 0, 7.2 - 4.2 * ck(f, 0, B("s1-hook"))];
  if (f < A("s3-bhari"))
    return [0.2, 0, 3 - 9 * ck(f, T.jaao - 6, B("s2-hukm") + 20)];
  if (f < A("s5-dasguna")) {
    const walkIn = -49 + (GATE_STAND + 49) * io(ck(f, A("s3-bhari"), T.bhari + 6));
    const back = Math.sin(Math.PI * ck(f, T.phir - 4, B("s3-bhari") - 4)) * 12;
    return [0.3, 0, walkIn + back];
  }
  if (f < A("s6-mazaak")) return [0.3, 0, GATE_STAND];
  if (f < A("s7-muskaan")) return [3, 0, -100];
  const k = ck(f, A("s7-muskaan"), B("s7-muskaan") + 300);
  return lerp3([3.5, 0, -108], [PALACE[0] - 1, 0, PALACE[2] + 22], k);
};
const crawling = (f: number) => f < T.utha + 14;
const walking = (f: number) =>
  inR(f, T.jaao - 6, B("s2-hukm")) ||
  inR(f, A("s3-bhari"), T.bhari + 6) ||
  inR(f, T.phir - 4, B("s3-bhari") - 4) ||
  f >= T.wide7;
/** which way he faces (x, z): towards the gate (-z), except on the way back in "phir gaya" */
const faceAt = (f: number): V3 => {
  if (inR(f, T.phir - 4, (T.phir + B("s3-bhari")) / 2)) return [0, 0, 1];
  if (inR(f, A("s6-mazaak"), A("s7-muskaan"))) return [0, 0, 1]; // turned back to the gate, arms out
  if (f >= A("s7-muskaan")) {
    const a = manAt(f);
    const d = [PALACE[0] - a[0], PALACE[2] - a[2]];
    const n = Math.hypot(d[0], d[1]) || 1;
    return [d[0] / n, 0, d[1] / n];
  }
  return [0, 0, -1];
};

const gloryAt = (f: number) =>
  f < A("s3-bhari")
    ? 0.05 * ck(f, A("s2-hukm"), B("s2-hukm"))
    : f < A("s5-dasguna")
      ? 0.25
      : 0.25 + 0.75 * io(ck(f, A("s5-dasguna") + 10, T.duniya + 30));
const fullAt = (f: number) =>
  f < A("s3-bhari")
    ? 0.4
    : 1 - io(ck(f, A("s5-dasguna"), T.duniya)) * (f >= A("s5-dasguna") ? 1 : 0);

// ------------------------------------------------------------------ the river of light (same curve as Jannat3D river #1)
const riverPt = (k: number): V3 => [
  -18 + 8 * Math.sin(k * 0.45 + 1),
  0.6,
  -80 - 22 * k,
];

// ------------------------------------------------------------------ shots
type Kind = "w" | "cu";
type Seg = {
  a: number;
  b: number;
  kind: Kind;
  s0: Shot;
  s1: Shot;
  hero?: number;
  follow?: boolean; // s0/s1 positions are offsets from the man
};
const CU_GATE = sh([-2.2, 1.6, -53], [0, 7, -80], 40);
const CU_GARDEN = sh([3, 1.7, -95], [-14, 6, -170], 42);
const SEGS: Seg[] = [
  // s1: at ground level, the lens in the burnt dirt: he crawls towards us out of the red glow and smoke
  {
    a: 0,
    b: T.crane,
    kind: "w",
    s0: sh([0.7, 0.32, 0.4], [0, 0.75, 9], 46),
    s1: sh([0.45, 0.36, -0.3], [0, 0.9, 7], 44),
  },
  // ... crane up and back: one small man before the red glow, the long path ahead
  {
    a: T.crane,
    b: B("s1-hook"),
    kind: "w",
    s0: sh([0.6, 0.5, -0.6], [0, 0.9, 6], 46),
    s1: sh([2.6, 6.5, -7], [0, 0.8, 4], 50),
    hero: 150,
  },
  // s2: tracking beside him as he gets up and walks; the pearl gate tiny on the horizon
  {
    a: A("s2-hukm"),
    b: B("s2-hukm"),
    kind: "w",
    follow: true,
    s0: sh([0.5, 1.5, 3.6], [-0.6, 1.7, -12], 46),
    s1: sh([0.5, 1.7, 3.4], [-1.2, 2.6, -26], 44),
  },
  // s3: over his shoulder at the gate: a crowded glow beyond it ("bhari hui hai")
  {
    a: A("s3-bhari"),
    b: T.aadmi - 4,
    kind: "w",
    s0: sh([0.6, 1.6, -32], [0, 6, -72], 56),
    s1: sh([0.5, 1.8, -40], [0, 6.5, -72], 54),
  },
  // ... his face: "Ae mere Rab! Wo to bhari hui hai."
  { a: T.aadmi - 4, b: T.phir - 4, kind: "cu", s0: CU_GATE, s1: CU_GATE },
  // ... high drone: the small man walks back and comes again, the gate light breathing
  {
    a: T.phir - 4,
    b: B("s3-bhari"),
    kind: "w",
    s0: sh([-24, 10, -44], [0, 1.5, -52], 46),
    s1: sh([-22, 12, -54], [0, 1.5, -54], 46),
    hero: 170,
  },
  // s5: behind him, low: then the camera rises over the gate (the crowd glow clears) ...
  {
    a: A("s5-dasguna"),
    b: T.duniya,
    kind: "w",
    s0: sh([1.0, 1.6, -54.4], [0, 4, -76], 46),
    s1: sh([0.8, 9, -55], [0, 7, -100], 48),
  },
  // ... and up to cloud height: the garden to the horizon, as wide as the world, ten times over
  {
    a: T.duniya,
    b: B("s5-dasguna"),
    kind: "w",
    s0: sh([0.8, 9, -55], [0, 7, -100], 48),
    s1: sh([-6, 78, -38], [0, 0, -380], 58),
    hero: 60,
  },
  // s6: inside: low angle, he stands with arms out under the sky, robe now white
  {
    a: A("s6-mazaak"),
    b: T.cu6,
    kind: "w",
    s0: sh([1.0, 0.4, -106.4], [3, 2.6, -100], 50),
    s1: sh([0.2, 0.45, -105], [3, 2.9, -100], 46),
  },
  // ... his face, laughing and crying: "Kya aap mujhse mazaak karte hain…"
  { a: T.cu6, b: B("s6-mazaak"), kind: "cu", s0: CU_GARDEN, s1: CU_GARDEN },
  // s7: floating low along a river of light in golden air (no one shown) while the smile is told
  { a: A("s7-muskaan"), b: T.wide7, kind: "w", s0: CU_GARDEN, s1: CU_GARDEN },
  // ... high and wide: he walks to his own palace, the end line (held through the platform ending)
  {
    a: T.wide7,
    b: B("s7-muskaan") + 420,
    kind: "w",
    s0: sh([0.5, 3.2, -100], [5, 2.5, -150], 48),
    s1: sh([2, 3.0, -114], [6, 3, -155], 46),
    hero: 260,
  },
];
const segAt = (f: number) =>
  SEGS.find((s) => f >= s.a && f < s.b) ?? SEGS[SEGS.length - 1];
const kindAt = (f: number): Kind => segAt(f).kind;

const riverShot = (f: number): Shot => {
  const k = 0.4 + 1.6 * io(ck(f, A("s7-muskaan"), T.wide7));
  const p = riverPt(k);
  const q = riverPt(k + 1.4);
  return { pos: [p[0], 1.2, p[2]], at: [q[0], 0.4, q[2]], fov: 52 };
};
const shotAt = (f: number): Shot => {
  const s = segAt(f);
  let m = moveShot(f, s.a, s.b, s.s0, s.s1);
  if (s.a === A("s7-muskaan")) m = riverShot(f);
  if (s.a === T.phir - 4) {
    // drone from the side, panning with him as he goes back and comes again
    const z = manAt(f)[2];
    m = { ...m, pos: [m.pos[0], m.pos[1], z + 3], at: [0.3, 1.2, z - 1.5] };
  }
  if (s.follow) {
    const me = manAt(f);
    m = {
      ...m,
      pos: [me[0] + m.pos[0], m.pos[1], me[2] + m.pos[2]],
      at: [me[0] + m.at[0], m.at[1], me[2] + m.at[2]],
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
  if (inR(f, T.duniya, B("s5-dasguna"))) return [s.at, 400];
  // at the gate: keep the glow sharp (no white bokeh wash)
  if (inR(f, A("s3-bhari"), T.duniya) && kindAt(f) === "w") return [[0, 6, -70], 40];
  if (f >= A("s7-muskaan") && f < T.wide7) return [s.at, 60];
  const m = manAt(f);
  return [[m[0], 1.2, m[2]], f >= T.wide7 ? 40 : 5];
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
    const tired = f < A("s5-dasguna") ? 1 : 0;
    return {
      walk: 1,
      step: f / (tired ? 5.4 : 4.6),
      lean: tired ? 6 : 2,
      headTilt: tired ? 4 : -4,
      armF: [20, 24],
      armB: [16, 22],
      brow: tired ? -0.5 : 0.6,
      mouth: tired ? "sad" : "smile",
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
  if (id === "s3-bhari")
    return {
      lean: -4,
      headTilt: -10 + 4 * sn(f, 19),
      armF: [30 + 20 * talk, 40],
      armB: [10, 14],
      brow: -0.8,
      mouth: "sad",
      talk,
      look: 0,
    };
  if (id === "s5-dasguna") {
    const w = ck(f, T.duniya, T.dasguna);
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
  const fogC = g > 0.6 ? "#d8ecf4" : g > 0.2 ? "#8a6a5a" : "#4a2a2a";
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
        bloom={0.7 + 0.5 * g}
        saturation={0.15 + 0.1 * g}
        contrast={0.14}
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
  const red = f < A("s3-bhari") ? 1 : 0;
  const tone = red
    ? "brightness(0.86) sepia(0.25) saturate(1.1) hue-rotate(-10deg)"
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

const Picture: React.FC<{ f: number; ctx: SceneCtx }> = ({ f, ctx }) => {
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
          b={T.phir - 4}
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
      {/* air: ash and embers near the chasm, gold motes in the garden */}
      {kind === "w" && (
        <g style={{ mixBlendMode: "screen" }}>
          <DustMotes
            t={t}
            x={0}
            y={160}
            w={VW}
            h={1600}
            n={36}
            o={0.3 + 0.3 * g}
          />
        </g>
      )}
      {/* red heat from behind in the first shots; golden light in the garden */}
      {f < A("s3-bhari") && (
        <rect
          width={VW}
          height={VH}
          fill="#ff3a10"
          opacity={(0.1 + 0.03 * sn(f, 3)) * (1 - ck(f, T.jaao, B("s2-hukm")))}
          style={{ mixBlendMode: "screen" }}
        />
      )}
      {kind === "w" && g > 0.3 && (
        <rect
          width={VW}
          height={VH}
          fill="#ffc060"
          opacity={0.09 * g}
          style={{ mixBlendMode: "screen" }}
        />
      )}
      {/* soft dissolve on every cut (0.5 s): white-gold into the garden, dusk elsewhere */}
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
const END = P("s7-muskaan", 1, 0.55);
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const q1 = T.crane;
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
          <div style={{ ...textStyle(100), maxWidth: 980, lineHeight: 1.08 }}>
            {tr(lang, {
              ur: "Jannat mein sabse aakhri aadmi",
              en: "The very last man into Paradise",
            })}
          </div>
        </AbsoluteFill>
      )}
      {f >= A("s2-hukm") + 10 && f < B("s2-hukm") && (
        <AbsoluteFill
          style={{
            alignItems: "center",
            paddingTop: 300,
            opacity: interpolate(
              f,
              [A("s2-hukm") + 10, A("s2-hukm") + 20, B("s2-hukm") - 10, B("s2-hukm")],
              [0, 1, 1, 0],
            ),
          }}
        >
          <div
            style={{
              ...textStyle(46, "#fff2e8"),
              WebkitTextStroke: "5px #140e14",
            }}
          >
            Sahih al-Bukhari 6571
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
  s("heartbeat-slow.mp3", 0, 0.3, T.utha),
  s("dig-sand.mp3", 10, 0.3, T.utha),
  s("breeze.mp3", T.utha, 0.16, B("s3-bhari")),
  s("step-sand.mp3", T.jaao, 0.35, B("s2-hukm")),
  s("magic-shimmer.mp3", A("s3-bhari") + 4, 0.25),
  s("crowd-murmur.mp3", A("s3-bhari"), 0.12, T.aadmi),
  s("heartbeat-slow.mp3", T.aadmi - 4, 0.26, T.phir),
  s("step-sand.mp3", T.phir - 4, 0.3, B("s3-bhari")),
  s("magic-shimmer.mp3", T.duniya - 10, 0.35),
  s("boom.mp3", T.dasguna, 0.3),
  s("magic-shimmer.mp3", T.dasguna, 0.3),
  s("birds.mp3", T.dasguna, 0.2, B("s7-muskaan") + 420),
  s("breeze.mp3", T.dasguna, 0.18, B("s7-muskaan") + 420),
  s("river.mp3", A("s7-muskaan"), 0.26, T.wide7 + 30),
  s("magic-shimmer.mp3", T.darja, 0.25),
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
