# Brief: Renderer: Left panels — audit run 2 fixes

Owner: **Renderer: Left panels**. Branch off the latest `rebuild/canvas`, PR into it, `[skip release]`, `npm run check` on the exact pushed tree. Liam wants each fix PR merged into rebuild/canvas as soon as its check passes.
Evidence: `docs/audit/run-2/areas/area-b/index.md`, re-check `run-2/verify/B.md`, scripts `run-2/scripts/verify-B/vb-1-back.cjs` and `run-2/scripts/B/`, proof `run-2/proof/`. Paths under `src/renderer/src/`, lines at 150c05f.

**Files:** `features/workspace/**`, `features/start/hooks/useStartController.ts` (the Back target only).

1. **B2-1 (major)** After a failed open, "Back to …" goes to the last video in the list, not the one you were on, so it can switch campaign; after a second failure it reads "Back to New tab" and loops; failed links stay as "New tab" rows and are saved in settings.json. Causes: `useStartController.ts:54` picks the last other tab; `useVideosController.ts:104` (`ws.addTab(value)`) adds the row before the open succeeds; `WorkspaceContext.tsx:197-202` never removes it on failure. Fix: remember the video you were on (and its campaign) and go back to it; add a video row only after the open succeeds; a failed link is never saved. This also finishes run 1's B-4/B-5 "partly fixed".
2. **B2-4 (minor)** Done on the open video shows no Undo line (it does for a video that isn't open). Show the same Undo.
3. **B2-5 (minor)** Pasting share text that contains a link into the Videos search makes a filter pill and the box shrinks to 0 px. Pull the YouTube link out of pasted text and open it; the box keeps a minimum width.

Definition of done: each fixed with a test and a **negative control** listed in the PR body; `vb-1-back.cjs` shows Back returns to the video you were on with no failed rows saved; reply to Planning: Full functional audit with the PR link.
