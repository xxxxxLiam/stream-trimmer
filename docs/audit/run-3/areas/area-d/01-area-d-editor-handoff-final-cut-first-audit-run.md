# Area D: Editor handoff (Final Cut first), audit run 3

Helper D, `rebuild/canvas` at `aaa7abc`, worktree `/home/user/audit-wt/area3-D`, stub `/tmp/claude-0/audit/stub3-D` (the run 2 stub whose yt-dlp trims each section with real ffmpeg). No product code changed. Nothing here is verified in a real Final Cut, Premiere, Resolve or CapCut, or against real YouTube. About 75 minutes were spent; what was not reached is marked "not covered in run 3".

## Scope covered
- Final Cut: FCPXML for every layout, the look reader (now reading the look's frame size and rate), the new Final Cut sub-page (#137: editor button, Library, Event, Layout, Your look, Timeline switch), timeline format per kind (vertical, same as video, from your look, older custom), In editor from History and Export, Make this clip.
- Premiere, Resolve, CapCut: Clip with each as the destination, what the user is told, the settings page each has.
- Run 2 findings D2-1 to D2-10 and the run 1 leftover D-15, re-checked.

## How I ran it
- Real packaged-shape app under xvfb, one instance at a time, real ffmpeg, one cut per Ctrl+Enter, then the written `.fcpxml` parsed and run through `xmllint --dtdvalid` with the bundled 1.10 DTD (version attribute set to 1.10 for 1.11 to 1.13 looks, as run 1 and 2 did).
- Scripts in `/mnt/project-files/audit/run-3/scripts/D/`: `timeline-matrix.mts` (1,368 documents), `look-reader-and-layouts.mts` (1,024 documents, run 2's script re-run), `e1-fcp-page.cjs`, `e2-upload-second.cjs`, `e3-old-look-no-format.cjs`, `e4-migration-and-oldshapes.cjs`, `e5-other-editors.cjs`, plus run 2's `v-d23-*`, `v-d24-*`, `v-d27-*`, `layout-vs-preview.mts`. Run each from the worktree with `PATH=/tmp/claude-0/realbin:$PATH`, the `.cjs` ones under `xvfb-run -a --server-args="-screen 0 1440x900x24" node`, the `.mts` ones with `npx tsx`. Run 2's `v-d21` and `s*` app scripts drive the old campaign form (it moved to a sub-page in #137), so they time out on the new UI. Their cases are covered by the new scripts or marked not re-run below.
- Caution for anyone re-using run 2's `verify-D` scripts: they `require` the run 2 `vlib.cjs`, which points at the old worktree. I repointed the copies in `run-3/scripts/D/`.
- Proof: `/mnt/project-files/audit/run-3/proof/D/`.

## Run 2 findings (re-run)

| ID | Verdict | Proof (one line) |
|---|---|---|
| D2-1 Layouts A/C preview vs file | **partly fixed** | `layout-vs-preview.mts`: the "projects" folder is gone; the smart collection now has the keyword collection's name. B, D and flat/export events match. Still different: the file's folder is "Podcast #214 the long talk" (comma dropped on purpose), the preview shows the comma. See D3-3. |
| D2-2 Layout D blank Event says "Clips" | **fixed** | `layout-vs-preview.mts`: layout flat, blank Event, document event "Export" = preview. |
| D2-3 In editor uses the active campaign | **fixed** | `v-d23-history-in-editor.cjs`: Nova clip with Acme active writes `Nova/Nova event Q3 Town.fcpxml` with Nova Library. `v-d23-plan-in-editor.test.mts` passes. |
| D2-4 Unreadable old paste blocks the look move | **fixed** | `e4`: half paste and no-look paste both give `fcpLookMigrated=true` and the look stays on Acme. `v-d24-migrate.test.mts` 2/2 pass. |
| D2-5 Campaign with no own settings follows another's layout | **not re-run in app** | Code path changed in d7b82e3 (default layout until chosen); Nova opened with defaults in e1 and e4. Not exercised as a two-campaign switch. |
| D2-6 "Podcast Long - Podcast Long.mp4" name doubling | **fixed** | v-d23 document: project "Q3 Town", clip "Q3 Town". |
| D2-7 Make this clip names the clip after the bank id, overwrites | **fixed** | `v-d27-make-from-export.cjs`: two files "Export Honest Version.fcpxml" and "Export Moment 1.fcpxml", clip and project named after the moment. |
| D2-8 History In editor gives no answer | **not re-run in app** | Not covered in run 3 (needs the History panel flow on the new build). |
| D2-9 Same name later overwrites | **fixed** | e1/e3: five cuts of the same clip name wrote "…", " 2", " 3", " 4", " 5", none overwritten. |
| D2-10 Preview details | **partly fixed** | (a) example names are now plain: fixed. (c) September: preview "3 Sept 2026", file "3 Sep 2026" still differs (`layout-vs-preview.mts`). (e) arrow keys in the Layout list: not re-run. |

## Run 1 leftovers
| ID | Verdict |
|---|---|
| D-15 small look-row wording | (d) the look name for "TextEdit copy.rtf" was not re-checked; the .rtf look itself read fine (1.11, all six items found). Other run 1 items marked fixed in run 2: not re-run except through the 1,024-document run below, which is all valid. |

## User stories
1. **Morning cut, vertical default, Final Cut.** Set Acme to Final Cut, open the Final Cut page, cut one clip (25 fps source). Pass: 1080x1920 at 1/25s, DTD valid.
2. **Upload a look with a 1080x1920 25p timeline.** Choose file on the page. Pass: look saved with its size, Timeline switches to From your look by itself, page says "1080 x 1920 · 25p, from Look 1080x1920 25fps.", the cut is 1080x1920 at 1/25s.
3. **Same as video.** Pass for a fresh install: 640x360 at the video's 25 fps. **Fail** for an install that stored the old default rate: D3-2.
4. **Disabled "From your look" with no look.** Pass: aria-disabled, click does nothing, stored settings unchanged, Space on Vertical selects Vertical.
5. **A look saved before this version, then "From your look".** **Fail**: D3-1.
6. **Re-export the same grade at 4K 23.976 and upload it.** **Fail**: D3-1 (nothing changes, no message).
7. **Delete the look, upload again.** Pass: look gets its size, cut is 3840x2160 at 1001/24000s.
8. **Old and broken settings.** Half paste, no-look paste, old custom 1280x720 at 24, garbage kind/width/layout, numeric fps. Pass: no crash, custom shown as "1280 × 720 at 24 fps, set in an older version" with nothing ticked, garbage falls back to vertical.
9. **Nova stays separate from Acme.** Pass: Nova's page shows Vertical and "Upload a look to use its timeline instead." while Acme is on From your look.
10. **In editor on another campaign's clip; Make this clip from two videos with the same bank id.** Pass (D2-3, D2-7 fixed).
11. **Premiere, Resolve and CapCut as destination, on Linux.** Pass to the platform boundary: clip is saved and the sentence says the handoff works on Mac and Windows only, with Show in folder and Send to another editor. Premiere and Resolve show a settings page that says what Clip does; CapCut has no page.
12. **Timeline format matrix.** 1,368 documents: kinds vertical, source, look, custom x stored rates source, 30, 25, 29.97, 60, 23.976, garbage, 0, -5, 1/0 x four videos (25, 29.97, 60, 23.976 vertical with no audio, unicode, emoji, `#`, `%` in paths) x 17 look formats (including missing, zero, 1/0, 1s and 20000x20000). Pass: every document valid, size and rate as specified, look rate overrides a stored rate, unusable look format falls back to vertical.
13. **1,024 documents** (16 looks x media x single/joined x probe/ffmpeg-only x 4 layouts). Pass: 0 problems, all DTD valid.

## Findings

### D3-1  A look saved before the Timeline switch has no frame size: "From your look" silently makes a vertical project, the page says it uses the look's size, and re-uploading the same export does nothing
- **Severity**: major
- **Status**: confirmed
- **Steps**: 1. Seed `clipper.fcpLooks` with a look stored the old way (no `format` field) that Acme points at (any install that uploaded a look before cb290e5 has this). 2. Final Cut as destination. Settings, Campaigns, Edit Acme, Final Cut Pro settings. 3. Choose From your look. 4. Clip a video. 5. Choose a new file with the same grade exported at 3840x2160 23.976 (Your look, Upload a new look…). 6. Clip again.
- **Expected**: "From your look" makes the look's size and rate (cb290e5: "make projects in it"). If the look has no size, the page should say so, and uploading the export again should give the look its size.
- **Actual**: Step 3 line reads "The size and frame rate of Acme grade." Step 4 writes 1080x1920 at 1/30s (vertical). Step 5 adds nothing: the saved looks list stays `[["Acme grade", null]]` with no sentence, because `sameLook` ignores the format and returns the existing entry. Step 6 is again 1080x1920. The only way out is No look, Delete, then upload again, after which the cut is 3840x2160 at 1001/24000s (proved in the same run). Nothing on screen points to that route.
- **Proof**: `proof/D/e3-old-look-no-format.txt`, `proof/D/01-old-look-from-look.png`, script `scripts/D/e3-old-look-no-format.cjs`.
- **Suspected file**: `src/renderer/src/shared/utils/fcpLooks.ts:87` (`sameLook` compares version, clip and effects, not format), `:97-98`; `src/renderer/src/features/settings/components/FinalCutTimeline.tsx` (`timelineLine`, the look branch with `lookFormat` null); `src/renderer/src/shared/utils/fcpxml.ts` `resolveTimeline` (falls back to vertical with no look format).

### D3-2  Installs that stored the old default frame rate "30" keep a 30 fps timeline, and the new page says the opposite and has no control to change it
- **Severity**: major
- **Status**: confirmed
- **Steps**: 1. Seed `clipper.editorHandoff` for Acme with `timelineFormat: {kind:"vertical", width:1080, height:1920, fps:"30"}` (what the old default wrote once any Final Cut setting was saved). 2. Open the Final Cut page: the line reads "1080 × 1920. Frame rate follows the video." 3. Choose Same as video: the line reads "The video's own size and frame rate." 4. Clip a 25 fps video.
- **Expected**: Cb290e5 and the page text: the frame rate follows the video unless the look says otherwise.
- **Actual**: The project is 640x360 at 1/30s (Same as video) and 1080x1920 at 1/30s (vertical): the 25 fps clip is converted to 30. `normalizeTimeline` keeps any stored rate, and `FinalCutTimeline` only sets the kind, never the rate. The legacy Frame rate select lives in `EditorHandoff.tsx`, which no screen mounts any more, so there is no way to reset it. The same happens with a numeric stored 25 (a 29.97 video would be converted to 25).
- **Proof**: `proof/D/e3-old-look-no-format.txt` (lines "A page" and "C2"); matrix confirms a stored rate wins over the video for vertical and source kinds: `proof/D/timeline-matrix-rows.txt`.
- **Suspected file**: `src/renderer/src/shared/utils/fcpxml.ts:150-155` (`normalizeTimeline`), `:650-657` (`resolveTimeline`); `src/renderer/src/features/settings/components/SettingsDrawer.tsx:99` (`onPick` keeps `fps`).

### D3-3  Preview and file still differ in two small ways (comma in the folder name, "Sept")
- **Severity**: polish
- **Status**: confirmed
- **Steps**: 1. `npx tsx scripts/D/layout-vs-preview.mts` from the worktree.
- **Expected**: The Layout preview shows what Final Cut will show (decisions-current: "a live tree preview").
- **Actual**: Layouts One Export event and Event per day: the file's keyword collection and smart collection are "Podcast #214 the long talk" (comma dropped on purpose, a keyword is comma-separated), the preview shows "Podcast #214, the long talk". For a September day the per-day event is "3 Sep 2026" in the file and "3 Sept 2026" in the preview.
- **Proof**: `proof/D/layouts-1024.txt` (valid documents), run `layout-vs-preview.mts` for the two differences.
- **Suspected file**: `src/renderer/src/features/settings/hooks/useFinalCutLayout.ts:17` (Intl en-GB gives "Sept"), `src/renderer/src/shared/utils/fcpxml.ts:708-713` (`MONTHS`, `dayLabel`).

### D3-4  Premiere and Resolve have no Layout row, although the spec says they get the same layouts as bins
- **Severity**: minor
- **Status**: confirmed
- **Steps**: 1. Clip menu, choose Premiere Pro. 2. Settings, Campaigns, Edit Acme, Premiere Pro settings.
- **Expected**: `decisions-current.md:63`: "Resolve/Premiere get the same as bins".
- **Actual**: The page says "Nothing to set for Premiere Pro yet. Clip saves the clip and opens it in Premiere Pro." The code says this is deliberate until import files exist (no bins are written). Nothing is lost; Clip saves the file and opens the editor, and on Linux says plainly that the handoff works on Mac and Windows only.
- **Proof**: `proof/D/` none needed beyond the sentence above; script `scripts/D/e5-other-editors.cjs`.
- **Suspected file**: `src/renderer/src/shared/utils/editorLayouts.ts:14-19`.

## Unverified (needs real Mac, Windows or network)
- Everything inside Final Cut: that each document imports, that the Timeline sizes and rates (including 25 fps, 23.976 and 3840x2160 looks) appear as the project's format, the look landing on the clip, and that a look in a 1.13 file imports at all.
- A 20000x20000 or 8x8 look frame size is written as is; whether Final Cut accepts it is unknown (unlikely in real use).
- Premiere, Resolve and CapCut opening, and the "shown in folder" fallback wording on Mac.
- Real YouTube downloads, and sign-in.

## Not covered in run 3
- D2-5, D2-8 and D2-10(e) in the app; run 1 D-15(d) wording; the run 2 s0 to s8 app scripts on the new UI.
- The Library choose button against a moved or renamed library on the new page (run 2 passed it on the old form).
- Layout row keyboard routes on the new page.

