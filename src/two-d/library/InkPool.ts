// Look pool for the INK style (owner, 2026-12-15: "puppet ka look sabme same jata hai, 8-10 looks rakh, randomly laga").
//
// The Ink puppets (ManFull / ManSide / ManBack / InkFace in Ink.tsx) use a small `ManLook` (tunic, head, skin, beard,
// cap), not the painted `Look` of Musafir that the pool in LookPool.ts is written for. This adapter turns a pool pick
// into a ManLook + a body scale, so an Ink film draws its people from the same 10 archetypes:
//
//   const { look, sx, sy } = inkPoolLook("mazdoor", 8201, 0);   // from `npm run looks -- <film-id>`
//   <g transform={`scale(${sx} ${sy})`}><ManBack t={t} look={look} /></g>   // feet at y=1000: scale about the feet
//
// What carries over: robe + shade colours, sash, shoulder cloth / shawl (as the cloak), headwear (turban / cap = topi /
// headscarf = dupatta / bare head = hair), skin tone, beard colour or none, build (width) and height (+ the archetype's
// scale, e.g. a boy ~0.7). What the Ink puppet cannot show: moustache shapes, nose, eye shape, wrinkles.

import { poolLook, poolScale } from "./LookPool";
import type { ManLook } from "./Ink";

const hex = (c: string): [number, number, number] => {
  const h = c.replace("#", "");
  const f = h.length === 3 ? h.split("").map((x) => x + x).join("") : h;
  return [parseInt(f.slice(0, 2), 16), parseInt(f.slice(2, 4), 16), parseInt(f.slice(4, 6), 16)];
};
const toHex = (r: number, g: number, b: number) =>
  "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
/** mix a colour towards white by `a` (0..1): the highlight stripe of a turban / cap */
export const lighten = (c: string, a = 0.35) => {
  const [r, g, b] = hex(c);
  return toHex(r + (255 - r) * a, g + (255 - g) * a, b + (255 - b) * a);
};

export type InkPick = { look: ManLook; sx: number; sy: number };

/** archetype id + face seed + palette (0..2) -> Ink look and the scale to draw it at (about the feet). */
export function inkPoolLook(id: string, seed: number, palette = 0): InkPick {
  const l = poolLook(id, seed, palette);
  const k = poolScale(id);
  let head: string;
  let cap: ManLook["cap"];
  if (l.headwear === "none") {
    head = l.hairColor ?? "#2a1e16";
    cap = "hair";
  } else if (l.headwear === "scarf") {
    head = l.turban ?? "#e8d0a0";
    cap = "dupatta";
  } else if (l.headwear === "cap") {
    head = l.turban ?? "#e8d0a0";
    cap = "topi";
  } else {
    head = l.turban ?? "#e8d0a0";
    cap = undefined;
  }
  const look: ManLook = {
    tunic: l.robe ?? "#8a7a60",
    tunicD: l.robeShade ?? "#6a5c48",
    cloak: l.shawl ?? l.shoulderCloth,
    head,
    headL: lighten(head),
    skin: l.skin ?? "#d39462",
    beard: (l.beardLength ?? 0) > 0.05 ? (l.beard ?? "#2a1e16") : "none",
    sash: l.sash,
    cap,
  };
  return { look, sx: (l.build ?? 1) * k, sy: (l.height ?? 1) * k };
}
