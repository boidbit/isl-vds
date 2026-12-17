// Frame where a film's platform ending starts (the same in every platform version), for the render workflow:
//   npx tsx scripts/film-outro.ts <film-id> <ur|en>   -> prints the start frame, or nothing when the film has no endings
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { OUTRO_ID, TimingSchema, voiceDir, type Lang } from "../src/two-d/film/schema";
import { planFilm } from "../src/two-d/film/timeline";
import { FILMS } from "../src/two-d/films";

const [id, lang = "ur"] = process.argv.slice(2) as [string, Lang];
const entry = FILMS[id];
if (!entry) throw new Error(`unknown film ${id}`);
if (entry.film.endings && (entry.film.endings.instagram || entry.film.endings.facebook)) {
  const tp = join(import.meta.dirname, "..", "public", voiceDir(id, lang), "timing.json");
  const timing = existsSync(tp) ? TimingSchema.parse(JSON.parse(readFileSync(tp, "utf8"))) : null;
  const outro = planFilm(entry.film, entry.visuals, timing, lang).scenes.find((s) => s.id === OUTRO_ID);
  if (outro) console.log(outro.start);
}
