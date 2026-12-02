## Findings

### C4-1  The free-space and folder pre-checks run but never stop the clip: the whole clip is downloaded first, then fails
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Mount a 300 KB tmpfs, fill it to about 48 KB free (`dd`), set Acme's clips folder to a folder on it (`Acme` created). 2. Open the Acme Podcast fixture. 3. Press Make on Honest Version (42 s). 4. Watch the IPC with `n-freespace-ipc-probe.cjs`, or `n-freespace.cjs` for the row.
- **Expected**: "Before anything is fetched: a folder that is clearly short of room says so on the clip's row, and the clip waits" (`useClipDownloadMutations.ts:138`, board 03.6.2). The row reads "There isn't enough space for this clip. It needs about 60 MB and 0 MB is free. It waits here until it has somewhere to go.", and yt-dlp is not started.
- **Actual**: `file:freeSpace` answers `{"ok":false,"neededMb":63,"freeMb":0}`, yet the engine runs yt-dlp anyway (2 cuts in `calls.log`), the clip is built, and only `clip:save` then fails: "The folder is full. Free some space or choose another folder." (no numbers). The same happens for a missing folder: `file:checkFolder` answers `{"ok":false,"problem":"gone"}` and yt-dlp still runs. On a real 1080p clip that is a full download wasted before the person is told. The end sentence and Change folder still work, so nothing is lost.
- **Cause (code reading, matches the probe)**: the two `throw`s sit inside the same `try` as the `EventSource` set-up, whose `catch { /* EventSource unavailable — proceed without progress */ }` (line 178) swallows them.
- **Proof**: `proof/C/n-freespace-ipc-probe.txt`, `proof/C/n-freespace.txt`, `proof/C/d1-diskfull-run4.txt`; scripts `scripts/C/n-freespace-ipc-probe.cjs`, `scripts/C/n-freespace.cjs`
- **Suspected file**: `src/renderer/src/modules/clipper/hooks/useClipDownloadMutations.ts:126-179` (move the checks out of the try that ends at line 178)

### C4-2  The import drawer says "name, start, end" but a header-less list in that order is not read
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Open a video. 2. Export `+` > Import moments. 3. Paste `Honest Version, 1:12:04, 1:12:46` (one per line, no header row). Or paste the same three columns separated by tabs, no header.
- **Expected**: the drawer's own hint says "Rows from your AI or a sheet: name, start, end, and a rating if you have one", so those rows import into the open video.
- **Actual**: comma lines: "found a time but no range. write a start and an end, like 38:43 - 39:26". Tab lines: the name is read as the video link, "link cut off". Reads fine with a header row (`name, start, end`), or as `1:12:04-1:12:46 Honest Version`. The header-less tab order follows "Copy format" (video, start, end, name), the opposite of the hint's order. Workaround: add the header row, or use Copy format.
- **Proof**: `proof/C/n-import-comma.txt`; script `scripts/C/n-import-comma.ts`
- **Suspected file**: `src/renderer/src/features/import/utils/momentRows.ts:122-165` (plain-line branch, header-less tab order) and the hint at `src/renderer/src/features/import/components/ImportDrawer.tsx:85`

### C4-3  A failed Clip-button cut is kept in Waiting with no name ("B01") instead of the name it had
- **Severity**: polish
- **Status**: confirmed
- **Steps**: 1. Stub yt-dlp failing 403. 2. Mark 50:00-50:40, Clip (row "Podcast Long ... Retry"). 3. Restore the stub, mark 83:20-84:00, Clip.
- **Expected**: "Kept the clip that failed in Waiting." as a row named like the failed one (Podcast Long), so it can be told apart and the name rule (two words) holds.
- **Actual**: the kept moment is banked with an empty label and shows as "B01 0:50:00-0:50:40" (`n-fail2`: bank `B01||3000-3040`); Make of it works and names the file `Podcast Long 2`. Cosmetic; no range is lost.
- **Proof**: `proof/C/c33-run4.txt`, `proof/C/n-fail2.txt`
- **Suspected file**: `src/renderer/src/features/clips/hooks/useExportEffects.ts:57` (`label: ""`)

### C4-4  A plain-line import that runs past the end clamps with no "Ran past the end" line
- **Severity**: polish
- **Status**: confirmed
- **Steps**: 1. Open a video of 2:14:33, campaign minimum set to 30 s. 2. Import moments, paste `2:14:32-2:30:00 One Second`. 3. Bank it.
- **Expected**: the same "Ran past the end; stops at 2:14:33" line the header/tab route shows (run 3 `c3-n1`).
- **Actual**: the row is banked as `2:14:32-2:14:33 · 0:01` with only "29 s under Acme's 0:30"; no past-the-end note (`ranPastEnd` is set only by `rowFromCells`, not the plain-line branch).
- **Proof**: `proof/C/n-short.txt`
- **Suspected file**: `src/renderer/src/features/import/utils/momentRows.ts:138-155`

### C4-5  "The drive ... isn't connected" is shown when the clips folder path runs through a file
- **Severity**: polish
- **Status**: confirmed
- **Steps**: 1. Set Acme's clips folder to `<a file>/Acme`. 2. Make a bank clip.
- **Expected**: a sentence that names the real problem (the folder can't be made).
- **Actual**: "The drive with Acme's folder isn't connected. Plug it back in and it carries on by itself, or pick another folder." (ENOTDIR). Change folder is offered, so the next step is clear.
- **Proof**: `proof/C/r2/C6-folder-fail.txt`
- **Suspected file**: `src/main/features/files/services/folderCheck.ts:26` (ENOTDIR counted as `gone`)

## Unverified (needs real network/Mac/Windows)
Real YouTube downloads and the real sign-in sweep, real 403/offline strings, "update tools and retry once", Spanish dub audio, Final Cut / Premiere / Resolve / CapCut handoff (the destination menu on Linux lists Save to folder, Premiere Pro, DaVinci Resolve, CapCut; Final Cut is macOS only), Windows/Mac folder pickers, a 2-hour real-time persistence run (the relaunch checks above are the closest).

## Not covered in run 4
`r2/i3-import-dups` (stale script: the drawer's layout intercepts its click; the menu route is covered by `r2/i1` and `r2/i2`), `vc2` (stale: expects Retry on an offline row), Undo after relaunch (Undo ring is in-memory by design, not tested), real-time midnight rollover while the app is open (tested only via seeded timestamps), Retry of a bank row after relaunch with a kept (B01) moment.

## Passed (proved in the running app)
Quit and SIGKILL mid-download leave no process and no lost moment; a renderer crash mid-clip shows the note with the bank intact; folder full gives the right sentence and Change folder remakes the clip; failed Clip-button cuts are kept as moments and a second failure keeps its own Retry; Ctrl+B, Add a moment and Clip say "Mark a part first." when nothing is marked; a day across two campaigns lands each clip in its folder with the right History and counts; Undo (both languages) restores bank, used and History; double press makes one clip; naming, rename rules and collisions; padding, extra seconds, join; import (tab, header, plain, 2000 rows, past-end clamp, short-moment note); History groups, pills and missing-file state; end cards and the destination menu keyboard route.
