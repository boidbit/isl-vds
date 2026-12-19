// Pul (pul, Short 9:16, Hybrid 3D Real: real CC0 photo textures + look-pool puppets, all seen from behind or as silhouettes).
// Source: Sahih Muslim 195 + Sahih al-Bukhari 7439 (the bridge over Hell, hooks, amanat + rahm on both sides, the speeds, the
// crawling man, safe / scratched / pushed into the Fire); the Messengers' dua "Allahumma sallim sallim": Sahih al-Bukhari 806.
// 99-register telling (owner, 2026-12-19): narrator only, no invented dialogue; the pictures illustrate the narration.
// Never shown: Allah, any Prophet or Messenger (line 2 = light from above + the dua in Arabic letters), angels, and no human
// shape for amanat / rahm (two plain pillars of light). The one who falls is a brief dark silhouette from behind, no pain shown.
// Frame 0: a man (back view) at the very edge of the abyss, the bridge growing out from his feet (a person + a problem).
// People (random look pool, `npm run looks -- pul`): lead naujawan 9301, crawler dukaandaar 9304, wounded kisan 9305,
// safe walker maa 9302, faller pardesi 9306 (silhouette), crowd = the rest + far instanced figures.
// Nominal frames = the Urdu voice (PulClock.ts, scripts/voice-clock.py).

import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, interpolate } from "remotion";
import type { Lang } from "../film/schema";
import { tr, type FilmVisuals, type SceneVisual } from "../film/types";
import { blink } from "../kit";
import { CameraRig, moveShot, PostFX, Blob, hash2, type Shot, type V3 } from "../../three-d/library/World3D";
import { Shafts3D } from "../../three-d/library/Feel3D";
import { SebSky } from "../../three-d/library/Orchard3D";
import { RealSebLights } from "../../three-d/library/RealOrchard";
import { ModernStreet, ST } from "../../three-d/library/RealModern";
import { Abyss, Bolt, Bridge, Cliffs, Hooks, LightPillars, PUL, PulSky, Trail } from "../../three-d/library/Pul3D";
import { Puppets3D, type Puppet3DActor } from "../library/Puppet3D";
import type { Look, MusafirPose } from "../Musafir";
import { poolLook, poolScale } from "../library/LookPool";
import { R, L } from "./PulClock";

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
const sh = (pos: V3, at: V3, fov = 40, roll = 0): Shot => ({ pos, at, fov, roll });
const drift = (f: number, s: Shot, a = 0.03): Shot => ({ ...s, pos: [s.pos[0] + sn(f, 37) * a, s.pos[1] + sn(f, 29) * a * 0.7, s.pos[2] + sn(f, 43) * a * 0.5] });
const BACK: V3 = [0, 0, -1]; // facing along the bridge (away from a camera behind them)

// the Messengers' words that day, Sahih al-Bukhari 806 (Arabic copied from the source text)
export const DUA_AR = "اللَّهُمَّ سَلِّمْ سَلِّمْ";

// ------------------------------------------------------------------ people
type P = { id: Parameters<typeof poolLook>[0]; look: Partial<Look>; h: number };
const person = (id: P["id"], seed: number, pal: number): P => ({ id, look: poolLook(id, seed, pal), h: 1.74 * poolScale(id) });
const HERO = person("naujawan", 9301, 0);
const CRAWLER = person("dukaandaar", 9304, 2);
const WOUNDED = person("kisan", 9305, 2);
const SAFE = person("maa", 9302, 2);
const FALLER = person("pardesi", 9306, 0);
const base = (f: number, seed: number): Partial<MusafirPose> => ({ time: f / 30, step: 0, walk: 0, eyeOpen: blink(f, seed) });
const act = (key: string, p: P, at: V3, f: number, pose: Partial<MusafirPose>, over: Partial<Puppet3DActor> = {}): Puppet3DActor => ({
  key,
  at,
  face: BACK,
  h: p.h,
  look: p.look,
  pose: { ...base(f, key.length * 7), ...pose },
  light: "l",
  ...over,
});
const walking = (f: number, rate = 3.2, extra: Partial<MusafirPose> = {}): Partial<MusafirPose> => ({ walk: 1, step: f / rate, lean: 4, armF: [10, 16], armB: [8, 14], ...extra });

const CROWD_IDS = ["ameer", "nani", "buzurg-ganja", "ladka", "mazdoor", "dukaandaar", "kisan", "pardesi", "maa", "naujawan"] as const;
const CROWD = Array.from({ length: 34 }, (_, i) => {
  const id = CROWD_IDS[i % CROWD_IDS.length];
  let x = (hash2(i, 1) - 0.5) * 22;
  const z = 3.8 + hash2(i, 2) * 15;
  if (Math.abs(x) < 1.6) x = (x < 0 ? -1 : 1) * (1.6 + hash2(i, 3) * 1.5);
  return { key: `c${i}`, p: person(id, 9320 + i, i % 3), at: [x, 0, z] as V3, seed: 30 + i };
});
const crowdActors = (f: number, up = 0): Puppet3DActor[] =>
  CROWD.map((c, i) =>
    act(c.key, c.p, c.at, f, { lean: 2, headTilt: lerp(6, -22, up) + 3 * sn(f, 41, i), armF: [lerp(6, 30, up * hash2(i, 9)), 12], armB: [lerp(-4, 24, up * hash2(i, 8)), 12], mouth: "neutral" }, {
      face: [0.15 * (hash2(i, 5) - 0.5), 0, -1],
    }),
  );

// far crowd on the plain: simple instanced figures
const FAR = Array.from({ length: 1600 }, (_, i) => {
  let x = (hash2(i, 11) - 0.5) * 110;
  const z = 8 + hash2(i, 12) * 58;
  if (Math.abs(x) < 6) x += x < 0 ? -6 : 6; // keep the camera paths clear
  return { x, z, h: 1.5 + hash2(i, 13) * 0.35 };
});
const ROBES = ["#e8e0cc", "#cfc2a4", "#f0ead8", "#9fb0c0", "#b9a98c", "#dcd2b8", "#8fa890", "#c9a890", "#7f8fb0"];
const FarCrowd: React.FC = () => {
  const mesh = useMemo(() => {
    const geo = new THREE.CapsuleGeometry(0.2, 1, 3, 6);
    const mat = new THREE.MeshStandardMaterial({ roughness: 1 });
    const im = new THREE.InstancedMesh(geo, mat, FAR.length);
    const m = new THREE.Matrix4();
    FAR.forEach((p, i) => {
      m.makeScale(1, p.h / 1.4, 1).setPosition(p.x, p.h / 2, p.z);
      im.setMatrixAt(i, m);
      im.setColorAt(i, new THREE.Color(ROBES[i % ROBES.length]).multiplyScalar(0.6));
    });
    im.instanceMatrix.needsUpdate = true;
    return im;
  }, []);
  return <primitive object={mesh} />;
};

// ------------------------------------------------------------------ key frames (Urdu voice; line starts)
const Ln = (id: SId) => L[`${id}#0`];
const D = (id: SId) => B(id) - Ln(id); // spoken span of the scene (approx.)
const at = (id: SId, u: number) => Math.round(Ln(id) + D(id) * u); // a point inside the scene's line
const K = {
  BUILD0: 8,
  BUILD1: B("s1-pul") - 10,
  DUA: Ln("s2-dua") + 130, // word times: "Allahumma" at 4.4 s
  RISE0: Ln("s3-kaante") + 4,
  RISE1: at("s3-kaante", 0.55),
  SNAP: at("s3-kaante", 0.7),
  PIL0: Ln("s4-amanat") + 10,
  PIL1: at("s4-amanat", 0.75),
  SP: [Ln("s5-raftaar"), Ln("s5-raftaar") + 53, Ln("s5-raftaar") + 91, Ln("s5-raftaar") + 131, B("s5-raftaar")], // word times: koi … koi … koi … koi
  OUT: [A("s8-anjaam"), Ln("s8-anjaam") + 58, Ln("s8-anjaam") + 128, B("s8-anjaam")], // "gir" at +159 = the drop
  END_CARD: Ln("s10-sawal") + 58,
};

// ------------------------------------------------------------------ the shot plan
const TONE = {
  fire: "brightness(0.92) saturate(0.95) sepia(0.18) hue-rotate(-6deg) contrast(1.04)",
  glow: "brightness(1.22) saturate(1.05) sepia(0.12) blur(0.8px)",
  shadow: "brightness(0.06) contrast(1.4) blur(0.6px)",
  dim: "brightness(0.3) saturate(0.6) sepia(0.4) contrast(1.3)",
  street: "brightness(1.02) saturate(1.05)",
};
type Extra = { trails?: { from: V3; to: V3; k: number; color?: string }[]; bolt?: { z0: number; z1: number; k: number }; flash?: number };
type Plan = {
  shot: Shot;
  focus: V3;
  range: number;
  actors: Puppet3DActor[];
  tone?: (a: Puppet3DActor) => string | undefined;
  street?: boolean;
  build?: number;
  rise?: number;
  snap?: { z: number; side: -1 | 1; k: number };
  pillars?: number;
  shafts?: number;
  crowd?: boolean;
  hope?: number;
  bloom?: number;
  extra?: Extra;
};
const fireTone = () => TONE.fire;

const hero = (f: number, at: V3, pose: Partial<MusafirPose>): Puppet3DActor => act("hero", HERO, at, f, pose, { hero: true });

/** crawling: on knees and hands, bent far forward, one hand reaching out, then the other (slow motion) */
const crawlPose = (f: number, rate = 26): Partial<MusafirPose> => {
  const ph = (f / rate) * Math.PI;
  return { kneel: 1, lean: 52 + 4 * Math.sin(ph * 2), headTilt: -18, armF: [62 + 16 * Math.max(0, Math.sin(ph)), 22], armB: [62 + 16 * Math.max(0, -Math.sin(ph)), 22], brow: -0.8, mouth: "pant", sweat: 0.7, grip: false };
};

const planAt = (f: number): Plan => {
  // ---------------------------------------------------------------- s1: frame 0 = a man at the edge of the abyss; the bridge grows out from his feet
  if (f < A("s2-dua")) {
    const k = ck(f, 0, A("s2-dua"));
    const s = moveShot(f, 0, A("s2-dua"), sh([0.45, 1.8, 3.9], [0.2, 1.0, -8], 46), sh([0.4, 3.0, 5.4], [0, -1.2, -44], 54));
    const look = hero(f, [0, 0, 0.7], { lean: 6, headTilt: lerp(18, 8, k), armF: [8 + 4 * sn(f, 9), 10], armB: [-6, 10], brow: -0.8, mouth: "neutral", look: 0 });
    return { shot: drift(f, s, 0.012), focus: [0, 1.0, lerp(0.7, -20, k)], range: lerp(4, 40, k), actors: [look, ...crowdActors(f)], tone: fireTone, build: ik(f, K.BUILD0, K.BUILD1), crowd: true, hope: 0.4 * k };
  }
  // ---------------------------------------------------------------- s2: the dua: a white light from above, everyone looks up; the dua in Arabic letters (overlay)
  if (f < A("s3-kaante")) {
    const k = ck(f, A("s2-dua"), A("s3-kaante"));
    const up = ik(f, A("s2-dua") + 10, A("s2-dua") + 70);
    const s = moveShot(f, A("s2-dua"), A("s3-kaante"), sh([-3.4, 2.5, 20], [0, 2.2, -4], 50), sh([-1.8, 2.0, 11.5], [0, 4.5, -4], 54));
    const h = hero(f, [0.7, 0, 5.2], { lean: -4, headTilt: lerp(10, -24, up), armF: [lerp(6, 26, up), 14], armB: [lerp(-4, 20, up), 14], brow: -0.6 });
    return { shot: drift(f, s, 0.02), focus: [0, 1.5, lerp(10, 4, k)], range: 26, actors: [h, ...crowdActors(f, up)], tone: fireTone, crowd: true, shafts: up, hope: 0.5, bloom: 0.5 };
  }
  // ---------------------------------------------------------------- s3: hooks rise out of the depth along the edges; one swings at a walker's feet
  if (f < A("s4-amanat")) {
    const k = ck(f, A("s3-kaante"), A("s4-amanat"));
    const wz = lerp(-8, -12.5, k);
    const s = moveShot(f, A("s3-kaante"), A("s4-amanat"), sh([2.6, 0.55, -3.5], [0, 0.3, -12], 48), sh([1.9, 0.75, wz + 4.4], [0, 0.6, wz - 0.4], 44));
    const w = act("walker", WOUNDED, [0, 0, wz], f, walking(f, 4.2, { lean: 8, brow: -0.7 }));
    const snapK = Math.sin(Math.PI * ck(f, K.SNAP, K.SNAP + 26));
    return { shot: drift(f, s, 0.012), focus: [0, 0.4, wz], range: 8, actors: [w], tone: fireTone, rise: ck(f, K.RISE0, K.RISE1), snap: { z: wz - 0.6, side: 1, k: snapK }, hope: 0.3 };
  }
  // ---------------------------------------------------------------- s4: two pillars of light rise on both sides of the bridge's start (no shape of a being)
  if (f < A("s5-raftaar")) {
    const k = ck(f, A("s4-amanat"), A("s5-raftaar"));
    const s = moveShot(f, A("s4-amanat"), A("s5-raftaar"), sh([0.2, 1.5, 7.5], [0, 2.2, -4], 56), sh([0.1, 2.6, 9.5], [0, 9, -4], 60));
    const h = hero(f, [0, 0, 1.4], { headTilt: lerp(4, -14, k), brow: -0.5, armF: [6, 10], armB: [-4, 10] });
    return { shot: drift(f, s, 0.015), focus: [0, 2, -3], range: 18, actors: [h, ...crowdActors(f, 0.4 * k)], tone: fireTone, pillars: ik(f, K.PIL0, K.PIL1), rise: 1, crowd: true, hope: 0.5, bloom: 0.55 };
  }
  // ---------------------------------------------------------------- s5: the speeds: blink, lightning, wind, galloping horse (glowing figures, each a little slower)
  if (f < A("s6-amal")) {
    const [s0, s1, s2, s3, s4] = K.SP;
    const beat = f < s1 ? 0 : f < s2 ? 1 : f < s3 ? 2 : 3;
    const b0 = [A("s5-raftaar"), s1, s2, s3][beat];
    const b1 = [s1, s2, s3, s4][beat];
    const u = ck(f, b0, b1);
    const speed = [70, 0, 22, 11][beat]; // metres per second along the bridge (beat 1 = the bolt)
    const zc = [-10, -14, -20, -26][beat]; // where the camera looks
    const start = b0 + (beat === 0 ? 14 : 6);
    const z = (beat === 0 ? zc - 1 : zc + 1) - Math.max(0, (f - start) / 30) * speed;
    const cams: [Shot, Shot][] = [
      [sh([2.6, 1.2, zc + 1.5], [0, 0.95, zc - 1.5], 50), sh([2.4, 1.25, zc + 0.8], [0, 0.95, zc - 3], 50)],
      [sh([-2.6, 2.4, zc + 9], [0, 0.6, zc - 14], 54), sh([-2.4, 2.6, zc + 7], [0, 0.6, zc - 18], 54)],
      [sh([2.6, 0.7, zc + 2], [0, 0.95, zc - 2], 50), sh([2.3, 0.8, zc + 0.5], [0, 0.95, zc - 5], 50)],
      [sh([-2.8, 1.0, zc + 2.5], [0, 0.95, zc - 1], 48), sh([-2.5, 1.1, zc - 0.5], [0, 0.95, zc - 5], 48)],
    ];
    // beats 2 + 3: the camera runs with him (a tracking shot), the hooks fly past
    const track = beat >= 2 && f >= start ? sh([beat === 2 ? 1.5 : -1.5, 1.45, z + 4.2], [0, 0.9, z - 2.2], 48) : null;
    const s = track ?? moveShot(f, b0, b1, cams[beat][0], cams[beat][1]);
    const who = [SAFE, HERO, WOUNDED, CRAWLER][beat];
    const vis = beat !== 1 && (beat === 0 ? f >= b0 + 4 && f < start + 2 : f >= start);
    const runner = act(`run${beat}`, who, [0, 0, z], f, beat === 0 && f < start ? walking(f, 3.4, { lean: 4 }) : walking(f, beat === 3 ? 1.5 : 1.9, { lean: 16, armF: [34, 44], armB: [30, 44] }), { view: "back" });
    const tk = vis ? 1 : Math.max(0, 1 - (f - start) / 20) * (f >= start ? 1 : 0);
    const trail = { from: [0, 0, zc + (beat === 0 ? -1 : 1)] as V3, to: [0, 0, beat === 0 ? zc - 40 : z + 0.4] as V3, k: beat === 1 ? 0 : tk * (1 - 0.5 * u), color: ["#fff4d0", "#d8ecff", "#ffe6b0", "#ffd28a"][beat] };
    const blink = beat === 0 ? Math.max(0, 1 - Math.abs(f - start) / 4) : 0;
    return {
      shot: drift(f, s, 0.02),
      focus: [0, 0.9, beat === 1 ? zc - 6 : Math.max(z, zc - 10)],
      range: 14,
      actors: vis ? [runner] : [],
      tone: () => (beat === 0 && f < start ? TONE.fire : TONE.glow),
      rise: 1,
      hope: 0.45,
      bloom: 0.6,
      extra: { trails: [trail], bolt: beat === 1 ? { z0: zc + 6, z1: zc - 50, k: Math.max(0, 1 - Math.abs(u - 0.35) * 2.4) } : undefined, flash: beat === 1 ? 0.8 * Math.max(0, 1 - Math.abs(u - 0.3) * 6) : blink },
    };
  }
  // ---------------------------------------------------------------- s6: from above: many crossing, each with a light trail as long as his speed
  if (f < A("s7-ghisatta")) {
    const k = ck(f, A("s6-amal"), A("s7-ghisatta"));
    const s = moveShot(f, A("s6-amal"), A("s7-ghisatta"), sh([7, 10, 2], [0, 0, -22], 48), sh([5, 9, -12], [0, 0, -34], 48));
    const ppl = [SAFE, HERO, WOUNDED, CRAWLER, FALLER, SAFE];
    const speeds = [6, 3.6, 2.2, 1.4, 0.9, 0.5];
    const actors: Puppet3DActor[] = [];
    const trails: Extra["trails"] = [];
    speeds.forEach((v, i) => {
      const z0 = -6 - i * 5.5;
      const z = z0 - ((f - A("s6-amal")) / 30) * v;
      actors.push(act(`w${i}`, ppl[i], [0, 0, z], f, walking(f, lerp(2, 5, i / 5), { lean: 6 + v })));
      trails.push({ from: [0, 0, z + Math.min(14, v * 3)], to: [0, 0, z + 0.3], k: 0.35 + v / 8, color: "#ffe6a0" });
    });
    return { shot: drift(f, s, 0.02), focus: [0, 0.5, lerp(-18, -28, k)], range: 30, actors, tone: fireTone, rise: 1, hope: 0.5, extra: { trails } };
  }
  // ---------------------------------------------------------------- s7: the crawling man, slow; sparks rise, a hook swings close
  if (f < A("s8-anjaam")) {
    const k = ck(f, A("s7-ghisatta"), A("s8-anjaam"));
    const z = lerp(-30, -31.6, k);
    const s = moveShot(f, A("s7-ghisatta"), A("s8-anjaam"), sh([4.9, 0.8, z + 1.0], [0, 0.45, z - 0.3], 40), sh([4.4, 0.7, z - 0.1], [0, 0.45, z - 0.9], 38));
    const c = act("crawler", CRAWLER, [0, 0, z], f, crawlPose(f), { face: BACK, hero: true, view: "side" });
    return { shot: drift(f, s, 0.008), focus: [0, 0.4, z], range: 4, actors: [c], tone: () => TONE.dim, rise: 1, snap: { z: z - 1.4, side: 1, k: 0.5 + 0.5 * sn(f, 11) }, hope: 0.2 };
  }
  // ---------------------------------------------------------------- s8: three ends: safe into the light; scratched but through; a silhouette slips off (from behind)
  if (f < A("s9-aaj")) {
    const [o0, o1, o2, o3] = K.OUT;
    if (f < o1) {
      const u = ck(f, o0, o1);
      const z = lerp(-136, -143, u);
      const s = moveShot(f, o0, o1, sh([0.4, 1.6, -129], [0, 1.4, -152], 48), sh([0.3, 1.8, -131], [0, 1.6, -152], 46));
      return { shot: drift(f, s, 0.01), focus: [0, 1.2, z], range: 10, actors: [act("safe", SAFE, [0, 0, z], f, walking(f, 3.4, { lean: 2, brow: 0.3 }))], tone: () => "brightness(1.05) saturate(0.9) sepia(0.25)", rise: 1, hope: 1, bloom: 0.7 };
    }
    if (f < o2) {
      const u = ck(f, o1, o2);
      const z = lerp(-46, -49.5, u);
      const hit = Math.sin(Math.PI * ck(f, o1 + 8, o1 + 30));
      const s = moveShot(f, o1, o2, sh([1.5, 1.3, -42.6], [0, 0.9, -47], 46), sh([1.3, 1.35, -45.8], [0, 0.9, -50.6], 46));
      const w = act("wounded", WOUNDED, [0, 0, z], f, walking(f, 4.5, { lean: 10 + 18 * hit, headTilt: 10 + 10 * hit, armF: [30 + 40 * hit, 40], armB: [20 + 30 * hit, 30], brow: -0.9, mouth: hit > 0.4 ? "pant" : "neutral" }));
      return { shot: drift(f, s, 0.012), focus: [0, 0.9, z], range: 5, actors: [w], tone: fireTone, rise: 1, snap: { z: z + 0.2, side: 1, k: hit }, hope: 0.3 };
    }
    const u = ck(f, o2, o3);
    const slip = ik(f, o2 + 14, o2 + 32);
    const drop = Math.pow(ck(f, o2 + 26, o2 + 58), 2);
    const s = moveShot(f, o2, o3, sh([-0.6, 2.7, -58.5], [0.3, 0.2, -66], 48), sh([-0.5, 2.9, -59.5], [0.6, -4, -67], 50));
    const fx = lerp(0, 0.9, slip);
    const fl = act("faller", FALLER, [fx, -14 * drop, -65.5], f, drop > 0 ? { lean: 30, armF: [140, 20], armB: [120, 20], headTilt: -20 } : walking(f, 3.6, { lean: 6 + 20 * slip }), { face: BACK, view: "back" });
    return { shot: drift(f, s, 0.01), focus: [0.3, 0, -66], range: 10, actors: drop < 0.95 && u < 0.98 ? [fl] : [], tone: () => TONE.shadow, rise: 1, hope: 0.25 };
  }
  // ---------------------------------------------------------------- s9: today: the same young man on a city street at dusk, a thin gold line under his feet
  if (f < A("s10-sawal")) {
    const k = ck(f, A("s9-aaj"), A("s10-sawal"));
    const z = lerp(6, 2.2, k);
    const x = ST.X - 5.2;
    const s = moveShot(f, A("s9-aaj"), A("s10-sawal"), sh([x + 0.8, 1.6, z + 4.2], [x, 1.1, z - 6], 46), sh([x + 0.6, 1.5, z + 3.6], [x, 1.1, z - 8], 46), (q) => q);
    const h = act("hero", HERO, [x, 0, z], f, walking(f, 3.6, { lean: 3 }), { hero: true });
    return { shot: drift(f, s, 0.012), focus: [x, 1, z], range: 6, actors: [h], tone: () => TONE.street, street: true, bloom: 0.45, extra: { trails: [{ from: [x, 0, z + 3], to: [x, 0, z - 30], k: 0.8, color: "#ffd56a" }] } };
  }
  // ---------------------------------------------------------------- s10: the question: our own eyes at the start of the bridge, the first step
  const k = ck(f, A("s10-sawal"), B("s10-sawal"));
  const step = ik(f, A("s10-sawal") + 6, A("s10-sawal") + 46);
  const s: Shot = { pos: [0, 1.62 - 0.05 * Math.sin(Math.PI * step), lerp(1.6, 0.2, step)], at: [0, lerp(0.1, 0.6, k), -40], fov: 52 };
  return { shot: drift(f, s, 0.01), focus: [0, 0.4, -20], range: 40, actors: [], rise: 1, hope: 0.7, bloom: 0.6 };
};

// ------------------------------------------------------------------ 3D world
const World: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const p = planAt(f);
  const street = !!p.street;
  const ex = p.extra ?? {};
  return (
    <>
      <CameraRig shot={p.shot} />
      <group visible={!street}>
        <PulSky hope={p.hope ?? 0.4} />
        <Abyss t={t} />
        <Cliffs t={t} hope={0.5 + 0.5 * (p.hope ?? 0.4)} />
        <Bridge t={t} build={p.build ?? 1} />
        <Hooks t={t} rise={p.rise ?? 0} snap={p.snap} />
        <LightPillars t={t} k={p.pillars ?? (f >= A("s5-raftaar") && f < A("s9-aaj") ? 1 : 0)} />
        {p.crowd && <FarCrowd />}
        {(p.shafts ?? 0) > 0 && (
          <Shafts3D
            beams={[
              { from: [0, 70, -4], to: [0, 0, 2], r: 9 },
              { from: [-14, 70, -10], to: [-6, 0, 6], r: 6 },
              { from: [12, 70, -8], to: [6, 0, 5], r: 6 },
            ]}
            color="#fff6e8"
            opacity={0.035 * (p.shafts ?? 0)}
          />
        )}
        {ex.bolt && <Bolt z0={ex.bolt.z0} z1={ex.bolt.z1} k={ex.bolt.k} seed={3} />}
      </group>
      <group visible={street}>
        <SebSky u={0.2} />
        {street && <RealSebLights u={0.2} at={[p.focus[0], 0, p.focus[2]]} shadow={24} boost={1.1} ambBoost={2.6} />}
        <ModernStreet t={t} lamps={1} door={0} />
      </group>
      {(ex.trails ?? []).map((tr0, i) => (
        <Trail key={i} from={tr0.from} to={tr0.to} k={tr0.k} color={tr0.color} y={street ? 0.03 : 0.75} w={street ? 0.06 : 0.12} />
      ))}
      {p.actors
        .filter((a) => Math.abs(a.at[1]) < 0.1 && (p.tone?.(a) ?? "") !== TONE.glow)
        .map((a) => (
          <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.22} opacity={0.35} />
        ))}
      <PostFX focus={p.focus} range={p.range} bloom={p.bloom ?? 0.42} saturation={street ? 0.1 : 0.06} contrast={0.12} brightness={0} />
    </>
  );
};

// ------------------------------------------------------------------ 2D layer
const Picture: React.FC<{ f: number }> = ({ f }) => {
  const p = planAt(f);
  if (!p.actors.length) return null;
  const tone = p.tone;
  return <Puppets3D shot={p.shot} actors={p.actors} heroMinPx={0} filter={tone ? (q) => tone(q.a) : undefined} />;
};

// ------------------------------------------------------------------ overlay: hook, dua letters, flashes, end line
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

const DIPS = (): { at: number; col: string; w: number }[] => [
  { at: A("s3-kaante"), col: "#1a0804", w: 6 },
  { at: A("s4-amanat"), col: "#1a0804", w: 5 },
  { at: A("s5-raftaar"), col: "#fff2d8", w: 5 },
  { at: A("s6-amal"), col: "#1a0804", w: 5 },
  { at: A("s7-ghisatta"), col: "#1a0804", w: 6 },
  { at: A("s8-anjaam"), col: "#fff2cc", w: 6 },
  { at: K.OUT[1], col: "#1a0804", w: 5 },
  { at: K.OUT[2], col: "#1a0804", w: 5 },
  { at: A("s9-aaj"), col: "#fff2cc", w: 7 },
  { at: A("s10-sawal"), col: "#1a0804", w: 7 },
];

const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const dip = Math.max(0, ...DIPS().map((d) => 1 - Math.abs(f - d.at) / d.w));
  const dipCol = DIPS().reduce((b, d) => (Math.abs(f - d.at) < Math.abs(f - b.at) ? d : b)).col;
  const p = planAt(f);
  const flash = p.extra?.flash ?? 0;
  const duaK = interpolate(f, [K.DUA - 6, K.DUA + 8, A("s3-kaante") - 14, A("s3-kaante") - 2], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      {f < 66 && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 210, opacity: interpolate(f, [0, 3, 54, 66], [0.9, 1, 1, 0], { extrapolateRight: "clamp" }) }}>
          <div style={{ ...textStyle(92, "#ffe28a"), maxWidth: 1040, lineHeight: 1.04, whiteSpace: "nowrap" }}>{tr(lang, { ur: "Jahannam ke upar…", en: "Over Hell…" })}</div>
          <div style={{ ...textStyle(lang === "en" ? 90 : 100, "#ffffff"), maxWidth: 1040, lineHeight: 1.04, marginTop: 4, whiteSpace: "nowrap" }}>{tr(lang, { ur: "ek pul!", en: "a bridge!" })}</div>
        </AbsoluteFill>
      )}
      {duaK > 0 && (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingBottom: 260, opacity: duaK }}>
          <div
            style={{
              fontFamily: "'Amiri', 'Noto Naskh Arabic', 'DejaVu Sans', serif",
              fontSize: 128,
              fontWeight: 700,
              color: "#ffe08a",
              direction: "rtl",
              textShadow: "0 0 28px rgba(255,214,120,0.85), 0 6px 14px rgba(0,0,0,0.6)",
              WebkitTextStroke: "3px #3a2208",
              paintOrder: "stroke fill",
              transform: `scale(${0.94 + 0.06 * duaK})`,
            }}
          >
            {DUA_AR}
          </div>
        </AbsoluteFill>
      )}
      {flash > 0 && <AbsoluteFill style={{ background: "#f4f8ff", opacity: 0.75 * flash }} />}
      {f >= K.END_CARD && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 190, opacity: Math.min(1, (f - K.END_CARD) / 12), background: "linear-gradient(rgba(10,4,2,0.72) 0%, rgba(10,4,2,0.45) 30%, rgba(10,4,2,0) 48%)" }}>
          <div style={{ ...textStyle(lang === "en" ? 86 : 92), maxWidth: 960, lineHeight: 1.1 }}>{tr(lang, { ur: "Aaj ka har amal, us din ki raftaar hai.", en: "Every deed today is your speed that day." })}</div>
          <div style={{ fontFamily: "Inter, sans-serif", fontWeight: 700, fontSize: 34, color: "#f4ecd8", marginTop: 18, textShadow: "0 2px 6px #14100a" }}>Sahih Muslim 195 · Sahih al-Bukhari 7439</div>
        </AbsoluteFill>
      )}
      {dip > 0 && <AbsoluteFill style={{ background: dipCol, opacity: io(dip) * 0.6 }} />}
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------ sounds (real CC0 recordings already in the library)
const sfx = (file: string, at: number, volume: number, until?: number) => ({ file: `sfx/real/${file}`, at, volume, ...(until !== undefined ? { until } : {}) });
const sfxList = (): FilmVisuals["sfx"] => [
  sfx("fire-crackle.mp3", 0, 0.16, A("s9-aaj")),
  sfx("rumble.mp3", 0, 0.18, A("s9-aaj")),
  sfx("storm-wind.mp3", 0, 0.08, A("s9-aaj")),
  sfx("heartbeat-slow.mp3", 0, 0.18, 150),
  sfx("crowd-murmur.mp3", A("s2-dua"), 0.12, A("s3-kaante")),
  sfx("chain-jingle.mp3", K.RISE0, 0.22, K.RISE1 + 30),
  sfx("magic-shimmer.mp3", K.PIL0, 0.25, K.PIL1 + 20),
  { file: "sfx/whoosh.wav", at: K.SP[0] + 8, volume: 0.3 },
  sfx("thunder.mp3", K.SP[1] + 6, 0.35, K.SP[2]),
  sfx("storm-wind.mp3", K.SP[2], 0.22, K.SP[3]),
  sfx("hooves.mp3", K.SP[3], 0.3, K.SP[4]),
  sfx("cloth.mp3", A("s7-ghisatta") + 6, 0.18, A("s8-anjaam")),
  sfx("breath-sigh.mp3", A("s7-ghisatta") + 40, 0.2),
  sfx("cloth.mp3", K.OUT[1] + 8, 0.3),
  sfx("crowd-gasps.mp3", K.OUT[2] + 24, 0.18),
  sfx("footsteps-stone.mp3", A("s9-aaj"), 0.2, A("s10-sawal")),
  sfx("heartbeat-slow.mp3", A("s10-sawal"), 0.18),
  { file: "sfx/chime.wav", at: K.END_CARD, volume: 0.3 },
];

const scene = (id: SId): SceneVisual => ({
  nominal: [A(id), B(id)],
  world: (f) => <World f={f} />,
  render: (f) => <Picture f={f} />,
});

export const pulVisuals: FilmVisuals = {
  scenes: Object.fromEntries(SIDS.map((id) => [id, scene(id)])),
  sfx: sfxList(),
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
  inspect: (f: number) => {
    const p = planAt(f);
    return {
      closeUp: false,
      shot: p.shot,
      actors: p.actors.map((x) => ({ key: x.key, at: x.at, h: x.pose.kneel ? x.h * 0.62 : x.h, face: x.face })),
      solids: [],
    };
  },
};

void PUL;
