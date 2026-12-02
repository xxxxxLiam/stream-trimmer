# Brief: Renderer, Export and History — audit run 2 closing pass on v18.0.0

Owner: "Renderer: Export and History". Report: `docs/audit/run-2/v18/v18-majors.md`; scripts `run-2/v18/scripts/v18-majors/`, proof `run-2/v18/proof/v18-majors/`. 8 of 9 run 2 majors are fixed on v18. PR into `rebuild/canvas` with `[skip release]`; R1 merges once full `npm run check` passes on the merged tree.

1. **A2-1 rest (major, partly fixed)** after YouTube rejects a saved session the pill and "at 360p" now return and Retry cuts at 360p, but the row still says "YouTube stopped the download." with Retry only. Show the session-expired sentence with a Sign in action (the engine sends a sign-in code since #122/#130; check what reaches `clipFailure.ts`). Proof: `proof/v18-majors/A/`.
2. **V18-M-1 (minor)** a private video reads "Only members of this channel can download it." and offers Sign in: the engine's sentence "private or members-only" matches the `MEMBERS` regex (`clipFailure.ts:28,36`). Classify by the engine code (`private_video`) before any text match.
3. **V18-M-4 (check first)** `vc9-race.cjs` with a slow stub: a Clip-button cut then Make on a bank row 1.5 s later both sat on "Preparing", the second failed "YouTube stopped the download.", no clip made. Run 2 made both clips on the same stub. Reproduce; if it's the shared queue, fix it; if it's the stub's browser probes, say so in the PR.
4. **V18-M-2 (polish)** the third offline failure row shows only Retry, no Copy details (brief said Copy details joins after the second failed Retry).
5. **V18-M-3 (polish)** Ctrl+B / Add a moment give no on-screen confirmation; Add a moment on a range Ctrl+B already banked renames that moment to "Podcast Long 2" instead of adding (or saying it's already banked).

Definition of done: a test per item with a negative control noted in the PR; re-run the matching v18-majors scripts; full check green; reply to "Planning: Full functional audit" with the PR link. Not verified against real YouTube.
