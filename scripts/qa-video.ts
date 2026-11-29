// Automatic QA of a rendered film (idea from github.com/mromidev/claude-animated-shorts short_qa.py, MIT; ffmpeg-only
// here so the GitHub runner needs nothing extra). Writes out/<name>-qa.md and out/<name>-sheet.jpg:
// specs, loudness (integrated LUFS + true peak), black / white flashes, frozen ("dead") stretches, and one contact
// sheet with a frame every 2 s (time burned in) so the owner and Claude can review the whole video at a glance.
//   npx tsx scripts/qa-video.ts out/<name>.mp4
import { execFileSync, spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const vid = process.argv[2];
if (!vid) {
  console.log("Usage: npx tsx scripts/qa-video.ts out/<name>.mp4");
  process.exit(1);
}
const base = vid.replace(/\.mp4$/, "");
const stderr = (args: string[]) => spawnSync("ffmpeg", ["-hide_banner", "-nostats", ...args], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 }).stderr;

const probe = JSON.parse(
  execFileSync("ffprobe", ["-v", "error", "-show_entries", "stream=codec_type,width,height,r_frame_rate:format=duration", "-of", "json", vid], { encoding: "utf8" }),
);
const v = probe.streams.find((s: { codec_type: string }) => s.codec_type === "video");
const dur = Number(probe.format.duration);

// loudness
const eb = stderr(["-i", vid, "-af", "ebur128=peak=true", "-f", "null", "-"]);
const lufs = Number(eb.match(/I:\s+(-?[\d.]+) LUFS/g)?.pop()?.match(/-?[\d.]+/)?.[0] ?? NaN);
const peak = Number(eb.match(/Peak:\s+(-?[\d.]+) dBFS/g)?.pop()?.match(/-?[\d.]+/)?.[0] ?? NaN);

// black and white flashes, frozen stretches (>= 1.5 s with no change = a dead frame)
const vf = stderr(["-i", vid, "-vf", "scale=270:-2,blackdetect=d=0.15:pix_th=0.08,negate,blackdetect=d=0.15:pix_th=0.06,negate,freezedetect=n=-55dB:d=1.5", "-an", "-f", "null", "-"]);
const spans = (re: RegExp) => [...vf.matchAll(re)].map((m) => [Number(m[1]), Number(m[2])] as [number, number]);
const blacks = spans(/black_start:([\d.]+) black_end:([\d.]+)/g);
const black = blacks.filter((_, i) => i % 2 === 0); // first detector = real black, second (after negate) = white
const white = blacks.filter((_, i) => i % 2 === 1);
const fs = [...vf.matchAll(/freeze_start: ([\d.]+)/g)].map((m) => Number(m[1]));
const fe = [...vf.matchAll(/freeze_end: ([\d.]+)/g)].map((m) => Number(m[1]));
const frozen = fs.map((a, i) => [a, fe[i] ?? dur] as [number, number]);

// contact sheet: one frame every 2 s, time burned in
const n = Math.ceil(dur / 2);
const cols = 10;
const rows = Math.ceil(n / cols);
spawnSync("ffmpeg", [
  "-hide_banner", "-loglevel", "error", "-y", "-i", vid,
  "-vf", `fps=1/2,scale=180:-2,drawtext=text='%{pts\\:hms}':x=6:y=6:fontsize=16:fontcolor=white:box=1:boxcolor=black@0.6,tile=${cols}x${rows}:padding=4:color=black`,
  "-frames:v", "1", "-q:v", "4", `${base}-sheet.jpg`,
]);

const t = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;
const list = (xs: [number, number][]) => (xs.length ? xs.map(([a, b]) => `${t(a)}-${t(b)}`).join(", ") : "none");
const ok = (c: boolean) => (c ? "OK" : "CHECK");
const md = `# QA: ${vid.split("/").pop()}

| Check | Value | |
|---|---|---|
| Size | ${v.width}x${v.height}, ${v.r_frame_rate} fps | |
| Length | ${t(dur)} (${dur.toFixed(1)} s) | ${ok(dur <= (v.height > v.width ? 180 : 3600))} |
| Loudness | ${lufs} LUFS (target -14) | ${ok(Math.abs(lufs + 14) <= 1.5)} |
| True peak | ${peak} dBFS (max -1) | ${ok(peak <= -1)} |
| Black frames | ${list(black)} | ${ok(!black.length)} (planned dark beats are fine) |
| White flashes | ${list(white)} | ${ok(!white.length)} (planned flashes are fine) |
| Frozen >= 1.5 s | ${list(frozen)} | ${ok(!frozen.length)} (a dead frame breaks the lively-motion rule) |

Contact sheet (a frame every 2 s): ${base.split("/").pop()}-sheet.jpg
`;
writeFileSync(`${base}-qa.md`, md);
console.log(md);
