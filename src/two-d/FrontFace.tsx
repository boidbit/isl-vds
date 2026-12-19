// Front view of the Musafir puppet, chest up: face to camera for emotional close-ups (eye contact).
// Same LOOKS as the side puppet (colours, headwear, beard, vest, shoulder cloth, shawl, face/nose/eyes/age variety).
// Local coordinates: (0, 0) = mid chest; the head centre sits at about (0, -330). The body continues far below
// (to y = +900) so a close-up never shows a cut-off bust: place it so the frame bottom crosses the body.
// Arms hang at the sides and come up for dua / holding a letter / holding a prop with closed fists.
// Built for "samundar-mein-1000-dinar"; reusable for every film.

import React from "react";
import { LINE, OUT } from "./kit";
import { Hand } from "./Hand";
import type { Look, Mouth } from "./Musafir";

const st = {
  stroke: OUT,
  strokeWidth: LINE + 1,
  strokeLinejoin: "round" as const,
  strokeLinecap: "round" as const,
};

const DEF = {
  skin: "#e2a774",
  skinShade: "#c98c5c",
  robe: "#f4ead6",
  robeShade: "#dccbaa",
  sash: "#b5643c",
  turban: "#ffffff",
  turbanShade: "#e2ddd2",
  beard: "#4a3426",
  headwear: "turban" as Look["headwear"],
  beardLength: 1,
};

export type FrontPose = {
  eyeOpen: number; // 0..1 (blink)
  lookX: number; // -1..1 pupils left/right (0 = into the lens)
  lookY: number; // -1..1 pupils up/down
  brow: number; // -1 worried .. 0 .. +1 raised
  wide: number; // 0..1 eyes wide open in wonder/shock
  mouth: Mouth | "laugh"; // laugh = wide open mouth with teeth + tongue (cover shots: set talk 0)
  talk: number; // 0..1 lip-flap
  tilt: number; // degrees head tilt
  turn: number; // -1..1 small head turn (features shift, 3/4 feel)
  t: number; // seconds (breathing, cloth)
  /** none = arms down; dua = open palms raised; letter/hold = two fists holding `held` at the chest; chin = hand on chin. */
  hands?: "none" | "dua" | "letter" | "hold" | "chin";
  handsUp?: number; // 0..1 how far the hands are raised
  holdW?: number; // half width between the two fists for "hold"/"letter"
  /** 0..1 a tear rolls down from the left eye to the jaw (0 = none); wet eyes while > 0. */
  tear?: number;
};

export const FRONT_BASE: FrontPose = {
  eyeOpen: 1,
  lookX: 0,
  lookY: 0,
  brow: 0,
  wide: 0,
  mouth: "neutral",
  talk: 0,
  tilt: 0,
  turn: 0,
  t: 0,
  hands: "none",
  handsUp: 1,
  holdW: 120,
};

/** Face outlines by jaw (front view, head centre 0,0). */
const JAW = {
  soft: "M -108 -30 Q -110 -124 0 -126 Q 110 -124 108 -30 Q 108 60 70 104 Q 36 128 0 128 Q -36 128 -70 104 Q -108 60 -108 -30 Z",
  wide: "M -116 -34 Q -114 -124 0 -126 Q 114 -124 116 -34 L 112 50 Q 104 112 40 124 Q 0 130 -40 124 Q -104 112 -112 50 Z",
  narrow:
    "M -96 -30 Q -98 -126 0 -128 Q 98 -126 96 -30 Q 94 60 54 108 Q 24 134 0 134 Q -24 134 -54 108 Q -94 60 -96 -30 Z",
  pointed:
    "M -106 -36 Q -106 -124 0 -126 Q 106 -124 106 -36 Q 100 40 56 96 Q 24 136 0 140 Q -24 136 -56 96 Q -100 40 -106 -36 Z",
  heavy:
    "M -112 -40 Q -110 -122 0 -124 Q 110 -122 112 -40 L 116 60 Q 112 118 60 128 L -60 128 Q -112 118 -116 60 Z",
} as const;

const SHAPES = {
  round: [1, 1],
  almond: [1.12, 0.78],
  heavy: [1.05, 0.72],
  wide: [0.95, 1.2],
  narrow: [1.15, 0.6],
} as const;

type EyeLook = {
  shape?: keyof typeof SHAPES;
  iris?: string;
  pupil?: number;
  lid?: number;
  tilt?: number;
  skin: string;
};

const Eye: React.FC<{
  x: number;
  y: number;
  p: FrontPose;
  s: number;
  blind?: number;
  look: EyeLook;
  side: 1 | -1;
}> = ({ x, y, p, s, blind = 0, look, side }) => {
  const [kx, ky] = SHAPES[look.shape ?? "round"];
  const rx = (21 + p.wide * 4) * s * kx;
  const ry =
    (16 + p.wide * 8) * s * ky * Math.max(0.08, p.eyeOpen) * (1 - blind * 0.3);
  const pr = (10 - p.wide * 2) * s * (look.pupil ?? 1);
  const lid = Math.max(0, Math.min(0.6, look.lid ?? 0));
  const lidMid = y - ry * (1 - 2 * lid);
  // closed eye (sleep, prayer, a blink): one soft downward curve with a tiny lash tick, no white slit
  if (p.eyeOpen <= 0.3)
    return (
      <g transform={`rotate(${-(look.tilt ?? 0) * side} ${x} ${y})`}>
        <path d={`M ${x - rx} ${y - 2} Q ${x} ${y + 12 * s} ${x + rx} ${y - 2}`} fill="none" stroke={OUT} strokeWidth={5} strokeLinecap="round" />
        <path d={`M ${x + side * rx * 0.9} ${y + 1} l ${side * 6 * s} ${3 * s}`} fill="none" stroke={OUT} strokeWidth={3.5} strokeLinecap="round" />
      </g>
    );
  return (
    <g transform={`rotate(${-(look.tilt ?? 0) * side} ${x} ${y})`}>
      <ellipse
        cx={x}
        cy={y}
        rx={rx}
        ry={ry}
        fill={p.eyeOpen > 0.3 ? "#fffaf0" : look.skin}
        {...st}
        strokeWidth={4}
      />
      {blind > 0.02 && (
        <ellipse
          cx={x}
          cy={y}
          rx={rx - 3}
          ry={Math.max(1, ry - 2)}
          fill="#d6dee6"
          opacity={blind * 0.92}
        />
      )}
      {p.eyeOpen > 0.3 && blind < 0.98 && (
        <g opacity={1 - blind}>
          <circle
            cx={x + p.lookX * 9}
            cy={y + p.lookY * 6}
            r={pr + 2}
            fill={look.iris ?? "#4a2e1c"}
          />
          <circle
            cx={x + p.lookX * 9}
            cy={y + p.lookY * 6}
            r={Math.max(2, pr - 3)}
            fill="#120c08"
          />
          <circle
            cx={x + p.lookX * 9 - 4}
            cy={y + p.lookY * 6 - 4}
            r={3.4}
            fill="#ffffff"
          />
        </g>
      )}
      {lid > 0.02 && ry > 4 && (
        <path
          d={`M ${x - rx} ${y} A ${rx} ${ry} 0 0 1 ${x + rx} ${y} Q ${x} ${2 * lidMid - y} ${x - rx} ${y} Z`}
          fill={look.skin}
        />
      )}
      <path
        d={`M ${x - rx - 2} ${y - 1} Q ${x} ${y - ry - 7 + (lid > 0.02 ? ry * 2 * lid * 0.5 : 0)} ${x + rx + 2} ${y - 1}`}
        fill="none"
        stroke={OUT}
        strokeWidth={5}
        strokeLinecap="round"
      />
    </g>
  );
};

/** Raised open hand for dua, wrist at (x, y) = the sleeve end, fingers up, a cuff over the wrist. */
const DuaHand: React.FC<{ x: number; y: number; rot: number; side: number; skin: string; shade: string; robe: string }> = ({ x, y, rot, side, skin, shade, robe }) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <g transform="translate(0 6) rotate(180)">
      <Hand mode="open" k={2.9} thumb={side} skin={skin} shade={shade} curl={0.05} />
    </g>
    <rect x={-33} y={-6} width={66} height={26} rx={11} fill={robe} {...st} strokeWidth={4} />
  </g>
);

/** Closed fist seen from the front, fingers wrapped forward (over a held thing), thumb on top. */
const Fist: React.FC<{
  x: number;
  y: number;
  skin: string;
  flip?: boolean;
}> = ({ x, y, skin, flip }) => (
  <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}>
    <rect
      x={-34}
      y={-30}
      width={68}
      height={62}
      rx={24}
      fill={skin}
      {...st}
      strokeWidth={4}
    />
    <path d="M -30 -8 L 30 -8 M -30 8 L 30 8" stroke={OUT} strokeWidth={3} />
    <path d="M -20 -30 Q -4 -46 22 -38" fill={skin} {...st} strokeWidth={4} />
  </g>
);

/** Sleeve from the shoulder to the hand (elbow bends outward). */
const Sleeve: React.FC<{
  sx: number;
  sy: number;
  ex: number;
  ey: number;
  hx: number;
  hy: number;
  robe: string;
  shade: string;
}> = ({ sx, sy, ex, ey, hx, hy, robe, shade }) => (
  <g>
    <path
      d={`M ${sx} ${sy} L ${ex} ${ey}`}
      stroke={OUT}
      strokeWidth={66}
      strokeLinecap="round"
    />
    <path
      d={`M ${sx} ${sy} L ${ex} ${ey}`}
      stroke={robe}
      strokeWidth={56}
      strokeLinecap="round"
    />
    <path
      d={`M ${ex} ${ey} L ${hx} ${hy}`}
      stroke={OUT}
      strokeWidth={62}
      strokeLinecap="round"
    />
    <path
      d={`M ${ex} ${ey} L ${hx} ${hy}`}
      stroke={robe}
      strokeWidth={52}
      strokeLinecap="round"
    />
    <path
      d={`M ${(ex + hx) / 2} ${(ey + hy) / 2 - 10} L ${hx} ${hy}`}
      stroke={shade}
      strokeWidth={14}
      strokeLinecap="round"
      opacity={0.6}
    />
  </g>
);

export const MusafirFront: React.FC<{
  x: number;
  y: number;
  s?: number;
  look?: Partial<Look>;
  pose: Partial<FrontPose>;
  /** What the fists hold for hands "letter" / "hold" (drawn between the fists, local coords at the chest). */
  held?: React.ReactNode;
  /** @deprecated use held */
  letter?: React.ReactNode;
  /** Cel shading: light from the left ("l") or right ("r") of the screen. */
  light?: "l" | "r";
  /** Only the neck + head (for the full-body front/walking puppet in MusafirViews). */
  headOnly?: boolean;
}> = ({ x, y, s = 1, look, pose, held, letter, light, headOnly }) => {
  const C = { ...DEF, ...look } as typeof DEF & Partial<Look>;
  const p: FrontPose = { ...FRONT_BASE, ...pose };
  const breathe = 1 + Math.sin(p.t * 1.6) * 0.012;
  const fx = p.turn * 22;
  const hy = -330;
  const bst = C.browStyle ?? "arched";
  const browY = -42 - p.wide * 10 - Math.max(0, p.brow) * 8;
  const browIn = (p.brow < 0 ? -p.brow * 10 : 0) + (bst === "angry" ? 10 : 0);
  const mouthY = 52;
  const talkO = p.talk > 0.06 ? 4 + p.talk * 16 : 0;
  const es = C.eyes ?? 1;
  const eyeLook: EyeLook = {
    shape: C.eyeShape,
    iris: C.iris,
    pupil: C.pupilSize,
    lid: C.lid,
    tilt: C.eyeTilt,
    skin: C.skin,
  };
  const arch = bst === "straight" ? -1 : bst === "soft" ? -14 : -8;
  const bw = C.brows ?? 1;
  const width = C.build ?? 1;
  const lw = C.lips === "wide" ? 1.3 : 1;
  const lipsEl = () =>
    C.lips === "full" && !talkO ? (
      <path
        d={`M ${fx - 16} ${mouthY + 4} Q ${fx} ${mouthY + 18} ${fx + 16} ${mouthY + 4} Z`}
        fill="#a85a50"
        opacity={0.6}
      />
    ) : null;
  const mouthEl = () => {
    if (talkO)
      return (
        <ellipse
          cx={fx}
          cy={mouthY + 2}
          rx={15}
          ry={talkO}
          fill="#6e1f1f"
          {...st}
          strokeWidth={4}
        />
      );
    switch (p.mouth) {
      case "smile":
        return (
          <path
            d={`M ${fx - 22 * lw} ${mouthY - 3} Q ${fx} ${mouthY + 18} ${fx + 22 * lw} ${mouthY - 3}`}
            fill="#8b2f2f"
            {...st}
            strokeWidth={C.lips === "thin" ? 3 : 4}
          />
        );
      case "laugh":
        return (
          <g {...st} strokeWidth={4}>
            <path d={`M ${fx - 34 * lw} ${mouthY - 6} Q ${fx} ${mouthY + 2} ${fx + 34 * lw} ${mouthY - 6} Q ${fx + 30 * lw} ${mouthY + 44} ${fx} ${mouthY + 46} Q ${fx - 30 * lw} ${mouthY + 44} ${fx - 34 * lw} ${mouthY - 6} Z`} fill="#6e1f1f" />
            <path d={`M ${fx - 31 * lw} ${mouthY - 3} Q ${fx} ${mouthY + 4} ${fx + 31 * lw} ${mouthY - 3} L ${fx + 29 * lw} ${mouthY + 9} Q ${fx} ${mouthY + 14} ${fx - 29 * lw} ${mouthY + 9} Z`} fill="#fbf4e6" stroke="none" />
            <ellipse cx={fx} cy={mouthY + 36} rx={15 * lw} ry={8} fill="#c4504a" stroke="none" />
          </g>
        );
      case "open":
        return (
          <ellipse
            cx={fx}
            cy={mouthY + 2}
            rx={12}
            ry={15}
            fill="#6e1f1f"
            {...st}
            strokeWidth={4}
          />
        );
      case "sad":
        return (
          <path
            d={`M ${fx - 18} ${mouthY + 6} Q ${fx} ${mouthY - 6} ${fx + 18} ${mouthY + 6}`}
            fill="none"
            {...st}
            strokeWidth={4}
          />
        );
      default:
        return (
          <path
            d={`M ${fx - 16 * lw} ${mouthY} Q ${fx} ${mouthY + 3} ${fx + 16 * lw} ${mouthY}`}
            fill="none"
            {...st}
            strokeWidth={C.lips === "thin" ? 3 : C.lips === "full" ? 5 : 4}
          />
        );
    }
  };
  const beard = C.beardLength ?? 1;
  const up = p.handsUp ?? 1;
  const hw = p.holdW ?? 120;
  const holding = p.hands === "letter" || p.hands === "hold";
  const thing = held ?? letter;
  // hand targets (raised) and rest (down at the sides, off-frame)
  const handY = (target: number) => target + (1 - up) * 520;
  const head = (
    <g
      transform={`translate(0 ${hy}) rotate(${p.tilt}) scale(${C.faceWidth ?? 1} 1)`}
    >
      {C.headwear === "scarf" && (
        <path
          d="M -150 -40 Q -160 -170 0 -178 Q 160 -170 150 -40 Q 150 80 120 130 L -120 130 Q -150 80 -150 -40 Z"
          fill={C.turbanShade}
          {...st}
        />
      )}
      {C.headwear !== "scarf" && (
        <>
          <ellipse
            cx={-110 + fx * 0.3}
            cy={-6}
            rx={20 * (C.ears ?? 1)}
            ry={30 * (C.ears ?? 1)}
            fill={C.skinShade}
            {...st}
            strokeWidth={4}
          />
          <ellipse
            cx={110 + fx * 0.3}
            cy={-6}
            rx={20 * (C.ears ?? 1)}
            ry={30 * (C.ears ?? 1)}
            fill={C.skinShade}
            {...st}
            strokeWidth={4}
          />
        </>
      )}
      {C.jaw ? (
        <path d={JAW[C.jaw]} fill={C.skin} {...st} />
      ) : C.face === "long" ? (
        <ellipse cx={0} cy={6} rx={98} ry={136} fill={C.skin} {...st} />
      ) : C.face === "round" ? (
        <ellipse cx={0} cy={4} rx={116} ry={118} fill={C.skin} {...st} />
      ) : C.face === "square" ? (
        <path
          d="M -106 -40 Q -106 -124 0 -124 Q 106 -124 106 -40 L 100 70 Q 90 124 0 126 Q -90 124 -100 70 Z"
          fill={C.skin}
          {...st}
        />
      ) : (
        <ellipse cx={0} cy={0} rx={108} ry={124} fill={C.skin} {...st} />
      )}
      <path
        d={`M ${p.turn > 0 ? -96 : 96} -30 Q ${p.turn > 0 ? -104 : 104} 30 ${p.turn > 0 ? -70 : 70} 90`}
        fill="none"
        stroke={C.skinShade}
        strokeWidth={16}
        strokeLinecap="round"
        opacity={0.35 + Math.abs(p.turn) * 0.4}
      />
      {/* painted skin: lit side, shadow side, forehead under the headwear, nose, cheekbones, jaw (clipped to the face) */}
      <clipPath id="faceClipF">
        <ellipse cx={0} cy={2} rx={106} ry={122} />
      </clipPath>
      {!C.silhouette && (
        <>
          <g clipPath="url(#faceClipF)">
            <ellipse
              cx={-36}
              cy={-30}
              rx={62}
              ry={52}
              fill="#fff4dc"
              opacity={0.2}
            />
            <ellipse
              cx={-52 + fx}
              cy={34}
              rx={26}
              ry={20}
              fill="#fff4dc"
              opacity={0.14}
            />
            <ellipse
              cx={fx + 52}
              cy={34}
              rx={26}
              ry={20}
              fill="#fff4dc"
              opacity={0.08}
            />
            <ellipse
              cx={84}
              cy={10}
              rx={46}
              ry={120}
              fill={C.skinShade}
              opacity={0.34}
            />
            <ellipse
              cx={0}
              cy={-112}
              rx={110}
              ry={40}
              fill={C.skinShade}
              opacity={0.6}
            />
            <ellipse
              cx={0}
              cy={124}
              rx={100}
              ry={34}
              fill={C.skinShade}
              opacity={0.5}
            />
            <path
              d={`M ${fx + 10} -30 Q ${fx + 34} 6 ${fx + 22} 30`}
              fill="none"
              stroke={C.skinShade}
              strokeWidth={14}
              strokeLinecap="round"
              opacity={0.5}
            />
            <path
              d={`M ${fx - 76} -20 Q ${fx - 96} 20 ${fx - 70} 70`}
              fill="none"
              stroke={C.skinShade}
              strokeWidth={10}
              strokeLinecap="round"
              opacity={0.28}
            />
            <ellipse
              cx={fx - 1}
              cy={14}
              rx={9}
              ry={6}
              fill="#fff4dc"
              opacity={0.26}
            />
          </g>
          <g
            fill="none"
            stroke={OUT}
            strokeWidth={3}
            strokeLinecap="round"
            opacity={0.7}
          >
            <path d="M -112 -12 q 8 -8 10 6 M 112 -12 q -8 -8 -10 6" />
          </g>
        </>
      )}
      {beard > 0 &&
        (C.beardStyle === undefined ||
          C.beardStyle === "full" ||
          C.beardStyle === "long" ||
          C.beardStyle === "boxed") && (
          <g
            transform={`translate(${fx * 0.6} 0) scale(1 ${0.7 + beard * 0.3})`}
          >
            <path
              d={
                C.beardStyle === "long"
                  ? "M -104 0 Q -112 100 -50 150 Q 0 210 50 150 Q 112 100 104 0 Q 92 56 60 70 Q 30 40 0 44 Q -30 40 -60 70 Q -92 56 -104 0 Z"
                  : C.beardStyle === "boxed"
                    ? "M -104 0 Q -108 96 -92 132 L 92 132 Q 108 96 104 0 Q 92 56 60 70 Q 30 40 0 44 Q -30 40 -60 70 Q -92 56 -104 0 Z"
                    : "M -104 0 Q -110 90 -60 128 Q 0 160 60 128 Q 110 90 104 0 Q 92 56 60 70 Q 30 40 0 44 Q -30 40 -60 70 Q -92 56 -104 0 Z"
              }
              fill={C.beard}
              {...st}
              strokeWidth={4}
            />
            {C.beardGrey && (
              <>
                <path
                  d="M -60 96 Q -50 116 -36 128"
                  fill="none"
                  stroke="#f1ece4"
                  strokeWidth={6}
                  strokeLinecap="round"
                />
                <path
                  d="M 8 120 Q 10 136 14 146"
                  fill="none"
                  stroke="#f1ece4"
                  strokeWidth={6}
                  strokeLinecap="round"
                />
                <path
                  d="M 62 92 Q 54 112 44 124"
                  fill="none"
                  stroke="#f1ece4"
                  strokeWidth={5}
                  strokeLinecap="round"
                />
              </>
            )}
            {/* hair strands in the beard (ink lines, like the reference) */}
            <g
              fill="none"
              strokeLinecap="round"
              stroke={C.beardGrey ? "#aeb8c2" : "#00000055"}
              strokeWidth={3.4}
              opacity={0.9}
            >
              <path d="M -86 40 Q -84 84 -58 112 M -66 30 Q -64 80 -40 118 M -44 56 Q -40 96 -20 130 M -22 62 Q -18 100 -4 140" />
              <path d="M 86 40 Q 84 84 58 112 M 66 30 Q 64 80 40 118 M 44 56 Q 40 96 20 130 M 22 62 Q 18 100 4 140" />
              <path d="M -30 74 Q -26 110 -10 146 M 30 74 Q 26 110 10 146 M 0 70 Q 2 110 0 150" />
            </g>
          </g>
        )}
      {beard > 0 && C.beardStyle === "short" && (
        <g transform={`translate(${fx * 0.6} 0)`}>
          <path
            d="M -102 0 Q -104 70 -60 104 Q 0 128 60 104 Q 104 70 102 0 Q 92 46 60 58 Q 30 40 0 44 Q -30 40 -60 58 Q -92 46 -102 0 Z"
            fill={C.beard}
            opacity={0.55}
          />
          <g fill={C.beard}>
            {Array.from({ length: 46 }, (_, i) => {
              const a = (i * 137.5 * Math.PI) / 180;
              const r = 0.35 + ((i * 53) % 60) / 100;
              const bx = Math.cos(a) * 88 * r;
              const by = 60 + Math.abs(Math.sin(a)) * 50 * r;
              return <circle key={i} cx={bx} cy={by} r={2.4} />;
            })}
          </g>
        </g>
      )}
      {beard > 0 && C.beardStyle === "chinstrap" && (
        <path
          transform={`translate(${fx * 0.6} 0)`}
          d="M -104 -6 Q -106 84 -56 118 Q 0 142 56 118 Q 106 84 104 -6 L 92 -6 Q 92 74 50 102 Q 0 122 -50 102 Q -92 74 -92 -6 Z"
          fill={C.beard}
          {...st}
          strokeWidth={3}
        />
      )}
      {beard > 0 && C.beardStyle === "goatee" && (
        <path
          transform={`translate(${fx * 0.6} 0)`}
          d={`M -40 70 Q -36 ${110 + beard * 30} 0 ${124 + beard * 30} Q 36 ${110 + beard * 30} 40 70 Q 20 82 0 80 Q -20 82 -40 70 Z`}
          fill={C.beard}
          {...st}
          strokeWidth={4}
        />
      )}
      {beard === 0 && (
        <>
          <ellipse
            cx={-64 + fx}
            cy={34}
            rx={20}
            ry={12}
            fill="#e88a7a"
            opacity={0.35}
          />
          <ellipse
            cx={64 + fx}
            cy={34}
            rx={20}
            ry={12}
            fill="#e88a7a"
            opacity={0.35}
          />
        </>
      )}
      {!C.silhouette && lipsEl()}
      {!C.silhouette && mouthEl()}
      {(() => {
        const m = C.moustache ?? (beard > 0 ? "full" : "none");
        if (m === "none") return null;
        if (m === "thin")
          return (
            <path
              d={`M ${fx - 32} ${mouthY - 9} Q ${fx - 12} ${mouthY - 18} ${fx} ${mouthY - 13} Q ${fx + 12} ${mouthY - 18} ${fx + 32} ${mouthY - 9}`}
              fill="none"
              stroke={C.beard}
              strokeWidth={6}
              strokeLinecap="round"
            />
          );
        if (m === "walrus")
          return (
            <path
              d={`M ${fx - 50} ${mouthY + 10} Q ${fx - 46} ${mouthY - 26} ${fx} ${mouthY - 20} Q ${fx + 46} ${mouthY - 26} ${fx + 50} ${mouthY + 10} Q ${fx + 24} ${mouthY - 2} ${fx} ${mouthY + 4} Q ${fx - 24} ${mouthY - 2} ${fx - 50} ${mouthY + 10} Z`}
              fill={C.beard}
              {...st}
              strokeWidth={3}
            />
          );
        if (m === "handlebar")
          return (
            <path
              d={`M ${fx - 58} ${mouthY - 30} Q ${fx - 66} ${mouthY - 6} ${fx - 40} ${mouthY - 8} Q ${fx - 14} ${mouthY - 22} ${fx} ${mouthY - 14} Q ${fx + 14} ${mouthY - 22} ${fx + 40} ${mouthY - 8} Q ${fx + 66} ${mouthY - 6} ${fx + 58} ${mouthY - 30}`}
              fill="none"
              stroke={C.beard}
              strokeWidth={10}
              strokeLinecap="round"
            />
          );
        return (
          <path
            d={`M ${fx - 40} ${mouthY - 8} Q ${fx - 14} ${mouthY - 22} ${fx} ${mouthY - 14} Q ${fx + 14} ${mouthY - 22} ${fx + 40} ${mouthY - 8}`}
            fill="none"
            stroke={C.beard}
            strokeWidth={13}
            strokeLinecap="round"
          />
        );
      })()}
      {/* silhouette (owner 2026-12-10): revered people keep skin, beard, moustache, headwear; no eyes, nose, mouth, brows */}
      {!C.silhouette && (
        <>
          {/* nose */}
          {C.nose === "button" ? (
            <g fill="none" stroke={OUT} strokeLinecap="round">
              <path
                d={`M ${fx - 12} 14 Q ${fx} 30 ${fx + 12} 14`}
                strokeWidth={4}
              />
              <circle cx={fx - 7} cy={20} r={2.5} fill={OUT} />
              <circle cx={fx + 7} cy={20} r={2.5} fill={OUT} />
            </g>
          ) : C.nose === "broad" ? (
            <path
              d={`M ${fx - 6} -20 L ${fx - 10} 10 Q ${fx - 30} 20 ${fx - 22} 30 Q ${fx} 40 ${fx + 22} 30 Q ${fx + 30} 20 ${fx + 10} 10`}
              fill="none"
              stroke={OUT}
              strokeWidth={5}
              strokeLinecap="round"
            />
          ) : C.nose === "long" ? (
            <path
              d={`M ${fx - 2} -34 Q ${fx - 14} 20 ${fx - 10} 36 Q ${fx + 2} 44 ${fx + 14} 34`}
              fill="none"
              stroke={OUT}
              strokeWidth={5}
              strokeLinecap="round"
            />
          ) : C.nose === "flat" ? (
            <path
              d={`M ${fx - 22} 22 Q ${fx - 10} 30 ${fx} 26 Q ${fx + 10} 30 ${fx + 22} 22`}
              fill="none"
              stroke={OUT}
              strokeWidth={5}
              strokeLinecap="round"
            />
          ) : C.nose === "aquiline" ? (
            <path
              d={`M ${fx - 4} -30 Q ${fx - 10} -6 ${fx - 18} 18 Q ${fx - 10} 32 ${fx + 4} 26 Q ${fx + 16} 30 ${fx + 18} 20`}
              fill="none"
              stroke={OUT}
              strokeWidth={5}
              strokeLinecap="round"
            />
          ) : C.nose === "big" ? (
            <path
              d={`M ${fx - 6} -24 Q ${fx - 26} 22 ${fx - 14} 30 Q ${fx + 2} 38 ${fx + 20} 28`}
              fill="none"
              stroke={OUT}
              strokeWidth={5}
              strokeLinecap="round"
            />
          ) : C.nose === "hook" ? (
            <path
              d={`M ${fx + 2} -28 Q ${fx - 20} 4 ${fx - 16} 22 Q ${fx - 4} 34 ${fx + 16} 22 Q ${fx + 8} 16 ${fx + 2} 20`}
              fill="none"
              stroke={OUT}
              strokeWidth={5}
              strokeLinecap="round"
            />
          ) : C.nose === "small" ? (
            <path
              d={`M ${fx - 2} 0 Q ${fx - 10} 16 ${fx - 4} 20 Q ${fx + 4} 24 ${fx + 10} 18`}
              fill="none"
              stroke={OUT}
              strokeWidth={4}
              strokeLinecap="round"
            />
          ) : (
            <path
              d={`M ${fx - 4} -18 Q ${fx - 16} 18 ${fx - 10} 24 Q ${fx + 2} 30 ${fx + 14} 22`}
              fill="none"
              stroke={OUT}
              strokeWidth={4}
              strokeLinecap="round"
            />
          )}
          <Eye
            x={-44 * (C.eyeGap ?? 1) + fx}
            y={-12}
            p={p}
            s={es}
            blind={C.blind ?? 0}
            look={eyeLook}
            side={1}
          />
          <Eye
            x={44 * (C.eyeGap ?? 1) + fx}
            y={-12}
            p={p}
            s={es}
            blind={C.blind ?? 0}
            look={eyeLook}
            side={-1}
          />
          {(C.patches ?? 0) > 0.01 && (
            <g
              opacity={C.patches}
              fill="#f3cdb8"
              stroke="#d9a58a"
              strokeWidth={3}
            >
              <path
                d={`M ${fx - 80} 20 q 20 -18 40 -4 q 10 20 -10 26 q -26 6 -30 -22 Z`}
              />
              <path
                d={`M ${fx + 40} -78 q 18 -14 36 -2 q 8 16 -10 20 q -22 2 -26 -18 Z`}
              />
              <path
                d={`M ${fx + 58} 40 q 12 -8 22 4 q 2 14 -12 14 q -12 -2 -10 -18 Z`}
              />
              <path
                d={`M ${fx - 40} -96 q 10 -8 20 0 q 2 10 -8 12 q -12 0 -12 -12 Z`}
              />
            </g>
          )}
          {(p.tear ?? 0) > 0 && (
            <g>
              {/* wet lower lids */}
              <path
                d={`M ${-62 + fx} ${2} Q ${-44 + fx} ${10} ${-26 + fx} ${2} M ${26 + fx} ${2} Q ${44 + fx} ${10} ${62 + fx} ${2}`}
                fill="none"
                stroke="#bfe6ff"
                strokeWidth={4}
                opacity={Math.min(1, (p.tear ?? 0) * 3) * 0.8}
                strokeLinecap="round"
              />
              {/* trail + drop */}
              <path
                d={`M ${-50 + fx} ${8} Q ${-56 + fx} ${8 + (p.tear ?? 0) * 40} ${-54 + fx} ${8 + (p.tear ?? 0) * 86}`}
                fill="none"
                stroke="#d8f0ff"
                strokeWidth={5}
                opacity={0.45}
                strokeLinecap="round"
              />
              <path
                transform={`translate(${-54 + fx} ${14 + (p.tear ?? 0) * 86})`}
                d="M 0 -14 Q 9 -2 8 5 Q 6 12 0 12 Q -6 12 -8 5 Q -9 -2 0 -14 Z"
                fill="#cdeeff"
                stroke="#5a8aa8"
                strokeWidth={2}
                opacity={(p.tear ?? 0) < 0.95 ? 1 : 0}
              />
              <circle
                cx={-56 + fx}
                cy={14 + (p.tear ?? 0) * 86}
                r={2.5}
                fill="#ffffff"
                opacity={(p.tear ?? 0) < 0.95 ? 1 : 0}
              />
            </g>
          )}
          <path
            d={`M ${-72 + fx} ${browY + 6} Q ${-48 + fx} ${browY + arch} ${-22 + fx} ${browY - browIn}`}
            fill="none"
            stroke={C.hairColor ?? C.beard}
            strokeWidth={10 * bw}
            strokeLinecap="round"
          />
          <path
            d={`M ${72 + fx} ${browY + 6} Q ${48 + fx} ${browY + arch} ${22 + fx} ${browY - browIn}`}
            fill="none"
            stroke={C.hairColor ?? C.beard}
            strokeWidth={10 * bw}
            strokeLinecap="round"
          />
        </>
      )}
      {/* painted detail: soft cheek shading + ink wrinkles that grow with age (reference style: bold ink lines on flat colour) */}
      {!C.silhouette && (
        <>
          <g
            fill="none"
            stroke={C.skinShade}
            strokeLinecap="round"
            opacity={0.55}
            strokeWidth={4}
          >
            <path
              d={`M ${fx - 88} 10 l 22 12 M ${fx - 90} 26 l 24 10 M ${fx - 86} 42 l 20 8`}
            />
            <path
              d={`M ${fx + 88} 10 l -22 12 M ${fx + 90} 26 l -24 10 M ${fx + 86} 42 l -20 8`}
            />
          </g>
        </>
      )}
      {!C.silhouette && (C.age ?? 0) > 0 && (
        <g
          opacity={Math.min(0.85, 0.3 + (C.age ?? 0) * 0.5)}
          fill="none"
          stroke="#3b1d12"
          strokeWidth={2.4 + (C.age ?? 0) * 1.1}
          strokeLinecap="round"
        >
          <path
            d={`M ${fx - 54} -84 Q ${fx} -96 ${fx + 54} -84 M ${fx - 44} -72 Q ${fx} -80 ${fx + 44} -72 M ${fx - 34} -60 Q ${fx} -66 ${fx + 34} -60`}
          />
          <path
            d={`M ${fx - 8} -58 q -4 14 2 24 M ${fx + 8} -58 q 4 14 -2 24`}
          />
          <path
            d={`M ${fx - 84} -20 l -16 -8 M ${fx - 84} -8 l -17 2 M ${fx - 82} 4 l -14 10 M ${fx + 84} -20 l 16 -8 M ${fx + 84} -8 l 17 2 M ${fx + 82} 4 l 14 10`}
          />
          <path
            d={`M ${fx - 66} 30 Q ${fx - 46} 44 ${fx - 24} 32 M ${fx + 24} 32 Q ${fx + 46} 44 ${fx + 66} 30`}
          />
          <path
            d={`M ${fx - 40} 36 Q ${fx - 52} 56 ${fx - 40} 72 M ${fx + 40} 36 Q ${fx + 52} 56 ${fx + 40} 72`}
          />
          <path
            d={`M ${fx - 70} 56 q 8 18 4 34 M ${fx + 70} 56 q -8 18 -4 34`}
            opacity={0.6}
          />
        </g>
      )}
      {!C.silhouette && C.cheeks === "high" && (
        <path
          d={`M ${fx - 92} -4 Q ${fx - 70} 18 ${fx - 50} 16 M ${fx + 92} -4 Q ${fx + 70} 18 ${fx + 50} 16`}
          fill="none"
          stroke={C.skinShade}
          strokeWidth={7}
          strokeLinecap="round"
          opacity={0.8}
        />
      )}
      {C.cheeks === "hollow" && (
        <>
          <ellipse
            cx={fx - 66}
            cy={46}
            rx={18}
            ry={30}
            fill={C.skinShade}
            opacity={0.45}
          />
          <ellipse
            cx={fx + 66}
            cy={46}
            rx={18}
            ry={30}
            fill={C.skinShade}
            opacity={0.45}
          />
        </>
      )}
      {C.mole && <circle cx={fx + C.mole * 56} cy={36} r={5} fill="#4a2a1a" />}
      {C.scar && (
        <path
          d={`M ${fx + 30} -66 L ${fx + 52} -26 M ${fx + 36} -56 l 8 -3 M ${fx + 42} -44 l 8 -3`}
          stroke="#8a4a3a"
          strokeWidth={4}
          strokeLinecap="round"
          opacity={0.8}
        />
      )}
      {C.veil && (
        // litham (owner 2026-12-11 test): the shawl wrapped over the whole face and beard, one tail over the shoulder
        <g>
          <path
            d="M 96 -20 Q 150 60 132 236 L 96 230 Q 112 80 82 0 Z"
            fill={C.veilColor ?? "#d6c49c"}
            {...st}
          />
          <path
            d="M -118 -52 Q 0 -80 118 -52 Q 128 40 108 134 Q 64 226 0 230 Q -64 226 -108 134 Q -128 40 -118 -52 Z"
            fill={C.veilColor ?? "#d6c49c"}
            {...st}
          />
          <path
            d="M -96 -10 Q 0 22 96 -16 M -104 50 Q 0 92 102 46 M -84 124 Q 0 160 84 120 M -40 190 Q 0 204 40 188"
            fill="none"
            stroke="#000"
            strokeOpacity={0.15}
            strokeWidth={8}
            strokeLinecap="round"
          />
          <path
            d="M -60 -40 Q -80 40 -70 120"
            fill="none"
            stroke="#fff"
            strokeOpacity={0.14}
            strokeWidth={10}
            strokeLinecap="round"
          />
        </g>
      )}
      {C.headwear === "turban" && (
        <>
          <path
            d="M -118 -40 Q -130 -168 0 -176 Q 130 -168 118 -40 Q 60 -70 0 -70 Q -60 -70 -118 -40 Z"
            fill={C.turban}
            {...st}
          />
          <path
            d="M -110 -76 Q 0 -126 110 -76"
            fill="none"
            stroke={C.turbanShade}
            strokeWidth={9}
            strokeLinecap="round"
          />
          <path
            d="M -100 -116 Q 0 -150 100 -116"
            fill="none"
            stroke={C.turbanShade}
            strokeWidth={9}
            strokeLinecap="round"
          />
          <path
            d="M -112 -52 Q 0 -100 112 -52"
            fill="none"
            stroke={C.turbanShade}
            strokeWidth={6}
            strokeLinecap="round"
            opacity={0.8}
          />
          <path
            d="M -70 -150 Q -10 -130 30 -164 M -30 -120 Q 30 -110 80 -140"
            fill="none"
            stroke={C.turbanShade}
            strokeWidth={5}
            strokeLinecap="round"
            opacity={0.7}
          />
          <path
            d="M -118 -40 Q -60 -66 0 -68 Q 60 -66 118 -40 Q 60 -58 0 -58 Q -60 -58 -118 -40 Z"
            fill="#00000030"
          />
          <path
            d="M -30 -168 Q 10 -110 60 -72"
            fill="none"
            stroke={C.turbanShade}
            strokeWidth={8}
            strokeLinecap="round"
          />
        </>
      )}
      {C.headwear === "cap" && (
        <path
          d="M -100 -60 Q -96 -150 0 -154 Q 96 -150 100 -60 Q 0 -80 -100 -60 Z"
          fill={C.turban}
          {...st}
        />
      )}
      {C.headwear === "none" &&
        ((C.hair ?? 0) > 0.02 ? (
          <path
            transform={`translate(0 -70) scale(1 ${0.35 + 0.65 * (C.hair ?? 0)}) translate(0 70)`}
            d="M -110 -20 Q -124 -140 0 -142 Q 124 -140 110 -20 Q 96 -84 40 -92 Q 0 -96 -40 -92 Q -96 -84 -110 -20 Z"
            fill={C.hairColor ?? C.beard}
            opacity={Math.min(1, (C.hair ?? 0) * 1.6)}
            {...st}
          />
        ) : (
          <ellipse
            cx={-26}
            cy={-96}
            rx={34}
            ry={14}
            fill="#ffffff"
            opacity={0.5}
            transform="rotate(-14 -26 -96)"
          />
        ))}
      {C.headwear === "scarf" && (
        <path
          d="M -118 60 Q -130 -150 0 -150 Q 130 -150 118 60 Q 110 -60 0 -84 Q -110 -60 -118 60 Z"
          fill={C.turban}
          {...st}
        />
      )}
      {C.crown && (
        <g transform={`translate(0 ${C.headwear === "turban" ? -160 : -140})`}>
          <path
            d="M -96 14 L -100 -56 L -66 -24 L -40 -84 L -14 -30 L 0 -96 L 14 -30 L 40 -84 L 66 -24 L 100 -56 L 96 14 Z"
            fill={C.crown}
            {...st}
          />
          <path
            d="M -96 14 L 96 14 L 96 -4 L -96 -4 Z"
            fill="#a8761c"
            {...st}
          />
          <circle
            cx={0}
            cy={-30}
            r={11}
            fill="#c0242e"
            stroke="#5a1010"
            strokeWidth={3}
          />
          <circle cx={-50} cy={-16} r={8} fill="#1f8a8e" />
          <circle cx={50} cy={-16} r={8} fill="#1f8a8e" />
          <circle cx={0} cy={-96} r={8} fill="#ffe08a" {...st} />
          <path
            d="M -80 -40 L -70 -20 M 24 -60 L 30 -40"
            stroke="#fff6c8"
            strokeWidth={5}
            strokeLinecap="round"
            opacity={0.7}
          />
        </g>
      )}
    </g>
  );
  return (
    <g filter={light ? `url(#cel${light === "l" ? "R" : "L"}Big)` : undefined}>
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        {/* body: shoulders + chest, continuing far below the frame */}
        {!headOnly && (
          <g transform={`scale(${width} ${breathe})`} filter="url(#paintInk)">
            <path
              d="M -260 900 L -262 40 Q -258 -170 -150 -205 Q -80 -228 0 -230 Q 80 -228 150 -205 Q 258 -170 262 40 L 260 900 Z"
              fill={C.robe}
              {...st}
            />
            <path
              d="M -200 600 Q -210 -80 -150 -190"
              fill="none"
              stroke={C.robeShade}
              strokeWidth={14}
              strokeLinecap="round"
              opacity={0.8}
            />
            <path
              d="M 200 600 Q 210 -80 150 -190"
              fill="none"
              stroke={C.robeShade}
              strokeWidth={14}
              strokeLinecap="round"
              opacity={0.6}
            />
            <path
              d="M -40 -226 Q 0 -150 40 -226"
              fill={C.robeShade}
              {...st}
              strokeWidth={4}
            />
            <path d="M 0 -170 L 0 160" stroke={C.robeShade} strokeWidth={6} />
            <g fill="none" strokeLinecap="round">
              <path
                d="M -120 -150 Q -150 0 -130 240 M -80 -120 Q -100 40 -86 230 M 120 -150 Q 150 0 130 240 M 80 -120 Q 100 40 86 230"
                stroke={C.robeShade}
                strokeWidth={7}
                opacity={0.5}
              />
              <path
                d="M -150 -205 Q 0 -250 150 -205"
                stroke={C.sash}
                strokeWidth={8}
                strokeDasharray="14 10"
                opacity={0.9}
              />
              <path
                d="M -236 -60 Q -246 80 -236 200 M 236 -60 Q 246 80 236 200"
                stroke="#ffffff"
                strokeWidth={10}
                opacity={0.12}
              />
            </g>
            <ellipse
              cx={-120}
              cy={-150}
              rx={70}
              ry={26}
              fill="#ffffff"
              opacity={0.1}
              transform="rotate(-18 -120 -150)"
            />
            {[-140, -100, -60, -20, 20].map((by) => (
              <circle
                key={by}
                cx={0}
                cy={by}
                r={5}
                fill={C.sash}
                stroke={OUT}
                strokeWidth={2}
              />
            ))}
            <rect
              x={-262}
              y={250}
              width={524}
              height={44}
              fill={C.sash}
              {...st}
            />
            {(C.mend ?? 0) > 0.01 && (
              <g opacity={Math.min(1, C.mend ?? 0)}>
                {/* sewn-on patches of older, paler cloth with crooked stitches, and a frayed tear at the shoulder */}
                <path d="M -204 16 L -116 2 L -106 98 L -196 110 Z" fill="#b9a684" {...st} strokeWidth={3} />
                <path d="M -192 28 L -124 16 L -116 88 L -186 98 Z" fill="none" stroke="#3a2a1a" strokeWidth={3.5} strokeDasharray="8 7" opacity={0.75} />
                <path d="M -170 40 L -134 70 M -176 76 L -150 52" stroke="#8e7c5e" strokeWidth={4} opacity={0.5} />
                <path d="M 92 150 L 170 138 L 180 210 L 100 220 Z" fill="#8f9a86" {...st} strokeWidth={3} />
                <path d="M 102 160 L 162 150 L 170 200 L 108 208 Z" fill="none" stroke="#2a2a1e" strokeWidth={3.5} strokeDasharray="7 7" opacity={0.75} />
                <path d="M 120 -168 L 146 -140 L 132 -122 L 160 -98 L 150 -84" fill="none" stroke="#24180e" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
                <path d="M 146 -140 l 14 -6 M 132 -122 l -15 3 M 160 -98 l 13 4 M 138 -132 l -6 -12" stroke="#4a3a28" strokeWidth={3} strokeLinecap="round" />
                <path d="M -246 300 Q -200 330 -150 300 Q -100 336 -40 304" fill="none" stroke="#3a2a1a" strokeWidth={4} opacity={0.35} />
              </g>
            )}
            {C.vest && (
              <>
                <path
                  d="M -262 900 L -262 40 Q -258 -170 -150 -205 Q -100 -222 -60 -226 Q -50 -110 -70 900 Z"
                  fill={C.vest}
                  {...st}
                />
                <path
                  d="M 262 900 L 262 40 Q 258 -170 150 -205 Q 100 -222 60 -226 Q 50 -110 70 900 Z"
                  fill={C.vest}
                  {...st}
                />
              </>
            )}
            {C.shoulderCloth && (
              <path
                d={`M -222 -140 Q -150 -222 -60 -222 Q -40 -160 -60 -60 Q -70 ${80 + Math.sin(p.t * 2) * 6} -110 200 L -230 220 Q -250 -40 -222 -140 Z`}
                fill={C.shoulderCloth}
                {...st}
              />
            )}
            {C.shawl && (
              <>
                <path
                  d="M -262 900 L -264 40 Q -262 -170 -150 -212 Q -90 -232 -48 -228 Q -70 -150 -96 -60 Q -110 200 -100 900 Z"
                  fill={C.shawl}
                  {...st}
                />
                <path
                  d="M 262 900 L 264 40 Q 262 -170 150 -212 Q 90 -232 48 -228 Q 70 -150 96 -60 Q 110 200 100 900 Z"
                  fill={C.shawl}
                  {...st}
                />
                <path
                  d={`M -96 -60 Q -120 ${-30 + Math.sin(p.t * 1.7) * 3} -150 -40`}
                  fill="none"
                  stroke="#00000022"
                  strokeWidth={8}
                />
                <path
                  d="M -230 300 L -230 900 M 230 300 L 230 900"
                  stroke="#00000022"
                  strokeWidth={10}
                />
              </>
            )}
          </g>
        )}
        {/* neck + head */}
        <path
          d="M -46 -270 L -48 -214 Q 0 -192 48 -214 L 46 -270 Z"
          fill={C.skinShade}
          {...st}
          strokeWidth={4}
        />
        <defs>
          <filter id="paintInk" x="-8%" y="-8%" width="116%" height="116%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.03"
              numOctaves="2"
              seed={1 + (Math.floor(p.t * 6) % 3)}
              result="w"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="w"
              scale="5"
              xChannelSelector="R"
              yChannelSelector="G"
              result="d"
            />
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.75"
              numOctaves="2"
              seed="7"
              result="g"
            />
            <feColorMatrix
              in="g"
              type="matrix"
              values="0 0 0 0 0.24  0 0 0 0 0.12  0 0 0 0 0.07  0 0 0 1.7 -0.78"
              result="ga"
            />
            <feComposite in="ga" in2="d" operator="in" result="gin" />
            <feMerge>
              <feMergeNode in="d" />
              <feMergeNode in="gin" />
            </feMerge>
          </filter>
        </defs>
        <g filter="url(#paintInk)">{head}</g>
        {/* arms */}
        {!headOnly && (
          <>
            {p.hands === "dua" && (
              <g>
                <Sleeve
                  sx={-200 * width}
                  sy={-150}
                  ex={-190 * width}
                  ey={handY(150)}
                  hx={-80}
                  hy={handY(-30)}
                  robe={C.robe}
                  shade={C.robeShade}
                />
                <Sleeve
                  sx={200 * width}
                  sy={-150}
                  ex={190 * width}
                  ey={handY(150)}
                  hx={80}
                  hy={handY(-30)}
                  robe={C.robe}
                  shade={C.robeShade}
                />
                {/* one jointed open hand per arm (Hand.tsx): the wrist sits in the cuff at the sleeve end, never a palm floating above it */}
                <DuaHand x={-80} y={handY(-30)} rot={-12} side={-1} skin={C.skin} shade={C.skinShade} robe={C.robe} />
                <DuaHand x={80} y={handY(-30)} rot={12} side={1} skin={C.skin} shade={C.skinShade} robe={C.robe} />
              </g>
            )}
            {holding && (
              <g>
                <g transform={`translate(0 ${handY(-40)})`}>{thing}</g>
                <Sleeve
                  sx={-232 * width}
                  sy={-140}
                  ex={-260 * width}
                  ey={handY(160)}
                  hx={-hw}
                  hy={handY(-20)}
                  robe={C.robe}
                  shade={C.robeShade}
                />
                <Sleeve
                  sx={232 * width}
                  sy={-140}
                  ex={260 * width}
                  ey={handY(160)}
                  hx={hw}
                  hy={handY(-20)}
                  robe={C.robe}
                  shade={C.robeShade}
                />
                <Fist x={-hw} y={handY(-40)} skin={C.skin} />
                <Fist x={hw} y={handY(-40)} skin={C.skin} flip />
              </g>
            )}
            {p.hands === "chin" && (
              <g>
                <Sleeve
                  sx={232 * width}
                  sy={-140}
                  ex={250 * width}
                  ey={handY(160)}
                  hx={70}
                  hy={handY(-200)}
                  robe={C.robe}
                  shade={C.robeShade}
                />
                <Fist x={70} y={handY(-230)} skin={C.skin} flip />
              </g>
            )}
            {(p.hands === "none" || p.hands === undefined) && (
              <g fill="none" strokeLinecap="round">
                {/* arms rest at the sides: only the sleeve seams show, the elbows are out of frame */}
                <path
                  d={`M ${-150 * width} -196 Q ${-196 * width} 120 ${-188 * width} 900`}
                  stroke={OUT}
                  strokeWidth={5}
                />
                <path
                  d={`M ${150 * width} -196 Q ${196 * width} 120 ${188 * width} 900`}
                  stroke={OUT}
                  strokeWidth={5}
                />
                <path
                  d={`M ${-176 * width} -100 Q ${-210 * width} 200 ${-206 * width} 900`}
                  stroke={C.robeShade}
                  strokeWidth={16}
                  opacity={0.6}
                />
                <path
                  d={`M ${176 * width} -100 Q ${210 * width} 200 ${206 * width} 900`}
                  stroke={C.robeShade}
                  strokeWidth={16}
                  opacity={0.6}
                />
              </g>
            )}
          </>
        )}
      </g>
    </g>
  );
};
