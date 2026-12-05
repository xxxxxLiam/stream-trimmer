/**
 * File: editorHandlers.ts
 * Path: src/main/ipc/editorHandlers.ts
 * Description: Editor handoff (BUILD-SPEC 11c): editor:installed / probe /
 *   writeFcpxml / openWith / reveal / copyFiles / pathExists. Failures come back
 *   as { ok:false, error }; the logic is in electron/editorOpen.ts.
 */
import { IPC } from "../../common/ipc/channels";
import electron from "electron";
import { readFcpLookFile } from "../features/editor/services/fcpLookFile";
import { checkEditorRequest, type EditorRequest } from "../features/editor/services/editorPaths";
import { recordAssetsLibraryClips, unaddedAssetsLibraryClips } from "../features/editor/services/assetsLibraryMemory";
import { saveRoots } from "../features/files/services/saveRoots";
import {
  copyFiles,
  installedApps,
  offeredEditors,
  openWithApp,
  pathExists,
  probeMedia,
  reveal,
  writeFcpxml,
} from "../features/editor/services/editorOpen";
import { resolveFfmpegPathNow } from "../features/engine/services/binaries";
import { speakerRoles } from "../../common/utils/captionRuns";
import { faceTrackKeyframes } from "../features/engine/services/faceDetect/faceTrack";
import { runWhisperOnVideo } from "../features/engine/services/wordTiming/whisperRunner";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const { ipcMain, shell } = electron;

export function registerEditorHandlers() {
  const guard = (fn: any) => async (_e: unknown, payload: unknown) => {
    try {
      return await fn(payload);
    } catch (err: any) {
      return { ok: false, error: err && err.message ? `The editor step did not finish: ${err.message}` : "The editor step did not finish." };
    }
  };
  ipcMain.handle(IPC.editorInstalled, guard(async () => ({ ok: true, apps: installedApps(), offered: offeredEditors() })));
  ipcMain.handle(IPC.editorProbe, guard((file: unknown) => probeMedia(file)));
  // Auto-edit phase 1 item 5a: "Send to an editor"'s own vertical-crop keyframes, run against
  // the plain rebuilt clip (handoffRebuild.ts) so the FCPXML's crop matches what Final Cut will
  // actually show. No save-root check (like editorProbe): read-only, and the file is whatever
  // the renderer already rebuilt/copied for this same handoff.
  ipcMain.handle(
    IPC.editorFaceTrack,
    guard(async (p: unknown) => {
      const { file, cropAspect, words } = (p ?? {}) as { file?: unknown; cropAspect?: unknown; words?: unknown };
      if (typeof file !== "string" || !file) return { ok: false, error: "No clip file given." };
      const aspect = typeof cropAspect === "number" && cropAspect > 0 ? cropAspect : 1080 / 1920;
      const ffmpegBin = resolveFfmpegPathNow();
      if (!ffmpegBin) return { ok: false, error: "ffmpeg isn't available, so Clipr can't track faces in this clip." };
      // The clip's own timed words turn on speaker switching (the crop follows whoever is talking).
      const timed = Array.isArray(words)
        ? words.filter((w): w is { text: string; start: number; end: number } => !!w && typeof w.text === "string" && typeof w.start === "number" && typeof w.end === "number")
        : [];
      let found: { start: number; end: number; trackId: number }[] = [];
      const keyframes = await faceTrackKeyframes(file, aspect, { ffmpegBin }, { forFinalCut: true, onSpeakers: (s) => (found = s), ...(timed.length > 0 ? { words: timed } : {}) });
      // Who is the interviewer and who the guest (two or more faces only), for the caption colours.
      const speakers = speakerRoles(found);
      return { ok: true, keyframes, ...(speakers.length > 0 ? { speakers } : {}) };
    }),
  );
  // Word timing for "Send to Final Cut": the same offline whisper.cpp timing the baked-video path
  // uses, run on the plain clip about to be sent, so pause cuts, zooms and captions do not depend on
  // YouTube having word-level data. A failure comes back as { ok:false } and the clip is sent anyway.
  ipcMain.handle(
    IPC.editorWordTiming,
    guard(async (p: unknown) => {
      const { file } = (p ?? {}) as { file?: unknown };
      if (typeof file !== "string" || !file) return { ok: false, error: "No clip file given." };
      const workDir = await mkdtemp(join(tmpdir(), "clipr-words-"));
      try {
        return { ok: true, words: await runWhisperOnVideo(file, workDir) };
      } finally {
        await rm(workDir, { recursive: true, force: true }).catch(() => {});
      }
    }),
  );
  const checked = (kind: EditorRequest, run: (payload: unknown) => unknown) =>
    guard((payload: unknown) => {
      const verdict = checkEditorRequest(kind, payload, saveRoots());
      return verdict.ok ? run(payload) : { ok: false, error: verdict.error };
    });
  ipcMain.handle(IPC.editorWriteFcpxml, checked("writeFcpxml", (p) => writeFcpxml((p as object) || {})));
  ipcMain.handle(
    IPC.editorOpenWith,
    checked("openWith", (p) => openWithApp((p as object) || {}, { showFile: (f: string) => shell.showItemInFolder(f) })),
  );
  ipcMain.handle(IPC.editorReveal, checked("reveal", (t) => reveal(t, { shell })));
  ipcMain.handle(IPC.editorCopyFiles, checked("copyFiles", (p) => copyFiles((p as object) || {})));
  // A dropped file or bundle: the renderer sends its path, main reads and checks it.
  ipcMain.handle(IPC.fcpLookRead, (_e: unknown, picked: unknown) => readFcpLookFile(picked));
  ipcMain.handle(IPC.editorPathExists, checked("pathExists", (t) => pathExists(t)));
  // "Add to Final Cut": of these clip files, which are new to this library (not already added on an
  // earlier call), and recording the ones just added. The library path itself is whatever the native
  // picker returned; it is not a save root (nothing here writes into it), so this skips checkEditorRequest.
  ipcMain.handle(
    IPC.editorAssetsLibraryAdded,
    guard(({ library, files }: any = {}) => ({
      ok: true,
      newFiles: unaddedAssetsLibraryClips(library, Array.isArray(files) ? files.filter((f: unknown) => typeof f === "string") : []),
    })),
  );
  ipcMain.handle(
    IPC.editorAssetsLibraryRecordAdded,
    guard(({ library, files }: any = {}) => {
      recordAssetsLibraryClips(library, Array.isArray(files) ? files.filter((f: unknown) => typeof f === "string") : []);
      return { ok: true };
    }),
  );
}
