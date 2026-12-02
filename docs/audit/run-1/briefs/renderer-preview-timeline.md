# Brief: Renderer: Preview and timeline — audit run 1 fixes

Owner: **Renderer: Preview and timeline** (Sonnet medium). Rules: `docs/briefs/renderer-rebuild/00-common-rules.md`. Branch off `rebuild/canvas`, PR into `rebuild/canvas`, `[skip release]` in every commit subject, `npm run check` passes on the exact pushed tree. Don't change the canvas layout work; these are behaviour fixes.

Evidence: area report `docs/audit/run-1/areas/area-b.md`, re-check `docs/audit/run-1/verify/verify-b.md`, scripts `scripts/B/` and `scripts/verify-B/`, screenshots `proof/B/` and `proof/verify-B/` (all under `/mnt/project-files/audit/run-1/`). Renderer paths below are under `src/renderer/src/`.

**Files you own for this brief** (no other brief touches them): `features/player/**` (hooks, components, utils), `modules/clipper/hooks/useClipRangeState.ts`, `modules/layout/hooks/useToolState.ts`, `shared/utils/clip.ts`, `features/transcript/**`.

## Bugs, grouped by root cause

### 1. Range rules are silent (B-2 minor, B-8 minor)
- **B-2** The 10-minute clip cap is intended (600 s in `shared/utils/clip.ts:6` and the engine), but a range over it silently becomes "no range": `usePickedRange.ts:13` returns null, Out shows "—" (`useTimelineController.ts:209`), and `clipReason` (`features/player/utils/clipDestination.ts:37`) says "Set an end first". Fix: keep the range the user drew, show it, and make the dimmed Clip's reason say the real thing in plain words, e.g. "Clips can be up to 10 minutes. This one is 16:40." Drag and O behave the same way (no silent wipe). The "capped" text in `useClipRangeState.ts:47-48` should be the one the workspace shows, or be removed.
- **B-8** Setting In after Out (or Out before In) clamps to a 1 s range (`useClipRangeState.ts:67-74`), and a hidden over-cap Out drags the next I backwards (I at 1:12:04 landed at 0:49:59). Fix: a new In past the Out starts a fresh range at that In (Out cleared), and a new Out before the In does the mirror. Never move the point the user just set.

### 2. Joined-section drag measured on a moving axis (B-3 major)
- On a 4:15:00 video with one section locked at 1:00:00–1:01:00, dragging 3:20:00→3:20:45 folds the timeline mid-drag and the section comes out 3:20:00–3:20:05. Root cause `useTimelineController.ts:53,63-64` (fold starts as soon as the drag creates a range) and `:91-94,148-155` (rest of the drag measured on the new axis). Fix: freeze the axis for the whole drag; fold only after pointer-up (decisions-current.md "Joined sections far apart (C)").

### 3. Hints and keys (B-1 minor, B-10 polish, B-12 polish/likely)
- **B-1** Scissors is the default tool on purpose (commit e1f1ceb), but the Source lane hint (`SourceLane.tsx:97`) says to drag, which with scissors only sets an In. Fix: make the hint match the active tool (scissors: "Click to set the start, click again for the end"; pointer: drag). Keep scissors as default.
- **B-10** Transcript drag snaps to whole caption lines, not words (decisions-current.md "Transcript tab A: … snapping to words"). Fix in `features/transcript/**` (word timing from the cue's word timestamps where present, otherwise interpolate across the line).
- **B-12** (likely) A held J shuttle can keep stepping after a lost keyup. Fix: stop the shuttle on window blur and visibility change as well as keyup.

## Definition of done
- B-1, B-2, B-3, B-8, B-10, B-12 fixed; the verify scripts `scripts/verify-B/v-range.cjs`, `v-range2.cjs` and `v-fold.cjs` now show the expected results (run them from a worktree with the harness; see `audit/harness/README.md` and `docs/audit/run-1/helper-brief.md` for the stub setup).
- One test per bug in the repo's renderer suites (`npm run test:renderer`), e.g. `usePickedRange`/`clipReason` for an over-cap range, `useClipRangeState` for I after O, the timeline drag on a folded axis, the hint per tool, word snapping, shuttle stop on blur.
- **Negative control for every fix:** revert the fix, watch its test fail, restore. List each in the PR body.
- Reply to Planning: Full functional audit with the PR link when done.
