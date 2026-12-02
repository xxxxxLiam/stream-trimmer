# Full functional audit, run 4: report

Audited: `xxxxxLiam/stream-trimmer` `rebuild/canvas` at `f5365db` (v19.0.0 plus run 3 fixes #160–#170), 25 Nov 2026 about 11:30–14:40 SAST, plus the public site `xxxxxLiam/clipr` main. The audit changed no product code. Fixes: [action-plan.md](action-plan.md), [briefs/](briefs/), status [fix-status.md](fix-status.md). Streaks: [../streaks.md](../streaks.md).

Nothing here is verified against real YouTube (stub yt-dlp, real ffmpeg and deno). Final Cut, Premiere, Resolve and CapCut opening, installers and the live relay need a Mac/Windows or the network. Liam reports that v13.0.0 really downloaded and handed off to Final Cut (project, event, his own look) on his Mac; v19 has not had that check yet.

## How it ran
- Baseline: `npm run check` 1472 pass. Seven helpers ran in parallel, each in its own worktree with a private Electron copy and stub. `pkill` was forbidden this run.
- Each area re-ran run 3's findings and every streak item at 2, hunted regressions in `aaa7abc..f5365db` and ran 10+ user stories.
- The one major (A4-1) was re-run from scratch by a separate helper: **confirmed** ([verify/A.md](verify/A.md)).
- **Skip rule:** nothing skipped in run 4. Run 4 is the third report for the streak-2 items, so the minor and polish ones among them are skipped from run 5 (see streaks.md).

## Did run 3's fixes hold?
Mostly yes.
- **All three run 3 majors held:** C3-3 (failed cut's range kept), D3-1 (old looks' frame size). D3-2 is **partly** fixed: a stored "30" now follows the video, but a stored explicit 25/29.97 still wins (D4-2, fixed in #173).
- **Partly:** A3-5 (".con" slips through), A3-6 (one raw rgba left), D3-3 ("Sept" turned out to be the audit script's own formatter, withdrawn as D4-4), F3-4 (pill stuck after a failed download, F4-1), F3-5 (text-size search lands on timeline zoom, F4-3), V18-T-6 (bars still overlap at the 18 px minimum).
- **Regression:** A4-1 came from run 3's F3-1 fix (c04d1e5).
- Every streak-2 item that was re-run held. E-13 is now proven end to end (SIGKILL leaves yt-dlp, the next launch reaps it).

## New in run 4

| Area | Blocker | Major | Minor | Polish |
|---|--:|--:|--:|--:|
| A Start, settings, campaigns | 0 | 1 | 2 | 2 |
| B Core loop and timeline | 0 | 0 | 1 | 1 |
| C Making clips, Export, History | 0 | 0 | 2 | 3 |
| D Editor handoff (Final Cut) | 0 | 0 | 3 | 0 |
| E Engine, data, security | 0 | 0 | 2 | 0 |
| F Help, layout, a11y | 0 | 0 | 2 | 1 |
| G Website and README | 0 | 0 | 0 | 0 |
| **Total** | **0** | **1** | **12** | **7** |

Down from run 3 (0 / 3 / 14 / 15), run 2 (0 / 12 / 43 / 34) and run 1 (1 / 20 / 59 / 21). D4-4 was withdrawn (not counted).

## The one major
**A4-1, first run: Ctrl+Enter makes no clip while the first-use tip is showing, and the tip advances as if it had worked.** Tip 3 says "Clip saves it as its own file". The Tip card is `role="dialog"`, and F3-1 made Ctrl+Enter stay quiet while any dialog is open. Clicking Clip works. Verified independently; the code path is unchanged at 8f20b9f. Brief sent to Start, Settings and Help.

## Minor findings worth knowing
- **C4-1:** the free-space and folder checks before a clip never stopped it, so the whole clip downloaded before "folder full" showed. Fixed in #174.
- **E4-1:** quitting mid-clip lost the marked range. **E4-2:** Stop did nothing during the launch sign-in wait. Both fixed in #174.
- **D4-1:** a long Event name made different clips write the same .fcpxml name. Fixed in #171.
- **B4-1:** a new clip's name was invisible when its bar overlapped an earlier one, a regression from 40263a8. Fixed in #172.

## Status
6 briefs. 5 merged into `rebuild/canvas`: #171, #172, #173, #174, #175 (tip 8f20b9f, check 1492 pass). All six merged: the campaigns and first-run brief (A4-1..A4-5) in #180 (check 1525 pass).

## Not covered in run 4
Each area report lists its own. The main gaps are E-1, E-8, E-11 (no scripts), D2-3 and D2-6/D2-7 (old History-flow scripts), A-16 and A2-4/A2-8 (launch flakes), Undo after relaunch, dubbed jobs, and Nova on a moved library.

## Waiting on Liam
- Real use of v19: one download sent to Final Cut, checking the project, the event and his look. v13 is the known-good comparison.
- G3-2: a v19 screenshot for the site hero (clipr PR 11 is open).
- G2-6 and G-4: his calls on the website.
- D3-4: Premiere and Resolve Layout row, with Planning as feature work.

## Next
**Paused (Liam, 25 Nov 15:22 SAST):** no run 5 for now; real users and Liam test v19 first. When audits resume: Liam chose targeted re-checks only. Run 5 (on his tap) re-tests only the areas changed by the run 4 fixes (A, B, C, D, E and F code was touched; G was not), skipping the streak-3 minor and polish items.
