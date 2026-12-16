// Hands check sheet (owner 2026-12-16): the thief's look in every view and the arm poses the films use, drawn large,
// so the hands (wrist, fingers, thumb, fist knuckles) can be checked at full size. preview.yml renders it with the
// covers of khaali-ghar-ka-chor because its id starts with "thumb-khaali-ghar-ka-chor".
import React from "react";
import { AbsoluteFill } from "remotion";
import { MusafirAny, SIDE_VIEW, type PuppetView } from "./MusafirViews";
import { poolLook } from "./library/LookPool";

const LOOK = { ...poolLook("naujawan", 8701, 1), tall: 1 };
type Case = { label: string; view: PuppetView; pose: Record<string, unknown>; turn?: number };
const CASES: Case[] = [
  { label: "front, hands down", view: "front", pose: { armF: [14, 8], armB: [12, 10] } },
  { label: "front, fists down", view: "front", pose: { armF: [14, 8], armB: [12, 10], grip: true } },
  { label: "front, kneel, on knees", view: "front", pose: { kneel: 1, lean: 22, armF: [14, 8], armB: [12, 10] } },
  { label: "front, offer / reach", view: "front", pose: { armF: [70, -10], armB: [20, 30] } },
  { label: "front, fist to camera", view: "front", pose: { armF: [52, 40], armB: [40, 46], grip: true } },
  { label: "front, hands up (shock)", view: "front", pose: { armF: [150, 20], armB: [140, 26] } },
  { label: "back, hands down", view: "back", pose: { armF: [14, 8], armB: [12, 10] } },
  { label: "back, namaz folded", view: "back", pose: { armF: [30, 50], armB: [28, 52] } },
  { label: "side, hands down", view: "side", pose: { armF: [14, 8], armB: [12, 10] } },
  { label: "side, reach (matka)", view: "side", pose: { armF: [80, 10], armB: [70, 14] } },
  { label: "side, fist", view: "side", pose: { armF: [40, 50], armB: [30, 40], grip: true } },
  { label: "side, kneel wudu", view: "side", pose: { kneel: 1, lean: 22, armF: [100, 34], armB: [94, 36] } },
];

export const HandsTest: React.FC = () => {
  const cw = 360;
  const ch = 480;
  return (
    <AbsoluteFill style={{ background: "#c9d2cd" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        {CASES.map((c, i) => {
          const x = (i % 3) * cw;
          const y = Math.floor(i / 3) * ch;
          const v = { ...SIDE_VIEW, view: c.view, next: c.view, turn: c.turn ?? 0 };
          return (
            <g key={i}>
              <rect x={x + 4} y={y + 4} width={cw - 8} height={ch - 8} fill="#dfe6e2" stroke="#7a8580" strokeWidth={2} rx={10} />
              <text x={x + 16} y={y + 34} fontSize={24} fontFamily="sans-serif" fill="#222">{c.label}</text>
              <g transform={`translate(${x + cw / 2} ${y + ch - 24})`}>
                <MusafirAny s={410} v={v} look={LOOK} pose={c.pose} swing={false} noShadow />
              </g>
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};
