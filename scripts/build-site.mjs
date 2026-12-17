// Build the videos page: merge every release's meta.json into _site/data.json.
// Run by .github/workflows/pages.yml after the release files are downloaded into _site/videos/<id>/.
import { existsSync, readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync, statSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";

const out = process.argv[2] ?? "_site";
const repo = process.env.GITHUB_REPOSITORY ?? "boidbit/isl-vds";
const dir = join(out, "videos");
mkdirSync(dir, { recursive: true });
const films = [];
for (const id of readdirSync(dir)) {
  const metaPath = join(dir, id, "meta.json");
  if (!existsSync(metaPath)) continue;
  const meta = JSON.parse(readFileSync(metaPath, "utf8"));
  // the repo's film.json wins for things that change without a re-render (reference check, publish text)
  const filmPath = join("films", id, "film.json");
  if (existsSync(filmPath)) {
    const film = JSON.parse(readFileSync(filmPath, "utf8"));
    meta.verified = film.source?.verified ?? meta.verified;
    for (const [lang, v] of Object.entries(meta.videos ?? {})) {
      if (film.publish?.[lang]) v.publish = film.publish[lang];
      for (const [p, pv] of Object.entries(v.platforms ?? {})) if (film.publish?.[p]?.[lang]) pv.publish = film.publish[p][lang];
    }
  }
  for (const [lang, v] of Object.entries(meta.videos ?? {})) {
    v.preview = existsSync(join(dir, id, v.preview)) ? `videos/${id}/${v.preview}` : null;
    v.poster = existsSync(join(dir, id, v.poster)) ? `videos/${id}/${v.poster}` : null;
    // the cover is a JPEG <= 300 KB (owner, 2026-12-17); old releases only have the 3 MB PNG named in meta.json
    const tj = v.thumb ? v.thumb.replace(/\.png$/, ".jpg") : null;
    const tp = v.thumb ? v.thumb.replace(/\.jpg$/, ".png") : null;
    const tf = [tj, tp].find((x) => x && existsSync(join(dir, id, x)));
    if (tf && tf === tj && tp && existsSync(join(dir, id, tp))) rmSync(join(dir, id, tp)); // keep the site small
    let tfin = tf;
    if (tf && tf.endsWith(".png")) {
      // a 3 MB PNG cover of an old film: squeeze it to a JPEG <= 300 KB at build time (ffmpeg, quality loop)
      const src = join(dir, id, tf);
      const dst = src.replace(/\.png$/, ".jpg");
      for (let q = 2; q <= 28; q++) {
        const r = spawnSync("ffmpeg", ["-loglevel", "error", "-y", "-i", src, "-q:v", String(q), "-pix_fmt", "yuvj420p", dst]);
        if (r.status !== 0 || !existsSync(dst)) break;
        if (statSync(dst).size <= 300000) {
          rmSync(src);
          tfin = tf.replace(/\.png$/, ".jpg");
          break;
        }
      }
    }
    v.thumb = tfin ? `videos/${id}/${tfin}` : null;
    v.full = `https://github.com/${repo}/releases/download/film-${id}/${v.full}`;
    for (const [p, pv] of Object.entries(v.platforms ?? {})) {
      pv.preview = existsSync(join(dir, id, pv.preview)) ? `videos/${id}/${pv.preview}` : null;
      pv.full = `https://github.com/${repo}/releases/download/film-${id}/${pv.full}`;
      if (!pv.preview) delete v.platforms[p];
    }
    if (!v.preview) delete meta.videos[lang];
  }
  films.push(meta);
}
films.sort((a, b) => (b.renderedAt ?? "").localeCompare(a.renderedAt ?? ""));
writeFileSync(join(out, "data.json"), JSON.stringify({ repo, builtAt: new Date().toISOString(), films }, null, 1));
console.log(`data.json: ${films.length} film(s)`);
