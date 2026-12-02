### E-9  Failure table misses common real yt-dlp errors, and mislabels a 403 as a dropped connection
- **Severity**: minor
- **Status**: confirmed (unit level; real YouTube not available)
- **Steps**: Run `scripts/E/e17-classify.ts`.
- **Expected**: Sign-in, age, region and rate-limit errors get their own row and fix; a 403 gets the "refused" row.
- **Actual**: These all come out as `unknown` / "Try again": "Sign in to confirm you're not a bot" (straight and curly apostrophe), "Sign in to confirm your age", "Video unavailable", region block, "Requested format is not available", "ffprobe and ffmpeg not found", `[Errno 13] Permission denied`, live/premiere not started, HTTP 429. `unable to download video data: HTTP Error 403: Forbidden`, the usual 403 wording, is classed `network_dropped` "Resume from 0%", so the dedicated refused row (`isForbidden`) can never fire for it. The pre-flight probe covers some sign-in cases up front, so the bot-check case is mid-download only.
- **Proof**: `proof/E/e17-classify.txt`
- **Suspected file**: `src/main/features/engine/services/segments.ts:479-490, 538`; `src/main/features/engine/services/download/failureResponse.ts:70`

### E-10  Redaction misses some identity and credential shapes
- **Severity**: minor
- **Status**: confirmed (unit level)
- **Steps**: Run `scripts/E/e08-redact.ts`.
- **Expected**: Copy/Send details carry no cookies, tokens or names.
- **Actual**: Leaks: surname after a space in the user name when the home dir is not supplied (`C:\Users\Jane Doe\` becomes `~ Doe\`; the main-process log reader supplies the exact home dir so it is covered there, the renderer-side redaction is not); JSON-style `"SAPISID":"..."`; `x-goog-visitor-id: ...`; non-ASCII email addresses; LAN IPs. Cookie rows, `Cookie:` headers, `Bearer`, signed googlevideo URLs, `--cookies` paths and emails were all removed. Live log through Read/Copy diagnostics showed no secret.
- **Proof**: `proof/E/e08-redact.txt`
- **Suspected file**: `src/common/utils/redact.ts:116-137`

### E-11  Silent yt-dlp update runs a downloaded binary with no checksum, and the release-tag check only looks at the start of the string
- **Severity**: polish (hardening; needs a hostile API response over TLS)
- **Status**: confirmed (unit level)
- **Steps**: Run `scripts/E/e09-toolupdate.ts` (tag `2026.11.23/../../../evil`).
- **Expected**: Anchored tag (`^\d{4}\.\d{2}\.\d{2}(\.\d+)?$`), checksum compared with yt-dlp's published SHA2-256SUMS before the file is executed.
- **Actual**: Tag accepted; final file name `yt-dlp-2026.11.23/../../../evil`, download URL contains `/../`. `downloadUrl()` in the app updater has the same unanchored pattern. The rest of the logic is sound: newer-version compare, offline and "does not run" results install nothing, a failed lookup does not use up the day, one shared run.
- **Proof**: `proof/E/e09-toolupdate.txt`
- **Suspected file**: `src/main/features/engine/services/toolUpdate.ts:78`, `src/main/modules/updater/updater.ts` (`releaseTag`)

### E-12  Engine request fields are looser than they look
- **Severity**: polish
- **Status**: confirmed
- **Steps**: See `scripts/E/e01-endpoints.cjs`.
- **Expected**: Only values the UI can send are accepted.
- **Actual**: `quality` is any string: a non-numeric value (`"1080]/best["`) skips the signed-in pre-flight (`Number(q) > 360` is false) and is pasted into the format selector (still one argv element, so no command injection). `/api/info` accepts channel, playlist and `youtube.com:8080` URLs (a real channel URL would make yt-dlp enumerate the channel; the renderer's own check blocks it, direct callers do not). `/api/download` accepts a 1 ms range. `file:exists` answers for any path. The SSE channel keeps one record per distinct `jobId` until a job ends. Shell metacharacters, `--exec`, `file://`, backslash, userinfo, look-alike hosts, 5 MB bodies (413), wrong verbs (JSON 404) and bad JSON (400 JSON) were all handled.
- **Proof**: `proof/E/e01-endpoints.txt`, `proof/E/e03-ipc.txt`
- **Suspected file**: `src/main/features/engine/utils/schemas.ts:60`, `src/main/features/engine/services/download/sessionPhase.ts:16`

### E-13  Force-quit leaves yt-dlp running
- **Severity**: polish
- **Status**: confirmed
- **Steps**: 1. Start a download (stub holds 25 s). 2. SIGKILL the app (Task Manager "End task" is the Windows equivalent). 3. Look for the child.
- **Expected**: No stray downloader.
- **Actual**: Graceful close left none; SIGKILL left the yt-dlp process running (it keeps writing into the temp folder until the stale sweep a week later).
- **Proof**: `scripts/E/e10-orphans.cjs` (output: `graceful-close orphans after: 0`, `sigkill orphans after: 1`)
- **Suspected file**: `src/main/features/engine/services/downloadJobs.ts:77` (children are spawned detached)

### E-14  `npm audit --omit=dev`: 12 advisories (2 critical, 7 high, 3 moderate); build tools sit in `dependencies`
- **Severity**: polish
- **Status**: confirmed for the list; "shipped in the installer" is likely (not packaged here)
- **Steps**: `npm audit --omit=dev` in the worktree.
- **Expected**: Nothing high or critical that the shipped app can reach.
- **Actual** (reachability judged from `out/main/engine.cjs`, which bundles only express, body-parser, send, zod and their deps):
  - critical `proxy-addr` (IP spoofing via trust-proxy subnet): in the bundle through express, but `trust proxy` is never set and `req.ip` is never read. Not reachable.
  - critical `shell-quote`: only via `concurrently`, a dev runner. Not in the bundle, not reachable.
  - high `body-parser` (invalid `limit` disables enforcement; trailing bytes after a compressed body): in the bundle. The limit is the valid `"100kb"`; the gzip DoS is reachable only by a local caller that passes the Origin/Host guard. Low.
  - high `zod` (memory with oversized constrained collections): in the bundle, but bodies are capped at 100 KB before parsing. Not meaningfully reachable.
  - high `postcss`, `browserslist`, `nanoid`, `source-map-js`; moderate `postcss-selector-parser`, `baseline-browser-mapping`: build-time only. Not reachable.
  - moderate `qs` (via express `req.query`): in the bundle, reachable by a local caller only.
  - Cause: `concurrently`, `postcss`, `autoprefixer`, `tailwindcss`, `typescript`, `tsx`, `@types/*` and the React/framer packages are listed under `dependencies`, so electron-builder will copy them into the asar although the engine and renderer are already bundled.
- **Proof**: `proof/E/npm-audit.json`
- **Suspected file**: `package.json` (`dependencies`)

### E-15  The public build still contains the exporter's main-process half
- **Severity**: polish
- **Status**: confirmed
- **Steps**: `grep -c "ytchan-" out/main/index.cjs out/main/engine.cjs`.
- **Expected** (inventory: "compiled out of public bundles"): no exporter code.
- **Actual**: Engine routes and the renderer UI are gone (no `/api/channel` strings in `out/` or `dist/`, the engine registers an empty stub, `build-shape.json` absent). But `export:save`, `saveExportFiles` and the `ytchan-` prefix ship in `out/main/index.cjs`, and the preload always exposes `isOwnerMachine`/`saveExport`. They are inert: `owner:check` ignores its arguments and answers false, and `export:save` returns "Could not save." for a non-owner. No secrets, tokens, relay URLs or credentials anywhere in `out/` or `dist/`.
- **Proof**: `proof/E/e03-ipc.txt` (`owner *`, `exportSave`), `scripts/E/e11-bind.cjs`
- **Suspected file**: `src/main/ipc/exportHandlers.ts`, `src/preload/index.ts:62`

## Unverified (needs real network, a Mac or Windows)
- Real YouTube info, formats, transcripts, dubbed tracks, sign-in; the 1080p ladder against real formats; real 403/429 behaviour (only unit-classified).
- The report relay: `REPORT_RELAY_URL` is `""` in this build, so every report is kept and none is ever sent; the relay accepting a report, and the later-launch retry succeeding, are untested. Kept reports are capped at 20 and the oldest silently dropped.
- Silent yt-dlp update against GitHub, and the auto-updater installing (unit logic only).
- Windows: the slow first-run yt-dlp probe behind E-1, reserved file names (`CON`) in `clip:save`, `taskkill` cancel.
- Native dialogs (`dialog:pickDirectory`, `pickFcpLibrary`, cookie file picker) and `file:startDrag` cannot be driven headless; their handlers were read, not run.
- Packaged installer contents (E-14 asar claim).

## Passed (proved working)
- Loopback-only listener; foreign Origin, `Origin: null`, rebinding Host, other port, and preflight all refused; static traversal returns the SPA page, not files.
- Body handling: 5 MB gets a JSON 413, bad JSON gets a JSON 400, wrong verbs get a JSON 404, unknown fields ignored, `__proto__` body harmless.
- URL validation: `file:`, `javascript:`, look-alike hosts, userinfo, backslash, control characters, shell metacharacters, `--exec`, non-ASCII and 5,000-char URLs refused; yt-dlp always gets the URL first, flags after, as separate argv elements.
- Range validation (negative, zero, reversed, over 600 s, over 20 segments, strings); out-point past the end of the video refused with a snap-to-end fix.
- Real-ffmpeg cut and join durations correct; MP4 h264/yuv420p/aac; fallback trim path correct; one retry after a tool-out-of-date error is covered by unit tests (not re-run).
- Concurrency, cancel (once, twice, after done, wrong id), twin jobs, resume from `.part`, cache usage and Clear never touch in-use or hand-off folders.
- Path safety on `clip:save`, `file:save`, `file:saveFiles`, `file:undoClip`: traversal, `..`, absolute names, symlink out of temp, outside-roots dirs, relative dirs all refused; no overwrite (" 2" suffix); undo refuses `/etc/passwd`, directories and non-strings.
- Cookie import: wrong site and expired refused, jar 0600, no cookie value in log, settings, or diagnostics, disconnect removes the jar.
- Diagnostics read/copy are scrubbed in main (exact home dir shown as `~`), reveal works.
- Settings: BOM and CRLF tolerated, atomic write, 300 concurrent writes and SIGKILL safe, 5,000-row bank and 5,000 downloads boot fast, old 4.x folder keys migrate.
- Updater policy and yt-dlp update logic behave as designed at unit level (see E-11 for the one gap).
