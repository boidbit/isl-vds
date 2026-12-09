// Looks of sheher-ke-kinare-daudta-aadmi (new makeFace seeds 46xx), shared with the turnaround sheet.
// The runner is cream and red-sashed against the terracotta city; the crowd is in dusty greens, ochres and indigo.
import { makeFace } from "../faces";
import type { Look } from "../Musafir";

export const HERO: Partial<Look> = {
  ...makeFace(4601, { age: 0.3 }),
  robe: "#ece0c8", robeShade: "#cdbd9f", sash: "#9a2c2c", vest: "#d8c8a4", headwear: "none", hairColor: "#261c15", beard: "#261c15", beardLength: 0.35, beardStyle: "short",
  sandal: "#6a4428", height: 1.02, build: 0.95,
};
export const LEADER: Partial<Look> = {
  ...makeFace(4620, { age: 0.5 }),
  robe: "#6a3a2a", robeShade: "#52291d", sash: "#2a3a5a", turban: "#2a3a5a", turbanShade: "#1e2c46", headwear: "turban", beardLength: 0.8, height: 1.06, build: 1.2,
};
export const C1: Partial<Look> = {
  ...makeFace(4611, { age: 0.4 }),
  robe: "#3d5a4a", robeShade: "#2e4638", sash: "#c9a24a", headwear: "cap", turban: "#6a4a2e", turbanShade: "#523822", beardLength: 0.4, height: 0.98, build: 1.0,
};
export const C2: Partial<Look> = {
  ...makeFace(4612, { age: 0.35 }),
  robe: "#8a6a3a", robeShade: "#6e5228", sash: "#7a2a2a", turban: "#e0d6c0", turbanShade: "#c4b9a0", headwear: "turban", beardLength: 0.5, height: 1.03, build: 1.05,
};
export const C3: Partial<Look> = {
  ...makeFace(4613, { age: 0.25 }),
  robe: "#2f3a5c", robeShade: "#242e4a", sash: "#d8c8a4", headwear: "none", hairColor: "#1e1612", beardLength: 0.2, height: 0.96, build: 0.92,
};
export const C4: Partial<Look> = {
  ...makeFace(4614, { age: 0.45 }),
  robe: "#a0523a", robeShade: "#82402b", sash: "#2a2a2a", turban: "#2a2a2a", turbanShade: "#1c1c1c", headwear: "turban", beardLength: 0.6, height: 1.0, build: 1.15,
};
export const C5: Partial<Look> = {
  ...makeFace(4615, { age: 0.3 }),
  robe: "#5a5a4a", robeShade: "#464638", sash: "#b0703a", headwear: "cap", turban: "#8a7a5a", turbanShade: "#6e6248", beardLength: 0.25, height: 0.99, build: 0.98,
};
