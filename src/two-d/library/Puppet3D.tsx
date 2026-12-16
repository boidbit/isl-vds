// Cut-out people in a hybrid-3D film (three.js world + 2D puppets), drawn in the right view every frame:
// front when he walks towards the camera, back when he walks away, side when he crosses, top when the camera is
// high above (MusafirViews.tsx). The hero keeps his look in every view and never shrinks below `heroMinPx`.
// Usage (inside the film's SVG layer, after the 3D canvas):
//   <Puppets3D shot={shot} actors={[{ key: "hero", at, face, h: 1.8, look: HERO, pose, hero: true }]} />

import React from "react";
import { project, shotCamera, type Shot, type V3 } from "../../three-d/library/World3D";
import { VH, VW } from "../kit";
import type { Look, MusafirPose } from "../Musafir";
import { MusafirAny, viewFor, type ViewInfo } from "../MusafirViews";

export type Puppet3DActor = {
  key: string;
  /** feet, world metres */
  at: V3;
  /** the way he faces (horizontal; y ignored) */
  face: V3;
  /** height in metres */
  h: number;
  look: Partial<Look>;
  pose: Partial<MusafirPose>;
  hero?: boolean;
  light?: "l" | "r";
  holdF?: React.ReactNode;
  holdB?: React.ReactNode;
  /** force a view (e.g. "side" for a profile shot); default = picked from the camera */
  view?: ViewInfo["view"];
};

export type PlacedPuppet = { a: Puppet3DActor; x: number; y: number; s: number; dist: number; v: ViewInfo; topDx: number; topDy: number; sTop: number };

/** Projection + view for every actor, far to near (draw in this order). */
export const placePuppets = (shot: Shot, actors: Puppet3DActor[], heroMinPx = 230, w = VW, h = VH): PlacedPuppet[] => {
  const cam = shotCamera(shot, w, h);
  const out: PlacedPuppet[] = [];
  for (const a of actors) {
    const p = project(cam, a.at, w, h);
    if (!p.inFront || p.dist < 0.6 || p.x < -900 || p.x > w + 900) continue;
    const fl = Math.hypot(a.face[0], a.face[2]) || 1;
    const fx = (a.face[0] / fl) * 0.5;
    const fz = (a.face[2] / fl) * 0.5;
    const q = project(cam, [a.at[0] + fx, a.at[1], a.at[2] + fz], w, h);
    const sh: V3 = [a.at[0], a.at[1] + a.h * 0.75, a.at[2]];
    const ps = project(cam, sh, w, h);
    const pq = project(cam, [sh[0] + fx, sh[1], sh[2] + fz], w, h);
    const topAngle = (Math.atan2(pq.y - ps.y, pq.x - ps.x) * 180) / Math.PI;
    let v = viewFor(shot.pos, a.at, a.face, q.x - p.x, topAngle);
    if (a.view) v = { ...v, view: a.view, next: a.view, mixK: 0, topMix: a.view === "top" ? 1 : 0 };
    let s = p.pxPerM * a.h;
    let sTop = ps.pxPerM * a.h;
    if (a.hero && heroMinPx > 0) {
      // a gentle cheat: the hero never becomes a speck (far wide / top shots)
      const up = Math.max(1, heroMinPx / Math.max(s, 1));
      s *= up;
      sTop *= up;
    }
    // a body that stands outside the frame is not drawn at all: otherwise only its hand or sleeve pokes in at the edge,
    // a floating hand (owner 2026-12-16 hands gate; khaali-ghar-ka-chor 33 s)
    if (v.topMix < 0.5 && (p.x < -0.2 * s || p.x > w + 0.2 * s)) continue;
    out.push({ a, x: p.x, y: p.y, s, dist: p.dist, v, topDx: ps.x - p.x, topDy: ps.y - p.y, sTop });
  }
  return out.sort((m, n) => n.dist - m.dist);
};

export const Puppets3D: React.FC<{ shot: Shot; actors: Puppet3DActor[]; heroMinPx?: number; filter?: (p: PlacedPuppet) => string | undefined; noShadow?: boolean; w?: number; h?: number }> = ({
  shot,
  actors,
  heroMinPx,
  filter,
  noShadow = true,
  w,
  h,
}) => (
  <>
    {placePuppets(shot, actors, heroMinPx, w, h).map((m) => (
      <g key={m.a.key} transform={`translate(${m.x} ${m.y})`} style={filter ? { filter: filter(m) } : undefined}>
        <MusafirAny s={m.s} v={m.v} look={m.a.look} pose={m.a.pose} light={m.a.light} noShadow={noShadow} holdF={m.a.holdF} holdB={m.a.holdB} topDx={m.topDx} topDy={m.topDy} sTop={m.sTop} />
      </g>
    ))}
  </>
);
