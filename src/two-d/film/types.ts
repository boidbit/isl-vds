import type React from "react";
import type { Lang } from "./schema";

/** What a scene's render function can ask about the current moment. */
export type SceneCtx = {
  /** 0..1 mouth opening for a speaker right now (0 when silent). */
  talk: (speaker: string) => number;
  /** Is this speaker's line playing right now? */
  speaking: (speaker: string) => boolean;
  /** Local frame and real length of the scene. */
  local: number;
  duration: number;
};

/**
 * Visual side of a film (written in code by Claude per script, using library assets).
 * Every scene is designed on a "nominal" frame range; the player stretches it to the
 * real scene length, which comes from the narration audio.
 */
export type SceneVisual = {
  nominal: [number, number];
  render: (nominalFrame: number, ctx: SceneCtx) => React.ReactNode;
  /**
   * Optional 3D world (skill `hybrid-3d`): three.js nodes drawn in a ThreeCanvas UNDER the SVG picture, with the
   * same nominal frame. `render` then draws only the 2D cut-outs, foreground and air life (no full-frame background).
   */
  world?: (nominalFrame: number, ctx: SceneCtx) => React.ReactNode;
  /**
   * Optional: nominal frame where each spoken line (by index) starts. The player then stretches the scene piece by
   * piece so that a cut planned at that nominal frame lands exactly when the line starts (null = no anchor).
   */
  beats?: (number | null)[];
};

/** A sound cue. It plays up to 6 s; `until` (nominal frame, e.g. the shot's cut) or `dur` (seconds) stops it
 * earlier with a short fade (`fade` seconds, default 0.25) so a sound never runs over the next shot. */
export type SfxCue = { file: string; at: number; volume: number; until?: number; dur?: number; fade?: number };

/** What is in one frame, for scripts/frame-check.ts (3D films): the camera, the people (feet point, height in
 * meters, facing vector, who they talk to) and solid boxes the camera must stay out of. */
export type FrameInfo = {
  closeUp?: boolean;
  shot: { pos: [number, number, number]; at: [number, number, number]; fov?: number };
  actors: { key: string; at: [number, number, number]; h: number; face: [number, number, number]; to?: string }[];
  /** [x0, x1, y0, y1, z0, z1] */
  solids?: [number, number, number, number, number, number][];
};

export type FilmVisuals = {
  scenes: Record<string, SceneVisual>;
  ambience?: { file: string; volume: number };
  /** One-shot sounds on the nominal timeline (moved with their scene). */
  sfx: SfxCue[];
  /** HTML overlays (title cards, end text) on the nominal timeline. Use `tr(lang, {ur, en})` for on-screen text. */
  overlay?: (nominalFrame: number, lang: Lang) => React.ReactNode;
  /** True where the overlay shows its own caption (an Arabic card with its transliteration): the word captions hide. */
  noCaptions?: (nominalFrame: number) => boolean;
  /** Optional (3D films): describe a nominal frame for the automatic frame check (scripts/frame-check.ts). */
  inspect?: (nominalFrame: number, ctx: SceneCtx) => FrameInfo | null;
  /** Optional: hand-made thumbnails (owner 2026-12-13: "thumbnail bahut basic hai… curiosity bade"). [0] replaces the
   * frame thumbnail `thumb-<id>[-en]`; the rest are extra designs `thumb-<id>[-en]-v2`, `-v3`… Each draws the whole frame. */
  thumbnails?: React.FC<{ lang: Lang }>[];
};

/** Pick on-screen text for the language being rendered (falls back to Urdu/Roman). */
export const tr = (lang: Lang, t: { ur: string; en?: string }) => (lang === "en" && t.en ? t.en : t.ur);
