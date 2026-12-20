// qabar-ki-pehli-raat (Sahih al-Bukhari 1338 + Jami` at-Tirmidhi 1071, Hasan). A boy at his father's fresh grave; the
// men walk away and the father hears their footsteps. In the grave he is asked about Muhammad ﷺ and the words he said
// every morning while opening his shop come to his tongue; the grave widens seventy cubits each way and fills with light;
// "May I go home and tell my family?" - "Sleep like a newlywed…". At home the boy cries all night, then sleeps under his
// nani's shawl; at dawn he opens his father's shop with the key on the red thread. "And you… what do you say every day?"
// Style #3 Asli Duniya 3D: RealQabar (graveyard, grave, shop lane, room; Poly Haven photo textures) + look-pool cut-outs
// + front close-ups + a gold Arabic card on his answer. The questioners (angels) are NEVER shown in any form: only a pale
// diffuse light from the 2D layer; the Prophet ﷺ is only named by the narrator. The father is an ordinary unnamed man
// (tasawwur); his two lines are his own voice (voice.oneCall). Place changes go through soft dips (one world per frame).
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx, type SceneVisual } from "../film/types";
import { blink, VH, VW } from "../kit";
import { CameraRig, moveShot, PostFX, Blob, shotCamera, project, type Shot, type V3 } from "../../three-d/library/World3D";
import { SebSky } from "../../three-d/library/Orchard3D";
import { RealSebLights } from "../../three-d/library/RealOrchard";
import { Dust3D, Shafts3D } from "../../three-d/library/Feel3D";
import { QB, QabristanSet, QabarSet, DukaanSet, KamraSet } from "../../three-d/library/RealQabar";
import { Puppets3D, type Puppet3DActor } from "../library/Puppet3D";
import type { Look, MusafirPose } from "../Musafir";
import { MusafirFront, type FrontPose } from "../FrontFace";
import { Hand } from "../Hand";
import { poolLook, poolScale } from "../library/LookPool";
import { TilawatCard, useAmiriQuran } from "../film/Tilawat";
import { L, R } from "./QabarKiPehliRaatClock";

type SId = keyof typeof R;
const SIDS = Object.keys(R) as SId[];
const A = (id: SId) => R[id][0];
const B = (id: SId) => R[id][1];
const cl = (v: number) => Math.max(0, Math.min(1, v));
const ck = (f: number, a: number, b: number) => cl((f - a) / Math.max(1, b - a));
const io = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const ik = (f: number, a: number, b: number) => io(ck(f, a, b));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const sn = (f: number, p: number, ph = 0) => Math.sin(f / p + ph);
const hs = (i: number, j: number) => {
  const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const sh = (pos: V3, at: V3, fov = 40): Shot => ({ pos, at, fov });
const drift = (f: number, s: Shot, a = 0.03): Shot => ({ ...s, pos: [s.pos[0] + sn(f, 37) * a, s.pos[1] + sn(f, 29) * a * 0.7, s.pos[2] + sn(f, 43) * a * 0.5] });

// ------------------------------------------------------------------ key frames (Urdu voice clock + words-ur.json)
const at = (line: string, df = 0) => L[line] + df;
const K = {
  BETA: at("s1-qabristan#0", 71), // "beta sochta raha"
  AKELE: at("s1-qabristan#0", 164), // "akele kaise?"
  QADAM: at("s1-qabristan#1"), // "Jaate qadmon ki aahat…"
  SUN: at("s1-qabristan#1", 45), // "abba sun rahe the"
  S2: A("s2-sawaal"),
  FARISHTE: at("s2-sawaal#0", 11), // "Phir do farishte aaye"
  MUHAMMAD: at("s2-sawaal#0", 40),
  KYA: at("s2-sawaal#0", 121), // "kya kehte the?"
  ZABAAN: at("s2-sawaal#1"), // "Zabaan par wahi aaya…"
  WAHI: at("s2-sawaal#1", 32),
  KHOLTE: at("s2-sawaal#1", 86), // "dukaan kholte hue kehte the"
  GAWAHI: at("s2-sawaal#2"), // abba: "Main gawahi deta hoon…"
  RASOOL: at("s2-sawaal#2", 89),
  SATTAR: at("s3-roshni#0", 11), // "Qabar sattar-sattar haath chaudi…"
  CHAUDI: at("s3-roshni#0", 49),
  ROSHAN: at("s3-roshni#0", 73), // "roshan ho gayi"
  SOJAO1: at("s3-roshni#0", 100), // "Ab so jao"
  GHAR_Q: at("s3-roshni#1"), // abba: "Kya main ghar jaakar…"
  S4: A("s4-do-raatein"),
  ROYA: at("s4-do-raatein#0", 35), // "raat bhar roya"
  KHUSH: at("s4-do-raatein#0", 90), // "khushkhabri dene aana chahte the"
  JAWAB: at("s4-do-raatein#1"), // "Jawab mila: So jao…"
  SOJAO2: at("s4-do-raatein#1", 35),
  DULHE: at("s4-do-raatein#1", 56),
  JISE: at("s4-do-raatein#1", 88), // "jise uska sabse pyara hi jagata hai"
  S5: A("s5-subah"),
  AAP: at("s5-subah#0", 7), // "Aur aap…"
  ROZ2: at("s5-subah#0", 19), // "roz kya kehte hain?"
  END: B("s5-subah"),
};
const CU = 9; // close-up dissolve (frames)
const CU1_IN = 76; // the boy's face at the grave
const CU1_OUT = 232; // he listens to the footsteps going; the face dissolves into the men leaving
const CU2_IN = 346; // abba (in the kafan) hears the question
const CU3_IN = 532; // abba at his open shop, the words on his lips
const G2_OUT = 718; // his face stays while the walls start to slide away; the camera is already pulling back behind it
const CU5_IN = 818; // "Kya main ghar jaakar…"
const CU5_OUT = 911;
const CU6_IN = 984; // the boy crying at night
const CU6_OUT = 1036;
const CU7_IN = 1262; // the boy at the open shop
const CARD_A = 578; // the gold card over his answer
const CARD_FRAMES = 108;
const END_CARD = K.END - 7;

// one world per frame: the places change under soft dips (to dark at night, to warm light for a memory or his peace)
type Place = "yard" | "grave" | "shop" | "room";
const DIPS: { a: number; m: number; b: number; col: string; peak: number; to: Place }[] = [
  { a: 274, m: 293, b: 306, col: "#050407", peak: 1, to: "grave" }, // into the earth
  { a: 438, m: 449, b: 461, col: "#ffe4b0", peak: 0.86, to: "shop" }, // the words he said every morning
  { a: 557, m: 567, b: 577, col: "#ffe4b0", peak: 0.86, to: "grave" }, // …the same words in the grave
  { a: 908, m: 924, b: 938, col: "#05060c", peak: 1, to: "room" }, // home, that night
  { a: 1058, m: 1070, b: 1081, col: "#ffd890", peak: 0.88, to: "grave" }, // his peace
  { a: 1142, m: 1152, b: 1163, col: "#161220", peak: 0.92, to: "room" }, // the boy falls asleep
  { a: 1207, m: 1222, b: 1235, col: "#05060c", peak: 1, to: "shop" }, // the next morning
];
const placeAt = (f: number): Place => {
  let p: Place = "yard";
  for (const d of DIPS) if (f >= d.m) p = d.to;
  return p;
};
const dipAt = (f: number) => {
  for (const d of DIPS) {
    if (f < d.a || f > d.b) continue;
    const k = f < d.m ? io(ck(f, d.a, d.m)) : 1 - io(ck(f, d.m, d.b));
    return { o: k * d.peak, col: d.col };
  }
  return { o: 0, col: "#000" };
};
const morning = (f: number) => f >= 1150; // the shop: the boy's morning (else his father's memory)

// ------------------------------------------------------------------ people (look pool, logged in films/look-pool-log.json)
const BOY_POOL = poolLook("ladka", 9601, 2);
/** the boy at the funeral: a cream kurta and a white cap (his own face + build from the pool) */
const BOY_FUNERAL: Partial<Look> = { ...BOY_POOL, robe: "#ece5d6", robeShade: "#cdc4b0", headwear: "cap", turban: "#fbfaf4", turbanShade: "#dedad0" };
/** at home and next morning the cap is off */
const BOY_HOME: Partial<Look> = { ...BOY_FUNERAL, headwear: "none" };
const NANI: Partial<Look> = poolLook("nani", 9602, 1);
const ABBA: Partial<Look> = poolLook("dukaandaar", 9603, 0);
/** the father in the grave: the same face, wrapped in white */
const KAFAN: Partial<Look> = { ...ABBA, headwear: "scarf", turban: "#f8f5ee", turbanShade: "#dcd6c8", robe: "#f6f3ec", robeShade: "#d8d1c3", sash: "#efe9de", vest: undefined, shawl: undefined };
const ELDER: Partial<Look> = poolLook("buzurg-ganja", 9604, 0);
const MEN: Partial<Look>[] = [poolLook("mazdoor", 9605, 1), poolLook("kisan", 9606, 2), poolLook("naujawan", 9607, 0)];
/** this film's people for the turnaround sheet (docs/turnarounds/qabar-ki-pehli-raat-*.jpg) */
export const QABAR_LOOKS = { BOY: BOY_FUNERAL, NANI, ABBA, ELDER, MEN };
const H_BOY = 1.74 * poolScale("ladka");
const H_NANI = 1.72 * poolScale("nani");
const H_ABBA = 1.82 * poolScale("dukaandaar");
const H_MAN = 1.8;
const KNEEL_TOP = 0.866; // where a kneeling puppet's head top really is (fraction of h)
const base = (f: number, seed: number): Partial<MusafirPose> => ({ time: f / 30, step: 0, walk: 0, eyeOpen: blink(f, seed) });
const P = (key: string, look: Partial<Look>, h: number, pos: V3, face: V3, pose: Partial<MusafirPose>, extra: Partial<Puppet3DActor> = {}): Puppet3DActor => ({ key, at: pos, face, h, look, pose, light: "r", ...extra });

const ABBA_SIT: V3 = [199.95, 0, 0.02];
const SHUT_AT: V3 = [400.1, 0, 0.44];
const BOY_BED_AT: V3 = [599.86, QB.BED_H, -1.0];
const NANI_AT: V3 = [598.26, QB.BED_H, 0.52];
const L_ABBA_HEAD: V3 = [200.72, 0.13, 0];
const L_ABBA_FEET: V3 = [199.0, 0.1, 0];
const L_BOY_HEAD: V3 = [598.86, QB.BED_H + 0.1, -1.12];
const L_BOY_FEET: V3 = [599.98, QB.BED_H + 0.06, -1.12];

// ------------------------------------------------------------------ things in the fist (drawn at the fist; down = screen down)
/** his father's shop key on a red thread */
const keyHeld = (f: number): React.ReactNode => {
  const sw = Math.sin(f / 11) * 5;
  return (
    <g transform={`rotate(${sw})`}>
      <path d="M -3 -4 Q -24 16 -10 38 Q 2 50 9 30 Q 12 14 4 -2" fill="none" stroke="#d0202a" strokeWidth={3.6} strokeLinecap="round" />
      <g transform="translate(4 30) rotate(78)">
        <circle cx={0} cy={0} r={10} fill="none" stroke="#4a4a4e" strokeWidth={5} />
        <circle cx={0} cy={0} r={10} fill="none" stroke="#9a9aa2" strokeWidth={1.6} />
        <rect x={9} y={-3} width={38} height={6} rx={2} fill="#7a7a80" stroke="#26262a" strokeWidth={1.6} />
        <path d="M 40 3 L 40 13 L 45 13 L 45 8 L 49 8 L 49 3 Z" fill="#7a7a80" stroke="#26262a" strokeWidth={1.6} />
      </g>
    </g>
  );
};
/** nani's tasbeeh: a loop of beads under the fist, one bead moving on with each count */
const tasbeehHeld = (f: number): React.ReactNode => {
  const sw = Math.sin(f / 9) * 6;
  const cur = Math.floor(f / 14) % 24;
  return (
    <g transform={`rotate(${sw})`}>
      {Array.from({ length: 24 }, (_, i) => {
        const a = (i / 24) * Math.PI * 2;
        return <circle key={i} cx={Math.sin(a) * 15} cy={28 - Math.cos(a) * 25} r={i === cur ? 4.4 : 3.6} fill={i === cur ? "#f2e2a8" : "#2f6e52"} stroke="#10221a" strokeWidth={1} />;
      })}
      <path d="M -1 53 L -5 70 L 5 70 L 1 53 Z" fill="#e8d6a0" stroke="#6a5a2a" strokeWidth={1} />
    </g>
  );
};

// ------------------------------------------------------------------ actors
const yardBoy = (f: number): Puppet3DActor => {
  const sob = Math.max(0, Math.sin(f / 6.5)) * ck(f, 110, 150);
  const up = ik(f, K.AKELE - 6, K.AKELE + 10);
  return P(
    "boy",
    BOY_FUNERAL,
    H_BOY,
    QB.BOY,
    [-0.04, 0, 1],
    { ...base(f, 7), kneel: 1, lean: 14 + 4 * sob, headTilt: lerp(22, 2, up), armF: [30, 8], armB: [16, 40], brow: -0.85, mouth: "sad", look: 0, grip: true },
    { hero: true, holdB: keyHeld(f) },
  );
};
const WALK = 0.022; // metres a frame (a slow funeral walk)
const walker = (key: string, look: Partial<Look>, x: number, z0: number, seed: number, f: number, pause?: [number, number]): Puppet3DActor => {
  const fw = !pause ? f : f < pause[0] ? f : f < pause[1] ? pause[0] : f - (pause[1] - pause[0]);
  const still = !!pause && f >= pause[0] && f < pause[1];
  const turn = still ? ik(f, pause![0], pause![0] + 12) * (1 - ik(f, pause![1] - 12, pause![1])) : 0;
  return P(
    key,
    look,
    H_MAN,
    [-(x + Math.sin(fw / 40 + seed) * 0.05), 0, -(z0 + fw * WALK)],
    [-lerp(0.02, 0.4, turn), 0, -lerp(1, -0.9, turn)],
    { ...base(f, seed), walk: still ? 0 : 1, step: (fw * WALK) / 0.177 + seed, lean: 3, headTilt: 8, armF: [6, 10], armB: [-4, 8], brow: -0.5, mouth: "sad", look: 0 },
  );
};
const yardCast = (f: number): Puppet3DActor[] => [
  yardBoy(f),
  walker("elder", ELDER, -0.95, 10.4, 3, f, [26, 78]),
  walker("m1", MEN[0], 0.9, 10.9, 5, f),
  walker("m2", MEN[1], -0.3, 11.4, 9, f),
  walker("m3", MEN[2], 0.3, 11.9, 13, f),
];

/** abba sitting up in the grave, wrapped in white */
const abbaSit = (f: number, pose: Partial<MusafirPose>, face: V3 = [-1, 0, 0.14]): Puppet3DActor =>
  P("abba", KAFAN, H_ABBA, ABBA_SIT, face, { ...base(f, 11), kneel: 1, lean: 2, headTilt: 0, armF: [10, 22], armB: [8, 20], brow: 0.2, mouth: "neutral", look: 0, ...pose }, { hero: true });

/** both arms pushing a rolling shutter up, seen from behind: hands in front on the edge up to the chest, then the press
 * (elbows out and up), then straight up. Returns [shoulder, elbow] in degrees. */
const pressArms = (edge: number, shY: number, arm: number): [number, number] => {
  const chest = shY - 0.3;
  if (edge <= chest) {
    const k = cl(edge / Math.max(0.2, chest));
    return [lerp(8, 30, k), lerp(20, 64, k)];
  }
  const k = cl((edge - chest) / (shY + arm - chest));
  return k < 0.45 ? [lerp(30, 112, k / 0.45), lerp(64, 76, k / 0.45)] : [lerp(112, 168, (k - 0.45) / 0.55), lerp(76, 10, (k - 0.45) / 0.55)];
};
// the shutter: his father's every morning (memory), the boy's next morning
const upAt = (f: number) => (morning(f) ? ik(f, 1240, 1276) : ik(f, 487, 530));
const lockAt = (f: number) => (morning(f) ? 1 - ck(f, 1230, 1236) : 1 - ck(f, 467, 473));
const litAt = (f: number) => (morning(f) ? ik(f, 1282, 1296) : ik(f, 531, 546));
/** abba unlocks (crouched, the key), rises with his hands under the shutter, lifts it to the top, turns to the lane */
const abbaShop = (f: number): Puppet3DActor => {
  const up = upAt(f);
  const edge = Math.min(QB.SHOP_H * up, 2.06); // the shutter's bottom edge (past his reach the spring rolls it)
  const crouch = f < 487 ? 1 : 1 - cl(edge / 0.7);
  const turn = ik(f, 534, 548);
  const [sh, el] = f < 476 ? [40, 26] : pressArms(edge, lerp(1.46, 0.95, crouch), 0.62);
  return P(
    "abba",
    ABBA,
    H_ABBA,
    SHUT_AT,
    [lerp(0, 0.12, turn), 0, lerp(-1, 1, turn)],
    { ...base(f, 11), kneel: 0.55 * crouch, lean: 4 + 16 * crouch, headTilt: lerp(10 * crouch - 6 * up, 0, turn), armF: turn > 0.5 ? [10, 18] : [sh, el], armB: turn > 0.5 ? [8, 16] : [sh - 6, el + 4], brow: 0.3, mouth: "smile", look: 0, grip: turn < 0.5 },
    { hero: true, holdF: f < 476 ? keyHeld(f) : undefined },
  );
};
/** the boy at the same shutter next morning: unlocks, pushes it up as high as he can reach (the spring rolls the rest) */
const boyShop = (f: number): Puppet3DActor => {
  const up = upAt(f);
  const edge = Math.min(QB.SHOP_H * up, 1.36); // as high as he can reach; the spring rolls the rest
  const crouch = f < 1240 ? 1 : 1 - cl(edge / 0.45);
  const let_go = ik(f, 1262, 1272);
  const [ps, pe] = pressArms(edge, lerp(0.95, 0.62, crouch), 0.41);
  const sh = f < 1237 ? 44 : lerp(ps, 14, let_go);
  const el = f < 1237 ? 26 : lerp(pe, 20, let_go);
  const reach = cl(up / 0.6);
  const turn = ik(f, 1262, 1276);
  return P(
    "boy",
    BOY_HOME,
    H_BOY,
    [SHUT_AT[0] - 0.05, 0, SHUT_AT[2] - 0.04],
    [lerp(0, 0.1, turn), 0, lerp(-1, 1, turn)],
    { ...base(f, 7), kneel: 0.6 * crouch, lean: 4 + 14 * crouch, headTilt: lerp(8 * crouch - 10 * reach, 0, turn), armF: [sh, el], armB: [sh - 6, el + 4], brow: 0.1, mouth: "neutral", look: 0, grip: let_go < 0.5 },
    { hero: true, holdF: f < 1240 ? keyHeld(f) : undefined },
  );
};
const roomBoy = (f: number): Puppet3DActor => {
  const sob = Math.max(0, Math.sin(f / 6)) * 4;
  return P("boy", BOY_HOME, H_BOY, BOY_BED_AT, [0.78, 0, 0.62], { ...base(f, 7), kneel: 1, lean: 24 + sob, headTilt: 30, armF: [30, 52], armB: [26, 48], brow: -0.95, mouth: "sad", look: 0 }, { hero: true });
};
const roomNani = (f: number): Puppet3DActor =>
  P("nani", NANI, H_NANI, NANI_AT, [0.74, 0, -0.66], { ...base(f, 13), kneel: 1, lean: 8, headTilt: 12, armF: [46, 72], armB: [18, 40], brow: -0.55, mouth: "neutral", talk: 0.12 + 0.14 * Math.abs(Math.sin(f * 0.45)), look: 0.2, grip: true }, { holdF: tasbeehHeld(f) });

// ------------------------------------------------------------------ cameras
const S = {
  // graveyard (camera north of the mound, looking south into the sun; the men walk away to the gate)
  Y0: sh([-0.42, 1.38, 1.75], [-0.12, 0.5, -1.4], 40),
  Y1: sh([-0.3, 1.22, 1.42], [-0.12, 0.6, -1.2], 38),
  Y2: sh([-0.24, 1.1, 1.18], [-0.12, 0.7, -1.0], 36),
  Y3: sh([-1.3, 0.42, 2.15], [0.35, 0.6, -12.5], 27), // long lens: the men's feet leaving through the gate
  Y4: sh([-1.2, 0.09, 1.75], [0.35, 0.34, -12.5], 27), // "abba sun rahe the": down to the ground (where he lies), the feet going
  // the grave (the body lies along x, head at +x; the top shots keep his head at the top of the screen)
  G_TOP0: sh([199.95, 1.36, 0.02], [200.38, 0.0, 0.0], 54),
  G_TOP1: sh([200.34, 1.06, 0.02], [200.6, 0.0, 0.0], 48),
  G_TOP1b: sh([200.4, 1.0, 0.03], [200.63, 0.0, 0.0], 47),
  G_IN: sh([199.0, 1.3, 0.3], [200.1, 0.75, -0.06], 56),
  G_LOW: sh([199.15, 0.95, 0.28], [200.9, 1.02, -0.2], 54),
  G_MID: sh([198.98, 1.42, 0.3], [200.1, 0.62, -0.06], 58),
  G_UP: sh([197.1, 3.3, 1.95], [200.0, 0.42, -0.1], 56),
  G_WONDER: sh([197.55, 0.55, 2.15], [200.1, 1.15, -0.4], 56),
  G_WONDER2: sh([197.9, 0.62, 1.9], [200.1, 1.25, -0.4], 56),
  G_TOP2: sh([199.8, 1.45, 0.02], [200.3, 0.0, 0.0], 56),
  G_TOP3: sh([200.3, 1.08, 0.02], [200.58, 0.0, 0.0], 48),
  // the shop lane at dawn
  SH0: sh([402.9, 1.0, 1.1], [400.0, 0.66, 0.3], 46),
  SH0b: sh([402.75, 0.98, 1.0], [400.0, 0.64, 0.3], 45),
  SH1: sh([401.8, 1.4, 4.1], [400.0, 1.15, 0.0], 46),
  SH1b: sh([401.6, 1.38, 3.8], [400.0, 1.2, 0.0], 45),
  SH_CU: sh([400.4, 1.05, 2.7], [400.0, 1.55, -1.5], 44),
  SH2: sh([401.8, 1.3, 3.9], [400.0, 0.95, 0.0], 46),
  SH3: sh([401.6, 1.25, 3.6], [400.0, 1.0, 0.0], 45),
  SH_END: sh([400.38, 1.02, 2.5], [400.0, 1.6, -1.5], 42),
  // the room at night
  RM0: sh([601.95, 1.52, -0.66], [599.3, 1.0, -1.3], 50),
  RM1: sh([601.45, 1.38, 0.32], [599.5, 0.92, -1.2], 46),
  RM_D0: sh([600.0, 1.0, -0.62], [602.3, 0.62, 0.3], 46),
  RM_D1: sh([600.75, 0.92, -0.38], [602.3, 0.55, 0.28], 42),
  RM_TOP0: sh([599.42, 1.86, -1.1], [599.08, QB.BED_H, -1.12], 54),
  RM_TOP1: sh([599.16, 1.52, -1.11], [598.98, QB.BED_H, -1.12], 48),
};

// ------------------------------------------------------------------ the plan of every frame
type Who = "boy" | "boyHome" | "abba" | "abbaK";
type FaceSpec = { who: Who; pose: Partial<FrontPose>; s?: number; x?: number; y?: number; light?: "l" | "r"; talk?: "abba" | "murmur" | "whisper" };
type LyingSpec = { who: "abba" | "boy"; o: number; pose: Partial<FrontPose>; cover?: number; hand?: number };
type Plan = { place: Place; shot: Shot; focus: V3; range: number; actors: Puppet3DActor[]; face?: FaceSpec; fade?: number; lying?: LyingSpec };
const FACE_Y = 2030; // low enough that the caption (64%) sits above the cap / hood
const FACE_S = 1.45;

// continuous camera paths (moveShot eases each leg; one leg ends exactly where the next begins)
const yardShot = (f: number): Shot =>
  f < CU1_IN + CU ? moveShot(f, 0, CU1_IN + CU, S.Y0, S.Y1)
  : f < 193 ? moveShot(f, CU1_IN + CU, 193, S.Y1, S.Y2)
  : f < 232 ? moveShot(f, 193, 232, S.Y2, S.Y3)
  : f < 244 ? S.Y3
  : moveShot(f, 244, K.S2 + 8, S.Y3, S.Y4);
const shopShot = (f: number): Shot =>
  f < 470 ? moveShot(f, K.ZABAAN - 4, 470, S.SH0, S.SH0b) : f < 502 ? moveShot(f, 470, 502, S.SH0b, S.SH1) : f < 526 ? moveShot(f, 502, 526, S.SH1, S.SH1b) : moveShot(f, 526, 567, S.SH1b, S.SH_CU);
const graveShot = (f: number): Shot =>
  f < 698 ? moveShot(f, 567, 698, S.G_IN, S.G_MID)
  : f < 786 ? moveShot(f, 698, 786, S.G_MID, S.G_UP)
  : f < 848 ? moveShot(f, 786, 848, S.G_UP, S.G_WONDER)
  : moveShot(f, 848, 926, S.G_WONDER, S.G_WONDER2);
const roomShot = (f: number): Shot => (f < 993 ? moveShot(f, 922, 993, S.RM0, S.RM1) : f < 1045 ? moveShot(f, 993, 1045, S.RM1, S.RM_D0) : moveShot(f, 1045, 1072, S.RM_D0, S.RM_D1));
const morningShot = (f: number): Shot => (f < 1258 ? moveShot(f, 1220, 1258, S.SH2, S.SH3) : moveShot(f, 1258, K.END + 75, S.SH3, S.SH_END));

const planAt = (f: number): Plan => {
  // 1-2. frame 0: the boy kneels at the fresh mound, the key in his fist; the men walk away; his face ("akele kaise?");
  // "Jaate qadmon ki aahat": low, long lens on the men leaving through the gate; "abba sun rahe the": down into the soil
  if (f < K.S2) {
    const fade = ck(f, CU1_IN, CU1_IN + CU) * (1 - ck(f, CU1_OUT, CU1_OUT + CU));
    const up = ik(f, K.AKELE - 6, K.AKELE + 10);
    const far = f > 215;
    return {
      place: "yard",
      shot: drift(f, yardShot(f), 0.01),
      focus: far ? [0, 0.4, -11] : QB.BOY,
      range: far ? 6 : 3,
      actors: yardCast(f),
      face: { who: "boy", s: 1.42, x: VW * 0.5, y: FACE_Y, light: "l", pose: { brow: lerp(-0.8, -0.95, up), lookY: lerp(0.45, -0.25, up), lookX: lerp(0.05, -0.12, up), wide: 0.25 * up, mouth: "sad", tilt: lerp(7, -2, up), turn: 0.06, tear: ck(f, 112, 186), eyeOpen: blink(f, 7) * lerp(0.78, 1, up) } },
      fade,
    };
  }
  // 3-4. the grave, dark: he lies in the white cloth (from above); a pale light comes ("do farishte aaye"); his eyes open;
  // the question: his face (wrapped in white) listening, looking up into the light
  if (f < K.ZABAAN) {
    const open = ik(f, 324, 334);
    const fade = ck(f, CU2_IN, CU2_IN + CU) * (1 - ck(f, K.ZABAAN - 9, K.ZABAAN));
    const q = ik(f, K.MUHAMMAD - 4, K.MUHAMMAD + 10);
    const calm = ik(f, K.KYA + 6, K.KYA + 22);
    return {
      place: "grave",
      shot: drift(f, f < CU2_IN + CU ? moveShot(f, K.S2 - 2, CU2_IN + CU, S.G_TOP0, S.G_TOP1) : moveShot(f, CU2_IN + CU, K.ZABAAN + 20, S.G_TOP1, S.G_TOP1b), 0.006),
      focus: L_ABBA_HEAD,
      range: 2,
      actors: [],
      lying: { who: "abba", o: 1 - fade, pose: { eyeOpen: open * blink(f, 11), brow: lerp(0, 0.35, open), wide: 0.35 * open, lookY: 0, lookX: 0, mouth: "neutral" } },
      face: { who: "abbaK", s: FACE_S, x: VW * 0.5, y: FACE_Y, light: "r", pose: { brow: lerp(0.35, 0.55, q) - 0.25 * calm, wide: lerp(0.35, 0.6, q) * (1 - 0.5 * calm), lookY: lerp(-0.3, -0.2, calm), lookX: 0.08, mouth: calm > 0.5 ? "smile" : "neutral", tilt: -3 + sn(f, 30) * 1.5, turn: 0.05, eyeOpen: blink(f, 11) } },
      fade,
    };
  }
  // 5-6. memory: dawn at his shop, the key, the padlock, the shutter rolling up; then his face in the morning light,
  // the words on his lips
  if (f < 567) {
    return {
      place: "shop",
      shot: drift(f, shopShot(f), 0.01),
      focus: [400.1, 1.2, 0.2],
      range: 3,
      actors: [abbaShop(f)],
      face: { who: "abba", s: FACE_S, x: VW * 0.5, y: FACE_Y, light: "l", pose: { brow: 0.3, lookY: -0.2, lookX: 0.1, mouth: "smile", tilt: 3, turn: -0.06, eyeOpen: blink(f, 11) * 0.92 }, talk: "murmur" },
      fade: ck(f, CU3_IN, CU3_IN + CU),
    };
  }
  // 7-9. the same words in the grave, his own voice (the gold card opens over him); he sits in the narrow pit;
  // "sattar-sattar haath chaudi": the walls slide away, the camera rises; "roshan": light floods; "Ab so jao": wonder;
  // "Kya main ghar jaakar, ghar walon ko bata aaun?": his eager face in the light (his own voice)
  if (f < K.S4) {
    const done = ik(f, K.RASOOL + 14, K.RASOOL + 34);
    const look = ik(f, K.CHAUDI - 10, K.CHAUDI + 20);
    const wow = ik(f, K.ROSHAN - 2, K.ROSHAN + 16);
    const second = f >= CU5_IN;
    const fade = second ? ck(f, CU5_IN, CU5_IN + CU) * (1 - ck(f, CU5_OUT, CU5_OUT + CU)) : 1 - ck(f, G2_OUT, G2_OUT + CU);
    const eager = ik(f, K.GHAR_Q, K.GHAR_Q + 20);
    const sit = f < G2_OUT ? abbaSit(f, { brow: 0.4, mouth: "smile", headTilt: -6 }) : second ? abbaSit(f, { headTilt: -12, brow: 0.7, mouth: "smile", armF: [20, 16], armB: [16, 14] }, [-0.5, 0, 0.86]) : abbaSit(f, { headTilt: lerp(-4, -14, wow), brow: lerp(0.3, 0.75, wow), mouth: wow > 0.4 ? "open" : "neutral", armF: [lerp(10, 58, wow), lerp(22, 14, wow)], armB: [lerp(8, 52, wow), lerp(20, 12, wow)] }, [lerp(-1, -0.4, look) + 0.3 * Math.sin(f / 22) * look * (1 - wow), 0, lerp(0.14, 0.9, look) * (1 - 0.6 * wow) + 0.3 * wow]);
    return {
      place: "grave",
      shot: drift(f, graveShot(f), 0.01),
      focus: ABBA_SIT,
      range: 2 + 7 * ik(f, 726, 786),
      actors: [sit],
      face: second
        ? { who: "abbaK", s: FACE_S, x: VW * 0.5, y: FACE_Y, light: "l", pose: { brow: lerp(0.6, 0.8, eager), wide: lerp(0.35, 0.5, eager), lookY: lerp(-0.3, -0.45, eager), lookX: -0.08, mouth: "smile", tilt: lerp(-4, 4, eager) + sn(f, 26) * 1.5, turn: -0.06, eyeOpen: blink(f, 11) } }
        : { who: "abbaK", s: FACE_S, x: VW * 0.5, y: FACE_Y, light: "r", pose: { brow: lerp(0.4, 0.5, done), wide: 0.15, lookY: lerp(-0.22, -0.05, done), lookX: 0.05, mouth: "smile", tilt: -2 + sn(f, 34) * 1.4, turn: 0.04, eyeOpen: blink(f, 11) } },
      fade,
    };
  }
  // 10-11. home that night: past his cap on the peg to the boy crying on his charpai, nani with her tasbeeh; his face;
  // "abba khushkhabri dene aana chahte the": the door he would have come through, his chappals
  if (f < 1070) {
    return {
      place: "room",
      shot: drift(f, roomShot(f), 0.008),
      focus: f < 1030 ? BOY_BED_AT : [602.2, 1.0, 0.28],
      range: 2.5,
      actors: [roomBoy(f), roomNani(f)],
      face: { who: "boyHome", s: 1.42, x: VW * 0.5, y: FACE_Y, light: "r", pose: { brow: -0.95, lookY: 0.35, lookX: 0.1, mouth: "sad", tilt: 8 + sn(f, 18) * 1.5, turn: 0.08, tear: ck(f, CU6_IN + 4, CU6_OUT - 4), eyeOpen: blink(f, 7) * 0.72 } },
      fade: ck(f, CU6_IN, CU6_IN + CU) * (1 - ck(f, CU6_OUT, CU6_OUT + CU)),
    };
  }
  // 12. "So jao, dulhe ki tarah…": in the lit grave he lies smiling; his eyes close on "so jao"
  if (f < 1152) {
    const close = ik(f, K.SOJAO2, K.SOJAO2 + 8);
    return {
      place: "grave",
      shot: drift(f, moveShot(f, 1068, 1156, S.G_TOP2, S.G_TOP3), 0.005),
      focus: L_ABBA_HEAD,
      range: 3,
      actors: [],
      lying: { who: "abba", o: 1, pose: { eyeOpen: (1 - close) * blink(f, 11), brow: lerp(0.5, 0.2, close), lookY: -0.1, mouth: "smile", tilt: 0 } },
    };
  }
  // 13. "…jise uska sabse pyara hi jagata hai": the boy asleep; nani draws her shawl over him
  if (f < 1222) {
    return {
      place: "room",
      shot: drift(f, moveShot(f, 1148, 1226, S.RM_TOP0, S.RM_TOP1), 0.004),
      focus: L_BOY_HEAD,
      range: 3,
      actors: [],
      lying: { who: "boy", o: 1, pose: { eyeOpen: 0, brow: lerp(-0.4, 0.1, ck(f, 1170, 1210)), mouth: "neutral", tilt: 4 }, cover: ik(f, 1160, 1202), hand: ck(f, 1154, 1162) * (1 - ck(f, 1204, 1214)) },
    };
  }
  // 14-15. the next morning: the boy unlocks his father's shop, pushes the shutter up; his face in the first light,
  // "Aur aap… roz kya kehte hain?" - his lips move with the same words
  const calm = ik(f, 1300, 1330);
  return {
    place: "shop",
    shot: drift(f, morningShot(f), 0.008),
    focus: [400.1, 1.0, 0.3],
    range: 3,
    actors: [boyShop(f)],
    face: { who: "boyHome", s: 1.42, x: VW * 0.5, y: FACE_Y, light: "l", pose: { brow: lerp(0.15, 0.35, calm), lookY: lerp(-0.2, -0.32, calm), lookX: 0.06, mouth: calm > 0.6 ? "smile" : "neutral", tilt: 2 + sn(f, 30), turn: -0.05, eyeOpen: blink(f, 7) * lerp(1, 0.55, calm) }, talk: "whisper" },
    fade: ck(f, CU7_IN, CU7_IN + CU),
  };
};

// ------------------------------------------------------------------ light, time of day, the grave's light
const uAt = (p: Place, f: number) => (p === "yard" ? lerp(0.07, 0.1, ck(f, 0, 293)) : p === "shop" ? 0.74 : p === "room" ? 0.42 : 0.42);
const openAt = (f: number) => (f < 700 ? 0 : ik(f, K.SATTAR - 4, K.CHAUDI + 19));
const glowAt = (f: number) => (f < K.ROSHAN - 8 ? 0.16 * ik(f, K.GAWAHI + 4, K.GAWAHI + 40) : Math.max(0.16, ik(f, K.ROSHAN - 6, K.ROSHAN + 26)));
const coldAt = (f: number) => ik(f, K.FARISHTE - 4, K.FARISHTE + 26) * (1 - ik(f, K.ROSHAN - 10, K.ROSHAN + 20));
const toneAt = (p: Place, f: number) => {
  if (p === "yard") return "brightness(1.03) saturate(1.06) sepia(0.12)";
  if (p === "shop") return "brightness(1.05) saturate(1.1) sepia(0.16)";
  if (p === "room") return "brightness(0.8) saturate(0.74) hue-rotate(6deg)";
  const g = glowAt(f);
  const c = coldAt(f);
  return `brightness(${(0.72 + 0.12 * c + 0.4 * g).toFixed(3)}) saturate(${(0.7 + 0.5 * g).toFixed(3)}) sepia(${(0.04 + 0.3 * g).toFixed(3)})`;
};
const LIGHT: Record<Place, { at: V3; shadow: number; boost: number; amb: number }> = {
  yard: { at: [0, 0, -3], shadow: 16, boost: 1.0, amb: 1.12 },
  grave: { at: [200, 0, 0], shadow: 6, boost: 0, amb: 0.3 },
  shop: { at: [400, 0, 1], shadow: 12, boost: 1.1, amb: 1.2 },
  room: { at: [600, 0, 0], shadow: 4.5, boost: 1.6, amb: 0.9 },
};

// ------------------------------------------------------------------ 3D world
const World: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const p = planAt(f);
  const place = p.place;
  const u = uAt(place, f);
  const g = glowAt(f);
  const c = coldAt(f);
  const o = openAt(f);
  const Lg = LIGHT[place];
  const bg = `#${new THREE.Color("#040406").lerp(new THREE.Color("#0e1626"), c * (1 - g)).lerp(new THREE.Color("#f6d49a"), g * o).getHexString()}`;
  return (
    <>
      <CameraRig shot={p.shot} />
      {place === "grave" ? (
        <>
          <color attach="background" args={[bg]} />
          <fog attach="fog" args={[bg, lerp(4, 7, o), lerp(16, 62, o)]} />
        </>
      ) : (
        <SebSky u={u} />
      )}
      <RealSebLights u={u} at={Lg.at} shadow={Lg.shadow} boost={Lg.boost} ambBoost={place === "grave" ? 0.3 + 0.5 * c + 2.0 * g : Lg.amb} />
      <pointLight position={place === "room" ? [599.45, 2.38, -1.6] : [200, 1.86, 0.02]} color={place === "room" ? "#e2ecff" : "#d4e2ff"} intensity={place === "room" ? 2.6 : place === "grave" ? 3.4 * c : 0} distance={place === "room" ? 7 : 5} decay={1.5} />
      <pointLight position={place === "shop" ? [400, 2.0, -1.5] : [200.2, 2.4 + 4 * o, 0.1]} color={place === "shop" ? "#ffc878" : "#ffcf86"} intensity={place === "shop" ? 2.4 * litAt(f) : place === "grave" ? 1.6 * g + 8 * g * o : 0} distance={place === "shop" ? 5 : 6 + 46 * o} decay={place === "shop" ? 1.6 : 1.15} />
      <group visible={place === "yard"}>
        <QabristanSet t={t} />
      </group>
      <group visible={place === "grave"}>
        <QabarSet t={t} open={o} glow={g} cold={c} />
      </group>
      <group visible={place === "shop"}>
        <DukaanSet t={t} up={upAt(f)} lock={lockAt(f)} lit={litAt(f)} />
      </group>
      <group visible={place === "room"}>
        <KamraSet t={t} tube={1} capCol={ABBA.turban ?? "#f4efe2"} />
      </group>
      {place === "yard" && <Dust3D c={[0, 1.2, -3]} t={t} r={6} n={120} color="#f6dca8" />}
      {place === "grave" && g * o > 0.05 && (
        <Shafts3D
          beams={[
            { from: [200.6, 14, -2.2], to: [200, 0, 0], r: 2.6 },
            { from: [197.8, 14, 2.6], to: [199.8, 0, 0.2], r: 1.9 },
            { from: [202.8, 14, 1.2], to: [200.4, 0, -0.3], r: 1.7 },
          ]}
          color="#fff0c0"
          opacity={0.08 * g * o}
        />
      )}
      {place === "grave" && g > 0.2 && <Dust3D c={[200, 1.3, 0]} t={t} r={2 + 12 * o} n={180} color="#ffe6a0" size={0.03} />}
      {place === "shop" && <Dust3D c={[400, 1.3, 1.6]} t={t} r={4} n={90} color="#ffe2b0" />}
      {p.actors
        .filter((a) => a.at[1] < 0.1)
        .map((a) => (
          <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.24} opacity={0.26} />
        ))}
      <PostFX focus={p.focus} range={p.range} bloom={place === "grave" ? 0.35 + 0.9 * g : place === "room" ? 0.4 : 0.42} saturation={0.26} contrast={0.12} brightness={place === "room" ? -0.02 : 0.02} />
    </>
  );
};

// ------------------------------------------------------------------ 2D: close-ups, lying figures, light, crows, dips
const LOOK_OF: Record<Who, Partial<Look>> = { boy: BOY_FUNERAL, boyHome: BOY_HOME, abba: ABBA, abbaK: KAFAN };
const FaceCU: React.FC<{ f: number; spec: FaceSpec; talk: number; tone: string; fade: number; night: boolean }> = ({ f, spec, talk, tone, fade, night }) => {
  const x = (spec.x ?? VW / 2) + sn(f, 46) * 8;
  const y = (spec.y ?? FACE_Y) + sn(f, 53) * 5;
  const seed = spec.who.startsWith("boy") ? 7 : 11;
  return (
    <g opacity={fade}>
      <rect width={VW} height={VH} fill="#0a0806" opacity={0.1} />
      <g transform={`translate(${x} ${y})`} style={{ filter: tone }}>
        <MusafirFront x={0} y={0} s={spec.s ?? FACE_S} look={LOOK_OF[spec.who]} pose={{ t: f / 30, eyeOpen: blink(f, seed), talk, ...spec.pose }} light={spec.light} />
      </g>
      {night && <rect width={VW} height={VH} fill="#203a7a" opacity={0.12} />}
    </g>
  );
};

/** the father wrapped in white, lying on his back, seen from above; (x, y) = the face centre, ang = head->feet on screen */
const FS_ABBA = 1.16;
const KafanBody: React.FC<{ f: number; x: number; y: number; ang: number; pm: number; pose: Partial<FrontPose>; tone: string; o: number }> = ({ f, x, y, ang, pm, pose, tone, o }) => {
  const s = pm / 1000; // drawn in millimetres
  const ink = "#3a332a";
  return (
    <g transform={`translate(${x} ${y}) rotate(${ang - 90}) scale(${s})`} style={{ filter: tone }} opacity={o}>
      <ellipse cx={0} cy={880} rx={340} ry={1000} fill="#000" opacity={0.3} style={{ filter: "blur(26px)" }} />
      <path d="M -252 250 Q -266 620 -214 960 Q -178 1320 -130 1690 Q 0 1806 130 1690 Q 178 1320 214 960 Q 266 620 252 250 Q 214 140 0 120 Q -214 140 -252 250 Z" fill="#f3efe5" stroke={ink} strokeWidth={9} />
      {[
        "M -150 330 Q -170 640 -130 920",
        "M 150 330 Q 170 640 130 920",
        "M -40 380 Q -60 700 -30 940",
        "M 60 400 Q 40 700 70 930",
        "M -110 1030 Q -100 1300 -70 1600",
        "M 100 1030 Q 96 1300 70 1600",
        "M 0 1060 Q -10 1340 0 1640",
      ].map((d, i) => (
        <path key={i} d={d} fill="none" stroke="#cfc7b6" strokeWidth={10} strokeLinecap="round" opacity={0.8} />
      ))}
      <path d="M -218 920 Q 0 968 218 920 L 214 984 Q 0 1032 -214 984 Z" fill="#e8e2d2" stroke={ink} strokeWidth={6} />
      <path d="M -150 1592 Q 0 1634 150 1592 L 146 1646 Q 0 1690 -146 1646 Z" fill="#e8e2d2" stroke={ink} strokeWidth={6} />
      <path d="M 0 1690 Q -40 1760 -70 1790 M 0 1690 Q 40 1760 74 1786" fill="none" stroke="#e8e2d2" strokeWidth={20} strokeLinecap="round" />
      {/* the cloth gathered above the head */}
      <path d="M -150 -150 Q 0 -262 150 -150 Q 120 -200 0 -214 Q -120 -200 -150 -150 Z" fill="#ece6d8" stroke={ink} strokeWidth={6} />
      <path d="M -34 -206 Q 0 -232 34 -206" fill="none" stroke="#cfc7b6" strokeWidth={8} strokeLinecap="round" />
      <MusafirFront x={0} y={330 * FS_ABBA} s={FS_ABBA} look={KAFAN} pose={{ t: f / 30, ...pose }} headOnly />
      {/* the cloth under the chin, over the neck */}
      <path d="M -170 120 Q 0 236 170 120 L 262 300 Q 0 350 -262 300 Z" fill="#f3efe5" stroke={ink} strokeWidth={7} />
      <path d="M -130 196 Q 0 270 130 196" fill="none" stroke="#cfc7b6" strokeWidth={9} strokeLinecap="round" />
    </g>
  );
};

/** the boy asleep on his back (from above): pillow, kurta, open hands; nani's shawl comes up over him, her hand on its edge */
const FS_BOY = 0.92;
const BoyAsleep: React.FC<{ f: number; x: number; y: number; ang: number; pm: number; pose: Partial<FrontPose>; cover: number; hand: number; tone: string }> = ({ f, x, y, ang, pm, pose, cover, hand, tone }) => {
  const s = pm / 1000;
  const ink = "#2a2420";
  const C = { skin: BOY_HOME.skin ?? "#c98c5c", skinShade: BOY_HOME.skinShade ?? "#a86e44", robe: BOY_HOME.robe ?? "#ece5d6", robeShade: BOY_HOME.robeShade ?? "#cdc4b0" };
  const edge = lerp(1240, 330, cover); // the shawl's top edge (mm from the face centre)
  const br = Math.sin(f / 14) * 6; // breathing
  const naniSkin = NANI.skin ?? "#c98c5c";
  const naniShade = NANI.skinShade ?? "#a86e44";
  const sleeve = NANI.robe ?? "#7a8a96";
  return (
    <g transform={`translate(${x} ${y}) rotate(${ang - 90}) scale(${s})`} style={{ filter: tone }}>
      <path d="M -196 -232 Q 0 -212 196 -232 Q 222 -232 219 -204 Q 203 -90 219 26 Q 222 56 193 56 Q 0 38 -193 56 Q -222 56 -219 26 Q -203 -90 -219 -204 Q -222 -232 -196 -232 Z" fill="#e6dccb" stroke={ink} strokeWidth={5} />
      <path d="M -168 -200 Q 0 -184 168 -200 Q 186 -114 178 8 Q 0 -6 -178 8 Q -186 -114 -168 -200 Z" fill="none" stroke="#b5604a" strokeWidth={6} strokeDasharray="16 10" opacity={0.55} />
      <ellipse cx={0} cy={-70} rx={150} ry={110} fill="#bfb39c" opacity={0.45} style={{ filter: "blur(10px)" }} />
      <ellipse cx={0} cy={640} rx={250} ry={640} fill="#000" opacity={0.22} style={{ filter: "blur(22px)" }} />
      {/* kurta + pyjama */}
      <path d={`M -175 ${190 + br} Q -200 520 -150 800 L -120 1160 Q -60 1196 -12 1170 L -8 800 L 8 800 L 12 1170 Q 60 1196 120 1160 L 150 800 Q 200 520 175 ${190 + br} Q 120 120 0 112 Q -120 120 -175 ${190 + br} Z`} fill={C.robe} stroke={ink} strokeWidth={8} />
      <path d="M -60 140 L 0 300 L 60 140" fill="none" stroke={C.robeShade} strokeWidth={9} />
      {/* arms along his sides, open hands at the hips */}
      {[-1, 1].map((sd) => (
        <g key={sd}>
          <path d={`M ${sd * 168} 210 Q ${sd * 214} 420 ${sd * 200} 600`} fill="none" stroke={C.robe} strokeWidth={84} strokeLinecap="round" />
          <path d={`M ${sd * 168} 210 Q ${sd * 214} 420 ${sd * 200} 600`} fill="none" stroke={ink} strokeWidth={4} opacity={0.5} />
          <g transform={`translate(${sd * 200} 612)`}>
            <Hand mode="open" skin={C.skin} shade={C.skinShade} thumb={-sd} k={2.5} curl={0.35} />
          </g>
        </g>
      ))}
      <MusafirFront x={0} y={330 * FS_BOY} s={FS_BOY} look={BOY_HOME} pose={{ t: f / 30, ...pose }} headOnly />
      <path d="M -112 70 Q 0 150 112 70 L 176 196 Q 0 240 -176 196 Z" fill={C.robe} stroke={ink} strokeWidth={7} />
      {/* nani's shawl: maroon wool with a mustard border */}
      {cover > 0.01 && (
        <g>
          <path d={`M -330 ${edge} Q 0 ${edge - 40 + br} 330 ${edge} L 340 1320 L -340 1320 Z`} fill="#7a2a36" stroke={ink} strokeWidth={8} />
          <path d={`M -322 ${edge + 26} Q 0 ${edge - 14 + br} 322 ${edge + 26}`} fill="none" stroke="#e0a83a" strokeWidth={22} />
          <path d={`M -322 ${edge + 58} Q 0 ${edge + 18 + br} 322 ${edge + 58}`} fill="none" stroke="#3a6a5a" strokeWidth={8} />
          {[-200, -80, 60, 190].map((sx, i) => (
            <path key={i} d={`M ${sx} ${edge + 90} q ${i % 2 ? 14 : -14} 200 0 420`} fill="none" stroke="#5a1a24" strokeWidth={8} opacity={0.6} />
          ))}
        </g>
      )}
      {/* nani's hand drawing the shawl up (her arm comes from the right) */}
      {hand > 0.02 && (
        <g opacity={hand}>
          <path d={`M -300 ${edge - 6} L -1400 ${edge - 70}`} stroke={sleeve} strokeWidth={130} strokeLinecap="round" />
          <path d={`M -300 ${edge - 6} L -1400 ${edge - 70}`} stroke={ink} strokeWidth={4} opacity={0.4} />
          <path d={`M -330 ${edge - 70} L -352 ${edge + 58}`} stroke="#5a6a76" strokeWidth={22} strokeLinecap="round" />
          <g transform={`translate(-306 ${edge - 2}) rotate(-90)`}>
            <Hand mode="fist" skin={naniSkin} shade={naniShade} thumb={-1} k={3.4} />
          </g>
        </g>
      )}
    </g>
  );
};

/** the pale light when the questioners come: diffuse, from above, no shape at all */
const ColdLight: React.FC<{ f: number; k: number }> = ({ f, k }) => {
  if (k < 0.01) return null;
  return (
    <g opacity={k}>
      <defs>
        <radialGradient id="qp-cold" cx="50%" cy="-8%" r="95%">
          <stop offset="0" stopColor="#e6efff" stopOpacity={0.75} />
          <stop offset="0.55" stopColor="#a9bcdc" stopOpacity={0.2} />
          <stop offset="1" stopColor="#000000" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect width={VW} height={VH} fill="url(#qp-cold)" />
      {Array.from({ length: 26 }, (_, i) => {
        const y = (hs(i, 2) * VH + (f - K.FARISHTE) * (0.6 + hs(i, 3))) % VH;
        return <circle key={i} cx={hs(i, 1) * VW + sn(f, 30 + i, i) * 12} cy={y} r={1.6 + hs(i, 4) * 2.4} fill="#eef4ff" opacity={0.35 + 0.3 * hs(i, 5)} />;
      })}
    </g>
  );
};
/** the light that fills the grave: a warm bloom and gold motes rising */
const GoldLight: React.FC<{ f: number; k: number }> = ({ f, k }) => {
  if (k < 0.02) return null;
  return (
    <g>
      <defs>
        <radialGradient id="qp-gold" cx="50%" cy="38%" r="80%">
          <stop offset="0" stopColor="#fff2c8" stopOpacity={0.42} />
          <stop offset="0.5" stopColor="#ffd27a" stopOpacity={0.14} />
          <stop offset="1" stopColor="#000000" stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect width={VW} height={VH} fill="url(#qp-gold)" opacity={k} />
      {Array.from({ length: 44 }, (_, i) => {
        const y = VH - ((hs(i, 2) * VH + f * (1.2 + hs(i, 3) * 2.2)) % (VH + 80));
        const x = hs(i, 1) * VW + sn(f, 20 + i * 1.3, i) * 26;
        return <circle key={i} cx={x} cy={y} r={2 + hs(i, 4) * 4.5} fill="#fff1c0" opacity={k * (0.3 + 0.45 * hs(i, 5))} />;
      })}
    </g>
  );
};
/** crows crossing the late-afternoon sky over the graveyard */
const Crows: React.FC<{ f: number }> = ({ f }) => (
  <g>
    {[0, 1, 2].map((i) => {
      const k = (f - 8 - i * 22) / 230;
      if (k <= 0 || k >= 1) return null;
      const x = lerp(-80, VW + 80, k) + i * 40;
      const y = 300 + i * 70 + Math.sin(k * 9 + i) * 26;
      const flap = Math.sin(f / 2.4 + i * 1.7);
      const s = 0.8 + i * 0.15;
      return (
        <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
          <ellipse cx={0} cy={0} rx={18} ry={7} fill="#15120f" />
          <circle cx={16} cy={-3} r={6} fill="#15120f" />
          <path d="M 21 -3 L 29 -1 L 21 1 Z" fill="#2a2420" />
          <path d={`M -4 -2 Q -14 ${-30 * flap} -36 ${-24 * flap} Q -18 ${-8 * flap} -6 3 Z`} fill="#1c1814" />
          <path d={`M 2 -2 Q 10 ${-26 * flap} 24 ${-22 * flap} Q 12 ${-6 * flap} 6 3 Z`} fill="#1c1814" />
          <path d="M -18 0 L -30 -5 L -29 5 Z" fill="#15120f" />
        </g>
      );
    })}
  </g>
);

const lyingAt = (p: Plan, who: "abba" | "boy") => {
  const cam = shotCamera(p.shot, VW, VH);
  const h = project(cam, who === "abba" ? L_ABBA_HEAD : L_BOY_HEAD, VW, VH);
  const ft = project(cam, who === "abba" ? L_ABBA_FEET : L_BOY_FEET, VW, VH);
  return { x: h.x, y: h.y, pm: h.pxPerM, ang: (Math.atan2(ft.y - h.y, ft.x - h.x) * 180) / Math.PI };
};

const Picture: React.FC<{ f: number; ctx?: SceneCtx }> = ({ f, ctx }) => {
  const p = planAt(f);
  const tone = toneAt(p.place, f);
  const fade = p.face ? p.fade ?? 0 : 0;
  const hero = p.face ? (p.face.who === "abbaK" || p.face.who === "abba" ? "abba" : "boy") : "";
  const filter = (m: { a: Puppet3DActor }) => (m.a.key === hero && fade > 0 ? `${tone} opacity(${(1 - fade).toFixed(3)})` : tone);
  const voice = ctx ? ctx.talk("abba") : 0;
  const talk = !p.face ? 0 : p.face.talk === "murmur" ? (f > 546 ? 0.14 + 0.16 * Math.abs(Math.sin(f * 0.8)) : 0) : p.face.talk === "whisper" ? 0 : p.face.who === "abbaK" ? voice : 0;
  const whisper = p.face?.who === "boyHome" && p.place === "shop" && f > 1290 && f < 1344 ? 0.12 + 0.16 * Math.abs(Math.sin(f * 0.75)) : 0;
  const d = dipAt(f);
  const g = glowAt(f);
  const c = coldAt(f);
  const lie = p.lying ? lyingAt(p, p.lying.who) : null;
  return (
    <>
      <Puppets3D shot={p.shot} actors={p.actors} heroMinPx={0} filter={filter} />
      {p.lying && lie && p.lying.who === "abba" && p.lying.o > 0.01 && <KafanBody o={p.lying.o} f={f} x={lie.x} y={lie.y} ang={lie.ang} pm={lie.pm} pose={p.lying.pose} tone={tone} />}
      {p.lying && lie && p.lying.who === "boy" && <BoyAsleep f={f} x={lie.x} y={lie.y} ang={lie.ang} pm={lie.pm} pose={p.lying.pose} cover={p.lying.cover ?? 0} hand={p.lying.hand ?? 0} tone={tone} />}
      {p.place === "grave" && <ColdLight f={f} k={c * (1 - g)} />}
      {p.place === "grave" && <GoldLight f={f} k={g > 0.2 ? g : 0} />}
      {p.place === "yard" && <Crows f={f} />}
      {p.place === "room" && p.lying && <rect width={VW} height={VH} fill="#1a2a5a" opacity={0.1} />}
      {p.face && fade > 0 && <FaceCU f={f} spec={p.face} talk={Math.max(talk, whisper)} tone={tone} fade={fade} night={p.place === "room"} />}
      <defs>
        <radialGradient id="qp-vig" cx="50%" cy="50%" r="72%">
          <stop offset="0.55" stopColor="#000" stopOpacity={0} />
          <stop offset="1" stopColor="#000" stopOpacity={1} />
        </radialGradient>
      </defs>
      <rect width={VW} height={VH} fill="url(#qp-vig)" opacity={p.place === "grave" ? lerp(0.62, 0.22, g) : p.place === "room" ? 0.5 : 0.3} />
      {d.o > 0.001 && <rect width={VW} height={VH} fill={d.col} opacity={d.o} />}
    </>
  );
};

// ------------------------------------------------------------------ overlay: hook, the gold card, end line
const textStyle = (size: number, color = "#ffd25a"): React.CSSProperties => ({
  fontFamily: "Inter, 'DejaVu Sans', sans-serif",
  fontWeight: 900,
  fontSize: size,
  color,
  textAlign: "center",
  WebkitTextStroke: `${Math.round(size / 9)}px #14100a`,
  paintOrder: "stroke fill",
  textShadow: "0 8px 18px rgba(0,0,0,0.45)",
});
const ARABIC = "أَشْهَدُ أَنَّهُ عَبْدُ اللَّهِ وَرَسُولُهُ";

const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  useAmiriQuran();
  return (
    <AbsoluteFill>
      {f < 66 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 380, opacity: interpolate(f, [0, 3, 52, 66], [0.9, 1, 1, 0], { extrapolateRight: "clamp" }) }}>
          <div style={{ ...textStyle(112, "#ffe28a"), maxWidth: 1000, lineHeight: 1.04 }}>{tr(lang, { ur: "Qabar mein…", en: "Alone…" })}</div>
          <div style={{ ...textStyle(112, "#ffffff"), maxWidth: 1000, lineHeight: 1.04, marginTop: 4 }}>{tr(lang, { ur: "akele?", en: "in the grave?" })}</div>
        </AbsoluteFill>
      )}
      {f >= CARD_A - 4 && f < CARD_A + CARD_FRAMES + 14 && (
        <TilawatCard
          arabic={ARABIC}
          tarjuma={tr(lang, { ur: "Main gawahi deta hoon, woh Allah ke bande aur uske Rasool hain.", en: "I testify: he is Allah's servant and His Messenger." })}
          refText="Sahih al-Bukhari 1338"
          local={f - CARD_A}
          frames={CARD_FRAMES}
          top="13%"
          maxWidth={940}
        />
      )}
      {f >= END_CARD && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 200, opacity: Math.min(1, (f - END_CARD) / 12) }}>
          <div style={{ ...textStyle(92), maxWidth: 960, lineHeight: 1.1 }}>{tr(lang, { ur: "Roz ki gawahi, qabar ki roshni.", en: "Words of every day, light in the grave." })}</div>
          <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 32, color: "#fff6e6", marginTop: 18, textShadow: "0 2px 6px #14100a" }}>Sahih al-Bukhari 1338 · Jami` at-Tirmidhi 1071</div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (real CC0 recordings)
const sfx = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const sfxList = (): FilmVisuals["sfx"] => [
  sfx("breeze.mp3", 0, 0.16, K.S2 - 4),
  sfx("crows.mp3", 6, 0.12, 250),
  sfx("steps-mud.mp3", 0, 0.12, 110),
  sfx("steps-mud.mp3", K.QADAM - 4, 0.24, K.SUN + 14),
  sfx("breath-sigh.mp3", 150, 0.1),
  { file: "sfx/rumble.wav", at: 268, volume: 0.16 },
  sfx("heartbeat-slow.mp3", K.S2 + 2, 0.16, K.ZABAAN - 6),
  { file: "sfx/shimmer.wav", at: K.FARISHTE, volume: 0.14 },
  sfx("birds.mp3", K.ZABAAN, 0.12, 566),
  sfx("rooster-dawn.mp3", K.ZABAAN + 2, 0.09),
  sfx("keys.mp3", K.ZABAAN + 6, 0.24),
  sfx("padlock.mp3", 466, 0.3),
  sfx("shutter.mp3", 486, 0.3),
  { file: "sfx/shimmer.wav", at: CARD_A + 2, volume: 0.14 },
  sfx("rumble.mp3", K.SATTAR - 4, 0.3, K.CHAUDI + 24),
  { file: "sfx/scrape.wav", at: K.SATTAR, volume: 0.18 },
  sfx("magic-shimmer.mp3", K.ROSHAN - 4, 0.32),
  { file: "sfx/shimmer.wav", at: K.SOJAO1, volume: 0.16 },
  sfx("crickets.mp3", K.S4, 0.11, 1068),
  sfx("night-dogs.mp3", K.S4 + 40, 0.05, 1060),
  sfx("magic-shimmer.mp3", 1072, 0.18),
  sfx("crickets.mp3", 1152, 0.1, 1222),
  sfx("cloth.mp3", 1160, 0.26),
  sfx("rooster-dawn.mp3", 1220, 0.15),
  sfx("birds.mp3", 1222, 0.14, K.END + 75),
  sfx("keys.mp3", 1224, 0.24),
  sfx("padlock.mp3", 1230, 0.3),
  sfx("shutter.mp3", 1240, 0.32),
  { file: "sfx/chime.wav", at: END_CARD, volume: 0.28 },
];

const scene = (id: SId): SceneVisual => ({
  nominal: [A(id), B(id)],
  world: (f) => <World f={f} />,
  render: (f, ctx) => <Picture f={f} ctx={ctx} />,
});

export const qabarKiPehliRaatVisuals: FilmVisuals = {
  scenes: Object.fromEntries(SIDS.map((id) => [id, scene(id)])),
  sfx: sfxList(),
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
  noCaptions: (f) => f >= CARD_A - 2 && f < CARD_A + CARD_FRAMES + 8,
  inspect: (f: number) => {
    const p = planAt(f);
    const fade = p.face ? p.fade ?? 0 : 0;
    const walls: [number, number, number, number, number, number][] =
      p.place === "room"
        ? [
            [597.4, 597.7, 0, 3, -2, 2],
            [602.3, 602.6, 0, 3, -2, 2],
            [597.4, 602.6, 0, 3, -2.1, -1.8],
            [597.4, 602.6, 0, 3, 1.8, 2.1],
          ]
        : p.place === "grave" && openAt(f) < 0.05
          ? [
              [198.2, 198.8, 0, 2, -1, 1],
              [201.2, 201.8, 0, 2, -1, 1],
              [198, 202, 0, 2, -1.2, -0.56],
              [198, 202, 0, 2, 0.56, 1.2],
            ]
          : p.place === "shop"
            ? [
                [388, 398.8, 0, 6.4, -3, 0],
                [401.2, 412, 0, 6.4, -3, 0],
              ]
            : p.place === "yard"
              ? [[-22.5, 22.5, 0, 1.7, -15.8, -15.3]]
              : [];
    return {
      closeUp: fade > 0.5 || !!p.lying,
      shot: p.shot,
      actors: p.actors.map((x) => ({ key: x.key, at: x.at, h: x.pose.kneel ? x.h * (1 - (1 - KNEEL_TOP) * (x.pose.kneel ?? 0)) : x.h, face: x.face })),
      solids: walls,
    };
  },
};
