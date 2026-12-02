// Frame clock of a film from its committed voice (skill blender-world): where every scene, line and (optionally)
// word falls on the timeline, so scene `nominal` ranges can be set to the real voiced length (nominal = actual) and
// each action / camera move can land on the narrator's word.
//   npx tsx scripts/film-clock.ts <film-id> [ur|en] [--json]
// Words: films/<id>/words-<lang>.json from scripts/word-times.py (optional).
import { existsSync, readFileSync } from "node:fs";
import { GAP_SECONDS, LEAD_SECONDS, TAIL_SECONDS } from "../src/two-d/film/timeline";

const id = process.argv[2];
const lang = (process.argv[3] && !process.argv[3].startsWith("--") ? process.argv[3] : "ur") as "ur" | "en";
const film = JSON.parse(readFileSync(`films/${id}/film.json`, "utf8"));
const timing = JSON.parse(readFileSync(`public/voice/${id}${lang === "en" ? "-en" : ""}/timing.json`, "utf8")).lines as Record<string, { seconds: number }>;
const wordsPath = `films/${id}/words-${lang}.json`;
const words: Record<string, [string, number][]> = existsSync(wordsPath) ? JSON.parse(readFileSync(wordsPath, "utf8")) : {};
const fps = film.fps ?? 30;
let cursor = 0;
const out: { scene: string; start: number; end: number; lines: { key: string; from: number; frames: number; text: string; words: [string, number][] }[] }[] = [];
for (const sc of film.scenes) {
  let t = Math.round(LEAD_SECONDS * fps);
  const lines = sc.lines.map((l: { text: string; en: { text: string } }, i: number) => {
    const key = `${sc.id}#${i}`;
    const frames = Math.ceil((timing[key]?.seconds ?? 2) * fps);
    const from = cursor + t;
    t += frames + Math.round(GAP_SECONDS * fps);
    return { key, from, frames, text: lang === "en" ? l.en.text : l.text, words: (words[key] ?? []).map(([w, s]) => [w, from + Math.round(s * fps)] as [string, number]) };
  });
  const dur = t + Math.round((TAIL_SECONDS - GAP_SECONDS) * fps);
  out.push({ scene: sc.id, start: cursor, end: cursor + dur, lines });
  cursor += dur;
}
if (process.argv.includes("--json")) console.log(JSON.stringify(out));
else {
  for (const s of out) {
    console.log(`${s.scene}: ${s.start}-${s.end} (${((s.end - s.start) / fps).toFixed(1)} s)`);
    for (const l of s.lines) console.log(`  ${l.from} +${l.frames}  ${l.text}${l.words.length ? "\n    " + l.words.map(([w, f]) => `${w}@${f}`).join(" ") : ""}`);
  }
  console.log(`total ${cursor} frames (${(cursor / fps).toFixed(1)} s)`);
}
