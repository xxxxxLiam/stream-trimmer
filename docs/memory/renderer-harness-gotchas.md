---
name: renderer-harness-gotchas
description: Non-obvious traps when verifying renderer work in the real app harness (stub root, resources/bin, per-tab panels, proof folders)
metadata:
  type: reference
  modified: 2026-11-25T08:25:40.619Z
---

- `rm -rf resources/bin` before `npm test`, `npm run check` and before running harness scripts: the repo's bin wins over the stub yt-dlp root and breaks both.
- Run `npm run build:electron` after renderer changes before any harness script, or the app shows the old UI.
- Every workspace tab renders its own copy of each panel. Anything a panel registers globally (menu lists, stores keyed by panel id) must be gated on `useIsTabActive()`, or a hidden tab's empty panel overwrites the real one.
- Audit proof scripts write to `/mnt/project-files/audit/run-2/proof/verify-C/<suffix>/`; create the folder first or `log.save()` throws after the run.
- Playwright strict mode: `[role="status"]` matches several elements; filter by text.

**Why:** each of these cost a failed run on the Export/History work (25 Nov).
**How to apply:** check this list first when a harness run fails oddly. See [[audit-cycle]].
