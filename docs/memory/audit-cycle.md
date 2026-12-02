---
name: audit-cycle
description: Liam's repeatable full functional audit (started 25 Nov 2026): where files live, how helpers are isolated, cycle rules
metadata:
  type: project
  modified: 2026-11-25T04:21:31.605Z
---

Liam's full functional audit cycle started 2026-11-25 in thread "Planning: Full functional audit", auditing `rebuild/canvas` (the version about to ship). Files: /mnt/project-files/audit/ (inventory.md, run-N/report.md, action-plan.md, briefs/, areas/, proof/, scripts/, HELPER-BRIEF.md). The repo's own audit/run-1 and run-2 are older (21 Nov, 4.x) history.

Cycle rules (Liam): audit changes no product code; fixes go to owning build threads via briefs, sent with no OK; after each re-audit report, the coordinator posts "Run another audit cycle?" (1 / 3 / 5 more runs, no stop option) and nothing runs without his tap.


**Targeted only (Liam, 25 Nov 14:38 SAST, card):** no more full 7-area cycles. After run 4, re-audit only the areas changed since the last run (usually 1-3 helpers), plus the skip rule. The coordinator's run card stays (1/3/5) but each run is targeted. Liam can run `npm run check` himself for free.

Setup gotchas:
- `npm ci` fails on youtube-dl-exec's postinstall (GitHub API rate limit); use `YOUTUBE_DL_SKIP_DOWNLOAD=true npm ci`.
- The packaged-shape app reads binaries from `node_modules/electron/dist/resources/bin`, not cwd, so parallel helpers in one checkout clobber each other's stub. Give each helper a git worktree with a hard-linked private `electron/dist` (`cp -al`) and symlinks for the rest of node_modules.

**How to apply:** reuse the same areas (A start/settings/campaigns, B core loop, C making clips/export, D editor handoff, E engine/data/security, F help/layout/a11y, G website) so runs compare. See [[renderer-rebuild-integration]].

History: runs 1-2 done 25 Nov (fix-status per run in /mnt/project-files/audit/run-N/). Liam: merge every green fix PR into rebuild/canvas; main only via Release. Don't audit while builds are in flight (Liam, 10:05 SAST).
Run 3 tests aaa7abc = v19.0.0 code (released 25 Nov 13:05 SAST). Run 3 approved: Liam tapped "1 more run" (25 Nov ~12:49 SAST). Starts once #156, #157 merge (d8f061d Start fresh fix is in #158). After run 3's report: card again; nothing beyond run 3 without a new tap.
Skip rule (Liam, 25 Nov 12:54, updated 13:33 SAST "3 to 5 reports"): minor/polish skipped after 3 fixed reports in a row, blockers/majors and Final Cut output after 5; each report lists what was skipped. Keep a per-item streak table (audit/streaks.md). Run 3 is at most the 2nd confirmation; run 4 makes the 3rd, so skipping starts with run 5. Streak table: /mnt/project-files/audit/streaks.md.
Run 3 closed 25 Nov ~14:00 SAST: run-3/report.md (0 blockers, 3 majors C3-3, D3-1, D3-2 all fixed in #166/#167; 14 minor, 15 polish). Open briefs to Start/Settings/Help (x3) and Preview and timeline. Awaiting Liam's next-cycle card.
Run 4 approved (Liam tapped "1 more run", 25 Nov 13:33 SAST). Starts once the open run 3 briefs (Start/Settings/Help x3, Preview and timeline) merge, because Liam said not to audit while builds run.
Run 4 closed 25 Nov ~14:45 SAST: run-4/report.md (0/1/12/7; A4-1 major confirmed, brief open with Start/Settings/Help; #171-#175 merged). Streak-3 minor/polish skipped from run 5. Card requested from coordinator.
**PAUSED (Liam, 25 Nov 15:22 SAST):** no more audit runs for now; real users and Liam will test v19 and give feedback. Don't post the run card or start run 5 until Liam asks. Run 4's fixes are all merged (#171-#175, #180).
