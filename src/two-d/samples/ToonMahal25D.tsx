// 10 s sample (owner, 2026-12-18: "10 second ka mahal banao vohi wala aur 2.5 d character rakho"): the toon mahal of
// samples/toon-mahal (Blender Cycles) rendered as a 240p background plate (the owner upscales himself), with an ORIGINAL
// 2.5D character on top: our layered 2D puppet (look pool "naujawan", new face seed) standing in the 3D hall. The
// Blender camera is THIS file's camera (cams.json made by samples/toon-mahal-25d/cams.ts), so the puppet is projected
// with the same maths every frame and walks, stops and acts inside the hall while the camera keeps moving.
// Beats: walks up the carpet towards us (0-3.8 s), stops and looks up at the chandelier in awe (3.8-6.5 s),
// then the camera comes close and he raises his hands in dua (6.5-10 s; chest-up front puppet, real open hands). No Sahaba, no Prophets, no studio character.
//   Plate: public/samples/toon-mahal-25d/plate.mp4 (release sample-toon-mahal-25d of blender-sample.yml, w 240).

import React from "react";
import { AbsoluteFill, OffthreadVideo, staticFile, useCurrentFrame } from "remotion";
import { project, shotCamera, type Shot, type V3 } from "../../three-d/library/World3D";
import { MusafirFront, type FrontPose } from "../FrontFace";
import { blink, VH, VW } from "../kit";
import { BASE_POSE, type MusafirPose } from "../Musafir";
import { MusafirAny, SIDE_VIEW } from "../MusafirViews";
import { poolLook, poolScale } from "../library/LookPool";
import { placePuppets, type Puppet3DActor } from "../library/Puppet3D";

export const MAHAL25_FRAMES = 300;
const LOOK = { ...poolLook("naujawan", 7183, 2), age: 0 }; // a young, clean face (no age lines)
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

/** One continuous camera move: wide and low down the hall, pushing in and arcing to a waist-up shot of his dua.
 * The camera stays >= 2.2 m from him with a small vertical angle, so the flat card sits true in the 3D hall. */
export const mahalShot = (f: number): Shot => {
  const a = k(f, 0, 150);
  const b = k(f, 110, 299);
  const man = manAt(f);
  const pos0: V3 = [1.0, 1.45, 5.0];
  const pos1: V3 = [0.6, 1.3, 3.7];
  const pos2: V3 = [-0.2, 1.4, 2.6];
  let pos = mixV(mixV(pos0, pos1, a), pos2, b);
  pos = [pos[0] + 0.008 * Math.sin(f / 17), pos[1] + 0.006 * Math.sin(f / 23), pos[2]];
  // look-at: down the hall over his head first, then his chest, then his face
  const at0: V3 = [0.05, 1.75, -4.0];
  const at1: V3 = [man[0], 1.2, man[2]];
  const at2: V3 = [man[0], 1.28, man[2]];
  const at = mixV(mixV(at0, at1, k(f, 20, 140)), at2, b);
  const fov = mix(mix(50, 42, a), 31, b);
  return { pos, at, fov, roll: mix(-1.2, 0.8, k(f, 0, 299)) };
};

// beats (frames): walk 0-112, looks up at the chandelier 116-190, dissolve to the chest-up front puppet 196-205,
// hands rise in dua 212-252, holds the dua to the end
const FRONT0 = 199;
const FRONT1 = 204;

const pose = (f: number): Partial<MusafirPose> => {
  const t = f / 30;
  const walking = 1 - k(f, WALK_END - 26, WALK_END);
  const step = ((manAt(f)[2] - Z0) / 0.7) * Math.PI; // one step per ~0.7 m
  const up = k(f, 116, 140); // looks up at the chandelier
  const breath = Math.sin(t * 2 * Math.PI * 0.28);
  return {
    ...BASE_POSE,
    time: t,
    step,
    walk: 0.85 * walking,
    lean: 3 * walking + breath * 0.8,
    headTilt: mix(2, -16, up) + breath * 0.6,
    armF: [8 + 9 * Math.sin(step) * walking, 10 + 6 * walking],
    armB: [-6 - 9 * Math.sin(step) * walking + 2 * breath, 8 + 6 * walking],
    eyeOpen: blink(f, 23),
    brow: mix(0.1, 0.75, up),
    mouth: up > 0.5 ? "open" : "neutral",
    look: mix(0.15, 0, up),
  };
};

/** Chest-up front puppet (FrontFace) for the dua: same head place and size as the full-body puppet's head. */
const frontPose = (f: number): Partial<FrontPose> => {
  const t = f / 30;
  const up = k(f, 212, 252);
  return {
    t,
    eyeOpen: Math.min(blink(f, 23), mix(1, 0.72, k(f, 236, 270))),
    lookY: mix(-0.4, -0.15, up),
    brow: mix(0.75, 0.1, k(f, 200, 250)),
    wide: mix(0.4, 0, k(f, 196, 230)),
    mouth: f < 214 ? "open" : "neutral",
    tilt: 2 * Math.sin(t * 0.9),
    hands: "dua",
    handsUp: up,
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
/** The man as a vertical card standing at his feet spot: scaled at his CHEST distance and placed so the chest lands
 * exactly where the 3D camera sees it (Puppets3D scales at the feet, which is off for a near, low camera). */
const Man: React.FC<{ f: number; shot: Shot }> = ({ f, shot }) => {
  const actor = manActor(f);
  const cam = shotCamera(shot, VW, VH);
  const chestH = 0.72 * H;
  const c = project(cam, [actor.at[0], chestH, actor.at[2]], VW, VH);
  const s = c.pxPerM * H;
  const X = c.x;
  const Y = c.y + c.pxPerM * chestH;
  const v = placePuppets(shot, [actor], 0)[0]?.v ?? { ...SIDE_VIEW, view: "front" as const, next: "front" as const };
  const kk = s / 370; // MusafirViews: local units -> px
  const p = pose(f) as MusafirPose;
  const fo = k(f, FRONT0, FRONT1); // full body -> chest-up front puppet
  const grade = "saturate(1.03) sepia(0.12) brightness(1.02)";
  return (
    <g style={{ filter: grade }}>
      {fo < 1 && (
        <g transform={`translate(${X} ${Y})`} opacity={1 - fo}>
          <MusafirAny s={s} v={v} look={LOOK} pose={p} light="l" noShadow={false} />
        </g>
      )}
      {fo > 0 && (
        <g opacity={fo}>
          <MusafirFront x={X} y={Y + kk * (-298 + 85 + p.headTilt * 0.35)} s={0.4 * kk} look={LOOK} pose={frontPose(f)} light="l" />
        </g>
      )}
    </g>
  );
};

export const ToonMahal25D: React.FC = () => {
  const f = useCurrentFrame();
  const shot = mahalShot(f);
  return (
    <AbsoluteFill style={{ background: "#1a0f08" }}>
      <OffthreadVideo src={staticFile("samples/toon-mahal-25d/plate.mp4")} style={{ width: 1080, height: 1920 }} />
      <AbsoluteFill>
        <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
          <Man f={f} shot={shot} />
        </svg>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
