import React, { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, interpolate } from "remotion";
import { drawFrame } from "../../../samples/charwaha-motion/animation.js";
import { tr, type FilmVisuals, type SceneVisual } from "../film/types";
import type { Lang } from "../film/schema";
import { easeBack, VH, VW } from "../kit";

const CodedPicture: React.FC<{ frame: number }> = ({ frame }) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (context) drawFrame(context, frame);
  }, [frame]);
  return <foreignObject width={VW} height={VH}><canvas ref={canvas} width={VW} height={VH} /></foreignObject>;
};

function shot(start: number, from: number, to: number): SceneVisual {
  const end = start + 180;
  return {
    nominal: [start, end],
    render: (frame) => <CodedPicture frame={interpolate(frame, [start, end], [from, to])} />,
  };
}

const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const end = f >= 810;
  const pop = end ? interpolate(f, [810, 830], [0.75, 1], { easing: easeBack, extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 210 }}>
      {f < 180 && (
        <div style={{ fontFamily: "Inter, DejaVu Sans, sans-serif", fontWeight: 900, fontSize: 82, color: "#ffd34d", WebkitTextStroke: "10px #1d120a", paintOrder: "stroke fill", textAlign: "center", transform: `scale(${pop})`, padding: "0 50px", maxWidth: 930 }}>
          {tr(lang, { ur: "UNCHI IMARATON KI DAUD", en: "THE RACE FOR HEIGHT" })}
        </div>
      )}
      {end && (
        <div style={{ marginTop: 260, textAlign: "center", transform: `scale(${pop})`, fontFamily: "Inter, DejaVu Sans, sans-serif", fontWeight: 900 }}>
          <div style={{ fontSize: 76, color: "#fff2c4", WebkitTextStroke: "10px #1d120a", paintOrder: "stroke fill", lineHeight: 1.05, maxWidth: 920, margin: "0 auto" }}>
            {tr(lang, { ur: "Bulandi imaarat ki ho, ya imaan ki?", en: "Height of buildings, or faith?" })}
          </div>
          <div style={{ marginTop: 28, fontSize: 34, color: "#ffffff", textShadow: "0 4px 10px #000" }}>Sahih Muslim 1a</div>
        </div>
      )}
    </AbsoluteFill>
  );
};

export const charwahaAurImanVisuals: FilmVisuals = {
  scenes: {
    "s1-hook": shot(0, 0, 144),
    "s2-desert": shot(180, 144, 221),
    "s3-reflection": shot(360, 221, 287),
    "s4-conclusion": shot(540, 54, 141),
    "s5-end": shot(720, 192, 287),
  },
  ambience: { file: "sfx/desert-wind.mp3", volume: 0.08 },
  sfx: [
    { file: "sfx/riser.wav", at: 145, volume: 0.18 },
    { file: "sfx/whoosh.wav", at: 178, volume: 0.25 },
    { file: "sfx/chime.wav", at: 810, volume: 0.25 },
  ],
  overlay: (frame, lang) => <Overlay f={frame} lang={lang} />,
};
