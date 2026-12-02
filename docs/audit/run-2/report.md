# Full functional audit, run 2: report

Audited: `xxxxxLiam/stream-trimmer` `rebuild/canvas` at `150c05f` (areas A–G, 25 Nov morning), re-checked at `bf704a6` where noted, and a closing pass on **v18.0.0** (`fbc1499`, 25 Nov afternoon) covering every run 2 major plus today's new features. Public site `xxxxxLiam/clipr`. The audit changed no product code. Map: [../inventory.md](../inventory.md) (section 5 lists run 2 changes). Fixes: [action-plan.md](action-plan.md), [briefs/](briefs/), [v18/briefs/](v18/briefs/), live status [fix-status.md](fix-status.md).

Nothing here is verified against real YouTube (stub yt-dlp, real ffmpeg and deno), and Final Cut / Premiere / Resolve / CapCut opening is Mac/Windows only.

## How it ran
- Baseline at 150c05f: `npm run check` 1201 pass, 0 fail. Seven area helpers, each in its own worktree with a private Electron copy and stub, driving the real packaged-shape app.
- Every blocker and major was re-run from scratch by a separate helper (`verify/B.md`, `verify/C.md`, `verify/D.md`, `v18/verify-T.md`, `v18/verify-F.md`; A2-1 re-run in `v18/v18-majors.md`).
- Briefs went to owning build threads as each area was confirmed; R1 merged each fix after a full check on the merged tree. The audit paused 10:05–11:59 SAST on Liam's word while builds ran, then resumed on v18.0.0.

## Did run 1's fixes hold? (100 run 1 rows, checked in the running app)

| Area | Fixed | Partly | Still broken | Other |
|---|--:|--:|--:|---|
| A Start, settings, campaigns, sign-in | 14 | 2 (A-11, A-17) | 0 | A-14 by design |
| B Core loop | 12 | 1 (B-4) | 0 | |
| C Making clips, Export, History | 10 | 4 (C-2, C-5, C-6, C-12) | 1 (C-8) | |
| D Editor handoff | 14 | 1 (D-15) | 0 | |
| E Engine, data, security | 10 | 5 (E-3, E-9, E-10, E-12, E-15) | 0 | |
| F Help, layout, a11y | 11 | 4 (F-5, F-6, F-10, F-13) | 1 (F-16) | |
| G Website | 8 | 1 (G-4) | 0 | |
| **Total** | **79** | **18** | **2** | 1 |

The run 1 blocker A-1 (every clip at 360p) is **fixed**: signed out shows "at 360p" and the pill; a session gives `requested=1080`. On v18, C-8 and F-16 are now fixed too (C-8 via #123/#135, F-16 via #152 after v18). The partly-fixed items were briefed as run 2 work; most closed in #113–#123.

## New in run 2 (after re-check)

| Area | Blocker | Major | Minor | Polish |
|---|--:|--:|--:|--:|
| A | 0 | 1 | 4 | 3 |
| B | 0 | 2 | 5 | 3 |
| C | 0 | 4 | 8 | 2 |
| D | 0 | 2 | 7 | 1 |
| E | 0 | 0 | 4 | 4 |
| F | 0 | 0 | 4 | 4 |
| G | 0 | 0 | 2 | 5 |
| v18 timeline (T) | 0 | 2 | 6 | 5 |
| v18 features (F) | 0 | 1 | 2 | 4 |
| v18 majors pass (M) | 0 | 0 | 1 | 3 |
| **Total** | **0** | **12** | **43** | **34** |

V18-F-2 was re-checked down to minor (`v18/verify-F.md`). Overlaps counted once in the action plan: C2-5 = C-8; F2-2 with C2-1; E2-1 renderer half with C2-5; V18-F-6 = V18-M-1; V18-F-2 is A2-3's remaining half.

Severity changes on re-check: D2-1 major → minor (raise back if Liam's Mac shows a new collection per clip); C2-2 noted as close to blocker on bf704a6 (it shipped in v15.0.0, fixed in #119).

## Top risks found in run 2
1. **Lost work after a failed cut (C2-2, C2-3)** — in v15.0.0 a failed Clip-button cut lost the marked range; Retry cut nothing and Save for later banked an empty moment. Fixed (#119), confirmed on v18.
2. **Scrubbing and zooming on long videos (V18-T-1, V18-T-2)** — zoomed in, the view re-centred on the playhead so a drag landed minutes off; pinch zoom drifted away from the pointer. Both confirmed and fixed (#151) after v18.
3. **Undo and bank wiring (C2-1, C2-4)** — Add a moment ignored a marked range, no Ctrl B, Undo left a moment cut. Fixed (#123), confirmed on v18.
4. **Final Cut (D2-3, D2-4)** — In editor used the active campaign's settings; an unreadable old paste blocked look migration forever. Fixed (#115, #116), confirmed on v18.
5. **Sign-in after a rejected session (A2-1)** — pill and 360p footer now return (#130), but the row still blames YouTube with no Sign in. Partly fixed on v18; the row sentence is fixed in #155.
6. **Start fresh loops (V18-F-1)** — after Start fresh, the app's own reload shows the dialog again and a second press makes a second backup. Confirmed; briefed. Related minor V18-F-2: the daily count stalls when the clips folder already holds a same-named file.

## Run 2 majors on v18.0.0 (`v18/v18-majors.md`)
Fixed: B2-1, B2-2, C2-1, C2-2, C2-3, C2-4, D2-3, D2-4. Partly fixed on v18: A2-1 (row sentence; fixed after v18 in #155). The C2-9 race may have regressed with a slow stub (V18-M-4, briefed to reproduce first).

## Verified working (highlights, new in run 2)
Back after a failed open returns to the right video; 10-minute cap on joined clips; per-campaign Final Cut event/library/look; one clip name everywhere; failure sentences per cause (offline waits and resumes, 403, bot check, removed, disk full); Start fresh backup-then-clear and never on a fresh install; clip length range per campaign with plain "fits / over / under" text; Final Cut timeline format per kind written into the .fcpxml (vertical 1080x1920, source, look 1920x1080@29.97 with its effects); tool keys A/B/D/F/H/Z, cursors, vertical timeline scroll, Help shortcut list matching the keys; crash page on a second crash; settings `.bak` restore; site download links and copy.

## Unverified here
Real downloads, transcripts, dubs and 1080p once signed in; real yt-dlp wording for a rejected session; Final Cut / Premiere / Resolve / CapCut import (the "For Liam's Mac" checklist in `run-1/areas/D.md`, plus D2-1's smart-collection question); installers, signing and auto-update; the deployed report relay (Liam's Cloudflare Worker); native dialogs and drag-out; screen-reader speech.

## Fix progress at the time of writing
Merged into rebuild/canvas from run 2: #110, #111, #113, #114, #115, #116, #117, #118 (base fix), #119, #121, #122, #123, #130, #133, #135, #151, #152, #153, #155. v18.0.0 shipped all of these up to #145. Open briefs: Start, Settings and Help v18 (V18-F-1..F-7), and the tN timeline scripts still to be re-run against #153 (carry into run 3). Website run 2 fixes are handoff files for Liam to commit (`website-handoff/run2/`); G2-6 awaits Liam.
