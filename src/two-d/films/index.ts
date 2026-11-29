// Registry of 2D films: film.json (story, narration, voice) + visuals (scene code).
import billiAurAuratJson from "../../../films/billi-aur-aurat/film.json";
import gufaKeTeenJson from "../../../films/gufa-ke-teen/film.json";
import laalPattiJson from "../../../films/laal-patti-aur-cheel/film.json";
import samundarJson from "../../../films/samundar-mein-1000-dinar/film.json";
import teenAadmiJson from "../../../films/teen-aadmi-ek-imtihaan/film.json";
import pyasaKuttaJson from "../../../films/pyasa-kutta/film.json";
import soneKaMatkaJson from "../../../films/sone-ka-matka/film.json";
import joAajBhiDhansJson from "../../../films/jo-aaj-bhi-dhans-raha-hai/film.json";
import { FilmSchema, type Film } from "../film/schema";
import type { FilmVisuals } from "../film/types";
import { billiAurAuratVisuals } from "./BilliAurAurat";
import { gufaKeTeenVisuals } from "./GufaKeTeen";
import { laalPattiAurCheelVisuals } from "./LaalPattiAurCheel";
import { samundarMeinDinarVisuals } from "./SamundarMeinDinar";
import { teenAadmiVisuals } from "./TeenAadmi";
import { pyasaKuttaVisuals } from "./PyasaKuttaFilm";
import { soneKaMatkaVisuals } from "./SoneKaMatka";
import { joAajBhiDhansVisuals } from "./JoAajBhiDhans";

export const FILMS: Record<string, { film: Film; visuals: FilmVisuals }> = {
  "billi-aur-aurat": { film: FilmSchema.parse(billiAurAuratJson), visuals: billiAurAuratVisuals },
  "gufa-ke-teen": { film: FilmSchema.parse(gufaKeTeenJson), visuals: gufaKeTeenVisuals },
  "laal-patti-aur-cheel": { film: FilmSchema.parse(laalPattiJson), visuals: laalPattiAurCheelVisuals },
  "samundar-mein-1000-dinar": { film: FilmSchema.parse(samundarJson), visuals: samundarMeinDinarVisuals },
  "teen-aadmi-ek-imtihaan": { film: FilmSchema.parse(teenAadmiJson), visuals: teenAadmiVisuals },
  "pyasa-kutta": { film: FilmSchema.parse(pyasaKuttaJson), visuals: pyasaKuttaVisuals },
  "sone-ka-matka": { film: FilmSchema.parse(soneKaMatkaJson), visuals: soneKaMatkaVisuals },
  "jo-aaj-bhi-dhans-raha-hai": { film: FilmSchema.parse(joAajBhiDhansJson), visuals: joAajBhiDhansVisuals },
};
