// Automatic frame check (owner, 2026-12-07): every 0.25 s of a 3D film, from the film's own data (visuals.inspect),
// find the mistakes an eye misses between contact-sheet frames:
//   - ulta: someone talks to a person while facing away from them on screen
//   - paas: two people closer than 0.55 m, or drawn inside each other on screen
//   - kata: a person cut by the frame edge (more than a third outside) or the head cut off at the top
//   - bada: a person over 2.2x the screen height (closer than head and shoulders: camera far too close)
// inspect reports the visible height (a sitting/kneeling person ~0.62 of standing).
//   - diwar: the camera inside a solid box (wall, house) of the set
//   npx tsx scripts/frame-check.ts <film-id> [--step 0.25]
// Prints the problems grouped into time ranges (nominal seconds = the Urdu video) and writes out/check/<id>.json
// with the frames to look at (render them with scripts/frame-sheets.ts --frames). Exit 1 when something is found.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { FILMS } from "../src/two-d/films";
import type { FrameInfo, SceneCtx } from "../src/two-d/film/types";
import { project, shotCamera } from "../src/three-d/library/World3D";

const VW = 1080;
const VH = 1920;
const { values, positionals } = parseArgs({ allowPositionals: true, options: { step: { type: "string", default: "0.25" }, tail: { type: "string", default: "6" } } });
const id = positionals[0];
const entry = FILMS[id];
if (!entry) throw new Error(`unknown film ${id}`);
const inspect = entry.visuals.inspect;
if (!inspect) {
  console.log(`${id}: no visuals.inspect, nothing to check (add one: skill render-and-check "Frame check")`);
  process.exit(0);
}
const fps = entry.film.fps;
const ctx: SceneCtx = { talk: () => 0, speaking: () => false, local: 0, duration: 1 };
const end = Math.max(...Object.values(entry.visuals.scenes).map((s) => s.nominal[1])) + Number(values.tail) * fps; // + the platform ending
const step = Math.max(1, Math.round(Number(values.step) * fps));

type Issue = { f: number; kind: string; what: string };
const issues: Issue[] = [];
const inside = (p: number[], b: number[]) => p[0] > b[0] && p[0] < b[1] && p[1] > b[2] && p[1] < b[3] && p[2] > b[4] && p[2] < b[5];

for (let f = 0; f < end; f += step) {
  const info: FrameInfo | null = inspect(f, ctx);
  if (!info) continue;
  for (const b of info.solids ?? []) if (!info.closeUp && inside(info.shot.pos, b)) issues.push({ f, kind: "diwar", what: `camera inside a solid box [${b.join(", ")}]` });
  if (info.closeUp) continue;
  const cam = shotCamera(info.shot, VW, VH);
  const on = info.actors
    .map((a) => {
      const p = project(cam, a.at, VW, VH);
      const q = project(cam, [a.at[0] + a.face[0], a.at[1] + a.face[1], a.at[2] + a.face[2]], VW, VH);
      const hpx = p.pxPerM * a.h;
      const wpx = hpx * 0.42;
      return { a, p, q, hpx, x0: p.x - wpx / 2, x1: p.x + wpx / 2, y0: p.y - hpx, y1: p.y };
    })
    .filter((o) => o.p.inFront && o.p.dist > 0.3 && o.x1 > 0 && o.x0 < VW && o.y0 < VH);
  for (const o of on) {
    const out = Math.max(0, -o.x0) + Math.max(0, o.x1 - VW);
    if (o.hpx > VH * 2.2) issues.push({ f, kind: "bada", what: `${o.a.key} is ${(o.hpx / VH).toFixed(1)}x the screen height (more than head and shoulders)` });
    else if (out / (o.x1 - o.x0) > 0.34 && o.hpx > VH * 0.2) issues.push({ f, kind: "kata", what: `${o.a.key} ${Math.round((100 * out) / (o.x1 - o.x0))}% outside the frame` });
    else if (o.y0 < -0.06 * VH && o.y1 < VH * 1.15) issues.push({ f, kind: "kata", what: `${o.a.key}: head cut at the top` });
    if (o.a.to) {
      const t = on.find((x) => x.a.key === o.a.to);
      if (t && Math.abs(t.p.x - o.p.x) > 40 && Math.sign(o.q.x - o.p.x) !== Math.sign(t.p.x - o.p.x)) issues.push({ f, kind: "ulta", what: `${o.a.key} talks to ${t.a.key} but faces away on screen` });
    }
  }
  for (let i = 0; i < on.length; i++)
    for (let j = i + 1; j < on.length; j++) {
      const A = on[i];
      const B = on[j];
      const d = Math.hypot(A.a.at[0] - B.a.at[0], A.a.at[2] - B.a.at[2]);
      if (d < 0.55) issues.push({ f, kind: "paas", what: `${A.a.key} and ${B.a.key} ${d.toFixed(2)} m apart` });
      else {
        const ix = Math.max(0, Math.min(A.x1, B.x1) - Math.max(A.x0, B.x0));
        const iy = Math.max(0, Math.min(A.y1, B.y1) - Math.max(A.y0, B.y0));
        const small = Math.min((A.x1 - A.x0) * (A.y1 - A.y0), (B.x1 - B.x0) * (B.y1 - B.y0));
        if ((ix * iy) / small > 0.55 && Math.abs(A.p.dist - B.p.dist) < 1.2) issues.push({ f, kind: "paas", what: `${A.a.key} and ${B.a.key} drawn inside each other` });
      }
    }
}

// group the same problem over consecutive checks into one time range
const groups: { kind: string; what: string; f0: number; f1: number }[] = [];
for (const it of issues) {
  const key = `${it.kind}|${it.what.replace(/[\d.]+/g, "#")}`;
  const g = groups.find((x) => `${x.kind}|${x.what.replace(/[\d.]+/g, "#")}` === key && it.f - x.f1 <= step);
  if (g) g.f1 = it.f;
  else groups.push({ kind: it.kind, what: it.what, f0: it.f, f1: it.f });
}
const sec = (f: number) => (f / fps).toFixed(2);
if (!groups.length) console.log(`✓ ${id}: no frame problems found (checked every ${values.step} s, ${Math.ceil(end / step)} frames)`);
for (const g of groups) console.log(`✗ ${g.kind.padEnd(5)} ${sec(g.f0)}-${sec(g.f1)} s (frames ${g.f0}-${g.f1}): ${g.what}`);
const dir = join(import.meta.dirname, "..", "out", "check");
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, `${id}.json`), JSON.stringify({ id, step: Number(values.step), problems: groups, frames: groups.map((g) => Math.round((g.f0 + g.f1) / 2)) }, null, 1));
process.exit(groups.length ? 1 : 0);
