# Engine brief 2: Updates, sign-in check and the Symbols window
Title: "Engine: Updates and sign-in". Owner: Engine. Starts: now; nothing blocks it. Rules: docs/briefs/renderer-rebuild/00-common-rules.md (branches, [skip release], `npm run check`, negative controls). PRs go into `rebuild/canvas`, never main. Decisions: docs/briefs/renderer-rebuild/01-late-decisions.md and docs/plans/workspace-decisions/index.md ("App update ready, final", "Failed clip download", "Sign-in ask placement", "Wrong cookies file", "Symbols and phrases").

## What exists (main, checked 24 Nov)
An updater is already wired: `src/main/modules/updater/autoUpdater.ts` (electron-updater, feed = releases in the public xxxxxLiam/clipr repo, latest*.yml from electron-builder), `src/main/features/updates/services/updatesService.ts`, `src/main/ipc/updaterHandlers.ts`. It downloads and installs in place on Windows and Linux. On macOS it only offers the installer, because the Mac build is unsigned (`canInstallInPlace`). It also shows a native `dialog.showMessageBox` asking to restart, and calls `checkForUpdatesAndNotify` (an OS notification). Don't rebuild it; change it.

## 1. App updates, to the approved behaviour
- Respect the Settings toggle "Update automatically" (on by default; store it with the other settings, and expose it over IPC for R3's Settings row). Off = no automatic download; nothing else changes.
- Remove the native restart dialog and the OS notification. No dialog of any kind.
- When an update has downloaded, send one typed IPC event (e.g. `updateReady {version}`) that R2's "Restart to update" pill reads, plus a `restartToUpdate` call. It installs on quit by itself (`autoInstallOnAppQuit`).
- Never restart while a clip is being made: `restartToUpdate` waits until the queue is idle (or refuses with a reason the pill can use), and quit-install is held while a clip is in progress.
- macOS (unsigned), DECIDED (Liam, card, 24 Nov): the same pill reads "Get version <x>" and opens the download for the new installer (the existing `downloadUrl`). Nothing installs in place. Send `updateReady {version, mode: "restart" | "download", url}` so R2 shows the right label.
- Tests: toggle off means no download; the restart is held while a clip is in progress; no dialog is called (a test that fails if `dialog.showMessageBox` is reached).
- Not verifiable in the cloud against a real release. Test with a local feed (e.g. a generic provider pointing at a temp folder with a fake latest.yml), and say so in the PR.

## 2. Download tools update themselves silently (flow 7)
When a download fails with the "tools out of date" class of error (the regex in `src/main/features/engine/services/segments.ts` around line 489 already detects it), Clipr updates yt-dlp in the background, then retries that clip once. It shows nothing during the update except the Export row's approved sentence ("Clipr is updating its download tools and will try once more."). One retry only, with no loop (a test). Also a quiet background check on launch, at most once a day. Use the tool-status endpoint from PR #33. Emit row states for R6: `failed {reason, retrying}`, `failed-final {reason}` (then Copy details shows), `no-space`, `cannot-download {private|...}`. Not verified against real YouTube.

## 3. Sign-in signal and the cookie check
- A signal for R2's footer: "low quality without sign-in" (true when no browser sign-in was usable and clips would come out at low quality). Clears once signed in, and comes back if YouTube later ends the session.
- Accept a dropped cookies.txt (extend `cookieJar.ts`) and return one of the approved reasons for R3's Help page: made on google.com not youtube.com, signed out when exported, session ended (too old), not a cookies file. Unit tests for each reason with sample files (no real cookies in the repo).

## 4. Symbols and phrases window
A small (~396px) frameless window that always stays on top (`alwaysOnTop`, shown on every Space and desktop), opened from the Copy menu (R5 builds its content and calls an IPC `openSymbols`). One instance only; Esc closes it. R5 owns the content.

Tell R2, R3, R5 and R6 (by thread) the IPC names as soon as each PR is up, so they can switch their fixtures over.
