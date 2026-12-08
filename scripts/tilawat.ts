// Tilawat (owner, 2026-12-08): whenever a film shows a Quran ayat, a qari recites it with the text on screen.
// Real recitation from the alquran.cloud API (cdn.islamic.network), never TTS. Used by scripts/voice.ts for lines
// with `tilawat` in film.json (0 Gemini calls); also a CLI to listen / find trim points:
//
//   npx tsx scripts/tilawat.ts 18:39 [--reciter ar.alafasy] [--from 0] [--to 6.2] [--out x.wav]
//   npx tsx scripts/tilawat.ts --reciters        (list the Arabic audio editions)
//
// The recording belongs to the reciter / producer (not CC0): credit him in the description; a Content ID claim
// is possible (owner's decision, 2026-12-08). Adab: no music / sound effects / narration under the recitation.

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

export const DEFAULT_RECITER = "ar.alafasy";
const API = "https://api.alquran.cloud/v1";

const getJson = async (url: string) => {
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url);
      if (r.ok) return (await r.json()) as { data: any };
    } catch {
      /* retry */
    }
    await new Promise((res) => setTimeout(res, 1500 * (i + 1)));
  }
  throw new Error(`tilawat: cannot fetch ${url}`);
};

/** Ayah info: global number, Arabic text, audio url, reciter name. */
export const ayahInfo = async (ref: string, reciter = DEFAULT_RECITER) => {
  const { data } = await getJson(`${API}/ayah/${ref}/${reciter}`);
  return { number: data.number as number, text: data.text as string, audio: data.audio as string, reciterName: (data.edition?.englishName ?? data.edition?.name ?? reciter) as string };
};

const dur = (file: string) => Number(spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]).stdout.toString().trim());

/**
 * Writes the recitation of `ref` (optionally only from..to seconds) as a 24 kHz mono wav at `out`, loudness matched
 * to the narration, with short fades. Returns its length in seconds.
 */
export const makeTilawat = async (ref: string, out: string, opts: { reciter?: string; from?: number; to?: number } = {}) => {
  const reciter = opts.reciter ?? DEFAULT_RECITER;
  const info = await ayahInfo(ref, reciter);
  const cache = join(tmpdir(), "tilawat-cache", reciter);
  mkdirSync(cache, { recursive: true });
  const mp3 = join(cache, `${info.number}.mp3`);
  if (!existsSync(mp3)) {
    const r = await fetch(info.audio);
    if (!r.ok) throw new Error(`tilawat: ${info.audio} -> ${r.status}`);
    writeFileSync(mp3, Buffer.from(await r.arrayBuffer()));
  }
  const full = dur(mp3);
  const from = Math.max(0, opts.from ?? 0);
  const to = Math.min(full, opts.to ?? full);
  const len = to - from;
  mkdirSync(dirname(out), { recursive: true });
  const fade = Math.min(0.25, len / 6);
  const r = spawnSync("ffmpeg", ["-v", "error", "-y", "-ss", String(from), "-t", String(len), "-i", mp3, "-af", `afade=t=in:d=${fade},afade=t=out:st=${Math.max(0, len - fade)}:d=${fade},loudnorm=I=-18:TP=-2:LRA=11`, "-ar", "24000", "-ac", "1", "-c:a", "pcm_s16le", out]);
  if (r.status !== 0) throw new Error(r.stderr.toString());
  return { seconds: dur(out), full, text: info.text, reciterName: info.reciterName, number: info.number };
};

// ------------------------------------------------------------------ CLI
if (process.argv[1]?.endsWith("tilawat.ts")) {
  const a = process.argv.slice(2);
  const opt = (n: string) => (a.indexOf(n) >= 0 ? a[a.indexOf(n) + 1] : undefined);
  if (a.includes("--reciters")) {
    const { data } = await getJson(`${API}/edition?format=audio&language=ar`);
    for (const e of data) console.log(`${e.identifier.padEnd(28)} ${e.englishName}`);
  } else if (a[0]) {
    const out = opt("--out") ?? join(tmpdir(), `tilawat-${a[0].replace(":", "-")}.wav`);
    const r = await makeTilawat(a[0], out, { reciter: opt("--reciter"), from: opt("--from") ? Number(opt("--from")) : undefined, to: opt("--to") ? Number(opt("--to")) : undefined });
    console.log(`${a[0]} (#${r.number}) ${r.reciterName}: full ayah ${r.full.toFixed(2)} s, written ${r.seconds.toFixed(2)} s -> ${out}\n${r.text}`);
  } else {
    console.log("Usage: npx tsx scripts/tilawat.ts <surah:ayah> [--reciter ar.alafasy] [--from s] [--to s] [--out file.wav] | --reciters");
  }
}
