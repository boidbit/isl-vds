// Animated Blender world + 2D characters (skill blender-world). The world is rendered frame by frame in Blender
// (blender/anim/<film>.py, workflow blender-anim.yml) on the film's NOMINAL timeline; render-film.yml unpacks the
// frames into public/anim/<film>/fNNNN.jpg. Blender also writes public/anim/<film>/anchors.json: for every frame
// the screen position (1080x1920), px per metre and depth of each puppet spot, so our 2D puppets stay glued to the
// 3D ground while the camera flies. Characters keep their own neutral colours (no grade on faces: owner rule).
// First used by the style sample (src/two-d/samples/SampleHook2D.tsx).

import React from "react";
import { Img, staticFile } from "remotion";
import { Musafir, type Look, type MusafirPose } from "../Musafir";
import { ContactShadow, puppetScale, type PlateAnchor } from "./Plate";

/** [x, y, px per metre, depth] in output pixels (1080x1920). */
export type WorldPt = [number, number, number, number];
export type WorldAnchors = { frames: Record<string, { cam: string; pts: Record<string, WorldPt> }> };

/** Blender frame for a nominal frame (Blender frames start at 1). */
export const worldFrame = (f: number, total: number) => Math.max(1, Math.min(total, Math.round(f) + 1));

/** The 3D world picture for this frame. */
export const WorldFrame: React.FC<{ film: string; f: number; total: number }> = ({ film, f, total }) => (
  <Img src={staticFile(`anim/${film}/f${String(worldFrame(f, total)).padStart(4, "0")}.jpg`)} style={{ position: "absolute", inset: 0, width: 1080, height: 1920 }} />
);

/** Puppet spots of this frame (missing = behind the camera / off this shot). */
export const worldPts = (a: WorldAnchors, f: number, total: number) => a.frames[String(worldFrame(f, total))]?.pts ?? {};
export const asAnchor = (p: WorldPt): PlateAnchor => ({ x: p[0], y: p[1], pxPerM: p[2] });

/** A side-view puppet standing on a world spot (metres tall), with a contact shadow on the 3D ground. */
export const WorldPerson: React.FC<{ pt?: WorldPt; metres?: number; look: Partial<Look>; p: MusafirPose; flip?: boolean; back?: boolean; holdF?: React.ReactNode; holdB?: React.ReactNode; dx?: number }> = ({
  pt,
  metres = 1.72,
  look,
  p,
  flip,
  back,
  holdF,
  holdB,
  dx = 0,
}) => {
  if (!pt) return null;
  const a = { x: pt[0] + dx * pt[2], y: pt[1], pxPerM: pt[2] };
  const s = puppetScale(a, metres);
  return (
    <g>
      <ContactShadow x={a.x} y={a.y} w={150 * s} o={0.45} />
      <Musafir x={a.x} y={a.y} scale={s} flip={flip} back={back} look={look} pose={p} light="l" noShadow holdF={holdF} holdB={holdB} />
    </g>
  );
};

/** Sort helper: draw far spots first (larger depth = farther). */
export const byDepth = <T extends { pt?: WorldPt }>(xs: T[]) => [...xs].filter((x) => x.pt).sort((a, b) => b.pt![3] - a.pt![3]);
