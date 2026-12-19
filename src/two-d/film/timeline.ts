// Scene lengths come from the voice: a scene is as long as its nominal design or as
// long as its spoken lines need, whichever is longer.
import { lineKey, localLine, OUTRO_ID, outroKey, sceneLines, type Film, type Lang, type Platform, type Timing } from "./schema";
import type { FilmVisuals } from "./types";

export const LEAD_SECONDS = 0.3; // pause before the first line
export const GAP_SECONDS = 0.2; // between lines
export const TAIL_SECONDS = 0.45; // breath after the last line

export type PlannedLine = { speaker: string; text: string; from: number; frames: number; file?: string; env: number[]; /** caption words [word, start frame inside the line] from real word times */ words?: [string, number][]; /** tilawat: Arabic + reference for the on-screen card */ ayat?: { arabic?: string; ref: string } };

export type PlannedScene = {
  id: string;
  start: number;
  duration: number;
  nominal: [number, number];
  lines: PlannedLine[];
  /** Piecewise-linear map (nominal frame, local frame), increasing in both; from the scene's `beats`. */
  knots: [number, number][];
  place?: { ur: string; en?: string };
};

const makeKnots = (nominal: [number, number], duration: number, lines: PlannedLine[], beats?: (number | null)[]): [number, number][] => {
  const knots: [number, number][] = [[nominal[0], 0]];
  (beats ?? []).forEach((b, i) => {
    const l = lines[i];
    if (b === null || b === undefined || !l) return;
    const [pn, pl] = knots[knots.length - 1];
    if (b > pn && b < nominal[1] && l.from > pl && l.from < duration) knots.push([b, l.from]);
  });
  knots.push([nominal[1], duration]);
  return knots;
};

/** Nominal frame (what the scene was designed on) for a local frame of the real scene. */
export const localToNominal = (s: PlannedScene, local: number) => {
  const k = s.knots;
  for (let i = 1; i < k.length; i++) {
    if (local < k[i][1] || i === k.length - 1) {
      const [n0, l0] = k[i - 1];
      const [n1, l1] = k[i];
      return n0 + ((local - l0) * (n1 - n0)) / (l1 - l0);
    }
  }
  return s.nominal[0];
};

/** Local frame of the real scene for a nominal frame. */
export const nominalToLocal = (s: PlannedScene, nominal: number) => {
  const k = s.knots;
  for (let i = 1; i < k.length; i++) {
    if (nominal < k[i][0] || i === k.length - 1) {
      const [n0, l0] = k[i - 1];
      const [n1, l1] = k[i];
      return l0 + ((nominal - n0) * (l1 - l0)) / (n1 - n0);
    }
  }
  return 0;
};

/** Rough speaking time when there is no audio yet (keeps previews realistic). */
const estimateSeconds = (text: string) => 0.4 + text.length / 14;

export const planFilm = (film: Film, visuals: FilmVisuals, timing?: Timing | null, lang: Lang = "ur", platform: Platform = "youtube") => {
  const fps = film.fps;
  let cursor = 0;
  const scenes: PlannedScene[] = film.scenes.map((sc) => {
    const vis = visuals.scenes[sc.id];
    if (!vis) throw new Error(`Scene "${sc.id}" has no visuals`);
    const nominalLen = vis.nominal[1] - vis.nominal[0];
    let t = Math.round(LEAD_SECONDS * fps);
    const lines: PlannedLine[] = sceneLines(sc).map((raw, i) => {
      const l = localLine(raw, lang);
      const v = film.voice.enabled ? timing?.lines[lineKey(sc.id, i)] : undefined;
      const frames = Math.ceil((v ? v.seconds : estimateSeconds(l.text)) * fps);
      const planned: PlannedLine = { speaker: l.speaker, text: l.text, from: t, frames, file: v?.file, env: v?.env ?? [], words: v?.words?.map(([w, sec]): [string, number] => [w, Math.round(sec * fps)]) , ayat: raw.tilawat ? { arabic: raw.tilawat.arabic, ref: raw.tilawat.ref } : undefined };
      t += frames + Math.round((GAP_SECONDS + (raw.pauseAfter ?? 0)) * fps); // pauseAfter: a held silent beat (owner, 2026-12-08)
      return planned;
    });
    const need = lines.length ? t + Math.round((TAIL_SECONDS - GAP_SECONDS) * fps) : 0;
    const duration = film.fitVoice && lines.length ? need : Math.max(nominalLen, Math.ceil(need / (sc.subtitleMax ?? 1)));
    const planned: PlannedScene = { id: sc.id, start: cursor, duration, nominal: vis.nominal, lines, knots: makeKnots(vis.nominal, duration, lines, vis.beats), place: sc.place };
    cursor += duration;
    return planned;
  });
  // platform ending: one narrator line after the last scene; the picture continues the last scene (nominal 1:1)
  if (film.endings) {
    const rawEnd = film.endings[platform] ?? film.endings.youtube;
    const l = localLine(rawEnd, lang);
    const v = film.voice.enabled && !rawEnd.noVoice ? timing?.lines[outroKey(platform)] : undefined;
    const t0 = Math.round(LEAD_SECONDS * fps);
    const frames = Math.ceil((rawEnd.noVoice ? 2.5 : v ? v.seconds : estimateSeconds(l.text)) * fps);
    const line: PlannedLine = { speaker: l.speaker, text: l.text, from: t0, frames, file: v?.file, env: v?.env ?? [], words: v?.words?.map(([w, sec]): [string, number] => [w, Math.round(sec * fps)]) };
    const duration = film.silent ? Math.round(film.silent.outroSeconds * fps) : t0 + frames + Math.round(TAIL_SECONDS * fps) + Math.round(0.4 * fps);
    const n0 = scenes.length ? scenes[scenes.length - 1].nominal[1] : 0;
    const nominal: [number, number] = [n0, n0 + duration];
    scenes.push({ id: OUTRO_ID, start: cursor, duration, nominal, lines: [line], knots: [[n0, 0], [n0 + duration, duration]] });
    cursor += duration;
  }
  return { scenes, totalFrames: cursor };
};

/** Map an absolute nominal frame (e.g. a sound cue) to the real timeline. */
export const nominalToActual = (scenes: PlannedScene[], nominal: number) => {
  for (const s of scenes) {
    if (nominal >= s.nominal[0] && nominal < s.nominal[1]) {
      return s.start + Math.round(nominalToLocal(s, nominal));
    }
  }
  return null;
};

/** Voiced stretches [from, to) of a line, from its loudness envelope (one value per video frame). Dips shorter than
 * `bridge` frames (between syllables) are joined; quieter than `th` counts as silence. */
export const speechRuns = (env: number[], th = 0.12, bridge = 4): [number, number][] => {
  const runs: [number, number][] = [];
  env.forEach((v, i) => {
    if (v < th) return;
    const last = runs[runs.length - 1];
    if (last && i - last[1] <= bridge) last[1] = i + 1;
    else runs.push([i, i + 1]);
  });
  return runs.filter(([a, b]) => b - a >= 2);
};

/**
 * Split a line into short caption chunks (2-4 words), timed to the VOICE, not spread evenly over the line:
 * - text advances only over voiced frames (silence before, after and inside a line adds no time to a chunk);
 * - every chunk edge then snaps to a real pause in the audio within ~0.5 s, so a chunk changes when the speaker
 *   breathes, not mid-word. (Gemini does not pause at every comma or "…", so pauses are not taken from the text.)
 * Without an envelope (no voice yet) it falls back to character count over the whole line.
 */
export type CaptionChunk = { text: string; from: number; to: number; words?: { w: string; from: number }[] };

/** Caption chunks from REAL word times (2-3 words; a chunk also ends at a punctuation mark or a pause > 0.3 s). */
const chunksFromWords = (line: PlannedLine, maxWords = 3): CaptionChunk[] => {
  const ws = line.words!;
  const out: CaptionChunk[] = [];
  let cur: { w: string; from: number }[] = [];
  const flush = (endF: number) => {
    if (!cur.length) return;
    out.push({ text: cur.map((c) => c.w).join(" "), from: line.from + cur[0].from, to: line.from + endF, words: cur.map((c) => ({ w: c.w, from: line.from + c.from })) });
    cur = [];
  };
  ws.forEach(([w, f], i) => {
    cur.push({ w, from: f });
    const nextF = i + 1 < ws.length ? ws[i + 1][1] : line.frames;
    const len = cur.reduce((n, c) => n + c.w.length, 0);
    const brk = cur.length >= maxWords || len > 20 || /[.,!?…:—]$/.test(w) || nextF - f > 9;
    if (brk) flush(nextF - f <= 9 ? nextF : f + 18); // continuous speech: hold until the next word; a pause: clear shortly after the word
  });
  flush(line.frames);
  return out;
};

export const captionChunks = (line: PlannedLine, maxWords = 3): CaptionChunk[] => {
  if (line.words && line.words.length) return chunksFromWords(line, maxWords);
  const words = line.text.split(/\s+/).filter(Boolean);
  const chunks: string[] = [];
  let cur: string[] = [];
  words.forEach((w) => {
    cur.push(w);
    if (cur.length >= (maxWords >= 3 ? 4 : maxWords) || cur.join(" ").length > 18 || /[.,!?…—]$/.test(w)) {
      chunks.push(cur.join(" "));
      cur = [];
    }
  });
  if (cur.length) chunks.push(cur.join(" "));
  const weight = (t: string) => t.replace(/[^\p{L}\p{N}]/gu, "").length + 1;

  let runs = speechRuns(line.env).filter(([a]) => a < line.frames);
  if (!runs.length) runs = [[0, line.frames]];
  const voiced = runs.reduce((n, [a, b]) => n + b - a, 0);
  /** position along the voiced frames -> frame in the line */
  const at = (v: number) => {
    let left = v;
    for (const [a, b] of runs) {
      if (left <= b - a) return a + left;
      left -= b - a;
    }
    return runs[runs.length - 1][1];
  };
  // silences between runs (any length >= 2 frames) are the places a chunk may change
  const pauses = runs.slice(1).map((r, i) => ({ end: runs[i][1], start: r[0], len: r[0] - runs[i][1] })).filter((g) => g.len >= 2);
  const total = chunks.reduce((n, c) => n + weight(c), 0);
  const cum: number[] = [0];
  chunks.forEach((c) => cum.push(cum[cum.length - 1] + weight(c)));
  const raw = cum.map((w) => at((w / total) * voiced)); // edge i = start of chunk i (raw, by letters)
  // pass 1: edges after a comma / full stop / "…" are anchors: the closest LONG pause within 1 s
  const edges: (number | null)[] = cum.map(() => null);
  edges[0] = runs[0][0];
  edges[chunks.length] = runs[runs.length - 1][1];
  let last = edges[0];
  for (let i = 1; i < chunks.length; i++) {
    if (!/[.,!?…—]$/.test(chunks[i - 1])) continue;
    const near = pauses
      .filter((g) => g.start > last + 6)
      .map((g) => ({ g, score: Math.abs(raw[i] - (g.end + g.start) / 2) - 2 * g.len }))
      .filter((x) => Math.abs(raw[i] - x.g.start) <= 30 || Math.abs(raw[i] - x.g.end) <= 30)
      .sort((x, y) => x.score - y.score)[0];
    if (near) last = edges[i] = near.g.start;
  }
  // pass 2: the other edges are spread by letters over the voiced frames between their anchors
  const vAt = (f: number) => {
    let v = 0;
    for (const [a, b] of runs) {
      if (f <= a) break;
      v += Math.min(f, b) - a;
    }
    return v;
  };
  for (let i = 1; i < chunks.length; i++) {
    if (edges[i] !== null) continue;
    let a = i - 1;
    while (edges[a] === null) a--;
    let b = i + 1;
    while (edges[b] === null) b++;
    const va = vAt(edges[a]!);
    const vb = vAt(edges[b]!);
    const e = at(va + ((cum[i] - cum[a]) / (cum[b] - cum[a])) * (vb - va));
    const near = pauses.find((g) => Math.abs(e - g.start) <= 6 || Math.abs(e - g.end) <= 6);
    edges[i] = near && near.start > edges[i - 1]! + 6 && near.start < edges[b]! - 6 ? near.start : Math.round(e);
  }
  const E = edges as number[];
  const out = chunks.map((text, i) => ({ text, from: line.from + E[i], to: line.from + Math.max(E[i + 1], E[i] + 6) }));
  return out;
};
