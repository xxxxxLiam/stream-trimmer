/**
 * File: useSavedFilesState.ts
 * Path: src/renderer/src/modules/clipper/hooks/useSavedFilesState.ts
 * Description: The last saved file, the save confirmation notice and the download history list.
 */
import { useCallback, useState, useSyncExternalStore } from "react";
import {
  clearDownloads as clearDownloadHistory,
  getDownloads,
  removeDownload as removeDownloadEntry,
  subscribeDownloads,
  type DownloadEntry,
} from "../../../shared/utils/downloads";

export function useSavedFilesState(isElectron: boolean) {
  const [lastSavedPath, setLastSavedPath] = useState<string | null>(null);
  // Confirmation notice for a completed save (clip, comments CSV, or an auto-captioned video) —
  // also doubles as the auto-caption FAILURE notice ("auto-caption-failed"), since that job has
  // no persistent row elsewhere (unlike a failed clip export, which stays visible on its own
  // Export row) to fall back on if the person has switched away from the Captions tab.
  const [savedNotice, setSavedNotice] = useState<{
    kind: "clip" | "comments" | "auto-caption" | "auto-caption-failed";
    path: string;
    label: string;
    /** Informational line, e.g. the resolution actually delivered, or the failure's reason. */
    detail?: string;
  } | null>(null);
  const dismissSavedNotice = useCallback(() => setSavedNotice(null), []);

  // --- Download history ---------------------------------------------------
  const downloads = useSyncExternalStore(subscribeDownloads, getDownloads);
  const revealDownload = useCallback(
    (entry: DownloadEntry) => {
      if (isElectron && window.electronAPI?.showInFolder && entry.path) {
        void window.electronAPI.showInFolder(entry.path);
      }
    },
    [isElectron],
  );
  const removeDownload = useCallback(
    (id: string) => removeDownloadEntry(id),
    [],
  );
  const clearDownloads = useCallback(() => clearDownloadHistory(), []);

  const revealLastSaved = useCallback(() => {
    if (isElectron && window.electronAPI?.showInFolder && lastSavedPath) {
      void window.electronAPI.showInFolder(lastSavedPath);
    }
  }, [isElectron, lastSavedPath]);

  const revealSaved = useCallback(() => {
    if (isElectron && window.electronAPI?.showInFolder && savedNotice?.path) {
      void window.electronAPI.showInFolder(savedNotice.path);
    }
    setSavedNotice(null);
  }, [isElectron, savedNotice]);

  return {
    lastSavedPath,
    setLastSavedPath,
    savedNotice,
    setSavedNotice,
    dismissSavedNotice,
    downloads,
    revealDownload,
    removeDownload,
    clearDownloads,
    revealLastSaved,
    revealSaved,
  };
}

export type SavedFiles = ReturnType<typeof useSavedFilesState>;
