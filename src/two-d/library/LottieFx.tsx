// A Lottie effect (public/lottie/*.json, fetched with `npm run lottie`) placed in screen space, driven by OUR frame:
// `frame` is the effect's own local frame on the nominal timeline (0 = start), so it lands exactly on a beat.
// Lottie renders HTML, so use it in HTML layers (hybrid 3D films, overlays), not inside an <svg>.
import React from "react";
import { Freeze } from "remotion";
import { Lottie, type LottieAnimationData } from "@remotion/lottie";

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
  if (frame < 0 || opacity <= 0.001) return null;
  const hh = h ?? w;
  return (
    <div style={{ position: "absolute", left: x - w / 2, top: y - hh / 2, width: w, height: hh, opacity, mixBlendMode: blend, transform: `rotate(${rot}deg) scaleX(${flip ? -1 : 1})`, pointerEvents: "none" }}>
      <Freeze frame={Math.round(frame * speed)}>
        <Lottie animationData={data} loop={loop} style={{ width: "100%", height: "100%" }} />
      </Freeze>
    </div>
  );
};
