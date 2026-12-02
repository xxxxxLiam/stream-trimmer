# verify-v18-F: V18-F-1 and V18-F-2 re-run from scratch on v18.0.0 (fbc1499)

Worktree `/home/user/audit-wt/verify-v18-F`. No product code changed. Scripts `run-2/v18/scripts/verify-v18-F/{f1,f2}.cjs` (own), proof `run-2/v18/proof/verify-v18-F/`. Stub yt-dlp, real ffmpeg; not verified against real YouTube.

| ID | Verdict | Final severity | Root cause |
|---|---|---|---|
| V18-F-1 | CONFIRMED | major | `settingsStore.ts:216-220` sets `startFreshPending` at load; nothing clears it after an answer (`startFresh.ts` answerStartFresh, `settingsStore.ts:314` getter). `useStartFreshController.ts` "fresh" does `window.location.reload()`, the reload asks `startFresh:pending` again and gets true. |
| V18-F-2 | PARTLY. Not reproduced in a clean folder; reproduced when the clips folder already holds a file named like the video title. | major as reported becomes minor/major-edge: see below | Name dedupe uses saved labels, `App.tsx:403` (`taken = downloads.map(label)`) then `clipNameFor` (`cutNaming.ts`), and the count is distinct clipId, `campaigns.ts:411-415`. |

## V18-F-1 detail
Own script f1.cjs: fresh HOME with XDG documents dir, seeded campaign, `CLIPR_SKIP_START_FRESH` set empty (overrides the harness default), no recorded answer.
- Start fresh: round 1 dialog, no backup. After the app's own reload: dialog again, backup "2026-11-25", answer "fresh", campaigns 0. Press again: reload, dialog again, second backup "2026-11-25 2". Loops (f1-output.txt).
- Keep: dialog closes, answer "keep"; any window reload in the same session shows it again (3 rounds, f1-output.txt).
- Screens: f1-01-fresh-r1.png, f1-02-fresh-end.png, f1-01-keep-r1.png, f1-02-keep-end.png. Relaunch is fine because the answer is stored (the store only sets the flag when no answer exists).
- Severity: major. Every updater sees the dialog twice on the happy path and the Start fresh button makes extra backups. Keep exits the loop, so no data is lost, and it is a one-line fix (clear the flag when an answer is stored).

## V18-F-2 detail
Own script f2.cjs: quota 2, three Clip-button clips with different ranges (5-20, 30-45, 60-80) on one video, fakeYT player, header read after each.
- Clean clips folder (modes title, noclipsdir, and with the reporter's own stub-A and title "Stub video"): clipIds "Podcast Long", "Podcast Long 2", "Podcast Long 3" (or "Stub Video", "... 2", "... 3"). Header reads "1 of 2 today" then "Done for today" after the second clip and stays. NOT reproduced (f2-output-title.txt, f2-output-noclipsdir.txt, f2-output-stubA.txt).
- Why the reporter saw it: their folder `clips-A2/Acme` already held "Stub Video.mp4" ... "Stub Video 33.mp4" from earlier runs. I re-ran their a23 script in my worktree and dumped the downloads: labels "Stub Video 34.mp4", "Stub Video 33.mp4", clipId "Stub Video" for both (reporter-a23-rerun-dump.txt). The file on disk is renamed to avoid a clash, so the label is "Stub Video 34" and the next clip's `taken` list does not contain "Stub Video", so it is named "Stub Video" again.
- Proven mechanism, f2-output-precollide.txt: pre-seed the folder with "Podcast Long.mp4" only, then three clips: usedRanges clipId "Podcast Long" three times, files "Podcast Long 2/3/4.mp4", header stays "1 of 2 today", never "Done for today", "Done for today" absent from the body.
- Real naming: `clipNameFor` takes the lane's typed or suggested name first, else two words from the title. Real clean-folder naming dedupes correctly (as the stub runs show), so the reporter's "Clip-button clips carry the video title as clipId so three always read 1 of 2" is NOT the general case. It does hit a real person whose folder already has a file with the name the clip would get, for example the same video clipped on an earlier day, or two videos with the same title words. I cannot tell what the real engine suggests per range (stub has no suggestion), but the on-disk-clash path is independent of that.
- Severity: major as stated is too high; I rate it minor/major-edge: wrong count, only when a same-named file exists, and the clip itself is fine. Suggested fix: build `taken` from the requested names (download `clipId` values plus labels), or count used ranges per cut (group by `at` plus videoId) instead of distinct clipId.
