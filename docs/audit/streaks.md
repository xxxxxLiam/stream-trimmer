# Fixed-streaks (skip rule)

Liam (25 Nov, updated 13:33 SAST: "skip testing the items that have been proven to be fixed for 3 to 5 reports in a row"). Applied as: a **minor or polish** item is skipped once it has been confirmed fixed in **3** reports in a row; a **blocker or major** item (and anything touching Final Cut output, Liam's priority) needs **5**. Each report lists what it skipped. A skipped item comes back if the code it lives in changes in a way its own test doesn't cover. A report counts once (run 2's v18 closing pass is part of the run 2 report). A "partly" or "not re-run" breaks nothing but does not add to the streak.

## After run 4 (current)

Counted conservatively: an item moves up only if a run 4 area report gives it its own "fixed" verdict. "Not re-run", "partly" or "not confirmed" keeps the previous streak. Per-item proof is in `run-4/areas/*.md`.

| Streak after run 4 | Items | Next |
|---|---|---|
| **3** | A-1..A-7, A-9, A-10, A-12, A-13; B-1, B-2, B-6..B-13; C-1, C-3, C-4, C-7, C-9..C-11, C-13..C-15; E-2, E-4..E-7, E-13, E-14; F-1, F-2, F-4, F-7..F-9, F-11, F-12, F-14; G-1..G-3, G-5..G-9; run 2 majors B2-1, B2-2, C2-1..C2-4 | **minor/polish: skipped from run 5.** Blockers, majors and Final Cut output keep being tested until 5 |
| **2** | Stayed at 2 because they were not re-run, only partly re-run or not confirmed in run 4: A-8, A-15, A-16, B-3, D-1, D-3..D-14, D-16, E-1, E-8, E-11, F-3, F-15, D2-3, D2-4. Moved up from 1 to 2: A-11, B-4, B-5, C-8/C2-5, E-3, E-9, E-10, E-12, F-5, F-10, F-13, F-16, run 2 minors/polish confirmed again in run 4, V18-T-1..T-5, T-7, T-8, T-10..T-12, V18-M-1..M-3, V18-F-1, V18-F-3, V18-F-4 | run 6 at the earliest |
| **1** (first confirmed in run 4) | A3-1..A3-4; B3-1..B3-3, V18-T-9, B2-9; C3-1..C3-5, C2-8, C2-11, C2-12; D3-1; E3-1, E3-3, E2-2, E2-7; F3 items other than F3-4 and F3-5; G3-3, G3-4 | run 7 at the earliest |
| **0** (partly, still open or new) | A3-5, A3-6, A-17, D3-2, D3-3, D-15(d), E-15, F3-4, F3-5, F-6, V18-T-6, G-4 (Liam's call), G3-2 (waits for Liam's screenshot), all run 4 findings (A4, B4, C4, D4, E4, F4) | — |

Since Liam chose targeted re-checks only (25 Nov 14:38 SAST), run 5 onwards re-tests only areas whose code changed since the last run. In a re-tested area, items below their skip count are still re-run.

## Before run 4 (history)
| Streak after run 3 | Items | Skip from |
|---|---|---|
| **2** (fixed in run 2 and run 3) | A-1..A-10, A-12, A-13, A-15, A-16 (run 3 re-ran the key ones: A-1 via A2-1/V18 checks); B-1..B-3, B-6..B-13; C-1, C-3, C-4, C-7, C-9..C-11, C-13..C-15; D-1, D-3..D-14, D-16; E-1, E-2, E-4..E-8, E-11, E-13, E-14; F-1..F-4, F-7..F-9, F-11, F-12, F-14, F-15; G-1..G-3, G-5..G-9; and run 2 majors B2-1, B2-2, C2-1..C2-4, D2-3, D2-4 (fixed in the v18 pass, confirmed in run 3) | run 4, if run 4 confirms them (third report) |
| **1** (first confirmed in run 3) | B-4, B-5, C-8/C2-5, E-3, E-9, E-10, E-12, F-5, F-10, F-13, F-16, A-11; run 2 minors/polish confirmed fixed in areas/*.md; V18-T-1..T-5, T-7, T-8, T-10..T-12, V18-M-1..M-3, V18-F-1 | run 5 |
| **0** (partly, still open or new) | A-17, D-15(d), F-6, G-4 (by Liam's call), D2-1, D2-10, V18-T-6, V18-T-9, B2-9, all run 3 findings (A3, B3, C3, D3, E3, F3, G3) | — |

Note: "fixed in run 2" items that run 3 helpers listed as "not re-run (fixed in run 2)" keep a streak of 1 and must be re-run in run 4 before they can be skipped. The area reports list which ones.
