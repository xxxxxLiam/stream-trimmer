# Run 2 action plan

Every confirmed run 2 problem with its fix, majors first, grouped by root cause. Steps, proof and root-cause lines are in `areas/<X>.md`, `verify/<X>.md` and `v18/*.md`; the fix text in each brief is authoritative. Status: [fix-status.md](fix-status.md).

## Blockers
None.

## Major
| Root cause | IDs | Fix | Brief | Status |
|---|---|---|---|---|
| Clip-button cut never recorded its attempt | C2-2, C2-3 | Record segments/name/campaign before the cut; Retry and Save for later use it | briefs/renderer-export-history-making.md §1 | merged #119, holds on v18 |
| Add a moment reads committed sections only; no Ctrl B | C2-1 (+F2-2, C2-10) | Bank the marked range with a name; Ctrl B handler | making §2 | merged #123, holds |
| Undo looks up the clip name, not the bank id | C2-4 | Group and undo under the moment's id | making §2 | merged #123, holds |
| Back picks the last tab, failed opens leave tabs | B2-1 | Back to the previous video; drop failed tabs | briefs/renderer-left-panels.md | merged #111, holds |
| 10-min cap checks one range, not the joined total | B2-2 | Check the joined length before Clip | briefs/renderer-preview-timeline.md | merged #110, holds |
| In editor uses the active campaign | D2-3 | Use the clip's own campaign | briefs/renderer-export-history-finalcut.md | merged #115, holds |
| Bad old paste blocks look migration | D2-4 | Skip unreadable entries; mark migrated | briefs/renderer-start-settings-help-finalcut.md | merged #116, holds |
| Sign-in signal lived in two bundles | A2-1 | One shared signal (#130); row shows session-expired sentence with Sign in | engine-downloads-folder.md; v18/briefs/renderer-export-history-v18.md §1 | engine merged #130; row sentence merged #155 |
| Zoom window centred on the playhead when focus is null | V18-T-1 | Set focus on every zoom route; freeze the axis during a drag | v18/briefs/renderer-preview-timeline-v18.md | merged #151 |
| Zoom centres on the pointer time instead of anchoring | V18-T-2 | Keep the time under the pointer at every step | same | merged #151 |
| `startFreshPending` not cleared in-session | V18-F-1 (confirmed) | Clear after an answer; no second backup | v18/briefs/renderer-start-settings-v18.md | open |

## Minor and polish (by owner)
- **Preview and timeline:** B2-3, B2-6..B2-10 (#110); V18-T-3..T-12 (#153; re-run tN scripts in run 3).
- **Left panels:** B2-4, B2-5 (#111).
- **Export and History:** C2-5/C-8 + E2-1 renderer, C2-6, C2-8, C2-9, C2-11, C2-12, C2-14 (#123); D2-1, D2-2, D2-6..D2-9 (#115); new codes (#135); V18-M-1, M-2, M-3 merged #155; V18-M-4 judged a stub artefact (carry to run 3).
- **Start, Settings and Help:** F2-1, F2-3, F2-4, F2-5, F2-8, F-5, F-6, F-16 (#114, #152); D2-5, D2-10, D-15 (#116; D2-10(d) not done); A2-2..A2-5, A2-7, A2-8 (#133 and earlier; all hold on v18 except A2-3 → V18-F-2); V18-F-2 (count stalls after a same-named file on disk; minor after re-check), V18-F-3, F-4, F-5, F-7 open.
- **Shell and panels:** F2-6/F-10, F2-7/F-13 (#113).
- **Engine: Updates and sign-in:** E2-1 engine, E2-2..E2-8, E-12 (#122); A2-6 (#130). E-15 remainder not done (reason in #122).
- **Engine: Transcript, names, dubs, handoff:** C2-7, C2-13 (#117); timeline kind "look" (merged cb290e5).
- **Website:** G2-1..G2-5, G2-7 as handoff files (`website-handoff/run2/`) for Liam to commit.

## Needs Liam (not a code fix)
- **G2-6:** gradient surfaces on the site vs CLAUDE.md's flat rule; logged as a site-only exception. Keep or flatten?
- **Mac checks:** Final Cut import with each layout and a look (run 1 "For Liam's Mac" list), plus whether layout A makes a new smart collection per clip (D2-1 would go back to major).
- **Report relay:** the Worker is built (#94) but not deployed; Send report keeps reports until Liam deploys it (docs/plans/relay-setup-steps.md).
- **Keyboard:** B is Scissors and also "B banks" on the Keyboard board; Design left it for Liam when the review flow is designed.

## Carry into run 3
Re-run `v18/scripts/v18-timeline/tN` against #153; re-run V18-M-4 with a stub that answers browser probes; the run 2 "not covered" items (junk paste then relaunch, kill mid-clip, Open on a missing folder, Languages with a real dub).
