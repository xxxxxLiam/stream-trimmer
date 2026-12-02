# Full functional audit, run 3: report

Audited: `xxxxxLiam/stream-trimmer` `rebuild/canvas` at `aaa7abc` (= the v19.0.0 code: v18.0.0 plus #151–#158), 25 Nov 13:00–14:00 SAST, and the public site `xxxxxLiam/clipr` main `de917f4`. The audit changed no product code. Map: [../inventory.md](../inventory.md) §6. Fixes: [action-plan.md](action-plan.md), [briefs/](briefs/), status [fix-status.md](fix-status.md). Skip-rule streaks: [../streaks.md](../streaks.md).

Nothing here is verified against real YouTube (stub yt-dlp, real ffmpeg and deno). Final Cut, Premiere, Resolve and CapCut opening, installers and the live relay need a Mac/Windows or the network.

## How it ran
- Baseline: `npm run check` 1432 pass, 0 fail. Seven helpers in parallel, each in its own worktree with a private Electron copy and stub.
- Each area re-ran its run 2 findings and the run 1 items run 2 left partly fixed or still broken, hunted regressions in files changed since run 2, and audited the new features (Start fresh, clip length range, Final Cut timeline format, timeline tools and zoom, out-of-range import, report Sent page, update pill, window drag strip).
- Every major was re-run from scratch by a separate helper (`verify/C.md`, `verify/D.md`). Briefs went out per area as confirmed; all three majors are already fixed and merged.
- **Skip rule:** nothing skipped in run 3 (no item had 3 confirmations yet). See `../streaks.md`; skipping starts with run 4.
- Note: one helper ran `pkill -f electron` once early in the run, which may have closed another helper's app instance; affected launches were re-run in their own processes.

## Did run 2's fixes hold?
Yes, with no regressions found in any area.
- **All run 2 majors held:** B2-1, B2-2, C2-1, C2-2, C2-3, C2-4, D2-3, D2-4, V18-T-1, V18-T-2, V18-F-1 (Start fresh loop), A2-1 (pill, 360p footer and the row sentence).
- **Run 2 minors/polish:** fixed except D2-1 and D2-10 (partly), V18-T-6 and V18-T-9 (partly), B2-9 (still open, polish), V18-T-13 (as designed).
- **Run 1 leftovers now fixed:** A-11, B-4, B-5, C-8, E-3, E-9, E-10, E-12, F-5, F-10, F-13, F-16. Still partly: A-17 ("cookies rotated" has no message), F-6 (Ctrl B missing from the shortcut list), D-15(d).
- **Website:** every run 2 handoff item is live (Liam committed them); G2-6 is still Liam's call.

## New in run 3 (after re-check)

| Area | Blocker | Major | Minor | Polish |
|---|--:|--:|--:|--:|
| A Start, settings, campaigns, sign-in | 0 | 0 | 5 | 1 |
| B Core loop and timeline | 0 | 0 | 2 | 1 |
| C Making clips, Export, History | 0 | 1 | 2 | 2 |
| D Editor handoff (Final Cut) | 0 | 2 | 1 | 1 |
| E Engine, data, security | 0 | 0 | 2 | 1 |
| F Help, layout, a11y | 0 | 0 | 1 | 6 |
| G Website and README | 0 | 0 | 1 | 3 |
| **Total** | **0** | **3** | **14** | **15** |

Down from run 2 (0 / 12 / 43 / 34) and run 1 (1 / 20 / 59 / 21). E3-2 (crash screen not reached) was withdrawn: the first death does load `?crashed=1` and the page clears the flag itself; it is now pinned by a test (#165).

## The three majors (all confirmed, all fixed)
1. **C3-3 — a failed cut's range was lost after the next clip.** A failed Clip-button cut lived in one slot; the next clip cleared it and a second failure overwrote it (C3-2). Fixed in #167: the failed range is kept as a waiting moment.
2. **D3-1 — "From your look" wrote 1080x1920 for older looks.** Looks saved before the Timeline switch had no frame size; re-uploading was deduped silently. Fixed in #166.
3. **D3-2 — a stored legacy fps "30" overrode "Same as video".** 25 fps clips became 30 fps Final Cut projects with no way to change it. Fixed in #166.

## Other notable findings
- C3-1: an undecided sign-in check asked for 1080p and said "YouTube ended your sign-in" to someone never signed in (fixed in #167).
- F3-1: Ctrl+Enter in the Report note or Help search made a real clip behind the drawer.
- E3-1: the Start fresh dialog and shell `main` are mounted three times. E3-4: a crash on the Start screen comes back with no crash note.
- E3-3: `file:checkFolder` answered for any path and wrote probe files anywhere (fixed in #165).
- A3-3, A3-4: Settings and Start fresh dialogs don't take or trap focus. A3-5: Windows-reserved campaign names accepted.
- B3-1: O before I discards the In. B3-3: Ctrl+F does nothing unless the Transcript tab is open.
- D3-4: Premiere and Resolve have no Layout row, against decisions-current.md:63 (owner to check for a later decision).
- G3-3: the README contradicted itself on 1080p and sign-in (fixed in #160).

## Verified working (highlights, new in run 3)
Start fresh: backup then clear, one backup on double-press, no dialog after reload or relaunch, nothing cleared if the backup fails; clip length range per campaign; 1,368 timeline-format and 1,024 layout .fcpxml documents DTD-valid with correct sizes and rates; out point past the end clamps and cuts to the end; Clip-button + bank Make run in order with a probe-answering stub (V18-M-4 was a stub artefact); offline waits and resumes; Help report Sent and Saved states; update downloading pill; timeline tools, cursors, scrub and anchored zoom on 23 h and 100 h videos; site pages clean at 1440/375 with and without JS, download links match v18/v19 asset names.

## Not covered in run 3 (carry to run 4)
Quit and SIGKILL mid-download, free-space check and full-disk ENOSPC (area C scripts missing a helper); C2-11 and C2-12 import scripts (stale); D2-5, D2-8, D2-10(e); E2-2 (code only), E2-7, E-15; A2-8; several run 2 B and C scripts listed in `areas/B.md` and `areas/C.md`; the zoom 50–100 part of t2 (timed out). Plus the standing Mac/Windows/real-YouTube list and the "For Liam's Mac" checklist in `areas/D.md` (now led by Project Properties checks per Timeline choice).

## Fix progress at the time of writing
Merged into rebuild/canvas from run 3: #160 (README), #165 (engine), #166 (Final Cut majors), #167 (making clips). Open briefs: Start, Settings and Help (D3-3, D3-4, F3-1..F3-7, E3-1, E3-4, A3-1..A3-6), Preview and timeline (B3-1..B3-3 and run 2 leftovers). clipr What's new is PR 8 on clipr, waiting for Liam; the hero screenshot (G3-2) needs a v19 capture from Liam.
