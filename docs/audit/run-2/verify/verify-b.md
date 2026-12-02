# Verify area B (run 2): majors re-run from scratch, two minors spot-checked

Worktree `/home/user/audit-wt/area-B` at 150c05f. Its `node_modules/electron/dist/resources/bin` is a symlink to `/tmp/claude-0/audit/stub-B/resources/bin` (checked). Real ffmpeg, fake yt-dlp, `fakeYT.js`, one app at a time under xvfb. I wrote my own launch helper and scripts (`vb-lib.cjs`) and chose different inputs from helper B: a different open video, different section lengths, and a unit test. No product code changed.

Scripts: `/mnt/project-files/audit/run-2/scripts/verify-B/`. Proof: `/mnt/project-files/audit/run-2/proof/verify-B/`. Run them from the worktree with `PATH=/tmp/claude-0/realbin:$PATH xvfb-run -a --server-args="-screen 0 1440x900x24" node <script>`.

"Changed at tip" means `git diff 150c05f FETCH_HEAD` after `git fetch origin rebuild/canvas`. FETCH_HEAD is `de755ce`.

| ID | Verdict | Final severity | Root cause (150c05f) | Changed at tip (de755ce)? |
|---|---|---|---|---|
| B2-1 Back after a failed open goes to the wrong video, can switch campaign, loops, and keeps failed links as rows | **CONFIRMED** | **major** | `src/renderer/src/features/start/hooks/useStartController.ts:54` picks the last non-active tab in list order, not the previously open video, and does not skip tabs that never loaded. `src/renderer/src/features/workspace/hooks/useVideosController.ts:104` (`ws.addTab(value)`) creates the tab before the open succeeds, and nothing removes it on failure (`WorkspaceContext.tsx:197-202`). | **No.** `useStartController.ts` is unchanged. The `useVideosController.ts` diff only adds `makingId` to `waiting` (the line is now :106). The `WorkspaceContext.tsx` diff only removes the `setLocked` effect. |
| B2-2 A joined clip over 10 min is not caught: Clip stays lit, then fails as "YouTube stopped the download" | **CONFIRMED** | **major** | `src/renderer/src/features/player/hooks/useClipController.ts:42` passes only the current range (`range.end - range.start`) to `clipReason` (`clipDestination.ts:36-38`), not `sectionsLength(clipSections(segments, range))`. The engine rejects the joined total at `src/main/features/engine/services/segments.ts:65-68`. `src/renderer/src/features/clips/utils/clipFailure.ts:17-22,53-56` has no case for that error, so it shows as "stopped" with Retry. | **No.** The tip removes the `busy` reason (`useClipController.ts` is now :40, `clipDestination.ts` :37-38), but `rangeSeconds` is still the current range only. `clipFailure.ts` and `segments.ts` are unchanged. |
| B2-3 (spot-check) In with no Out, or Out with no In, reads as a real range | **CONFIRMED** | minor | `src/renderer/src/modules/clipper/hooks/useClipRangeState.ts:28-36`: an empty start becomes 0 and an empty end becomes `duration` | No (file unchanged) |
| B2-6 (spot-check) A drag inside one caption line sets no range | **CONFIRMED** | minor | `src/renderer/src/features/transcript/components/TranscriptColumn.tsx:244-250`: when `d.a === d.b` the drag is treated as a click (seek) before the word snap runs | No (file unchanged) |

## Notes

**B2-1** (`vb-1-back.cjs`). I seeded the open video as Founder story, part 2 (Acme, the middle tab), so "the previous video" and "the last tab in the list" are different tabs.
- A private-video failure on `youtu.be/newvid00001` shows "Back to Q3 town hall". Clicking it lands on **Nova · Q3 town hall**: wrong video and wrong campaign.
- A second failure (`newvid00002`) shows "Back to New tab". Three clicks on Back all stay on the Start screen with "This video is private.": active swaps between the two failed tabs.
- `settings.json` then holds both failed links as tabs (`newvid00001@acme`, `newvid00002@acme`), and the Videos list shows 2 "New tab" rows.
- Only Ctrl+1 (or pasting a good link) gets out.
- It stays major. The silent campaign switch is the real cost for a multi-campaign clipper, and the way out is hidden.
- Proof: `vb1-fail1-back-label.png`, `vb1-after-back-wrong-video.png`, `vb1-back-loop.png`, `vb1-new-tab-rows.png`.

**B2-2** (`vb-2-joined-cap.cjs`, `vb-2-reason.test.ts`).
- Control: a single 12:30 range gets the dimmed Clip with "Clips can be up to 10 minutes. This one is 12:30."
- Joined clip: section 5:30 locked with + section, plus a second 5:30 range, totals 11:00. The header reads "11:00 clip length", `aria-disabled` is null, and there is no tooltip.
- Pressing Clip gives an Export row "New clip" with "YouTube stopped the download. Clipr is updating its download tools and will try once more." and Retry. Nothing on screen mentions 10 minutes.
- The unit test fails today: `clipReason` returns `null` for a 660 s joined total. Run it with `npx tsx --test /mnt/project-files/audit/run-2/scripts/verify-B/vb-2-reason.test.ts` from the worktree.
- It stays major. Clip cannot be made, the error blames the wrong thing, and the engine burns a pointless tool update and retry.
- Proof: `vb2-joined-1230-clip-lit.png`, `vb2-joined-clip-fails-as-youtube.png`.

**B2-3** (`vb-3-inout.cjs`, PreviewFirst).
- Pressing I alone at 50:00 gives Out 2:14:33 and a length of 1:24:33. Clip says "Clips can be up to 10 minutes. This one is 1:24:33." instead of "Set an end first".
- Pressing O alone at 5:00 gives In 0:00:00 and Clip **enabled** for 0:00-5:00.
- Minor holds: the length is visible, so it can be noticed.
- Proof: `vb3-in-only.png`, `vb3-out-only.png`.

**B2-6** (`vb-6-inline-drag.cjs`, words2.vtt copied into the stub root).
- A drag across about 60% of line 2 sets no range and seeks to the line start (4344.3).
- A drag from line 1 to line 3 snaps to words (1:12:19 to 1:12:41).
- Minor holds: there is a workaround (two lines, or I/O keys).
- Proof: `vb6-inline-drag-no-range.png`.

0 page errors in all runs. Not verified against real YouTube: the stub stderr stands in for the real private-video error.
