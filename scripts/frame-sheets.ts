// Dense contact sheets (owner, 2026-12-07): a frame every N seconds (default 1 s) of a rendered composition, 20 per
// sheet (5 x 4, time stamp on each), so every second is looked at before the GitHub render.
//   npx tsx scripts/frame-sheets.ts <film-id> [--lang ur|en] [--platform youtube|instagram|facebook] [--every 1]
//        [--from 0] [--to <s>] [--frames 120,480] [--out <dir>]
//   --frames: nominal-ish frame numbers to render instead of the regular grid (e.g. the list from frame-check).
// Writes <out>/sheet-01.jpg, sheet-02.jpg… (default out = out/sheets/<composition>). Needs REMOTION_BROWSER locally.
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { spawnSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { compositionId, type Lang, type Platform } from "../src/two-d/film/schema";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    lang: { type: "string", default: "ur" },
    platform: { type: "string", default: "youtube" },
    every: { type: "string", default: "1" },
    from: { type: "string", default: "0" },
    to: { type: "string" },
    frames: { type: "string" },
    out: { type: "string" },
    scale: { type: "string", default: "0.25" },
    comp: { type: "string" }, // any composition id (test compositions), instead of a film id
    concurrency: { type: "string", default: "4" },
  },
});
const root = join(import.meta.dirname, "..");
const comp = values.comp ?? compositionId(positionals[0], values.lang as Lang, values.platform as Platform);
const out = values.out ?? join(root, "out", "sheets", comp);
const tmp = join(out, "frames");
rmSync(out, { recursive: true, force: true });
mkdirSync(tmp, { recursive: true });
const browserExecutable = process.env.REMOTION_BROWSER ?? null;
const chromiumOptions = { gl: (process.env.REMOTION_GL ?? "angle") as "angle" | "swangle" };

console.log(`Bundling…`);
const serveUrl = await bundle({ entryPoint: join(root, "src/index.ts"), publicDir: join(root, "public") });
const composition = await selectComposition({ serveUrl, id: comp, inputProps: {}, browserExecutable, chromiumOptions });
const fps = composition.fps;
const last = composition.durationInFrames - 1;
const frames = values.frames
  ? values.frames.split(",").map((s) => Math.min(last, Math.max(0, Number(s))))
  : (() => {
      const a = Math.round(Number(values.from) * fps);
      const b = Math.min(last, values.to ? Math.round(Number(values.to) * fps) : last);
      const st = Math.max(1, Math.round(Number(values.every) * fps));
      const list: number[] = [];
      for (let f = a; f <= b; f += st) list.push(f);
      return list;
    })();
console.log(`${comp}: ${frames.length} frames (${(composition.durationInFrames / fps).toFixed(1)} s video)`);

const name = (f: number) => join(tmp, `${String(f).padStart(5, "0")}.png`);
let next = 0;
const worker = async () => {
  while (next < frames.length) {
    const f = frames[next++];
    await renderStill({ serveUrl, composition, frame: f, output: name(f), inputProps: {}, scale: Number(values.scale), browserExecutable, chromiumOptions });
  }
};
await Promise.all(Array.from({ length: Number(values.concurrency) }, worker));

// tile 20 per sheet with the time on each frame
for (let s = 0; s * 20 < frames.length; s++) {
  const part = frames.slice(s * 20, s * 20 + 20);
  while (part.length % 5) part.push(part[part.length - 1]);
  const inputs = part.flatMap((f) => ["-i", name(f)]);
  const labels = part.map((f, i) => `[${i}:v]scale=270:-2,drawtext=text='${(f / fps).toFixed(1)}s':x=8:y=8:fontsize=26:fontcolor=white:box=1:boxcolor=black@0.6[v${i}]`);
  const cols = 5;
  const rows = part.length / cols;
  const layout = part.map((_, i) => `${(i % cols) * 270}_${Math.floor(i / cols) * 480}`).join("|");
  const filter = `${labels.join(";")};${part.map((_, i) => `[v${i}]`).join("")}xstack=inputs=${part.length}:layout=${layout}:fill=black`;
  const file = join(out, `sheet-${String(s + 1).padStart(2, "0")}.jpg`);
  const r = spawnSync("ffmpeg", ["-v", "error", "-y", ...inputs, "-filter_complex", filter, "-frames:v", "1", "-q:v", "4", file]);
  if (r.status !== 0) throw new Error(r.stderr.toString());
  console.log(`  ${file} (${rows} rows)`);
}
