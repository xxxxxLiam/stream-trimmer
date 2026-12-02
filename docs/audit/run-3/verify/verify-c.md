# verify3-C: C3-3 (failed Clip-button cut vanishes when the next clip starts)

Build aaa7abc (worktree verify3-C), own script `scripts/verify-C/c33.cjs`, own stub root `/tmp/claude-0/audit/stub3-verify3-C` (yt-dlp stub copied from area C for section support; stub.json written fresh, 403 via failDownload). Proof: `proof/verify-C/c33-run.txt`, shots under `/tmp/claude-0/audit/out-verify3-C/v3c33/` (1-A-failed, 2-B-done).

## Verdict: CONFIRMED, severity major (kept)
Steps run from scratch: open Acme / Podcast fixture, mark 50:00-50:40, Clip with stub 403.
- After A: row "Podcast Long | YouTube refused the media request for this video. Try again in a moment. | Retry | Copy details". Retry buttons 1. History empty, bank unchanged, no used range, no trace of 3000 in state.
- Stub restored, mark 83:20-84:00 (5000-5040), Clip, wait.
- After B: row is only "Podcast Long | Undo". Retry buttons 0. History: only Podcast Long.mp4 (B). Used ranges: only 5000-5040. Bank unchanged. Only one file on disk. 3000-3040 exists nowhere (state or UI): the work is lost with no way back except remembering the times.

Why major, not blocker: one 40 s range, the clipper saw the failure row with Retry before pressing Clip again; but the product rule (private/bot rows "Your range is kept") is broken for the common 403 path and nothing recovers it.

## Root cause (code read, matches behaviour)
A failed cut lives in one slot, not a list, and the marks are cleared on press, so the slot is the only copy of the range:
- `src/renderer/src/routes/App.tsx:408` `setCutAttempt({name, segments})` overwrites the module singleton (`src/renderer/src/shared/utils/cutAttempt.ts:16`) when the next cutClip starts.
- `src/renderer/src/modules/clipper/hooks/useClipDownloadMutations.ts:108` `setFailure(null)` at the start of every download hides the failed row.
- `src/renderer/src/features/clips/hooks/useExportEffects.ts:58` `s.setFailed(null)` (and 64 `setCutAttempt(null)`) on the next success drops it for good.
Fix direction (not applied): on failure of a Clip-button cut, bank the range ("Save for later" style) or keep a failed list; do not clear on next start.

## Relation to C3-2
Same cause: one failed/attempt slot. C3-2 (two failures, only the last shown) is the failure-on-failure case of this same overwrite (`setCutAttempt` at App.tsx:408 and the single row). A failure followed by a success (C3-3) is the same slot cleared by `setFailed(null)`. One fix (persist a failed cut as a bank/failed entry) closes both. C3-2 not re-run here; relation from code reading only (Status likely for the link).

| Item | Verdict | Severity | Root cause |
|---|---|---|---|
| C3-3 | CONFIRMED | major | App.tsx:408, useClipDownloadMutations.ts:108, useExportEffects.ts:58, cutAttempt.ts:16 |
| C3-2 link | same root cause (code read) | minor stays minor, or fold into C3-3 fix | single failed/attempt slot |
