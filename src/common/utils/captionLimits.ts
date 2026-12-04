/**
 * File: captionLimits.ts
 * Path: src/common/utils/captionLimits.ts
 * Description: The Letters/Words-per-caption limits and their clamps — moved out of the
 *   renderer-only captionStyles.ts (which re-exports these) so the main-process auto-caption
 *   upload feature can clamp a campaign's saved limits too, without importing renderer code.
 */
export const CAPTION_CHARS = { min: 6, max: 40, def: 16 } as const;
export const CAPTION_WORDS = { min: 1, max: 6, def: 3 } as const;

export const clampChars = (n: unknown): number =>
  typeof n === "number" && Number.isFinite(n) ? Math.min(CAPTION_CHARS.max, Math.max(CAPTION_CHARS.min, Math.round(n))) : CAPTION_CHARS.def;
export const clampWords = (n: unknown): number =>
  typeof n === "number" && Number.isFinite(n) ? Math.min(CAPTION_WORDS.max, Math.max(CAPTION_WORDS.min, Math.round(n))) : CAPTION_WORDS.def;
