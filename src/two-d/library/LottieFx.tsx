// A Lottie effect (public/lottie/*.json, fetched with `npm run lottie`) placed in screen space, driven by OUR frame:
// `frame` is the effect's own local frame on the nominal timeline (0 = start), so it lands exactly on a beat.
// Lottie renders HTML, so use it in HTML layers (hybrid 3D films, overlays), not inside an <svg>.
import React from "react";
import { Freeze } from "remotion";
import type { LottieAnimationData } from "@remotion/lottie";

// lottie-web touches `document` when it is loaded: load it only in the browser, so Node scripts (validate, tests)
// can import the films.
const Lottie: typeof import("@remotion/lottie").Lottie | null =
  typeof document === "undefined" ? null : (require("@remotion/lottie") as typeof import("@remotion/lottie")).Lottie;

export const LottieFx: React.FC<{
  data: LottieAnimationData;
  frame: number; // local frame of the effect (30 fps nominal units); < 0 = not started (hidden)
  x: number; // centre, screen px
  y: number;
  w: number; // box size, screen px
  h?: number;
  rot?: number;
  opacity?: number;
  loop?: boolean;
  speed?: number;
  flip?: boolean;
  blend?: React.CSSProperties["mixBlendMode"];
}> = ({ data, frame, x, y, w, h, rot = 0, opacity = 1, loop = false, speed = 1, flip, blend }) => {
  if (!Lottie || frame < 0 || opacity <= 0.001) return null;
  // Lottie frames play 1:1 on our frames (a 60 fps file at speed 2 plays in real time); we loop/clamp ourselves
  const d = data as unknown as { ip?: number; op: number };
  const total = Math.max(1, Math.floor(d.op - (d.ip ?? 0)));
  const raw = Math.round(frame * speed);
  if (!loop && raw >= total) return null; // a one-shot effect is gone after its last frame
  const lf = loop ? raw % total : raw;
  const hh = h ?? w;
  return (
    <div style={{ position: "absolute", left: x - w / 2, top: y - hh / 2, width: w, height: hh, opacity, mixBlendMode: blend, transform: `rotate(${rot}deg) scaleX(${flip ? -1 : 1})`, pointerEvents: "none" }}>
      <Freeze frame={lf}>
        <Lottie animationData={data} style={{ width: "100%", height: "100%" }} />
      </Freeze>
    </div>
  );
};
