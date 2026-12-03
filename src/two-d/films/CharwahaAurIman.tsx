import React from "react";
import { AbsoluteFill, Easing, interpolate } from "remotion";
import { tr, type FilmVisuals, type SceneCtx } from "../film/types";
import type { Lang } from "../film/schema";
import { clamp01, easeBack, kf, mix, VH, VW } from "../kit";

const P = (f: number, a: number, b: number) => clamp01((f - a) / (b - a));
const ease = Easing.inOut(Easing.cubic);

const Staff: React.FC<{ x: number; y: number; s?: number; glow?: number }> = ({ x, y, s = 1, glow = 0 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {glow > 0 && <ellipse cx={0} cy={-300} rx={120} ry={480} fill="#ffd46a" opacity={glow * 0.16} />}
    <path d="M 0 80 C -10 -150 24 -300 56 -430 C 82 -530 4 -560 -20 -500" fill="none" stroke="#3d2a1e" strokeWidth={34} strokeLinecap="round" />
    <path d="M 0 80 C -10 -150 24 -300 56 -430 C 82 -530 4 -560 -20 -500" fill="none" stroke="#8f5a32" strokeWidth={22} strokeLinecap="round" />
  </g>
);

const GoatMini: React.FC<{ x: number; y: number; s?: number; f: number }> = ({ x, y, s = 1, f }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={0} cy={18} rx={90} ry={14} fill="#5b3a20" opacity={0.25} />
    <path d="M -80 -10 Q -80 -70 -20 -78 Q 50 -76 74 -30 Q 82 8 42 22 Q -20 32 -80 -10 Z" fill="#eee2c7" stroke="#3d2a1e" strokeWidth={7} />
    <g transform={`translate(62 -62) rotate(${Math.sin(f / 12) * 4})`}>
      <path d="M -10 -10 Q 15 -32 42 -5 Q 58 12 42 28 Q 10 36 -10 14 Z" fill="#efe5d2" stroke="#3d2a1e" strokeWidth={7} />
      <ellipse cx={18} cy={5} rx={5} ry={4 * (Math.sin(f / 16) > -0.96 ? 1 : 0.15)} fill="#2b1b12" />
      <path d="M 38 10 q 8 6 14 0" fill="none" stroke="#3d2a1e" strokeWidth={4} />
    </g>
    {[-54, 42].map((lx) => <path key={lx} d={`M ${lx} 10 l 0 48`} stroke="#3d2a1e" strokeWidth={10} strokeLinecap="round" />)}
  </g>
);

const Desert: React.FC<{ f: number; cam: number }> = ({ f, cam }) => (
  <g transform={`translate(${540 + Math.sin(f / 40) * 5} ${960}) scale(${cam}) translate(-540 -960)`}>
    <rect x={-1000} y={-1000} width={3000} height={5000} fill="#e8bd82" />
    <circle cx={820} cy={350} r={150} fill="#fff3b0" opacity={0.9} />
    <path d="M -400 1500 Q 200 1180 800 1500 Q 1300 1300 1800 1540 L 1800 2200 L -400 2200 Z" fill="#b98755" />
    <path d="M -400 1550 Q 360 1320 1100 1580 Q 1600 1480 1800 1580 L 1800 2200 L -400 2200 Z" fill="#d39a61" />
    {[-120, 180, 480, 850, 1180].map((x, i) => (
      <g key={i} transform={`translate(${x + (i % 2) * 40} ${1450 - i * 20})`}>
        <path d="M 0 30 q 25 -110 55 -20 q 10 55 -20 70 Z" fill="#6f9a48" stroke="#3d2a1e" strokeWidth={5} />
      </g>
    ))}
  </g>
);

const Skyline: React.FC<{ f: number; rise: number }> = ({ f, rise }) => {
  const buildings = [
    [180, 1450, 190, 750], [390, 1320, 250, 880], [650, 1550, 230, 620],
    [900, 1120, 260, 1050], [1190, 1480, 300, 690], [1500, 1250, 220, 920]
  ] as [number, number, number, number][];
  return (
    <g>
      <rect x={-500} y={-500} width={2400} height={2800} fill="#7fb1cf" />
      <circle cx={760} cy={330} r={240} fill="#fff4c2" opacity={0.22} />
      {buildings.map(([x, y, w, h], i) => {
        const y2 = y + (1 - rise) * 1200;
        return (
          <g key={i} transform={`translate(${x + Math.sin(f / 60 + i) * 3} ${y2})`}>
            <rect x={-w / 2} y={-h} width={w} height={h} rx={18} fill={i % 2 ? "#344a5c" : "#485e70"} stroke="#24303a" strokeWidth={8} />
            {Array.from({ length: Math.floor(h / 70) }, (_, r) =>
              Array.from({ length: Math.floor(w / 55) }, (_, c) => (
                <rect key={`${r}-${c}`} x={-w / 2 + 28 + c * 55} y={-h + 34 + r * 70} width={28} height={18} rx={4} fill={(r + c + i) % 3 ? "#9fcad5" : "#ffd96a"} opacity={0.75} />
              ))
            )}
            {i === 3 && <path d="M 0 -1060 L 0 -h" fill="none" stroke="#9fcad5" strokeWidth={8} />}
          </g>
        );
      })}
      <rect x={-500} y={1450} width={2400} height={900} fill="#2f4b40" />
      <path d="M -300 1500 Q 300 1430 900 1510 Q 1400 1450 1800 1510" fill="none" stroke="#d8ba75" strokeWidth={12} />
    </g>
  );
};

const Whip: React.FC<{ k: number; side?: number }> = ({ k, side = 1 }) => {
  if (k <= 0) return null;
  return (
    <g opacity={k * 0.9}>
      {Array.from({ length: 12 }, (_, i) => (
        <rect key={i} x={i % 2 ? 500 + i * 35 : -200 + i * 40} y={0} width={60 + i * 8} height={VH} fill="#f4e4bd" opacity={k * 0.12} transform={`skewX(${side * 18})`} />
      ))}
    </g>
  );
};

const Overlay: React.FC<{ f: number; lang: Lang }> = ({ f, lang }) => {
  const end = f >= 810;
  const pop = end ? interpolate(f, [810, 830], [0.75, 1], { easing: easeBack, extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center", paddingTop: 210 }}>
      {f < 180 && (
        <div style={{ fontFamily: "Inter, DejaVu Sans, sans-serif", fontWeight: 900, fontSize: 82, color: "#ffd34d", WebkitTextStroke: "10px #1d120a", paintOrder: "stroke fill", textAlign: "center", transform: `scale(${pop})`, padding: "0 50px", maxWidth: 930 }}>
          {tr(lang, { ur: "UNICCHI IMARATON KI DAUD", en: "THE RACE FOR HEIGHT" })}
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

const Scene1: React.FC<{ f: number; ctx: SceneCtx }> = ({ f }) => {
  const zoom = kf(f, [[0, 1], [150, 1.13], [180, 1.32]], ease);
  const staffMove = kf(f, [[0, 0], [55, 1], [180, 1]], easeBack);
  const whip = P(f, 150, 180);
  return (
    <svg width={VW} height={VH} viewBox={`0 0 ${VW} ${VH}`}>
      <rect width={VW} height={VH} fill="#d7ad73" />
      <g transform={`translate(${540} ${960}) scale(${zoom}) translate(${-540} ${-960 + staffMove * 80})`}>
        <Desert f={f} cam={1} />
        <GoatMini x={300} y={1510} s={1.15} f={f} />
        <Staff x={760} y={1510} s={1.1} glow={0.55} />
      </g>
      <Whip k={whip} />
    </svg>
  );
};

const Scene2: React.FC<{ f: number }> = ({ f }) => {
  const staffToTower = kf(f, [[0, 0], [120, 1], [180, 1]], ease);
  const rise = kf(f, [[0, 0.1], [150, 1]], ease);
  return (
    <svg width={VW} height={VH} viewBox={`0 0 ${VW} ${VH}`}>
      <g transform={`translate(${540} ${960}) scale(${1 + f / 1800}) translate(${-540} ${-960})`}>
        <Skyline f={f} rise={rise} />
      </g>
      <g opacity={1 - staffToTower} transform={`translate(540 1500) scale(${1.2})`}><Staff x={0} y={0} s={1.2} /></g>
      <Whip k={P(f, 0, 12)} />
      <Whip k={P(f, 150, 180)} />
    </svg>
  );
};

const Scene3: React.FC<{ f: number }> = ({ f }) => {
  const orbit = kf(f, [[0, -22], [180, 28]], ease);
  const shake = f > 60 && f < 72 ? Math.sin(f * 4.1) * 4 : 0;
  const rise = kf(f, [[0, 0.78], [180, 1]], ease);
  return (
    <svg width={VW} height={VH} viewBox={`0 0 ${VW} ${VH}`}>
      <g transform={`translate(${540 + orbit + shake} ${960}) scale(${1.05 + rise * 0.12}) rotate(${orbit * 0.04}) translate(${-540} ${-960})`}>
        <Skyline f={f} rise={rise} />
        {[180, 430, 700, 980, 1280, 1500].map((x, i) => (
          <circle key={i} cx={x} cy={1450 - (i % 3) * 60} r={18 + (i % 2) * 8} fill="#ffd34d" opacity={0.55 + Math.sin(f / 20 + i) * 0.2} />
        ))}
      </g>
      <Whip k={P(f, 0, 10)} />
    </svg>
  );
};

const Scene4: React.FC<{ f: number }> = ({ f }) => {
  const glow = kf(f, [[0, 0], [60, 0.8], [180, 1]], ease);
  const pull = kf(f, [[0, 1.28], [180, 0.92]], ease);
  return (
    <svg width={VW} height={VH} viewBox={`0 0 ${VW} ${VH}`}>
      <rect width={VW} height={VH} fill="#5f7f78" />
      <g transform={`translate(${540} ${960}) scale(${pull}) translate(${-540} ${-960})`}>
        <rect x={-300} y={-300} width={1680} height={2500} fill="#d8c17a" />
        <circle cx={540} cy={740} r={420 + glow * 80} fill="#fff2bd" opacity={0.18 + glow * 0.2} />
        <Staff x={540} y={1500} s={1.5} glow={glow} />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <g key={i} transform={`translate(${540 + Math.sin(f / 19 + i) * 14} ${1000 + i * 110})`}>
            <circle r={8} fill="#fff7d0" opacity={0.35 + glow * 0.5} />
          </g>
        ))}
      </g>
      <Whip k={P(f, 0, 11)} />
    </svg>
  );
};

const Scene5: React.FC<{ f: number }> = ({ f }) => {
  const settle = kf(f, [[0, 0], [150, 1]], ease);
  const pulse = 1 + Math.sin(f / 16) * 0.008;
  return (
    <svg width={VW} height={VH} viewBox={`0 0 ${VW} ${VH}`}>
      <rect width={VW} height={VH} fill="#21383d" />
      <g transform={`translate(${540} ${980}) scale(${0.88 + settle * 0.12}) scale(${pulse}) translate(${-540} ${-980})`}>
        <Skyline f={f} rise={1} />
        <rect x={0} y={0} width={1080} height={1920} fill="#ffb84d" opacity={0.12 * settle} />
        <Staff x={540} y={1550} s={0.7} glow={0.8 * settle} />
      </g>
      <rect x={0} y={0} width={1080} height={1920} fill="#12282b" opacity={P(f, 0, 6) * 0.18} />
    </svg>
  );
};

const s = (file: string, at: number, volume = 0.8) => ({ file: `sfx/${file}`, at, volume });

export const charwahaAurImanVisuals: FilmVisuals = {
  scenes: {
    "s1-hook": { nominal: [0, 180], render: (f, ctx) => <Scene1 f={f} ctx={ctx} /> },
    "s2-desert": { nominal: [180, 360], render: (f) => <Scene2 f={f} /> },
    "s3-reflection": { nominal: [360, 540], render: (f) => <Scene3 f={f} /> },
    "s4-conclusion": { nominal: [540, 720], render: (f) => <Scene4 f={f} /> },
    "s5-end": { nominal: [720, 900], render: (f) => <Scene5 f={f} /> }
  },
  sfx: [
    s("whoosh.wav", 4, 0.55), s("riser.wav", 20, 0.45),
    s("whoosh.wav", 180, 0.65), s("whoosh.wav", 360, 0.55),
    s("whoosh.wav", 540, 0.55), s("chime.wav", 820, 0.5)
  ],
  overlay: (f, lang) => <Overlay f={f} lang={lang} />
};
