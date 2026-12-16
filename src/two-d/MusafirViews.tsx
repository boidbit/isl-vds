// The Musafir puppet from every side (owner, 2026-12-08: "puppet tirche kyon chalte hain… aasman se sab ek jaise"):
//   side  = the classic profile puppet (Musafir.tsx)
//   front = full body walking TOWARDS the camera (head from FrontFace, body/legs/arms here), `turn` gives a 3/4 look
//   back  = full body walking AWAY (back of head, vest/shawl seen from behind, heels and soles)
//   top   = seen from above (turban/cap/hair, shoulders in the hero's colours, swinging arms, stepping feet)
// Same LOOKS and the same MusafirPose for every view, so one actor keeps his look whichever way the camera sees him.
// Local units match the side puppet: feet at (0, 0), y down, ~370 units = the person's height (scale = px / 370).
// viewFor() picks the view from the camera and the way the person faces; Puppet3D.tsx does it for hybrid-3D films.

import React from "react";
import { LINE, OUT } from "./kit";
import { MusafirFront } from "./FrontFace";
import { BASE_POSE, Musafir, type Look, type MusafirPose } from "./Musafir";
import { SideBody, TALL_LEG, TALL_NECK, TALL_TORSO } from "./MusafirSide";

export type PuppetView = "side" | "front" | "back" | "top";
export type ViewInfo = {
  view: PuppetView;
  /** side view: face screen-left */
  flip: boolean;
  /** front/back: -1..1, 3/4 turn (+ = facing screen-right) */
  turn: number;
  /**
   * Turning from one drawing to the next (owner, 2026-12-08: no thin paper card): inside a narrow band of angles the
   * next drawing fades in over the current one (both full at the middle), never a squashed card.
   */
  next: PuppetView;
  /** 0..1 position inside the band (0 = only `view`, 1 = only `next`) */
  mixK: number;
  /** vertical foreshortening of the upright card when the camera looks down */
  squashY: number;
  /** 0..1 cross-fade from the upright card to the top view (camera high above) */
  topMix: number;
  /** top view: screen angle (degrees) of the way he faces */
  topAngle: number;
};

export const SIDE_VIEW: ViewInfo = { view: "side", flip: false, turn: 0, next: "side", mixK: 0, squashY: 1, topMix: 0, topAngle: 0 };

const DEF_LOOK: Look = { skin: "#e2a774", skinShade: "#c98c5c", robe: "#f4ead6", robeShade: "#dccbaa", sash: "#b5643c", turban: "#ffffff", turbanShade: "#e2ddd2", beard: "#4a3426", sandal: "#7a4b2c", khuff: "#8f5a33", water: "#8fd3f0", headwear: "turban", beardLength: 1 };
const st = { stroke: OUT, strokeWidth: LINE, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a: number, b: number, v: number) => {
  const k = clamp((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const rad = (d: number) => (d * Math.PI) / 180;
const GOLD = "#d9b25a";
/** zig-zag embroidery line from x0 to x1 at y (n teeth of height h) */
const zig = (x0: number, x1: number, y: number, n: number, h: number) =>
  `M ${x0} ${y} ` + Array.from({ length: n }, (_, i) => `L ${x0 + ((i + 0.5) * (x1 - x0)) / n} ${y - h} L ${x0 + ((i + 1) * (x1 - x0)) / n} ${y}`).join(" ");

const BAND = 7; // degrees either side of a view change
const TALL_EXTRA = 165 * TALL_LEG + 133 * TALL_TORSO + TALL_NECK;
/**
 * Which drawing to use. camPos = camera position, at = feet, face = horizontal direction he faces,
 * screenDx = screen x of (at + face) minus screen x of at (which way he faces on screen), topAngle = screen angle of face.
 */
export const viewFor = (camPos: [number, number, number], at: [number, number, number], face: [number, number, number], screenDx: number, topAngle = 0): ViewInfo => {
  const cx = camPos[0] - at[0];
  const cz = camPos[2] - at[2];
  const hd = Math.hypot(cx, cz) || 1e-6;
  const fl = Math.hypot(face[0], face[2]) || 1;
  const cosA = (face[0] * cx + face[2] * cz) / (fl * hd);
  const phi = (Math.acos(clamp(cosA, -1, 1)) * 180) / Math.PI; // 0 = faces the camera, 180 = faces away
  const sgn = screenDx >= 0 ? 1 : -1;
  let view: PuppetView = phi < 55 ? "front" : phi > 125 ? "back" : "side";
  let next: PuppetView = view;
  let mixK = 0;
  if (Math.abs(phi - 55) < BAND) {
    view = "front";
    next = "side";
    mixK = smooth(55 - BAND, 55 + BAND, phi);
  } else if (Math.abs(phi - 125) < BAND) {
    view = "side";
    next = "back";
    mixK = smooth(125 - BAND, 125 + BAND, phi);
  }
  const turnFront = sgn * clamp(phi / 55) * 0.9;
  const turnBack = sgn * clamp((180 - phi) / 55) * 0.9;
  const elev = (Math.atan2(camPos[1] - (at[1] + 1.0), hd) * 180) / Math.PI;
  return {
    view,
    flip: screenDx < 0,
    turn: view === "front" || next === "front" ? turnFront : view === "back" || next === "back" ? turnBack : 0,
    next,
    mixK,
    squashY: 1 - 0.28 * smooth(18, 60, elev),
    topMix: smooth(50, 64, elev),
    topAngle,
  };
};

/** Arms swing with the stride (opposite to the legs) on top of whatever the pose holds. */
const swingArms = (p: MusafirPose): MusafirPose => {
  if (p.walk <= 0.01) return p;
  const a = Math.sin(p.step) * 24 * p.walk;
  return { ...p, armF: [p.armF[0] - a, p.armF[1] + Math.abs(a) * 0.3], armB: [p.armB[0] + a, p.armB[1] + Math.abs(a) * 0.3] };
};

/**
 * One arm seen from the front (towards = +1) or the back (towards = -1): one continuous sleeve (no joint seams),
 * elbow creases, a bell cuff and a hand with a thumb. side = -1 screen-left, +1 screen-right.
 */
const FrontArm: React.FC<{ sx: number; sy: number; a: [number, number]; side: number; towards: number; c: Look; grip?: boolean; held?: React.ReactNode; shade: number }> = ({ sx, sy, a, side, towards, c, grip, held, shade }) => {
  const t1 = rad(a[0]);
  const t2 = rad(a[0] + a[1]);
  const ex = sx + side * 6 - side * 20 * Math.sin(t1);
  const ey = sy + 62 * Math.cos(t1);
  const hx = ex - side * 14 * Math.sin(t2);
  const hy = ey + 54 * Math.cos(t2);
  const near = 1 + 0.2 * Math.sin(t2) * towards; // a hand reaching to the camera looks bigger
  const W = 29;
  const d = `M ${sx} ${sy} L ${ex} ${ey} L ${hx} ${hy}`;
  const shaded = side === shade;
  const robe = towards < 0 ? c.robeShade : c.robe;
  // forearm direction for the cuff
  const fx = hx - ex;
  const fy = hy - ey;
  const fl = Math.hypot(fx, fy) || 1;
  const ang = (Math.atan2(fy, fx) * 180) / Math.PI - 90;
  const showHand = towards > 0 || Math.sin(t2) < 0.6;
  return (
    <g>
      <path d={d} fill="none" stroke={OUT} strokeWidth={W + LINE * 2} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={robe} strokeWidth={W} strokeLinecap="round" strokeLinejoin="round" />
      {shaded && <path d={d} fill="none" stroke={c.robeShade} strokeWidth={W * 0.45} strokeLinecap="round" strokeLinejoin="round" opacity={towards > 0 ? 0.8 : 0.5} transform={`translate(${side * W * 0.22} 0)`} />}
      {/* elbow creases + a fold on the upper arm */}
      <path d={`M ${ex - 9} ${ey - 4} q 9 6 18 0 M ${ex - 7} ${ey + 4} q 7 4 14 0`} fill="none" stroke={towards > 0 ? c.robeShade : "#00000040"} strokeWidth={3} strokeLinecap="round" />
      <path d={`M ${(sx + ex) / 2 + side * 6} ${(sy + ey) / 2 - 10} q ${-side * 4} 10 0 20`} fill="none" stroke={towards > 0 ? c.robeShade : "#00000030"} strokeWidth={3} strokeLinecap="round" />
      {/* bell cuff */}
      <g transform={`translate(${hx - (fx / fl) * 8} ${hy - (fy / fl) * 8}) rotate(${ang})`}>
        <path d={`M -15 -6 L -21 10 Q 0 16 21 10 L 15 -6 Z`} fill={robe} {...st} strokeWidth={LINE * 0.8} />
        <path d="M -18 6 Q 0 11 18 6" fill="none" stroke={towards > 0 ? c.robeShade : "#00000040"} strokeWidth={3} />
      </g>
      {held && <g transform={`translate(${hx} ${hy + 10})`}>{held}</g>}
      {showHand && (
        // the hand follows the forearm (fingers up when the forearm points up); a forearm seen end-on keeps it hanging
        <g transform={fl > 18 && !held ? `rotate(${ang < -180 ? ang + 360 : ang} ${hx} ${hy})` : undefined}>
        {grip || held ? (
          <g>
            <ellipse cx={hx} cy={hy + 12} rx={13 * near} ry={12 * near} fill={c.skin} {...st} />
            <path d={`M ${hx - 8 * near} ${hy + 9 * near} q ${8 * near} 4 ${16 * near} 0`} fill="none" stroke={OUT} strokeWidth={2} strokeLinecap="round" />
          </g>
        ) : (
          <g>
            <path d={`M ${hx - 10 * near} ${hy + 4} Q ${hx - 12 * near} ${hy + 24 * near} ${hx} ${hy + 28 * near} Q ${hx + 12 * near} ${hy + 24 * near} ${hx + 10 * near} ${hy + 4} Z`} fill={towards > 0 ? c.skin : c.skinShade} {...st} />
            <ellipse cx={hx - side * 11 * near} cy={hy + 12 * near} rx={4.5 * near} ry={8 * near} fill={towards > 0 ? c.skin : c.skinShade} {...st} strokeWidth={2.5} transform={`rotate(${side * 22} ${hx - side * 11 * near} ${hy + 12 * near})`} />
            <path d={`M ${hx - 5 * near} ${hy + 19 * near} l 0 7 M ${hx} ${hy + 20 * near} l 0 7 M ${hx + 5 * near} ${hy + 19 * near} l 0 7`} stroke={OUT} strokeWidth={1.8} strokeLinecap="round" opacity={0.7} />
          </g>
        )}
        </g>
      )}
    </g>
  );
};

/** Back of the head (for the back view), same scale as the side puppet's head. Centre (0, 0). */
const BackHeadBig: React.FC<{ c: Look; t: number }> = ({ c, t }) => {
  const hairCol = c.hairColor ?? c.beard;
  const flutter = Math.sin(t * 3.2) * 3;
  if (c.headwear === "scarf")
    return (
      <g>
        <path d="M -52 -10 Q -56 -66 0 -70 Q 56 -66 52 -10 Q 56 40 72 66 L -72 66 Q -56 40 -52 -10 Z" fill={c.turban} {...st} />
        <path d="M -24 -56 Q -36 0 -30 60 M 24 -56 Q 36 0 30 60 M 0 -66 L 0 62" fill="none" stroke={c.turbanShade} strokeWidth={5} strokeLinecap="round" />
        <path d="M -60 40 Q -40 54 -20 46 M 60 40 Q 40 54 20 46" fill="none" stroke={c.turbanShade} strokeWidth={4} strokeLinecap="round" />
        <ellipse cx={-26} cy={-40} rx={14} ry={20} fill="#fff" opacity={0.18} />
      </g>
    );
  const bald = c.headwear === "none" && (c.hair ?? 1) < 0.1;
  return (
    <g>
      {/* neck with the kurta collar behind it */}
      <path d="M -18 20 L -20 56 Q 0 62 20 56 L 18 20 Z" fill={c.skinShade} {...st} />
      <path d="M -8 30 Q -6 44 -10 54 M 8 30 Q 6 44 10 54" fill="none" stroke="#00000030" strokeWidth={3} strokeLinecap="round" />
      {/* ears */}
      {[-1, 1].map((sd) => (
        <g key={sd}>
          <ellipse cx={sd * 45} cy={6} rx={8} ry={13} fill={c.skinShade} {...st} strokeWidth={2.5} />
          <path d={`M ${sd * 46} ${-2} q ${sd * 3} 8 0 15`} fill="none" stroke="#00000044" strokeWidth={2} />
        </g>
      ))}
      {/* beard tips peek out past the jaw on both sides (seen from behind) */}
      {c.beardLength > 0.3 && [-1, 1].map((sd) => <path key={sd} d={`M ${sd * 34} 18 Q ${sd * 46} 40 ${sd * 30} ${44 + c.beardLength * 10} L ${sd * 22} 34 Z`} fill={c.beard} {...st} strokeWidth={2} />)}
      <ellipse cx={0} cy={0} rx={43} ry={49} fill={bald ? c.skin : (c.hair ?? 1) < 0.1 ? c.skinShade : hairCol} {...st} />
      {bald && <ellipse cx={-12} cy={-24} rx={12} ry={8} fill="#fff" opacity={0.35} />}
      {/* hair: under the turban edge (nape) or a full head of hair, drawn with strands */}
      {c.headwear !== "none" ? (
        <g>
          {/* hair below the headwear, strands down to a clean nape line; skin of the nape under it */}
          <path d="M -24 36 Q 0 30 24 36 Q 16 48 0 49 Q -16 48 -24 36 Z" fill={c.skinShade} />
          {(c.hair ?? 1) >= 0.1 && <path d="M -34 -10 Q -32 14 -30 30 M -20 -14 Q -18 12 -16 34 M -6 -16 L -6 32 M 8 -16 L 8 32 M 22 -14 Q 20 12 18 34 M 34 -10 Q 32 14 30 30" fill="none" stroke="#00000044" strokeWidth={2.5} strokeLinecap="round" />}
          <path d="M -26 34 Q 0 26 26 34" fill="none" stroke="#00000055" strokeWidth={2} />
        </g>
      ) : (
        !bald && <path d="M -30 -20 Q -20 10 -26 36 M -14 -36 Q -6 4 -12 44 M 0 -42 L 0 46 M 14 -36 Q 6 4 12 44 M 30 -20 Q 20 10 26 36" fill="none" stroke="#00000040" strokeWidth={3} strokeLinecap="round" />
      )}
      {c.headwear === "turban" && (
        <>
          <path d="M -51 16 Q -62 -68 0 -74 Q 62 -68 51 16 Q 24 4 0 4 Q -24 4 -51 16 Z" fill={c.turban} {...st} />
          {/* wrapped bands, light and shade, crossing at the back knot */}
          <path d="M -50 0 Q 0 -26 50 0 L 49 -14 Q 0 -40 -49 -14 Z" fill={c.turbanShade} opacity={0.75} />
          <path d="M -44 -36 Q 0 -58 44 -36 L 40 -48 Q 0 -66 -40 -48 Z" fill={c.turbanShade} opacity={0.6} />
          <path d="M -48 -22 Q 0 -46 48 -22 M -36 -54 Q 0 -70 36 -54" fill="none" stroke={OUT} strokeWidth={2} opacity={0.35} />
          <path d="M -14 -6 Q -4 -36 12 -66" fill="none" stroke={c.turbanShade} strokeWidth={6} strokeLinecap="round" />
          <ellipse cx={-22} cy={-50} rx={14} ry={9} fill="#fff" opacity={0.25} />
          {c.crown && <path d="M -30 -66 L -24 -88 L -10 -72 L 0 -94 L 10 -72 L 24 -88 L 30 -66 Z" fill={c.crown} {...st} />}
          {/* the knot and the turban's tail (shamla) down the back: you see at once that this is his back */}
          <ellipse cx={4} cy={6} rx={14} ry={10} fill={c.turban} {...st} />
          <path d={`M -6 10 Q ${-14 + flutter * 0.3} 44 ${-12 + flutter} 90 L ${16 + flutter} 92 Q 18 44 14 10 Z`} fill={c.turban} {...st} />
          <path d={`M 2 18 Q -2 52 ${2 + flutter * 0.8} 86`} fill="none" stroke={c.turbanShade} strokeWidth={4} strokeLinecap="round" />
          <path d={`M ${-10 + flutter} 90 l -1 8 M ${-3 + flutter} 91 l -1 8 M ${4 + flutter} 91 l 0 8 M ${11 + flutter} 91 l 1 8`} stroke={c.turbanShade} strokeWidth={2.5} strokeLinecap="round" />
        </>
      )}
      {c.headwear === "cap" && (
        <>
          <path d="M -44 -12 Q -42 -58 0 -60 Q 42 -58 44 -12 Q 0 -24 -44 -12 Z" fill={c.turban} {...st} />
          <path d="M -40 -22 Q 0 -32 40 -22" fill="none" stroke={c.turbanShade} strokeWidth={4} />
          <path d="M -30 -40 l 8 6 l 8 -6 l 8 6 l 8 -6 l 8 6 l 8 -6 l 8 6" fill="none" stroke={c.turbanShade} strokeWidth={2.5} />
        </>
      )}
    </g>
  );
};

/** Full body facing the camera (towards = 1) or walking away (towards = -1), painted: folds, trim, shading. */
const Upright: React.FC<{ p: MusafirPose; c: Look; towards: 1 | -1; turn: number; noShadow?: boolean; holdF?: React.ReactNode; holdB?: React.ReactNode; light?: "l" | "r" }> = ({
  p,
  c,
  towards,
  turn,
  noShadow,
  holdF,
  holdB,
  light = "r",
}) => {
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, "");
  const bw = c.build ?? 1;
  const k = p.kneel;
  const tall = clamp(c.tall ?? 0);
  const neckN = TALL_NECK * tall; // extra neck between the shoulders and the head
  const hipY = -165 * (1 + TALL_LEG * tall * (1 - k)) + k * 92;
  const hem = -14 + k * 4;
  const bob = -Math.abs(Math.sin(p.step)) * 6 * p.walk;
  const shift = Math.sin(p.step) * 3 * p.walk;
  const roll = -Math.sin(p.step) * 1.6 * p.walk;
  const zR = Math.sin(p.step) * p.walk * towards; // + = foot nearer the camera
  const zL = -zR;
  const liftR = Math.max(0, Math.cos(p.step)) * p.walk;
  const liftL = Math.max(0, -Math.cos(p.step)) * p.walk;
  const tw = 1 - 0.18 * Math.abs(turn); // body narrows when turned
  const cxF = turn * 14 * towards; // chest middle (placket / vest gap) moves with the turn
  const SW = 80 * tw; // shoulder half width
  const WW = 50 * tw; // waist half width
  const HW = (74 + k * 14) * tw; // hem half width (kneeling: the knees, not a wide disc)
  const lean = clamp((p.lean + (c.stoop ?? 0)) / 60, -0.5, 1);
  const torsoK = 1 - 0.18 * Math.max(0, lean); // leaning forward shortens the torso seen from the front
  const shY = hipY + (-298 - -165) * torsoK * (1 + TALL_TORSO * tall); // shoulder line
  const nod = p.headTilt * 0.35 * towards;
  const farSide = turn > 0.35 ? 1 : turn < -0.35 ? -1 : 0; // screen side of the far arm in a 3/4 view
  // light from the screen right ("r") puts the shade on the screen left, and the other way round
  const shade = light === "r" ? -1 : 1;
  const armR = towards > 0 ? p.armF : p.armB;
  const armL = towards > 0 ? p.armB : p.armF;
  const holdR = towards > 0 ? holdF : holdB;
  const holdL = towards > 0 ? holdB : holdF;
  const behind = (a: [number, number], side: number) => (towards < 0 ? a[0] > 35 : false) || side === farSide;
  const arm = (a: [number, number], side: number, held?: React.ReactNode) => (
    <FrontArm key={side} sx={side * (SW - 12)} sy={shY + 14} a={a} side={side} towards={towards} c={c} grip={p.grip} held={held} shade={shade} />
  );
  const fold = towards > 0 ? c.robeShade : "#00000030";
  const body = towards > 0 ? c.robe : c.robeShade;
  const skirtL = hem + zL * 5 - k * 16;
  const skirtR = hem + zR * 5 - k * 16;
  // kneeling (k -> 1): the cloth over the thighs ends in two round knees on the ground with a dip between them,
  // and the side curves never bulge below the knees (that read as a round disc under the body)
  const cpA = hipY + 70 * (1 - k) + 18 * k;
  const cpB = (sy: number) => sy - 40 * (1 - k) - 6 * k;
  const bottom =
    k > 0.3
      ? `Q ${-HW} ${hem + 6} ${-HW * 0.5} ${hem + 6} Q ${-12} ${hem + 6} 0 ${hem - 12} Q 12 ${hem + 6} ${HW * 0.5} ${hem + 6} Q ${HW} ${hem + 6} ${HW} ${skirtR}`
      : `Q 0 ${hem + 9} ${HW} ${skirtR}`;
  const skirtD = `M ${-WW} ${hipY + 6} C ${-WW - 8} ${cpA} ${-HW + 2} ${cpB(skirtL)} ${-HW} ${skirtL} ${bottom} C ${HW - 2} ${cpB(skirtR)} ${WW + 8} ${cpA} ${WW} ${hipY + 6} Z`;
  const torsoD = `M ${-WW} ${hipY + 10} C ${-WW - 6} ${hipY - 40} ${-SW - 4} ${shY + 40} ${-SW + 6} ${shY + 8} Q 0 ${shY - 12} ${SW - 6} ${shY + 8} C ${SW + 4} ${shY + 40} ${WW + 6} ${hipY - 40} ${WW} ${hipY + 10} Z`;

  const foot = (x: number, z: number, lift: number, sd: number) => {
    const s = 1 + 0.14 * z;
    const fx = x + turn * z * 10;
    const y = -6 + z * 7 - lift * 10;
    return towards > 0 ? (
      <g key={sd}>
        {/* shalwar cuff above the sandal */}
        <path d={`M ${fx - 13 * s} ${y - 24} L ${fx - 12 * s} ${y - 6} L ${fx + 12 * s} ${y - 6} L ${fx + 13 * s} ${y - 24} Z`} fill={c.robeShade} {...st} strokeWidth={LINE * 0.8} />
        <ellipse cx={fx} cy={y} rx={17 * s} ry={9 * s} fill={c.sandal} {...st} />
        <path d={`M ${fx - 10 * s} ${y - 2} Q ${fx} ${y - 9 * s} ${fx + 10 * s} ${y - 2}`} fill="none" stroke="#3a2416" strokeWidth={4} strokeLinecap="round" />
        {[-8, -3, 2, 7].map((tx) => (
          <circle key={tx} cx={fx + tx * s} cy={y + 4 * s} r={2.6 * s} fill={c.skin} stroke={OUT} strokeWidth={1.5} />
        ))}
      </g>
    ) : (
      <g key={sd}>
        <path d={`M ${x - 13 * s} ${y - 26 - lift * 6} L ${x - 12 * s} ${y - 10 - lift * 6} L ${x + 12 * s} ${y - 10 - lift * 6} L ${x + 13 * s} ${y - 26 - lift * 6} Z`} fill={c.robeShade} {...st} strokeWidth={LINE * 0.8} />
        {/* heel; a lifted foot shows the sole of the sandal */}
        <ellipse cx={x} cy={y - lift * 6 - 6} rx={11 * s} ry={8 * s} fill={c.skinShade} {...st} strokeWidth={2.5} />
        <ellipse cx={x} cy={y - lift * 6} rx={14 * s} ry={(6 + lift * 7) * s} fill={lift > 0.3 ? "#3a2618" : c.sandal} {...st} />
        <path d={`M ${x - 11 * s} ${y - lift * 6 - 10} q ${11 * s} 6 ${22 * s} 0`} fill="none" stroke="#3a2416" strokeWidth={3.5} strokeLinecap="round" />
      </g>
    );
  };

  return (
    <g>
      <defs>
        <clipPath id={`sk${uid}`}>
          <path d={skirtD} />
        </clipPath>
        <clipPath id={`to${uid}`}>
          <path d={torsoD} />
        </clipPath>
      </defs>
      {!noShadow && <ellipse cx={0} cy={2} rx={70 + k * 20} ry={12} fill="#2a1a10" opacity={0.25} />}
      {k < 0.5 && foot(-20 * bw, zL, liftL, -1)}
      {k < 0.5 && foot(20 * bw, zR, liftR, 1)}
      <g transform={`translate(${shift} ${bob}) rotate(${roll} 0 ${hipY})`}>
        <g transform={`scale(${bw} 1)`}>
          {[-1, 1].map((sd) => (behind(sd < 0 ? armL : armR, sd) ? arm(sd < 0 ? armL : armR, sd, sd < 0 ? holdL : holdR) : null))}
          {/* ---- skirt of the robe: hem swings with the legs, the forward knee pushes the cloth */}
          <path d={skirtD} fill={body} {...st} />
          <g clipPath={`url(#sk${uid})`}>
            <path d={`M ${shade * 30} ${hipY} L ${shade * (HW + 20)} ${hipY} L ${shade * (HW + 20)} ${hem + 20} L ${shade * 46} ${hem + 20} Q ${shade * 40} ${(hipY + hem) / 2} ${shade * 30} ${hipY} Z`} fill={towards > 0 ? c.robeShade : "#00000028"} opacity={0.75} />
            {[zL, zR].map((z, i) => (z > 0.2 ? <ellipse key={i} cx={(i ? 26 : -26) + cxF * 0.5} cy={(hipY + hem) / 2 + 8} rx={16} ry={32} fill="#ffffff" opacity={0.16 * z} /> : null))}
            {/* hem trim */}
            {k <= 0.3 && <path d={`M ${-HW} ${skirtL - 12} Q 0 ${hem - 3} ${HW} ${skirtR - 12}`} fill="none" stroke={towards > 0 ? c.sash : "#00000030"} strokeWidth={5} opacity={0.8} />}
            {k > 0.3 && (
              <g opacity={Math.min(1, (k - 0.3) * 2)}>
                {[-1, 1].map((sd) => (
                  <ellipse key={sd} cx={sd * HW * 0.5} cy={hem - 14} rx={HW * 0.36} ry={14} fill="#ffffff" opacity={towards > 0 ? 0.16 : 0.08} />
                ))}
                <path d={`M 0 ${hem - 12} Q -2 ${(hipY + hem) / 2} ${cxF * 0.5} ${hipY + 18}`} fill="none" stroke={fold} strokeWidth={4} strokeLinecap="round" />
              </g>
            )}
          </g>
          {/* kneeling seen from behind: the soles of both feet show under the hem, heels up */}
          {towards < 0 && k > 0.5 &&
            [-1, 1].map((sd) => (
              <g key={`sole${sd}`} opacity={Math.min(1, (k - 0.5) * 3)}>
                <path d={`M ${sd * 30 - 14} ${hem - 2} L ${sd * 30 - 12} ${hem - 30} L ${sd * 30 + 12} ${hem - 30} L ${sd * 30 + 14} ${hem - 2} Z`} fill={c.robeShade} {...st} strokeWidth={LINE * 0.7} />
                <ellipse cx={sd * 34} cy={hem - 8} rx={13} ry={19} fill={c.skinShade} {...st} strokeWidth={2.5} />
                <ellipse cx={sd * 34} cy={hem} rx={9} ry={8} fill={c.sandal} opacity={0.85} />
              </g>
            ))}
          {/* folds: from the knees and the hips down to the hem */}
          {[-1, 1].map((sd) => {
            const z = sd < 0 ? zL : zR;
            return (
              <g key={sd} fill="none" stroke={fold} strokeLinecap="round">
                <path d={`M ${sd * 12 + cxF} ${hipY + 24} Q ${sd * 22 + z * 6} ${(hipY + hem) / 2} ${sd * 24 + z * 4} ${hem - 4}`} strokeWidth={4} />
                <path d={`M ${sd * 34} ${hipY + 40} Q ${sd * 48} ${(hipY + hem) / 2 + 10} ${sd * (HW - 12)} ${hem - 2}`} strokeWidth={3} />
                <path d={`M ${sd * (HW - 4)} ${hem - 2} l ${-sd * 6} -22`} strokeWidth={3} />
              </g>
            );
          })}
          {/* ---- torso */}
          <path d={torsoD} fill={body} {...st} />
          <g clipPath={`url(#to${uid})`}>
            <path d={`M ${shade * 28} ${shY - 20} Q ${shade * 44} ${(shY + hipY) / 2} ${shade * 30} ${hipY + 20} L ${shade * (SW + 30)} ${hipY + 20} L ${shade * (SW + 30)} ${shY - 20} Z`} fill={towards > 0 ? c.robeShade : "#00000028"} opacity={0.7} />
            {towards > 0 ? (
              <g fill="none" stroke={c.robeShade} strokeLinecap="round">
                <path d={`M ${-SW + 16} ${shY + 34} Q ${-SW + 26} ${(shY + hipY) / 2} ${-WW + 8} ${hipY - 6}`} strokeWidth={4} />
                <path d={`M ${SW - 16} ${shY + 34} Q ${SW - 26} ${(shY + hipY) / 2} ${WW - 8} ${hipY - 6}`} strokeWidth={4} />
                <path d={`M ${cxF - 30} ${hipY - 30} q 10 -8 22 -4 M ${cxF + 30} ${hipY - 30} q -10 -8 -22 -4`} strokeWidth={3} />
              </g>
            ) : (
              <g fill="none" stroke="#00000030" strokeLinecap="round">
                {/* shoulder blades + back seam + pull lines to the sash */}
                <path d={`M ${-SW + 18} ${shY + 30} Q ${-26} ${shY + 50} ${-12} ${shY + 34} M ${SW - 18} ${shY + 30} Q 26 ${shY + 50} 12 ${shY + 34}`} strokeWidth={4} />
                <path d={`M ${cxF} ${shY + 6} L ${cxF} ${hipY}`} strokeWidth={4} />
                <path d={`M ${-WW + 8} ${hipY - 4} Q ${-30} ${hipY - 40} ${-20} ${shY + 70} M ${WW - 8} ${hipY - 4} Q 30 ${hipY - 40} 20 ${shY + 70}`} strokeWidth={3} />
              </g>
            )}
          </g>
          {towards > 0 && (
            <>
              {/* collar + placket with buttons */}
              <path d={`M ${cxF - 22} ${shY - 1} Q ${cxF} ${shY + 18} ${cxF + 22} ${shY - 1} Q ${cxF} ${shY + 8} ${cxF - 22} ${shY - 1} Z`} fill={c.robeShade} {...st} strokeWidth={LINE * 0.7} />
              <path d={`M ${cxF - 6} ${shY + 12} L ${cxF - 6} ${hipY - 6} M ${cxF + 6} ${shY + 12} L ${cxF + 6} ${hipY - 6}`} stroke={c.robeShade} strokeWidth={3} />
              {[0.22, 0.42, 0.62].map((u) => (
                <circle key={u} cx={cxF} cy={shY + (hipY - shY) * u} r={3.8} fill={c.sash} stroke={OUT} strokeWidth={1.5} />
              ))}
            </>
          )}
          {towards < 0 && <path d={`M ${-28} ${shY + 2} Q 0 ${shY + 10} 28 ${shY + 2}`} fill="none" stroke={OUT} strokeWidth={3} opacity={0.6} />}
          {/* ---- vest: front panels or the whole back, gold piping, embroidery on the back yoke */}
          {c.vest &&
            (towards > 0 ? (
              <>
                {[-1, 1].map((sd) => (
                  <g key={sd}>
                    <path d={`M ${sd * (SW - 6)} ${shY + 8} C ${sd * (SW + 4)} ${shY + 40} ${sd * (WW + 6)} ${hipY - 40} ${sd * WW} ${hipY + 10} L ${cxF + sd * 14} ${hipY + 10} Q ${cxF + sd * 10} ${shY + 60} ${cxF + sd * 24} ${shY - 2} Z`} fill={c.vest} {...st} />
                    <path d={`M ${cxF + sd * 19} ${hipY + 4} Q ${cxF + sd * 15} ${shY + 60} ${cxF + sd * 28} ${shY + 4}`} fill="none" stroke={GOLD} strokeWidth={2.5} />
                    <path d={`M ${sd * 22 + cxF * 0.6} ${hipY - 34} l ${sd * 18} 0`} stroke={GOLD} strokeWidth={2.5} strokeLinecap="round" />
                  </g>
                ))}
                {shade && <path d={`M ${shade * (SW - 8)} ${shY + 14} C ${shade * (SW + 0)} ${shY + 40} ${shade * (WW + 4)} ${hipY - 40} ${shade * (WW - 2)} ${hipY + 8} L ${shade * (WW - 14)} ${hipY + 8} C ${shade * (WW - 8)} ${hipY - 40} ${shade * (SW - 14)} ${shY + 40} ${shade * (SW - 20)} ${shY + 16} Z`} fill="#00000030" />}
                {[0.3, 0.55].map((u) => (
                  <circle key={u} cx={cxF + 18} cy={shY + (hipY - shY) * u} r={3.8} fill={GOLD} stroke={OUT} strokeWidth={1.5} />
                ))}
              </>
            ) : (
              <>
                <path d={`M ${-WW} ${hipY + 10} C ${-WW - 6} ${hipY - 40} ${-SW - 4} ${shY + 40} ${-SW + 6} ${shY + 8} Q 0 ${shY - 6} ${SW - 6} ${shY + 8} C ${SW + 4} ${shY + 40} ${WW + 6} ${hipY - 40} ${WW} ${hipY + 10} Z`} fill={c.vest} {...st} />
                <g clipPath={`url(#to${uid})`}>
                  <path d={`M ${shade * 26} ${shY - 20} Q ${shade * 42} ${(shY + hipY) / 2} ${shade * 28} ${hipY + 20} L ${shade * (SW + 30)} ${hipY + 20} L ${shade * (SW + 30)} ${shY - 20} Z`} fill="#00000033" />
                </g>
                <path d={`M ${-SW + 14} ${shY + 16} Q 0 ${shY + 4} ${SW - 14} ${shY + 16}`} fill="none" stroke={GOLD} strokeWidth={2.5} />
                <path d={zig(-SW + 24, SW - 24, shY + 30, 14, 6)} fill="none" stroke={GOLD} strokeWidth={2} />
                <path d={`M ${cxF} ${shY + 40} L ${cxF} ${hipY + 6}`} stroke="#00000040" strokeWidth={3} />
                <path d={`M ${-WW + 4} ${hipY + 4} C ${-WW - 2} ${hipY - 40} ${-SW + 2} ${shY + 40} ${-SW + 12} ${shY + 14} M ${WW - 4} ${hipY + 4} C ${WW + 2} ${hipY - 40} ${SW - 2} ${shY + 40} ${SW - 12} ${shY + 14}`} fill="none" stroke={GOLD} strokeWidth={2.5} />
              </>
            ))}
          {c.shawl && (
            <>
              <path d={`M ${-SW - 2} ${shY + 34} Q ${-SW + 4} ${shY - 6} 0 ${shY - 10} Q ${SW - 4} ${shY - 6} ${SW + 2} ${shY + 34} ${towards > 0 ? `L ${SW - 16} ${hipY - 20} L ${cxF + 22} ${shY + 20} Q 0 ${shY + 8} ${cxF - 22} ${shY + 20} L ${-SW + 16} ${hipY - 20}` : `Q 0 ${shY + 96} ${-SW - 2} ${shY + 34}`} Z`} fill={c.shawl} {...st} />
              {towards < 0 && <path d={`M ${-SW + 4} ${shY + 40} Q 0 ${shY + 100} ${SW - 4} ${shY + 40}`} fill="none" stroke="#00000040" strokeWidth={3} strokeDasharray="2 6" />}
            </>
          )}
          {c.shoulderCloth && (
            <path d={`M ${-SW + 4} ${shY + 6} Q ${-SW + 30} ${shY - 8} ${-10} ${shY + 2} L ${-26} ${hipY - 30} Q ${-SW + 4} ${hipY - 20} ${-SW} ${shY + 50} Z`} fill={c.shoulderCloth} {...st} />
          )}
          {/* ---- sash: wrapped band with folds, knot + tails at the front / at the back */}
          <rect x={-WW - 3} y={hipY - 6} width={(WW + 3) * 2} height={20} rx={8} fill={c.sash} {...st} />
          <path d={`M ${-WW + 4} ${hipY + 1} Q 0 ${hipY + 5} ${WW - 4} ${hipY + 1} M ${-WW + 8} ${hipY + 8} Q 0 ${hipY + 11} ${WW - 8} ${hipY + 8}`} fill="none" stroke="#00000035" strokeWidth={2.5} />
          <ellipse cx={cxF + (towards > 0 ? 16 : -8)} cy={hipY + 4} rx={9} ry={8} fill={c.sash} {...st} strokeWidth={LINE * 0.8} />
          <path d={`M ${cxF + (towards > 0 ? 12 : -12)} ${hipY + 10} L ${cxF + (towards > 0 ? 6 : -18)} ${hipY + 50} L ${cxF + (towards > 0 ? 18 : -6)} ${hipY + 48} Z M ${cxF + (towards > 0 ? 20 : -4)} ${hipY + 10} L ${cxF + (towards > 0 ? 28 : 6)} ${hipY + 42} L ${cxF + (towards > 0 ? 34 : 12)} ${hipY + 38} Z`} fill={c.sash} {...st} strokeWidth={LINE * 0.8} />
          {/* ---- a longer neck for adult proportions (tall), the collar line over its foot */}
          {neckN > 0 && (
            <g>
              <path d={`M ${-17 + turn * 3} ${shY - 32 - neckN} L ${-19 + turn * 2} ${shY + 4} Q ${turn * 2} ${shY + 10} ${19 + turn * 2} ${shY + 4} L ${17 + turn * 3} ${shY - 32 - neckN} Z`} fill={c.skinShade} {...st} />
              {towards < 0 && <path d={`M -7 ${shY - 24 - neckN} Q -5 ${shY - 10} -8 ${shY} M 7 ${shY - 24 - neckN} Q 5 ${shY - 10} 8 ${shY}`} fill="none" stroke="#00000030" strokeWidth={3} strokeLinecap="round" />}
              <path d={`M ${-26 + turn * 2} ${shY + 2} Q ${turn * 2} ${shY + 14} ${26 + turn * 2} ${shY + 2}`} fill="none" stroke={OUT} strokeWidth={LINE * 0.8} strokeLinecap="round" />
            </g>
          )}
          {/* ---- head: front = the detailed front face (FrontFace), back = back of the head */}
          {towards > 0 ? (
            <MusafirFront
              x={turn * 6}
              y={shY + 85 + nod - neckN}
              s={0.4}
              headOnly
              look={c}
              pose={{ t: p.time, eyeOpen: p.eyeOpen, mouth: p.mouth, talk: p.talk ?? 0, brow: p.brow, lookX: clamp(turn * 0.6 + p.look * 0.2, -1, 1), lookY: clamp(p.headTilt / 40, -0.6, 0.6), turn: turn * 0.9, tilt: roll * 2 }}
            />
          ) : (
            <g transform={`translate(${-turn * 4} ${shY - 45 + nod * 0.5 - neckN})`}>
              <BackHeadBig c={c} t={p.time} />
            </g>
          )}
          {[-1, 1].map((sd) => (!behind(sd < 0 ? armL : armR, sd) ? arm(sd < 0 ? armL : armR, sd, sd < 0 ? holdL : holdR) : null))}
        </g>
      </g>
    </g>
  );
};

/** Seen from above: local +x = the way he faces. */
const TopDown: React.FC<{ p: MusafirPose; c: Look }> = ({ p, c }) => {
  const bw = c.build ?? 1;
  const z = Math.sin(p.step) * p.walk;
  const sw = Math.sin(p.step) * p.walk; // arms swing opposite to legs
  const fwdF = Math.sin(rad(p.armF[0])) * 30;
  const fwdB = Math.sin(rad(p.armB[0])) * 30;
  return (
    <g transform={`scale(1 ${bw})`}>
      <ellipse cx={0} cy={0} rx={62} ry={92} fill="#1a1008" opacity={0.18} transform="translate(10 12)" />
      {/* feet peek out in front / behind */}
      <ellipse cx={12 + z * 30} cy={20} rx={20} ry={10} fill={c.sandal} {...st} />
      <ellipse cx={12 - z * 30} cy={-20} rx={20} ry={10} fill={c.sandal} {...st} />
      {/* robe skirt (wider than the shoulders at the hem) */}
      <ellipse cx={0} cy={0} rx={44} ry={70} fill={c.robeShade} {...st} />
      {/* arms */}
      <g>
        <ellipse cx={2 - sw * 16 + fwdB * 0.6} cy={-78} rx={26 + Math.abs(fwdB) * 0.3} ry={15} fill={c.robe} {...st} />
        <circle cx={26 - sw * 20 + fwdB} cy={-80} r={10} fill={c.skin} {...st} />
        <ellipse cx={2 + sw * 16 + fwdF * 0.6} cy={78} rx={26 + Math.abs(fwdF) * 0.3} ry={15} fill={c.robe} {...st} />
        <circle cx={26 + sw * 20 + fwdF} cy={80} r={10} fill={c.skin} {...st} />
      </g>
      {/* shoulders: the hero's colours read from above (vest / shawl / shoulder cloth) */}
      <ellipse cx={0} cy={0} rx={32} ry={76} fill={c.shawl ?? c.vest ?? c.robe} {...st} />
      {c.vest && !c.shawl && <path d="M 30 -16 Q 36 0 30 16 L 8 10 Q 12 0 8 -10 Z" fill={c.robe} {...st} strokeWidth={2.5} />}
      {c.shoulderCloth && <path d="M -26 30 Q 0 20 26 30 L 22 70 Q 0 76 -22 66 Z" fill={c.shoulderCloth} {...st} />}
      <path d="M -20 -60 Q -30 0 -20 60" fill="none" stroke="#00000022" strokeWidth={8} strokeLinecap="round" />
      {/* face edge in front: nose + beard show which way he looks */}
      {c.beardLength > 0.05 && c.headwear !== "scarf" && <path d="M 30 -24 Q 54 0 30 24 Z" fill={c.beard} {...st} strokeWidth={2.5} />}
      <ellipse cx={44} cy={0} rx={9} ry={7} fill={c.skin} {...st} strokeWidth={2.5} />
      {/* head */}
      {c.headwear === "turban" ? (
        <g>
          <circle cx={4} cy={0} r={40} fill={c.turban} {...st} />
          <path d="M 4 -30 A 30 30 0 1 1 -24 8 M 4 -18 A 18 18 0 1 1 -12 6 M 4 -6 A 7 7 0 1 1 -2 2" fill="none" stroke={c.turbanShade} strokeWidth={5} strokeLinecap="round" />
          {c.crown && <circle cx={4} cy={0} r={22} fill="none" stroke={c.crown} strokeWidth={8} />}
        </g>
      ) : c.headwear === "cap" ? (
        <g>
          <circle cx={2} cy={0} r={36} fill={c.beard} {...st} />
          <circle cx={0} cy={0} r={28} fill={c.turban} {...st} />
          <circle cx={0} cy={0} r={6} fill={c.turbanShade} />
        </g>
      ) : c.headwear === "scarf" ? (
        <g>
          <ellipse cx={-4} cy={0} rx={46} ry={42} fill={c.turban} {...st} />
          <path d="M -44 -10 Q 0 -16 30 -20 M -44 10 Q 0 16 30 20" fill="none" stroke={c.turbanShade} strokeWidth={5} strokeLinecap="round" />
        </g>
      ) : (
        <g>
          <circle cx={2} cy={0} r={36} fill={(c.hair ?? 1) >= 0.1 ? c.beard : c.skin} {...st} />
          {(c.hair ?? 1) < 0.1 && <ellipse cx={-6} cy={-8} rx={12} ry={8} fill="#fff" opacity={0.35} />}
          {(c.hair ?? 1) >= 0.1 && <path d="M 30 0 Q 0 -6 -26 -18 M 30 0 Q 0 6 -26 18" fill="none" stroke="#00000033" strokeWidth={4} strokeLinecap="round" />}
        </g>
      )}
    </g>
  );
};

/**
 * The Musafir in any view. s = pixel height (pxPerM × height in m). Draws at (0, 0) = feet; the top view is drawn
 * at topDx/topDy (offset to the projected shoulder point) with its own scale sTop.
 */
export const MusafirAny: React.FC<{
  s: number;
  v: ViewInfo;
  look?: Partial<Look>;
  pose: Partial<MusafirPose>;
  light?: "l" | "r";
  noShadow?: boolean;
  holdF?: React.ReactNode;
  holdB?: React.ReactNode;
  topDx?: number;
  topDy?: number;
  sTop?: number;
  /** arms swing with the stride (default true) */
  swing?: boolean;
}> = ({ s, v, look, pose, light, noShadow, holdF, holdB, topDx = 0, topDy = 0, sTop, swing = true }) => {
  const c: Look = { ...DEF_LOOK, ...look };
  const p0: MusafirPose = { ...BASE_POSE, ...pose };
  const p = swing ? swingArms(p0) : p0;
  const k = s / (370 + TALL_EXTRA * clamp(c.tall ?? 0)); // a tall look keeps the same total height: the head gets relatively smaller
  const up = v.topMix < 0.999;
  const top = v.topMix > 0.001;
  const cel = light ? `url(#cel${light === "l" ? "R" : "L"})` : undefined;
  // props only the old side puppet can draw (hoe, leather sock) keep it; everything else uses the painted profile
  const legacy = p.hold === "hoe" || p.khuff !== "none" || p.pour;
  return (
    <g>
      {up && (
        <g opacity={1 - v.topMix} transform={`scale(1 ${v.squashY})`}>
          {[v.view, v.next].map((view, i) => {
            if (i === 1 && view === v.view) return null;
            const o = i === 0 ? 1 - clamp((v.mixK - 0.5) * 2) : clamp(v.mixK * 2);
            if (o <= 0.001) return null;
            return (
              <g key={view} opacity={o}>
                {view === "side" ? (
                  legacy ? (
                    <Musafir x={0} y={0} scale={k} flip={v.flip} look={c} pose={p} light={light} noShadow={noShadow} holdF={holdF} holdB={holdB} />
                  ) : (
                    <g filter={cel} transform={`scale(${v.flip ? -k : k} ${k})`}>
                      <SideBody p={p} c={c} shadeBack={(light ?? "r") === "r" ? !v.flip : v.flip} noShadow={noShadow} holdF={holdF} holdB={holdB} />
                    </g>
                  )
                ) : (
                  <g filter={cel} transform={`scale(${k})`}>
                    <Upright p={p} c={c} towards={view === "front" ? 1 : -1} turn={v.turn} noShadow={noShadow} holdF={holdF} holdB={holdB} light={light} />
                  </g>
                )}
              </g>
            );
          })}
        </g>
      )}
      {top && (
        <g opacity={v.topMix} transform={`translate(${topDx} ${topDy}) rotate(${v.topAngle}) scale(${(sTop ?? s) / 370})`}>
          <TopDown p={p} c={c} />
        </g>
      )}
    </g>
  );
};
