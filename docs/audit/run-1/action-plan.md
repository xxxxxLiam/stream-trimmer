# Run 1 action plan

Every confirmed problem with its fix, blockers first, grouped by root cause. Steps, proof and root-cause lines are in `areas/<X>.md` and `verify/<X>.md`; the fix text in each brief is authoritative. Status: [fix-status.md](fix-status.md).

## Blocker
| Root cause | IDs | Fix | Brief |
|---|---|---|---|
| Sign-in route never runs; quality stored per campaign | A-1 | Run the browser sweep at launch, drive the "Sign in for 1080p" pill and the 360p toast from it; no stored campaign quality; engine caps signed-in "best" at 1080 | renderer-start-settings-help-3.md §1, engine-updates-signin.md addendum 2 |

## Major
| Root cause | IDs | Fix | Brief |
|---|---|---|---|
| Final Cut document built per campaign batch, Event not read | D-1, D-5 | Event = campaign's Event (or name), keyword collection per source video, one clip per document | renderer-export-history.md, renderer-start-settings-help-2.md |
| Handoff result never shown | D-3 (+D-7, D-16) | Plain reason on the Export row with Show in folder and Send to another editor | renderer-export-history.md, engine-handoff.md |
| Look migration reads the wrong shape | D-4 | Read per-campaign `lookXml`; mark migrated only after success | renderer-start-settings-help-2.md |
| Look parser is string-based | D-6 (+D-15) | Real XML walk; keep the clip's own filters; DTD-valid for 1.10–1.13 | engine-handoff.md |
| Campaign model is the pre-rebuild one | A-2, A-3, A-4, A-5 | Campaign form A everywhere: Clips a day, Extra seconds, own folder inside the Clips folder, languages, Final Cut fields | renderer-start-settings-help-3.md §2 |
| Delete confirm never disarms | A-7 | Disarm on leave/timeout; announce the armed state | renderer-start-settings-help-3.md §2 |
| Clip name not the file name | C-1 (+C-13, C-15, C-2) | Name = file = row = project; rename on the lane; naming rule on import | renderer-export-history-2.md, renderer-preview-timeline-2.md, engine-handoff.md addendum |
| Dub copies are separate entries | C-5 (+C-12, C-14) | One entry per clip with its language copies; Undo all of it, moment back to Waiting, count down | renderer-export-history-2.md |
| Paste router uses the old reader | C-4 | Route the "Copy format" sheet to Import; paste box in the drawer | renderer-export-history-2.md |
| Drag measured on a folding axis | B-3 | Freeze the axis during the drag; fold after pointer-up | renderer-preview-timeline.md |
| Raw engine errors reach the screen | B-4 (+B-7, E-8, E-9, C-6, C-8) | Plain sentences and codes from the engine; Try again; Change folder; no redownload on a folder error | engine-updates-signin.md, renderer-start-settings-help.md, renderer-export-history-2.md |
| Tool status cached forever | E-1 | Re-probe broken results; Try again re-asks | engine-updates-signin.md, renderer-start-settings-help.md |
| Crash handling incomplete | E-2 | Crash screen with Copy details and Send report; reload on renderer death; relay URL as a build setting | renderer-start-settings-help.md, engine-updates-signin.md |
| Settings read without validation | E-3, E-4 (+E-7) | Atomic write, `.bak` restore with a notice; per-key validation on read; key allow-list | engine-updates-signin.md, renderer-start-settings-help.md |
| Tip card listens on the window; one shell per open video | F-2 (+F-1, F-3) | Mount the top bar and tips once; keys only when focus is in the card | renderer-shell-panels.md §1, renderer-start-settings-help-4.md |
| Site images from the old design | G-1 (+G-5, G-7) | New captures, current editor list | website.md (done) |

## Minor and polish (by owner)
- **Preview and timeline:** B-1, B-2, B-8, B-10, B-12 (part 1); C-10, C-11 (part 2); A-12/NEW-F1, F-15 (part 3).
- **Left panels:** B-5, B-6, B-9, B-11, B-13.
- **Start, Settings and Help:** A-5, A-9, A-10, A-13, A-14, A-15, A-16 (part 3); D-8, D-9, D-10, D-13, D-14, D-15 (part 2); F-1, F-3..F-6, F-9, F-12, F-16 (part 4).
- **Export and History:** D-7 (part 1); C-3, C-6, C-7, C-8, A-8/C-9, C-12..C-15 (part 2); F-14 (part 3).
- **Shell and panels:** A-6, F-7, F-8, F-10, F-11, F-13.
- **Engine: Updates and sign-in:** E-5..E-15, A-11.
- **Engine: Transcript, names, dubs, handoff:** C-2, D-11, D-12, D-16.
- **Website:** G-2..G-9 (done).

## Needs Liam (not a code fix)
- **Crash-report relay:** decided (a small service Liam owns, holding the GitHub token, filing into private stream-trimmer), but not built or hosted; until then Send report keeps reports and never sends. The app side now reads `VITE_REPORT_RELAY_URL` at build time. Planning should brief the relay with a hosting choice before release.
- **Mac checks:** the "For Liam's Mac" checklist in `areas/D.md` (Final Cut import with and without a look, library/event, Premiere/Resolve/CapCut open).
