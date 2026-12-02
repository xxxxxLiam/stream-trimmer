# Brief: Engine: Updates and sign-in — audit run 1 fixes (engine, data, security)

Owner: **Engine: Updates and sign-in** (Sonnet medium). Branch off `rebuild/canvas`, PR into `rebuild/canvas`, `[skip release]` in every commit subject, `npm run check` passes on the exact pushed tree.

Evidence: `docs/audit/run-1/areas/area-e/index.md` (all 15 findings with steps), re-check `docs/audit/run-1/verify/verify-e.md`, scripts `scripts/E/` and `scripts/verify-E/`, proof `proof/E/` and `proof/verify-E/`; open-failure text from `areas/B.md` B-4 and `verify/B.md`.

**Files you own for this brief** (main process and common only; the editor/handoff files `src/main/features/editor/**`, `src/main/ipc/editorHandlers.ts` and `fcpLook*` belong to the Engine handoff brief): `src/main/features/engine/**` (except channel export internals beyond E-15), `src/main/features/settings/**`, `src/main/ipc/settingsHandlers.ts`, `src/main/ipc/filesHandlers.ts`, `src/main/features/files/**`, `src/main/modules/windows/windows.ts`, `src/main/modules/logger/**`, `src/main/modules/maintenance/**`, `src/common/utils/redact.ts`, `src/renderer/index.html` (CSP meta only), `package.json` dependency sections.

## Bugs, grouped by root cause

### 1. Tool check never re-probes (E-1 major)
`toolStatus.ts:69-78` probes once per process and `:85-88` never re-probes a broken result, so one slow/failed first yt-dlp probe leaves the Start screen on "The download tools could not start" until relaunch, even after `/api/info` answers 200. Fix: a broken or timed-out result is re-probed on the next `/api/tools` call (with a short backoff), and a successful `/api/info` marks tools ready. The Renderer brief makes Try again actually ask again.

### 2. Plain errors from yt-dlp and files (B-4 major, engine half; E-9 minor; E-8 minor)
- **B-4** `/api/info` returns raw `fullErrMessage` (`routes/infoRoutes.ts:61`) and `utils/errors.ts:111-112` appends `exitCode=N`. Fix: map to a plain sentence and a kind (private, removed, age-restricted, members-only, live not started, region, no network, unknown) and never send raw text or exit codes to the UI; keep the raw text in the log.
- **E-9** Common real yt-dlp errors fall into "unknown / Try again", and a 403 is labelled "connection dropped". Extend the failure table with real yt-dlp strings (list in E.md).
- **E-8** `clip:save`/`file:save` return raw Node errors with stack lines and install paths. Return a plain reason ("The folder is full", "Clipr can't write to that folder").

### 3. Settings file safety (E-3 major, E-7 minor)
- **E-3** A truncated, `null` or NUL-filled `settings.json` becomes `{}` (`settingsStore.ts:115-116,126-133`) and the next write replaces it with defaults; the original survives only as an invisible `settings.json.corrupt-<hash>`. Fix: write atomically (temp + rename, which also stops power-cut truncation), keep the last good copy (`settings.json.bak`) and restore from it automatically when the main file is unreadable, and tell the renderer so it can show one line ("Clipr restored your settings from <time>"; the Renderer brief shows it).
- **E-7** `settings:set` accepts any key, any type, any size, and the allowed save folders are read from those same settings (a page can widen them to `/`). Fix: an allow-list of the `clipper.*` keys (inventory section 1), a size cap, and save roots that only change through the folder picker in main.

### 4. Window hardening (E-5 minor, E-6 minor)
- **E-5** No `will-navigate` handler (`windows.ts:106-110`) and no CSP: a navigation to a foreign page keeps `electronAPI`; a dropped link or `.html` likely navigates the window (unproven here). Fix: block navigation away from the app origin (`will-navigate`, `will-redirect`), and add a CSP that allows the app origin, the YouTube iframe/player hosts and the image hosts the app uses.
- **E-6** `shell.openExternal(url)` takes any scheme (`smb:`, `ms-msdt:`). Fix: `https:` only (plus `mailto:` if Help uses it).
- **E-2 (main half)** When the renderer process dies, the window stays blank and main only logs it (`modules/logger/logger.ts:130-135,164-169`). Fix: on `render-process-gone`, reload the window once and pass a "crashed" flag so the Renderer's new crash screen can show (Send report, Copy details).

### 5. Leftovers and hygiene (E-10 minor, E-11..E-15 polish)
- **E-10** Redaction misses a surname after a space, JSON-style `SAPISID`, `x-goog-visitor-id`, non-ASCII emails (`common/utils/redact.ts`; shapes in E.md).
- **E-11** The silent yt-dlp update runs a downloaded binary with no checksum, and the release-tag check is unanchored. Verify against the release's `SHA2-256SUMS` and anchor the tag regex.
- **E-12** Tighten the engine's `quality` and URL fields (E.md).
- **E-13** A SIGKILL of the app leaves yt-dlp running: kill children on exit and on start (pid file).
- **E-14** Build tools (`concurrently`, `postcss`, `typescript`, …) sit in `dependencies` and likely ship: move them to `devDependencies` (check electron-builder's `files` still packs what's needed). `npm audit --omit=dev` advisories are not reachable (E.md); re-run after the move and note the result.
- **E-15** The public build still carries the exporter's main-process half (`export:save`, `ytchan-` code), inert behind `owner:check`. Stub it out of the public bundle like the routes.

### Not in this brief
- The crash-report relay URL is empty (`src/renderer/src/features/help/utils/reports.ts:13`), so Send report can only ever keep reports. The relay service itself (Liam's own, holding the GitHub token) doesn't exist yet and needs hosting from Liam; Planning tracks that. Make the URL a build-time setting (env var read at build) so it can be filled in later without code changes, and leave the keep-and-retry path as it is.

## Definition of done
- Every ID above fixed; re-running `scripts/verify-E/` shows the expected behaviour.
- A test per fix in the main suites (`npm test`), e.g. toolStatus re-probe after failure, error mapping for each real yt-dlp string, corrupt settings restored from `.bak`, settings key allow-list, navigation blocked, openExternal scheme filter, redaction shapes, checksum mismatch refused.
- **Negative control for every fix:** revert, watch the test fail, restore. List each in the PR body. Several small PRs are fine.
- Reply to Planning: Full functional audit with the PR links when done.

## Addendum (area C, re-checked): save errors need codes (C-6 main half, minor)
`src/main/features/files/services/filesService.ts:56-63` returns a bare message on save failures, so the renderer reports a full or unwritable Clips folder as "YouTube stopped the download". Return a code (`DISK_FULL`, `FOLDER_NOT_WRITABLE`, `FOLDER_GONE`) with the plain reason (this pairs with E-8). The Renderer: Export and History thread shows it with Change folder. Test + negative control as above. Evidence `verify/C.md`, `scripts/verify-C/v6-folder-fail.cjs`.

## Addendum 2 (area A, re-checked)
- **A-1 engine half (with the blocker):** the signed-in `best` ladder in `src/main/features/engine/services/download/ytdlpOptions.ts:65-74` has no height cap, so a 4K source comes down at 2160p; spec is "MP4 at 1080p, or the highest the video has below that". Cap at 1080. The renderer will stop sending a stored campaign quality (Start, Settings and Help part 3); make the engine's default (1080, `schemas.ts:73`) the rule when signed in.
- **A-11 (minor):** the default Clips folder is `app.getPath("videos")/Clipr/Clips` and a Data folder is made for everyone (`src/main/features/system/services/systemService.ts:36-40`). Spec (decisions-current.md "Settings"): Downloads/Clipr, with campaign folders inside. Existing users keep their chosen folder.
Tests and negative controls as above; evidence `verify/A.md`.
