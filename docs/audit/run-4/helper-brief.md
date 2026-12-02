# Audit cycle, run 4: rules for every area helper

You are one of seven parallel helpers auditing Clipr (Electron + React + TS desktop downloader for clippers) on branch `rebuild/canvas` at `f5365db` (v19.0.0 plus every run 3 fix: #160, #165–#170). Goal: prove every function in your area works the way a real clipper uses it. **You change no product code** — not to make a test pass, not to fix a bug you find. You report.

## Read first
- Your worktree's `CLAUDE.md` and `audit/harness/README.md`.
- `docs/audit/inventory.md` (the map; your area's rows are your scope).
- `docs/plans/decisions-current/index.md` (the spec: what each function should do) and `docs/plans/icp.md` (who uses it).
- Stay inside your area. Another helper owns each other area.

## Your environment
- Your worktree: `/home/user/audit-wt/area4-<X>` (detached at f5365db). It has `node_modules` (symlinks), a **private** hard-linked `node_modules/electron/dist`, and a built app in `out/` and `dist/`. Run everything from there. Do not touch `/home/user/stream-trimmer` or any other worktree.
- Real ffmpeg is `/usr/bin/ffmpeg`; real deno is `/tmp/claude-0/realbin/deno`. Put `/tmp/claude-0/realbin` on PATH.
- Fake yt-dlp: `node audit/harness/make-stub-root.cjs /tmp/claude-0/audit/stub4-<X>` then `cp audit/fixtures/fixture.mp4 /tmp/claude-0/audit/stub4-<X>/`. **The packaged-shape app reads binaries from `node_modules/electron/dist/resources/bin` of your worktree, not from cwd**, so link your stub there: `rm -rf node_modules/electron/dist/resources/bin && ln -s /tmp/claude-0/audit/stub4-<X>/resources/bin node_modules/electron/dist/resources/bin`. Then pass `cwd: "/tmp/claude-0/audit/stub4-<X>"` to `launchApp`. Rewrite `stub.json` to script yt-dlp (see the README).
- Launch: `require(process.cwd() + "/audit/harness/app.cjs").launchApp({label, cwd, seed, outDir})` under `xvfb-run -a --server-args="-screen 0 1440x900x24" node script.cjs`. Each launch has its own user-data dir and port. Seed fixtures: `audit/harness/fixtures/*.json` (e.g. `Workspace.json`, `Preview*.json`, `Export*.json`; see how `scripts/parity/parity.cjs` `withApp` applies `seed`, `stub`, `initScript: fakeYT.js` and `steps`). The YouTube iframe can't load here; `fakeYT.js` stands in for the player.
- The machine has 4 CPUs shared by seven helpers: run **one app instance at a time**, close it (`a.close()`) in a `finally`, and use `timeout` on every command.
- Unit tests: `npx tsx --test <file>` for single files (never bundle tests with esbuild). Don't run the full `npm test`; the baseline is already known (1472 tests, 0 fail).
- To prove a bug with a failing test, put the test in your scripts folder (below), not in `src/`.

## What to test, per function in your area
Happy path in the real running app (clicks and keys, not only unit tests). Then: inputs (empty, zero, negative, huge, decimals, unicode/emoji, pasted text, wrong formats, time/date edges like midnight and day rollover); order (out of order, skipped steps, back mid-flow, repeat, two flows at once); repetition and races (double-press, retry after failure, same thing twice); interruptions (kill mid-job, yt-dlp failing/slow via stub, relaunch); undo/delete/restore; state over time (first run vs returning, empty vs full data, old-shape settings.json); security where relevant; keyboard and labels; errors (plain sentence, nothing lost, a clear next step). Roles and money are N/A (one user, no payments).

Write **10+ realistic user stories** for your area (a clipper's day, in plain words) and run them. Hunt for the sequences most likely to corrupt state or lose work.

**Out of scope:** pixel parity with the canvas (Renderer threads own that; don't report spacing/colour differences from the boards unless they break a function, contrast, or a CLAUDE.md rule). The absence of a scrollbar is never a defect; unreachable content is.

Anything needing real YouTube, a real editor (Final Cut, Premiere, Resolve, CapCut), signed installers, or the report relay: test everything up to that boundary, and list the rest as **unverified (needs real network/Mac/Windows)**. Never ask Liam.

## Evidence
Every bug needs proof: a failing test or script, a screenshot, or captured output. Code reading alone gets **Status: likely**.

- Scripts: `/mnt/project-files/audit/run-4/scripts/<X>/` (small .cjs/.ts files; each must reproduce its finding when re-run from your worktree).
- Proof screenshots/captures: `/mnt/project-files/audit/run-4/proof/<X>/`, only the ones a finding cites (keep the rest in `/tmp/claude-0/audit/out-<X>/`).
- `/mnt/project-files` is a network mount: always use a trailing slash on directory paths, never search the whole folder, and re-read a file ~10 s after writing it.

## Your report: `/mnt/project-files/audit/run-4/areas/<X>.md`
Sections: Scope covered; How you ran it; User stories (each: steps, result pass/fail, finding IDs); Findings; Unverified list; Passed (what you proved works, briefly). Each finding exactly:

```
### <X>-<n>  <one-line title>
- **Severity**: blocker | major | minor | polish
- **Status**: confirmed | likely
- **Steps**: numbered, from a cold start, reproducible by someone else
- **Expected**: (cite decisions-current.md / CLAUDE.md / icp.md where it settles it)
- **Actual**:
- **Proof**: path(s) under /mnt/project-files/audit/run-4/
- **Suspected file**: path:line
```

Severity: **blocker** = can't finish the job or loses data/work; **major** = a core function wrong or badly broken with no workaround; **minor** = wrong but survivable or has a workaround; **polish** = cosmetic. Write the report last, then reply with a 10-line summary: counts by severity, the blockers and majors in one line each, and the report path.

## Run 4: what's different
1. **Did run 3's fixes hold?** For every run 3 finding in your area (`/mnt/project-files/audit/run-3/areas/<X>.md`, re-checks in `run-3/verify/<X>.md`, status in `run-3/fix-status.md`), re-run its script (`run-3/scripts/<X>/`, `run-3/scripts/verify-<X>/`) and mark **fixed / still broken / partly fixed / regressed**, with a one-line proof.
2. **Skip rule (Liam, "skip items proven fixed for 3 to 5 reports in a row"):** read `docs/audit/streaks.md`. Minor/polish items need 3 fixed reports in a row to be skipped; blockers, majors and Final Cut output need 5. No item reaches that before this run, so **run 4 skips nothing**, but it is the run that gives streak-2 items their third report. So: re-run every **minor/polish item at streak 2** cheaply (its existing script, one pass, no extra stories) and give a one-line fixed/not verdict; items fixed here become skippable from run 5. Re-run streak-2 **majors** too (they need 5). Items run 3 listed as "not re-run" or "not covered": re-run them now.
3. **What did the fixes break?** Hunt for regressions around files changed since run 3 (`git log --oneline aaa7abc..f5365db -- <your area's paths>`).
4. **Spend the time saved** on 10+ new user stories in your area, especially long sessions (a whole day of several campaigns) and sequences that could lose work.
New findings use IDs `<X>4-<n>`. Updated scripts go under `run-4/scripts/<X>/`. In your report put a "Run 3 findings" table and a "Streak re-checks" table (ID | streak before | verdict | proof) before the new findings. Never run `pkill` or kill processes you didn't start: other helpers share this machine.
