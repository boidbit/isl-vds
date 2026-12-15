// Generate all voices of a film with Gemini TTS in as few calls as possible.
//
//   GEMINI_API_KEY=... npm run voice -- <film-id> [--lang ur|en]
//   (--lang en uses GEMINI_API_KEY_EN when it is set, so the English track has its own quota)
//
// 1. Lines are grouped: the narrator gets one call for the whole film; characters are
//    paired (Gemini allows 2 speakers per call) and each pair gets one call.
// 2. Each call's audio is cut back into lines at the silences (<long pause> between lines).
//    If the cut does not line up, that group falls back to one call per line.
// 3. Every line gets a voice treatment (narrator: deep & warm; characters: clean & close),
//    is loudness-normalised, and gets a loudness envelope for lip-flap.
// Output: public/voice/<film>/*.wav + timing.json. Unchanged groups are reused.

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { FilmSchema, LANGS, PLATFORMS, TimingSchema, lineKey, localLine, outroKey, sceneLines, speakerVoice, voiceDir, type Film, type Lang, type Timing } from "../src/two-d/film/schema";
import { SR, splitAligned, splitByWeight, trim, type Pcm } from "./audio-split";
import { makeTilawat } from "./tilawat";

const root = join(import.meta.dirname, "..");
const filmId = process.argv[2];
const langArg = process.argv.indexOf("--lang");
const lang = (langArg > 0 ? process.argv[langArg + 1] : "ur") as Lang;
if (!filmId || !LANGS.includes(lang)) {
  console.error("Usage: npm run voice -- <film-id> [--lang ur|en]");
  process.exit(1);
}
const film: Film = FilmSchema.parse(JSON.parse(readFileSync(join(root, "films", filmId, "film.json"), "utf8")));
if (!film.voice.enabled) {
  console.log("Voice disabled in film.json, nothing to do.");
  process.exit(0);
}
if (!film.languages.includes(lang)) {
  console.error(`film.json "languages" does not include "${lang}".`);
  process.exit(1);
}
const key = (lang === "en" && process.env.GEMINI_API_KEY_EN) || process.env.GEMINI_API_KEY;
if (!key) {
  console.error("GEMINI_API_KEY is not set. Add it as a GitHub secret (Settings > Secrets and variables > Actions).");
  process.exit(1);
}

const outDir = join(root, "public", voiceDir(filmId, lang));
const rawDir = join(outDir, "raw");
mkdirSync(rawDir, { recursive: true });
const timingPath = join(outDir, "timing.json");
const previous: Timing | null = (() => {
  try {
    return existsSync(timingPath) ? TimingSchema.parse(JSON.parse(readFileSync(timingPath, "utf8"))) : null;
  } catch {
    return null;
  }
})();


// ------------------------------------------------------------------ wav helpers
const readWav = (buf: Buffer): Pcm => {
  let off = 12;
  while (off + 8 <= buf.length) {
    const id = buf.toString("ascii", off, off + 4);
    const size = buf.readUInt32LE(off + 4);
    if (id === "data") {
      const len = Math.min(size, buf.length - off - 8);
      return new Int16Array(buf.buffer.slice(buf.byteOffset + off + 8, buf.byteOffset + off + 8 + len - (len % 2)));
    }
    off += 8 + size + (size % 2);
  }
  return new Int16Array(buf.buffer.slice(buf.byteOffset + 44));
};
const writeWav = (pcm: Pcm) => {
  const data = Buffer.from(pcm.buffer, pcm.byteOffset, pcm.byteLength);
  const h = Buffer.alloc(44);
  h.write("RIFF", 0);
  h.writeUInt32LE(36 + data.length, 4);
  h.write("WAVE", 8);
  h.write("fmt ", 12);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(1, 22);
  h.writeUInt32LE(SR, 24);
  h.writeUInt32LE(SR * 2, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write("data", 36);
  h.writeUInt32LE(data.length, 40);
  return Buffer.concat([h, data]);
};

// ------------------------------------------------------------------ Gemini
const findAudio = (node: unknown): string | null => {
  if (!node || typeof node !== "object") return null;
  const o = node as Record<string, unknown>;
  if (o.type === "audio" && typeof o.data === "string") return o.data;
  const inline = o.inlineData as Record<string, unknown> | undefined;
  if (inline && typeof inline.data === "string") return inline.data;
  for (const v of Object.values(o)) {
    const found = Array.isArray(v) ? v.map(findAudio).find(Boolean) : findAudio(v);
    if (found) return found;
  }
  return null;
};

type Turn = { speaker: string; text: string; style?: string };

const synth = async (turns: Turn[]): Promise<Pcm> => {
  const speakers = [...new Set(turns.map((t) => t.speaker))];
  const multi = speakers.length > 1;
  const body = {
    model: film.voice.model,
    input: [
      {
        type: "user_input",
        content: turns.map((t) => {
          const sv = speakerVoice(film, t.speaker, lang);
          // a line's own acting note is added to the speaker's style (which keeps the "read exactly" rule)
          const style = [sv.style, t.style && `THIS LINE: ${t.style}`].filter(Boolean).join("; ");
          const meta = { type: "speech_metadata", ...(multi ? { speaker: t.speaker } : {}), ...(style ? { style } : {}) };
          return { type: "text", text: t.text, ...(multi || style ? { annotations: [meta] } : {}) };
        }),
      },
    ],
    response_format: { type: "audio" },
    generation_config: {
      speech_config: multi
        ? { speakers: speakers.map((s) => ({ speaker: s, voice: speakerVoice(film, s, lang).voice })) }
        : [{ voice: speakerVoice(film, speakers[0], lang).voice }],
    },
  };
  for (let attempt = 1; attempt <= 6; attempt++) {
    const res = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      const json = await res.json();
      const b64 = findAudio(json);
      if (!b64) throw new Error(`No audio in response: ${JSON.stringify(json).slice(0, 400)}`);
      const buf = Buffer.from(b64, "base64");
      return buf.toString("ascii", 0, 4) === "RIFF" ? readWav(buf) : new Int16Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length - (buf.length % 2)));
    }
    const msg = (await res.text()).slice(0, 500);
    if (res.status === 429 || res.status >= 500) {
      const wait = 4000 * 2 ** (attempt - 1);
      console.warn(`  HTTP ${res.status}, retrying in ${wait / 1000}s: ${msg}`);
      await new Promise((r) => setTimeout(r, wait));
      continue;
    }
    throw new Error(`Gemini TTS failed (HTTP ${res.status}): ${msg}`);
  }
  throw new Error("Gemini TTS failed after retries (free-tier rate limit?)");
};

// ------------------------------------------------------------------ voice treatment
const FX: Record<string, string> = {
  // deep, warm documentary narrator: low-end lift, gentle compression, a touch of room
  narrator: "highpass=f=60,bass=g=5:f=110,equalizer=f=3000:t=q:w=1.2:g=2,acompressor=threshold=-20dB:ratio=3:attack=5:release=120:makeup=2,aecho=0.8:0.55:38:0.07,loudnorm=I=-15:TP=-1.5:LRA=7",
  character: "highpass=f=80,bass=g=2:f=140,acompressor=threshold=-20dB:ratio=2.5:attack=5:release=100:makeup=2,aecho=0.8:0.5:22:0.05,loudnorm=I=-16:TP=-1.5:LRA=7",
};

/** Speed-up for this language (film.json voice.tempo), pitch kept. */
const TEMPO = film.voice.tempo?.[lang] ?? 1;
/** film.json voice.maxPause: every silence inside a line is cut down to this many seconds (a slow, pause-heavy take). */
const MAX_PAUSE = typeof film.voice.maxPause === "object" ? film.voice.maxPause[lang] : film.voice.maxPause;
/** voice.fx "natural" (owner, 2026-12-15: "ai na lage"): see FX_NATURAL. */
const NATURAL = film.voice.fx === "natural";
// natural: -50 dB keeps the breaths between phrases (at -40 dB they were cut away, a strong "AI" tell)
const SHORTEN = MAX_PAUSE ? `silenceremove=stop_periods=-1:stop_duration=${MAX_PAUSE}:stop_threshold=${NATURAL ? -50 : -40}dB:stop_silence=${MAX_PAUSE}:detection=rms,` : "";
if (NATURAL && TEMPO > 1.05) console.warn(`  voice.fx natural with tempo ${TEMPO}: above 1.05 the speed-up itself sounds machine-made; cut words instead`);
/** Natural treatment (2026-12-15 A/B on do-halke-kalime): the old chain's single 38 ms echo (aecho) gave a metallic,
 * comb-filtered "robot" ring and its 3:1 fast compression flattened every word to one level. Instead: cut the boxy
 * 250 Hz, a gentler low lift, light de-essing, slow 2:1 compression, a small real room (convolution with
 * public/sfx/room-ir-small.wav, 14% wet), loudness with more range (LRA 9), and a faint room tone so the gaps are
 * never dead digital silence. */
const FX_NATURAL = "highpass=f=70,equalizer=f=250:t=q:w=1:g=-1.5,bass=g=3:f=120,equalizer=f=2500:t=q:w=1:g=1,deesser=i=0.25,acompressor=threshold=-22dB:ratio=2:attack=15:release=200:makeup=1.5";
const ROOM_IR = join(root, "public", "sfx", "room-ir-small.wav");

const treat = (pcm: Pcm, speaker: string): Pcm => {
  const tmpIn = join(rawDir, "_in.wav");
  const tmpOut = join(rawDir, "_out.wav");
  writeFileSync(tmpIn, writeWav(pcm));
  const pre = SHORTEN + (TEMPO !== 1 ? `atempo=${TEMPO},` : "");
  const args = NATURAL && existsSync(ROOM_IR)
    ? ["-i", tmpIn, "-i", ROOM_IR, "-filter_complex",
       `[0:a]${pre}${FX_NATURAL},asplit[d][w];[w][1:a]afir=gtype=none[r];[d][r]amix=inputs=2:weights='1 0.14':normalize=0:duration=first,` +
       `loudnorm=I=-16:TP=-1.5:LRA=9,aresample=${SR}[v];anoisesrc=c=brown:r=${SR}:a=0.0015:seed=3,lowpass=f=900[n];` +
       `[v][n]amix=inputs=2:weights='1 1':normalize=0:duration=first`]
    : ["-i", tmpIn, "-af", pre + (speaker === "narrator" ? FX.narrator : FX.character)];
  const r = spawnSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", ...args, "-ar", String(SR), "-ac", "1", "-sample_fmt", "s16", tmpOut]);
  if (r.status !== 0) {
    console.warn(`  ffmpeg treatment failed, using dry voice: ${r.stderr?.toString().slice(0, 200)}`);
    return pcm;
  }
  return readWav(readFileSync(tmpOut));
};

/** Loudness per video frame, normalised 0..1 (drives the mouth). */
const envelope = (pcm: Pcm) => {
  const per = SR / film.fps;
  const vals: number[] = [];
  for (let f = 0; f * per < pcm.length; f++) {
    let sum = 0;
    const a = Math.floor(f * per);
    const b = Math.min(pcm.length, Math.floor((f + 1) * per));
    for (let i = a; i < b; i++) sum += pcm[i] * pcm[i];
    vals.push(Math.sqrt(sum / Math.max(1, b - a)));
  }
  const max = Math.max(1, ...vals);
  return vals.map((v) => Math.round(Math.min(1, (v / max) * 1.3) * 100) / 100);
};

// ------------------------------------------------------------------ plan the calls
type Entry = { key: string; speaker: string; text: string; style?: string; ending?: boolean };
const entries: Entry[] = [];
// tilawat lines (a qari reciting the ayat, real recording) are not sent to Gemini
const tilawatLines: { key: string; t: NonNullable<Film["scenes"][number]["lines"]>[number]["tilawat"] & object }[] = [];
film.scenes.forEach((sc) =>
  sceneLines(sc).forEach((raw, i) => {
    if (raw.tilawat) {
      tilawatLines.push({ key: lineKey(sc.id, i), t: raw.tilawat });
      return;
    }
    const l = localLine(raw, lang);
    entries.push({ key: lineKey(sc.id, i), speaker: l.speaker, text: l.voiceText.trim(), style: l.style });
  }),
);
// platform endings (film.json "endings"): spoken by the narrator at the end of the same take ("same", no extra call)
// or in a narrator call of their own ("separate": films voiced before endings existed)
const SEPARATE_ENDINGS = film.voice.endingsCall === "separate";
const endingEntries: Entry[] = film.endings
  ? PLATFORMS.map((p) => {
      const l = localLine(film.endings![p], lang);
      return { key: outroKey(p), speaker: "narrator", text: l.voiceText.trim(), style: l.style, ending: true };
    })
  : [];
if (!SEPARATE_ENDINGS) entries.push(...endingEntries);
const order = [...new Set(entries.map((e) => e.speaker))];
const groups: string[][] = [];
// voice.oneCall: narrator + one character share a single multi-speaker call (Gemini allows 2 speakers per call)
if (film.voice.oneCall && order.length <= 2) groups.push(order);
else if (order.includes("narrator")) groups.push(["narrator"]);
const others = groups.length && groups[0].length > 1 ? [] : order.filter((s) => s !== "narrator");
for (let i = 0; i < others.length; i += 2) groups.push(others.slice(i, i + 2));

const timing: Timing = { film: filmId, lines: {} };
console.log(`Voice track: ${lang}${lang === "en" && process.env.GEMINI_API_KEY_EN ? " (GEMINI_API_KEY_EN)" : ""}`);
let calls = 0;

const batches: { group: string[]; name: string; lines: Entry[] }[] = groups.map((group) => ({ group, name: group.join("+"), lines: entries.filter((e) => group.includes(e.speaker)) }));
if (SEPARATE_ENDINGS && endingEntries.length) batches.push({ group: ["narrator"], name: "endings", lines: endingEntries });

for (const { group, name, lines } of batches) {
  const hash = createHash("sha256")
    .update(JSON.stringify([film.voice.model, ...(TEMPO !== 1 ? [TEMPO] : []), ...(MAX_PAUSE ? [MAX_PAUSE] : []), ...(NATURAL ? ["natural"] : []), lines.map((l) => (l.style ? [l.speaker, l.text, l.style] : [l.speaker, l.text])), group.map((s) => speakerVoice(film, s, lang))]))
    .digest("hex")
    .slice(0, 16);
  const cached = process.env.VOICE_RAW !== "1" && lines.every((l) => previous?.lines[l.key]?.hash === hash && existsSync(join(root, "public", previous.lines[l.key].file)));
  if (cached) {
    lines.forEach((l) => (timing.lines[l.key] = previous!.lines[l.key]));
    console.log(`= [${group.join(" + ")}] ${lines.length} lines unchanged`);
    continue;
  }

  console.log(`→ [${group.join(" + ")}] ${lines.length} lines in one call`);
  // VOICE_RAW=1: re-cut the take already saved in raw/ (no Gemini call), e.g. after fixing the splitter
  const rawFile = join(rawDir, `${name}.wav`);
  const reuse = process.env.VOICE_RAW === "1" && existsSync(rawFile);
  const take = reuse ? readWav(readFileSync(rawFile)) : await synth(lines.map((l, i) => ({ speaker: l.speaker, style: l.style, text: i < lines.length - 1 ? `${l.text} <long pause>` : l.text })));
  if (reuse) console.log(`  (re-cut the saved take ${rawFile})`);
  else calls++;
  writeFileSync(rawFile, writeWav(take));
  const texts = lines.map((l) => l.text);
  // shorter / softer pauses before giving up (a fast take has short gaps between lines)
  // VOICE_CUTS=<json from scripts/align-cuts.py>: exact cut times (seconds in the raw take) found with Whisper
  const cutsFile = process.env.VOICE_CUTS;
  // an entry may be [end, start] instead of one time: the take between them is dropped (a spoken pause tag, a false start)
  const cutsJson = cutsFile && existsSync(cutsFile) ? JSON.parse(readFileSync(cutsFile, "utf8")) : undefined;
  const given: (number | [number, number])[] | undefined = cutsJson ? (cutsJson[name] ?? (group.length === 1 ? undefined : cutsJson[group[0]])) : undefined;
  let parts: Pcm[] | null = null;
  if (given && given.length === lines.length - 1) {
    console.log(`  cutting at the given times (${cutsFile})`);
    parts = [];
    let p0 = 0;
    for (const c of [...given, take.length / SR]) {
      const [end, next] = Array.isArray(c) ? c : [c, c];
      parts.push(trim(take.slice(p0, Math.round(end * SR))));
      p0 = Math.round(next * SR);
    }
  }
  parts ??= splitAligned(take, texts) ?? splitAligned(take, texts, 0.14, -36) ?? splitAligned(take, texts, 0.09, -32);
  if (!parts && process.env.VOICE_LINE_BY_LINE !== "1") {
    // never spend one call per line (free tier: 10 calls a day): cut the same take by text weight
    console.warn(`  could not cut the take into ${lines.length} lines at pauses; cutting by text length (no extra calls)`);
    parts = splitByWeight(take, texts);
  }
  if (!parts) {
    console.warn(`  could not cut the take into ${lines.length} lines; generating line by line instead (VOICE_LINE_BY_LINE=1)`);
    parts = [];
    for (const l of lines) {
      parts.push(trim(await synth([{ speaker: l.speaker, style: l.style, text: l.text }])));
      calls++;
    }
  }
  lines.forEach((l, i) => {
    const pcm = treat(parts![i], l.speaker);
    const file = `${voiceDir(filmId, lang)}/${l.key.replace("#", "-")}.wav`;
    writeFileSync(join(root, "public", file), writeWav(pcm));
    timing.lines[l.key] = { file, seconds: pcm.length / SR, hash, env: envelope(pcm) };
    console.log(`  ✓ ${l.key} ${l.speaker} ${(pcm.length / SR).toFixed(2)}s`);
  });
}

for (const { key: k, t } of tilawatLines) {
  const file = `${voiceDir(filmId, lang)}/${k.replace("#", "-")}.wav`;
  const hash = createHash("sha256").update(JSON.stringify(["tilawat", t])).digest("hex").slice(0, 16);
  if (previous?.lines[k]?.hash === hash && existsSync(join(root, "public", file))) {
    timing.lines[k] = previous.lines[k];
    console.log(`= ${k} tilawat ${t.ref} unchanged`);
    continue;
  }
  const r = await makeTilawat(t.ref, join(root, "public", file), { reciter: t.reciter, from: t.from, to: t.to });
  timing.lines[k] = { file, seconds: r.seconds, hash, env: [] };
  console.log(`  ✓ ${k} tilawat ${t.ref} (${r.reciterName}) ${r.seconds.toFixed(2)}s`);
}

writeFileSync(timingPath, JSON.stringify(timing));
console.log(`Wrote ${timingPath} (${calls} Gemini call${calls === 1 ? "" : "s"})`);
