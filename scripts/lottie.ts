// Lottie effects from LottieFiles' free public library (Lottie Simple License: free, also for commercial use;
// we credit the creator anyway). Saves public/lottie/<name>.json, a CREDITS row and a registry entry `lottie-<name>`.
//   npm run lottie -- search "dust cloud"                  (id, name, creator, page)
//   npm run lottie -- get dust-puff 107737 [--tint "#c9a06a"] [--desc "Dust puff rising"]
// --tint recolours every fill/stroke to one colour (keeps opacity), so an effect matches the film's palette.
// Never take animations with people, faces or figures (Islamic rules): effects and nature only. Needs curl.
import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const API = "https://graphql.lottiefiles.com/2022-08";
const args = process.argv.slice(2);
const opt = (k: string) => (args.includes(k) ? args[args.indexOf(k) + 1] : undefined);
const gql = (query: string, variables: Record<string, unknown>) =>
  JSON.parse(execFileSync("curl", ["-sS", "--fail", "-m", "40", "-H", "content-type: application/json", "--data", JSON.stringify({ query, variables }), API], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] })).data;

if (args[0] === "search") {
  const d = gql("query($q:String!){searchPublicAnimations(query:$q,first:12){edges{node{id name url createdBy{username}}}}}", { q: args[1] ?? "" });
  for (const { node } of d.searchPublicAnimations.edges) console.log(`${node.id}\t${node.name}\t${node.createdBy?.username ?? "?"}\t${node.url ?? ""}`);
  process.exit(0);
}

const [, name, idStr] = args;
if (args[0] !== "get" || !name || !/^[a-z0-9-]+$/.test(name) || !/^\d+$/.test(idStr ?? "")) {
  console.log('Usage: npm run lottie -- search "<words>" | get <name> <id> [--tint "#rrggbb"] [--desc "..."]');
  process.exit(1);
}
const a = gql("query($id:Int!){publicAnimation(id:$id){id name jsonUrl url frameRate createdBy{username}}}", { id: Number(idStr) }).publicAnimation;
if (!a?.jsonUrl) throw new Error(`No public animation ${idStr}`);
const json = JSON.parse(execFileSync("curl", ["-sS", "--fail", "-m", "60", a.jsonUrl], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }));

const tint = opt("--tint");
if (tint) {
  const rgb = [1, 3, 5].map((i) => parseInt(tint.slice(i, i + 2), 16) / 255);
  const isColor = (v: unknown) => Array.isArray(v) && v.length >= 3 && v.length <= 4 && v.every((x) => typeof x === "number" && x >= 0 && x <= 1);
  const walk = (o: unknown): void => {
    if (Array.isArray(o)) return o.forEach(walk);
    if (!o || typeof o !== "object") return;
    const r = o as Record<string, unknown>;
    // colour properties: fills/strokes ("fl"/"st" with c), gradient stops are left alone
    if ((r.ty === "fl" || r.ty === "st") && r.c && typeof r.c === "object") {
      const c = r.c as { k: unknown };
      if (isColor(c.k)) c.k = [...rgb, (c.k as number[])[3] ?? 1];
      else if (Array.isArray(c.k)) for (const kf of c.k as { s?: number[]; e?: number[] }[]) {
        if (isColor(kf.s)) kf.s = [...rgb, kf.s![3] ?? 1];
        if (isColor(kf.e)) kf.e = [...rgb, kf.e![3] ?? 1];
      }
    }
    Object.values(r).forEach(walk);
  };
  walk(json);
}

mkdirSync("public/lottie", { recursive: true });
writeFileSync(`public/lottie/${name}.json`, JSON.stringify(json));
const credits = "public/lottie/CREDITS.md";
if (!existsSync(credits)) writeFileSync(credits, "# Lottie animations\n\nFree public animations from LottieFiles (Lottie Simple License). Recoloured where noted.\n\n| File | Animation | Creator | Licence |\n|---|---|---|---|\n");
const page = a.url ?? `https://lottiefiles.com/free-animation/${a.id}`;
if (!readFileSync(credits, "utf8").includes(`\`${name}.json\``)) {
  appendFileSync(credits, `| \`${name}.json\` | [${String(a.name).replace(/\|/g, "/")}](${page})${tint ? ` (tint ${tint})` : ""} | ${a.createdBy?.username ?? "?"} | Lottie Simple License |\n`);
}
const reg = "src/two-d/library/registry.ts";
const key = `lottie-${name}`;
const src = readFileSync(reg, "utf8");
if (!src.includes(`"${key}"`)) {
  const desc = (opt("--desc") ?? a.name).replace(/"/g, "'");
  const i = src.lastIndexOf("};");
  writeFileSync(reg, `${src.slice(0, i).trimEnd()}\n  "${key}": { description: "${desc} (Lottie, public/lottie/${name}.json, ${json.fr ?? "?"} fps, ${json.op ?? "?"} frames)", tags: ["lottie", "effect"], builtFor: "library" },\n};\n`);
}
console.log(`Saved public/lottie/${name}.json (${a.name} by ${a.createdBy?.username ?? "?"}, ${json.w}x${json.h}, ${json.fr} fps, ${json.op} frames). Registered "${key}".`);
