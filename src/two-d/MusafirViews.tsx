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

export type PuppetView = "side" | "front" | "back" | "top";
export type ViewInfo = {
  view: PuppetView;
  /** side view: face screen-left */
  flip: boolean;
  /** front/back: -1..1, 3/4 turn (+ = facing screen-right) */
  turn: number;
  /** 0.78..1: horizontal squash while the card turns from one view to the next */
  squashX: number;
  /** vertical foreshortening of the upright card when the camera looks down */
  squashY: number;
  /** 0..1 cross-fade from the upright card to the top view (camera high above) */
  topMix: number;
  /** top view: screen angle (degrees) of the way he faces */
  topAngle: number;
};

export const SIDE_VIEW: ViewInfo = { view: "side", flip: false, turn: 0, squashX: 1, squashY: 1, topMix: 0, topAngle: 0 };

const DEF_LOOK: Look = { skin: "#e2a774", skinShade: "#c98c5c", robe: "#f4ead6", robeShade: "#dccbaa", sash: "#b5643c", turban: "#ffffff", turbanShade: "#e2ddd2", beard: "#4a3426", sandal: "#7a4b2c", khuff: "#8f5a33", water: "#8fd3f0", headwear: "turban", beardLength: 1 };
const st = { stroke: OUT, strokeWidth: LINE, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a: number, b: number, v: number) => {
  const k = clamp((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const rad = (d: number) => (d * Math.PI) / 180;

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
  const view: PuppetView = phi < 55 ? "front" : phi > 125 ? "back" : "side";
  const edge = Math.min(Math.abs(phi - 55), Math.abs(phi - 125));
  const turn = view === "front" ? sgn * clamp(phi / 55) * 0.9 : view === "back" ? sgn * clamp((180 - phi) / 55) * 0.9 : 0;
  const elev = (Math.atan2(camPos[1] - (at[1] + 1.0), hd) * 180) / Math.PI;
  return {
    view,
    flip: screenDx < 0,
    turn,
    squashX: 0.78 + 0.22 * smooth(0, 9, edge),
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

/** A tapered limb segment from (x1, y1) width w1 to (x2, y2) width w2, rounded ends. */
const seg = (x1: number, y1: number, x2: number, y2: number, w1: number, w2: number) => {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const l = Math.hypot(dx, dy) || 1e-3;
  const nx = -dy / l;
  const ny = dx / l;
  const a = [x1 + (nx * w1) / 2, y1 + (ny * w1) / 2];
  const b = [x2 + (nx * w2) / 2, y2 + (ny * w2) / 2];
  const c = [x2 - (nx * w2) / 2, y2 - (ny * w2) / 2];
  const d = [x1 - (nx * w1) / 2, y1 - (ny * w1) / 2];
  return `M ${a[0]} ${a[1]} L ${b[0]} ${b[1]} Q ${x2 + (dx / l) * w2 * 0.5} ${y2 + (dy / l) * w2 * 0.5} ${c[0]} ${c[1]} L ${d[0]} ${d[1]} Q ${x1 - (dx / l) * w1 * 0.5} ${y1 - (dy / l) * w1 * 0.5} ${a[0]} ${a[1]} Z`;
};

/** One arm seen from the front (towards = +1) or the back (towards = -1). side = -1 screen-left, +1 screen-right. */
const FrontArm: React.FC<{ sx: number; sy: number; a: [number, number]; side: number; towards: number; c: Look; grip?: boolean; held?: React.ReactNode }> = ({ sx, sy, a, side, towards, c, grip, held }) => {
  const t1 = rad(a[0]);
  const t2 = rad(a[0] + a[1]);
  const ex = sx + side * 6 - side * 20 * Math.sin(t1);
  const ey = sy + 62 * Math.cos(t1);
  const hx = ex - side * 14 * Math.sin(t2);
  const hy = ey + 60 * Math.cos(t2);
  const near = 1 + 0.2 * Math.sin(t2) * towards; // a hand reaching to the camera looks bigger
  const robe = towards < 0 ? c.robeShade : c.robe;
  return (
    <g>
      <path d={seg(sx, sy, ex, ey, 30, 27)} fill={robe} {...st} />
      <path d={seg(ex, ey, hx, hy, 27, 40 * near)} fill={robe} {...st} />
      {held && <g transform={`translate(${hx} ${hy + 8})`}>{held}</g>}
      {towards > 0 || Math.sin(t2) < 0.6 ? (
        grip || held ? (
          <ellipse cx={hx} cy={hy + 10} rx={13 * near} ry={12 * near} fill={c.skin} {...st} />
        ) : (
          <g>
            <ellipse cx={hx} cy={hy + 12} rx={11 * near} ry={14 * near} fill={c.skin} {...st} />
            <path d={`M ${hx - 4 * near} ${hy + 18 * near} l 0 6 M ${hx + 3 * near} ${hy + 19 * near} l 0 6`} stroke={OUT} strokeWidth={2} strokeLinecap="round" />
          </g>
        )
      ) : null}
    </g>
  );
};

/** Back of the head (for the back view), same scale as the side puppet's head. Centre (0, 0). */
const BackHeadBig: React.FC<{ c: Look }> = ({ c }) => {
  const hairCol = c.beard;
  if (c.headwear === "scarf")
    return (
      <g>
        <path d="M -52 -10 Q -56 -66 0 -70 Q 56 -66 52 -10 Q 56 40 70 62 L -70 62 Q -56 40 -52 -10 Z" fill={c.turban} {...st} />
        <path d="M -24 -56 Q -36 0 -30 56 M 24 -56 Q 36 0 30 56 M 0 -66 L 0 58" fill="none" stroke={c.turbanShade} strokeWidth={5} strokeLinecap="round" />
      </g>
    );
  return (
    <g>
      <rect x={-17} y={22} width={34} height={30} rx={8} fill={c.skinShade} {...st} />
      <ellipse cx={-45} cy={4} rx={8} ry={13} fill={c.skinShade} {...st} strokeWidth={2.5} />
      <ellipse cx={45} cy={4} rx={8} ry={13} fill={c.skinShade} {...st} strokeWidth={2.5} />
      <ellipse cx={0} cy={0} rx={43} ry={49} fill={c.headwear === "none" ? ((c.hair ?? 1) < 0.1 ? c.skin : hairCol) : c.skinShade} {...st} />
      {c.headwear !== "none" && <path d="M -36 24 Q 0 36 36 24 Q 28 40 0 44 Q -28 40 -36 24 Z" fill={hairCol} opacity={0.45} />}
      {c.headwear === "none" && (c.hair ?? 1) >= 0.1 && <path d="M -26 30 Q 0 40 26 30 M -32 -10 Q -10 -30 0 -40 M 10 -38 Q 26 -20 32 -6" fill="none" stroke="#00000033" strokeWidth={4} strokeLinecap="round" />}
      {c.headwear === "none" && (c.hair ?? 1) < 0.1 && <ellipse cx={-12} cy={-24} rx={12} ry={8} fill="#fff" opacity={0.35} />}
      {c.headwear === "turban" && (
        <>
          <path d="M -50 18 Q -60 -66 0 -72 Q 60 -66 50 18 Q 24 6 0 6 Q -24 6 -50 18 Z" fill={c.turban} {...st} />
          <path d="M -46 -16 Q 0 -40 46 -16 M -40 -40 Q 0 -60 40 -40" fill="none" stroke={c.turbanShade} strokeWidth={4.5} strokeLinecap="round" />
          <path d="M -12 -2 Q -4 -30 10 -62" fill="none" stroke={c.turbanShade} strokeWidth={4} strokeLinecap="round" />
          {/* the turban's tail (shamla) down the back: you see at once that this is his back */}
          <path d="M -4 4 Q -14 40 -10 84 L 16 86 Q 18 40 12 4 Z" fill={c.turban} {...st} />
          <path d="M 2 14 Q -2 50 2 80" fill="none" stroke={c.turbanShade} strokeWidth={4} strokeLinecap="round" />
          {c.crown && <path d="M -30 -64 L -24 -86 L -10 -70 L 0 -92 L 10 -70 L 24 -86 L 30 -64 Z" fill={c.crown} {...st} />}
        </>
      )}
      {c.headwear === "cap" && <path d="M -44 -14 Q -42 -56 0 -58 Q 42 -56 44 -14 Q 0 -24 -44 -14 Z" fill={c.turban} {...st} />}
    </g>
  );
};

/** Full body facing the camera (towards = 1) or walking away (towards = -1). */
const Upright: React.FC<{ p: MusafirPose; c: Look; towards: 1 | -1; turn: number; noShadow?: boolean; holdF?: React.ReactNode; holdB?: React.ReactNode }> = ({ p, c, towards, turn, noShadow, holdF, holdB }) => {
  const bw = c.build ?? 1;
  const k = p.kneel;
  const hipY = -165 + k * 92;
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
  const HW = (74 + k * 36) * tw; // hem half width
  const lean = clamp((p.lean + (c.stoop ?? 0)) / 60, -0.5, 1);
  const torsoK = 1 - 0.18 * Math.max(0, lean); // leaning forward shortens the torso seen from the front
  const shY = hipY + (-298 - -165) * torsoK; // shoulder line
  const nod = p.headTilt * 0.35 * towards;
  const farSide = turn > 0.35 ? 1 : turn < -0.35 ? -1 : 0; // screen side of the far arm in a 3/4 view
  const armR = towards > 0 ? p.armF : p.armB;
  const armL = towards > 0 ? p.armB : p.armF;
  const holdR = towards > 0 ? holdF : holdB;
  const holdL = towards > 0 ? holdB : holdF;
  const behind = (a: [number, number], side: number) => (towards < 0 ? a[0] > 35 : false) || side === farSide;
  const arm = (a: [number, number], side: number, held?: React.ReactNode) => (
    <FrontArm key={side} sx={side * (SW - 10)} sy={shY + 12} a={a} side={side} towards={towards} c={c} grip={p.grip} held={held} />
  );
  const foot = (x: number, z: number, lift: number) => {
    const s = 1 + 0.14 * z;
    const y = -6 + z * 7 - lift * 10;
    return towards > 0 ? (
      <g>
        <ellipse cx={x + turn * z * 10} cy={y} rx={16 * s} ry={9 * s} fill={c.sandal} {...st} />
        <path d={`M ${x + turn * z * 10 - 8 * s} ${y - 2} q ${8 * s} -5 ${16 * s} 0`} fill="none" stroke="#00000044" strokeWidth={3} strokeLinecap="round" />
      </g>
    ) : (
      <g>
        <ellipse cx={x} cy={y - lift * 6} rx={14 * s} ry={(8 + lift * 6) * s} fill={lift > 0.3 ? "#3a2618" : c.sandal} {...st} />
        <ellipse cx={x} cy={y - lift * 6 - 6} rx={9 * s} ry={4} fill={c.skinShade} opacity={0.9} />
      </g>
    );
  };
  const skirtL = hem + zL * 5;
  const skirtR = hem + zR * 5;
  return (
    <g>
      {!noShadow && <ellipse cx={0} cy={2} rx={70 + k * 20} ry={12} fill="#2a1a10" opacity={0.25} />}
      {k < 0.5 && foot(-20 * bw, zL, liftL)}
      {k < 0.5 && foot(20 * bw, zR, liftR)}
      <g transform={`translate(${shift} ${bob}) rotate(${roll} 0 ${hipY})`}>
        <g transform={`scale(${bw} 1)`}>
          {[-1, 1].map((sd) => (behind(sd < 0 ? armL : armR, sd) ? arm(sd < 0 ? armL : armR, sd, sd < 0 ? holdL : holdR) : null))}
          {/* skirt of the robe: hem swings with the legs, the forward knee pushes the cloth */}
          <path d={`M ${-WW} ${hipY + 6} C ${-WW - 8} ${hipY + 70} ${-HW + 2} ${skirtL - 40} ${-HW} ${skirtL} Q 0 ${hem + 9} ${HW} ${skirtR} C ${HW - 2} ${skirtR - 40} ${WW + 8} ${hipY + 70} ${WW} ${hipY + 6} Z`} fill={towards > 0 ? c.robe : c.robeShade} {...st} />
          <path d={`M ${-14 + cxF} ${hipY + 24} Q ${-22 + zL * 6} ${(hipY + hem) / 2} ${-24 + zL * 4} ${hem - 4}`} fill="none" stroke={towards > 0 ? c.robeShade : "#00000030"} strokeWidth={4} strokeLinecap="round" />
          <path d={`M ${14 + cxF} ${hipY + 24} Q ${22 + zR * 6} ${(hipY + hem) / 2} ${24 + zR * 4} ${hem - 4}`} fill="none" stroke={towards > 0 ? c.robeShade : "#00000030"} strokeWidth={4} strokeLinecap="round" />
          {[zL, zR].map((z, i) => (z > 0.2 ? <ellipse key={i} cx={(i ? 26 : -26) + cxF * 0.5} cy={(hipY + hem) / 2 + 8} rx={16} ry={30} fill="#ffffff" opacity={0.16 * z} /> : null))}
          {/* torso */}
          <path d={`M ${-WW} ${hipY + 10} C ${-WW - 6} ${hipY - 40} ${-SW - 4} ${shY + 40} ${-SW + 6} ${shY + 8} Q 0 ${shY - 12} ${SW - 6} ${shY + 8} C ${SW + 4} ${shY + 40} ${WW + 6} ${hipY - 40} ${WW} ${hipY + 10} Z`} fill={towards > 0 ? c.robe : c.robeShade} {...st} />
          {towards > 0 ? (
            <>
              <path d={`M ${cxF} ${shY + 6} L ${cxF} ${hipY - 6}`} stroke={c.robeShade} strokeWidth={4} />
              {[0.2, 0.42, 0.64].map((u) => (
                <circle key={u} cx={cxF} cy={shY + (hipY - shY) * u} r={3.5} fill={c.sash} stroke={OUT} strokeWidth={1.5} />
              ))}
              <path d={`M ${-SW + 18} ${shY + 30} Q ${-SW + 10} ${(shY + hipY) / 2} ${-WW + 6} ${hipY - 10}`} fill="none" stroke={c.robeShade} strokeWidth={7} strokeLinecap="round" opacity={0.7} />
            </>
          ) : (
            <path d={`M ${cxF} ${shY + 10} L ${cxF} ${hipY}`} stroke="#00000030" strokeWidth={4} />
          )}
          {c.vest &&
            (towards > 0 ? (
              <>
                <path d={`M ${-SW + 6} ${shY + 8} C ${-SW - 4} ${shY + 40} ${-WW - 6} ${hipY - 40} ${-WW} ${hipY + 10} L ${cxF - 14} ${hipY + 10} Q ${cxF - 10} ${shY + 60} ${cxF - 24} ${shY - 2} Z`} fill={c.vest} {...st} />
                <path d={`M ${SW - 6} ${shY + 8} C ${SW + 4} ${shY + 40} ${WW + 6} ${hipY - 40} ${WW} ${hipY + 10} L ${cxF + 14} ${hipY + 10} Q ${cxF + 10} ${shY + 60} ${cxF + 24} ${shY - 2} Z`} fill={c.vest} {...st} />
                {[0.3, 0.55].map((u) => (
                  <circle key={u} cx={cxF + 18} cy={shY + (hipY - shY) * u} r={3.5} fill="#d9b25a" stroke={OUT} strokeWidth={1.5} />
                ))}
              </>
            ) : (
              <>
                <path d={`M ${-WW} ${hipY + 10} C ${-WW - 6} ${hipY - 40} ${-SW - 4} ${shY + 40} ${-SW + 6} ${shY + 8} Q 0 ${shY - 6} ${SW - 6} ${shY + 8} C ${SW + 4} ${shY + 40} ${WW + 6} ${hipY - 40} ${WW} ${hipY + 10} Z`} fill={c.vest} {...st} />
                <path d={`M ${cxF} ${shY + 4} L ${cxF} ${hipY + 6}`} stroke="#00000040" strokeWidth={3} />
              </>
            ))}
          {c.shawl && (
            <path d={`M ${-SW - 2} ${shY + 34} Q ${-SW + 4} ${shY - 6} 0 ${shY - 10} Q ${SW - 4} ${shY - 6} ${SW + 2} ${shY + 34} ${towards > 0 ? `L ${SW - 16} ${hipY - 20} L ${cxF + 22} ${shY + 20} Q 0 ${shY + 8} ${cxF - 22} ${shY + 20} L ${-SW + 16} ${hipY - 20}` : `Q 0 ${shY + 90} ${-SW - 2} ${shY + 34}`} Z`} fill={c.shawl} {...st} />
          )}
          {c.shoulderCloth && <path d={`M ${-SW + 4} ${shY + 6} Q ${-SW + 30} ${shY - 8} ${-10} ${shY + 2} L ${-26} ${hipY - 30} Q ${-SW + 4} ${hipY - 20} ${-SW} ${shY + 50} Z`} fill={c.shoulderCloth} {...st} />}
          <rect x={-WW - 3} y={hipY - 6} width={(WW + 3) * 2} height={20} rx={8} fill={c.sash} {...st} />
          {towards > 0 && <path d={`M ${cxF + 16} ${hipY + 12} L ${cxF + 22} ${hipY + 46} L ${cxF + 8} ${hipY + 46} Z`} fill={c.sash} {...st} />}
          {/* head: front = the detailed front face (FrontFace), back = back of the head */}
          {towards > 0 ? (
            <MusafirFront
              x={turn * 6}
              y={shY + 85 + nod}
              s={0.4}
              headOnly
              look={c}
              pose={{ t: p.time, eyeOpen: p.eyeOpen, mouth: p.mouth, talk: p.talk ?? 0, brow: p.brow, lookX: clamp(turn * 0.6 + p.look * 0.2, -1, 1), lookY: clamp(p.headTilt / 40, -0.6, 0.6), turn: turn * 0.9, tilt: roll * 2 }}
            />
          ) : (
            <g transform={`translate(${-turn * 4} ${shY - 45 + nod * 0.5})`}>
              <BackHeadBig c={c} />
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
  const k = s / 370;
  const up = v.topMix < 0.999;
  const top = v.topMix > 0.001;
  const cel = light ? `url(#cel${light === "l" ? "R" : "L"})` : undefined;
  return (
    <g>
      {up && (
        <g opacity={1 - v.topMix} transform={`scale(${v.squashX} ${v.squashY})`}>
          {v.view === "side" ? (
            <Musafir x={0} y={0} scale={k} flip={v.flip} look={c} pose={p} light={light} noShadow={noShadow} holdF={holdF} holdB={holdB} />
          ) : (
            <g filter={cel} transform={`scale(${k})`}>
              <Upright p={p} c={c} towards={v.view === "front" ? 1 : -1} turn={v.turn} noShadow={noShadow} holdF={holdF} holdB={holdB} />
            </g>
          )}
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
