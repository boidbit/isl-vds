// "Ek Khajoor, Do Betiyan" (Sahih Muslim 2630): 9:16 Short. Nominal timeline at 30 fps.
// Hadith: Aisha (RA) said a poor woman came with her two daughters; she gave her three dates. The mother gave one to
// each girl and lifted the third to her mouth; the girls asked for it, so she split it between them. Aisha (RA)
// told Rasoolullah ﷺ, who said Allah made Paradise certain for her because of it, or freed her from the Fire.
// Never shown: Aisha (RA) (no figure, hand, shadow or voice: the dates simply lie on a plate at the step),
// Rasoolullah ﷺ. Tasawwur: the lane at dusk, faces, the walk away.
// FIRST FILM ON BLENDER PLATES: every background is a still rendered in Blender (blender/plates/madinah_dusk.py,
// public/plates/ek-khajoor-do-betiyan/<shot>.jpg + .json anchors). Plate and puppets share one camera group, so
// push/pan moves both; puppets stand on anchors at the plate's own scale (puppetScale) with a contact shadow.
// Structure: countdown 3 -> 2 -> 1 -> ½ + ½ -> 0 for her (badge top right). Transition object: the date.
// Cuts (rulebook in skill lively-motion):
//   s1 hook: date insert -> lane -> her face: hard cuts (hook pace)
//   s3 the plate of three dates -> the same three dates in her hands: date match
//   s4 a date to each girl: cut on action (the hand moves across the cut)
//   s5 the last date at her lips -> HARD cut to the girls' eyes on "maang li" (the reveal)
//   s6 the date breaks (slow-mo insert) -> a half in each girl's hand: date match
//   s7 wide pull-out -> s8 the lane into the sun: cut on action (they walk)
//   s9 -> s1: loop seam (player blends the last frames into frame 0)

import React from "react";
import { AbsoluteFill, Easing, interpolate } from "remotion";
import { tr } from "../film/types";
import type { Lang } from "../film/schema";
import type { FilmVisuals, SceneCtx } from "../film/types";
import { blink, easeBack, kf, layerTransform, mix, VH, VW, type Cam } from "../kit";
import { BASE_POSE, foreAngle, LOOKS, Musafir, type Look, type MusafirPose } from "../Musafir";
import { MusafirFront, type FrontPose } from "../FrontFace";
import { Birds, LightRays } from "../library/Village";
import { DustMotes } from "../library/Courtyard";
import { HandReach } from "../library/Closeups";
import { LightLeak, slowmo } from "../library/Fx";
import { ContactShadow, Khajoor, KhajoorPlate, PlateImage, puppetScale, type PlateMeta } from "../library/Plate";
import wideJ from "../../../public/plates/ek-khajoor-do-betiyan/wide.json";
import doorJ from "../../../public/plates/ek-khajoor-do-betiyan/door.json";
import endJ from "../../../public/plates/ek-khajoor-do-betiyan/end.json";

const MAA = LOOKS["garib-maa"];
const B1 = LOOKS["beti-badi"];
const B2 = LOOKS["beti-chhoti"];
const PW = 1350;
const PH = 2400;
const WIDE = wideJ as PlateMeta;
const DOOR = doorJ as PlateMeta;
const END_P = endJ as PlateMeta;
const P = (shot: string) => `plates/ek-khajoor-do-betiyan/${shot}.jpg`;

const S1 = 0;
const S2 = 130;
const S3 = 300;
const S4 = 420;
const S5 = 560;
const S6 = 760;
const S7 = 900;
const S8 = 1010;
const S9 = 1220;
const END = 1400;

// ------------------------------------------------------------------ helpers
const pose = (f: number, p: Partial<MusafirPose>, seed = 0): MusafirPose => ({ ...BASE_POSE, time: f / 30, eyeOpen: blink(f, seed), ...p });
const fp = (f: number, p: Partial<FrontPose>, seed = 0): Partial<FrontPose> => ({ t: f / 30, eyeOpen: blink(f, seed), ...p });
const lin = (v: number) => v;
const ease = Easing.inOut(Easing.cubic);
const level = (p: MusafirPose, look: Partial<Look>) => `rotate(${-foreAngle(p, "F", look)})`;
const Z0 = VW / PW; // zoom that shows the whole plate width
/** Camera over a plate: centre (plate px) + zoom relative to the full-width view (1 = whole width). */
const pcam = (x: number, y: number, z = 1): Cam => {
  // keep the view inside the plate (no empty edge)
  const hw = VW / 2 / (Z0 * z);
  const hh = VH / 2 / (Z0 * z);
  return { x: Math.max(hw, Math.min(PW - hw, x)), y: Math.max(hh, Math.min(PH - hh, y)), zoom: Z0 * z };
};
type Pt = { x: number; y: number };
const toScreen = (cam: Cam, x: number, y: number): Pt => ({ x: VW / 2 + (x - cam.x) * cam.zoom, y: VH / 2 + (y - cam.y) * cam.zoom });
const zoomAt = (pt: Pt, z: number) => `translate(${pt.x} ${pt.y}) scale(${z}) translate(${-pt.x} ${-pt.y})`;
const MZ = 3;
const MatchOut: React.FC<{ pt: Pt; k: number; children: React.ReactNode }> = ({ pt, k, children }) => <g transform={zoomAt(pt, mix(1, MZ, Easing.in(Easing.cubic)(k)))}>{children}</g>;
const MatchIn: React.FC<{ from: Pt; obj: Pt; k: number; children: React.ReactNode }> = ({ from, obj, k, children }) => {
  const e = Easing.out(Easing.cubic)(k);
  return <g transform={`translate(${mix(from.x, obj.x, e)} ${mix(from.y, obj.y, e)}) scale(${mix(MZ, 1, e)}) translate(${-obj.x} ${-obj.y})`}>{children}</g>;
};

/** A Blender plate with things standing in it (children in plate px), all under one camera. */
const Shot: React.FC<{ plate: string; cam: Cam; blur?: number; children?: React.ReactNode; fg?: React.ReactNode }> = ({ plate, cam, blur = 0, children, fg }) => (
  <>
    <rect x={0} y={0} width={VW} height={VH} fill="#c9a074" />
    <g transform={layerTransform(cam, 1, VW, VH)}>
      <PlateImage src={P(plate)} w={PW} h={PH} blur={blur} />
      {children}
    </g>
    {fg}
  </>
);

/** Warm dusk light over puppets so they sit in the plate's light (screen space). */
const DuskGrade: React.FC<{ k?: number }> = ({ k = 1 }) => (
  <g>
    <defs>
      <linearGradient id="kdg" x1="0" y1="0" x2="1" y2="0.3">
        <stop offset="0" stopColor="#ffb070" stopOpacity={0.22 * k} />
        <stop offset="1" stopColor="#5a6aa0" stopOpacity={0.1 * k} />
      </linearGradient>
    </defs>
    <rect x={0} y={0} width={VW} height={VH} fill="url(#kdg)" style={{ mixBlendMode: "soft-light" }} />
  </g>
);

/** A person standing on a plate anchor. */
const Person: React.FC<{ a: { x: number; y: number; pxPerM: number }; dx?: number; metres: number; look: Partial<Look>; p: MusafirPose; flip?: boolean; back?: boolean; holdF?: React.ReactNode }> = ({ a, dx = 0, metres, look, p, flip, back, holdF }) => {
  const s = puppetScale(a, metres);
  const x = a.x + dx * a.pxPerM;
  return (
    <g>
      <ContactShadow x={x} y={a.y} w={150 * s} />
      <Musafir x={x} y={a.y} scale={s} flip={flip} back={back} look={look} pose={p} light="l" noShadow holdF={holdF} />
    </g>
  );
};

/** Front close-up on the reverse plate (out of the door into the sunset lane): the body runs out of frame. */
const Close: React.FC<{ f: number; a: number; b: number; look: Partial<Look>; p: Partial<FrontPose>; push?: [number, number]; x?: number; y?: number; held?: React.ReactNode; fg?: React.ReactNode; pan?: number }> = ({
  f,
  a,
  b,
  look,
  p,
  push = [1.8, 1.95],
  x = VW / 2,
  y = 1540,
  held,
  fg,
  pan = 0,
}) => {
  const k = kf(f, [[a, 0], [b, 1]], lin);
  const s = mix(push[0], push[1], k);
  const drift = Math.sin(f / 40) * 8;
  return (
    <>
      <Shot plate="reverse" cam={pcam(mix(700, 650, k) + pan, 1300, 1.15)} blur={2} />
      <g transform={`translate(${x + drift} ${y})`}>
        <MusafirFront x={0} y={0} s={s} look={look} pose={p} held={held} light="l" />
      </g>
      <DuskGrade />
      {fg}
    </>
  );
};

/** Two girls' faces side by side (they are small: lower in frame, smaller heads). */
const Girls: React.FC<{ f: number; a: number; b: number; p1: Partial<FrontPose>; p2: Partial<FrontPose>; held1?: React.ReactNode; held2?: React.ReactNode; fg?: React.ReactNode }> = ({ f, a, b, p1, p2, held1, held2, fg }) => {
  const k = kf(f, [[a, 0], [b, 1]], lin);
  const s = mix(1.45, 1.55, k);
  return (
    <>
      <Shot plate="reverse" cam={pcam(mix(640, 600, k), 1350, 1.2)} blur={2} />
      <g transform={`translate(${300 + Math.sin(f / 37) * 6} 1600)`}>
        <MusafirFront x={0} y={0} s={s} look={B1} pose={fp(f, p1, 3)} held={held1} light="l" />
      </g>
      <g transform={`translate(${780 + Math.sin(f / 31 + 1) * 6} 1660)`}>
        <MusafirFront x={0} y={0} s={s * 0.94} look={B2} pose={fp(f, p2, 4)} held={held2} light="l" />
      </g>
      <DuskGrade />
      {fg}
    </>
  );
};

// ------------------------------------------------------------------ scene 1: hook
const Scene1: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const l = f - S1;
  if (l < 45) {
    // the three dates on a clay plate at the step, the lane soft behind, light glinting
    const k = kf(l, [[0, 0], [45, 1]], lin);
    return (
      <Shot plate="low" cam={pcam(675, 1300, mix(1.05, 1.15, k))} fg={
        <>
          <KhajoorPlate x={540} y={1380} s={mix(2.6, 2.8, k)} n={3} t={t} />
          <DustMotes t={t} x={0} y={600} w={VW} h={1100} n={18} o={0.5} />
          <LightLeak k={0.25} t={t} w={VW} h={VH} />
        </>
      } />
    );
  }
  if (l < 90) {
    // the lane at dusk: a mother and two little girls walk towards the door
    const k = kf(l, [[45, 0], [90, 1]], lin);
    const lane = WIDE.anchors.lane_mid;
    const at = { x: mix(lane.x + 260, WIDE.anchors.lane_door.x - 60, k), y: mix(lane.y + 6, WIDE.anchors.lane_door.y, k), pxPerM: mix(lane.pxPerM, WIDE.anchors.lane_door.pxPerM, k) };
    const step = k * 20;
    return (
      <Shot plate="wide" cam={pcam(mix(560, 640, k), mix(1450, 1420, k), 1.3)} fg={<><DuskGrade /><Birds t={t} x={200 + l * 4} y={380} n={4} /></>}>
        <Person a={at} metres={1.58} look={MAA} p={pose(f, { walk: 1, step, armF: [20, 30], armB: [-10, 20], headTilt: 8, brow: -0.4, look: 0.3 }, 1)} />
        <Person a={at} dx={-0.45} metres={1.0} look={B1} p={pose(f, { walk: 1, step: step + 1, armF: [40, 20], look: 0.6 }, 2)} />
        <Person a={at} dx={0.42} metres={0.9} look={B2} p={pose(f, { walk: 1, step: step + 2, armB: [40, 20], look: 0.5 }, 3)} />
      </Shot>
    );
  }
  return (
    <Close f={f} a={S1 + 90} b={S2} look={MAA} p={fp(f, { brow: -0.5, lookY: 0.1, lookX: 0.1, mouth: "neutral", tilt: 4, turn: -0.2 }, 5)} push={[1.85, 1.98]} />
  );
};

// ------------------------------------------------------------------ scene 2: at the door, two little girls
const Scene2: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const l = f - S2;
  if (l < 80) {
    const k = kf(l, [[0, 0], [80, 1]], lin);
    const a = FRONT;
    const arrive = kf(l, [[0, 0], [30, 1]], ease);
    return (
      <Shot plate="door" cam={pcam(mix(640, 660, k), mix(1250, 1200, k), mix(1.0, 1.08, k))} fg={<><DuskGrade /><DustMotes t={t} x={0} y={400} w={VW} h={1300} n={14} o={0.4} /></>}>
        <Person a={a} dx={mix(-1.2, -0.05, arrive)} metres={1.58} look={MAA} p={pose(f, { walk: 1 - arrive, step: arrive * 8, headTilt: 16, brow: -0.5, armF: [24, 40], armB: [10, 30], look: 0.4 }, 6)} />
        <Person a={a} dx={mix(-1.75, -0.58, arrive)} metres={1.0} look={B1} p={pose(f, { walk: 1 - arrive, step: arrive * 8 + 1, armF: [50, 30], headTilt: -10, look: 0.8 }, 7)} />
        <Person a={a} dx={mix(-0.7, 0.42, arrive)} metres={0.9} look={B2} flip p={pose(f, { walk: 1 - arrive, step: arrive * 8 + 2, armF: [60, 40], headTilt: -14, look: 0.8 }, 8)} />
      </Shot>
    );
  }
  // the two girls look up, big eyes
  return (
    <Girls f={f} a={S2 + 80} b={S3} p1={{ lookY: -0.5, lookX: 0.2, brow: -0.3, wide: 0.3, tilt: -4, turn: 0.2 }} p2={{ lookY: -0.6, lookX: -0.2, brow: -0.4, wide: 0.4, tilt: 5, turn: -0.2 }} />
  );
};

// ------------------------------------------------------------------ scene 3: three dates (no giver shown)
/** Sand in front of her step in the door plate (between the step and the lane anchors). */
const FRONT = { x: DOOR.anchors.step.x - 15, y: 2090, pxPerM: 900 };
const DATES_PT: Pt = { x: 540, y: 1330 };
const Scene3: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const l = f - S3;
  if (l < 60) {
    // the plate of dates lies on the step; her thin hand comes in and lifts the three
    const k = kf(l, [[0, 0], [60, 1]], lin);
    const reach = kf(l, [[14, 0], [40, 1]], ease);
    return (
      <MatchOut pt={DATES_PT} k={kf(l, [[50, 0], [60, 1]], lin)}>
        <Shot plate="low" cam={pcam(675, 1300, mix(1.1, 1.2, k))} fg={
          <>
            <KhajoorPlate x={540} y={1400} s={2.7} n={reach > 0.9 ? 0 : 3} t={t} />
            <HandReach from={[1250, 2000]} to={[640, 1330]} k={reach} skin={MAA.skin} sleeve={MAA.robe} mode={reach > 0.9 ? "grip" : "flat"} s={0.9} />
            {reach > 0.9 && [-40, 0, 40].map((dx, i) => <Khajoor key={i} x={600 + dx} y={1300 - 10 * i} s={0.9} rot={70 + i * 12} />)}
            <LightLeak k={0.2} t={t} w={VW} h={VH} />
          </>
        } />
      </MatchOut>
    );
  }
  // the same three dates in her hands, held at the chest; she looks at them, then at the girls
  return (
    <MatchIn from={DATES_PT} obj={{ x: VW / 2, y: 1540 - 160 * 1.9 }} k={kf(l, [[60, 0], [72, 1]], lin)}>
      <Close
        f={f}
        a={S3 + 60}
        b={S4}
        look={MAA}
        p={fp(f, { lookY: kf(l, [[60, 0.6], [100, 0.6], [110, 0.2]]), lookX: kf(l, [[100, 0], [110, -0.5]]), brow: 0.1, mouth: "smile", tilt: 3, hands: "hold", handsUp: 1, holdW: 70 }, 9)}
        held={<g>{[-36, 0, 36].map((dx, i) => <Khajoor key={i} x={dx} y={-20 - (i === 1 ? 8 : 0)} s={0.75} rot={80 + i * 10} />)}</g>}
      />
    </MatchIn>
  );
};

// ------------------------------------------------------------------ scene 4: one date to each girl
const Scene4: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const l = f - S4;
  const a = FRONT;
  if (l < 90) {
    // she kneels on the step: a date to the elder (l 10-40), then to the younger (l 50-80)
    const g1 = kf(l, [[10, 0], [30, 1], [40, 0.2]], ease);
    const g2 = kf(l, [[50, 0], [70, 1], [80, 0.2]], ease);
    const arm = 30 + 60 * Math.max(g1, g2);
    const mp = pose(f, { kneel: 1, lean: 10, armF: [arm, 10], armB: [20, 40], headTilt: 12, look: g2 > g1 ? 0.9 : -0.6, mouth: "smile", brow: 0.3, grip: true }, 10);
    const k = kf(l, [[0, 0], [90, 1]], lin);
    const b1 = pose(f, { armF: [mix(20, 70, g1), 20], headTilt: -8, mouth: l > 36 ? "smile" : "neutral", brow: 0.5, look: 0.6, grip: l > 30 }, 11);
    const b2 = pose(f, { armF: [mix(20, 70, g2), 20], headTilt: -10, mouth: l > 76 ? "smile" : "neutral", brow: 0.5, look: -0.6, grip: l > 70 }, 12);
    return (
      <Shot plate="door" cam={pcam(660, 1400, mix(1.08, 1.16, k))} fg={<DuskGrade />}>
        <Person a={a} dx={-0.55} metres={1.0} look={B1} p={b1} holdF={l > 30 ? <g transform={level(b1, B1)}><Khajoor x={0} y={14} s={0.35} rot={90} /></g> : undefined} />
        <Person a={a} dx={0.05} metres={1.58} look={MAA} flip={g2 > g1} p={mp} holdF={<g transform={level(mp, MAA)}>{(l < 30 || (l > 40 && l < 70)) && <Khajoor x={0} y={14} s={0.35} rot={90} />}</g>} />
        <Person a={a} dx={0.6} metres={0.9} look={B2} flip p={b2} holdF={l > 70 ? <g transform={level(b2, B2)}><Khajoor x={0} y={14} s={0.35} rot={90} /></g> : undefined} />
      </Shot>
    );
  }
  // the girls eat, happy
  return (
    <Girls
      f={f}
      a={S4 + 90}
      b={S5}
      p1={{ mouth: Math.sin(t * 9) > 0 ? "smile" : "neutral", brow: 0.6, lookX: 0.3, tilt: -3, hands: "hold", handsUp: 0.8, holdW: 30 }}
      p2={{ mouth: Math.sin(t * 8 + 1) > 0 ? "smile" : "open", brow: 0.6, lookX: -0.3, tilt: 4, hands: "hold", handsUp: 0.8, holdW: 30 }}
      held1={<Khajoor x={0} y={-10} s={0.6} rot={90} />}
      held2={<Khajoor x={0} y={-10} s={0.6} rot={90} />}
    />
  );
};

// ------------------------------------------------------------------ scene 5: the last date at her lips… the girls ask
const Scene5: React.FC<{ f: number; ctx: SceneCtx }> = ({ f }) => {
  const t = f / 30;
  const l = f - S5;
  if (l < 100) {
    // her face; her hand lifts the last date towards her mouth (slow, the longest beat)
    const s = mix(1.85, 2.05, kf(l, [[0, 0], [100, 1]], lin));
    const y = 1560;
    const mouth = { x: VW / 2, y: y - 278 * s };
    const up = kf(l, [[10, 0], [90, 1]], Easing.out(Easing.cubic));
    const hand: [number, number] = [mix(700, mouth.x + 70, up), mix(1900, mouth.y + 80, up)];
    return (
      <>
        <Shot plate="reverse" cam={pcam(660, 1300, 1.2)} blur={2} />
        <g transform={`translate(${VW / 2} ${y})`}>
          <MusafirFront x={0} y={0} s={s} look={MAA} pose={fp(f, { lookY: 0.5, lookX: 0.15, brow: -0.2, mouth: l > 70 ? "open" : "neutral", tilt: 3, eyeOpen: l > 80 ? 0.5 : blink(f, 13) }, 13)} light="l" />
        </g>
        <HandReach from={[820, 2200]} to={hand} k={1} skin={MAA.skin} sleeve={MAA.robe} mode="grip" s={0.85} />
        <Khajoor x={hand[0] - 10} y={hand[1] - 40} s={0.9} rot={70} />
        <DuskGrade />
        <rect x={0} y={0} width={VW} height={VH} fill="#2a1408" opacity={0.12 * up} />
      </>
    );
  }
  // beat (line 2): HARD cut to the girls' eyes on the date, then back to her (still)
  if (l < 160) {
    return <Girls f={f} a={S5 + 100} b={S5 + 160} p1={{ lookY: -0.4, lookX: 0.4, wide: 0.6, brow: -0.6, mouth: "open", tilt: -5, turn: 0.3 }} p2={{ lookY: -0.5, lookX: -0.3, wide: 0.7, brow: -0.6, mouth: "open", tilt: 6, turn: -0.3 }} />;
  }
  return (
    <Close
      f={f}
      a={S5 + 160}
      b={S6}
      look={MAA}
      p={fp(f, { lookY: 0.4, lookX: kf(l, [[160, 0.4], [185, -0.4]]), brow: kf(l, [[160, -0.2], [195, 0.4]]), mouth: l > 190 ? "smile" : "neutral", tilt: 4, hands: "hold", handsUp: 0.9, holdW: 40 }, 14)}
      held={<Khajoor x={0} y={-20} s={0.85} rot={90} />}
      push={[2.0, 2.1]}
    />
  );
};

// ------------------------------------------------------------------ scene 6: she breaks it in two
const SPLIT_PT: Pt = { x: 540, y: 1180 };
const Scene6: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const l = f - S6;
  if (l < 70) {
    // slow-motion insert: two thumbs break the date over the blurred lane
    const ls = slowmo(l, 10, 70, 0.4);
    const split = kf(ls, [[12, 0], [34, 1]], easeBack);
    return (
      <MatchOut pt={SPLIT_PT} k={kf(l, [[60, 0], [70, 1]], lin)}>
        <Shot plate="low" cam={pcam(675, 1250, 1.3)} blur={3} fg={
          <>
            <HandReach from={[-200, 1900]} to={[mix(430, 380, split), 1260]} k={1} skin={MAA.skin} sleeve={MAA.robe} mode="grip" s={0.9} />
            <HandReach from={[1280, 1900]} to={[mix(650, 700, split), 1260]} k={1} skin={MAA.skin} sleeve={MAA.robe} mode="grip" s={0.9} />
            <Khajoor x={SPLIT_PT.x} y={SPLIT_PT.y} s={2.4} rot={90} split={split} />
            <LightLeak k={0.3} t={t} w={VW} h={VH} />
            <DustMotes t={t} x={0} y={500} w={VW} h={1200} n={16} o={0.5} />
          </>
        } />
      </MatchOut>
    );
  }
  // a half in each girl's hand; the girls laugh; she smiles with empty hands
  return (
    <MatchIn from={SPLIT_PT} obj={{ x: 300, y: 1600 - 150 * 1.5 }} k={kf(l, [[70, 0], [82, 1]], lin)}>
      <Girls
        f={f}
        a={S6 + 70}
        b={S7}
        p1={{ mouth: "smile", brow: 0.8, lookX: 0.4, tilt: -4, hands: "hold", handsUp: 0.9, holdW: 30 }}
        p2={{ mouth: "smile", brow: 0.8, lookX: -0.4, tilt: 5, hands: "hold", handsUp: 0.9, holdW: 30 }}
        held1={<Khajoor x={0} y={-10} s={0.7} rot={90} split={0.6} seed={false} />}
        held2={<Khajoor x={0} y={-10} s={0.7} rot={90} split={0.6} />}
        fg={<LightLeak k={0.25} t={t} w={VW} h={VH} />}
      />
    </MatchIn>
  );
};

// ------------------------------------------------------------------ scene 7: the wide doorway, pull out (Aisha (RA) tells: not shown)
const Scene7: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const l = f - S7;
  const k = kf(l, [[0, 0], [110, 1]], ease);
  const a = WIDE.anchors.step;
  return (
    <Shot plate="wide" cam={pcam(mix(900, 700, k), mix(1500, 1300, k), mix(2.0, 1.15, k))} fg={<><DuskGrade /><Birds t={t} x={100 + l * 5} y={300} n={5} /><LightRays x={0} y={-200} t={t} o={0.12} /></>}>
      <Person a={a} dx={-0.1} metres={1.58} look={MAA} p={pose(f, { kneel: 1, armF: [40, 60], armB: [-30, 60], headTilt: 6, mouth: "smile", brow: 0.4, look: 0.6 }, 15)} />
      <Person a={a} dx={-0.6} metres={1.0} look={B1} p={pose(f, { armF: [60, 30], headTilt: -6, mouth: "smile", brow: 0.6, look: 0.5 }, 16)} />
      <Person a={a} dx={0.45} metres={0.9} look={B2} flip p={pose(f, { armF: [60, 30], headTilt: -8, mouth: "smile", brow: 0.6, look: 0.5 }, 17)} />
    </Shot>
  );
};

// ------------------------------------------------------------------ scene 8: the lane into the sun (his ﷺ words, narration only)
const Scene8: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const l = f - S8;
  const k = kf(l, [[0, 0], [210, 1]], lin);
  const near = END_P.anchors.lane_near;
  const far = END_P.anchors.lane_mid;
  const at = { x: mix(near.x + 120, far.x + 40, k), y: mix(near.y - 40, far.y, k), pxPerM: mix(near.pxPerM * 0.8, far.pxPerM, k) };
  const step = l / 5;
  return (
    <Shot plate="end" cam={pcam(mix(640, 660, k), mix(1500, 1420, k), mix(1.2, 1.35, k))} fg={
      <>
        <LightRays x={300} y={400} t={t} o={0.22} />
        <LightLeak k={0.35 + 0.15 * k} t={t} w={VW} h={VH} />
        <DustMotes t={t} x={0} y={600} w={VW} h={1100} n={20} o={0.55} />
        <DuskGrade />
      </>
    }>
      {/* walking away from us (backs), holding hands */}
      <Person a={at} dx={-0.38} metres={1.0} look={B1} flip back p={pose(f, { walk: 1, step: step + 1, armB: [30, 10] }, 18)} />
      <Person a={at} metres={1.58} look={MAA} flip back p={pose(f, { walk: 1, step, armF: [24, 10], armB: [24, 10] }, 19)} />
      <Person a={at} dx={0.34} metres={0.9} look={B2} flip back p={pose(f, { walk: 1, step: step + 2, armF: [30, 10] }, 20)} />
    </Shot>
  );
};

// ------------------------------------------------------------------ scene 9: her face in warm light, the question, end card
const Scene9: React.FC<{ f: number }> = ({ f }) => {
  const t = f / 30;
  const l = f - S9;
  return (
    <Close
      f={f}
      a={S9}
      b={END}
      look={MAA}
      p={fp(f, { brow: 0.4, mouth: "smile", lookY: kf(l, [[0, 0.3], [40, 0]]), tilt: 2, turn: kf(l, [[0, -0.3], [60, 0]]) }, 21)}
      push={[1.7, 1.85]}
      y={1600}
      fg={
        <>
          <rect x={0} y={0} width={VW} height={760} fill="#3a1a0a" opacity={kf(l, [[40, 0], [80, 0.35]])} />
          <LightLeak k={0.35} t={t} w={VW} h={VH} />
          <DustMotes t={t} x={0} y={300} w={VW} h={1300} n={16} o={0.45} />
        </>
      }
    />
  );
};

// ------------------------------------------------------------------ sound (nominal frames)
type Cue = FilmVisuals["sfx"][number];
const s = (file: string, at: number, volume = 0.8, until?: number): Cue => ({ file: `sfx/${file}`, at, volume, until });
const steps = (a: number, n: number, gap = 14, v = 0.25) => Array.from({ length: n }, (_, i) => s("step-sand.wav", a + i * gap, v));
const SFX: FilmVisuals["sfx"] = [
  s("shimmer.wav", S1 + 4, 0.3),
  s("birds.wav", S1 + 45, 0.2, S1 + 90),
  ...steps(S1 + 48, 3),
  s("heartbeat-slow.wav", S1 + 92, 0.3, S2),
  ...steps(S2 + 2, 2),
  s("cloth.wav", S2 + 28, 0.35),
  s("breeze.wav", S2 + 80, 0.25, S3),
  s("chime.wav", S3 + 6, 0.25),
  s("cloth.wav", S3 + 30, 0.35),
  s("whoosh.wav", S3 + 52, 0.3),
  s("cloth.wav", S4 + 10, 0.35),
  s("cloth.wav", S4 + 50, 0.35),
  s("birds.wav", S4 + 90, 0.15, S5),
  s("heartbeat-slow.wav", S5 + 20, 0.4, S5 + 100),
  s("pad.wav", S5 + 10, 0.25, S5 + 100),
  s("impact.wav", S5 + 100, 0.2),
  s("slowmo.wav", S6 + 8, 0.35, S6 + 60),
  s("cloth.wav", S6 + 24, 0.4),
  s("whoosh.wav", S6 + 62, 0.3),
  s("chime.wav", S6 + 80, 0.3),
  s("birds.wav", S7, 0.25, S8),
  s("breeze.wav", S7 + 10, 0.2, S8),
  ...steps(S8 + 4, 8, 22, 0.18),
  s("shimmer.wav", S8 + 120, 0.35),
  s("pad.wav", S8 + 30, 0.25, S9),
  s("chime.wav", S9 + 50, 0.35),
];

// ------------------------------------------------------------------ overlays: hook, countdown badge, end card
const fade = (f: number, a: number, b: number, c: number, d: number) => interpolate(f, [a, b, c, d], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
const up = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
const COUNT: [number, string][] = [
  [S3 + 60, "3"],
  [S4 + 30, "2"],
  [S4 + 70, "1"],
  [S6 + 30, "½ + ½"],
  [S6 + 90, "0"],
];
const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const big = { fontFamily: "'DejaVu Sans', Inter, sans-serif", fontWeight: 900, WebkitTextStroke: "10px #3a1a0a", paintOrder: "stroke fill", textAlign: "center" as const };
  const hook = fade(f, S1 + 8, S1 + 14, S1 + 80, S1 + 88);
  const pop = interpolate(f, [S1 + 8, S1 + 16], [0.6, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeBack });
  const cur = [...COUNT].reverse().find(([a]) => f >= a);
  const badge = fade(f, S3 + 60, S3 + 66, S7 - 6, S7);
  const bpop = cur ? interpolate(f, [cur[0], cur[0] + 6], [1.4, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: easeBack }) : 1;
  const end1 = up(f, S9 + 60, S9 + 72);
  const end2 = up(f, S9 + 78, S9 + 88);
  return (
    <>
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 230, opacity: hook }}>
        <div style={{ ...big, fontSize: 96, color: "#fff4e0", transform: `scale(${pop}) rotate(-3deg)`, lineHeight: 1.1, padding: "0 40px" }}>{tr(lang, { ur: "AAKHRI KHAJOOR KIS KI?", en: "WHO GETS THE LAST DATE?" })}</div>
      </AbsoluteFill>
      {cur && (
        <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "flex-end", padding: "170px 60px 0 0", opacity: badge }}>
          <div style={{ fontFamily: "'DejaVu Sans', sans-serif", fontWeight: 900, fontSize: cur[1].length > 1 ? 54 : 84, color: "#fff4e0", background: "rgba(90,30,10,0.78)", border: "5px solid #f08a2a", borderRadius: 999, minWidth: 150, height: 150, display: "flex", alignItems: "center", justifyContent: "center", padding: "0 20px", transform: `scale(${bpop})` }}>
            🌴 {cur[1]}
          </div>
        </AbsoluteFill>
      )}
      <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 230 }}>
        <div style={{ ...big, fontSize: 92, color: "#fff4e0", opacity: end1, lineHeight: 1.15, padding: "0 60px", transform: `scale(${0.9 + 0.1 * end1})` }}>
          {tr(lang, { ur: "Maa Ka Hissa… Sirf Mohabbat", en: "A Mother's Share… Only Love" })}
        </div>
        <div style={{ fontFamily: "'DejaVu Sans', sans-serif", fontWeight: 700, fontSize: 38, color: "#ffe2c8", opacity: end2, marginTop: 26, textShadow: "0 2px 8px #000" }}>Sahih Muslim 2630</div>
      </AbsoluteFill>
    </>
  );
};

export const ekKhajoorDoBetiyanVisuals: FilmVisuals = {
  scenes: {
    "s1-hook": { nominal: [S1, S2], render: (f) => <Scene1 f={f} /> },
    "s2-darwaza": { nominal: [S2, S3], render: (f) => <Scene2 f={f} /> },
    "s3-teen": { nominal: [S3, S4], render: (f) => <Scene3 f={f} /> },
    "s4-baant": { nominal: [S4, S5], render: (f) => <Scene4 f={f} /> },
    "s5-aakhri": { nominal: [S5, S6], render: (f, ctx) => <Scene5 f={f} ctx={ctx} />, beats: [null, S5 + 100] },
    "s6-do-tukde": { nominal: [S6, S7], render: (f) => <Scene6 f={f} /> },
    "s7-bataya": { nominal: [S7, S8], render: (f) => <Scene7 f={f} /> },
    "s8-jannat": { nominal: [S8, S9], render: (f) => <Scene8 f={f} /> },
    "s9-end": { nominal: [S9, END], render: (f) => <Scene9 f={f} /> },
  },
  ambience: { file: "sfx/breeze.wav", volume: 0.1 },
  sfx: SFX,
  overlay: (f, lang) => <Overlay f={f} lang={lang} />,
};

