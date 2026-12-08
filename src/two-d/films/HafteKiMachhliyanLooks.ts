// Looks of hafte-ki-machhliyan (new makeFace seeds 42xx), shared with the turnaround sheet.
// Two fisherman brothers (tasawwur): the elder (broad, sun-dark, rust tunic + indigo vest, rolled sea headcloth, boxed
// beard) and the younger (lean, sand robe with a red-striped sash, white cap, light beard). Townspeople in three
// groups: the trick-players (bright, busy), the warners (plain, earnest), the silent ones (muted, sitting in the shade).
import { makeFace } from "../faces";
import type { Look } from "../Musafir";

export const ELDER: Partial<Look> = {
  ...makeFace(4201, { age: 0.42 }),
  robe: "#a8502a", robeShade: "#863e1e", vest: "#2e4a6a", sash: "#e2cfa0", turban: "#d8c8a4", turbanShade: "#bcaa86", headwear: "turban",
  jaw: "heavy", beardStyle: "boxed", beardLength: 0.55, skin: "#a86e44", skinShade: "#8a5632", build: 1.18, height: 1.03, sandal: "#5a3a22",
};
export const YOUNGER: Partial<Look> = {
  ...makeFace(4202, { age: 0.24 }),
  robe: "#dcc8a0", robeShade: "#c0aa80", sash: "#a8323a", turban: "#f8f4ea", turbanShade: "#e0dace", headwear: "cap",
  beardStyle: "short", beardLength: 0.25, build: 0.9, height: 0.98, sandal: "#6a4a2e",
};
/** The ones who kept up the trick (bright clothes, busy). */
export const TRICKSTERS: Partial<Look>[] = [0, 1, 2, 3].map((i) => ({
  ...makeFace(4210 + i, { age: [0.35, 0.5, 0.3, 0.6][i] }),
  robe: ["#d88a2a", "#7a2a4a", "#3a7a5a", "#c8a040"][i],
  robeShade: ["#b46e1a", "#5e1e3a", "#2c6046", "#a8842c"][i],
  sash: ["#2a3a5a", "#e8c050", "#f0e0c0", "#7a2a2a"][i],
  vest: [undefined, "#2a2a3a", undefined, "#5a3a2a"][i],
  turban: ["#f0e4c8", "#e8c870", "#ffffff", "#a83a2a"][i],
  turbanShade: ["#d6c8aa", "#c8aa54", "#e0dcd4", "#86281f"][i],
  headwear: (["turban", "turban", "cap", "turban"] as const)[i],
  build: [1.05, 1.15, 0.95, 1.0][i],
}));
/** The warners (plain, earnest); one is a woman. */
export const WARNERS: Partial<Look>[] = [0, 1, 2].map((i) => ({
  ...makeFace(4220 + i, { age: [0.65, 0.4, 0.5][i], woman: i === 2 }),
  robe: ["#e8e0cc", "#6a7a8a", "#4a5a6a"][i],
  robeShade: ["#cfc6b0", "#56646e", "#3a4856"][i],
  sash: ["#4a5a3a", "#e8dcc0", "#c8b088"][i],
  turban: ["#ffffff", "#e8e0d0", "#e8e2d4"][i],
  turbanShade: ["#e2ddd2", "#cfc6b4", "#cdc6b6"][i],
  headwear: (["turban", "cap", "scarf"] as const)[i],
  build: [0.9, 1.0, 0.92][i],
}));
/** The silent ones (muted, tired); one is a woman. */
export const SILENT: Partial<Look>[] = [0, 1, 2].map((i) => ({
  ...makeFace(4230 + i, { age: [0.55, 0.3, 0.45][i], woman: i === 1 }),
  robe: ["#8a8070", "#9a7a8a", "#6a6a52"][i],
  robeShade: ["#6e6658", "#7e6070", "#545440"][i],
  sash: ["#5a4a3a", "#5a4a5a", "#3a3a2a"][i],
  turban: ["#c8bca4", "#d8c8c8", "#a89a7a"][i],
  turbanShade: ["#aca088", "#bcaaaa", "#8c7e60"][i],
  headwear: (["turban", "scarf", "cap"] as const)[i],
  build: [1.1, 0.9, 1.0][i],
}));
