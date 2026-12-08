// Looks of gufa-wale-naujawan (new makeFace seeds 41xx), shared with the turnaround sheet.
import { makeFace } from "../faces";
import type { Look } from "../Musafir";

export const HERO: Partial<Look> = {
  ...makeFace(4101, { age: 0.3 }),
  robe: "#2f6f7a", robeShade: "#245860", sash: "#d8a03a", vest: "#e8dcc0", headwear: "none", hairColor: "#2a1e16", beard: "#2a1e16", beardLength: 0.45, beardStyle: "short",
  sandal: "#6a4428", height: 1.0, build: 0.95,
};
export const Y2: Partial<Look> = {
  ...makeFace(4102, { age: 0.32 }),
  robe: "#a8542e", robeShade: "#8a4222", sash: "#3a4a6a", turban: "#f2ead8", turbanShade: "#d8cdb4", headwear: "turban", beardLength: 0.7, height: 1.03, build: 1.05,
};
export const Y3: Partial<Look> = {
  ...makeFace(4103, { age: 0.27 }),
  robe: "#6a7a3a", robeShade: "#56642c", sash: "#8a2a3a", turban: "#6a4a2e", turbanShade: "#523822", headwear: "cap", beardLength: 0.3, height: 0.97, build: 0.9,
};
export const KEEPER: Partial<Look> = {
  ...makeFace(4110, { age: 0.55 }),
  robe: "#d8c8a0", robeShade: "#bca880", vest: "#6a3a5a", sash: "#2a5a4a", turban: "#e8e0cc", turbanShade: "#cfc4aa", headwear: "turban", build: 1.15, height: 0.98,
};
export const GUARD: Partial<Look> = {
  ...makeFace(4115, { age: 0.45 }),
  robe: "#7a2a24", robeShade: "#5e1e1a", vest: "#8a8478", sash: "#2a2420", turban: "#9a9488", turbanShade: "#7a7468", headwear: "cap", build: 1.25, height: 1.06,
};
