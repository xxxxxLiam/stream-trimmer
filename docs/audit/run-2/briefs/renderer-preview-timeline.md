# Brief: Renderer: Preview and timeline — audit run 2 fixes

Owner: **Renderer: Preview and timeline**. Branch off the latest `rebuild/canvas`, PR into it, `[skip release]`, `npm run check` on the exact pushed tree. Liam wants each fix PR merged into rebuild/canvas as soon as its check passes.
Evidence: `docs/audit/run-2/areas/area-b/index.md`, re-check `run-2/verify/B.md`, scripts `run-2/scripts/B/` and `run-2/scripts/verify-B/` (incl. the failing unit test `vb-2-reason.test.ts`), proof `run-2/proof/`. Paths under `src/renderer/src/`, lines at 150c05f (unchanged at de755ce).

**Files:** `features/player/**`, `modules/clipper/hooks/useClipRangeState.ts`, `features/transcript/components/TranscriptColumn.tsx`, `features/clips/utils/clipFailure.ts` (one new case only), repo `README.md` line 78.

1. **B2-2 (major)** A joined clip over 10 minutes isn't caught: `features/player/hooks/useClipController.ts:42` passes only the current range to `clipReason` (`clipDestination.ts:36-38`), not the joined total. Clip stays lit; the engine then rejects it (`src/main/features/engine/services/segments.ts:65-68`) and the row says "YouTube stopped the download…" with a Retry that can't work (`clipFailure.ts:17-22,53-56`). Fix: check the joined total (all sections + current range) and dim Clip with "Clips can be up to 10 minutes. This one is 11:00."; map the engine's cap error to that sentence with no Retry. **B2-9** (Ctrl+Enter over the cap silent) follows from the same reason.
2. **B2-3 (minor)** An In with no Out reads as In→video end, an Out with no In as 0:00→Out, and I and O at the same spot stays enabled (`useClipRangeState.ts:28-36`). Fix: a missing end means "no range" with the right reason ("Set an end first…" / "Set a start first…"); zero length is not a range.
3. **B2-6 (minor)** A drag within one caption line seeks instead of setting a range (`TranscriptColumn.tsx:244-250`). Run the word snap for in-line drags; only a click with no movement seeks.
4. **B2-7 (polish)** Transcript find-in-page ignores accents: match accent-insensitively ("cafe" finds "café"). **B2-8 (polish)** The first-clip hint says "Drag" for Flag, Hand and Zoom: give each tool its own hint.
5. **B2-10 (minor)** README.md:78 says "There is no length cap", but the app caps clips at 10 minutes (`shared/utils/clip.ts:6`, `engineConfig.ts:9`). Make the README say clips can be up to 10 minutes.

Definition of done: each fixed with a test and a **negative control** (revert, fail, restore) listed in the PR body; `vb-2-reason.test.ts` passes; reply to Planning: Full functional audit with the PR link.
