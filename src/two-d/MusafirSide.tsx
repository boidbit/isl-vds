// Side view (profile) of the Musafir in the SAME painted style as the front and back views (owner, 2026-12-08:
// "side me character bilkul hi badal gaya"): the same face knobs (jaw, nose, eye shape, lids, brows, lips, beard
// style, moustache, ears, cheeks, marks, hair colour, age), the same clothes detail (vest piping, collar, placket,
// sash knot, hem trim, folds, cuffs, sandals with toes, shalwar cuffs) and the same shading.
// Local units = MusafirViews (feet at 0,0, y down, ~370 = height); faces +x. The head is drawn in FrontFace units
// (face about ±110 × ±125) and scaled 0.4, so its features match the front face size for size.

import React from "react";
import { LINE, OUT } from "./kit";
import type { Look, MusafirPose } from "./Musafir";

// adult proportions for looks with `tall` (owner, 2026-12-16): legs +20 %, torso +10 %, an 18 px neck, same total height
export const TALL_LEG = 0.2;
export const TALL_TORSO = 0.1;
export const TALL_NECK = 18;

const st = { stroke: OUT, strokeWidth: LINE, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const sth = { stroke: OUT, strokeWidth: LINE + 1, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const GOLD = "#d9b25a";
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const rad = (d: number) => (d * Math.PI) / 180;

type Jaw = NonNullable<Look["jaw"]>;
const jawOf = (c: Look): Jaw => c.jaw ?? (c.face === "long" ? "narrow" : c.face === "square" ? "heavy" : c.face === "round" ? "wide" : "soft");
/** chin front x/y, chin bottom x/y, jaw corner x/y (front units, head centre 0,0, face looks to +x) */
const CHIN: Record<Jaw, [number, number, number, number, number, number]> = {
  soft: [96, 96, 58, 124, -34, 104],
  wide: [98, 92, 64, 120, -26, 112],
  narrow: [90, 102, 52, 128, -36, 100],
  pointed: [94, 106, 66, 134, -36, 98],
  heavy: [104, 94, 74, 126, -24, 116],
};
/** nose from the bridge (102,-14) to under the nose (102,36) */
const NOSE: Record<string, string> = {
  medium: "Q 118 4 126 24 Q 122 34 102 36",
  small: "Q 112 10 118 24 Q 114 32 102 36",
  big: "Q 126 0 138 26 Q 132 40 102 38",
  hook: "Q 128 -10 132 12 Q 134 30 118 34 L 102 36",
  button: "Q 110 12 120 20 Q 122 30 102 36",
  broad: "Q 116 6 126 24 Q 128 40 100 38",
  long: "Q 124 14 132 36 Q 124 44 102 40",
  flat: "Q 108 10 114 26 Q 112 34 102 36",
  aquiline: "Q 124 -6 128 16 Q 128 30 104 36",
};
const SHAPE = { round: [1, 1], almond: [1.12, 0.78], heavy: [1.05, 0.72], wide: [0.95, 1.2], narrow: [1.15, 0.6] } as const;

/** Profile head, FrontFace units, centre (0,0), looking to +x. */
export const ProfileHead: React.FC<{ c: Look; p: MusafirPose; uid: string; shadeBack: boolean }> = ({ c, p, uid, shadeBack }) => {
  const [cfx, cfy, cbx, cby, jx, jy] = CHIN[jawOf(c)];
  const hairCol = c.hairColor ?? c.beard;
  const beard = c.beardLength ?? 0;
  const style = c.beardStyle ?? "full";
  const L = beard;
  const talk = p.talk ?? 0;
  const open = talk > 0.06 ? 4 + talk * 14 : p.mouth === "open" ? 12 : p.mouth === "pant" ? 10 : 0;
  const [kx, ky] = SHAPE[c.eyeShape ?? "round"];
  const es = c.eyes ?? 1;
  const eo = Math.max(0.08, p.eyeOpen);
  const lid = clamp(c.lid ?? 0, 0, 0.6);
  const ex = 70;
  const ey = -10;
  const erx = 16 * kx * es;
  const ery = 13 * ky * es * eo;
  const browY = -42 - Math.max(0, p.brow) * 8;
  const browIn = (p.brow < 0 ? -p.brow * 8 : 0) + (c.browStyle === "angry" ? 8 : 0);
  const arch = c.browStyle === "straight" ? 0 : c.browStyle === "soft" ? -12 : -7;
  const ears = c.ears ?? 1;
  const nose = NOSE[c.nose ?? "medium"] ?? NOSE.medium;
  // nose path is written bridge → under-nose; the outline needs under-nose → bridge, so the outline is built in two
  // pieces: a face part (chin up to under the nose) and the nose + brow + skull drawn as one path from the bridge.
  const facePart = `M ${jx} ${jy} Q ${cbx - 50} ${cby + 6} ${cbx} ${cby} Q ${cfx - 4} ${cby - 6} ${cfx} ${cfy} Q ${cfx + 6} ${cfy - 18} 104 70 L ${open ? 100 : 106} ${open ? 60 + open : 62} Q 100 54 108 47 L 102 36`;
  const upper = `M 102 36 ${reverseNose(nose)} Q 108 -26 104 -34 Q 98 -84 62 -112 Q 0 -142 -66 -116 Q -126 -70 -120 4 Q -110 70 ${jx} ${jy}`;
  const outline = `${facePart} ${upper.replace(/^M 102 36 /, "L 102 36 ")} Z`;
  const mouthBack = p.mouth === "smile" ? -6 : p.mouth === "sad" ? 6 : 0;
  const moustache = c.moustache ?? (beard > 0 ? "full" : "none");
  const grey = c.beardGrey;
  const ageW = c.age ?? 0;
  const shadeX = shadeBack ? -60 : 60;
  return (
    <g>
      <defs>
        <clipPath id={`ph${uid}`}>
          <path d={outline} />
        </clipPath>
      </defs>
      {/* neck */}
      <path d="M -40 70 L -50 150 Q 10 170 54 150 L 46 92 Z" fill={c.skinShade} {...sth} />
      {/* scarf (woman's headscarf) goes behind the face and over the neck */}
      {c.headwear === "scarf" && <path d="M 66 -120 Q -20 -170 -112 -100 Q -150 -10 -120 90 Q -100 150 -40 176 L 70 176 Q 40 140 50 110 Q 90 60 92 0 Q 96 -70 66 -120 Z" fill={c.turbanShade} {...sth} />}
      {/* ear */}
      {c.headwear !== "scarf" && (
        <g transform={`translate(-26 -2) scale(${ears})`}>
          <ellipse cx={0} cy={0} rx={20} ry={32} fill={c.skinShade} {...sth} strokeWidth={4} />
          <path d="M 8 -18 Q -10 -16 -8 4 Q -6 16 6 18" fill="none" stroke={OUT} strokeWidth={3} strokeLinecap="round" opacity={0.7} />
        </g>
      )}
      {/* skin */}
      <path d={outline} fill={c.skin} {...sth} />
      <g clipPath={`url(#ph${uid})`}>
        <ellipse cx={shadeX} cy={10} rx={80} ry={150} fill={c.skinShade} opacity={0.38} />
        <ellipse cx={60} cy={-40} rx={46} ry={36} fill="#fff4dc" opacity={0.18} />
        <ellipse cx={70} cy={30} rx={24} ry={16} fill="#fff4dc" opacity={0.14} />
        {c.cheeks === "high" && <path d="M 20 10 Q 46 30 74 22" fill="none" stroke={c.skinShade} strokeWidth={7} strokeLinecap="round" opacity={0.8} />}
        {c.cheeks === "hollow" && <ellipse cx={46} cy={50} rx={22} ry={30} fill={c.skinShade} opacity={0.45} />}
        {beard === 0 && moustache === "none" && <ellipse cx={58} cy={36} rx={20} ry={12} fill="#e88a7a" opacity={0.3} />}
      </g>
      {/* nostril */}
      <path d="M 104 30 q 8 -2 10 -8" fill="none" stroke={OUT} strokeWidth={3} strokeLinecap="round" opacity={0.75} />
      {/* eye */}
      <g transform={`rotate(${-(c.eyeTilt ?? 0)} ${ex} ${ey})`}>
        <path d={`M ${ex - erx} ${ey} Q ${ex} ${ey - ery * 1.5} ${ex + erx * 0.9} ${ey - 2} Q ${ex} ${ey + ery * 1.1} ${ex - erx} ${ey} Z`} fill="#fffaf0" {...sth} strokeWidth={3.5} />
        {p.eyeOpen > 0.3 && !(c.blind && c.blind > 0.5) && (
          <g>
            <ellipse cx={ex + erx * 0.45 + p.look * 3} cy={ey - 1} rx={5.5 * es} ry={Math.min(9 * es, ery * 0.9)} fill={c.iris ?? "#4a2e1c"} />
            <ellipse cx={ex + erx * 0.5 + p.look * 3} cy={ey - 1} rx={3 * es} ry={Math.min(5 * es, ery * 0.6)} fill="#120c08" />
            <circle cx={ex + erx * 0.35 + p.look * 3} cy={ey - 4} r={2} fill="#fff" />
          </g>
        )}
        {lid > 0.02 && <path d={`M ${ex - erx} ${ey} Q ${ex} ${ey - ery * 1.5} ${ex + erx * 0.9} ${ey - 2} Q ${ex} ${ey - ery * (1.4 - lid * 2.4)} ${ex - erx} ${ey} Z`} fill={c.skin} />}
        <path d={`M ${ex - erx - 2} ${ey - 1} Q ${ex} ${ey - ery * 1.6 - 3} ${ex + erx + 2} ${ey - 3}`} fill="none" stroke={OUT} strokeWidth={5} strokeLinecap="round" />
        {ageW > 0.2 && <path d={`M ${ex - erx - 6} ${ey - 6} l -10 -4 M ${ex - erx - 6} ${ey} l -11 1 M ${ex - erx - 6} ${ey + 6} l -9 5`} stroke="#3b1d12" strokeWidth={2.4} strokeLinecap="round" opacity={0.5 + ageW * 0.3} />}
      </g>
      {/* brow */}
      <path d={`M ${46} ${browY + 6} Q ${70} ${browY + arch} ${98} ${browY + browIn}`} fill="none" stroke={hairCol} strokeWidth={10 * (c.brows ?? 1)} strokeLinecap="round" />
      {c.scar && <path d="M 76 -60 L 90 -26 M 80 -50 l 7 -3 M 84 -40 l 7 -3" stroke="#8a4a3a" strokeWidth={4} strokeLinecap="round" opacity={0.8} />}
      {c.mole && <circle cx={58} cy={32} r={4.5} fill="#4a2a1a" />}
      {ageW > 0.1 && (
        <g fill="none" stroke="#3b1d12" strokeLinecap="round" opacity={Math.min(0.8, 0.3 + ageW * 0.5)} strokeWidth={2.4 + ageW}>
          <path d="M 60 -78 Q 80 -82 92 -74 M 56 -66 Q 76 -70 90 -62" />
          <path d="M 92 40 Q 82 56 88 72" />
        </g>
      )}
      {/* mouth + lips */}
      {open ? (
        <path d={`M 104 ${58} Q 94 ${60 + open} 104 ${62 + open} L 92 ${60 + open * 0.6} Z`} fill="#6e1f1f" {...sth} strokeWidth={3} />
      ) : (
        <>
          <path d={`M 106 ${56} Q 96 ${57} 88 ${55 + mouthBack}`} fill="none" stroke={OUT} strokeWidth={c.lips === "thin" ? 3 : 4} strokeLinecap="round" />
          {c.lips === "full" && <path d="M 106 58 Q 100 68 92 62 Z" fill="#a85a50" opacity={0.7} />}
        </>
      )}
      {/* beard: the same style as the front view */}
      {beard > 0 && style !== "goatee" && style !== "chinstrap" && (
        <g opacity={style === "short" ? 0.62 : 1}>
          <path
            d={
              style === "long"
                ? `M -16 -26 Q 2 -28 8 8 Q 40 42 90 52 Q 106 60 104 70 Q 108 ${100 + 30 * L} ${84} ${130 + 60 * L} Q 60 ${150 + 70 * L} 40 ${136 + 40 * L} Q -10 ${120 + 16 * L} ${jx - 6} ${jy} Q -30 40 -16 -26 Z`
                : style === "boxed"
                  ? `M -16 -26 Q 2 -28 8 8 Q 40 42 90 52 Q 106 60 104 70 L 104 ${126 + 26 * L} L 20 ${134 + 26 * L} Q -14 ${120 + 10 * L} ${jx - 6} ${jy} Q -30 40 -16 -26 Z`
                  : `M -16 -26 Q 2 -28 8 8 Q 40 42 90 52 Q 106 60 104 70 Q 108 ${92 + 20 * (style === "short" ? 0 : L)} 98 ${108 + 26 * (style === "short" ? 0 : L)} Q 76 ${134 + 34 * (style === "short" ? 0 : L)} 36 ${134 + 26 * (style === "short" ? 0 : L)} Q -10 ${122 + 12 * (style === "short" ? 0 : L)} ${jx - 6} ${jy} Q -30 40 -16 -26 Z`
            }
            fill={c.beard}
            {...sth}
            strokeWidth={style === "short" ? 0 : 4}
          />
          <g fill="none" strokeLinecap="round" stroke={grey ? "#aeb8c2" : "#00000055"} strokeWidth={3.2} opacity={0.9}>
            <path d={`M 0 0 Q 4 50 20 ${100 + 20 * L} M 20 20 Q 30 70 44 ${110 + 24 * L} M 44 44 Q 54 80 64 ${116 + 24 * L} M 70 56 Q 80 90 84 ${110 + 24 * L} M -14 40 Q -4 80 6 ${106 + 14 * L}`} />
          </g>
          {grey && <path d={`M 30 60 Q 40 90 50 ${110 + 20 * L} M 70 70 Q 78 96 76 ${116 + 20 * L}`} fill="none" stroke="#f1ece4" strokeWidth={5} strokeLinecap="round" />}
          {style === "short" && (
            <g fill={c.beard}>
              {Array.from({ length: 30 }, (_, i) => (
                <circle key={i} cx={-6 + ((i * 37) % 100)} cy={40 + ((i * 53) % 80)} r={2.2} />
              ))}
            </g>
          )}
        </g>
      )}
      {beard > 0 && style === "goatee" && <path d={`M 90 60 Q 108 66 104 90 Q 98 ${118 + 30 * L} 70 ${128 + 24 * L} Q 60 104 80 72 Z`} fill={c.beard} {...sth} strokeWidth={4} />}
      {beard > 0 && style === "chinstrap" && <path d={`M -16 -26 L -4 -26 Q 0 60 40 ${116} Q 76 ${124} 96 ${100} L 100 ${112} Q 80 ${138} 36 ${130} Q -12 ${118} -16 -26 Z`} fill={c.beard} {...sth} strokeWidth={3} />}
      {/* moustache */}
      {moustache === "thin" && <path d="M 110 44 Q 98 46 86 50" fill="none" stroke={c.beard} strokeWidth={6} strokeLinecap="round" />}
      {moustache === "full" && <path d="M 112 42 Q 108 52 96 54 Q 86 54 80 50 Q 92 42 112 42 Z" fill={c.beard} {...sth} strokeWidth={3} />}
      {moustache === "walrus" && <path d="M 114 40 Q 116 66 100 70 Q 86 66 80 52 Q 96 40 114 40 Z" fill={c.beard} {...sth} strokeWidth={3} />}
      {moustache === "handlebar" && <path d="M 112 42 Q 100 52 84 50 Q 70 46 74 32" fill="none" stroke={c.beard} strokeWidth={9} strokeLinecap="round" />}
      {/* headwear */}
      {c.headwear === "turban" && (
        <g>
          {/* the tail (shamla) hangs behind, as in the back view */}
          <path d={`M -96 -10 Q -128 60 ${-120 + Math.sin(p.time * 3.2) * 6} 150 L ${-88 + Math.sin(p.time * 3.2) * 6} 156 Q -86 70 -70 -4 Z`} fill={c.turban} {...sth} />
          <path d={`M -100 30 Q -106 90 ${-104 + Math.sin(p.time * 3.2) * 5} 146`} fill="none" stroke={c.turbanShade} strokeWidth={6} strokeLinecap="round" />
          <path d="M 84 -52 Q 96 -132 -10 -150 Q -120 -150 -136 -40 Q -126 -10 -100 -6 Q -40 -40 40 -46 Q 70 -48 84 -52 Z" fill={c.turban} {...sth} />
          <path d="M 80 -66 Q 0 -60 -128 -28 L -132 -46 Q 0 -80 84 -84 Z" fill={c.turbanShade} opacity={0.75} />
          <path d="M 70 -104 Q 0 -100 -118 -70 L -112 -88 Q 0 -122 60 -124 Z" fill={c.turbanShade} opacity={0.6} />
          <path d="M 84 -74 Q 0 -70 -130 -38 M 66 -114 Q 0 -112 -116 -80" fill="none" stroke={OUT} strokeWidth={2.5} opacity={0.35} />
          <path d="M 30 -48 Q 0 -100 -40 -144" fill="none" stroke={c.turbanShade} strokeWidth={8} strokeLinecap="round" />
          <ellipse cx={20} cy={-120} rx={34} ry={14} fill="#fff" opacity={0.22} />
          {c.crown && <path d="M -50 -140 L -46 -196 L -20 -164 L 0 -210 L 20 -164 L 46 -196 L 50 -140 Z" fill={c.crown} {...sth} />}
        </g>
      )}
      {c.headwear === "cap" && (
        <g>
          <path d="M 76 -70 Q 70 -140 -20 -146 Q -112 -140 -118 -60 Q -20 -86 76 -70 Z" fill={c.turban} {...sth} />
          <path d="M 70 -84 Q -20 -96 -112 -74" fill="none" stroke={c.turbanShade} strokeWidth={6} />
          <path d="M 50 -104 l -14 10 l -14 -10 l -14 10 l -14 -10 l -14 10 l -14 -10 l -14 10 l -14 -10" fill="none" stroke={c.turbanShade} strokeWidth={3} />
        </g>
      )}
      {c.headwear === "scarf" && (
        <g>
          {/* hijab: covers the hair, ear and back of the jaw; only the face shows, framed by the front edge */}
          <path d="M 100 -34 Q 108 -152 -10 -160 Q -132 -154 -140 -40 Q -144 50 -98 112 L -14 112 Q 0 64 34 34 Q 74 2 86 -36 Q 90 -52 100 -34 Z" fill={c.turban} {...sth} />
          <path d="M 92 -40 Q 96 -134 -8 -146 M -40 100 Q -110 40 -118 -40 M -60 -130 Q -100 -60 -84 40" fill="none" stroke={c.turbanShade} strokeWidth={6} strokeLinecap="round" />
          <path d="M 98 -34 Q 86 4 40 34 Q 4 62 -10 112" fill="none" stroke={c.turbanShade} strokeWidth={4} />
        </g>
      )}
      {c.headwear === "none" &&
        ((c.hair ?? 1) > 0.05 ? (
          <g>
            <path d="M 80 -84 Q 60 -132 -20 -136 Q -110 -130 -126 -40 Q -128 20 -108 50 Q -96 0 -76 -20 Q -60 -60 0 -80 Q 50 -90 80 -84 Z" fill={hairCol} {...sth} opacity={Math.min(1, (c.hair ?? 1) * 1.4)} />
            <path d="M 40 -100 Q -20 -110 -90 -70 M 20 -118 Q -40 -120 -100 -90 M -100 -40 Q -110 0 -104 30" fill="none" stroke="#00000033" strokeWidth={4} strokeLinecap="round" />
          </g>
        ) : (
          <ellipse cx={-10} cy={-110} rx={40} ry={16} fill="#fff" opacity={0.45} transform="rotate(-10 -10 -110)" />
        ))}
    </g>
  );
};

/** Reverse a nose path written from the bridge to under the nose (two Q curves + optional L), so the outline can run up. */
function reverseNose(n: string) {
  // tokens: Q x1 y1 x y Q x1 y1 x y [L x y]; start point is the bridge (102,-14)
  const t = n.split(" ");
  const pts: { cmd: string; c?: [number, number]; p: [number, number] }[] = [];
  for (let i = 0; i < t.length; ) {
    if (t[i] === "Q") {
      pts.push({ cmd: "Q", c: [+t[i + 1], +t[i + 2]], p: [+t[i + 3], +t[i + 4]] });
      i += 5;
    } else if (t[i] === "L") {
      pts.push({ cmd: "L", p: [+t[i + 1], +t[i + 2]] });
      i += 3;
    } else i++;
  }
  const starts: [number, number][] = [[102, -14], ...pts.map((q) => q.p)];
  let out = "";
  for (let k = pts.length - 1; k >= 0; k--) {
    const to = starts[k];
    const q = pts[k];
    out += q.cmd === "Q" ? ` Q ${q.c![0]} ${q.c![1]} ${to[0]} ${to[1]}` : ` L ${to[0]} ${to[1]}`;
  }
  // the outline arrives under the nose at (102,36): if the path ended elsewhere, step there first
  const end = starts[starts.length - 1];
  return (end[0] !== 102 || end[1] !== 36 ? `L ${end[0]} ${end[1]}` : "") + out;
}

/** A sandal + foot in profile (toes to +x). */
const SideFoot: React.FC<{ x: number; y: number; c: Look; far?: boolean; tilt?: number }> = ({ x, y, c, far, tilt = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
    {/* shalwar cuff */}
    <path d="M -14 -30 L -12 -10 L 12 -10 L 14 -30 Z" fill={far ? "#00000022" : c.robeShade} {...st} strokeWidth={LINE * 0.8} />
    <path d="M -14 -12 Q -16 -2 -10 0 L 24 0 Q 32 -2 28 -8 Q 18 -14 6 -14 Z" fill={far ? c.skinShade : c.skin} {...st} strokeWidth={2.5} />
    <path d="M -18 0 L 30 0 Q 34 4 28 6 L -16 6 Q -20 4 -18 0 Z" fill={c.sandal} {...st} strokeWidth={2.5} />
    <path d="M 0 -12 Q 6 -4 10 0" fill="none" stroke="#3a2416" strokeWidth={4} strokeLinecap="round" />
    <path d="M 22 -4 l 0 3 M 26 -4 l 0 3" stroke={OUT} strokeWidth={1.5} strokeLinecap="round" />
  </g>
);

/** One arm in profile: continuous sleeve, creases, bell cuff, hand with thumb. a = [shoulder, elbow] degrees, + forward/up. */
const SideArm: React.FC<{ x: number; y: number; a: [number, number]; c: Look; far?: boolean; grip?: boolean; held?: React.ReactNode }> = ({ x, y, a, c, far, grip, held }) => {
  const t1 = rad(a[0]);
  const t2 = rad(a[0] + a[1]);
  const ex = x + 62 * Math.sin(t1);
  const ey = y + 62 * Math.cos(t1);
  const hx = ex + 54 * Math.sin(t2);
  const hy = ey + 54 * Math.cos(t2);
  const W = 30;
  const d = `M ${x} ${y} L ${ex} ${ey} L ${hx} ${hy}`;
  const robe = far ? c.robeShade : c.robe;
  const skin = far ? c.skinShade : c.skin;
  const ang = (Math.atan2(hy - ey, hx - ex) * 180) / Math.PI - 90;
  return (
    <g>
      <path d={d} fill="none" stroke={OUT} strokeWidth={W + LINE * 2} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={robe} strokeWidth={W} strokeLinecap="round" strokeLinejoin="round" />
      {!far && <path d={`M ${x - 6} ${y + 4} L ${ex - 6} ${ey}`} fill="none" stroke={c.robeShade} strokeWidth={9} strokeLinecap="round" opacity={0.7} />}
      <path d={`M ${ex - 8} ${ey - 6} q 8 6 16 2 M ${ex - 6} ${ey + 3} q 6 4 12 1`} fill="none" stroke={far ? "#00000035" : c.robeShade} strokeWidth={3} strokeLinecap="round" />
      <g transform={`translate(${hx - 8 * Math.sin(t2)} ${hy - 8 * Math.cos(t2)}) rotate(${ang})`}>
        <path d="M -15 -6 L -21 10 Q 0 16 21 10 L 15 -6 Z" fill={robe} {...st} strokeWidth={LINE * 0.8} />
      </g>
      {held && <g transform={`translate(${hx} ${hy + 6})`}>{held}</g>}
      <g transform={`translate(${hx} ${hy}) rotate(${ang})`}>
        {grip || held ? (
          <>
            <ellipse cx={0} cy={12} rx={13} ry={12} fill={skin} {...st} />
            <path d="M -8 10 Q 0 14 8 10" fill="none" stroke={OUT} strokeWidth={2} />
            <ellipse cx={10} cy={6} rx={5} ry={7} fill={skin} {...st} strokeWidth={2.5} />
          </>
        ) : (
          <>
            <path d="M -9 2 Q -12 22 -2 30 Q 8 32 10 20 L 10 2 Z" fill={skin} {...st} />
            <ellipse cx={11} cy={10} rx={4.5} ry={8} fill={skin} {...st} strokeWidth={2.5} transform="rotate(-20 11 10)" />
            <path d="M -4 22 l 0 7 M 1 23 l 0 7 M 6 22 l 0 6" stroke={OUT} strokeWidth={1.6} strokeLinecap="round" opacity={0.7} />
          </>
        )}
      </g>
    </g>
  );
};

/** Full body in profile, facing +x. shadeBack = the light comes from the front of him (shade on his back). */
export const SideBody: React.FC<{ p: MusafirPose; c: Look; shadeBack: boolean; noShadow?: boolean; holdF?: React.ReactNode; holdB?: React.ReactNode }> = ({ p, c, shadeBack, noShadow, holdF, holdB }) => {
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, "");
  const bw = c.build ?? 1;
  const k = p.kneel;
  const tall = Math.max(0, Math.min(1, c.tall ?? 0));
  const neckN = TALL_NECK * tall;
  const hipY = -165 * (1 + TALL_LEG * tall * (1 - k)) + k * 92;
  const hem = -14 + k * 4;
  const bob = -Math.abs(Math.sin(p.step)) * 6 * p.walk;
  const sway = Math.sin(p.step) * 10 * p.walk;
  const footF = 18 + Math.sin(p.step) * 26 * p.walk;
  const footB = -12 - Math.sin(p.step) * 26 * p.walk;
  const liftF = Math.max(0, Math.cos(p.step)) * 9 * p.walk;
  const liftB = Math.max(0, -Math.cos(p.step)) * 9 * p.walk;
  const knee = k * 60; // kneeling pushes the cloth forward
  const lean = p.lean + (c.stoop ?? 0);
  const shY = -133 * (1 + TALL_TORSO * tall); // shoulder line, relative to the torso pivot at the hips
  const sh = shadeBack ? -1 : 1; // which half carries the shade (-1 = back half)
  const skirt = `M -44 ${hipY + 6} C -56 ${hipY + 60} ${-72 + sway * 0.4} ${hem - 50} ${-80 + sway} ${hem} Q 0 ${hem + 10} ${82 + sway + knee} ${hem} C ${76 + sway * 0.4 + knee} ${hem - 50} 56 ${hipY + 60} 44 ${hipY + 6} Z`;
  const torso = "M -44 10 C -52 -40 -50 -100 -36 -124 Q 0 -138 34 -126 C 50 -108 52 -50 44 10 Z";
  return (
    <g>
      <defs>
        <clipPath id={`sk${uid}`}>
          <path d={skirt} />
        </clipPath>
      </defs>
      {!noShadow && <ellipse cx={0} cy={2} rx={95 + k * 30} ry={13} fill="#2a1a10" opacity={0.25} />}
      <g transform={`scale(${bw} ${c.height ?? 1})`}>
        {k < 0.5 ? (
          <>
            <SideFoot x={footB} y={-liftB} c={c} far tilt={liftB > 3 ? -12 : 0} />
            <SideFoot x={footF} y={-liftF} c={c} tilt={liftF > 3 ? 10 : 0} />
          </>
        ) : (
          <>
            <SideFoot x={-104} y={-4} c={c} far tilt={-70} />
            <SideFoot x={-86} y={-2} c={c} tilt={-70} />
          </>
        )}
        <g transform={`translate(0 ${bob})`}>
          {/* far arm behind everything */}
          <g transform={`translate(0 ${hipY + 6}) rotate(${lean})`}>
            <SideArm x={-4} y={shY + 16} a={p.armB} c={c} far grip={p.grip} held={holdB} />
          </g>
          {/* skirt */}
          <path d={skirt} fill={c.robe} {...st} />
          <g clipPath={`url(#sk${uid})`}>
            <rect x={sh < 0 ? -120 : 6} y={hipY} width={114} height={200} fill={c.robeShade} opacity={0.6} />
            <path d={`M -90 ${hem - 12} Q 0 ${hem - 2} ${100 + knee} ${hem - 12}`} fill="none" stroke={c.sash} strokeWidth={5} opacity={0.8} />
          </g>
          <g fill="none" stroke={c.robeShade} strokeLinecap="round">
            <path d={`M -28 ${hem - 4} Q -22 ${(hipY + hem) / 2} -16 ${hipY + 30}`} strokeWidth={4} />
            <path d={`M ${22 + sway * 0.6} ${hem - 4} Q 18 ${(hipY + hem) / 2} 12 ${hipY + 30}`} strokeWidth={4} />
            <path d={`M ${54 + sway} ${hem - 4} Q 40 ${(hipY + hem) / 2 + 10} 34 ${hipY + 40}`} strokeWidth={3} />
            {/* front opening of the kurta */}
            <path d={`M ${70 + sway} ${hem - 2} l -8 -26`} strokeWidth={3} />
          </g>
          {/* upper body */}
          <g transform={`translate(0 ${hipY + 6}) rotate(${lean})`}>
            <path d={torso} fill={c.robe} {...st} />
            <path d={sh < 0 ? "M -44 10 C -52 -40 -50 -100 -36 -124 Q -20 -130 -8 -128 Q -18 -60 -14 10 Z" : "M 44 10 C 52 -50 50 -108 34 -126 Q 20 -130 12 -128 Q 22 -60 16 10 Z"} fill={c.robeShade} opacity={0.65} />
            <path d="M -30 -110 Q -40 -60 -34 0" fill="none" stroke={c.robeShade} strokeWidth={6} strokeLinecap="round" opacity={0.7} />
            {/* collar + placket */}
            <path d="M 8 -130 Q 22 -122 30 -128" fill="none" stroke={OUT} strokeWidth={3} />
            <path d="M 34 -118 Q 42 -70 40 -10" fill="none" stroke={c.robeShade} strokeWidth={4} />
            {[-100, -76, -52].map((by) => (
              <circle key={by} cx={38 + (by + 100) * 0.06} cy={by} r={3.6} fill={c.sash} stroke={OUT} strokeWidth={1.5} />
            ))}
            {c.vest && (
              <>
                <path d="M -44 10 C -52 -40 -50 -100 -36 -124 Q -10 -134 18 -130 Q 12 -60 20 10 Z" fill={c.vest} {...st} />
                <path d="M 16 -126 Q 10 -60 16 4" fill="none" stroke={GOLD} strokeWidth={2.5} />
                <path d="M -40 -6 L 16 -6" stroke={GOLD} strokeWidth={2.5} />
                <path d="M -2 -40 l 14 0" stroke={GOLD} strokeWidth={2.5} strokeLinecap="round" />
                {[-96, -70].map((by) => (
                  <circle key={by} cx={18} cy={by} r={3.6} fill={GOLD} stroke={OUT} strokeWidth={1.5} />
                ))}
                {sh < 0 && <path d="M -44 10 C -52 -40 -50 -100 -36 -124 Q -24 -128 -14 -128 Q -22 -60 -18 10 Z" fill="#00000030" />}
              </>
            )}
            {c.shawl && (
              <>
                <path d="M -48 -60 C -54 -90 -50 -114 -38 -128 Q 0 -142 42 -128 C 50 -112 52 -90 48 -60 Q 0 -44 -48 -60 Z" fill={c.shawl} {...st} />
                <path d="M 30 -64 L 40 -10 Q 30 -2 20 -8 L 18 -60 Z" fill={c.shawl} {...st} />
              </>
            )}
            {c.shoulderCloth && <path d="M -30 -132 Q 20 -142 46 -122 L 44 -50 Q 34 -38 26 -50 L 24 -108 Q -4 -112 -24 -118 Z" fill={c.shoulderCloth} {...st} />}
            {/* sash: band, knot at the front, two tails */}
            <rect x={-48} y={-12} width={96} height={20} rx={8} fill={c.sash} {...st} />
            <path d="M -44 -4 Q 0 0 44 -4 M -42 3 Q 0 6 42 3" fill="none" stroke="#00000035" strokeWidth={2.5} />
            <ellipse cx={40} cy={-2} rx={9} ry={8} fill={c.sash} {...st} strokeWidth={LINE * 0.8} />
            <path d="M 36 4 L 30 42 L 42 40 Z M 44 4 L 50 36 L 56 32 Z" fill={c.sash} {...st} strokeWidth={LINE * 0.8} />
            {/* head (a tall look: a longer neck under it) */}
            {neckN > 0 && <path d={`M -6 ${shY - 30 - neckN} L -8 ${shY + 6} L 24 ${shY + 6} L 22 ${shY - 30 - neckN} Z`} fill={c.skinShade} {...st} />}
            <g transform={`translate(10 ${shY - 50 - neckN}) rotate(${p.headTilt}) scale(0.4)`}>
              <ProfileHead c={c} p={p} uid={uid} shadeBack={shadeBack} />
            </g>
            {/* near arm */}
            <SideArm x={10} y={shY + 18} a={p.armF} c={c} grip={p.grip} held={holdF} />
          </g>
        </g>
      </g>
    </g>
  );
};
