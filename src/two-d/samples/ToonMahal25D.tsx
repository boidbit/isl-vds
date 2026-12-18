// 10 s sample (owner, 2026-12-18: "10 second ka mahal banao vohi wala aur 2.5 d character rakho"): the toon mahal of
// samples/toon-mahal (Blender Cycles) rendered as a 240p background plate (the owner upscales himself), with an ORIGINAL
// 2.5D character on top: our layered 2D puppet (look pool "naujawan", new face seed) standing in the 3D hall. The
// Blender camera is THIS file's camera (cams.json made by samples/toon-mahal-25d/cams.ts), so the puppet is projected
// with the same maths every frame and walks, stops and acts inside the hall while the camera keeps moving.
// Beats: walks up the carpet towards us (0-3.8 s), stops and looks up at the chandelier in awe (3.8-6.5 s),
// hand on the heart with a soft smile while the camera comes close (6.5-10 s). No Sahaba, no Prophets, no studio character.
//   Plate: public/samples/toon-mahal-25d/plate.mp4 (release sample-toon-mahal-25d of blender-sample.yml, w 240).

import React from "react";
import { AbsoluteFill, OffthreadVideo, staticFile, useCurrentFrame } from "remotion";
import type { Shot, V3 } from "../../three-d/library/World3D";
import { blink } from "../kit";
import { BASE_POSE, type MusafirPose } from "../Musafir";
import { poolLook, poolScale } from "../library/LookPool";
import { Puppets3D, type Puppet3DActor } from "../library/Puppet3D";

export const MAHAL25_FRAMES = 300;
const LOOK = poolLook("naujawan", 7183, 2);
const H = 1.72 * poolScale("naujawan");

const cl = (v: number) => Math.max(0, Math.min(1, v));
const ease = (v: number) => {
  const t = cl(v);
  return t * t * (3 - 2 * t);
};
const k = (f: number, a: number, b: number) => ease((f - a) / (b - a));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixV = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

// ---------------------------------------------------------------- the man (three.js metres: x, y up, z towards the front wall)
const WALK_END = 112;
const Z0 = -3.4;
/** Feet position: walks up the carpet, slows down and stops on his mark at the origin. */
export const manAt = (f: number): V3 => {
  // distance covered with a soft stop (velocity eases to 0 at WALK_END)
  const t = cl(f / WALK_END);
  const d = t * (2 - t); // ease-out
  return [0.08 * Math.sin(f / 40), 0, mix(Z0, 0, d)];
};

/** One continuous camera move: wide and low down the hall, pushing in and arcing to a close medium on his face. */
export const mahalShot = (f: number): Shot => {
  const a = k(f, 0, 150);
  const b = k(f, 120, 299);
  const man = manAt(f);
  const pos0: V3 = [1.05, 1.4, 4.9];
  const pos1: V3 = [0.55, 1.05, 3.0];
  const pos2: V3 = [-0.22, 1.12, 1.32];
  let pos = mixV(mixV(pos0, pos1, a), pos2, b);
  pos = [pos[0] + 0.008 * Math.sin(f / 17), pos[1] + 0.006 * Math.sin(f / 23), pos[2]];
  // look-at: down the hall over his head first, then his chest, then his face
  const at0: V3 = [0.05, 1.75, -4.0];
  const at1: V3 = [man[0], 1.25, man[2]];
  const at2: V3 = [man[0] + 0.02, 1.42, man[2]];
  const at = mixV(mixV(at0, at1, k(f, 20, 140)), at2, b);
  const fov = mix(mix(52, 44, a), 33, b);
  return { pos, at, fov, roll: mix(-1.2, 0.8, k(f, 0, 299)) };
};

const pose = (f: number): Partial<MusafirPose> => {
  const t = f / 30;
  const walking = 1 - k(f, WALK_END - 26, WALK_END);
  const step = ((manAt(f)[2] - Z0) / 0.7) * Math.PI; // one step per ~0.7 m
  const up = k(f, 116, 140) * (1 - k(f, 196, 226)); // looks up at the chandelier
  const heart = k(f, 188, 222);
  const breath = Math.sin(t * 2 * Math.PI * 0.28);
  return {
    ...BASE_POSE,
    time: t,
    step,
    walk: 0.85 * walking,
    lean: 3 * walking + breath * 0.8,
    headTilt: mix(mix(2, -16, up), 5, heart) + breath * 0.6,
    // front arm: hanging -> palm flat on the heart; back arm hangs with a small sway
    armF: [mix(8 + 6 * Math.sin(step) * walking, 40, heart), mix(10, 128, heart)],
    armB: [-6 - 6 * Math.sin(step) * walking + 2 * breath, 8],
    eyeOpen: Math.min(blink(f, 23), mix(1, 0.86, heart)),
    brow: mix(mix(0.1, 0.75, up), 0.35, heart),
    mouth: up > 0.5 && heart < 0.3 ? "open" : heart > 0.5 ? "smile" : "neutral",
    look: mix(0.15, 0, up),
  };
};

export const manActor = (f: number): Puppet3DActor => ({ key: "naujawan", at: manAt(f), face: [0, 0, 1], h: H, look: LOOK, pose: pose(f), hero: true, light: "l" });

// ---------------------------------------------------------------- Blender export (samples/toon-mahal-25d/cams.ts)
const r4 = (v: number) => Math.round(v * 1e4) / 1e4;
export const mahalPlateState = (f: number) => {
  const s = mahalShot(f);
  const a = manAt(f);
  return {
    f,
    cam: { pos: s.pos.map(r4), at: s.at.map(r4), fov: r4(s.fov ?? 42), roll: r4(s.roll ?? 0) },
    focus: [r4(a[0]), r4(H * 0.85), r4(a[2])],
    actor: { at: a.map(r4), h: r4(H) },
  };
};

// ---------------------------------------------------------------- composition
export const ToonMahal25D: React.FC = () => {
  const f = useCurrentFrame();
  const shot = mahalShot(f);
  // warm hall light on the cut-out: a touch of the plate's amber grade so he sits in the same light
  const grade = "saturate(1.04) sepia(0.12) brightness(1.02)";
  return (
    <AbsoluteFill style={{ background: "#1a0f08" }}>
      <OffthreadVideo src={staticFile("samples/toon-mahal-25d/plate.mp4")} style={{ width: 1080, height: 1920 }} />
      <AbsoluteFill>
        <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
          <Puppets3D shot={shot} actors={[manActor(f)]} heroMinPx={0} filter={() => grade} noShadow={false} />
        </svg>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
