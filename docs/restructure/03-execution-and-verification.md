# Parts 6–9: execution, enforcement, verification, bugs found

Branch `claude/project-thread-6gq5nm` (stream-trimmer), 16+ commits, every subject carries `[skip release]`. Nothing pushed to main, no release, no workflow added or changed.

## 6. Execution log (one commit per step, tsc + suite after each)
1. Main and preload converted to TypeScript (own compile commit).
2. `electron/main.cjs` split into windows, engineHost, maintenance, userData modules and `ipc/*Handlers` (validate input, one service call).
3. `server/index.ts` split: app, routes/*, services/*, utils/*.
4. `/api/download` handler (1,150 lines) split into a job context plus phases (`services/download/*`), same for channel export; `channelRoutes` split into modules; stub alias kept so public builds still exclude the exporter.
5. `useClipper` split into `modules/clipper/hooks/*`.
6. Main + engine moved to `src/main`, preload to `src/preload/index.ts`, renderer to `src/renderer` (routes, features, modules, shared). Imports rewritten by script; source-reading tests re-pointed.
7. `src/common` (electronApi types, cookie browser constants), split tsconfigs, ESLint boundary rule, `npm run check`.
8. CLAUDE.md: tree, boundary rule, IPC rule, preload one-file exception, new test commands.
9. Liam's four "Must" items, each its own commit: 8 failing tests, 121 lockfile URLs, download handler split (step 4), `any` tightening (partial, see 9).

## 7. Enforcement added
- `tsconfig.node.json`, `tsconfig.preload.json`, `tsconfig.web.json` (Node and DOM libs kept apart; `types` limited per process). `npm run typecheck` runs all four.
- `eslint.config.mjs` no-restricted-imports per process: renderer cannot import main/preload, main cannot import renderer/preload, preload only common. Tests and testSupport exempt. Negative controls: a deliberate violation in each process errored.
- `npm run check` = typecheck + `npm test` (264) + `npm run test:renderer` (439) + lint. Local only; no Actions.

## 8. Final verification vs baseline
- Baseline (environment-complete): 703 tests, 695 pass, 8 fail.
- Final: 703 tests, 703 pass, 0 fail. Name set differs only by the 8 fixed tests (not ok → ok) and one retitle: E2-1 now reads "no main-process source outside the channel exporter (shipped in every build) names the exporter's folder" (the `electron/` folder no longer exists).
- `tsc` clean on all four configs; eslint clean; `vite build`, build-server and build-main succeed.
- Real Electron under xvfb from the final tree: window opens, workspace renders, engine up. Not verified against real YouTube (unreachable from cloud). yt-dlp is absent in this container, so the app shows its own "yt-dlp or ffmpeg not available" notice. macOS editor handoff not exercised.

The 8 fixes, all stale tests, not product changes: MarkBar.cutRow (layout now uses a template literal className), fcpxml ×2 (shipped output includes `colorSpace`), EditorHandoff D-5 (document now also holds one project per clip, so count assets), setupTasks ×4 (the Final Cut event items were removed in commit 092e4d5). Each was proven by breaking the product line and watching the test fail.

## 9. Bugs and leftovers found, not fixed
- `any` tightening is partial: 186 `any` remain in main/preload; the files where a blanket `unknown` did not compile (editorOpen, pathSafety, redact, settingsStore, logger, filesService, …) need hand-typing, which is a larger job than a mechanical pass.
- `setupTasks.ts` still carries dead `fcp-media-event` / `fcp-project-event` ids and `mediaEvent`/`projectEvent` fields left over from the removed feature.
- Dead code with no importers: TimeRangeControls, DualRange, useDualRange.
- Stray `x` after `__OWNER_SALT__` in vite-env.d.ts left as is.
- `editorOpen.test.cjs` was never in a test command; still isn't.
- The channel-export per-video resume skip has no failing test.
- ESLint pattern `**/main` could false-positive on a local file named `main`.
- Boot screenshot differs 1–2/255 per channel after the server split: render noise, bundle identical.
- Hook renames to useXController/Queries/Mutations (memory rule) not done; it was scheduled for after the restructure.

## Follow-up: optimise and deduplicate (Liam, 24 Nov)
Four commits after the report, each behaviour-preserving, `npm run check` green after each:
1. Removed dead code: TimeRangeControls, DualRange, useDualRange (no importers), and the removed Final Cut event ids from the setup-task union.
2. One channel CSV format (`src/common/schemas/channelCsv.ts`): column orders and the cell rule were copied in engine and renderer.
3. One `redact()` (`src/common/utils/redact.ts`): main kept a hand copy of the renderer's rules. The two drift-guard tests that compared the copies can no longer fail, so they were removed (tests 703 → 701, all pass).
4. Shared the stroke Icon wrapper, the quality label table, the sibling data-folder rule and the owner machine-list parser.
Checks: build, engine bundle (public build still carries no channel-export code), real Electron boot under xvfb. Not verified against real YouTube.
Not changed: the renderer's single >500 kB JS chunk (code-splitting changes load behaviour); CSS/TS layout constants kept in step by a test; remaining `any`.
