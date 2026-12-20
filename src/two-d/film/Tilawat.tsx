// Tilawat card (owner, 2026-12-08: "jab Quran ki tilawat ho to uska tarjuma screen par bhi aata rahe").
// While a qari line plays, the player shows the Arabic ayat (Amiri Quran font) with its translation under it
// (Roman Urdu on the Urdu video, English on the English one), revealed phrase by phrase in step with the recitation,
// and the reference. It replaces the normal captions for that line, on every film with a `tilawat` line.
import React, { useState } from "react";
import { continueRender, delayRender, interpolate, staticFile } from "remotion";

/** Loads the Amiri Quran font (OFL, public/fonts) before a frame with the ayat is rendered. */
export const useAmiriQuran = () => {
  const [handle] = useState(() => delayRender("Amiri Quran font"));
  useState(() => {
    const face = new FontFace("AmiriQuran", `url(${staticFile("fonts/AmiriQuran.ttf")})`);
    face
      .load()
      .then((ff) => {
        (document.fonts as unknown as { add: (x: FontFace) => void }).add(ff);
        continueRender(handle);
      })
      .catch(() => continueRender(handle));
    return 0;
  });
};

/** Translation phrases: split at commas / dashes / "…" so each phrase appears as the qari reaches it. */
const phrases = (t: string) => t.split(/(?<=[,;:…—])\s+/).filter(Boolean);
const cl = (v: number) => Math.max(0, Math.min(1, v));
const ease = (k: number) => 1 - Math.pow(1 - cl(k), 3);
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const toArabicDigits = (n: string) => n.replace(/\d/g, (d) => AR_DIGITS[Number(d)]);
/** Start of each item (0..0.85 of the recitation), weighted by its length. */
const startsOf = (items: string[]) => {
  const total = items.reduce((s, p) => s + p.length, 0) || 1;
  let acc = 0;
  return items.map((p) => {
    const s = acc / total;
    acc += p.length;
    return s * 0.85;
  });
};
/** 8-point star (two squares) as an SVG path around (0,0). */
const star8 = (r: number) => {
  const pts: string[] = [];
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8 - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.72;
    pts.push(`${(Math.cos(a) * rr).toFixed(2)} ${(Math.sin(a) * rr).toFixed(2)}`);
  }
  return `M${pts.join(" L")} Z`;
};
// faint girih tiling for the panel (gold lines on deep teal), as a CSS background
const TILE = `url("data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='90' height='90' viewBox='-45 -45 90 90'><path d='${star8(30)}' fill='none' stroke='rgba(255,214,130,0.11)' stroke-width='2'/><path d='${star8(14)}' fill='rgba(255,214,130,0.05)' stroke='rgba(255,214,130,0.09)' stroke-width='1.5'/><path d='M-45 0 L-30 0 M30 0 L45 0 M0 -45 L0 -30 M0 30 L0 45' stroke='rgba(255,214,130,0.09)' stroke-width='2'/></svg>`,
)}")`;
const GOLD = "#f2c66a";

/** A corner ornament: an 8-point star with a dot, gold on the border corner. */
const Corner: React.FC<{ x: "left" | "right"; y: "top" | "bottom"; spin: number }> = ({ x, y, spin }) => (
  <svg width={64} height={64} viewBox="-32 -32 64 64" style={{ position: "absolute", [x]: -26, [y]: -26 }}>
    <g transform={`rotate(${spin})`}>
      <path d={star8(26)} fill="#0d2a2c" stroke={GOLD} strokeWidth={3.5} />
      <path d={star8(15)} fill={GOLD} opacity={0.9} />
    </g>
    <circle r={5} fill="#0d2a2c" />
  </svg>
);

/**
 * The ayat panel (owner, 2026-12-08: "quran ka text aur bhi creative way me dikhao"): an illuminated page that
 * unrolls from the centre, deep teal with a faint girih pattern and a double gold frame with star corners; light
 * rays and gold motes behind it; the ayah-number rosette on top; the Arabic words light up one by one with the
 * recitation (the word being recited glows), the translation follows phrase by phrase; the reference on a ribbon.
 */
/** `ka` / `kt` (0..1, optional): drive the Arabic word highlight and the tarjuma phrases separately (e.g. the Arabic
 * while it is spoken, then the tarjuma while the narrator says it); both default to the card's own progress. */
export const TilawatCard: React.FC<{ arabic?: string; tarjuma: string; refText: string; local: number; frames: number; top?: string; maxWidth?: number; ka?: number; kt?: number }> = ({ arabic, tarjuma, refText, local, frames, top = "50%", maxWidth = 980, ka, kt }) => {
  const k = cl(local / Math.max(1, frames));
  const kA = ka ?? k;
  const kT = kt ?? k;
  const fade = interpolate(local, [0, 10, frames, frames + 10], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const open = ease(local / 16) * (1 - ease((local - frames) / 10));
  const ps = phrases(tarjuma);
  const pStarts = startsOf(ps);
  const words = (arabic ?? "").split(/\s+/).filter(Boolean);
  const wStarts = startsOf(words).map((x) => 0.04 + x * 0.98);
  const num = (refText.match(/:(\d+)/) ?? [])[1];
  const t = local / 30;
  const sweep = cl((local - 8) / 34); // one gold shine across the frame as it opens
  return (
    <>
      {/* the world dims a little around the page */}
      <div style={{ position: "absolute", inset: 0, opacity: fade * 0.9, background: "radial-gradient(ellipse at 50% 62%, rgba(6,16,18,0.42) 0%, rgba(6,16,18,0.18) 45%, rgba(0,0,0,0) 75%)" }} />
      <div style={{ position: "absolute", top, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", opacity: fade }}>
        {/* light rays + gold motes behind the page */}
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            width: 1500,
            height: 1500,
            marginLeft: -750,
            marginTop: -650,
            background: `repeating-conic-gradient(from ${t * 6}deg, rgba(255,222,150,0.16) 0deg 5deg, rgba(255,222,150,0) 5deg 15deg)`,
            WebkitMaskImage: "radial-gradient(circle, rgba(0,0,0,1) 8%, rgba(0,0,0,0) 52%)",
            opacity: open,
          }}
        />
        {Array.from({ length: 22 }, (_, i) => {
          const sx = ((i * 211) % 100) / 100;
          const sp = 0.4 + ((i * 37) % 10) / 14;
          const y = 1 - (((t * sp * 0.12 + i * 0.137) % 1 + 1) % 1);
          const tw = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.7);
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: `calc(50% + ${(sx - 0.5) * (maxWidth + 160)}px)`,
                top: `${-160 + y * 760}px`,
                width: 5 + (i % 3) * 3,
                height: 5 + (i % 3) * 3,
                borderRadius: 99,
                background: "#ffe6a8",
                boxShadow: "0 0 12px 4px rgba(255,210,120,0.55)",
                opacity: open * (0.25 + 0.6 * tw) * Math.min(1, y * 4) * Math.min(1, (1 - y) * 4),
              }}
            />
          );
        })}
        {/* the page */}
        <div
          style={{
            position: "relative",
            maxWidth,
            margin: "0 30px",
            padding: "58px 46px 34px",
            borderRadius: 26,
            backgroundColor: "#0d2a2c",
            backgroundImage: `${TILE}, linear-gradient(180deg, rgba(20,64,66,0.96), rgba(8,30,32,0.97))`,
            border: `4px solid ${GOLD}`,
            boxShadow: `inset 0 0 0 9px #0d2a2c, inset 0 0 0 11px rgba(242,198,106,0.75), 0 0 60px rgba(255,200,90,0.35), 0 18px 40px rgba(0,0,0,0.45)`,
            textAlign: "center",
            clipPath: `inset(-60px ${50 * (1 - open)}% -60px ${50 * (1 - open)}%)`,
          }}
        >
          <Corner x="left" y="top" spin={t * 12} />
          <Corner x="right" y="top" spin={-t * 12} />
          <Corner x="left" y="bottom" spin={-t * 12} />
          <Corner x="right" y="bottom" spin={t * 12} />
          {/* ayah-number rosette on the top edge */}
          {num && (
            <svg width={104} height={104} viewBox="-52 -52 104 104" style={{ position: "absolute", top: -52, left: "50%", marginLeft: -52 }}>
              <g transform={`rotate(${t * 8})`}>
                <path d={star8(48)} fill={GOLD} stroke="#7a5418" strokeWidth={2} />
                <path d={star8(38)} fill="#0d2a2c" />
              </g>
              <circle r={27} fill="none" stroke={GOLD} strokeWidth={2.5} />
              <text y={13} textAnchor="middle" fontFamily="AmiriQuran, serif" fontSize={38} fill="#ffe6a0">
                {toArabicDigits(num)}
              </text>
            </svg>
          )}
          {/* one shine across the page as it opens */}
          <div style={{ position: "absolute", inset: 0, borderRadius: 26, pointerEvents: "none", background: `linear-gradient(105deg, rgba(255,240,200,0) ${sweep * 140 - 30}%, rgba(255,240,200,0.22) ${sweep * 140 - 15}%, rgba(255,240,200,0) ${sweep * 140}%)` }} />
          {arabic && (
            <div style={{ fontFamily: "AmiriQuran, 'DejaVu Sans', serif", fontSize: 72, lineHeight: 1.8, direction: "rtl" }}>
              {words.map((w, i) => {
                const on = cl((kA - wStarts[i]) * 18);
                const next = i + 1 < words.length ? wStarts[i + 1] : 0.95;
                const now = kA >= wStarts[i] && kA < next ? 1 : 0;
                return (
                  <span
                    key={i}
                    style={{
                      display: "inline-block",
                      margin: "0 8px",
                      color: now ? "#fff4cc" : "#ffdf8e",
                      opacity: 0.22 + 0.78 * on,
                      transform: `translateY(${(1 - on) * 10}px) scale(${1 + 0.06 * now})`,
                      textShadow: now ? "0 0 26px rgba(255,214,120,0.95), 0 0 8px rgba(255,240,200,0.8), 0 5px 12px rgba(0,0,0,0.6)" : "0 0 16px rgba(255,200,90,0.45), 0 5px 12px rgba(0,0,0,0.6)",
                    }}
                  >
                    {w}
                  </span>
                );
              })}
            </div>
          )}
          {/* gold divider with a small star */}
          <svg width="70%" height={26} viewBox="-200 -13 400 26" preserveAspectRatio="none" style={{ display: "block", margin: "6px auto 12px", transform: `scaleX(${ease(local / 22)})` }}>
            <path d="M-200 0 L-24 0 M24 0 L200 0" stroke={GOLD} strokeWidth={2.5} opacity={0.85} />
            <path d={star8(11)} fill={GOLD} />
          </svg>
          <div style={{ fontFamily: "'DejaVu Sans', Inter, sans-serif", fontWeight: 800, fontSize: 44, lineHeight: 1.32, color: "#fff6dc" }}>
            {ps.map((p, i) => {
              const o = cl((kT - pStarts[i]) * 14);
              return (
                <span key={i} style={{ opacity: 0.18 + 0.82 * o }}>
                  {p}
                  {i < ps.length - 1 ? " " : ""}
                </span>
              );
            })}
          </div>
          {/* reference ribbon */}
          <div style={{ display: "inline-block", marginTop: 18, padding: "6px 26px 7px", borderRadius: 999, background: "linear-gradient(180deg, #f6d488, #c8963e)", color: "#2a1a06", fontFamily: "'DejaVu Sans', Inter, sans-serif", fontWeight: 800, fontSize: 28, letterSpacing: 1, boxShadow: "0 4px 10px rgba(0,0,0,0.35)" }}>{refText}</div>
        </div>
      </div>
    </>
  );
};
