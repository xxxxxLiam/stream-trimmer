/**
 * File: autoCaptionHandlers.ts
 * Path: src/main/ipc/autoCaptionHandlers.ts
 * Description: "Auto-caption a video…" (word-timing brief): validates the picked/dropped file
 *   and the destination folder, then calls the one engine service that does the real work
 *   (autoCaptionUpload.ts). Pushes each named step to the renderer as it starts, so the UI is
 *   never silently frozen while whisper-cli and ffmpeg run.
 */
import { IPC } from "../../common/ipc/channels";
import electron from "electron";
import { getMainWindow } from "../modules/windows/windows";
import { isBurnCaptionStyle } from "../../common/utils/burnCaptionStyle";
import { isCaptionStyle } from "../../common/utils/captionLook";
import { isBuiltInTitleSource } from "../../common/utils/fcpxmlCaptions";
import { autoCaptionToFinalCut, autoCaptionUpload, isSupportedAutoCaptionVideo } from "../features/engine/services/wordTiming/autoCaptionUpload";

const { ipcMain } = electron;

export interface AutoCaptionRunPayload {
  filePath?: unknown;
  destDir?: unknown;
  captionChars?: unknown;
  captionWords?: unknown;
  burnCaptionStyle?: unknown;
  /** "finalcut" (Liam's follow-up, 4 Dec): write only an .srt beside an already-edited project,
   * no re-rendered video. Anything else (including missing) is the original "burn" behavior. */
  mode?: unknown;
  /** The campaign's chosen caption style, "finalcut" mode only — used to also write a styled
   * .fcpxml when it's a real uploaded Final Cut style (never a fabricated one). */
  captionStyle?: unknown;
  /** "finalcut" mode only, used instead of `captionStyle` when the chosen style has no real
   * Final Cut title XML of its own — an ASSUMED title reference (see BuiltInTitleSource). */
  builtInTitleSource?: unknown;
}

export function registerAutoCaptionHandlers() {
  ipcMain.handle(IPC.autoCaptionRun, async (_e: unknown, payload: AutoCaptionRunPayload) => {
    const filePath = typeof payload?.filePath === "string" ? payload.filePath : "";
    const destDir = typeof payload?.destDir === "string" ? payload.destDir : "";
    if (!filePath) return { ok: false, error: "No video was given." };
    if (!destDir) return { ok: false, error: "No campaign is open to save this into." };
    if (!isSupportedAutoCaptionVideo(filePath)) return { ok: false, error: "Auto-caption takes an MP4 or MOV video." };

    const captionChars = typeof payload?.captionChars === "number" ? payload.captionChars : undefined;
    const captionWords = typeof payload?.captionWords === "number" ? payload.captionWords : undefined;
    const finalCut = payload?.mode === "finalcut";

    const onStep = (label: string) => {
      const win = getMainWindow();
      if (win && !win.isDestroyed()) win.webContents.send(IPC.autoCaptionProgress, { label });
    };

    try {
      if (finalCut) {
        const captionStyle = isCaptionStyle(payload?.captionStyle) ? payload.captionStyle : undefined;
        const builtInTitleSource = isBuiltInTitleSource(payload?.builtInTitleSource) ? payload.builtInTitleSource : undefined;
        const { outputPath, fcpxmlPath, fcpxmlTemplateAssumed } = await autoCaptionToFinalCut(
          { sourcePath: filePath, destDir, captionChars, captionWords, captionStyle, builtInTitleSource },
          onStep,
        );
        return { ok: true, outputPath, fcpxmlPath, fcpxmlTemplateAssumed };
      }
      // A malformed value is dropped, not trusted half-shaped — autoCaptionUpload.ts falls back to Glow Caption.
      const burnCaptionStyle = isBurnCaptionStyle(payload?.burnCaptionStyle) ? payload.burnCaptionStyle : undefined;
      const { outputPath } = await autoCaptionUpload({ sourcePath: filePath, destDir, captionChars, captionWords, burnCaptionStyle }, onStep);
      return { ok: true, outputPath };
    } catch (err: any) {
      return { ok: false, error: err && err.message ? String(err.message) : "Auto-caption did not finish." };
    }
  });
}
