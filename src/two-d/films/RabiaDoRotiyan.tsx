// Do Rotiyan (rabia-do-rotiyan, Short 9:16, hybrid 3D): a riwayat from Attar's Tazkirat al-Awliya (not a Hadith) +
// Quran 6:160. Two hungry guests sit at an empty dastarkhwan; at the door "a pious woman" sends a full tray of rotis
// back (hook: 18?) → "a little earlier": only 2 rotis in the house, a faqeer knocks, she gives him both → a maid brings
// a tray, the rotis are counted 1..18, she sends it back → the maid comes again, 1..20, she keeps it → her reason and
// the ayah card (6:160, Alafasy) → 2 x 10 = 20 → the secret: on the way the maid kept 2 for herself (20 - 2 = 18) →
// the 20 rotis in the sunbeam, the question to the viewer.
// Look (new, LOOKS-LOG): Rotiyan3D "Ghar" (a rose-ochre lime-washed room in Basra on a bright afternoon, a sun beam
// with dust from a high window, an arched door open onto a white-gold lane with date palms).
// Islamic rules: the woman (Rabia Basri, not named in the film per Talib) is a revered waliya: shown ONLY FROM BEHIND
// (view "back", silhouette look), never her face. The ayah is recited by a real qari (the player draws the card).
// The maid's 2 rotis are told plainly, without mockery. Nominal frames = the Urdu voice (RabiaDoRotiyanClock.ts).

import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx, type SceneVisual } from "../film/types";
import { TilawatCard, useAmiriQuran } from "../film/Tilawat";
import { CameraRig, moveShot, PostFX, Blob, World3D, type Shot, type V3 } from "../../three-d/library/World3D";
import { Ghar, GHAR, Thaal3D, TRAY_DASTAR, TRAY_LEDGE, TRAY_STOOL, traySlotWorld } from "../../three-d/library/Rotiyan3D";
import { Roti3D } from "../../three-d/library/Roti3D";
import { Puppets3D, type Puppet3DActor } from "../library/Puppet3D";
import { foreAngle, type Look, type MusafirPose } from "../Musafir";
import { makeFace } from "../faces";
import { HighCtrThumb } from "../film/HighCtrThumb";
import { VH, VW } from "../kit";
import { L, R } from "./RabiaDoRotiyanClock";

// one scene ("kahani", one voice line per story beat): the beats are named by what happens
const K = "kahani" as const;
const LINES = { "s1-hook": 0, "s2-do-rotiyan": 1, "s3-thaal-18": 2, "s4-thaal-20": 3, "s5-waada": 4, "s6-tilawat": 5, "s8-raaz": 6, "s9-sawaal": 7 } as const;
type SId = keyof typeof LINES;
const SIDS = Object.keys(LINES) as SId[];
const LN = (id: SId) => L[`${K}#${LINES[id]}`];
const nextOf = (id: SId) => SIDS.find((s) => LINES[s] === LINES[id] + 1);
/** a beat starts a few frames before its line (the first at 0) and ends where the next beat starts */
const A = (id: SId) => (LINES[id] === 0 ? R[K][0] : LN(id) - 5);
const B = (id: SId): number => {
  const n = nextOf(id);
  return n ? A(n) : R[K][1];
};
/** spoken length of a beat's line (frames), roughly: up to the next line minus the gap */
const LEN = (id: SId) => (nextOf(id) ? LN(nextOf(id)!) - 6 - (LINES[id] === 0 || LINES[id] === 6 ? 6 : 0) : R[K][1] - 14) - LN(id);
/** frame at fraction k of the beat's line */
const T = (id: SId, k: number) => Math.round(LN(id) + k * LEN(id));
const cl = (v: number) => Math.max(0, Math.min(1, v));
const ck = (f: number, a: number, b: number) => cl((f - a) / Math.max(1, b - a));
const io = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const ik = (f: number, a: number, b: number) => io(ck(f, a, b));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const sh = (pos: V3, at: V3, fov = 40, roll = 0): Shot => ({ pos, at, fov, roll });
const mix3 = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const sceneAt = (f: number): SId => SIDS.find((id) => f < B(id)) ?? SIDS[SIDS.length - 1];

// ------------------------------------------------------------------ people (new looks, LOOKS-LOG)
/** the pious woman: only from behind, faceless as a safeguard; deep plum scarf, indigo-brown robe */
const NEK: Partial<Look> = {
  ...makeFace(7600, { woman: true, age: 0.55 }),
  silhouette: true,
  headwear: "scarf",
  turban: "#3e2c48",
  turbanShade: "#2e2036",
  robe: "#3b3550",
  robeShade: "#2c2840",
  sash: "#5a4a3a",
  height: 0.94,
  build: 0.9,
};
const MEHMAAN_A: Partial<Look> = { ...makeFace(7601, { age: 0.72 }), headwear: "turban", turban: "#f2ede2", turbanShade: "#d6cfbf", robe: "#6a7a3a", robeShade: "#52602c", sash: "#c8a860", build: 1.0 };
const MEHMAAN_B: Partial<Look> = { ...makeFace(7602, { age: 0.42 }), headwear: "cap", turban: "#f4f0e4", turbanShade: "#d8d2c0", robe: "#7a5032", robeShade: "#5e3c24", sash: "#e0c890", build: 0.95 };
const FAQEER: Partial<Look> = { ...makeFace(7603, { age: 0.88 }), headwear: "turban", turban: "#d8d0c0", turbanShade: "#b8b0a0", robe: "#8a8478", robeShade: "#6a6458", shawl: "#a89a80", build: 0.86, stoop: 10 };
const KHADIMA: Partial<Look> = { ...makeFace(7604, { woman: true, age: 0.22 }), headwear: "scarf", turban: "#d8a838", turbanShade: "#b88a24", robe: "#b8606a", robeShade: "#984a54", sash: "#f2e2b8", height: 0.92, build: 0.86 };

const base = (f: number): Partial<MusafirPose> => ({ time: f / 30, step: 0, walk: 0 });

// ------------------------------------------------------------------ key frames
const HOOK_DOOR = () => T("s1-hook", 0.42);
const S2_DOOR = () => T("s2-do-rotiyan", 0.52);
const GIVE = () => T("s2-do-rotiyan", 0.78);
const S3_SET = () => T("s3-thaal-18", 0.3); // the tray goes on the stool
const S3_COUNT = () => [T("s3-thaal-18", 0.34), T("s3-thaal-18", 0.66)] as const;
const S3_BACK = () => T("s3-thaal-18", 0.76);
const S4_SET = () => T("s4-thaal-20", 0.24);
const S4_COUNT = () => [T("s4-thaal-20", 0.28), T("s4-thaal-20", 0.6)] as const;
const S4_KEEP = () => T("s4-thaal-20", 0.72);
const S8_INSERT = () => [T("s8-raaz", 0.42), T("s8-raaz", 0.8)] as const;
const S8_TAKE = () => [T("s8-raaz", 0.5), T("s8-raaz", 0.7)] as const;
const END0 = () => A("s9-sawaal");
/** the last part of the ayah ("das guna"): the 20 rotis light up, 2 x 10 = 20 */
const DAS0 = () => T("s6-tilawat", 0.62);
const DAS1 = () => T("s6-tilawat", 0.92);

const countAt = (f: number) => {
  const id = sceneAt(f);
  if (id === "s3-thaal-18") return Math.floor(lerp(0, 18, ck(f, ...S3_COUNT())) + 0.001);
  if (id === "s4-thaal-20") return Math.floor(lerp(0, 20, ck(f, ...S4_COUNT())) + 0.001);
  return 0;
};

// ------------------------------------------------------------------ props drawn in a hand (puppets sit over the 3D canvas)
/** a brass tray of rotis held flat in the front hand (Musafir units, the figure is ~370 tall) */
const TrayHeld: React.FC<{ p: Partial<MusafirPose>; look: Partial<Look>; n: number }> = ({ p, look, n }) => {
  const ang = foreAngle({ ...(base(0) as MusafirPose), lean: 0, armF: [30, 70], armB: [30, 70], ...p } as MusafirPose, "F", look);
  return (
    <g transform={`rotate(${-ang}) translate(34 -6)`}>
      <ellipse cx={0} cy={4} rx={74} ry={17} fill="#8a6420" />
      <ellipse cx={0} cy={0} rx={74} ry={16} fill="#d8a640" />
      <ellipse cx={0} cy={-1} rx={64} ry={12} fill="#b88a2e" />
      {Array.from({ length: Math.min(n, 20) }, (_, i) => {
        const row = i < 9 ? 0 : i < 16 ? 1 : 2;
        const j = row === 0 ? i : row === 1 ? i - 9 : i - 16;
        const m = row === 0 ? 9 : row === 1 ? 7 : 4;
        const x = (j - (m - 1) / 2) * (row === 0 ? 13 : row === 1 ? 14 : 15);
        const y = -4 - row * 6;
        return <ellipse key={i} cx={x} cy={y} rx={11} ry={5} fill={i % 2 ? "#d89a50" : "#e8b468"} stroke="#9a6430" strokeWidth={1.2} />;
      })}
    </g>
  );
};
/** two rotis in the hand */
const RotiHeld: React.FC<{ p: Partial<MusafirPose>; look: Partial<Look> }> = ({ p, look }) => {
  const ang = foreAngle({ ...(base(0) as MusafirPose), lean: 0, armF: [30, 70], armB: [30, 70], ...p } as MusafirPose, "F", look);
  return (
    <g transform={`rotate(${-ang}) translate(10 -4)`}>
      <ellipse cx={0} cy={0} rx={16} ry={14} fill="#e0aa5c" stroke="#9a6430" strokeWidth={1.5} />
      <ellipse cx={6} cy={-4} rx={16} ry={14} fill="#ebbc70" stroke="#9a6430" strokeWidth={1.5} />
      <circle cx={2} cy={-6} r={2.5} fill="#8a5428" />
      <circle cx={10} cy={0} r={2} fill="#8a5428" />
    </g>
  );
};

// ------------------------------------------------------------------ where everyone is
const NEK_DOOR: V3 = [0.85, 0, -2.3];
const NEK_CLOTH: V3 = [-0.9, 0, 0.62];
const KHADIMA_DOOR: V3 = [1.2, 0, -3.3];
const KHADIMA_LANE: V3 = [1.35, 0, -6.0];
const FAQEER_DOOR: V3 = [1.2, 0, -3.38];

type Act = Puppet3DActor;
const guests = (f: number, mood: "hungry" | "wait" | "glad" | "eat"): Act[] => {
  const hungry = mood === "hungry";
  const glad = mood === "glad" || mood === "eat";
  const mk = (key: string, at: V3, face: V3, look: Partial<Look>, ph: number): Act => {
    const eat = mood === "eat" ? Math.max(0, Math.sin(f / 11 + ph)) : 0;
    return {
      key,
      at,
      face,
      h: 1.74,
      look,
      pose: {
        ...base(f),
        kneel: 1,
        lean: hungry ? 12 : 6 + eat * 14,
        headTilt: hungry ? 14 + Math.sin(f / 37 + ph) * 3 : 4,
        armF: [20 + eat * 40, 30 + eat * 50],
        armB: [16, 26],
        brow: hungry ? -0.4 : glad ? 0.45 : 0.2,
        mouth: glad ? "smile" : "neutral",
        talk: mood === "eat" ? eat * 0.3 : 0,
        eyeOpen: hungry ? 0.75 : 1,
        look: hungry ? 0.15 : 0,
      } as Partial<MusafirPose>,
    };
  };
  return [mk("mehmaanA", GHAR.GUEST_A, [0.35, 0, 1], MEHMAAN_A, 0), mk("mehmaanB", GHAR.GUEST_B, [-0.3, 0, 1], MEHMAAN_B, 2)];
};

const nekAt = (at: V3, face: V3, f: number, extra: Partial<MusafirPose> = {}): Act => ({
  key: "nek",
  at,
  face,
  h: 1.62,
  look: NEK,
  view: "back",
  pose: { ...base(f), armF: [20, 30], armB: [10, 20], ...extra } as Partial<MusafirPose>,
});

const khadima = (f: number, at: V3, face: V3, walking: boolean, tray: number, extra: Partial<MusafirPose> = {}): Act => {
  const p: Partial<MusafirPose> = { ...base(f), walk: walking ? 1 : 0, step: f / 4.6, armF: tray ? [34, 74] : [20, 30], armB: tray ? [30, 70] : [10, 24], mouth: "neutral", brow: 0.2, ...extra };
  return { key: "khadima", at, face, h: 1.6, look: KHADIMA, pose: p, holdF: tray ? <TrayHeld p={p} look={KHADIMA} n={tray} /> : undefined };
};

const actorsAt = (f: number): Act[] => {
  const id = sceneAt(f);
  if (id === "s1-hook") {
    if (f < HOOK_DOOR()) return guests(f, "hungry");
    const back = ik(f, T("s1-hook", 0.72), B("s1-hook") + 20);
    const kh = mix3(KHADIMA_DOOR, KHADIMA_LANE, back);
    return [
      khadima(f, kh, back > 0.02 ? [0.15, 0, -1] : [0, 0, 1], back > 0.02 && back < 0.98, 18),
      nekAt(NEK_DOOR, [0.35, 0, -1], f, { armF: [lerp(20, 70, ik(f, HOOK_DOOR(), HOOK_DOOR() + 14) * (1 - ck(f, T("s1-hook", 0.78), B("s1-hook")))), 60], lean: 4 }),
    ];
  }
  if (id === "s2-do-rotiyan") {
    if (f < S2_DOOR()) return []; // the plate insert
    const given = f >= GIVE();
    const pf: Partial<MusafirPose> = {
      ...base(f),
      armF: given ? [lerp(30, 120, ik(f, GIVE() + 8, GIVE() + 24)), lerp(70, 40, ik(f, GIVE() + 8, GIVE() + 24))] : [16, 24],
      armB: given ? [lerp(30, 110, ik(f, GIVE() + 8, GIVE() + 24)), lerp(70, 40, ik(f, GIVE() + 8, GIVE() + 24))] : [10, 20],
      brow: given ? 0.4 : -0.2,
      mouth: given ? "smile" : "neutral",
      headTilt: given ? -4 : 8,
      lean: 6,
    };
    const faqeer: Act = { key: "faqeer", at: FAQEER_DOOR, face: [-0.1, 0, 1], h: 1.66, look: FAQEER, pose: pf, holdF: given ? <RotiHeld p={pf} look={FAQEER} /> : undefined };
    const reach = ik(f, GIVE() - 14, GIVE()) * (1 - ik(f, GIVE() + 4, GIVE() + 16));
    return [faqeer, nekAt(NEK_DOOR, [0.4, 0, -1], f, { armF: [lerp(20, 72, reach), 60], lean: 4 + reach * 6, headTilt: 6 })];
  }
  if (id === "s3-thaal-18") {
    const [c0, c1] = S3_COUNT();
    if (f >= c0 - 4 && f < c1 + 10) return [];
    const going = ik(f, S3_BACK(), B("s3-thaal-18") + 10);
    const has = f < S3_SET() || f >= S3_BACK() - 6;
    const kh = f < S3_SET() ? mix3(KHADIMA_LANE, KHADIMA_DOOR, ik(f, A("s3-thaal-18"), S3_SET() - 10)) : mix3(KHADIMA_DOOR, KHADIMA_LANE, going);
    const walking = f < S3_SET() - 10 || (going > 0.02 && going < 0.98);
    return [khadima(f, kh, f < S3_BACK() ? [0, 0, 1] : [0.15, 0, -1], walking, has ? 18 : 0), nekAt(NEK_DOOR, [0.35, 0, -1], f, { armF: [f >= S3_BACK() - 10 && f < S3_BACK() + 14 ? 66 : 22, 56], headTilt: 8 })];
  }
  if (id === "s4-thaal-20") {
    const [c0, c1] = S4_COUNT();
    if (f >= c0 - 4 && f < c1 + 10) return [];
    if (f >= S4_KEEP()) return guests(f, "glad");
    const kh = mix3(KHADIMA_LANE, KHADIMA_DOOR, ik(f, A("s4-thaal-20") - 10, S4_SET() - 10));
    return [khadima(f, kh, [0, 0, 1], f < S4_SET() - 10, f < S4_SET() ? 20 : 0, { mouth: "smile" }), nekAt(NEK_DOOR, [0.35, 0, -1], f, { headTilt: 6 })];
  }
  if (id === "s5-waada") return [...guests(f, "wait"), nekAt(NEK_CLOTH, [0, 0, -1], f, { kneel: 1, lean: 8, headTilt: 4, armF: [24 + Math.max(0, Math.sin(f / 9)) * 18, 40], armB: [14, 24] })];
  if (id === "s6-tilawat") return [];
  if (id === "s8-raaz") {
    const [i0, i1] = S8_INSERT();
    if (f >= i0 - 3 && f < i1) return [];
    const back = ik(f, i1 + 6, B("s8-raaz"));
    const at = f < i1 ? ([1.2, 0, -6.45] as V3) : mix3([1.2, 0, -6.45], [1.05, 0, -4.2], back);
    const peek = f < i0 ? Math.max(0, Math.sin((f - A("s8-raaz")) / 8)) : 0;
    return [khadima(f, at, f < i1 ? [-0.7, 0, 0.6] : [0, 0, 1], back > 0.02 && back < 0.98, f >= i1 ? 18 : 0, { look: f < i0 ? -0.6 + peek * 1.2 : 0, mouth: f >= i1 ? "smile" : "neutral", brow: f < i0 ? 0.35 : 0.25, armF: f < i1 ? [lerp(20, 60, ck(f, i0 - 20, i0)), 50] : [34, 74] })];
  }
  // s9: the guests eat, she sits with them (from behind)
  return [...guests(f, "eat"), nekAt(NEK_CLOTH, [0, 0, -1], f, { kneel: 1, lean: 6, headTilt: 2 })];
};

// ------------------------------------------------------------------ camera
type Seg = { a: number; b: number; s0: Shot; s1: Shot; focus: V3; range: number; insert?: boolean };
const OTS_DOOR0 = sh([1.3, 1.55, -0.3], [1.0, 1.2, -3.5], 40);
const OTS_DOOR1 = sh([1.3, 1.53, -0.45], [1.0, 1.2, -3.5], 37);
const GUESTS0 = sh([-0.9, 1.18, 2.4], [-0.92, 0.72, -0.9], 42);
const GUESTS1 = sh([-0.92, 1.05, 1.65], [-0.92, 0.85, -1.0], 40);
const SEGS = (): Seg[] => {
  const g: Seg[] = [];
  const add = (a: number, b: number, s0: Shot, s1: Shot, focus: V3, range = 6, insert = false) => g.push({ a, b, s0, s1, focus, range, insert });
  const s1 = A("s1-hook");
  // s1: the hungry guests, then the tray going back at the door
  add(s1, HOOK_DOOR(), GUESTS0, GUESTS1, [-0.9, 0.9, -1.0], 5);
  add(HOOK_DOOR(), B("s1-hook"), OTS_DOOR0, OTS_DOOR1, [1.0, 1.2, -3.3], 6);
  // s2: the plate with 2 rotis, then the faqeer at the door
  const plate: V3 = [-1.22, 0.05, -0.1];
  add(A("s2-do-rotiyan"), S2_DOOR(), sh([plate[0] + 0.05, 0.9, plate[2] + 0.42], plate, 38), sh([plate[0] + 0.03, 0.62, plate[2] + 0.28], plate, 34), plate, 3, true);
  add(S2_DOOR(), B("s2-do-rotiyan"), OTS_DOOR0, OTS_DOOR1, [1.2, 1.2, -3.35], 6);
  // s3: maid at the door, the count on the stool, back she goes
  const [c0, c1] = S3_COUNT();
  const stool = TRAY_STOOL;
  const top0 = sh([stool[0] + 0.02, stool[1] + 1.15, stool[2] + 0.5], stool, 40);
  const top1 = sh([stool[0] + 0.01, stool[1] + 0.95, stool[2] + 0.36], stool, 38);
  add(A("s3-thaal-18"), c0 - 4, OTS_DOOR0, OTS_DOOR1, [1.0, 1.2, -3.3], 6);
  add(c0 - 4, c1 + 10, top0, top1, stool, 3, true);
  add(c1 + 10, B("s3-thaal-18"), sh([1.3, 1.6, -0.2], [1.05, 1.15, -4.6], 40), sh([1.3, 1.6, -0.2], [1.07, 1.15, -4.9], 39), [1.0, 1.2, -4.0], 8);
  // s4: again, the count to 20, the tray on the cloth with glad guests
  const [d0, d1] = S4_COUNT();
  add(A("s4-thaal-20"), d0 - 4, OTS_DOOR1, OTS_DOOR0, [1.0, 1.2, -3.3], 6);
  add(d0 - 4, d1 + 10, top1, top0, stool, 3, true);
  add(d1 + 10, B("s4-thaal-20"), sh([-0.9, 1.35, 1.7], [-0.9, 0.5, -0.7], 40), GUESTS0, [-0.9, 0.6, -0.7], 5);
  // s5: behind her at the cloth, the guests across
  add(A("s5-waada"), B("s5-waada"), sh([-0.62, 1.28, 2.35], [-0.95, 0.78, -0.8], 40), sh([-0.66, 1.2, 1.95], [-0.95, 0.8, -0.8], 37), [-0.9, 0.8, -0.9], 5);
  // s6: the tray in the sun beam, held high in the frame (the ayah card sits on the lower half)
  const tray = TRAY_DASTAR;
  add(A("s6-tilawat"), DAS0(), sh([tray[0] - 0.1, 1.45, tray[2] + 1.55], [tray[0], -0.2, tray[2] + 0.62], 38), sh([tray[0] + 0.1, 1.2, tray[2] + 1.2], [tray[0], -0.15, tray[2] + 0.5], 34), tray, 3, true);
  // the end of the ayah: top-down on the 20 rotis lighting up, a slow turn (2 x 10 = 20)
  add(DAS0(), B("s6-tilawat"), sh([tray[0] + 0.03, 1.2, tray[2] + 0.18], tray, 42), sh([tray[0] - 0.06, 1.0, tray[2] + 0.14], tray, 40, 8), tray, 3, true);
  // s8: from the doorway out to the lane; insert on the bench tray; she comes towards the door
  const [i0, i1] = S8_INSERT();
  const lane0 = sh([0.95, 1.4, -2.45], [0.75, 1.0, -6.6], 38);
  const lane1 = sh([0.98, 1.36, -3.0], [0.8, 1.0, -6.6], 36);
  const led = TRAY_LEDGE;
  add(A("s8-raaz"), i0 - 3, lane0, lane1, [1.0, 1.0, -6.4], 6);
  add(i0 - 3, i1, sh([led[0] + 0.02, led[1] + 1.0, led[2] + 0.42], led, 40), sh([led[0] + 0.01, led[1] + 0.85, led[2] + 0.3], led, 38), led, 3, true);
  add(i1, B("s8-raaz"), lane1, lane0, [1.05, 1.0, -5.0], 7);
  // s9: the 20 rotis on the cloth, the guests eating, a slow push
  add(A("s9-sawaal"), B("s9-sawaal") + 400, sh([-0.5, 1.4, 2.4], [-0.9, 0.55, -0.6], 40), sh([-0.55, 1.32, 2.05], [-0.9, 0.55, -0.6], 37), [-0.9, 0.5, -0.5], 5);
  return g;
};
const segAt = (f: number): Seg => {
  const g = SEGS();
  return g.find((s) => f < s.b) ?? g[g.length - 1];
};
const shotAt = (f: number) => {
  const s = segAt(f);
  return { shot: moveShot(f, s.a, s.b, s.s0, s.s1), focus: s.focus, range: s.range, insert: !!s.insert };
};

// ------------------------------------------------------------------ the trays per frame
type TrayOn = { at: V3; n: number; lit: number; skip: number[]; steam: number };
const traysAt = (f: number): TrayOn[] => {
  const id = sceneAt(f);
  const out: TrayOn[] = [];
  const S18 = [18, 19];
  if (id === "s3-thaal-18" && f >= S3_SET() && f < S3_BACK() - 6) out.push({ at: TRAY_STOOL, n: 20, lit: lerp(0, 18, ck(f, ...S3_COUNT())), skip: S18, steam: 0.6 });
  if (id === "s4-thaal-20" && f >= S4_SET() && f < S4_KEEP()) out.push({ at: TRAY_STOOL, n: 20, lit: lerp(0, 20, ck(f, ...S4_COUNT())), skip: [], steam: 0.7 });
  const onCloth = f >= S4_KEEP() && id !== "s8-raaz";
  if (onCloth) out.push({ at: TRAY_DASTAR, n: 20, lit: 20 * ik(f, DAS0() + 6, DAS1()), skip: [], steam: 1 });
  if (id === "s8-raaz") {
    const [t0, t1] = S8_TAKE();
    if (f < S8_INSERT()[1]) out.push({ at: TRAY_LEDGE, n: 20, lit: 0, skip: f >= t0 ? S18 : [], steam: 0.5 });
    void t1;
  }
  return out;
};
/** the two rotis that leave the bench tray in s8 (flying up to her hand, out of frame) */
const takenRotis = (f: number): { at: V3; o: number }[] => {
  if (sceneAt(f) !== "s8-raaz") return [];
  const [t0, t1] = S8_TAKE();
  if (f < t0 || f > t1 + 6) return [];
  return [18, 19].map((i, j) => {
    const p0 = traySlotWorld(TRAY_LEDGE, i, 20);
    const k = ik(f, t0 + j * 4, t1 + j * 4);
    return { at: [p0[0] + k * 0.55, p0[1] + Math.sin(k * Math.PI * 0.5) * 0.9, p0[2] + k * 0.25] as V3, o: 1 - ck(f, t1, t1 + 6) };
  });
};

// ------------------------------------------------------------------ 3D world
const World: React.FC<{ f: number; so?: Shot; sharp?: boolean }> = ({ f, so, sharp }) => {
  const t = f / 30;
  const s = shotAt(f);
  const shot = so ?? s.shot;
  const actors = actorsAt(f);
  const id = sceneAt(f);
  const plateRotis = id === "s2-do-rotiyan" && f < GIVE() - 8;
  return (
    <>
      <CameraRig shot={shot} />
      <Ghar t={t} door={1} beam={1} />
      {traysAt(f).map((tr0, i) => (
        <Thaal3D key={i} at={tr0.at} n={tr0.n} lit={tr0.lit} skip={tr0.skip} steam={tr0.steam} t={t} />
      ))}
      {takenRotis(f).map((r, i) => (
        <group key={"tk" + i} scale={1}>
          <Roti3D at={r.at} r={0.068} puff={0.3} yaw={i * 2} tilt={0.2} />
        </group>
      ))}
      {plateRotis &&
        [0, 1].map((i) => <Roti3D key={"pl" + i} at={[-1.22 + (i ? 0.025 : -0.02), 0.048 + i * 0.014, -0.1 + (i ? 0.02 : -0.015)]} r={0.085} puff={0.35} yaw={i * 1.7} />)}
      {!s.insert &&
        actors.map((a) => (
          <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.24} opacity={0.26} />
        ))}
      <PostFX focus={s.focus} range={sharp ? 80 : s.range} bloom={0.5} saturation={id === "s2-do-rotiyan" || id === "s8-raaz" ? 0.02 : 0.16} contrast={0.1} brightness={0.02} />
    </>
  );
};
/** The 2D puppets (the player draws `render` inside its SVG). */
const Picture: React.FC<{ f: number; so?: Shot }> = ({ f, so }) => {
  const s = shotAt(f);
  if (s.insert && !so) return null;
  const id = sceneAt(f);
  const flash = id === "s2-do-rotiyan" || id === "s8-raaz";
  return <Puppets3D shot={so ?? s.shot} actors={actorsAt(f)} filter={flash ? () => "sepia(0.18) brightness(1.03)" : undefined} />;
};

// ------------------------------------------------------------------ overlay
const textStyle = (size: number, color = "#ffe27a"): React.CSSProperties => ({
  fontFamily: "Inter, 'DejaVu Sans', sans-serif",
  fontWeight: 900,
  fontSize: size,
  color,
  textAlign: "center",
  WebkitTextStroke: `${Math.round(size / 9)}px #1a1008`,
  paintOrder: "stroke fill",
  textShadow: "0 8px 18px rgba(0,0,0,0.5)",
});
const fadeIn = (f: number, a: number, b: number, w = 8) => interpolate(f, [a, a + w, b - w, b], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
const DIPS = (): { at: number; col: string; w: number }[] => [
  { at: A("s2-do-rotiyan"), col: "#fff6e4", w: 9 },
  { at: A("s8-raaz"), col: "#fff6e4", w: 9 },
  { at: A("s9-sawaal"), col: "#fff2d6", w: 7 },
];
const Big: React.FC<{ f: number; a: number; b: number; top: number; children: React.ReactNode; pop?: number }> = ({ f, a, b, top, children, pop = 1 }) =>
  f >= a && f < b ? (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: top, opacity: fadeIn(f, a, b, 6) }}>
      <div style={{ transform: `scale(${pop})`, display: "flex", flexDirection: "column", alignItems: "center" }}>{children}</div>
    </AbsoluteFill>
  ) : null;
const popAt = (f: number, at: number) => 1 + 0.22 * Math.max(0, 1 - Math.abs(f - at) / 8);
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  useAmiriQuran();
  const dip = Math.max(0, ...DIPS().map((d) => 1 - Math.abs(f - d.at) / d.w));
  const dipCol = DIPS().reduce((b, d) => (Math.abs(f - d.at) < Math.abs(f - b.at) ? d : b)).col;
  const n = countAt(f);
  const id = sceneAt(f);
  const [c0, c1] = S3_COUNT();
  const [d0, d1] = S4_COUNT();
  const [i0, i1] = S8_INSERT();
  const q = T("s1-hook", 0.6);
  return (
    <AbsoluteFill>
      {/* hook: 18? */}
      <Big f={f} a={q} b={B("s1-hook") - 2} top={170} pop={popAt(f, q + 4)}>
        <div style={{ ...textStyle(210), lineHeight: 1 }}>
          18<span style={{ color: "#ff5a48" }}>?</span>
        </div>
        <div style={{ ...textStyle(42, "#fff2d0"), WebkitTextStroke: "5px #1a1008", marginTop: 4 }}>{tr(lang, { ur: "rotiyan wapas", en: "loaves sent back" })}</div>
      </Big>
      {/* flashback label */}
      {f >= A("s2-do-rotiyan") && f < S2_DOOR() && (
        <AbsoluteFill style={{ alignItems: "flex-start", justifyContent: "flex-start", padding: "130px 0 0 70px", opacity: fadeIn(f, A("s2-do-rotiyan"), S2_DOOR(), 10) }}>
          <div style={{ ...textStyle(40, "#fff2d0"), WebkitTextStroke: "5px #1a1008", letterSpacing: 2 }}>{tr(lang, { ur: "THODI DER PEHLE", en: "A LITTLE EARLIER" })}</div>
        </AbsoluteFill>
      )}
      <Big f={f} a={T("s2-do-rotiyan", 0.2)} b={S2_DOOR()} top={250} pop={popAt(f, T("s2-do-rotiyan", 0.2) + 4)}>
        <div style={{ ...textStyle(220), lineHeight: 1 }}>2</div>
        <div style={{ ...textStyle(42, "#fff2d0"), WebkitTextStroke: "5px #1a1008" }}>{tr(lang, { ur: "bas itni rotiyan", en: "that's all the bread" })}</div>
      </Big>
      {/* the counts */}
      {((f >= c0 && f < c1 + 12) || (f >= d0 && f < d1 + 12)) && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 200 }}>
          <div style={{ ...textStyle(230), lineHeight: 1, transform: `scale(${popAt(f, id === "s3-thaal-18" ? c1 + 2 : d1 + 2)})`, color: f >= (id === "s3-thaal-18" ? c1 : d1) ? "#ffe27a" : "#fff8e8" }}>{n}</div>
        </AbsoluteFill>
      )}
      {/* 2 for Allah */}
      <Big f={f} a={T("s5-waada", 0.12)} b={T("s5-waada", 0.7)} top={190} pop={popAt(f, T("s5-waada", 0.12) + 4)}>
        <div style={{ ...textStyle(190), lineHeight: 1 }}>2</div>
        <div style={{ ...textStyle(52, "#fff2d0"), WebkitTextStroke: "6px #1a1008" }}>{tr(lang, { ur: "Allah ke liye", en: "for Allah" })}</div>
      </Big>
      {/* 2 x 10 = 20 */}
      <Big f={f} a={DAS0()} b={B("s6-tilawat") + 4} top={150} pop={popAt(f, DAS1())}>
        <div style={{ ...textStyle(150), lineHeight: 1, whiteSpace: "nowrap" }}>
          2 <span style={{ color: "#fff2d0", fontSize: 110 }}>×</span> 10 <span style={{ color: "#fff2d0", fontSize: 110 }}>=</span> {f >= DAS1() - 4 ? 20 : "?"}
        </div>
      </Big>
      {/* the secret: 20 - 2 = 18 */}
      <Big f={f} a={i0} b={i1 + 30} top={200} pop={popAt(f, S8_TAKE()[1])}>
        <div style={{ ...textStyle(150), lineHeight: 1, whiteSpace: "nowrap" }}>
          20 <span style={{ color: "#ff8a6a" }}>− 2</span> {f >= S8_TAKE()[1] ? "= 18" : ""}
        </div>
      </Big>
      {/* the end line */}
      {f >= END0() && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 170, opacity: Math.min(1, (f - END0()) / 12) }}>
          <div style={{ ...textStyle(96), maxWidth: 1000, lineHeight: 1.08 }}>{tr(lang, { ur: "2 diye… 20 mile.", en: "Gave 2… got 20." })}</div>
          <div style={{ ...textStyle(32, "#fff2d0"), WebkitTextStroke: "4px #1a1008", marginTop: 18, maxWidth: 900 }}>Tazkirat al-Awliya · Quran 6:160</div>
        </AbsoluteFill>
      )}
      {dip > 0 && <AbsoluteFill style={{ background: dipCol, opacity: io(dip) }} />}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (real CC0 recordings in public/sfx/real); the player mutes them under the tilawat
const sfx = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const sfxList = (): FilmVisuals["sfx"] => {
  const [c0, c1] = S3_COUNT();
  const [d0, d1] = S4_COUNT();
  const ticks = (a: number, b: number, n: number) => Array.from({ length: n }, (_, i) => ({ file: "sfx/tak.wav", at: Math.round(lerp(a, b, (i + 1) / n)) - 1, volume: 0.1 }));
  return [
    sfx("birds.mp3", 0, 0.12, A("s6-tilawat")),
    sfx("breeze.mp3", 0, 0.1, A("s6-tilawat")),
    sfx("dishes.mp3", 6, 0.12),
    sfx("cloth.mp3", HOOK_DOOR() + 4, 0.2),
    sfx("footsteps-stone.mp3", T("s1-hook", 0.74), 0.16, B("s1-hook") + 10),
    { file: "sfx/rewind.wav", at: A("s2-do-rotiyan") - 6, volume: 0.22 },
    sfx("wood-knock.mp3", S2_DOOR() - 10, 0.32),
    sfx("door.mp3", S2_DOOR() - 2, 0.2),
    sfx("wood-knock.mp3", A("s3-thaal-18") + 2, 0.3),
    ...ticks(c0, c1, 18),
    sfx("magic-shimmer.mp3", c1, 0.2),
    sfx("footsteps-stone.mp3", S3_BACK() + 4, 0.16, B("s3-thaal-18") + 6),
    sfx("wood-knock.mp3", A("s4-thaal-20") - 4, 0.3),
    ...ticks(d0, d1, 20),
    sfx("magic-shimmer.mp3", d1, 0.26),
    sfx("dishes.mp3", S4_KEEP() + 4, 0.16),
    { file: "sfx/rewind.wav", at: A("s8-raaz") - 6, volume: 0.2 },
    sfx("children-play.mp3", A("s8-raaz"), 0.08, B("s8-raaz")),
    sfx("cloth.mp3", S8_TAKE()[0], 0.22),
    sfx("pigeon.mp3", A("s9-sawaal"), 0.12, B("s9-sawaal") + 200),
    { file: "sfx/chime.wav", at: END0() + 2, volume: 0.3 },
  ];
};

// ------------------------------------------------------------------ covers
const thumbText = (size: number, color: string, stroke = 18): React.CSSProperties => ({
  fontFamily: "'DejaVu Sans', Inter, sans-serif",
  fontWeight: 900,
  fontSize: size,
  lineHeight: 1.0,
  color,
  textAlign: "center",
  textTransform: "uppercase",
  WebkitTextStroke: `${stroke}px #0c0608`,
  paintOrder: "stroke fill",
  textShadow: "0 12px 26px rgba(0,0,0,0.7)",
  letterSpacing: -1,
});
const ThumbFrame: React.FC<{ f: number; so?: Shot }> = ({ f, so }) => (
  <AbsoluteFill style={{ background: "#0a0c12" }}>
    <World3D w={VW} h={VH}>
      <World f={f} so={so} sharp />
    </World3D>
    <svg width={VW} height={VH} viewBox={`0 0 ${VW} ${VH}`} style={{ position: "absolute", inset: 0 }}>
      <Picture f={f} so={so} />
    </svg>
  </AbsoluteFill>
);
/** 1: a real frame of the film with the gold ayah card (6:160), the hook's question on top. */
const ThumbCard: React.FC<{ lang: Lang }> = ({ lang }) => {
  useAmiriQuran();
  const f = T("s6-tilawat", 0.6);
  const frames = LEN("s6-tilawat");
  return (
    <AbsoluteFill>
      <ThumbFrame f={f} />
      <TilawatCard
        arabic="مَن جَآءَ بِٱلْحَسَنَةِ فَلَهُۥ عَشْرُ أَمْثَالِهَا"
        tarjuma={tr(lang, { ur: "Jo ek neki laayega, uske liye uska das guna hai.", en: "Whoever comes with a good deed will have ten times the like of it." })}
        refText="Quran 6:160"
        local={Math.round(frames * 0.96)}
        frames={frames}
        top="52%"
        maxWidth={980}
      />
      <div style={{ position: "absolute", top: 150, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", transform: "rotate(-2deg)" }}>
        <div style={{ ...thumbText(lang === "en" ? 118 : 150, "#ffffff", 16), whiteSpace: "nowrap" }}>{lang === "en" ? "Why send back" : "18 rotiyan"}</div>
        <div style={{ ...thumbText(lang === "en" ? 140 : 150, "#ffd83a", 20), marginTop: 10, whiteSpace: "nowrap" }}>{lang === "en" ? "18 loaves?" : "wapas kyun?"}</div>
      </div>
    </AbsoluteFill>
  );
};
/** 2: the tray going back at the door on top, the 20 rotis on the cloth below (owner's high-CTR model). */
const ThumbSplit: React.FC<{ lang: Lang }> = ({ lang }) => (
  <HighCtrThumb
    top={<ThumbFrame f={T("s1-hook", 0.58)} so={sh([1.42, 1.5, -1.05], [0.92, 1.18, -3.5], 34)} />}
    bottom={<ThumbFrame f={B("s6-tilawat") - 2} so={sh([TRAY_DASTAR[0] + 0.02, 0.95, TRAY_DASTAR[2] + 0.62], TRAY_DASTAR, 40)} />}
    topShift={-560}
    bottomShift={-520}
    label={lang === "en" ? "ONLY 2 IN THE HOUSE" : "GHAR MEIN SIRF 2"}
    lines={lang === "en" ? ["18 SENT BACK,", "20 KEPT. WHY?"] : ["18 WAPAS,", "20 RAKH LI. KYUN?"]}
    ribbon="Quran 6:160"
  />
);

const scene: SceneVisual = {
  nominal: [R[K][0], R[K][1]],
  beats: SIDS.map((id) => LN(id)),
  world: (f) => <World f={f} />,
  render: (f) => <Picture f={f} />,
};

export const rabiaDoRotiyanVisuals: FilmVisuals = {
  scenes: { [K]: scene },
  sfx: sfxList(),
  thumbnails: [ThumbCard, ThumbSplit],
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
  inspect: (f: number, _ctx: SceneCtx) => {
    const s = shotAt(f);
    const a = s.insert ? [] : actorsAt(f);
    return {
      closeUp: s.insert,
      shot: s.shot,
      actors: a.map((x) => ({ key: x.key, at: x.at, h: x.pose.kneel ? x.h * 0.62 : x.h, face: x.face })),
      solids: [
        [GHAR.L - 1, GHAR.L, 0, 3, -3, 6],
        [GHAR.R, GHAR.R + 1, 0, 3, -3, 6],
      ],
    };
  },
};
