// English hashtags for YouTube / Instagram / Facebook (owner, 2026-12-16: "bahut generic hashtag aate hain, global audience chahiye").
//   npm run hashtags -- <film-id>            show the proposed sets next to the current ones
//   npm run hashtags -- --all                the same for every film that has publish.en
//   npm run hashtags -- <film-id|--all> --write   write them into film.json (publish.en, publish.instagram.en, publish.facebook.en)
// Recipe (pool: scripts/hashtag-pool.json): the film's own story-specific tags + its source tag + one global storytelling tag
// + broad #Islam + a rotating reminder tag, so two films never carry the same generic set. YouTube 7 (the first 3 show above the
// title), Instagram 5 (its cap), Facebook 5. Trend tags (Ramadan, Eid, Friday, hot) are added by the videos page at copy time.
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const pool = JSON.parse(readFileSync(join(root, "scripts", "hashtag-pool.json"), "utf8"));
const args = process.argv.slice(2);
const write = args.includes("--write");
const ids = args.includes("--all")
  ? readdirSync(join(root, "films")).filter((d) => existsSync(join(root, "films", d, "film.json")))
  : args.filter((a) => !a.startsWith("--"));
if (!ids.length) { console.log("usage: npm run hashtags -- <film-id|--all> [--write]"); process.exit(1); }

const STOP = new Set(pool.stop);
const low = (t) => t.toLowerCase();
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const rot = (list, id, salt) => list[hash(id + salt) % list.length];
const SOURCE = /^#(sahih|bukhari|muslim$|tirmidhi|abudawud|nasai|ibnmajah|muwatta)/i;
function sourceTag(refs, own) {
  const r = refs.join(" ").toLowerCase();
  if (/bukhari/.test(r)) return "#SahihBukhari";
  if (/muslim/.test(r)) return "#SahihMuslim";
  if (/tirmidhi/.test(r)) return "#Tirmidhi";
  if (/dawud|dawood/.test(r)) return "#AbuDawud";
  if (/nasa/.test(r)) return "#Nasai";
  if (/majah/.test(r)) return "#IbnMajah";
  if (/quran|surah|\b\d{1,3}:\d{1,3}\b/.test(r)) return "#Quran";
  return own.find((t) => SOURCE.test(t)) || null;
}
function build(film) {
  const id = film.id, own = film.publish.en.hashtags || [];
  const refs = film.source?.references || [];
  const src = sourceTag(refs, own);
  const spec = own.filter((t) => !STOP.has(low(t)) && !SOURCE.test(t) && low(t) !== low(src || ""));
  const THEMES = new Set(pool.themes.map(low));
  const themes = spec.filter((t) => THEMES.has(low(t))), names = spec.filter((t) => !THEMES.has(low(t)));
  // theme word first (it leads the 3 tags above a YouTube title), then a name / story word, then the next theme word...
  const story = [themes[0], names[0], themes[1], names[1], themes[2], names[2]].filter(Boolean);
  spec.splice(0, spec.length, ...story);
  const g1 = rot(pool.global, id, "g1");
  const g2 = pool.global.filter((g) => g !== g1)[hash(id + "g2") % (pool.global.length - 1)];
  const rem = rot(pool.reminder, id, "r");
  const uniq = (arr, n) => { const seen = new Set(); const out = []; for (const t of arr) if (t && !seen.has(low(t))) { seen.add(low(t)); out.push(t); } return out.slice(0, n); };
  return {
    yt: [...uniq([spec[0], src || spec[1], g1, "#Islam", spec[1], rem, spec[2], g2], 6), "#Shorts"],
    ig: uniq([spec[0], src || spec[1], "#Islam", g2, spec[1] || rem, rem, "#Muslim"], 5),
    fb: uniq([spec[0], src || spec[1], rem, "#Family", rot(pool.global, id, "fbg"), "#Faith"], 5),
  };
}

let changed = 0;
for (const id of ids) {
  const path = join(root, "films", id, "film.json");
  if (!existsSync(path)) { console.log(`✗ ${id}: not found`); continue; }
  const film = JSON.parse(readFileSync(path, "utf8"));
  if (!film.publish?.en) continue;
  const next = build(film);
  const ig = film.publish.instagram?.en, fb = film.publish.facebook?.en;
  console.log(`${id}\n  YT  ${film.publish.en.hashtags.join(" ")}\n   →  ${next.yt.join(" ")}${ig ? `\n  IG  ${ig.hashtags.join(" ")}\n   →  ${next.ig.join(" ")}` : ""}${fb ? `\n  FB  ${fb.hashtags.join(" ")}\n   →  ${next.fb.join(" ")}` : ""}`);
  if (write) {
    const raw = readFileSync(path, "utf8");
    const jobs = [[["publish", "en"], next.yt], [["publish", "instagram", "en"], next.ig], [["publish", "facebook", "en"], next.fb]];
    // every "hashtags" array in document order = the order of a walk over the parsed object (keys keep insertion order)
    const paths = [];
    (function walk(o, p) { if (Array.isArray(o)) return o.forEach((x, i) => walk(x, [...p, i])); if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) { if (k === "hashtags") paths.push([...p]); else walk(v, [...p, k]); } })(film, []);
    const re = /"hashtags"\s*:\s*\[[^\]]*\]/g;
    const hits = [...raw.matchAll(re)];
    if (hits.length !== paths.length) { console.log(`✗ ${id}: ${hits.length} hashtag arrays in text, ${paths.length} in data: not written`); continue; }
    let out = raw, shift = 0;
    for (const [want, tags] of jobs) {
      const i = paths.findIndex((p) => p.join(".") === want.join("."));
      if (i < 0) continue;
      const m = hits[i], text = m[0];
      const multi = text.includes("\n"), first = text.match(/\[\s*\n(\s*)"/);
      const body = multi ? "[\n" + tags.map((t) => `${first?.[1] ?? "  "}${JSON.stringify(t)}`).join(",\n") + "\n" + (text.match(/\n(\s*)\]$/)?.[1] ?? "") + "]" : "[" + tags.map((t) => JSON.stringify(t)).join(", ") + "]";
      const fresh = `"hashtags": ${body}`;
      out = out.slice(0, m.index + shift) + fresh + out.slice(m.index + shift + text.length);
      shift += fresh.length - text.length;
    }
    JSON.parse(out); // must stay valid
    writeFileSync(path, out);
    changed++;
  }
}
if (write) console.log(`\nwritten: ${changed} film(s)`);
