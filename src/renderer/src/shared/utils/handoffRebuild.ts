/**
 * File: handoffRebuild.ts
 * Path: src/renderer/src/shared/utils/handoffRebuild.ts
 * Description: Auto-edit phase 1 item 5d. "Send to an editor" needs the plain joined clip, not
 *   the baked (pause-cut/caption-burned) bytes an auto-edited download delivers — and since
 *   Liam's decision keeps only the baked file, there is no saved "original" to fall back to.
 *   This re-issues the clip's own download with no `autoEdit`, which gives back the plain
 *   joined file at a throwaway engine temp path, then copies it into the campaign's clips
 *   folder (so Final Cut's FCPXML has something permanent to reference) and returns that path.
 */
import { apiUrl, normalizeYouTubeUrl } from "./clip";
import { cookiePayload } from "./youtubeConnection";
import type { SessionClip } from "./fcpxml";

/** The one-line shape handoffRebuild needs from the editor bridge — not the whole EditorBridge. */
export interface RebuildCopy {
  copyFiles: (p: { dirPath: string; files: string[] }) => Promise<{ ok: boolean; copied?: string[]; failed?: string[]; error?: string }>;
}

/**
 * Rebuilds `clip`'s plain joined clip and copies it into `clipsDir`. Returns the copy's path, or
 * null when the clip cannot be rebuilt (no source url/segments, the engine refused, or the copy
 * failed) — callers must skip the clip rather than fall back to the baked `clip.path`.
 */
export async function rebuildUncutClip(clip: SessionClip, copy: RebuildCopy, clipsDir: string): Promise<string | null> {
  const segments = clip.downloadSegments?.length ? clip.downloadSegments : clip.segments;
  if (!clip.sourceUrl || segments.length === 0) return null;
  const jobId = `handoff_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  try {
    const res = await fetch(apiUrl(`/api/download?jobId=${encodeURIComponent(jobId)}`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: normalizeYouTubeUrl(clip.sourceUrl),
        segments,
        format: clip.format ?? "mp4",
        quality: clip.quality ?? "1080",
        ...(clip.audioLanguage ? { audioLanguage: clip.audioLanguage } : {}),
        deliver: "path",
        ...cookiePayload(clip.sourceUrl),
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { path?: string };
    if (!data.path) return null;
    const copied = await copy.copyFiles({ dirPath: clipsDir, files: [data.path] });
    return copied.ok && copied.copied?.length ? copied.copied[0] : null;
  } catch {
    return null;
  }
}
