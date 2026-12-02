# Brief: Renderer, Export and History — audit run 2, area C (making clips)

Owner: "Renderer: Export and History". Findings with steps and proof: `run-2/areas/C.md`; majors re-run from scratch in `run-2/verify/C.md` (both 150c05f and bf704a6). Scripts: `run-2/scripts/C/` and `run-2/scripts/verify-C/` (set `REPO=<your worktree> PROOF_SUFFIX=/head`). Base: current `rebuild/canvas` (bf704a6 or later). PR into `rebuild/canvas` with `[skip release]`; R1 merges once `npm run check` passes.

## 1. First: a failed Clip-button cut loses the user's range (release-relevant; v15.0.0 ships this)
- **C2-2 (major)** Retry on a failed Clip-button cut does nothing. The Clip path never sets `s.attempt`; `useExportEffects.ts:60` falls back to the committed sections (empty), `useExportMutations.ts:109-111` calls `cutSegments([])`, `App.tsx:384` returns. On bf704a6 `cutMarked` (`App.tsx:415-421`) also clears In/Out when Clip is pressed, so after a failure the range is gone.
- **C2-3 (major)** "Save for later" after a failure banks `segments: []` (`useExportMutations.ts:130-136`); the row says "Your range is kept" but it isn't; making the saved moment fails.
- Fix: every cut records its attempt (segments, name, campaign) before it starts; Retry re-cuts that attempt; Save for later banks it; clear In/Out only after the cut succeeds (or restore them on failure). "Your range is kept" must be true.

## 2. Undo, Add a moment, queue, names on the row
- **C2-4 (major)** Undo of a Clip-button clip leaves the matched moment "cut" (Original only too). `App.tsx:401-405` marks by bank id but saves under the clip name; `undoClip.ts:50` looks up the name. Undo must put the same moment back in Waiting and the count back up.
- **C2-1 (major) + F2-2** "Add a moment" ignores a just-marked I/O range (`App.tsx:493-495` reads `tabSegments` only), and there is no Ctrl B handler although `ExportPanel.tsx:65` (empty Export panel) promises one. Add a moment and Ctrl B both bank the marked range (or the committed sections when there is none), with a name.
- **C2-10 (minor)** that moment is listed as `B01` with an empty lane box (`App.tsx:487`, `label: ""`): give it the same two-word suggested name as the lane, and make it under that name.
- **C2-9 rest (minor)** both cuts now share one queue, but the row reads the queued clip's name while the other is cutting, and only the last clip keeps its Undo. Each queued clip keeps its own row name and its own Undo window.
- **C2-8 (minor)** stale `makingId`/`makingName` (`useExportMutations.ts:55` never cleared; `useExportController.ts:32,49`): after a Make the next Clip shows `New clip`, after Stop it shows the stopped clip's name and that moment vanishes from Waiting. The row always names the clip being made; a stopped moment stays in Waiting.

## 3. Failure sentences and recovery
- **C-8 / C2-5 (minor, open since run 1) + E2-1 renderer half**: `clipFailure.ts:26-33` `rowFailure` turns every failure into "YouTube stopped… will try once more" and drops the engine's code; `useExportEffects.ts:68` lets it win. Map the engine's codes: `network_dropped` → offline sentence, `sign_in_needed` → sign-in sentence with the sign-in action, `video_unavailable` → removed/private sentence, the 403 refusal → its own sentence; honour `retrying:false` (no "will try once more"); after the second failed Retry show Copy details. Remove the wrong "updating download tools" text (E2-1).
- **C2-6 (minor)** Change folder on a folder-error row is a dead end when the campaign has its own folder: `useSaveLocationsState.ts:49-53` sets the global folder, which the campaign folder overrides, and `useExportMutations.ts:118-123` never retries. Change the folder the cut actually used (the campaign's), then re-run the cut.

## 4. Import drawer
- **C2-11 (minor)** a pasted sheet with no video column is ignored anywhere in the app (`pasteRouting.ts:27-29`, `openVideoId: null`): route it to Import for the open video.
- **C2-12 (minor)** two rows with the same name: skipping one leaves the other flagged against the skipped line (`clipName.ts` `checkNames`, `useImportController.ts`). Re-check after a skip; give the row a way to rename.
- **C2-14 (polish)** Esc on the import drawer leaves focus on BODY (`ImportDrawer.tsx:182-197`): return focus to the `+` button.

## Not in this brief (Engine: Transcript, names, dubs, handoff)
C2-7 (lane `Podcast 214 1` vs file `Podcast Long`, `clipNames.ts:137-138`) and C2-13 (de-duplicated file name `Podcast Long 2.mp4` not shown on row/History, `filesService.ts`) go to the Engine names thread. If the renderer needs to show the name the engine returns from the save, take it from the save result.

## Definition of done
Each item fixed in the running app; a test per item (Retry re-cuts the attempted range; Save for later banks non-empty segments and the range survives a failure; Undo restores the moment; Ctrl B and Add a moment bank the I/O range with a name; each engine code maps to its sentence with no retry promise when `retrying:false`; Change folder retries in the campaign folder; paste without video column opens Import; skip clears the duplicate flag; Esc focus), each with a **negative control** (revert → fail → restore) noted in the PR. Re-run `scripts/verify-C/vc1`–`vc6`, `vc9` against your build and attach the output. `npm run check` green. No GitHub Actions. Reply to "Planning: Full functional audit" with the PR link.
