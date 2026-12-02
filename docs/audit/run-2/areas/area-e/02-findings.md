## Findings

### E2-1  Failed clip row promises "Clipr is updating its download tools and will try once more" for errors that never update or retry
- **Severity**: minor
- **Status**: confirmed
- **Steps**:
  1. Seed a workspace with a 20 s range and a clips folder; set the stub to `failDownload:true` with stderr `ERROR: [youtube] x: Video unavailable. This video has been removed by the uploader` (or the bot-check, a 403, a 429, or "Requested format is not available").
  2. Launch, press Ctrl+Enter, wait 60 s.
- **Expected**: The row names what happened in a plain sentence and offers a real next step; it only says the tools are being updated when an update retry is actually running (`clipRowState.ts`: `RETRY_SENTENCE` is for `retrying`). After the engine's one retry is spent, Retry plus Copy details.
- **Actual**: Every non-tool failure arrives as `{state:"failed", retrying:false}`, but `rowFailure()` turns that into `attempts:1`, so `failureCopy` prints "YouTube stopped the download. Clipr is updating its download tools and will try once more." and it stays that way indefinitely; nothing updates and nothing retries. A removed video, a bot check (which needs sign-in) and a 429 all read the same. After the engine does retry for the "engine behind" error the row becomes "YouTube stopped the download." with Retry only, and no Copy details (`FailedRow` renders it only when `failure` details exist).
- **Proof**: `proof/E/s08-forbidden.png`, `proof/E/s08-engineBehind.png`, `proof/E/s08-ytdlp-errors-ui.txt`, `scripts/E/s08-ytdlp-errors-ui.cjs`
- **Suspected file**: `src/renderer/src/features/clips/utils/clipFailure.ts:34-56` (`rowFailure` and `failureCopy` ignore `retrying:false`), `src/renderer/src/features/clips/components/FailedRow.tsx:46-58`. (Overlaps area C's Export rows; the table that feeds it is in `src/main/features/engine/services/segments.ts`.)

### E2-2  A second renderer crash within 60 s leaves a dead blank window
- **Severity**: minor
- **Status**: confirmed
- **Steps**:
  1. Launch on a workspace. Kill the renderer process (`forcefullyCrashRenderer`). The window reloads on the crash screen; press Reopen Clipr.
  2. Kill the renderer again within 60 s.
- **Expected**: The person still gets the crash screen (Send report, Copy details) or at least a way out; "nothing lost, a clear next step".
- **Actual**: `createCrashRecovery` returns "leave" inside `RELOAD_WINDOW_MS`, so `webContents.isCrashed()` stays true: a blank unresponsive window with no screen, no buttons; only closing and reopening the app helps. Realistic for an out-of-memory crash on a long source.
- **Proof**: `proof/E/s05-crash-screen.txt` (last line), `scripts/E/s05-crash-screen.cjs`
- **Suspected file**: `src/main/modules/windows/crashRecovery.ts:25-31`, `src/main/modules/windows/windows.ts` (render-process-gone handler)

### E2-3  Settings that cannot be restored are still lost silently (no `.bak`, deleted file, `{}`, only unknown keys)
- **Severity**: minor
- **Status**: confirmed
- **Steps**:
  1. Start with a full settings.json and no `.bak` (first day), cut the file at 60%, launch. Or: with a good `.bak`, delete settings.json (or write `{}`), launch.
  2. Look at the screen.
- **Expected**: Run 1 E-3: tell the person their saved work could not be read and where the kept copy is, or restore it. A good `.bak` should also be used when the file is missing or emptied.
- **Actual**: First-run screen, no campaigns, bank or videos, no notice; `settingsRestoredAt` is null. The damaged file is kept as `settings.json.corrupt-<hash>` (never mentioned in the app). A missing file, `{}` and `{"foo":1}` do not reach the `.bak` path at all (it only runs for unparseable or zero-length text), and `{"foo":1}` lets the next write replace the good `.bak` with that. Restoring with a `.bak` works (story 2).
- **Proof**: `proof/E/s02-corrupt-restore.txt` (rows with `bak=N`), `proof/E/s12-missing-and-empty-object.txt`
- **Suspected file**: `src/main/features/settings/services/settingsStore.ts:99-123` (`readFileChecked`: ENOENT and "ok but empty/unknown" skip `readBackup`; `restoredAt` set only on the restore path)

### E2-4  A settings value over 2 MB is refused and the renderer never finds out
- **Severity**: minor
- **Status**: likely (refusal confirmed over IPC; the in-app loss follows from the code)
- **Steps**:
  1. `window.electronAPI.setSetting("clipper.bank", <~2.2 MB value>)`: answers `{ok:false}`, disk keeps the old value. A ~1.9 MB value is accepted.
  2. In the app, `persist.ts:writeSetting` caches the value in memory and calls `void a.setSetting(...)`, ignoring the result.
- **Expected**: Nothing the clipper adds is lost silently; "bank, campaigns, workspaces, downloads grow with use" (inventory).
- **Actual**: A bank of roughly 6,500+ moments (about 300 bytes a row) or equally large `workspaces` stops saving: the page shows the new rows until the next launch, then they are gone, with no message. Downloads are capped at 200 rows so only the bank and workspaces can reach it. Far from a normal clipper's day, but the failure is silent and total for that key.
- **Proof**: `proof/E/s11-settings-writes.txt` (value cap row), `scripts/E/s11-settings-writes.cjs`
- **Suspected file**: `src/main/features/settings/services/settingsKeys.ts:48` (`MAX_VALUE_BYTES`), `src/renderer/src/shared/utils/persist.ts:55-62`

### E2-5  Bad file names and empty data are reported as "That folder can't be used"
- **Severity**: polish
- **Status**: confirmed
- **Steps**: `saveClip` with a 300-character file name, a name containing NUL, or `saveFile` with no `data`.
- **Expected**: A sentence that names the real cause (the name is too long or not allowed).
- **Actual**: `{code:"FOLDER_GONE", error:"That folder can't be used. Choose another folder."}`, so the person is told to change a folder that is fine. Auto names are two words, so this needs a long hand-typed name.
- **Proof**: `proof/E/e03-ipc.txt` (`clipSave nul`, `clipSave huge`, `fileSave nodata`, `fileSave winname`)
- **Suspected file**: `src/main/features/files/services/saveError.ts:25-26` (`ENAMETOOLONG|ERR_INVALID_ARG|null bytes` mapped to FOLDER_GONE)

### E2-6  A valid report can be larger than the relay's 32 KB cap and is then never delivered
- **Severity**: polish
- **Status**: confirmed (sizes computed with the real `buildReport` against the relay's own limits; end-to-end 413 not run)
- **Steps**: Run `scripts/E/s13-report-size.ts`.
- **Expected**: Whatever the app builds, the relay accepts.
- **Actual**: Typical report is 3.5 KB. At the per-field caps the JSON is 37 KB with quote-heavy log lines, 33 KB with Windows paths, 84 KB with Japanese text: the relay answers 413, the app keeps it, retries on five launches, and drops it silently. Copy details still works.
- **Proof**: `proof/E/s13-report-size.txt`
- **Suspected file**: `src/main/features/reports/services/reportBuild.ts:36-50`, `relay/src/handler.ts:25`

### E2-7  Reports kept by older builds in `clipper.pendingReports` are never sent
- **Severity**: polish
- **Status**: confirmed (no reader of the key remains)
- **Steps**: Seed `clipper.pendingReports` with an old kept report; launch with a working relay.
- **Expected**: Reports a person already pressed Send on are carried to the new queue.
- **Actual**: The key stays in settings.json untouched (story 1); `grep pendingReports src` finds only the allow-list entry. Earlier builds had no relay address, so every report they took is in that list.
- **Proof**: `proof/E/s01-fullseed-relaunch.txt`, grep in the steps above
- **Suspected file**: `src/main/features/reports/services/reportService.ts` (no import of the old list), `src/main/features/settings/services/settingsKeys.ts:36`

### E2-8  Client-side redaction still leaks a UNC path
- **Severity**: polish
- **Status**: confirmed (unit level)
- **Steps**: `npx tsx scripts/E/e08-redact.ts`.
- **Expected**: Copy details carries no names.
- **Actual**: `\\fileserver\home\jane\x.mp4` is unchanged by `redact`. Sent reports are also stripped on the relay (`WIN_ANY`), so only Copy details is affected.
- **Proof**: `proof/E/e08-redact.txt`
- **Suspected file**: `src/common/utils/redact.ts`

## Unverified (needs real network, a Mac or Windows)
- **Relay in production**: the shipped build has `RELAY_URL = ""` (`relayConfig.ts:10`), so today every Send report is only queued. Before release: deploy `relay/dist/worker.js`, set the `GITHUB_TOKEN` secret (Issues read/write on stream-trimmer only), put the address in `relayConfig.ts`. Not tested: real Cloudflare (the per-address limit is an in-memory map per isolate, so it is only approximate across isolates), real GitHub label creation and issue filing, `CF-Connecting-IP`.
- The real YouTube player under the CSP (script from `www.youtube.com`, frames, thumbnails from `*.ytimg.com`): the policy allows each origin the code names, no CSP violation occurs in the loop, and the iframe script and thumbnail requests got as far as the network (refused by the egress proxy), so the CSP did not block them; the playing video itself needs a desktop with YouTube.
- Real yt-dlp error strings beyond the unit table; the one-retry-after-update path against real GitHub; the checksum against the real `SHA2-256SUMS`; auto-updater installing.
- Windows: orphan reaping with `tasklist`/`taskkill`, `CON`-style file names, a slow first-run `yt-dlp.exe` probe, a UNC or unplugged-drive Clips folder (on Linux `mkdir -p /proc/nope` hangs Node forever, an environment quirk, so I did not use it).
- Drag-and-drop of a link or file onto the window (needs a real OS drop; the guard is on `will-navigate`, which a real drop triggers, and foreign `file:`/`http:` targets are refused there).
- Cutting and joining correctness (stock stub ignores sections; areas B/C).
- `app.getVersion()` reads as the Electron version when run unpackaged, so the report's `appVersion` here is `33.4.11`.

## Passed (proved working)
- Settings: every key the app writes is on the allow-list (static scan of all string keys used with `writeSetting`/`setSetting`, plus a runtime rewrite of all of them), 300 concurrent writes keep order and neighbours, SIGKILL mid-burst leaves a parseable file with a `.bak`, `null` deletes, `__proto__` and unknown keys refused, BOM tolerated, `.bak` restore with a one-line notice that does not return on the next launch.
- Window: navigation, redirect and form post cannot leave the app origin; only `https:` and `mailto:` reach the OS; CSP blocks foreign fetch, script and frame and breaks nothing in the clip loop (fonts bundled, thumbnails and engine calls fine).
- Tools: re-probe on Try again, no relaunch needed; slow probe handled with "Opening…".
- Crash screen: Reopen, Send report (consent only on press, single send), Copy details (redacted), both for a render error and for a dead renderer; settings intact after Reopen.
- Relay: 11/11 unit tests; built worker equals the source; 403 without the client header, 405, 404, 400 (bad JSON, extra keys, wrong kind, empty error, over-cap fields, 51 log lines, array, null), 413 over 32 KB, 429 on the sixth report from one address within an hour, another address unaffected; duplicate crash becomes a comment; identity stripped again on the server (home path, email, video link, `Cookie:`); code fences safe against injected fences and `@` mentions; no token anywhere in `out/` or `dist/` (pattern scan for `ghp_`, `github_pat_`, keys, private keys, `workers.dev`, `GITHUB_TOKEN`); the app sends exactly `kind,note,error,appVersion,os,log` and the `X-Clipr-Client` header.
- Report queue: kept on a failed send, sent and emptied on the next launch, five failed launches then dropped.
- Update: checksum required, mismatch, missing line and failed fetch install nothing; tag anchored.
- Engine: loopback only, foreign Origin/Host refused, URL validation, `quality` refused unless `best` or a number, channel and playlist URLs refused, 1 ms ranges refused.
- Cookies: wrong site and expired refused, CRLF accepted, jar 0600, no secret in log, settings or diagnostics, Disconnect removes the jar.
- `npm audit --omit=dev`: 0 vulnerabilities.
