// Look pool (owner, 2026-12-15: "puppet ka look sabme same jata hai: 8-10 looks rakho aur randomly lagao").
//
// Why: makeFace(seed) gives millions of FACES, but every man still came out as the same bearded man in a pale
// robe + white turban (profile grid, 15 Dec: four covers with one face type). The pool fixes the SILHOUETTE first
// (age, build, height, beard or none, headwear or bare head, skin range, palette family) and lets makeFace fill
// the small face knobs. 10 archetypes, each with 3 palettes; a film draws its people from the pool at random
// (scripts/pick-looks.ts: not the same archetype as the last films, result logged in films/look-pool-log.json).
//
// Use in a film:   const HERO = poolLook("naujawan", 7301, 1);   // archetype, face seed, palette 0..2
// Islamic rules still win: never a Prophet, Companion or angel; the revered Imams/auliya only from behind (CLAUDE.md).
// The long-white-beard buzurg in a white turban is NOT in the pool (rested, it is on every cover); ask the owner.

import { SKINS, makeFace } from "../faces";
import type { Look } from "../Musafir";

export type PoolEntry = {
  id: string;
  /** one line for the camera plan */
  who: string;
  kind: "man" | "woman" | "boy";
  band: "young" | "mid" | "old";
  /** draw the puppet at this scale so a boy is ~0.7 of a man in the same frame */
  scale: number;
  /** face knobs given to makeFace */
  face: { age: number; beard: boolean; woman?: boolean };
  /** index range into SKINS (0 = lightest, 9 = darkest) */
  skin: [number, number];
  /** fixed shape of this archetype (overrides makeFace) */
  fixed: Partial<Look>;
  /** three palettes (clothes + headwear colours), picked by index */
  palettes: [Partial<Look>, Partial<Look>, Partial<Look>];
};

const P = (robe: string, robeShade: string, sash: string, extra: Partial<Look> = {}): Partial<Look> => ({ robe, robeShade, sash, ...extra });

export const POOL: PoolEntry[] = [
  {
    id: "naujawan",
    who: "clean-shaven young man (~24), bare head with thick black hair, slim and tall, bright robe + vest",
    kind: "man", band: "young", scale: 1, face: { age: 0.3, beard: false }, skin: [1, 6],
    fixed: { headwear: "none", hair: 1, hairColor: "#1a120c", build: 0.9, height: 1.05, jaw: "narrow", cheeks: "flat", moustache: "thin" },
    palettes: [
      P("#2f7a6a", "#245e52", "#8a2a3a", { vest: "#e8d9b0" }),
      P("#b8472f", "#93371f", "#2a2a3a", { vest: "#2e4a6a" }),
      P("#3a4f86", "#2c3d68", "#e0b04a", { vest: "#d8d0c0" }),
    ],
  },
  {
    id: "dukaandaar",
    who: "stout shopkeeper (~45), round face, short boxed black beard, small embroidered cap, wide and short",
    kind: "man", band: "mid", scale: 1, face: { age: 0.55, beard: true }, skin: [2, 6],
    fixed: { headwear: "cap", build: 1.2, height: 0.95, face: "round", jaw: "soft", beardStyle: "boxed", beardLength: 0.6, moustache: "full", beardGrey: false, hairColor: "#1a120c", beard: "#1a120c" },
    palettes: [
      P("#d9a63a", "#b8862a", "#5a3a22", { vest: "#6a3a2a", turban: "#f4efe2", turbanShade: "#d8d0c0" }),
      P("#a9b8a0", "#8a9a82", "#7a4a2a", { vest: "#3a5a4a", turban: "#e8e2d0", turbanShade: "#cfc8b0" }),
      P("#c9835a", "#a8683f", "#3a2a22", { vest: "#2a3f5a", turban: "#f0e8d8", turbanShade: "#d6cdb8" }),
    ],
  },
  {
    id: "mazdoor",
    who: "lean labourer (~32), tanned, hollow cheeks, stubble, faded head-wrap and a cloth over the shoulder",
    kind: "man", band: "young", scale: 1, face: { age: 0.4, beard: true }, skin: [6, 9],
    fixed: { headwear: "turban", build: 0.88, height: 1.06, cheeks: "hollow", beardStyle: "short", beardLength: 0.45, moustache: "thin", stoop: 3 },
    palettes: [
      P("#b0602f", "#8f4b22", "#5a4632", { turban: "#a8382e", turbanShade: "#872a22", shoulderCloth: "#d8c8a0" }),
      P("#6a7a5a", "#556448", "#3a3226", { turban: "#c8b48a", turbanShade: "#a8946a", shoulderCloth: "#9a4a3a" }),
      P("#7a7468", "#625c52", "#2a2622", { turban: "#3a5a7a", turbanShade: "#2a4560", shoulderCloth: "#c8a85a" }),
    ],
  },
  {
    id: "ameer",
    who: "heavy rich merchant (~52), goatee, big coloured turban, waistcoat and gold sash",
    kind: "man", band: "mid", scale: 1, face: { age: 0.55, beard: true }, skin: [0, 4],
    fixed: { headwear: "turban", build: 1.14, height: 1.02, jaw: "heavy", beardStyle: "goatee", beardLength: 0.7, moustache: "handlebar", lid: 0.3 },
    palettes: [
      P("#5a2a6a", "#431f50", "#e0b04a", { vest: "#1f6a4a", turban: "#c8a23a", turbanShade: "#a8842a" }),
      P("#1f4a6a", "#173a52", "#e8c870", { vest: "#8a1f3a", turban: "#eadfc4", turbanShade: "#cdbf9d" }),
      P("#8a1f3a", "#6a172c", "#d8b05a", { vest: "#2a2a3a", turban: "#2a3a5a", turbanShade: "#1c2a44" }),
    ],
  },
  {
    id: "kisan",
    who: "weathered farmer (~42), big walrus moustache and no beard, straw-coloured cap, broad shoulders",
    kind: "man", band: "mid", scale: 1, face: { age: 0.5, beard: false }, skin: [4, 8],
    fixed: { headwear: "cap", build: 1.08, height: 1.0, moustache: "walrus", beardLength: 0, hairColor: "#3a2a1e", cheeks: "high", nose: "broad" },
    palettes: [
      P("#7a8a4a", "#617038", "#5a3a22", { turban: "#e0c47a", turbanShade: "#c4a75a" }),
      P("#d8c8a0", "#b8a67e", "#6a4a2a", { turban: "#8a5a3a", turbanShade: "#6e452a" }),
      P("#9a5a3a", "#7a452a", "#3a3a2a", { turban: "#d8d0b8", turbanShade: "#bdb59a" }),
    ],
  },
  {
    id: "buzurg-ganja",
    who: "thin bald old man (~68), grey moustache, no beard, bent back, blanket shawl",
    kind: "man", band: "old", scale: 1, face: { age: 1, beard: false }, skin: [3, 7],
    fixed: { headwear: "none", hair: 0, hairColor: "#9a9a98", moustache: "walrus", beardLength: 0, build: 0.86, height: 0.96, stoop: 9, cheeks: "hollow", nose: "big", ears: 1.2 },
    palettes: [
      P("#8a96a8", "#6f7a8a", "#4a4a52", { shawl: "#b89a6a" }),
      P("#a89a7a", "#8a7d60", "#5a4632", { shawl: "#5a6a7a" }),
      P("#6a7a70", "#556258", "#3a3a32", { shawl: "#a8553a" }),
    ],
  },
  {
    id: "ladka",
    who: "boy (~11), smooth face, big eyes, thick bare-headed hair, bright small kurta",
    kind: "boy", band: "young", scale: 0.68, face: { age: 0, beard: false }, skin: [1, 8],
    fixed: { headwear: "none", hair: 1, hairColor: "#1a120c", beardLength: 0, moustache: "none", build: 0.85, height: 1, eyes: 1.14, face: "round", jaw: "soft", ears: 1.2, age: 0 },
    palettes: [
      P("#3a8ab8", "#2c6e94", "#e8d8a0"),
      P("#e8a02f", "#c4821c", "#3a5a8a"),
      P("#c94a4a", "#a43838", "#2a3a2a"),
    ],
  },
  {
    id: "maa",
    who: "mother (~32), deep-coloured headscarf covering hair, long robe, soft round face",
    kind: "woman", band: "mid", scale: 0.95, face: { age: 0.35, beard: false, woman: true }, skin: [1, 7],
    fixed: { headwear: "scarf", beardLength: 0, moustache: "none", build: 0.92, height: 0.97 },
    palettes: [
      P("#8a3a2a", "#6a2c20", "#3a2a22", { turban: "#2a3a5a", turbanShade: "#1c2a44" }),
      P("#3a4f86", "#2c3d68", "#d8b05a", { turban: "#8a2a4a", turbanShade: "#6a1f38" }),
      P("#2f6a5a", "#245246", "#e8d8a0", { turban: "#e8d0a0", turbanShade: "#cdb482" }),
    ],
  },
  {
    id: "nani",
    who: "grandmother (~66), pale headscarf, deep wrinkles, bent back, plain muted robe",
    kind: "woman", band: "old", scale: 0.92, face: { age: 0.95, beard: false, woman: true }, skin: [2, 8],
    fixed: { headwear: "scarf", beardLength: 0, moustache: "none", build: 0.9, height: 0.94, stoop: 10, cheeks: "hollow" },
    palettes: [
      P("#6a5a78", "#524660", "#3a3040", { turban: "#e8e2d4", turbanShade: "#cdc6b4" }),
      P("#7a8a96", "#626f7a", "#5a5a62", { turban: "#f2eee4", turbanShade: "#d6d0c2" }),
      P("#8a7a5a", "#6e6046", "#4a3a2a", { turban: "#d8e2d8", turbanShade: "#b8c6b8" }),
    ],
  },
  {
    id: "pardesi",
    who: "tall dark-skinned traveller (~35), trimmed short beard, plain white cap, long stride, earth-coloured robe",
    kind: "man", band: "mid", scale: 1, face: { age: 0.4, beard: true }, skin: [8, 9],
    fixed: { headwear: "cap", build: 0.98, height: 1.09, jaw: "wide", beardStyle: "short", beardLength: 0.5, moustache: "thin", cheeks: "high" },
    palettes: [
      P("#2a3f6a", "#1f3052", "#d8b05a", { turban: "#f6f2e8", turbanShade: "#dcd6c6" }),
      P("#3f6a5a", "#305246", "#d8b05a", { turban: "#f2ece0", turbanShade: "#d6cfbe" }),
      P("#d8d0b8", "#b8b098", "#7a3a2a", { turban: "#e8e0cc", turbanShade: "#cfc6ac" }),
    ],
  },
];

/** The ready Look of one archetype. `seed` = a NEW face seed per character (film number x 100 + n), `palette` 0..2. */
export const poolLook = (id: string, seed: number, palette = 0): Partial<Look> => {
  const e = POOL.find((p) => p.id === id);
  if (!e) throw new Error(`look pool: no archetype "${id}" (have ${POOL.map((p) => p.id).join(", ")})`);
  const face = makeFace(seed, e.face);
  const [a, b] = e.skin;
  // pick the skin deterministically from the seed inside the archetype's range
  const sk = SKINS[a + (Math.abs(Math.floor(seed * 2654435761)) % (b - a + 1))];
  return { ...face, skin: sk[0], skinShade: sk[1], ...e.fixed, ...e.palettes[palette % 3] };
};

/** Draw scale for this archetype (a boy ~0.7 of a man in the same frame). */
export const poolScale = (id: string) => POOL.find((p) => p.id === id)?.scale ?? 1;
