# Area C, run 2: verification (quality check)

Re-ran every major in `areas/C.md` from scratch with new scripts, on two builds:

- **150c05f** (the audited build): worktree `/home/user/audit-wt/area-C`, as the area helper left it.
- **bf704a6** (`origin/rebuild/canvas` now: PR #110, #111, #112, the main merge and v15.0.0): `git archive bf704a6` built into `/tmp/claude-0/audit/vC2-head` (`vite build`, `build-server.cjs`, `build-main.cjs`), same electron and stub. Scripts take `REPO=` and `PROOF_SUFFIX=/head`.

No product code changed. Stub check: `node_modules/electron/dist/resources/bin` in the worktree links to `/tmp/claude-0/audit/stub-C/resources/bin`. Its yt-dlp cuts each `--download-sections` range out of a 2 h `big.mp4` with ffmpeg (`-ss start -t length`), so every section is its real length (same effect as stub-D's trim). Not verified against real YouTube.

Note: `FETCH_HEAD` in `/home/user/stream-trimmer` is shared and another session overwrote it during this run. The diffs below use the pinned commit `bf704a6`, which was `FETCH_HEAD` when the build was made.

## Verdicts

| ID | Verdict | Final severity | Root cause (150c05f) | Changed on bf704a6? | Result on bf704a6 |
|---|---|---|---|---|---|
| C2-1 "Add a moment" / Ctrl B ignore a part marked with I/O | **CONFIRMED** | major | `src/renderer/src/routes/App.tsx:485-488` (`addMoment` reads `tabSegments` only, so the pending In/Out is ignored). No Ctrl B handler anywhere in `src/renderer`, but the hint at `features/clips/components/ExportPanel.tsx:65` (and `utils/exportRows.ts:70`) promises one | App.tsx changed, but not this logic (now `:493-495`). ExportPanel.tsx is unchanged | Still broken, with the same output |
| C2-2 Retry on a failed Clip-button cut does nothing | **CONFIRMED** | major (**worse on bf704a6**: the range is lost, see notes) | The Clip-button path never sets `s.attempt`, so `features/clips/hooks/useExportEffects.ts:60` falls back to `seg.segments`, the committed sections only (empty for an I/O range). `useExportMutations.ts:109-111` then calls `cutSegments([])` and `App.tsx:384` returns | useExportEffects.ts and useExportMutations.ts are unchanged. App.tsx changed: `cutMarked` (`:415-421`) now clears the marks the moment Clip is pressed | Still a silent no-op, and the In/Out fields are now empty after the failure |
| C2-3 "Save for later" after a failure banks an empty moment | **CONFIRMED** | major (**worse on bf704a6**) | Fed by the same empty attempt (`useExportEffects.ts:60`): `useExportMutations.ts:130-136` imports `segments: []`. The row's "Your range is kept" (`clipFailure.ts:51`) is not true for the bank | Unchanged, apart from the clear-at-press above | Bank `B01` with `segments: []` and no range line. Making it shows "Podcast Long was not made. It is still waiting." The timeline range is gone too, so the part is lost everywhere |
| C2-4 Undo of a Clip-button clip over a waiting moment leaves it cut | **CONFIRMED** (also with Original only, not just Original + ES) | major | `App.tsx:397-398` marks the bank moment cut by `moment.id` (`b1`). `App.tsx:404` saves the download with `groupId = name` ("Honest Version"), so `features/clips/utils/undoClip.ts:50` calls `backToWaiting(..., "Honest Version")`, which matches no bank id and does nothing | undoClip.ts is unchanged. In App.tsx the same lines moved to `:401-405` | Same: files, History, used range and count are restored, but `b1` stays `cut` |
| C-8 / C2-5 every failure reads "YouTube stopped the download… will try once more" | **CONFIRMED (still broken)** | minor | `features/clips/utils/clipFailure.ts:26-33`: `rowFailure` returns `stopped` for every `state:"failed"` row and drops `row.reason`. `classifyClipFailure` gives `offline` only when there is no code, but the engine sends `network_dropped`. `useExportEffects.ts:68` lets the row's kind win. `failureCopy` `:53-56` prints the fixed sentence | clipFailure.ts changed only to add `toolong` (`rowFailure` is now `:30-37`, the copy `:58-61`) | Same copy for offline, 403, bot check and unavailable, three times in a row |
| C2-6 (spot) "Change folder" is a dead end when the campaign has its own folder | **CONFIRMED** | minor | `modules/clipper/hooks/useSaveLocationsState.ts:49-53` (`pickSaveDir` sets the global save dir, which the campaign's `clipsDir` overrides). `useExportMutations.ts:118-123` retries only if `saveDir` changed, and it never does | Neither file changed | Same |
| C2-9 (spot) bank Make during a Clip-button cut is not queued | **CONFIRMED** on 150c05f; **PARTLY FIXED** on bf704a6 | minor | `useExportMutations.ts:44-76` queues only bank `make`. `App.tsx:481` (`cutSegments: (segs) => void cutClip(segs)`) runs outside the queue | **Yes**: `App.tsx:415-442` puts Clip and bank cuts on one `cutQueue` | Now serial (cut order 3000-3040 then 2470-2511). The row still reads "Big Deal" while Podcast Long is cutting (`useExportMutations.ts:53` sets the name before the wait), and only one Undo is left at the end |

## Notes per finding

**C2-1** (`vc1-addmoment.cjs`). With an empty bank the hint reads "Mark a part and press Ctrl B to save it for later". I marked 20:00-20:45 with I and O, and Clip was enabled. Ctrl+B left the bank at `[]` and showed nothing. Export `+` > "Add a moment" also left it at `[]`, with no message. Control: after "+ section", "Add a moment" banks `B01 1200-1245`. Same output on both builds. Proof: `proof/verify-C/vc1-addmoment.txt`, `proof/verify-C/head/vc1-addmoment.txt`, `head/VC1-addmoment.png`.

**C2-2** (`vc2-retry-clipbutton.cjs`). The stub failed with a name-resolution error. Clip gave the row "New clip · YouTube stopped… · Retry". I then restored the stub and pressed Retry: the row vanished within 0.5 s, with zero yt-dlp cut requests, no file and no History. On 150c05f the In/Out still read 0:20:00 / 0:20:45, so pressing Clip again was a workaround. **On bf704a6 the In/Out read "—" as soon as Clip was pressed** (`cutMarked` clears them, and its comment says "a failed clip has its own Retry"). Retry was that clip's only way back, and it does nothing, so the marked range is gone. By the brief's rule ("loses … work") this is close to a blocker on the build about to ship. Proof: `vc2-retry-clipbutton.txt` (both builds), `head/VC2-failed.png`, `head/VC2-after-retry.png`.

**C2-3** (`vc3-saveforlater.cjs`). With a private-video failure, the row reads "This video is private… Your range is kept · Show video in browser · Save for later". Save for later gave a bank of `[{"id":"B01","label":"","segments":[],"status":"banked"}]`. The row shows `B01` with no range line, and Make on it shows "Podcast Long was not made. It is still waiting." The range was still on the timeline on 150c05f (`range still in In/Out: true`) and gone on bf704a6 (`false`). Proof: `vc3-saveforlater.txt` (both builds), `head/VC3-private.png`, `head/VC3-saved.png`.

**C2-4** (`vc4-undo-clipbutton.cjs`). I marked exactly Honest Version (4324-4366), pressed Clip, then Undo. Before Undo: `b1:cut, used 1, 1 of 6 today`, file(s) on disk. After Undo: `b1:cut, used 0, hist [], files [], 0 of 6 today`. The result is the same with Original only and with Original + ES, on both builds. The moment drops out of Waiting with no clip made. Proof: `vc4-undo-clipbutton.txt` (both builds), `head/VC4-undone.png`.

**C-8** (`vc5-failure-copy.cjs`). The script captures the engine's real answer to the app's request:
- offline: `502 network_dropped`, row `{state:"failed", reason:"The connection dropped…", retrying:false}`
- 403: `500 unknown`, "YouTube refused the media request…"
- bot check: `403 sign_in_needed`, "YouTube wants a signed-in account…"
- unavailable: `404 video_unavailable`, "This video has been removed or isn't available."

In every case the row says "YouTube stopped the download. Clipr is updating its download tools and will try once more." with only Retry, even though the engine says `retrying:false` (no retry is coming). For offline, Retry ×2 gives the same row and never reaches Copy details. The engine's sentence is right; the renderer throws it away. Kept at minor, as in run 1: Retry works once the cause is gone. Proof: `vc5-failure-copy.txt` (both builds), `head/VC5-offline.png`.

**C2-6** (`vc6-changefolder.cjs`, ENOTDIR case only; the tmpfs ENOSPC case was not re-mounted). The row reads "That folder can't be used. Choose another folder. · Change folder". I pressed it and the picker opened once, returning a good folder. That folder was written only to `clipper.saveDirs` and `clipper.approvedRoots`. The campaign `clipsDir` is unchanged, no new cut ran, nothing was saved, and the row is the same. Same on both builds. Proof: `vc6-changefolder.txt`, `head/VC6-after-change.png`.

**C2-9** (`vc9-race.cjs`, slow stub). I pressed Clip on 50:00-50:40, then Make on Big Deal 1.5 s later:
- **150c05f**: the engine log shows the two jobs (`…6p2qsm`, `…1zdd4r`) probing, executing and handing off interleaved, so they ran at the same time. The row said "Big Deal" from the second press on.
- **bf704a6**: cuts run one after the other (`3000-3040` ×2, then `2470-2511` ×2). The row still says "Big Deal" while Podcast Long makes, and the end state has both files but one Undo button.

Each job shows two cuts because the stub delivers 90p against a requested 360p and the engine rebuilds once. That is a stub artefact, not a finding. Proof: `vc9-race.txt` (both builds), `head/VC9-done.png`.

## Files
- Scripts: `/mnt/project-files/audit/run-2/scripts/verify-C/` (`vlib.cjs`, `vc1`–`vc6`, `vc9`). Run from the worktree: `PATH=/tmp/claude-0/realbin:$PATH xvfb-run -a --server-args="-screen 0 1440x900x24" node <script>`. For the head build, add `REPO=/tmp/claude-0/audit/vC2-head PROOF_SUFFIX=/head`.
- Proof: `/mnt/project-files/audit/run-2/proof/verify-C/` (150c05f text logs) and `proof/verify-C/head/` (bf704a6 logs and screenshots).
