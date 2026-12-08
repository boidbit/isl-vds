// Face variety (owner, 2026-12-08: "saare characters ke face same nahi chalenge, hazaron face type hain").
// makeFace(seed) mixes every face knob of the Look (jaw, nose, eyes, brows, lips, beard, moustache, ears, cheeks,
// marks, skin, hair) into one face: 5 jaws × 11 noses × 5 eye shapes × 4 brows × 3 lips × 7 beards × 5 moustaches
// × 3 cheeks × skins × hair colours = millions of different men. Every view (front, side, back, top) draws the same
// knobs, so a man keeps his face whichever way the camera sees him. Clothes stay the film's choice.
// faceKey(look) names a face, so a new film can check it against films/LOOKS-LOG.md (never the same face twice).

import type { Look } from "./Musafir";

const rng = (seed: number) => {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export const SKINS: [string, string][] = [
  ["#f0c09a", "#d6a07a"],
  ["#e8b088", "#cc926a"],
  ["#e2a774", "#c98c5c"],
  ["#d99a66", "#bd8150"],
  ["#d39462", "#b47a4c"],
  ["#c98a58", "#a8703f"],
  ["#b8805a", "#9a6644"],
  ["#a8704a", "#8a5838"],
  ["#946040", "#784c30"],
  ["#7e5034", "#643e28"],
];
export const HAIRS = ["#1a120c", "#2a1e16", "#3a2a1e", "#4a3426", "#5a4632", "#6a4a2a", "#8a6a4a", "#9a9a98", "#d8d2c8"];
const IRIS = ["#3a2414", "#4a2e1c", "#2a1a10", "#5a3a1a", "#4a5a3a", "#3a4a5a", "#6a4a2a"];

const pick = <T,>(r: () => number, xs: readonly T[]) => xs[Math.floor(r() * xs.length) % xs.length];
const span = (r: () => number, a: number, b: number) => Math.round((a + (b - a) * r()) * 100) / 100;

export type FaceOpts = {
  /** 0 = boy, 0.3 = young man, 0.6 = middle aged, 1 = old (grey hair, wrinkles) */
  age?: number;
  /** false = no beard (boys, women); default: a beard for grown men */
  beard?: boolean;
  woman?: boolean;
};

/** A whole face from a seed (use a new seed for every new character; the same seed = the same face). */
export const makeFace = (seed: number, o: FaceOpts = {}): Partial<Look> => {
  const r = rng(seed * 7919 + 17);
  const age = o.age ?? span(r, 0.25, 0.8);
  const [skin, skinShade] = pick(r, SKINS);
  const grey = age > 0.72 ? (r() < 0.6 ? "#d8d2c8" : "#9a9a98") : age > 0.55 && r() < 0.4 ? "#9a9a98" : undefined;
  const hair = grey ?? pick(r, HAIRS.slice(0, 7));
  const beard = o.woman ? false : o.beard ?? age >= 0.2;
  const style = pick(r, ["full", "full", "short", "long", "goatee", "chinstrap", "boxed"] as const);
  return {
    skin,
    skinShade,
    jaw: pick(r, ["soft", "wide", "narrow", "pointed", "heavy"] as const),
    faceWidth: span(r, o.woman ? 0.88 : 0.9, o.woman ? 1.0 : 1.12),
    nose: pick(r, ["small", "big", "hook", "button", "broad", "long", "flat", "aquiline"] as const),
    eyes: span(r, 0.88, 1.14),
    eyeShape: pick(r, ["round", "almond", "heavy", "wide", "narrow"] as const),
    eyeGap: span(r, 0.88, 1.12),
    eyeTilt: Math.round((r() - 0.5) * 12),
    lid: r() < 0.3 ? span(r, 0.15, 0.4) : 0,
    iris: pick(r, IRIS),
    browStyle: pick(r, ["arched", "straight", "angry", "soft"] as const),
    brows: span(r, o.woman ? 0.7 : 0.85, o.woman ? 0.95 : 1.5),
    lips: pick(r, ["thin", "full", "wide"] as const),
    ears: span(r, 0.85, 1.25),
    cheeks: pick(r, ["flat", "flat", "high", "hollow"] as const),
    mole: r() < 0.18 ? (r() < 0.5 ? -1 : 1) : undefined,
    scar: !o.woman && r() < 0.08,
    hairColor: hair,
    beard: hair,
    beardGrey: !!grey && grey !== "#d8d2c8" && r() < 0.7,
    beardLength: beard ? span(r, style === "long" ? 1.1 : 0.5, style === "long" ? 1.8 : 1.3) : 0,
    beardStyle: beard ? style : undefined,
    moustache: beard ? pick(r, ["full", "full", "thin", "walrus", "handlebar", "none"] as const) : o.woman || age < 0.2 ? "none" : pick(r, ["none", "none", "thin", "full"] as const),
    age: Math.max(0, Math.round((age - 0.25) * 100) / 100),
    hair: 1,
  };
};

/** Short name of a face (for the looks log): two men with the same key look alike. */
export const faceKey = (l: Partial<Look>) =>
  [l.jaw ?? l.face ?? "-", l.nose ?? "-", l.eyeShape ?? "-", l.browStyle ?? "-", l.lips ?? "-", l.beardLength ? l.beardStyle ?? "full" : "clean", l.moustache ?? "-", l.cheeks ?? "-", l.skin ?? "-"].join("/");
