# Renderer rebuild: rules every build thread follows

Read with your own brief, and with 01-late-decisions.md (approved after the snapshot; it wins over the boards where they differ). Plan: docs/plans/renderer-build-plan.md. Behaviour: docs/plans/decisions-current/index.md.

## Liam's go (2026-11-24, 20:59 SAST)
Liam said to build now, overnight, from the canvas as drawn, without reviewing the boards first. Refinements come after the build. So the workspace board 03.2.1 ("UPDATED, not approved") **is built as drawn**. DRAFT and old-palette boards are still not built from (see the plan's board table).

## Exact designs
- Source: the canvas snapshot at /mnt/project-files/design/canvas-snapshot-2026-11-24/project/ (frozen canvas version 1795544735-99ab). Each `.dc.html` board has inline styles. Copy its colours, sizes, gaps, radii, borders, glows and copy exactly. Don't re-design, round or approximate.
- One standing change: no text under 12px. Any 11px on a board is built at 12px (Liam, card).
- Board values that aren't Foundation tokens (Ice alpha tints, 22px clip length, 17px drawer titles) use the named tokens R1 adds. Never a raw hex or rgba in a component.
- If a board and decisions-current.md disagree, follow decisions-current.md and write the gap in your PR under "Board vs decisions". Don't stop the night for it.
- If something has no board at all, build the smallest version that uses the shared components, and list it in the PR under "Not on a board".

## Parity check (required per screen)
R1 adds `npm run parity -- <screen>` (see R1 brief). Each screen PR attaches the side-by-side and diff PNGs (board | app | diff) at the board's frame size, using the board's own sample data as a fixture. Done = no differences beyond font anti-aliasing. If a difference can't be closed, list it in the PR with the reason.

## Branches and merging (nothing reaches main tonight)
- Integration branch: `rebuild/canvas` in xxxxxLiam/stream-trimmer, created by R1 from the latest main.
- Each thread works on its own branch from `rebuild/canvas` and opens PRs **into `rebuild/canvas`**, never main. Every commit title has `[skip release]`.
- R1's thread is the integrator: it merges each green PR into `rebuild/canvas` (green = `npm run check` passes locally on the PR tree, plus parity images attached). Merging to main waits for Liam's word in the morning, via Release.
- No GitHub Actions changes. Checks run locally (`npm run check`; the pre-push hook runs it).
- Before you open a PR, merge the latest `rebuild/canvas` into your branch and re-run the check.

## Waiting on another thread
If your brief says you start after another thread's PR, don't poll in a loop. Do your prep first (read boards, write fixtures and failing tests, list the files you'll touch), then set a reminder (send_later) for 20 to 30 minutes and check whether `rebuild/canvas` has the merge. When you finish, message every thread that waits on you.

## Code rules (from project memory and CLAUDE.md)
- Placement by consumer: one feature uses it, it goes in that feature's folder; two or more features in one process, `src/renderer/shared`; two or more processes, `src/common`.
- Hooks by task: useXController, useXQueries, useXMutations, useXState, useXEffects, useXUtils. UI files are PascalCase and logic-free.
- No visible scrollbars anywhere, but every scrollable area keeps keyboard reach.
- A test that can't fail isn't a test. For each behaviour you add, watch its test fail first.
- Remove replaced components in the same PR that replaces them. Keep features with no approved board (plan section 5), restyled with the new tokens and shared components only.
- YouTube can't be reached from cloud sessions. Say "not verified against real YouTube" where it applies.
- Never put a model name in commits, PRs or code.

## Report
In each PR: what changed, parity images, "Board vs decisions", "Not on a board", and the test output. Post a short note in your thread when each PR is up.
