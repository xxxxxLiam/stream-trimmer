# Area D: Editor handoff (Final Cut first), audit run 2

Helper D, branch `rebuild/canvas` at `150c05f`, worktree `/home/user/audit-wt/area-D`, stub root `/tmp/claude-0/audit/stub-D` (made fresh). No product code changed. Nothing here is verified against real YouTube or in a real Final Cut, Premiere, Resolve or CapCut.

## Scope covered

Inventory 3.D plus section 5's area D items:

1. **Final Cut layouts (new).** The Layout row in the campaign form, its four templates (A One Export event, B Event per video, C Event per day, D One event, no folders), the live tree preview, `importLayout` / `laidOutEvents` in `shared/utils/fcpxml.ts`, `fcpLastLayout`, the Event field showing only for A and D, and `layoutsFor()` (which layouts each editor honours).
2. **Real documents for every layout.** In the running app, with Final Cut as the destination: two campaigns (Acme with a library, Event "Acme exports" and a 1.13 look; Nova with a library, a blank Event and no look), two videos each, a single clip and a joined clip (two sections) per video, on two days (relaunch with the clock moved one day, History kept). That is 64 documents. For each one I checked DTD validity, one clip per document, the source video, and the event, keyword and folder structure against the spec and against the form's preview captured in the same run.
3. **Run 1 majors D-1, D-3, D-4, D-5 and D-6, re-proved with controls.** Also every other run 1 finding.
4. **The look upload, saved looks and migration**, including the real old per-campaign shape and a new partly-broken legacy shape.
5. **Editor IPC limits** (`editor:*`, `fcpLook:read`) called from the real renderer.
6. **In editor** (Export and History rows), "Make this clip" from Export, and a missing library.

## How I ran it

- The app was launched packaged-shape under xvfb (`audit/harness/app.cjs`), one instance at a time, seeded from `Workspace.json` + `Preview.json`, with `fakeYT.js` standing in for the player. I added a fourth tab, "Pricing AMA", to Nova.
- **Stub change (harness only, in `/tmp/claude-0/audit/stub-D`).** The stock stub writes the whole 30 s fixture for every section. The engine's new joined-length check then (correctly) fails every joined clip ("came out 60.04s … ranges total 16.00s"). My stub's yt-dlp now trims the fixture to the requested `--download-sections` length with the real ffmpeg, so single and joined clips have true lengths.
- Day 2 is a relaunch with an init script that moves the renderer's `Date` forward 24 h, and with the day-1 History (`clipper.downloads`) seeded back, the way a real relaunch keeps it.
- DTD: `xmllint --dtdvalid src/renderer/src/shared/utils/fixtures/fcpxml-1.10.dtd`, both as written and with `<fcpxml version>` set to 1.10. A 1.13 look writes `version="1.13"`, which only the 1.10 DTD's fixed version attribute rejects.
- Scripts, in `/mnt/project-files/audit/run-2/scripts/D/` (run from the worktree; `.cjs` under `xvfb-run -a --server-args="-screen 0 1440x900x24" node`, `.mts` with `npx tsx`, `.py` with `python3 -I`):
  - `s1-layouts.cjs` (`LAYOUT=… DAY=0|1`) and `check-docs.py`: the layout matrix.
  - `layout-vs-preview.mts`: the pure preview against document check.
  - `look-reader-and-layouts.mts`: 1,024 documents from 16 looks × 4 media × single/joined × ffprobe/ffmpeg × 4 layouts.
  - `s2-look-ui.cjs`, `s3-history-ipc.cjs`, `s3b-library-inEditor.cjs`, `s4-migration.cjs`, `s6-new-campaign.cjs`, `s7-layout-keys.cjs`, `s8-make-from-export.cjs` (`APP_IDS=1`), and `mklook.mts`.
  - Run 1 scripts re-run unchanged: `run-1/scripts/verify-D/v-units.mts` and `run-1/scripts/D/editor-discovery.mts`.
- Proof: `/mnt/project-files/audit/run-2/proof/D/`.

## Run 1 findings

| ID | Run 2 status | Evidence |
|---|---|---|
| D-1 Event ignored, no keyword per video | **fixed** | 64/64 documents: the event is the campaign's Event field ("Acme exports"), or "Export" when blank, for A. Each video's clip carries a keyword and keyword collection named after the video. The Event placeholder is "Export", per decisions-current. Control: the blank Nova Event gives "Export". (The comma is lost from the name; see D2-1.) `proof/D/layouts-check-export.txt` |
| D-3 Handoff failures silent | **fixed** (Linux; Mac wording unverified) | The Export panel shows "Editor handoff works on Mac and Windows only. The file is saved at …" with Show in folder and Send to another editor (`layout-export-after-cuts.png`). A missing library gives "There is no library at … so nothing was sent", and no document is written (`s3b-missing-library.png`, `s3b-library-in-editor.txt`). From History the answer still shows only in Export (D2-8). |
| D-4 Migration reads the wrong shape | **fixed** | Per-campaign shape: "My look" is created and Acme points at it. The project carries `scale="1.35 1.35"` and Color Board. Control: the flat shape gives "My look" for both campaigns. `s4-migration.txt` (a, b). A new stuck case is D2-4. |
| D-5 Clip filed under another video; every send re-sends | **fixed** | 64/64 documents hold exactly one asset, one clip and one project, and each one's source link and folder are its own video. Nothing from video A lands under video B, across campaigns and across days. `layouts-check-*.txt` (no "wrong/multiple source video" or "not one clip" problems) |
| D-6 Look with a connected clip or title breaks projects | **fixed** | `v-units.mts`: the connected and title looks are now VALID, and Color Board after the nested clip is kept. 1,024/1,024 documents are valid (`unit-1024-docs.txt`). |
| D-7 In editor never sends | **fixed** (sends now) | A deleted .fcpxml is rewritten from History › In editor (`s3b-library-in-editor.txt`). New problems on this path: D2-3, D2-6, D2-8. |
| D-8 Only the active campaign's Final Cut fields | **fixed** | Nova's form shows the Final Cut group and the Layout row while Acme is active (`s3-history-ipc.txt`). |
| D-9 New campaign takes the wrong look | **fixed** | In the app, after Acme picks Nova grade and then Acme grade, the new campaign Zeta gets `l-acme` (`s6-new-campaign.txt`). The old unit script still prints "WRONG" because the last look moved out of `createCampaign` into `fcpLastLookId`. |
| D-10 Same export stored twice | **fixed** | Uploading the same file twice keeps one "Acme grade" (`s2-look-ui.txt`; `v-units.mts`). |
| D-11 Premiere CC 2019 beats 2025 | **fixed** | `editor-discovery.mts`: 2025 is picked on Windows and Mac. |
| D-12 Editor IPC writes anywhere | **fixed** | Writes, copies, reveals, opens and pathExists outside the save roots are all refused with one sentence, and nothing lands outside. A `.fcpbundle` pathExists still answers anywhere, by design (read-only). `editor:probe` still reads any path (ffprobe metadata only; noted, not filed). `s3-history-ipc.txt` |
| D-13 Hover label doesn't name campaigns | **fixed** | `title="Used by Acme"` (`s2-look-ui.txt`). |
| D-14 Show Package Contents steps | **fixed** | The guide shows the brief's three steps. The file input `accept` is still `.fcpxml,.xml,.txt` (no `.rtf`), which is harmless because the picker takes .rtf. |
| D-15 Small look-row wording | **partly fixed** | (a) A cancelled pick now clears the red sentence. (b) A flipped clip reads "Scale 120%". (d) is still present: `lookNameFromFile("TextEdit copy.rtf")` gives "TextEdit copy.rtf". (c) UTF-16 is unchanged and harmless. |
| D-16 Premiere handed the .mp4 | **fixed** (unit; Mac/Windows unverified) | Premiere is opened empty and the clip is shown (`editor-discovery.mts`). |

**Totals: 14 fixed, 1 partly fixed (D-15), 0 still broken, 0 regressed** (D-2 was merged into D-1).

## User stories

1. **Morning quota, default layout A, two videos and two clients.** Liam clips 2 moments (one joined) from each of Acme's two videos, then switches to Nova and does the same. *Pass* for structure and validity: 8 documents a day, each with one clip and the right video, all DTD-valid, in the right library. *Fail* on the preview match (D2-1).
2. **Next day, same campaigns.** Relaunch, History kept, same clips. *Pass*: new names (" 3", " 4"), no overwrite, and layout C opens a new "26 Nov 2026" event.
3. **Layout B, event per video.** *Pass*: one event per video, named with the exact title (commas kept), and no Event field shown.
4. **Layout D, flat, Nova with a blank Event.** *Fail* (D2-2): the document says "Clips", while the preview says "Export".
5. **Picks "Event per day" for Acme, then adds a new client Zeta.** Zeta starts on per day with Acme's look (*pass*). Acme later switches to flat, and Zeta silently switches too (*fail*, D2-5).
6. **Upgrade from the old app with looks pasted per campaign.** *Pass* (D-4 fixed). The same upgrade where a second campaign had a refused paste left switched off, followed by uploading a new look: the form shows "Scale only", but every project goes out with no look (*fail*, D2-4).
7. **Reopen yesterday's Nova clip from History while working in Acme.** *Fail* (D2-3): it is sent into Acme's library, event and layout. The project is named "Q3 Town Q3 Town.mp4" (D2-6), and History shows no answer (D2-8).
8. **Bulk-imported moments, "Make this clip" in Export, two videos.** *Fail* (D2-7): the raw clip is named "B01 - Moment 1" in Final Cut, and the second video's B01 document overwrites the first.
9. **Library moved or renamed on disk.** *Pass*: a plain sentence, nothing written, and the clip is kept.
10. **Look upload errors, one after another, then cancel.** *Pass*: each one gets its own sentence and no dialog, and cancelling clears the sentence.
11. **Keyboard only, Layout row.** Tab reaches it and Enter opens it (*pass*). Arrows do not move into the list, and Escape closes the whole drawer (D2-10, polish).
12. **A compromised page tries the editor IPC.** *Pass* (D-12 fixed).
13. **1,024 generated documents** (16 looks including 1.10 to 1.13, connected clip and title; 4 media types with unicode, emoji, `#`, `%`, `?` and `&` in paths; 23.976 to 60 fps; mono, stereo and no audio; ffprobe and ffmpeg-only; the four layouts; a 23:59:59 cut). *Pass*: all valid, and timing and src are correct.

