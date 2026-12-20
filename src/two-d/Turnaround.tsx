// Turnaround sheets (owner, 2026-12-08: "alag alag side save kar"): every character (and animal) from the front,
// 3/4 front, side, 3/4 back, back and top, in one row, so a look can be checked from all sides before a film uses it.
// Composition "turnaround": frame N = page N (3 characters per page). Saved as docs/turnarounds/*.jpg with
//   npx tsx scripts/frame-sheets.ts x --comp turnaround --frames 0,1,2,… --scale 1   (or scripts/turnarounds.ts)

import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { BlurDefs } from "./film/BlurDefs";
import { makeFace } from "./faces";
import { GUARD as GW_GUARD, HERO as GW_HERO, KEEPER as GW_KEEPER, Y2 as GW_Y2, Y3 as GW_Y3 } from "./films/GufaWaleNaujawanLooks";
import { LOOKS, type Look } from "./Musafir";
import { MusafirAny, type ViewInfo } from "./MusafirViews";
import { ANIMAL_TURNAROUND } from "./library/Animals";
import { POOL, poolLook } from "./library/LookPool";
import { ApeTurnaround } from "./library/Bandar";
import { ABRAHA as HR_ABRAHA, AM as HR_AM, MAKKANS as HR_MAKKANS, SOLDIERS as HR_SOLDIERS } from "./films/HaathiRuk";
import { ELDER as HK_ELDER, SILENT as HK_SILENT, TRICKSTERS as HK_TRICK, WARNERS as HK_WARN, YOUNGER as HK_YOUNGER } from "./films/HafteKiMachhliyanLooks";

export type TurnRow = { name: string; look: Partial<Look> };

const RICH: Partial<Look> = {
  robe: "#e8a030", robeShade: "#c4821c", vest: "#1f6a4a", sash: "#8a1f3a", turban: "#f6ecd2", turbanShade: "#dccaa0",
  beard: "#1a120c", beardLength: 0.6, skin: "#d39a6a", skinShade: "#b47e50", face: "square", nose: "hook", eyes: 0.95, eyeShape: "almond", lid: 0.32,
  browStyle: "straight", brows: 1.15, build: 1.12, height: 1.04, age: 0.22, iris: "#3a2414",
};
const DOST: Partial<Look> = {
  robe: "#8a7458", robeShade: "#6e5a42", sash: "#4a3a2a", shoulderCloth: "#a89478", turban: "#c4b494", turbanShade: "#a89878",
  beard: "#5a4632", beardLength: 1.1, beardGrey: true, skin: "#b8805a", skinShade: "#9a6644", face: "long", nose: "big", eyes: 1.06, eyeShape: "round",
  browStyle: "soft", build: 0.86, height: 0.97, age: 0.55,
};
const CLOTHES: Partial<Look>[] = [
  { robe: "#f2ede2", robeShade: "#d8d0c0", sash: "#6a5a48", headwear: "cap", turban: "#ffffff", turbanShade: "#e2ddd2" },
  { robe: "#3f6a8c", robeShade: "#30546f", sash: "#e0b04a", vest: "#7a2a2a", headwear: "turban", turban: "#e8e0cc", turbanShade: "#cfc4aa" },
  { robe: "#6a5a78", robeShade: "#524660", sash: "#3a3040", shawl: "#8a6a4a", headwear: "turban", turban: "#2a2628", turbanShade: "#1a1718" },
  { robe: "#c9b08a", robeShade: "#ad9470", sash: "#7a3a2a", headwear: "none", turban: "#fff", turbanShade: "#ddd" },
  { robe: "#5f6b5a", robeShade: "#4b5547", sash: "#8a6446", shoulderCloth: "#c8b48a", headwear: "cap", turban: "#efe6d2", turbanShade: "#d6cbb2" },
  { robe: "#9ab8d8", robeShade: "#7a98b8", sash: "#6a88a8", headwear: "scarf", turban: "#f4f1ea", turbanShade: "#d8d2c4" },
];

import { KHAIBARI as CK_KHAIBARI } from "./films/ChoriKiChadarLooks";
import { MAIN_BIMAAR_LOOKS as MB } from "./films/MainBimaarTha";
import { QABAR_LOOKS as QK } from "./films/QabarKiPehliRaat";
import { DARWAZA_LOOKS as DK } from "./films/DarwazeParKaun";
export const TURN_ROWS: TurnRow[] = [
  // darwaze-par-kaun: the son (a labourer with a bike), his mother (~55), the milkman (look pool 9701-9703)
  { name: "Darwaza: beta (mazdoor 9701)", look: DK.SON },
  { name: "Darwaza: maa (9702, ~55)", look: DK.MAA },
  { name: "Darwaza: doodhwala (kisan 9703)", look: DK.MILK },
  // qabar-ki-pehli-raat: the boy, his abba (the shopkeeper), nani, the mourners (look pool 9601-9607)
  { name: "Qabar: beta (ladka 9601)", look: QK.BOY },
  { name: "Qabar: abba (dukaandaar 9603)", look: QK.ABBA },
  { name: "Qabar: nani (9602)", look: QK.NANI },
  { name: "Qabar: buzurg (9604)", look: QK.ELDER },
  { name: "Qabar: mazdoor (9605)", look: QK.MEN[0] },
  { name: "Qabar: kisan (9606)", look: QK.MEN[1] },
  // main-bimaar-tha: a young man of today, his Nani, a hungry boy, a thirsty labourer
  { name: "Bimaar: aadmi (7201)", look: MB.AADMI },
  { name: "Bimaar: Nani (7202)", look: MB.NANI },
  { name: "Bimaar: bhooka ladka (7203)", look: MB.BOY },
  { name: "Bimaar: mazdoor (7204)", look: MB.MAZDOOR },
  // chori-ki-chadar: only the people of Khaibar (faces). The Sahaba of the caravan are never drawn from the front.
  { name: "Chadar: Khaibar kisaan (4831)", look: CK_KHAIBARI[0] },
  { name: "Chadar: Khaibar kisaan (4832)", look: CK_KHAIBARI[1] },
  { name: "Chadar: Khaibar ladka (4833)", look: CK_KHAIBARI[2] },
  { name: "Haathi: Abraha (4301)", look: HR_ABRAHA },
  { name: "Haathi: Abdul Muttalib (4302)", look: HR_AM },
  { name: "Haathi: sipahi (4310)", look: HR_SOLDIERS[0] },
  { name: "Haathi: Makkah wala (4320)", look: HR_MAKKANS[0] },
  { name: "Haathi: Makkah wali (4321)", look: HR_MAKKANS[1] },
  { name: "Haathi: sipahi (4312)", look: HR_SOLDIERS[2] },
  { name: "Hafte: bada bhai (4201)", look: HK_ELDER },
  { name: "Hafte: chhota bhai (4202)", look: HK_YOUNGER },
  { name: "Hafte: chalak (4210)", look: HK_TRICK[0] },
  { name: "Hafte: rokne wala (4220)", look: HK_WARN[0] },
  { name: "Hafte: rokne wali (4222)", look: HK_WARN[2] },
  { name: "Hafte: khamosh (4231)", look: HK_SILENT[1] },
  { name: "Gufa Wale: naujawan (hero)", look: GW_HERO },
  { name: "Gufa Wale: doosra naujawan", look: GW_Y2 },
  { name: "Gufa Wale: teesra naujawan", look: GW_Y3 },
  { name: "Gufa Wale: dukaandaar", look: GW_KEEPER },
  { name: "Gufa Wale: sipahi", look: GW_GUARD },
  { name: "Do Baagh Wala: maalik", look: RICH },
  { name: "Do Baagh Wala: dost", look: DOST },
  { name: "LOOKS.ameer", look: LOOKS.ameer },
  ...CLOTHES.map((cl, i): TurnRow => {
    const woman = cl.headwear === "scarf";
    return { name: `makeFace(${101 + i})${woman ? " (aurat)" : ""}`, look: { ...makeFace(101 + i, { woman, age: [0.3, 0.5, 0.8, 0.25, 0.6, 0.4][i] }), ...cl } };
  }),
  // look pool (owner, 2026-12-15): 10 archetypes, palette 0, seed 9000+i (src/two-d/library/LookPool.ts)
  ...POOL.map((e, i): TurnRow => ({ name: `Pool: ${e.id} (${9001 + i})`, look: poolLook(e.id, 9001 + i, 0) })),
];

const COLS: { label: string; v: ViewInfo }[] = [
  { label: "saamne", v: { view: "front", flip: false, turn: 0, next: "front", mixK: 0, squashY: 1, topMix: 0, topAngle: 0 } },
  { label: "3/4 saamne", v: { view: "front", flip: false, turn: 0.75, next: "front", mixK: 0, squashY: 1, topMix: 0, topAngle: 0 } },
  { label: "side", v: { view: "side", flip: false, turn: 0, next: "side", mixK: 0, squashY: 1, topMix: 0, topAngle: 0 } },
  { label: "3/4 peeche", v: { view: "back", flip: false, turn: 0.75, next: "back", mixK: 0, squashY: 1, topMix: 0, topAngle: 0 } },
  { label: "peeche", v: { view: "back", flip: false, turn: 0, next: "back", mixK: 0, squashY: 1, topMix: 0, topAngle: 0 } },
  { label: "upar se", v: { view: "top", flip: false, turn: 0, next: "top", mixK: 0, squashY: 1, topMix: 1, topAngle: -90 } },
];

const PER_PAGE = 3;
export const turnaroundPages = () => Math.ceil(TURN_ROWS.length / PER_PAGE) + ANIMAL_TURNAROUND.pages + 1;

export const Turnaround: React.FC = () => {
  const f = useCurrentFrame();
  const humanPages = Math.ceil(TURN_ROWS.length / PER_PAGE);
  if (f >= humanPages + ANIMAL_TURNAROUND.pages) return (
    <AbsoluteFill>
      <ApeTurnaround />
    </AbsoluteFill>
  );
  if (f >= humanPages) return <ANIMAL_TURNAROUND.Page page={f - humanPages} />;
  const rows = TURN_ROWS.slice(f * PER_PAGE, f * PER_PAGE + PER_PAGE);
  const W = 1920;
  const rowH = 1080 / PER_PAGE;
  const colW = (W - 220) / COLS.length;
  return (
    <AbsoluteFill style={{ background: "#efe9dc" }}>
      <svg width={W} height={1080} viewBox={`0 0 ${W} 1080`}>
        <BlurDefs />
        {rows.map((r, i) => (
          <g key={r.name} transform={`translate(0 ${i * rowH})`}>
            <rect x={0} y={0} width={W} height={rowH} fill={i % 2 ? "#e6dfcf" : "#efe9dc"} />
            <text x={20} y={rowH / 2} fontSize={22} fontWeight={700} fill="#3a2a1e" fontFamily="sans-serif">
              {r.name}
            </text>
            {COLS.map((c, j) => (
              <g key={c.label} transform={`translate(${220 + colW * j + colW / 2} ${rowH - 24})`}>
                {i === 0 && (
                  <text x={0} y={-rowH + 46} textAnchor="middle" fontSize={20} fill="#6a5a48" fontFamily="sans-serif">
                    {c.label}
                  </text>
                )}
                <MusafirAny s={rowH * 0.78} v={c.v} look={r.look} pose={{ time: 0.4, mouth: "neutral", eyeOpen: 1, armF: [8, 12], armB: [6, 12] }} light="r" topDy={-rowH * 0.36} />
              </g>
            ))}
          </g>
        ))}
      </svg>
    </AbsoluteFill>
  );
};
