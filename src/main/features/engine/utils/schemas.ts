/**
 * File: schemas.ts
 * Path: src/main/features/engine/utils/schemas.ts
 * Description: Request body schemas for the engine's routes.
 */
import { z } from "zod";
import { isYouTubeUrl } from "./youtubeUrl";
import { isSupportedVideoUrl } from "./videoUrl";

export const urlSchema = z
  .string()
  .url()
  .refine(isYouTubeUrl, "URL must be a YouTube link");

// One video (YouTube, Twitch or Kick), not a channel or a playlist page that yt-dlp would go and list. (The channel exporter
// takes any YouTube link, so it keeps urlSchema.)
export const videoUrlSchema = z
  .string()
  .url()
  .refine(isSupportedVideoUrl, "URL must be a link to one YouTube, Twitch or Kick video");

// Browsers yt-dlp can read a logged-in YouTube session from. Only the browser
// name ever crosses the API; cookie contents never touch this process.
export const cookieBrowserSchema = z.enum([
  "chrome",
  "safari",
  "edge",
  "firefox",
  "brave",
  "chromium",
]);

// "app" = the session the user signed into inside the app. The cookie file
// path is never accepted from the client; it is resolved here from the path
// Electron hands the server at startup.
export const authSourceSchema = z.union([z.literal("app"), cookieBrowserSchema]);

// Metadata, transcripts and comments all need the signed-in session just as
// much as the download does. Without it YouTube answers "Sign in to confirm
// you're not a bot" for a signed-out IP, which read in the UI as the app
// having lost a sign-in it was actually still holding.
export const infoSchema = z.object({
  url: videoUrlSchema,
  cookiesFromBrowser: authSourceSchema.optional(),
});

/** The shortest range worth cutting (seconds). A 1 ms range is a mistake, not a clip. */
export const MIN_RANGE_SECONDS = 0.5;

export const downloadSchema = z.object({
  url: videoUrlSchema,
  // A clip is a list of ranges, joined in order into one file. The older
  // single `start`/`end` pair is still accepted and means one segment.
  segments: z
    .array(
      z.object({ start: z.number().nonnegative(), end: z.number().positive() }),
    )
    .min(1)
    .optional(),
  start: z.number().nonnegative().optional(),
  end: z.number().positive().optional(),
  format: z.enum(["mp4", "mp3", "m4a"]).default("mp4"),
  // One audio language per request ("es", "pt-BR"): each language is its own clip, so the caller
  // makes one request per ticked language. Omitted means the original track.
  audioLanguage: z
    .string()
    .regex(/^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})?$/)
    .optional(),
  // Liam's card (2026-11-24): clips are MP4 at 1080p, or the highest the video has below that, with
  // no quality choice on screen. A request that names no quality gets that; the ladder steps down.
  // "best", or a height or bitrate as digits: the only values the app sends (a free string would be pasted into the format selector).
  quality: z.string().regex(/^(?:best|\d{2,4})$/, "quality must be best or a number").optional(),
  // How the finished clip is handed back. "stream" sends the media as the
  // response body. "path" returns only its location on disk, for the
  // desktop app, whose main process can move the file itself — the media
  // then never travels through the UI at all.
  deliver: z.enum(["stream", "path"]).default("stream"),
  // Optional sign-in path. "app" uses the session the user signed into
  // inside the app; a browser name lets yt-dlp read that browser's session.
  // Cookie contents never cross the API — only the source label.
  cookiesFromBrowser: authSourceSchema.optional(),
  // Auto-edit phase 1 item 5: computed renderer-side from the campaign's
  // pause/caption settings, already remapped to the joined clip's own
  // 0-based timeline (not the source video's — segments above are).
  // Omitted, or keptRanges covering the whole clip in one range, means no
  // cut; no captionsAss means no caption burn-in. Absent entirely (the
  // default) is today's build, byte for byte.
  autoEdit: z
    .object({
      keptRanges: z
        .array(z.object({ start: z.number().nonnegative(), end: z.number().positive() }))
        .min(1)
        .optional(),
      captionsAss: z.string().optional(),
      // Item 6: crop to vertical. Runs engine-side (face detection + crop render) on the
      // finished file; nothing to remap renderer-side, unlike keptRanges/captionsAss.
      vertical: z.boolean().optional(),
      // Word-timing brief, step 5: the renderer's own settings, sent alongside whatever it could
      // compute above. Liam's card decided EVERY auto-edited clip with pause cuts on gets Clipr's
      // own Whisper timing (not only clips lacking reliable caption timing, PR #365's original
      // gap), so the engine always re-times when pauseSetting is on, using these to know what to
      // compute and (via transcriptWords below) how to keep the caption's own spelling.
      pauseSetting: z.enum(["off", "natural", "tight"]).optional(),
      captionsOn: z.boolean().optional(),
      captionChars: z.number().optional(),
      captionWords: z.number().optional(),
      // The caption's own timed words, in order, when the transcript already gave reliable
      // timing — lets the engine align its Whisper run against them (captionWhisperAlign.ts) so
      // the caption's spelling wins while Whisper's timing and repeat/filler detection still run.
      // Absent when the transcript had no reliable timing of its own (nothing to align against;
      // the engine uses Whisper's own words directly).
      transcriptWords: z.array(z.object({ text: z.string(), start: z.number(), end: z.number() })).optional(),
      // Caption styling (burnCaptionStyle.ts's BurnCaptionStyle), for the step 5 fallback above
      // (computeAutoEditFromAudio.ts) to use when it has to burn captions itself. Omitted = Glow
      // Caption, the engine's own default, same as before this field existed.
      burnCaptionStyle: z
        .object({
          id: z.string(),
          name: z.string(),
          fontFamily: z.string(),
          fontColor: z.string(),
          fontSizeBase: z.number(),
          fontSizePop: z.number(),
          popDurationSec: z.number(),
          allCaps: z.boolean().optional(),
          glow: z.object({ color: z.string(), scaleX: z.number(), scaleY: z.number(), blur: z.number(), offsetX: z.number(), offsetY: z.number() }),
          outline: z.object({ color: z.string(), opacity: z.number(), width: z.number(), blur: z.number() }),
          shadow: z.object({ color: z.string(), blur: z.number(), distance: z.number() }),
          fadeIn: z.object({ from: z.number(), to: z.number(), durationSec: z.number() }),
        })
        .optional(),
    })
    .optional(),
}).refine(
  (d) =>
    (d.segments ?? []).every((g) => g.end - g.start >= MIN_RANGE_SECONDS) &&
    (d.segments || d.start === undefined || d.end === undefined || d.end - d.start >= MIN_RANGE_SECONDS),
  "A range must be at least half a second long",
);

/** MP3 keeps its bitrate meaning; video defaults to the 1080p ladder. */
export const DEFAULT_VIDEO_QUALITY = "1080";
export const DEFAULT_AUDIO_QUALITY = "192";

export type DownloadInput = Omit<z.infer<typeof downloadSchema>, "quality"> & { quality: string };
