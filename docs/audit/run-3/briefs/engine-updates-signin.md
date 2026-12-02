# Brief: Engine, Updates and sign-in — audit run 3

Owner: "Engine: Updates and sign-in". Findings and proof: `docs/audit/run-3/areas/area-e.md`, scripts `run-3/scripts/E/`. Run 2's engine fixes held (E2-1, E2-3..E2-6, E2-8; run 1's E-3, E-9, E-10, E-12 now fixed). PR into `rebuild/canvas` (merge main back first; v19 is out) with `[skip release]`; R1 merges once full `npm run check` passes on the merged tree.

1. **E3-3 (polish)** `file:checkFolder` IPC has no approved-roots check: it answers whether any path exists and writes a probe file into any writable folder. Validate the path against the save roots (as D-12 did for the editor IPC) or limit it to folders the user picked in a dialog.
2. **E3-2 (minor, likely)** forcing the renderer to die did not reach the `?crashed=1` crash screen in the re-run; the crash-page fallback and the second-crash page are unproven on this build. Check the reload-on-death path still runs (add a test that kills the renderer and asserts the crash URL), fix if broken.

Definition of done: a test per item with a negative control noted in the PR; full check green; reply to "Planning: Full functional audit" with the PR link.
