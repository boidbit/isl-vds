import { CameraMotionBlur } from "@remotion/motion-blur";
import { World3D } from "../../three-d/library/World3D";
import React, { useMemo } from "react";
import { AbsoluteFill, Audio, Easing, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { FILMS } from "../films";
import { H, VH, VW, W } from "../kit";
import { Cartouche } from "../library/Miniature";
import { BlurDefs } from "./BlurDefs";
import { OUTRO_ID, QARI, voiceDir, type Lang, type Platform, type Timing } from "./schema";
import { sfxPath } from "./sfx";
import { LookGrade, lookOf } from "./looks";
import { TilawatCard, useAmiriQuran } from "./Tilawat";
import { captionChunks, localToNominal, nominalToActual, planFilm, type PlannedScene } from "./timeline";
import type { SceneCtx } from "./types";

export type FilmPlayerProps = { filmId: string; timing: Timing | null; lang?: Lang; platform?: Platform };

const usePlan = (filmId: string, timing: Timing | null, lang: Lang = "ur", platform: Platform = "youtube") => {
  const { film, visuals } = FILMS[filmId];
  return useMemo(() => ({ film, visuals, plan: planFilm(film, visuals, timing, lang, platform) }), [film, visuals, timing, lang, platform]);
};

/** The platform ending's call-to-action badge (YouTube subscribe, Instagram send + follow pill, Facebook share + follow pill; the voice has ONE ask only). */
const PlatformCta: React.FC<{ platform: Platform; lang: Lang; k: number; frame: number; common?: boolean }> = ({ platform, lang, k, frame, common }) => {
  const pop = easeOutBack(Math.min(1, k));
  const ur = lang === "ur";
  const pill = (bg: string, label: string, i: number) => (
    <div key={label} style={{ transform: `scale(${(0.5 + 0.5 * Math.min(1, Math.max(0, k * 1.6 - i * 0.35))) * (1 + 0.035 * Math.sin(frame / 5 + i))})`, opacity: Math.min(1, Math.max(0, k * 2 - i * 0.5)), background: bg, color: "#fff", fontFamily: "'DejaVu Sans', Inter, AmiriQuran, sans-serif", fontWeight: 900, fontSize: 58, padding: "16px 44px", borderRadius: 60, boxShadow: "0 10px 30px rgba(0,0,0,0.45)", whiteSpace: "nowrap" }}>
      {label}
    </div>
  );
  // common = the one mp4 that goes to all 6 accounts (owner 2026-12-17/19): no YouTube "Subscribe" or Instagram "Follow" pill on it, only a neutral share pill
  const items = common
    ? [pill("linear-gradient(90deg,#ffd25a,#e0a52a)", ur ? "↗ Share karein" : "↗ Share", 0)]
    : platform === "youtube"
      ? [pill("#e0261e", ur ? "🔔 Subscribe karein" : "🔔 Subscribe", 0)]
      : platform === "instagram"
        ? [pill("linear-gradient(90deg,#f58529,#dd2a7b,#8134af)", ur ? "📩 Dost ko bhejein" : "📩 Send to a friend", 0), pill("#2b2b2b", ur ? "➕ Follow karein" : "➕ Follow", 1)]
        : [pill("#1877f2", ur ? "↗ Share karein" : "↗ Share", 0), pill("#2b2b2b", ur ? "➕ Follow karein" : "➕ Follow", 1)];
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: common ? 1480 : 560, gap: 22, flexDirection: "column", opacity: Math.min(1, pop * 1.4) }}>
      {items}
    </AbsoluteFill>
  );
};

/** Sound effects and ambience dip under the narration (ducking, -4.4 dB with short ramps) so the voice stays on top. */
const DUCK = 0.6;
const RAMP = 5;
const duckAt = (spans: [number, number][], frame: number) => {
  let d = 1;
  for (const [a, b] of spans) {
    if (frame < a - RAMP || frame > b + RAMP) continue;
    const k = frame < a ? (a - frame) / RAMP : frame > b ? (frame - b) / RAMP : 0;
    d = Math.min(d, DUCK + (1 - DUCK) * k);
  }
  return d;
};

/** Tilawat lines (speaker "qari"): sound effects and ambience fade out completely under the recitation (adab). */
const QUIET_RAMP = 10;
const quietAt = (spans: [number, number][], frame: number) => {
  let d = 1;
  for (const [a, b] of spans) {
    if (frame < a - QUIET_RAMP || frame > b + QUIET_RAMP) continue;
    d = Math.min(d, frame < a ? (a - frame) / QUIET_RAMP : frame > b ? (frame - b) / QUIET_RAMP : 0);
  }
  return d;
};

const sceneAt = (scenes: PlannedScene[], frame: number) => scenes.find((s) => frame >= s.start && frame < s.start + s.duration) ?? scenes[scenes.length - 1];

const makeCtx = (scene: PlannedScene, local: number): SceneCtx => {
  const active = (speaker: string) => scene.lines.find((l) => l.speaker === speaker && local >= l.from && local < l.from + l.frames);
  return {
    local,
    duration: scene.duration,
    speaking: (speaker) => !!active(speaker),
    talk: (speaker) => {
      const l = active(speaker);
      if (!l) return 0;
      const i = local - l.from;
      if (l.env.length) return l.env[Math.min(l.env.length - 1, i)] ?? 0;
      return 0.35 + 0.35 * Math.abs(Math.sin(i * 0.9)); // preview without audio
    },
  };
};

/** The picture only: rendered several times per frame when motion blur is on. */
const Picture: React.FC<FilmPlayerProps & { w: number; h: number; at?: number }> = ({ filmId, timing, lang, platform, w, h, at }) => {
  const current = useCurrentFrame();
  const frame = at ?? current;
  const { film, visuals, plan } = usePlan(filmId, timing, lang, platform);
  const scene = sceneAt(plan.scenes, frame);
  const local = frame - scene.start;
  const nominal = localToNominal(scene, local);
  // the platform ending keeps playing the last scene's picture (its nominal frames run on past the scene's end)
  const sv = visuals.scenes[scene.id] ?? visuals.scenes[film.scenes[film.scenes.length - 1].id];
  const ctx = makeCtx(scene, local);
  return (
    <AbsoluteFill>
      {sv.world && <World3D w={w} h={h}>{sv.world(nominal, ctx)}</World3D>}
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ position: "absolute", inset: 0 }}>
        <BlurDefs />
        {sv.render(nominal, ctx)}
      </svg>
    </AbsoluteFill>
  );
};

const easeOutBack = (x: number) => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2);
const TR = 9; // transition length in frames (0.3 s)
const ease = Easing.inOut(Easing.cubic);

/** Camera feel over the picture: handheld shake + scene-change zoom/whip with directional blur. */
const cameraStyle = (frame: number, scenes: PlannedScene[], mode: "none" | "zoom" | "whip", handheld: number, w: number): React.CSSProperties => {
  let sc = 1;
  let tx = 0;
  let blur = 0;
  if (mode !== "none") {
    const nxt = scenes.find((s) => s.start > frame && s.start - frame <= TR / 2 + 1);
    const cur = scenes.find((s) => s.start <= frame && frame - s.start < TR / 2 + 1 && s.start > 0);
    if (nxt) {
      const k = ease(1 - (nxt.start - frame) / (TR / 2 + 1));
      if (mode === "zoom") { sc = 1 + 0.35 * k; blur = 14 * k; } else { tx = -w * 0.5 * k; blur = 18 * k; }
    } else if (cur) {
      const k = ease(1 - (frame - cur.start) / (TR / 2 + 1));
      if (mode === "zoom") { sc = 1 + 0.25 * k; blur = 14 * k; } else { tx = w * 0.5 * k; blur = 18 * k; }
    }
  }
  const sh = handheld;
  const dx = sh * (Math.sin(frame * 0.37) * 5 + Math.sin(frame * 0.91 + 1) * 2.5);
  const dy = sh * (Math.sin(frame * 0.29 + 2) * 5 + Math.sin(frame * 0.83) * 2.5);
  const rot = sh * Math.sin(frame * 0.21) * 0.35;
  const hs = 1 + sh * 0.02; // hide the edges when shaking
  return {
    position: "absolute",
    inset: 0,
    transform: `translate(${tx + dx}px, ${dy}px) rotate(${rot}deg) scale(${sc * hs})`,
    filter: blur > 0.5 ? `blur(${blur.toFixed(1)}px)` : undefined,
  };
};

/** Where in a caption chunk the spoken word is (weights by letters), 0-based word index. */
const spokenWord = (text: string, k: number) => {
  const words = text.split(/\s+/).filter(Boolean);
  const wt = words.map((x) => x.replace(/[^\p{L}\p{N}]/gu, "").length + 1);
  const total = wt.reduce((a, b) => a + b, 0);
  let acc = 0;
  for (let i = 0; i < words.length; i++) {
    acc += wt[i];
    if (k * total <= acc) return i;
  }
  return words.length - 1;
};

/** ﷺ in a caption: drawn in AmiriQuran without the thick caption stroke (the stroke turns the fine glyph into a blob). */
const pbuh = (text: string): React.ReactNode =>
  text.includes("\ufdfa")
    ? text.split("\ufdfa").map((part, i) => (
        <React.Fragment key={i}>
          {i > 0 && (
            <span style={{ fontFamily: "AmiriQuran, serif", fontWeight: 400, WebkitTextStroke: 0, color: "#ffe9a8", fontSize: "1.15em", textShadow: "0 0 6px #1d120a, 0 0 6px #1d120a, 0 3px 8px #000" }}>{"\ufdfa"}</span>
          )}
          {part}
        </React.Fragment>
      ))
    : text;

export const FilmPlayer: React.FC<FilmPlayerProps> = ({ filmId, timing, lang = "ur", platform = "youtube" }) => {
  const frame = useCurrentFrame();
  const { film, visuals, plan } = usePlan(filmId, timing, lang, platform);
  useAmiriQuran();
  const short = film.format === "short";
  const [w, h] = short ? [VW, VH] : [W, H];
  const scene = sceneAt(plan.scenes, frame);
  const local = frame - scene.start;
  const nominal = localToNominal(scene, local);
  const look = lookOf(film.look);
  const speech = useMemo(() => plan.scenes.flatMap((sc) => sc.lines.map((l): [number, number] => [sc.start + l.from, sc.start + l.from + l.frames])), [plan]);
  const quiet = useMemo(() => plan.scenes.flatMap((sc) => sc.lines.filter((l) => l.speaker === QARI).map((l): [number, number] => [sc.start + l.from, sc.start + l.from + l.frames])), [plan]);
  const under = (f: number) => duckAt(speech, f) * quietAt(quiet, f);
  const end = plan.totalFrames;
  // Shorts loop: no black at the start/end; the last frames blend into frame 0 so the replay is seamless.
  const loop = short && film.loopEnding;
  const LOOP = 14;
  const loopMix = loop ? interpolate(frame, [end - LOOP, end - 1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) }) : 0;
  const black = loop
    ? 0
    : Math.max(
        interpolate(frame, [0, 8], [1, 0], { extrapolateRight: "clamp" }),
        interpolate(frame, [end - 18, end], [0, 1], { extrapolateLeft: "clamp" }),
      );
  const dip = short ? 0 : plan.scenes.slice(1).reduce((m, s) => Math.max(m, 1 - Math.min(1, Math.abs(frame - s.start) / 4)), 0) * 0.55;
  const captionsOn = film.captions[lang] ?? true;
  const line = captionsOn ? scene.lines.find((l) => local >= l.from && local < l.from + l.frames + 6) : undefined;
  // a tilawat line shows the ayat card (Arabic + translation) instead of the word captions
  const qariLine = scene.lines.find((l) => l.speaker === QARI && l.ayat && local >= l.from - 6 && local < l.from + l.frames + 10);
  const chunk = line && short && line.speaker !== QARI ? captionChunks(line, film.captionWords).find((c) => local >= c.from && local < c.to + 2) : null;
  const pop = chunk ? Math.min(1, (local - chunk.from) / 4) : 0;

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {visuals.ambience && <Audio src={staticFile(sfxPath(visuals.ambience.file))} volume={(f) => visuals.ambience!.volume * under(f)} loop />}
      {visuals.sfx.map((s, i) => {
        const at = nominalToActual(plan.scenes, s.at);
        if (at === null) return null;
        const stop = s.until !== undefined ? nominalToActual(plan.scenes, s.until) : null;
        const len = Math.max(2, Math.min(film.fps * 6, stop !== null ? stop - at : film.fps * (s.dur ?? 6)));
        return (
          <Sequence key={i} from={at} durationInFrames={Math.round(len)}>
            <Audio
              src={staticFile(sfxPath(s.file))}
              volume={(f) => {
                const fade = Math.max(1, film.fps * (s.fade ?? 0.25));
                return s.volume * Math.max(0, Math.min(1, (len - f) / fade)) * under(at + f);
              }}
            />
          </Sequence>
        );
      })}
      {short && film.transitions !== "none" && plan.scenes.slice(1).map((s) => (
        <Sequence key={`wh-${s.id}`} from={Math.max(0, s.start - 5)} durationInFrames={20}>
          <Audio src={staticFile(sfxPath("sfx/whoosh.wav"))} volume={(f) => 0.5 * under(s.start - 5 + f)} />
        </Sequence>
      ))}
      {plan.scenes.flatMap((s) =>
        s.lines.map((l, i) =>
          l.file ? (
            <Sequence key={`v-${s.id}-${i}`} from={s.start + l.from} durationInFrames={l.frames + 10}>
              <Audio src={staticFile(l.file)} volume={1} />
            </Sequence>
          ) : null,
        ),
      )}
      <div style={short ? cameraStyle(frame, plan.scenes, film.transitions, film.handheld, w) : { position: "absolute", inset: 0 }}>
      <LookGrade look={look} frame={frame} w={w} h={h}>
        {film.motionBlur > 1 ? (
          <CameraMotionBlur samples={film.motionBlur} shutterAngle={180}>
            <Picture filmId={filmId} timing={timing} lang={lang} platform={platform} w={w} h={h} />
          </CameraMotionBlur>
        ) : (
          <Picture filmId={filmId} timing={timing} lang={lang} platform={platform} w={w} h={h} />
        )}
      </LookGrade>
      </div>
      {visuals.overlay?.(nominal, lang)}
      {qariLine?.ayat && (
        <TilawatCard arabic={qariLine.ayat.arabic} tarjuma={qariLine.text} refText={`Quran ${qariLine.ayat.ref}`} local={local - qariLine.from} frames={qariLine.frames} top={short ? "52%" : "33%"} maxWidth={short ? 980 : 1440} />
      )}
      {film.silent && scene.id === OUTRO_ID && scene.lines[0] && <Cartouche text={scene.lines[0].text} k={(local - 16) / 12} top="8.5%" gold />}
      {scene.id === OUTRO_ID && <PlatformCta platform={platform} lang={lang} k={(local - 4) / 14} frame={frame} common={!film.endings?.instagram && !film.endings?.facebook} />}
      {short && chunk && !visuals.noCaptions?.(nominal) && (
        <div style={{ position: "absolute", top: "64%", left: 0, right: 0, display: "flex", justifyContent: "center", opacity: Math.min(1, (local - chunk.from + 2) / 4), transform: `translateY(${(1 - Math.min(1, (local - chunk.from + 2) / 5)) * 22}px)` }}>
          <div
            style={{
              maxWidth: "90%",
              textAlign: "center",
              fontFamily: "'DejaVu Sans', Inter, AmiriQuran, sans-serif",
              fontWeight: 900,
              fontSize: film.captionWords === 1 ? 104 : 78,
              lineHeight: 1.2,
              color: line?.speaker === "narrator" ? (film.captionColor ?? "#ffffff") : "#ffe066",
              WebkitTextStroke: film.captionWords === 1 ? "16px #1d120a" : "10px #1d120a",
              paintOrder: "stroke fill",
              textShadow: "0 8px 18px rgba(0,0,0,0.45)",
              ...(film.captionWords === 1 ? { transform: `scale(${0.6 + 0.4 * pop})` } : {}),
            }}
          >
            {film.wordHighlight && chunk.words && chunk.words.length
              ? chunk.words.map((wd, i, arr) => {
                  const on = local >= wd.from && (i + 1 >= arr.length || local < arr[i + 1].from);
                  const past = local >= wd.from && !on;
                  const nextF = i + 1 < arr.length ? arr[i + 1].from : chunk.to;
                  const prog = on ? Math.max(0, Math.min(1, (local - wd.from) / Math.max(4, nextF - wd.from))) : past ? 1 : 0;
                  const pop = on ? easeOutBack(Math.min(1, (local - wd.from) / 5)) : 1;
                  return (
                    <span key={i} style={{ position: "relative", display: "inline-block", marginRight: i < arr.length - 1 ? 46 : 0, color: on ? "#ffd23f" : "#ffffff", opacity: past || on ? 1 : 0.5, transform: `scale(${on ? 1 + 0.16 * pop : 1}) translateY(${on ? -6 * pop : 0}px)`, textShadow: on ? "0 0 26px rgba(255,200,60,0.9), 0 8px 18px rgba(0,0,0,0.45)" : undefined }}>
                      {pbuh(wd.w)}
                      <span style={{ position: "absolute", left: 0, bottom: -4, height: 10, width: `${prog * 100}%`, background: "linear-gradient(90deg,#ff7a1a,#ffd23f)", borderRadius: 6, opacity: on ? 1 : 0, WebkitTextStroke: 0 }} />
                    </span>
                  );
                })
              : film.wordHighlight && lang === "en" && line
                ? chunk.text.split(/\s+/).filter(Boolean).map((wd, i, arr) => {
                    const k = Math.min(0.999, (local - chunk.from) / Math.max(1, chunk.to - chunk.from));
                    const on = i === spokenWord(chunk.text, k);
                    return (
                      <span key={i} style={{ color: on ? "#ffd23f" : undefined, display: "inline-block", transform: on ? "scale(1.08)" : undefined }}>
                        {pbuh(wd)}{i < arr.length - 1 ? "\u00a0" : ""}
                      </span>
                    );
                  })
                : pbuh(chunk.text)}
          </div>
        </div>
      )}
      {short && scene.place && local < 60 && (
        <div style={{ position: "absolute", top: "11%", left: 0, right: 0, display: "flex", justifyContent: "center", opacity: Math.min(1, local / 8, (60 - local) / 8) }}>
          <div style={{ background: "rgba(20,14,8,0.72)", border: "3px solid rgba(255,214,120,0.85)", borderRadius: 18, padding: "10px 30px", fontFamily: "'DejaVu Sans', Inter, AmiriQuran, sans-serif", fontWeight: 800, fontSize: 44, color: "#fff4d6" }}>
            📍 {lang === "en" ? scene.place.en ?? scene.place.ur : scene.place.ur}
          </div>
        </div>
      )}
      {!short && line && line.speaker !== QARI && (
        <div style={{ position: "absolute", bottom: 56, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
          <div style={{ maxWidth: "80%", textAlign: "center", fontFamily: "Inter, 'DejaVu Sans', AmiriQuran, sans-serif", fontWeight: 700, fontSize: 42, color: "#fff", background: "rgba(40,24,12,0.62)", padding: "12px 28px", borderRadius: 16 }}>
            {line.text}
          </div>
        </div>
      )}
      {loopMix > 0 && (
        <AbsoluteFill style={{ opacity: loopMix }}>
          <LookGrade look={look} frame={0} w={w} h={h}>
            <Picture filmId={filmId} timing={timing} lang={lang} platform={platform} w={w} h={h} at={0} />
          </LookGrade>
          {visuals.overlay?.(plan.scenes[0].nominal[0], lang)}
        </AbsoluteFill>
      )}
      <AbsoluteFill style={{ background: "#000", opacity: Math.max(black, dip) }} />
    </AbsoluteFill>
  );
};

/** Load voice timing (if the voice step ran) and size the composition to it. */
export const loadFilmMetadata = async (filmId: string, lang: Lang = "ur", platform: Platform = "youtube") => {
  const { film, visuals } = FILMS[filmId];
  let timing: Timing | null = null;
  if (film.voice.enabled) {
    try {
      const res = await fetch(staticFile(`${voiceDir(filmId, lang)}/timing.json`));
      if (res.ok) {
        const json = await res.json();
        timing = json && json.lines ? (json as Timing) : null;
      }
    } catch {
      timing = null;
    }
  }
  const short = film.format === "short";
  return {
    timing,
    durationInFrames: planFilm(film, visuals, timing, lang, platform).totalFrames,
    fps: film.fps,
    width: short ? VW : W,
    height: short ? VH : H,
  };
};
