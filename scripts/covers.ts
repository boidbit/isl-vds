// Covers (owner, 2026-12-17): render the creative suspense covers of films and squeeze each to <= 300 KB JPEG.
//   probe:  npx tsx scripts/covers.ts probe <film-id>... [--out dir] [--scale 0.25]   one frame per scene (montage input)
//   frames: npx tsx scripts/covers.ts frames <film-id> 120,480,900 [--out dir]         chosen nominal frames
//   render: npx tsx scripts/covers.ts render <film-id>... [--lang ur,en] [--out dir]   thumb-<id>[-en] -> <name>-thumb.jpg
//   (no ids after "render" = every film that has a `cover`). Needs REMOTION_BROWSER locally; CI has Chrome via Remotion.
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { out: { type: "string", default: "out/covers" }, scale: { type: "string", default: "0.25" }, lang: { type: "string", default: "ur,en" }, max: { type: "string", default: "300000" } },
});
const root = join(import.meta.dirname, "..");
const [mode, ...rest] = positionals;
const out = resolve(root, values.out!);
mkdirSync(out, { recursive: true });
const browserExecutable = process.env.REMOTION_BROWSER ?? null;
const chromiumOptions = { gl: (process.env.REMOTION_GL ?? "swangle") as "angle" | "swangle" };
const film = (id: string) => JSON.parse(readFileSync(join(root, "films", id, "film.json"), "utf8"));
const allCover = () => readdirSync(join(root, "films")).filter((id) => existsSync(join(root, "films", id, "film.json")) && film(id).cover);

/** PNG -> JPEG, the best quality that stays under --max bytes (default 300 KB). */
const toJpeg = (png: string, jpg: string) => {
  for (let q = 2; q <= 28; q++) {
    spawnSync("ffmpeg", ["-loglevel", "error", "-y", "-i", png, "-q:v", String(q), "-pix_fmt", "yuvj420p", jpg]);
    if (statSync(jpg).size <= Number(values.max)) return q;
  }
  return -1;
};

console.log("Bundling…");
const serveUrl = await bundle({ entryPoint: join(root, "src/index.ts"), publicDir: join(root, "public") });

if (mode === "probe" || mode === "frames") {
  const ids = mode === "probe" ? rest : [rest[0]];
  for (const id of ids) {
    const f = film(id);
    let frames: number[];
    if (mode === "frames") frames = rest[1].split(",").map(Number);
    else {
      const { FILMS } = await import("../src/two-d/films");
      const probe = Object.entries(FILMS[id].visuals.scenes).map(([k, v]) => ({ id: k, a: v.nominal[0], b: v.nominal[1] }));
      frames = [...new Set([...(f.thumbnail ? [f.thumbnail.at] : []), ...probe.map((s) => Math.round(s.a + Math.min(75, (s.b - s.a) / 2)))])].sort((x, y) => x - y);
    }
    for (const fr of frames) {
      const file = join(out, `${id}__${fr}.png`);
      const inputProps = { filmId: id, at: fr };
      // the props must be given to selectComposition too, or the composition keeps its default `at`
      const comp = await selectComposition({ serveUrl, id: "probe-frame", inputProps, browserExecutable, chromiumOptions });
      await renderStill({ serveUrl, composition: comp, frame: 0, output: file, inputProps, scale: Number(values.scale), browserExecutable, chromiumOptions });
    }
    console.log(`${id}: ${frames.length} frames (${f.scenes.length} scenes)`);
  }
} else if (mode === "render") {
  const ids = rest.length ? rest : allCover();
  const langs = values.lang!.split(",");
  for (const id of ids) {
    const f = film(id);
    for (const l of langs) {
      if (!f.languages.includes(l)) continue;
      const compId = l === "ur" ? `thumb-${id}` : `thumb-${id}-${l}`;
      const name = l === "ur" ? id : `${id}-${l}`;
      const png = join(out, `${name}-thumb.png`);
      const jpg = join(out, `${name}-thumb.jpg`);
      const comp = await selectComposition({ serveUrl, id: compId, inputProps: {}, browserExecutable, chromiumOptions });
      await renderStill({ serveUrl, composition: comp, frame: 0, output: png, inputProps: {}, browserExecutable, chromiumOptions });
      const q = toJpeg(png, jpg);
      rmSync(png);
      console.log(`${name}: ${compId} -> ${(statSync(jpg).size / 1000).toFixed(0)} KB (q ${q})`);
    }
  }
} else {
  console.error("usage: covers.ts probe|frames|render ...");
  process.exit(1);
}
