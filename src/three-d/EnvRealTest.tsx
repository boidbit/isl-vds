// Environment test (owner, 2026-12-17: "us YT video me environment top notch hai lekin hamara environment aisa kyo nahi
// hai" + "Banao"). NOT a film: one golden-hour desert farm built with the real-world kit (RealWorld.tsx: Poly Haven
// photo textures, instanced wheat rows with wind, real palms, stones, plank fence, long blue cast shadows, haze) with
// OUR cut-outs in it (cows from Animals3D, a farmer from Puppets3D). 4.5 s, two shots:
//   A  high pass over the cattle yard, a palm frond hanging across the top-left of the frame (foreground depth)
//   B  low follow behind a farmer walking along the wheat rows (blades in the foreground, rows converging)
// Compare side by side with the reference Short's frames. Composition id: test-env-real.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { CameraRig, mixV, PostFX, World3D, type Shot, type V3 } from "./library/World3D";
import { Atmosphere, Dust3D } from "./library/Feel3D";
import { Blades, CastShadow, FarHills, FieldBed, Fence3D, GOLDEN_FARM, Palm3D, RealGround, scatterPoints, Stones, wheatPoints } from "./library/RealWorld";
import { Animals3D, type Animal3D } from "../two-d/library/Animals";
import { Puppets3D } from "../two-d/library/Puppet3D";
import { poolLook, poolScale } from "../two-d/library/LookPool";
import { VH, VW } from "../two-d/kit";

export const ENV_TEST_FRAMES = 135;
const CUT = 70;
const FPS = 30;

const cl = (v: number) => Math.max(0, Math.min(1, v));
const io = (k: number) => k * k * (3 - 2 * k);
const sh = (pos: V3, at: V3, fov = 44): Shot => ({ pos, at, fov });
const mix = (a: Shot, b: Shot, k: number): Shot => ({ pos: mixV(a.pos, b.pos, k), at: mixV(a.at, b.at, k), fov: (a.fov ?? 44) + ((b.fov ?? 44) - (a.fov ?? 44)) * k });

// ------------------------------------------------------------------ layout (metres; the yard is at the origin, wheat to the east)
const YARD = { at: [0, 0, 0] as V3, rx: 7.8, rz: 5.4 };
const FENCE: V3[] = [[-7, 0, -4.6], [7, 0, -4.6], [7, 0, 4.6], [-7, 0, 4.6], [-7, 0, -4.6]];
const GATE: [number, number][] = [[17, 19.6]];
const inYard = (x: number, z: number) => Math.abs(x) < 8.4 && Math.abs(z) < 6;
const FIELD: [number, number, number, number] = [10.4, 30, -30, 12];
const WHEAT = wheatPoints(FIELD, 0.55, 0.1, 0.55);
const TUFTS = scatterPoints(1100, [-45, 11, -45, 28], (x, z) => inYard(x, z) || Math.abs(x - 8.7) < 1.4, 5);
const EDGE_TUFTS = scatterPoints(260, [7.3, 10.3, -26, 14], (x, z) => Math.abs(x - 8.7) < 0.75, 21);
const STONE_BOX: [number, number, number, number] = [-45, 11, -45, 28];
const NO_STONE = (x: number, z: number) => Math.abs(x) < 7.4 && Math.abs(z) < 5;

const SHOT_A0 = sh([-7.6, 4.1, 9.8], [1.0, 0.7, 0.4], 48);
const SHOT_A1 = sh([-5.0, 3.2, 8.2], [1.7, 0.7, 0.1], 45);
const SHOT_B0 = sh([7.6, 1.25, 10.4], [9.3, 1.0, 2.4], 44);
const SHOT_B1 = sh([8.0, 1.1, 5.6], [9.5, 1.0, -3.2], 40);
const shotAt = (f: number): Shot => (f < CUT ? mix(SHOT_A0, SHOT_A1, io(cl(f / (CUT - 1)))) : mix(SHOT_B0, SHOT_B1, io(cl((f - CUT) / (ENV_TEST_FRAMES - 1 - CUT)))));

// ------------------------------------------------------------------ cows (our 2D Animals, Look Pool style: varied coats)
const COATS = [
  { base: "#2b2623", shade: "#1a1614", light: "#4a423c", patch: "#efe9dc" },
  { base: "#f2ede2", shade: "#d0c8b8", light: "#ffffff", patch: "#2a2420" },
  { base: "#a5542c", shade: "#7e3d1f", light: "#c47a4a", mane: "#4a2a18", hoof: "#2a2018", nose: "#d9a090", patch: undefined },
  { base: "#e8d6a8", shade: "#c3ac78", light: "#f6ebc9", patch: "#b69a62" },
  { base: "#6a3a22", shade: "#4a2614", light: "#8c5636", mane: "#2a1a10", hoof: "#2a2018", nose: "#c89080", patch: "#efe6d4" },
];
const COWS: { x: number; z: number; face: number; coat: number; g: number }[] = [
  { x: -4.6, z: -0.8, face: 0.6, coat: 1, g: 0.9 },
  { x: -3.2, z: 1.7, face: 2.9, coat: 0, g: 0.2 },
  { x: -1.5, z: -2.2, face: 0.2, coat: 2, g: 0.8 },
  { x: -1.0, z: 0.9, face: 3.4, coat: 3, g: 0.5 },
  { x: 0.9, z: -3.0, face: -0.3, coat: 1, g: 0.1 },
  { x: 1.4, z: 1.6, face: 0.4, coat: 4, g: 0.7 },
  { x: 3.1, z: -1.1, face: 2.6, coat: 2, g: 0.3 },
  { x: 3.9, z: 1.9, face: 3.0, coat: 0, g: 0.85 },
  { x: 5.2, z: -2.9, face: 3.3, coat: 3, g: 0.6 },
  { x: -5.6, z: -3.0, face: 0.9, coat: 4, g: 0.4 },
];
const cows = (f: number): Animal3D[] =>
  COWS.map((c, i) => ({
    key: `cow${i}`,
    species: "cow",
    at: [c.x, 0, c.z] as V3,
    face: [Math.cos(c.face), 0, Math.sin(c.face)] as V3,
    graze: cl(c.g * (0.55 + 0.45 * Math.sin((f / FPS) * 1.1 + i * 1.7)) + 0.08),
    walk: 0,
    step: 0,
    seed: i + 1,
    coat: COATS[c.coat],
  }));

// ------------------------------------------------------------------ the farmer (Look Pool "kisan"), walks away along the path
const FARMER = poolLook("kisan", 9117, 1);
const FARMER_H = 1.74 * poolScale("kisan");
const farmerZ = (f: number) => 3.6 - 1.1 * (f / FPS);
const farmer = (f: number) => ({
  key: "farmer",
  at: [8.7, 0, farmerZ(f)] as V3,
  face: [0, 0, -1] as V3,
  h: FARMER_H,
  look: FARMER,
  hero: true,
  pose: { time: f / FPS, step: (3.6 - farmerZ(f)) * 4.49, walk: 1, hold: "hoe" as const, grip: true },
});

// ------------------------------------------------------------------ the 3D world
const World: React.FC<{ f: number; shot: Shot }> = ({ f, shot }) => {
  const t = f / FPS;
  const inA = f < CUT;
  const focus: V3 = inA ? [0.4, 0.6, 0] : [8.7, 1.0, farmerZ(f)];
  return (
    <>
      <CameraRig shot={shot} />
      <Atmosphere L={GOLDEN_FARM} at={inA ? [-1, 0, 1] : [9, 0, 1]} shadow={inA ? 22 : 24} />
      <RealGround yard={YARD} />
      <FarHills />
      <FieldBed box={[10.4, 70, -140, 14]} />
      <Blades pts={WHEAT} t={t} base="#344f17" tip="#b4bf52" w={0.05} wind={1} seed={3} />
      <Blades pts={TUFTS} t={t} base="#7d6d38" tip="#e0c97f" w={0.035} wind={0.8} seed={9} />
      <Blades pts={EDGE_TUFTS} t={t} base="#7d6d38" tip="#e0c97f" w={0.035} wind={0.8} seed={4} />
      <Stones n={650} box={STONE_BOX} avoid={NO_STONE} />
      <Fence3D path={FENCE} gaps={GATE} />
      <Palm3D at={[-10.6, 0, 8.4]} h={6.4} lean={[7, -1.6]} seed={3} fronds={20} t={t} />
      <Palm3D at={[5.2, 0, -15]} h={9.6} lean={[-0.5, 0.2]} seed={7} t={t} />
      <Palm3D at={[17, 0, -22]} h={8.8} lean={[0.4, -0.3]} seed={19} t={t} />
      <Palm3D at={[-14.5, 0, -12]} h={8.4} lean={[0.7, 0.3]} seed={11} t={t} />
      <Palm3D at={[-26, 0, -30]} h={7.6} lean={[-0.4, 0.1]} seed={13} t={t} />
      <Palm3D at={[4, 0, -36]} h={10.5} lean={[0.3, -0.2]} seed={17} t={t} />
      {COWS.map((c, i) => (
        <CastShadow key={i} at={[c.x, 0, c.z]} height={1.35} width={1.5} />
      ))}
      <CastShadow at={[8.7, 0, farmerZ(f)]} height={FARMER_H} width={0.5} />
      <Dust3D c={focus} t={t} r={inA ? 9 : 6} n={240} color="#ffe3b0" size={0.03} />
      <PostFX focus={focus} range={inA ? 9 : 7} bloom={0.35} saturation={0.02} contrast={0.1} brightness={0.0} />
    </>
  );
};

export const EnvRealTest: React.FC = () => {
  const f = useCurrentFrame();
  const shot = shotAt(f);
  const dip = Math.max(0, 1 - Math.abs(f - CUT + 0.5) / 7) * 0.92;
  return (
    <AbsoluteFill style={{ background: "#e8c9a0" }}>
      <World3D w={VW} h={VH}>
        <World f={f} shot={shot} />
      </World3D>
      <svg width={VW} height={VH} viewBox={`0 0 ${VW} ${VH}`} style={{ position: "absolute", inset: 0 }}>
        {f < CUT ? <Animals3D shot={shot} animals={cows(f)} t={f / FPS} /> : <Puppets3D shot={shot} actors={[farmer(f)]} noShadow />}
      </svg>
      <AbsoluteFill style={{ background: "#3a2410", opacity: dip }} />
    </AbsoluteFill>
  );
};
