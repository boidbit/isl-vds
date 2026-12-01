// Blender background plates (library). First used by "ek-khajoor-do-betiyan".
// A plate is a still rendered in Blender (blender/plates/*.py) at 1.25x the video (1350x2400) with a JSON of
// screen anchors (plate px) and pixels-per-metre, so 2D puppets can stand on the step / in the lane at the right
// size. Draw the plate and the puppets inside the same camera group: camera moves (push, pan, tilt) then move both.
// The render waits until the image is decoded (delayRender), so no frame shows an empty background.

import React, { useEffect, useState } from "react";
import { continueRender, delayRender, staticFile } from "remotion";
import { LINE, OUT } from "../kit";

const loaded = new Map<string, Promise<void>>();
const preload = (url: string) => {
  let p = loaded.get(url);
  if (!p) {
    p = new Promise<void>((resolve) => {
      const img = new Image();
      img.onload = () => (img.decode ? img.decode().then(() => resolve(), () => resolve()) : resolve());
      img.onerror = () => resolve();
      img.src = url;
    });
    loaded.set(url, p);
  }
  return p;
};

/** The plate image at (0,0)..(w,h) in plate px. `src` is a path under public/ (e.g. "plates/<film>/door.jpg"). */
export const PlateImage: React.FC<{ src: string; w: number; h: number; blur?: number; opacity?: number }> = ({ src, w, h, blur = 0, opacity = 1 }) => {
  const url = staticFile(src);
  const [handle] = useState(() => delayRender(`plate ${src}`));
  useEffect(() => {
    preload(url).then(() => continueRender(handle));
  }, [url, handle]);
  return <image href={url} x={0} y={0} width={w} height={h} preserveAspectRatio="none" opacity={opacity} filter={blur >= 0.5 ? `url(#blur${Math.min(10, Math.round(blur))})` : undefined} />;
};

export type PlateAnchor = { x: number; y: number; pxPerM: number };
export type PlateMeta = { shot: string; w: number; h: number; anchors: Record<string, PlateAnchor> };

/** Puppet scale so a person of `metres` stands at that anchor (our Musafir puppet is ~355 px tall at scale 1). */
export const puppetScale = (a: PlateAnchor, metres = 1.6) => (a.pxPerM * metres) / 355;

/** Soft contact shadow under a puppet standing in a plate (plates have real light; puppets need to touch the ground). */
export const ContactShadow: React.FC<{ x: number; y: number; w: number; o?: number }> = ({ x, y, w, o = 0.35 }) => (
  <ellipse cx={x} cy={y + 2} rx={w / 2} ry={w * 0.09} fill="#2a1408" opacity={o} />
);

// ------------------------------------------------------------------ khajoor (date fruit)
/** One date: glossy, wrinkled skin. split 0..1 breaks it into two halves (amber flesh, seed) that move apart. */
export const Khajoor: React.FC<{ x: number; y: number; s?: number; rot?: number; split?: number; seed?: boolean; shine?: number }> = ({ x, y, s = 1, rot = 0, split = 0, seed = true, shine = 1 }) => {
  const skin = (
    <g>
      <path d="M -18 -40 Q -26 -10 -20 22 Q -14 44 0 46 Q 14 44 20 22 Q 26 -10 18 -40 Q 8 -50 0 -50 Q -8 -50 -18 -40 Z" fill="#7a2c12" stroke={OUT} strokeWidth={LINE} strokeLinejoin="round" />
      <path d="M -10 -36 Q -16 -6 -12 26" fill="none" stroke="#a8461e" strokeWidth={5} strokeLinecap="round" />
      <path d="M 6 -30 Q 10 -4 4 30 M 12 -14 Q 14 4 10 18" fill="none" stroke="#5a1e0a" strokeWidth={2.5} strokeLinecap="round" />
      <ellipse cx={-8} cy={-22} rx={4} ry={10} fill="#ffd9b0" opacity={0.55 * shine} />
      <path d="M -6 -50 Q 0 -58 6 -50" fill="#c9a060" stroke={OUT} strokeWidth={2.5} />
    </g>
  );
  if (split <= 0.01) return <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>{skin}</g>;
  const half = (side: 1 | -1) => (
    <g transform={`translate(${side * 26 * split} ${-6 * split}) rotate(${side * 18 * split})`}>
      <clipPath id={`kh${side}`}>
        <rect x={side < 0 ? -40 : 0} y={-70} width={40} height={140} />
      </clipPath>
      <g clipPath={`url(#kh${side})`}>{skin}</g>
      {/* broken face: amber flesh + the seed in one half */}
      <path d={`M 0 -46 Q ${side * 9} 0 0 44`} fill="#c97a3a" stroke={OUT} strokeWidth={2.5} />
      <path d={`M 0 -40 Q ${side * 5} 0 0 38`} fill="none" stroke="#e8a860" strokeWidth={4} />
      {seed && side > 0 && <ellipse cx={3} cy={0} rx={4} ry={26} fill="#d8c09a" stroke={OUT} strokeWidth={2} />}
    </g>
  );
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      {half(-1)}
      {half(1)}
    </g>
  );
};

/** Small clay plate with up to three dates (n). */
export const KhajoorPlate: React.FC<{ x: number; y: number; s?: number; n?: number; t?: number }> = ({ x, y, s = 1, n = 3, t = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={0} cy={10} rx={130} ry={34} fill="#2a1408" opacity={0.25} />
    <ellipse cx={0} cy={0} rx={120} ry={34} fill="#b86a3e" stroke={OUT} strokeWidth={LINE} />
    <ellipse cx={0} cy={-4} rx={96} ry={24} fill="#d48a58" />
    <path d="M -90 -6 Q 0 14 90 -6" fill="none" stroke="#a85a30" strokeWidth={4} />
    {[-46, 0, 46].slice(0, n).map((dx, i) => (
      <Khajoor key={i} x={dx} y={-26 + (i === 1 ? -6 : 0)} s={0.62} rot={80 + i * 14} shine={0.7 + 0.3 * Math.sin(t * 3 + i)} />
    ))}
  </g>
);
