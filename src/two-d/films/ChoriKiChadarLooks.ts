// Looks of chori-ki-chadar (new makeFace seeds 48xx, owner rule 2026-12-07: fresh looks every film).
// Everyone in the caravan is a Sahabi: drawn ONLY from the back / top (Puppet3D view lock), so their backs carry the
// variety (turban colours + tails, shawls, sashes, build, height). Only the people of Khaibar show faces.
import { makeFace } from "../faces";
import type { Look } from "../Musafir";

/** The young man with the two straps (lead, back view only): slim, indigo kurta, sand turban, leather sash. */
export const NAUJAWAN: Partial<Look> = {
  ...makeFace(4801, { age: 0.2 }),
  robe: "#2c3c94", robeShade: "#1f2c70", sash: "#7a4a30", vest: undefined, turban: "#e9c88e", turbanShade: "#cfa86a", headwear: "turban",
  beardLength: 0.3, beard: "#1b1530", sandal: "#7a4a30", height: 1.0, build: 0.88,
};
/** Caravan men (back / top only). */
export const SAHABA: Partial<Look>[] = [
  { ...makeFace(4811, { age: 0.5 }), robe: "#f2e5c6", robeShade: "#d8c8a4", sash: "#d4625c", turban: "#ffffff", turbanShade: "#e2ddd2", headwear: "turban", beardLength: 0.8, height: 1.05, build: 1.1 },
  { ...makeFace(4812, { age: 0.4 }), robe: "#ee8676", robeShade: "#d4625c", sash: "#1b1530", turban: "#2648b4", turbanShade: "#1c3289", headwear: "turban", beardLength: 0.7, height: 1.02, build: 1.0, shawl: "#f5c64f" },
  { ...makeFace(4813, { age: 0.6 }), robe: "#2f6f79", robeShade: "#214f58", sash: "#f2e5c6", turban: "#f2e5c6", turbanShade: "#d8c8a4", headwear: "turban", beardLength: 0.9, height: 0.98, build: 1.15 },
  { ...makeFace(4814, { age: 0.35 }), robe: "#f5c64f", robeShade: "#d9a83a", sash: "#2648b4", turban: "#ee8676", turbanShade: "#d4625c", headwear: "turban", beardLength: 0.6, height: 1.04, build: 0.95 },
  { ...makeFace(4815, { age: 0.45 }), robe: "#e8d8b8", robeShade: "#cbb894", sash: "#2f6f79", turban: "#1b1530", turbanShade: "#100c20", headwear: "turban", beardLength: 0.75, height: 1.0, build: 1.05, shawl: "#2648b4" },
  { ...makeFace(4816, { age: 0.3 }), robe: "#c9705a", robeShade: "#9c4c44", sash: "#f2e5c6", turban: "#fde39a", turbanShade: "#e8c870", headwear: "turban", beardLength: 0.5, height: 0.97, build: 0.92 },
  { ...makeFace(4817, { age: 0.55 }), robe: "#4a6fd8", robeShade: "#2648b4", sash: "#f5c64f", turban: "#f2e5c6", turbanShade: "#d8c8a4", headwear: "turban", beardLength: 0.85, height: 1.06, build: 1.12 },
];
/** People of Khaibar (not Companions: faces shown). Farmers of the date orchards + a boy. */
export const KHAIBARI: Partial<Look>[] = [
  { ...makeFace(4831, { age: 0.65 }), robe: "#7a4a30", robeShade: "#5a3422", sash: "#f5c64f", turban: "#f2e5c6", turbanShade: "#d8c8a4", headwear: "cap", beardLength: 0.9, height: 0.98, build: 1.05, shoulderCloth: "#ee8676" },
  { ...makeFace(4832, { age: 0.4 }), robe: "#d8c8a4", robeShade: "#bba984", sash: "#2f6f79", turban: "#2f6f79", turbanShade: "#214f58", headwear: "turban", beardLength: 0.55, height: 1.03, build: 0.98 },
  { ...makeFace(4833, { age: 0.0 }), robe: "#f5c64f", robeShade: "#d9a83a", sash: "#2648b4", turban: "#ffffff", turbanShade: "#e2ddd2", headwear: "none", hairColor: "#1b1530", beardLength: 0, height: 0.95, build: 0.9 },
];
