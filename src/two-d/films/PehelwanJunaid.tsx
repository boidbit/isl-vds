// Pehelwan jo Jaan Boojh kar Haara (pehelwan-jo-jaan-boojh-kar-haara, Short 9:16, hybrid 3D): Junaid Baghdadi, the
// champion of Baghdad's akhaada, lets a frail hungry Sayyid win so that the prize feeds his children. A well-known
// waqia from modern Urdu books (films/<id>/source.md): no dream, no words of the Prophet, no crown are used.
// Look (new, LOOKS-LOG): Akhaada3D: Baghdad's royal akhaada in hot turquoise MIDDAY (red-earth pit, brick tiers with
// turquoise-tile risers, a seated crowd, the khalifa's saffron canopy, pigeons, dust in sun beams), a brief tasawwur
// glimpse of the hungry house (empty pot, two children), and a gold-evening crane up to the Tigris and Baghdad's domes.
// Islamic rules: Junaid is a revered wali: shown ONLY FROM BEHIND (view "back") in every shot, never his face. His
// fall is never shown: dust rising, the crowd's faces and the khalifa standing tell it. Everyone else keeps a face.
// Nominal frames = the Urdu voice (PehelwanJunaidClock.ts).

import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx, type SceneVisual } from "../film/types";
import { CameraRig, moveShot, PostFX, Blob, World3D, type Shot, type V3 } from "../../three-d/library/World3D";
import { Akhaada, AKHAADA, Ghar, GHAR, seatAt, stairY } from "../../three-d/library/Akhaada3D";
import { Puppets3D, type Puppet3DActor } from "../library/Puppet3D";
import { foreAngle, type MusafirPose } from "../Musafir";
import { poolLook, poolScale } from "../library/LookPool";
import { VH, VW } from "../kit";
import { L, R } from "./PehelwanJunaidClock";

// ------------------------------------------------------------------ clock
const A0 = L["akhaada#0"], A1 = L["akhaada#1"], A2 = L["akhaada#2"];
const S0 = L["sargoshi#0"], S1 = L["sargoshi#1"];
const H0 = L["haar#0"], H1 = L["haar#1"], H2 = L["haar#2"];
const N0 = L["naam#0"];
const STEPS = A1 + 67; // he reaches the pit floor
const GHAR0 = S1 + 52; // the glimpse of his house
const GHAR1 = S1 + 108;
const FALL = H0 + 92; // "aur poore shehar ke saamne...": the dust goes up (his fall is never shown)
const END_TXT = N0 + 118;
const cl = (v: number) => Math.max(0, Math.min(1, v));
const ck = (f: number, a: number, b: number) => cl((f - a) / Math.max(1, b - a));
const io = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const ik = (f: number, a: number, b: number) => io(ck(f, a, b));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const mix3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const sh = (pos: V3, at: V3, fov = 40, roll = 0): Shot => ({ pos, at, fov, roll });
type Place = "akhaada" | "ghar";
const placeAt = (f: number): Place => (f >= GHAR0 && f < GHAR1 ? "ghar" : "akhaada");

// ------------------------------------------------------------------ people (Look pool, films/look-pool-log.json)
const JUNAID = { ...poolLook("mazdoor", 8405, 0), build: 1.24, height: 1.08, headwear: "none" as const, hair: 1, hairColor: "#1a120c", stoop: 0 }; // ONLY from behind
const SAYYID = { ...poolLook("buzurg-ganja", 8402, 0), build: 0.8 };
const KID1 = poolLook("ladka", 8401, 1);
const KID2 = poolLook("ladka", 8409, 2);
const MAA = poolLook("maa", 8404, 1);
const KHALIFA = poolLook("ameer", 8403, 2);
const CHALLENGER = poolLook("naujawan", 8406, 0);
const ROW = [poolLook("pardesi", 8407, 0), poolLook("dukaandaar", 8408, 0), poolLook("kisan", 8410, 1), poolLook("naujawan", 8411, 1)];
const ROW_ID = ["pardesi", "dukaandaar", "kisan", "naujawan"];
const HJ = 1.86;
const HS = 1.66 * poolScale("buzurg-ganja");
const base = (f: number): Partial<MusafirPose> => ({ time: f / 30, step: 0, walk: 0 });
type Act = Puppet3DActor;

/** Junaid: every shot from behind (view "back") */
const junaid = (f: number, at: V3, face: V3, p: Partial<MusafirPose>): Act => ({ key: "junaid", at, face, h: HJ, look: JUNAID, view: "back", hero: true, pose: { ...base(f), ...p } });
const J_AT: V3 = [0, 0, 0.6];
const EAST: V3 = [1, 0, -0.12];

/** the coin bag in the old man's front hand */
const bag = (p: Partial<MusafirPose>) => (
  <g transform={`rotate(${-foreAngle({ ...(p as MusafirPose), armF: p.armF ?? [8, 10] }, "F", SAYYID)})`}>
    <line x1={0} y1={0} x2={0} y2={34} stroke="#5a3a1e" strokeWidth={5} />
    <ellipse cx={0} cy={62} rx={30} ry={32} fill="#a8743a" stroke="#5a3a1e" strokeWidth={5} />
    <path d="M -14 34 Q 0 26 14 34 L 8 42 Q 0 38 -8 42 Z" fill="#e8c04a" stroke="#5a3a1e" strokeWidth={4} />
  </g>
);

// the old man: down the stair, across the pit, the handshake and whisper, the clinch, then away with the bag
const STAIR_TOP: V3 = [8.0, 0, 0.05];
const PIT_EDGE: V3 = [5.2, 0, 0.12];
const APPROACH: V3 = [3.3, 0, 0.3];
const NEAR: V3 = [1.25, 0, 0.45];
const AWAY: V3 = [9.4, 0, 0.05];
const sayyid = (f: number): Act | null => {
  if (f < A1) return null;
  const frail: Partial<MusafirPose> = { lean: 6, brow: -0.45, eyeOpen: 0.8, look: -0.2, mouth: "sad" };
  const mk = (at: V3, face: V3, p: Partial<MusafirPose>, hold?: boolean): Act => {
    const pose = { ...base(f), ...frail, ...p };
    return { key: "sayyid", at: [at[0], stairY(Math.hypot(at[0], at[2])) * (at[0] > AKHAADA.PIT_R ? 1 : 0), at[2]], face, h: HS, look: SAYYID, pose, holdF: hold ? bag(pose) : undefined };
  };
  if (f < STEPS) {
    const k = ck(f, A1, STEPS);
    return mk(mix3(STAIR_TOP, PIT_EDGE, k), [-1, 0, 0.02], { walk: 0.7, step: f / 6.2, armF: [12, 18], armB: [-6, 14], headTilt: 8 });
  }
  if (f < S0 - 9) {
    const k = ik(f, STEPS, A2 + 30);
    return mk(mix3(PIT_EDGE, APPROACH, k), [-1, 0, 0.06], { walk: k > 0.01 && k < 0.99 ? 0.7 : 0, step: f / 6.2, armF: [10, 16], armB: [-6, 12], headTilt: f > A2 ? -4 : 6, look: f > A2 ? 0.4 : -0.2 });
  }
  if (f < H0 - 9) {
    // the handshake, then he leans in and whispers
    const shake = f < S1 + 4;
    const lean = ik(f, S1 - 6, S1 + 14) * (1 - ik(f, GHAR1 + 6, R.sargoshi[1] - 10));
    const talking = f >= S1 && f < GHAR1;
    return mk(NEAR, [-1, 0, 0.12], {
      armB: shake ? [lerp(8, 72, ik(f, S0 - 9, S0 + 14)), 16] : [lerp(72, 14, ik(f, S1, S1 + 16)), 20],
      armF: [10, 16],
      lean: 6 + lean * 12,
      headTilt: 4 + lean * 10,
      talk: talking ? 0.12 + 0.12 * Math.abs(Math.sin(f / 2.6)) : 0,
      eyeOpen: f > GHAR1 ? 0.6 : 0.8,
      brow: -0.7,
      look: 0.5,
    });
  }
  if (f < H1) {
    // the clinch; after the fall he stands still in the dust, stunned
    const clinch = f < FALL;
    return mk(NEAR, [-1, 0, 0.12], clinch ? { armF: [30, 40], armB: [76, 30], lean: 14, headTilt: 4, brow: -0.5, eyeOpen: 0.9 } : { armF: [24, 30], armB: [10, 20], lean: 4, brow: 0.2, eyeOpen: 1.15, mouth: "open", look: -0.6 });
  }
  // he goes, the bag in his hand, looks back once, and climbs out
  const k = ck(f, H1, H2 + 40);
  const at = mix3(NEAR, AWAY, k);
  const back = ik(f, H1 + 46, H1 + 56) * (1 - ik(f, H1 + 84, H1 + 94));
  return mk(at, back > 0.5 ? [-1, 0, 0.3] : [1, 0, -0.02], { walk: back > 0.5 ? 0 : 0.7, step: f / 6.2, armF: [26, 70], armB: [-6, 12], headTilt: 4, brow: 0.2, eyeOpen: 0.7, look: 0.4 }, true);
};

const junaidAt = (f: number): Act | null => {
  if (f < A1) {
    // the throw is done: he stands over the beaten challenger, then turns to the canopy and raises his arm
    const raise = ik(f, 104, 134);
    return junaid(f, [0, 0, 0.9], [0, 0, -1], { armF: [lerp(40, 152, raise), lerp(30, 14, raise)], armB: [30, 26], lean: 4 - raise * 4, headTilt: -2, grip: raise < 0.5 });
  }
  if (f < H0 - 9) {
    const shake = f >= S0 - 9 && f < S1 + 4;
    return junaid(f, J_AT, EAST, { armB: shake ? [lerp(10, 70, ik(f, S0 - 9, S0 + 14)), 18] : [-6, 14], armF: [12, 18], headTilt: f >= S1 ? 6 + ik(f, GHAR1, R.sargoshi[1]) * 8 : 0 });
  }
  if (f < FALL - 2) return junaid(f, J_AT, EAST, { armF: [72, 34], armB: [64, 34], lean: 12, headTilt: 6 }); // the clinch, frozen
  if (f < H1) return null; // in the dust: never shown
  // standing again, alone; head bowed a little
  return junaid(f, [-0.3, 0, 0.8], [1, 0, -0.1], { armF: [10, 16], armB: [-6, 14], headTilt: 10 + ik(f, H2, H2 + 30) * 6, lean: 2 });
};

const challenger = (f: number): Act | null => {
  if (f >= 100) return null;
  return { key: "challenger", at: [0.1, 0, -0.55], face: [0.05, 0, 1], h: 1.75 * poolScale("naujawan"), look: CHALLENGER, pose: { ...base(f), kneel: 1, lean: 34, headTilt: 26, armF: [-34, 10], armB: [-40, 10], brow: -0.6, eyeOpen: 0.5, mouth: "pant", sweat: 0.8 } };
};

const khalifa = (f: number): Act => {
  const stand = ik(f, FALL + 64, FALL + 84);
  const shocked = f >= FALL && f < H1;
  return {
    key: "khalifa",
    at: [0, AKHAADA.CANOPY[1] + 0.55, AKHAADA.CANOPY[2] - 0.45],
    face: [0, 0, 1],
    h: 1.78 * poolScale("ameer"),
    look: KHALIFA,
    pose: { ...base(f), kneel: 1 - stand, lean: 4, armF: shocked ? [lerp(30, 70, stand), 30] : [30, 40], armB: [24, 40], brow: shocked ? 0.6 : 0.2, eyeOpen: shocked ? 1.15 : 0.9, mouth: shocked ? "open" : "neutral", look: 0 },
  };
};

// the front row on the lowest tier, north-west: laugh at the old man, gasp at the fall, cheer the winner
const ROW_A = [2.45, 2.66, 2.87, 3.08];
const frontRow = (f: number): Act[] =>
  ROW.map((look, i) => {
    const at = seatAt(0, ROW_A[i]);
    const laugh = f >= A2 - 6 && f < S0;
    const gasp = f >= FALL && f < H1;
    const cheer = f >= H1 && f < H2;
    const jump = f >= 30 && f < 120;
    const up = gasp || cheer || jump;
    const p: Partial<MusafirPose> = laugh
      ? { mouth: "smile", talk: 0.3 + 0.3 * Math.abs(Math.sin(f / 2.2 + i)), brow: 0.6, lean: 10 + Math.sin(f / 3 + i) * 6, headTilt: -8, eyeOpen: 0.5, armF: i % 2 ? [40, 60] : [60, 90], look: 0.8 }
      : gasp
        ? { mouth: "open", khuff: i % 2 ? "mouth" : "none", brow: 0.8, eyeOpen: 1.2, armF: i % 2 ? [90, 120] : [40, 30], lean: -4, look: 0.6 }
        : cheer
          ? { mouth: "open", talk: 0.6, brow: 0.5, armF: [150 + Math.sin(f / 3 + i) * 12, 20], armB: [140, 24], eyeOpen: 1, look: 0.6 }
          : jump
            ? { mouth: "open", brow: 0.6, armF: [120, 30], eyeOpen: 1.1, look: 0.6 }
            : { brow: 0.1, armF: [36, 50], armB: [30, 50], look: 0.6 };
    return { key: `row${i}`, at, face: [-at[0], 0, -at[2]], h: 1.76 * poolScale(ROW_ID[i]), look, pose: { ...base(f), kneel: up ? 0 : 1, ...p } };
  });

// the house glimpse: two children by the empty pot, their mother behind them
const house = (f: number): Act[] => [
  { key: "kid1", at: GHAR.KID1, face: [0.4, 0, 1], h: 1.75 * poolScale("ladka"), look: KID1, pose: { ...base(f), kneel: 1, lean: 14, headTilt: 18, armF: [40, 70], armB: [34, 70], brow: -0.8, eyeOpen: 0.6, mouth: "sad", look: -0.4 } },
  { key: "kid2", at: GHAR.KID2, face: [-0.4, 0, 1], h: 1.7 * poolScale("ladka"), look: KID2, pose: { ...base(f), kneel: 1, lean: 10, headTilt: 10, armF: [60, 40], armB: [20, 30], brow: -0.7, eyeOpen: 0.8, mouth: "sad", look: 0.6 } },
  { key: "maa", at: GHAR.MAA, face: [-0.6, 0, 1], h: 1.7 * poolScale("maa"), look: MAA, pose: { ...base(f), kneel: 1, lean: 8, headTilt: 14, khuff: "hand", brow: -0.9, eyeOpen: 0.5, mouth: "sad", look: -0.5 } },
];

const actorsAt = (f: number): Act[] => {
  if (placeAt(f) === "ghar") return house(f);
  const out: (Act | null)[] = [khalifa(f), ...frontRow(f), challenger(f), sayyid(f), junaidAt(f)];
  return out.filter((a): a is Act => a !== null);
};

// ------------------------------------------------------------------ the crowd and the dust
const crowdUp = (f: number) => Math.max(ik(f, 26, 46) * (1 - ik(f, 120, 160)), ik(f, FALL + 4, FALL + 30) * (1 - ik(f, H2 + 10, H2 + 60) * 0.7) * (f < R.naam[0] + 60 ? 1 : 1 - ik(f, R.naam[0] + 60, R.naam[0] + 120)));
const crowdCheer = (f: number) => Math.max(ik(f, 30, 44) * (1 - ik(f, 96, 130)) * 0.8, f >= A2 - 6 && f < S0 ? 0.35 : 0, ik(f, H1, H1 + 10) * (1 - ik(f, H2 - 10, H2 + 20)));
const dustAt = (f: number): { k: number; at: V3 } => (f < 200 ? { k: ck(f, 14, 130), at: [0.1, 0, -0.5] } : { k: ck(f, FALL, H2 + 80), at: [0.5, 0, 0.55] });

// ------------------------------------------------------------------ camera (one continuous move per shot, dissolves between)
type Seg = { a: number; b: number; s0: Shot; s1: Shot; focus: V3; range: number };
const SEGS: Seg[] = [
  // the beaten challenger on his knees in front of Junaid's back, the crowd jumping up behind
  { a: 0, b: 100, s0: sh([2.4, 1.3, 5.3], [-0.4, 0.85, -0.4], 40), s1: sh([2.1, 1.25, 4.6], [-0.4, 0.9, -0.5], 40), focus: [0.1, 0.7, -0.5], range: 4 },
  // the whole akhaada from behind him as he salutes the canopy
  { a: 100, b: A1 - 3, s0: sh([1.6, 3.2, 8.4], [0, 1.2, -3.2], 46), s1: sh([2.4, 4.8, 8.9], [0, 1.4, -4.2], 46), focus: [0, 1, 0.9], range: 12 },
  // the old man coming down the stair: from his feet up to his face
  { a: A1 - 3, b: STEPS + 2, s0: sh([3.6, 1.3, 1.1], [7.6, 2.0, 0.05], 34), s1: sh([2.6, 1.4, 1.9], [5.2, 1.0, 0.1], 38), focus: [6.4, 1, 0.1], range: 3 },
  // over Junaid's shoulder: the frail man walking up to him
  { a: STEPS + 2, b: A2 - 3, s0: sh([-2.4, 1.9, 1.9], [3.26, 1.2, -0.1], 34), s1: sh([-2.2, 1.85, 1.8], [3.2, 1.15, -0.2], 34), focus: [3.6, 1, 0.3], range: 4 },
  // the front row laughing: "Ye? Junaid se ladega?"
  { a: A2 - 3, b: S0 - 6, s0: sh([1.0, 1.15, -0.7], [-4.6, 1.05, -3.6], 36), s1: sh([1.0, 1.15, -0.4], [-5.7, 1.05, -1.1], 36), focus: [-5.2, 1, -2.2], range: 3 },
  // the handshake, over Junaid's shoulder, slowly in on the hands and the old man's face
  { a: S0 - 6, b: S1 - 3, s0: sh([-1.6, 1.8, 2.6], [1.15, 1.3, -0.05], 40), s1: sh([-1.35, 1.72, 2.35], [1.05, 1.32, 0.0], 38), focus: [0.8, 1.3, 0.45], range: 2 },
  // the whisper, very close
  { a: S1 - 3, b: GHAR0, s0: sh([-1.2, 1.62, 2.1], [1.35, 1.32, 0.2], 32), s1: sh([-1.05, 1.6, 1.95], [1.35, 1.34, 0.22], 30), focus: [1.25, 1.5, 0.45], range: 1.2 },
  // the glimpse: the empty pot and the children
  { a: GHAR0, b: GHAR1, s0: sh([80.15, 1.35, 2.9], [80.2, 0.6, -1.0], 46), s1: sh([80.15, 1.15, 2.4], [80.2, 0.55, -1.0], 44), focus: [80, 0.5, -1], range: 2 },
  // back to the whisper: he pulls away, Junaid stays still
  { a: GHAR1, b: R.sargoshi[1], s0: sh([-1.05, 1.6, 1.95], [1.35, 1.34, 0.22], 30), s1: sh([-1.3, 1.65, 2.25], [1.3, 1.3, 0.1], 34), focus: [1.25, 1.5, 0.45], range: 1.4 },
  // "Ek pal ke liye Junaid ruk gaya": low behind him in the clinch, pushing in
  { a: R.sargoshi[1], b: FALL - 2, s0: sh([-1.7, 1.1, 2.7], [1.05, 1.35, -0.1], 40), s1: sh([-1.45, 1.18, 2.45], [1.0, 1.38, -0.05], 38), focus: [0.6, 1.3, 0.5], range: 2 },
  // the dust going up in the sun, slowly (he is inside it, never seen)
  { a: FALL - 2, b: FALL + 30, s0: sh([1.5, 0.5, 4.6], [0.85, 0.9, 0.4], 38), s1: sh([1.4, 0.62, 4.3], [0.85, 1.1, 0.4], 38), focus: [0.6, 0.9, 0.5], range: 4 },
  // the gasping front row, up to the khalifa rising from his seat
  { a: FALL + 30, b: FALL + 58, s0: sh([0.8, 1.15, 0.0], [-4.9, 1.05, -2.9], 36), s1: sh([0.6, 1.1, -0.2], [-5.0, 1.05, -2.6], 34), focus: [-5, 1, -2.6], range: 3 },
  // the khalifa getting up from his seat, from below in the pit
  { a: FALL + 58, b: H1 - 3, s0: sh([0.4, 2.2, -4.9], [0, 3.0, -9.4], 38), s1: sh([0.3, 2.3, -5.2], [0, 3.1, -9.4], 36), focus: [0, 3, -9.4], range: 3 },
  // "Junaid haar gaya!": high from the west behind Junaid, the old man going with the bag, the crowd roaring
  { a: H1 - 3, b: H2 - 3, s0: sh([-6.0, 3.4, 5.6], [3.4, 0.8, -0.6], 44), s1: sh([-5.8, 3.5, 5.5], [4.6, 0.9, -0.7], 44), focus: [2, 0.9, 0.3], range: 12 },
  // his line: alone in the pit from behind as the dust settles
  { a: H2 - 3, b: R.haar[1], s0: sh([-1.5, 1.45, 4.95], [0.35, 1.0, -0.4], 42), s1: sh([-1.25, 1.38, 4.6], [0.3, 1.05, -0.3], 42), focus: [-0.3, 1.2, 0.8], range: 3 },
  // the crane up over the akhaada to the Tigris and the domes in gold evening
  { a: R.naam[0], b: R.naam[1] + 120, s0: sh([-1.25, 1.38, 4.6], [0.3, 1.05, -0.3], 42), s1: sh([0.5, 17, 15], [0, 5, -62], 46), focus: [0, 1, -10], range: 60 },
];
const segAt = (f: number): Seg => SEGS.find((s) => f < s.b) ?? SEGS[SEGS.length - 1];
const breathe = (s: Shot, f: number): Shot => ({ ...s, pos: [s.pos[0] + Math.sin(f / 41) * 0.012, s.pos[1] + Math.sin(f / 33) * 0.01, s.pos[2]] });
const shotAt = (f: number) => {
  const s = segAt(f);
  return { shot: breathe(moveShot(f, s.a, s.b, s.s0, s.s1), f), focus: s.focus, range: s.range };
};

// ------------------------------------------------------------------ 3D world
const World: React.FC<{ f: number; so?: Shot; sharp?: boolean }> = ({ f, so, sharp }) => {
  const t = f / 30;
  const s = shotAt(f);
  const shot = so ?? s.shot;
  const p = placeAt(f);
  const d = dustAt(f);
  const actors = actorsAt(f);
  return (
    <>
      <CameraRig shot={shot} />
      {p === "akhaada" && <Akhaada t={t} up={crowdUp(f)} cheer={crowdCheer(f)} dust={d.k} dustAt={d.at} bag={f < H1 ? 1 : 0} eve={0.75 * ik(f, R.naam[0] + 10, R.naam[0] + 150)} />}
      {p === "ghar" && <Ghar t={t} />}
      {actors
        .filter((a) => a.at[1] < 0.05)
        .map((a) => (
          <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.24} opacity={p === "ghar" ? 0.4 : 0.3} />
        ))}
      <PostFX focus={s.focus} range={sharp ? 80 : s.range} bloom={p === "ghar" ? 0.6 : 0.42} saturation={p === "ghar" ? -0.06 : 0.12} contrast={0.12} brightness={0.02} />
    </>
  );
};

const Picture: React.FC<{ f: number; so?: Shot }> = ({ f, so }) => {
  const s = so ?? shotAt(f).shot;
  const p = placeAt(f);
  const warm = p === "ghar" ? () => "sepia(0.18) saturate(0.95) brightness(1.02)" : ik(f, R.naam[0] + 10, R.naam[0] + 150) > 0.3 ? () => "sepia(0.1) saturate(1.05)" : undefined;
  return <Puppets3D shot={s} actors={actorsAt(f).map((a) => ({ ...a, look: { ...a.look, tall: 1 } }))} filter={warm} />;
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
// soft dips between shots (a dissolve feel); the house glimpse dips through warm dark
const DIPS: { at: number; col: string; w: number }[] = [
  { at: 100, col: "#fff4dc", w: 5 },
  { at: A1 - 3, col: "#2a1a12", w: 5 },
  { at: STEPS + 2, col: "#2a1a12", w: 4 },
  { at: A2 - 3, col: "#2a1a12", w: 4 },
  { at: S0 - 6, col: "#2a1a12", w: 5 },
  { at: GHAR0, col: "#140c08", w: 7 },
  { at: GHAR1, col: "#140c08", w: 7 },
  { at: R.sargoshi[1], col: "#2a1a12", w: 5 },
  { at: FALL - 2, col: "#fff0d8", w: 6 },
  { at: FALL + 30, col: "#2a1a12", w: 4 },
  { at: FALL + 58, col: "#2a1a12", w: 4 },
  { at: H1 - 3, col: "#fff0d8", w: 5 },
  { at: H2 - 3, col: "#2a1a12", w: 5 },
  { at: R.naam[0], col: "#fff0d8", w: 6 },
];
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const dipD = DIPS.reduce((b, d) => (Math.abs(f - d.at) < Math.abs(f - b.at) ? d : b));
  const dip = Math.max(0, 1 - Math.abs(f - dipD.at) / dipD.w);
  const o = interpolate(f, [END_TXT, END_TXT + 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      {f >= END_TXT && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 200, opacity: o }}>
          <div style={{ ...textStyle(100), maxWidth: 1000, lineHeight: 1.05 }}>{tr(lang, { ur: "Haar kar bhi jeet gaya.", en: "He lost… and won." })}</div>
          <div style={{ ...textStyle(34, "#fff2d0"), WebkitTextStroke: "4px #0e0a10", marginTop: 18, maxWidth: 940 }}>Junaid Baghdadi (rahimahullah)</div>
        </AbsoluteFill>
      )}
      {dip > 0 && <AbsoluteFill style={{ background: dipD.col, opacity: io(dip) * 0.85 }} />}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (real CC0 recordings)
const sfx = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const SFX: FilmVisuals["sfx"] = [
  sfx("crowd-murmur.mp3", 0, 0.14, S1),
  sfx("sand-thud.mp3", 4, 0.3),
  sfx("crowd-cheer.mp3", 26, 0.16, 130),
  sfx("pigeon.mp3", 60, 0.07),
  sfx("birds.mp3", R.naam[0], 0.08, R.naam[1] + 120),
  sfx("steps-mud.mp3", A1 + 2, 0.12, STEPS + 60),
  sfx("crowd-laugh.mp3", A2 - 4, 0.16, S0),
  sfx("cloth.mp3", S0 - 4, 0.16),
  sfx("whisper.mp3", S1 + 2, 0.09, GHAR1),
  sfx("heartbeat-slow.mp3", GHAR0 - 10, 0.16, FALL),
  sfx("crowd-murmur.mp3", GHAR1, 0.08, FALL),
  sfx("sand-thud.mp3", FALL, 0.3),
  sfx("crowd-gasps.mp3", FALL + 2, 0.2),
  sfx("crowd-cheer.mp3", H1, 0.22, H2 + 20),
  sfx("coins.mp3", H1 + 4, 0.12),
  sfx("breeze.mp3", H2 - 6, 0.12, R.naam[1]),
  sfx("breath-sigh.mp3", H2 + 4, 0.14),
  sfx("magic-shimmer.mp3", END_TXT, 0.12),
];

// ------------------------------------------------------------------ cover: the handshake (his back, the old man's face)
const thumbText = (size: number, color: string, stroke = 18): React.CSSProperties => ({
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
export const THUMB_AT = S0 + 40;
const THUMB_SHOT = sh([-1.45, 1.75, 2.45], [1.05, 1.3, 0.0], 38);
const ThumbCard: React.FC<{ lang: Lang }> = ({ lang }) => (
  <AbsoluteFill style={{ background: "#2a1a12" }}>
    <World3D w={VW} h={VH}>
      <World f={THUMB_AT} so={THUMB_SHOT} sharp />
    </World3D>
    <svg width={VW} height={VH} viewBox={`0 0 ${VW} ${VH}`} style={{ position: "absolute", inset: 0 }}>
      <Picture f={THUMB_AT} so={THUMB_SHOT} />
    </svg>
    <div style={{ position: "absolute", top: 150, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", transform: "rotate(-2deg)" }}>
      <div style={{ ...thumbText(lang === "en" ? 104 : 112, "#ffffff", 14), whiteSpace: "nowrap" }}>{lang === "en" ? "The champion" : "Champion"}</div>
      <div style={{ ...thumbText(lang === "en" ? 112 : 100, "#ffd83a", 18), marginTop: 12, whiteSpace: "nowrap" }}>{lang === "en" ? "lost" : "jaan boojh kar"}</div>
      <div style={{ ...thumbText(lang === "en" ? 112 : 124, "#ffd83a", 18), marginTop: 8, whiteSpace: "nowrap" }}>{lang === "en" ? "on purpose?" : "haara?"}</div>
    </div>
  </AbsoluteFill>
);

// ------------------------------------------------------------------ scenes
const scene = (id: "akhaada" | "sargoshi" | "haar" | "naam", beats: number[]): SceneVisual => ({
  nominal: [R[id][0], R[id][1]],
  beats,
  world: (f) => <World f={f} />,
  render: (f) => <Picture f={f} />,
});

export const pehelwanJunaidVisuals: FilmVisuals = {
  scenes: {
    akhaada: scene("akhaada", [A0, A1, A2]),
    sargoshi: scene("sargoshi", [S0, S1]),
    haar: scene("haar", [H0, H1, H2]),
    naam: scene("naam", [N0]),
  },
  sfx: SFX,
  thumbnails: [ThumbCard],
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
  inspect: (f: number, _ctx: SceneCtx) => {
    const s = shotAt(f);
    const a = actorsAt(f);
    return {
      closeUp: f >= S1 - 3 && f < GHAR0 + 0 ? true : f >= GHAR1 && f < R.sargoshi[1],
      shot: s.shot,
      actors: a.map((x) => ({ key: x.key, at: x.at, h: x.pose.kneel ? x.h * (1 - 0.38 * (x.pose.kneel ?? 0)) : x.h, face: x.face })),
      solids: placeAt(f) === "akhaada" ? [[-1.7, 1.7, AKHAADA.CANOPY[1], AKHAADA.CANOPY[1] + 3.1, AKHAADA.CANOPY[2] - 1.4, AKHAADA.CANOPY[2] + 1.0]] : [],
    };
  },
};
