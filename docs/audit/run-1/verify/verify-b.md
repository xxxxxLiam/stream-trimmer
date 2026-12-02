# Verify, area B (core loop): run 1

Checked by the quality-check helper. Worktree /home/user/audit-wt/area-B at 49c9a21; `node_modules/electron/dist/resources/bin` is a symlink to `/tmp/claude-0/audit/stub-B/resources/bin` (checked). I read the area helper's scripts (lib.cjs, s2, s4, s5b, s10, s11, s12) and then wrote my own scripts. Each scenario ran in a fresh app launch with its own user-data dir, one at a time, and every run had 0 page errors. No product code was changed.

Re-run any item from the worktree with `PATH=/tmp/claude-0/realbin:$PATH xvfb-run -a --server-args="-screen 0 1440x900x24" node /mnt/project-files/audit/run-1/scripts/verify-B/<script> [arg]`.

| ID | Verdict | Final severity | Root cause (file:line) | Proof |
|---|---|---|---|---|
| B-2 | CONFIRMED. The 10-minute cap is intended; the defect is that the limit is silent and the reason text is wrong | major -> **minor** | `src/renderer/src/features/player/hooks/usePickedRange.ts:13` (an invalid range turns into `null`); `src/renderer/src/modules/clipper/hooks/useClipRangeState.ts:47-48` (the "capped" text is only ever put in `error`, which the workspace never shows); `src/renderer/src/features/player/utils/clipDestination.ts:37` (`clipReason` only knows `hasRange`); `src/renderer/src/features/player/hooks/useTimelineController.ts:209` (Out shows "—") and `:97-104` (`setRange` neither clamps nor refuses) | scripts/verify-B/v-range2.cjs `b2drag`, `b2keys`, `b2edge`; proof/verify-B/B-2-drag-16m40.png, B-2-keys-601s-reason.png |
| B-3 | CONFIRMED | major (kept; borderline) | `src/renderer/src/features/player/hooks/useTimelineController.ts:53,63-64` (`joined` and the folded axis come from the live range, so they flip in the middle of a drag) with `:91-94,148-155` (`timeAt` reads the new axis during the same drag) | scripts/verify-B/v-fold.cjs (and `keys` for the workaround); proof/verify-B/B-3-mid-drag.png, B-3-after-release.png, B-3-keys-workaround.png |
| B-4 | CONFIRMED (the stub's error text; not verified against real YouTube) | major (kept) | `src/main/features/engine/routes/infoRoutes.ts:61` (`fullErrMessage(e)` sent as is); `src/main/features/engine/utils/errors.ts:111-112` (appends `exitCode=N`); `src/renderer/src/features/start/hooks/useStartController.ts:67` (shown raw); `src/renderer/src/routes/App.tsx:504-505` (no info means the whole window becomes the Start screen) | scripts/verify-B/v-openfail.cjs `private`, `offline`; proof/verify-B/B-4-open-fail-private.png, B-4-open-fail-offline.png |
| B-1 | CONFIRMED (reframed: scissors as the default tool is deliberate, but the hint does not match it) | minor | `src/renderer/src/features/player/components/SourceLane.tsx:97` (the hint says "Drag on the timeline") against `src/renderer/src/modules/layout/hooks/useToolState.ts:21` (`tool: "clip"`) | scripts/verify-B/v-range.cjs; proof/verify-B/B-1-default-tool-drag.png |
| B-8 | CONFIRMED | minor | `src/renderer/src/modules/clipper/hooks/useClipRangeState.ts:67-74` (`Math.min(value, end - 1)` / `Math.max(value, start + 1)`) | scripts/verify-B/v-range2.cjs `b8in`, `b8out`; proof/verify-B/B-8-reI-after-out.png |
| B-11 | CONFIRMED | minor | `src/renderer/src/features/workspace/hooks/WorkspaceContext.tsx:41-42` (the tab record holds only `segments`) and `:496` (`reportTabWork` sends url + segments only; no In/Out, no playhead) | scripts/verify-B/v-minors.cjs; proof/verify-B/B-11-after-relaunch.png |
| B-13 | CONFIRMED | minor | `src/renderer/src/features/workspace/hooks/WorkspaceContext.tsx:291-307` (browser-tab shortcuts Ctrl+T / Ctrl+W / Ctrl+Shift+T); `:216-225` (asks for confirmation only when there are locked segments) | scripts/verify-B/v-minors.cjs; proof/verify-B/B-13-after-ctrl-w.png, B-13-after-ctrl-t.png |

## Notes

**B-2: the cap is real and intended.**
- **Where the limit lives:** `MAX_CLIP_SECONDS = 600` is defined in `src/renderer/src/shared/utils/clip.ts:6` and in `src/main/features/engine/utils/engineConfig.ts:9`. The engine enforces it on every clip request (`services/download/requestInput.ts:46` -> `services/segments.ts:64-68`, "Clip length capped at 600 seconds (10 minutes)"), and for a joined clip it applies to the total.
- **Where it came from:** commit 6b65a6c (2026-09-11). Its README said "Clip length is capped at 10 minutes. Selections longer than that are blocked." decisions-current.md never mentions or removes the limit.
- **Why it fits the user:** icp.md's "multi-hour" refers to sources. The clips themselves are short and vertical, so a cap on clip length does not conflict with it.
- **What I reproduced:**
  - A pointer drag of 8:20 works.
  - A pointer drag of 16:40 (0:16:40 to 0:33:20) leaves In 0:16:40, Out "—" and length "—". The previous valid range is gone, nothing on screen mentions 10 minutes (no "capped" text anywhere in the DOM), and the Clip tooltip says "Set an end first: click the timeline or press O" even though an end was just set.
  - Exactly 600 s by keys is accepted.
  - O alone with the playhead at 0:11:40 shows nothing at all, with the same misleading reason.
- **Worse than reported:** the hidden, invalid Out still clamps the next I through B-8. In v-range.cjs, I@0:16:40 and O@0:50:00 showed Out "—". A later I at 1:12:04 then landed at 0:49:59.
- **Severity: minor.** The limit is intended, nothing is lost, and any range of 10 minutes or less works.
- **Fix brief:** let `clipReason` know about a range over the cap. Show "Clips can be up to 10 minutes. This range is 16:40." in place of "Set an end first". Optionally, clamp the drag at 10:00 in `setRange`.

**B-3.**
- **What I reproduced:** on a 4:15:00 video (stub duration 15300), I dragged and locked 1:00:00-1:01:00, then dragged from 3:20:00 towards 3:20:45. When the drag starts, there is no fold (mid-drag proof). Once the range exists, `sections.length` becomes 2 and the axis folds ("Open the folded 138:29"). Section 2 came out as 3:20:00-3:20:05, total 1:05 instead of 1:45 (screenshot).
- **Not a harness artefact:** the harness moves the mouse to fixed pixel positions, like a hand aiming at a time, and the axis really does change under the pointer during one gesture.
- **Workaround:** setting the same section with I/O keys gives the correct 1:45.
- **Why I kept major:** the drag is the primary, hinted gesture for the "Joined sections far apart" design (decisions-current.md, Timeline). It quietly produces the wrong length, and nothing points to the workaround. Strictly by the brief's wording ("no workaround"), this could be minor; I kept major on impact.
- **Fix:** freeze the axis for the whole drag. Take `joined`/`fold` from `store.segments` (locked sections) plus a range that is not being dragged, or snapshot the axis on pointer down.

**B-4.**
- **What I reproduced:** pasting a link whose info call fails (stub exit 1) replaces the whole window with the Start screen. The red box shows the raw stderr plus "exitCode=1", and the only buttons are Paste and the folder. There is no retry and no visible way back to the video list or the open video. The failed URL is persisted as a 4th tab in settings.json.
- **The offline (DNS) string behaves the same.**
- **Not a stub artefact:** the app's own runner (`services/binaries.ts`, close handler) sets `err.exitCode` on any non-zero exit, and real yt-dlp exits 1 for private or unavailable videos. So "exitCode=1" will appear in production too.
- **Why it stays major:** going offline or hitting a private video is an everyday event, and the user is stranded behind a hidden shortcut.
- **Fix:** classify the error in the info route, as the clip-failure table already does (private, sign-in, offline, unavailable). Keep the workspace on screen when the open fails, and drop the failed tab.

**B-1.**
- **Scissors as the default is deliberate:** commit e1f1ceb ("Main01Layout shell parity: ... scissors default tool") set it on purpose, and the scissors tool sets a range per decisions-current.md.
- **What I reproduced:** a drag with the default tool sets only In 1:00:00 and Out "—", and the hint disappears.
- **The defect:** the hint promises a drag that the default tool does not do. Either reword the hint for the scissors tool ("Click the start, then the end, or press I and O") or change the default tool. That choice belongs to Liam or the design side.

**B-8.**
- **What I reproduced:** I 1:12:04 / O 1:13:20, then I at 1:15:00 gives In 1:13:19, Out 1:13:20 ("0:01"). I 1:23:20 / O 1:25:00, then O at 1:21:40 gives Out 1:23:21 ("0:01"). No message in either case.
- **Severity:** stays minor, but B-2 makes it worse, because a hidden Out also clamps.

**B-11.**
- **What I reproduced:** I marked In 0:33:20 / Out 0:34:00 and one flag, waited 1.6 s, quit and relaunched with the saved settings.json. The flag survived and In/Out came back as "—". The active tab record has no range fields, and no settings key holds a playhead.
- **Playhead not measured:** the playhead itself could not be judged after relaunch, because the fixture's `__fakeYT.start` forces 4324.

**B-13.**
- **What I reproduced:** with In/Out marked, Ctrl+W removed podcast214 at once with no dialog, and the active video became founder2 (the next one in the list; the helper saw the last one). Ctrl+Shift+T brought the row back with In/Out "—". Ctrl+T opened an empty tab and the Start screen.
- **Why it is a defect:** these are leftover video-tab shortcuts in a one-video-at-a-time model (decisions-current.md line 6, "There are no video tabs").
