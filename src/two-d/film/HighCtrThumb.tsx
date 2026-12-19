// High-CTR cover (owner, 2026-12-14: "aese high CTR banao", examples in docs/thumb-examples/): two moments split
// top/bottom (the problem in cold colours, the answer in warm gold) with a glowing seam, a 3-7 word question in huge
// gold-yellow letters with a thick dark outline + glow in the MIDDLE band, a small red label box on top and a gold
// ribbon with the reference. All key text sits inside the middle 3:4 band (y 240..1680 of 1920): the Instagram grid
// crops 9:16 covers to 3:4. `top` / `bottom` are full 1080x1920 pictures (the film's own frames), shifted up by
// `topShift` / `bottomShift` px inside their half. First used by main-bimaar-tha (skill new-film 3c).
import React from "react";
import { AbsoluteFill } from "remotion";

const FONT = "'DejaVu Sans', Inter, sans-serif";

export const HighCtrThumb: React.FC<{
  top: React.ReactNode;
  bottom: React.ReactNode;
  topShift?: number;
  bottomShift?: number;
  label: string;
  lines: string[];
  ribbon: string;
  split?: number;
  /** average letter width in em; wide capitals (W, D, O, M) need ~0.74 */
  charW?: number;
  /** fill colour per line (default gold-yellow); "#ffffff" gets a red glow, like the owner's examples (white 2nd line) */
  colors?: string[];
}> = ({ top, bottom, topShift = 0, bottomShift = 0, label, lines, ribbon, split = 960, charW = 0.64, colors }) => {
  const raw = lines.map((l) => Math.min(176, Math.floor(990 / (l.length * charW))));
  const oneSentence = !!colors && colors.length > 1 && colors.every((c) => c === colors[0]); // one sentence: same colour, same size
  const sizes = oneSentence ? raw.map(() => Math.min(...raw)) : raw;
  const labelSize = Math.max(64, Math.min(104, Math.floor(900 / (label.length * 0.66)))); // owner 2026-12-19: the red label read too small
  const block = sizes.reduce((a, s) => a + s * 1.02, 0);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: split, overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 0, top: topShift, width: 1080, height: 1920 }}>{top}</div>
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(20,40,110,0.28), rgba(20,40,110,0) 45%, rgba(0,0,10,0.55))" }} />
      </div>
      <div style={{ position: "absolute", left: 0, top: split, width: 1080, height: 1920 - split, overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 0, top: bottomShift, width: 1080, height: 1920 }}>{bottom}</div>
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(0deg, rgba(120,60,0,0.25), rgba(120,60,0,0) 50%, rgba(10,6,0,0.55))" }} />
      </div>
      {/* the glowing seam between the two moments */}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: split - 5,
          height: 10,
          background: "linear-gradient(90deg, rgba(255,210,90,0), #ffd25a 18%, #fff4c8 50%, #ffd25a 82%, rgba(255,210,90,0))",
          boxShadow: "0 0 46px 14px rgba(255,196,70,0.55)",
        }}
      />
      {/* red label */}
      <div style={{ position: "absolute", top: 258, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <div
          style={{
            background: "#e0241c",
            color: "#ffffff",
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: labelSize,
            padding: "8px 34px",
            borderRadius: 12,
            border: "5px solid #0c0608",
            boxShadow: "0 10px 24px rgba(0,0,0,0.6)",
            letterSpacing: 1,
            transform: "rotate(-2deg)",
          }}
        >
          {label}
        </div>
      </div>
      {/* the question, centred on the seam */}
      <div style={{ position: "absolute", left: 0, right: 0, top: split - block / 2, display: "flex", flexDirection: "column", alignItems: "center" }}>
        {lines.map((l, i) => (
          <div
            key={i}
            style={{
              fontFamily: FONT,
              fontWeight: 900,
              fontSize: sizes[i],
              lineHeight: 1.02,
              color: colors?.[i] ?? "#ffd83a",
              textAlign: "center",
              whiteSpace: "nowrap",
              letterSpacing: -2,
              WebkitTextStroke: `${Math.round(sizes[i] / 7)}px #0c0608`,
              paintOrder: "stroke fill",
              textShadow: (colors?.[i] ?? "").toLowerCase() === "#ffffff" ? "0 0 34px rgba(255,50,30,0.9), 0 12px 26px rgba(0,0,0,0.8)" : "0 0 34px rgba(255,190,50,0.75), 0 12px 26px rgba(0,0,0,0.8)",
            }}
          >
            {l}
          </div>
        ))}
      </div>
      {/* gold ribbon with the reference */}
      <div style={{ position: "absolute", top: 1548, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <div
          style={{
            background: "linear-gradient(180deg, #ffe58a, #e0a52a 55%, #b8801a)",
            color: "#2a1606",
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: 54,
            padding: "12px 70px",
            clipPath: "polygon(0 0, 100% 0, 94% 50%, 100% 100%, 0 100%, 6% 50%)",
            boxShadow: "0 8px 20px rgba(0,0,0,0.5)",
          }}
        >
          {ribbon}
        </div>
      </div>
    </AbsoluteFill>
  );
};
