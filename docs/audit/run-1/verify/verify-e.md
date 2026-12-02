# Verify, run 1, area E (engine, data, security)

Worktree `/home/user/audit-wt/area-E` at `49c9a21`, stub root `/tmp/claude-0/audit/stub-E` (its `resources/bin` is what `node_modules/electron/dist/resources/bin` links to; checked). I used my own scripts, written from scratch, with a fresh launch and a fresh user-data dir for each case: `/mnt/project-files/audit/run-1/scripts/verify-E/` (`vlib.cjs` shared). Proof is in `/mnt/project-files/audit/run-1/proof/verify-E/`. One app instance at a time, and the stub was reset to healthy afterwards. No product code was changed.

Re-run any script from the worktree: `PATH=/tmp/claude-0/realbin:$PATH xvfb-run -a --server-args="-screen 0 1440x900x24" node /mnt/project-files/audit/run-1/scripts/verify-E/<script>` (`v6-relay.ts` runs with `npx tsx`).

| ID | Verdict | Final severity | Root cause (file:line) | Proof |
|---|---|---|---|---|
| E-1 | CONFIRMED | major (unchanged) | `src/main/features/engine/services/toolStatus.ts:69-78` (`started` flag: the probe runs once per process) and `:85-88` (`currentToolStatus` never re-probes a `broken` result); `useToolsStatusQueries.ts:40-43` (Try again only re-fetches the cached answer); `useStartController.ts:30` (the link is held while the status is not ready) | `proof/verify-E/v1-toolstatus.txt`, `proof/verify-E/v1-stuck-after-heal-tryagain-reload-paste.png`, `scripts/verify-E/v1-toolstatus.cjs` |
| E-2 | CONFIRMED (and wider than reported) | major (unchanged) | `src/renderer/src/shared/components/ErrorBoundary.tsx:23-47` (only Try again and Reload); `src/main/modules/logger/logger.ts:130-135, 164-169` (when the renderer process dies, this is only logged: no reload, no crash screen) | `proof/verify-E/v2-crash.txt`, `proof/verify-E/v2-crash-screen.png`, `scripts/verify-E/v2-crash.cjs` |
| E-3 | CONFIRMED | major (unchanged) | `src/main/features/settings/services/settingsStore.ts:115-116` (an invalid file becomes `{}`, with only a log line) and `:126-133` (`load()` boots on `{}`); nothing reaches the renderer | `proof/verify-E/v3-corrupt.txt`, `proof/verify-E/v3-truncated-boots-empty.png`, `scripts/verify-E/v3-corrupt.cjs` |
| E-4 | CONFIRMED | **major (raised from minor)** | `src/renderer/src/features/campaigns/hooks/CampaignContext.tsx:114-115` (`readSetting<string>` has no type check); throws at `src/renderer/src/shared/utils/campaigns.ts:316` (`f.clipsDir.trim()`) | `proof/verify-E/v4-clipsdir.txt`, `proof/verify-E/v4-clipsdir-number-crash.png`, `scripts/verify-E/v4-clipsdir.cjs` |
| E-5 | CONFIRMED | minor (unchanged; hardening) | `src/main/modules/windows/windows.ts:106-110` (no `will-navigate` or `will-redirect` handler on the main window); `src/renderer/index.html` (no CSP) | `proof/verify-E/v5-nav.txt`, `proof/verify-E/v5b-drop-control.txt`, `scripts/verify-E/v5-nav-drop.cjs`, `scripts/verify-E/v5b-drop-control.cjs` |
| E-6 | CONFIRMED | minor (unchanged; hardening) | `src/main/modules/windows/windows.ts:107-108` (`shell.openExternal(url)` with no scheme check) | `proof/verify-E/v5-nav.txt` |
| Relay | CONFIRMED: Send report can never send | belongs under E-2 (major); not a separate finding | `src/renderer/src/features/help/utils/reports.ts:13` (`REPORT_RELAY_URL = ""`) together with `:63` (`if (!url) return false`); the built `dist/assets` contains no relay URL | `proof/verify-E/v6-relay.txt`, `scripts/verify-E/v6-relay.ts` |

## E-1: a failed first tool probe locks the start screen until relaunch
CONFIRMED. In the control run (yt-dlp healthy), pasting a link leaves the start screen. In the fault run, yt-dlp fails its first `--version`. I then made yt-dlp healthy again and checked four ways out:
- `/api/info` answered 200.
- Try again still gave `broken`.
- Waiting 18 s still gave `broken`.
- A window reload still gave `broken`.

Pasting a link after all that still left the app on the start screen, with the link held in the box. Only a relaunch clears it.

Cause: the engine caches the first probe for the life of the process. The renderer's Try again only asks for that cached answer again. On a real Windows first run, the one-file `yt-dlp.exe` unpacking, or an antivirus scan that takes longer than the 10 s probe timeout, causes the same failure. The clipper cannot open any video until they quit the app. Major stands. It is not a blocker, because a relaunch fixes it.

## E-2: crash screen against the spec
CONFIRMED against decisions-current "Help, tips and reports". The spec asks for: reopen where you were, a one-line note, Copy details and Send report, and says "after a crash Clipr always offers Send report".

What the run showed:
- **Render throw:** the screen offers only Try again and Reload window, and shows the raw JS message (`e.clipsDir.trim is not a function`). It has no Send report, no Copy details and no reopen note. The Help button is not on screen. No report is queued (`clipper.pendingReports` stays null).
- **Renderer process death (new):** I killed the renderer with `forcefullyCrashRenderer()` on a working workspace. Six seconds later the window was still crashed (`isCrashed: true`, `capturePage` empty), so the user sees a dead, blank window. Main only logs the event (`logger.ts:130-135, 164-169`). Nothing reopens where the user was, and there is no crash screen at all.
- **Relay:** even if Send report were added, `REPORT_RELAY_URL` is `""` (`reports.ts:13`), so `sendToRelay` returns false without calling fetch. Every report is kept and none is ever sent.

This is not intended behaviour: the spec settles it. Major stands. A crash with no reliable way out and no way to report it is a core function broken. Fixing it needs both a crash surface that meets the spec and a relay URL; the relay itself is owned outside this repo.

## E-3: corrupt settings.json silently becomes an empty app
CONFIRMED with a real day's fixture (two campaigns and a bank). I tested three kinds of damage: the file cut at 60%, the file holding just `null`, and 64 NUL bytes (what a zero-filled file looks like after a power cut). In every case:
- The app boots to the first-run start screen.
- No text mentions lost or unreadable data.
- After one ordinary write, `settings.json` holds defaults (`campaigns: []`, no bank).
- The original survives only as `settings.json.corrupt-<hash>` in the user-data folder, which is not shown anywhere in the app.

Nothing is lost on disk, but to the clipper all their campaigns and their bank have vanished, with no message and no restore. Atomic writes make this rare. Major stands. It is not a blocker, because the bytes are kept and can be restored by hand.

## E-4: a wrong-typed clipsDir bricks the app (severity raised to major)
CONFIRMED, and wider than reported. `clipper.clipsDir` set to a number, an object, `true` or an array each crashes at boot, and both Try again and Reload crash again. A relaunch on the same file crashes again. The crash screen says "Your saved campaigns and settings are untouched. Try again", which does not help, because every button leads back to the same crash. With E-2, Help and Send report are not reachable either.

Variants:
- A legacy `clipper.saveDir` set to a number, with no clipsDir, also crashes at boot, but Try again recovers it.
- A campaign-level `clipsDir` number and a `dataDir` number are tolerated.

**How a real user could get there:** no shipped writer was found that does it. The 4.x `saveDir`/`saveDirs` writers and the current `writeSetting(KEY_CLIPS, next.clipsDir || null)` all write a string or null, and migration only copies string legacy values. The routes that remain:
- A hand edit, a sync or backup tool merging the file, or a future version writing a richer shape followed by a downgrade.
- Any renderer bug: `settings:set` accepts any type (E-7), so one wrong write bricks the app permanently.

Why major and not minor: when it happens, the app cannot be used at all and there is no in-app way out. The impact is blocker-level, but how often it can happen keeps it at major. Valid JSON with a wrong type never reaches the E-3 corrupt-file path, so nothing resets it.

## E-5 / E-6: no navigation guard, no CSP, window.open passes any scheme
CONFIRMED from scratch:
- `window.open` hands `smb://attacker/share/x.exe`, `ms-msdt:/id` and `about:blank` to `shell.openExternal`; `file:` and `javascript:` do not reach it.
- No CSP, neither as a meta tag nor as a header.
- `location.href` to a foreign origin loads a page that has `electronAPI` (with `setSetting` as a function) and `__API_BASE__`.

**Can content the app renders reach these sinks?** I found no route.
- Transcript text, video titles, comments, markers and help are rendered as React text. No `dangerouslySetInnerHTML`, no linkify, and no `<a href>` anywhere in transcript, help, markers or workspace.
- The only `window.open` callers build `https://www.youtube.com/watch?v=${id}` or `https://www.youtube.com/signin`, so the origin is fixed.
- The update pill's `href` comes from `updater.ts:50-58`, which always starts with `https://github.com/<owner>/<repo>/`.

So untrusted text cannot create a clickable link today, and both stay **minor (hardening)**.

Two notes for whoever fixes these:
1. **Drag and drop (likely, unverified headless).** The app has no global `dragover`/`drop` handler (CDP `getEventListeners` on `window` and `document` found none) and no `will-navigate` guard. In Electron, dropping a link or a downloaded `.html` onto a window normally navigates it, and a dropped page would keep `electronAPI`. A clipper dragging a link from their browser is a realistic action. I could not prove it: CDP `Input.dispatchDragEvent` did not navigate even a plain control page (`v5b-drop-control.txt`), so this harness cannot produce a real OS drop. Check it on a desktop.
2. **YouTube's script runs with the bridge.** The main frame loads `https://www.youtube.com/iframe_api` (`useYouTubePlayerController.ts:10`) as a script in the top frame that holds `electronAPI`. Without a CSP nothing limits what that script can do. It is a trusted third party over TLS, so this is not a finding, but a CSP plus a `will-navigate` allow-list is the fix for both.

## Severity summary after verification
E-1 major, E-2 major, E-3 major, E-4 major (was minor), E-5 minor, E-6 minor. All six reproduced; none is a false alarm or a harness artefact. Not verified against real YouTube; the relay could not be tested because no URL exists in the build.
