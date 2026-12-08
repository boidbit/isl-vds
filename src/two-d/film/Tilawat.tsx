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

export const TilawatCard: React.FC<{ arabic?: string; tarjuma: string; refText: string; local: number; frames: number; top?: string; maxWidth?: number }> = ({ arabic, tarjuma, refText, local, frames, top = "50%", maxWidth = 980 }) => {
  const k = Math.max(0, Math.min(1, local / Math.max(1, frames)));
  const fade = interpolate(local, [0, 12, frames, frames + 10], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const ps = phrases(tarjuma);
  // phrase i shows from (i / n) of the recitation (the first one at once), weighted by length
  const total = ps.reduce((s, p) => s + p.length, 0) || 1;
  let acc = 0;
  const starts = ps.map((p) => {
    const s = acc / total;
    acc += p.length;
    return s * 0.85;
  });
  return (
    <div style={{ position: "absolute", top, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", opacity: fade }}>
      <div style={{ maxWidth, padding: "26px 34px 28px", borderRadius: 30, background: "linear-gradient(180deg, rgba(10,22,24,0.72), rgba(10,18,20,0.82))", border: "3px solid rgba(255,214,130,0.75)", boxShadow: "0 0 40px rgba(255,200,90,0.25)", textAlign: "center" }}>
        {arabic && (
          <div style={{ fontFamily: "AmiriQuran, 'DejaVu Sans', serif", fontSize: 70, lineHeight: 1.75, color: "#ffe6a0", direction: "rtl", textShadow: "0 0 22px rgba(255,200,90,0.7), 0 5px 12px rgba(0,0,0,0.6)" }}>{arabic}</div>
        )}
        <div style={{ height: 3, margin: "10px 80px 14px", background: "linear-gradient(90deg, transparent, rgba(255,214,130,0.85), transparent)", transform: `scaleX(${Math.min(1, local / 18)})` }} />
        <div style={{ fontFamily: "'DejaVu Sans', Inter, sans-serif", fontWeight: 800, fontSize: 46, lineHeight: 1.3, color: "#fff6dc" }}>
          {ps.map((p, i) => {
            const o = Math.max(0, Math.min(1, (k - starts[i]) * 14));
            return (
              <span key={i} style={{ opacity: 0.18 + 0.82 * o, display: "inline", transition: "none" }}>
                {p}
                {i < ps.length - 1 ? " " : ""}
              </span>
            );
          })}
        </div>
        <div style={{ fontFamily: "'DejaVu Sans', Inter, sans-serif", fontWeight: 700, fontSize: 30, color: "rgba(255,226,160,0.9)", marginTop: 14 }}>{refText}</div>
      </div>
    </div>
  );
};
