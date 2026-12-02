## Findings

### C2-1  "Add a moment" and Ctrl B do nothing for a part that was just marked
- **Severity**: major
- **Status**: confirmed
- **Steps**: 1. Open the Acme fixture with an empty bank. 2. Mark In/Out 20:00 to 20:45 (I, O). 3. Export `+` > "Add a moment", then press Ctrl+B. 4. Read `clipper.bank`. 5. Press "+ section", then "Add a moment" again.
- **Expected**: The empty Export panel says "Mark a part and press Ctrl B to save it for later"; flow-bulk-bank-decisions.md: a Save for later next to Clip. A marked part is saved to the bank, with some feedback.
- **Actual**: Steps 3: bank stays `[]`, no message. Ctrl B has no handler anywhere (no match in `src/renderer`). Only after "+ section" (a committed section) does "Add a moment" save it. Nothing marked: silent too.
- **Proof**: `proof/C/m1-addmoment.txt`, `proof/C/m4-ctrlb.txt`, `proof/C/M1-addmoment.png`; script `scripts/C/m1-addmoment.cjs`, `m4-ctrlb.cjs`
- **Suspected file**: `src/renderer/src/routes/App.tsx:485-488` (uses `tabSegments` only; the pending In/Out range is ignored); hint at `src/renderer/src/features/clips/components/ExportPanel.tsx:65`

### C2-2  Retry on a failed Clip-button cut does nothing
- **Severity**: major
- **Status**: confirmed
- **Steps**: 1. Stub yt-dlp failing with a name-resolution error. 2. Mark 20:00-20:45, press Clip; the row "New clip ... Retry" appears. 3. Restore the stub (network back), press Retry. 4. Wait.
- **Expected**: The same range is cut again (the row's own button; the failure copy says nothing is lost).
- **Actual**: The row vanishes, nothing is made (no file, no History, no request). The range is still marked, so pressing Clip again works.
- **Proof**: `proof/C/f4-retry-clipbutton.txt`, `proof/C/F4-retry-clipbutton.png`; `scripts/C/f4-retry-clipbutton.cjs`
- **Suspected file**: `src/renderer/src/features/clips/hooks/useExportMutations.ts:101-114` (`cutSegments(f.segments)`) with `useExportEffects.ts:62` (the attempt falls back to `seg.segments`, empty because the marked range is not a committed section); `App.tsx:373` returns on empty segments.

### C2-3  "Save for later" after a private-video failure banks a moment with no range
- **Severity**: major
- **Status**: confirmed
- **Steps**: 1. Stub yt-dlp: `Private video`. 2. Mark 20:00-20:45, press Clip. 3. Press "Save for later" on the failed row.
- **Expected**: "Your range is kept": the marked range joins the bank as a waiting moment.
- **Actual**: bank gets `{"id":"B01","label":"","segments":[],"status":"banked"}`, a waiting moment with no times (the range is lost from the bank; it remains on the timeline).
- **Proof**: `proof/C/f3-clipfail.txt`, `proof/C/F3-private-clipbutton.png`; `scripts/C/f3-clipfail.cjs`
- **Suspected file**: `useExportMutations.ts:130-137` fed by the same empty attempt (`useExportEffects.ts:62`)

### C2-4  Undo of a Clip-button clip that matched a waiting moment leaves the moment "cut"
- **Severity**: major
- **Status**: confirmed
- **Steps**: 1. Acme set to Original + ES, bank has Honest Version 1:12:04 (fixture b1 at 4324-4366). 2. Mark exactly that range, press Clip, wait. 3. Press Undo (within 8 s).
- **Expected**: both files gone, History empty, used range and count restored, moment back to Waiting (brief; decisions-current "Undo gives the whole clip back").
- **Actual**: files, History, used range and count (0 of 6) are restored, but the bank row stays `Honest Version:cut`; the Waiting list shows 0 and the moment sits among the made ones. (The Export-row Make path does return it to Waiting, `v5-undo-dub.cjs`.)
- **Proof**: `proof/C/u1-undo.txt`, `proof/C/U1-made.png`, `proof/C/U1-undone.png`; `scripts/C/u1-undo.cjs`
- **Suspected file**: `src/renderer/src/routes/App.tsx:395-398` (`bankStore.markCut` on the matched moment) versus `useExportMutations.ts:92-99` (`backToWaiting` only through the entry's bank id); `undoClip.ts`

### C2-5  Offline still reads "YouTube stopped the download" and never escalates (run 1 C-8)
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Stub yt-dlp failing with `Unable to download webpage: <urlopen error [Errno -3] Temporary failure in name resolution>`. 2. Make a banked moment. 3. Press Retry twice more (still failing).
- **Expected**: "No internet connection. Check your connection, then Retry." (`clipFailure.ts` has that copy), and after the retry also failed, Copy details joins Retry.
- **Actual**: every time "YouTube stopped the download. Clipr is updating its download tools and will try once more." with only Retry, three failures in a row; 403, bot check and "Video unavailable" read the same. The engine already classifies this text as offline (`ytReasons.ts` "Clipr couldn't reach YouTube. Check your internet connection."), but the renderer ignores the row's reason: `rowFailure` returns `stopped` for every `failed` row, so `classifyClipFailure` never runs for it. Escalation to final could not be exercised with the stub (no real tool update), so "never escalates" is partly environmental.
- **Proof**: `proof/C/f1-fail.txt`, `proof/C/f2-offline.txt`, `proof/C/F1-offline.png`; `scripts/C/f1-fail.cjs`, `f2-offline.cjs`
- **Suspected file**: `src/renderer/src/features/clips/utils/clipFailure.ts:26-33`; `useExportEffects.ts:63-69`

### C2-6  "Change folder" on a full-folder row is a dead end when the campaign has its own folder
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Campaign Acme with its own clips folder on a full volume (300 KB tmpfs filled). 2. Make a moment: row "The folder is full... Change folder". 3. Press Change folder and pick a good folder.
- **Expected**: the folder changes and the clip is made (changeFolder retries when the folder changed).
- **Actual**: the picked folder is only added to the recent list; the campaign keeps the full folder, no retry, same row. The footer folder button does change the campaign folder, but the row stays and offers only Change folder again; the hidden R key then retries and downloads the whole clip a second time (2 yt-dlp requests per attempt, 4 total).
- **Proof**: `proof/C/d1-diskfull.txt`, `proof/C/d2-footerfolder.txt`, `proof/C/D1-changefolder.png`; `scripts/C/d1-diskfull.cjs`, `d2-footerfolder.cjs`
- **Suspected file**: `useExportMutations.ts:117-125` and `src/renderer/src/modules/clipper/hooks/useSaveLocationsState.ts:49-53` (set the global save dir, which the campaign folder overrides)

### C2-7  The lane shows `Podcast 214 1`, the file gets `Podcast Long` (run 1 C-2 remainder)
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Mark a range with no transcript line near it (e.g. 8:02-8:35 or 20:00-20:45 of the fixture). 2. Read the lane label. 3. Press Clip.
- **Expected**: one two-word name: the lane's suggestion is the file's name (decisions-current, auto-name-plan).
- **Actual**: lane `Podcast 214 1` (three words, which the naming rule refuses); the file, row and History are `Podcast Long` (made from the video title); repeats `Podcast Long 2`, `3`. The user sees one name and gets another unless they rename.
- **Proof**: `proof/C/n1-lanename.txt`, `proof/C/n2-names-tabs.txt`; `scripts/C/n1-lanename.cjs`, `n2-names-tabs.cjs`
- **Suspected file**: `src/main/features/engine/services/clipNames/clipNames.ts:137-138` (fallback `"<title words> <n>"`)

### C2-8  After a bank Make, the next Clip-button cut shows the wrong name; a stopped moment disappears from Waiting
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Make "Honest Version" from the bank and let it finish (or Stop it). 2. Mark 20:00-20:45 and press Clip (lane `Podcast 214 1`, file `Podcast Long`). 3. Read the Export row while it makes. 4. Also: Clip-button cut fails and the lane name was `Hot Pick`.
- **Expected**: the Making/Failed row carries the clip's own name; a moment that was stopped stays in Waiting.
- **Actual**: after a finished make the row says `New clip`; after a Stop it says `Honest Version` (the stopped clip), and that moment is missing from the Waiting list (count 1 instead of 2) until the cut ends. A failed Clip-button cut says `New clip` even with a typed lane name.
- **Proof**: `proof/C/c3-stale-row-done.txt`, `c3-stale-row-stop.txt`, `c2-after-bank.txt`, `f3-clipfail.txt`, `proof/C/C3-during.png`; `scripts/C/c3-stale-row.cjs [done|stop]`, `c2-after-bank.cjs`
- **Suspected file**: `useExportController.ts:32,49` (`makingId` is set at `useExportMutations.ts:55` and never cleared; the controller's `makingName` is separate from the App's `setMakingName`)

### C2-9  Make on a bank moment while a Clip-button cut is making is not queued
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Mark 50:00-50:40, press Clip. 2. After 1.5 s press "Make this clip" on Big Deal.
- **Expected**: serial queue: Big Deal waits its turn, each clip keeps its own name and Undo.
- **Actual**: both made, but the row says `Big Deal` while the Clip-button cut is still the one running, and at the end only Big Deal has an Undo ring (the first clip's Undo window is gone). (Pressing Clip while a bank clip makes is correctly blocked.)
- **Proof**: `proof/C/r1-race.txt`; `scripts/C/r1-race.cjs`
- **Suspected file**: `useExportMutations.ts:41` (the queue wraps `make` only; `App.tsx` `cutClip` is not enqueued)

### C2-10  A moment saved with "Add a moment" is listed as `B01`, and made as something else
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Mark 8:02-8:35, "+ section", Export `+` > Add a moment. 2. Read the Waiting row and the Clips lane. 3. Make it.
- **Expected**: a name (two words) like every other moment; row = file.
- **Actual**: Waiting row `B01`, empty box on the lane; making/done row and file `Podcast Long`.
- **Proof**: `proof/C/m3-b01.txt`; `scripts/C/m3-b01.cjs`
- **Suspected file**: `App.tsx:487` (`label: ""`)

### C2-11  Pasting a sheet with no video column anywhere in the app is ignored
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Open the Acme fixture, click the workspace. 2. Paste a tab-separated sheet with header `start end name` and rows. 3. Open Export `+` > Import moments and paste the same text.
- **Expected**: flow-bulk-bank-decisions.md: "missing columns are fine"; the paste opens Import for the open video.
- **Actual**: step 2 opens nothing (the router asks for a row with a video id); step 3 works.
- **Proof**: `proof/C/i3-import-dups.txt`; `scripts/C/i3-import-dups.cjs`
- **Suspected file**: `src/renderer/src/shared/utils/pasteRouting.ts:27-29` (`openVideoId: null`)

### C2-12  Two rows with the same name are both flagged, and skipping one leaves the other flagged
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Import moments, paste rows `Same Name` (line 2) and `Same Name` (line 3). 2. Skip the first.
- **Expected**: after the skip the other is fine.
- **Actual**: it still reads `"Same Name" is also the name on line 2` (a skipped row); its only action is Skip, so both names are lost; the drawer has no way to rename.
- **Proof**: `proof/C/i3-import-dups.txt`; `scripts/C/i3-import-dups.cjs`
- **Suspected file**: `src/renderer/src/features/clips/utils/clipName.ts` `checkNames` and `useImportController.ts`

### C2-13  File name on disk can differ from the row, History and project name
- **Severity**: polish
- **Status**: confirmed
- **Steps**: 1. Put `Acme/Podcast Long.mp4` in the clips folder (not in History). 2. Clip a range that is named `Podcast Long`.
- **Expected**: one name everywhere (or the row says the new name).
- **Actual**: nothing overwritten (good); file is `Podcast Long 2.mp4`, row/History/project say `Podcast Long`.
- **Proof**: `proof/C/x1-collide.txt`; `scripts/C/x1-collide.cjs`
- **Suspected file**: `src/main/features/files/services/filesService.ts` (name de-duplication on save)

### C2-14  Esc on the import drawer leaves focus on the page body
- **Severity**: polish
- **Status**: confirmed
- **Steps**: 1. Open Export `+`, choose Import moments with the keyboard. 2. Press Esc.
- **Expected**: focus returns to the `+` button (as the destination menu does).
- **Actual**: `document.activeElement` is BODY.
- **Proof**: `proof/C/i2-import.txt`; `scripts/C/i2-import.cjs`
- **Suspected file**: `src/renderer/src/features/import/components/ImportDrawer.tsx:182-197`

## Unverified (needs real network/Mac/Windows)
- Real YouTube downloads, sign-in behaviour, the real "update tools and retry once" path (so escalation to a final failure and Copy details), real offline messages from a real yt-dlp.
- Spanish dub audio actually being Spanish (the stub copies the same audio).
- Unfinished-download cache ("Clear unfinished") after a real interrupted download.
- Windows reserved names (the two-word rule makes `CON` unreachable here), Windows/Mac folder pickers, "Show in Finder" label on Linux/Windows.
- Final Cut/Premiere/CapCut handoff of the project name (area D).

