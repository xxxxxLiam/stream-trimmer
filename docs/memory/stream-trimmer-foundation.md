---
name: stream-trimmer-foundation
description: State of stream-trimmer after the Nov 2026 process-first restructure and foundation PRs (#17–#22)
metadata:
  type: project
  modified: 2026-11-24T07:14:08.928Z
---

On 2026-11-24 the restructure and five foundation follow-ups were merged to main, each with `[skip release]`. The release workflow skipped every merge, so no version shipped. Merged PRs:
- #17: the restructure into src/main, preload, renderer and common.
- #18: the IPC channel table in src/common/ipc.
- #19: main-process typing; `any` went from 186 to 78.
- #20: hooks renamed by task (useXController, Queries, Mutations, State, Effects).
- #21: `npm test` now runs every suite (713 tests).
- #22: a pre-push hook that runs `npm run check`.

Still open:
- 78 `any` left. `getMainWindow()` stays `any` because dialogs may get a null window, which is a behaviour question.
- Renderer ships as one JS chunk over 500 kB.
- Logo and brand tokens need swapping in code, via Planning.

**Why:** later threads start from this baseline.
**How to apply:** don't redo the hook renames. Liam approved merging each follow-up PR once it is green, without a release. Every merge commit title must contain `[skip release]`. See [[github-actions-policy]].
