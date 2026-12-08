import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { FILMS } from "../src/two-d/films";
import { captionChunks, nominalToActual, planFilm } from "../src/two-d/film/timeline";
import { LIBRARY } from "../src/two-d/library/registry";
import { compositionId, localLine, voiceDir } from "../src/two-d/film/schema";

const { film, visuals } = FILMS["pyasa-kutta"];

describe("2D film timing", () => {
  it("keeps the nominal design length when estimated speech fits", () => {
    const plan = planFilm(film, visuals, null);
    assert.ok(plan.totalFrames >= 960);
  });

  it("stretches a scene to fit a longer voice line and shifts later scenes", () => {
    const timing = { film: film.id, lines: { "s1-tapta-registan#0": { file: "x.wav", seconds: 6.5, hash: "h", env: [] } } };
    const plan = planFilm(film, visuals, timing);
    const s1 = plan.scenes[0];
    assert.ok(s1.duration >= Math.ceil((0.3 + 6.5 + 0.45) * 30), `s1 ${s1.duration}`);
    assert.equal(plan.scenes[1].start, s1.duration);
    assert.equal(s1.lines[0].frames, Math.ceil(6.5 * 30));
  });

  it("moves sound cues with their scene", () => {
    const timing = { film: film.id, lines: { "s1-tapta-registan#0": { file: "x.wav", seconds: 6.5, hash: "h", env: [] } } };
    const plan = planFilm(film, visuals, timing);
    assert.equal(nominalToActual(plan.scenes, 150), plan.scenes[1].start);
  });

  it("every asset the film lists exists in the library", () => {
    assert.deepEqual(film.assets.filter((a) => !LIBRARY[a]), []);
  });

  it("uses the English text for the en track and keeps ur paths unchanged", () => {
    const withEn = { ...film, scenes: film.scenes.map((sc) => ({ ...sc, en: { text: `EN ${sc.id}` } })) };
    const plan = planFilm(withEn, visuals, null, "en");
    assert.equal(plan.scenes[0].lines[0].text, `EN ${film.scenes[0].id}`);
    assert.equal(localLine({ speaker: "narrator", text: "Roman", voiceText: "देव" }).voiceText, "देव");
    assert.equal(voiceDir("x"), "voice/x");
    assert.equal(voiceDir("x", "en"), "voice/x-en");
    assert.equal(compositionId("x", "en"), "film-x-en");
  });
});

describe("captions follow the voice", () => {
  it("silence adds no caption time; a chunk after a comma starts when the voice returns", () => {
    // 1 s speech, 0.5 s pause, 1 s speech, then silence (envelope per frame at 30 fps)
    const env = [...Array(30).fill(0.8), ...Array(15).fill(0), ...Array(30).fill(0.8), ...Array(10).fill(0)];
    const c = captionChunks({ speaker: "narrator", text: "One day long ago, he walked home", from: 100, frames: env.length, env });
    assert.equal(c[0].text, "One day long ago,");
    assert.equal(c[0].from, 100);
    assert.equal(c[1].from, 145);
    assert.ok(c[c.length - 1].to <= 175);
  });
});

describe("tilawat lines", () => {
  it("a tilawat line is planned as the qari, in both languages", async () => {
    const { LineSchema, QARI } = await import("../src/two-d/film/schema");
    const line = LineSchema.parse({ text: "MashaAllah, la quwwata illa billah", en: { text: "What Allah wills; there is no power except with Allah" }, tilawat: { ref: "18:39", from: 3.1, to: 9.4 } });
    assert.equal(line.tilawat?.reciter, "ar.alafasy");
    assert.equal(localLine(line, "ur").speaker, QARI);
    assert.equal(localLine(line, "en").speaker, QARI);
    assert.throws(() => LineSchema.parse({ text: "x", tilawat: { ref: "18-39" } }));
  });
});
