# Run 3, area E: engine, data and security

Build under test: `rebuild/canvas` at `aaa7abc`, worktree `/home/user/audit-wt/area3-E`, stub root `/tmp/claude-0/audit/stub3-E`. No product code changed. Not verified against real YouTube. The time box ran out: a lot is "not covered in run 3" (see below).

## Scope covered
Run 2 E1-E2 re-checks (settings restore, error sentences, save codes, IPC, nav guard, crash screen, checksum, redaction, report size), plus the new surfaces: Start fresh backup (#132, #158), folder check and free-space IPC (67db073, 9fb63d7), `folder_not_writable` code, deferred Restart to update (d2e5770, code and unit tests only), relay now pointed at the live address (#146), settings 16 MB cap.

## How I ran it
Real packaged-shape app under `xvfb-run`, one instance at a time, run 2 scripts copied and re-pointed (`run-3/scripts/E/`), new scripts `n01`, `n02`, `n03`. Unit tests run: `updateController`, `startFresh`, `folderCheck` (27/27 pass). Proof in `run-3/proof/E/`. Caution: the build now has a real `RELAY_URL`; my crash scripts pressed Send report, which tried the real relay (the sandbox blocked it, report stayed queued). Anyone re-running `s05` or `s06` outside a blocked network would file a real issue.

## Run 2 findings

| ID | Run 2 | Run 3 verdict | Proof (one line) |
|---|---|---|---|
| E2-1 failed row promises tool update | minor | **fixed** | `s08`: bot check, 403, 429 each show their own sentence with Sign in / Retry / Copy details; no "updating its download tools". `proof/E/s08-ytdlp-errors-ui.txt` |
| E2-2 second crash within 60 s = dead window | minor | **fixed by code, not re-driven** | `crashRecovery.ts` now returns "fallback" (static page) not "leave"; unit tests exist. My re-run of the process-death half did not reach the crash screen (see E3-2), so the fallback page itself is unproven. |
| E2-3 unrestorable settings lost silently | minor | **fixed** | `s12`: file deleted and `{}` both restore from `.bak` with notice; `s02`: with no `.bak` the screen now says "Clipr couldn't read your saved settings, so it started fresh. The damaged file is kept in Clipr's data folder." `proof/E/s02-corrupt-restore.txt`, `s12-missing-and-empty-object.txt` |
| E2-4 value over 2 MB refused silently | minor | **fixed** | cap now 16 MB (`s11`: 1.9 MB and 2.1 MB values accepted, 2400 bank rows on disk); refusals reach the page through `reportSaveResult`/`onSaveRefused` (code read; the 16 MB+ refusal line in the UI not driven). |
| E2-5 bad file name reported as folder problem | polish | **fixed** | `e03`: NUL and 300-char names answer `FILE_NAME_INVALID` "That file name can't be used. Use a shorter name…"; no data answers `NOTHING_TO_SAVE`. |
| E2-6 report bigger than relay cap | polish | **fixed** | `s13`: worst quote-heavy and Japanese cases are now 29 KB, under 32 KB. `proof/E/s13-report-size.txt` |
| E2-7 old `pendingReports` never sent | polish | **not re-run** | seeded old key stays in settings but `s05` shows `clipper.pendingReports` null after a crash send; carry-in not driven end to end. |
| E2-8 UNC path leaks in redaction | polish | **fixed** | `e08`: "leaks: 0" including network share paths. |

## Run 1 leftovers (run 2 said partly fixed)

| ID | Run 3 verdict | Proof |
|---|---|---|
| E-3 corrupt settings | **fixed** | as E2-3 |
| E-9 failure table gaps | **fixed** | `e17` and `s08`: 429, format gone, tools missing, permission each have a code; permission/read-only now `folder_not_writable` (unit test in `segments.test.ts`) |
| E-10 redaction | **fixed** | `e08` leaks: 0 |
| E-12 `file:exists` for any path | **fixed** | `e03`: `exists /etc/passwd` false |
| E-15 exporter remnants | **not re-run** (run 2 fix-status says remainder not done) |
Run 1 items fixed in run 2 and cheap to re-run: `e01` endpoints (404 JSON, 400 on bad bodies, URL allow-list, `--exec` refused), `e03` IPC (traversal and outside saves refused), `e04` nav (form post and link click stay on the app origin, only https/mailto reach the OS), `e06` bad-shape seeds (all boot, `crash:false`): all still pass. Not re-run: e02, e05, e07, e09-e19 apart from `e08`, `e09`/`s09` checksum (pass), `e17`.

## User stories
1. Update from an old build, press Start fresh: backup written (34 keys, campaigns and looks inside), campaigns/bank cleared, clip file untouched, relaunch twice shows no prompt and no data resurrected. **Pass** (`n01`).
2. Start fresh when the backup cannot be written: dialog stays, campaigns kept (2), nothing recorded, prompt returns next launch, then Keep my data works and records `keep`. **Pass** (`n02`).
3. Esc on the dialog does nothing (still open). **Pass** (`n01`).
4. Power cut left damaged settings, with and without `.bak`. **Pass** (`s02`).
5. Antivirus deletes settings.json or `{}` is saved. **Pass** (`s12`).
6. Clipper has a folder gone / read-only: free-space and folder-check IPC with negative, NaN, huge, decimal seconds and emoji path answer sanely (`ok:true`, neededMb 0 for bad input). **Pass** (`n02`).
7. YouTube refuses clips (bot check, 403, 429). **Pass** (`s08`).
8. 300 settings writes at once. **Pass**; after SIGKILL mid-burst a `settings.json.tmp` is left behind next to a parseable file (harmless, run 2 saw none).
9. Hostile clicks: form post, link click, window.open to odd schemes. **Pass** (`e04`, run twice; the first attempt died on a harness error under load and passed on both re-runs).
10. A full wrong-shape settings day (25 shapes). **Pass** (`e06`).
11. Page process dies. **Not shown** (E3-2).
12. Restart to update while a clip is being made. **Unit tests only** (arming, 2 s idle, cancel, new clip restarts the wait): 27/27 pass; real `quitAndInstall` is unverified.

## Findings

### E3-1  The Start fresh dialog (and the whole shell) is in the page three times
- **Severity**: minor
- **Status**: confirmed
- **Steps**:
  1. Seed settings.json with campaigns and no `clipper.startFreshAnswered`, launch without `CLIPR_SKIP_START_FRESH`.
  2. In the page: `document.querySelectorAll("#ui-start-fresh").length`, `querySelectorAll("main").length`, `[role=dialog]`.
- **Expected**: one dialog, one `id`, one `main`.
- **Actual**: 3, 3 and 3, each inside an `absolute inset-0` wrapper; even with no dialog there are 3 `main`. Three duplicate `id`s and three modal dialogs for a screen reader; the same for the Restored note when shown. May be a deliberate layer stack, but nothing in the code I read explains it.
- **Proof**: `proof/E/n03-dups.txt`, `proof/E/n03-dups-skip.txt`, `scripts/E/n03-dups.cjs`
- **Suspected file**: `src/renderer/src/routes/App.tsx` (screen layers, `<StartFreshPrompt />` at ~line 615)

### E3-2  Process-death crash screen did not appear in the run 3 re-run
- **Severity**: minor
- **Status**: likely
- **Steps**: run `scripts/E/s05-crash-screen.cjs` (part b): `forcefullyCrashRenderer()` on a seeded workspace, wait 5 s.
- **Expected**: window reloads on `?crashed=1` with Reopen, Send report, Copy details (run 2 saw exactly this).
- **Actual**: after 5 s the window URL has no `crashed=1` and the page showed the normal workspace, so my script's click on `#ui-crash-send` threw. Could be timing under load or a changed reload path (commit 909c2be reworked it); I did not get to isolate it, so the static fallback page and the second-crash case remain unproven.
- **Proof**: `proof/E/s05-crash-screen.txt` (tail)
- **Suspected file**: `src/main/modules/windows/windows.ts` (render-process-gone handler), `src/main/modules/windows/crashRecovery.ts`

### E3-3  `file:checkFolder` writes a probe file in any folder and tells whether any path exists
- **Severity**: polish
- **Status**: confirmed (existence answers); probe write likely (needs a writable non-approved folder)
- **Steps**: from the page, `electronAPI.checkFolder({dirPath:"/etc/passwd"})` gives `{ok:false,problem:"gone"}`, `/nonexistent/x` gives `gone`, `/tmp` gives `ok`; for a writable folder it creates and deletes `.clipr-write-check-*`.
- **Expected**: IPC handlers confine paths to approved roots like `file:exists` now does (CLAUDE.md "IPC validation", run 2 E-12).
- **Actual**: no approved-roots check, so a compromised page could probe the disk layout and drop empty files. Low impact (single-user, CSP and nav guard in place).
- **Proof**: `proof/E/n02-newstuff.txt`
- **Suspected file**: `src/main/features/files/services/folderCheck.ts:37-55`, `src/main/ipc/filesHandlers.ts:28`

## Unverified (needs real network / Mac / Windows)
Real YouTube and real yt-dlp strings; the live relay at `clipr-relay.liam-0d1.workers.dev` (sandbox blocks it; queueing only); auto-updater `quitAndInstall` and the deferred restart end to end; checksum against real `SHA2-256SUMS`; Windows orphan reaping, UNC and slow drives (`checkFolder` uses sync fs on the main thread, a dead UNC share could stall it); Documents folder resolution (on Linux `app.getPath("documents")` fell back to `$HOME`, so the backup folder was `$HOME/Clipr backups`).

## Not covered in run 3
Re-runs of e02, e05, e07, e09, e10-e16, e18, e19, s01, s03, s04, s06, s07, s10, s10b, s13 e2e; concurrency, cancel and resume-cache stories with the stub; the V18-M-4 two-cut race (area C); the new yt-dlp failure rows `folder_not_writable` driven through the stub; the 17 MB settings refusal notice in the UI; a second Start fresh on the same day (unit-tested only: `Clipr backups/<date> 2`).

## Passed (proved working)
Settings restore/notice paths, Start fresh backup-then-clear with no resurrection on relaunch and no folder made in Downloads, failed-backup safety, wrong-shape boot, 300 concurrent writes, IPC path confinement for clip/file save and undo, nav guard and openExternal filter, engine endpoint validation, per-cause failure sentences, redaction, checksum rules, report sizes under the relay cap.
