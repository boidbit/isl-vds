// Hashtags for YouTube / Instagram / Facebook, English AND Urdu/Hindi (owner, 2026-12-16: "global audience + trending, har video mein").
//   npm run hashtags -- <film-id|--all> [--lang en|ur|both] [--date YYYY-MM-DD] [--write]
// en: composes the set from scripts/hashtag-pool.json (theme + source + global storytelling + #Islam + a rotating reminder tag,
//     YouTube 7 with #Shorts last, Instagram 5, Facebook 5), then adds today's trend tags. Same sizes for ur.
// ur: the same recipe in Roman Urdu (pool.ur): the film's own theme / story words first, then source, a story tag that also
//     reaches people who never search "Islamic" (#UrduKahani / #HindiKahani / #SabaqAmozKahani...), #Islam; then trend tags.
// Trend tags = site/trends.json (hot, hand-picked with an expiry; seasonal windows) active on --date (default today).
// A set that already holds a trend tag is left alone, so running it twice changes nothing. Nothing is written without --write.
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const pool = JSON.parse(readFileSync(join(root, "scripts", "hashtag-pool.json"), "utf8"));
const trends = JSON.parse(readFileSync(join(root, "site", "trends.json"), "utf8"));
const argv = process.argv.slice(2);
const opt = (n, d) => (argv.includes(n) ? argv[argv.indexOf(n) + 1] : d);
const write = argv.includes("--write");
const langs = opt("--lang", "both") === "both" ? ["en", "ur"] : [opt("--lang", "both")];
const now = new Date();
const date = opt("--date", `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`);
const skip = new Set(["--lang", "--date"].filter((n) => argv.includes(n)).map((n) => argv[argv.indexOf(n) + 1]));
const ids = argv.includes("--all")
  ? readdirSync(join(root, "films")).filter((d) => existsSync(join(root, "films", d, "film.json")))
  : argv.filter((a) => !a.startsWith("--") && !skip.has(a));
if (!ids.length) { console.log("usage: npm run hashtags -- <film-id|--all> [--lang en|ur|both] [--date YYYY-MM-DD] [--write]"); process.exit(1); }

const low = (t) => t.toLowerCase();
const hashed = (t) => (t.startsWith("#") ? t : "#" + t);
// trend tags active on `date` for a channel language: hot (hand-picked, with an expiry), then season windows
function active(lang, id) {
  const out = [];
  // tags picked for this film (hot[].films) come first, then the rest in list order
  const mine = (h) => [].concat(h.films || []).includes(id);
  const hot = trends.hot || [];
  for (const h of [...hot.filter(mine), ...hot.filter((h) => !mine(h))]) if ([].concat(h.lang || ["en", "ur"]).includes(lang) && (!h.expires || date <= h.expires)) out.push(hashed(h.tag));
  for (const w of trends.seasonal || []) if (date >= w.from && date <= w.to) out.push(...(w[lang] || []).map(hashed));
  return [...new Set(out)];
}
const ALLTREND = new Set([...(trends.hot || []).map((h) => low(hashed(h.tag))), ...(trends.seasonal || []).flatMap((w) => [...(w.en || []), ...(w.ur || [])].map((t) => low(hashed(t))))]);
/** Add today's trend tags to one set. YouTube: after the first 3 (max 2 tags, ur capped at 12); Instagram / Facebook: replaces the last tag (stays 5). */
function withTrend(tags, kind, lang, id) {
  if (tags.some((t) => ALLTREND.has(low(t)))) return tags; // already has one: leave it
  const add = active(lang, id).filter((t) => !tags.some((x) => low(x) === low(t)));
  if (!add.length) return tags;
  if (kind === "yt") { const out = [...tags]; out.splice(3, 0, ...add.slice(0, 2)); return out.slice(0, 9); }
  return [...tags.slice(0, 4), add[0]];
}
const poolOf = (lang) => (lang === "ur" ? pool.ur : pool);
const stopOf = (lang) => new Set([...poolOf(lang).stop, ...ALLTREND]); // baked trend tags are not story tags: strip them before re-composing
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const rot = (list, id, salt) => list[hash(id + salt) % list.length];
const SOURCE = /^#(sahih|bukhari|muslim$|tirmidhi|abudawud|nasai|ibnmajah|muwatta)/i;
function sourceTag(refs, own) {
  // only the story's own source counts: a Hadith named after "in harmony with" is the fundamentals check, not the source
  const r = refs.map((x) => x.split(/in harmony with/i)[0]).join(" ").toLowerCase();
  if (/bukhari/.test(r)) return "#SahihBukhari";
  if (/muslim/.test(r)) return "#SahihMuslim";
  if (/tirmidhi/.test(r)) return "#Tirmidhi";
  if (/dawud|dawood/.test(r)) return "#AbuDawud";
  if (/nasa/.test(r)) return "#Nasai";
  if (/majah/.test(r)) return "#IbnMajah";
  if (/quran|surah|\b\d{1,3}:\d{1,3}\b/.test(r)) return "#Quran";
  return own.find((t) => SOURCE.test(t)) || null;
}
function build(film, lang) {
  const P = poolOf(lang), STOP = stopOf(lang);
  const id = film.id, own = film.publish[lang].hashtags || [];
  const refs = film.source?.references || [];
  const src = sourceTag(refs, own);
  const spec = own.filter((t) => !STOP.has(low(t)) && !SOURCE.test(t) && low(t) !== low(src || ""));
  const THEMES = new Set(P.themes.map(low));
  const themes = spec.filter((t) => THEMES.has(low(t))), names = spec.filter((t) => !THEMES.has(low(t)));
  // theme word first (it leads the 3 tags above a YouTube title), then a name / story word, then the next theme word...
  const story = [themes[0], names[0], themes[1], names[1], themes[2], names[2]].filter(Boolean);
  spec.splice(0, spec.length, ...story);
  const g1 = rot(P.global, id, "g1");
  const g2 = P.global.filter((g) => g !== g1)[hash(id + "g2") % (P.global.length - 1)];
  const rem = rot(P.reminder, id, "r");
  const uniq = (arr, n) => { const seen = new Set(); const out = []; for (const t of arr) if (t && !seen.has(low(t))) { seen.add(low(t)); out.push(t); } return out.slice(0, n); };
  return {
    yt: [...uniq([spec[0], src || spec[1], g1, "#Islam", spec[1], rem, spec[2], g2], 6), "#Shorts"],
    ig: uniq([spec[0], src || spec[1], "#Islam", g2, spec[1] || rem, rem, "#Muslim"], 5),
    fb: uniq([spec[0], src || spec[1], rem, P.family[0], rot(P.global, id, "fbg"), P.family[1]], 5),
  };
}

const KINDS = { yt: [], ig: ["instagram"], fb: ["facebook"] };
const pathOf = (lang, kind) => (kind === "yt" ? ["publish", lang] : ["publish", KINDS[kind][0], lang]);
const get = (film, lang, kind) => pathOf(lang, kind).reduce((o, k) => o?.[k], film)?.hashtags;
let changed = 0, unchanged = 0;
for (const id of ids) {
  const path = join(root, "films", id, "film.json");
  if (!existsSync(path)) { console.log(`✗ ${id}: not found`); continue; }
  const film = JSON.parse(readFileSync(path, "utf8"));
  if (!film.publish) continue;
  const jobs = [], lines = [];
  for (const lang of langs) {
    if (!film.publish[lang]) continue;
    const base = build(film, lang);
    for (const kind of ["yt", "ig", "fb"]) {
      const old = get(film, lang, kind);
      if (!old) continue;
      const next = withTrend(base[kind], kind, lang, id);
      if (next.join(" ") === old.join(" ")) continue;
      jobs.push([pathOf(lang, kind), next]);
      lines.push(`  ${lang.toUpperCase()} ${kind.toUpperCase()}  ${old.join(" ")}\n      →  ${next.join(" ")}`);
    }
  }
  if (!jobs.length) { unchanged++; continue; }
  console.log(`${id}\n${lines.join("\n")}`);
  if (write) {
    const raw = readFileSync(path, "utf8");
    // every "hashtags" array in document order = the order of a walk over the parsed object (keys keep insertion order)
    const paths = [];
    (function walk(o, p) { if (Array.isArray(o)) return o.forEach((x, i) => walk(x, [...p, i])); if (o && typeof o === "object") for (const [k, v] of Object.entries(o)) { if (k === "hashtags") paths.push([...p]); else walk(v, [...p, k]); } })(film, []);
    const hits = [...raw.matchAll(/"hashtags"\s*:\s*\[[^\]]*\]/g)];
    if (hits.length !== paths.length) { console.log(`✗ ${id}: ${hits.length} hashtag arrays in text, ${paths.length} in data: not written`); continue; }
    let out = raw;
    // replace from the end of the file backwards, so the earlier offsets stay right whatever order the jobs come in
    const todo = jobs.map(([want, tags]) => [paths.findIndex((p) => p.join(".") === want.join(".")), tags]).filter(([i]) => i >= 0).sort((a, b) => b[0] - a[0]);
    for (const [i, tags] of todo) {
      const m = hits[i], text = m[0];
      const multi = text.includes("\n"), first = text.match(/\[\s*\n(\s*)"/);
      const body = multi ? "[\n" + tags.map((t) => `${first?.[1] ?? "  "}${JSON.stringify(t)}`).join(",\n") + "\n" + (text.match(/\n(\s*)\]$/)?.[1] ?? "") + "]" : "[" + tags.map((t) => JSON.stringify(t)).join(", ") + "]";
      const fresh = `"hashtags": ${body}`;
      out = out.slice(0, m.index) + fresh + out.slice(m.index + text.length);
    }
    JSON.parse(out); // must stay valid
    writeFileSync(path, out);
    changed++;
  }
}
console.log(`\n${write ? `written: ${changed}` : `would change: ${ids.length - unchanged}`} film(s), ${unchanged} already fine (date ${date}, ${langs.join("+")}, trend now: en ${active("en").join(" ") || "none"} | ur ${active("ur").join(" ") || "none"})`);
