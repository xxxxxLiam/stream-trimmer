# Area D: Editor handoff (Final Cut first), audit run 4

Helper D, `rebuild/canvas` at `f5365db`, worktree `/home/user/audit-wt/area4-D`, stub `/tmp/claude-0/audit/stub4-D` (the run 2/3 stub whose yt-dlp trims each section with real ffmpeg). No product code changed. Nothing here is verified in a real Final Cut, Premiere, Resolve or CapCut, or against real YouTube (not verified against real YouTube). About 60 minutes; what was not reached is marked "not covered in run 4".

## Scope covered
Final Cut: FCPXML for every layout, look reader, the Final Cut sub-page (Library, Event, Layout, Your look, Timeline switch), timeline format per kind, repeat cuts. Premiere, Resolve, CapCut as destination. Run 3 findings D3-1 to D3-4 re-checked, plus the "Updated on re-upload" item skipped in #168.

## How I ran it
Real packaged-shape app under xvfb, one instance at a time, real ffmpeg, one cut per Ctrl+Enter, written `.fcpxml` run through `xmllint --dtdvalid` with the bundled 1.10 DTD (version attribute set to 1.10 for 1.11 to 1.13 looks, as in runs 1 to 3). Scripts in `/mnt/project-files/audit/run-4/scripts/D/` (run 3 scripts repointed to this worktree, plus `s9-day.cjs`, `d4-1-name-collision.mts`). Run each from the worktree with `PATH=/tmp/claude-0/realbin:$PATH`; `.cjs` under `xvfb-run -a --server-args="-screen 0 1440x900x24" node`, `.mts` with `npx tsx`. Looks and media fixtures are read from `/tmp/claude-0/audit/out-D3/` (made in run 3). Proof: `/mnt/project-files/audit/run-4/proof/D/`.

## Run 3 findings

| ID | Verdict | Proof (one line) |
|---|---|---|
| D3-1 older look has no size, re-upload ignored | **fixed** | `e3-old-look-no-format.cjs`: page now says "Acme grade has no size saved, so the project is 1080 x 1920 for now. Choose its Final Cut export again to read it."; re-upload gives the look `{3840,2160,23.976}` and the cut is 3840x2160 at 1001/24000s. Sibling gap: D4-3. |
| D3-2 stored rate "30" keeps a 30 fps timeline | **partly fixed** | "30" now follows the video (`e3` cut C2 = 640x360 at 1/25s; matrix rows storedFps=30 -> source). A stored explicit 25/29.97/etc. still wins and the page still says "follows the video": D4-2. |
| D3-3 preview vs file (comma, "Sept") | **partly fixed** | `layout-vs-preview.mts`: the comma now matches (keyword and smart collection "Podcast #214 the long talk" in both); September still "3 Sept 2026" in the preview and "3 Sep 2026" in the file: D4-4. |
| D3-4 Premiere/Resolve have no Layout row | logged as feature work, not re-reported | `e5-other-editors.cjs`: pages still say "Nothing to set for ... yet." |
| "Updated" notice on re-upload (skipped in #168) | **still absent** | no notice exists in `useFinalCutLook.ts` (`adopt`); `e2` shows no alert after a second upload. See D4-3. |

## Streak re-checks (D items at streak 2)

| ID | Streak before | Verdict | Proof |
|---|---|---|---|
| D2-4 unreadable old paste blocks look move (major) | 2 | **fixed** (streak 3) | `e4`: all five old shapes give `fcpLookMigrated=true`, look stays on Acme, page tolerates garbage, custom 1280x720 at 24 shown as "set in an older version". |
| D2-2 layout D blank Event | 2 | **fixed** | `layout-vs-preview.mts`: flat + blank Event = "Export" in file and preview. |
| D2-3 In editor uses active campaign (major) | 2 | not covered in run 4 | `v-d23-*` drive the old History flow and were not re-run; not counted. |
| D2-6, D2-7, D2-9 | 2 | D2-9 **fixed**; D2-6, D2-7 not re-run | D2-9 only in the normal case (mp4 stems differ); see D4-1 for the long-name hole. |
| D-1, D-3..D-14, D-16 (run 1) | 2 | not re-run individually | exercised indirectly by the 1,368-document and 1,024-document runs (all valid) and the look reader; no per-item verdict, so no streak credit. |
| Timeline matrix, layout documents (Final Cut output, need 5) | n/a | **pass** | `timeline-matrix.mts` 1,368 documents, 0 problems; `look-reader-and-layouts.mts` 1,024 documents, 0 problems (`proof/D/timeline-matrix-rows.txt`, `proof/D/layouts-1024.txt`). |

## User stories (run 4)
1. **Old look, From your look, re-export** (`e3`): pass for the old-look case (D3-1 fixed); the 4K re-export of a look that already has a size is silently ignored (D4-3).
2. **Old install with stored rate 30** (`e3`, matrix): pass. Stored 25 or 29.97: fail (D4-2).
3. **Premiere, Resolve, CapCut on Linux** (`e5`): pass to the platform boundary. Clip saved, sentence says the handoff works on Mac and Windows only, Show in folder and Send to another editor offered. CapCut has no settings page (unchanged). A CapCut drop folder outside the saved roots says "That is outside the folders Clipr saves clips in, so it was left alone." after the Mac/Windows sentence (seeded folder bypasses the picker; not a defect).
4. **A day of Final Cut clips with an awkward Event name** (`s9-day.cjs`, 150-character Event with `/ : " < > ? * | \` and an emoji): file name is made safe, document DTD valid, the project event is the video's, library location written, 3 effects (look applied) present. Pass except the name collision (D4-1).
5. **Double Ctrl+Enter on one range** (`s9-day.cjs`): one new clip, one document, no duplicate. Pass.
6. **Layout switched to Event per day mid-day**: next document's event is "25 Nov 2026", sequence 1080x1920 at 1/25s, DTD valid. Pass.
7. **Fresh campaign defaults**: default timeline is vertical at the video's rate (1080x1920 at 1/25s for a 25 fps video). Pass.
8. **1,368 timeline combinations and 1,024 layout documents**: pass.
9. **Nova on a moved library**: not covered in run 4 (the seed key for the active campaign did not take; the run was Acme again).

## Findings

### D4-1  A long Event name makes different clips write the same .fcpxml name, and the later one overwrites the earlier
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Final Cut as destination, campaign Acme, Event set to a long name (or any Event plus clip name over 80 characters in total, for example "Acme exports" and a clip named "Q3 town hall with the founders about pricing and the roadmap for next year Part 1"). 2. Clip two different ranges, one after the other. 3. Look in the clips folder.
- **Expected**: Each clip has its own editor file; a later cut never replaces an earlier one (D2-9 was fixed for this).
- **Actual**: `fcpxmlFilename` cuts "event + clip name" to 80 characters, so the part that tells clips apart is cut off; `writeFcpxml` writes with no uniqueness check. In the app three cuts (Podcast Long, 2, 3) left one `.fcpxml` ("files 1 -> 1 -> 1"), the mp4s are all there. Run `d4-1-name-collision.mts`: the two names are identical ("Acme exports Q3 town hall ... for ne.fcpxml"). Nothing is lost but the earlier handoff file (the clip itself stays), but Final Cut then only gets the last project.
- **Proof**: `proof/D/s9-day-acme.txt`, `scripts/D/d4-1-name-collision.mts`.
- **Suspected file**: `src/renderer/src/shared/utils/fcpxml.ts:993-1001` (`fcpxmlFilename`, `.slice(0, 80)`); `src/main/features/editor/services/editorOpen.ts:332` (`writeFcpxml` has no `uniquePath`, which exists at :343).

### D4-2  A stored explicit frame rate other than 30 still overrides the video, while the page says the rate follows the video
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Seed `clipper.editorHandoff` for Acme with `timelineFormat: {kind:"vertical", width:1080, height:1920, fps:"25"}` (an older install that picked 25 in the Frame rate select, or numeric 25). 2. Open the Final Cut page: "1080 x 1920. Frame rate follows the video." 3. Clip a 29.97 fps video.
- **Expected**: The line is true (decisions say the timeline follows the video unless the look says otherwise), or the page shows the fixed rate and a way to reset it.
- **Actual**: matrix rows show storedFps=25 -> 25.000 fps for the 29.97 video, for kinds vertical and source. The Timeline switch has no rate control (only the legacy "30" is reset). D3-2's fix covers only "30".
- **Proof**: `proof/D/timeline-matrix-rows.txt` (rows with `storedFps=25`), `scripts/D/e4-migration-and-oldshapes.cjs` (numbersFps page line).
- **Suspected file**: `src/renderer/src/shared/utils/fcpxml.ts:154-157` (`normalizeTimeline`), `src/renderer/src/features/settings/components/SettingsDrawer.tsx:112` (`onPick` sets "source" only on a click).

### D4-3  Re-uploading the same grade exported at a new size or rate does nothing and says nothing
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Acme has a saved look with a size (1080x1920, 25p), Timeline From your look. 2. In the Your look list choose Upload a new look... and pick the same grade exported at 3840x2160 23.976. 3. Clip.
- **Expected**: Either the look takes the new size ("Updated" notice, the item skipped in #168) or a sentence says the file was already saved with its first size.
- **Actual**: `looks after 2nd` is the single old look with its old size, no alert, the line still reads "1080 x 1920 - 25p, from Look 1080x1920 25fps." and the cut is 1080x1920 at 1/25s (`e1` step 4, `e2`). The workaround (No look, Delete, upload again) is not signposted. D3-1's fix covers only a look with no size.
- **Proof**: `scripts/D/e1-fcp-page.cjs` (steps 4, 5), `scripts/D/e2-upload-second.cjs`.
- **Suspected file**: `src/renderer/src/shared/utils/fcpLooks.ts:95-105` (`addSavedLook` returns `same` when a size is already stored); `src/renderer/src/features/settings/hooks/useFinalCutLook.ts` (`adopt` sets no notice).

### D4-4  The Layout preview still says "3 Sept 2026" where the file says "3 Sep 2026"
- **Severity**: polish
- **Status**: confirmed
- **Steps**: `npx tsx /mnt/project-files/audit/run-4/scripts/D/layout-vs-preview.mts` (the September line).
- **Expected**: Preview equals file (decisions-current: live tree preview).
- **Actual**: "3 Sept 2026" in the preview, "3 Sep 2026" in the file. Carried from D3-3.
- **Proof**: script output, September line.
- **Suspected file**: `src/renderer/src/features/settings/hooks/useFinalCutLayout.ts:17`, `src/renderer/src/shared/utils/fcpxml.ts` (`MONTHS`, `dayLabel`).

## Unverified (needs real Mac, Windows or network)
- Everything inside Final Cut: that each document imports, project format (size and rate) appears as set, the look lands on the clip, a 1.13 look imports. Premiere, Resolve and CapCut opening; "shown in folder" wording on Mac. Real YouTube downloads and sign-in.

## Not covered in run 4
D2-3 and D2-8 (History In editor flow), D2-5, D2-6, D2-7 in the app, D-15(d), per-item re-runs of run 1 D-1..D-16, Library choose against a moved or renamed library on the new page, Nova on a moved library, Layout row keyboard routes, a second campaign's Final Cut settings staying separate (run 3 passed it).

## Passed
- 1,368 timeline documents and 1,024 layout documents DTD valid, correct size, rate, timing and file URLs.
- Old-look and legacy-30 fixes (D3-1, D3-2 for "30"); old and garbage settings shapes; safe file names from hostile Event names; double Ctrl+Enter makes one clip; layout change mid-day applies to the next document.

## For Liam's Mac (Final Cut Pro, newest first by importance)
Use the `.fcpxml` files this app writes (Clip with Final Cut Pro ticked), a throwaway library, and a 25 fps source video.
1. **Timeline format.** Clip once with Timeline set to Vertical 9:16, Same as video, and From your look (look exported from a 1080x1920 25 fps project). After import, select each project and check Project Properties (Cmd+J): size and frame rate must match what the page says. Vertical must be 1080x1920 at 25 fps for a 25 fps video, not 30.
2. **Look with a new size.** Upload a look, then upload the same grade exported at another size: the app keeps the first size (D4-3). Check Cmd+J shows the size the page claimed, and delete and re-upload if you changed it.
3. **Older look** (uploaded before this version): the page now says "has no size saved ... Choose its Final Cut export again". Choose it again and re-check Cmd+J.
4. **Two long-named clips** (Event plus clip name over 80 characters): only one `.fcpxml` appears (D4-1). Confirm you see one project and not two.
5. **Layout A** (default): import 2 clips from the same video; the event should show one folder named for the video holding both projects, not "... projects" collections multiplying. A comma in the video title should give one folder, not two.
6. **Layouts B, C, D:** event per video, event per day (September day: file says "3 Sep 2026"), one flat event with no folders. No "Raw" keyword folder anywhere.
7. **Look on the project clip** (colour, scale, volume): present after import, with the Color Board and Channel EQ effects.
8. **In editor** on a clip of another campaign: lands in that campaign's library and event, and Final Cut does not ask to choose a library.
9. **Premiere Pro, Resolve, CapCut:** Clip opens the app and shows the saved clip in Finder.
