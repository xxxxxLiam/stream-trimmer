# Brief: Renderer: Export and History — audit run 1 fixes (part 2: making clips, bank, undo)

Owner: **Renderer: Export and History** (Sonnet medium). Same rules as part 1: branch off the latest `rebuild/canvas`, PR into it, `[skip release]`, `npm run check` on the exact pushed tree.

Evidence: `docs/audit/run-1/areas/area-c/index.md`, re-check `verify/C.md` (none of these lines changed by PRs #77–#83), scripts `scripts/C/` and `scripts/verify-C/`, proof `proof/C/` and `proof/verify-C/`. Renderer paths below are under `src/renderer/src/`; line numbers are at 49c9a21.

**Files you own for this part:** the clip-making path in `routes/App.tsx` (`:362-399` cut and save, `:178-195` cancel, `:443-465` end card), `features/clips/**`, `features/import/**`, `shared/utils/pasteRouting.ts`, `modules/clipper/hooks/useClipDownloadMutations.ts`, `shared/utils/campaigns.ts` naming pattern only (coordinate with Start, Settings and Help, which also edits that file). The Clips lane rename and the Clip button menu are in the Preview and timeline part 2 brief; the engine's save-error codes and name table in the Engine briefs.

## Bugs, grouped by root cause

### 1. The name never reaches the file (C-1 major, C-13 minor, C-15 polish)
- **C-1** The suggested name is display-only: Clip-button clips are saved by the campaign pattern (`App.tsx:366` `nextClipId`, default pattern `campaigns.ts:167`, e.g. `ACM-podcast214-01.mp4`), the Making row says "New clip", unnamed bank moments save as `c1.mp4`. Spec (decisions-current.md "Making clips", auto-name-plan.md): one name = file = video title = editor project title; no clip id prefix or pattern fields. Fix: the clip's name (suggested, or the one the user typed on the lane) is the file name, the row name and the project name, with "2" for repeats and " ES" for languages. Remove the pattern naming.
- **C-13** Import accepts names the naming rule forbids, and the saved name can differ from the row (`useImportController.ts:46-60`; `clipName.ts:67` `checkNames` unused). Run the same rule on import.
- **C-15** A bank name like `CON` saves as `CON.mp4` (`useClipDownloadMutations.ts:193-194`): make Windows-reserved names safe on every OS.

### 2. Undo and quota for one clip (C-5 major, C-14 minor, C-12 minor)
- **C-5** Undo after an Original + ES clip trashes only the ES file; the original stays on disk and in History, the moment stays cut and the day's count stays up (`App.tsx:395-399` gives the ES copy id `"b1 ES"`, Undo covers only the newest copy `useExportEffects.ts:45-47`, `features/clips/utils/undoClip.ts:25-29`). Fix: a clip and its language copies are one entry; Undo trashes all its files, removes it from History, puts the moment back to Waiting and lowers the count.
- **C-14** A Clip whose range equals a waiting moment leaves the moment Waiting and two labels overlap on the lane (`App.tsx:374` `recordUse` only, no `bank.markCut`). Mark it cut.
- **C-12** "Make this clip" stays live while another clip is making, the Making row shows the wrong name, and the second clip gets no Undo row (`useExportMutations.ts:30-50`). Fix: queue it properly (name set when it starts, its own Undo when it finishes).

### 3. Campaign padding (C-3 minor)
"Extra seconds at both ends" (Settings; flow-core-loop-decisions.md "about 1s buffer at both ends, per campaign") is read nowhere (`settingsPrefs.ts:14,23`; `App.tsx:372` passes the marked times unpadded). Fix: pad each marked section's start and end by the campaign's value, clamped to 0 and the video length; imported times get no padding (flow-cross-audit-decisions.md #13).

### 4. Bulk import from the sheet (C-4 major)
Pasting the tab-separated sheet that "Copy format" describes (header `video, start, end, name, rating, topic, tier, campaign`; flow-bulk-bank-decisions.md "Import format") does nothing: `pasteRouting.ts:25` uses the old reader and rejects pastes starting with `http`; the drawer has no text box. Fix: route that sheet (with or without its header) to the Import drawer's own reader, and give the drawer a paste box. `scripts/C/classify.test.ts` is a ready failing test.

### 5. Failures and the end card (C-6 renderer half, C-7, C-8, C-9 minor)
- **C-6** A full or unwritable folder shows "YouTube stopped the download… will try once more" with Retry only (`clipFailure.ts:13-17`). With the engine's new save-error codes (Engine: Updates and sign-in), say "The Clips folder is full" / "Clipr can't write to that folder" with **Change folder**, and don't redownload on retry.
- **C-8** Offline or other non-tool failures say YouTube stopped it and never escalate (`clipFailure.ts:20-27,41-47`): name the cause ("No internet connection") and stop retrying after the second failure.
- **C-7** A stalled clip can't be cancelled (`MakingRow.tsx:43-80`, `App.tsx:178-195` reports cancel to a tab strip that no longer exists): add Cancel on the Making row, wired to `/api/download/cancel`.
- **C-9** End card "Open the bank" and "Open a video" are `() => {}` (`App.tsx:464-465`), and there's no Done for today action: wire them (Export panel focus; Videos list focus) per decisions-current.md "Campaign day".

## Definition of done
- C-1, C-3, C-4, C-5, C-6 (renderer), C-7, C-8, C-9, C-12, C-13, C-14, C-15 fixed; the `scripts/verify-C/` runs show the expected results.
- A renderer test per fix, each with a **negative control** (revert, fail, restore), listed in the PR body.
- Reply to Planning: Full functional audit with the PR link when done.
