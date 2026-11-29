/**
 * File: useQualityRulesEffects.ts
 * Path: src/renderer/src/modules/clipper/hooks/useQualityRulesEffects.ts
 * Description: Sets the quality a request asks for (MP4 at 1080p whether or not signed in) and keeps it valid for
 *   the format. Nothing here is stored per campaign.
 */
import { useEffect } from "react";
import { isAudioFormat, type ClipFormat } from "../../../shared/utils/clip";
import { requestedQuality } from "../../../shared/utils/youtubeConnection";
import { AUDIO_QUALITIES } from "../utils/clipperTypes";

export function useQualityRulesEffects({
  format,
  quality,
  setQuality,
}: {
  format: ClipFormat;
  quality: string;
  setQuality: (q: string) => void;
}) {
  useEffect(() => {
    const next = requestedQuality({ format, quality });
    if (next !== quality) setQuality(next);
  }, [format, quality]);

  // Audio keeps its bitrate list when the format is audio.
  useEffect(() => {
    if (isAudioFormat(format) && !(AUDIO_QUALITIES as readonly string[]).includes(quality)) setQuality(AUDIO_QUALITIES[0]);
  }, [format, quality]);
}
