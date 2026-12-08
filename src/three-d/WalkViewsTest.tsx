// Test (owner, 2026-12-08): puppets that walk straight at the camera, turn away, and read from the sky.
// The garden owner (Do Baagh Wala) walks out through his gate towards the camera (front view), the camera circles
// him (3/4 → side → back, picked automatically), his friend joins, then the camera cranes up over both (top view).

import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { BlurDefs } from "../two-d/film/BlurDefs";
import { VH, VW } from "../two-d/kit";
import type { Look } from "../two-d/Musafir";
import { Puppets3D, type Puppet3DActor } from "../two-d/library/Puppet3D";
import { BaaghSet, GardenClouds, GardenLights, GardenSky, skyMix } from "./library/Baagh3D";
import { Blob, CameraRig, PostFX, type Shot, type V3 } from "./library/World3D";

export const WALK_TEST_FRAMES = 450;

const HERO: Partial<Look> = {
  robe: "#e8a030", robeShade: "#c4821c", vest: "#1f6a4a", sash: "#8a1f3a", turban: "#f6ecd2", turbanShade: "#dccaa0",
  beard: "#1a120c", beardLength: 0.6, skin: "#d39a6a", skinShade: "#b47e50", face: "square", nose: "hook", eyes: 0.95, eyeShape: "almond", lid: 0.32,
  browStyle: "straight", brows: 1.15, build: 1.12, height: 1.04, age: 0.22, iris: "#3a2414",
};
const FRIEND: Partial<Look> = {
  robe: "#8a7458", robeShade: "#6e5a42", sash: "#4a3a2a", shoulderCloth: "#a89478", turban: "#c4b494", turbanShade: "#a89878",
  beard: "#5a4632", beardLength: 1.1, beardGrey: true, skin: "#b8805a", skinShade: "#9a6644", face: "long", nose: "big", eyes: 1.06, eyeShape: "round",
  browStyle: "soft", build: 0.86, height: 0.97, age: 0.55,
};

const X0 = -12.5; // the gate path
const SPEED = 1.3 / 30; // m per frame
const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const ck = (f: number, a: number, b: number) => Math.max(0, Math.min(1, (f - a) / (b - a)));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** The hero's path: straight out of the gate (+z), then a gentle curve to the right in the open field. */
const bendAt = (f: number) => ease(ck(f, 330, 450)) * 0.9; // radians turned towards +x
const heroAt = (f: number): { at: V3; face: V3 } => {
  let x = X0;
  let z = -0.5 + Math.min(f, 330) * SPEED;
  for (let i = 331; i <= f; i++) {
    const b = bendAt(i);
    x += Math.sin(b) * SPEED;
    z += Math.cos(b) * SPEED;
  }
  const b = bendAt(f);
  return { at: [x, 0, z], face: [Math.sin(b), 0, Math.cos(b)] };
};

const shotAt = (f: number): Shot => {
  const { at } = heroAt(f);
  const chest: V3 = [at[0], 1.25, at[2]];
  if (f < 140) {
    // the camera waits outside: he comes out through his gate and walks straight at the lens
    return { pos: [X0 + 0.5, 1.5, 9.8 - f * 0.002], at: [at[0], 1.2, at[2]], fov: 38 };
  }
  if (f < 300) {
    // circle him: front → 3/4 → side → behind
    const a = ease(ck(f, 140, 300)) * Math.PI * 0.97 + 0.15;
    const r = 9.52 - (-0.5 + 140 * SPEED);
    return { pos: [at[0] + Math.sin(a) * r, 1.6, at[2] + Math.cos(a) * r], at: chest, fov: 40 };
  }
  // crane up from behind to straight above
  const k = ease(ck(f, 300, 430));
  const a = Math.PI * 0.97 + 0.15;
  const r = 9.52 - (-0.5 + 140 * SPEED);
  const back: V3 = [at[0] + Math.sin(a) * r, 1.6, at[2] + Math.cos(a) * r];
  const top: V3 = [at[0] + 0.3, 8.5, at[2] - 2.4];
  return { pos: [mix(back[0], top[0], k), mix(back[1], top[1], k), mix(back[2], top[2], k)], at: [at[0] + 0.3 * k, mix(1.25, 0, k), at[2] - 1.2 * k], fov: mix(40, 44, k) };
};

const actorsAt = (f: number): Puppet3DActor[] => {
  const t = f / 30;
  const h = heroAt(f);
  const out: Puppet3DActor[] = [
    {
      key: "hero",
      at: h.at,
      face: h.face,
      h: 1.86,
      look: HERO,
      hero: true,
      light: "r",
      pose: { walk: 0.9, step: f / 5.2, time: t, lean: -4, headTilt: -6, brow: 0.3, mouth: "smile", armF: [10, 18], armB: [8, 18], look: 0.2 },
    },
  ];
  if (f >= 240) {
    // the friend waits by the wall, then joins him on his right
    const j = ck(f, 250, 300);
    const wait: V3 = [X0 - 2.2, 0, 11.5];
    const side: V3 = [h.at[0] - 0.95 * h.face[2], 0, h.at[2] + 0.95 * h.face[0] + 0.35];
    const at: V3 = [mix(wait[0], side[0], ease(j)), 0, mix(wait[2], side[2], ease(j))];
    const moving = f >= 250;
    out.push({
      key: "friend",
      at,
      face: moving ? h.face : [0.6, 0, -0.8],
      h: 1.74,
      look: FRIEND,
      light: "r",
      pose: { walk: moving ? 0.8 : 0, step: f / 5.6 + 1.3, time: t, lean: 4, headTilt: 4, brow: 0.1, mouth: "neutral", armF: [6, 14], armB: [4, 14] },
    });
  }
  return out;
};

export const WalkViewsTest: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / 30;
  const shot = shotAt(f);
  const actors = actorsAt(f);
  return (
    <AbsoluteFill style={{ background: "#9cc8e8" }}>
      <ThreeCanvas width={VW} height={VH} shadows gl={{ antialias: false, preserveDrawingBuffer: true }} camera={{ fov: 40, near: 0.05, far: 1500, position: [0, 2, 8] }}>
        <fog attach="fog" args={["#cfe0ea", 40, 260]} />
        <GardenSky cols={skyMix(0, 0)} sunPower={1} />
        <CameraRig shot={shot} />
        <GardenLights storm={0} dawn={0} />
        <GardenClouds t={t} storm={0} />
        <BaaghSet t={t} ruin={0} wind={1} storm={0} />
        {actors.map((a) => (
          <Blob key={a.key} x={a.at[0]} z={a.at[2]} r={a.h * 0.26} opacity={0.32} />
        ))}
        <PostFX focus={[actors[0].at[0], 1.2, actors[0].at[2]]} range={8} bloom={0.5} saturation={0.26} contrast={0.13} brightness={0.03} />
      </ThreeCanvas>
      <svg width={VW} height={VH} viewBox={`0 0 ${VW} ${VH}`} style={{ position: "absolute", inset: 0 }}>
        <BlurDefs />
        <Puppets3D shot={shot} actors={actors} />
        <text x={VW / 2} y={140} textAnchor="middle" fontSize={44} fontWeight={800} fill="#fff" stroke="#000" strokeWidth={6} paintOrder="stroke" fontFamily="sans-serif">
          {f < 140 ? "Saamne se (front)" : f < 300 ? "Camera ghoom raha hai: 3/4 → side → peeche" : "Upar se (top)"}
        </text>
      </svg>
    </AbsoluteFill>
  );
};
