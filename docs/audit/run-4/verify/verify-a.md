# Verify run 4, area A: finding A4-1

**Verdict: CONFIRMED.** Severity agreement: major is agreed. The first clip on a clean install cannot be made with the shortcut the tip card itself teaches. The tip advances as if the press had worked, and the clipper only gets the clip by guessing to click Clip. It is a regression from c04d1e5.

## Method (own script, not the original)
- Script: /tmp/claude-0/audit/v4A-scripts/v1.cjs (`key` and `click` modes).
- Build: worktree /home/user/audit-wt/verify4-A at f5365db. Harness audit/harness/app.cjs launchApp under `xvfb-run -a --server-args="-screen 0 1440x900x24"`.
- Fresh isolated HOME and user-data dir per run. No seed, so a true cold start with tips on.
- Stub yt-dlp: copy /tmp/claude-0/audit/stub-verify4-A, with argv.log emptied before each run. Real ffmpeg.
- Flow: fill the cold-start link (https://youtu.be/abc123DEF45), type "Acme podcast" and press Enter, then press I (t=5), O (t=20), and finally the action under test.
- Not verified against real YouTube. The fake player and the stub yt-dlp stand in for it.

## Task 1: Ctrl+Enter at tip 3
| Step | Observation |
|---|---|
| Tip 1 | "1 of 3 / Press I where the clip should start." One `[role=dialog]` exists. |
| After I | "2 of 3 / Press O where it should end." |
| After O | "3 of 3 / Clip saves it as its own file. / Turn off tips / Got it". Header: "Acme podcast / 0 of 3 today". |
| Press Ctrl+Enter, wait 9 s | Tip becomes "1 of 1 / Moments you keep for later wait here. Clip one whenever you are ready." Header still "0 of 3 today". yt-dlp calls: **0 new** (23 earlier calls came from the paste and probe). Files saved: **none** (`[]`). |
| Message | None about the clip. The only toast is "Nothing waiting. Mark a part and press Ctrl B to save it for later...". It also appears in the click run, so it comes from the next tip, not from the shortcut. |
| Control, same run: dismiss the tip, then Ctrl+Enter | Tip gone. Header "1 of 3 today". Saved `Downloads/Clipr/Acme podcast/Podcast Long.mp4`. 2 yt-dlp calls (probe and download). |

## Task 2: control, click Clip at tip 3 (fresh HOME, same build)
- Same tip 3 state: "0 of 3 today", 23 earlier calls.
- Click Clip. Result: 2 yt-dlp calls (probe and download), `Downloads/Clipr/Acme podcast/Podcast Long.mp4` saved, header "1 of 3 today", toast "Clip saved". The tip advances to the "Moments you keep for later" step.
- So the clip pipeline works, and only the keyboard route is blocked while the tip is up. This matches the report.

## Task 3: does it still apply at 8f20b9f?
**Yes. The code path is unchanged.** `git fetch origin rebuild/canvas` returned 7908925. 8f20b9f is an ancestor of it, so I checked both.
- `git diff --stat f5365db 8f20b9f` is empty for all four files below. For the first two it is also empty against 7908925.
- `useClipController.ts:71` still reads `(e.metaKey || e.ctrlKey) && e.key === "Enter" && !dialogOpen()`.
- `shared/utils/dialogOpen.ts` still matches `[role="dialog"], [aria-modal="true"]`.
- `features/tips/components/TipCard.tsx:120-121` still renders `role="dialog" aria-label="Tip"`.
- `features/tips/hooks/useTipsController.ts` is unchanged. `tipAdvance.ts` advances step 3 on Ctrl+Enter (see `keyAdvances`, and the test at tipAdvance.test.ts:22). That is why the tip moves on although no clip is made.
- I did not rebuild the tip, since the code did not change. I did not run the 7908925 file diff for TipCard and the tips controller, only for 8f20b9f.

## Cause (confirmed by reading)
The Ctrl+Enter handler in useClipController returns early when `dialogOpen()` is true. The Tip card is a `role="dialog"`, so it counts as a dialog. The tips' own key listener still sees the key and advances the step. The result is a tip that thinks the press worked while the clip never started.

## Proof files (/mnt/project-files/audit/run-4/proof/verify-A/)
- run-key.txt and run-click.txt (full logs)
- key-01-tip3-before.png, key-02-tip3-after.png
- click-01-tip3-before.png, click-02-tip3-after.png
- (01-tip3-before.png and 02-tip3-after.png are copies of the key run's screenshots.)
