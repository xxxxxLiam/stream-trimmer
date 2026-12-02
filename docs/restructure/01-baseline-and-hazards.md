# Restructure: baseline and hazard inventory

Branch: `claude/project-thread-6gq5nm` in xxxxxLiam/stream-trimmer (from main at 2c8580f). Every commit subject carries [skip release].

## Baseline (before any change)

- `npx tsc --noEmit`: exit 0, no output.
- `node_modules/.bin/tsx --test $(git ls-files '*.test.ts' '*.test.tsx')`:
  tests 703, suites 9, **pass 672, fail 8, skipped 23**, cancelled 0, todo 0.
  Full output: baseline-tests.txt (same folder).
- The 8 failures exist on main today. They are recorded, not fixed:
  - EditorHandoff.test.ts: "D-5: cutting another clip sends every clip of the session" (expected 3, actual 6)
  - MarkBar.cutRow.test.ts: "the player fills the column, and the controls under it stay reachable" ("the workspace host is present")
  - fcpxml.test.ts: "single segment: version, format, rational durations, note" and "session batch: ONE document for every clip" (media-rep element in the expected output)
  - setupTasks.test.ts: four "Final Cut sub-items" / "ordering" tests (missing fcp-media-event)
- Completion must show exactly: tsc exit 0; 703 tests, 672 pass, 8 fail (same 8), 23 skipped.

## Environment notes (this session only, nothing committed)

- 121 of 791 package-lock.json entries point at a private mirror host (europe-west4-npm.pkg.dev) that the cloud network policy blocks. Installed with those URLs rewritten in a temporary lockfile copy, then `git checkout package-lock.json`.
- `npm ci` lifecycle scripts fail here (youtube-dl-exec downloads yt-dlp from the GitHub API and is rate limited), so dependencies were installed with `--ignore-scripts`. resources/bin and the Electron binary are therefore absent; tests that need them skip, which is part of the baseline.

## Hazard inventory

### A. Tests that read source files by path (tsc cannot see these)
- [ ] src/App.wiring.test.ts, ErrorBoundary.test.tsx, copyBlocksInput.test.ts: read `src/App.tsx` via process.cwd()
- [ ] ColumnHandle.test.tsx: reads `src/styles.css` via process.cwd()
- [ ] ThreeColumnLayout.test.tsx: reads layout sources under a computed root
- [ ] CampaignMenu.test.ts, ChannelExportPanel.test.tsx, ClipIdPatternField.test.tsx (also reads CampaignMenu.tsx and shell/AppFooter.tsx), ClipsColumn.test.ts, DownloadsPanel.label.test.ts, MarkBar.cutRow.test.ts (MarkBar.tsx, ../styles.css, SegmentList.tsx, shell/ThreeColumnLayout.tsx), TranscriptColumn.test.ts, WorkspaceTabs.test.tsx (also context/WorkspaceContext.tsx): read their component's source next to them
- [ ] HelpButton.test.tsx: walks the whole src tree for z-index values and reads CentredDialog, HelpDrawer, HelpButton by path
- [ ] useClipper.test.ts: reads useClipper.ts twice (this file is being split)
- [ ] electron/diagnosticsPath.test.ts, ownerCheck.test.ts: read `main.cjs` (this file is being split and moved)
- [ ] fcpxml.test.ts: reads fixtures/fcpxml-1.10.dtd beside the lib
- [ ] server/updater.test.ts: reads package.json by path from the test location
- [ ] server/detectBump.test.ts: runs scripts/detectBump.cjs by path
- [ ] server/ownerBundle.test.ts, src/channelBuild.test.ts: run real builds (scripts/build-server.cjs, vite) against cwd paths

### B. Cross-process imports that exist today
- [ ] server/channelRoutes.ts imports ../electron/machineId.cjs (production code, must move to common or main-side injection without changing behaviour)
- [ ] Tests: server/*.test.ts require ../electron/*.cjs (cookieFile, cookieState, youtubeSession, exportSave, settingsStore, updater, defaultBrowser, machineId) and ../src/lib/channel
- [ ] src/lib tests require ../../electron/settingsStore.cjs, machineId.cjs and ../../server/csv
- [ ] electron/redact.test.ts imports ../src/lib/diagnostics

### C. Build and packaging paths
- [ ] package.json: `main` (electron/main.cjs); scripts dev:server, dev:electron, test (`server/*.test.ts`), build:electron; build.files (electron/**/*, dist/**/*); build.extraResources (resources/bin, LICENSE, THIRD-PARTY-NOTICES.md); mac/win/linux icon paths in build/
- [ ] scripts/build-server.cjs: entry server/index.ts, out electron/dist/server.cjs, sidecar build-shape.json, the channelRoutes stub alias (regex on `channelRoutes` plus path to channelRoutes.stub.ts), reads .env at repo root
- [ ] scripts/bundle-binaries.cjs writes resources/bin; scripts/setup.js; scripts/machine-id.cjs; scripts/detectBump.cjs
- [ ] vite.config.ts (root, base ./, proxy /api to 5174, dev port 8080), tailwind.config.ts content globs (./index.html, ./src/**), postcss.config.js, tsconfig.json include list, index.html script src /src/main.tsx
- [ ] .github/workflows/release.yml: `npm ci`, `npx tsc --noEmit`, `npm test`, `npm run build:electron`, scripts/detectBump.cjs. **Not edited** (standing rule: Actions only for releases). npm scripts and tsconfig.json must keep those commands working.

### D. Runtime path references in main.cjs and the engine
- [ ] main.cjs: `path.join(__dirname, "dist")` (baked shape), `icon.png`, `splash.html`, `preload.cjs`, `../dist/index.html`, `../resources` in dev, `require(<dist>/server.cjs)`, require of ./editorOpen.cjs and the other sibling .cjs modules
- [ ] server/index.ts: resources/bin and package.json resolved from process.cwd(); .env read from cwd
- [ ] server/testSupport/*.cjs fakes referenced by path from jobHarness.ts and exportHarness.ts

### E. Tooling that names paths
- [ ] audit/harness/app.cjs launches `electron/main.cjs`; make-stub-root.cjs and README mention server/index.ts and resources/bin; src/lib/persist.ts is named in comments
- [ ] docs/*.md name src/lib, src/components, src/context files
- [ ] CLAUDE.md names src/components/shell/BrandMark.tsx and the test commands
