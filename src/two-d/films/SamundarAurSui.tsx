// Samundar aur Sui (samundar-aur-sui, Short 9:16, hybrid 3D): Sahih Muslim 2577, Hadith Qudsi. A drop on a needle's
// tip (hook) → Karim, a labourer, his children asleep hungry, lifts his hands for dua and stops ("itna bada kaise
// maange?") → "Allah farmata hai: Yaa 'ibaadee…" the camera leaves through his window into a dawn wheat field where
// every bird is fed → one plain without end fills with all mankind, a light rises from every person (their duas) →
// the lights become stars, down to an ocean at sunset: the needle dips in (Arabic card: kamaa yanqusul-mikhyatu
// idhaa udkhilal-bahr) and comes out with one drop, the camera pulls back over the ocean to the whole earth → dawn in
// Karim's room, his hands raised fully. End line: "Maango… Uska khazana khatam nahi hota."
// Look (new, LOOKS-LOG): environment-first (owner 2026-12-14: "env top level"): Sui3D sets (needle macro with a
// refracting drop, mud room by diya light, dawn wheat field, the dusk plain with 36k people and rising lights, the
// Gerstner ocean at sunset, the earth from space). Hero: Karim, thin labourer, worn umber kurta, shoulder cloth,
// off-white cap (makeFace 7401).
// Islamic rules: Allah is never shown in any form (no light figure, hand or voice acting); His words are told by
// the narrator. Jinn named in narration only, never shown. Karim and his home are a misaal (tasawwur).
// Nominal frames = the Urdu voice (SamundarAurSuiClock.ts, scripts/voice-clock.py).

import React from "react";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneCtx, type SceneVisual } from "../film/types";
import { useAmiriQuran } from "../film/Tilawat";
import { CameraRig, moveShot, PostFX, Blob, type Shot, type V3 } from "../../three-d/library/World3D";
import { KAMRA, Kamra, Khet, Maidan, NeedleMacro, NEEDLE_TIP, NeedleOverSea, Samundar, Zameen, EARTH_R } from "../../three-d/library/Sui3D";
import { Puppets3D, type Puppet3DActor } from "../library/Puppet3D";
import type { Look, MusafirPose } from "../Musafir";
import { makeFace } from "../faces";
import { HadithCard, type CardDef } from "./EkDubki";
import { L, R } from "./SamundarAurSuiClock";

type SId = keyof typeof R;
const SIDS = Object.keys(R) as SId[];
const A = (id: SId) => R[id][0];
const B = (id: SId) => R[id][1];
const LN = (id: SId, i: number, d = 0) => (L[`${id}#${i}`] ?? A(id)) + d;
const LEN = (id: SId, i: number) => (L[`${id}#${i + 1}`] ?? B(id)) - LN(id, i);
/** frame at fraction k of line i */
const T = (id: SId, i: number, k: number) => Math.round(LN(id, i) + k * LEN(id, i));
const cl = (v: number) => Math.max(0, Math.min(1, v));
const ck = (f: number, a: number, b: number) => cl((f - a) / Math.max(1, b - a));
const io = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const ik = (f: number, a: number, b: number) => io(ck(f, a, b));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const sn = (f: number, p: number, ph = 0) => Math.sin(f / p + ph);
const sh = (pos: V3, at: V3, fov = 40, roll = 0): Shot => ({ pos, at, fov, roll });
const orbit = (c: V3, r: number, a: number, y: number): V3 => [c[0] + Math.sin(a) * r, c[1] + y, c[2] + Math.cos(a) * r];

// ------------------------------------------------------------------ people (new looks, LOOKS-LOG)
const KARIM: Partial<Look> = {
  ...makeFace(7401, { age: 0.42 }),
  robe: "#7a5a3e",
  robeShade: "#5e4430",
  sash: "#3a5a6a",
  headwear: "cap",
  turban: "#e2dac6",
  turbanShade: "#c4bba6",
  shoulderCloth: "#c8b48a",
  beardLength: 0.45,
  beardStyle: "short",
  build: 0.88,
  height: 1.0,
};
const CROWD_LOOKS: Partial<Look>[] = [
  { ...makeFace(7410, { age: 0.6 }), robe: "#e8e0cc", robeShade: "#cbc2ac", sash: "#6a4a2a", headwear: "turban", turban: "#f4f0e6", turbanShade: "#d8d2c4", beardLength: 0.8, beardGrey: true },
  { ...makeFace(7411, { age: 0.3 }), robe: "#2a4a7a", robeShade: "#203a60", sash: "#c8a050", headwear: "cap", turban: "#c8a050", turbanShade: "#a8843a", beardLength: 0.3 },
  { ...makeFace(7412, { age: 0.35 }), robe: "#8a3a2a", robeShade: "#6e2e20", sash: "#e8dcc0", headwear: "none", hairColor: "#1a1410", beardLength: 0.2 },
  { ...makeFace(7413, { age: 0.5 }), robe: "#3a6a4a", robeShade: "#2c523a", sash: "#2a2a2a", headwear: "turban", turban: "#2a2a2a", turbanShade: "#1a1a1a", beardLength: 0.6 },
  { ...makeFace(7414, { age: 0.25 }), robe: "#c8a050", robeShade: "#a8843a", sash: "#5a3a6a", headwear: "scarf", turban: "#5a3a6a", turbanShade: "#462c54", beardLength: 0 },
  { ...makeFace(7415, { age: 0.45 }), robe: "#5a4a6a", robeShade: "#463a54", sash: "#d8c8a4", headwear: "cap", turban: "#f0e8d8", turbanShade: "#d8d0c0", beardLength: 0.5 },
  { ...makeFace(7416, { age: 0.15 }), robe: "#f0f0f0", robeShade: "#d8d8d8", sash: "#2a6a8a", headwear: "none", hairColor: "#2a1c12", beardLength: 0, height: 0.8 },
  { ...makeFace(7417, { age: 0.55 }), robe: "#7a5a3a", robeShade: "#5e442c", sash: "#8a2a2a", headwear: "scarf", turban: "#2a4a5a", turbanShade: "#1e3846", beardLength: 0 },
];
const RING: { x: number; z: number; l: number; h: number }[] = [
  { x: -2.4, z: -2.2, l: 0, h: 1.72 },
  { x: 2.6, z: -1.6, l: 1, h: 1.76 },
  { x: -4.2, z: -5.4, l: 2, h: 1.74 },
  { x: 1.0, z: -4.8, l: 3, h: 1.78 },
  { x: 4.4, z: -5.0, l: 4, h: 1.6 },
  { x: -1.6, z: -7.6, l: 5, h: 1.72 },
  { x: 3.0, z: -8.2, l: 6, h: 1.25 },
  { x: -5.6, z: -1.2, l: 7, h: 1.58 },
];

const base = (f: number): Partial<MusafirPose> => ({ time: f / 30, step: 0, walk: 0 });
/** dua hands: 0 down, 1 raised (palms up at the chest) */
const duaArms = (k: number, f: number): Partial<MusafirPose> => ({
  armF: [lerp(8, 46, k) + sn(f, 9) * 2 * k, lerp(10, 104, k)],
  armB: [lerp(-6, 42, k), lerp(8, 98, k)],
});

// ------------------------------------------------------------------ places + camera per scene
type Place = "needle" | "kamra" | "khet" | "maidan" | "sea" | "zameen";
type ShotOut = { place: Place; shot: Shot; focus: V3; range: number };

// key frames
const ROOM0 = () => T("s1-boond", 1, 0) - 2; // into the drop → the room
const KHET0 = () => T("s1-boond", 2, 0.5); // out of the window → the field
const FACE0 = () => T("s1-boond", 1, 0.7); // the push onto his face ("itna bada kaise maange?" on screen)
const UP0 = () => LN("s1-boond", 2) + 14; // the camera leaves him for the window
const SEA0 = () => LN("s3-samundar", 1) - 4; // stars → the ocean
const EARTH0 = () => T("s3-samundar", 3, 0.62); // pull-back → the whole earth
const DAWN0 = () => T("s4-haath", 0, 0.3); // the earth → dawn in the room

const placeAt = (f: number): Place => {
  if (f < ROOM0()) return "needle";
  if (f < KHET0()) return "kamra";
  if (f < A("s3-samundar")) return "khet";
  if (f < SEA0()) return "maidan";
  if (f < EARTH0()) return "sea";
  if (f < DAWN0()) return "zameen";
  return "kamra";
};

const KARIM_AT: V3 = KAMRA.KARIM;
const FACE: V3 = [KARIM_AT[0], 0.98, KARIM_AT[2]];

const shotAt = (f: number): ShotOut => {
  const p = placeAt(f);
  const drift = (s: Shot, a = 0.03): Shot => ({ ...s, pos: [s.pos[0] + sn(f, 37) * a, s.pos[1] + sn(f, 29) * a * 0.7, s.pos[2] + sn(f, 43) * a * 0.5] });
  if (p === "needle") {
    // a slow orbit round the tip, then a push straight into the drop
    const k = ck(f, 0, ROOM0());
    const a = lerp(0.55, -0.25, io(k));
    const r = lerp(1.25, 0.5, Math.pow(io(k), 1.4));
    const c: V3 = [NEEDLE_TIP[0], NEEDLE_TIP[1] - 0.18, NEEDLE_TIP[2]];
    return { place: p, shot: drift(sh(orbit(c, r, a, lerp(0.35, 0.02, k)), c, lerp(34, 28, k)), 0.01), focus: c, range: 0.5 };
  }
  if (p === "kamra" && f < DAWN0()) {
    const f0 = ROOM0();
    if (f < FACE0()) {
      // the empty handi (macro), then a slow lateral pan past the sleeping children to Karim lifting his hands
      const s0 = sh([0.25, 0.45, 1.35], [1.25, 0.15, 0.35], 38);
      const s1 = sh([-0.6, 0.75, 0.9], [-2.0, 0.22, -0.95], 40);
      const s2 = sh([0.75, 1.05, 2.0], [0.45, 0.82, -0.7], 38);
      const m1 = T("s1-boond", 1, 0.33);
      const s = f < m1 ? moveShot(f, f0, m1, s0, s1) : moveShot(f, m1, FACE0(), s1, s2);
      const focus: V3 = f < m1 ? (f < lerp(f0, m1, 0.45) ? KAMRA.HANDI : KAMRA.KIDS) : FACE;
      return { place: p, shot: drift(s), focus, range: 2.6 };
    }
    if (f < UP0()) {
      // "itna bada kaise maange?": a slow push onto his face, low and close
      const s = moveShot(f, FACE0(), UP0(), sh([0.62, 0.98, 1.25], [0.5, 0.9, -0.6], 34), sh([0.56, 0.96, 0.62], [0.5, 0.92, -0.6], 30));
      return { place: p, shot: drift(s, 0.01), focus: FACE, range: 1.6 };
    }
    // "Allah farmata hai…": the camera rises past him to the window and the moon
    const s = moveShot(f, UP0(), KHET0(), sh([0.4, 1.1, 1.0], [0.0, 1.3, -1.5], 40), sh([-0.55, 1.72, -1.55], [-0.6, 1.8, -3.0], 44));
    return { place: p, shot: drift(s, 0.01), focus: KAMRA.WINDOW, range: 1.5 };
  }
  if (p === "kamra") {
    // dawn: Karim lifts his hands fully; push in, then hold on his face in the warm window light
    const s0 = sh([1.4, 0.9, 1.9], [0.45, 0.95, -0.6], 40);
    const s1 = sh([0.95, 1.0, 1.7], [0.5, 1.26, -0.6], 36);
    const s2 = sh([0.85, 1.0, 1.55], [0.5, 1.26, -0.6], 34);
    const m = LN("s4-haath", 1);
    const s = f < m ? moveShot(f, DAWN0(), m, s0, s1) : moveShot(f, m, B("s4-haath"), s1, s2);
    return { place: p, shot: drift(s, 0.012), focus: FACE, range: 1.8 };
  }
  if (p === "khet") {
    // high over the field at sunrise ("Yaa 'ibaadee"), then a low glide over the wheat towards the sun
    const m = LN("s1-boond", 3);
    if (f < m) {
      const s = moveShot(f, KHET0(), m + 8, sh([0, 16, 16], [0, 3, -60], 48), sh([0, 9, 8], [0, 2.5, -60], 46));
      return { place: p, shot: drift(s, 0.08), focus: [0, 0, -30], range: 60 };
    }
    const s = moveShot(f, m, A("s3-samundar"), sh([-3.4, 1.5, 6], [-1.4, 1.4, -30], 44), sh([-1.6, 2.6, -26], [0, 2.4, -70], 46));
    return { place: p, shot: drift(s, 0.05), focus: [0, 1, -30], range: 30 };
  }
  if (p === "maidan") {
    // Karim alone on the plain, his hands up; a crane up and up while the plain fills to the horizon; tilt up
    // with the lights
    const f0 = A("s3-samundar");
    const f1 = SEA0();
    const k = ck(f, f0, f1);
    const s0 = sh([0.4, 1.4, 4.2], [0, 1.2, 0], 40);
    const s1 = sh([0, 26, 44], [0, 0, -10], 46);
    const s2 = sh([0, 70, 150], [0, 0, -220], 50);
    const s3 = sh([0, 140, 240], [0, 150, -800], 54);
    const s = k < 0.28 ? moveShot(k, 0, 0.28, s0, s1) : k < 0.72 ? moveShot(k, 0.28, 0.72, s1, s2) : moveShot(k, 0.72, 1, s2, s3);
    return { place: p, shot: drift(s, 0.05 + k * 0.6), focus: k < 0.25 ? [0, 1.2, 0] : [0, 0, -200], range: k < 0.25 ? 3 : 2000 };
  }
  if (p === "sea") {
    const tip: V3 = [0, 1.2, -6];
    // close on the needle over the waves; during the card it holds; then the pull-back over the whole ocean
    const back0 = T("s3-samundar", 3, 0.44);
    if (f < LN("s3-samundar", 3)) {
      const s = moveShot(f, SEA0(), LN("s3-samundar", 3), sh([1.1, 1.5, -3.2], tip, 36), sh([0.7, 1.25, -3.9], [0, 0.9, -6], 32));
      return { place: p, shot: drift(s, 0.01), focus: tip, range: 0.8 };
    }
    if (f < back0) {
      // the needle comes up out of the sea with one drop on its tip: the hook shot, now answered
      const rise = ik(f, LN("s3-samundar", 3), T("s3-samundar", 3, 0.16));
      const tp: V3 = [0, lerp(-0.6, 1.6, rise), -6];
      const s = sh([0.9, tp[1] + 0.12, -4.4], [0, tp[1] - 0.1, -6], 30);
      return { place: p, shot: drift(s, 0.005), focus: tp, range: 0.4 };
    }
    // exponential rise: 1.5 m → 2.4 km while looking down at the needle's spot
    const k = ck(f, back0, EARTH0());
    const hgt = 1.5 * Math.pow(420, io(k));
    const s = sh([0.7 + k * 20, hgt, -3.9 + hgt * 0.7], [0, 0, -6 - hgt * 1.1], lerp(32, 58, k));
    return { place: p, shot: s, focus: [0, 0, -6], range: 2 + hgt };
  }
  // the earth: pulling back from the ocean glow to the whole globe, then nearing the night side for the room
  const f0 = EARTH0();
  const kk = ck(f, f0, DAWN0());
  const d = lerp(EARTH_R * 3.1, EARTH_R * 4.6, io(Math.min(1, kk * 1.6))) - (kk > 0.7 ? (kk - 0.7) * EARTH_R * 3 : 0);
  return { place: p, shot: sh([d * 0.25, d * 0.18, d], [0, 0, 0], 40), focus: [0, 0, d - EARTH_R], range: 4000 };
};

// ------------------------------------------------------------------ people in a frame
const karimRoomPose = (f: number): Partial<MusafirPose> => {
  const up1 = ik(f, T("s1-boond", 1, 0.42), T("s1-boond", 1, 0.62));
  const down1 = ik(f, T("s1-boond", 1, 0.82), T("s1-boond", 1, 0.98));
  const up2 = ik(f, T("s4-haath", 0, 0.42), T("s4-haath", 0, 0.75));
  const k = f >= DAWN0() ? up2 : up1 * (1 - down1 * 0.92);
  const sad = f < DAWN0();
  return {
    ...base(f),
    kneel: 0.92,
    lean: sad ? 4 + down1 * 6 : 2,
    headTilt: sad ? lerp(-6, 14, down1) : lerp(4, -8, up2),
    ...duaArms(k, f),
    brow: sad ? -0.8 : 0.3,
    mouth: sad ? "neutral" : "smile",
    eyeOpen: sad ? 0.75 : 0.85,
    look: 0.1,
  } as Partial<MusafirPose>;
};

const actorsAt = (f: number): Puppet3DActor[] => {
  const p = placeAt(f);
  if (p === "kamra") return [{ key: "karim", at: KARIM_AT, face: [0, 0, 1], h: 1.66, look: KARIM, pose: karimRoomPose(f), hero: true, light: "r" }];
  if (p === "maidan") {
    const up = ik(f, A("s3-samundar") + 6, A("s3-samundar") + 40);
    const out: Puppet3DActor[] = [{ key: "karim", at: [0, 0, 0], face: [0, 0, 1], h: 1.66, look: KARIM, pose: { ...base(f), headTilt: -12, ...duaArms(up, f), brow: 0.2 } as Partial<MusafirPose>, hero: f < T("s3-samundar", 0, 0.3) }];
    // the people nearest him rise in with the fill, each with his own dua
    RING.forEach((r, i) => {
      const appear = ck(f, A("s3-samundar") + 20 + i * 6, A("s3-samundar") + 32 + i * 6);
      if (appear <= 0) return;
      const k = ik(f, A("s3-samundar") + 30 + i * 7, A("s3-samundar") + 60 + i * 7);
      out.push({ key: `c${i}`, at: [r.x, 0, r.z], face: [-r.x * 0.15, 0, 1], h: r.h, look: CROWD_LOOKS[r.l], pose: { ...base(f), headTilt: -10 + (i % 3) * 4, ...duaArms(k, f + i * 7), brow: 0.1 } as Partial<MusafirPose> });
    });
    return out;
  }
  return [];
};

// ------------------------------------------------------------------ 3D world
const World: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const { place, shot, focus, range } = shotAt(f);
  const actors = actorsAt(f);
  return (
    <>
      <CameraRig shot={shot} />
      {place === "needle" && <NeedleMacro t={t} swell={ik(f, ROOM0() - 40, ROOM0())} />}
      {place === "kamra" && <Kamra t={t} dawn={f >= DAWN0() ? ik(f, DAWN0(), DAWN0() + 30) : 0} />}
      {place === "khet" && <Khet t={t} sunUp={ck(f, KHET0(), A("s3-samundar"))} />}
      {place === "maidan" && (
        <Maidan
          t={t}
          fill={ik(f, A("s3-samundar") + 20, T("s3-samundar", 0, 0.8))}
          rise={ck(f, T("s3-samundar", 0, 0.45), SEA0() + 10)}
          dusk={0.6}
        />
      )}
      {place === "sea" && (
        <>
          <Samundar t={t} amp={0.55 + 0.45 * ck(shot.pos[1], 2, 60)} />
          <NeedleOverSea
            t={t}
            dip={f < LN("s3-samundar", 2) ? ik(f, T("s3-samundar", 1, 0.25), T("s3-samundar", 1, 0.9)) : 1 - ik(f, LN("s3-samundar", 3), T("s3-samundar", 3, 0.16))}
            drop={ik(f, T("s3-samundar", 3, 0.06), T("s3-samundar", 3, 0.16))}
          />
        </>
      )}
      {place === "zameen" && <Zameen t={t} />}
      {actors.map((a) => (
        <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.26} opacity={0.34} />
      ))}
      <PostFX
        focus={focus}
        range={range}
        bloom={place === "maidan" || place === "needle" || place === "zameen" ? 0.85 : place === "khet" ? 0.3 : 0.5}
        saturation={place === "kamra" ? 0.02 : place === "khet" || place === "maidan" ? 0.16 : 0.2}
        contrast={0.12}
        brightness={place === "kamra" ? 0.02 : place === "khet" ? -0.02 : 0.01}
      />
    </>
  );
};

/** The 2D puppets (the player draws `render` inside its SVG); lamp-lit rooms read warm and dim. */
const Picture: React.FC<{ f: number }> = ({ f }) => {
  const p = placeAt(f);
  const actors = actorsAt(f);
  if (!actors.length) return null;
  const dim = p === "kamra" ? (f >= DAWN0() ? "brightness(0.98) sepia(0.12)" : "brightness(0.82) sepia(0.22)") : p === "maidan" ? "brightness(0.95) sepia(0.15)" : undefined;
  return <Puppets3D shot={shotAt(f).shot} actors={actors} filter={dim ? () => dim : undefined} />;
};

// ------------------------------------------------------------------ Hadith card (Arabic from films/samundar-aur-sui/source.md)
const CARDS = (): CardDef[] => [
  {
    from: LN("s3-samundar", 2) - 4,
    to: LN("s3-samundar", 3) - 2,
    arabic: ["كَمَا يَنْقُصُ الْمِخْيَطُ", "إِذَا أُدْخِلَ الْبَحْرَ"],
    translit: "Kamaa yanqusul-mikhyatu idhaa udkhilal-bahr.",
    tarjuma: { ur: "Jitna sui ko samundar mein daalne se samundar kam hota hai.", en: "As much as a needle takes from the sea when it is put in." },
  },
];
const cardAt = (f: number) => CARDS().find((c) => f >= c.from && f < c.to);
const CardLayer: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  useAmiriQuran();
  const c = cardAt(f);
  if (!c) return null;
  const k = Math.min(interpolate(f, [c.from, c.from + 12], [0, 1], { extrapolateRight: "clamp" }), interpolate(f, [c.to - 10, c.to], [1, 0], { extrapolateLeft: "clamp" }));
  const sweep = interpolate(f, [c.from + 6, c.to - 12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return <HadithCard c={c} lang={lang} k={k} t={f / 30} sweep={sweep} source="Sahih Muslim 2577 · Hadith Qudsi" arSize={100} trSize={50} />;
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
/** Soft dips where the place changes (white into the drop, dark elsewhere), ~0.5 s. */
const DIPS = (): { at: number; col: string; w: number }[] => [
  { at: ROOM0(), col: "#fff8ea", w: 9 },
  { at: KHET0(), col: "#fff2d8", w: 9 },
  { at: A("s3-samundar"), col: "#140c20", w: 8 },
  { at: SEA0(), col: "#ffe8c0", w: 9 },
  { at: EARTH0(), col: "#0a1430", w: 8 },
  { at: DAWN0(), col: "#05060c", w: 9 },
];
const HOOK1 = 80;
const END0 = () => LN("s4-haath", 1) - 6;
const IBAADI = () => [T("s1-boond", 2, 0.5), LN("s1-boond", 3) + 20];
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  useAmiriQuran();
  const dip = Math.max(0, ...DIPS().map((d) => 1 - Math.abs(f - d.at) / d.w));
  const dipCol = DIPS().reduce((b, d) => (Math.abs(f - d.at) < Math.abs(f - b.at) ? d : b)).col;
  const [i0, i1] = IBAADI();
  return (
    <AbsoluteFill>
      {f < HOOK1 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 170, opacity: interpolate(f, [4, 14, HOOK1 - 12, HOOK1], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
          <div style={{ ...textStyle(108), maxWidth: 980, lineHeight: 1.04 }}>{tr(lang, { ur: "Sirf 1 boond?", en: "Just 1 drop?" })}</div>
        </AbsoluteFill>
      )}
      {f >= ROOM0() && f < FACE0() && (
        <AbsoluteFill style={{ alignItems: "flex-start", justifyContent: "flex-start", padding: "120px 0 0 70px", opacity: interpolate(f, [ROOM0() + 4, ROOM0() + 14, FACE0() - 10, FACE0()], [0, 0.9, 0.9, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
          <div style={{ ...textStyle(40, "#fff2d0"), WebkitTextStroke: "5px #1a1008", letterSpacing: 2 }}>{tr(lang, { ur: "EK MISAAL", en: "AN EXAMPLE" })}</div>
        </AbsoluteFill>
      )}
      {f >= i0 && f < i1 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 300, opacity: interpolate(f, [i0, i0 + 14, i1 - 12, i1], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
          <div style={{ fontFamily: "'Amiri Quran', 'Amiri', serif", fontSize: 150, color: "#ffe6a0", textShadow: "0 0 30px rgba(255,200,110,0.85), 0 6px 18px rgba(0,0,0,0.5)", transform: `scale(${1 + (f - i0) * 0.0012})` }}>يَا عِبَادِي</div>
          <div style={{ ...textStyle(46, "#fff2d0"), WebkitTextStroke: "5px #1a1008", marginTop: 10 }}>{tr(lang, { ur: "Ae Mere bandon…", en: "O My servants…" })}</div>
        </AbsoluteFill>
      )}
      {f >= FACE0() + 4 && f < UP0() && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 210, opacity: interpolate(f, [FACE0() + 4, FACE0() + 14, UP0() - 8, UP0()], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
          <div style={{ ...textStyle(78, "#fff2d0"), maxWidth: 940, lineHeight: 1.08, fontStyle: "italic" }}>{tr(lang, { ur: "“Itna bada kaise maangoon?”", en: "“How can I ask for so much?”" })}</div>
        </AbsoluteFill>
      )}
      <CardLayer f={f} lang={lang} />
      {f >= END0() && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 170, opacity: Math.min(1, (f - END0()) / 12) }}>
          <div style={{ ...textStyle(84), maxWidth: 1000, lineHeight: 1.08 }}>{tr(lang, { ur: "Maango… Uska khazana khatam nahi hota.", en: "Ask… His treasure never ends." })}</div>
          <div style={{ ...textStyle(34, "#fff2d0"), WebkitTextStroke: "4px #1a1008", marginTop: 18, maxWidth: 900 }}>{tr(lang, { ur: "Sahih Muslim 2577 · Hadees-e-Qudsi", en: "Sahih Muslim 2577 · Hadith Qudsi" })}</div>
        </AbsoluteFill>
      )}
      {dip > 0 && <AbsoluteFill style={{ background: dipCol, opacity: io(dip) }} />}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (real CC0 recordings in public/sfx/real)
const sfx = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const sfxList = (): FilmVisuals["sfx"] => [
  sfx("cave-drips.mp3", 6, 0.3, ROOM0()),
  sfx("underwater.mp3", ROOM0() - 30, 0.25, ROOM0() + 6),
  sfx("crickets.mp3", ROOM0(), 0.22, KHET0()),
  sfx("fire-crackle.mp3", ROOM0(), 0.12, KHET0()),
  sfx("heartbeat-slow.mp3", FACE0() - 6, 0.25, UP0()),
  sfx("magic-shimmer.mp3", T("s1-boond", 2, 0.45), 0.3),
  sfx("meadow.mp3", KHET0(), 0.3, A("s3-samundar")),
  sfx("flock.mp3", LN("s1-boond", 3), 0.22, A("s3-samundar")),
  sfx("storm-wind.mp3", A("s3-samundar"), 0.14, SEA0()),
  sfx("crowd-murmur.mp3", A("s3-samundar") + 30, 0.18, SEA0()),
  sfx("magic-shimmer.mp3", T("s3-samundar", 0, 0.5), 0.3),
  sfx("sea-waves.mp3", SEA0(), 0.34, LN("s3-samundar", 2)),
  sfx("splash.mp3", T("s3-samundar", 1, 0.6), 0.22),
  sfx("sea-waves.mp3", LN("s3-samundar", 3), 0.3, EARTH0()),
  sfx("cave-drips.mp3", T("s3-samundar", 3, 0.1), 0.3, T("s3-samundar", 3, 0.4)),
  sfx("breeze.mp3", DAWN0(), 0.18, B("s4-haath")),
  sfx("birds.mp3", DAWN0() + 10, 0.14, B("s4-haath")),
  { file: "sfx/chime.wav", at: END0(), volume: 0.3 },
];

const beatsOf = (id: SId) => Object.keys(L).filter((k) => k.startsWith(id + "#")).sort().map((k) => L[k]);
const scene = (id: SId): SceneVisual => ({
  nominal: [A(id), B(id)],
  beats: beatsOf(id),
  world: (f) => <World f={f} />,
  render: (f) => <Picture f={f} />,
});

export const samundarAurSuiVisuals: FilmVisuals = {
  scenes: Object.fromEntries(SIDS.map((id) => [id, scene(id)])),
  sfx: sfxList(),
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
  noCaptions: (f) => !!cardAt(f) || (f >= IBAADI()[0] && f < IBAADI()[1] && f < LN("s1-boond", 3)),
  inspect: (f: number, _ctx: SceneCtx) => {
    const p = placeAt(f);
    const a = actorsAt(f);
    return {
      closeUp: p === "kamra" && f >= FACE0() && f < UP0(),
      shot: shotAt(f).shot,
      actors: a.map((x) => ({ key: x.key, at: x.at, h: x.pose.kneel ? x.h * 0.62 : x.h, face: x.face })),
      solids:
        p === "kamra"
          ? [
              [-KAMRA.W / 2 - 1, -KAMRA.W / 2, 0, 3, -3, 3],
              [KAMRA.W / 2, KAMRA.W / 2 + 1, 0, 3, -3, 3],
              [-3, 3, 0, 3, -KAMRA.D / 2 - 1, -KAMRA.D / 2],
            ]
          : [],
    };
  },
};
