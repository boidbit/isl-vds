// Film format for the 2D pipeline: films/<id>/film.json
import { z } from "zod";

/** Languages a film can be voiced in. "ur" = the main Hindustani track (Roman Urdu captions, Devanagari voice text). */
export const LANGS = ["ur", "en"] as const;
export type Lang = (typeof LANGS)[number];

/** Accounts a film is posted to (owner, 2026-12-07: own YouTube, Instagram and Facebook account per language). Each gets
 * its own last few seconds (film.json `endings`: a story-specific call to action) and its own caption + 5 hashtags. */
export const PLATFORMS = ["youtube", "instagram", "facebook"] as const;
export type Platform = (typeof PLATFORMS)[number];
export const PLATFORM_CODE: Record<Platform, string> = { youtube: "yt", instagram: "ig", facebook: "fb" };
/** Scene id of the platform ending appended after the last scene. */
export const OUTRO_ID = "outro";
/** Voice line key of a platform ending (public/voice/<id>/timing.json). */
export const outroKey = (p: Platform) => `outro-${p}#0`;

/** English version of a line: caption text + optional voice text (defaults to text). */
const TranslationSchema = z.object({ text: z.string(), voiceText: z.string().optional() });

export const LineSchema = z.object({
  /** Who speaks: "narrator" or a character id from voice.speakers. */
  speaker: z.string().default("narrator"),
  /** Roman Hindi/Urdu: shown as caption. */
  text: z.string(),
  /** Text sent to the voice model (Devanagari reads best). Defaults to text. English tags like <sigh> allowed. */
  voiceText: z.string().optional(),
  /** English track (needed when film.languages has "en"). */
  en: TranslationSchema.optional(),
  /** Acting note for this one line (both languages), e.g. the narrator quoting a rough bandit. Overrides the speaker style. */
  style: z.string().optional(),
  /**
   * Tilawat (owner, 2026-12-08): this line is a qari reciting the ayat (real recording via scripts/tilawat.ts, not TTS,
   * same audio in both languages). `text` / `en.text` = what the caption shows (transliteration / translation);
   * the visuals show the Arabic. from/to = seconds inside the recitation (to use one complete phrase of a long ayah).
   * The player silences sound effects and ambience under it; the narrator does not speak over it.
   */
  /** Seconds of held silence after this line (a beat on a face, e.g. 2 s on Abraha after "mere do sau oont"). */
  pauseAfter: z.number().min(0).max(4).optional(),
  /** Text-only line (owner, 2026-12-19): no voice for it. Used by the share ending: caption + "Share" pill on screen for ~2.5 s, silent.
   * voice.ts never sends it to Gemini; the player ignores any old clip of it. */
  noVoice: z.boolean().optional(),
  tilawat: z
    .object({
      ref: z.string().regex(/^\d{1,3}:\d{1,3}$/),
      reciter: z.string().default("ar.alafasy"),
      from: z.number().min(0).optional(),
      to: z.number().positive().optional(),
      /** Arabic text of the recited phrase: the player shows it on the tilawat card with the translation (line text). */
      arabic: z.string().optional(),
    })
    .optional(),
});

export const FilmSceneSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  /** Legacy single narration line (same as lines: [{speaker: "narrator", ...}]). */
  narration: z.string().optional(),
  voiceText: z.string().optional(),
  /** English for the legacy narration line. */
  en: TranslationSchema.optional(),
  lines: z.array(LineSchema).optional(),
  /** Max fraction of the scene the spoken lines may cover (leave room for an end card). */
  subtitleMax: z.number().min(0.1).max(1).optional(),
  /** Location tag shown top-centre for the first 2 s of the scene (e.g. {ur: "Samundar ke us paar", en: "Across the sea"}). */
  place: z.object({ ur: z.string(), en: z.string().optional() }).optional(),
});

/** YouTube upload text for one channel (shown on the site with copy buttons). */
const PublishSchema = z.object({
  /** Main hook title (under ~70 chars, curiosity + emotion, no clickbait lies). */
  title: z.string(),
  /** 2-3 alternative titles to A/B test. */
  alts: z.array(z.string()).default([]),
  description: z.string(),
  hashtags: z.array(z.string()).default([]),
});

const Pt = z.tuple([z.number(), z.number()]);
/** Suspense thumbnail: one frame of the film + big hook text + red circle/arrow on the mystery. Coordinates 0..1. */
const ThumbnailSchema = z.object({
  /** Nominal frame of the film visuals to use (pick a strong emotion + the mystery, never the ending). */
  at: z.number(),
  /** 2-4 BIG words. */
  text: z.object({ ur: z.string(), en: z.string().optional() }),
  /** Zoom into the frame (1 = none) around `focus`. */
  zoom: z.number().min(1).max(4).default(1),
  focus: Pt.default([0.5, 0.5]),
  /** Red circle around the mystery: [x, y], radius as a fraction of the width. */
  circle: z.object({ at: Pt, r: z.number() }).optional(),
  /** Red arrow pointing at [x, y] from direction `from` (degrees, 0 = from the right). */
  arrow: z.object({ at: Pt, from: z.number().default(-40) }).optional(),
  /** Text block at the top (default) or bottom. */
  textAt: z.enum(["top", "bottom"]).default("top"),
});

/** Creative suspense cover (skill new-film 3c3): two frames of the film (cold top = the doubt / the face, warm bottom = the
 * impossible thing) + label + two-line text + ribbon, 1080x1920. `at` = nominal frame; `focus` (0..1) lands on `y` px of its half. */
const CoverSideSchema = z.object({
  at: z.number(),
  zoom: z.number().min(1).max(4).default(1.4),
  focus: Pt.default([0.5, 0.5]),
  /** where the focus point lands, in px inside its half (top: 560, bottom: 370 by default) */
  y: z.number().optional(),
});
const CoverSchema = z.object({
  top: CoverSideSchema,
  bottom: CoverSideSchema,
  label: z.object({ ur: z.string(), en: z.string().optional() }),
  /** 1-2 lines: line 1 gold-yellow (setup / quote), line 2 white with a red glow (the shock), ending ?! or ! */
  lines: z.object({ ur: z.array(z.string()).min(1).max(2), en: z.array(z.string()).min(1).max(2).optional() }),
  ribbon: z.object({ ur: z.string(), en: z.string().optional() }),
  /** line colours; two equal colours = ONE sentence (same colour + same size on both lines; owner 2026-12-19) */
  colors: z.array(z.string()).optional(),
});

/** `styleEn`: style prompt for the English track (else `style` is used). */
const SpeakerSchema = z.object({ voice: z.string(), style: z.string().default(""), styleEn: z.string().optional() });

export const FilmSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/, "use lowercase-kebab-case"),
  title: z.string(),
  fps: z.number().int().default(30),
  /** landscape = 1920x1080 (YouTube), short = 1080x1920 (Shorts) */
  format: z.enum(["landscape", "short"]).default("landscape"),
  /** Camera motion blur samples per frame (1 = off). Smoother motion, slower render. */
  motionBlur: z.number().int().min(1).max(10).default(1),
  /** Voice/caption tracks to render: "ur" -> film-<id>, "en" -> film-<id>-en. */
  languages: z.array(z.enum(LANGS)).min(1).default(["ur"]),
  source: z.object({ references: z.array(z.string()).min(1), verified: z.boolean() }),
  voice: z
    .object({
      enabled: z.boolean().default(true),
      model: z.string().default("gemini-3.8-flash-tts"),
      voice: z.string().default("Sulafat"),
      style: z.string().default(""),
      styleEn: z.string().optional(),
      speakers: z.record(SpeakerSchema).default({}),
      /** Narrator + one character voice in ONE Gemini call (max 2 speakers per call), instead of one call each. */
      oneCall: z.boolean().default(false),
      /** Cut every silence inside a line down to this many seconds (slow takes with long "…" pauses), e.g. 0.3. */
      /** a number for every language, or per language ({ ur: 0.27, en: 0.2 }) */
      maxPause: z.union([z.number().min(0.1).max(1), z.record(z.string(), z.number().min(0.1).max(1))]).optional(),
          /** Platform endings: "same" = spoken at the end of the narration take (new films, no extra call); "separate" =
       * their own narrator call (films voiced before endings existed). */
      endingsCall: z.enum(["same", "separate"]).default("same"),
      /** Speed-up of every spoken line per language (ffmpeg atempo, pitch kept), e.g. {ur: 1.12, en: 1.06}. Skill fast-and-alive. */
      tempo: z.object({ ur: z.number().min(0.8).max(1.4).optional(), en: z.number().min(0.8).max(1.4).optional() }).optional(),
    })
    .default({}),
  assets: z.array(z.string()).default([]),
  /** Closing call to action, spoken by the narrator after the last scene (~2-2.5 s), ONE ask, no "follow" in the voice (2026-12-15).
   * NEW FILMS (owner, 2026-12-17): only `youtube` is written and it is the ONE ending for every account (a share ask, e.g. "ye kahani kisi
   * ek ko bhej do"); one mp4 per language. `instagram` / `facebook` stay optional for older films that have their own ending versions. */
  endings: z.object({ youtube: LineSchema, instagram: LineSchema.optional(), facebook: LineSchema.optional() }).optional(),
  /** Title / description / hashtags per channel: ur/en = YouTube; instagram/facebook = those accounts (5 hashtags each). */
  publish: z
    .object({
      ur: PublishSchema.optional(),
      en: PublishSchema.optional(),
      instagram: z.object({ ur: PublishSchema.optional(), en: PublishSchema.optional() }).optional(),
      facebook: z.object({ ur: PublishSchema.optional(), en: PublishSchema.optional() }).optional(),
    })
    .default({}),
  thumbnail: ThumbnailSchema.optional(),
  /** Creative suspense cover (skill new-film 3c3); when set it IS `thumb-<id>` (shorts only). */
  cover: CoverSchema.optional(),
  /** Film look preset (colour grade, grain, thumbnail colours) from src/two-d/film/looks.ts. Each film picks a
   * different one so the channel's videos and thumbnails do not all look the same. */
  look: z.string().optional(),
  /** Burned-in subtitles per language. Urdu/Hindi videos have none (owner's decision: the Roman captions did not
   * match the Hindustani speech); the English video keeps them. */
  captions: z.object({ ur: z.boolean().default(false), en: z.boolean().default(true) }).default({}),
  /** Caption text colour for narrator lines (default white). The ink style uses its yellow. */
  captionColor: z.string().optional(),
  /** Shorts: the last frames blend into the first frame so the video loops seamlessly (more replays). */
  loopEnding: z.boolean().default(true),
  /** Scene changes (skill motion-bar): "zoom" = fast push-in on the old shot + zoom-out on the new one, "whip" = sideways
   * whip-pan; both with directional blur and a whoosh, 0.3 s. "none" = plain cut (old films). Shorts only. */
  transitions: z.enum(["none", "zoom", "whip"]).default("none"),
  /** Subtle handheld camera shake over the whole picture, 0 = off .. 1 = strong (0.3 is plenty). Shorts only. */
  handheld: z.number().min(0).max(1).default(0),
  /** owner, 2026-12-11 (hard 50 s limit): every scene lasts exactly as long as its voice in each language, even shorter
   * than its nominal (Urdu) length: the pictures then play slightly faster. Off = a scene never gets shorter than nominal. */
  fitVoice: z.boolean().default(false),
  /** Khamosh film (owner, 2026-12-15: "khamosh film pehle try karo"): no narrator, no TTS. Needs voice.enabled=false. A scene lasts
   * exactly its nominal length; the story text is cards drawn by the visuals' overlay; the platform ending is a card with
   * `endings.<platform>.text` held for `outroSeconds` (no voice timing). */
  silent: z.object({ outroSeconds: z.number().min(2).max(8).default(4) }).optional(),
  /** Words per caption chunk (Gol-Sir Toon, owner 2026-12-08: one word at a time, big, pop-in). Default 3 = old films. */
  captionWords: z.number().int().min(1).max(3).default(3),
  /** English/other captions: highlight the word being spoken (colour pop). */
  wordHighlight: z.boolean().default(true),
  scenes: z.array(FilmSceneSchema).min(1),
});

export type Film = z.infer<typeof FilmSchema>;
export type FilmLine = z.infer<typeof LineSchema>;
/** Speaker id of a tilawat line in the plan (the player silences sound effects under it). */
export const QARI = "qari";

/** All spoken lines of a scene (legacy narration folded in). */
export const sceneLines = (scene: Film["scenes"][number]): FilmLine[] =>
  scene.lines ?? (scene.narration ? [{ speaker: "narrator", text: scene.narration, voiceText: scene.voiceText, en: scene.en }] : []);

/** A line in one language (English falls back to the main text if missing; the validator flags that). */
export const localLine = (line: FilmLine, lang: Lang = "ur") => {
  const speaker = line.tilawat ? QARI : line.speaker;
  if (lang === "en" && line.en) return { speaker, text: line.en.text, voiceText: line.en.voiceText ?? line.en.text, style: line.style };
  return { speaker, text: line.text, voiceText: line.voiceText ?? line.text, style: line.style };
};

/** Where the voice of a language lives (under public/). "ur" keeps the original folder. */
export const voiceDir = (filmId: string, lang: Lang = "ur") => (lang === "ur" ? `voice/${filmId}` : `voice/${filmId}-${lang}`);

/** Remotion composition id of a film's thumbnail in one language. */
export const thumbnailId = (filmId: string, lang: Lang = "ur") => (lang === "ur" ? `thumb-${filmId}` : `thumb-${filmId}-${lang}`);

/** Remotion composition id of a film in one language. */
export const compositionId = (filmId: string, lang: Lang = "ur", platform: Platform = "youtube") =>
  (lang === "ur" ? `film-${filmId}` : `film-${filmId}-${lang}`) + (platform === "youtube" ? "" : `-${PLATFORM_CODE[platform]}`);

/** Upload text of one account (YouTube = publish.ur / publish.en). */
export const publishFor = (film: Film, lang: Lang, platform: Platform = "youtube") =>
  platform === "youtube" ? film.publish[lang] : film.publish[platform]?.[lang];

export const lineKey = (sceneId: string, i: number) => `${sceneId}#${i}`;

/** Voice + style for a speaker (narrator falls back to voice.voice / voice.style). */
export const speakerVoice = (film: Film, speaker: string, lang: Lang = "ur") => {
  const sv = film.voice.speakers[speaker] ?? { voice: film.voice.voice, style: film.voice.style, styleEn: film.voice.styleEn };
  return { voice: sv.voice, style: lang === "en" && sv.styleEn ? sv.styleEn : sv.style };
};

/** Written by scripts/voice.ts into public/voice/<id>/timing.json */
export const TimingSchema = z.object({
  film: z.string(),
  lines: z.record(
    z.object({
      file: z.string(),
      seconds: z.number().positive(),
      hash: z.string(),
      /** Loudness per video frame 0..1, drives lip-flap. */
      env: z.array(z.number()).default([]),
      /** Caption words with their start second inside the clip (scripts/caption-times.py). Optional: without it captions fall back to a letter-based estimate. */
      words: z.array(z.tuple([z.string(), z.number()])).optional(),
    }),
  ),
});
export type Timing = z.infer<typeof TimingSchema>;

/** Platforms that get their own video: always YouTube (the main one), plus Instagram / Facebook only when the film has its own ending for them. */
export const endingPlatforms = (film: { endings?: { instagram?: unknown; facebook?: unknown } }): Platform[] =>
  film.endings ? PLATFORMS.filter((p) => p === "youtube" || !!(film.endings as Record<string, unknown>)[p]) : ["youtube"];
