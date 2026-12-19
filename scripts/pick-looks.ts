// Draw the people of a new film at random from the look pool (src/two-d/library/LookPool.ts).
//   npx tsx scripts/pick-looks.ts <film-id> [--lead man|woman|boy|young|mid|old|any] [--side 2] [--need woman,boy] [--dry]
// - lead: random archetype that was NOT the lead of the last 5 films and not used by the last 2 films at all;
// - side characters: random, distinct, not used by the last 2 films (relaxed if the pool runs short);
// - --need: kinds the story needs (woman, boy, old...) are drawn first;
// - every pick gets a palette 0..2 and a NEW face seed; the result is written to films/look-pool-log.json
//   (unless --dry) and printed for the camera plan. Re-running for the same film id replaces its entry.
import fs from "node:fs";
import { POOL, type PoolEntry } from "../src/two-d/library/LookPool";

const LOG = "films/look-pool-log.json";
type Pick = { id: string; palette: number; seed: number; role: string };
type Entry = { film: string; date: string; picks: Pick[] };

const args = process.argv.slice(2);
const film = args.find((a) => !a.startsWith("--"));
const flag = (n: string) => {
  const i = args.indexOf(`--${n}`);
  return i >= 0 ? args[i + 1] : undefined;
};
if (!film) {
  console.error("usage: npx tsx scripts/pick-looks.ts <film-id> [--lead man|woman|boy|young|mid|old|any] [--side 2] [--need woman,boy] [--dry]");
  process.exit(1);
}

const log: { history: Entry[] } = fs.existsSync(LOG) ? JSON.parse(fs.readFileSync(LOG, "utf8")) : { history: [] };
const hist = log.history.filter((h) => h.film !== film); // newest last
const last2 = new Set(hist.slice(-2).flatMap((h) => h.picks.map((p) => p.id)));
const last5Leads = new Set(hist.slice(-5).map((h) => h.picks.find((p) => p.role === "lead")?.id).filter(Boolean) as string[]);

const rnd = (n: number) => Math.floor(Math.random() * n);
const choose = <T,>(xs: T[]): T => xs[rnd(xs.length)];
const matches = (e: PoolEntry, want: string) => want === "any" || e.kind === want || e.band === want;

const taken = new Set<string>();
const picks: Pick[] = [];
// face seeds: film number-ish base from the history length so seeds never repeat across films
const base = 8000 + (hist.length + 1) * 100;
let n = 0;
const draw = (role: string, want: string, strict: boolean) => {
  let pool = POOL.filter((e) => matches(e, want) && !taken.has(e.id));
  let cand = pool.filter((e) => !last2.has(e.id) && (role !== "lead" || !last5Leads.has(e.id)));
  // a lead never repeats one of the last 5 leads, even when the last 2 films used every archetype
  // (2026-12-19: tum-to-badshah-ho drew mazdoor right after das-ghulam's mazdoor lead)
  if (!cand.length && role === "lead") cand = pool.filter((e) => !last5Leads.has(e.id));
  if (!cand.length) cand = pool.filter((e) => !last2.has(e.id));
  if (!cand.length) cand = pool;
  if (!cand.length) return;
  const e = choose(cand);
  taken.add(e.id);
  picks.push({ id: e.id, palette: rnd(3), seed: base + ++n, role });
};

draw("lead", flag("lead") ?? "man", true);
for (const w of (flag("need") ?? "").split(",").filter(Boolean)) draw("side", w, false);
const sideN = Number(flag("side") ?? 1);
let guard = 0;
while (picks.filter((p) => p.role === "side").length < sideN + (flag("need") ?? "").split(",").filter(Boolean).length && guard++ < 20) draw("side", "any", false);

console.log(`Looks for ${film} (random, logged):`);
for (const p of picks) {
  const e = POOL.find((x) => x.id === p.id)!;
  console.log(`  ${p.role.padEnd(5)} ${p.id.padEnd(13)} palette ${p.palette}  seed ${p.seed}  scale ${e.scale}  | ${e.who}`);
}
console.log(`Use: poolLook("<id>", <seed>, <palette>)  and  poolScale("<id>")  (src/two-d/library/LookPool.ts)`);
if (!args.includes("--dry")) {
  hist.push({ film, date: new Date().toISOString().slice(0, 10), picks });
  fs.writeFileSync(LOG, JSON.stringify({ history: hist }, null, 1) + "\n");
  console.log(`logged in ${LOG}`);
}
