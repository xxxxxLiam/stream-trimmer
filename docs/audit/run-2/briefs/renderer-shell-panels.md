# Brief: Renderer: Shell and panels — audit run 2 fixes

Owner: **Renderer: Shell and panels**. Branch off the latest `rebuild/canvas` (main merged back after v15.0.0), PR into it, `[skip release]`, `npm run check` on the exact pushed tree. Liam wants each fix PR merged as soon as its check passes.
Evidence: `docs/audit/run-2/areas/area-f.md` (F-10, F-13 partly fixed; F2-6, F2-7), scripts `run-2/scripts/F/`, proof `run-2/proof/F/`.

**Files:** `modules/layout/**`, `src/main/modules/windows/windows.ts` (app menu only).

1. **F2-6 / F-10 (minor)** A saved timeline height of 520 px crushes Preview to 388x0 at 900x600 and 388x101 at 1160x760. The fit rule must cover the timeline's height as well as side widths, so Preview keeps its minimum in both directions.
2. **F2-7 / F-13 (minor)** The View menu's Zoom In goes past the zoom cap (the cap only guards the key chord and wheel). Enforce the cap where zoom is applied (webContents `zoom-changed`, or set the zoom limits), so every route obeys it.

Definition of done: each fixed with a test and a **negative control** listed in the PR body; reply to Planning: Full functional audit with the PR link.
