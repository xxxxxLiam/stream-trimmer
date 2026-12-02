# Area C audit: making clips, Export bank, History, videos (run 1)

Branch `rebuild/canvas` at `49c9a21`, worktree `/home/user/audit-wt/area-C`. No product code changed.

## Scope covered
Inventory 3.C: Clip split button (click, Ctrl/Cmd+Enter, dimmed reason on hover and focus, aria-disabled and focusable), destination menu (five editors, tick, sticks across relaunch, no default), export sentence and Audio button and folder button, Export rows (Preparing, progress, done, 8 s Undo, Show in folder, In editor, Failed row and Retry), the real file on disk (ffprobe), joined clips, auto names and file names, History (day groups, pill search), Import drawer, Videos list (switch, Done and its Undo, Next video Shift N, end card), and the race and interruption set (double press, clip during clip, two videos at once, cancel, stall, failure, Undo ordering, kill mid-download, unwritable and full folders).

## How it ran
- Real packaged-shape app under `xvfb-run`, one instance at a time, driven by Playwright through `audit/harness/app.cjs`. Seeds built from `audit/harness/fixtures/Workspace.json` (two campaigns, bank, 7 videos, `fakeYT.js` for the player).
- Real ffmpeg and ffprobe. Fake yt-dlp from `make-stub-root.cjs`, **plus a private change to my stub copy** (`scripts/C/stub-yt-dlp-sections.js`): it honours `--download-sections` by cutting a real 2 h 1080p test source (`big.mp4`, generated with ffmpeg testsrc2 at 1 fps, not committed) and, with `"tint": true`, paints each section a grey level derived from its start time so the join order can be read back from the output. Without this the stock stub copies the same 30 s fixture for every range, so durations could not be checked. This is stub-only; the product is untouched.
- Scripts: `/mnt/project-files/audit/run-1/scripts/C/` (`lib.cjs` is the shared helper; run from the worktree: `cd /home/user/audit-wt/area-C && xvfb-run -a --server-args="-screen 0 1440x900x24" node <script>`; they expect the stub at `/tmp/claude-0/audit/stub-C` and `big.mp4` there). Captured outputs and screenshots: `/mnt/project-files/audit/run-1/proof/C/`.
- Not run: `npm test` (baseline known). One unit-level failing test was added only under scripts (`classify.test.ts`).

## User stories
1. **Clip a marked range (Clip button).** Open a long podcast, mark 1:12:04 to 1:12:46, click Clip. Result: file made, 42.0 s, 1920x1080 MP4 with audio, History row, "Clip saved" toast. **Pass on the file; the file name fails** (C-1) and the extra seconds are not added (C-3).
2. **Make a waiting moment from the Export bank, then Undo.** Result: row goes Preparing/Making, then name + "Undo · 8 s left" + Undo ring, Show in folder, In editor; Undo moves the file to Trash, gives the ranges back, moment returns to waiting, row leaves History; after 8 s the Undo disappears. **Pass** (single language).
3. **A dubbed campaign (Original + ES), Undo the clip.** Two files made, one Undo row, Undo removes only the ES file. **Fail** (C-5).
4. **Joined clip, sections locked out of video order.** Section 1 at 1:13:20, section 2 at 1:12:04, Clip. One file, 35.02 s for 15 s + 20 s, the later section first (as locked), the gap left out. **Pass.**
5. **Pick an editor and come back tomorrow.** Open the arrow menu, pick Premiere Pro (and DaVinci Resolve, CapCut), relaunch with the saved state: still ticked; fresh state ticks Save to folder only; clip is made in each editor mode and "In editor" appears. **Pass for the choice and the clip.** Menu cannot be opened until a range is marked (C-10) and keyboard handling is weak (C-11). Whether Premiere/Resolve/CapCut actually open: **unverified**.
6. **YouTube refuses, or the wifi drops.** Stub failures with real yt-dlp strings. Failed row with Retry works and a later success clears it. The copy is wrong for non-YouTube causes and never escalates (C-8).
7. **The clips folder is full or unreadable.** Tiny tmpfs (300 KB) and unwritable paths. Nothing is left half-written, but the row blames YouTube and offers no Change folder (C-6).
8. **A download stalls.** `holdMs` 40 s. No control to cancel; Esc does nothing; marking the video Done leaves yt-dlp running (C-7).
9. **Impatient clipper.** Triple Ctrl+Enter makes exactly one clip; Clip while making is dimmed with the reason; a second video can make a clip at the same time and both land correctly (`ACM-podcast214-01.mp4`, `c1.mp4`, "2 of 6 today"). Row buttons stay live during a make (C-12).
10. **Quit or kill mid-download, relaunch.** SIGKILL and graceful quit at 79%. Nothing in the clips folder, bank and quota unchanged, empty work folders left in `/tmp`, retry after relaunch succeeds. **Pass.**
11. **Paste a sheet from an AI.** Plain lines (good, junk, past-the-end, reversed, zero length, duplicates, importing twice, 3,000 rows): handled and flagged sensibly. The documented tab sheet with a header row does nothing (C-4). Names are not checked (C-13).
12. **Look back at the day.** History: day groups with midnight edges (23:59 yesterday, 00:01 today), week-old rows, missing file row, pills combine, Clear filters, count. **Pass.**
13. **Work through the Videos list.** Switch, Done (folds away), Shift+N twice walks the list, paste a link adds a video. End card shows Next video. **Pass**, except dead buttons on the other end cards (C-9).
14. **Sentence, Audio, folder.** "Makes 2 clips Original + ES to ...", "Makes 1 clip to ..." with no dubs (Audio button gone), the folder button changes the same Clips folder as Settings and the next clips land there. **Pass.**
15. **Awkward names.** Bank labels with emoji, `bad/na:me*?`, 8 words, a 300-letter word, `CON`, trailing dot, empty, and the same name twice. Files are sanitised and the repeat becomes `Same Name 2.mp4`; see C-13, C-14.

## Findings

### C-1  The suggested clip name never reaches the file, the Export row or the editor project, and there is no rename
- **Severity**: major
- **Status**: confirmed
- **Steps**:
  1. Seed Workspace fixture, empty bank for the open video, keep only two videos open (see C-2), campaign Acme with the seeded id pattern.
  2. Mark 1:12:04 to 1:12:46 (I then O). The Clips lane names the clip "Story Never".
  3. Double-click and click that label, then press Clip.
- **Expected**: decisions-current.md "Naming: one name = file = video title = editor project title, two words at most, suggested offline"; auto-name-plan.md "the name is selected, so Enter keeps it, typing replaces it, and a refresh button gives the next suggestion. Renaming stays free."
- **Actual**: The label is a plain `<span>`; there is no field, no Enter, no refresh. The file is `ACM-podcast214-01.mp4` and the Making row says "New clip" then "ACM-podcast214-01". Every Clip-button clip is named by the campaign's clip-id pattern (still created by default: `{prefix}-{videoId}-{nn}`), which decisions-current.md says is gone ("No clip id prefix or pattern fields"). Unlabelled bank moments are named by bank id (`c1.mp4`, `n9.mp4`) because `make()` only uses the label or words of the label and category, never the transcript suggestion. Editor project titles follow the same name.
- **Proof**: `proof/C/C1-lane-vs-file.txt`, `proof/C/C1-lane-name.png`; script `scripts/C/s19.cjs`; also `s1.cjs`, `s18.cjs`.
- **Suspected file**: `src/renderer/src/routes/App.tsx:366-372` (`nextClipId` pattern name), `src/renderer/src/features/clips/hooks/useExportMutations.ts:30` (label or `suggestProjectName` only), `src/renderer/src/features/player/components/ClipsLane.tsx:41-48` (suggestion is display only).

### C-2  Offline name suggestions are lost for the open video once more than four videos are open, and the fallback is not two words
- **Severity**: minor
- **Status**: confirmed
- **Steps**:
  1. Seed Workspace fixture (7 videos), empty bank for the open video.
  2. Mark 1:12:04 to 1:12:46.
  3. Read the Clips lane: "Podcast #214, the long talk 1". With only two videos open it reads "Story Never".
- **Expected**: two words at most, from the range's words (auto-name-plan.md); fallback "video title plus a number".
- **Actual**: every tab (including Done ones) builds a name table at load; the main process keeps only the last 4 (`MAX_VIDEOS = 4`), so the open video's table is evicted and the engine falls back to `<full video title> 1`: 6 words, with `#` and a comma that the renderer's own name rule forbids. A long title gives an 80-character name. Captured at the IPC: 7 `clipNames:prepare` calls, then `suggest` returns the title fallback.
- **Proof**: `proof/C/C2-nameeviction.txt` (IPC capture); `scripts/C/s2c.cjs`, `s3.cjs` (emoji, 300-char and unicode titles are passed through into the fallback).
- **Suspected file**: `src/main/features/engine/services/clipNames/clipNameSession.ts:12` (`MAX_VIDEOS`), `clipNames.ts:131` (title fallback not cut to two words).

### C-3  Campaign "Extra seconds" has no effect on the clip
- **Severity**: major
- **Status**: confirmed
- **Steps**:
  1. Seed `clipper.campaignPrefs` = `{acme:{extraSeconds:2}}` (the Settings campaign form writes the same key; the default is 1).
  2. Mark 15 s and 20 s sections, press Clip.
  3. ffprobe the file.
- **Expected**: decisions-current.md "Extra seconds (0/1/2 s)"; the setting reads "2s extra at both ends", so the clip should be longer than the marked range.
- **Actual**: file is 35.02 s for 35 s marked (and 42.0 s for 42 s marked with the default 1). The stub requested exactly `*4400-4415` and `*4324-4344`. `extraSeconds` is read only inside Settings; no code outside `features/settings` uses it.
- **Proof**: `proof/C/C3-extraseconds-2.txt`; `scripts/C/s9.cjs 2`.
- **Suspected file**: `src/renderer/src/features/settings/utils/settingsPrefs.ts:14` (defined and shown, never consumed); cut path `src/renderer/src/routes/App.tsx:362-376`.

### C-4  Pasting a sheet in the format "Copy format" asks for does nothing
- **Severity**: major
- **Status**: confirmed
- **Steps**:
  1. Open the app, then paste (anywhere, or after opening Import moments) the text
     `video<TAB>start<TAB>end<TAB>name<TAB>rating<TAB>topic<TAB>tier<TAB>campaign` followed by rows such as `https://www.youtube.com/watch?v=podcast214<TAB>0:20:00<TAB>0:20:40<TAB>Sheet One<TAB>8<TAB>Money<TAB>T1<TAB>Acme`.
  2. Same without the header row.
- **Expected**: Import moments opens with the rows (icp.md power feature "bulk transcript import"; the drawer's own reader handles this format).
- **Actual**: nothing opens; with the drawer already open it stays at "0 moments, Nothing to bank". Cause: the paste router (`classifyPaste`) only asks the old plain-line reader and rejects any text starting with `http`. The drawer has no text box, so there is no other way in. Plain `start-end name` lines do work. A failing unit test (2 of 3 fail; the third shows the reader itself accepts the sheet) is in `scripts/C/classify.test.ts`.
- **Proof**: `proof/C/C4-sheetpaste.txt`; run `npx tsx --test scripts/C/classify.test.ts`.
- **Suspected file**: `src/renderer/src/shared/utils/pasteRouting.ts:24-26`.

### C-5  Undo after an "Original + ES" clip removes only the ES file and leaves the moment cut
- **Severity**: major
- **Status**: confirmed
- **Steps**:
  1. Campaign with Audio set to Original + ES. Press "Make this clip" on a waiting moment (id `b1`).
  2. Wait for the done row ("Honest Version ES", Undo · 8 s left). Click Undo.
- **Expected**: Undo gives the clip back: files gone, moment waiting again, quota and used ranges restored.
- **Actual**: `Honest Version ES.mp4` goes to Trash; `Honest Version.mp4` stays on disk and in History; bank status stays `cut`, `usedRanges` keeps `b1`, so the "N of M today" count and the waiting list stay wrong. The ES entry's clip id is `b1 ES`, which matches nothing in the bank or used ranges.
- **Proof**: `proof/C/C5-undo-es.txt`; `scripts/C/s5.cjs`.
- **Suspected file**: `src/renderer/src/routes/App.tsx:395-399` (`afterSaved(nameForLanguage(clip.id, plan)...)`), `src/renderer/src/features/clips/utils/undoClip.ts:25-29`.

### C-6  A full or unwritable clips folder is reported as "YouTube stopped the download", with no Change folder button
- **Severity**: major
- **Status**: confirmed
- **Steps**:
  1. Set the campaign's Clips folder to a path that cannot be created (`/sys/kernel/nope/Acme`, or a path under a regular file), or to a 300 KB tmpfs.
  2. Press "Make this clip".
- **Expected**: the disk row ("There isn't enough space to save it." or a folder sentence) with a Change folder button (clipFailure.ts has this row for `disk_full`/`save_folder_gone`); a plain next step.
- **Actual**: the whole download runs, then the save in the main process fails (`ENOSPC`, `EPERM`, `ENOTDIR`) and the row says "YouTube stopped the download. Clipr is updating its download tools and will try once more." with only Retry. Retry repeats the entire download and fails the same way. Nothing half-written is left in the folder (good). The bottom-bar folder button is the only way out and nothing points to it.
- **Proof**: `proof/C/C6-diskfull.txt`, `proof/C/C6-diskfull.png`, `proof/C/C6-unwritable-EPERM.txt`; `scripts/C/s20.cjs`, `s8c.cjs`.
- **Suspected file**: `src/main/features/files/services/filesService.ts:56-63` (save errors return a bare message), `src/renderer/src/features/clips/utils/clipFailure.ts:13-17` (only engine codes are classified).

