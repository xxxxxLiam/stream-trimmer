/**
 * File: transcriptRoutes.ts
 * Path: src/main/features/engine/routes/transcriptRoutes.ts
 * Description: POST /api/whisper-transcript (start), GET /api/whisper-transcript (status and words),
 *   POST /api/whisper-transcript/cancel. Clipr's own whole-video transcript: the audio is fetched in the
 *   background and Whisper times every word (services/wordTiming/wholeVideoTranscript.ts).
 */
import { type Request, type Response, type Express } from "express";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { z } from "zod";
import { binariesOk, childEnv, resolvedFfmpeg, resolveWhisperCliPathNow, yt } from "../services/binaries";
import { cookieModeFor, resolveCookieOptions, withRunCookies } from "../services/cookies";
import { extractorArgsFor, potBaseUrl } from "../services/download/potTokenProvider";
import { PLAYER_CLIENTS_PRIMARY, PLAYER_CLIENTS_PRIMARY_WITH_POT } from "../services/download/ytdlpOptions";
import { ensureModel, installedModel, WHISPER_LARGE_TURBO } from "../services/wordTiming/modelDownload";
import { cancelTranscript, startTranscript, transcriptStatus, type TranscriptDeps } from "../services/wordTiming/wholeVideoTranscript";
import { defaultDeps, runWhisperOnVideo } from "../services/wordTiming/whisperRunner";
import { isYouTubeLink } from "../utils/videoUrl";
import { authSourceSchema, videoUrlSchema } from "../utils/schemas";

const startSchema = z.object({
  url: videoUrlSchema,
  videoId: z.string().regex(/^[A-Za-z0-9_-]{6,32}$/),
  cookiesFromBrowser: authSourceSchema.optional(),
});

/** Where the bigger model lives: the app's data folder (the packaged resources are read-only). */
function modelsDir(): string {
  return path.join(process.env.ELECTRON_USER_DATA || os.tmpdir(), "models");
}

function realDeps(url: string, cookiesFromBrowser: z.infer<typeof authSourceSchema> | undefined): TranscriptDeps {
  return {
    cacheDir: os.tmpdir(),
    fetchAudio: async (dir) => {
      const pot = await potBaseUrl();
      await withRunCookies(cookieModeFor(cookiesFromBrowser), resolveCookieOptions(cookiesFromBrowser), false, (cookies) =>
        yt!.run(
          url,
          {
            noPlaylist: true,
            noWarnings: true,
            ffmpegLocation: resolvedFfmpeg,
            // Audio only, whatever is smallest that still sounds right: the words, not the music, are wanted.
            format: "bestaudio[ext=m4a]/bestaudio/best",
            hlsPreferNative: true,
            extractorArgs: extractorArgsFor(pot ? PLAYER_CLIENTS_PRIMARY_WITH_POT : PLAYER_CLIENTS_PRIMARY, pot),
            addHeader: ["Referer:https://www.youtube.com/", "Origin:https://www.youtube.com"],
            output: path.join(dir, "audio.%(ext)s"),
            ...cookies,
          },
          { env: childEnv() } as never,
        ),
      );
      const file = fs.readdirSync(dir).find((f) => f.startsWith("audio.") && !f.endsWith(".part"));
      if (!file) throw new Error("Clipr could not fetch this video's audio to transcribe it.");
      return path.join(dir, file);
    },
    largeModel: async (onProgress, signal) => {
      // No whisper program in this build: nothing to download a model for.
      if (!resolveWhisperCliPathNow()) return null;
      return ensureModel(WHISPER_LARGE_TURBO, modelsDir(), { signal, onProgress: (p) => onProgress(p.total > 0 ? p.received / p.total : 0) });
    },
    transcribe: (audio, work, model, signal) => {
      const base = defaultDeps();
      if (model.kind === "large" && base && model.path) return runWhisperOnVideo(audio, work, { ...base, modelPath: model.path, multilingual: true }, signal);
      return runWhisperOnVideo(audio, work, base, signal);
    },
  };
}

/** True when the bigger model is already on disk (used only to say so in the status). */
export function largeModelInstalled(): boolean {
  return Boolean(installedModel(WHISPER_LARGE_TURBO, modelsDir()));
}

export function registerTranscriptRoutes(app: Express): void {
  app.post("/api/whisper-transcript", (req: Request, res: Response) => {
    const parsed = startSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });
    if (!isYouTubeLink(parsed.data.url)) return res.json({ state: "failed", error: "Only YouTube videos get Clipr's own transcript." });
    if (!binariesOk) return res.json({ state: "failed", error: "Clipr's tools are not ready yet." });
    const { url, videoId, cookiesFromBrowser } = parsed.data;
    const { words: _words, ...status } = startTranscript(videoId, realDeps(url, cookiesFromBrowser));
    res.json(status);
  });

  app.get("/api/whisper-transcript", (req: Request, res: Response) => {
    const videoId = String(req.query.videoId || "");
    const status = transcriptStatus(videoId);
    if (!status) return res.json({ state: "none" });
    // The words travel once, with the finished answer.
    res.json(status);
  });

  app.post("/api/whisper-transcript/cancel", (req: Request, res: Response) => {
    const videoId = String(req.body?.videoId || "");
    if (videoId) cancelTranscript(videoId);
    res.json({ ok: true });
  });
}
