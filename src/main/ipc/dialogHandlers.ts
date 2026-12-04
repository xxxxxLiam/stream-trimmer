/**
 * File: dialogHandlers.ts
 * Path: src/main/ipc/dialogHandlers.ts
 * Description: The native pickers: a folder, a Final Cut library, and the Final Cut look file.
 */
import { IPC } from "../../common/ipc/channels";
import path from "node:path";
import electron from "electron";
import { getMainWindow } from "../modules/windows/windows";
import { readFcpLookFile } from "../features/editor/services/fcpLookFile";
import { rememberPickedDir } from "../features/files/services/saveRoots";
import { resolveBrandedDir } from "../features/files/services/brandedFolder";
import { saveTextFile } from "../features/files/services/saveTextFile";
import { lastAssetsLibraryFolder, rememberAssetsLibraryFolder } from "../features/editor/services/assetsLibraryMemory";

const { app, dialog, ipcMain } = electron;

export function registerDialogHandlers() {
  ipcMain.handle(IPC.dialogPickDirectory, async () => {
    const res = await dialog.showOpenDialog(getMainWindow(), {
      title: "Choose a folder",
      properties: ["openDirectory", "createDirectory"],
    });
    if (res.canceled || res.filePaths.length === 0) return null;
    rememberPickedDir(res.filePaths[0]);
    return res.filePaths[0];
  });

  ipcMain.handle(IPC.dialogPickBrandedDirectory, async (_e: unknown, payload: any) => {
    const kind = payload?.kind === "location" ? "location" : payload?.kind === "campaign" ? "campaign" : null;
    if (!kind || typeof payload.name !== "string") return null;
    const res = await dialog.showOpenDialog(getMainWindow(), {
      title: "Choose a folder",
      properties: ["openDirectory", "createDirectory"],
    });
    if (res.canceled || res.filePaths.length === 0) return null;
    const chosen = res.filePaths[0];
    rememberPickedDir(chosen);
    return { chosen, dir: resolveBrandedDir(chosen, kind, payload.name.slice(0, 200)) };
  });

  ipcMain.handle(IPC.dialogSaveText, async (_e: unknown, payload: any) => {
    if (!payload || typeof payload.name !== "string" || typeof payload.text !== "string") return { ok: false, error: "Invalid save payload" };
    return saveTextFile({
      name: payload.name.slice(0, 120),
      text: payload.text,
      choose: async (name) => {
        const res = await dialog.showSaveDialog(getMainWindow(), {
          title: "Save as a text file",
          defaultPath: path.join(app.getPath("documents"), name),
          filters: [{ name: "Text file", extensions: ["txt"] }],
        });
        return res.canceled || !res.filePath ? null : res.filePath;
      },
    });
  });

  ipcMain.handle(IPC.dialogPickFcpLibrary, async () => {
    const mainWindow = getMainWindow();
    const res = await dialog.showOpenDialog(mainWindow, {
      title: "Choose your Final Cut Pro library",
      message: "Pick the library that clips should be sent to.",
      defaultPath: path.join(app.getPath("home"), "Movies"),
      // A library is a package, which macOS treats as a file, so openFile is what makes it selectable.
      properties: ["openFile", "openDirectory"],
      filters: [{ name: "Final Cut Pro Library", extensions: ["fcpbundle"] }],
    });
    if (res.canceled || res.filePaths.length === 0) return null;
    const picked = res.filePaths[0];
    if (!/\.fcpbundle$/i.test(picked)) {
      await dialog.showMessageBox(mainWindow, {
        type: "info",
        message: "That is not a Final Cut Pro library.",
        detail: "Libraries end in .fcpbundle. Pick one from your Movies folder or wherever you keep them.",
      });
      return null;
    }
    // Deliberately not added to pickedDirs: that list is where the app may write clips.
    return picked;
  });

  // A library for "Add to Final Cut": chosen fresh on every call (locations can go to different
  // libraries), so only the folder it was picked from is remembered, to start the next pick there.
  ipcMain.handle(IPC.dialogPickAssetsLibrary, async () => {
    const mainWindow = getMainWindow();
    const res = await dialog.showOpenDialog(mainWindow, {
      title: "Choose a Final Cut Pro library",
      message: "Pick the library these clips should be added to.",
      defaultPath: lastAssetsLibraryFolder() || path.join(app.getPath("home"), "Movies"),
      properties: ["openFile", "openDirectory"],
      filters: [{ name: "Final Cut Pro Library", extensions: ["fcpbundle"] }],
    });
    if (res.canceled || res.filePaths.length === 0) return null;
    const picked = res.filePaths[0];
    if (!/\.fcpbundle$/i.test(picked)) {
      await dialog.showMessageBox(mainWindow, {
        type: "info",
        message: "That is not a Final Cut Pro library.",
        detail: "Libraries end in .fcpbundle. Pick one from your Movies folder or wherever you keep them.",
      });
      return null;
    }
    rememberAssetsLibraryFolder(picked);
    return picked;
  });

  // Auto-caption a video: a finished local MP4/MOV, picked for this release (a Final Cut
  // project/compound clip as a drag-in source is a later follow-up, not built here).
  ipcMain.handle(IPC.dialogPickAutoCaptionVideo, async () => {
    const res = await dialog.showOpenDialog(getMainWindow(), {
      title: "Choose a video to auto-caption",
      message: "Pick a finished video. Clipr will time its words and burn captions into a copy.",
      properties: ["openFile"],
      filters: [{ name: "Video", extensions: ["mp4", "mov"] }],
    });
    if (res.canceled || res.filePaths.length === 0) return null;
    return res.filePaths[0];
  });

  ipcMain.handle(IPC.fcpLookPick, async () => {
    const res = await dialog.showOpenDialog(getMainWindow(), {
      title: "Choose your Final Cut export",
      message: "Pick the project you exported with File, then Export XML.",
      // A .fcpxmld is a package, which macOS treats as a file; elsewhere only files are offered.
      properties: process.platform === "darwin" ? ["openFile", "openDirectory"] : ["openFile"],
      filters: [{ name: "Final Cut export", extensions: ["fcpxmld", "fcpxml", "txt", "xml", "rtf"] }],
    });
    if (res.canceled || res.filePaths.length === 0) return { ok: false, cancelled: true, reason: "" };
    return readFcpLookFile(res.filePaths[0]);
  });
}
