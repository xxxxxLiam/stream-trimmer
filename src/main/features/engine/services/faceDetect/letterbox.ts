/**
 * File: letterbox.ts
 * Path: src/main/features/engine/services/faceDetect/letterbox.ts
 * Description: Pure geometry for fitting a source frame into YuNet's fixed 640x640 input without
 *   distorting it — scale down to fit, pad the rest with black at the bottom/right (never stretch,
 *   never center-pad, so a detected box only needs dividing by `scale` to land back in source
 *   pixels — no offset to undo). The actual pixel resize is ffmpeg's job (the frame-sampling
 *   pipeline asks it for exactly this box via its own scale+pad filter); this module only computes
 *   where that box ends up, and maps a decoded detection back out of it.
 */
import { YUNET_INPUT_SIZE } from "./yunetDecode";

export interface LetterboxBox {
  scale: number;
  fitWidth: number;
  fitHeight: number;
}

/** How a `sourceWidth`x`sourceHeight` frame fits into the model's 640x640 input, letterboxed. */
export function fitToYunetInput(sourceWidth: number, sourceHeight: number): LetterboxBox {
  const scale = Math.min(YUNET_INPUT_SIZE / sourceWidth, YUNET_INPUT_SIZE / sourceHeight);
  return { scale, fitWidth: Math.round(sourceWidth * scale), fitHeight: Math.round(sourceHeight * scale) };
}

/** Maps a center detected in the 640x640 input back to a 0-1 fraction of the original source frame. */
export function faceCenterToSourceFraction(cx: number, cy: number, sourceWidth: number, sourceHeight: number, box: LetterboxBox): { x: number; y: number } {
  return { x: cx / box.scale / sourceWidth, y: cy / box.scale / sourceHeight };
}

/** The inverse of `faceCenterToSourceFraction`: a 0-1 source fraction back into the 640x640 input's own pixels. */
export function sourceFractionToYunetInput(x: number, y: number, sourceWidth: number, sourceHeight: number, box: LetterboxBox): { cx: number; cy: number } {
  return { cx: x * sourceWidth * box.scale, cy: y * sourceHeight * box.scale };
}
