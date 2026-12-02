# Migration plan and `server/` decision

Written before any file moves. Spec: Electron File Structure Guide (process-first, electron-vite convention) plus Liam's thread brief. `R` below means `src/renderer/src`.

## The `server/` decision: option (a), a main-process feature at `src/main/features/engine/`

What the code does today, from reading it:
- The Express app is not a separate process. `electron/main.cjs` calls `require()` on the bundled `server.cjs` inside the main process, and captures the `http.Server` handle for shutdown. No fork, no utility process.
- It is bundled on its own by `scripts/build-server.cjs` (esbuild), and the same source runs standalone under `tsx` for `npm run dev:server`, with Vite proxying `/api` to it.
- It already depends on main-process code (`electron/machineId.cjs`), and 10 of its test files test `electron/*.cjs` modules.

Trade-offs:
- (a) feature in main: matches reality (it runs in the main process), needs no behaviour change, keeps both the esbuild bundle and the standalone `tsx` entry pointing at one `index.ts`. Cost: one very large feature folder, which I split into `routes/`, `services/`, `utils/`.
- (b) utility-process entry beside the code that forks it: the guide's recommendation applies only when something is forked. Nothing is. Making it a utility process changes the process model, the shutdown path and the packaged layout, which is a behaviour change.
- (c) separate top-level tree: breaks "open any folder and know which process runs it", and the engine would import main code across a tree boundary that the new import rule forbids.

Decision: (a). The engine entry stays an `index.ts` that exports exactly the names `server/index.ts` exports today (`isYouTubeUrl`, `appCookieFile`, `resolveCookieOptions`, `requestAllowed`, `localTrimArgs`, `errorResponseFor`), so tests and the bundler keep one stable entry.

## Other decisions that follow from the guide

- **Compile step for main and preload** (Liam chose TypeScript): `scripts/build-main.cjs` bundles `src/main/index.ts` and `src/preload/index.ts` with esbuild (already a dependency) into `out/main/index.cjs` and `out/preload/index.cjs`. The engine bundle is still built by `scripts/build-server.cjs`, now into `out/main/engine.cjs`. No electron-vite migration (it would replace the Vite and packaging setup, a bigger change than a restructure).
- **No router** (project rule): `App.tsx` is the one page, so it becomes `R/routes/App.tsx`.
- **Context providers** are hooks-with-a-component, so they live in a feature's `hooks/`.
- **Placement** by consumer: one feature uses it, it lives in that feature; two or more features in one process, that process's `shared/`; two or more processes, `src/common/`. I compute the fan-in from the real import graph rather than guessing.
- **Folder names**: camelCase, as for files.
- **Tests** move with the file they test. Cross-process tests (they import the other side to prove both agree) stay where their subject is and are exempt from the boundary lint rule. Production code gets no exemption.
- **Root `tsconfig.json`** stays a real, all-inclusive config so the release workflow's `npx tsc --noEmit` still checks everything. `tsconfig.node.json` and `tsconfig.web.json` add the boundary-enforcing split. `release.yml` is not edited.
- **`npm test`** today runs `server/*.test.ts` and that list is what the release workflow gates on. After the move it becomes `src/main/**/*.test.ts` (engine and main-side tests; all pass today). The renderer suites run in `npm run check`, which also holds the failing baseline tests out of the release gate, as now.
- `electron/editorOpen.test.cjs` (8 tests) is outside both baseline commands. It stays `.cjs` so the counts do not change, and I run it separately before and after.

## Mapping, directory by directory

| Current | Destination | Why |
|---|---|---|
| `electron/main.cjs` (1,015 lines) | `src/main/index.ts` (lifecycle only) + `src/main/modules/windows/` (splash, main window) + `src/main/modules/engineHost/` (free port, start engine) + `src/main/modules/updater/` (auto-updater wiring) + `src/main/ipc/*Handlers.ts` + feature services | The file has five seams already: settings, updater, backend start, windows, lifecycle, and one 470-line `registerIpc`. Lifecycle is the only thing that stays in `index.ts` |
| `electron/preload.cjs` | `src/preload/index.ts` | The bridge, nothing else. Named one-file-folder exception |
| `electron/editorOpen.cjs` | `src/main/features/editor/services/` + `src/main/ipc/editorHandlers.ts` | It registers its own IPC today; handlers split from logic |
| `electron/cookieFile.cjs`, `cookieState.cjs`, `youtubeSession.cjs`, `defaultBrowser.cjs` | `src/main/features/youtube/services/` | One topic: YouTube sign-in and browser cookies |
| `electron/exportSave.cjs` | `src/main/features/exports/services/` | Saving exported files |
| `electron/settingsStore.cjs` | `src/main/features/settings/services/` | Persistent settings |
| `electron/ownerCheck.cjs` | `src/main/features/owner/services/` | Owner gate (main only) |
| `electron/machineId.cjs` | `src/main/shared/services/` | Used by `owner` and by the engine's channel routes: two features |
| `electron/pathSafety.cjs`, `redact.cjs` | `src/main/shared/utils/` | Used by several main features |
| `electron/logger.cjs` | `src/main/modules/logger/` | Infrastructure |
| `electron/updater.cjs`, `updateCheck.cjs` | `src/main/modules/updater/` | Infrastructure |
| `electron/icon.png`, `splash.html` | `resources/` | Files main reads at runtime, per the guide |
| `server/index.ts` (2,844 lines) | `src/main/features/engine/{index.ts, routes/, services/, utils/}` | Option (a). Seams: binaries and yt-dlp resolution, per-run diagnostics, cookie options, origin guard and app setup, error helpers, then one route group per URL family, download job registry, progress channels |
| `server/channelRoutes.ts` (1,226 lines), `channelRoutes.stub.ts` | `engine/routes/channelRoutes.ts` (thin) + `engine/services/channelExport/` | Helpers, job channel, listing and the 570-line handler are already separable; the build-time stub alias path updates with them |
| `server/{cookieJar,csv,quality,resumeCache,segments,youtubeAuth}.ts` | `engine/services/` (or `utils/` when pure) | Engine internals |
| `server/testSupport/` | `engine/testSupport/` | Test harness for the engine |
| `server/*.test.ts` | beside the module they test (engine tests in `engine/`, tests of former `electron/` modules in their feature) | Tests live with their subject |
| `src/main.tsx`, `styles.css`, `vite-env.d.ts` | `R/main.tsx`, `R/styles.css`, `R/vite-env.d.ts` | Renderer entry. Ambient IPC types (`ElectronAPI`, `UpdateStatusPayload`) leave `vite-env.d.ts` for `src/common/ipc/` |
| `src/App.tsx` | `R/routes/App.tsx` | The single page |
| `src/components/*` (48 files, flat) | `R/features/<name>/components/`, with app-wide pieces in `R/modules/layout/` and `R/shared/components/` | Grouped by feature: `campaigns`, `workspace`, `player`, `clips`, `transcript`, `downloads`, `handoff`, `channelExport`, `youtubeConnection`, `help`, `updates` |
| `src/components/shell/*` | `R/modules/layout/` (header, footer, columns, icons) and `R/shared/components/` (CentredDialog, BrandMark) | Layout is infrastructure. What several features import is shared |
| `src/context/*` | the owning feature's `hooks/`; `ClipperContext` to `R/modules/clipper/` | A provider is a hook plus a component |
| `src/hooks/*` | owning feature's `hooks/`, or `R/shared/hooks/` when two or more features use it | By fan-in |
| `src/hooks/useClipper.ts` (964 lines) | `R/modules/clipper/` split into the composing hook plus extracted helpers | App-wide controller used by 21 components |
| `src/lib/*` (39 files) | owning feature's `utils/`, or `R/shared/utils/` by fan-in (`clip`, `segments`, `persist`, `ownerGate`, `bank` are used by many) | Same rule |
| (new) | `src/common/ipc/` (channel names, `ElectronAPI`), `constants/` | Only what main, preload and renderer genuinely share |
| `index.html` | `src/renderer/index.html` | electron-vite default entry; `vite.config.ts` sets `root` |
| `build/`, `scripts/`, `docs/`, `audit/`, `public/`, `.github/` | unchanged (`public/` moves under the renderer root if Vite needs it there; `audit/` and `docs/` get path updates) | Already outside `src` |
| `resources/bin` (generated, gitignored) | unchanged | Already correct |
| `electron/dist/` (generated, gitignored) | `out/` (add to `.gitignore`) | Compiled main, preload and engine |

Per-file destinations are generated from the real import graph at the move step and listed in the execution log.

## Order of work

1. Split the four oversized files in place along their seams (each its own commit).
2. Move main and engine, then preload, then renderer (each its own commit, scripted import rewrite).
3. Add `src/common/`, the split tsconfigs, the lint rule and `npm run check`.
4. Write CLAUDE.md.

Typecheck and the full suite run after every commit. `[skip release]` is in every subject.

## Limits I will state at the end

Not verifiable in this session: a packaged build, auto-update, the macOS handoff, and real YouTube. The audit harness needs the Electron binary, which may not download here; I will try and say which it was.
