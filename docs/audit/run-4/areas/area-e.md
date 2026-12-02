# Run 4, area E: engine, data and security

Build under test: `rebuild/canvas` at `f5365db`, worktree `/home/user/audit-wt/area4-E`, stub root `/tmp/claude-0/audit/stub4-E`. No product code changed. Not verified against real YouTube. Time box about 60 minutes; what did not get done is under "Not covered in run 4".

## Scope covered
Run 3 re-checks (E2-2 fallback page, E2-7 legacy reports, E-15, E3-1, E3-2, E3-3), streak-2 items (settings restore, nav guard, openExternal, IPC confinement, wrong-shape boot, redaction, failure sentences, orphan reaping, npm audit), the files changed since run 3 (`folderCheck`, `filesHandlers`, `crashRecovery`, `windows.ts`), and new long-session stories with the stub: clips made with real ffmpeg, Stop making it, failure then Retry, force-kill mid-clip, quit mid-clip.

## How I ran it
Real packaged-shape app under `xvfb-run`, one instance at a time. Run 3 scripts copied to `run-4/scripts/E/` and re-pointed; new scripts `e07`, `n03b`, `s20`, `s21`, `s22`, `blockfetch.cjs`. Unit tests: `folderCheck`, `crashRecovery`, `crashFallback` 18/18 pass.

Network safety: every script that can reach Send report calls `blockNet(a)` (replaces the main process `fetch` before any press); the crash script recorded the one attempted call to `https://clipr-relay.liam-0d1.workers.dev/report`, blocked, report queued. One slip to own up to: `e07` (legacy reports) launches with old reports queued, and the launch-time retry runs before any script can patch `fetch`; my `NODE_OPTIONS` preload did not load in Electron. The retry showed `attempts:1` and the reports stayed queued, so the sandbox refused it and nothing reached the relay. Anyone re-running `e07` with the network open would send the two seeded dummy reports to the live relay. Do not.

Stub change (audit scaffolding in /tmp, copy at `scripts/E/stub-yt-dlp-sections.js`): the stock stub copies the whole 30 s fixture for every segment, so a multi-segment join of different lengths is (correctly) refused by the length check. My copy honours `--download-sections` with ffmpeg, and `holdMs` now applies only to real downloads unless `holdProbe` is set.

## Run 3 findings

| ID | Run 3 | Run 4 verdict | Proof (one line) |
|---|---|---|---|
| E3-1 shell and dialog in the page three times | minor | **fixed** | `n03`: 1 dialog, 1 `#ui-start-fresh`; the 3 `<main>` are keep-alive screen layers, the 2 hidden ones `display:none` (`n03b-mains.txt`), so no duplicate landmark reaches a screen reader. `n01`: Esc leaves the dialog open, 2 buttons. |
| E3-2 crash screen not shown | withdrawn | **confirmed not a bug** | `s05` records navigations: `?crashed=1` is loaded, then the page clears it itself (`.../?crashed=1`, `LOAD:...?crashed=1`, `.../`). The "Clipr closed unexpectedly. Your work is back. Send report / Copy details" banner shows. `s05-crash-screen-tail.txt` |
| E3-3 `checkFolder` any path | polish | **fixed** | `n02`: `/tmp`, `/etc`, `/etc/passwd`, `/nonexistent` all `{ok:false,problem:"refused"}`; no probe files left in `/etc`. |
| E2-2 second crash within 60 s = dead window | minor | **fixed (now driven)** | `s05`: second forced renderer crash within 60 s leaves one window on a static `data:text/html` page reading "Clipr hit a problem". `s05-crash-screen-tail.txt` |
| E2-7 old `pendingReports` never sent | polish | **fixed (now driven)** | `e07`: two old reports plus junk entries (null, 7, no id) become `old-old1`, `old-old2` in `pending-reports.json`, path and email redacted (`~\Videos from <email>`), legacy key cleared (null). `e07-legacy-reports.txt` |
| E-15 exporter remnants | polish | **partly fixed (unchanged)** | `export:save` still exists and answers `{"ok":false,"error":"Could not save."}`; `owner:check` false; one `EXPORT_PREFIX = "ytchan-"` left in `out/main/engine.cjs:31075`; no `api/channel` string in `out/main`. Inert. |

## Streak re-checks

| ID | Streak before | Verdict | Proof |
|---|---|---|---|
| E-1 tools probed once (major) | 2 | **not re-run** (the `s04` script was never carried into run 3; `GET /api/tools` is covered by the endpoint pass only) | n/a |
| E-2 crash screen (major) | 2 | **fixed** | `s05` render-throw and process-death halves, Copy details redacted (`~\AppData`, `<email>`, `Cookie: <redacted>`), Send report queues with "Saved. Clipr will send it when it can." |
| E-3 corrupt settings | 1 | **fixed** | `s02`: truncated, null, array, with and without `.bak`; notice text per case; `.corrupt-<hash>` copy kept. `s12`: deleted, `{}`, only-unknown-keys all restore with notice. |
| E-4 wrong-typed values | 2 | **fixed** | `e06`: 25 wrong-shape seeds, all `crash:false`. |
| E-5 nav guard and CSP | 2 | **fixed** | `e04`: form post and link click stay on the app URL, one window, CSP present. |
| E-6 openExternal schemes | 2 | **fixed** | `e04`: only `https://example.com/A` and `mailto:` reached the OS. |
| E-7 settings key list and cap | 2 | **fixed** | `e03` unchanged vs run 3 (diff shows only temp-dir names). `s11`: 1.9 MB and 2.1 MB values accepted (cap 16 MB), 2400 rows on disk. |
| E-8 raw Node errors from save | 2 | **not re-run** (no script in the run 3 set) | n/a |
| E-9 failure table | 1 | **fixed** | `s08`: bot check, 403, 429, no format, no ffmpeg, disk full, unavailable, engine behind, garbage each give their own plain sentence and a next step (Sign in / Retry / Copy details / Change folder / Show video in browser); no raw text leaked. |
| E-10 redaction | 1 | **fixed** (run 3 `e08` unchanged; crash copy text re-checked in `s05`) | `s05` |
| E-11 update checksum | 2 | **not re-run** (unit logic unchanged since run 3) | n/a |
| E-12 `file:exists` any path | 1 | **fixed** | `e03`: `/etc/passwd` false. |
| E-13 force-quit leaves yt-dlp | 2 | **fixed, now proven end to end** | `s20` story D: SIGKILL of the main process left the stub yt-dlp running (2 procs); on relaunch 0 remain. `s20-D-sigkill.txt` |
| E-14 npm audit | 2 | **fixed** | `npm audit --omit=dev`: found 0 vulnerabilities; dependencies are `electron-updater`, `ffmpeg-static`, `youtube-dl-exec`. |
| E2-1, E2-3..E2-6, E2-8 | 1 | **fixed** | E2-1/E2-3 above; E2-4 (`s11`); E2-5 and E2-8 (`e03` unchanged; redaction not re-run); E2-6 report size not re-run. |
| Endpoints (`e01`) | n/a | unchanged | `e01` output differs from run 3 only in cache-folder count: 404 JSON on wrong verbs, 400 on bad bodies, URL allow-list, foreign Origin/Host refused. |

## User stories
1. Crash on a render error, press Copy details then Send report with the relay unreachable: redacted text, report queued, no second press possible, Reopen carries on with 2 campaigns and 7 tabs intact. **Pass** (`s05`).
2. The page process dies mid-session: reloads on `?crashed=1`, banner, work back; Send report queues; a second crash within 60 s lands on the static page, not a dead window. **Pass** (`s05`).
3. Update from an old build, Start fresh: Esc does nothing, backup written (`$HOME/Clipr backups/<date>/settings.json`, 34 keys, 2 campaigns, 1 look on Linux), campaigns cleared, clip file kept, two relaunches show no prompt and no resurrection, `{}` after fresh stays empty. **Pass** (`n01`; the script still looks for `Documents/Clipr backups`, so its own "backups: NONE" line is a script path artifact: Documents resolves to `$HOME` on Linux).
4. Failed backup then Keep my data: dialog stays, campaigns kept, prompt returns, Keep works. **Pass** (`n02`).
5. Power cut or antivirus damages settings, with and without `.bak`: restore notice or "started fresh" sentence, damaged copy kept. **Pass** (`s02`, `s12`).
6. Old build's reports carried into the new queue, redacted, junk skipped. **Pass** (`e07`).
7. Clipper marks three sections (20 s, 30 s, 12.5 s) and presses Ctrl+Enter: one joined file 68.58 s (62.5 s plus padding), real ffmpeg, length check passes. **Pass** (`s20` A).
8. YouTube says 403: the row says "YouTube refused the media request. Try again in a moment.", the clipper presses Retry (double-click) once the problem passes, one clip is made, one file. **Pass** (`s20` C).
9. Stop making it while yt-dlp is downloading: row gone within 1.1 s, `/api/download/cancel` logged, no file. **Pass** (`s22 hold`). Stop while the launch sign-in check is slow: ignored, clip made anyway. **Fail** (E4-2).
10. Hostile page content: form post, link click, odd-scheme `openExternal`, folder check on `/etc`: contained. **Pass** (`e04`, `n02`).
11. 300 concurrent settings writes, then SIGKILL mid-burst: parseable file, `.bak` present, no tmp left, relaunch has 2 campaigns and no notice. **Pass** (`s11`).
12. Force-kill Clipr mid-clip, relaunch: orphan yt-dlp reaped, settings fine, but the marked range and the clip are gone with no trace. **Fail** (E4-1).
13. Quit Clipr normally mid-clip, relaunch: same loss. **Fail** (E4-1, `s21`).
14. Restart to update while a clip is being made: unit tests only (not re-run). **Unverified**.

## Findings

### E4-1  Quitting or crashing while a clip is being made loses the marked range, and leaves nothing to retry
- **Severity**: minor
- **Status**: confirmed
- **Steps**:
  1. Seed a workspace with one marked range (5 to 35 s) and a campaign; stub yt-dlp with `delayMs: 20000`.
  2. Press Ctrl+Enter, wait 3 s ("Preparing").
  3. Close Clipr (or SIGKILL it), relaunch.
- **Expected**: nothing is lost (the failure rows say "Your range is kept"); at least the range returns, or an interrupted row offers Retry.
- **Actual**: pressing Clip hands the range over and clears it at once (`cutMarked`), the in-flight clip lives only in memory. After relaunch the tab has no `segments`, `clipper.downloads` has no row, the Export panel is empty, no file. Marking a long multi-section joined clip again costs minutes; a second clip waiting in the serial queue is lost too. Workaround: re-mark.
- **Proof**: `proof/E/s21-quit-mid-clip.txt`, `proof/E/s20-D-sigkill.txt`, scripts `s21-quit-mid-clip.cjs`, `s20-day.cjs D`
- **Suspected file**: `src/renderer/src/routes/App.tsx:438-444` (`cutMarked` clears at once; no persisted attempt before the job starts)

### E4-2  "Stop making it" does nothing while the clip waits for the sign-in check, and the stopped clip is made anyway
- **Severity**: minor
- **Status**: confirmed (with a stub that stalls the sign-in probe; a slow YouTube would do the same)
- **Steps**:
  1. Seed a workspace with a range; set stub `holdMs: 25000, holdProbe: true` (the launch cookie check hangs).
  2. Press Ctrl+Enter; the row says "Preparing".
  3. Press the row's ✕ ("Stop making it", also tried Esc and a raw mouse click).
- **Expected**: the clip goes back to Waiting at once, range kept (the comment on `stop` in `useExportMutations.ts` says exactly that).
- **Actual**: the row stays "Preparing" with its Stop button for the full wait (up to the 20 s `whenSignInSettled` timeout); no `/api/download/cancel` is sent; when the probe ends the row turns to "Making · 50%" and the clip is made and counted although the clipper stopped it. When the stop lands during the real download, it works (row gone in 1.1 s).
- **Proof**: `proof/E/s22-stop-slow-signin-probe.txt`, `proof/E/s22-stop-download-phase.txt` (control), `proof/E/s20B-stop-preparing.png`, script `s22-stop-mid-clip.cjs probe click`
- **Suspected file**: `src/renderer/src/modules/clipper/hooks/useClipDownloadMutations.ts:110` (`await whenSignInSettled()` runs before the `AbortController` is created at line ~115, so `cancelDownload` aborts nothing; the `stopped` flag in `useExportMutations.ts:84` is set but the wait is not interrupted)

## Unverified (needs real network / Mac / Windows)
Real YouTube strings and downloads; the live relay (blocked, only queueing shown); `quitAndInstall` and Restart to update with a clip in flight (unit tests only); real `SHA2-256SUMS`; Windows orphan reaping, UNC and slow drives; native folder dialogs (so whether a folder just picked is approved before `checkFolder` runs); Documents folder resolution (Linux falls back to `$HOME`).

## Not covered in run 4
E-1 tool status stuck/retry, E-8 save-error sentences, E-11 checksum, E2-5/E2-6/E2-8 re-runs (redaction, report size, file-name codes); the 17 MB settings refusal notice in the UI; a second Start fresh on the same day; two clips queued at once and Stop on the second; cache usage/clear with in-use folders; double-press Clip; mid-clip disk full via `checkFreeSpace` driven end to end; dubbed-audio jobs.

## Passed (proved working)
Crash screen both ways including the second-crash fallback page; redaction in Copy details; legacy report carry-in; Start fresh backup-then-clear and failed-backup safety; settings restore from every damage shape; 25 wrong-shape seeds; 300 concurrent writes and SIGKILL; folder check confined to approved folders and free-space IPC sane on bad input; endpoint validation unchanged; nav guard, CSP and openExternal filter; real ffmpeg joined cut with correct length check; Stop during the download phase; retry after a 403 produces exactly one clip; orphan yt-dlp reaped on the next launch; npm audit clean.
